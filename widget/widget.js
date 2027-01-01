// The widget itself. widget/phone.js, the small script on the phone, brings this file together with config.js, coach.js, plan.js and feed.js, and runs them as one.
// It shows what the app shows, worked out by the same code: the morning, today's sessions and the next ones, food, and the week.
const KEY = 'training_widget_read_password';
const MINUTES = 20; // how soon iOS may refresh it again; iOS decides the exact moment

const col = h => new Color(h);
const C = { bg1: '#0b111c', bg2: '#141d2c', ink: '#f5f7fa', mute: '#a7b0be', track: '#2a3445', tint: '#30d158', green: '#30d158', yellow: '#ffd60a', red: '#ff453a',
  run: '#ff375f', bike: '#ff9f0a', swim: '#64d2ff', rings: '#da8fff', strength: '#da8fff', hike: '#a8d65c', climb: '#d9a679', mobility: '#66d4cf' };
const SYM = { run: 'figure.run', bike: 'figure.outdoor.cycle', swim: 'figure.pool.swim', rings: 'dumbbell.fill', strength: 'dumbbell.fill', hike: 'figure.hiking', climb: 'figure.climbing', mobility: 'figure.flexibility' };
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
  Feed.read(D, t, { feed }); // the same reading of the data as in the app: rows put right, what nobody wrote filled in, the app's draft when the coach has written no week
  const m = D.daily.find(x => x.date === t) || null, y = D.daily.find(x => x.date === Coach.shift(t, -1));
  const day = d => d === t ? 'Today' : d === tom ? 'Tomorrow' : Coach.pd(d).toLocaleDateString('en-GB', { weekday: 'long' });
  const row = s => {
    const own = s.date === t && m ? Coach.ownChoice(s, m.readiness_flag) : false;
    const a = s.date === t && m && !own ? Coach.adjust(D, s, m.readiness_flag, { planChange: m.flag_said ? null : m.plan_change, redBefore: y?.readiness_flag === 'red' }) : null;
    const done = s.status === 'done', min = done ? Coach.sesMin(s) ?? s.planned_min : s.planned_min;
    return { date: s.date, day: day(s.date), sport: s.sport, title: String(s.title || 'Session').replace(/\s*\((quality|extra)\)/i, '').trim(), start: s.start || '', min: num(min) ? Coach.hm(min) : '', done, key: Coach.isKey(s), draft: !!s.draft, advice: a ? a.head : '' };
  };
  const today = D.sessions.filter(s => s.date === t && s.status !== 'skipped').map(row);
  const next = D.sessions.filter(s => s.date > t && s.status === 'planned').slice(0, 6).map(row);
  const n = m?.nutrition, L = n ? Coach.leftToEat(n) : null, P = n ? Coach.foodPlan(n) : null, pr = L?.macros.find(x => x.k === 'protein_g');
  const food = L && num(L.kcal) && L.kcal > 0 ? { eaten: num(n.kcal_in) ? n.kcal_in : 0, goal: L.kcal, left: L.kcalLeft, protein: pr ? `${Math.round(pr.v)} of ${Math.round(pr.t)} g protein` : null, share: Math.max(0, Math.min(1, (num(n.kcal_in) ? n.kcal_in : 0) / L.kcal)) } : null;
  const w = D.weeks.find(x => x.start <= t && t <= x.end), W = w ? Coach.weekTotals(D, w.week) : null;
  return { t, flag: m && FLAG[m.readiness_flag] ? m.readiness_flag : null, score: m && num(m.readiness_score) ? Math.round(m.readiness_score) : null,
    today, next, hero: today.find(x => !x.done) || next[0] || null, food,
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
  const r = line(st, { spacing: 8 }); icon(r, SYM[x.sport] || 'figure.mixed.cardio', o.size || 16, C[x.sport] || C.mute);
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

async function build(fam) {
  const w = new ListWidget(), lock = /^accessory/.test(fam); w.url = SITE;
  w.refreshAfterDate = new Date(Date.now() + MINUTES * 60000);
  if (!lock) { const g = new LinearGradient(); g.colors = [col(C.bg2), col(C.bg1)]; g.locations = [0, 1]; w.backgroundGradient = g; w.setPadding(14, 16, 14, 16); }
  try {
    const got = await loadData();
    if (got.locked) { w.url = 'scriptable:///run/' + encodeURIComponent(Script.name()); if (lock) txt(w, 'Open Scriptable', 13, { plain: true }); else message(w, 'Password needed', 'Tap here and enter the dashboard password.'); return w; }
    const S = summary(got.data, new Date(), got.feed);
    if (lock) drawLock(w, S, fam); else { (fam === 'small' ? drawSmall : fam === 'medium' ? drawMedium : drawLarge)(w, S);
      if (fam !== 'small' && Date.now() - got.at > 3 * 3600000) { gap(w, 4); txt(w, `Offline. Data from ${new Date(got.at).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}`, 11, { color: C.yellow }); } }
  } catch (e) { console.error(e); if (lock) txt(w, 'No connection', 13, { plain: true }); else message(w, 'Can’t load the data', 'It tries again by itself in a while.'); }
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
  ['Preview small', 'Preview medium', 'Preview large', 'Change password'].forEach(x => a.addAction(x)); a.addCancelAction('Done');
  const i = await a.presentSheet();
  if (i === 0) await (await build('small')).presentSmall(); else if (i === 1) await (await build('medium')).presentMedium(); else if (i === 2) await (await build('large')).presentLarge(); else if (i === 3) await askPassword();
  Script.complete();
}
await main();
