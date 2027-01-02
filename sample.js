// Sample data, all of it made up: a season in its tenth week, planned by the app's own engine (plan.js) and then "trained" with small differences.
// Shown when there is no data yet, always labelled as sample data, never written anywhere. The tests in test/ run on it too.
window.makeSample = function (day) {
  const { ymd, pd, shift, hm } = Coach, t = day || ymd(new Date()), NOW = 10;
  let seed = 11; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647, near = (v, d) => v + (r() * 2 - 1) * d, pick = a => a[Math.floor(r() * a.length)], r5 = v => Math.round(v / 5) * 5, one = v => Math.round(v * 10) / 10;
  const start = shift(t, -pd(t).getDay() - (NOW - 1) * 7), day0 = n => shift(start, (n - 1) * 7);

  // ---------- the season: 52 weeks, every fourth one lighter ----------
  const P = [['re-base', 'Re-base', 1, 8], ['aerobic-base', 'Aerobic base', 9, 20], ['build', 'Build', 21, 32], ['ironman-specific', 'Ironman-specific', 33, 48], ['absorb', 'Absorb', 49, 52]];
  const phases = P.map(([id, name, a, b]) => ({ id, name, week_from: a, week_to: b, start: day0(a), end: shift(day0(b), 6) }));
  const weeks = []; for (let n = 1; n <= 52; n++) {
    const rec = n % 4 === 0, late = n > 48, k = late ? Math.max(0, 1 - (n - 48) * .22) : Math.min(1, (n - 1) / 42), cut = rec ? .7 : 1, grow = (a, b) => r5((a + (b - a) * k) * cut);
    const slot = { long_run: grow(50, 150), midweek_run: grow(40, 65), midweek_ride: grow(45, 70), long_ride: grow(60, 270), swim1: grow(35, 75), swim2: grow(35, 75), strength_each: rec ? 25 : 30, ...(n > 20 && !rec && !late ? { brick_run: n > 32 ? 40 : 30 } : {}) };
    weeks.push({ week: n, start: day0(n), end: shift(day0(n), 6), phase: P.find(p => n >= p[2] && n <= p[3])[0], recovery_week: rec, target_hours: one(Object.entries(slot).reduce((x, [key, v]) => x + (key === 'strength_each' ? v * 2 : v), 0) / 60), slot_minutes: slot });
  }
  const did = (n, d) => shift(day0(n), d), D = {
    updated: `${t}T07:30:00+02:00`, plan: { name: 'Road to Ironman', start_date: start, horizon_end: shift(day0(52), 6), race: null },
    current: { week: NOW, week_start: day0(NOW), phase: 'aerobic-base', recovery_week: false }, phases, weeks, sessions: [], daily: [],
    zones: {
      run: { lthr_bpm: 172, hr_max_bpm: 186, easy_hr_range_bpm: [142, 152], hr_zones_bpm: { z1: [0, 141], z2: [142, 153], z3: [154, 162], z4: [163, 171], z5: [172, null] }, pace_zones: { z1: 'slower than 6:20 /km', z2: '5:45-6:20 /km', z3: '5:20-5:40 /km', z4: '5:00-5:15 /km', z5: '4:30-4:55 /km' } },
      bike: { ftp_w: 200, z2_w: [110, 150], z2_hr_cap_bpm: 140, hr_zones_bpm: { z1: [95, 117], z2: [118, 140], z3: [141, 154], z4: [155, 168], z5: [169, 184] }, power_zones_w: { z1: [0, 109], z2: [110, 150], z3: [151, 180], z4: [181, 210], z5: [211, 240] } },
      swim: { css_s_per_100: 120 }
    },
    tests: [{ test: 'CSS', week: 2, done: did(2, 2), result: '2:04/100 m (400 m 8:12, 200 m 4:02)' }, { test: 'FTP', week: 3, done: did(3, 3), result: '190 W (95% of the 20-min average)' }, { test: 'LTHR', week: 4, done: did(4, 1), result: '172 bpm (last 20 min of a 30-min time trial)' },
      { test: 'CSS', week: 8, done: did(8, 0), result: '2:00/100 m (400 m 7:56, 200 m 3:56)' }, { test: 'FTP', week: 8, done: did(8, 3), result: '200 W (95% of the 20-min average)' },
      ...[20, 32, 44, 52].flatMap(week => ['CSS', 'FTP', 'LTHR'].map(test => ({ test, week, done: null, result: null })))],
    baselines: { rhr_28d: 52, hrv_baseline: 58, sleep_hours_7d: 7.4 }, coach_log: []
  };

  // ---------- training: each week is planned from the weeks before it, then done ----------
  const mid = x => Array.isArray(x) && x[0] != null ? (x[0] + x[1]) / 2 : null, FIT = n => 1 - n * .004; // a little faster for the same heart rate every week
  const lap = (s, x, n) => {
    const hr = mid(x.hr_bpm) ?? (s.sport === 'bike' ? 128 : s.sport === 'swim' ? 132 : 138), sec0 = (x.min || 0) * 60;
    if (s.sport === 'swim') { if (!x.m) return { sec: sec0, m: 0, kind: 'rest' }; const pace = (x.kind === 'work' ? 126 : 136) * FIT(n) + near(0, 2); return { sec: Math.round(x.m / 100 * pace), m: x.m, avg_hr: Math.round(near(x.kind === 'work' ? 138 : 122, 4)), strokes: Math.round(x.m / 50 * near(22, 1)) }; }
    const sec = Math.round(sec0 * near(1, .02)), h = Math.round(near(x.kind === 'recovery' ? hr - 8 : hr, 2));
    return s.sport === 'run' ? { sec, km: Math.round(sec / ((690 - 2.3 * h) * FIT(n)) * 100) / 100, avg_hr: h, max_hr: h + 6, cadence: Math.round(near(166, 2)) } : { sec, km: one(sec / 3600 * near(28, 1)), avg_hr: h, avg_power: Math.round(near(x.power_w ? mid(x.power_w) : 132, 5)), cadence: Math.round(near(88, 3)) };
  };
  const train = (s, n) => {
    const st = s.workout?.steps || []; if (s.sport === 'rings') return { rpe: 6, min: s.planned_min, avg_hr: Math.round(near(112, 6)), load: 22, calories: s.planned_min * 6 };
    let L = st.map((x, i) => ({ step: i + 1, label: x.label, ...lap(s, x, n) }));
    // One long step is recorded kilometre by kilometre, or in quarters of an hour on the bike.
    if (st.length === 1) { const all = L[0], k = s.sport === 'run' ? Math.max(1, Math.floor(all.km)) : Math.max(1, Math.round(all.sec / 900)); L = Array.from({ length: k }, (_, i) => ({ ...all, step: 1, label: s.sport === 'run' ? `km ${i + 1}` : `part ${i + 1}`, sec: Math.round(all.sec / k * near(1, .02)), km: s.sport === 'run' ? 1 : one(all.km / k), avg_hr: all.avg_hr - 4 + Math.round(i / k * 5) })); }
    const sum = f => L.reduce((x, l) => x + (f(l) || 0), 0), sec = sum(l => l.sec), by = f => { const W = L.filter(l => f(l) != null && l.sec); return W.length ? Math.round(W.reduce((x, l) => x + f(l) * l.sec, 0) / W.reduce((x, l) => x + l.sec, 0)) : null; }, hr = by(l => l.avg_hr), min = one(sec / 60);
    return { rpe: s.type === 'long_ride' || s.type === 'long_run' ? 5 : /quality/.test(s.type) ? 7 : 4, ...(s.sport === 'run' ? Object.fromEntries(Coach.DYN.map(k => [k, null])) : {}), sec, min, km: Math.round((s.sport === 'swim' ? sum(l => l.m) / 1000 : sum(l => l.km)) * 100) / 100, avg_hr: hr, max_hr: hr ? hr + 14 : null, load: Math.round(min * { run: 1.9, bike: .9, swim: .6 }[s.sport]), calories: Math.round(min * { run: 11.5, bike: 8, swim: 8.5 }[s.sport]), ...(s.sport === 'bike' ? { avg_power: by(l => l.avg_power), avg_cadence: by(l => l.cadence) } : s.sport === 'run' ? { avg_cadence: by(l => l.cadence) } : { strokes_total: sum(l => l.strokes) }), laps: L };
  };
  const say = (headline, summary, good, next) => ({ headline, summary, went_well: [good], next_time: [next] }), REVIEW = {
    run: say('Steady and under control', 'Heart rate stayed where it should and the pace came by itself.', 'Even effort from start to finish', 'Start the first kilometre a little slower'), bike: say('Good endurance work', 'The watts followed the heart rate, with no push on the hills.', 'Smooth cadence', 'Eat before you feel hungry'),
    swim: say('Even sets', 'The last set was as fast as the first one.', 'Long strokes', 'Keep the rests short'), rings: say('Solid strength session', 'Controlled reps with something left at the end.', 'Good form', 'Add a little weight to the squat')
  };
  for (let n = 1; n <= NOW; n++) for (const x of Plan.draft(D, n, shift(day0(n), -1), {})?.sessions || []) {
    const { draft, slot, change, ...s } = x; s.status = 'planned';
    if (s.date < t) { if (r() < .06 && s.sport !== 'rings') { s.status = 'skipped'; s.note = pick(['No time', 'Long day at work', 'Rain']); } else { s.status = 'done'; s.actual = train(s, n); if (n > NOW - 5) s.review = REVIEW[s.sport]; if (s.start) s.end = clock(s.start, s.actual.min); } }
    D.sessions.push(s);
  }
  function clock(at, min) { const m = +at.slice(0, 2) * 60 + +at.slice(3) + Math.round(min); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }
  // Extras, on their own: time, load and calories, never part of the week's hours.
  for (const [back, at, sport, title, min, km, hr, load, kcal] of [[3, '16:00', 'climb', 'Bouldering', 90, null, 112, null, 520], [11, '08:30', 'hike', 'Morning hike', 120, 7.8, 104, 52, 690], [25, '08:00', 'hike', 'Hike in the hills', 200, 12.4, 108, 95, 1180]]) D.sessions.push({ date: shift(t, -back), start: at, end: clock(at, min), sport, title, planned_min: null, status: 'done', actual: { min, km, avg_hr: hr, load, calories: kcal } });

  // ---------- mornings and food ----------
  const FOOD = [['07:40', 'Breakfast', 'Oats, yogurt and berries', 520, 32, 74, 11], ['12:45', 'Lunch', 'Chicken, rice and salad', 760, 52, 88, 20], ['16:10', 'Snack', 'Banana and a handful of nuts', 290, 7, 34, 15], ['20:00', 'Dinner', 'Salmon, potatoes and vegetables', 830, 50, 76, 34]];
  const hist = []; for (let d = start; d <= t; d = shift(d, 1)) {
    const i = hist.length, rough = i % 9 === 5, hrv = Math.round(near(rough ? 47 : 57 + i * .06, 4)), asleep = near(rough ? 6.3 : 7.6, .4); hist.push(hrv); const last = hist.slice(-7), week = Math.round(last.reduce((x, v) => x + v, 0) / last.length), bed = 23 * 60 + Math.round(near(rough ? 45 : 10, 45)), slept = one(asleep - (bed - 1390) / 60 * .35); // a later night is a shorter one
    const row = { date: d, sleep_score: Math.round(near(rough ? 63 : 82, 5)), sleep_hours: slept, bedtime: clock('00:00', bed), wake_time: clock('00:00', bed + slept * 60 + 12), rhr_bpm: Math.round(near(rough ? 54 : 51, 1)), hrv_overnight_ms: hrv, hrv_7d_ms: week, hrv_status: week < 50 ? 'Unbalanced' : 'Balanced', hrv_base_low: 50, hrv_base_high: 66, body_battery_charged: Math.round(near(rough ? 40 : 62, 8)), acute_load: Math.round(near(250 + i * 2.5, 20)), training_status: pick(['Productive', 'Maintaining']) };
    if (d >= shift(t, -20)) {
      const meals = FOOD.slice(0, d === t ? 2 : 4).map(([time, name, food, kcal, protein_g, carbs_g, fat_g]) => ({ time, name, foods: [{ food, kcal, protein_g, carbs_g, fat_g, iron_mg: 3, calcium_mg: 190, magnesium_mg: 85, potassium_mg: 800, zinc_mg: 3, vitamin_c_mg: 30, fiber_g: 7, sodium_mg: 480 }] }));
      const burn = D.sessions.filter(s => s.date === d).reduce((x, s) => x + (s.actual?.calories || 0), 0), extra = near(150, 250);
      if (d < t && extra > 0) meals.push({ time: '21:30', name: 'Snack', foods: [{ food: 'Toast with honey and milk', kcal: Math.round(extra + burn * .5), protein_g: 12, carbs_g: Math.round((extra + burn * .5) / 6), fat_g: 7 }] });
      row.nutrition = { meals, ...(d < t ? { kcal_out: 2050 + burn, kcal_active: 350 + burn, kcal_bmr: 1700 } : {}) };
    }
    D.daily.push(row);
  }
  D.coach_log = [{ date: start, change: 'Season planned: 52 weeks in five phases. Re-base first, so training is steady before it gets hard.' }, ...Array.from({ length: NOW - 1 }, (_, i) => { const T = Coach.weekTotals(D, i + 1), b = shift(day0(i + 1), 6); return { date: b, change: `Week ${i + 1} closed: ${Math.round(T.done)} of ${Math.round(T.planned)} min (${T.pct}%), ${D.daily.filter(x => x.date >= day0(i + 1) && x.date <= b && x.sleep_score < 70).length} off mornings. Decision: as planned` }; }), { date: shift(t, -2), change: `Long ride and long run this week: ${hm(weeks[NOW - 1].slot_minutes.long_ride)} and ${hm(weeks[NOW - 1].slot_minutes.long_run)}.` }].filter(x => x.date <= t);
  return D;
};
