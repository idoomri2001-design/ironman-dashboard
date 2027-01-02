// Garmin's own numbers (server/garmin-feed.gs), laid over what the coach wrote. Pure: it changes only the D it is given, and can run twice.
// From the day the feed started, a measured number comes from Garmin and a judgement (effort, notes, review, plan) from the coach.
// Above both stands a number you told the coach to force.
// Before that day it only fills what is missing. Feed.read is the one way from the Sheet's raw data to what the screens, the widget and the tests use, with or without a feed.
const Feed = (() => {
  const { isNum, arr, shift } = Coach;
  const SPORT = [[/^(?:multi_sport|e_bike|triathlon|transition)/, null], [/swim/, 'swim'], [/run/, 'run'], [/cycl|bik|ride|bmx/, 'bike'], [/strength/, 'rings'], [/hik|mountaineer/, 'hike'], [/climb|boulder/, 'climb'], [/yoga|pilates|mobility|flexib|stretch/, 'mobility']];
  const sportOf = type => SPORT.find(([re]) => re.test(String(type || '')))?.[1] ?? null;
  const PLACE = [[/treadmill|indoor|virtual/, 'in'], [/trail|mountain_bik|gravel|cyclocross|bmx/, 'trail'], [/open_water/, 'open'], [/lap_swim/, 'pool'], [/run|cycl|bik/, 'road']], placeOf = type => PLACE.find(([re]) => re.test(String(type || '')))?.[1] ?? null; // where it was done, as the watch says it
  const TITLE = { run: 'Run', bike: 'Ride', swim: 'Swim', rings: 'Strength', hike: 'Hike', climb: 'Climb', mobility: 'Mobility' };
  const TAKE = ['sec', 'elapsed_sec', 'km', 'avg_hr', 'max_hr', 'calories', 'load', 'avg_power', 'np', 'max_power', 'avg_cadence', 'max_cadence', 'pool_m', 'total_strokes', 'avg_strokes_per_length', 'avg_swolf', 'up_m', ...Coach.DYN];
  const MORNING = ['sleep_hours', 'sleep_score', 'bedtime', 'wake_time', 'rhr_bpm', 'hrv_overnight_ms', 'hrv_7d_ms', 'hrv_status', 'hrv_base_low', 'hrv_base_high', 'body_battery_charged', 'steps'];
  const mins = t => { const m = /^(\d{1,2}):(\d\d)/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; }, low = v => String(v || '').trim().toLowerCase();

  // Which session of the plan each recording belongs to: the one the coach named, then the one whose workout was on the watch, then the nearest of that sport on that day.
  function pair(D, acts) {
    const left = new Set(D.sessions), got = new Map(), take = (a, s) => { got.set(a, s); left.delete(s); };
    const fits = (a, s) => { const p = isNum(s.planned_min) ? s.planned_min : 0, m = (a.sec || 0) / 60; return !p || m >= p * (s.status === 'skipped' ? .5 : .25); };
    for (const a of acts) for (const s of left) if (s.actual?.garmin_id != null && String(s.actual.garmin_id) === a.id && s.date === a.date && (s.sport === sportOf(a.type) || sportOf(a.type) == null)) { take(a, s); break; }
    const free = a => !got.has(a) && sportOf(a.type), open = (a, s) => s.sport === sportOf(a.type) && !(s.actual?.garmin_id != null && acts.some(x => x !== a && x.id === String(s.actual.garmin_id) && got.get(x) === s));
    for (const a of acts) if (free(a) && a.workout) { const s = [...left].filter(s => open(a, s) && s.workout?.garmin && low(s.workout.garmin) === low(a.workout) && Math.abs(Date.parse(s.date) - Date.parse(a.date)) <= 6 * 864e5 && fits(a, s)).sort((x, y) => Math.abs(Date.parse(x.date) - Date.parse(a.date)) - Math.abs(Date.parse(y.date) - Date.parse(a.date)))[0]; if (s) take(a, s); }
    const near = []; for (const a of acts) if (free(a)) for (const s of left) if (s.date === a.date && open(a, s) && (s.status === 'done' || fits(a, s))) near.push([Math.abs((mins(s.start) ?? mins(a.start) ?? 0) - (mins(a.start) ?? 0)) + (s.status === 'skipped' ? 1440 : 0), a, s]);
    for (const [, a, s] of near.sort((x, y) => x[0] - y[0])) if (!got.has(a) && left.has(s)) take(a, s);
    return got;
  }

  // The watch's laps, each tied to its step of the plan and named after it, without the few metres before the stop button. A coach's label or note on a lap stays.
  const SIDE = { warmup: 'warmup', cooldown: 'cooldown', recovery: 'rest', rest: 'rest', drills: 'work' }, side = k => SIDE[k] || 'work';
  function lapsOf(a, s) {
    const F = arr(a.laps).filter(l => l && l.sec >= 3 && !(isNum(l.km) && l.km < .03 && l.sec < 15)); if (!F.length) return null;
    const S = arr(s.workout?.steps).filter(Boolean), C = arr(s.actual?.laps), solid = F.filter(l => l.kind !== 'rest'), mine = C.length === F.length ? F : C.length === solid.length ? solid : null;
    let step = null;
    if (S.length === 1) step = F.map(() => 1);
    else if (S.length) {
      // A new step starts where the watch moved on in its workout, or where a lap of another kind begins. Extra laps inside a step stay with it.
      for (const key of [l => isNum(l.wi) ? l.wi : null, l => l.kind ? side(l.kind) : null]) {
        if (F.some(l => key(l) == null)) continue;
        let n = 0; const at = F.map((l, i) => i && key(l) === key(F[i - 1]) ? n : ++n), ok = n <= S.length && at.every((k, i) => !F[i].kind || (side(F[i].kind) === 'rest') === (side(S[k - 1].kind) === 'rest'));
        if (ok && (n === S.length || n > 1)) { step = at; break; }
      }
      if (!step && F.length === S.length) step = F.map((_, i) => i + 1);
      if (!step && solid.length === S.filter(x => side(x.kind) !== 'rest').length) { const W = S.map((x, i) => side(x.kind) !== 'rest' ? i + 1 : 0).filter(Boolean); let n = 0; step = F.map(l => l.kind === 'rest' ? null : W[n++]); }
    }
    const inStep = {}; (step || []).forEach(k => { if (k) inStep[k] = (inStep[k] || 0) + 1; }); const nth = {};
    return F.map((l, i) => {
      const { wi, kind, ...o } = l; if (o.m === 0) delete o.m; const k = step?.[i] ?? null, st = k ? S[k - 1] : null, c = mine ? C[mine.indexOf(l)] : null, km = o.km ?? (isNum(o.m) ? o.m / 1000 : null);
      if (k) o.step = k; if (kind === 'rest' || (kind === 'recovery' && !st)) o.kind = kind === 'rest' ? 'rest' : 'recovery';
      const many = k ? inStep[k] > 1 : true, no = k ? nth[k] = (nth[k] || 0) + 1 : i + 1, part = s.sport === 'swim' ? '' : Coach.lapName({ km }, no, k ? inStep[k] : F.length, s.sport) || `part ${no}`;
      const name = st && (S.length > 1 || !many) ? st.label || '' : ''; o.label = o.kind === 'rest' && !name ? 'Rest' : [name, many ? part : ''].filter(Boolean).join(' · ') || undefined; if (!o.label) delete o.label;
      if (c) { if (c.label) o.label = c.label; for (const q of ['note', 'reps']) if (c[q] != null) o[q] = c[q]; }
      return o;
    });
  }

  // One session with its recording. Garmin wins on what the watch measured; on a treadmill the coach's distance is the belt's, so it stays.
  function apply(s, a, all) {
    const r = { ...s }, was = s.actual || {}, n = { ...was }, belt = Coach.indoorRun(s) || /treadmill|indoor_run/.test(a.type || '');
    for (const k of TAKE) if (isNum(a[k]) && (all || !isNum(was[k])) && !(belt && ['km', ...Coach.BELT].includes(k) && isNum(was[k]))) n[k] = a[k];
    if (isNum(n.sec)) n.min = Math.round(n.sec / 60 * 100) / 100;
    if (all) { delete n.pace; delete n.avg_pace_per_100m; delete n.pace_s_per_100m; }
    if (!isNum(was.rpe) && !isNum(s.rpe) && isNum(a.rpe) && a.rpe > 0) n.rpe = a.rpe;
    n.garmin_id = a.id; const L = all || !arr(was.laps).length ? lapsOf(a, s) : null; if (L) n.laps = L;
    r.actual = n; r.feed = true; const at = placeOf(a.type); if (at) r.place = at;
    if (all || s.status !== 'done') {
      if (s.date !== a.date) { r.moved_from = s.date; r.date = a.date; }
      if (a.start) r.start = a.start; if (a.end) r.end = a.end;
      if (s.status !== 'done') { r.status = 'done'; r.was = s.status; }
    }
    return r;
  }

  // A session that got its plan only after it was recorded (the app's own draft): its laps are tied to the steps once more.
  const again = (s, F) => { const a = arr(F?.acts).find(a => a && a.id != null && String(a.id) === String(s.actual?.garmin_id)); return a ? apply({ ...s, actual: { ...s.actual, laps: null } }, { ...a, id: String(a.id) }, true) : s; };
  function merge(D, F, t) {
    if (!F) return D;
    D.feed = { at: F.at || null, last: F.last || null, problem: F.problem || null, broken: arr(F.broken), from: F.from || null, sync: arr(F.days).map(g => g?.sync_local || '').sort().pop() || null }; // how the connection is doing, also when nothing came yet
    if (!arr(F.days).length && !arr(F.acts).length) return D;
    const from = F.from || '9999', skip = new Set(arr(D.ignore_activities).map(String)), week = s => s.week ?? Coach.weekOf(D, s.date);
    const acts = arr(F.acts).filter(a => a && a.id && a.date && a.date <= t && a.sec > 0 && !skip.has(String(a.id))).map(a => ({ ...a, id: String(a.id) })).sort((x, y) => (x.date + x.start).localeCompare(y.date + y.start));
    const got = pair(D, acts), by = new Map([...got].map(([a, s]) => [s, a]));
    D.sessions = D.sessions.map(s => { const a = by.get(s); if (!a) return s; const r = apply(s, a, a.date >= from); if (r.moved_from && week(s) != null) r.week = week(s); return r; });
    // What the coach has not written yet, from the day the feed started.
    for (const a of acts) { const sp = sportOf(a.type); if (got.has(a) || !sp || a.date < from || a.sec < 300) continue; D.sessions.push(apply({ date: a.date, start: a.start, end: a.end, sport: sp, title: TITLE[sp], status: 'done', planned_min: null, planned_km: null, workout: null, review: null, unplanned: true }, a, true)); }
    D.sessions.sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')));

    // A day's calories are final once the watch has synced on a later day. Garmin tells when it synced only for the day that is running, so a later night or workout says it too.
    const last = [...arr(F.days).map(g => g && (g.sync_local ? g.sync_local.slice(0, 10) : g.sleep_hours != null || g.hrv_overnight_ms != null ? g.date : null)), ...acts.map(a => a.date)].filter(Boolean).sort().pop() || '';
    const days = new Map(D.daily.map(x => [x.date, x]));
    for (const g of arr(F.days)) {
      if (!g || !g.date || g.date > t) continue; const all = g.date >= from, have = days.get(g.date); if (!have && !all) continue;
      const x = have ? { ...have } : { date: g.date, feed: true };
      // A resting heart rate before the night has synced is still yesterday's.
      for (const k of MORNING) if (g[k] != null && (all || x[k] == null) && !(k === 'rhr_bpm' && g.sleep_hours == null && g.date === t)) x[k] = g[k];
      if (isNum(g.kcal_total)) {
        const n = { ...(x.nutrition && typeof x.nutrition === 'object' ? x.nutrition : {}) };
        if (g.closed || g.date < last) {
          // Before Garmin was connected only what is missing is filled in, and a total that was written by hand in the middle of the day is put right.
          if (all || !isNum(n.kcal_out) || Math.abs(g.kcal_total - n.kcal_out) > 20) {
            Object.assign(n, { kcal_out: g.kcal_total }, isNum(g.kcal_active) ? { kcal_active: g.kcal_active } : {}, isNum(g.kcal_bmr) ? { kcal_bmr: g.kcal_bmr } : {});
            if (!all && isNum(n.kcal_in)) { n.balance_kcal = Math.round(n.kcal_in - g.kcal_total); delete n.status; }
          }
        }
        else if (all && g.date === t) { n.kcal_out_now = g.kcal_total; n.kcal_out_now_at = (g.sync_local || '').slice(11, 16); for (const k of ['kcal_out', 'kcal_active', 'kcal_bmr', 'balance_kcal']) delete n[k]; } // the day is not over, so it has no total yet
        x.nutrition = n;
      }
      if (Object.keys(x).some(k => k !== 'date' && k !== 'feed')) days.set(g.date, x);
    }
    D.daily = [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
    return D;
  }
  // ---------- a number you decided on ----------
  // force on a row of the Sheet: { why: "the strap slipped", avg_hr: 151 }. It goes before Garmin and before what the app works out, until the coach takes it away.
  // Without a reason, or with a number that can't be, it is not used and the coach is told. What it replaced is kept beside it, so a screen can show both.
  const HR = [30, 230], KC = [0, 15000], PC = [0, 100];
  const OF_SES = { min: [0, 1440], sec: [0, 86400], elapsed_sec: [0, 172800], km: [0, 400], avg_hr: HR, max_hr: HR, calories: KC, load: [0, 1000], rpe: [1, 10], avg_power: [0, 1500], np: [0, 1500], max_power: [0, 2500], avg_cadence: [0, 250], max_cadence: [0, 300], pool_m: [10, 100], total_strokes: [0, 20000], avg_strokes_per_length: [0, 200], avg_swolf: [0, 300], up_m: [0, 9000], ...Object.fromEntries(Coach.DYN.map(k => [k, [0, 1000]])) };
  const OF_DAY = { sleep_hours: [0, 24], sleep_score: PC, rhr_bpm: [25, 150], hrv_overnight_ms: [5, 300], hrv_7d_ms: [5, 300], hrv_base_low: [5, 300], hrv_base_high: [5, 300], body_battery_charged: PC, steps: [0, 200000], readiness_score: PC };
  const OF_FOOD = { kcal_in: KC, kcal_out: KC, kcal_active: KC, kcal_bmr: KC, protein_g: [0, 1000], carbs_g: [0, 3000], fat_g: [0, 1000] }, OF_TARGET = { target_kcal: 'kcal_in', target_protein_g: 'protein_g', target_carbs_g: 'carbs_g', target_fat_g: 'fat_g' };
  const WORDS = { status: ['done', 'skipped'], readiness_flag: ['green', 'yellow', 'red'], hrv_status: ['Balanced', 'Unbalanced', 'Low', 'Poor'] }, CLOCK = ['start', 'end', 'bedtime', 'wake_time'], plain = v => v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  const SES_KEYS = [...Object.keys(OF_SES), 'status', 'start', 'end', 'plan'], DAY_KEYS = [...Object.keys(OF_DAY), ...Object.keys(OF_FOOD), ...Object.keys(OF_TARGET), 'readiness_flag', 'hrv_status', 'bedtime', 'wake_time'];
  const hasForce = D => [...arr(D.sessions), ...arr(D.daily)].some(x => x?.force != null);
  // What of a row's force can be used: { why, set }. Also read when the coach kept the nesting of the row itself.
  function forceOf(x, ses, bad = () => {}) {
    const f = plain(x?.force); if (!f) { if (x?.force != null) bad('force is not an object'); return null; }
    const why = typeof f.why === 'string' ? f.why.trim() : '', { actual, nutrition, why: _, ...top } = f, { targets, ...food } = plain(nutrition) || {}, all = { ...top, ...plain(actual), ...food }, set = {};
    for (const [k, as] of Object.entries(OF_TARGET)) if (plain(targets)?.[as] != null && all[k] == null) all[k] = targets[as];
    if (!why) { bad('force has no reason. Add why'); return null; }
    for (const [k, v0] of Object.entries(all)) {
      if (v0 == null) continue; const lim = ses ? OF_SES[k] : OF_DAY[k] || OF_FOOD[k] || (OF_TARGET[k] && OF_FOOD[OF_TARGET[k]]), v = lim && typeof v0 === 'string' ? Number(v0.replace(/,(?=\d{3}\b)/g, '')) : v0;
      if (!(ses ? SES_KEYS : DAY_KEYS).includes(k)) bad(`force can't change ${k}`);
      else if (lim ? isNum(v) && v >= lim[0] && v <= lim[1] : CLOCK.includes(k) ? /^([01]?\d|2[0-3]):[0-5]\d$/.test(v) : k === 'plan' ? v === true : WORDS[k].some(w => w.toLowerCase() === low(v))) set[k] = CLOCK.includes(k) ? v.padStart(5, '0') : WORDS[k] ? WORDS[k].find(w => w.toLowerCase() === low(v)) : v;
      else bad(`force ${k} can't be ${JSON.stringify(v0).slice(0, 40)}`);
    }
    return Object.keys(set).length ? { why, set } : null;
  }
  // old: what stood there. Read a second time, the first answer stays.
  const mark = (x, f, old) => { const was = { ...(x.forced?.was || {}) }; for (const [k, v] of Object.entries(old)) if (!(k in was)) was[k] = v ?? null; x.forced = { why: f.why, set: f.set, was }; };
  // ahead: the day has not come yet, so only the plan can be kept as it was written.
  function forceSes(s, ahead) {
    const f = forceOf(s, true); if (!f) return s; if (ahead) { const r = { ...s }; if (f.set.plan) mark(r, { why: f.why, set: { plan: true } }, {}); return r; }
    const { status, start, end, plan, ...num } = f.set, r = { ...s }, a = { ...(plain(s.actual) || {}) }, old = Object.fromEntries(Object.keys(num).map(k => [k, a[k]]));
    if (status && status !== s.status) old.status = s.status; if (start && start !== s.start) old.start = s.start; if (end && end !== s.end) old.end = s.end;
    if (start) r.start = start; if (end) r.end = end;
    if (status === 'skipped') { r.status = 'skipped'; r.actual = null; delete r.feed; } else if (status === 'done' || Object.keys(num).length) {
      r.status = 'done'; Object.assign(a, num); if ('min' in num) a.sec = Math.round(num.min * 60); else if ('sec' in num) a.min = Math.round(num.sec / 60 * 100) / 100;
      if (['min', 'sec', 'km'].some(k => k in num)) { delete a.pace; delete a.avg_pace_per_100m; delete a.pace_s_per_100m; } r.actual = a; if (!r.title) r.title = TITLE[r.sport];
    }
    mark(r, f, old); return r;
  }
  // 1: the measured numbers, before the colours and sums are worked out from them. 2: what those would have put back. 3: the food target of the day.
  function force(D, t, step) {
    const bad = []; if (step === 1) D.sessions = D.sessions.map(s => { if (s.force == null) return s; forceOf(s, true, m => bad.push({ id: Coach.sesId(s), text: `${s.title || s.sport} (${s.date}): ${m}` })); const ahead = s.date > t; if (ahead && Object.keys(forceOf(s, true)?.set || {}).some(k => k !== 'plan')) bad.push({ id: Coach.sesId(s), text: `${s.title || s.sport} (${s.date}): force can change a result only once the day has come` }); return forceSes(s, ahead); });
    D.daily = D.daily.map(x => {
      if (x.force == null) return x; const f = forceOf(x, false, m => step === 1 && bad.push({ id: null, text: `${x.date}: ${m}` })); if (!f) return x; const r = { ...x }, S = f.set, ks = o => Object.keys(S).filter(k => k in o), n = { ...(plain(x.nutrition) || {}) }, old = {};
      if (step === 1 && x.date <= t) for (const k of [...ks(OF_DAY), ...ks({ hrv_status: 1, bedtime: 1, wake_time: 1 })]) { old[k] = x[k]; r[k] = S[k]; }
      if (step === 2 && x.date <= t) {
        if (S.readiness_flag) { old.readiness_flag = x.readiness_flag; r.readiness_flag = S.readiness_flag; delete r.flag_said; }
        const K = ks(OF_FOOD); for (const k of K) { old[k] = n[k]; n[k] = S[k]; }
        if ('kcal_out' in S) { old.kcal_out ??= n.kcal_out_now; delete n.kcal_out_now; delete n.kcal_out_now_at; if (!('kcal_active' in S) && isNum(n.kcal_bmr)) n.kcal_active = Math.max(0, S.kcal_out - n.kcal_bmr); }
        if (K.length) { if (n.slips) n.slips = n.slips.filter(q => !K.includes(q.k)); delete n.bal_said; if (isNum(n.kcal_in) && isNum(n.kcal_out)) { n.balance_kcal = Math.round(n.kcal_in - n.kcal_out); n.status = Coach.balState(n.balance_kcal); } r.nutrition = n; }
      }
      const T = ks(OF_TARGET); if (step === 3 && T.length) {
        const g = { ...(plain(n.targets) || {}) }; for (const k of T) { old[k] = g[OF_TARGET[k]]; g[OF_TARGET[k]] = S[k]; }
        if (!T.includes('target_carbs_g') && [g.kcal_in, g.protein_g, g.fat_g].every(isNum)) g.carbs_g = Math.max(0, Math.round((g.kcal_in - g.protein_g * 4 - g.fat_g * 9) / 4));
        if (T.includes('target_kcal')) { g.kcal_basis = `Changed by hand: ${f.why}`; if (isNum(g.kcal_out_expected)) g.balance_kcal = Math.round(g.kcal_in - g.kcal_out_expected); delete g.was; }
        r.nutrition = { ...n, targets: { ...g, by: 'hand' } };
      }
      if (Object.keys(old).length) mark(r, f, old); return r;
    });
    if (step === 1) D.force_bad = bad;
  }

  // A new answer holds only what changed since the last one: put it over what the phone already has.
  function join(old, j) {
    const by = (A, B, k) => [...new Map([...arr(A), ...arr(B)].map(x => [String(x[k]), x])).values()].sort((a, b) => String(a.date).localeCompare(String(b.date))).slice(-400);
    return { from: j.from || old?.from || null, at: j.at, last: j.last, problem: j.problem || null, broken: arr(j.broken), days: by(old?.days, j.days, 'date'), acts: by(old?.acts, j.acts, 'id') };
  }
  // All the steps between the coach's rows and a screen, in one place: for the app, the widget and the tests. D changes in place, and doing it twice is the same as once.
  // o: feed (Garmin's numbers), off (days you can't train), without (weeks with no bike or no pool), answers (what you said to today's advice) and now (the minute of the day). Gives back the last day the coach wrote anything about.
  function read(D, t, o = {}) {
    Coach.clean(D); Coach.tidy(D); D.day = t; D.without = plain(o.without) || {}; D.answers = plain(o.answers) || {}; D.clock = isNum(o.now) ? o.now : null;
    const heard = [String(D.updated || '').slice(0, 10), ...D.daily.filter(x => Coach.hasMorning(x) || isNum(x.nutrition?.kcal_in)).map(x => x.date), ...D.sessions.filter(s => s.status !== 'planned').map(s => s.date)].filter(d => d && d <= t).sort().pop() || null;
    if (o.feed) { Plan.steps(D, t); merge(D, o.feed, t); } // a short row gets its steps before the watch's laps are tied to them
    const own = hasForce(D); if (own) force(D, t, 1); else D.force_bad = [];
    if (o.feed || own) Coach.tidy(D); if (own) force(D, t, 2);
    Plan.fill(D, t, { off: o.off, tie: o.feed && (s => forceSes(Coach.tidySession(again(s, o.feed)))) });
    if (own) force(D, t, 3);
    return heard;
  }
  return { read, merge, again, forceOf, join, pair, lapsOf, sportOf };
})();
if (typeof module !== 'undefined') module.exports = Feed;
