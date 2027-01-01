// Garmin's own numbers (server/garmin-feed.gs), laid over what the coach wrote. Pure: it changes only the D it is given, and can run twice.
// From the day the feed started, a measured number comes from Garmin and a judgement (effort, notes, review, plan) from the coach.
// Before that day it only fills what is missing. Feed.read is the one way from the Sheet's raw data to what the screens, the widget and the tests use, with or without a feed.
const Feed = (() => {
  const { isNum, arr, shift } = Coach;
  const SPORT = [[/^(?:multi_sport|e_bike|triathlon|transition)/, null], [/swim/, 'swim'], [/run/, 'run'], [/cycl|bik|ride|bmx/, 'bike'], [/strength/, 'rings'], [/hik|mountaineer/, 'hike'], [/climb|boulder/, 'climb'], [/yoga|pilates|mobility|flexib|stretch/, 'mobility']];
  const sportOf = type => SPORT.find(([re]) => re.test(String(type || '')))?.[1] ?? null;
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
    r.actual = n; r.feed = true;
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
    D.feed = { at: F.at || null, last: F.last || null, problem: F.problem || null, broken: arr(F.broken), from: F.from || null }; // how the connection is doing, also when nothing came yet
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
  // A new answer holds only what changed since the last one: put it over what the phone already has.
  function join(old, j) {
    const by = (A, B, k) => [...new Map([...arr(A), ...arr(B)].map(x => [String(x[k]), x])).values()].sort((a, b) => String(a.date).localeCompare(String(b.date))).slice(-400);
    return { from: j.from || old?.from || null, at: j.at, last: j.last, problem: j.problem || null, broken: arr(j.broken), days: by(old?.days, j.days, 'date'), acts: by(old?.acts, j.acts, 'id') };
  }
  // All the steps between the coach's rows and a screen, in one place: for the app, the widget and the tests. D changes in place, and doing it twice is the same as once.
  // o: feed (Garmin's numbers), off (days you can't train) and without (weeks with no bike or no pool). Gives back the last day the coach wrote anything about.
  function read(D, t, o = {}) {
    Coach.clean(D); Coach.tidy(D); D.without = o.without && typeof o.without === 'object' ? o.without : {};
    const heard = [String(D.updated || '').slice(0, 10), ...D.daily.filter(x => Coach.hasMorning(x) || isNum(x.nutrition?.kcal_in)).map(x => x.date), ...D.sessions.filter(s => s.status !== 'planned').map(s => s.date)].filter(d => d && d <= t).sort().pop() || null;
    if (o.feed) { Plan.steps(D, t); merge(D, o.feed, t); Coach.tidy(D); } // a short row gets its steps before the watch's laps are tied to them
    Plan.fill(D, t, { off: o.off, tie: o.feed && (s => Coach.tidySession(again(s, o.feed))) });
    return heard;
  }
  return { read, merge, again, join, pair, lapsOf, sportOf };
})();
if (typeof module !== 'undefined') module.exports = Feed;
