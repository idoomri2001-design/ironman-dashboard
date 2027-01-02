/* Road to Ironman: the coach's rules, worked out on the phone.
   Pure functions only: no page, no network, no storage. That is what makes them testable (../tests/run.sh).
   The coach stays in charge: nothing here overrides what the coach wrote for that day or that session.
   Every function takes the data (D) and today's date (t), so the same input always gives the same answer. */
const Coach = (() => {
  // ---------- small helpers (app.js uses these too) ----------
  const isNum = v => typeof v === 'number' && isFinite(v);
  const arr = v => Array.isArray(v) ? v : [];
  const pd = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; };
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  // The day n days from s. Asked for thousands of times with the same few days, so every answer is kept.
  const SHIFTS = new Map(), shift = (s, n) => { const k = `${s}|${n}`; let v = SHIFTS.get(k); if (!v) SHIFTS.set(k, v = ymd(addD(pd(s), n))); return v; };
  // A date in words. A formatter is slow to make, so each kind is made once.
  const FORMATS = {}, dayText = (s, o) => { const d = pd(s), k = JSON.stringify(o); return d ? (FORMATS[k] ||= new Intl.DateTimeFormat('en-GB', o)).format(d) : ''; };
  const avg = a => { const v = a.filter(isNum); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : null; };
  const median = a => { const v = a.filter(isNum).sort((x, y) => x - y), n = v.length; return n ? (n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2) : null; };
  const cap1 = x => x ? x[0].toUpperCase() + x.slice(1) : x;
  const r1 = v => isNum(v) ? Math.round(v * 10) / 10 : null;
  const hm = m => { if (!isNum(m)) return null; const t = Math.round(m); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
  const mss = s => { if (!isNum(s)) return null; const t = Math.round(s); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
  const toMin = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
  const toClock = m => { const x = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  // ---------- sessions ----------
  const QUAL = /interval|tempo|threshold|vo2|ftp|css|test|sweet ?spot|race pace|hill|fartlek|quality|brick|max/i;
  // Extras: hikes, climbing and mobility. They are training the body feels (load, calories, form), but not swim, bike or run volume:
  // their time is shown on its own as time done, never inside the hours, a target or a share of the plan. Nor are they ever key, quality or a test.
  const EXTRA = ['hike', 'climb', 'mobility'];
  const isExtra = s => EXTRA.includes(s.sport);
  // The names the coach or Garmin may use for the same sport.
  const SPORT_AS = { strength: 'rings', strength_training: 'rings', gym: 'rings', weights: 'rings', hiking: 'hike', trek: 'hike', trekking: 'hike', climbing: 'climb', rock_climbing: 'climb', indoor_climbing: 'climb', bouldering: 'climb', yoga: 'mobility', stretching: 'mobility',
    running: 'run', trail_running: 'run', treadmill_running: 'run', treadmill: 'run', cycling: 'bike', ride: 'bike', biking: 'bike', indoor_cycling: 'bike', swimming: 'swim', pool_swim: 'swim', lap_swimming: 'swim', open_water_swimming: 'swim', open_water: 'swim' };
  const sportOf = sp => { const k = typeof sp === 'string' ? sp.trim().toLowerCase().replace(/[\s-]+/g, '_') : ''; return Object.hasOwn(SPORT_AS, k) ? SPORT_AS[k] : ['swim', 'bike', 'run', 'rings', ...EXTRA].includes(k) ? k : sp; };
  const isQ = s => !isExtra(s) && (s.quality === true || (s.quality !== false && QUAL.test(`${s.title || ''}`)));
  const isTest = s => !isExtra(s) && /\btest\b/i.test(s.title || '');
  const isLong = s => (s.sport === 'run' || s.sport === 'bike') && /\blong\b/i.test(s.title || '');
  const isStrength = s => s.sport === 'rings' || s.sport === 'strength';
  // What a session is, for the rules: test, quality, long, strength, extra, swim, or easy.
  const kindOf = s => isStrength(s) ? 'strength' : isExtra(s) ? 'extra' : isTest(s) ? 'test' : isQ(s) ? 'quality' : isLong(s) ? 'long' : s.sport === 'swim' ? 'swim' : 'easy';
  // The sessions that decide a week: hard runs and rides, the long run, the long ride, tests. Swims and strength are not key.
  const isKey = s => { const k = kindOf(s); return k === 'test' || k === 'long' || (k === 'quality' && s.sport !== 'swim'); };
  const sesId = s => [s.date, s.start || '', s.sport || '', s.title || ''].join('|');
  const sesMin = s => isNum(s.actual?.min) ? s.actual.min : null;
  // Strength supports the plan and is tracked as done or not done. Its time never counts in hours, done or planned.
  // It still counts as a session, and its load still counts in form and recovery.
  const planMin = s => !isStrength(s) && !isExtra(s) && isNum(s.planned_min) ? s.planned_min : 0;
  // The Sheet's weekly targets were set with two strength sessions inside. Take them out, unless the target is already without them.
  // The same goes for slots of extras (mobility): whatever the target was summed from, what is left is swim, bike and run.
  const EXTRA_SLOT = /mobil|hik|climb/i;
  function enduranceTarget(w) {
    const m = w?.slot_minutes; if (!isNum(w?.target_hours) || !m || typeof m !== 'object') return w?.target_hours;
    const t = w.target_hours * 60, S = isNum(m.strength_each) ? 2 * m.strength_each : 0; let E = 0, X = 0;
    for (const [k, v] of Object.entries(m)) if (k !== 'strength_each' && isNum(v)) EXTRA_SLOT.test(k) ? X += v : E += v;
    const off = [0, S, X, S + X].reduce((b, x) => Math.abs(t - E - x) < Math.abs(t - E - b) ? x : b, 0); // what the target holds on top of E
    return off ? (t - off) / 60 : w.target_hours;
  }
  const timeDone = s => s.status === 'done' ? (sesMin(s) ?? (isNum(s.planned_min) ? s.planned_min : 0)) : 0;
  const doneMin = s => isStrength(s) || isExtra(s) ? 0 : timeDone(s);
  const extraMin = s => isExtra(s) ? timeDone(s) : 0;
  const isDone = s => s.status === 'done' && !!s.actual;
  const indoorRun = s => s.place === 'in' || /treadmill/i.test(s.title || '') || (s.status === 'done' && /\bon (?:a|the) (?:\w+ )?treadmill\b|treadmill pace/i.test(s.description || '')), trail = s => s.place === 'trail' || /trail|mountain|\bmtb\b/i.test(s.title || '');

  // ---------- weeks ----------
  function weekRange(D, n) {
    const w = arr(D.weeks).find(x => x.week === n);
    if (w && pd(w.start)) return [w.start, w.end || shift(w.start, 6)];
    const s = D.plan?.start_date; if (!pd(s)) return [null, null];
    return [shift(s, (n - 1) * 7), shift(s, n * 7 - 1)];
  }
  const weekOf = (D, date) => arr(D.weeks).find(w => w.start && w.end && w.start <= date && date <= w.end)?.week ?? null;
  // The plan week a session counts toward: session.week when the coach sets it (a session moved over the weekend), else its date.
  const weekOfSes = (D, s) => isNum(s.week) ? s.week : weekOf(D, s.date);
  const weekSes = (D, n) => { const [a, b] = weekRange(D, n); return a ? arr(D.sessions).filter(s => isNum(s.week) ? s.week === n : s.date >= a && s.date <= b) : []; };

  // ---------- zones by date ----------
  // A test sets the zones from the day it was done. Older sessions keep the zones that were in effect on their own date,
  // and before the first test the coach's own zones hold. So a new test never rewrites the past.
  const TESTS = { LTHR: { key: 'lthr_bpm', re: /(\d{3})\s*bpm/i, lo: 120, hi: 210 }, FTP: { key: 'ftp_w', re: /(\d{2,3})\s*w/i, lo: 60, hi: 500 } };
  // Done tests of one type with a usable number, oldest first. The number comes from its own field, else from the result text.
  function testList(D, type) {
    const c = TESTS[type];
    return arr(D.tests).filter(x => x && String(x.test || '').toUpperCase().includes(type) && pd(x.done)).map(x => {
      const own = x[c.key] == null || x[c.key] === '' ? NaN : +x[c.key];
      return { date: x.done.slice(0, 10), v: Math.round(isNum(own) ? own : +(c.re.exec(String(x.result || ''))?.[1])) };
    }).filter(x => isNum(x.v) && x.v >= c.lo && x.v <= c.hi).sort((a, b) => a.date.localeCompare(b.date));
  }
  // Friel's running zones from the threshold heart rate. z5 is everything from threshold up; z5a, z5b and z5c split it.
  function friel(L, max) {
    const p = x => Math.round(L * x), top = isNum(max) && max > p(1.06) ? max : null;
    return { z1: [0, p(.85) - 1], z2: [p(.85), p(.9) - 1], z3: [p(.9), p(.95) - 1], z4: [p(.95), L - 1], z5: [L, top], z5a: [L, p(1.03) - 1], z5b: [p(1.03), p(1.06)], z5c: [p(1.06) + 1, top] };
  }
  // Coggan's power zones from FTP.
  function coggan(F) { const p = [0, .55, .75, .9, 1.05, 1.2].map(x => Math.round(F * x)), o = {}; for (let i = 1; i < 6; i++) o['z' + i] = [i > 1 ? p[i - 1] + 1 : 0, p[i]]; return o; }
  // The zones of a sport on a date: hr and power by zone, easy range, easy cap, threshold, and the test behind them (null = the coach's estimate).
  function zonesAt(D, sp, date = '9999-12-31') {
    const z = D.zones?.[sp] && typeof D.zones[sp] === 'object' ? D.zones[sp] : {}, rg = v => Array.isArray(v) ? v : null;
    const all = sp === 'run' ? testList(D, 'LTHR') : sp === 'bike' ? testList(D, 'FTP') : [], T = all.filter(x => x.date <= date).pop() || null;
    if (sp === 'run') {
      // The easy range agreed with the coach goes with the latest test, as long as it sits in zone 2 of that test.
      const hr = T ? friel(T.v, z.hr_max_bpm) : z.hr_zones_bpm || null, said = rg(z.easy_hr_range_bpm), ours = T && T === all[all.length - 1] && said && Math.abs(said[0] - hr.z2[0]) <= 4 && Math.abs(said[1] - hr.z2[1]) <= 4;
      const easy = T && !ours ? hr.z2 : said;
      return { hr, easy, cap: easy?.[1] ?? (T ? null : z.easy_cap_bpm) ?? null, lthr: T ? T.v : null, pace: z.pace_zones || null, power: null, test: T };
    }
    if (sp !== 'bike') return { hr: z.hr_zones_bpm || null, easy: null, cap: null, pace: z.pace_zones || null, power: null, test: null };
    // Before the first FTP test: the estimate the coach used then, if the zone notes still name it ("Replaces the NNN W estimate").
    const was = !T && all.length ? +(/(\d{2,3})\s*W\s+estimate/i.exec(String(z.ftp_status || ''))?.[1]) || null : null, ftp = T ? T.v : all.length ? was : isNum(z.ftp_w) ? z.ftp_w : null;
    const power = T || was ? coggan(ftp) : all.length ? null : z.power_zones_w || null;
    return { hr: z.hr_zones_bpm || null, easy: null, cap: z.z2_hr_cap_bpm ?? null, pace: null, ftp, power, z2w: power?.z2 || (all.length ? null : rg(z.z2_w)), test: T };
  }

  // ---------- laps, pace, drift ----------
  const lapSec = l => isNum(l.sec) ? l.sec : isNum(l.min) ? l.min * 60 : null;
  const lapKm = l => isNum(l.km) ? l.km : isNum(l.m) ? l.m / 1000 : null;
  function lapPace(sp, l) { // s per km (run), s per 100 m (swim), km/h (bike)
    if (sp === 'run' && isNum(l.pace_s_per_km)) return l.pace_s_per_km;
    if (sp === 'swim' && isNum(l.pace_s_per_100m)) return l.pace_s_per_100m;
    const t = lapSec(l), k = lapKm(l); if (!t || !k) return null;
    return sp === 'bike' ? k / (t / 3600) : sp === 'swim' ? t / (k * 10) : t / k;
  }
  // Swim work laps only (rest laps and laps with no distance left out): total seconds and metres, or null.
  // Older swims store lap distance in m, newer ones in km.
  function swimNet(a) {
    let sec = 0, m = 0;
    for (const l of arr(a?.laps)) {
      const lm = isNum(l?.m) ? l.m : (isNum(l?.km) ? l.km : 0) * 1000;
      if (!l || l.kind === 'rest' || !(lm > 0) || !isNum(l.sec)) continue;
      sec += l.sec; m += lm;
    }
    return sec > 0 && m > 0 ? { sec, m } : null;
  }
  // Pace is worked out from the synced time and distance: s/km (run), s/100 m (swim), km/h (bike).
  // Swim: Garmin's pace if synced, else moving pace from the work laps, else total time / distance (includes rests).
  function paceOf(s) {
    const a = s.actual || {};
    if (s.sport === 'swim') {
      if (isNum(a.pace_s_per_100m) && a.pace_s_per_100m > 0) return a.pace_s_per_100m;
      const n = swimNet(a); if (n) return Math.round(n.sec / (n.m / 100));
    }
    if (!isNum(a.min) || !isNum(a.km) || a.km <= 0 || a.min <= 0) return null;
    return s.sport === 'run' ? a.min * 60 / a.km : s.sport === 'swim' ? a.min * 60 / (a.km * 10) : s.sport === 'bike' ? a.km / (a.min / 60) : null;
  }
  // Heart-rate drift (aerobic decoupling) of a steady run or ride: output per heartbeat, first half against second half.
  // Laps in the first 8 minutes are warm-up. Returns null when the laps can't answer it (too short, too coarse, intervals).
  const DRIFT = { warm: 480, min: 1800, maxLap: .45, spread: .15, good: 5 };
  function driftOf(s) {
    if ((s.sport !== 'run' && s.sport !== 'bike') || s.status !== 'done' || isQ(s)) return null;
    let L = arr(s.actual?.laps).filter(Boolean); const W = arr(s.workout?.steps), km = s.actual?.km;
    if (L.length < 3 || L.some(l => l.kind === 'rest' || l.kind === 'recovery')) return null;
    // Run laps saved without a distance: when there is one lap per kilometre, they are the watch's 1 km laps.
    if (s.sport === 'run' && isNum(km) && Math.abs(km - L.length) < .3 && L.every(l => lapKm(l) == null && !isNum(l.pace_s_per_km))) L = L.map(l => ({ ...l, km: 1 }));
    let el = 0; const use = [];
    for (const l of L) {
      const t = lapSec(l), k = isNum(l.step) ? W[l.step - 1]?.kind : null; if (!t) return null;
      const warm = el < DRIFT.warm || k === 'warmup' || k === 'cooldown'; el += t;
      if (warm) continue;
      const pc = lapPace(s.sport, l), out = s.sport === 'bike' ? l.avg_power : pc ? 1000 / pc : null;
      if (!isNum(out) || !isNum(l.avg_hr) || !out || !l.avg_hr) return null;
      use.push({ t, out, hr: l.avg_hr });
    }
    const T = use.reduce((a, l) => a + l.t, 0), outs = use.map(l => l.out);
    if (use.length < 3 || T < DRIFT.min || Math.max(...use.map(l => l.t)) > T * DRIFT.maxLap || (Math.max(...outs) - Math.min(...outs)) / avg(outs) > DRIFT.spread) return null;
    const h = [[0, 0], [0, 0]]; let at = 0;
    for (const l of use) { const a = Math.max(0, Math.min(l.t, T / 2 - at)), b = l.t - a; h[0][0] += l.out * a; h[0][1] += l.hr * a; h[1][0] += l.out * b; h[1][1] += l.hr * b; at += l.t; }
    const e1 = h[0][0] / h[0][1], e2 = h[1][0] / h[1][1];
    return Math.round((e1 - e2) / e1 * 1000) / 10;
  }

  // ---------- fitness at a fixed heart rate ----------
  // "How fast do I run at 150 bpm?" is a fairer question than metres per heartbeat, which rises just by running harder.
  // Speed and power grow in step with heart-rate reserve (heart rate above resting), so a steady session is moved
  // along that line to one reference heart rate. Only sessions near the reference count; treadmill pace and trails are left out.
  const STEADY = { run: { hr: 150, near: 20, min: 20 }, bike: { hr: 130, near: 20, min: 20 } };
  function atHr(D, s) { // run: seconds per km at 150 bpm · bike: watts at 130 bpm
    const c = STEADY[s.sport], a = s.actual;
    if (!c || !isDone(s) || isQ(s) || indoorRun(s) || trail(s) || !isNum(a.avg_hr) || !isNum(a.min) || a.min < c.min || Math.abs(a.avg_hr - c.hr) > c.near) return null;
    const rest = isNum(D.baselines?.rhr_28d) ? D.baselines.rhr_28d : 50, f = (c.hr - rest) / (a.avg_hr - rest);
    if (s.sport === 'run') return isNum(a.km) && a.km > 0 ? a.min * 60 / a.km / f : null;
    return isNum(a.avg_power) && a.avg_power > 0 ? a.avg_power * f : null;
  }
  // The last 4 weeks against the 8 weeks before them. pct > 0 always means fitter.
  function steadyTrend(D, sp, t) {
    const at = (from, to) => arr(D.sessions).filter(s => s.sport === sp && s.date > shift(t, -from) && s.date <= shift(t, -to)).map(s => atHr(D, s)).filter(isNum);
    const now = at(28, 0), before = at(84, 28);
    if (now.length < 2 || before.length < 2) return null;
    const a = avg(now), b = avg(before), ch = (a - b) / b * 100;
    return { now: a, before: b, pct: r1(sp === 'run' ? -ch : ch), n: now.length, nb: before.length };
  }

  // ---------- efficiency ----------
  // More for the same effort: swim pace with SWOLF and strokes, bike power per heartbeat (Efficiency Factor), run metres per heartbeat.
  const EFF = { swimMin: .4, bikeMin: 40, runMin: 20, roll: 28, pool: 50 };
  const openWater = s => s.place ? s.place === 'open' : /open.?water|sea|lake|ocean/i.test(s.title || '');
  // Pool length in metres. Garmin's SWOLF is (seconds + strokes) per length, so the number of lengths follows from it.
  function poolLen(s) {
    const a = s.actual || {}; if (s.sport !== 'swim' || openWater(s) || !isNum(a.km) || !isNum(a.avg_swolf) || !a.avg_swolf || !isNum(a.total_strokes)) return null;
    const pc = paceOf(s); if (!pc) return null;
    const L = a.km * 1000 * a.avg_swolf / (pc * a.km * 10 + a.total_strokes);
    return [25, 33.3, 50].find(p => Math.abs(L - p) / p < .06) ?? null;
  }
  // Pools differ in length, so SWOLF and strokes are counted per 50 m. In a 50 m pool these are Garmin's own numbers.
  function swimEff(s) {
    if (s.sport !== 'swim' || !isDone(s) || openWater(s) || !isNum(s.actual.km) || s.actual.km < EFF.swimMin) return null;
    const a = s.actual, pace = paceOf(s), pool = poolLen(s), own = pool === EFF.pool, n = a.km * 1000 / EFF.pool; if (!isNum(pace)) return null;
    const str = own && isNum(a.avg_strokes_per_length) ? a.avg_strokes_per_length : isNum(a.total_strokes) && a.total_strokes > 0 ? a.total_strokes / n : null;
    return { pace, swolf: own ? a.avg_swolf : str != null ? pace * EFF.pool / 100 + str : null, strokes: str, pool };
  }
  const easyOn = (D, s, min) => { const a = s.actual, cap = capOf(D, s.sport, s.date); return isDone(s) && !isQ(s) && !isTest(s) && isNum(a.min) && a.min >= min && isNum(a.avg_hr) && a.avg_hr >= 80 && !(isNum(cap) && a.avg_hr > cap); };
  // Watts per heartbeat of an easy ride. Warm-up and cool-down laps are left out when the laps are synced; older rides have no laps, so the whole ride counts.
  function bikeEff(D, s) {
    if (s.sport !== 'bike' || !easyOn(D, s, EFF.bikeMin) || !(s.actual.avg_power > 0)) return null;
    const L = arr(s.actual.laps).filter(Boolean), W = arr(s.workout?.steps);
    if (L.length > 1 && L.every(l => lapSec(l) && isNum(l.avg_power) && isNum(l.avg_hr) && l.avg_hr > 0)) {
      const out = l => /warm|cool/i.test(`${l.kind || ''} ${l.label || ''} ${isNum(l.step) ? W[l.step - 1]?.kind || '' : ''}`), U = L.filter(l => !out(l)), sum = f => U.reduce((x, l) => x + f(l) * lapSec(l), 0);
      if (sum(() => 1) >= 1200) return { v: sum(l => l.avg_power) / sum(l => l.avg_hr), laps: true, cut: U.length < L.length };
    }
    return { v: s.actual.avg_power / s.actual.avg_hr, laps: false, cut: false };
  }
  // Metres per heartbeat of an easy run. Treadmill pace is not measured by the watch, and hills make trail pace say nothing about fitness.
  function runEff(D, s) {
    if (s.sport !== 'run' || indoorRun(s) || trail(s) || !easyOn(D, s, EFF.runMin) || !(s.actual.km > 0)) return null;
    return { v: s.actual.km * 1000 / s.actual.min / s.actual.avg_hr };
  }
  // Every session that counts, oldest first: { s, date, v } and for swims also swolf and strokes (v = pace).
  // A swim where both the pace and the strokes are 25% above the usual: the watch was set to a shorter pool than the real one.
  const oddSwims = P => { const p = median(P.map(x => x.v)), n = median(P.map(x => x.strokes)); return P.length < 5 ? [] : P.filter(x => x.v > p * 1.25 && x.strokes > n * 1.25); };
  function effPoints(D, sp, t, all) {
    const P = arr(D.sessions).filter(s => s.sport === sp && s.date <= t).map(s => { const e = sp === 'swim' ? swimEff(s) : sp === 'bike' ? bikeEff(D, s) : sp === 'run' ? runEff(D, s) : null; return e && { s, date: s.date, ...e, v: sp === 'swim' ? e.pace : e.v }; }).filter(Boolean).sort((a, b) => a.date.localeCompare(b.date));
    const odd = sp === 'swim' && !all ? oddSwims(P) : []; return odd.length ? P.filter(p => !odd.includes(p)) : P;
  }
  // Average of the 4 weeks that end on this date.
  const effAvg = (P, date, k = 'v', days = EFF.roll) => { const from = shift(date, -days); return avg(P.filter(p => p.date > from && p.date <= date).map(p => p[k])); };
  // The last 4 weeks against the 8 weeks before. pct > 0 always means better.
  function effTrend(P, sp, t, k = 'v') {
    const a = shift(t, -28), b = shift(t, -84), N = P.filter(p => p.date > a && isNum(p[k])), O = P.filter(p => p.date > b && p.date <= a && isNum(p[k]));
    const now = avg(N.map(p => p[k])), before = avg(O.map(p => p[k])), ch = N.length > 1 && O.length > 1 ? r1((now - before) / before * 100) : null;
    return { now, before, n: N.length, nb: O.length, pct: ch == null ? null : sp === 'swim' ? -ch : ch };
  }

  // ---------- morning readiness ----------
  // The coach's thresholds, checked per metric. A rule set in D.readiness_rules overrides these key by key.
  const READY_DEF = { sleep_score: [60, 70], sleep_h: [5, 6], rhr_red: 55, rhr_yellow: 52, rhr_above_14d: 3, rhr_two_days: 53, hrv_base_low: 45, hrv_falls: 3, bedtime_after: '01:00' };
  const worst = (...l) => l.includes('bad') ? 'bad' : l.includes('warn') ? 'warn' : l.includes('ok') ? 'ok' : null;
  // Garmin calls HRV unbalanced when the 7-day average leaves the usual range, so one bad night can colour a week of good mornings.
  // It is a warning only when this night was below the range too, or when the average fell on each of the last mornings (hrv_falls).
  // Above the range is never a warning. Without the night's number it stays a warning.
  function hrvCalm(D, m, R) {
    const night = m.hrv_overnight_ms, wk = m.hrv_7d_ms, before = i => arr(D.daily).find(x => x.date === shift(m.date, -i))?.hrv_7d_ms;
    if (isNum(wk) && wk > R.hrv_base_low) return true;
    if (!isNum(night) || night < R.hrv_base_low) return false;
    const w = [wk]; for (let i = 1; i <= R.hrv_falls; i++) w.push(before(i));
    return !w.every((v, i) => isNum(v) && (!i || v > w[i - 1]));
  }
  const ready = D => Object.assign({}, READY_DEF, D.readiness_rules || {});
  function checks(D, m) {
    const R = ready(D);
    const prev = arr(D.daily).filter(x => x.date < m.date && x.date >= shift(m.date, -14) && isNum(x.rhr_bpm)).map(x => x.rhr_bpm);
    const rhr14 = prev.length >= 5 ? avg(prev) : null, hs = String(m.hrv_status || '').toLowerCase();
    const low = (v, [bad, warn]) => !isNum(v) ? null : v < bad ? 'bad' : v < warn ? 'warn' : 'ok';
    const bt = typeof m.bedtime === 'string' && /^\d{1,2}:\d{2}$/.test(m.bedtime) ? m.bedtime.padStart(5, '0') : null;
    const high = v => isNum(v) && isNum(R.rhr_two_days) && v >= R.rhr_two_days, rhrTwo = high(m.rhr_bpm) && high(arr(D.daily).find(x => x.date === shift(m.date, -1))?.rhr_bpm);
    return {
      rhr14, bt, rhrTwo,
      sleep: worst(low(m.sleep_score, R.sleep_score), low(m.sleep_hours, R.sleep_h)),
      hrv: /low|poor/.test(hs) ? 'bad' : /unbalanced/.test(hs) ? (hrvCalm(D, m, R) ? 'ok' : 'warn') : /balanced/.test(hs) ? 'ok' : null,
      rhr: !isNum(m.rhr_bpm) ? null : m.rhr_bpm >= R.rhr_red ? 'bad' : rhrTwo || m.rhr_bpm >= R.rhr_yellow || (isNum(rhr14) && m.rhr_bpm - rhr14 >= R.rhr_above_14d) ? 'warn' : 'ok',
      bed: bt ? (bt >= R.bedtime_after && bt < '12:00' ? 'warn' : 'ok') : null
    };
  }
  // Where each measure sits on its own scale from worst (0) to best (1), with the limits of the rules at the same places for all four: flag up to .25, watch up to .45, fine above.
  // The level always decides the stretch, so the place and the colour can never say two things. Sleep takes the worse of hours and score, as the rules do.
  const SCALE = { bad: [.04, .21], warn: [.29, .41], ok: [.51, .96] };
  function scalePos(D, m) {
    const R = ready(D), c = checks(D, m), at = (v, P) => { // P: [value, place] from worst to best, straight lines between them
      if (!isNum(v)) return null; const up = P[P.length - 1][0] > P[0][0], k = x => up ? x : -x; if (k(v) <= k(P[0][0])) return 0;
      for (let i = 1; i < P.length; i++) if (k(v) <= k(P[i][0])) return P[i - 1][1] + (v - P[i - 1][0]) / (P[i][0] - P[i - 1][0]) * (P[i][1] - P[i - 1][1]); return 1;
    };
    const put = (p, lv, lo) => p == null || !SCALE[lv] ? null : Math.round(Math.max(lo ?? SCALE[lv][0], Math.min(SCALE[lv][1], p)) * 1000) / 1000;
    const S = R.sleep_score, H = R.sleep_h, two = [at(m.sleep_hours, [[2, 0], [H[0], .25], [H[1], .45], [9, 1]]), at(m.sleep_score, [[30, 0], [S[0], .25], [S[1], .45], [100, 1]])].filter(v => v != null);
    const B = isNum(m.hrv_base_low) ? m.hrv_base_low : R.hrv_base_low, T = isNum(m.hrv_base_high) && m.hrv_base_high > B ? m.hrv_base_high : B * 1.25, bt = bedMin(m.bedtime), last = bedMin(R.bedtime_after);
    return {
      sleep: put(two.length ? Math.min(...two) : null, c.sleep), hrv: put(at(m.hrv_overnight_ms, [[B * .6, 0], [B * .8, .25], [B, .45], [T + 5, 1]]), c.hrv),
      rhr: put(at(m.rhr_bpm, [[R.rhr_red + 10, 0], [R.rhr_red, .25], [R.rhr_yellow, .45], [R.rhr_yellow - 10, 1]]), c.rhr), bed: put(at(bt, [[last + 180, 0], [last, .45], [last - 180, 1]]), c.bed, c.bed === 'warn' ? SCALE.bad[0] : null)
    };
  }
  // The colour the rules give a morning, from Garmin's numbers alone. Only four measures count: sleep, resting HR, HRV, bedtime.
  // Red: two severe, one severe with a warning, or under 5 h of sleep. Yellow: an HRV warning, two warnings, one severe, or a high resting HR two mornings in a row. Green: the rest.
  // Green needs sleep, resting HR and HRV to be there. With one of them missing and nothing wrong, the colour stays open (null).
  const RULES_FROM = '2026-12-22', FLAG_N = { green: 0, yellow: 1, red: 2 }; // the rules were agreed on that day; earlier mornings keep the coach's colour
  function ruleFlag(D, x) {
    if (!x) return null;
    const R = ready(D), c = checks(D, x), L = [c.sleep, c.rhr, c.hrv, c.bed], bad = L.filter(v => v === 'bad').length, warn = L.filter(v => v === 'warn').length;
    const off = v => v === 'bad' || v === 'warn', why = [], veryShort = isNum(x.sleep_hours) && x.sleep_hours < R.sleep_h[0];
    if (off(c.sleep)) why.push([isNum(x.sleep_score) && x.sleep_score < R.sleep_score[1] ? `sleep score ${x.sleep_score}` : '', isNum(x.sleep_hours) && x.sleep_hours < R.sleep_h[1] ? `${hm(x.sleep_hours * 60)} h of sleep` : ''].filter(Boolean).join(', '));
    if (off(c.rhr)) why.push(`resting HR ${x.rhr_bpm}${c.rhrTwo ? ', high two mornings in a row' : ''}`);
    if (off(c.hrv)) why.push(`HRV ${String(x.hrv_status).toLowerCase()}`);
    if (off(c.bed)) why.push(`bedtime ${c.bt}`);
    const flag = bad >= 2 || (bad && warn) || veryShort ? 'red' : bad || warn >= 2 || c.hrv === 'warn' || c.rhrTwo ? 'yellow' : c.sleep && c.rhr && c.hrv ? 'green' : null;
    return flag ? { flag, why } : null;
  }

  // ---------- reading the coach's data ----------
  // The coach writes the Sheet by hand, so a field can come under another name or a number as text. Read what was meant instead of hiding it,
  // and work out here what is plain arithmetic: the morning colour, a day's food totals and its balance. Works on copies and can run twice.
  const TXT = /(^|_)(id|label|name|pace|note|time|date|start|end|title|kind|status|at)$/;
  // "1,800" and "7,1" are numbers too, and so is "45 min" in a field that counts minutes.
  const numOf = (k, v) => {
    let x = v.trim(); if (!/^-?\d/.test(x)) return null; const u = /^(.*\d)\s*([a-z%]+)$/i.exec(x);
    if (u) { const unit = u[2].toLowerCase(); if (!k.split('_').includes(unit) && !(unit === 'bpm' && /hr/.test(k)) && !(unit === 'w' && /power/.test(k))) return null; x = u[1]; }
    if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(x)) x = x.replace(/,/g, ''); else if (/^-?\d+,\d{1,2}$/.test(x)) x = x.replace(',', '.');
    return /^-?\d+(\.\d+)?$/.test(x) ? +x : null;
  };
  const nums = o => { if (!o || typeof o !== 'object' || Array.isArray(o)) return o; const r = { ...o }; for (const [k, v] of Object.entries(r)) if (typeof v === 'string' && !TXT.test(k)) { const n = numOf(k, v); if (n != null) r[k] = n; } return r; };
  const VERDICTS = ['on_target', 'harder', 'easier', 'partial', 'missed'], asList = v => typeof v === 'string' ? (v.trim() ? [v.trim()] : []) : v;
  // Running dynamics from the chest strap: ground contact time, its balance (left side), vertical oscillation and ratio, stride length.
  const DYN = ['gct_ms', 'gct_balance_left_pct', 'vertical_osc_cm', 'vertical_ratio_pct', 'stride_m'];
  const DYN_AS = { gct_ms: ['avg_gct_ms', 'ground_contact_ms', 'ground_contact_time_ms', 'avg_ground_contact_time_ms', 'gct'], gct_balance_left_pct: ['gct_balance_pct', 'gct_balance', 'ground_contact_balance', 'gct_left_pct'],
    vertical_osc_cm: ['avg_vertical_osc_cm', 'vertical_oscillation_cm', 'avg_vertical_oscillation_cm', 'vertical_osc', 'vertical_oscillation'], vertical_ratio_pct: ['avg_vertical_ratio_pct', 'vertical_ratio', 'avg_vertical_ratio'], stride_m: ['avg_stride_m', 'stride_length_m', 'avg_stride_length_m', 'stride_length'] };
  function dynOf(o) {
    if (!o || typeof o !== 'object') return o;
    for (const k of DYN) {
      let v = o[k] ?? DYN_AS[k].map(a => o[a]).find(x => x != null);
      if (typeof v === 'string') { const n = v.match(/\d+(?:\.\d+)?/g); v = n ? (k === 'gct_balance_left_pct' && /^\s*[\d.]+\s*%?\s*R/i.test(v) ? r1(100 - +n[0]) : +n[0]) : null; } // "50.7% L / 49.3% R"
      if (!isNum(v)) continue;
      o[k] = k === 'stride_m' && v > 10 ? Math.round(v) / 100 : k === 'vertical_osc_cm' && v > 30 ? r1(v / 10) : v; // Garmin exports use cm for the stride and mm for the bounce
    }
    return o;
  }
  // The belt sets the pace, but the watch guesses the distance, so on a treadmill its stride and the ratio built on it are not to be trusted.
  const BELT = ['stride_m', 'vertical_ratio_pct'];
  // What is usual for a run at this pace: the last runs within 20 s per km that have the number. Form changes with pace, so an easy run is never compared with a fast one.
  function dynUsual(D, s, k) {
    const p = paceOf(s), belt = BELT.includes(k); if (!isNum(p) || (belt && indoorRun(s))) return null;
    const L = arr(D.sessions).filter(o => o !== s && o.sport === 'run' && isDone(o) && !(belt && indoorRun(o)) && isNum(o.actual?.[k]) && (o.date + (o.start || '')) < (s.date + (s.start || '')) && Math.abs((paceOf(o) ?? 1e9) - p) <= 20).slice(-6);
    return L.length >= 3 ? { v: avg(L.map(o => o.actual[k])), n: L.length } : null;
  }
  // An automatic lap is named after its kilometre, and what was left at the end after its length.
  const lapName = (l, no, of, sport) => { const km = isNum(l?.km) ? l.km : isNum(l?.m) ? l.m / 1000 : null; return sport === 'swim' || km == null ? '' : Math.abs(km - 1) < .06 ? `km ${no}` : km < 1 && no > 1 && no === of ? `last ${r1(km)} km` : ''; };
  function tidyLaps(laps, steps, sport) {
    const L = laps.map(l => { const x = dynOf(nums(l)); return x && typeof x === 'object' && !isNum(x.sec) && isNum(x.min) ? { ...x, sec: Math.round(x.min * 60) } : x; });
    if (!steps.length || L.some(l => isNum(l?.step))) return L;
    // No lap says which step it belongs to. A session of one step has them all, and one lap per step is clear, also without the rests between the reps. Else only what the names make clear.
    if (steps.length === 1) return L.map((l, i) => l && ({ ...l, step: 1, ...(L.length > 1 && !l.label ? { label: lapName(l, i + 1, L.length, sport) || `Lap ${i + 1}` } : {}) }));
    if (L.length === steps.length) return L.map((l, i) => l && ({ ...l, step: i + 1 }));
    const rest = x => ['recovery', 'rest'].includes(x?.kind), S = steps.map((x, i) => rest(x) ? 0 : i + 1).filter(Boolean), solid = L.filter(l => l && !rest(l)), metres = l => isNum(l.m) ? l.m : isNum(l.km) ? l.km * 1000 : null;
    const fits = (l, x) => { const r = x?.m > 0 && metres(l) ? metres(l) / x.m : x?.min > 0 && l.sec > 0 ? l.sec / 60 / x.min : 1; return r > .6 && r < 1.7; }; // about as long as the step was meant to be
    if (solid.length === S.length && solid.every((l, i) => fits(l, steps[S[i] - 1]))) { let n = 0; return L.map(l => l && !rest(l) ? { ...l, step: S[n++] } : l); }
    const at = f => { const I = steps.map((x, i) => f(x) ? i + 1 : 0).filter(Boolean); return I.length === 1 ? I[0] : null; };
    const W = at(x => x?.kind === 'warmup'), M = at(x => ['work', 'main'].includes(x?.kind)), C = at(x => x?.kind === 'cooldown');
    return L.map(l => { const n = String(l?.label || ''), k = /^warm/i.test(n) ? W : /^rep\b/i.test(n) ? M : /^cool/i.test(n) ? C : null; return k ? { ...l, step: k } : l; });
  }
  // Distance, time and cadence give the stride. A lap whose stride says otherwise carries the numbers of another lap: better none than wrong ones.
  function lapDyn(l) {
    if (!l || ![l.km, l.sec, l.cadence, l.stride_m].every(isNum) || l.km < .2 || !(l.sec > 0) || !(l.cadence > 0) || !(l.stride_m > 0)) return l;
    if (Math.abs(l.km * 60000 / l.sec / l.cadence / l.stride_m - 1) <= .08) return l;
    const r = { ...l }; for (const k of DYN) r[k] = null; return r;
  }
  // ---------- the rows themselves ----------
  // "2027-1-2", "2.1.2027" (day first) or the day number a spreadsheet makes of a date. null: no day can be read from it.
  function dateOf(v) {
    if (isNum(v) && v > 40000 && v < 70000) return shift('1899-12-30', Math.floor(v));
    const s = String(v ?? '').trim(), a = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/.exec(s), b = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})(?!\d)/.exec(s), [y, m, d] = a ? [+a[1], +a[2], +a[3]] : b ? [+b[3], +b[2], +b[1]] : [0];
    if (!y || m < 1 || m > 12 || d < 1 || d > new Date(y, m, 0).getDate()) return null;
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  const clockOf = v => { const m = /^(\d{1,2})[:.](\d{2})(?::\d{2})?$/.exec(typeof v === 'string' ? v.trim() : ''); return m && +m[1] < 24 && +m[2] < 60 ? `${m[1].padStart(2, '0')}:${m[2]}` : v; };
  const STATE_AS = { completed: 'done', complete: 'done', finished: 'done', canceled: 'skipped', cancelled: 'skipped', missed: 'skipped', scheduled: 'planned', upcoming: 'planned', rescheduled: 'moved' };
  const stateOf = s => { const k = String(s.status ?? '').trim().toLowerCase(); return ['planned', 'done', 'skipped', 'moved'].includes(k) ? k : STATE_AS[k] || (isNum(+s.actual?.min) && +s.actual.min > 0 ? 'done' : 'planned'); };
  const flagOf = v => { const s = String(v ?? '').toLowerCase(); return ['green', 'yellow', 'red'].find(f => new RegExp(`\\b${f}\\b`).test(s)) ?? (v || null); };
  const plain = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  // One over the other, field by field. What the upper one leaves empty stays.
  const lay = (a, b) => { if (!plain(a) || !plain(b)) return b == null ? a : b; const r = { ...a }; for (const k of Object.keys(b)) r[k] = k in a ? lay(a[k], b[k]) : b[k]; return r; };
  // The first pass over what came from the Sheet: days, hours, sports and states as they were meant, and two rows for one thing joined (the later one wins).
  // A row without a day cannot be shown anywhere, so it is named in D.lost: otherwise nobody would know that it is missing.
  function clean(D) {
    const lost = [], joined = [], join = (L, key, say) => { const at = new Map(), out = []; for (const x of L) { const k = key(x), i = at.get(k); if (i == null) { at.set(k, out.length); out.push(x); } else { out[i] = lay(out[i], x); joined.push({ d: x.date, text: say(x) }); } } return out; };
    const rows = (k, f) => arr(D[k]).flatMap(x => { if (x == null) return []; const d = plain(x) ? dateOf(x.date) : null; if (!d) { lost.push(`A row of ${k} has no valid date (${plain(x) ? [x.date ?? 'empty', x.title].filter(Boolean).join(', ') : 'not an object'}). The app does not see it`); return []; } return [f({ ...x, date: d })]; });
    let S = rows('sessions', s => { const r = { ...s, sport: sportOf(s.sport), status: stateOf(s) }; for (const k of ['start', 'end']) if (k in r) r[k] = clockOf(r[k]); return r; });
    S = join(S, sesId, s => `Two rows for ${s.title || s.sport}, joined into one`);
    // The result came as a new row and the planned one stayed: same day, sport and name. Short extras can really be there twice, so for them the hour has to fit too.
    for (const q of S.filter(s => s.status === 'done' || s.status === 'skipped')) {
      const P = S.filter(s => s.status === 'planned' && s.date === q.date && s.sport === q.sport && s.title && String(s.title).trim().toLowerCase() === String(q.title || '').trim().toLowerCase()), a = toMin(P[0]?.start), b = toMin(q.start);
      if (P.length !== 1 || (isExtra(q) && a != null && b != null && Math.abs(a - b) > 180)) continue;
      S = S.filter(s => s !== P[0]).map(s => s === q ? lay(P[0], q) : s); joined.push({ d: q.date, text: `The plan and the result of ${q.title} were two rows, joined into one` });
    }
    D.sessions = S.sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')));
    D.daily = join(rows('daily', x => ('readiness_flag' in x ? { ...x, readiness_flag: flagOf(x.readiness_flag) } : x)), x => x.date, () => 'Two rows for this day, joined into one').sort((a, b) => a.date.localeCompare(b.date));
    D.weeks = arr(D.weeks).filter(w => w && isNum(+w.week)).map(w => { const r = { ...nums(w), week: +w.week }; for (const k of ['start', 'end']) if (r[k]) r[k] = dateOf(r[k]) ?? r[k]; return { ...r, target_hours: enduranceTarget(r) }; }).sort((a, b) => a.week - b.week);
    D.phases = arr(D.phases).filter(Boolean);
    D.coach_log = arr(D.coach_log).map(x => typeof x === 'string' ? { date: dateOf(x) || '', change: x } : x && x.date ? { ...x, date: dateOf(x.date) ?? x.date } : x);
    D.lost = lost; D.joined = [...arr(D.joined), ...joined];
    return D;
  }
  // A careless edit can wipe what took months to write. What the last copy on the phone had and the new one lost comes back from the copy and is named, until the coach puts it right.
  // Only settled days count, and only when more than two are gone: taking out a single row is the coach's right.
  function guard(now, old, t) {
    const lost = [], data = { ...now }; if (!plain(now) || !plain(old)) return { data: now, lost };
    const size = v => Array.isArray(v) ? v.length : plain(v) ? Object.keys(v).length : 0, NAME = { plan: 'plan dates', phases: 'phases', weeks: 'weeks', zones: 'zones', tests: 'tests', coach_log: 'log' };
    for (const k of Object.keys(NAME)) { const a = size(old[k]), b = size(now[k]); if (a && (!b || (k === 'weeks' && b < a - 2))) { data[k] = old[k]; lost.push(b ? `${a - b} of ${a} weeks are gone from the plan (weeks in meta)` : `The ${NAME[k]} are gone from the Sheet (${k} in meta)`); } }
    const end = shift(t, -3), by = L => arr(L).reduce((m, x) => { const d = plain(x) ? dateOf(x.date) : null; if (d && d <= end) m.set(d, [...(m.get(d) || []), x]); return m; }, new Map());
    for (const [k, name] of [['sessions', 'sessions'], ['daily', 'days']]) {
      const A = by(old[k]), B = by(now[k]), gone = [];
      for (const [d, L] of A) { const M = [...(B.get(d) || [])], n = L.length - M.length; if (n <= 0) continue; const same = x => M.findIndex(y => k === 'daily' || (x.actual?.garmin_id != null && x.actual.garmin_id === y.actual?.garmin_id) || (sportOf(x.sport) === sportOf(y.sport) && (x.start === y.start || x.title === y.title))); gone.push(...L.filter(x => { const i = same(x); if (i >= 0) M.splice(i, 1); return i < 0; }).slice(0, n)); }
      if (gone.length > 2) { data[k] = [...arr(now[k]), ...gone]; const D2 = gone.map(x => dateOf(x.date)).sort(); lost.push(`${gone.length} ${name} from ${D2[0]} to ${D2[D2.length - 1]} are gone from the Sheet (${k} tab)`); }
    }
    return lost.length ? { data, lost } : { data: now, lost };
  }
  // A planned workout under the names the app reads.
  const STEP_AS = { hr_bpm: ['hr', 'hr_range', 'hr_range_bpm', 'heart_rate'], cadence_rpm: ['cadence', 'cadence_spm'], power_w: ['power', 'watts'], pace: ['pace_range', 'target_pace'], text: ['description', 'desc'], label: ['name'] };
  function tidyWork(w, s) {
    const r = { ...w }, easy = !isQ(s);
    for (const k of ['conditions', 'notes']) if (typeof r[k] === 'string') r[k] = asList(r[k]);
    if (!r.garmin && r.garmin_name) r.garmin = r.garmin_name;
    if (Array.isArray(r.steps)) r.steps = r.steps.map(q => {
      if (!q || typeof q !== 'object') return q;
      const x = nums(q), n = String(x.label || x.name || x.text || '');
      for (const [k, L] of Object.entries(STEP_AS)) if (x[k] == null) { const a = L.find(a => x[a] != null); if (a) x[k] = x[a]; }
      if (!x.kind) x.kind = /^warm/i.test(n) ? 'warmup' : /^cool/i.test(n) ? 'cooldown' : /^(rest|recover)/i.test(n) ? 'recovery' : isStrength(s) ? 'set' : easy ? 'steady' : 'work';
      return x;
    });
    return r;
  }
  // Strokes under the other names the coach has used, and Garmin's SWOLF (seconds plus strokes for one length) when it was left out.
  function swimOf(a) {
    for (const [k, as] of [['total_strokes', 'strokes_total'], ['avg_strokes_per_length', 'strokes_per_length']]) if (!isNum(a[k]) && isNum(a[as])) a[k] = a[as];
    const n = isNum(a.total_strokes) && a.avg_strokes_per_length > 0 ? a.total_strokes / a.avg_strokes_per_length : null, sec = swimNet(a)?.sec ?? a.sec;
    if (!isNum(a.avg_swolf) && n && isNum(sec)) a.avg_swolf = Math.round(sec / n + a.avg_strokes_per_length);
  }
  function tidySession(s) {
    const r = nums(s);
    if (r.workout && typeof r.workout === 'object' && !Array.isArray(r.workout)) r.workout = tidyWork(r.workout, r);
    if (r.actual && typeof r.actual === 'object') {
      const a = r.actual = nums(r.actual);
      if (r.sport === 'run') dynOf(a);
      if (!isNum(a.sec) && isNum(a.min)) a.sec = Math.round(a.min * 60);
      if (a.avg_cadence == null && isNum(a.cadence)) a.avg_cadence = a.cadence;
      if (a.max_cadence == null && isNum(a.cadence_max)) a.max_cadence = a.cadence_max;
      if (r.sport === 'swim') swimOf(a);
      if (Array.isArray(a.laps)) a.laps = tidyLaps(a.laps, arr(r.workout?.steps), r.sport).map(l => r.sport === 'run' && !indoorRun(r) ? lapDyn(l) : l);
    }
    if (r.review && typeof r.review === 'object') {
      const v = r.review = nums(r.review);
      if (!v.verdict && VERDICTS.includes(v.status)) v.verdict = v.status;
      for (const k of ['went_well', 'next_time']) if (typeof v[k] === 'string') v[k] = asList(v[k]);
    }
    return r;
  }
  const FOOD_SUM = [['kcal_in', 'kcal', 30], ['protein_g', 'protein_g', 3], ['carbs_g', 'carbs_g', 3], ['fat_g', 'fat_g', 3]];
  // Where the coach's total for a day is not the sum of its meals. A total that no meal breaks down cannot be checked.
  function foodSlips(n) {
    const M = arr(n?.meals).filter(Boolean), out = []; if (!M.length) return out;
    for (const [k, mk, tol] of FOOD_SUM) { if (!M.every(m => isNum(m[mk]))) continue; const sum = r1(M.reduce((a, m) => a + m[mk], 0)); if (!isNum(n[k]) || Math.abs(sum - n[k]) > Math.max(tol, sum * .02)) out.push({ k, said: isNum(n[k]) ? n[k] : null, sum }); }
    return out;
  }
  const balState = b => b <= -150 ? 'deficit' : b >= 150 ? 'surplus' : 'balanced';
  // "vitamin_d_mcg" is vit_d_mcg. A food may also keep its vitamins one level down, in its own micros.
  const vit = o => { if (!o || typeof o !== 'object' || Array.isArray(o)) return o; const r = nums(o); for (const k of Object.keys(r)) if (/^vitamin_/.test(k)) { const n = k.replace('vitamin_', 'vit_').replace('vit_b12', 'b12'); if (r[n] == null) r[n] = r[k]; delete r[k]; } return r; };
  // A meal written only as its foods gets its totals from them.
  const tidyMeal = m => { const r = nums(m); if (r && Array.isArray(r.foods)) { r.foods = r.foods.map(f => f && typeof f === 'object' ? vit({ ...(f.micros && typeof f.micros === 'object' ? f.micros : {}), ...f }) : f); const L = r.foods.filter(f => f && typeof f === 'object'); for (const [, k] of FOOD_SUM) if (!isNum(r[k]) && L.length && L.every(f => isNum(f[k]))) r[k] = r1(L.reduce((a, f) => a + f[k], 0)); } return r; };
  const MICROS = ['iron_mg', 'calcium_mg', 'magnesium_mg', 'potassium_mg', 'zinc_mg', 'vit_c_mg', 'vit_d_mcg', 'b12_mcg', 'folate_mcg', 'omega3_g', 'fiber_g', 'sodium_mg'];
  // A day's vitamins are at least what its foods add up to. The coach's own number may hold more (a supplement, the sun) or be from earlier that day.
  function vitDay(r) {
    const F = arr(r.meals).flatMap(m => arr(m?.foods)).filter(f => f && typeof f === 'object'), own = r.micros && typeof r.micros === 'object' && !Array.isArray(r.micros) ? r.micros : {}, out = { ...own };
    for (const k of MICROS) { const V = F.map(f => f[k]).filter(isNum), s = r1(V.reduce((a, v) => a + v, 0)); if (V.length && !(own[k] >= s)) out[k] = s; }
    if (Object.keys(out).length) r.micros = out;
  }
  function tidyFood(n, date) {
    const r = nums(n); for (const k of ['micros', 'micro_targets']) if (r[k]) r[k] = vit(r[k]);
    if (!arr(r.meals).length && arr(r.foods).length) r.meals = r.foods.filter(f => f && typeof f === 'object').map(f => ({ time: f.time, name: f.name || f.food, kcal: f.kcal, protein_g: f.protein_g, carbs_g: f.carbs_g, fat_g: f.fat_g, estimated: true, foods: [f] }));
    if (Array.isArray(r.meals)) { r.meals = r.meals.map(tidyMeal); vitDay(r); }
    if (date < RULES_FROM) return r;
    const slips = foodSlips(r); for (const x of slips) r[x.k] = x.sum;
    if (slips.length) r.slips = [...arr(n.slips), ...slips];
    if (isNum(r.kcal_in) && isNum(r.kcal_out)) { const b = Math.round(r.kcal_in - r.kcal_out); if (!isNum(r.balance_kcal) || Math.abs(r.balance_kcal - b) > 3) { if (isNum(r.balance_kcal)) r.bal_said = r.balance_kcal; r.balance_kcal = b; } r.status = balState(r.balance_kcal); }
    return r;
  }
  // The morning's numbers under the other names the coach has used. "readiness" next to a colour is the coach's score.
  const DAY_AS = { sleep_hours: ['sleep_h'], wake_time: ['wake'], rhr_bpm: ['rhr'], hrv_overnight_ms: ['hrv_ms'], hrv_7d_ms: ['hrv_7d'], readiness_flag: ['readiness_color', 'readiness_colour'], readiness_score: ['readiness'] };
  const dayOf = r => { for (const [k, as] of Object.entries(DAY_AS)) if (r[k] == null) { const a = as.find(a => r[a] != null && typeof r[a] !== 'object'); if (a) r[k] = r[a]; } return r; };
  function tidy(D) {
    D.sessions = arr(D.sessions).filter(s => s && typeof s === 'object').map(tidySession);
    D.daily = arr(D.daily).filter(x => x && typeof x === 'object').map(x => { const r = dayOf(nums(x)); if (r.nutrition && typeof r.nutrition === 'object') r.nutrition = tidyFood(r.nutrition, String(r.date || '')); return r; });
    // Colours come last: the resting-HR rule looks at the two weeks before, so those numbers must be clean first.
    for (const x of D.daily) {
      if (!x || !(x.date >= RULES_FROM)) continue;
      const said = 'flag_said' in x ? x.flag_said : x.readiness_flag ?? null, ru = ruleFlag(D, x); if (!ru) continue;
      // The coach may be stricter than the rules (pain, illness, a bad feeling), never milder.
      if (said in FLAG_N && FLAG_N[said] >= FLAG_N[ru.flag]) { delete x.flag_said; x.readiness_flag = said; continue; }
      x.flag_said = said; x.readiness_flag = ru.flag;
    }
    // What the last days are measured against. Worked out here from the days themselves; the coach's own figures serve only while there are too few.
    const of = (k, n, r) => { const L = D.daily.filter(x => isNum(x[k]) && pd(x.date)), e = L.length ? L.reduce((m, x) => x.date > m ? x.date : m, '') : null, v = L.filter(x => x.date > shift(e, -n)).map(x => x[k]); return v.length >= n / 2 ? Math.round(avg(v) * r) / r : null; };
    const B = D.baselines && typeof D.baselines === 'object' ? D.baselines : {};
    D.baselines = { ...B, rhr_28d: of('rhr_bpm', 28, 1) ?? B.rhr_28d, hrv_baseline: of('hrv_overnight_ms', 28, 1) ?? B.hrv_baseline, sleep_hours_7d: of('sleep_hours', 7, 10) ?? B.sleep_hours_7d };
    return D;
  }

  // What pushed the mornings off green: how often each measure was flagged on yellow and red mornings.
  const CAUSE = { hrv: 'HRV off balance', bed: 'late bedtime', rhr: 'high resting HR', sleep: 'short or poor sleep' };
  function flagCauses(D, from, t) {
    const days = arr(D.daily).filter(x => x.date >= from && x.date <= t && ['green', 'yellow', 'red'].includes(x.readiness_flag));
    const off = days.filter(x => x.readiness_flag !== 'green'), n = {};
    for (const x of off) { const c = checks(D, x); for (const k of Object.keys(CAUSE)) if (c[k] === 'warn' || c[k] === 'bad') n[k] = (n[k] || 0) + 1; }
    return { days: days.length, off: off.length, red: off.filter(x => x.readiness_flag === 'red').length, causes: Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, c]) => [CAUSE[k], c]) };
  }

  // ---------- today's session against this morning ----------
  // The coach's own conditions on a session ("Red morning: long session -25%."), read for one colour.
  function condFor(conds, flag) {
    const out = [];
    for (const raw of arr(conds)) {
      const t = String(raw || '').trim().replace(/\.$/, '');
      if (!/\b(green|yellow|red)\b/i.test(t)) continue;
      if (!/\bnot green\b/i.test(t) && /\bgreen\b[^;,.]*\bonly\b|\bonly\b[^;,.]*\bgreen\b/i.test(t)) { out.push({ text: t, only: true, pct: null }); continue; }
      for (const p of t.split(/[;,]\s*(?=[^;,]*\b(?:green|yellow|red)\b)/i)) {
        const hits = /\b(?:not|isn.t|no) green\b/i.test(p) ? ['yellow', 'red'] : ['green', 'yellow', 'red'].filter(c => new RegExp(`\\b${c}\\b`, 'i').test(p));
        if (!hits.includes(flag)) continue;
        const pc = p.match(/[-−–]\s*(\d{1,2})\s*%/) || p.match(/(\d{1,2})\s*%\s*(?:less|shorter|off)/i);
        // "Red morning: long session -25%" -> "Long session -25%" · "not green = keep HR low" -> "Keep HR low"
        out.push({ text: cap1(p.replace(/^.*?\b(?:not green|green|yellow|red)(?:\s+(?:morning|day|flag))?(?:\s+or\s+[a-z ]{3,20})?\s*[:=]\s*/i, '').trim()), only: false, pct: pc ? +pc[1] : null });
      }
    }
    return out;
  }
  const capOf = (D, sp, date) => sp === 'bike' || sp === 'run' ? zonesAt(D, sp, date).cap : null; // the easy heart-rate cap on that date
  const lowHr = D => isNum(D.zones?.run?.z3_floor_bpm) ? D.zones.run.z3_floor_bpm : isNum(D.zones?.run?.hr_max_bpm) ? Math.round(D.zones.run.hr_max_bpm * .7) : null;
  // What the plan's rules do to a session on a yellow or red morning. Returns null when there is nothing to change:
  // a green morning, a session the coach already adapted, or a day the coach already decided on (plan_change).
  // The athlete may decide to do the session as planned. When the coach wrote that down for this colour ("Yellow morning, ... chose the full 75"),
  // the advice has been answered. Only a sentence that names the colour of this morning counts: a decision about something else must not hide it.
  function ownChoice(s, flag) {
    if (!s || !['yellow', 'red'].includes(flag)) return false;
    const T = [s.description, ...asArr(s.workout?.conditions), ...asArr(s.workout?.notes)].filter(x => typeof x === 'string').flatMap(x => x.split(/[.!?;\n]+/));
    return T.some(x => new RegExp(`\\b${flag}\\b`, 'i').test(x) && /\b(chose|chosen|decided|despite|anyway)\b|\b(per|by) (\w+['’]?s? ){0,2}decision\b|\w['’]s decision\b/i.test(x) && !/\bnot\b|\bcut\b|shorten|instead/i.test(x));
  }
  const asArr = v => Array.isArray(v) ? v : v == null ? [] : [v];
  function adjust(D, s, flag, o = {}) {
    if (!s || s.status !== 'planned' || !['yellow', 'red'].includes(flag) || o.planChange) return null;
    if (/\bcut\b|shorten|reduced|low hr|\blight\b/i.test(s.title || '')) return null;
    const own = condFor(s.workout?.conditions, flag), only = own.find(c => c.only), cut = own.find(c => isNum(c.pct)), said = own.filter(c => !c.only).map(c => c.text);
    const was = isNum(s.planned_min) ? s.planned_min : null, k = kindOf(s), red = flag === 'red', cap = capOf(D, s.sport, s.date), lo = lowHr(D), low = x => x.toLowerCase().replace(/\bhr\b/g, 'heart rate').replace(/[^a-z0-9]+/g, ' ').trim();
    const low5 = !red && cap && s.sport === 'bike' ? { hr: cap - 5 } : {}; // an easy ride on a yellow morning: 5 beats lower
    // What the coach wrote for this colour comes after the rule, as far as it says something the rule has not said already. Fewer minutes than the rule allows count, more do not.
    const LEFT = /^(?:about |up to |only )?(\d+) min\b(?: easy)?(?:,? or rest)?[,;]?\s*/i, most = m => Math.min(m, ...said.map(v => +(LEFT.exec(v)?.[1] || 0)).filter(v => v >= 10));
    const more = (head, why, min) => said.map(v => cap1((isNum(min) ? v.replace(LEFT, '') : v).replace(/^keep it,?\s+(?=hr\b|heart rate\b)/i, '').trim())).filter(v => v && !` ${low(`${head} ${why}`)} `.includes(` ${low(v)} `));
    const R = (head, why, min = null, x = {}) => { const m = more(head, why, min); return { flag, head, why: why + (m.length ? ` ${m.join('. ')}.` : ''), min, was, own: !!own.length, twice: red && !!o.redBefore, ...x }; }; // x.skip: don't do it today · x.easy: an easy session instead of the planned one · x.hr: the highest heart rate for it
    if (only || k === 'test') return R('Not today. This one needs a green morning', only && !/^green (?:morning )?only$/i.test(only.text) ? `${only.text}.` : 'Nothing is lost: it only waits.', null, { skip: true });
    if (cut && was) { const m = Math.round(was * (1 - cut.pct / 100)); return R(`About ${m} min instead of ${was}`, `The coach's rule for this session: ${said.join('; ')}.`, m); }
    if (k === 'quality') { if (red) { const m = most(Math.min(40, was || 40)); return R(`Easy only, up to ${m} min`, 'No hard work on a red morning.', m, { easy: true }); }
      const reps = said.find(x => /^\d+ reps?$/i.test(x)); return R('Move it to your next green day', `No green day left this week? Then do ${reps || 'one rep less'}.`, null, { skip: true, reps: reps || 'one rep less' }); }
    if (k === 'long') { if (!was) return R('Shorter and easy today', 'Long sessions get shorter after a hard morning.');
      const m = most(red ? Math.min(45, Math.round(was * .55)) : Math.round(was * .8));
      return red ? R(`Up to ${m} min easy, or rest`, 'On a red morning a long session drops to about half, 45 min at most.', m) : R(`About ${m} min instead of ${was}`, 'On a yellow morning a long session gets 20% shorter, at the same easy effort.', m, low5); }
    if (k === 'strength') { const r = R(red ? 'Keep it light, or skip it' : 'Keep it light', lo ? `Average heart rate under ${lo}.` : 'Low heart rate, no grinding.'); return { ...r, why: r.why.replace(/ (?:Low (?:HR|heart rate)|(?:Very )?light(?: or skip)?)\./i, '') }; }
    if (red) { const m = most(Math.min(40, was || 40)); return R(`Up to ${m} min easy, or rest`, 'Nothing hard on a red morning.', m); }
    if (k === 'swim') { const c = said.map(x => /\bCSS\s*\+\s*(\d+)/i.exec(x)).find(Boolean), r = R('Keep it, calm', `Technique first, about ${c ? c[1] : 5} s per 100 m slower than your CSS pace.`); return { ...r, why: r.why.replace(/ (?:Keep it calm, )?CSS\s*\+\s*\d+\./i, '') }; }
    return R('Keep it, easy', cap ? `Heart rate up to ${low5.hr || cap}.` : 'Same easy effort.', null, low5);
  }

  // ---------- what today really comes to ----------
  // The advice for a session of today together with your answer to it, in one place: the cards, the widget and every sum go by this.
  // D.answers: { session id: { do: 'plan' | 'less' | 'rest', why } }, what you tapped; less is the advice itself. said: the coach already wrote your decision down, or you asked for the plan exactly as it is.
  const answerOf = (D, s) => { const x = D.answers?.[sesId(s)]; return ['plan', 'less', 'rest'].includes(x?.do) ? x : null; };
  // D.clock: the minute of the day at which the data was read. From 21:00 on, when the watch has synced in the evening, after the session should have been over, and brought nothing,
  // the day counts without it, until you say it is still to come.
  function unseen(D, s) { const a = toMin(s.start), z = a == null ? null : a + (isNum(s.planned_min) ? s.planned_min : 60), y = String(D.feed?.sync || ''); return z != null && isNum(D.clock) && D.clock >= Math.max(1260, z + 120) && y.slice(0, 10) === s.date && toMin(y.slice(11, 16)) >= Math.max(1200, z); }
  function advice(D, s, t) {
    if (!s || s.date !== t || s.status !== 'planned') return null;
    const by = d => arr(D.daily).find(x => x.date === d), m = by(t), a = m ? adjust(D, s, m.readiness_flag, { planChange: m.flag_said ? null : m.plan_change, redBefore: by(shift(t, -1))?.readiness_flag === 'red' }) : null;
    return a && { a, said: ownChoice(s, m.readiness_flag) || !!s.forced?.set?.plan };
  }
  // What is left of it: { min, rest, moves, easy, late, body }, or null for exactly as planned. moves: another day, not lost. easy: an easy session in its place. late: nothing was logged.
  // body: the body asked for the rest, not the calendar. Resting on a yellow or red morning counts as that, unless you gave another reason.
  function nowOf(D, s, t, ans = answerOf(D, s)) {
    const x = advice(D, s, t);
    if (ans?.do === 'rest') { const ill = /sick|pain/i.test(ans.why || ''), tired = ans.why ? /tired/i.test(ans.why) : !!x; return { min: 0, rest: true, ...(ill || (tired && isKey(s)) ? { body: true } : {}) }; }
    if (!ans && unseen(D, s)) return { min: 0, late: true };
    if (!x || ans?.do === 'plan' || x.said) return null;
    if (x.a.skip) return { min: 0, moves: true };
    return isNum(x.a.min) && isNum(s.planned_min) && (x.a.easy || x.a.min < s.planned_min) ? { min: x.a.min, ...(x.a.easy ? { easy: true } : {}) } : null;
  }
  function settle(D, t) { for (const s of arr(D.sessions)) { const n = s.date === t && s.status === 'planned' ? nowOf(D, s, t) : null; if (n) s.now = n; else delete s.now; } return D; }
  const aheadMin = s => s.now ? s.now.min : s.planned_min; // the minutes of a session that is still ahead, as today leaves them
  // What each answer would mean for next week, before you choose: { hold, sports, all, recovery }. hold: everything waits. sports: only these repeat, all: and that is every one of them.
  function ifToday(D, s, t, ans) {
    const n = weekOfSes(D, s), now = nowOf(D, s, t, ans), K = n == null ? null : weekCheck({ ...D, sessions: arr(D.sessions).map(o => o === s ? { ...s, now } : o) }, n, t);
    return K && { hold: K.verdict === 'hold', sports: K.repeat.map(r => r.sp), all: K.repeat.length > 0 && K.repeat.length === K.sports.length, recovery: !!K.next?.recovery };
  }

  // ---------- tonight ----------
  const SLEEP_NEED = 480, FREE_HOUR = 60, LATEST = 1440 + 45; // 8 h of sleep, 1 free hour before the first session, and never a plan that ends after 00:45
  const bedMin = t => { const m = toMin(t); return m == null ? null : m < 720 ? m + 1440 : m; }; // after midnight counts as the same night
  function bedStats(D, t, n = 14) {
    const v = arr(D.daily).filter(x => x.date > shift(t, -n) && x.date <= t).map(x => bedMin(x.bedtime)).filter(isNum);
    if (v.length < 4) return null;
    const mid = median(v);
    return { n: v.length, mid, text: toClock(mid), late: v.filter(m => m >= 1500).length, lo: Math.min(...v), hi: Math.max(...v), dev: avg(v.map(m => Math.abs(m - mid))) };
  }
  // When to be in bed tonight: 8 hours before waking, where waking is an hour before a morning session, else the usual time.
  // After midnight (until 04:00) "tonight" is still the night that started yesterday.
  function tonight(D, now) {
    const late = now.getHours() < 4, day = late ? ymd(now) : ymd(addD(now, 1)), t = ymd(now);
    const ss = arr(D.sessions).filter(s => s.date === day && s.status === 'planned').sort((a, b) => String(a.start || '99').localeCompare(String(b.start || '99')));
    const first = ss.find(s => toMin(s.start) != null) || null, st = first ? toMin(first.start) : null;
    const usual = median(arr(D.daily).filter(x => x.date > shift(t, -14) && x.date <= t).map(x => toMin(x.wake_time)).filter(m => isNum(m) && m >= 300)) ?? 450;
    const tied = st != null && st < 720 && st >= 240, wake = tied ? st - FREE_HOUR : usual;
    const bed = Math.min(wake + 1440 - SLEEP_NEED, LATEST);
    // The coach's own word about an early night, written on today's or tomorrow's sessions.
    const early = arr(D.sessions).filter(s => s.date === t || s.date === day).flatMap(s => arr(s.workout?.conditions)).find(c => /early night/i.test(c)) || null;
    return { day, late, first, tied, wake: toClock(wake), bed: toClock(bed), hours: (wake + 1440 - bed) / 60, early, usual: bedStats(D, t) };
  }

  // ---------- the sports, drawn on a square of 24 ----------
  const SPORT_D = {
    swim: 'M13.31 19.07C13.25 19.03 13.27 19.03 13.66 18.84C14.37 18.52 15.25 17.99 15.81 17.54C16.25 17.18 16.99 16.64 17.32 16.44C17.5 16.33 17.74 16.17 17.87 16.09C18.51 15.66 19.45 15.46 20.42 15.53C21.1 15.59 21.67 15.79 21.25 15.82C20.29 15.91 19.93 15.96 19.69 16.06C18.98 16.36 18.19 16.85 17.36 17.49C16.42 18.23 15.47 18.75 14.67 18.97C14.34 19.06 13.4 19.13 13.31 19.07zM9.84 18.31C9.65 18.3 9.41 18.26 9.31 18.23C9.22 18.21 9.1 18.18 9.05 18.18C9 18.18 8.92 18.17 8.88 18.14C8.84 18.12 8.76 18.09 8.7 18.08C8.17 17.95 7.2 17.44 6.81 17.1C6.62 16.92 6.66 16.9 6.98 17.01C8.01 17.36 8.22 17.4 8.98 17.43C9.53 17.45 9.95 17.4 10.56 17.27C11.6 17.04 12.78 16.4 14.86 14.93C16.73 13.6 17.52 13.27 18.94 13.23C20.13 13.2 21.05 13.5 22.13 14.27C22.8 14.75 22.83 14.85 22.24 14.61C20.27 13.82 17.89 14.26 16.16 15.74C16.06 15.83 15.94 15.92 15.9 15.94C15.85 15.96 15.65 16.1 15.45 16.24C14.5 16.91 13.36 17.58 12.78 17.79C12.34 17.95 12.15 18.01 12.02 18.05C11.93 18.07 11.81 18.11 11.75 18.14C11.69 18.16 11.59 18.18 11.52 18.18C11.45 18.18 11.37 18.2 11.33 18.22C11.26 18.26 10.46 18.36 10.28 18.35C10.24 18.35 10.04 18.33 9.84 18.31zM9.4 16.04C9.32 16.03 9.11 15.99 8.94 15.96C8.43 15.88 8.12 15.76 7 15.2C6.05 14.73 5.58 14.51 4.98 14.28C4.84 14.22 4.77 14.2 4.37 14.09C3.39 13.81 2.2 13.89 0.94 14.3C0.48 14.45 0.55 14.33 1.14 13.91C2.79 12.77 4.68 12.57 6.52 13.35C6.64 13.4 7.12 13.65 7.6 13.89C9.83 15.05 11.01 15.35 12.34 15.11C12.85 15.02 12.91 15.05 12.6 15.26C12.16 15.56 11.45 15.86 11.01 15.94C10.88 15.96 10.74 16 10.69 16.02C10.58 16.06 9.6 16.08 9.4 16.04zM10.73 14.14C10.12 14.08 9.61 13.97 8.83 13.75C8.58 13.67 7.37 13.19 7.21 13.1C7.08 13.02 7.2 13 7.76 12.98C9.75 12.91 11.08 12.13 12.29 10.32C12.51 9.99 12.52 9.99 12.82 10.18C13.35 10.54 13.92 11.33 13.92 11.71C13.92 11.78 14.02 11.85 14.06 11.8C14.12 11.75 14.16 11.23 14.12 11.03C13.99 10.38 13.62 9.92 12.58 9.08C12.26 8.83 11.79 8.44 11.53 8.21C10.4 7.23 10.44 7.25 10.19 7.31C10.08 7.33 9.91 7.36 9.81 7.38C9.32 7.44 8.82 7.52 8.6 7.56C8.23 7.64 7.88 7.68 7.73 7.69C7.65 7.69 7.49 7.71 7.38 7.73C7.27 7.76 7.08 7.78 6.95 7.79C6.83 7.79 6.63 7.81 6.5 7.84C6.36 7.87 6.21 7.89 6.14 7.89C6.08 7.89 5.93 7.9 5.82 7.92C5.31 8.01 5.05 8.06 4.85 8.11C4.73 8.14 4.57 8.18 4.51 8.19C4.44 8.21 4.34 8.24 4.29 8.26C4.23 8.28 4.09 8.32 3.96 8.36C3.84 8.4 3.48 8.53 3.17 8.65C2.26 9.01 2.23 9.02 2.2 8.99C2.16 8.94 2.86 8.38 3.56 7.9C4.78 7.08 5.85 6.5 7.09 6C8.16 5.58 9.12 5.23 9.42 5.17C9.49 5.16 9.6 5.13 9.66 5.11C9.76 5.07 9.86 5.05 10.2 4.97C10.79 4.83 10.88 4.86 13.72 6.25C14.59 6.68 16.27 7.56 16.45 7.68C17.13 8.16 17.73 9.37 17.8 10.42C17.84 10.93 18.45 10.15 18.48 9.55C18.64 7.08 21.15 5.78 22.72 7.35C24.76 9.39 21.73 12.91 19.04 11.64C18.71 11.48 18.68 11.5 18.76 11.82C18.83 12.11 18.82 12.15 18.67 12.21C18.49 12.29 18.29 12.53 18.32 12.65C18.35 12.76 18.26 12.8 17.67 13C17.49 13.07 17.26 13.15 17.16 13.19C16.95 13.27 16.92 13.25 16.9 13.01C16.89 12.8 16.83 12.75 16.68 12.8C16.63 12.83 16.31 12.97 15.98 13.11C14.72 13.67 13.89 13.92 12.71 14.11C12.43 14.16 11.07 14.18 10.73 14.14z',
    bike: 'M18.49 21.73C15.73 21.4 13.95 18.95 14.5 16.25C14.69 15.3 15.09 14.59 15.88 13.83C16.36 13.36 16.35 13.36 16.57 13.86C16.75 14.26 16.76 14.22 16.44 14.52C13.66 17.1 16.24 21.75 19.89 20.73C22.56 19.98 23.44 16.57 21.47 14.59C20.68 13.8 19.54 13.4 18.43 13.54L18.07 13.59L18 13.52C17.93 13.45 17.71 12.95 17.71 12.86C17.71 12.65 19.16 12.57 19.85 12.75C19.9 12.76 20.01 12.79 20.09 12.81C21.58 13.16 22.86 14.47 23.27 16.06C23.38 16.48 23.38 16.54 23.39 17.19C23.39 17.92 23.36 18.09 23.16 18.71C22.75 19.97 21.43 21.24 20.21 21.54C20.16 21.55 20.04 21.58 19.96 21.61C19.51 21.73 18.89 21.78 18.49 21.73zM4.51 21.71C3.18 21.49 2.08 20.79 1.34 19.67C1.08 19.28 1.05 19.22 0.82 18.6C0.65 18.12 0.59 17.66 0.61 16.98C0.62 16.46 0.64 16.33 0.76 15.91C1.49 13.3 4.41 11.92 6.92 13C7.38 13.2 7.38 13.2 7.12 13.59C6.89 13.93 6.89 13.93 6.64 13.82C4.22 12.75 1.46 14.53 1.46 17.17C1.46 18.29 2.01 19.42 2.87 20.08C4.74 21.52 7.31 20.91 8.41 18.78C8.56 18.49 8.6 18.46 8.76 18.52C8.81 18.53 8.94 18.56 9.06 18.57C9.43 18.63 9.44 18.67 9.18 19.19C8.66 20.23 7.87 20.98 6.82 21.41C6.55 21.52 6.52 21.53 6.22 21.61C5.76 21.73 4.95 21.77 4.51 21.71zM10.77 19.4C10.3 19.29 9.84 18.9 9.77 18.58C9.71 18.31 9.64 18.25 9.32 18.21C9.22 18.2 9.09 18.18 9.05 18.16C9.01 18.14 8.94 18.13 8.89 18.13C8.85 18.13 8.76 18.12 8.69 18.1C8.56 18.07 8.22 18.01 7.91 17.96C7.8 17.95 7.61 17.91 7.48 17.89C7.35 17.87 7.18 17.84 7.1 17.83C7.03 17.81 6.89 17.79 6.8 17.77C6.63 17.74 6.5 17.71 6.19 17.66C6.04 17.64 5.7 17.58 5.19 17.49C4.73 17.41 4.7 17.19 5.09 16.73C5.22 16.58 5.54 16.19 5.8 15.87C6.06 15.55 6.34 15.2 6.43 15.09C6.94 14.47 7.13 14.24 8.16 12.91C8.9 11.95 8.83 12.09 8.73 11.7C8.54 11 8.3 10.24 8.26 10.19C8.23 10.15 8.15 10.14 7.79 10.14C7.26 10.12 7.23 10.11 6.92 9.78C6.69 9.54 6.67 9.5 6.76 9.44C6.85 9.38 8.3 9.45 8.43 9.52C8.63 9.62 9.23 9.99 9.23 10.01C9.23 10.05 9.12 10.09 9.02 10.09C8.84 10.09 8.84 10.12 9.1 10.92C9.35 11.66 9.39 11.74 9.49 11.71C9.52 11.7 9.71 11.68 9.92 11.65C10.13 11.63 10.39 11.6 10.5 11.59C10.96 11.52 10.97 11.54 10.8 11.91C10.65 12.24 10.66 12.24 10.13 12.28C9.51 12.32 9.5 12.08 10.17 14.27C10.24 14.51 10.36 14.92 10.44 15.18C10.73 16.14 10.95 16.74 11.01 16.75C11.04 16.76 11.15 16.78 11.25 16.79C11.35 16.81 11.46 16.83 11.49 16.84C11.58 16.87 11.6 16.85 12.5 15.76C12.63 15.6 12.97 15.19 13.27 14.84C13.56 14.49 13.91 14.07 14.06 13.89C14.2 13.72 14.61 13.24 14.97 12.82C16.17 11.41 16.13 11.51 15.37 11.6C14.37 11.71 14.22 11.72 13.93 11.75C13.76 11.77 13.6 11.79 13.56 11.79C13.5 11.81 13.39 11.96 12.14 13.76C11.53 14.64 11 15.38 10.97 15.38C10.88 15.38 10.59 14.5 10.64 14.36C10.66 14.3 10.74 14.02 10.82 13.72C11.04 12.98 11.04 12.96 11.13 12.68C11.27 12.19 11.56 11.13 11.56 11.07C11.56 11.02 11.51 10.98 11.35 10.88C10.56 10.44 9.14 9.59 7.48 8.55C7.04 8.28 7.05 8.3 7.33 7.65C7.91 6.33 8.98 5.27 10.47 4.53C10.63 4.46 10.75 4.38 10.74 4.36C10.72 4.29 9.69 4.21 8.18 4.16C7.84 4.15 7.55 4.13 7.53 4.12C7.45 4.07 7.58 4.05 8.11 4.03C9.25 3.99 10.19 3.96 11.33 3.93C11.98 3.91 12.61 3.89 12.74 3.87C13.07 3.82 14.62 3.88 14.72 3.94C14.73 3.95 14.82 3.97 14.93 3.98C15.2 4.02 15.23 4.06 15.41 4.68C15.46 4.84 15.53 5.07 15.56 5.19C15.7 5.64 15.74 5.8 15.79 5.97C15.81 6.06 15.85 6.2 15.87 6.27C15.89 6.35 15.93 6.49 15.95 6.58C15.98 6.67 16.01 6.78 16.03 6.83C16.04 6.87 16.09 7.07 16.15 7.27C16.33 7.95 16.35 8 16.45 8.03C16.5 8.05 16.58 8.08 16.63 8.11C16.68 8.13 16.74 8.14 16.76 8.14C16.78 8.14 16.88 8.17 16.97 8.2C17.07 8.23 17.26 8.29 17.39 8.33C17.53 8.37 17.73 8.43 17.84 8.46C17.95 8.5 18.15 8.56 18.28 8.6C19.26 8.89 19.22 8.86 19.35 9.16C19.53 9.55 19.45 9.66 19.13 9.44C18.93 9.3 18.74 9.24 18.46 9.21C18.33 9.2 18.18 9.18 18.13 9.17C18.07 9.15 17.95 9.14 17.85 9.14C17.75 9.14 17.49 9.13 17.27 9.11C17.05 9.1 16.57 9.07 16.2 9.05C15.43 9 15.46 9.01 15.29 8.69C14.16 6.59 13.86 6.09 13.79 6.2C13.78 6.22 13.78 6.24 13.79 6.26C13.8 6.27 13.82 6.34 13.83 6.4C13.84 6.47 13.89 6.67 13.94 6.85C14.05 7.29 14.07 7.27 13.51 7.3C12.38 7.34 11.86 7.41 11.43 7.56L11.21 7.64L10.94 7.55C10.8 7.5 10.64 7.44 10.58 7.41C10.52 7.39 10.45 7.37 10.43 7.37C10.32 7.37 10.39 7.42 12.07 8.67C12.58 9.05 12.81 9.22 13.23 9.56C13.4 9.69 13.7 9.93 13.91 10.08C14.4 10.46 14.38 10.39 14.13 10.87C14.03 11.05 14.06 11.13 14.21 11.1C14.39 11.07 15 11 15.34 10.97C15.91 10.93 15.91 10.93 15.58 10.09C15.4 9.64 15.38 9.66 16.06 9.64C16.35 9.63 16.97 9.61 17.44 9.59C17.9 9.57 18.36 9.56 18.46 9.57C19.42 9.66 19.72 10.84 18.91 11.4C18.65 11.58 18.09 11.73 17.97 11.65C17.79 11.52 17.87 11.22 18.09 11.18C18.55 11.11 18.82 10.87 18.82 10.55C18.82 10.2 18.52 10.06 17.91 10.14C17.72 10.17 17.49 10.19 16.83 10.24C16.24 10.28 16.25 10.27 16.43 10.72C16.51 10.9 16.61 11.15 16.66 11.28C16.79 11.61 16.98 12.08 17.11 12.37C17.17 12.5 17.21 12.61 17.21 12.62C17.21 12.63 17.29 12.82 17.39 13.05C17.64 13.63 17.87 14.16 18.1 14.7C18.69 16.09 18.97 16.69 19.11 16.85C19.35 17.11 19.34 17.37 19.09 17.52C18.81 17.69 18.55 17.53 18.43 17.1C18.38 16.93 17.99 16.01 17.68 15.32C17.56 15.07 17.36 14.61 17.22 14.3C16.37 12.37 16.35 12.33 16.26 12.38C16.22 12.4 15.9 12.76 15.66 13.05C15.59 13.14 15.41 13.34 15.26 13.51C15.11 13.68 14.88 13.96 14.75 14.14C14.62 14.31 14.45 14.52 14.37 14.61C14.24 14.75 13.54 15.58 13.26 15.92C13.19 16.02 12.93 16.32 12.69 16.59C12.46 16.87 12.23 17.13 12.2 17.18L12.13 17.27L12.22 17.43C12.75 18.45 11.85 19.67 10.77 19.4zM11.3 18.82C11.74 18.62 11.92 18.13 11.69 17.72C11.32 17.02 10.31 17.24 10.26 18.04C10.22 18.62 10.79 19.05 11.3 18.82zM9.82 17.5C9.89 17.4 10.02 17.24 10.12 17.14C10.22 17.03 10.31 16.93 10.31 16.92C10.31 16.88 10.08 16.13 9.89 15.54C9.82 15.31 9.71 14.97 9.66 14.79C9.6 14.6 9.51 14.3 9.45 14.11C9.15 13.16 9.09 12.95 9.09 12.91C9.09 12.67 8.97 12.75 8.57 13.26C8.16 13.79 8.17 13.74 8.47 14.09C9.19 14.92 9.6 15.88 9.66 16.9C9.69 17.34 9.71 17.33 9.1 17.25C8.77 17.21 8.77 17.2 8.74 16.8C8.72 16.4 8.58 15.93 8.39 15.54C8.18 15.13 7.73 14.55 7.62 14.55C7.57 14.55 7.1 15.09 6.67 15.62C6.64 15.67 6.38 15.99 6.1 16.33C5.48 17.07 5.49 17.06 6.08 17.13C6.18 17.14 6.39 17.18 6.54 17.2C6.68 17.22 6.89 17.26 6.99 17.27C7.35 17.32 7.6 17.36 8.08 17.44C8.5 17.51 8.62 17.53 8.77 17.55C9.02 17.58 9.34 17.63 9.45 17.66C9.65 17.71 9.7 17.69 9.82 17.5zM17.03 6.21C16.99 6.18 16.86 6.06 16.76 5.94C16.43 5.57 16.43 5.56 16.31 5.56C16.18 5.56 16.12 5.51 16.08 5.36C16.07 5.3 16.04 5.18 16.01 5.09C15.97 4.95 15.91 4.74 15.77 4.22C15.68 3.86 15.67 3.86 16.66 4.23C16.87 4.31 17.13 4.41 17.24 4.45C18.31 4.85 18.29 4.84 18.16 5.25C18.05 5.55 18.06 5.54 17.74 5.82C17.22 6.27 17.18 6.3 17.03 6.21zM18.01 4.35C17.75 4.24 17.15 4.01 16.67 3.82C15.58 3.39 15.69 3.46 15.17 2.94C14.66 2.45 14.66 2.44 14.9 2.37C15.35 2.25 16.5 2.2 16.9 2.29C18.14 2.57 18.74 3.12 18.74 3.96C18.74 4.61 18.7 4.63 18.01 4.35z',
    run: 'M0.82 23.36C0.82 23.34 0.9 23.21 1 23.07C1.1 22.92 1.22 22.74 1.28 22.65C1.9 21.65 4.54 17.75 4.63 17.69C4.69 17.65 5 17.47 5.33 17.29C5.66 17.1 6.06 16.88 6.23 16.78L6.53 16.61L6.87 16.01C7.06 15.67 7.31 15.23 7.42 15.02C7.53 14.82 7.77 14.39 7.94 14.07C8.12 13.75 8.31 13.41 8.36 13.31C8.53 13 8.53 13.01 8.74 13.63C8.95 14.22 9 14.34 9.09 14.39C9.22 14.45 10.12 14.7 11.02 14.91C11.25 14.97 11.49 15.02 11.54 15.03C11.69 15.07 11.66 15.15 11.42 15.37C11.29 15.48 11.03 15.72 10.83 15.91C10.63 16.09 10.2 16.48 9.87 16.77C9.55 17.07 9.14 17.44 8.96 17.61C8.45 18.1 8.17 18.3 6.23 19.65C5.51 20.15 4.85 20.61 4.41 20.92C4.21 21.06 3.98 21.22 3.9 21.27C3.75 21.36 3.38 21.62 2.77 22.06C2.58 22.2 2.3 22.4 2.15 22.5C1.58 22.9 1.36 23.06 1.13 23.23C0.89 23.4 0.82 23.43 0.82 23.36zM11.84 22.02C11.84 22.01 11.93 21.78 12.47 20.49C12.6 20.16 12.71 19.89 12.71 19.89C12.71 19.88 12.84 19.56 13 19.18C13.16 18.79 13.32 18.41 13.35 18.33C13.38 18.25 13.43 18.12 13.46 18.05C13.49 17.98 13.64 17.6 13.79 17.22C13.95 16.84 14.1 16.46 14.13 16.39C14.2 16.21 14.1 16.27 15 15.82C15.86 15.39 15.96 15.32 15.69 15.27C15.63 15.26 15.53 15.23 15.46 15.22C15.39 15.2 15.22 15.17 15.08 15.14C14.82 15.09 14.77 15.08 13.85 14.88C13.3 14.76 12.96 14.68 12.64 14.6C12.57 14.59 12.42 14.56 12.3 14.53C12.18 14.5 11.96 14.45 11.8 14.42C11.64 14.38 11.38 14.32 11.23 14.29C11.08 14.25 10.72 14.17 10.44 14.1C10.15 14.03 9.84 13.96 9.74 13.94C9.45 13.88 9.46 13.9 9.31 13.29C9.28 13.2 9.23 13.03 9.2 12.93C9.16 12.77 9.06 12.32 9.02 12.09C9.01 12.05 8.98 11.95 8.96 11.87C8.82 11.37 8.82 11.37 9.18 10.98C9.44 10.69 9.87 10.18 10.09 9.9C10.93 8.82 11.02 8.7 11.12 8.41C11.29 7.9 11.53 7.15 11.62 6.86C11.8 6.28 11.82 6.26 11.93 6.26C12.26 6.27 12.44 6.43 12.74 6.97C13 7.42 13.01 7.39 12.9 6.49C12.82 5.83 12.85 5.88 12.47 5.78C12.16 5.71 11.92 5.64 11.78 5.6C11.73 5.58 11.64 5.56 11.58 5.54C11.52 5.53 11.36 5.49 11.2 5.45C11.05 5.4 10.82 5.34 10.68 5.3C10.55 5.27 10.36 5.21 10.26 5.18C9.95 5.09 9.88 5.1 9.4 5.38C9.16 5.51 8.73 5.75 8.46 5.9C7.57 6.39 6.49 6.98 6.08 7.2C5.87 7.31 5.66 7.43 5.62 7.46C5.44 7.57 4.93 7.83 4.91 7.81C4.89 7.77 5.01 7.63 5.46 7.15C5.65 6.94 5.94 6.62 6.1 6.44C6.27 6.26 6.53 5.97 6.69 5.79C6.85 5.62 7.14 5.3 7.34 5.08C7.53 4.87 7.9 4.46 8.15 4.19C8.41 3.91 8.7 3.58 8.81 3.46C8.91 3.35 9.05 3.2 9.1 3.14L9.2 3.03L9.66 3.03C9.91 3.03 10.31 3.05 10.54 3.07C10.77 3.1 11.09 3.12 11.25 3.12C11.41 3.12 11.64 3.13 11.77 3.15C12.04 3.18 12.65 3.21 14 3.26C15.15 3.3 15.07 3.28 15.29 3.64C15.52 4.03 15.5 4.03 15.84 3.67C16 3.5 16.16 3.31 16.21 3.23L16.3 3.11L16.3 2.47C16.3 1.31 16.55 0.88 17.34 0.65C18.24 0.38 19.99 1.36 19.86 2.06C19.75 2.59 19.66 2.88 19.26 4C18.89 5 18.88 5.04 18.79 5.05C18.67 5.07 18.07 4.7 17.62 4.34C17.31 4.09 17.31 4.09 17.33 4.6C17.35 4.98 17.34 5.02 17.28 5.13C17.25 5.2 17.22 5.28 17.22 5.3C17.22 5.35 17.22 5.35 17.48 5.3C17.61 5.27 18.18 5.94 19.45 7.64C19.79 8.1 19.7 8.1 20.32 7.63C21.11 7.02 21.94 6.42 22.89 5.76C23.21 5.53 23.27 5.57 23.07 5.88C23.01 5.98 22.84 6.25 22.69 6.5C22.54 6.74 22.34 7.06 22.24 7.21C22.07 7.49 21.98 7.63 21.39 8.54C21.2 8.83 20.97 9.2 20.86 9.37C20.49 9.95 20.07 10.56 20.01 10.6C19.94 10.65 20.06 10.72 19.01 9.94C18.59 9.62 18.09 9.25 17.89 9.1C17.25 8.62 17.28 8.68 17.5 8.31C17.73 7.92 17.79 7.73 17.87 7.13C17.91 6.87 17.82 6.91 17.63 7.25C17.37 7.71 13.87 11.12 13.67 11.11C13.57 11.11 13.21 11.01 12.7 10.85C12.14 10.68 12.36 10.86 13.62 11.59C13.87 11.74 14.16 11.91 14.26 11.97C14.35 12.03 14.67 12.22 14.97 12.38C15.26 12.55 15.61 12.76 15.75 12.84C16.18 13.11 16.65 13.39 16.85 13.5C16.95 13.56 17.32 13.78 17.67 13.99C18.02 14.2 18.44 14.44 18.59 14.53C18.84 14.67 18.87 14.7 18.87 14.76C18.86 14.83 18.15 15.6 16.96 16.82C15.98 17.83 13.52 20.39 13.19 20.73C12.39 21.59 11.84 22.11 11.84 22.02z',
    hike: 'M8.81 12.77L8.9 12.98L9.08 14.82L13.85 15.83L13.42 22.53L17.74 22.57L17.79 22.38L15.58 20.13L17.24 14.34L14.54 12.12L17.69 9.96L17.84 9.97L20.4 23.21L20.51 23.3L21.09 23.26L18.1 6.74L17.39 6.8L17.29 6.89L17.65 9.09L14.75 9.97L14.65 9.9L13.76 7.65L13.83 6.11L10.28 5.87L9.75 8.99L9.24 11.04L8.79 11.26L8.87 12.51zM11.67 3.57L11.74 3.93L11.98 4.19L13.18 4.49L14.31 5.55L15.33 3.9L15.75 2.79L15.78 2.43L15.28 1.42L14.99 1.14L13.97 0.7L12.94 0.92L12.61 1.12L11.86 2.02zM2.91 22.72L2.91 22.87L3.07 22.89L10.96 17.47L11.3 15.81L8.59 15.2L8.34 12.67L8.16 12.75L7.32 16.77zM5.14 11.11L8.3 12.44L8.37 12.34L8.34 11.96L8.19 11.75L8.78 8.99L9.49 4.73L9.38 4.62L6.88 4.4L4.67 7.3z',
    climb: 'M18.38 14.25L20.66 18.46L19.11 23.24L19.21 23.3L22.68 23.29L22.74 23.18L22.74 0.82L22.66 0.7L20.07 0.7L19.96 0.78L19.06 4.63L20.43 9.24zM6.84 15.58L6.94 15.7L12.33 16.4L12.65 20.29L17.51 20.05L17.47 19.87L14.48 18.46L15.57 14.82L15.49 14.73L14.15 14.18L14.09 14.08L14.16 13.97L14.61 13.85L17.69 11.8L17.73 11.68L17.61 11.42L17.48 11.36L14.49 12.22L12.94 10.47L15.94 7.82L18.52 2.06L18.49 1.93L18.23 1.78L18.11 1.81L14.51 6.68L10.9 8.54L9.01 7.89L8.89 7.92L7.75 11.07L7.47 12.2L7.06 12.33zM13.63 13.72L13.67 13.87L13.53 13.92L11.28 13L11.24 12.87L11.62 12.07L11.78 12.06zM12.02 7.66L12.19 7.62L12.76 6L12.97 4.57L12.84 4.26L12.12 3.42L10.85 3.12L9.78 3.63L9.18 4.61L9.1 4.98L9.28 6.46L9.38 6.64L9.67 6.83L10.86 6.89zM1.26 22.6L1.26 22.74L1.4 22.78L7.96 19.39L9.12 16.59L9.11 16.47L6.42 16.1L6.35 16L6.38 15.39L6.2 15.32L5.44 18z',
    mobility: 'M19.51 6.57L19.57 6.9L19.8 7.14L20.9 7.42L21.84 8.36L21.95 8.39L22.01 8.34L22.89 6.87L23.27 5.85L23.3 5.51L22.84 4.59L22.72 4.43L22.57 4.32L21.84 3.98L21.63 3.92L21.42 3.94L20.69 4.12L20.52 4.19L20.38 4.31L19.69 5.14zM0.77 6.27L0.7 6.47L0.79 6.65L1.02 6.86L1.35 7.04L1.81 7.2L2.9 7.43L3.4 7.47L4.33 7.41L4.83 7.43L5.37 7.53L7.33 8.16L8.68 8.42L9.35 8.47L9.98 8.47L10.57 8.42L11.11 8.31L11.62 8.14L12.14 8.13L12.63 8.27L13.11 8.55L13.63 9L14.23 9.36L15.04 9.66L15.07 9.78L14.6 11.49L12.86 16.02L12.78 16.05L9.35 16.05L9.25 16.11L9.26 17.23L9.34 17.28L10.01 17.29L10.1 17.39L9.5 20L9.6 20.08L10.71 20.08L10.81 20.03L11.35 17.38L11.41 17.29L15.97 17.28L16.04 17.31L16.08 17.38L16.62 20.03L16.71 20.08L17.82 20.08L17.91 20.04L17.93 19.94L17.32 17.39L17.41 17.29L18.09 17.28L18.17 17.23L18.16 16.09L18.08 16.05L14.55 16.05L14.47 16.02L14.43 15.93L16.36 12.21L17.5 9.77L18.04 9.53L18.54 9.1L18.95 8.46L19.2 7.86L19.31 7.29L19.28 6.73L19.11 6.15L18.74 5.68L18.19 5.31L17.43 5.02L16.49 4.83L15.61 4.76L14.82 4.83L14.13 5.03L13.52 5.37L12.96 5.53L12.42 5.52L11.92 5.32L11.48 4.97L11.04 4.7L10.62 4.53L10.2 4.46L9.83 4.49L9.42 4.61L9.04 4.8L8.66 5.07L8.25 5.45L7.81 5.7L7.31 5.87L6.75 5.94L5.54 5.91L4.95 5.94L3.81 6.08L2.66 6.17L1.43 6.14L0.99 6.18z',
    rings: 'M0.7 4.87L0.79 4.98L1.52 4.98L1.61 5.05L1.62 7.63L1.74 7.75L2.99 7.69L3.01 5.1L3.07 5L3.37 4.98L3.46 5.06L3.47 6.49L3.58 6.6L4.6 6.55L4.68 5L6.52 5.02L6.54 5.15L5.17 7.83L5.1 8.26L5.36 8.86L7.95 11.8L8.1 11.81L8.42 11.45L8.56 11.48L9.65 13.67L9.58 13.79L4.21 16.05L5.98 20.64L3.91 22.55L3.92 22.71L7.81 22.7L7.63 17.93L11.5 16.75L11.54 14.77L11.66 14.67L12.36 14.67L12.45 14.74L12.51 16.75L16.36 17.92L16.19 22.7L20.09 22.7L20.09 22.55L18.02 20.64L19.79 16.05L14.42 13.79L14.35 13.68L15.44 11.48L15.58 11.45L15.9 11.81L16.05 11.8L18.64 8.86L18.9 8.26L18.83 7.83L17.46 5.15L17.49 5.01L19.32 5L19.4 6.55L20.42 6.6L20.53 6.49L20.54 5.06L20.63 4.98L20.93 5L20.99 5.1L21.01 7.69L21.11 7.75L22.36 7.7L22.38 5.06L22.48 4.98L23.27 4.95L23.3 4.18L23.21 4.06L22.48 4.06L22.38 3.98L22.34 1.33L21.11 1.29L21.01 1.35L20.99 3.94L20.89 4.06L20.63 4.06L20.54 3.98L20.53 2.55L20.43 2.45L19.4 2.5L19.38 3.96L19.28 4.06L16.96 4.06L16.76 3.92L16.36 4.06L7.64 4.06L7.24 3.92L7.04 4.06L4.74 4.06L4.62 3.96L4.6 2.5L3.58 2.45L3.47 2.55L3.46 3.98L3.12 4.06L3.01 3.94L2.99 1.35L1.72 1.3L1.62 1.41L1.62 3.98L1.52 4.06L0.73 4.09zM9.83 9.82L9.86 9.53L7.1 7.79L7.86 5L16.16 5.03L16.9 7.79L14.13 9.54L14.12 9.9L13.14 10.06L10.86 10.06L9.91 9.92zM10.25 7.27L10.34 7.84L10.59 8.33L10.98 8.71L11.44 8.95L11.99 9.04L12.55 8.95L13.04 8.69L13.42 8.31L13.66 7.85L13.75 7.29L13.66 6.74L13.41 6.25L13.03 5.88L12.56 5.63L12.01 5.54L11.45 5.63L10.96 5.88L10.57 6.27L10.34 6.74z'
  };
  SPORT_D.strength = SPORT_D.rings;

  // ---------- the day as a ring ----------
  // What stands where on a dial of 24 hours, for the app and for the widget. Minutes of the day; a night that began before midnight starts below 0.
  const DIAL = { c: 150, r: 129, w: 24 }, CAP = DIAL.w / 2 / (2 * Math.PI * DIAL.r) * 1440; // CAP: the minutes that half a pill takes
  const nightOn = h => h < 4 || h >= 16; // when the coming night is what matters
  const gotNight = x => hasMorning(x) && (/^(green|yellow|red)$/.test(x.readiness_flag) || ['sleep_hours', 'hrv_overnight_ms', 'rhr_bpm'].some(k => isNum(x[k]))); // Garmin sends steps and calories of a new day before its night
  // at: the time now, or null for a day that is over. night: last night's sleep, or the one ahead (T). left: after midnight and still up, the minutes of sleep that are left.
  function dayRing(D, date, at) {
    const now = at ? at.getHours() * 60 + at.getMinutes() : 1440, x = arr(D.daily).find(d => d.date === date && gotNight(d)), T = at && nightOn(at.getHours()) ? tonight(D, at) : null, bed = toMin(T ? T.bed : x?.bedtime), up = toMin(T ? T.wake : x?.wake_time);
    const night = bed == null || up == null ? null : { a: bed > up ? bed - 1440 : bed, b: up }, left = T && !x && now < 240 && night && up > now ? up - Math.max(now, night.a) : 0;
    // Each session where it was or will be. A short one is a circle of 43 minutes, and a pill never covers the one before it.
    const S = arr(D.sessions).filter(s => s.date === date && s.status !== 'skipped' && s.status !== 'moved' && !(s.now && !s.now.min) && toMin(s.start) != null).map(s => {
      const did = s.status === 'done', a = toMin(s.start), e = did && !isStrength(s) ? toMin(s.end) : null, n = (e != null ? e - a : did ? sesMin(s) : aheadMin(s)) || s.planned_min || 30, long = Math.max(n, 2 * CAP), mid = a + n / 2;
      return { s, did, a: mid - long / 2, b: mid + long / 2 };
    }).sort((p, q) => p.a - q.a);
    S.reduce((wall, p) => { const d = wall + 6 - p.a; if (d > 0 && p.b > wall) { p.a += d; p.b += d; } return Math.max(wall, p.b); }, night && !T ? night.b : -1e4);
    return { now, x: x || null, T, night, left, S };
  }

  // ---------- the week ----------
  const WEEK = { hold: 80, step: 90, offDays: 3, long: 10 }; // long: how much longer (%) than the longest run of the last 30 days a run may be
  // A week is measured against its planned swim, bike and run sessions, the way the coach closes it. The week's target hours only step in while nothing is planned yet.
  function weekTotals(D, n) {
    const w = arr(D.weeks).find(x => x.week === n) || null, ss = weekSes(D, n);
    const done = ss.reduce((a, s) => a + doneMin(s), 0), planned = ss.reduce((a, s) => a + planMin(s), 0), extra = ss.reduce((a, s) => a + extraMin(s), 0);
    const target = isNum(w?.target_hours) ? w.target_hours * 60 : null, ref = planned || target || 0;
    return { w, ss, done, planned, extra, target, ref, pct: ref ? Math.round(done / ref * 100) : null };
  }
  // What the extras gave the week. They never enter the percentage: a hike is not a swim, a ride or a run. But an easy session that was missed
  // is mostly missing easy endurance, and a hike gives that. The two are compared by training load, not by time, because an hour of hiking is lighter than an hour on the bike.
  // Long and hard sessions and swims are not made up: those are missed for what they teach. "ex.min" is how much of the missed easy time the hikes stand in for.
  const EASY_LOAD = { run: 1.5, bike: .8 }; // load per easy minute, until there are three sessions of your own
  function extrasOf(D, ss, t) {
    const L = ss.filter(s => isExtra(s) && extraMin(s) > 0); if (!L.length) return null;
    const sum = a => a.reduce((x, y) => x + y, 0), ld = s => isNum(s.actual?.load) ? s.actual.load : 0;
    const by = EXTRA.map(k => { const q = L.filter(s => s.sport === k); return { k, n: q.length, min: sum(q.map(extraMin)), load: sum(q.map(ld)) }; }).filter(x => x.n);
    const rate = sp => { const r = arr(D.sessions).filter(s => s.sport === sp && isDone(s) && s.date <= t && ['easy', 'long'].includes(kindOf(s)) && ld(s) > 0 && sesMin(s) > 0).slice(-8).map(s => ld(s) / sesMin(s)); return r.length >= 3 ? median(r) : EASY_LOAD[sp]; };
    const gap = ss.filter(s => ['run', 'bike'].includes(s.sport) && kindOf(s) === 'easy' && planMin(s) && (s.status !== 'planned' || s.date < t))
      .map(s => ({ s, min: Math.max(0, planMin(s) - doneMin(s)) })).filter(x => x.min >= 10 && x.min > planMin(x.s) * .2).map(x => ({ ...x, load: x.min * rate(x.s.sport) }));
    const need = sum(gap.map(x => x.load)), miss = sum(gap.map(x => x.min)), have = by.find(x => x.k === 'hike')?.load || 0, share = need ? Math.min(1, have / need) : null;
    return { by, load: sum(by.map(x => x.load)), gap: gap.map(x => x.s), miss, share, min: share ? miss * share : 0 };
  }
  // The coach's own decision for a week, from its close-out line in the log: "Week 4 closed: ... Decision: advance (reason)."
  const closeLog = (D, n) => { const L = arr(D.coach_log).filter(x => x && new RegExp(`^\\s*Week ${n} closed\\b`, 'i').test(x.change || '')).sort((a, b) => String(a.date || '').localeCompare(String(b.date || ''))); return L.length ? L[L.length - 1].change : ''; };
  // What the coach wrote there about the extras: "Extras: hikes 5:02, load 50, covered low-aerobic volume."
  const extrasSaid = (D, n) => (/\bExtras?:\s*(.+?)(?=\.\s|\.?$)/i.exec(closeLog(D, n)) || [])[1] || '';
  // A sport can repeat while the others go on: "Decision: as planned, bike repeats (no bike available)."
  const SPORT_RE = { run: /\brun(?:s|ning)?\b/i, bike: /\b(?:bike|ride|rides|cycling)\b/i, swim: /\bswim(?:s|ming)?\b/i };
  function weekCall(D, n) {
    const s = closeLog(D, n), m = /\bDecision:\s*([^.(]+)(?:\(([^)]*)\))?/i.exec(s), said = (m ? m[1] : s).replace(/\b(?:no|not|without)\s+(?:a\s+)?hold\b/gi, '');
    const stop = said.split(/[,;]/).filter(c => /\b(?:hold|holds|held|repeat|repeats)\b/i.test(c)), which = c => Object.keys(SPORT_RE).filter(k => SPORT_RE[k].test(c)), sports = [...new Set(stop.flatMap(which))];
    const go = stop.some(c => !which(c).length) || (sports.length && !m) ? 'hold' : sports.length ? 'part' : m && /\bas planned\b/i.test(said) ? 'plan' : m && /\b(?:advance|step up|move on|progress|follow the plan)\b/i.test(said) ? 'go' : null;
    return go ? { go, sports: go === 'part' ? sports : [], why: (m?.[2] || '').trim() } : null;
  }
  // Why a session was skipped, from the coach's own words: illness and pain stop every sport. Being tired does so only when it cost a long, hard or test session.
  function bodyStop(s) {
    if (s.status !== 'skipped') return false;
    const x = [s.note, s.review?.summary].filter(v => typeof v === 'string').join(' ').replace(/\b(?:no|not|without|isn.t|wasn.t)\s+(?:any\s+)?(?:sick|ill|illness|pain|injury|injured|sore|tired|fatigue)\b/gi, '');
    return /\b(?:sick|ill|illness|flu|fever|a cold|pain|painful|injur\w+|hurts?)\b/i.test(x) || (isKey(s) && /\b(?:tired|fatigued?|exhausted|worn out)\b/i.test(x));
  }
  // The week close-out the coach does on Saturday. Each sport moves up on its own: 80% of its planned time with the long session done, else only that sport repeats.
  // Everything waits only for the body: three yellow or red mornings, illness, pain, or a key session lost to tiredness.
  function weekCheck(D, n, t) {
    const [a, b] = weekRange(D, n); if (!a || a > t) return null;
    const T = weekTotals(D, n), past = s => s.status === 'planned' && s.date < t, gone = s => s.status === 'skipped' || past(s);
    const left = T.ss.filter(s => s.status === 'planned' && !past(s)).length, over = t > b || (t === b && !left);
    const days = arr(D.daily).filter(x => x.date >= a && x.date <= b && x.date <= t), red = days.filter(x => x.readiness_flag === 'red').length, yellow = days.filter(x => x.readiness_flag === 'yellow').length;
    const short = s => s.status === 'done' && !isTest(s) && isNum(s.planned_min) && isNum(sesMin(s)) && sesMin(s) < s.planned_min * .8;
    // What is still to come counts as today leaves it. A session that only moves to another day still fits in the week, unless this is its last day.
    const open = s => s.status === 'planned' && !past(s), still = s => !s.now || (s.now.moves && t < b) ? planMin(s) : Math.min(planMin(s), s.now.min), less = s => open(s) && !!s.now && !s.now.moves && isNum(s.planned_min) && s.now.min < s.planned_min * .8;
    const key = T.ss.filter(isKey), miss = key.filter(gone), cut = key.filter(short), ex = extrasOf(D, T.ss, t), rows = [];
    const sports = ['run', 'bike', 'swim'].map(sp => {
      const L = T.ss.filter(s => s.sport === sp), planned = L.reduce((x, s) => x + planMin(s), 0), done = L.reduce((x, s) => x + doneMin(s), 0);
      // You said there was no bike or no pool: that sport did not make its step, also when its sessions were never in the plan.
      const away = !!D.without?.[n]?.[sp] && !(sp === 'bike' ? L.some(s => kindOf(s) === 'long' && isDone(s)) : L.filter(isDone).length >= 2);
      if (!planned) return away ? { sp, planned, done, pct: 0, lost: null, made: false, drift: null, ok: false, away } : null;
      const pct = Math.round(done / planned * 100), lost = L.find(s => kindOf(s) === 'long' && (gone(s) || short(s) || less(s))) || null, can = (done + L.filter(open).reduce((x, s) => x + still(s), 0)) / planned * 100;
      // Short on time only because easy sessions were missed, and the hikes stood in for them: no reason to repeat. Never for a long session.
      const eased = ex && ex.share ? ex.gap.filter(s => s.sport === sp).reduce((x, s) => x + Math.max(0, planMin(s) - doneMin(s)), 0) * ex.share : 0, made = pct < WEEK.hold && !lost && eased > 0 && (done + eased) / planned * 100 >= WEEK.hold;
      const dr = L.filter(s => kindOf(s) === 'long' || doneMin(s) >= 45).map(driftOf).filter(isNum), drift = dr.length ? Math.max(...dr) : null, slid = drift != null && drift >= DRIFT.good;
      const ok = away || lost || slid ? false : pct >= WEEK.hold || made ? (over || !L.some(open) ? true : null) : over || Math.round(can) < WEEK.hold ? false : null;
      return { sp, planned, done, pct, lost, made, drift, ok, ...(away ? { away } : {}) };
    }).filter(Boolean);
    for (const x of sports) rows.push({ sp: x.sp, k: { run: 'Run', bike: 'Bike', swim: 'Swim' }[x.sp], v: x.planned ? `${x.pct}%` : '—', ok: x.ok,
      need: x.away ? `No ${x.sp === 'bike' ? 'bike' : 'pool'} this week` : x.lost ? `The long ${x.sp === 'run' ? 'run' : 'ride'} ${x.lost.now ? `is ${x.lost.now.min ? 'shorter' : 'off'} today` : `was ${lostSay(x.lost)}`}` : x.drift != null && x.drift >= DRIFT.good ? `Heart rate drifted ${x.drift}% in a long session, ${DRIFT.good}% is too much` : x.made ? 'The hiking makes up the easy part' : `${WEEK.hold}% or more` });
    if (days.length) rows.push({ k: 'Yellow and red mornings', v: `${yellow + red}`, need: `at most ${WEEK.offDays - 1}`, ok: yellow + red < WEEK.offDays ? (over ? true : null) : false });
    const body = T.ss.filter(s => !isExtra(s) && (bodyStop(s) || (open(s) && s.now?.body))); if (body.length) rows.push({ k: 'Illness, pain or tiredness', v: `${body.length}`, need: 'cost you a session', ok: false });
    const bad = rows.filter(r => r.ok === false), repeat = sports.filter(x => x.ok === false), all = bad.some(r => !r.sp) || (sports.length > 0 && repeat.length === sports.length);
    const verdict = all ? 'hold' : !over ? 'open' : repeat.length ? 'part' : T.pct >= WEEK.step && !red && !miss.length ? 'step' : 'plan';
    const nx = arr(D.weeks).find(x => x.week === n + 1) || null;
    return { n, a, b, over, left, rows, bad, ex, sports, repeat, made: sports.some(x => x.made), verdict, call: over ? weekCall(D, n) : null, key, miss, cut, red, yellow, next: nx ? { week: nx.week, recovery: !!nx.recovery_week, hours: nx.target_hours ?? null } : null, ...T };
  }
  const lostSay = s => s.status === 'done' || s.now?.min ? 'cut short' : 'missed'; // what became of a long session that did not make its step
  // A planned run against the longest one of the 30 days before it: { min, over } when it is too big a jump.
  function longJump(D, s) {
    if (s.sport !== 'run' || s.status !== 'planned' || isTest(s) || !isNum(s.planned_min)) return null;
    const L = arr(D.sessions).filter(o => o !== s && o.sport === 'run' && o.date < s.date && o.date >= shift(s.date, -30)).map(o => isDone(o) ? sesMin(o) : o.status === 'planned' && o.date >= (D.day || '') ? aheadMin(o) : null).filter(v => v > 0);
    if (!L.length) return null;
    const min = Math.round(Math.max(...L)), over = Math.round((s.planned_min / min - 1) * 100);
    return over > WEEK.long ? { min, over } : null;
  }

  // ---------- easy against hard ----------
  // Minutes of run and ride by effort: easy = up to the easy cap, hard = from zone 4 up, steady = between.
  // Each session is judged by the zones of its own date.
  // From the laps when a session has them, else from its average heart rate.
  function effortSplit(D, from, t) {
    const out = { easy: 0, steady: 0, hard: 0, n: 0, laps: 0 };
    for (const s of arr(D.sessions)) {
      if ((s.sport !== 'run' && s.sport !== 'bike') || !isDone(s) || s.date < from || s.date > t) continue;
      const Z = zonesAt(D, s.sport, s.date), cap = Z.cap, z4 = Z.hr?.z4?.[0]; if (!isNum(cap) || !isNum(z4)) continue;
      const put = (hr, m) => { if (isNum(hr) && isNum(m)) out[hr <= cap ? 'easy' : hr >= z4 ? 'hard' : 'steady'] += m; };
      const L = arr(s.actual.laps).filter(l => l && isNum(l.avg_hr) && lapSec(l)), lm = L.reduce((a, l) => a + lapSec(l) / 60, 0);
      if (L.length >= 2 && isNum(s.actual.min) && lm > s.actual.min * .8) { L.forEach(l => put(l.avg_hr, lapSec(l) / 60)); out.laps++; } else if (isNum(s.actual.avg_hr) && isNum(s.actual.min)) put(s.actual.avg_hr, s.actual.min); else continue;
      out.n++;
    }
    const tot = out.easy + out.steady + out.hard;
    return tot && out.n >= 3 ? { ...out, tot, pct: { easy: Math.round(out.easy / tot * 100), steady: Math.round(out.steady / tot * 100), hard: Math.round(out.hard / tot * 100) } } : null;
  }

  // ---------- sessions like this one ----------
  // Same sport, same kind of work, same setting (treadmill, trail, open water, a ride on the road) and about the same length; newest first.
  const group = s => { const k = kindOf(s); return k === 'long' || k === 'easy' || k === 'swim' ? 'steady' : k; };
  const setting = s => s.sport === 'bike' ? trail(s) ? 'trail' : s.place === 'road' ? 'road' : '' : indoorRun(s) ? 'treadmill' : trail(s) ? 'trail' : s.sport === 'swim' && openWater(s) ? 'open' : '';
  function similar(D, s, max = 6) {
    const ref = sesMin(s) ?? s.planned_min; if (!isNum(ref)) return [];
    const key = x => x.date + (x.start || ''), from = shift(s.date, -365);
    return arr(D.sessions).filter(o => o !== s && o.sport === s.sport && isDone(o) && o.date >= from && key(o) < key(s) && group(o) === group(s) && setting(o) === setting(s)
      && isNum(sesMin(o)) && Math.abs(sesMin(o) - ref) <= ref * .35).slice(-max).reverse();
  }
  // The longest session of a sport in the 8 weeks before this one, so the app can say "your longest in 8 weeks".
  function longestBefore(D, s, days = 56) {
    const L = arr(D.sessions).filter(o => o.sport === s.sport && isDone(o) && o.date < s.date && o.date >= shift(s.date, -days) && isNum(sesMin(o)));
    return L.length ? L.reduce((m, o) => sesMin(o) > sesMin(m) ? o : m) : null;
  }

  // ---------- expected distance ----------
  // How far a planned session should go: for a run my zones say it (runByHr), otherwise the coach's planned_km, else the workout's own distance, else the steps (time × pace, jogged
  // rests too), else its minutes at my usual speed. by says which. null when there is nothing honest to say.
  const paceMid = p => { const m = [...String(p || '').matchAll(/(\d{1,2}):(\d\d)/g)].slice(0, 2).map(x => +x[1] * 60 + +x[2]); return m.length ? avg(m) : null; };
  function usualSpeed(D, s) { // km per minute
    const sp = L => median(L.map(o => o.actual.km / o.actual.min)), ok = o => isNum(o.actual.km) && o.actual.km > 0 && o.actual.min > 0, like = similar(D, s).filter(ok);
    if (like.length >= 2) return sp(like);
    const L = arr(D.sessions).filter(o => o !== s && o.sport === s.sport && isDone(o) && o.date < s.date && o.date >= shift(s.date, -120) && ok(o)).slice(-10);
    return L.length >= 2 ? sp(L) : null;
  }
  // Seconds per km at a heart rate, from the run zones: the edges of each heart-rate zone sit at the edges of its pace zone, straight lines between.
  // Below zone 2 the speed falls with the heart rate above rest. null without both tables.
  function hrPace(D, hr, date) {
    const Z = zonesAt(D, 'run', date), P = [], rest = isNum(D.baselines?.rhr_28d) ? D.baselines.rhr_28d : 50;
    for (const k of ['z2', 'z3', 'z4', 'z5']) {
      const h = Z.hr?.[k], p = [...String(Z.pace?.[k] || '').matchAll(/(\d{1,2}):(\d\d)/g)].slice(0, 2).map(x => +x[1] * 60 + +x[2]).sort((a, b) => b - a);
      if (h && p.length === 2) for (const [x, y] of [[h[0], p[0]], [h[1], k === 'z5' ? null : p[1]]]) if (isNum(x) && isNum(y) && (!P.length || (x > P[P.length - 1][0] && y < P[P.length - 1][1]))) P.push([x, y]);
    }
    if (P.length < 2 || !isNum(hr) || hr <= rest) return null;
    if (hr <= P[0][0]) return P[0][1] * (P[0][0] - rest) / (hr - rest);
    const i = P.findIndex(x => x[0] >= hr); if (i < 0) return P[P.length - 1][1];
    const [a, p] = P[i - 1], [b, q] = P[i]; return p + (q - p) * (hr - a) / (b - a);
  }
  // The pace a heart-rate target should give: [fast, slow] and the middle, in seconds per km. With only a ceiling, the 10 beats under it.
  function paceAt(D, hr, date) {
    let [lo, hi] = Array.isArray(hr) ? hr : [hr, hr]; if (!isNum(hi)) hi = lo; if (!isNum(hi)) return null;
    if (!isNum(lo) || lo < hi - 20) lo = hi - 10;
    const fast = hrPace(D, hi, date), slow = hrPace(D, lo, date), mid = hrPace(D, (lo + hi) / 2, date);
    return fast && slow && mid ? { fast, slow, mid } : null;
  }
  // A run on the road is worked out here, from my zones: every step's minutes at its own pace, or at the pace its heart rate should give.
  // Steps with only a distance keep it. pace: what the heart rate should give when all the work has one target. null when a step says too little.
  function runByHr(D, s) {
    if (s.sport !== 'run' || trail(s) || kindOf(s) === 'test') return null;
    const W = s.workout && typeof s.workout === 'object' ? s.workout : {}, T = W.targets || {}, soft = x => ['warmup', 'cooldown', 'recovery'].includes(x.kind);
    const st = arr(W.steps).filter(Boolean), L = st.length ? st : isNum(s.planned_min) ? [{ min: s.planned_min }] : [], easy = zonesAt(D, 'run', s.date).easy;
    const jog = easy ? hrPace(D, easy[0], s.date) : null, seen = new Map(); let km = 0, own = false;
    for (const x of L) {
      const n = isNum(x.reps) && x.reps > 1 ? x.reps : 1, min = isNum(x.min) ? x.min : isNum(x.sec) ? x.sec / 60 : null, set = paceMid(x.pace && !wrongPace(st, x) ? x.pace : !soft(x) ? T.pace : null);
      const hr = x.hr_bpm ?? (soft(x) ? null : T.hr_bpm), e = set ? null : paceAt(D, hr, s.date), v = set ?? e?.mid ?? (soft(x) ? jog : null);
      if (!soft(x)) { if (e) seen.set(`${Math.round(e.fast)}-${Math.round(e.slow)}`, e); else own = true; }
      const one = min != null ? (v ? min * 60 / v : null) : isNum(x.km) ? x.km : isNum(x.m) ? x.m / 1000 : null;
      if (one == null) return null;
      const rest = isNum(x.rest_sec) ? x.rest_sec : secOf(x.rest);
      km += one * n + (n > 1 && rest && jog && /jog|easy|run|float/i.test(`${x.rest || ''}`) ? rest / jog * (n - 1) : 0);
    }
    return km > 0 ? { km, by: 'zones', pace: seen.size === 1 && !own ? [...seen.values()][0] : null } : null;
  }
  function expectedKm(D, s) {
    const sp = s.sport, W = s.workout && typeof s.workout === 'object' ? s.workout : {}, T = W.targets || {}, pos = v => isNum(v) && v > 0;
    if (!['run', 'bike', 'swim', 'hike'].includes(sp)) return null;
    const z = runByHr(D, s); if (z) return z;
    if (pos(s.planned_km)) return { km: s.planned_km, by: 'coach' };
    if (pos(T.distance_km)) return { km: T.distance_km, by: 'coach' };
    if (pos(T.distance_m)) return { km: T.distance_m / 1000, by: 'coach' };
    const st = arr(W.steps).filter(Boolean), kmMin = p => p ? 60 / p / (sp === 'swim' ? 10 : 1) : null; // pace in s per km, or per 100 m in the pool
    const paced = sp === 'run' || sp === 'swim', usual = usualSpeed(D, s), soft = x => ['warmup', 'cooldown', 'recovery', 'steady'].includes(x.kind);
    const easyP = paced ? paceMid(st.find(x => soft(x) && paceMid(x.pace))?.pace) : null, easy = kmMin(easyP) ?? usual;
    let km = 0, all = st.length > 0;
    for (const x of st) {
      const n = isNum(x.reps) && x.reps > 1 ? x.reps : 1, min = isNum(x.min) ? x.min : isNum(x.sec) ? x.sec / 60 : null;
      const p = paced ? paceMid(x.pace && !wrongPace(st, x) ? x.pace : !soft(x) ? T.pace : null) : null, v = kmMin(p) ?? (soft(x) || !paced ? easy : usual);
      const one = isNum(x.m) ? x.m / 1000 : isNum(x.km) ? x.km : min != null && v ? min * v : null;
      if (one == null) { all = false; break; }
      const rest = isNum(x.rest_sec) ? x.rest_sec : secOf(x.rest), moving = sp === 'bike' || (sp === 'run' && /jog|easy|run|float/i.test(`${x.rest || ''}`));
      km += one * n + (n > 1 && rest && moving && easy ? rest / 60 * easy * (n - 1) : 0);
    }
    if (all && km > 0) return { km, by: 'steps' };
    return usual && pos(s.planned_min) ? { km: usual * s.planned_min, by: 'usual' } : null;
  }

  // ---------- records ----------
  // Best average power over about this long: whole sessions, or neighbouring laps inside one (a 20-minute test in a 40-minute ride).
  function bestPower(s, sec) {
    const a = s.actual, L = arr(a.laps), v = isNum(a.avg_power) && a.min * 60 >= sec - 30 ? [a.avg_power, a.min * 60] : [null, 0]; let best = v;
    for (let i = 0; i < L.length; i++) for (let j = i, t = 0, w = 0; j < L.length; j++) {
      const x = lapSec(L[j]); if (!x || !isNum(L[j].avg_power)) break;
      t += x; w += x * L[j].avg_power; if (t >= sec - 10) { if (best[0] == null || w / t > best[0]) best = [w / t, t]; break; }
    }
    return best[0] == null ? null : best;
  }
  // From whole sessions (no GPS splits), so "fastest 10 km" is the best average pace over a run of at least 10 km.
  function records(D) {
    const done = arr(D.sessions).filter(isDone), out = [];
    const best = (list, val, up) => list.reduce((m, s) => { const v = val(s); return isNum(v) && (m == null || (up ? v > m.v : v < m.v)) ? { v, s } : m; }, null);
    const add = (sport, label, r, fmt) => { if (r) out.push({ sport, label, text: fmt(r.v, r.s), s: r.s }); };
    const runs = done.filter(s => s.sport === 'run'), road = runs.filter(s => !indoorRun(s) && isNum(s.actual.km)), rides = done.filter(s => s.sport === 'bike'), swims = done.filter(s => s.sport === 'swim');
    const pace = v => `${mss(v)} /km`, okPace = s => { const p = paceOf(s); return isNum(p) && p >= 165 && p <= 720 ? p : null; };
    add('run', 'Longest run', best(runs, s => s.actual.km, true), (v, s) => `${r1(v)} km · ${hm(s.actual.min)}`);
    for (const [km, l] of [[5, '5 km or more'], [10, '10 km or more'], [21.1, 'half marathon or more']]) add('run', `Fastest run, ${l}`, best(road.filter(s => s.actual.km >= km - .01), okPace, false), (v, s) => `${pace(v)} · ${r1(s.actual.km)} km`);
    add('bike', 'Longest ride', best(rides, s => s.actual.min, true), (v, s) => `${hm(v)}${isNum(s.actual.km) ? ` · ${r1(s.actual.km)} km` : ''}`);
    for (const [m, l] of [[20, '20 min or more'], [60, '1 hour or more']]) add('bike', `Highest power, ${l}`, best(rides, s => bestPower(s, m * 60)?.[0], true), (v, s) => `${Math.round(v)} W · ${hm(bestPower(s, m * 60)[1] / 60)}`);
    add('swim', 'Longest swim', best(swims, s => s.actual.km, true), (v, s) => `${Math.round(v * 1000).toLocaleString('en-US')} m · ${hm(s.actual.min)}`);
    add('swim', 'Fastest swim, 1,000 m or more', best(swims.filter(s => isNum(s.actual.km) && s.actual.km >= .999), s => { const p = paceOf(s); return isNum(p) && p >= 60 && p <= 240 ? p : null; }, false), (v, s) => `${mss(v)} /100m · ${Math.round(s.actual.km * 1000).toLocaleString('en-US')} m`);
    const wk = {}; for (const s of done) { const d = pd(s.date), k = ymd(addD(d, -d.getDay())); wk[k] = (wk[k] || 0) + doneMin(s); }
    const top = Object.entries(wk).sort((a, b) => b[1] - a[1])[0];
    return { list: out, week: top ? { start: top[0], min: top[1] } : null };
  }

  // ---------- fuel ----------
  // Before, during and after, by length and effort. During: Jeukendrup 2014 (PMC4008807). After: ISSN position stand 2017 (PMC5596471).
  // Before: the coach's own rule, fasted sessions are easy only.
  function fuel(s) {
    const m = isNum(s.planned_min) ? aheadMin(s) : sesMin(s); if (!isNum(m) || !m || isStrength(s) || s.sport === 'mobility' || s.sport === 'climb') return null;
    const k = kindOf(s), hard = (k === 'quality' || k === 'test') && !s.now?.easy;
    const before = hard ? 'Eat carbs 2 to 3 hours before. Not a session to do fasted.' : m >= 90 ? 'A meal with carbs 2 to 3 hours before.' : m >= 60 ? 'A light snack with carbs helps. Fasted is fine only if you keep it easy.' : 'Nothing special. Fasted is fine at easy effort.';
    const during = m > 150 ? '60 to 90 g of carbs an hour, from mixed sources (glucose and fructose). Start in the first half hour.' : hard && m >= 60 ? '30 to 60 g of carbs an hour, and water.' : m >= 75 ? '30 to 60 g of carbs an hour. At easy effort the low end is enough.' : hard && m >= 45 ? 'Water. A gel halfway is optional.' : 'Water is enough.';
    const after = hard || m >= 60 ? '20 to 40 g of protein and a meal with carbs within 2 hours.' : 'Your next normal meal is enough.';
    return { before, during, after, big: m >= 75 || (hard && m >= 60) }; // big: worth a line on the Today card
  }

  // ---------- today's read ----------
  // What a day is about, most fitting first: the coach's own pick, a test, a yellow or red morning, the sessions, a recovery week, rest.
  function readTopics(D, t) {
    const x = arr(D.daily).find(x => x.date === t), ss = arr(D.sessions).filter(s => s.date === t && s.status !== 'skipped'), L = [];
    const order = { test: 0, quality: 1, long: 2, swim: 3, easy: 4, strength: 5, extra: 6 }, by = [...ss].sort((a, b) => order[kindOf(a)] - order[kindOf(b)]);
    for (const s of by) if (kindOf(s) === 'test') L.push({ tag: `${s.sport}:test`, s });
    if (['yellow', 'red'].includes(x?.readiness_flag)) L.push({ tag: 'flag', flag: x.readiness_flag });
    for (const s of by) if (kindOf(s) !== 'test') L.push({ tag: isStrength(s) ? 'strength' : `${s.sport}:${kindOf(s)}`, s });
    const rec = arr(D.weeks).some(w => w.recovery_week && w.start <= t && w.end >= t);
    if (!by.length) L.push(...(rec ? [{ tag: 'recovery' }] : []), { tag: 'rest' });
    for (const s of by) if (!isStrength(s)) L.push({ tag: s.sport, s });
    if (by.length && rec) L.push({ tag: 'recovery' });
    return L;
  }
  // One article a day. An opened one moves to the history and the next comes from the same main topic. One that was shown but never opened
  // stays in line and can return after a week. Only when nothing new is left does the oldest one come back. h: { read: {id: date}, shown: {date: id} }, kept on the phone.
  const READ_CAT = { run: 'Running', bike: 'Cycling', swim: 'Swimming', strength: 'Strength', flag: 'Recovery', recovery: 'Recovery', rest: 'Recovery' };
  // The last day each article was on the Today screen, up to and including t.
  function readShown(h, t) { const on = {}; for (const [d, id] of Object.entries(h?.shown || {})) if (d <= t && d > (on[id] || '')) on[id] = d; return on; }
  function pickRead(D, t, lib, h) {
    const A = arr(lib), own = A.find(a => a.id === arr(D.daily).find(x => x.date === t)?.read_id); if (own) return { a: own, why: { tag: 'coach' } };
    if (!A.length) return null;
    const y = shift(t, -1), wk = shift(t, -7), on = readShown(h, y), read = id => { const d = h?.read?.[id]; return !!d && d <= y; }; // only earlier days count, so opening today's article doesn't swap it
    const L = readTopics(D, t), test = a => /:test$/.test(a.for[0]), last = a => [on[a.id] || '', h?.read?.[a.id] || ''].sort()[1];
    const from = P => {
      for (const x of L) {
        const cat = READ_CAT[x.tag.split(':')[0]], hit = a => a.for.includes(x.tag), same = a => a.cat === cat;
        const a = P.find(a => a.for[0] === x.tag) || P.find(a => hit(a) && same(a)) || P.find(a => same(a) && !test(a)) || P.find(hit); // written for this day, then the same main topic
        if (a) return { a, why: x };
      }
      const a = P.find(a => !test(a)); return a ? { a, why: null } : null;
    };
    return from(A.filter(a => !read(a.id) && !(on[a.id] > wk))) || from([...A].sort((a, b) => last(a).localeCompare(last(b))).slice(0, Math.ceil(A.length / 2))) || { a: A[0], why: null };
  }

  // ---------- nutrition ----------
  const MACROS = [['protein_g', 'Protein', 4], ['carbs_g', 'Carbs', 4], ['fat_g', 'Fat', 9]];
  // The coach's calorie plan for a day: an estimate written ahead. Never what was eaten or burned, so it stays out of balances, averages and charts.
  function foodPlan(n) {
    const t = n?.targets; if (!t || !isNum(t.kcal_in)) return null;
    return { kcal: t.kcal_in, burn: isNum(t.kcal_out_expected) ? t.kcal_out_expected : null, basis: typeof t.kcal_basis === 'string' ? t.kcal_basis.trim() : '', macros: MACROS.filter(([k]) => isNum(t[k])).map(([k, l]) => ({ k, l, g: t[k] })) };
  }
  // A day can exist only because food is planned for it. A morning is there once Garmin or the coach wrote anything else.
  const hasMorning = x => !!x && Object.keys(x).some(k => k !== 'date' && k !== 'nutrition' && x[k] != null);
  // What is still left to eat against the coach's targets. The calorie target is the coach's, else the sum of the three macros.
  function leftToEat(n, tg) {
    const t = tg || n?.targets || {}, eaten = k => isNum(n?.[k]) ? n[k] : 0;
    const macros = MACROS.filter(([k]) => isNum(t[k])).map(([k, l]) => ({ k, l, t: t[k], v: eaten(k), left: Math.round(t[k] - eaten(k)) }));
    const sum = MACROS.every(([k]) => isNum(t[k])) ? MACROS.reduce((a, [k, , c]) => a + t[k] * c, 0) : null, own = isNum(t.kcal_in) ? t.kcal_in : isNum(t.kcal) ? t.kcal : null, kcal = own ?? sum;
    return macros.length ? { macros, kcal, kcalLeft: isNum(kcal) ? Math.round(kcal - eaten('kcal_in')) : null, fromMacros: own == null && sum != null } : null;
  }
  // Does the food follow the training? The days of the last two weeks, from the most burned to the least, in two halves: how each half ended against what was burned.
  function foodFollow(D, t) {
    const L = arr(D.daily).filter(x => x.date < t && x.date >= shift(t, -14) && isNum(x.nutrition?.kcal_in) && isNum(x.nutrition?.kcal_out) && arr(x.nutrition.meals).length).map(x => ({ out: x.nutrition.kcal_out, bal: x.nutrition.kcal_in - x.nutrition.kcal_out - (isNum(x.nutrition.targets?.balance_kcal) ? x.nutrition.targets.balance_kcal : 0) })).sort((a, b) => b.out - a.out);
    if (L.length < 8) return null;
    const n = Math.floor(L.length / 2), big = Math.round(avg(L.slice(0, n).map(x => x.bal))), small = Math.round(avg(L.slice(-n).map(x => x.bal)));
    return { n, big, small, follows: Math.abs(big - small) < 250 };
  }

  // ---------- what stands out ----------
  // Short, ranked findings for the Progress screen. Each one says what the numbers show and one thing to do about it.
  // w ranks them; 'good' ones are kept apart so there is always something to build on.
  const dShort = s => dayText(s, { day: 'numeric', month: 'short' });
  const times = n => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
  const list = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
  function insights(D, t) {
    const out = [], add = (id, lvl, w, title, text, act, dd, go) => out.push({ id, lvl, w, title, text, act: act || '', dd: dd || null, go: go || null });
    const p0 = D.plan?.start_date || arr(D.weeks)[0]?.start || t;
    // 1. planned time done in the last three finished weeks
    const wk = arr(D.weeks).filter(w => w.start && w.end && w.start <= t).map(w => weekCheck(D, w.week, t)).filter(k => k && k.over && k.pct != null).slice(-3);
    if (wk.length >= 2) {
      const m = Math.round(avg(wk.map(k => k.pct))), txt = list(wk.map(k => `week ${k.n} ${k.pct}%`));
      if (m < WEEK.hold) add('time', 'warn', 90, `${m}% of your planned hours done`, `${cap1(txt)}. A sport steps up after ${WEEK.hold}% of its own time.`, 'Protect the long run, the long ride and the hard session first. They count most.', 'wk:' + wk[wk.length - 1].n);
      else if (m >= WEEK.step) add('time', 'good', 60, `${m}% of your planned hours done`, `${cap1(txt)}. This is what moves the plan forward.`, '', 'wk:' + wk[wk.length - 1].n);
    }
    // 2. which planned sessions keep getting skipped (last 4 weeks)
    const seen = arr(D.sessions).filter(s => s.date > shift(t, -28) && s.date >= p0 && s.date <= t && (s.status === 'done' || s.status === 'skipped'));
    const TYPES = [['Long run', s => s.sport === 'run' && kindOf(s) === 'long', 82], ['Long ride', s => s.sport === 'bike' && kindOf(s) === 'long', 81], ['Hard session', s => kindOf(s) === 'quality' && s.sport !== 'swim', 80], ['Swim', s => s.sport === 'swim', 58]];
    for (const [l, f, w] of TYPES) {
      const a = seen.filter(f), sk = a.filter(s => s.status === 'skipped');
      if (a.length >= 3 && sk.length / a.length >= .5) add('skip-' + l, 'warn', w, `${l}: ${a.length - sk.length} of ${a.length} done`, `Skipped on ${list(sk.map(s => dShort(s.date)))}.`, l === 'Swim' ? 'One swim a week is enough to keep the feel for the water.' : 'Next week, choose its day first and fit the rest around it.', 'sp:' + (a[0].sport));
    }
    // 3. yellow and red mornings, and why
    const F = flagCauses(D, shift(t, -13), t), bed = bedStats(D, t);
    if (F.days >= 7 && F.off >= 5) add('mornings', 'warn', 70, `${F.off} of ${F.days} mornings were yellow or red`, `${list([F.red ? `${F.red} red` : '', F.off - F.red ? `${F.off - F.red} yellow` : ''].filter(Boolean))}.${F.causes.length ? ` Most often: ${list(F.causes.slice(0, 2).map(([c, n]) => `${c} ${times(n)}`))}.` : ''}`, bed && bed.late >= 2 ? `${cap1(times(bed.late))} you went to bed after 01:00. That is the easiest one to fix.` : 'Keep the easy days easy until it settles.', 'm:readiness_score');
    else if (F.days >= 7 && F.off <= 2) add('mornings', 'good', 45, `${F.days - F.off} of ${F.days} mornings were green`, 'Your body keeps up with the training.', '', 'm:readiness_score');
    if (bed && F.off < 5 && bed.late >= 3) add('bed', 'warn', 60, `${bed.late} of ${bed.n} nights started after 01:00`, `Your usual bedtime is ${bed.text}, between ${toClock(bed.lo)} and ${toClock(bed.hi)}.`, 'Each one starts the next morning on yellow.', 'm:sleep_hours');
    // 4. fitness at the same heart rate
    for (const [sp, l] of [['run', 'Run'], ['bike', 'Bike']]) {
      const x = steadyTrend(D, sp, t); if (!x || x.n < 3 || x.nb < 3) continue;
      const f = v => sp === 'run' ? `${mss(v)} /km` : `${Math.round(v)} W`, hr = STEADY[sp].hr, word = sp === 'run' ? ['faster', 'slower'] : ['more power', 'less power'];
      const txt = `${f(x.now)} at ${hr} bpm in the last 4 weeks, ${f(x.before)} in the 8 weeks before.`;
      if (x.pct <= -4) add('fit-' + sp, 'warn', 65, `${l}: ${Math.abs(x.pct)}% ${word[1]} at the same heart rate`, txt, 'Often it is tiredness, heat or less training. Check again after the next recovery week.', 'steady:' + sp);
      else if (x.pct >= 3) add('fit-' + sp, 'good', 55, `${l}: ${x.pct}% ${word[0]} at the same heart rate`, txt, '', 'steady:' + sp);
    }
    // 5. easy against hard
    const E = effortSplit(D, shift(t, -27), t);
    if (E && E.n >= 5) {
      const easySkipped = seen.some(s => s.status === 'skipped' && ['easy', 'long'].includes(kindOf(s)) && s.sport !== 'swim');
      if (E.pct.easy < 75) add('effort', 'warn', 62, `${E.pct.easy}% of run and ride time was easy`, `The plan aims for about 80%. ${E.pct.hard}% was hard, in ${plural(E.n, 'session')} over 4 weeks.`, easySkipped ? 'The skipped sessions were mostly easy ones. Doing them fixes the balance.' : 'Slow down on the easy days.', 'effort');
      else add('effort', 'good', 40, `${E.pct.easy}% of run and ride time was easy`, 'Right where the plan wants it: about 80%.', '', 'effort');
    }
    // 6. heart-rate drift of the last steady session that can be measured
    const dr = arr(D.sessions).filter(s => s.date > shift(t, -21) && s.date <= t && isDone(s)).map(s => [s, driftOf(s)]).filter(x => isNum(x[1])).sort((a, b) => (doneMin(b[0]) - doneMin(a[0])) || b[0].date.localeCompare(a[0].date))[0];
    if (dr) dr[1] < DRIFT.good ? add('drift', 'good', 50, `Your heart rate holds for ${Math.round(doneMin(dr[0]))} min`, `${dr[1] > 0 ? dr[1] : 0}% drift in ${dr[0].title || 'the last steady session'}, ${dShort(dr[0].date)}. Under ${DRIFT.good}% means your endurance covers that length.`, '', 's:' + sesId(dr[0]))
      : add('drift', 'warn', 55, `Heart rate drifted ${dr[1]}% late in the session`, `${dr[0].title || 'Last steady session'}, ${dShort(dr[0].date)}, ${Math.round(doneMin(dr[0]))} min.`, 'Keep the long session at this length until the drift is under 5%.', 's:' + sesId(dr[0]));
    // 7. resting heart rate against the baseline
    const rh = arr(D.daily).filter(x => x.date > shift(t, -14) && x.date <= t).map(x => x.rhr_bpm).filter(isNum), base = D.baselines?.rhr_28d;
    if (rh.length >= 7 && isNum(base) && avg(rh) - base >= 2) add('rhr', 'warn', 75, `Resting heart rate is ${Math.round(avg(rh) - base)} bpm above normal`, `${Math.round(avg(rh))} over the last two weeks, your baseline is ${Math.round(base)}.`, 'A sign of tiredness or a cold coming. Keep it easy and sleep more.', 'm:rhr_bpm');
    // 8. protein on logged days
    const nu = arr(D.daily).filter(x => x.date > shift(t, -10) && x.date < t && isNum(x.nutrition?.protein_g) && isNum(x.nutrition?.targets?.protein_g)).map(x => x.nutrition);
    if (nu.length >= 3) { const p = avg(nu.map(n => n.protein_g)), g = avg(nu.map(n => n.targets.protein_g)); if (p < g * .8) add('protein', 'warn', 45, `Protein: ${Math.round(p)} g a day, the target is ${Math.round(g)} g`, `Average of the last ${nu.length} logged days.`, 'A shake or a can of tuna on training days closes most of the gap.', null, 'food'); }
    // 9. food that goes with the training
    const FF = foodFollow(D, t);
    if (FF && !FF.follows && FF.big < FF.small) add('food', 'warn', 56, 'Your food does not follow your training', `On the ${FF.n} days you burned most you ended ${Math.abs(FF.big)} kcal ${FF.big < 0 ? 'under' : 'over'}, on the ${FF.n} quietest ${Math.abs(FF.small)} ${FF.small < 0 ? 'under' : 'over'}.`, 'Move some of it to the big days, mostly carbs.', null, 'food');
    return out.sort((a, b) => b.w - a.w);
  }

  // ---------- patterns ----------
  // Ten questions, put again to your own days whenever there are new ones. The list is fixed: whoever keeps thinking up questions finds something in any numbers.
  // A pattern is shown only when there are enough days, the difference is big enough to matter, and chance makes one as strong so rarely that it still counts after ten questions.
  // Chance is not looked up, it is tried: the results are dealt out again at random, 2000 times, and the app counts how often a link as strong turns up.
  // They are dealt out only inside the same four weeks. Seasons, fitness and work change slowly, and would otherwise pass for a pattern.
  const ASK = { days: 182, block: 28, deals: 2000, wrong: .1 }, DEALT = new Map(); // wrong: of the patterns on screen, about one in ten may still be chance
  // R: [{ d, x, y }], the day, what was different about it, and how it went. slope: how much y moves with each step of x. With worst, x is a weekday, and the question is which one goes worst.
  function deal(R, worst) {
    const key = JSON.stringify([!!worst, R.map(r => [r.d, r.x, r.y])]), had = DEALT.get(key); if (had) return had;
    const B = {}, n = Array(7).fill(0); for (const r of R) { (B[Math.floor(Date.parse(r.d) / 864e5 / ASK.block)] ||= []).push(r); if (worst) n[r.x]++; }
    const G = Object.values(B).map(b => { const mx = worst ? 0 : avg(b.map(r => r.x)), my = avg(b.map(r => r.y)); return { x: Float64Array.from(b, r => r.x - mx), y: Float64Array.from(b, r => r.y - my) }; });
    const sum = () => { let s = 0; for (const { x, y } of G) for (let i = 0; i < x.length; i++) s += x[i] * y[i]; return [s]; };
    const sums = () => { const S = [0, 0, 0, 0, 0, 0, 0]; for (const { x, y } of G) for (let i = 0; i < x.length; i++) S[x[i]] -= y[i]; return S.map((s, k) => n[k] > 3 && n[k] < R.length ? s / Math.sqrt(n[k] * (1 - n[k] / R.length)) : -Infinity); };
    const force = worst ? () => Math.max(...sums()) : () => Math.abs(sum()[0]), real = worst ? sums() : sum(), strong = force() - 1e-9; let seed = 7, hits = 0; // the same seed every time, so the same days always give the same answer
    const mix = y => { for (let a = y.length - 1; a > 0; a--) { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; const b = (seed >>> 0) % (a + 1), v = y[a]; y[a] = y[b]; y[b] = v; } };
    for (let i = 0; i < ASK.deals; i++) { for (const g of G) mix(g.y); if (force() >= strong) hits++; }
    const xx = worst ? 0 : G.reduce((s, g) => s + g.x.reduce((q, v) => q + v * v, 0), 0), out = { hits, p: (hits + 1) / (ASK.deals + 1), slope: xx ? real[0] / xx : 0, k: worst ? real.indexOf(Math.max(...real)) : null };
    if (DEALT.size > 60) DEALT.clear(); DEALT.set(key, out); return out;
  }
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  // kind: 'line' compares the lowest third of x with the highest, 'two' the days without (0) and with (1), 'worst' one weekday with the other six.
  // state: few (not enough days yet), small (no difference that matters), chance (could still be chance), clear.
  function patterns(D, t) {
    const from = shift(t, 1 - ASK.days), S = arr(D.sessions).filter(s => s.date <= t), first = S[0]?.date || t, days = arr(D.daily).filter(x => x.date >= from && x.date <= t), by = Object.fromEntries(days.map(x => [x.date, x])), did = {}, r0 = Math.round;
    for (const s of S) if (isDone(s)) { const o = did[s.date] ||= { min: 0, end: 0 }, a = toMin(s.start), m = sesMin(s) || 0; o.min += m; if (a != null) o.end = Math.max(o.end, a + m); }
    const eve = x => did[shift(x.date, -1)] || { min: 0, end: 0 }, after = days.filter(x => x.date > first), rows = (L, x, y) => L.map(q => ({ d: q.date, x: x(q), y: y(q) })).filter(r => isNum(r.x) && isNum(r.y));
    const plan = S.filter(s => s.date >= (D.plan?.start_date || from) && s.date >= from && !isExtra(s) && !s.unplanned && !s.adopted && (s.status === 'done' || s.status === 'skipped')), ok = s => s.status === 'done' ? 1 : 0, wd = x => pd(x.date).getDay();
    const fed = x => { const n = x.nutrition; return isNum(n?.kcal_in) && isNum(n.kcal_out) && arr(n.meals).length ? n.kcal_in - n.kcal_out - (isNum(n.targets?.balance_kcal) ? n.targets.balance_kcal : 0) : null; };
    const pts = v => `${r0(v)}`, h = v => hm(v * 60), clock = v => toClock(Math.round(v * 12) * 5), of = q => `${r0(q.v * q.n)} of ${q.n}`, end = v => `${Math.abs(r0(v))} kcal ${v < 0 ? 'under' : 'over'}`, ses = n => plural(n, 'day');
    const Q = [
      // A night that starts after 04:00 is a night awake, not a late bedtime.
      { id: 'late', kind: 'line', q: 'Does a later bedtime cost you sleep?', need: 30, big: 1 / 6, R: rows(days, x => { const b = bedMin(x.bedtime); return b >= 1200 && b <= 1680 ? b / 60 : null; }, x => x.sleep_hours),
        say: (g, lo, hi) => [g < 0 ? `An hour later to bed costs you ${r0(-g * 60)} min of sleep` : 'You sleep longer when you go to bed later', `In bed by ${clock(lo.x)} you slept ${h(lo.v)}, after ${clock(hi.x)} ${h(hi.v)}.`, g < 0 ? 'Getting up later makes up only part of it. From 16:00 the ring on Today shows when to be in bed.' : ''] },
      { id: 'night', kind: 'worst', q: 'Is one night of the week shorter than the rest?', need: 42, big: 1 / 3, R: rows(days, wd, x => x.sleep_hours),
        say: (g, lo, hi, k) => [`${DAYS[(k + 6) % 7]} night is your shortest`, `${h(lo.v)} of sleep, against ${h(hi.v)} on the other nights.`, `Keep ${DAYS[k]} easy, or go to bed earlier the evening before.`] },
      { id: 'train', kind: 'two', q: 'Do you sleep better after a training day?', need: 12, big: 5, R: rows(after, x => eve(x).min >= 20 ? 1 : 0, x => x.sleep_score),
        say: (g, lo, hi) => [`You sleep ${g > 0 ? 'better' : 'worse'} after a training day`, `Sleep score ${pts(hi.v)} after ${ses(hi.n)} with training, ${pts(lo.v)} after ${lo.n} without.`, g > 0 ? 'One more reason to keep the short sessions.' : 'Finish earlier where you can, and eat enough after it.'] },
      { id: 'evening', kind: 'two', q: 'Does training after 19:00 cost you sleep?', need: 12, big: 5, R: rows(after.filter(x => eve(x).min >= 20 && eve(x).end), x => eve(x).end > 1140 ? 1 : 0, x => x.sleep_score),
        say: (g, lo, hi) => [g < 0 ? 'Training after 19:00 costs you sleep' : 'You sleep better when you train in the evening', `Sleep score ${pts(hi.v)} after ${plural(hi.n, 'evening')} like that, ${pts(lo.v)} when you finished earlier.`, g < 0 ? 'Put the hard ones earlier in the day, and keep the late ones easy.' : ''] },
      { id: 'short', kind: 'line', q: 'Does a short night raise your resting heart rate?', need: 30, big: 1, R: rows(days, x => x.sleep_hours, x => x.rhr_bpm),
        say: (g, lo, hi) => [`An hour less sleep ${g < 0 ? 'raises' : 'lowers'} your resting heart rate by ${r1(Math.abs(g))} bpm`, `${r1(lo.v)} bpm after your shortest nights, ${r1(hi.v)} after the longest.`, g < 0 ? 'Keep the day after a short night easy.' : ''] },
      { id: 'big', kind: 'line', q: 'Does a long training day raise your next resting heart rate?', need: 30, big: 1.5, R: rows(after, x => eve(x).min / 60, x => x.rhr_bpm),
        say: (g, lo, hi) => [`An hour of training ${g > 0 ? 'raises' : 'lowers'} your next resting heart rate by ${r1(Math.abs(g))} bpm`, `${r1(hi.v)} bpm after your longest training days, ${r1(lo.v)} after the quietest.`, g > 0 ? 'The day after a long one is for easy work.' : ''] },
      // Only closed days with meals: a day nobody logged has a guess for an answer.
      { id: 'food', kind: 'line', q: 'Does your food fall behind on the days you burn most?', need: 20, big: 50, R: rows(days.filter(x => x.date < t), x => x.nutrition?.kcal_out / 100, fed),
        say: (g, lo, hi) => [g <= -100 ? 'You don’t eat more on the days you burn more' : g < 0 ? `Of every extra 100 kcal you burn, you eat back ${r0(100 + g)}` : 'You eat more than you burn on your big days', `The days you burned most ended ${end(hi.v)} your target, the quietest ${end(lo.v)}.`, g >= 0 ? 'Nothing to add on the big days.' : lo.v > 50 ? 'Move some food from the quiet days to the big ones, mostly carbs.' : 'Eat more on the big days, mostly carbs.'] },
      { id: 'skip', kind: 'worst', q: 'Does one weekday lose more sessions?', need: 40, big: .25, share: true, R: rows(plan, wd, ok),
        say: (g, lo, hi, k) => [`${DAYS[k]} is where sessions get lost`, `${of(lo)} done, ${of(hi)} on the other days.`, 'Put the session that counts most on another day.'] },
      { id: 'hour', kind: 'two', q: 'Does the time of day decide what gets done?', need: 12, big: .2, share: true, R: rows(plan, s => { const a = toMin(s.start); return a == null ? null : a >= 960 ? 1 : 0; }, ok),
        say: (g, lo, hi) => [`Sessions ${g > 0 ? 'from 16:00 on' : 'before 16:00'} get done more often`, `${of(hi)} done from 16:00 on, ${of(lo)} before.`, `Where you can choose, put the ones that count ${g > 0 ? 'later' : 'earlier'} in the day.`] },
      { id: 'pace', kind: 'line', q: 'Do you run better after a longer night?', need: 20, big: 1, R: rows(S.filter(s => s.date >= from && s.sport === 'run' && by[s.date]), s => by[s.date].sleep_hours, s => { const v = atHr(D, s); return isNum(v) && v > 0 ? -100 * Math.log(v) : null; }),
        say: (g, lo, hi) => { const p = q => `${mss(Math.exp(-q.v / 100))} /km`; return [`An hour more sleep makes your easy runs ${r1(Math.abs(g))}% ${g > 0 ? 'faster' : 'slower'}`, `${p(hi)} at ${STEADY.run.hr} bpm after your longest nights, ${p(lo)} after the shortest.`, g > 0 ? 'Before a test or a key run the night counts as training.' : '']; } }
    ];
    const pack = L => ({ n: L.length, v: avg(L.map(r => r.y)) }), out = Q.map(({ say, ...q }) => {
      const { R, kind } = q, g = [0, 1].map(k => R.filter(r => r.x === k)), have = kind === 'two' ? Math.min(g[0].length, g[1].length) : R.length; if (have < q.need) return { ...q, n: R.length, have, state: 'few' };
      const a = deal(R, kind === 'worst'), up = [...R].sort((p, r) => p.x - r.x), n = Math.floor(R.length / 3), [lo, hi] = kind === 'line' ? [{ ...pack(up.slice(0, n)), x: up[n - 1].x }, { ...pack(up.slice(-n)), x: up[R.length - n].x }] : kind === 'two' ? g.map(pack) : [R.filter(r => r.x === a.k), R.filter(r => r.x !== a.k)].map(pack);
      const gap = kind === 'worst' ? lo.v - hi.v : a.slope, same = kind === 'worst' ? gap < 0 : gap * (hi.v - lo.v) > 0, [title, text, act] = say(gap, lo, hi, a.k); // same: the plain averages point the same way as the link inside the same four weeks
      return { ...q, n: R.length, have, lo, hi, gap, k: a.k, p: a.p, hits: a.hits, title, text, act, state: same && Math.abs(gap) >= q.big ? 'chance' : 'small' };
    });
    // The rarest first, and each next one has to be less rare than its share: Benjamini and Hochberg's way to ask many questions honestly.
    const P = out.filter(q => q.p).map(q => q.p).sort((a, b) => a - b), cut = P.reduce((m, p, i) => p <= ASK.wrong * (i + 1) / P.length ? p : m, 0);
    for (const q of out) if (q.state === 'chance' && q.p <= cut) q.state = 'clear';
    const ORDER = ['clear', 'chance', 'small', 'few']; return out.sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state)); // inside each group the order of the questions, so nothing jumps from day to day
  }

  // ---------- data check ----------
  // Slips in the data that make the app show something wrong. Each one can go to the coach as a fix request.
  const HARD = /\bmax\b|all.?out|time trial|\bTT\b/i;
  const hardStep = x => { const z = String(x.zone || '').match(/Z\s*([1-5])/i); return (z && +z[1] >= 4) || HARD.test(`${x.zone || ''} ${x.text || ''}`); };
  // A hard step that carries the same pace as the easy steps around it: the pace is a copy slip, not a target.
  function wrongPace(steps, x) {
    if (!x.pace || !hardStep(x)) return false;
    const n = v => String(v || '').replace(/[^\d:–-]/g, '').replace(/–/g, '-');
    return arr(steps).some(o => o !== x && ['warmup', 'cooldown', 'recovery', 'steady'].includes(o.kind) && o.pace && n(o.pace) === n(x.pace));
  }
  // What the coach must fill in, and by when. now = minutes since midnight: today's morning and yesterday's food are due at 10:00,
  // a session of today three hours after it started.
  const MUST = { from: '2026-12-23', dyn: '2026-12-26', morning: 600, after: 180,
    day: ['sleep_score', 'sleep_hours', 'bedtime', 'wake_time', 'rhr_bpm', 'hrv_overnight_ms', 'hrv_status'], // the colour and the score follow from these, so the app works them out
    food: ['kcal_in', 'protein_g', 'carbs_g', 'fat_g', 'kcal_out'], review: ['headline', 'summary', 'went_well', 'next_time'] }; // the verdict against the plan is arithmetic too (Plan.judge)
  const lacks = (o, L) => L.filter(k => { const v = o?.[k]; return v == null || v === '' || (Array.isArray(v) && !v.length); });
  // The rows of a week that hold a plan of the coach: not a result that came without one, and not what the app drafted.
  const wrote = (D, n) => weekSes(D, n).filter(s => !isExtra(s) && !s.draft && !s.unplanned && !s.adopted && (!isDone(s) || isNum(s.planned_min) || arr(s.workout?.steps).length > 0));
  // A whole week has about eight. With fewer than four the app's draft fills in the rest, unless something was called off: then few is what the coach meant.
  const unwritten = (D, n) => { const L = wrote(D, n); return L.length < (D.without?.[n]?.bike && D.without[n].swim ? 3 : 4) && !L.some(s => s.status === 'skipped' || s.status === 'moved'); };
  // The data as the coach wrote it, without the app's own draft.
  const own = D => ({ ...D, sessions: arr(D.sessions).filter(s => !s.draft) });
  // Garmin answers by itself from that day on, and was read today or yesterday: what the watch did not measure nobody can fill in, so the coach is not asked for it.
  const byWatch = (D, t, d) => !!(D.feed?.from && d >= D.feed.from && String(D.feed.last || '').slice(0, 10) >= shift(t, -1));
  function owed(D, t, now = 0) {
    const out = [], add = (s, text) => out.push({ id: s ? sesId(s) : null, text: s ? `${s.title || s.sport} (${s.date}): ${text}` : text }), from = shift(t, -7) > MUST.from ? shift(t, -7) : MUST.from;
    // From the day after a week ends: the week is closed in the log, and the new one has sessions.
    const cur = arr(D.weeks).find(w => w.start <= t && t <= w.end), prev = cur && arr(D.weeks).find(w => w.week === cur.week - 1);
    if (cur && (t > cur.start || now >= MUST.morning)) {
      const k = wrote(D, cur.week).length; if (!k) add(null, `Week ${cur.week} has started but has no sessions`); else if (unwritten(D, cur.week)) add(null, `Week ${cur.week} is only partly written: ${k} ${k > 1 ? 'sessions' : 'session'}`);
      if (prev && prev.end >= MUST.from && !arr(D.coach_log).some(x => new RegExp(`^\\s*Week ${prev.week} closed\\b`, 'i').test(x?.change || ''))) add(null, `Week ${prev.week} is over but not closed in coach_log`);
    }
    for (let d = from; d <= t; d = shift(d, 1)) {
      const x = arr(D.daily).find(y => y.date === d);
      const auto = byWatch(D, t, d);
      if (!auto && (d < t || now >= MUST.morning)) { const m = hasMorning(x) ? lacks(x, MUST.day) : null; if (!m) add(null, `${d}: no Garmin morning data yet`); else if (m.length) add(null, `${d}: the morning is missing ${m.join(', ')}`); }
      if (d < shift(t, -1) || (d < t && now >= MUST.morning)) { const n = x?.nutrition, guess = n?.estimated === true && isNum(n.kcal_in) && !arr(n.meals).length, m = lacks(n, MUST.food).filter(k => !(guess && /_g$/.test(k)) && !(auto && k === 'kcal_out')); /* a day nobody logged has an average intake and no macros */ if (m.length) add(null, `${d}: the food day is not closed${m.length < MUST.food.length ? `, missing ${m.join(', ')}` : ''}`); }
    }
    for (const s of arr(D.sessions)) {
      if (s.status === 'planned' && s.date === t && toMin(s.start) != null && now > toMin(s.start) + (isNum(s.planned_min) ? s.planned_min : 0) + MUST.after) add(s, 'should be over by now, but it is still marked planned');
      if (isExtra(s) || !isDone(s) || s.date < from || s.date > t) continue;
      const auto = byWatch(D, t, s.date), a = lacks(s.actual, auto ? [...(s.feed ? [] : ['min']), 'rpe'] : ['min', 'avg_hr', 'load', 'calories', 'rpe', ...(isStrength(s) ? [] : ['km', 'laps'])]), r = lacks(s.review, MUST.review), say = []; // one line for a session, with everything it lacks
      if (a.length) say.push(`actual is missing ${a.join(', ')}`);
      // null says the strap was not worn. Only a field that was never written is asked for.
      if (s.sport === 'run' && s.date >= MUST.dyn && !auto) { const d = DYN.filter(k => !(k in s.actual)); if (d.length) say.push(`no running dynamics: ${d.join(', ')} (null if the chest strap was not worn)`); }
      if (r.length) say.push(r.length === MUST.review.length ? 'no coach review' : `the review is missing ${r.join(', ')}`);
      if (say.length) add(s, say.join('; '));
    }
    for (const s of arr(D.sessions)) {
      if (s.status !== 'planned' || isExtra(s) || isStrength(s) || s.date < t || s.date > shift(t, 7)) continue;
      const m = [...lacks(s, ['start', 'planned_min']), ...lacks(s.workout, ['goal', 'conditions'])]; if (m.length) add(s, `the plan is missing ${m.join(', ')}`); // Plan.fill has already filled in what it can
    }
    return out;
  }
  function dataCheck(D0, t, now = 0) {
    const D = own(D0), out = owed(D, t, now), seen = s => s.date >= MUST.from && s.date > shift(t, -8), add = (s, text) => out.push({ id: s ? sesId(s) : null, text: s ? `${s.title || s.sport} (${s.date}): ${text}` : text });
    const ss = arr(D.sessions); out.push(...arr(D.force_bad));
    for (const s of ss) {
      if (s.status === 'planned' && s.date < t) add(s, 'the day has passed but it is still marked planned');
      if (isExtra(s)) continue; // an extra needs no steps and no review
      if (s.status === 'planned' && s.date >= t && s.date <= shift(t, 7)) {
        const st = arr(s.workout?.steps).filter(Boolean);
        if (!st.length) add(s, 'no workout steps yet');
        const j = s.forced?.set.plan ? null : longJump(D, s); if (j) add(s, `${s.planned_min} min is ${j.over}% longer than any run in the 30 days before it (${j.min} min). The rule is up to ${WEEK.long}%`);
        st.forEach((x, i) => { if (wrongPace(st, x)) add(s, `step ${i + 1} is a hard effort but has the easy pace ${x.pace}`); });
        const tm = st.map(x => (isNum(x.min) ? x.min : isNum(x.sec) ? x.sec / 60 : null)), reps = x => isNum(x.reps) && x.reps > 1 ? x.reps : 1;
        if (!isStrength(s) && st.length && tm.every(isNum) && isNum(s.planned_min)) { const tot = st.reduce((a, x, i) => a + tm[i] * reps(x) + (isNum(x.rest_sec) ? x.rest_sec / 60 * reps(x) : 0), 0); if (Math.abs(tot - s.planned_min) > Math.max(6, s.planned_min * .2)) add(s, `the steps add up to ${Math.round(tot)} min, the session says ${s.planned_min}`); }
      }
      if (isDone(s) && s.date > shift(t, -14) && s.date < t && !seen(s)) { // owed() covers the last week
        if (!s.review) add(s, 'no coach review');
        if (!isNum(s.actual.avg_hr) && !byWatch(D, t, s.date)) add(s, 'no average heart rate');
      }
    }
    for (let i = 1; i <= 3; i++) { const d = shift(t, -i); if (d < MUST.from && d >= (D.plan?.start_date || d) && !arr(D.daily).some(x => x.date === d && hasMorning(x))) add(null, `No Garmin morning data for ${d}`); }
    // A morning colour the coach got wrong changes the advice of that day, so it is worth a word. Older ones are only listed (selfFixed).
    for (const x of arr(D.daily)) if (x?.flag_said && x.date <= t && x.date >= shift(t, -1)) { const ru = ruleFlag(D, x); if (ru) add(null, `${x.date}: the morning is ${ru.flag} by the rules (${ru.why.join(', ')}), but it says ${x.flag_said}`); }
    // The coach's close-out of a week against the sessions themselves.
    for (const w of arr(D.weeks)) {
      if (!w?.end || w.end < shift(t, -14) || w.end > t) continue;
      const L = arr(D.coach_log).filter(x => new RegExp(`^\\s*Week ${w.week} closed\\b`, 'i').test(x?.change || '')), m = L.length ? /\((\d+)\s*%\)/.exec(L[L.length - 1].change) : null, T = weekTotals(D, w.week);
      if (m && T.pct != null && Math.abs(+m[1] - T.pct) >= 3) add(null, `Week ${w.week} was closed at ${m[1]}%, but the sessions give ${T.pct}% (${Math.round(T.done)} of ${Math.round(T.ref)} min)`);
    }
    for (const x of arr(D.tests)) if (x && x.done && !x.result) add(null, `${x.test} test of ${x.done}: done but no result`); else if (x && pd(x.done)) for (const k of ['LTHR', 'FTP']) if (String(x.test || '').toUpperCase().includes(k) && !testList({ tests: [x] }, k).length) add(null, `${x.test} test of ${x.done}: no number found. Send ${TESTS[k].key}`);
    return out;
  }

  // Arithmetic slips the app has already put right on its own. For information: nobody has to do anything.
  function selfFixed(D, t, days = 14) {
    const out = [], NM = { kcal_in: 'calories eaten', protein_g: 'protein', carbs_g: 'carbs', fat_g: 'fat' }, add = (d, text) => out.push({ id: null, d, text });
    for (const x of arr(D.joined)) if (x.d > shift(t, -days)) add(x.d, x.text);
    for (const x of arr(D.daily)) {
      if (!x || !(x.date > shift(t, -days)) || x.date > t) continue;
      if (x.flag_said) { const ru = ruleFlag(D, x); if (ru) add(x.date, `Morning colour: ${ru.flag}, not ${x.flag_said}`); }
      const n = x.nutrition || {}; for (const s of arr(n.slips)) if (s.said != null) add(x.date, `${cap1(NM[s.k])}: ${Math.round(s.sum)}, the sum of the meals, not ${Math.round(s.said)}`); // a total nobody wrote is no slip
      if (isNum(n.bal_said)) add(x.date, `Balance: ${n.balance_kcal}, not ${n.bal_said}`);
    }
    return out;
  }

  // ---------- workout mode ----------
  // Turns the planned steps into one line of timed pieces. sec null = no clock, you tap when it is done (a strength set, a distance).
  const secOf = t => { if (isNum(t)) return t; const m = String(t || '').match(/(\d+(?:\.\d+)?)(?:\s*[-–]\s*(\d+(?:\.\d+)?))?\s*(min|m(?![a-z])|s|sec)\b/i); if (!m) return null; const v = m[2] ? (+m[1] + +m[2]) / 2 : +m[1]; return Math.round(v * (/^m/i.test(m[3]) ? 60 : 1)); };
  const KIND = { warmup: 'Warm-up', work: 'Main set', drills: 'Drills', recovery: 'Easy', steady: 'Steady', set: 'Set', cooldown: 'Cool-down' };
  function segments(s, o = {}) {
    if (o.easy && isNum(o.min)) return [{ k: 'steady', step: -1, label: 'Easy', sub: '', text: 'Easy the whole way. You should be able to talk in full sentences', dist: '', sec: o.min * 60 }];
    const W = s.workout || {}, st = arr(W.steps).filter(Boolean), T = W.targets || {}, out = [];
    st.forEach((x, i) => {
      const label = x.label || KIND[x.kind] || 'Main set', last = i === st.length - 1;
      if (x.kind === 'set' || isStrength(s)) {
        const n = isNum(T.rounds) ? T.rounds : +((String(x.text || '').match(/(\d+)\s*rounds?/i) || [])[1] || 3), rest = secOf(x.rest_sec) ?? secOf(x.rest) ?? 90, gap = secOf(T.rest) ?? 150;
        const text = cap1(String(x.text || '').split(';')[0].trim()), reps = x.reps || T.reps;
        for (let r = 1; r <= n; r++) {
          out.push({ k: 'set', step: i, label, sub: `Round ${r} of ${n}`, text, reps: reps ? `${String(reps).replace(/-/g, '–')} reps each` : '', sec: null });
          if (r < n) out.push({ k: 'rest', step: i, label: 'Rest', sub: `${label} · round ${r + 1} is next`, sec: rest }); else if (!last) out.push({ k: 'rest', step: i, label: 'Rest', sub: `${st[i + 1].label || 'The next set'} is next`, sec: gap });
        }
        return;
      }
      const one = isNum(x.min) ? x.min * 60 : isNum(x.sec) ? x.sec : null, n = isNum(x.reps) && x.reps > 1 ? x.reps : 1, rest = isNum(x.rest_sec) ? x.rest_sec : secOf(x.rest);
      const dist = isNum(x.m) ? `${x.m} m` : isNum(x.km) ? `${x.km} km` : '';
      for (let r = 1; r <= n; r++) {
        out.push({ k: KIND[x.kind] ? x.kind : 'work', step: i, label, sub: n > 1 ? `${r} of ${n}` : '', text: x.text || '', dist, sec: one });
        if (n > 1 && rest && r < n) out.push({ k: 'rest', step: i, label: 'Easy', sub: `${label} ${r + 1} of ${n} is next`, sec: rest });
      }
    });
    // A shortened day: the longest single piece gives up the minutes, warm-up and cool-down stay.
    const tot = out.reduce((a, x) => a + (x.sec || 0), 0), want = isNum(o.min) ? o.min * 60 : null;
    if (want && want < tot) { const big = out.filter(x => x.sec && x.k !== 'rest' && x.k !== 'warmup' && x.k !== 'cooldown').sort((a, b) => b.sec - a.sec)[0]; if (big) big.sec = Math.max(300, big.sec - (tot - want)); }
    return out;
  }

  // ---------- the rules we agreed ----------
  // Everything the app and the coach go by, in one place, with the day each rule started. The numbers come from the rules the app really uses.
  // ok: how many of the coach's own entries follow the rule ({ n, of, bad }), or null when the data cannot show it.
  function rulesList(D, t) {
    const R = ready(D), Z = zonesAt(D, 'run', t), B = zonesAt(D, 'bike', t), rz = D.zones?.run || {}, two = v => Array.isArray(v) && isNum(v[0]) && isNum(v[1]) ? v : null;
    const easy = two(rz.easy_hr_range_bpm) || Z.easy, cap = B.cap, from = shift(t, -14), out = [], ses = arr(D.sessions).filter(s => s.status !== 'skipped' && s.date >= from), mor = arr(D.daily).filter(x => x.date >= from && x.date >= RULES_FROM && x.date <= t);
    const add = (group, k, v, since, ok) => { const g = out.find(x => x.group === group) || (out.push({ group, items: [] }), out[out.length - 1]); g.items.push({ k, v, since: since || null, ok: ok && ok.of ? ok : null }); };
    const test = (L, good, say) => { const bad = L.filter(x => !good(x)); return { n: L.length - bad.length, of: L.length, bad: bad.map(say) }; };
    const hrOf = s => arr(s.workout?.steps).filter(x => x && !['warmup', 'cooldown', 'recovery', 'drills'].includes(x.kind)).map(x => x.hr_bpm ?? s.workout?.targets?.hr_bpm).filter(Array.isArray), calm = sp => ses.filter(s => s.sport === sp && ['easy', 'long'].includes(kindOf(s)) && hrOf(s).length), name = s => `${s.title || s.sport}, ${dShort(s.date)}`;
    const rng = r => `${r[0]}–${r[1]}`;

    if (Z.hr) {
      const zs = ['z1', 'z2', 'z3', 'z4', 'z5'].filter(k => Array.isArray(Z.hr[k])), same = !Z.test || (rz.lthr_bpm === Z.lthr && zs.every(k => rz.hr_zones_bpm?.[k]?.[0] === Z.hr[k][0]));
      add('Heart rate and power', 'Run zones', `${isNum(Z.lthr) ? `Threshold ${Z.lthr} bpm. ` : ''}${zs.map(k => `${k.toUpperCase()} ${!Z.hr[k][0] ? `up to ${Z.hr[k][1]}` : Z.hr[k][1] == null || k === 'z5' ? `${Z.hr[k][0]}+` : rng(Z.hr[k])}`).join(' · ')}. They count for older runs too.`, Z.test?.date, Z.test ? { n: same ? 1 : 0, of: 1, bad: same ? [] : ['The coach’s table differs from the test'] } : null);
    }
    if (easy) add('Heart rate and power', 'Easy and long runs', `${rng(easy)} bpm. Walk above ${easy[1]}.`, Z.test?.date, test(calm('run').filter(s => !Z.test || s.date > Z.test.date), s => hrOf(s).every(([lo, hi]) => isNum(hi) && hi <= easy[1] + 1 && (!isNum(lo) || lo >= easy[0] - 1)), s => `${name(s)}: ${hrOf(s).map(h => `${h[0] ?? 0}–${h[1] ?? ''}`).join(', ')}`));
    if (isNum(cap)) add('Heart rate and power', 'Easy and long rides', `Heart rate up to ${cap} bpm, up to ${cap - 5} on a yellow morning.${B.z2w ? ` About ${rng(B.z2w)} W.` : ''}`, null, test(calm('bike'), s => hrOf(s).every(h => isNum(h[1]) && h[1] <= cap), s => `${name(s)}: up to ${hrOf(s).map(h => h[1]).join(', ')}`));
    if (isNum(B.ftp)) add('Heart rate and power', 'Bike power', `FTP ${B.ftp} W sets the power zones.`, B.test?.date);

    const m = 'Morning colour';
    add(m, 'Green, yellow, red', 'Red: two severe signs, or one severe and one warning. Yellow: one severe, two warnings, or an HRV warning. Green: the rest. The coach may be stricter for pain or illness, never milder.', RULES_FROM, test(mor.filter(x => (x.flag_said ?? x.readiness_flag) in FLAG_N), x => !x.flag_said, x => `${dShort(x.date)}: the coach wrote ${x.flag_said}, the rules say ${x.readiness_flag}`));
    add(m, 'Score', 'Green 75–100, yellow 50–74, red 0–49.', RULES_FROM, test(mor.filter(x => isNum(x.readiness_score) && x.readiness_flag in FLAG_N && !x.flag_said), x => x.readiness_flag === (x.readiness_score >= 75 ? 'green' : x.readiness_score >= 50 ? 'yellow' : 'red'), x => `${dShort(x.date)}: ${x.readiness_flag} with ${x.readiness_score}`));
    add(m, 'Sleep', `Warning: score under ${R.sleep_score[1]}, or under ${R.sleep_h[1]} h. Severe: score under ${R.sleep_score[0]}, or under ${R.sleep_h[0]} h. Under ${R.sleep_h[0]} h is always red.`, RULES_FROM);
    add(m, 'Resting heart rate', `Warning: ${R.rhr_yellow}–${R.rhr_red - 1}, or ${R.rhr_above_14d} or more above the 14-day average. Severe: ${R.rhr_red} or more.${isNum(R.rhr_two_days) ? ` ${R.rhr_two_days} or more two mornings in a row: at least yellow.` : ''}`, '2026-12-29');
    add(m, 'HRV', `Unbalanced is a warning only when the night was under your range too (about ${R.hrv_base_low} ms), or when the 7-day average fell ${R.hrv_falls} mornings in a row. Low or poor is severe.`, '2026-12-31');
    add(m, 'Bedtime', `Warning from ${R.bedtime_after}.`, RULES_FROM);

    add('What a colour changes', 'Yellow', 'Long sessions get 20% shorter. Hard sessions move to the next green day. Easy sessions stay easy, strength stays light.');
    add('What a colour changes', 'Red', 'Nothing hard. Up to 40 min easy, or rest. A long session drops to about half, 45 min at most.');
    add('What a colour changes', 'Tests', 'Only on a green morning.');
    add('What a colour changes', 'Your choice', 'The food target, the week and the next week count the session as the advice leaves it, or as you choose on Today. Resting instead of a long or hard session on a yellow or red morning counts as tired, unless you give another reason.', '2027-01-02');
    add('What a colour changes', 'Nothing logged', 'From 21:00, once the watch has synced in the evening without the session, the day counts without it, until you say it is still to come.', '2027-01-02');

    const swimMin = s => { let sec = 0; for (const x of arr(s.workout?.steps)) { const n = isNum(x.reps) && x.reps > 1 ? x.reps : 1, p = paceMid(x.pace || (['warmup', 'cooldown', 'recovery'].includes(x.kind) ? null : s.workout?.targets?.pace)), one = isNum(x.min) ? x.min * 60 : isNum(x.sec) ? x.sec : isNum(x.m) && p ? x.m / 100 * p : null; if (one == null) return null; sec += one * n + (secOf(x.rest_sec) ?? secOf(x.rest) ?? 0) * (n - 1); } return sec ? sec / 60 : null; };
    add('Moving up', 'What counts', 'Swim, bike and run only. Strength and extras stay out.');
    add('Moving up', 'Each sport on its own', `A sport goes up after ${WEEK.hold}% or more of its planned time, with its long session done and a steady heart rate in it (drift under ${DRIFT.good}%). If not, only that sport repeats the step it missed.`, '2027-01-01');
    add('Moving up', 'When everything waits', `${WEEK.offDays} or more yellow or red mornings in the week, a session skipped for illness or pain, or a long or hard one skipped because you were tired. No bike or no time holds only its own sport.`, '2027-01-01');
    add('Moving up', 'A week without a bike or a pool', 'Its sessions are left out and nothing replaces them. If the hard session was the ride, the run takes it. A test waits for the next week. After that the sport repeats the step it missed.', '2027-01-01');
    add('Moving up', 'Long run', `Up to ${WEEK.long}% longer than your longest run of the last 30 days.`, '2027-01-01', test(ses.filter(s => s.sport === 'run' && s.status === 'planned' && s.date >= t && !isTest(s) && isNum(s.planned_min)), s => !longJump(D, s), s => `${name(s)}: ${longJump(D, s).over}% longer than ${longJump(D, s).min} min`));
    add('Time and distance', 'Planned swim time', 'The sum of the sets at their target pace, with the rests.', '2026-12-29', test(ses.filter(s => s.sport === 'swim' && s.date >= '2026-12-29' && isNum(s.planned_min) && swimMin(s) != null), s => Math.abs(swimMin(s) - s.planned_min) <= 2, s => `${name(s)}: ${s.planned_min} min, the sets come to ${Math.round(swimMin(s))}`));
    add('Time and distance', 'Pace and distance of a run', 'The app works them out from your zones. The coach only sets the heart rate or the pace.', '2026-12-31', test(ses.filter(s => s.sport === 'run' && s.status === 'planned' && kindOf(s) !== 'test' && !trail(s)), s => !!runByHr(D, s), s => `${name(s)}: a set has no heart rate or pace`));
    const n = arr(D.daily).filter(x => x.date <= t && isNum(x.nutrition?.targets?.kcal_in)).pop()?.nutrition.targets;
    if (n) add('Food', 'Daily target', `Eat what you are expected to burn that day.${isNum(n.protein_g) ? ` Protein ${n.protein_g} g` : ''}${isNum(n.fat_g) ? `, fat ${n.fat_g} g, carbs fill the rest` : ''}.`, null, isNum(n.kcal_out_expected) ? { n: Math.abs(n.kcal_in - n.kcal_out_expected) <= 50 ? 1 : 0, of: 1, bad: Math.abs(n.kcal_in - n.kcal_out_expected) <= 50 ? [] : [`Today’s target is ${n.kcal_in}, the expected burn ${n.kcal_out_expected}`] } : null);
    add('Who decides', 'A number you force', 'When you ask for it, the coach writes force on that row, with the reason in why. It goes before Garmin and before the app, also for what was measured, and the app shows what it replaced.', '2027-01-01');
    add('Calendar', 'What blocks a session', 'Only events with a 30-minute reminder. The rest are for information.', '2026-12-05');
    add('Calendar', 'Colours', 'Yellow planned, green done, grey missed.', '2026-12-10');
    return out;
  }

  // ---------- messages to the coach ----------
  // Plain English lines built from a few taps, so the coach gets everything it needs in one short message.
  const dLong = s => dayText(s, { weekday: 'short', day: 'numeric', month: 'short' });
  function tellText(kind, f, s) {
    const P = [], end = [], note = String(f.note || '').trim();
    const pain = arr(f.pain).length ? `Pain: ${arr(f.pain).join(', ').toLowerCase()}${f.painLevel ? ` (${f.painLevel.toLowerCase()})` : ''}.` : f.noPain ? 'No pain.' : '';
    if (kind === 'morning') {
      P.push('Good morning.'); if (f.energy) P.push(`Energy ${f.energy}/5.`); if (f.sick) P.push(f.sick === 'No' ? 'Not sick.' : `Sick: ${f.sick.toLowerCase()}.`); if (pain) P.push(pain);
      end.push('Please do my morning check-in from Garmin and say if today\'s session changes.');
    } else if (kind === 'session' && s) {
      const what = `${s.title || s.sport} (${dLong(s.date)}${s.start ? ' ' + s.start : ''})`;
      if (f.done === 'Skipped') { P.push(`I skipped ${what}${f.why ? `. Reason: ${String(f.why).toLowerCase()}` : ''}.`); if (pain) P.push(pain); end.push('Please update the Sheet and adjust the rest of the week if needed.'); }
      else { P.push(`I finished ${what}${f.done === 'Part of it' ? ', but only part of it' : ''}.`); if (isNum(f.rpe)) P.push(`Effort ${f.rpe}/10.`); if (f.feel) P.push(`Felt ${f.feel.toLowerCase()}.`); if (pain) P.push(pain); end.push('Please read it from Garmin, write the review and update the Sheet.'); }
      if (s.draft) end.push(`The Sheet has no row for it yet. It comes from the app's draft of the week${isNum(s.planned_min) ? ` (planned ${s.planned_min} min)` : ''}, so please add one.`);
    } else if (kind === 'move' && s) { P.push(`Not a green morning today, so I am not doing ${s.title || s.sport} (${dLong(s.date)}${s.start ? ' ' + s.start : ''}).`); end.push(f.to ? `Please move it to ${dLong(f.to)}, by our rules, and update the Sheet, the calendar and Garmin.` : kindOf(s) === 'test' ? 'No other day this week fits our rules. Please move it to next week, for a green morning.' : 'No other day this week fits our rules. Please mark it skipped, with no make-up.');
    } else if (kind === 'race') { P.push(`My race: ${f.race || '…'}${f.date ? `, on ${f.date}` : ''}.`); end.push('Please set plan.race (name and date) in the Sheet and tell me what it changes in the plan.'); }
    else if (kind === 'food') { P.push(f.date ? `Food log for ${dLong(f.date)} (${f.date}):` : `Food log${f.time ? `, ${f.time}` : ''}:`); arr(f.items).forEach(x => P.push(`- ${x}`));
      end.push(f.date ? 'Please add it to that day\'s nutrition, not to today, with the values of each food, and update that day\'s balance.' : 'Please add it to today\'s nutrition, with the values of each food.'); }
    else if (kind === 'eat') P.push(f.date ? `Food log for ${dLong(f.date)} (${f.date}), not for today:\n- ` : `Food log${f.time ? `, ${f.time}` : ''}:\n- `);
    // A day that is over gets Garmin's final total.
    else if (kind === 'burn' && f.date) { P.push(`Calories burned on ${dLong(f.date)} (${f.date})?`); end.push('Please read the final total for that day from Garmin, tell me the number, and save it in that day\'s nutrition: kcal_out, kcal_active and kcal_bmr. If food was logged, update balance_kcal and status too. Keep the rest as it is.'); }
    // The day is still open, so the number goes in its own field: kcal_out would close the day and show a wrong balance.
    else if (kind === 'burn') { P.push(`Calories burned so far today${f.time ? ` (${f.time})` : ''}?`); end.push('Please read the total from Garmin (active + resting), tell me the number, and save it in today\'s nutrition as kcal_out_now, with the time in kcal_out_now_at (HH:MM). Until the day is over kcal_out, balance_kcal and status stay null. Keep the rest as it is.'); }
    else if (kind === 'fix') { P.push('Please fix these in the Sheet:'); arr(f.items).forEach(x => P.push(`- ${x}`)); }
    else if (kind === 'rules') { P.push('These are the rules we agreed. Please compare them with the rules you have saved:'); arr(f.items).forEach(x => P.push(`- ${x}`)); end.push('Tell me what is different before you change anything.'); }
    else if (kind === 'foods') { P.push(`Please break down these meals by food (${dLong(f.date)}):`); arr(f.items).forEach(x => P.push(`- ${x}`)); end.push('Save a foods list on each meal in the Sheet: food, amount, kcal, protein_g, carbs_g, fat_g, and the vitamins and minerals it is a good source of. Keep the rest of the day as it is.'); }
    const sep = kind === 'food' || kind === 'foods' || kind === 'fix' || kind === 'rules' ? '\n' : ' ';
    return [...P, ...(note ? [kind === 'food' ? `- ${note}` : `Note: ${note}${/[.!?]$/.test(note) ? '' : '.'}`] : []), ...end].join(sep);
  }

  return {
    isNum, arr, pd, ymd, addD, shift, dayText, avg, median, cap1, r1, hm, mss, toMin, toClock, plural,
    QUAL, isQ, isTest, isLong, isKey, isStrength, EXTRA, isExtra, sportOf, kindOf, balState, sesId, sesMin, doneMin, extraMin, planMin, enduranceTarget, isDone,
    weekRange, weekOf, weekOfSes, weekSes, indoorRun, trail, lapSec, lapKm, lapPace, swimNet, paceOf, DRIFT, driftOf,
    testList, friel, coggan, zonesAt, EFF, poolLen, swimEff, bikeEff, runEff, effPoints, oddSwims, effAvg, effTrend, STEADY, atHr, steadyTrend, ready, checks, scalePos, ruleFlag, tidy, DYN, BELT, dynUsual, flagCauses, condFor, capOf, lowHr, adjust, advice, answerOf, nowOf, settle, aheadMin, ifToday, ownChoice, bedMin, bedStats, tonight, SPORT_D, DIAL, CAP, nightOn, gotNight, dayRing,
    WEEK, weekTotals, extrasOf, extrasSaid, weekCall, weekCheck, lostSay, longJump, effortSplit, similar, longestBefore, hrPace, paceAt, expectedKm, bestPower, records, fuel, MACROS, leftToEat, foodPlan, foodFollow, clean, guard, dateOf, tidySession, lapName, MICROS, wrote, unwritten, own, hasMorning, readTopics, readShown, pickRead,
    insights, DAYS, ASK, patterns, wrongPace, owed, dataCheck, selfFixed, secOf, segments, rulesList, tellText
  };
})();
