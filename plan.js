/* Road to Ironman: the plan engine, worked out on the phone.
   It turns the season's minutes into full sessions, puts them on days that keep the rules, fills in what the coach left out,
   and says why each session is there. Pure functions only, like coach.js: no page, no network, no storage.
   The coach stays in charge. A session the coach wrote is never moved or removed here. Only what is missing is filled in,
   and only a number that breaks a rule we agreed on is put right, with a note that says so. */
const Plan = (() => {
  const { isNum, arr, pd, ymd, addD, shift, avg, median, cap1, r1, hm, mss, toMin, toClock, plural, kindOf, isKey, isTest, isStrength, isExtra, isDone, sesId, sesMin, planMin, weekSes, weekOfSes, zonesAt } = Coach;
  const sum = a => a.reduce((x, y) => x + y, 0), r5 = v => Math.round(v / 5) * 5, f5 = v => Math.floor(v / 5 + 1e-9) * 5, list = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
  const two = v => Array.isArray(v) && isNum(v[0]) && isNum(v[1]) ? v : null, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  const week = (D, n) => arr(D.weeks).find(w => w.week === n) || null, dow = d => pd(d).getDay(); // 0 = Sunday, the first day of a plan week
  const dShort = s => Coach.dayText(s, { day: 'numeric', month: 'short' }), dDay = s => Coach.dayText(s, { weekday: 'long' });

  // ---------- kinds of sessions ----------
  const SPORT = { easy_run: 'run', long_run: 'run', run_quality: 'run', brick_run: 'run', lthr_test: 'run', easy_ride: 'bike', long_ride: 'bike', bike_quality: 'bike', ftp_test: 'bike', swim: 'swim', css_test: 'swim', strength: 'rings', strength_legs: 'rings' };
  const NAME = { easy_run: 'Easy run', long_run: 'Long run', run_quality: 'Run quality', brick_run: 'Brick run', lthr_test: 'LTHR test run', easy_ride: 'Easy ride', long_ride: 'Long ride', bike_quality: 'Bike quality', ftp_test: 'FTP test', swim: 'Swim', css_test: 'CSS test', strength: 'Strength upper', strength_legs: 'Strength upper + legs' };
  const LEGS = /\blegs?\b|lower|squat/i;
  // What a row means: its own type when the coach gave one, else its sport and name.
  function typeOf(s) {
    const t = String(s?.type || '').trim().toLowerCase().replace(/[\s-]+/g, '_'); if (SPORT[t]) return t;
    if (!s || isExtra(s)) return null;
    const k = kindOf(s), n = s.title || '';
    if (s.sport === 'run') return k === 'test' ? 'lthr_test' : /brick/i.test(n) ? 'brick_run' : k === 'quality' ? 'run_quality' : k === 'long' ? 'long_run' : 'easy_run';
    if (s.sport === 'bike') return k === 'test' ? 'ftp_test' : k === 'quality' ? 'bike_quality' : k === 'long' ? 'long_ride' : 'easy_ride';
    if (s.sport === 'swim') return k === 'test' ? 'css_test' : 'swim';
    return isStrength(s) ? (LEGS.test(n) ? 'strength_legs' : 'strength') : null;
  }
  const isHardT = t => /quality|test/.test(t || ''), isLongT = t => /^long_/.test(t || '');

  // ---------- the numbers a session is built from ----------
  const REP_CAP = .933, SWEET = [.87, .935], Z4 = [.95, 1.05]; // shares of the threshold: the heart-rate cap of hard run reps, sweet spot and threshold power
  function numbers(D, date) {
    const R = zonesAt(D, 'run', date), B = zonesAt(D, 'bike', date), own = two(D.zones?.run?.easy_hr_range_bpm), css = D.zones?.swim?.css_s_per_100;
    const easy = own && (!two(R.easy) || Math.abs(own[1] - R.easy[1]) <= 2) ? own : two(R.easy) || own, lthr = isNum(R.lthr) ? R.lthr : isNum(D.zones?.run?.lthr_bpm) ? D.zones.run.lthr_bpm : null, lo = R.hr?.z3?.[0];
    return { easy, rep: lthr && isNum(lo) ? [lo, Math.round(lthr * REP_CAP)] : null, lthr, warm: easy ? easy[0] - 1 : null, cadence: 165, ftp: isNum(B.ftp) ? B.ftp : null, cap: isNum(B.cap) ? B.cap : null, z2w: two(B.z2w), css: isNum(css) ? css : null };
  }
  const watts = (F, [a, b]) => F ? [r5(F * a), r5(F * b)] : null;

  // ---------- the session library ----------
  // "4x6/2": four times six minutes with two minutes easy between. "7x200/20": seven times 200 m with 20 seconds rest. "@Z4" after it: harder than sweet spot.
  function parseSet(v) {
    const m = /(\d+)\s*[x×*]\s*(\d+(?:\.\d+)?)\s*(m(?!in)|min)?\s*(?:\/\s*(\d+(?:\.\d+)?))?\s*(?:@\s*(Z4))?/i.exec(String(v || '')); if (!m) return null;
    const each = +m[2], metres = (m[3] || '').toLowerCase() === 'm' || (!m[3] && each >= 50); if (!+m[1] || !each) return null;
    return { n: +m[1], each, metres, rest: m[4] != null ? +m[4] : metres ? 20 : each >= 8 ? 3 : 2, z4: !!m[5] };
  }
  const setTxt = q => `${q.n}x${q.each}/${q.rest}${q.z4 ? '@Z4' : ''}`, setSay = q => `${q.n} x ${q.each} ${q.metres ? 'm' : 'min'}`;
  // Warm-up and cool-down take what the set leaves free. null when the set does not fit in the time.
  function frame(min, q) {
    const core = q.n * q.each + (q.n - 1) * q.rest, free = min - core; if (free < 14) return null;
    const warm = Math.min(15, Math.max(10, r5(free * .55))); return { warm, cool: free - warm };
  }
  // The hard sessions grow along these steps, one step after every one that went well. At the top the dose stays and only the shape changes, in turns.
  const LADDER = { run: ['6x3/2', '5x4/2', '4x5/2', '4x6/2', '3x8/3', '2x12/3', '2x15/4'], bike: ['4x5/3', '3x8/3', '3x10/3', '2x15/4', '5x5/3@Z4', '2x20/5'] };
  const TOP = { run: ['3x12/3', '2x20/4', '5x8/2', '4x10/2'], bike: ['4x8/3@Z4', '3x15/4', '5x8/3@Z4', '2x20/5'] };
  function setOf(s) {
    const own = parseSet(s?.reps); if (own && !own.metres) return own;
    const W = arr(s?.workout?.steps).filter(x => x && ['work', 'main'].includes(x.kind) && isNum(x.min)), a = W[0];
    if (W.length === 1 && isNum(a.reps) && a.reps > 1) return { n: a.reps, each: a.min, rest: 2 };
    if (W.length > 1 && W.every(x => x.min === a.min)) return { n: W.length, each: a.min, rest: 2 };
    const m = parseSet((/\d+\s*x\s*\d+(?:\.\d+)?\s*min/i.exec([s?.workout?.goal, s?.description, s?.title].join(' ')) || [])[0]); return m && !m.metres ? m : null;
  }
  // Which hard set comes next in a sport: one step up after a good one, the same again after one that was too hard or cut short.
  function nextSet(D, sport, date, min) {
    const low = LADDER[sport].length, L = [...LADDER[sport], ...TOP[sport]], t0 = D.plan?.start_date || '', Q = arr(D.sessions).filter(s => s.sport === sport && s.date < date && s.date >= t0 && kindOf(s) === 'quality' && !/brick/i.test(s.title || '') && s.status !== 'skipped' && setOf(s));
    const last = Q[Q.length - 1] || null, fits = j => !!frame(min, parseSet(L[j])); let i = 0, why = 'The first step of hard sets.', good = true;
    if (last) {
      const q = setOf(last), v = last.review?.verdict ?? judge(D, last)?.verdict, is = x => { const y = parseSet(x); return y.n === q.n && y.each === q.each; }, top = TOP[sport].findIndex(is), same = L.findIndex(is);
      const at = top >= 0 && (same < 0 || arr(Q.slice(0, -1)).some(s => { const y = setOf(s); return TOP[sport].some(x => parseSet(x).n === y.n && parseSet(x).each === y.each); })) ? low + top : same >= 0 ? same : Math.max(0, LADDER[sport].reduce((b, x, j) => { const y = parseSet(x); return y.n * y.each <= q.n * q.each ? j : b; }, 0));
      good = !['harder', 'partial', 'missed'].includes(v); const old = date > shift(last.date, 42), prev = Q[Q.length - 2], pq = prev && setOf(prev), twice = !good && at > 0 && pq && pq.n === q.n && pq.each === q.each && prev.review?.verdict === 'harder' && v === 'harder';
      i = old ? Math.max(0, Math.min(at, low) - (good ? 0 : 1)) : twice ? at - 1 : good ? (at >= low ? low + (at - low + 1) % TOP[sport].length : at + 1) : at;
      if (at >= low && good && !old) for (let k = 0; k < TOP[sport].length && !fits(i); k++) i = low + (i - low + 1) % TOP[sport].length;
      why = old ? `The last hard ${sport === 'run' ? 'run' : 'ride'} was more than six weeks ago, so this one starts lower.` : twice ? `${setSay(q)} was too hard twice in a row, so this one is a step down.` : good ? (at >= low && i >= low ? `The same dose as ${setSay(q)} on ${dShort(last.date)}, in another shape.` : `One step up from ${setSay(q)} on ${dShort(last.date)}.`) : v === 'harder' ? `Last time (${setSay(q)}, ${dShort(last.date)}) was harder than planned. Same set again, this time under the cap.` : `The last one (${setSay(q)}, ${dShort(last.date)}) was not finished. Same set again.`;
    }
    while (i > 0 && !fits(i)) i--;
    return { q: parseSet(L[i]), why, last, good };
  }
  // A swim that fills the time: 200 easy, the set a little slower than threshold pace, 200 easy. Never more metres than allowed.
  const POOL = { easy: [13, 23], work: [5, 8] }; // seconds per 100 m slower than threshold pace
  const swimSec = (css, m, [a, b]) => m / 100 * (css + (a + b) / 2);
  function swimSet(css, min, maxM, long, own) {
    const cand = own ? [own] : (long ? [400, 500, 600, 800] : [200, 300, 400]).flatMap(each => Array.from({ length: 14 }, (_, i) => ({ n: i + 1, each, metres: true, rest: each >= 400 ? 30 : 20 }))).filter(q => q.n > 1);
    let best = null;
    for (const q of cand) {
      const m = 400 + q.n * q.each, sec = swimSec(css, 400, POOL.easy) + swimSec(css, q.n * q.each, POOL.work) + (q.n - 1) * q.rest; if (!own && (m > maxM || sec / 60 > min + 1.5)) continue;
      const off = Math.abs(sec / 60 - min) + (q.each === (long ? 400 : 200) ? 0 : 1); if (!best || off < best.off - 1e-9) best = { q, m, sec, off };
    }
    return best || swimSet(css, min, maxM, long, { n: long ? 2 : 3, each: long ? 400 : 200, metres: true, rest: long ? 30 : 20 });
  }
  const perHun = (css, [a, b]) => `${mss(css + a)}-${mss(css + b)} /100m`, carbs = min => min < 75 ? '' : min <= 105 ? ', carbs around minute 40' : ', carbs every 30 min';
  // The pool, the aids and the strokes to aim for, as they stand in the last swim the coach wrote.
  function poolNote(D, date) {
    for (const s of arr(D.sessions).filter(s => s?.sport === 'swim' && !s.draft && s.date < date).reverse()) { const n = arr(s.workout?.notes).find(x => typeof x === 'string' && x.length < 90 && /\bstrokes?\b/i.test(x)); if (n) return n; }
    return 'No aids, no drills. Long, calm strokes.';
  }
  // A full session of a kind, in the same words the coach uses. o: date, start, min, n (week number), reps, maxM (longest swim allowed).
  function make(D, type, o) {
    const N = numbers(D, o.date), sport = SPORT[type], S = []; let min = Math.round(o.min), goal = '', targets = {}, cond = [], notes = [], title = `${NAME[type]} ${min}`, km = null, why = '', reps = null;
    const step = (kind, label, x) => S.push({ kind, label, ...x }), red = Math.min(40, min), E = N.easy, C = N.cap || Math.round((N.lthr || 180) * .72);
    const warm = (m, what = 'easy') => step('warmup', 'Warm-up', { min: m, text: `${m} min ${what} warm-up`, ...(sport === 'run' ? (E ? { hr_bpm: [null, N.warm], zone: 'Z1' } : {}) : N.ftp ? { power_w: watts(N.ftp, [.45, .64]) } : {}) });
    const cool = m => step('cooldown', 'Cool-down', { min: m, text: `${m} min easy cool-down`, ...(sport === 'run' ? (E ? { hr_bpm: [null, N.warm], zone: 'Z1' } : {}) : N.ftp ? { power_w: watts(N.ftp, [.45, .6]) } : {}) });
    if (type === 'easy_run' || type === 'long_run' || type === 'brick_run') {
      const say = type === 'long_run' ? 'Long easy run' : type === 'brick_run' ? 'Easy run straight after the ride' : 'Easy run';
      goal = `${say} ${min} min${E ? `, HR ${E[0]}-${E[1]}` : ''}, cadence around ${N.cadence}.`; targets = { ...(E ? { hr_bpm: E } : {}), cadence: N.cadence };
      step('work', type === 'long_run' ? 'Long easy' : say, { min, ...(E ? { hr_bpm: E } : {}), cadence_rpm: N.cadence, text: `${min} min easy${E ? `, walk above HR ${E[1]}` : ''}${type === 'long_run' ? carbs(min) : ''}` });
      cond = type === 'easy_run' ? [`Yellow morning: keep it${E ? `, HR up to ${E[1]}` : ''}`, `Red morning: up to ${red} min easy or rest`] : type === 'long_run' ? [`Yellow morning: ${Math.round(min * .8)} min`, `Red morning: up to ${Math.min(45, Math.round(min * .55))} min easy or rest`] : [`Yellow morning: ${Math.round(min * .8)} min, or skip it if the ride was cut`, 'Red morning: skip it'];
      notes = type === 'long_run' ? [`Water before${min >= 75 ? ', carbs mid-run' : ''}.`] : type === 'brick_run' ? ['Shoes ready by the bike. Start within 10 minutes.'] : [];
    } else if (type === 'easy_ride' || type === 'long_ride') {
      const long = type === 'long_ride';
      goal = `${long ? 'Long easy ride' : 'Easy ride'} ${min} min, HR up to ${C}.`; targets = { hr_bpm: [null, C], ...(N.z2w ? { power_w: N.z2w } : {}), cadence: [85, 95] };
      step('work', long ? 'Long easy' : 'Easy ride', { min, hr_bpm: [null, C], ...(N.z2w ? { power_w: N.z2w } : {}), cadence_rpm: [85, 95], text: `${min} min continuous easy, HR leads and the watts follow${long ? carbs(min) : ''}` });
      cond = [`Yellow morning or heavy legs: ${long ? `${Math.round(min * .8)} min, ` : ''}HR up to ${C - 5}`, `Red morning: up to ${red} min easy or rest`]; notes = ['One block, no separate warm-up or cool-down. Stand 20-30 sec every 10 min.'];
    } else if (type === 'run_quality' || type === 'bike_quality') {
      const given = parseSet(o.reps), nx = given && !given.metres ? { q: given, why: '' } : nextSet(D, sport, o.date, min), q = nx.q, f = frame(min, q) || { warm: 10, cool: 5 }, run = sport === 'run'; why = nx.why; reps = setTxt(q);
      min = f.warm + q.n * q.each + (q.n - 1) * q.rest + f.cool; title = `${NAME[type]} ${min}`;
      const W = run ? null : watts(N.ftp, q.z4 ? Z4 : SWEET), tgt = run ? (N.rep ? { hr_bpm: N.rep, zone: 'Z3' } : { zone: 'Z3' }) : { ...(W ? { power_w: W } : {}), zone: q.z4 ? 'Z4' : 'Z3' }, at = run ? (N.rep ? `HR ${N.rep[0]}-${N.rep[1]}` : 'threshold effort') : W ? `${W[0]}-${W[1]}W` : 'threshold effort';
      goal = run ? `Threshold run: ${setSay(q)}${N.rep ? `, HR cap ${N.rep[1]}` : ''}.` : `Bike quality: ${setSay(q)} at ${at}.`; targets = { reps: setSay(q), rest: `${q.rest} min easy`, ...(run ? (N.rep ? { hr_bpm: N.rep } : {}) : { ...(W ? { power_w: W } : {}), cadence: [85, 95] }) };
      warm(f.warm);
      for (let i = 1; i <= q.n; i++) { step('work', `Rep ${i}`, { min: q.each, ...tgt, ...(run ? {} : { cadence_rpm: [85, 95] }), text: `Rep ${i}: ${q.each} min at ${at}` }); if (i < q.n) step('recovery', `Recovery ${i}`, { min: q.rest, ...(run && E ? { hr_bpm: [null, N.warm], zone: 'Z1' } : !run && N.ftp ? { power_w: watts(N.ftp, [.45, .6]) } : {}), text: `${q.rest} min ${run ? 'easy jog or walk' : 'easy'}` }); }
      cool(f.cool); cond = [`Yellow morning: ${q.n - 1} ${q.n === 2 ? 'rep' : 'reps'}`, 'Red morning: easy up to 40 min'];
      notes = run ? [`Heart rate leads, not pace.${N.rep ? ` If rep 1 passes ${N.rep[1]}, slow down 5-10 s/km.` : ''}`, 'Not fasted.'] : ['Stand 20-30 sec every 10 min if you feel numb.', 'Not fasted.'];
    } else if (type === 'swim') {
      const css = N.css || 120, own = parseSet(o.reps), w = swimSet(css, min, isNum(o.maxM) ? o.maxM : 99999, !!o.long, own?.metres ? own : null), q = w.q, easyP = perHun(css, POOL.easy), workP = perHun(css, POOL.work); reps = setTxt(q);
      min = Math.round(w.sec / 60); km = w.m / 1000; title = `Swim ${w.m}`; goal = `Aerobic swim ${w.m} m: ${setSay(q)} at CSS+${POOL.work[0]} to CSS+${POOL.work[1]}.`; targets = { css: `${mss(css)} /100m`, pace: workP };
      step('warmup', 'Warm-up', { m: 200, pace: easyP, text: '200 m easy warm-up' });
      for (let i = 1; i <= q.n; i++) { step('work', `Rep ${i}`, { m: q.each, pace: workP, text: `Rep ${i}: ${q.each} m at CSS+${POOL.work[0]} to CSS+${POOL.work[1]}` }); if (i < q.n) step('recovery', `Rest ${i}`, { min: r1(q.rest / 60) === q.rest / 60 ? q.rest / 60 : Math.round(q.rest / 60 * 100) / 100, m: 0, text: `${q.rest} sec rest` }); }
      step('cooldown', 'Cool-down', { m: 200, pace: easyP, text: '200 m easy cool-down' });
      cond = ['Yellow morning: keep it calm, CSS+8', 'Red morning: up to 40 min easy or rest']; notes = [poolNote(D, o.date)];
    } else if (type === 'strength' || type === 'strength_legs') {
      const legs = type === 'strength_legs', up = legs ? Math.max(20, min - 10) : min; title = NAME[type]; goal = `Upper-body strength ${up} min${legs ? ', then legs 10 min' : ''}.`; targets = { hr: 'low' };
      step('work', 'Strength upper', { min: up, text: `${up} min upper-body strength, free choice` }); if (legs) step('work', 'Legs', { min: min - up, text: `${min - up} min legs: squat, split squat, glute bridge, calf raise, technique first` });
      cond = ['Yellow morning: low HR', 'Red morning: very light or skip']; notes = ['No watch workout.'];
    } else if (type === 'css_test') {
      const css = N.css || 120, easyP = perHun(css, POOL.easy); min = 32; km = 1.3; title = NAME[type]; goal = 'CSS test: 400 m and 200 m, both as fast as you can hold evenly.'; targets = { distance_m: 1300 };
      step('warmup', 'Warm-up', { m: 300, pace: easyP, text: '300 m easy warm-up' }); step('steady', 'Build', { m: 200, text: '4 x 50 m, each a little faster, 15 sec rest' });
      step('work', '400 m test', { m: 400, zone: 'Z5', text: '400 m all out, even pace' }); step('recovery', 'Easy', { min: 5, text: '5 min easy, floating or slow swimming' }); step('work', '200 m test', { m: 200, zone: 'Z5', text: '200 m all out' });
      step('cooldown', 'Cool-down', { m: 200, pace: easyP, text: '200 m easy cool-down' }); cond = ['Green morning only']; notes = ['CSS = (time of 400 m - time of 200 m) / 2, per 100 m.', 'No aids.'];
    } else if (type === 'ftp_test') {
      min = 50; title = `${NAME[type]}`; goal = 'FTP test: 20 min as hard as you can hold. FTP = 95% of the average power.'; targets = N.ftp ? { ftp_w: N.ftp } : {};
      warm(12, 'easy'); step('work', 'Openers', { min: 5, zone: 'Z3', text: '3 x 1 min fast with 1 min easy between' }); step('recovery', 'Easy', { min: 5, text: '5 min easy', ...(N.ftp ? { power_w: watts(N.ftp, [.45, .6]) } : {}) });
      step('work', '20 min test', { min: 20, zone: 'Z5', text: '20 min all out. First 3 min a little under the goal power' }); cool(8); cond = ['Green morning only']; notes = ['Same bike and trainer as the last test. Fan and bottle.', 'Not fasted.'];
    } else if (type === 'lthr_test') {
      min = 50; title = NAME[type]; goal = 'Threshold test: 30 min alone at the hardest even effort. The average heart rate of the last 20 min is the new threshold.'; targets = {};
      warm(12, 'easy'); step('work', '30 min test', { min: 30, zone: 'Z5', text: '30 min all out on a flat route, even pace. Press lap at minute 10' }); cool(8); cond = ['Green morning only']; notes = ['Chest strap on. Three short strides at the end of the warm-up.', 'Not fasted.'];
    }
    const garmin = isStrengthT(type) ? null : `IRONMAN AI W${o.n ?? ''} ${title}`.replace('W ', ''), end = o.start ? toClock(toMin(o.start) + min) : null;
    return { date: o.date, start: o.start || null, end, sport, type, title, description: goal, planned_min: min, planned_km: km, status: 'planned', ...(reps ? { reps } : {}), workout: { goal, targets, steps: S, conditions: cond, notes, garmin }, actual: null, review: null, ...(why ? { why } : {}) };
  }
  const isStrengthT = t => /^strength/.test(t);

  // ---------- what a week holds ----------
  const TWO_HARD = ['build', 'ironman-specific'];
  // Sports that can't be done in a week, because there is no bike or no pool. D.without: { week: { bike: the day you said so } }.
  const AWAY = { bike: ['bike', 'Riding'], swim: ['pool', 'Swimming'] }, away = (D, n) => Object.keys(AWAY).filter(k => obj(obj(D.without)?.[n])?.[k]);
  const noneOf = no => `no ${no.map(k => AWAY[k][0]).join(' or ')}`; // "no bike or pool"
  const awayWhy = k => `No ${AWAY[k][0]} this week. Nothing replaces it, and ${AWAY[k][1].toLowerCase()} goes on from here when there is one`;
  // One hard session a week, runs and rides in turns, two from the build phase on, none in a recovery week.
  // In a week without a bike the run takes the ride's turn.
  function hardOf(D, n, all) {
    const w = week(D, n); if (!w || w.recovery_week) return []; if (!all && away(D, n).includes('bike')) return ['run']; if (TWO_HARD.includes(w.phase)) return ['run', 'bike'];
    return [arr(D.weeks).filter(x => x.week >= 5 && x.week < n && !x.recovery_week && !TWO_HARD.includes(x.phase)).length % 2 ? 'bike' : 'run'];
  }
  const testName = x => ['CSS', 'FTP', 'LTHR'].find(k => String(x.test || '').toUpperCase().includes(k)), TEST_SP = { CSS: 'swim', FTP: 'bike', LTHR: 'run' }, testsOf = (D, n) => ['CSS', 'FTP', 'LTHR'].filter(k => !away(D, n).includes(TEST_SP[k]) && arr(D.tests).some(x => x && !x.done && x.week === n && testName(x) === k));
  // Three all-out tests in one week are too many, so the run test becomes the hard session of the week after. In the last week there is no week after, so there it comes a week early.
  // A run test the coach already put in the calendar stays where it is. A test that needs the bike or the pool waits for the first week that has one.
  function spreadTests(D, t) {
    const end = Math.max(0, ...arr(D.weeks).map(w => w.week));
    for (const w of arr(D.weeks)) {
      const no = away(D, w.week); if (no.length && w.week < end) D.tests = arr(D.tests).map(x => x && !x.done && x.week === w.week && no.includes(TEST_SP[testName(x)]) && !weekSes(D, w.week).some(s => s.sport === TEST_SP[testName(x)] && isTest(s) && isDone(s)) ? { ...x, week: w.week + 1, moved_from: x.moved_from ?? w.week, waits: TEST_SP[testName(x)] } : x);
      if (testsOf(D, w.week).length < 3 || (w.end || shift(w.start, 6)) < t || weekSes(D, w.week).some(s => s.sport === 'run' && isTest(s))) continue;
      D.tests = D.tests.map(x => x && !x.done && x.week === w.week && testName(x) === 'LTHR' ? { ...x, week: w.week === end ? end - 1 : w.week + 1, moved_from: w.week } : x);
    }
  }
  const lastFull = (D, n) => arr(D.weeks).filter(w => w.week < n && !w.recovery_week).sort((a, b) => a.week - b.week).pop() || null;
  const END = ['long_run', 'midweek_run', 'midweek_ride', 'long_ride', 'swim1', 'swim2', 'brick_run'], SP = k => /run/.test(k) ? 'run' : /ride/.test(k) ? 'bike' : 'swim';
  const SLOT_SAY = { long_run: 'Long run', midweek_run: 'Midweek run', midweek_ride: 'Midweek ride', long_ride: 'Long ride', swim1: 'First swim', swim2: 'Second swim', brick_run: 'Brick run' };
  const STEP = { ride: 20, swimM: 300, week: 1.1 }; // the most a long ride (min), a swim (m) and a week's hours may grow
  const best30 = (D, sport, date, val, days = 30) => { const L = arr(D.sessions).filter(s => s.sport === sport && s.date < date && s.date >= shift(date, -days) && (isDone(s) || (s.status === 'planned' && s.date >= (D.day || '')))).map(val).filter(isNum); return L.length ? Math.max(...L) : null; }; // a planned day that passed with nothing logged is no proof
  const mostM = m => Math.max(1000, Math.floor((m + STEP.swimM) / 100) * 100); // the longest swim the rule allows after one of m metres
  const mins = s => isDone(s) ? sesMin(s) : Coach.aheadMin(s), metres = s => { const k = isDone(s) ? s.actual.km : isNum(s.planned_km) && s.now && s.planned_min ? s.planned_km * s.now.min / s.planned_min : s.planned_km; return isNum(k) ? Math.round(k * 1000) : null; }; // what is ahead today counts as this morning and your answer leave it
  // A week that left out a whole sport, or its long session, without a row that says it was missed: that step was not made, so it comes again. After several of them, the first one's.
  const noStep = (D, w, sp) => { const L = weekSes(D, w.week).filter(s => !isExtra(s)), k = sp === 'swim' ? 'swim1' : sp === 'bike' ? 'long_ride' : 'long_run'; return L.length > 0 && isNum(w.slot_minutes?.[k]) && !L.some(s => s.sport === sp && (sp === 'swim' || isLongT(typeOf(s)))); };
  const firstGone = (D, ref, sp) => { let g = null; for (let x = ref; x && noStep(D, x, sp); x = lastFull(D, x.week)) g = x; return g; };
  const BACK = .8; // after more than 30 days without a sport it starts again at this share of the best of the 90 days before
  // The minutes of a week after the rules: a sport that repeats keeps its last volume, and nothing grows faster than agreed. Says what changed and why.
  function volume(D, n, t) {
    const w = week(D, n); if (!w) return null; const m = {}, was = {}, why = {}, ref = lastFull(D, n), end = w.end || shift(w.start, 6), soon = !ref || ref.start <= t, no = away(D, n); // not soon: the weeks before it are still ahead, so it is only an outline
    const gone = ref ? Object.fromEntries(['run', 'bike', 'swim'].map(sp => [sp, firstGone(D, ref, sp)])) : {};
    for (const k of END) if (isNum(w.slot_minutes?.[k]) && !no.includes(SP(k)) && !(k === 'brick_run' && no.includes('bike'))) m[k] = was[k] = w.slot_minutes[k];
    const set = (k, v, say) => { if (isNum(m[k]) && v < m[k]) { m[k] = v; (why[k] ??= []).push(say); } };
    if (!w.recovery_week) for (const k of END) { const g = gone[SP(k)], say = { run: 'run', bike: 'ride', swim: 'swim' }[SP(k)]; if (g && isNum(g.slot_minutes?.[k])) set(k, g.slot_minutes[k], `The ${say} repeats week ${g.week}, because ${weekSes(D, g.week).some(s => s.sport === SP(k)) ? `its long ${say} was left out` : `there was no ${say} that week`}`); }
    if (!w.recovery_week && ref && soon) {
      const K = Coach.weekCheck(D, ref.week, t), call = K?.call, all = K && (call ? call.go === 'hold' : K.verdict === 'hold'), rep = !K ? [] : all ? ['run', 'bike', 'swim'] : call ? call.sports : K.repeat.map(x => x.sp);
      for (const k of END) if (rep.includes(SP(k)) && !gone[SP(k)] && isNum(ref.slot_minutes?.[k])) { const lost = K.sports.find(x => x.sp === SP(k))?.lost; set(k, ref.slot_minutes[k], all ? `Week ${ref.week} asks for a hold, so the volume stays` : lost ? `The ${SP(k) === 'run' ? 'run' : 'ride'} repeats week ${ref.week}, because its long session was ${Coach.lostSay(lost)}` : `The ${SP(k) === 'bike' ? 'ride' : SP(k)} repeats week ${ref.week}`); }
      const L = best30(D, 'run', end, mins); if (L) set('long_run', Math.max(30, f5(L * (1 + Coach.WEEK.long / 100))), `At most ${Coach.WEEK.long}% longer than your longest run of the last 30 days (${Math.round(L)} min)`);
      const B = best30(D, 'bike', end, mins); if (B) set('long_ride', Math.max(40, f5(B + STEP.ride)), `At most ${STEP.ride} min longer than your longest ride of the last 30 days (${Math.round(B)} min)`);
      for (const [sp, k, v, low] of [['run', 'long_run', L, 30], ['bike', 'long_ride', B, 40]]) { const o = v ? null : best30(D, sp, end, mins, 90); if (o) set(k, Math.max(low, f5(o * BACK)), `No ${sp === 'run' ? 'run' : 'ride'} in the last 30 days, so it starts again at 80% of your longest before that (${Math.round(o)} min)`); }
    }
    const M = best30(D, 'swim', end, metres), M0 = M ? null : best30(D, 'swim', end, metres, 90), maxM = w.recovery_week || !soon || !(M || M0) ? 99999 : M ? mostM(M) : Math.max(1000, Math.floor(M0 * BACK / 100) * 100), css = numbers(D, w.start).css || 120;
    const swims = {}; for (const k of ['swim1', 'swim2']) if (isNum(m[k])) swims[k] = m[k];
    const fit = k => Math.round(swimSet(css, m[k], maxM, k === 'swim2').sec / 60);
    for (const k of Object.keys(swims)) { const v = fit(k); if (v < m[k] - 2) set(k, v, M ? `At most ${STEP.swimM} m more than your longest swim of the last 30 days (${M} m)` : `No swim in the last 30 days, so it starts again at 80% of your longest before that (${M0} m)`); else m[k] = v; }
    // The whole week against the last full one. Swims give way first, then the easy midweek session, never the long or the hard one.
    const hard = hardOf(D, n), total = () => sum(Object.values(m)), slots = (x, sp) => sum(END.filter(k => !sp || SP(k) === sp).map(k => x.slot_minutes?.[k]).filter(isNum)), planned = sp => sum(weekSes(D, ref.week).filter(s => s.sport === sp).map(planMin));
    // A sport that week left out counts with what the season plan had for it, like a session that was missed.
    const refMin = ref ? (weekSes(D, ref.week).length ? Coach.weekTotals(D, ref.week).planned + sum(Object.keys(gone).filter(sp => gone[sp]).map(sp => Math.max(0, slots(ref, sp) - planned(sp)))) : slots(ref)) : null, cap = !w.recovery_week && refMin ? Math.round(refMin * STEP.week) : null;
    if (cap) {
      const say = `The week may grow 10% over week ${ref.week} (${hm(refMin)})`, low = { swim2: 30, swim1: 30, midweek_run: 30, midweek_ride: 40, long_ride: 60 };
      const cut = k => { const v = SP(k) === 'swim' ? Math.round(swimSet(css, m[k] - 5, maxM, k === 'swim2').sec / 60) : m[k] - 5; if (v >= m[k] || v < low[k] - 4) return false; if (!(why[k] || []).includes(say)) (why[k] ??= []).push(say); m[k] = v; return true; };
      for (const group of [['swim2', 'swim1'], [...(hard.includes('run') ? [] : ['midweek_run']), ...(hard.includes('bike') ? [] : ['midweek_ride'])], ['long_ride']])
        for (let L = group.filter(k => isNum(m[k])); L.length && total() > cap;) { const k = L.reduce((b, x) => m[x] > m[b] ? x : b); if (!cut(k)) L = L.filter(x => x !== k); }
    }
    const changes = END.filter(k => why[k]?.length && m[k] !== was[k]).map(k => ({ slot: k, label: SLOT_SAY[k], from: was[k], to: m[k], why: why[k].join('. ') }));
    return { w, m, was, changes, total: total(), cap, ref: ref ? { week: ref.week, min: refMin } : null, soon, maxM, hard, strength: isNum(w.slot_minutes?.strength_each) ? w.slot_minutes.strength_each : 30 };
  }

  // ---------- putting sessions on days ----------
  // A small search over the week. The rules are walls: no blocked day, no swim on Saturday, at most two sessions a day, never the same sport two days running,
  // 48 hours between hard sessions, one long session a day, no legs the day before a key session. Among what is left, the plan closest to the usual week wins.
  const PREF = { swim1: 0, midweek_run: 1, legs: 1, swim2: 2, midweek_ride: 3, upper: 4, long_ride: 5, long_run: 6 };
  const LOSS = { long_run: 120, long_ride: 110, hard: 95, midweek_run: 62, midweek_ride: 60, swim1: 45, swim2: 38, upper: 26, legs: 24 }; // what it costs to leave a session out: swims and strength go first
  const itemOf = s => { const t = typeOf(s); return { sport: s.sport, type: t, min: s.planned_min || 0, hard: isHardT(t) && s.sport !== 'rings', long: isLongT(t), legs: t === 'strength_legs' || (isStrength(s) && LEGS.test(JSON.stringify(s.workout?.steps || ''))), brick: t === 'brick_run', s }; };
  const keyItem = x => x.hard || x.long;
  function clash(x, i, at) { // at(i): what is on day i, also just outside the week
    const day = at(i), near = [...at(i - 1), ...at(i + 1)];
    if (day.filter(y => !y.brick).length >= 2) return 'two sessions are already on that day';
    if ([...day, ...near].some(y => y.sport === x.sport && !y.brick && !x.brick)) return `${{ run: 'a run', bike: 'a ride', swim: 'a swim', rings: 'strength' }[x.sport] || x.sport} is on that day or next to it`;
    if (x.hard && [...day, ...near].some(y => y.hard)) return 'another hard session is less than 48 hours away';
    if (keyItem(x) && day.some(keyItem)) return 'another key session is on that day';
    if (x.legs && at(i + 1).some(keyItem)) return 'a key session follows the next day'; if (keyItem(x) && at(i - 1).some(y => y.legs)) return 'leg strength is the day before';
    return '';
  }
  function arrange(items, days, edge = {}) {
    const put = days.map(d => [...arr(d.fixed)]), at = i => i < 0 ? arr(edge.before) : i >= days.length ? arr(edge.after) : put[i], order = [...items].sort((a, b) => b.loss - a.loss);
    const cost = (x, i) => {
      const d = days[i], day = put[i].filter(y => !y.brick), work = d.dow < 5; let c = x.at != null ? (i === x.at ? 0 : 5 + Math.abs(i - x.at) * 3) : Math.abs(i - x.pref) * 2;
      if (day.length) c += day.some(y => y.sport === 'rings') !== (x.sport === 'rings') && (day.some(y => y.sport === 'swim') || x.sport === 'swim') ? .5 : 2;
      if (x.long && work) c += x.min > 75 ? 6 + (x.min - 75) / 10 : 4;
      if (x.sport === 'rings' && day.some(y => y.hard)) c += 4; if (x.hard && day.some(y => y.sport === 'rings')) c += 4;
      if (x.hard && at(i - 1).some(y => y.long)) c += 5; if (x.long && at(i + 1).some(y => y.hard)) c += 5; if (x.hard && at(i + 1).some(y => y.long)) c += 3; if (x.long && at(i - 1).some(y => y.hard)) c += 3;
      return c;
    };
    let best = { c: Infinity, pos: null }; const pos = {}, left = order.map((_, k) => 0);
    (function go(k, c) {
      if (c >= best.c) return; if (k === order.length) { best = { c, pos: { ...pos } }; return; }
      const x = order[k], opt = [], full = put.filter(L => L.filter(y => !y.brick).length >= 2).length; // a week squeezed into few days: the third and fourth double day cost more than a strength session or a swim
      for (let i = 0; i < days.length; i++) if (!days[i].off && !(x.sport === 'swim' && days[i].dow === 6) && !clash(x, i, at)) opt.push([cost(x, i) + (put[i].some(y => !y.brick) ? [0, 0, 22][full] ?? 45 : 0), i]);
      for (const [q, i] of opt.sort((a, b) => a[0] - b[0])) { put[i].push(x); pos[x.id] = i; go(k + 1, c + q); put[i].pop(); delete pos[x.id]; }
      pos[x.id] = null; go(k + 1, c + x.loss); delete pos[x.id];
    })(0, 0);
    return best.pos || {};
  }

  // ---------- a week, ready to send ----------
  const POOL_OPEN = [[810, 1260], [360, 1260], [360, 1260], [360, 1260], [360, 1260], [360, 1140], null]; // Sunday 13:30-21:00, Monday to Thursday 06:00-21:00, Friday 06:00-19:00, none on Saturday
  // Workdays in the evening, Friday and Saturday in the morning. On a day with two, the key one first and strength last.
  function clockDay(L, d) {
    let at = d >= 5 ? 480 : 1080; const rank = x => x.sport === 'rings' ? 3 : isKey(x) ? 0 : x.sport === 'swim' ? 1 : 2;
    for (const s of [...L].filter(x => x.type !== 'brick_run').sort((a, b) => rank(a) - rank(b))) {
      if (s.sport === 'swim' && POOL_OPEN[d]) at = Math.max(POOL_OPEN[d][0], Math.min(at, r5(POOL_OPEN[d][1] - s.planned_min - 10)));
      s.start = toClock(at); s.end = toClock(at + s.planned_min); at = r5(at + s.planned_min + 17);
      const b = L.find(x => x.type === 'brick_run'); if (s.type === 'long_ride' && b) { b.start = s.end; b.end = toClock(toMin(s.end) + b.planned_min); at += b.planned_min; }
    }
  }
  const edges = (D, a, b) => ({ before: arr(D.sessions).filter(s => s.date === shift(a, -1) && s.status !== 'skipped' && !isExtra(s)).map(itemOf), after: arr(D.sessions).filter(s => s.date === shift(b, 1) && s.status !== 'skipped' && !isExtra(s)).map(itemOf) });
  // The week the rules give. What the coach already wrote stays where it is, and only the missing sessions are added. o.off: dates you cannot train.
  function draft(D, n, t, o = {}) {
    const V = volume(D, n, t); if (!V) return null; const { w, m, hard } = V, a = w.start, b = w.end || shift(a, 6), off = new Set(arr(o.off)), have = weekSes(D, n).filter(s => !isExtra(s)), tests = testsOf(D, n);
    const slots = [], add = (slot, type, min, loss, pref, x = {}) => slots.push({ id: slot, slot, type, sport: SPORT[type], min, loss, pref, hard: isHardT(type), long: isLongT(type), legs: type === 'strength_legs', ...x });
    if (isNum(m.long_run)) add('long_run', 'long_run', m.long_run, LOSS.long_run, PREF.long_run);
    if (isNum(m.long_ride)) add('long_ride', 'long_ride', m.long_ride, LOSS.long_ride, PREF.long_ride);
    const hardRun = tests.includes('LTHR') || (hard.includes('run') && !(tests.includes('FTP') && hard.length < 2)), hardBike = !tests.includes('FTP') && hard.includes('bike') && !(tests.includes('LTHR') && hard.length < 2);
    if (isNum(m.midweek_run)) add('midweek_run', tests.includes('LTHR') ? 'lthr_test' : hardRun ? 'run_quality' : 'easy_run', tests.includes('LTHR') ? 50 : m.midweek_run, hardRun ? LOSS.hard : LOSS.midweek_run, PREF.midweek_run);
    if (isNum(m.midweek_ride)) add('midweek_ride', tests.includes('FTP') ? 'ftp_test' : hardBike ? 'bike_quality' : 'easy_ride', tests.includes('FTP') ? 50 : m.midweek_ride, tests.includes('FTP') || hardBike ? LOSS.hard : LOSS.midweek_ride, PREF.midweek_ride);
    if (isNum(m.swim1)) add('swim1', tests.includes('CSS') ? 'css_test' : 'swim', tests.includes('CSS') ? 32 : m.swim1, tests.includes('CSS') ? LOSS.hard : LOSS.swim1, PREF.swim1);
    if (isNum(m.swim2)) add('swim2', 'swim', m.swim2, LOSS.swim2, PREF.swim2, { far: true });
    const no = away(D, n); // no bike or no pool: volume() gave these no minutes
    add('legs', 'strength_legs', V.strength + 10, LOSS.legs, PREF.legs); add('upper', 'strength', V.strength, LOSS.upper, PREF.upper);
    // A session the coach wrote takes its slot, also when it was skipped: nothing is made up.
    const left = [...slots], used = have.filter(s => { const ty = typeOf(s), sp = s.sport, i = left.findIndex(x => x.type === ty), j = i >= 0 ? i : left.findIndex(x => x.sport === sp && !x.long && !isLongT(ty)); if (j < 0) return false; left.splice(j, 1); return true; });
    const days = Array.from({ length: 7 }, (_, i) => { const d = shift(a, i); return { date: d, dow: dow(d), off: off.has(d) || d < t, fixed: have.filter(s => s.date === d && s.status !== 'skipped').map(itemOf) }; });
    const pos = arrange(left, days, edges(D, a, b)), out = [], dropped = no.map(sp => { const K = END.filter(k => isNum(w.slot_minutes?.[k]) && (SP(k) === sp || (k === 'brick_run' && sp === 'bike'))); return { slot: sp, sport: sp, type: null, label: sp === 'swim' ? (K.length > 1 ? 'Both swims' : 'The swim') : `${K.filter(k => k !== 'brick_run').length > 1 ? 'Both rides' : 'The ride'}${K.includes('brick_run') ? ' and the brick run' : ''}`, min: sum(K.map(k => w.slot_minutes[k])), why: awayWhy(sp), away: true }; });
    for (const x of left) {
      const i = pos[x.id]; if (i == null) { dropped.push({ slot: x.slot, type: x.type, label: NAME[x.type], min: x.min, why: !days.some(d => !d.off) ? 'No free day left.' : x.sport === 'rings' || x.sport === 'swim' ? 'In a squeezed week strength and swims give way first.' : 'No day left that keeps the rules.' }); continue; }
      out.push({ ...make(D, x.type, { date: days[i].date, min: x.min, n, maxM: V.maxM, long: x.far }), draft: true, slot: x.slot, ...(V.changes.find(c => c.slot === x.slot) ? { change: V.changes.find(c => c.slot === x.slot) } : {}) });
      if (x.slot === 'long_ride' && isNum(m.brick_run)) out.push({ ...make(D, 'brick_run', { date: days[i].date, min: m.brick_run, n }), draft: true, slot: 'brick_run' });
    }
    for (const d of days) clockDay(out.filter(s => s.date === d.date), d.dow);
    out.sort((x, y) => (x.date + x.start).localeCompare(y.date + y.start));
    const moved = have.length ? [] : V.changes.map(c => ({ ...c, s: out.find(s => s.slot === c.slot) })).filter(c => c.s).map(({ s, ...c }) => ({ ...c, to: s.planned_min })).filter(c => c.to !== c.from);
    for (const s of out) if (s.change) { const c = moved.find(x => x.slot === s.slot); if (c) s.change = c; else if (s.planned_min === s.change.from) delete s.change; else s.change = { ...s.change, to: s.planned_min }; }
    return { n, a, b, w, sessions: out, have, used, dropped, changes: moved, tests, hard, total: sum(out.map(planMin)) + sum(have.map(planMin)), cap: V.cap, ref: V.ref, goal: isNum(w.target_hours) ? w.target_hours * 60 : null, outline: !V.soon, off: [...off].filter(d => d >= a && d <= b), away: no, notes: awayNotes(D, n) };
  }
  // What else changes in a week without a bike or a pool.
  function awayNotes(D, n, tests) {
    const no = away(D, n), out = []; if (!no.length) return out; const was = hardOf(D, n, true);
    if (!tests && no.includes('bike') && was.includes('bike')) out.push(was.length > 1 ? 'One hard session this week, the run' : 'The hard session was the ride’s turn, so the run takes it');
    for (const x of arr(D.tests)) if (x && !x.done && x.waits && no.includes(x.waits) && x.week > n && x.moved_from <= n) out.push(`The ${testName(x)} test waits for week ${x.week}`);
    return out;
  }

  // A day in the running week that is suddenly not free: where its sessions can go by the rules, and what is better left out. Nothing is ever made up twice.
  // only(s): which sessions may move. Without it all that are still planned. With no bike or no pool that week, what needs it is left out.
  function reflow(D, n, t, off, only) {
    const w = week(D, n); if (!w) return null; const a = w.start, b = w.end || shift(a, 6), O = new Set(arr(off)), no = away(D, n), all = weekSes(D, n).filter(s => !isExtra(s) && s.date >= a && s.date <= b), open = all.filter(s => s.status === 'planned' && s.date >= t && typeOf(s) && typeOf(s) !== 'brick_run' && (!only || only(s)));
    const needs = s => no.find(k => k === s.sport || (k === 'bike' && typeOf(s) === 'brick_run')), out = all.filter(s => s.status === 'planned' && s.date >= t && needs(s) && (!only || (only(s) && typeOf(s) !== 'brick_run')));
    const days = Array.from({ length: 7 }, (_, i) => { const d = shift(a, i); return { date: d, dow: dow(d), off: O.has(d) || d < t, fixed: all.filter(s => s.date === d && !out.includes(s) && !open.includes(s) && s.status !== 'skipped').map(itemOf) }; });
    const items = open.filter(s => !out.includes(s)).map((s, i) => { const x = itemOf(s), ty = x.type; return { ...x, id: 's' + i, at: Math.round((pd(s.date) - pd(a)) / 864e5), loss: (ty === 'long_run' ? LOSS.long_run : ty === 'long_ride' ? LOSS.long_ride : x.hard ? LOSS.hard : x.sport === 'run' ? LOSS.midweek_run : x.sport === 'bike' ? LOSS.midweek_ride : x.sport === 'swim' ? LOSS.swim1 : x.legs ? LOSS.legs : LOSS.upper) + 20 }; });
    const pos = arrange(items, days, edges(D, a, b)), moves = [], drops = out.map(s => ({ s, away: needs(s), why: awayWhy(needs(s)) }));
    for (const x of items) { const i = pos[x.id]; if (i == null) drops.push({ s: x.s }); else if (days[i].date !== x.s.date) moves.push({ s: x.s, to: days[i].date }); }
    return { n, off: [...O].sort(), away: no, moves, drops, notes: awayNotes(D, n, true), keep: open.length - moves.length - drops.length };
  }

  // ---------- the weeks the coach has not written ----------
  // There the app's own week is the plan, on every screen, until the coach writes one. It is worked out as of the week's first day, so it stays the same all week:
  // what was not logged is not asked for again. A day, the bike or the pool taken away later changes only what was still ahead. marks: { a day you can't train: the day you said so }.
  // A result that came without a plan gets the plan of the session it was (tie: how its laps find their steps).
  function standIn(D, t, marks, tie) {
    const byTime = (x, y) => (x.date + (x.start || '')).localeCompare(y.date + (y.start || '')), M = marks || {}; D.drafts = {}; D.sessions = arr(D.sessions).filter(s => !s.draft).sort(byTime); D.sessions.forEach(s => { delete s.now; });
    let day = false; // the running week is drafted without looking at today. What today leaves of its session counts from the next week on
    for (const w of arr(D.weeks)) {
      const n = w.week, a = w.start, b = w.end || shift(a, 6); if (a > t && !day) { day = true; Coach.settle(D, t); } if (!a || b < shift(t, -21) || a > shift(t, 7) || !Coach.unwritten(D, n) || (b < t && Coach.wrote(D, n).length)) continue;
      const res = weekSes(D, n).filter(s => !isExtra(s) && isDone(s) && (s.unplanned || (!isNum(s.planned_min) && !arr(s.workout?.steps).length)));
      const B = { ...D, sessions: D.sessions.filter(s => !res.includes(s)) }, mine = Object.keys(M).filter(d => d >= a && d <= b), run = a <= t, W = obj(obj(D.without)?.[n]) || {}, asOf = d => ({ ...obj(D.without), [n]: Object.fromEntries(Object.entries(W).filter(([, v]) => v && v <= d)) }); if (run) B.without = asOf(a);
      const dr = draft(B, n, run ? a : t, { off: run ? mine.filter(d => M[d] <= a) : mine }); if (!dr || !(dr.sessions.length || dr.dropped.length)) continue;
      if (run) for (const day of [...new Set([...mine.map(d => M[d]), ...away(D, n).map(k => W[k])].filter(d => d > a))].sort()) rearrange(dr, reflow({ ...B, without: asOf(day), sessions: [...B.sessions, ...dr.sessions] }, n, day, mine.filter(d => M[d] <= day), s => s.draft));
      if (run) dr.notes = [...new Set([...dr.notes, ...awayNotes(D, n, true)])];
      dr.did = [];
      for (const r of res) {
        const m = sesMin(r) || 0, off = x => Math.abs(pd(x.date) - pd(r.date)) / 864e5, near = x => Math.abs((x.planned_min || 0) - m), same = dr.sessions.filter(x => x.sport === r.sport);
        const x = same.filter(x => x.date === r.date && m >= x.planned_min * .25).sort((p, q) => near(p) - near(q))[0] || same.filter(x => m >= x.planned_min * .6 && m <= x.planned_min * 1.7).sort((p, q) => off(p) - off(q) || near(p) - near(q))[0]; if (!x) continue;
        const { draft: _, slot, change, status, date, start, end, actual, review, ...plan } = x, k = { ...r, ...plan, adopted: true, ...(date !== r.date ? { moved_from: date } : {}) }; delete k.unplanned;
        const y = tie ? tie(k) : k; dr.sessions.splice(dr.sessions.indexOf(x), 1); dr.did.push(y); D.sessions[D.sessions.indexOf(r)] = y;
      }
      D.drafts[n] = dr; D.sessions.push(...dr.sessions);
    }
    D.sessions.sort(byTime);
    return D;
  }
  // The moves of a day off, carried out on a draft. A brick run goes with its ride.
  function rearrange(dr, R) {
    if (!R) return; const brick = s => s.type === 'long_ride' ? dr.sessions.find(x => x.type === 'brick_run' && x.date === s.date) : null;
    const to = R.moves.map(m => [m, brick(m.s)]); for (const [m, k] of to) { m.s.date = m.to; if (k) k.date = m.to; }
    for (const { s, why } of R.drops) { const k = brick(s); dr.sessions = dr.sessions.filter(x => x !== s && x !== k); dr.dropped.push({ slot: s.slot, type: s.type, label: NAME[s.type], min: s.planned_min, why: why || 'No day left that keeps the rules.', ...(why ? { away: true } : {}) }); }
    dr.away = [...new Set([...dr.away, ...R.away])];
    for (const d of new Set(to.map(([m]) => m.to))) clockDay(dr.sessions.filter(s => s.date === d), dow(d));
    dr.off = [...new Set([...dr.off, ...R.off])].filter(d => d >= dr.a && d <= dr.b).sort();
  }

  // ---------- the coach's week against the rules ----------
  function audit(D0, n, t) {
    const D = Coach.own(D0), w = week(D, n); if (!w) return []; const a = w.start, b = w.end || shift(a, 6), out = [], add = (s, text) => out.push({ id: s ? sesId(s) : null, s, text });
    const all = arr(D.sessions).filter(s => s.date >= shift(a, -1) && s.date <= shift(b, 1) && s.status !== 'skipped' && !isExtra(s)), P = weekSes(D, n).filter(s => s.status === 'planned' && s.date >= t && !isExtra(s)), name = s => s.title || NAME[typeOf(s)] || s.sport, on = d => all.filter(s => s.date === d).map(itemOf);
    for (const s of P) {
      if (asWritten(s)) continue; // you asked for it just so
      const x = itemOf(s), near = d => on(d).filter(y => y.s !== s), day = near(s.date), prev = near(shift(s.date, -1)), next = near(shift(s.date, 1)), d = dow(s.date), m0 = toMin(s.start), say = y => `${name(y.s)} (${dDay(y.s.date)})`;
      if (s.sport === 'swim' && d === 6) add(s, `${name(s)} is on Saturday. No swims on Saturday`);
      else if (s.sport === 'swim' && m0 != null && POOL_OPEN[d] && (m0 < POOL_OPEN[d][0] || m0 + (s.planned_min || 30) > POOL_OPEN[d][1])) add(s, `${name(s)} at ${s.start}: the pool is open ${toClock(POOL_OPEN[d][0])}-${toClock(POOL_OPEN[d][1])} that day`);
      const same = prev.find(y => y.sport === s.sport && !y.brick && !x.brick); if (same) add(s, `${name(s)} comes the day after ${say(same)}. Not the same sport two days in a row`);
      const hard = x.hard && [...day, ...prev].find(y => y.hard); if (hard) add(s, `${name(s)} is less than 48 hours after ${say(hard)}`);
      if (day.filter(y => !y.brick).length >= 2 && !x.brick && day.every(y => sesId(y.s) < sesId(s))) add(s, `${dDay(s.date)} has ${day.length + 1} sessions. Two is the most`);
      if (x.legs && next.some(keyItem)) add(s, `${name(s)} loads the legs the day before ${say(next.find(keyItem))}`);
      if (x.long && s.sport === 'bike' && isNum(s.planned_min)) { const B = best30(D, 'bike', s.date, mins); if (B && s.planned_min > B + STEP.ride + 2) add(s, `${name(s)} is ${Math.round(s.planned_min - B)} min longer than any ride of the last 30 days. The rule is up to ${STEP.ride}`); }
      if (s.sport === 'run' && s.date > shift(t, 7)) { const j = Coach.longJump(D, s); if (j) add(s, `${name(s)} is ${j.over}% longer than any run in the 30 days before it (${j.min} min). The rule is up to ${Coach.WEEK.long}%`); } // the next 7 days are in Coach.dataCheck
      if (s.sport === 'swim' && !isTest(s) && !w.recovery_week) { const M = best30(D, 'swim', s.date, metres), v = metres(s); if (M && v && v > M + STEP.swimM + 50) add(s, `${name(s)} is ${v - M} m longer than any swim of the last 30 days. The rule is up to ${STEP.swimM}`); }
    }
    const W = weekSes(D, n).filter(s => !isExtra(s)), have = W.filter(s => s.status !== 'skipped' || s.date < t), cnt = sp => have.filter(s => s.sport === sp && typeOf(s) !== 'brick_run').length;
    if (P.length && W.length >= 4 && t <= shift(a, 1)) { // judged as a whole only before it starts, and not while it is half written
      const want = [['run', 2, 'run'], ['bike', 2, 'ride'], ['swim', 2, 'swim'], ['rings', 2, 'strength session']];
      for (const [sp, k, say] of want) { const c = cnt(sp); if (away(D, n).includes(sp)) continue; if (c < k) add(null, `Week ${n} has ${c ? `only ${plural(c, say)}` : `no ${say}`}, the plan is ${k}`); else if (sp === 'run' && c > k) add(null, `Week ${n} has ${c} runs, the plan is ${k}`); }
      const H = hardOf(D, n), q = have.filter(s => isHardT(typeOf(s)) && s.sport !== 'swim' && !/brick/i.test(s.title || '')), tst = testsOf(D, n);
      if (w.recovery_week && q.some(s => !isTest(s))) add(q.find(s => !isTest(s)), `Week ${n} is a recovery week, but ${name(q.find(s => !isTest(s)))} is a hard session`);
      else if (!w.recovery_week && !q.length) add(null, `Week ${n} has no hard session. By turns it is the ${H.map(x => x === 'run' ? 'run' : 'ride').join(' and the ')}`);
      else if (H.length === 1 && q.filter(s => !isTest(s)).length > 1) add(null, `Week ${n} has ${q.length} hard sessions, the plan is one`);
      if (have.filter(isTest).length >= 3) add(null, `Week ${n} has three all-out tests. Move the run test to the week after`);
      for (const k of tst) if (!have.some(s => new RegExp(k, 'i').test(s.title || '') && isTest(s))) add(null, `The ${k} test is due in week ${n}, but it is not planned`);
      const V = volume(D, n, t), T = sum(W.map(planMin)); if (V?.cap && T > V.cap * 1.03) add(null, `Week ${n} has ${hm(T)} planned, ${Math.round((T / V.ref.min - 1) * 100)}% more than week ${V.ref.week}. The rule is up to 10%`);
    }
    return out;
  }

  // ---------- filling in and putting right ----------
  const sumSteps = (D, s, st) => { let m = 0; for (const x of st) { const n = isNum(x.reps) && x.reps > 1 ? x.reps : 1, p = [...String(x.pace || (['warmup', 'cooldown', 'recovery'].includes(x.kind) ? '' : s.workout?.targets?.pace || '')).matchAll(/(\d{1,2}):(\d\d)/g)].slice(0, 2).map(y => +y[1] * 60 + +y[2]), one = isNum(x.min) ? x.min : isNum(x.sec) ? x.sec / 60 : isNum(x.m) && p.length && s.sport === 'swim' ? x.m / 100 * avg(p) / 60 : null; if (one == null) return null; m += one * n + (Coach.secOf(x.rest_sec) ?? Coach.secOf(x.rest) ?? 0) / 60 * (n - 1); } return m || null; };
  const SLOT_OF = { long_run: 'long_run', easy_run: 'midweek_run', run_quality: 'midweek_run', brick_run: 'brick_run', easy_ride: 'midweek_ride', bike_quality: 'midweek_ride', long_ride: 'long_ride', swim: 'swim1' };
  const SHORT = '2027-01-01'; // rows may be short from this day on. In older ones a missing step was never planned
  const asWritten = s => s?.force?.plan === true && typeof s.force.why === 'string' && !!s.force.why.trim();
  // A planned row may be as short as date, start, sport, type and minutes. The library adds the rest, in the zones of that day.
  // The coach's own words always stay. Only two things are put right: a heart-rate range that is not ours any more, and a swim time that is not the sum of its sets. With force: { plan: true } not even those.
  function complete(D, s, t) {
    if (!s || isExtra(s) || s.draft) return s; const type = typeOf(s), ahead = s.status === 'planned' && s.date >= t; if (!type) return s;
    // A short row keeps its steps when it is over, so the result has something to stand beside.
    if (!ahead) { if (!isNum(s.planned_min) || arr(s.workout?.steps).filter(Boolean).length || s.date < SHORT) return s; const l = make(D, type, { date: s.date, start: s.start, min: s.planned_min, n: weekOfSes(D, s), reps: s.reps, long: /\b(?:long|continuous)\b/i.test(s.title || '') }); return Coach.tidySession({ ...s, title: s.title || l.title, workout: { ...l.workout, ...Object.fromEntries(Object.entries(obj(s.workout) || {}).filter(([, v]) => v != null && !(Array.isArray(v) && !v.length))) }, ...(!isNum(s.planned_km) && isNum(l.planned_km) ? { planned_km: l.planned_km } : {}) }); } // and its laps are tied to those steps
    const W0 = obj(s.workout) || {}, st0 = arr(W0.steps).filter(Boolean), n = weekOfSes(D, s), w = week(D, n), auto = [...arr(s.auto)], fixed = [...arr(s.fixed)], r = { ...s }, N = numbers(D, s.date);
    const told = isNum(s.planned_min) ? s.planned_min : st0.length ? sumSteps(D, s, st0) : null, slot = isNum(w?.slot_minutes?.[SLOT_OF[type]]) ? w.slot_minutes[SLOT_OF[type]] : isStrengthT(type) ? (w?.slot_minutes?.strength_each || 30) + (type === 'strength_legs' ? 10 : 0) : 40;
    const bare = !st0.length, M = type === 'swim' && bare && !s.reps && !w?.recovery_week ? best30(D, 'swim', w?.start || s.date, metres) : null, lib = make(D, type, { date: s.date, start: s.start, min: told || slot, n, reps: s.reps, ...(M ? { maxM: mostM(M) } : {}), long: /\b(?:long|continuous)\b/i.test(s.title || '') }), put = (k, v, say) => { r[k] = v; if (say) auto.push(say); };
    if (!s.title) put('title', lib.title, null);
    if (!isNum(s.planned_min)) put('planned_min', bare ? lib.planned_min : Math.round(told), told ? 'the planned time, from the steps' : 'the planned time, from the season plan');
    if (bare && s.sport === 'swim' && isNum(s.planned_min) && Math.abs(lib.planned_min - s.planned_min) > 2) { r.planned_min = lib.planned_min; if (M && lib.planned_km * 1000 >= mostM(M) - 50 && lib.planned_min < s.planned_min) fixed.push(`planned time ${s.planned_min} min is now ${lib.planned_min}: at most ${STEP.swimM} m more than your longest swim of the last 30 days (${M} m)`); }
    const W = { ...W0 }, need = [];
    if (bare) { W.steps = lib.workout.steps; W.targets = obj(W0.targets) || lib.workout.targets; need.push('the steps'); if (!arr(W0.notes).length) W.notes = lib.workout.notes; if (!isNum(s.planned_km) && isNum(lib.planned_km)) r.planned_km = lib.planned_km; if (lib.why) r.why = lib.why; if (lib.reps) r.reps = lib.reps; }
    if (!W0.goal) { W.goal = lib.workout.goal; need.push('the goal'); }
    if (!arr(W0.conditions).length) { W.conditions = lib.workout.conditions; need.push('what changes on a yellow or red morning'); }
    if (!W0.garmin && lib.workout.garmin && bare) { W.garmin = `IRONMAN AI W${n ?? ''} ${r.title}`.replace('W ', ''); }
    if (need.length) auto.push(list(need));
    // Ranges from before the threshold test, or above the caps we agreed.
    const soft = x => ['warmup', 'cooldown', 'recovery', 'drills'].includes(x.kind), rg = h => `${h[0] ?? ''}-${h[1]}`.replace(/^-/, 'up to ');
    const right = (want, bad, say) => { let old = null; const go = h => { if (!Array.isArray(h) || !isNum(h[1]) || !bad(h)) return h; old = rg(h); return want; }; if (!bare) W.steps = arr(W.steps).map(x => x && !soft(x) && Array.isArray(x.hr_bpm) ? { ...x, hr_bpm: go(x.hr_bpm) } : x); if (obj(W.targets) && Array.isArray(W.targets.hr_bpm)) W.targets = { ...W.targets, hr_bpm: go(W.targets.hr_bpm) }; if (old) { const re = new RegExp(`\\b${old.replace('up to ', '').replace('-', '\\s*[-–]\\s*')}\\b`, 'g'), sw = v => typeof v === 'string' ? v.replace(re, rg(want).replace('up to ', '')) : v; W.goal = sw(W.goal); W.steps = arr(W.steps).map(x => x ? { ...x, text: sw(x.text) } : x); r.description = sw(r.description); fixed.push(`heart rate ${old} is now ${rg(want)}: ${say}`); } };
    const asIs = asWritten(s);
    if (!asIs && (type === 'easy_run' || type === 'long_run') && N.easy) right(N.easy, h => h[1] < N.easy[0] || h[1] > N.easy[1] + 1, 'your easy range');
    if (!asIs && type === 'run_quality' && N.rep) right(N.rep, h => h[1] > N.rep[1] + 1 && h[1] < N.lthr + 15, 'the cap for hard reps');
    if (!asIs && (type === 'easy_ride' || type === 'long_ride') && N.cap) right([null, N.cap], h => h[1] > N.cap, 'the cap for easy rides');
    if (!asIs && type === 'swim' && !bare) { const m = sumSteps(D, { ...s, workout: W }, arr(W.steps).filter(Boolean)); if (m && isNum(s.planned_min) && Math.abs(m - s.planned_min) > 2) { fixed.push(`planned time ${s.planned_min} min is now ${Math.round(m)}: the sum of the sets`); r.planned_min = Math.round(m); } }
    if (!r.end && toMin(r.start) != null) r.end = toClock(toMin(r.start) + r.planned_min);
    r.workout = W; if (auto.length) r.auto = auto; if (fixed.length) r.fixed = fixed;
    return auto.length || fixed.length ? Object.assign(r, { own: s.own || s }) : r;
  }

  // ---------- food target ----------
  // What a day will burn: resting, everyday movement, and each session at what the same kind of session really cost you lately.
  const KCAL = { rest: 2000, base: 230, run: 12.5, bike: 8.3, swim: 6.5, rings: 7, hike: 4.3, climb: 4, mobility: 1.5 }; // used until your own days and sessions say better
  const bmrOf = n => n.kcal_bmr ?? n.resting_kcal, restOf = (D, date) => Math.max(0, ...arr(D.daily).filter(x => x.date < date && x.nutrition).map(x => bmrOf(x.nutrition)).filter(v => v > 1200 && v < 3200).slice(-21)) || KCAL.rest; // the last three weeks that have it, however long ago
  function burnRate(D, s) {
    const g = x => x.sport === 'run' || x.sport === 'bike' ? (['quality', 'test'].includes(kindOf(x)) && !x.now?.easy ? 'hard' : 'easy') : x.sport, L = arr(D.sessions).filter(o => o !== s && o.sport === s.sport && isDone(o) && o.date < s.date && o.date >= shift(s.date, -60) && g(o) === g(s) && isNum(o.actual.calories) && sesMin(o) >= 10).slice(-6);
    const rm = restOf(D, s.date) / 1440; return L.length >= 3 ? median(L.map(o => Math.max(0, o.actual.calories / sesMin(o) - rm))) : KCAL[s.sport] ?? 5;
  }
  // What a session added to its day, without the resting calories of those minutes.
  const netOf = (s, rest) => Math.max(0, s.actual.calories - sesMin(s) * rest / 1440);
  // Everyday movement: what you burned beyond rest and training, as the average of the last 30 days. Training days and rest days each have their own, once there are four of that kind.
  // A day with a session whose calories are missing tells nothing. Gives { v, of }, of: whose average it is.
  function moveOf(D, date, rest, over) {
    const L = arr(D.daily).filter(x => x.date < date && x.date >= shift(date, -30) && isNum(x.nutrition?.kcal_out)).map(x => {
      const S = arr(D.sessions).filter(s => s.date === x.date && isDone(s)); if (S.some(s => !isNum(s.actual?.calories) || !isNum(sesMin(s)))) return null;
      const own = bmrOf(x.nutrition), r = own > 1200 && own < 3200 ? own : rest; return { on: S.length > 0, v: x.nutrition.kcal_out - r - sum(S.map(s => netOf(s, r))) };
    }).filter(x => x && isNum(x.v));
    if (L.length < 7) return null;
    const on = arr(D.sessions).some(s => s.date === date && s.status !== 'skipped' && s.status !== 'moved' && s.now?.min !== 0 && !(over && !isDone(s))), K = L.filter(x => x.on === on), own = K.length >= 4;
    return { v: Math.max(0, Math.round(avg((own ? K : L).map(x => x.v)))), of: own ? (on ? 'training days' : 'rest days') : '' };
  }
  // A session of today counts with the minutes this morning and your answer leave it. over: the day has passed, so a session that never came asked for no food.
  function foodTarget(D, date, over) {
    const rest = restOf(D, date), own = moveOf(D, date, rest, over), move = own?.v ?? KCAL.base, T = arr(D.daily).filter(x => x.date < date && isNum(x.nutrition?.targets?.protein_g)).reduce((a, x) => !a || x.date > a.date ? x : a, null)?.nutrition.targets; // what the coach last asked for holds
    const P = T?.protein_g ?? 150, F = isNum(T?.fat_g) ? T.fat_g : 80, parts = [];
    for (const s of arr(D.sessions).filter(x => x.date === date && x.status !== 'skipped' && x.status !== 'moved' && !(over && !isDone(x)))) { const m = isDone(s) ? sesMin(s) : Coach.aheadMin(s); if (!isNum(m) || (!m && s.now)) continue; parts.push({ name: s.now ? `${String(s.title || s.sport).replace(/\s+\d+$/, '')} ${m} min` : s.title || s.sport, kcal: Math.round(isDone(s) && isNum(s.actual.calories) ? netOf(s, rest) : m * burnRate(D, s)) }); }
    const kcal = Math.round(rest + move + sum(parts.map(x => x.kcal)));
    return { kcal_in: kcal, kcal_out_expected: kcal, protein_g: P, fat_g: F, carbs_g: Math.max(0, Math.round((kcal - P * 4 - F * 9) / 4)), balance_kcal: 0, kcal_basis: [`${Math.round(rest)} resting`, `${move} moving around${own ? ` (30-day average${own.of ? ` of ${own.of}` : ''})` : ''}`, ...parts.map(x => `${x.name} ${x.kcal}`)].join(' + '), by: 'site' };
  }

  // The morning as one number from 0 to 100, next to the colour the rules give: 100 minus what each measure takes off.
  const SCORE = { green: [75, 100, 0], yellow: [50, 74, 10], red: [10, 49, 12] };
  function scoreOf(D, x) {
    const f = Coach.ruleFlag(D, x), B = SCORE[x?.readiness_flag] || SCORE[f?.flag]; if (!f || !B) return null;
    const c = Coach.checks(D, x), off = (v, max) => Math.round(Math.max(0, Math.min(max, v)));
    const v = 100 - B[2] - (isNum(x.sleep_hours) ? off((7.5 - x.sleep_hours) * 8, 24) : 0) - (isNum(x.sleep_score) ? off((85 - x.sleep_score) * .35, 16) : 0) - (isNum(x.hrv_overnight_ms) ? off(((isNum(x.hrv_base_low) ? x.hrv_base_low : Coach.ready(D).hrv_base_low) + 4 - x.hrv_overnight_ms) * 1.6, 20) : 0) - (isNum(x.rhr_bpm) && isNum(c.rhr14) ? off((x.rhr_bpm - c.rhr14) * 3, 18) : 0) - (c.bed === 'warn' ? 6 : 0);
    return Math.max(B[0], Math.min(B[1], v));
  }

  // The sessions as full ones, whatever the coach left out of the row.
  function steps(D, t) {
    try { spreadTests(D, t); } catch (e) { /* the coach's own list stays */ }
    D.sessions = arr(D.sessions).map(s => { try { return complete(D, s, t); } catch (e) { return s; } });
    return D;
  }
  // Everything the app fills in by itself, in one pass after the coach's data was read. Can run twice. o: off (days you can't train) and tie, both for standIn.
  function fill(D, t, o = {}) {
    steps(D, t); try { standIn(D, t, o.off, o.tie); } catch (e) { D.drafts = {}; D.sessions = arr(D.sessions).filter(s => !s.draft); }
    Coach.settle(D, t);
    for (const x of arr(D.daily)) if (x && x.date >= '2026-12-22' && !isNum(x.readiness_score)) { const v = scoreOf(D, x); if (v != null) { x.readiness_score = v; x.score_by = 'site'; } }
    for (const s of arr(D.sessions)) if (s.date >= SHORT && s.date <= t) { const g = grade(D, s); if (g) s.grade = g; else delete s.grade; }
    const back = shift(t, -60), from = back > SHORT ? back : SHORT, to = shift(t, 7), by = Object.fromEntries(arr(D.daily).map(x => [x.date, x]));
    for (let d = from < t ? from : t; d <= to; d = shift(d, 1)) {
      // A day that is over keeps the coach's target. Without one it gets what its sessions called for.
      if (d < t) { const n = obj(by[d]?.nutrition), T = obj(n?.targets); if (n && !(T && (isNum(T.kcal_in) || isNum(T.protein_g)) && T.by !== 'site')) by[d].nutrition = { ...n, targets: foodTarget(D, d, true) }; continue; }
      const x = by[d], T = obj(x?.nutrition?.targets), own = T && isNum(T.kcal_in) && T.by !== 'site', tg = foodTarget(D, d), P = T?.protein_g, F = T?.fat_g;
      if (!x && !arr(D.sessions).some(s => s.date === d && s.status !== 'skipped') && d > t) continue;
      const kcal = tg.kcal_in, p = P ?? tg.protein_g, f = F ?? tg.fat_g, out = { ...(T || {}), ...tg, kcal_in: kcal, kcal_out_expected: kcal, protein_g: p, fat_g: f, carbs_g: Math.max(0, Math.round((kcal - p * 4 - f * 9) / 4)), ...(own ? { was: T.was ?? T.kcal_in } : {}) };
      if (x) x.nutrition = { ...(obj(x.nutrition) || {}), targets: out }; else { const y = { date: d, nutrition: { targets: out } }; D.daily.push(y); by[d] = y; }
    }
    D.daily.sort((a, b) => String(a.date).localeCompare(String(b.date)));
    return D;
  }
  const autoList = (D, t) => arr(D.sessions).filter(s => s.date >= t && s.status === 'planned' && !s.draft).flatMap(s => [...arr(s.fixed).map(x => ({ id: sesId(s), s, fixed: true, text: cap1(x) })), ...(arr(s.auto).length ? [{ id: sesId(s), s, fixed: false, text: `Filled in ${list(s.auto)}` }] : [])]);

  // ---------- a done session against its plan, without waiting for the coach ----------
  function judge(D, s) {
    if (!isDone(s) || isExtra(s)) return null; const a = s.actual, m = sesMin(s), p = s.planned_min, k = kindOf(s), facts = [], put = (ok, text) => facts.push({ ok, text });
    let verdict = 'on_target', score = 9; const N = numbers(D, s.date), Z = zonesAt(D, s.sport, s.date), st = arr(s.workout?.steps).filter(Boolean), soft = x => ['warmup', 'cooldown', 'recovery', 'drills'].includes(x?.kind);
    const want = s.sport === 'swim' ? sum(st.map(x => (isNum(x.m) ? x.m : 0) * (x.reps > 1 ? x.reps : 1))) || (isNum(s.planned_km) ? s.planned_km * 1000 : 0) : 0, got = isNum(a.km) ? Math.round(a.km * 1000) : null, share = want && got ? got / want : isNum(p) && p > 0 && isNum(m) ? m / p : null, least = k === 'test' ? .6 : .8;
    if (share != null) put(share >= .9 || k === 'test' && share >= least ? true : share >= least ? null : false, want && got ? `${got.toLocaleString('en-US')} of ${want.toLocaleString('en-US')} m` : `${Math.round(m)} of ${Math.round(p)} min`);
    if (isStrength(s) || k === 'test') { if (share != null && share < least) { verdict = 'partial'; score = Math.max(3, Math.round(share * 9)); } else if (isStrength(s) && share > 1.45) { verdict = 'harder'; score = 7; } return { verdict, score, facts, by: 'site' }; }
    const work = arr(a.laps).filter(l => l && (isNum(l.step) ? st[l.step - 1] && !soft(st[l.step - 1]) : /^(rep|set|\d+ ?x)/i.test(l.label || ''))), tgt = l => (isNum(l.step) && st[l.step - 1]) || st.find(x => !soft(x)) || {};
    const grade = (L, val, want, tol, say) => { const r = L.map(l => { const v = val(l), g = want(l); return isNum(v) && g ? (v > g[1] + tol ? 1 : isNum(g[0]) && v < g[0] - tol ? -1 : 0) : null; }).filter(x => x != null); if (!r.length) return null; const over = r.filter(x => x > 0).length, under = r.filter(x => x < 0).length, hit = r.length - over - under; put(hit >= r.length * .6, say(hit, r.length, over, under)); return { over, under, hit, n: r.length }; };
    let g = null;
    if (k === 'quality' && s.sport === 'run') g = grade(work, l => l.avg_hr, l => two(tgt(l).hr_bpm) || (Array.isArray(tgt(l).hr_bpm) ? tgt(l).hr_bpm : N.rep), 1, (h, n, o) => `${h} of ${n} reps in the heart-rate range${o ? `, ${o} above it` : ''}`);
    else if (k === 'quality' && s.sport === 'bike') g = grade(work, l => l.avg_power, l => two(tgt(l).power_w) || two(s.workout?.targets?.power_w), 4, (h, n, o, u) => `${h} of ${n} reps on power${o ? `, ${o} above` : ''}${u ? `, ${u} below` : ''}`);
    else if (s.sport === 'swim') { const sec = v => { const q = [...String(v || '').matchAll(/(\d{1,2}):(\d\d)/g)].slice(0, 2).map(y => +y[1] * 60 + +y[2]).sort((x, y) => x - y); return q.length ? [q[0], q[q.length - 1]] : null; }, per = l => isNum(l.m) && isNum(l.sec) && l.m > 0 ? l.sec / l.m * 100 : null, r = grade(work.filter(l => (sec(tgt(l).pace)?.[0] ?? 999) < (N.css || 120) + 12), per, l => sec(tgt(l).pace), 3, (h, n, o, u) => `${h} of ${n} sets on pace${u ? `, ${u} faster` : ''}${o ? `, ${o} slower` : ''}`); g = r && { ...r, over: r.under, under: r.over }; }
    else if (s.sport === 'run' || s.sport === 'bike') {
      const cap = s.sport === 'run' && N.easy ? N.easy[1] : Z.cap, hr = a.avg_hr; if (isNum(cap) && isNum(hr)) { const L = arr(a.laps).filter(l => l && isNum(l.avg_hr) && isNum(l.sec)), over = sum(L.filter(l => l.avg_hr > cap + 1).map(l => l.sec)) / 60, tot = sum(L.map(l => l.sec)) / 60; g = { over: hr > cap + 1 ? 1 : 0, under: 0, n: 1, hit: hr > cap + 1 ? 0 : 1 }; put(hr <= cap + 1, `Average heart rate ${Math.round(hr)}, the easy cap is ${cap}`); if (tot && over >= 5 && hr <= cap + 1) put(null, `${Math.round(over)} of ${Math.round(tot)} min above ${cap}`); }
      const dr = k === 'long' || m >= 45 ? Coach.driftOf(s) : null; if (isNum(dr)) put(dr < Coach.DRIFT.good, `Heart rate drifted ${dr}% against pace, under ${Coach.DRIFT.good}% is good`);
    }
    if (g && g.over > g.n / 2) { verdict = 'harder'; score = 7; } else if (g && g.under > g.n / 2) { verdict = 'easier'; score = 7; }
    if (share != null && share < least) { verdict = 'partial'; score = Math.min(score, Math.max(3, Math.round(share * 9))); } else if (facts.some(f => f.ok === false) && score === 9) score = 8;
    return { verdict, score, facts, by: 'site' };
  }

  // The verdict and the score of a done session: the coach's, and what the coach left out from the numbers. Null without a plan to hold it against.
  const VERDICTS = ['on_target', 'harder', 'easier', 'partial', 'missed'];
  function grade(D, s) {
    if (!isDone(s) || isExtra(s)) return null; const r = obj(s.review), v = VERDICTS.includes(r?.verdict) ? r.verdict : null; if (v && isNum(r.score)) return { verdict: v, score: r.score, by: 'coach' };
    const J = judge(D, s); if (!J?.facts.length) return v ? { verdict: v, score: null, by: 'coach' } : null;
    return v ? { verdict: v, score: v === J.verdict ? J.score : null, by: 'coach' } : { verdict: J.verdict, score: J.score, by: 'site' };
  }

  // ---------- the season ----------
  const PHASE = {
    're-base': { aim: 'Get steady again from your real level, then add a little every week.', how: ['One hard session a week, runs and rides in turns', 'The long run and the long ride grow about 5 min a week', 'Tests set your zones, so easy is really easy'] },
    'aerobic-base': { aim: 'Make the engine bigger. Most of the time is easy, and the long sessions carry the growth.', how: ['Long sessions grow step by step toward two hours', 'Still one hard session a week', 'Eating during long sessions becomes a habit'] },
    build: { aim: 'Learn to hold your effort when you are already tired.', how: ['Two hard sessions a week, one run and one ride', 'A short run straight after the long ride', 'Open water when the sea is warm enough'] },
    'ironman-specific': { aim: 'Practise the day itself: long, steady and well fed.', how: ['The long ride grows to five hours', 'The run after the ride gets longer', 'Practise 60 to 90 g of carbs an hour'] },
    absorb: { aim: 'Let the work sink in, and see what the year gave you.', how: ['Clearly less volume, a little speed stays', 'Tests show the progress'] }
  };
  const phaseText = id => PHASE[id] || (/spec/i.test(id || '') ? PHASE['ironman-specific'] : /build/i.test(id || '') ? PHASE.build : /taper|absorb/i.test(id || '') ? PHASE.absorb : /base/i.test(id || '') ? PHASE['aerobic-base'] : null);
  const LINES = { hours: ['Hours', w => isNum(w.target_hours) ? Math.round(w.target_hours * 60) : null], long_run: ['Long run', w => w.slot_minutes?.long_run], long_ride: ['Long ride', w => w.slot_minutes?.long_ride], swim: ['Swim', w => { const m = w.slot_minutes || {}; return isNum(m.swim1) || isNum(m.swim2) ? (m.swim1 || 0) + (m.swim2 || 0) : null; }] };
  const didWeek = (D, w, key) => { const L = weekSes(D, w.week).filter(isDone); if (key === 'hours') return sum(L.map(Coach.doneMin)); if (key === 'swim') return sum(L.filter(s => s.sport === 'swim').map(s => sesMin(s) || 0)); const sp = key === 'long_run' ? 'run' : 'bike', v = L.filter(s => s.sport === sp && !isTest(s)).map(sesMin).filter(isNum); return v.length ? Math.max(...v) : 0; };
  // One curve of the season: the plan for every week, and what was really done in the weeks that started.
  function curve(D, key, t) { const f = LINES[key][1]; return arr(D.weeks).map(w => ({ week: w.week, start: w.start, phase: w.phase, rec: !!w.recovery_week, plan: isNum(f(w)) ? f(w) : null, did: w.start && w.start <= t ? didWeek(D, w, key) : null })); }
  // The first time something new happens: a distance, a kind of session, a phase. Weeks that share a date are one entry.
  function milestones(D, t) {
    const W = arr(D.weeks), by = new Map(), add = (w, kind, text, sport) => { if (!by.has(w.week)) by.set(w.week, { week: w.week, start: w.start, end: w.end || shift(w.start, 6), items: [] }); by.get(w.week).items.push({ kind, text, sport }); }, first = (f, v) => W.find(w => isNum(f(w)) && f(w) >= v), hrs = v => v % 60 ? hm(v) : `${v / 60}-hour`;
    arr(D.phases).forEach((p, i) => { const w = W.find(x => x.week === p.week_from); if (w && i) add(w, 'phase', `${p.name} begins`); });
    for (const v of [90, 120, 150]) { const w = first(LINES.long_run[1], v); if (w) add(w, 'run', `First ${hrs(v)} run`, 'run'); }
    for (const v of [90, 120, 180, 240, 300]) { const w = first(LINES.long_ride[1], v); if (w) add(w, 'bike', `First ${hrs(v)} ride`, 'bike'); }
    const br = W.find(w => isNum(w.slot_minutes?.brick_run)); if (br) add(br, 'brick', 'First run straight after the ride', 'run');
    for (const v of [8, 10, 12, 14]) { const w = W.find(x => isNum(x.target_hours) && x.target_hours >= v); if (w) add(w, 'hours', `First ${v}-hour week`); }
    const top = W.reduce((b, w) => isNum(w.target_hours) && (!b || w.target_hours > b.target_hours) ? w : b, null); if (top) add(top, 'peak', `Biggest week, ${hm(top.target_hours * 60)}`);
    for (const n of [...new Set(arr(D.tests).filter(x => x && isNum(x.week)).map(x => x.week))]) { const w = week(D, n), T = arr(D.tests).filter(x => x.week === n); if (w) add(w, 'test', `${T.length > 1 ? 'Tests' : 'Test'}: ${T.map(x => testName(x) || x.test).join(', ')}`); }
    return [...by.values()].sort((a, b) => a.week - b.week).map(x => ({ ...x, past: x.end < t, now: x.start <= t && t <= x.end }));
  }
  // Where a phase takes you: the longest sessions and the hours at its end, next to the best of your last 30 days.
  function phaseGoals(D, id, t) {
    const L = arr(D.weeks).filter(w => w.phase === id && !w.recovery_week), top = f => { const v = L.map(f).filter(isNum); return v.length ? [v[0], Math.max(...v)] : null; }, last = (sp, f) => { const v = arr(D.sessions).filter(s => s.sport === sp && isDone(s) && !isTest(s) && s.date <= t && s.date > shift(t, -30)).map(f).filter(isNum); return v.length ? Math.max(...v) : 0; }; if (!L.length) return [];
    const wk = arr(D.weeks).filter(w => w.start <= t && w.start > shift(t, -35)).map(w => didWeek(D, w, 'hours')), out = [], R = top(LINES.long_run[1]), B = top(LINES.long_ride[1]), H = top(LINES.hours[1]);
    if (R) out.push({ k: 'Long run', sport: 'run', from: R[0], to: R[1], now: last('run', sesMin) }); if (B) out.push({ k: 'Long ride', sport: 'bike', from: B[0], to: B[1], now: last('bike', sesMin) }); if (H) out.push({ k: 'Hours a week', sport: null, from: H[0], to: H[1], now: wk.length ? Math.max(...wk) : 0 });
    return out;
  }
  // One line that says what a week is for. L: the sessions of that week, when they are known: what they say goes before the season plan.
  function focusOf(D, n, L) {
    const w = week(D, n); if (!w) return ''; const T = testsOf(D, n), real = arr(L).filter(s => !isExtra(s) && s.status !== 'skipped' && s.status !== 'moved'), hard = ['run', 'bike'].filter(sp => real.some(s => s.sport === sp && isHardT(typeOf(s)))), H = real.length > 3 && hard.length ? hard : hardOf(D, n), all = arr(D.weeks), long = k => real.filter(s => typeOf(s) === k).reduce((x, s) => Math.max(x, s.planned_min || 0), 0) || w.slot_minutes?.[k], no = away(D, n), m = { long_run: long('long_run'), long_ride: no.includes('bike') ? null : long('long_ride') }, firsts = milestones(D, '0000-00-00').find(x => x.week === n)?.items.filter(x => ['run', 'bike', 'brick', 'phase'].includes(x.kind) && !(no.includes('bike') && /bike|brick/.test(x.kind))).map(x => x.text) || [];
    if (w.recovery_week) return `Recovery. Less volume, so the last weeks can sink in${T.length ? `. ${T.length > 1 ? 'Tests' : 'Test'}: ${list(T)}` : ''}.`;
    const top = all.filter(x => x.phase === w.phase).reduce((b, x) => x.target_hours > b.target_hours ? x : b, w), bits = [];
    if (firsts.length) bits.push(firsts.map((x, i) => i ? x.replace(/^First/, 'first') : x).join(', ')); else if (top.week === n) bits.push('The biggest week of this phase');
    bits.push(T.includes('LTHR') ? 'The hard session is the threshold test run' : H.length === 2 ? 'Two hard sessions, a run and a ride' : `The hard session is the ${H[0] === 'run' ? 'run' : 'ride'}`);
    if (isNum(m.long_run) && isNum(m.long_ride)) bits.push(`Long run ${hm(m.long_run)}, long ride ${hm(m.long_ride)}`); else if (isNum(m.long_run) && no.length) bits.push(`Long run ${hm(m.long_run)}`);
    if (no.length) bits.push(cap1(`${noneOf(no)} this week`));
    return bits.join('. ') + '.';
  }

  // ---------- why this session ----------
  const WHY = {
    easy_run: 'Easy running builds endurance at a low cost, so you reach the hard and long sessions fresh.', long_run: 'The long run teaches your legs and your energy supply to last. This is the run that grows toward the marathon.',
    run_quality: 'Work just under your threshold lifts the pace you can hold for an hour. The heart-rate cap keeps it from becoming a race.', brick_run: 'Running straight off the bike gets your legs used to the change. Short is enough.',
    easy_ride: 'Easy riding adds endurance without the impact of running.', long_ride: 'More than half of an Ironman is on the bike. Long easy rides build that engine with little strain on your legs.',
    bike_quality: 'Efforts a little under your threshold raise your power, and you recover from them quickly.', swim: 'Steady sets a little slower than threshold pace build endurance while your technique stays clean.',
    strength: 'Strength keeps your posture on the bike and your form late in a run.', strength_legs: 'A few minutes of leg strength keep your stride strong when you are tired.',
    css_test: 'This test resets your swim paces, so every set after it has the right speed.', ftp_test: 'This test resets your power zones, so every ride after it has the right watts.', lthr_test: 'This test resets your heart-rate zones, so easy stays easy and hard is hard enough.'
  };
  function why(D, s, t) {
    const type = typeOf(s); if (!type) return null; const out = { text: WHY[type], facts: [] }, n = weekOfSes(D, s), w = week(D, n), slot = SLOT_OF[type], f = arr(D.sessions).filter(o => o !== s && o.sport === s.sport && isDone(o) && o.date < s.date && typeOf(o) === type).pop();
    if (w?.recovery_week && !isHardT(type)) out.facts.push('Shorter on purpose: this is a recovery week.');
    if (isLongT(type)) {
      const d = f && isNum(s.planned_min) && !s.now ? Math.round(s.planned_min - sesMin(f)) : null; if (d != null && !w?.recovery_week) out.facts.push(`${d > 2 ? `${d} min longer than` : d < -2 ? `${-d} min shorter than` : 'As long as'} the last one (${Math.round(sesMin(f))} min on ${dShort(f.date)}).`);
      const P = arr(D.weeks).filter(x => x.phase === w?.phase && x.week > n && !x.recovery_week && x.slot_minutes?.[slot] > (s.planned_min || 0)), to = P[P.length - 1]; if (to) out.facts.push(`The plan takes it to ${hm(to.slot_minutes[slot])} by week ${to.week} (${dShort(to.start)}).`);
      else { const nx = arr(D.weeks).find(x => x.week > n && !x.recovery_week && x.slot_minutes?.[slot] > (s.planned_min || 0)); if (nx) out.facts.push(`The next step up is ${hm(nx.slot_minutes[slot])} in week ${nx.week} (${dShort(nx.start)}).`); }
    } else if (/quality/.test(type)) { const x = s.why || nextSet(D, s.sport, s.date, s.planned_min || 50).why; if (x) out.facts.push(x); }
    if (s.change) out.facts.push(`${s.change.to} min instead of ${s.change.from}. ${s.change.why}.`);
    return out;
  }

  // ---------- messages for the coach ----------
  const shortRow = s => JSON.stringify({ date: s.date, start: s.start, sport: s.sport, type: s.type || typeOf(s), ...(s.reps ? { reps: s.reps } : {}), planned_min: s.planned_min, title: s.title, status: 'planned' });
  const stepLine = s => { const st = arr(s.workout?.steps), rep = st.filter(x => /^Rep/.test(x.label || '')), h = x => x?.hr_bpm ? ` HR ${x.hr_bpm[0] ?? 'up to'}${x.hr_bpm[0] != null ? '-' : ' '}${x.hr_bpm[1]}` : x?.power_w ? ` ${x.power_w[0]}-${x.power_w[1]}W` : x?.pace ? ` ${x.pace}` : '', amt = x => isNum(x.m) && x.m ? `${x.m} m` : `${x.min} min`; if (rep.length < 2) return st.map(x => x.text).join('; '); const rest = st.find(x => /^(Rec|Rest)/.test(x.label || '')); return [st[0].text, `${rep.length} x ${amt(rep[0])}${h(rep[0])} with ${s.sport === 'swim' ? rest.text.replace(/ rest$/, '') + ' rest' : `${rest.min} min easy`}`, st[st.length - 1].text].join('; '); };
  // t: today. In a week that has begun, what has passed is told apart from what is still ahead.
  function draftText(dr, t = '') {
    const past = [...arr(dr.did), ...dr.sessions.filter(s => s.date < t)].sort((x, y) => x.date < y.date ? -1 : 1), next = dr.sessions.filter(s => s.date >= t), off = dr.off.filter(d => d >= t), put = s => L.push('', `${dDay(s.date)} ${s.start}: ${s.title}. ${isDone(s) ? 'Garmin has it, it is done' : stepLine(s)}`, shortRow(s));
    const L = [`Plan for week ${dr.n} (${dShort(dr.a)} to ${dShort(dr.b)}), built by the app from our season plan and rules.`, 'Please check it against my calendar and move only what clashes. Then write it to the Sheet, the calendar and Garmin.', 'In the Sheet each session needs only the short row below. The app fills in the steps, zones and conditions.'];
    if (dr.have.length) L.push('What you already wrote for this week stays as it is. These are the sessions that are missing.');
    if (off.length) L.push(`I can't train on ${list(off.map(d => `${dDay(d)} ${dShort(d)}`))}.`);
    const no = arr(dr.away), rest = dr.dropped.filter(x => !x.away);
    if (no.length) L.push(`I have ${noneOf(no)} in week ${dr.n}. Left out, and nothing replaces them: ${dr.dropped.filter(x => x.away).map(x => x.label.replace(/^./, c => c.toLowerCase())).join(', ')}.${arr(dr.notes).map(x => ` ${x}.`).join('')}`, closeSay(no));
    for (const c of dr.changes) L.push(`${c.label}: ${c.to} min instead of ${c.from}. ${c.why}.`);
    if (rest.length) L.push(`Left out: ${rest.map(x => x.label).join(', ')}.`);
    if (past.length) { L.push('', 'These days have passed. Log the result if Garmin has the session. If it was not done, write it as skipped, with the reason.'); past.forEach(put); if (next.length) L.push('', 'Still ahead:'); }
    next.forEach(put);
    return L.join('\n');
  }
  // How the coach closes such a week, in the words the app reads: only that sport repeats.
  const closeSay = no => `When you close this week: "${list(no)} ${no.length > 1 ? 'repeat' : 'repeats'} (${noneOf(no)} available)".`;
  function reflowText(R) {
    const no = arr(R.away), L = []; if (R.off.length) L.push(`I can't train on ${list(R.off.map(d => `${dDay(d)} ${dShort(d)}`))}.`); if (no.length) L.push(`I have ${noneOf(no)} in week ${R.n}.${arr(R.notes).map(x => ` ${x}.`).join('')}`);
    if (R.moves.length || R.drops.length) L.push('By our rules:', ...R.moves.map(m => `- Move ${m.s.title} from ${dDay(m.s.date)} to ${dDay(m.to)} ${dShort(m.to)}`), ...R.drops.map(m => `- Skip ${m.s.title}${m.away ? ` (${dDay(m.s.date)}), reason: no ${AWAY[m.away][0]}` : ''}, no make-up`)); else L.push('Nothing in the plan has to move.');
    if (R.moves.length || R.drops.length) L.push('Please check it against my calendar and update the Sheet, the calendar and Garmin.'); if (no.length) L.push(closeSay(no));
    return L.join('\n');
  }

  return { SPORT, NAME, typeOf, numbers, parseSet, setOf, nextSet, swimSet, make, hardOf, testsOf, away, volume, arrange, draft, reflow, audit, complete, steps, standIn, fill, autoList, scoreOf, foodTarget, burnRate, judge, grade, PHASE, phaseText, LINES, curve, milestones, phaseGoals, focusOf, why, shortRow, stepLine, draftText, reflowText };
})();
