// The widget itself. widget/phone.js, the small script on the phone, brings this file together with config.js, coach.js, plan.js and feed.js, and runs them as one.
// It shows what the app shows, worked out by the same code: the morning, today's sessions and the next ones, food, and the week.
// With the word ring as its Parameter it is the other one: the day as a ring, with the calories eaten and burned.
const KEY = 'training_widget_read_password';
const MINUTES = 20; // how soon iOS may refresh it again; iOS decides the exact moment

const col = (h, a = 1) => new Color(h, a);
const C = { bg1: '#0b111c', bg2: '#141d2c', ink: '#f5f7fa', mute: '#a7b0be', track: '#2a3445', tint: '#30d158', green: '#30d158', yellow: '#ffd60a', red: '#ff453a',
  run: '#ff375f', bike: '#ff9f0a', swim: '#64d2ff', rings: '#da8fff', strength: '#da8fff', hike: '#a8d65c', climb: '#d9a679', mobility: '#66d4cf' };
const SYM = { run: 'figure.run', bike: 'figure.outdoor.cycle', swim: 'figure.pool.swim', rings: 'dumbbell.fill', strength: 'dumbbell.fill', hike: 'figure.hiking', climb: 'figure.climbing', mobility: 'figure.flexibility' };
const ICO = { eat: 'fork.knife', burn: 'flame.fill', bed: 'moon.fill' }, RING = /ring|טבעת/i.test(String(args.widgetParameter || ''));
const FLAG = { green: ['Green', 'checkmark.circle.fill'], yellow: ['Yellow', 'exclamationmark.triangle.fill'], red: ['Red', 'xmark.octagon.fill'] };

// ---------- data ----------
const fm = FileManager.local(), dir = fm.documentsDirectory();
const F = { data: fm.joinPath(dir, 'training-widget-data.json'), feed: fm.joinPath(dir, 'training-widget-feed.json') };
const keptIn = p => { try { return JSON.parse(fm.readString(p)); } catch (e) { return null; } };
async function ask(url, body) {
  const r = new Request(url); r.method = 'POST'; r.timeoutInterval = 18; r.headers = { 'Content-Type': 'text/plain;charset=utf-8' };
  r.body = JSON.stringify({ ...body, password: Keychain.get(KEY) }); return r.loadJSON();
}
// Garmin's own numbers, when the site is connected to them. Without an answer the last ones stay.
async function loadFeed() {
  if (!window.IRONMAN_FEED) return null; const old = keptIn(F.feed);
  try { const j = await ask(window.IRONMAN_FEED, { action: 'feed', since: old?.at || '' }); if (!j || !j.ok) return old; const f = Feed.join(old, j); fm.writeString(F.feed, JSON.stringify(f)); return f; } catch (e) { return old; }
}
// Gives back {data, at, feed} (at = when it was read), or {locked: true} when the password is missing or wrong.
async function loadData() {
  const old = keptIn(F.data); // the last copy, for when there is no connection or the Sheet can't be read
  if (!Keychain.contains(KEY)) return old ? { ...old, feed: keptIn(F.feed) } : { locked: true }; // a locked iPhone may not open its Keychain either
  const more = loadFeed();
  try {
    const j = await ask(window.IRONMAN_API, { action: 'read' });
    if (j && j.ok && j.data) { const now = { at: Date.now(), data: Coach.guard(j.data, old?.data, Coach.ymd(new Date())).data }; fm.writeString(F.data, JSON.stringify(now)); return { ...now, feed: await more }; }
    if (j && j.error === 'unauthorized') { Keychain.remove(KEY); for (const p of Object.values(F)) if (fm.fileExists(p)) fm.remove(p); return { locked: true }; }
  } catch (e) {}
  if (old) return { ...old, feed: await more };
  throw new Error('No connection');
}

// ---------- what to show ----------
function summary(D, now, feed) {
  const num = Coach.isNum, t = Coach.ymd(now), tom = Coach.shift(t, 1);
  Feed.read(D, t, { feed, now: now.getHours() * 60 + now.getMinutes() }); // the same reading of the data as in the app: rows put right, what nobody wrote filled in, the app's draft when the coach has written no week
  const m = D.daily.find(x => x.date === t) || null;
  const day = d => d === t ? 'Today' : d === tom ? 'Tomorrow' : Coach.pd(d).toLocaleDateString('en-GB', { weekday: 'long' });
  const row = s => {
    const x = Coach.advice(D, s, t), a = s.now?.late ? { head: 'Nothing logged today' } : x && !x.said ? x.a : null, done = s.status === 'done', min = done ? Coach.sesMin(s) ?? s.planned_min : Coach.aheadMin(s);
    return { date: s.date, day: day(s.date), sport: s.sport, title: String(s.title || 'Session').replace(/\s*\((quality|extra)\)/i, '').trim(), start: s.start || '', min: min > 0 ? Coach.hm(min) : '', done, key: Coach.isKey(s), draft: !!s.draft, advice: a ? a.head : '' };
  };
  const today = D.sessions.filter(s => s.date === t && s.status !== 'skipped').map(row);
  const next = D.sessions.filter(s => s.date > t && s.status === 'planned').slice(0, 6).map(row);
  const n = m?.nutrition, L = n ? Coach.leftToEat(n) : null, P = n ? Coach.foodPlan(n) : null, pr = L?.macros.find(x => x.k === 'protein_g');
  const food = L && num(L.kcal) && L.kcal > 0 ? { eaten: num(n.kcal_in) ? n.kcal_in : 0, goal: L.kcal, left: L.kcalLeft, protein: pr ? `${Math.round(pr.v)} of ${Math.round(pr.t)} g protein` : null, share: Math.max(0, Math.min(1, (num(n.kcal_in) ? n.kcal_in : 0) / L.kcal)) } : null;
  // The ring, and both sides of the calories. Burned: the day's total, else what the watch has sent so far with its time, else what the day should come to.
  const g = Coach.dayRing(D, t, now), lv = g.x ? Coach.checks(D, g.x) : {}, bt = g.x ? lv.bt : null, P0 = g.x ? Coach.scalePos(D, g.x) : {}, tone = k => lv[k] === 'bad' ? 'red' : lv[k] === 'warn' ? 'yellow' : lv[k] === 'ok' ? 'green' : null, v = (x, f = String) => num(x) ? f(x) : '–';
  const kcal = { eaten: num(n?.kcal_in) ? n.kcal_in : 0, ...(num(n?.kcal_out) ? { burned: n.kcal_out, over: true } : num(n?.kcal_out_now) ? { burned: n.kcal_out_now, at: /^\d{1,2}:\d{2}/.exec(n.kcal_out_now_at || '')?.[0] || '' } : { burned: P?.burn ?? null, est: true }) };
  const vit = [['Sleep', v(g.x?.sleep_hours, h => Coach.hm(h * 60)), tone('sleep'), P0.sleep], ['HRV', v(g.x?.hrv_overnight_ms), tone('hrv'), P0.hrv], ['Resting HR', v(g.x?.rhr_bpm), tone('rhr'), P0.rhr], ['Bedtime', bt || '–', bt ? tone('bed') : null, P0.bed]];
  const w = D.weeks.find(x => x.start <= t && t <= x.end), W = w ? Coach.weekTotals(D, w.week) : null;
  return { t, flag: m && FLAG[m.readiness_flag] ? m.readiness_flag : null, score: m && num(m.readiness_score) ? Math.round(m.readiness_score) : null,
    today, next, hero: today.find(x => !x.done) || next[0] || null, food, ring: g, kcal, vit,
    week: W && W.ref ? { n: w.week, done: Coach.hm(W.done), of: Coach.hm(W.ref), pct: W.pct, share: Math.max(0, Math.min(1, W.done / W.ref)) } : null };
}

// ---------- drawing ----------
const kcalTxt = f => `${kc(f.eaten)} kcal eaten`;
const kc = v => Math.round(v).toString().replace(/\B(?=(\d{3})+$)/g, ',');
function txt(st, s, size, o = {}) {
  const x = st.addText(String(s));
  x.font = o.bold ? Font.boldSystemFont(size) : o.semi ? Font.semiboldSystemFont(size) : Font.systemFont(size);
  if (!o.plain) x.textColor = col(o.color || C.ink);
  x.lineLimit = o.lines || 1; x.minimumScaleFactor = o.scale || 0.75;
  return x;
}
function icon(st, name, size, color) {
  const s = SFSymbol.named(name) || SFSymbol.named('circle.fill'); s.applyFont(Font.semiboldSystemFont(size));
  const i = st.addImage(s.image); i.imageSize = new Size(size + 3, size + 3); i.resizable = true; if (color) i.tintColor = col(color);
  return i;
}
function bar(st, share, w, color, h = 6) {
  const d = new DrawContext(); d.size = new Size(w, h); d.opaque = false; d.respectScreenScale = true;
  const pill = (x, c) => { const p = new Path(); p.addRoundedRect(new Rect(0, 0, x, h), h / 2, h / 2); d.addPath(p); d.setFillColor(col(c)); d.fillPath(); };
  pill(w, C.track); if (share > 0) pill(Math.max(h, w * share), color);
  st.addImage(d.getImage()).imageSize = new Size(w, h);
}
const gap = (st, n) => st.addSpacer(n);
const line = (st, o = {}) => { const r = st.addStack(); r.centerAlignContent(); r.spacing = o.spacing ?? 6; return r; };

function flagLine(st, S, size = 14) {
  const r = line(st, { spacing: 5 });
  if (!S.flag) { txt(r, 'No morning yet', size, { color: C.mute, semi: true }); return r; }
  icon(r, FLAG[S.flag][1], size, C[S.flag]);
  txt(r, `${FLAG[S.flag][0]}${S.score != null ? ' ' + S.score : ''}`, size, { color: C[S.flag], bold: true });
  return r;
}
const when = x => [x.start, x.min, x.draft ? 'draft' : ''].filter(Boolean).join(' · ');
// One session on one or two lines: icon, name, time.
function sesLine(st, x, o = {}) {
  const r = line(st, { spacing: 8 }); if (o.drawn && Coach.SPORT_D[x.sport]) sportIcon(r, x.sport, 24); else icon(r, SYM[x.sport] || 'figure.mixed.cardio', o.size || 16, C[x.sport] || C.mute);
  const c = r.addStack(); c.layoutVertically();
  txt(c, x.title, o.size || 15, { semi: true, color: x.done ? C.mute : C.ink });
  txt(c, x.advice ? [x.start, x.advice].filter(Boolean).join(' · ') : o.day ? `${x.day} ${when(x)}`.trim() : when(x), 12, { color: x.advice ? C[o.flag] || C.yellow : C.mute, lines: x.advice ? 2 : 1 });
  r.addSpacer(); if (x.done) icon(r, 'checkmark.circle.fill', 15, C.tint);
}
function foodBlock(st, S, w) {
  const f = S.food; if (!f) { txt(st, 'No food target yet', 12, { color: C.mute }); return; }
  txt(st, kcalTxt(f), 15, { bold: true });
  gap(st, 5); bar(st, f.share, w, f.left >= 0 ? C.tint : C.yellow); gap(st, 4);
  txt(st, f.protein || `of ${kc(f.goal)}`, 12, { color: C.mute });
}
function weekBlock(st, S, w) {
  const k = S.week; if (!k) return;
  txt(st, `Week ${k.n} · ${k.pct}%`, 15, { bold: true }); gap(st, 5); bar(st, k.share, w, C.swim); gap(st, 4);
  txt(st, `${k.done} of ${k.of}`, 12, { color: C.mute });
}

function drawSmall(w, S) {
  flagLine(w, S); w.addSpacer();
  const x = S.hero;
  if (x) {
    const r = line(w, { spacing: 5 }); icon(r, SYM[x.sport] || 'figure.mixed.cardio', 14, C[x.sport] || C.mute); txt(r, `${x.day} ${x.start}`.trim(), 12, { color: C.mute, semi: true });
    gap(w, 2); txt(w, x.title, 17, { bold: true, lines: 1, scale: 0.7 });
    txt(w, x.advice || x.min || ' ', 12, { color: x.advice ? C[S.flag] : C.mute, lines: 2 });
  } else txt(w, 'Nothing planned', 15, { semi: true });
  w.addSpacer();
  if (S.food) { txt(w, kcalTxt(S.food), 13, { semi: true }); gap(w, 4); bar(w, S.food.share, 126, S.food.left >= 0 ? C.tint : C.yellow, 5); }
}
// Today's sessions first; what comes next fills the rest.
function pick(S, n) { const left = S.today.filter(x => !x.done), done = S.today.filter(x => x.done), a = [...left, ...done]; return [...a, ...S.next].slice(0, n); }
function drawMedium(w, S) {
  const r = w.addStack(); r.topAlignContent();
  const L = r.addStack(); L.layoutVertically(); L.size = new Size(174, 0);
  flagLine(L, S); gap(L, 8);
  const P = pick(S, 2); P.forEach((x, i) => { if (i) gap(L, 8); sesLine(L, x, { flag: S.flag, day: x.date !== S.t }); });
  if (!P.length) txt(L, 'Nothing planned', 15, { semi: true });
  r.addSpacer(14);
  const R = r.addStack(); R.layoutVertically(); foodBlock(R, S, 112); gap(R, 12); weekBlock(R, S, 112);
}
function drawLarge(w, S) {
  const top = w.addStack(); top.centerAlignContent(); flagLine(top, S, 17); top.addSpacer();
  w.addSpacer();
  const r = w.addStack(), a = r.addStack(); r.addSpacer(); const b = r.addStack(); a.layoutVertically(); b.layoutVertically(); foodBlock(a, S, 138); weekBlock(b, S, 138);
  w.addSpacer();
  const n = S.today.length ? Math.min(2, S.today.length) : 0;
  if (n) { txt(w, 'Today', 12, { color: C.mute, semi: true }); gap(w, 6); pick({ today: S.today, next: [] }, n).forEach((x, i) => { if (i) gap(w, 8); sesLine(w, x, { flag: S.flag }); }); w.addSpacer(); }
  if (S.next.length) { txt(w, 'Coming up', 12, { color: C.mute, semi: true }); gap(w, 6); S.next.slice(0, 5 - n - (n ? 1 : 0)).forEach((x, i) => { if (i) gap(w, 8); sesLine(w, x, { day: true }); }); }
}

// ---------- the day as a ring ----------
// Noon on top and midnight at the bottom, as in the app. Full is done, an outline is ahead, the white line is the moment of the last refresh.
const NIGHT = '#6b78ee', WORD = { green: ['Ready', 'Ready to train', '✓'], yellow: ['With care', 'Train with care', '!'], red: ['Recover', 'Recover today', '✕'] };
// iOS does not say how big the widget is, only the screen. Sides of small, and width and height of large (medium is as wide as large and as high as small).
function room() { const z = Device.screenSize(), w = Math.min(z.width, z.height), h = Math.max(z.width, z.height); return w <= 375 ? h < 700 ? [148, 321, 324] : [155, 329, 345] : w < 402 ? [158, 338, 354] : w < 414 ? [163, 350, 364] : w < 428 ? [169, 360, 376] : [170, 364, 382]; }
const mix = (a, b, p) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * p + parseInt(b.slice(i, i + 2), 16) * (1 - p)).toString(16).padStart(2, '0')).join('');
const rows = n => [...Array(n).keys()];
function fillIn(d, c, draw) { const p = new Path(); draw(p); d.addPath(p); d.setFillColor(c); d.fillPath(); }
// A sport's drawing as outlines of short lines on a square of 24. Each hole runs the other way round, or iOS would fill it.
const outlines = {};
function outline(sport) {
  if (outlines[sport]) return outlines[sport];
  const L = []; let p = null;
  for (const [, c, n] of String(Coach.SPORT_D[sport] || '').matchAll(/([MLCz])([^MLCz]*)/g)) {
    const v = (n.match(/-?[\d.]+/g) || []).map(Number);
    if (c === 'M') L.push(p = [[v[0], v[1]]]); else if (c === 'L') for (let i = 0; i < v.length; i += 2) p.push([v[i], v[i + 1]]);
    else if (c === 'C') for (let i = 0; i < v.length; i += 6) { const a = p[p.length - 1]; for (const t of [.25, .5, .75, 1]) { const u = 1 - t, at = k => u * u * u * a[k] + 3 * u * u * t * v[i + k] + 3 * u * t * t * v[i + 2 + k] + t * t * t * v[i + 4 + k]; p.push([at(0), at(1)]); } }
  }
  const area = q => q.reduce((s, [x, y], i) => { const [X, Y] = q[(i + 1) % q.length]; return s + x * Y - X * y; }, 0);
  const inside = ([x, y], q) => q.reduce((on, [a, b], i) => { const [c, e] = q[(i + 1) % q.length]; return (b > y) !== (e > y) && x < (c - a) * (y - b) / (e - b) + a ? !on : on; }, false);
  return outlines[sport] = L.map(q => (area(q) > 0) === (L.filter(o => o !== q && inside(q[0], o)).length % 2 === 0) ? q : [...q].reverse());
}
// Draws it with its middle at x, y.
const sportIn = (d, sport, x, y, size, c) => fillIn(d, c, p => outline(sport).forEach(q => { const L = q.map(([a, b]) => new Point(x + (a / 24 - .5) * size, y + (b / 24 - .5) * size)); p.move(L[0]); p.addLines(L); p.closeSubpath(); }));
function sportIcon(st, sport, size) { const d = new DrawContext(); d.size = new Size(size, size); d.opaque = false; d.respectScreenScale = true; sportIn(d, sport, size / 2, size / 2, size, col(C[sport] || C.mute)); st.addImage(d.getImage()).imageSize = new Size(size, size); }
// Light that fades from a point: circles one inside the other, each fainter than the one before.
function glow(d, x, y, R, c, a, bend = 1) { const s = 1.5; d.setLineWidth(s); for (let r = s / 2; r < R; r += s) { const q = a * (1 - r / R) ** bend; if (q < .004) break; d.setStrokeColor(col(c, q)); d.strokeEllipse(new Rect(x - r, y - r, 2 * r, 2 * r)); } }
// The app's backdrop: navy, blue light from a corner, the lines of a map, and behind the ring the morning's own colour.
function backdrop(S, W, H, x, y, R) {
  const d = new DrawContext(); d.size = new Size(W, H); d.opaque = true; d.respectScreenScale = true;
  for (let i = 0; i < H; i++) { d.setFillColor(col(mix('#080c15', '#121b2b', i / H))); d.fillRect(new Rect(0, i, W, 1)); }
  glow(d, W * .96, 0, Math.max(W, H) * .8, '#1f5cc4', .36, 1.6); glow(d, 0, H, Math.max(W, H) * .5, '#1c50a8', .2, 1.6);
  for (const [cx, cy, turn, n] of [[W * .9, H * .12, .4, 8], [W * .06, H * .86, 2.1, 6]]) for (const i of rows(n)) {
    const r = 46 + i * 19, pts = rows(61).map(j => { const t = j / 60 * 2 * Math.PI, q = r * (1 + .13 * Math.sin(3 * t + turn + i * .17) + .07 * Math.sin(5 * t - turn * 2 + i * .3)); return new Point(cx + q * 1.25 * Math.cos(t), cy + q * Math.sin(t)); });
    const p = new Path(); p.move(pts[0]); p.addLines(pts); d.addPath(p); d.setStrokeColor(col('#a9c8f5', i % 4 ? .07 : .12)); d.setLineWidth(i % 4 ? .7 : 1); d.strokePath();
  }
  const c = S.flag ? C[S.flag] : S.ring.T ? NIGHT : null; if (c) glow(d, x, y, R * .78, c, .27, 1.15);
  return d.getImage();
}
function ringImage(S, R, W = R) {
  const { DIAL, CAP } = Coach, k = R / 292, ox = W / 2, d = new DrawContext(); d.size = new Size(W, R); d.opaque = false; d.respectScreenScale = true;
  const ang = m => (m / 1440 * 360 + 180) * Math.PI / 180, P = (m, r) => new Point(ox + r * k * Math.sin(ang(m)), R / 2 - r * k * Math.cos(ang(m)));
  const path = (pts, c, w) => { if (!w) return fillIn(d, col(c), p => { p.move(pts[0]); p.addLines(pts); p.closeSubpath(); }); const p = new Path(); p.move(pts[0]); p.addLines(pts); d.addPath(p); d.setStrokeColor(col(c)); d.setLineWidth(w); d.strokePath(); };
  const dot = (q, r, c) => { d.setFillColor(col(c)); d.fillEllipse(new Rect(q.x - r, q.y - r, 2 * r, 2 * r)); };
  // A band from a to b with round ends, as one outline of short lines.
  const pill = (a, b, w, c) => {
    const A = a + CAP, B = Math.max(A + 1, b - CAP), h = w / 2, n = Math.max(2, Math.ceil((B - A) / 8)), arc = rows(n + 1).map(i => A + (B - A) * i / n), end = (m, s) => { const [q, out] = [P(m, DIAL.r), P(m, DIAL.r + h)], a0 = Math.atan2(out.y - q.y, out.x - q.x); return rows(13).map(i => new Point(q.x + h * k * Math.cos(a0 + s * Math.PI * i / 12), q.y + h * k * Math.sin(a0 + s * Math.PI * i / 12))); };
    path([...arc.map(m => P(m, DIAL.r + h)), ...end(B, 1), ...arc.reverse().map(m => P(m, DIAL.r - h)), ...end(A, -1).reverse()], c);
  };
  const o = DIAL.r * k; d.setStrokeColor(col('#ffffff', .075)); d.setLineWidth(28 * k); d.strokeEllipse(new Rect(ox - o, R / 2 - o, 2 * o, 2 * o));
  const step = R < 120 ? 30 : 20, on = C[S.flag] || '#8f98a8'; for (let m = 0; m < 1440; m += step) path([P(m, 103), P(m, 110)], m <= S.ring.now ? on : '#465064', Math.max(.9, 2.2 * k));
  const put = (a, b, did, c) => { pill(a, b, 29, '#151d2a'); pill(a, b, 24, c); if (!did) pill(a + 1, b - 1, R < 120 ? 17 : 20, mix(c, '#111926', .2)); };
  const { night: n, T } = S.ring;
  if (n) {
    put(n.a, n.b, !T, NIGHT);
    if (!T) { // a night that was slept gets lighter towards the morning
      const A = n.a + CAP, B = Math.max(A + 1, n.b - CAP), N = 28, c = i => mix('#8b97ff', '#4b57c9', i / N); dot(P(A, DIAL.r), 12 * k, c(0)); dot(P(B, DIAL.r), 12 * k, c(N));
      for (const i of rows(N)) { const a = A + (B - A) * i / N, b = A + (B - A) * Math.min(N, i + 1.3) / N; path([P(a, DIAL.r + 12), P((a + b) / 2, DIAL.r + 12), P(b, DIAL.r + 12), P(b, DIAL.r - 12), P((a + b) / 2, DIAL.r - 12), P(a, DIAL.r - 12)], c(i)); }
    }
    const q = P(n.a + CAP, DIAL.r), z = 15 * k / 24, arc = (x, y, a, b) => rows(21).map(i => { const t = (a + (b - a) * i / 20) * Math.PI / 180; return new Point(q.x + (x + 8.5 * Math.cos(t) - 12) * z, q.y + (y + 8.5 * Math.sin(t) - 12) * z); });
    path([...arc(11.82, 12.18, 15.8, 254.2), ...arc(17.68, 6.32, 195.8, 74.2)], '#eef0ff'); // the moon: a circle with a bite out of it
  }
  S.ring.S.forEach(p => { const c = C[p.s.sport] || C.mute, q = P((p.a + p.b) / 2, DIAL.r); put(p.a, p.b, p.did, c); if (R > 120 && Coach.SPORT_D[p.s.sport]) sportIn(d, p.s.sport, q.x, q.y, 17 * k, col(p.did ? '#0a101a' : c)); });
  if (R > 160) { d.setFont(Font.semiboldSystemFont(13 * k)); d.setTextColor(col('#8f98a8')); d.setTextAlignedCenter(); [0, 6, 12, 18].forEach(h => { const q = P(h * 60, 89); d.drawTextInRect(String(h), new Rect(q.x - 15, q.y - 8 * k, 30, 18 * k)); }); }
  const hand = (a, b, c, w) => { path([P(S.ring.now, a), P(S.ring.now, b)], c, w); dot(P(S.ring.now, a), w / 2, c); dot(P(S.ring.now, b), w / 2, c); };
  hand(99, 143, '#0f1620', 8 * k); hand(99, 143, '#ffffff', Math.max(2, 3.4 * k));
  return d.getImage();
}
// Where a number stands between red, yellow and green, as in the app. Bedtime has no red.
function scaleImg(st, p, lv, w, two) {
  const d = new DrawContext(), h = 11, seg = (a, b, c) => fillIn(d, col(c, .55), q => q.addRoundedRect(new Rect(a * w, h / 2 - 2, (b - a) * w, 4), 1.5, 1.5)); d.size = new Size(w, h); d.opaque = false; d.respectScreenScale = true;
  if (two) seg(0, .44, C.yellow); else { seg(0, .24, C.red); seg(.26, .44, C.yellow); } seg(.46, 1, C.green);
  if (p != null) { const x = Math.max(5.5, Math.min(w - 5.5, p * w)); for (const [r, c] of [[5.5, '#10171f'], [4, C[lv || 'green']]]) { d.setFillColor(col(c)); d.fillEllipse(new Rect(x - r, h / 2 - r, 2 * r, 2 * r)); } }
  st.addImage(d.getImage()).imageSize = new Size(w, h);
}
const mid = (st, f) => { const r = line(st, { spacing: 3 }); r.addSpacer(); f(r); r.addSpacer(); };
function ringMid(b, S, R) {
  const w = WORD[S.flag], left = S.ring.left; b.layoutVertically(); b.addSpacer();
  mid(b, r => txt(r, left ? Coach.hm(left) : S.score ?? (w ? w[2] : '–'), R * (left ? .17 : .25), { semi: true }));
  mid(b, r => txt(r, left ? R < 120 ? 'left' : 'if you sleep now' : !w ? R < 120 ? 'No data' : 'No morning yet' : `${w[2]} ${w[R > 160 ? 1 : 0]}`, Math.max(9, R * .066), { semi: true, color: w ? C[S.flag] : C.mute })); b.addSpacer();
}
function ringBlock(st, S, R) { const b = st.addStack(); b.size = new Size(R, R); b.backgroundImage = ringImage(S, R); ringMid(b, S, R); }
// One of the morning's numbers: its mark, its place on the scale, and a tint behind it in its colour.
function vital(st, [l, v, f, p], right, w) {
  const b = st.addStack(), row = (g, fn) => { const q = line(b, { spacing: g }); if (right) q.addSpacer(); fn(q); }; b.layoutVertically(); b.setPadding(6, 7, 5, 7); b.cornerRadius = 13; if (f) b.backgroundColor = col(C[f], f === 'green' ? .11 : .15);
  row(3, q => { if (f && f !== 'green') txt(q, WORD[f][2], 11, { bold: true, color: C[f] }); txt(q, l, 11, { color: C.mute }); }); row(0, q => txt(q, v, 19, { semi: true })); gap(b, 1); scaleImg(line(b), p, f, w - 14, l === 'Bedtime'); // with no spacer beside it: iOS gives each at least 8, and the bar fills its tile
}
// Eaten and burned, side by side. The time beside burned is the watch's last sync: the number is as old as that.
function kcalPair(st, S, W, size, o = {}) {
  const K = S.kcal, r = st.addStack(); r.topAlignContent();
  const one = (v, ic, c, l, sub) => { const x = r.addStack(); x.layoutVertically(); x.size = new Size(W / 2, 0); const q = line(x, { spacing: 0 }); if (o.mid) q.addSpacer(); txt(q, v, size, { semi: true, color: sub === null ? C.mute : C.ink, scale: .6 }); q.addSpacer();
    const z = line(x, { spacing: 3 }); if (o.mid) z.addSpacer(); icon(z, ic, size * .5, c); txt(z, l, Math.max(10, size * .52), { color: C.mute, scale: .7 }); z.addSpacer(); if (sub) { const y = line(x); if (o.mid) y.addSpacer(); txt(y, sub, 10, { color: C.mute }); y.addSpacer(); } };
  one(kc(K.eaten), ICO.eat, C.green, o.mid ? 'eaten' : 'kcal eaten');
  one(K.burned == null ? '–' : (K.est ? '~' : '') + kc(K.burned), ICO.burn, C.bike, K.est ? 'to burn' : o.mid ? 'burned' : 'kcal burned', K.est ? null : o.mid || o.bare ? '' : K.at ? `synced ${K.at}` : '');
}
// What was eaten against the day's target, never what is left.
function eatenLine(st, S, W, sync) {
  const f = S.food, K = S.kcal; if (K.over) { const b = Math.round(K.eaten - K.burned); return txt(st, Math.abs(b) < 50 ? 'As much as you burned' : `${kc(Math.abs(b))} kcal ${b < 0 ? 'under' : 'over'} what you burned`, 11, { color: C.mute }); }
  if (!f) return; bar(st, f.share, W, f.left >= 0 ? C.tint : C.yellow); gap(st, 4); const r = line(st); txt(r, `${kc(f.eaten)} eaten of about ${kc(f.goal)}`, 11, { color: C.mute }); r.addSpacer(); if (sync && S.kcal.at) txt(r, `synced ${S.kcal.at}`, 11, { color: C.mute });
}
// What is next: today's session, from 16:00 the night, else the next session.
function nextLine(st, S) {
  if (S.old) return txt(st, S.old, 11, { color: C.yellow, lines: 2 });
  const T = S.ring.T, x = S.hero; if (x && (x.date === S.t || !T)) return sesLine(st, x, { flag: S.flag, day: x.date !== S.t, size: 14, drawn: true });
  if (T) { const r = line(st, { spacing: 8 }); icon(r, ICO.bed, 14, NIGHT); const c = r.addStack(); c.layoutVertically(); txt(c, `In bed by ${T.bed}`, 14, { semi: true }); txt(c, `up at ${T.wake}`, 12, { color: C.mute }); r.addSpacer(); }
}
function drawRing(w, S, fam) {
  const [s, W, H] = room();
  if (fam === 'small') { const R = s - 62; w.backgroundImage = backdrop(S, s, s, s / 2, 11 + R / 2, R); w.setPadding(11, 10, 11, 10); mid(w, r => ringBlock(r, S, R)); w.addSpacer(); return kcalPair(w, S, s - 20, 15, { mid: true }); }
  if (fam === 'medium') {
    const R = s - 24, L = W - 28 - R - 16, r = w.addStack(); w.backgroundImage = backdrop(S, W, s, 13 + R / 2, s / 2, R); w.setPadding(12, 13, 12, 15); r.centerAlignContent(); ringBlock(r, S, R); r.addSpacer(16);
    const c = r.addStack(); c.layoutVertically(); c.size = new Size(L, R); kcalPair(c, S, L, 20); gap(c, 7); eatenLine(c, S, L); c.addSpacer(); return nextLine(c, S);
  }
  // The ring takes the whole width, so the four numbers stand in its corners.
  const A = W - 20, R = Math.min(A - 2 * 65, H - 160), side = 74, r = w.addStack(), V = (i, right) => { const c = r.addStack(); c.layoutVertically(); c.size = new Size(side, R); vital(c, S.vit[i], right, side); c.addSpacer(); vital(c, S.vit[i + 2], right, side); };
  w.backgroundImage = backdrop(S, W, H, W / 2, 12 + R / 2, R); w.setPadding(12, 10, 12, 10); r.size = new Size(A, R); r.backgroundImage = ringImage(S, R, A); V(0); const m = r.addStack(); m.size = new Size(A - 2 * side, R); ringMid(m, S, R); V(1, true); w.addSpacer();
  const c = w.addStack(), I = A - 24; c.layoutVertically(); c.setPadding(9, 12, 9, 12); c.cornerRadius = 16; c.backgroundColor = col('#ffffff', .06); c.borderWidth = .5; c.borderColor = col('#ffffff', .1);
  kcalPair(c, S, I, 22, { bare: true }); gap(c, 6); eatenLine(c, S, I, true); w.addSpacer(); const n = w.addStack(); n.setPadding(0, 12, 0, 12); nextLine(n, S);
}
// Lock Screen: iOS draws these in one colour.
function drawLock(w, S, fam) {
  const x = S.hero, p = { plain: true };
  if (fam === 'accessoryInline') { txt(w, x ? `${x.title}${x.start ? ' ' + x.start : ''}` : S.food ? kcalTxt(S.food) : 'Nothing planned', 13, p); return; }
  if (fam === 'accessoryCircular') {
    w.addAccessoryWidgetBackground = true;
    const a = line(w); a.addSpacer(); txt(a, S.score != null ? S.score : '–', 20, { ...p, bold: true }); a.addSpacer();
    const b = line(w); b.addSpacer(); txt(b, S.flag ? FLAG[S.flag][0] : 'Ready', 9, { ...p, semi: true }); b.addSpacer(); return;
  }
  txt(w, S.flag ? `${FLAG[S.flag][0]}${S.score != null ? ' ' + S.score : ''}` : 'No morning yet', 13, { ...p, semi: true });
  txt(w, x ? `${x.title}` : 'Nothing planned', 15, { ...p, bold: true });
  txt(w, [x ? `${x.day !== 'Today' ? x.day.slice(0, 3) + ' ' : ''}${x.start}` : '', S.food ? kcalTxt(S.food) : ''].filter(Boolean).join(' · '), 12, p);
}
function message(w, head, sub) { w.addSpacer(); txt(w, head, 15, { bold: true, lines: 2 }); gap(w, 4); txt(w, sub, 12, { color: C.mute, lines: 4 }); w.addSpacer(); }

async function build(fam, ring = RING) {
  const w = new ListWidget(), lock = /^accessory/.test(fam); w.url = SITE;
  w.refreshAfterDate = new Date(Date.now() + MINUTES * 60000);
  const plain = () => { const g = new LinearGradient(); g.colors = [col(C.bg2), col(C.bg1)]; g.locations = [0, 1]; w.backgroundGradient = g; w.setPadding(14, 16, 14, 16); }; // the ring has a picture behind it, and a gradient would cover it
  if (!lock && !ring) plain();
  try {
    const got = await loadData();
    if (got.locked) { if (!lock) plain(); w.url = 'scriptable:///run/' + encodeURIComponent(Script.name()); if (lock) txt(w, 'Open Scriptable', 13, { plain: true }); else message(w, 'Password needed', 'Tap here and enter the dashboard password.'); return w; }
    const S = summary(got.data, new Date(), got.feed);
    const old = Date.now() - got.at > 3 * 3600000 ? `Offline. Data from ${new Date(got.at).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}` : ''; S.old = old;
    if (lock) drawLock(w, S, fam); else { (ring ? drawRing : fam === 'small' ? drawSmall : fam === 'medium' ? drawMedium : drawLarge)(w, S, fam);
      if (old && !ring && fam !== 'small') { gap(w, 4); txt(w, old, 11, { color: C.yellow }); } }
  } catch (e) { console.error(e); if (!lock) plain(); if (lock) txt(w, 'No connection', 13, { plain: true }); else message(w, 'Can’t load the data', 'It tries again by itself in a while.'); }
  return w;
}

// ---------- run ----------
async function askPassword() {
  const a = new Alert(); a.title = 'Dashboard password'; a.message = 'The same password as on the website. It stays in this iPhone’s Keychain.';
  a.addSecureTextField('Password'); a.addAction('Save'); a.addCancelAction('Cancel');
  if (await a.presentAlert() === -1) return false;
  const v = a.textFieldValue(0); if (!v) return false;
  Keychain.set(KEY, v); const got = await loadData().catch(() => ({ failed: true }));
  if (!got.locked && !got.failed) return true;
  const b = new Alert(); b.title = got.locked ? 'Wrong password' : 'No connection'; b.message = got.locked ? 'It was not saved. Run the script again to retry.' : 'The password is saved. Check the connection and run the script again.'; b.addAction('OK'); await b.presentAlert(); return false;
}
async function main() {
  if (config.runsInWidget) { Script.setWidget(await build(config.widgetFamily || 'small')); return Script.complete(); }
  if (!Keychain.contains(KEY) && !await askPassword()) return Script.complete();
  const a = new Alert(); a.title = 'Training widget'; a.message = 'The password works. Now add a Scriptable widget to the Home Screen and choose this script.';
  ['Preview small', 'Preview medium', 'Preview large', 'Ring: small', 'Ring: medium', 'Ring: large', 'Change password'].forEach(x => a.addAction(x)); a.addCancelAction('Done');
  const i = await a.presentSheet();
  const fam = ['small', 'medium', 'large'][i % 3]; if (i === 6) await askPassword(); else if (i >= 0) await (await build(fam, i > 2))[{ small: 'presentSmall', medium: 'presentMedium', large: 'presentLarge' }[fam]]();
  Script.complete();
}
await main();
