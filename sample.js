// Sample coach_data.json generator. Used only when the data store is empty or
// unreachable; the page labels it as sample data. Never written to the store.
window.makeSample = function () {
  let seed = 11;
  const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const pick = a => a[Math.floor(r() * a.length)];
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const add = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const r5 = m => Math.max(5, Math.round(m / 5) * 5);

  const start = new Date(2026, 10, 22);
  const now = new Date(); now.setHours(0, 0, 0, 0);
  const todayS = ymd(now);
  const curWeek = Math.min(52, Math.max(1, Math.floor((now - start) / 864e5 / 7) + 1));

  const P = [['rebase', 'Re-base', 1, 8], ['base', 'Aerobic base', 9, 24], ['build', 'Build', 25, 40], ['ims', 'Ironman-specific', 41, 52]];
  const phases = P.map(([id, name, a, b]) => ({ id, name, week_from: a, week_to: b, start: ymd(add(start, (a - 1) * 7)), end: ymd(add(start, b * 7 - 1)) }));
  const phaseOf = w => P.find(p => w >= p[2] && w <= p[3])[0];
  const mix = { swim: .2, bike: .42, run: .26, strength: .06, rings: .03, mobility: .03 };

  const weeks = [];
  for (let w = 1; w <= 52; w++) {
    const p = P.find(p => w >= p[2] && w <= p[3]);
    const f = (w - p[2]) / Math.max(1, p[3] - p[2]);
    const base = { rebase: [6, 8], base: [8, 11.5], build: [11, 15], ims: [14, 17] }[p[0]];
    let h = base[0] + (base[1] - base[0]) * f;
    const rec = w % 4 === 0 && w < 50;
    if (rec) h *= .65;
    if (w === 51) h = 10; if (w === 52) h = 6;
    h = Math.round(h * 2) / 2;
    const slot = {}; for (const k in mix) slot[k] = r5(h * 60 * mix[k]);
    weeks.push({ week: w, start: ymd(add(start, (w - 1) * 7)), end: ymd(add(start, w * 7 - 1)), phase: p[0], recovery_week: rec, target_hours: h, slot_minutes: slot });
  }

  const T = [
    [0, '06:00', 'swim', .10, 'Aerobic swim', 'Warm-up 300 easy. Drills 6×50 (catch-up, fingertip drag), 15s rest. Main 6×200 @ aerobic pace, 20s rest. Cool-down 200 easy.'],
    [0, '18:30', 'strength', .05, 'Strength A', 'Goblet squat 3×10, Romanian deadlift 3×8, split squat 2×10/side, plank 3×45s. Controlled tempo, 2 reps in reserve.'],
    [1, '06:00', 'run', .08, 'Easy run Z2', 'Conversational pace, HR under the Z2 cap the whole run. Finish with 4×20s relaxed strides.'],
    [1, '20:30', 'mobility', .02, 'Mobility', 'Hips, ankles and thoracic spine. 90/90 switches, couch stretch, calf raises, open books.'],
    [2, '06:00', 'bike', .13, 'Bike threshold intervals', 'Warm-up 15 min building to Z2. 4×8 min @ 90–95% FTP, 4 min easy between. Cool-down 10 min. Cadence 85–95.'],
    [3, '06:00', 'swim', .10, 'CSS swim', 'Warm-up 400 mixed. Main 10×100 @ CSS pace, 15s rest. Cool-down 200 easy backstroke.'],
    [3, '19:00', 'rings', .03, 'Rings session', 'Support holds 4×20s, ring rows 3×10, dips 3×6, false-grip hangs 3×15s.'],
    [4, '06:00', 'run', .09, 'Tempo run', 'Warm-up 15 min easy. 3×10 min @ tempo (just below LTHR), 3 min jog between. Cool-down 10 min.'],
    [5, '07:00', 'bike', .29, 'Long ride Z2', 'Steady endurance ride, power in Z2 and HR under the cap. Fuel every 20 min, 60–80 g carbs per hour.'],
    [6, '07:00', 'run', .13, 'Long run Z2', 'Easy long run on soft surface where possible. Keep HR under the Z2 cap, walk the hills if needed.'],
    [6, '17:00', 'mobility', .01, 'Mobility', 'Easy flexibility flow, 15 min.']
  ];
  const sessions = [];
  for (let w = 1; w <= Math.min(52, curWeek + 1); w++) {
    const wk = weeks[w - 1];
    for (const [d, st, sport, frac, title, desc] of T) {
      const date = ymd(add(start, (w - 1) * 7 + d));
      let pm = r5(wk.target_hours * 60 * frac);
      let t = title;
      if (wk.recovery_week && /intervals|Tempo|CSS/.test(t)) t = t.replace(/threshold intervals|Tempo run|CSS swim/, m => m.startsWith('CSS') ? 'Easy technique swim' : m.startsWith('Tempo') ? 'Easy run Z2' : 'easy spin');
      if (w === 3 && sport === 'bike' && d === 2) { t = 'FTP test (20 min)'; }
      const [hh, mm] = st.split(':').map(Number);
      const endM = hh * 60 + mm + pm;
      const end = `${String(Math.floor(endM / 60) % 24).padStart(2, '0')}:${String(endM % 60).padStart(2, '0')}`;
      const s = { date, start: st, end, sport, title: t, description: t.startsWith('FTP') ? 'Warm-up 20 min incl. 3×1 min fast. 5 min all-out effort, 10 min easy. 20 min max sustainable effort, even pacing. Cool-down 15 min.' : desc, planned_min: pm, status: 'planned', actual: null };
      if (date < todayS) {
        const x = r();
        if (x < .07) s.status = 'skipped';
        else if (x < .09) s.status = 'moved';
        else {
          s.status = 'done';
          const min = Math.round(pm * (.9 + r() * .18));
          const km = sport === 'run' ? +(min / 5.9).toFixed(1) : sport === 'bike' ? +(min * .47).toFixed(1) : sport === 'swim' ? +(min / 28).toFixed(2) : null;
          s.actual = { min, km, avg_hr: sport === 'mobility' ? null : Math.round(118 + r() * 30), load: Math.round(min * (sport === 'bike' || sport === 'run' ? 1.1 : .6) * (.8 + r() * .5)), avg_power: sport === 'bike' ? Math.round(150 + r() * 40) : null };
          // Garmin-style temperature on outdoor sessions, a few hot days with the HR rise heat brings (deterministic, no r()).
          if (sport === 'run' || sport === 'bike') {
            const di = Math.round((add(start, (w - 1) * 7 + d) - start) / 864e5), tc = Math.round(19 + 5 * Math.sin(di * .9) + (di % 4 === 1 ? 9 : 0)), hu = 50 + (di * 7) % 35;
            const fl = tc + (tc >= 24 ? Math.round((hu - 40) / 8) : 0);
            Object.assign(s.actual, { temp_c: tc, humidity_pct: hu, feels_like_c: fl });
            if (fl >= 27 && s.actual.avg_hr) s.actual.avg_hr += Math.round((fl - 22) * 1.3);
          }
        }
      }
      sessions.push(s);
    }
  }

  // Extras, on their own: time, load and calories, never part of the week's hours.
  for (const [back, st, end, sport, title, min, km, hr, load, cal] of [[3, '16:00', '17:30', 'climb', 'Bouldering', 90, null, 112, null, 520], [4, '08:00', '11:20', 'hike', 'Hike in the hills', 200, 12.4, 108, 95, 1180], [11, '08:30', '10:30', 'hike', 'Morning hike', 120, 7.8, 104, 52, 690]]) {
    const date = ymd(add(now, -back)); if (date >= ymd(start)) sessions.push({ date, start: st, end, sport, title, description: '', planned_min: null, status: 'done', actual: { min, km, avg_hr: hr, load, calories: cal } });
  }

  const daily = [];
  let hrvHist = [];
  let i = 0;
  for (let d = new Date(start); d <= now; d = add(d, 1), i++) {
    const hrv = r() < .05 ? null : Math.round(58 + i * .12 + (r() - .5) * 14);
    if (hrv != null) hrvHist.push(hrv); hrvHist = hrvHist.slice(-7);
    const sleepMissing = r() < .04;
    const sh = sleepMissing ? null : +(6.3 + r() * 1.9).toFixed(1);
    const bedM = 22 * 60 + Math.round(r() * 70) - 20;
    const isToday = ymd(d) === todayS;
    const rd = isToday ? 78 : Math.round(42 + r() * 48);
    const flag = rd >= 65 ? 'green' : rd >= 45 ? 'yellow' : 'red';
    daily.push({
      date: ymd(d),
      sleep_score: sh == null ? null : Math.round(55 + (sh - 6) * 15 + r() * 8),
      sleep_hours: sh,
      bedtime: sh == null ? null : `${String(Math.floor(bedM / 60) % 24).padStart(2, '0')}:${String(bedM % 60).padStart(2, '0')}`,
      wake_time: sh == null ? null : `05:${String(10 + Math.round(r() * 40)).padStart(2, '0')}`,
      rhr_bpm: r() < .03 ? null : Math.round(51 - i * .06 + (r() - .5) * 4),
      hrv_overnight_ms: hrv,
      hrv_7d_ms: hrvHist.length ? Math.round(hrvHist.reduce((a, b) => a + b, 0) / hrvHist.length) : null,
      hrv_status: hrv == null ? null : pick(['BALANCED', 'BALANCED', 'BALANCED', 'UNBALANCED']),
      training_readiness: rd,
      body_battery_charged: Math.round(45 + r() * 45),
      acute_load: Math.round(260 + i * 4 + (r() - .5) * 60),
      training_status: pick(['PRODUCTIVE', 'MAINTAINING', 'PRODUCTIVE', 'RECOVERY']),
      readiness_flag: flag,
      note: isToday ? 'HRV back above your 7-day average and RHR at baseline. Green light: run today as planned, keep the Z2 cap honest.' : (r() < .15 ? pick(['Short sleep, keep today easy.', 'Legs heavy after the long ride, swap strides for easy jog.', 'Good recovery, session as planned.']) : null)
    });
  }
  const last7 = daily.slice(-7).map(x => x.sleep_hours).filter(x => x != null);

  return {
    updated: new Date().toISOString(),
    plan: { name: 'Road to Ironman', start_date: '2026-11-22', horizon_end: '2027-11-20', race: { name: 'Ironman', date: '2027-11-14' } },
    current: { week: curWeek, week_start: weeks[curWeek - 1].start, phase: weeks[curWeek - 1].phase, recovery_week: weeks[curWeek - 1].recovery_week },
    phases, weeks, sessions, daily,
    zones: {
      run: { lthr_bpm: 172, z2_hr_bpm: [138, 152], easy_pace: '5:50/km', threshold_pace: '4:40/km' },
      bike: { ftp_w: 235, z2_w: [130, 175], z2_hr_cap_bpm: 145 },
      swim: { css_s_per_100: 112 }
    },
    tests: [
      { test: 'CSS', week: 2, done: '2026-12-02', result: '1:52/100m (400 in 7:22, 200 in 3:30)' },
      { test: 'FTP', week: 1, done: '2026-11-26', result: '235 W (20 min at 247 W)' },
      { test: 'LTHR', week: 4, done: null, result: null },
      { test: 'CSS', week: 12, done: null, result: null },
      { test: 'FTP', week: 13, done: null, result: null },
      { test: 'LTHR', week: 14, done: null, result: null }
    ],
    baselines: { rhr_28d: 49, hrv_baseline: 62, sleep_hours_7d: last7.length ? +(last7.reduce((a, b) => a + b, 0) / last7.length).toFixed(1) : null },
    coach_log: [
      { date: '2026-11-22', change: 'Plan created: 52 weeks, four phases. Re-base first to rebuild consistency before adding intensity.' },
      { date: '2026-11-28', change: 'Moved Friday long ride to Saturday: work travel on Friday.' },
      { date: '2026-12-02', change: 'CSS test done: 1:52/100m. Swim zones updated from the new CSS.' },
      { date: '2026-12-05', change: 'Week 3 bike intervals replaced with FTP test to set bike zones before aerobic base.' }
    ]
  };
};
