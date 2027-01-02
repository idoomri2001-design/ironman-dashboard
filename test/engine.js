// The app's reasoning without a browser, on the made-up season of sample.js:  node test/engine.js
// What is held here: every rule of the plan over a whole season, a coach who writes little, late or wrong, and Garmin's own numbers.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), DAY = '2027-03-02'; // a Tuesday; the sample is always in its tenth week
const ctx = { window: {}, console, Intl }; vm.createContext(ctx);
vm.runInContext(['sample.js', 'coach.js', 'plan.js', 'feed.js', 'notes.js'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n') + ';Object.assign(this, { Coach, Plan, Feed, Notes });', ctx);
const { Coach: C, Plan: P, Feed: F } = ctx, { shift, isExtra } = C, plain = x => JSON.parse(JSON.stringify(x));
let good = 0, bad = 0; const t = (what, f) => { try { f(); good++; } catch (e) { bad++; console.log(`FAIL ${what}\n     ${String(e.stack).split('\n').slice(0, 6).join('\n     ')}`); } };

const raw = (day = DAY) => plain(ctx.window.makeSample(day)), sunday = day => shift(day, -C.pd(day).getDay()), SUN = sunday(DAY), D7 = [0, 1, 2, 3, 4, 5, 6].map(i => shift(SUN, i));
const load = (D, day = DAY, o = {}) => { F.read(D, day, o); return D; };
const from = (D, d) => { D.sessions = D.sessions.filter(s => s.date < d); return D; }, draftLine = D => D.sessions.filter(s => s.draft && s.date <= D7[6]).map(s => `${s.date} ${s.start} ${s.type} ${s.planned_min}`).join('\n');
const texts = L => L.map(x => x.text), find = (D, d, sp) => D.sessions.find(s => s.date === d && s.sport === sp);

// ---------- the season ----------
t('the sample is a full season with nothing missing, on every day of the week', () => { for (const d of D7) { const D = load(raw(d), d); assert.deepEqual(texts(C.dataCheck(D, d, 600)), [], d); assert.deepEqual([8, 9, 10].flatMap(n => texts(P.audit(D, n, d))), [], d); assert.equal(D.weeks.length, 52); } });
// Every week is planned from the weeks before it, then done, until the last one. Once with no trouble, once with days that are not free, once with hard sessions that went too hard, once with weeks that have no bike or no pool.
for (const mode of ['clean', 'one day off', 'two days off', 'too hard', 'no bike or no pool']) t(`43 weeks in a row keep every rule: ${mode}`, () => {
  const D = load(raw()); D.sessions = D.sessions.filter(s => !s.draft); let seed = 3; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647, done = s => { s.status = 'done'; s.actual = { min: s.planned_min, km: s.planned_km, avg_hr: s.sport === 'run' ? 148 : 128 }; if (C.kindOf(s) === 'quality') s.review = { verdict: mode === 'too hard' && r() < .4 ? 'harder' : 'on_target' }; };
  D.sessions.filter(s => s.status === 'planned').forEach(done); const wrong = [];
  for (const w of D.weeks.filter(w => w.week > 10)) {
    if (mode === 'no bike or no pool') { const q = r(); D.without = { ...D.without, ...(q < .35 ? { [w.week]: { [q < .2 ? 'bike' : 'swim']: DAY } } : {}) }; P.steps(D, shift(w.start, -1)); }
    const off = Array.from({ length: mode === 'one day off' ? 1 : mode === 'two days off' ? 2 : 0 }, () => shift(w.start, Math.floor(r() * 7))), day = shift(w.start, -1), dr = P.draft(D, w.week, day, { off }), min = dr.sessions.filter(s => s.sport !== 'rings').reduce((x, s) => x + s.planned_min, 0);
    D.sessions.push(...dr.sessions.map(({ draft, ...s }) => s)); D.sessions.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    wrong.push(...texts(P.audit(D, w.week, day)).filter(x => !off.length || !/only|no ride|no run|no swim|no strength|hard session|not planned/.test(x)).map(x => `W${w.week} ${x}`)); // with days missing something has to give, but never a limit
    if (dr.cap && min > dr.cap + 1) wrong.push(`W${w.week}: ${min} min is over the limit of ${dr.cap}`); for (const s of dr.sessions) { if (off.includes(s.date)) wrong.push(`W${w.week}: ${s.title} on a day that is not free`); if (P.away(D, w.week).includes(s.sport)) wrong.push(`W${w.week}: ${s.title} without a ${s.sport}`); }
    D.sessions.filter(s => s.date >= w.start && s.date <= w.end && s.status === 'planned').forEach(done);
  }
  assert.deepEqual(wrong, []);
});

// ---------- a coach who does not write the week ----------
t('a week nobody wrote: the same eight sessions on every day of it, by the rules', () => { const A = draftLine(load(from(raw(D7[6]), SUN), SUN)); assert.equal(A.split('\n').length, 8); for (const d of D7) assert.equal(draftLine(load(from(raw(d), SUN), d)), A, d); const D = load(from(raw(D7[0]), SUN), SUN); D.sessions.forEach(s => delete s.draft); assert.deepEqual(texts(P.audit(D, 10, SUN)), []); });
t('a day taken on Tuesday moves only what is ahead', () => { const off = { [D7[4]]: D7[2] }, was = draftLine(load(from(raw(), SUN))).split('\n'), now = draftLine(load(from(raw(), SUN), DAY, { off })).split('\n'), past = L => L.filter(x => x < D7[2]); assert.deepEqual(past(now), past(was)); assert.ok(!now.some(x => x.startsWith(D7[4]))); assert.equal(draftLine(load(from(raw(D7[5]), SUN), D7[5], { off })), now.join('\n')); });
t('two sessions written: they stay, the rest is filled in. Four are a week. One called off: nothing is added', () => {
  const row = (i, sport, type, m, x = {}) => ({ date: D7[i], start: '18:00', sport, type, planned_min: m, status: 'planned', ...x }), run = (...L) => { const D = from(raw(SUN), SUN); D.sessions.push(...L); return load(D, SUN); };
  const two = run(row(1, 'run', 'easy_run', 45), row(3, 'bike', 'easy_ride', 50)); assert.equal(two.sessions.filter(s => s.draft && s.date <= D7[6]).length, 6); assert.equal(two.sessions.filter(s => s.date === D7[1] && s.sport === 'run' && !s.draft).length, 1);
  assert.equal(draftLine(run(row(0, 'swim', 'swim', 40), row(1, 'run', 'easy_run', 45), row(3, 'bike', 'easy_ride', 50), row(6, 'run', 'long_run', 65))), ''); assert.equal(draftLine(run(row(1, 'run', 'easy_run', 45, { status: 'skipped', note: 'Sick' }))), '');
});
// ---------- a week without a bike or a pool ----------
const NO = (x, day = SUN) => ({ 10: Object.fromEntries(x.map(k => [k, day])) }), sp10 = (D, sp) => D.sessions.filter(s => s.draft && s.sport === sp && s.date >= SUN && s.date <= D7[6]), written = D => { D.sessions.forEach(s => delete s.draft); return D; };
t('no bike: the rides go, nothing comes in their place, and the runs and swims stay as they were', () => {
  const A = load(from(raw(SUN), SUN), SUN), B = load(from(raw(SUN), SUN), SUN, { without: NO(['bike']) }), min = (D, sp) => sp10(D, sp).reduce((a, s) => a + s.planned_min, 0), dr = B.drafts[10];
  assert.ok(min(A, 'bike') > 0); assert.equal(sp10(B, 'bike').length, 0); for (const sp of ['run', 'swim', 'rings']) assert.equal(sp10(B, sp).length, sp10(A, sp).length, sp); assert.ok(min(B, 'run') >= min(A, 'run')); assert.ok(dr.total < A.drafts[10].total);
  const msg = P.draftText(dr, SUN); assert.match(msg, /I have no bike in week 10\. Left out, and nothing replaces them: both rides/); assert.match(msg, /bike repeats \(no bike available\)/); assert.doesNotMatch(msg, /"sport":"bike"/); assert.equal(C.weekCall({ coach_log: [{ date: DAY, change: 'Week 10 closed: 200 of 200 min (100%), 0 off mornings. Decision: as planned, bike repeats (no bike available).' }] }, 10).sports.join(), 'bike');
  assert.deepEqual(texts(P.audit(written(B), 10, SUN)), []);
});
t('no pool: the swims go, both together leave runs and strength, and the rest keeps every rule', () => { for (const no of [['swim'], ['bike', 'swim']]) { const D = load(from(raw(SUN), SUN), SUN, { without: NO(no) }); for (const k of no) assert.equal(sp10(D, k).length, 0); assert.equal(sp10(D, 'run').length, 2); assert.deepEqual(texts(P.audit(written(D), 10, SUN)), []); assert.equal(C.unwritten(D, 10), false); } });
t('the hard session goes to the run when it was the ride’s turn, and a test waits for a week that has the bike', () => {
  for (const w of raw().weeks.filter(w => w.week > 10 && !w.recovery_week)) { const D = load(raw()); if (!P.hardOf(D, w.week).includes('bike')) continue; D.sessions = D.sessions.filter(s => !s.draft); D.without = { [w.week]: { bike: DAY } }; assert.deepEqual(plain(P.hardOf(D, w.week)), ['run']); const d = P.draft(D, w.week, shift(w.start, -1)); assert.ok(d.sessions.some(s => s.sport === 'run' && /quality|test/.test(s.type)), `W${w.week}`); assert.match(d.notes[0], /the run/i); }
  const D0 = load(raw()), x = D0.tests.find(x => !x.done && /FTP/i.test(x.test) && x.week > 10), E = load(raw(), DAY, { without: { [x.week]: { bike: DAY }, [x.week + 1]: { bike: DAY } } }), y = E.tests.find(y => y.waits); assert.equal(y.week, x.week + 2); assert.ok(!P.testsOf(E, x.week).includes('FTP')); assert.ok(P.draft(E, x.week, shift(DAY, 1)).notes.some(s => s.includes(`FTP test waits for week ${x.week + 2}`)));
});
t('said on Tuesday: only what was still ahead goes, and a written week says what to skip', () => {
  const was = draftLine(load(from(raw(), SUN))).split('\n'), D = load(from(raw(), SUN), DAY, { without: NO(['swim'], D7[2]) }), now = draftLine(D).split('\n'), past = L => L.filter(x => x < D7[2]); assert.deepEqual(past(now), past(was)); assert.ok(!now.some(x => x >= D7[2] && / swim /.test(x))); assert.deepEqual(plain(D.drafts[10].away), ['swim']);
  const W = load(raw(SUN), SUN, { without: NO(['bike']) }), R = P.reflow(W, 10, SUN, []); assert.equal(R.drops.length, W.sessions.filter(s => s.sport === 'bike' && s.status === 'planned' && s.date >= SUN && s.date <= D7[6]).length); assert.ok(R.drops.length); assert.equal(R.moves.length, 0); assert.match(P.reflowText(R), /I have no bike in week 10[^]*Skip .*reason: no bike, no make-up/);
});
t('after it that sport takes the step it missed, and the others go on', () => {
  const next = without => { const D = load(from(raw(SUN), SUN), SUN, { without }); D.sessions.forEach(s => { if (s.date >= SUN && s.date <= D7[6]) { delete s.draft; s.status = 'done'; s.actual = { min: s.planned_min, km: s.planned_km, avg_hr: s.sport === 'run' ? 148 : 128 }; } }); D.sessions = D.sessions.filter(s => !s.draft); D.drafts = {}; return D; }, A = next({}), B = next(NO(['bike'])), a = P.volume(A, 11, D7[6]), b = P.volume(B, 11, D7[6]), ten = A.weeks.find(w => w.week === 10);
  assert.ok(b.m.long_ride <= ten.slot_minutes.long_ride && b.m.midweek_ride <= ten.slot_minutes.midweek_ride); assert.ok(b.m.long_ride >= ten.slot_minutes.long_ride * .7, 'the week after is not squeezed'); assert.equal(b.m.long_run, a.m.long_run); assert.ok(b.cap >= a.cap * .9, `${b.cap} against ${a.cap}`);
  const K = C.weekCheck(B, 10, shift(D7[6], 1)); assert.equal(K.verdict, 'part'); assert.equal(K.repeat.map(x => x.sp).join(), 'bike'); assert.match(K.rows.find(r => r.sp === 'bike').need, /No bike this week/);
});
t('the coach is asked for the week once, not for each drafted session', () => { const L = texts(C.dataCheck(load(from(raw(), SUN)), DAY, 600)); assert.match(L[0], /^Week 10 has started but has no sessions$/); assert.ok(L.every(x => !/still marked planned/.test(x)), L.join('\n')); });

// ---------- a coach who writes little ----------
t('a short row becomes a full session, ahead and when it is over', () => { const D = raw(), d = D7[3]; D.sessions = D.sessions.filter(s => s.date !== d && s.date !== D7[1]); D.sessions.push({ date: d, start: '18:00', sport: 'bike', type: 'bike_quality', reps: '4x5/3', planned_min: 50, status: 'planned' }, { date: D7[1], start: '18:00', sport: 'run', type: 'run_quality', reps: '4x5/2', planned_min: 45, status: 'done', actual: { min: 45, km: 8, avg_hr: 150 } }); load(D); for (const [day, sp] of [[d, 'bike'], [D7[1], 'run']]) { const s = find(D, day, sp); assert.equal(s.workout.steps.filter(x => /^Rep/.test(x.label)).length, 4); assert.ok(s.title && s.workout.goal); } });
t('meals written only as foods: the meal, the day and the balance are added up', () => { const D = raw(), d = shift(DAY, -1), x = D.daily.find(x => x.date === d); x.nutrition = { meals: [{ time: '08:00', name: 'Breakfast', foods: [{ food: 'Oats', kcal: 300, protein_g: 10, carbs_g: 50, fat_g: 6 }, { food: 'Milk', kcal: 120, protein_g: 8, carbs_g: 12, fat_g: 5 }] }], kcal_out: 2400 }; load(D); const n = D.daily.find(x => x.date === d).nutrition; assert.deepEqual([n.meals[0].kcal, n.kcal_in, n.protein_g, n.balance_kcal, n.status], [420, 420, 18, -1980, 'deficit']); });
t('the least the coach has to write is enough: every number that follows from others is worked out', () => {
  const row = { date: D7[1], start: '18:00', sport: 'run', type: 'run_quality', reps: '4x5/2', planned_min: 45, status: 'done' }, y = D7[1], put = (...L) => { const D = raw(); D.sessions = D.sessions.filter(s => s.date !== y); D.sessions.push(...L); return D; };
  const st = find(load(put(row)), y, 'run').workout.steps, solid = st.filter(x => x.kind !== 'recovery'), mid = x => x.hr_bpm?.[0] ? (x.hr_bpm[0] + x.hr_bpm[1]) / 2 : 130, laps = solid.map(x => ({ sec: x.min * 60, km: x.min / 5.5, avg_hr: mid(x) })), review = { headline: 'Even reps', summary: 'Four even reps.', went_well: ['Patient start'], next_time: ['Same again'] };
  const D = put({ ...row, actual: { min: 45, km: 8, avg_hr: 150, load: 120, calories: 560, rpe: 7, laps, ...Object.fromEntries(C.DYN.map(k => [k, null])) }, review }), x = D.daily.find(x => x.date === y), food = (time, kcal, iron) => ({ time, name: 'Meal', foods: [{ food: 'A', kcal, protein_g: 40, carbs_g: 60, fat_g: 20, iron_mg: iron }, { food: 'B', kcal: 200, protein_g: 10, carbs_g: 20, fat_g: 8 }] });
  for (const k of ['readiness_flag', 'readiness_score', 'readiness_reason']) delete x[k]; x.nutrition = { kcal_out: 2700, meals: [food('08:00', 600, 4), food('20:00', 900, 6)] }; load(D);
  const s = find(D, y, 'run'), n = x => D.daily.find(z => z.date === y)[x]; assert.deepEqual(plain(s.grade), { verdict: 'on_target', score: 9, by: 'site' }); assert.deepEqual(plain(s.actual.laps.map(l => l.step)), [1, 2, 4, 6, 8, 9]); assert.match(P.judge(D, s).facts.map(f => f.text).join(), /4 of 4 reps/);
  const N = n('nutrition'); assert.deepEqual([N.kcal_in, N.protein_g, N.balance_kcal, N.status, N.micros.iron_mg], [1900, 100, -800, 'deficit', 10]); assert.ok(N.targets.kcal_in > 2300 && N.targets.protein_g > 100); assert.ok(n('readiness_flag') && n('readiness_score') > 0);
  assert.deepEqual(texts(C.dataCheck(D, DAY, 600)).filter(t => t.includes(y)), []);
  const own = load(put({ ...row, actual: { min: 45 }, review: { ...review, verdict: 'harder', score: 6 } })); assert.deepEqual(plain(find(own, y, 'run').grade), { verdict: 'harder', score: 6, by: 'coach' }, 'the coach’s own verdict stays');
});
t('a run without named laps: each kilometre has its name, and a supplement stays in the day’s vitamins', () => {
  const D = raw(), y = D7[1]; D.sessions = D.sessions.filter(s => s.date !== y); D.sessions.push({ date: y, start: '18:00', sport: 'run', type: 'easy_run', planned_min: 30, status: 'done', actual: { min: 30, km: 4.6, avg_hr: 140, laps: [1, 1.01, .99, 1, .6].map(km => ({ km, sec: km * 390, avg_hr: 140 })) } });
  D.daily.find(x => x.date === y).nutrition = { meals: [{ name: 'Lunch', foods: [{ food: 'A', kcal: 500, vitamin_d_mcg: 3, iron_mg: 9 }] }], micros: { vit_d_mcg: 20, iron_mg: 5 } }; load(D);
  assert.deepEqual(plain(find(D, y, 'run').actual.laps.map(l => l.label)), ['km 1', 'km 2', 'km 3', 'km 4', 'last 0.6 km']); const m = D.daily.find(x => x.date === y).nutrition.micros; assert.deepEqual([m.vit_d_mcg, m.iron_mg], [20, 9]);
});
t('the food target of each day ahead adds up and follows the training', () => { const D = load(raw()), T = d => D.daily.find(x => x.date === d).nutrition.targets; for (const d of D7.slice(2)) { const g = T(d); assert.ok(Math.abs(g.protein_g * 4 + g.carbs_g * 4 + g.fat_g * 9 - g.kcal_in) < 8, d); } assert.ok(T(D7[5]).kcal_in > T(D7[4]).kcal_in + 300); });
t('the morning: the colour and the score come from the rules', () => { const flag = x => { const D = raw(); Object.assign(D.daily.find(y => y.date === DAY), { readiness_flag: null, readiness_score: null }, x); load(D); const y = D.daily.find(y => y.date === DAY); return [y.readiness_flag, y.readiness_score >= 75 ? 'green' : y.readiness_score >= 50 ? 'yellow' : 'red']; }; const ok = { sleep_score: 85, sleep_hours: 7.8, bedtime: '23:10', rhr_bpm: 50, hrv_overnight_ms: 58, hrv_status: 'Balanced' }; for (const [want, x] of [['green', {}], ['yellow', { sleep_score: 64, bedtime: '01:20' }], ['yellow', { rhr_bpm: 56 }], ['red', { sleep_hours: 4.5, sleep_score: 50 }], ['red', { rhr_bpm: 57, bedtime: '01:40' }]]) assert.deepEqual(plain(flag({ ...ok, ...x })), [want, want], JSON.stringify(x)); });
t('a milder colour than the rules allow is put right, a stricter one stays', () => { const flag = (said, x) => { const D = raw(); Object.assign(D.daily.find(y => y.date === DAY), { sleep_score: 85, sleep_hours: 7.8, bedtime: '23:10', rhr_bpm: 50, readiness_flag: said, ...x }); load(D); return D.daily.find(y => y.date === DAY).readiness_flag; }; assert.equal(flag('green', { sleep_hours: 4.4 }), 'red'); assert.equal(flag('red', {}), 'red'); });
t('a done session is judged against its plan', () => { const D = load(raw()), s = D.sessions.filter(s => s.type === 'long_run' && s.status === 'done').pop(), v = x => P.judge(D, { ...s, actual: { ...s.actual, ...x } }).verdict; assert.equal(v({}), 'on_target'); assert.equal(v({ min: s.planned_min * .5, sec: s.planned_min * 30 }), 'partial'); assert.equal(v({ avg_hr: 168, laps: null }), 'harder'); });

// ---------- a coach who writes wrong ----------
t('numbers as text, other words for sports and states, odd dates and hours', () => { const D = raw(); D.sessions = [{ date: '2027-3-1', start: '7:05', end: '8.10', sport: 'Running', title: 'Easy', status: 'Completed', planned_min: '40 min', actual: { min: '41', km: '7,1', avg_hr: '147 bpm', note: '5', pace: '5:46 /km', calories: '1,020' } }, { date: '2.3.2027', start: '18:00:00', sport: 'pool_swim', title: 'Swim', status: 'cancelled' }, { date: 46449, start: '12:00', sport: 'Cycling', title: 'Ride', actual: { min: 40 } }, { date: 'soon', title: 'Lost' }]; C.clean(D); C.tidy(D); assert.deepEqual(plain(D.sessions.map(s => [s.date, s.start, s.sport, s.status])), [['2027-03-01', '07:05', 'run', 'done'], ['2027-03-02', '18:00', 'swim', 'skipped'], ['2027-03-03', '12:00', 'bike', 'done']]); const a = D.sessions[0].actual; assert.deepEqual([D.sessions[0].planned_min, a.min, a.km, a.avg_hr, a.calories, a.note, a.pace], [40, 41, 7.1, 147, 1020, '5', '5:46 /km']); assert.equal(D.lost.length, 1); });
t('the plan and the result in two rows are one session, and so are two rows for one day', () => { const D = raw(), p = find(D, DAY, 'swim'), n = D.sessions.length, m = D.daily.length; D.sessions.push({ date: DAY, start: '17:40', sport: 'swim', title: p.title, status: 'done', actual: { min: 44, km: 2 } }); D.daily.push({ date: DAY, note: 'Slept well' }); C.clean(D); assert.equal(D.sessions.length, n); assert.equal(D.daily.length, m); const s = find(D, DAY, 'swim'); assert.equal(s.status, 'done'); assert.equal(s.planned_min, p.planned_min); assert.equal(D.daily.find(x => x.date === DAY).note, 'Slept well'); });
t('what a careless edit wiped comes back from the copy on the phone, and is named', () => { for (const k of ['weeks', 'phases', 'tests', 'zones']) { const D = raw(); delete D[k]; const g = C.guard(D, raw(), DAY); assert.equal(g.lost.length, 1, k); assert.deepEqual(plain(g.data[k]), raw()[k]); } const D = raw(); D.sessions = D.sessions.filter(s => s.date > shift(DAY, -10)); assert.equal(C.guard(D, raw(), DAY).data.sessions.length, raw().sessions.length); const E = raw(); E.sessions.splice(20, 2); assert.equal(C.guard(E, raw(), DAY).lost.length, 0, 'one or two rows are the coach’s right'); });
t('a day\u2019s burn is worked out here: rest, the average everyday movement of 30 days, and its sessions', () => {
  const D = raw(); D.sessions = D.sessions.filter(s => s.date < shift(DAY, -45)); D.daily = [];
  for (let i = 1; i <= 40; i++) D.daily.push({ date: shift(DAY, -i), nutrition: { kcal_bmr: 2000, kcal_out: i > 30 ? 5000 : i % 2 ? 2300 : 2500 } });
  assert.equal(P.foodTarget(D, DAY).kcal_in, 2400);
  const ses = (d, calories) => ({ date: d, sport: 'run', type: 'easy_run', title: 'Run', status: 'done', actual: { min: 60, calories } }), y = D.daily[0];
  y.nutrition.kcal_out = 2300 + 700; D.sessions.push(ses(y.date, 700 + 2000 / 24)); assert.equal(P.foodTarget(D, DAY).kcal_in, 2403); // one training day says nothing about a rest day
  y.nutrition.kcal_out = 4000; delete D.sessions.at(-1).actual.calories; assert.equal(P.foodTarget(D, DAY).kcal_in, 2403); // a day that can't be split is left out
  D.daily = D.daily.slice(0, 5); assert.equal(P.foodTarget(D, DAY).kcal_in, 2230); // too few days yet
  const E = raw(), x = E.daily.find(x => x.date === DAY) || E.daily[E.daily.push({ date: DAY }) - 1]; x.nutrition = { targets: { kcal_in: 2410, protein_g: 150, fat_g: 80, carbs_g: 272 } }; load(E); assert.equal(E.daily.find(x => x.date === DAY).nutrition.targets.by, 'site');
});
t('everyday movement has its own average for training days and for rest days', () => {
  const D = raw(); D.sessions = []; D.daily = []; const run = (d, x) => D.sessions.push({ date: d, sport: 'run', type: 'easy_run', title: 'Run', planned_min: 60, ...x }), of = d => P.foodTarget(D, d).kcal_basis;
  for (let i = 1; i <= 20; i++) { const d = shift(DAY, -i), on = i % 4 !== 0; D.daily.push({ date: d, nutrition: { kcal_bmr: 2000, kcal_out: on ? 2250 + 600 : 2100 } }); if (on) run(d, { status: 'done', actual: { min: 60, calories: 600 + 2000 / 24 } }); }
  assert.match(of(DAY), /\+ 100 moving around \(30-day average of rest days\)/); run(DAY, { status: 'planned' }); assert.match(of(DAY), /\+ 250 moving around \(30-day average of training days\) \+ Run 600/); D.sessions.at(-1).status = 'skipped'; assert.match(of(DAY), /of rest days/);
  D.daily = D.daily.slice(0, 15); assert.match(of(DAY), /\+ 220 moving around \(30-day average\)/); // three rest days are too few
});
t('broken rows of every kind do not stop the app', () => { const junk = [null, 5, 'x', [], {}, { date: DAY }, { date: DAY, sport: 7, workout: 'run', actual: 'done', review: [] }, { date: DAY, sport: 'run', status: 'done', actual: { laps: [null, 3, {}] }, workout: { steps: [null, 'x', {}] } }]; const D = raw(); D.sessions.push(...junk); D.daily.push(...junk, { date: shift(DAY, -1), nutrition: 'pizza' }, { date: shift(DAY, -2), nutrition: { meals: [null, 'x', { foods: [null, 'y'] }] } }); load(D); C.dataCheck(D, DAY, 600); P.audit(D, 10, DAY); for (const k of ['weeks', 'phases', 'tests', 'zones', 'baselines', 'coach_log', 'daily', 'sessions']) for (const v of [undefined, null, 'x', [], {}]) { const E = raw(); E[k] = v; load(E); C.dataCheck(E, DAY, 600); } });
t('reading it twice is the same as reading it once', () => { const D = load(raw(), DAY, { off: { [D7[4]]: DAY } }), a = JSON.stringify(D); P.fill(D, DAY, { off: { [D7[4]]: DAY } }); assert.equal(JSON.stringify(D), a); const A = C.tidy(C.clean(raw())), b = JSON.stringify(A); assert.equal(JSON.stringify(C.tidy(A)), b); });

// ---------- Garmin's own numbers ----------
const act = (id, date, start, type, min, x = {}) => ({ id, date, start, type, sec: min * 60, km: 5, avg_hr: 140, calories: 300, load: 60, ...x }), feed = (...acts) => ({ from: SUN, at: 'x', last: 'x', days: [], acts });
t('a planned session becomes done with the watch’s numbers, and its laps get the names of its steps', () => { const D0 = load(raw(SUN), SUN), q = D0.sessions.find(s => s.type === 'run_quality' && s.date >= SUN), laps = q.workout.steps.map((x, i) => ({ sec: x.min * 60, km: x.min / 6, avg_hr: 158, kind: x.kind === 'work' ? 'work' : x.kind, wi: i })); const D = load(raw(SUN), q.date, { feed: feed(act('1', q.date, '18:04', 'running', q.planned_min, { km: 7.7, laps })) }), s = find(D, q.date, 'run'); assert.equal(s.status, 'done'); assert.equal(s.planned_min, q.planned_min); assert.equal(s.actual.km, 7.7); assert.equal(s.actual.laps.filter(l => /^Rep/.test(l.label)).length, q.workout.steps.filter(x => /^Rep/.test(x.label)).length); });
t('in a week nobody wrote, what was recorded gets the drafted plan it belonged to', () => { const A = load(from(raw(SUN), SUN), SUN).sessions.filter(s => s.draft && s.date <= D7[6]), [x, y] = A; const D = load(from(raw(SUN), SUN), D7[3], { feed: feed(act('1', x.date, '17:30', 'lap_swimming', x.planned_min, { km: 2 }), act('2', D7[2], '07:00', 'running', y.planned_min)) }); const a = find(D, x.date, 'swim'), b = find(D, D7[2], 'run'); assert.ok(a.adopted && a.planned_min === x.planned_min); assert.ok(b.adopted && b.type === y.type && b.moved_from === y.date); assert.equal(D.sessions.filter(s => s.draft && s.date <= D7[6]).length, 6); });
t('the coach’s words stay, the numbers are Garmin’s; a climb is an extra; junk is ignored', () => { const D = raw(), s = D.sessions.find(s => s.date === SUN && s.sport === 'swim'); Object.assign(s.actual, { avg_hr: 199, note: 'Felt easy' }); load(D, DAY, { feed: { ...feed(act('1', SUN, s.start, 'lap_swimming', 44, { km: 2 }), act('2', DAY, '12:00', 'bouldering', 60), null, {}, { id: 3 }), days: [null, {}] } }); const r = find(D, SUN, 'swim'); assert.equal(r.actual.avg_hr, 140); assert.equal(r.actual.note, 'Felt easy'); assert.ok(r.review.headline); assert.ok(isExtra(D.sessions.find(s => s.date === DAY && s.sport === 'climb'))); });
t('yesterday’s burn is final once the watch has synced on a later day, whatever says so', () => {
  const y = shift(DAY, -1), out = (...X) => { const D = raw(); D.daily = D.daily.filter(x => x.date < y); load(D, DAY, { feed: { ...feed(...X.filter(x => x.id)), days: [{ date: y, kcal_total: 2391 }, ...X.filter(x => !x.id)] } }); return D.daily.find(x => x.date === y)?.nutrition?.kcal_out; };
  for (const X of [[], [{ date: DAY, sync_local: `${y} 22:10`, kcal_total: 0 }]]) assert.equal(out(...X), undefined); // it can still grow
  for (const x of [{ date: DAY, sync_local: `${DAY} 07:10`, kcal_total: 500 }, { date: DAY, sleep_hours: 7 }, act('1', DAY, '07:00', 'running', 30)]) assert.equal(out(x), 2391);
});
t('a burn written by hand in the middle of an old day is put right, one that is close stays', () => {
  const d = shift(SUN, -12), day = burn => { const D = raw(); D.daily = D.daily.filter(x => x.date !== d); D.daily.push({ date: d, nutrition: { kcal_in: 2400, kcal_out: burn, balance_kcal: 2400 - burn, status: 'surplus' } }); load(D, DAY, { feed: { ...feed(), days: [{ date: d, kcal_total: 2700 }, { date: DAY, sleep_hours: 7 }] } }); const n = D.daily.find(x => x.date === d).nutrition; return [n.kcal_out, n.balance_kcal, n.status === 'surplus']; };
  assert.deepEqual(day(2200), [2700, -300, false]); assert.deepEqual(day(2690).slice(0, 2), [2690, -290]);
});
t('while Garmin answers, the coach is asked only for what a watch cannot know', () => {
  const y = shift(DAY, -1), ask = last => { const D = raw(), s = find(D, y, 'run'); D.daily = D.daily.filter(x => x.date < y); Object.assign(s, { status: 'planned', actual: null, review: null }); load(D, DAY, { feed: { ...feed(act('1', y, s.start, 'running', s.planned_min)), last, days: [{ date: y, kcal_total: 2391 }] } }); return { run: texts(C.dataCheck(D, DAY, 720)).filter(x => x.startsWith(s.title)), rest: texts(C.dataCheck(D, DAY, 720)).join('\n') }; };
  const now = ask(`${DAY}T06:00:00.000Z`), old = ask(`${shift(DAY, -4)}T06:00:00.000Z`);
  assert.equal(now.run.length, 1); assert.match(now.run[0], /: actual is missing rpe; no coach review$/); assert.doesNotMatch(now.rest, /morning data|running dynamics|kcal_out/);
  assert.match(old.run[0], /laps.*running dynamics/); assert.match(old.rest, /no Garmin morning data yet/); // Garmin went silent: the coach fills the gap
});

t('each measure of the morning has its own place and level, whatever the colour of the whole morning', () => {
  const at = (x, before = []) => { const D = raw(); D.daily = D.daily.filter(y => y.date < DAY).map(y => ({ ...y, rhr_bpm: 50 })); before.forEach(f => f(D)); const m = { date: DAY, sleep_hours: 7.5, sleep_score: 82, bedtime: '23:30', rhr_bpm: 48, hrv_overnight_ms: 55, hrv_status: 'Balanced', hrv_base_low: 44, hrv_base_high: 56, ...x }; D.daily.push(m); return [C.scalePos(D, m), C.checks(D, m)]; };
  const [p, c] = at({ sleep_hours: 2.6, sleep_score: 35, bedtime: '02:04' }); assert.deepEqual([c.sleep, c.hrv, c.rhr, c.bed], ['bad', 'ok', 'ok', 'warn']); assert.ok(p.sleep < .25 && p.hrv > .8 && p.rhr > .6 && p.bed < .45, JSON.stringify(p));
  for (const [k, field, L] of [['rhr', 'rhr_bpm', [60, 55, 53, 52, 51, 48, 43]], ['hrv', 'hrv_overnight_ms', [46, 50, 55, 62]], ['sleep', 'sleep_hours', [3, 4.9, 5.5, 6, 7, 8]], ['bed', 'bedtime', ['03:00', '01:30', '01:00', '00:59', '23:30', '22:30']]]) { const P = L.map(v => at({ [field]: v })[0][k]); P.forEach((v, i) => i && assert.ok(v >= P[i - 1], `${k} ${L} ${P}`)); assert.ok(P[P.length - 1] > P[0]); } // better is always further right
  for (const v of [43, 48, 51, 52, 55, 60]) for (const h of [3, 5.5, 8]) for (const sc of [40, 65, 90]) for (const st of ['Low', 'Unbalanced', 'Balanced']) for (const n of [30, 43, 50, 70]) { const [q, l] = at({ rhr_bpm: v, sleep_hours: h, sleep_score: sc, hrv_status: st, hrv_overnight_ms: n }); for (const k of ['sleep', 'hrv', 'rhr']) assert.ok(l[k] === 'bad' ? q[k] < .25 : l[k] === 'warn' ? q[k] > .25 && q[k] < .45 : q[k] > .45, `${k} ${l[k]} ${q[k]}`); } // the place and the colour always agree
  assert.deepEqual(plain(at({ rhr_bpm: null, bedtime: null, hrv_overnight_ms: null })[0]), { sleep: at({})[0].sleep, hrv: null, rhr: null, bed: null });
});

// ---------- a number you decided on ----------
const Y = shift(DAY, -1), rec = (x = {}) => ({ ...feed(act('1', Y, '18:00', 'running', 50, { avg_hr: 171, km: 9 })), last: `${DAY}T06:00:00.000Z`, days: [{ date: Y, sleep_hours: 7.5, sleep_score: 82, rhr_bpm: 47, hrv_overnight_ms: 70, hrv_status: 'Balanced', kcal_total: 2900, kcal_bmr: 2000 }, { date: DAY, sleep_hours: 7, kcal_total: 900, sync_local: `${DAY} 07:10` }], ...x });
const forced = (ses, day, o = {}) => { const D = raw(); D.sessions = D.sessions.filter(s => s.date !== Y); D.sessions.push({ date: Y, start: '18:00', sport: 'run', type: 'easy_run', title: 'Easy run', planned_min: 50, status: 'planned', ...(ses ? { force: ses } : {}), ...o }); D.daily = D.daily.filter(x => x.date < Y); D.daily.push({ date: Y, nutrition: { kcal_in: 2600, estimated: true, meals: [] }, ...(day ? { force: day } : {}) }); load(D, DAY, { feed: rec() }); return { D, s: D.sessions.find(s => s.date === Y), x: D.daily.find(x => x.date === Y) }; };
t('a forced number goes before Garmin, and what it replaced stays beside it', () => {
  const a = forced().s.actual; assert.deepEqual([a.avg_hr, a.km, a.min], [171, 9, 50]);
  const { D, s } = forced({ why: 'The strap slipped', avg_hr: 158, km: '9.4', min: 48 }); assert.deepEqual([s.status, s.actual.avg_hr, s.actual.km, s.actual.min, s.actual.sec], ['done', 158, 9.4, 48, 2880]);
  assert.deepEqual(plain(s.forced), { why: 'The strap slipped', set: { avg_hr: 158, km: 9.4, min: 48 }, was: { avg_hr: 171, km: 9, min: 50 } }); assert.equal(s.actual.calories, 300); assert.deepEqual(plain(D.force_bad), []);
  assert.deepEqual(plain(forced({ why: 'x', actual: { avg_hr: 158 } }).s.forced.set), { avg_hr: 158 }); // nested as in the row itself
});
t('a recording you say does not count is skipped, and can come back', () => { const { s } = forced({ why: 'Forgot to stop the watch', status: 'skipped' }); assert.equal(s.status, 'skipped'); assert.equal(s.actual, null); assert.equal(forced().s.status, 'done'); });
t('a forced morning and burn: the colour, the balance and the targets follow them', () => {
  const was = forced().x, a = forced(null, { why: 'The watch lay on the table', sleep_hours: 4.2, kcal_out: 3200 }).x; assert.equal(was.readiness_flag, 'green'); assert.equal(a.readiness_flag, 'red'); assert.deepEqual([a.nutrition.kcal_out, a.nutrition.balance_kcal, a.nutrition.kcal_active, a.nutrition.status], [3200, -600, 1200, 'deficit']); assert.equal(a.forced.was.kcal_out, 2900);
  const g = forced(null, { why: 'I feel fine', rhr_bpm: 58, readiness_flag: 'green' }); assert.equal(g.x.readiness_flag, 'green'); assert.equal(g.x.rhr_bpm, 58); assert.ok(!texts(C.dataCheck(g.D, DAY, 600)).some(x => /by the rules/.test(x))); // milder than the rules, because you said so
});
t('a forced food target stays, and the carbs make up the rest', () => {
  const go = f => { const D = raw(), x = D.daily.find(x => x.date === DAY) || D.daily[D.daily.push({ date: DAY }) - 1]; if (f) x.force = f; load(D, DAY, { feed: rec() }); return D.daily.find(x => x.date === DAY).nutrition.targets; };
  const a = go(), b = go({ why: 'A family dinner', target_kcal: 3100 }); assert.notEqual(a.kcal_in, 3100); assert.equal(b.kcal_in, 3100); assert.equal(b.protein_g, a.protein_g); assert.ok(Math.abs(b.protein_g * 4 + b.carbs_g * 4 + b.fat_g * 9 - 3100) < 5);
});
t('a forced burn of today is not taken for a day that is still running', () => { const D = raw(); D.daily = D.daily.filter(x => x.date < DAY); D.daily.push({ date: DAY, nutrition: { kcal_in: 800 }, force: { why: 'x', kcal_out: 2700 } }); load(D, DAY, { feed: rec() }); const n = D.daily.find(x => x.date === DAY).nutrition; assert.equal(n.kcal_out, 2700); assert.ok(!('kcal_out_now' in n)); });
t('no reason, an unknown field or a number that cannot be: Garmin stays and the coach is told', () => {
  for (const [f, re] of [[{ avg_hr: 158 }, /no reason/], [{ why: 'x', avg_hr: 15 }, /avg_hr can't be 15/], [{ why: 'x', heart: 158 }, /can't change heart/], ['avg_hr 158', /not an object/], [{ why: 'x', avg_hr: 'high' }, /can't be "high"/]]) { const { D, s } = forced(f); assert.equal(s.actual.avg_hr, 171); assert.ok(!s.forced); assert.ok(texts(C.dataCheck(D, DAY, 600)).some(x => re.test(x)), re); }
  const { s, D } = forced({ why: 'x', avg_hr: 158, max_hr: 999 }); assert.equal(s.actual.avg_hr, 158); assert.equal(D.force_bad.length, 1); // the good half is used
});
t('a planned session kept just as written: no zone is corrected and no rule is asked', () => {
  const go = f => { const D = from(raw(SUN), SUN); D.sessions.push({ date: D7[1], start: '18:00', sport: 'run', type: 'easy_run', title: 'Easy run', planned_min: 50, status: 'planned', ...(f ? { force: f } : {}), workout: { goal: 'Easy', conditions: ['x'], steps: [{ kind: 'steady', min: 50, hr_bpm: [185, 190] }] } }); load(D, SUN); return { D, s: D.sessions.find(s => s.date === D7[1] && s.sport === 'run') }; };
  assert.notEqual(go().s.workout.steps[0].hr_bpm[0], 185); assert.deepEqual(plain(go({ why: 'With a faster friend', plan: true }).s.workout.steps[0].hr_bpm), [185, 190]); assert.equal(go({ plan: true }).s.workout.steps[0].hr_bpm[0] === 185, false);
  const early = go({ why: 'x', avg_hr: 150 }); assert.equal(early.s.status, 'planned'); assert.match(early.D.force_bad[0].text, /once the day has come/); // no result before its day
});
t('read twice, or without Garmin: the same answer', () => {
  const { D } = forced({ why: 'x', avg_hr: 158 }, { why: 'x', kcal_out: 3200, readiness_flag: 'yellow' }), one = plain([D.sessions.find(s => s.date === Y), D.daily.find(x => x.date === Y)]); load(D, DAY, { feed: rec() }); assert.deepEqual(plain([D.sessions.find(s => s.date === Y), D.daily.find(x => x.date === Y)]), one);
  const E = raw(), s = E.sessions.find(s => s.status === 'done' && s.sport === 'run'); s.force = { why: 'x', avg_hr: 141 }; const id = s.date; load(E); assert.equal(E.sessions.find(q => q.date === id && q.sport === 'run').actual.avg_hr, 141);
});

// ---------- today's morning, and your answer to it ----------
// Saturday of the same week: everything before it is done, the long run is still ahead, and the coach has not written the week after.
const SAT = D7[6], GOOD = { sleep_score: 85, sleep_hours: 7.8, bedtime: '23:10', rhr_bpm: 50, hrv_overnight_ms: 58, hrv_status: 'Balanced', readiness_flag: null, readiness_score: null, readiness_reason: null }, RED = { sleep_hours: 4.2, sleep_score: 42 }, YELLOW = { sleep_score: 64, bedtime: '01:20' };
const morning = (x = {}, o = {}, row = null, day = SAT) => { const D = from(raw(day), shift(SAT, 1)); Object.assign(D.daily.find(y => y.date === day), GOOD, x); if (row) { D.sessions = D.sessions.filter(s => s.date !== day); D.sessions.push({ date: day, start: '18:00', status: 'planned', ...row }); } return load(D, day, o); };
const said = (D, d, sp, v, why) => ({ answers: { [C.sesId(D.sessions.find(s => s.date === d && s.sport === sp))]: { do: v, why } } }), kcal = (D, d) => D.daily.find(x => x.date === d).nutrition.targets.kcal_in, draftOf = (D, type) => D.sessions.find(s => s.draft && s.type === type && s.date > SAT)?.planned_min;
const MON = D7[1], QUAL_ = { sport: 'run', type: 'run_quality', reps: '4x6/2', planned_min: 55, title: 'Run quality 55' };
t('a red morning: the long run counts as far as the advice goes, in the food, the week and the next one', () => {
  const look = D => { const s = find(D, SAT, 'run'), K = C.weekCheck(D, 10, SAT); return [s.now ? s.now.min : s.planned_min, kcal(D, SAT), K.sports.find(x => x.sp === 'run').ok, draftOf(D, 'long_run')]; }, green = morning(), red = morning(RED), a = look(green), b = look(red), id = s => said(red, SAT, 'run', s);
  assert.equal(a[0], 70); assert.equal(b[0], 39); assert.ok(a[1] - b[1] > 200, `${a[1]} ${b[1]}`); assert.notEqual(a[2], false); assert.equal(b[2], false); assert.ok(a[3] > b[3], `${a[3]} ${b[3]}`);
  assert.deepEqual(look(morning(RED, id('less'))), b); assert.deepEqual(look(morning(RED, id('plan'))), a); // the advice itself, and the plan as it stands
  const rest = look(morning(RED, id('rest'))); assert.equal(rest[0], 0); assert.ok(rest[1] < b[1]); assert.equal(rest[2], false);
});
t('rest on a red morning instead of a long session: the body asked for it, so next week everything waits. No time is another matter', () => {
  const red = morning(RED), hold = why => C.ifToday(red, find(red, SAT, 'run'), SAT, { do: 'rest', why }), K = C.ifToday(red, find(red, SAT, 'run'), SAT, { do: 'less' });
  assert.equal(hold('').hold, true); assert.equal(hold('No time').hold, false); assert.deepEqual(plain(hold('No time').sports), ['run']); assert.equal(K.hold, false); assert.deepEqual(plain(K.sports), ['run']); assert.deepEqual(plain(C.ifToday(red, find(red, SAT, 'run'), SAT, { do: 'plan' }).sports), []);
  const easy = morning(RED, {}, { sport: 'run', type: 'easy_run', planned_min: 40, title: 'Easy run 40' }); assert.equal(C.ifToday(easy, find(easy, SAT, 'run'), SAT, { do: 'rest' }).hold, false); // an easy session costs nothing
});
t('hard work on a yellow morning waits for another day; on a red one it becomes an easy session', () => {
  const now = (x, row, o) => find(morning(x, o, row), SAT, row.sport).now, y = now(YELLOW, QUAL_), r = now(RED, QUAL_); assert.deepEqual(plain(y), { min: 0, moves: true }); assert.deepEqual(plain(r), { min: 40, easy: true }); assert.equal(now({}, QUAL_), undefined);
  for (const x of [YELLOW, RED]) assert.deepEqual(plain(now(x, { sport: 'bike', type: 'ftp_test', planned_min: 50, title: 'FTP test' })), { min: 0, moves: true });
  const D = morning(YELLOW, {}, QUAL_, MON), K = C.weekCheck(D, 10, MON); assert.ok(find(D, MON, 'run').now.moves); assert.ok(!K.repeat.length); // on a Monday there are days left for it
  assert.equal(now(YELLOW, { sport: 'run', type: 'easy_run', planned_min: 40, title: 'Easy run 40' }), undefined); assert.equal(now(RED, { sport: 'run', type: 'easy_run', planned_min: 30, title: 'Easy run 30' }), undefined); // short and easy stays as it is
});
t('the advice says each thing once, and the coach may ask for less than the rule but not for more', () => {
  const say = (x, conds, row) => { const D = morning(x, {}, { ...row, workout: { goal: 'x', steps: [{ kind: 'steady', min: row.planned_min }], conditions: conds } }); return C.advice(D, find(D, SAT, row.sport), SAT).a; }, long = { sport: 'bike', type: 'long_ride', planned_min: 90, title: 'Long ride 90' };
  const a = say(RED, ['Red morning: up to 30 min easy or rest'], long), b = say(RED, ['Red morning: up to 60 min easy'], long), c = say(YELLOW, ['Yellow morning or heavy legs: 72 min, HR up to 130'], long); assert.equal(a.min, 30); assert.equal(b.min, 45); assert.equal(c.min, 72); assert.doesNotMatch(a.why, /30 min/); assert.match(c.why, /HR up to 130\.$/); assert.doesNotMatch(c.why, /72 min|heavy legs/);
  const strength = say(YELLOW, ['Yellow morning: low HR'], { sport: 'rings', type: 'strength', planned_min: 40, title: 'Strength upper' }); assert.equal((strength.why.match(/heart rate|HR/gi) || []).length, 1);
});
t('the evening: once the watch has synced late and brought nothing, the day goes on without it, until you say it is still to come', () => {
  const at = (clock, sync, o = {}) => { const D = morning({}, { now: clock, feed: { from: SUN, last: `${SAT}T19:00:00.000Z`, days: [{ date: SAT, sleep_hours: 7.8, sleep_score: 85, kcal_total: 1800, sync_local: sync }], acts: [], broken: [] }, ...o }); return find(D, SAT, 'run').now; }, late = `${SAT} 20:41`;
  assert.deepEqual(plain(at(1290, late)), { min: 0, late: true }); assert.equal(at(1230, late), undefined); assert.equal(at(1290, `${SAT} 10:55`), undefined); assert.equal(at(1290, `${shift(SAT, -1)} 22:00`), undefined); // before 21:00, or when the last sync was too early to know
  const D = morning(); assert.equal(at(1290, late, said(D, SAT, 'run', 'plan')), undefined); assert.equal(find(morning({}, { now: 1290 }), SAT, 'run').now, undefined); // without the watch nobody knows
});
t('a decision the coach wrote down, or a plan kept by your word, needs no advice', () => {
  const row = { sport: 'run', type: 'long_run', planned_min: 70, title: 'Long run 70' }; assert.ok(find(morning(RED, {}, row), SAT, 'run').now); assert.equal(find(morning(RED, {}, { ...row, force: { why: 'With a friend', plan: true } }), SAT, 'run').now, undefined); assert.equal(find(morning(RED, {}, { ...row, description: 'Red morning, he chose the full 70.' }), SAT, 'run').now, undefined);
});
t('the answer is for today alone, and reading twice changes nothing', () => {
  const red = morning(RED), o = said(red, SAT, 'run', 'rest'), D = morning(RED, o), one = JSON.stringify(D); load(D, SAT, o); assert.equal(JSON.stringify(D), one); assert.ok(D.sessions.filter(s => s.now).every(s => s.date === SAT)); const next = from(raw(SAT), shift(SAT, 1)); load(next, shift(SAT, 1), o); assert.ok(!next.sessions.some(s => s.now));
});
t('a long session that passed with nothing logged does not lift the next one', () => {
  const go = st => { const D = from(raw(SAT), SAT); D.sessions.push({ date: shift(SAT, -1), start: '17:00', sport: 'run', type: 'long_run', planned_min: 120, title: 'Long run 120', status: 'planned' }, { date: SAT, start: '18:00', sport: 'run', type: 'long_run', planned_min: 90, title: 'Long run 90', status: st }); load(D, SAT); return C.longJump(D, find(D, SAT, 'run')); }; assert.ok(go('planned')?.over > 10);
});
t('the watch says where it was done: a trainer, the road, a trail, a treadmill, the pool', () => {
  const places = [['indoor_cycling', 'bike', 'in'], ['virtual_ride', 'bike', 'in'], ['road_biking', 'bike', 'road'], ['cycling', 'bike', 'road'], ['gravel_cycling', 'bike', 'trail'], ['treadmill_running', 'run', 'in'], ['running', 'run', 'road'], ['trail_running', 'run', 'trail'], ['lap_swimming', 'swim', 'pool'], ['open_water_swimming', 'swim', 'open']];
  for (const [type, sport, want] of places) { const D = from(raw(), Y); load(D, DAY, { feed: { ...feed(act('1', Y, '18:00', type, 50)), last: `${DAY}T06:00:00.000Z` } }); const s = find(D, Y, sport); assert.equal(s?.place, want, type); assert.equal(C.indoorRun(s), type === 'treadmill_running' || (sport === 'bike' && want === 'in'), type); assert.equal(C.trail(s), want === 'trail', type); }
  const ride = (d, place) => ({ date: d, start: '08:00', sport: 'bike', type: 'long_ride', title: 'Long ride 90', planned_min: 90, status: 'done', place, actual: { min: 90, km: 40 } }), D = { sessions: [ride('2027-02-01', 'in'), ride('2027-02-08', 'road'), ride('2027-02-15', 'road')] }; assert.deepEqual(plain(C.similar(D, D.sessions[2]).map(s => s.date)), ['2027-02-08']); // a ride on the road is set against rides on the road
});

// ---------- patterns ----------
// 150 made-up days: nights, a session on most of them, and food for the last 45. Nothing in them depends on anything else, until f makes it so.
const life = (seed, f = () => {}) => {
  let n = seed; const r = () => (n = n * 16807 % 2147483647) / 2147483647, near = (m, d) => m + (r() + r() + r() - 1.5) * 2 * d, D = { plan: { start_date: shift(DAY, -120) }, daily: [], sessions: [] }; for (let i = 0; i < 20; i++) r();
  for (let i = 0; i < 150; i++) {
    const d = shift(DAY, i - 149), out = near(2700, 300), x = { i, wd: C.pd(d).getDay(), bed: near(1430, 45), hours: near(7.3, .8), score: near(80, 8), rhr: near(50, 2), out, eaten: out + near(0, 400), train: r() < .7, late: r() < .4, done: r() < .8 }; f(x);
    D.daily.push({ date: d, bedtime: C.toClock(x.bed), sleep_hours: x.hours, sleep_score: x.score, rhr_bpm: x.rhr, ...(i >= 105 ? { nutrition: { kcal_in: x.eaten, kcal_out: x.out, meals: [{}] } } : {}) }); if (x.train) D.sessions.push({ date: d, start: x.late ? '18:30' : '08:00', sport: 'bike', title: 'Easy ride', planned_min: 60, status: x.done ? 'done' : 'skipped', ...(x.done ? { actual: { min: 60 } } : {}) });
  }
  return D;
}, ask = (D, id) => C.patterns(D, DAY).find(q => q.id === id), clear = D => C.patterns(D, DAY).filter(q => q.state === 'clear').map(q => q.id);
t('numbers with nothing in them: ten questions, and almost never an answer', () => { const L = Array.from({ length: 30 }, (_, i) => clear(life(i + 1))); assert.equal(C.patterns(life(1), DAY).length, 10); assert.ok(L.filter(x => x.length).length <= 3, L.filter(x => x.length).join(' ')); });
t('a real link is found, with its size', () => {
  const sizes = Array.from({ length: 12 }, (_, i) => ask(life(i + 1, x => { x.hours -= (x.bed - 1430) / 60 * .5; }), 'late')); assert.ok(sizes.filter(q => q.state === 'clear').length >= 11); assert.ok(Math.abs(C.avg(sizes.map(q => q.gap)) + .5) < .08, sizes.map(q => q.gap.toFixed(2)).join());
  const q = sizes.find(q => q.state === 'clear'); assert.match(q.title, /^An hour later to bed costs you \d\d min of sleep$/); assert.match(q.text, /^In bed by 2\d:\d[05] you slept \d:\d\d, after \d\d:\d[05] \d:\d\d\.$/); assert.ok(q.lo.v > q.hi.v && q.lo.x < q.hi.x);
  const w = ask(life(4, x => { if (x.wd === 0) x.hours -= 1.2; }), 'night'); assert.equal(w.state, 'clear'); assert.equal(w.title, 'Saturday night is your shortest'); // the night that ends on Sunday
  const k = ask(life(4, x => { if (x.wd === 3) x.done = x.i % 3 === 0; else x.done = true; }), 'skip'); assert.equal(k.state, 'clear'); assert.equal(k.title, 'Wednesday is where sessions get lost'); assert.match(k.text, /^\d+ of \d+ done, \d+ of \d+ on the other days\.$/);
  const e = ask(life(4, x => { x.eaten = 2700 + (x.eaten - x.out) * .5; }), 'food'); assert.equal(e.state, 'clear'); assert.match(e.title, /You don’t eat more|you eat back \d+$/); const o = ask(life(4, x => { x.eaten = x.out; }), 'food'); assert.equal(o.state, 'small'); // the food follows the burn: nothing to say
});
t('a slow change is not a pattern: bedtimes move later and nights get shorter over the months, each for its own reason', () => {
  const D = life(5, x => { x.bed += x.i * .9; x.hours -= x.i * .012; }), q = ask(D, 'late'), X = D.daily.map(x => C.bedMin(x.bedtime)), Y = D.daily.map(x => x.sleep_hours), mx = C.avg(X), my = C.avg(Y), dot = (A, a, B, b) => A.reduce((s, v, i) => s + (v - a) * (B[i] - b), 0);
  assert.ok(dot(X, mx, Y, my) / Math.sqrt(dot(X, mx, X, mx) * dot(Y, my, Y, my)) < -.3); assert.notEqual(q.state, 'clear');
});
t('too few days are not asked, a difference too small to matter is not shown, and a night awake is not a late bedtime', () => {
  const D = life(6); D.daily = D.daily.slice(-25); const q = ask(D, 'late'); assert.equal(q.state, 'few'); assert.equal(q.title, undefined); const s = ask(life(6, x => { x.hours = 7.5 - (x.bed - 1430) / 60 * .05; }), 'late'); assert.ok(s.p < .01); assert.equal(s.state, 'small');
  const A = life(7), B = life(7); B.daily[80].bedtime = '08:10'; B.daily[80].sleep_hours = 2; assert.equal(ask(B, 'late').n, ask(A, 'late').n - 1); assert.deepEqual(plain(C.patterns(A, DAY)), plain(C.patterns(life(7), DAY))); assert.deepEqual(C.patterns({ daily: [], sessions: [] }, DAY).map(q => q.state).join(), Array(10).fill('few').join());
});

{ const a = performance.now(); for (let i = 0; i < 20; i++) load(raw()); const ms = (performance.now() - a) / 20; t('reading everything stays quick', () => assert.ok(ms < 120, `${ms.toFixed(0)} ms`)); }
console.log(`${good} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
