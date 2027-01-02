// What a notification says, and a few things the app says in the same words: a session's name, rain and wind, how a week ended.
// Data in, words out. Nothing here knows about a page, so the phone's worker (sw.js) can write a notification while the app is closed.
const Notes = (() => {
  const { isNum, arr, hm, plural, shift, toMin, toClock, isExtra, isStrength, isKey, sesMin, sesId } = Coach;
  const SPORT = { swim: 'Swim', bike: 'Bike', run: 'Run', strength: 'Strength', rings: 'Strength', hike: 'Hiking', climb: 'Climbing', mobility: 'Mobility' };
  const andList = L => L.length < 2 ? L.join('') : `${L.slice(0, -1).join(', ')} and ${L[L.length - 1]}`, kc = v => Math.round(v).toLocaleString('en-US'), ten = v => kc(Math.round(v / 10) * 10), low1 = x => x.replace(/^./, c => c.toLowerCase());
  // A session's name without the minutes or metres at its end: they stand beside it anyway.
  const title = s => (s.title || '').replace(/\s*\((?:quality|extra)\)/i, '').replace(/\s+(\d+)(?:\s*min)?\s*$/i, (m, n) => +n === s.planned_min || (s.sport === 'swim' && +n >= 400) ? '' : m).trim() || SPORT[s.sport] || 'Session';

  // ---------- rain and wind ----------
  const OUT = { indoor: /indoor|trainer|turbo|zwift|treadmill|pool|gym|rollers/i, water: /open.?water|sea|lake|ocean/i, ride: /outdoor|outside|mountain|\bmtb\b|gravel|road (?:ride|bike|cycling)/i };
  const outdoor = s => s.place ? !['in', 'pool'].includes(s.place) : s.sport === 'bike' ? OUT.ride.test(`${s.title || ''} ${s.description || ''}`) : s.sport === 'run' ? !OUT.indoor.test(s.title || '') && !Coach.indoorRun(s) : s.sport === 'swim' && OUT.water.test(s.title || '');
  const WET = { chance: 50, mm: .2, sure: 70, dry: 30, dryMm: .1, near: 300, from: 6, to: 21, wind: 35 }; // chance in %, millimetres in all, near in minutes, wind in km/h
  // w: the hours of that day: p chance of rain, r millimetres, w wind. t: today, now: the minute of the day.
  function wet(s, w, t, now) {
    const at = toMin(s.start); if (!w?.p || at == null || s.status !== 'planned' || s.date < t || !outdoor(s) || (s.now && !s.now.min)) return null;
    const len = s.now?.min || s.planned_min || 60, span = m => Array.from({ length: Math.ceil((m + len) / 60) - Math.floor(m / 60) }, (_, i) => Math.floor(m / 60) + i).filter(h => h < 24), top = (k, m) => Math.max(0, ...span(m).map(h => w[k]?.[h]).filter(isNum)), mm = m => span(m).reduce((a, h) => a + (w.r?.[h] || 0), 0);
    const p = top('p', at), wind = Math.round(top('w', at)), rain = (p >= WET.chance && mm(at) >= WET.mm) || p >= WET.sure; if (!rain && wind < WET.wind) return null;
    const dry = !rain ? null : Array.from({ length: WET.to - WET.from + 1 }, (_, i) => (WET.from + i) * 60).filter(m => m >= (s.date === t ? now : 0) && Math.abs(m - at) <= WET.near && top('p', m) <= WET.dry && mm(m) <= WET.dryMm).sort((a, b) => Math.abs(a - at) - Math.abs(b - at))[0];
    return { rain, p: Math.round(p / 10) * 10, wind: wind >= WET.wind ? wind : null, dry: dry == null ? null : `${String(dry / 60).padStart(2, '0')}:00` };
  }
  const wetSay = (s, q) => !q ? '' : [q.rain ? `Rain likely at ${s.start}, ${q.p}%.${q.dry ? ` It looks dry at ${q.dry}.` : ''}` : '', q.wind ? `${q.rain ? 'And windy' : 'Windy'}: ${q.wind} km/h.` : ''].filter(Boolean).join(' ');

  // ---------- how a week ended ----------
  // The weekly close-out the coach does, worked out live: is this week strong enough to add volume after it? V: headline, colour, one sentence.
  function week(K, t) {
    const nx = K.next, hrsN = nx && isNum(nx.hours) ? ` (${hm(nx.hours * 60)})` : '', calm = 'var(--yellow)', good = 'var(--green)', even = 'var(--ink)'; // green: everything goes up. Yellow: everything waits. In between it is plain
    const WORD = { run: 'run', bike: 'bike', swim: 'swim' }, join = andList, cap = x => x.replace(/^./, c => c.toUpperCase());
    // What a sport that repeats does next week: the long session it missed, else the same volume.
    const again = L => L.map(sp => { const x = K.sports.find(y => y.sp === sp); return x?.away ? `This week’s ${sp === 'bike' ? 'rides come' : 'swims come'} again` : x?.lost ? `The ${hm(x.lost.planned_min)} long ${sp === 'run' ? 'run' : 'ride'} comes again` : `The ${WORD[sp]} repeats this week’s volume`; }).join('. ') + '.';
    const part = L => [`${cap(join(L.map(x => WORD[x])))} ${L.length > 1 ? 'repeat' : 'repeats'}, the rest goes up`, even, `${again(L)} The other sports follow the plan.`];
    const rep = K.repeat.map(x => x.sp), why = K.call?.why ? ` Reason: ${K.call.why}.` : '', light = `Next week is lighter by plan${hrsN}.`;
    // Once the coach has closed the week, that decision is the headline. The checks stay below it.
    const un = K.ss.filter(s => s.status === 'planned' && !isExtra(s) && s.date < t); // over, and nobody said how it went
    const V = K.call ? K.call.go === 'part' ? (P => [`Coach’s decision: ${WORD[K.call.sports[0]] ? join(K.call.sports.map(x => WORD[x])) : ''} ${K.call.sports.length > 1 ? 'repeat' : 'repeats'}, the rest goes up`, even, `${nx?.recovery ? light : P[2]}${why}`])(part(K.call.sports))
        : [K.call.go === 'hold' ? 'Coach’s decision: hold the volume' : K.call.go === 'plan' ? 'Coach’s decision: follow the plan' : 'Coach’s decision: move on', K.call.go === 'hold' ? calm : good, `${nx?.recovery ? light : K.call.go === 'hold' ? 'Repeat this week’s hours before adding more.' : `Next week as planned${hrsN}.`}${why}`]
      : un.length && K.bad.length ? [`${plural(un.length, 'session')} not logged yet`, calm, `Until the coach writes ${un.length > 1 ? 'them they count' : 'it, it counts'} as missed.`]
      : !K.over ? (K.verdict === 'hold' ? ['Adding volume will wait', calm, 'The checks below already say so. Finish the week calmly.'] : rep.length ? [`${cap(join(rep.map(x => WORD[x])))} will repeat`, even, 'The other sports are still on track to go up.'] : ['On track', good, 'Every check is fine so far.'])
      : nx?.recovery ? [K.verdict === 'hold' ? 'Recovery week comes at the right time' : 'Good week. Recovery week is next', K.verdict === 'hold' ? calm : good, `${light} ${K.verdict === 'hold' ? 'After it, repeat this volume before adding more.' : rep.length ? `After it: ${again(rep).replace(/^T/, 't')}` : 'After it the volume can grow.'}`]
        : K.verdict === 'hold' ? ['Hold the volume', calm, 'Repeat this week’s hours before adding more.'] : K.verdict === 'part' ? part(rep) : K.verdict === 'step' ? ['Ready for the next step', good, `Strong week. Next week can go up as planned${hrsN}.`] : ['Follow the plan', good, `Next week as planned${hrsN}.`];
    return { V, would: K.verdict === 'hold' ? 'the volume' : 'the ' + join(rep.map(x => WORD[x])) };
  }

  // ---------- notifications ----------
  const len = m => isNum(m) && m > 0 ? m < 100 ? `${Math.round(m)} min` : hm(m) : '';
  const planLine = (s, a) => { const x = s.now, head = a && !a.said && a.a ? low1(a.a.head).replace(/\.$/, '') : ''; return `${s.start ? `${s.start} ` : ''}${title(s)}${x?.rest ? ': rest today' : x?.late ? '' : head ? `: ${head}` : len(Coach.aheadMin(s)) ? `, ${len(Coach.aheadMin(s))}` : ''}`; };
  const weekLine = (D, n) => { const T = Coach.weekTotals(D, n); return T?.ref ? `Week ${n}: ${hm(T.done) || '0:00'} of ${hm(T.ref)}` : ''; };
  const foodLine = (x, say) => { const P = Coach.foodPlan(x?.nutrition), L = Coach.leftToEat(x?.nutrition), k = P?.kcal ?? L?.kcal, p = L?.macros.find(m => m.k === 'protein_g'); return isNum(k) && k > 0 ? `${say}: about ${ten(k)} kcal${p ? `, ${kc(p.t)} g protein` : ''}` : ''; };
  const COLOUR = { green: 'Green', yellow: 'Yellow', red: 'Red' };
  // A locked iPhone shows about four lines, so what to do comes first and the reasons last.
  // D went through Feed.read. o: t today, now the minute of the day, at the same moment as a Date, id of the workout or of the fault, wx the hours of rain by date, problem what Garmin's script says about itself.
  const SAY = {
    morning(D, o) {
      const x = day(D, o.t), f = COLOUR[x?.readiness_flag], r = Coach.ruleFlag(D, x), L = open(D, o.t), n = Coach.weekOf(D, o.t), K = n > 1 && Coach.weekRange(D, n)?.[0] === o.t ? Coach.weekCheck(D, n - 1, o.t) : null;
      const plan = L.slice(0, 2).flatMap(s => [planLine(s, Coach.advice(D, s, o.t)), wetSay(s, wet(s, o.wx?.[o.t], o.t, o.now))]);
      return { title: f ? `${f} morning${isNum(x.readiness_score) ? ` · ${Math.round(x.readiness_score)}` : ''}` : 'Your night is in', lines: [...(plan.length ? plan : [D.sessions.some(s => s.date === o.t && s.status === 'done') ? '' : 'A rest day']), foodLine(x, 'Food'), f && f !== 'Green' && r?.why.length ? cap(andList(r.why)) : '', K?.rows?.length ? `${weekLine(D, n - 1)}. ${week(K, o.t).V[0]}` : ''], open: 'today' };
    },
    done(D, o) {
      const s = D.sessions.find(s => s.status === 'done' && String(s.actual?.garmin_id) === String(o.id)), a = s?.actual; if (!s) return { title: 'A new workout came in', lines: ['Tap to see it'], open: 'today' };
      const g = s.grade, far = !isNum(a.km) || a.km <= 0 || isStrength(s) ? '' : s.sport === 'swim' ? `${kc(a.km * 1000)} m` : `${a.km.toFixed(1)} km`, facts = isExtra(s) ? [] : arr(Plan.judge(D, s)?.facts), fact = facts.find(f => f.ok === false) || facts[1] || null;
      const long = (Coach.longestBefore(D, s, 365) && sesMin(s) > sesMin(Coach.longestBefore(D, s, 365)) && ['run', 'bike', 'swim'].includes(s.sport)) ? `Your longest ${{ bike: 'ride' }[s.sport] || s.sport} in a year` : '', n = Coach.weekOfSes(D, s);
      return { title: `${title(s)} done: ${[len(sesMin(s)), far].filter(Boolean).join(', ')}`, lines: [[g ? `${VERDICT[g.verdict] || ''}${isNum(g.score) ? `, ${g.score}/10` : ''}` : '', fact ? fact.text : ''].filter(Boolean).join('. '), long, isExtra(s) || n == null ? '' : weekLine(D, n), s.date === o.t ? foodLine(day(D, o.t), 'Food today') : ''], open: `s:${sesId(s)}` };
    },
    evening(D, o) {
      const tom = shift(o.t, 1), sync = String(D.feed?.sync || ''), end = s => (toMin(s.start) ?? 0) + (s.planned_min || 60), L = open(D, o.t).filter(s => !s.now?.rest && !s.now?.moves && end(s) <= o.now), old = L.some(s => sync.slice(0, 10) !== o.t || toMin(sync.slice(11, 16)) < end(s));
      const N = open(D, tom), key = N.find(isKey), T = Coach.tonight(D, o.at), bed = (T.tied || key) && !T.late && Coach.bedMin(T.bed) > o.now + 15 ? `Bed by ${T.bed} gives you ${Math.round(T.hours * 10) / 10} h of sleep` : '', f = day(D, o.t)?.nutrition, E = arr(f?.meals).length ? Coach.leftToEat(f) : null, p = E?.macros.find(m => m.k === 'protein_g');
      const sat = Coach.pd(o.t).getDay() === 6, n = Coach.weekOf(D, o.t), K = sat && n ? Coach.weekCheck(D, n, o.t) : null, next = N.slice(0, 2).map(s => `Tomorrow ${planLine(s)}${s.draft ? ' (draft)' : ''}`), rest = next.length ? '' : 'Tomorrow is a rest day';
      const first = L.length ? [L.length > 1 ? L.map(s => `${title(s)}${s.start ? ` at ${s.start}` : ''}`).join(', ') : L[0].start ? `It was planned for ${L[0].start}` : '', old ? `The watch last synced ${sync.slice(0, 10) === o.t ? `at ${sync.slice(11, 16)}` : 'before today'}, open Garmin Connect` : ''].filter(Boolean).join('. ') : '';
      const out = [first, ...next, ...N.slice(0, 2).map(s => wetSay(s, wet(s, o.wx?.[tom], o.t, o.now))), rest, bed, E && E.kcalLeft >= 200 ? `Still to eat: about ${ten(E.kcalLeft)} kcal${p && p.left >= 15 ? `, ${kc(p.left)} g protein` : ''}` : '', K?.rows?.length ? `${weekLine(D, n)}. ${week(K, o.t).V[0]}` : ''].filter(Boolean);
      return L.length ? { title: `${L.length > 1 ? `${L.length} sessions` : title(L[0])} not logged today`, lines: out, open: 'today' } : { title: out[0], lines: out.slice(1), open: 'today' };
    },
    data(D, o) {
      if (o.id === 'garmin') return { title: 'Garmin stopped answering', lines: [o.last ? `Nothing new since ${stamp(o.last, o.t)}` : '', o.problem ? `Its answer: ${String(o.problem).slice(0, 120)}` : '', 'The app goes on with the last numbers'], open: 'log' };
      if (o.id === 'sheet') return { title: 'A broken row in the Sheet', lines: [arr(o.broken).slice(0, 3).map(b => `${b.tab}, row ${b.row}`).join('. '), 'Tap for the message to the coach'], open: 'log' };
      const y = String(D?.feed?.sync || ''); return { title: 'Your night is not in yet', lines: [y ? `The watch last synced ${stamp(y, o.t)}` : 'The watch has not synced', 'Open Garmin Connect on your phone and it comes in by itself'], open: 'today' };
    }
  };
  const VERDICT = { on_target: 'On target', harder: 'Harder than planned', easier: 'Easier than planned', partial: 'Partly done', missed: 'Missed' };
  const cap = x => x.replace(/^./, c => c.toUpperCase()), day = (D, d) => arr(D.daily).find(x => x.date === d), open = (D, d) => arr(D.sessions).filter(s => s.date === d && s.status === 'planned').sort((a, b) => String(a.start || '99').localeCompare(String(b.start || '99')));
  const stamp = (v, t) => { const s = /Z$/.test(v) ? (d => `${Coach.ymd(d)} ${toClock(d.getHours() * 60 + d.getMinutes())}`)(new Date(v)) : String(v), d = s.slice(0, 10), h = s.slice(11, 16); return d === t ? `at ${h}` : d === shift(t, -1) ? `yesterday at ${h}` : `on ${Coach.dayText(d, { day: 'numeric', month: 'short' })}`; };
  const KINDS = { morning: ['Morning', 'When your night arrives: the colour, what to do today, rain, food'], done: ['After a workout', 'How it went, the week so far, food'], evening: ['Evening, at 21:00', 'A session that is not logged, and what tomorrow brings'], data: ['When data stops', 'The watch did not sync, or Garmin does not answer'] };
  // kind: one of KINDS. Gives { title, body, open }: open is where a tap leads, a screen or a session's sheet.
  function say(kind, D, o) { const r = SAY[kind](D, o); return { title: r.title, body: r.lines.filter(Boolean).slice(0, 5).map(l => /[.!?]$/.test(l) ? l : `${l}.`).join('\n'), open: r.open }; }
  return { SPORT, andList, title, outdoor, WET, wet, wetSay, week, KINDS, say };
})();
