// Notifications, from Garmin's script to the phone: when it sends, how it signs, what the phone says, and a real push in a real browser.
// Needs Playwright:  NODE_PATH=$(npm root -g) node test/notes.js      Nothing leaves this computer.
const fs = require('fs'), path = require('path'), vm = require('vm'), http = require('http'), crypto = require('crypto'), assert = require('assert'), { chromium } = require('playwright');
process.env.TZ = 'Asia/Jerusalem'; // the phone's clock, here and in the browser
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), DAY = '2027-03-02', PW = 'open sesame', plain = x => JSON.parse(JSON.stringify(x));
const ctx = { window: {}, console, Intl }; vm.createContext(ctx); vm.runInContext(['sample.js', 'coach.js', 'plan.js', 'feed.js', 'notes.js'].map(read).join('\n') + ';Object.assign(this, { Coach, Plan, Feed, Notes });', ctx);
const { Coach: C, Feed: F, Notes: N } = ctx, sample = (day = DAY) => plain(ctx.window.makeSample(day)), at = (d, h, m = 0) => new Date(+d.slice(0, 4), d.slice(5, 7) - 1, +d.slice(8), h, m);
const jobs = []; let good = 0, bad = 0; const t = (what, f) => jobs.push((async () => { try { await f(); good++; } catch (e) { bad++; console.log(`FAIL ${what}\n     ${String(e.stack).split('\n').slice(0, 7).join('\n     ')}`); } })());

// ---------- Garmin's script, in a stand-in for Apps Script ----------
// Only the notifications: Garmin itself is not asked, its rows are put into the tabs by hand.
function script(o = {}) {
  const P = { PASSWORD: PW, SHEET_ID: 'S', LAST_OK: '2027-03-02T05:00:00Z', BROKEN: '[]', ...o.props }, sent = [], cache = {}; let clock = +at(DAY, 7), answer = 201;
  class Now extends Date { constructor(...a) { a.length ? super(...a) : super(clock); } static now() { return clock; } }
  class Tab { constructor(R) { this.R = R; } getLastRow() { return this.R.length; } getDataRange() { return { getValues: () => this.R }; } getRange(r, c, n, k) { return { getValues: () => this.R.slice(r - 1, r - 1 + n).map(x => x.slice(c - 1, c - 1 + k)) }; } }
  const HEAD = ['id', 'start', 'what', 'json', 'read_at'], tabs = { g_days: new Tab([HEAD]), g_acts: new Tab([HEAD]), meta: new Tab([['{"a":1}']]), sessions: new Tab([['json'], ...(o.sessions || []).map(s => [JSON.stringify(s)])]), daily: new Tab([['json']]) };
  const g = { Date: Now, console, BigInt, PropertiesService: { getScriptProperties: () => ({ getProperty: k => P[k] ?? null, setProperty: (k, v) => { P[k] = String(v); }, deleteProperty: k => { delete P[k]; } }) }, CacheService: { getScriptCache: () => ({ get: k => cache[k] ?? null, put: (k, v) => { cache[k] = String(v); } }) }, LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    SpreadsheetApp: { openById: () => ({ getSheetByName: n => tabs[n] || null }), flush() {} }, ContentService: { MimeType: {}, createTextOutput: s => ({ s, setMimeType() { return this; } }) },
    UrlFetchApp: { fetch: () => { throw new Error('Garmin is not here'); }, fetchAll: L => L.map(q => { sent.push(q); return { getResponseCode: () => answer }; }) },
    Utilities: { DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, getUuid: () => crypto.randomUUID(), computeDigest: (a, s) => [...crypto.createHash('sha256').update(s, 'utf8').digest()].map(b => b > 127 ? b - 256 : b), base64EncodeWebSafe: x => Buffer.from(typeof x === 'string' ? x : x.map(b => b & 255)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
      formatDate: (d, z, f) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: z, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(+d)).map(x => [x.type, x.value])); return f.replace('yyyy', p.year).replace('MM', p.month).replace('dd', p.day).replace('HH', p.hour === '24' ? '00' : p.hour).replace('mm', p.minute); } } };
  vm.createContext(g); vm.runInContext(read('server/garmin-feed.gs') + ';Object.assign(this, { doPost, told_ });', g);
  const put = (tab, id, x) => { const R = tabs[tab].R, i = R.findIndex(r => r[0] === id), row = [id, '', '', JSON.stringify(x), new Date(clock).toISOString()]; i < 0 ? R.push(row) : R[i] = row; };
  return { P, sent, ask: q => JSON.parse(g.doPost({ postData: { contents: JSON.stringify({ password: PW, ...q }) } }).s), tick: (h, m = 0, d = DAY) => { clock = +at(d, h, m); const n = sent.length; if (!o.down) P.LAST_OK = new Date(clock).toISOString(); g.told_(false); return sent.length - n; }, look: () => g.told_(true), code: c => { answer = c; }, day: (x, d = DAY) => put('g_days', d, { date: d, ...x }), act: (id, x = {}) => put('g_acts', id, { id, date: DAY, type: 'running', sec: 2400, ...x }), pings: () => JSON.parse(P.TOLD || '{}').pings || [], said: () => (JSON.parse(P.TOLD || '{}').pings || []).map(p => p.id ? `${p.kind}:${p.id}` : p.kind) };
}
const TO = 'https://web.push.apple.com/QAbc', ALL = ['morning', 'done', 'evening', 'data'], on = (s, kinds = ALL, to = TO) => assert.equal(s.ask({ action: 'phone', on: to, kinds, site: 'https://me.example/app/' }).ok, true), NIGHT = { sleep_hours: 7.2, rhr_bpm: 50, hrv_overnight_ms: 50, sync_local: `${DAY} 06:50` };

t('a push is empty, signed with our own key, and only for a push service', () => {
  const s = script(), { key } = s.ask({ action: 'phone' }); assert.equal(s.ask({ action: 'phone' }).key, key); assert.equal(s.ask({ action: 'phone', password: 'x' }).error, 'unauthorized');
  for (const to of ['https://evil.example/x', 'https://web.push.apple.com.evil.example/x', 'http://web.push.apple.com/x', 5]) assert.equal(s.ask({ action: 'phone', on: to, kinds: ALL }).error, 'address');
  on(s); assert.equal(s.ask({ action: 'phone', test: 'https://web.push.apple.com/other' }).ok, false); assert.equal(s.ask({ action: 'phone', test: TO }).ok, true); assert.equal(s.sent.length, 1);
  const q = s.sent[0], [, jwt, k] = /^vapid t=([^,]+), k=(.+)$/.exec(q.headers.Authorization), [h, b, sig] = jwt.split('.'), pub = Buffer.from(k, 'base64url'); assert.equal(k, key); assert.equal(q.payload, ''); assert.equal(pub.length, 65); assert.equal(pub[0], 4);
  const jwk = { kty: 'EC', crv: 'P-256', x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33).toString('base64url') }; assert.ok(crypto.verify('sha256', Buffer.from(`${h}.${b}`), { key: crypto.createPublicKey({ key: jwk, format: 'jwk' }), dsaEncoding: 'ieee-p1363' }, Buffer.from(sig, 'base64url')));
  const body = JSON.parse(Buffer.from(b, 'base64url')); assert.equal(body.aud, 'https://web.push.apple.com'); assert.equal(body.sub, 'https://me.example/app/'); assert.ok(body.exp * 1000 - +at(DAY, 7) <= 864e5);
  assert.ok(!JSON.stringify(s.ask({ action: 'feed' })).includes(s.P.PUSH_KEY)); assert.ok(!JSON.stringify(s.ask({ action: 'phone' })).includes(s.P.PUSH_KEY));
});
t('the morning is told once, when the night is complete, or a round later without its HRV', () => {
  const s = script(); on(s); assert.equal(s.tick(6), 0); s.day(NIGHT); assert.equal(s.tick(7), 1); assert.equal(s.tick(7, 15), 0); assert.deepEqual(s.said(), ['morning']);
  const h = script(); on(h); h.day({ ...NIGHT, hrv_overnight_ms: undefined }); assert.equal(h.tick(7), 0); assert.equal(h.tick(7, 15), 1);
  const late = script(); on(late); assert.equal(late.tick(14), 0); late.day(NIGHT); assert.equal(late.tick(14, 15), 0); assert.ok(!late.said().includes('morning'));
  const two = script(); on(two); two.day(NIGHT); two.tick(7); two.day({ ...NIGHT, sync_local: '2027-03-03 06:50' }, '2027-03-03'); assert.equal(two.tick(7, 0, '2027-03-03'), 1);
});
t('a workout is told once; what came in while you were looking, short or not a sport, is not', () => {
  const s = script(); s.act('1'); s.day(NIGHT); on(s); assert.equal(s.tick(8), 0); s.act('2'); s.act('3', { type: 'lap_swimming' }); assert.equal(s.tick(9), 1); assert.deepEqual(s.said(), ['done:2', 'done:3']); assert.equal(s.tick(9, 15), 0);
  s.act('4', { sec: 300 }); s.act('5', { type: 'breathwork' }); s.act('6', { date: '2027-02-20' }); s.act('61', { type: 'e_bike_fitness' }); assert.equal(s.tick(10), 0); s.act('7'); s.look(); assert.equal(s.tick(11), 0); s.act('8', { type: 'indoor_cycling' }); assert.equal(s.tick(12), 1); assert.equal(s.tick(3, 0, '2027-03-03'), 0);
});
t('the evening comes at 21:00, when there is something to say', () => {
  const run = (sessions, d = DAY, h = 21) => { const s = script({ sessions }); on(s); s.day(NIGHT, d); s.look(); s.tick(20, 45, d); return s.tick(h, 5, d); }, S = (date, status = 'planned') => ({ date, status }), later = S('2027-03-20');
  assert.equal(run([S(DAY), later]), 1); assert.equal(run([S('2027-03-03'), later]), 1); assert.equal(run([S(DAY, 'done'), later]), 0); assert.equal(run([S(DAY, 'done')]), 1); assert.equal(run([later], '2027-03-06'), 1); assert.equal(run([S(DAY), later], DAY, 23), 0);
  const s = script({ sessions: [S(DAY)] }); on(s); s.day(NIGHT); s.look(); assert.equal(s.tick(21), 1); assert.equal(s.tick(21, 15), 0);
});
t('data that stops: the watch in the morning, Garmin after six hours, a cell that stays broken', () => {
  const w = script(); on(w); w.day({ sync_local: '2027-03-01 23:10' }); assert.equal(w.tick(10), 0); assert.equal(w.tick(10, 30), 1); assert.equal(w.tick(10, 45), 0); assert.deepEqual(w.said(), ['data:sync']);
  const no = script(); on(no); no.day({ sync_local: `${DAY} 09:00` }); assert.equal(no.tick(10, 30), 0); // it synced, it was only not worn at night
  const g = script({ down: true, props: { LAST_OK: at(DAY, 7).toISOString() } }); on(g); g.day(NIGHT); g.look(); assert.equal(g.tick(12), 0); assert.equal(g.tick(13, 30), 1); assert.equal(g.tick(14), 0); assert.deepEqual(g.said(), ['data:garmin']);
  const c = script(); on(c); c.day(NIGHT); c.look(); c.tick(9); c.P.BROKEN = '[{"tab":"daily","row":4}]'; assert.equal(c.tick(9, 15), 0); assert.equal(c.tick(9, 30), 1); assert.equal(c.tick(9, 45), 0); assert.deepEqual(c.said(), ['data:sheet']);
});
t('each phone gets its own kinds, and one that took its address back is forgotten', () => {
  const s = script(); on(s, ['done']); on(s, ALL, `${TO}2`); s.day(NIGHT); assert.equal(s.tick(7), 1); assert.equal(s.sent[0].url, `${TO}2`); s.act('1'); s.code(410); assert.equal(s.tick(8), 2); assert.equal(s.P.PHONES, '[]'); assert.equal(s.tick(9), 0);
  on(s); s.code(500); s.act('2'); s.tick(10); assert.equal(JSON.parse(s.P.PHONES).length, 1); s.ask({ action: 'phone', off: TO }); assert.equal(s.P.PHONES, '[]'); for (let i = 0; i < 7; i++) on(s, ALL, TO + i); assert.equal(JSON.parse(s.P.PHONES).length, 4);
});

// ---------- the words ----------
const words = (kind, D, d, h, o = {}) => { F.read(D, d, { now: h * 60 + 5, ...o.read }); const r = N.say(kind, D, { t: d, now: h * 60 + 5, at: at(d, h, 5), ...o }); assert.ok(r.title && r.title.length < 60, r.title); assert.doesNotMatch(`${r.title}\n${r.body}`, /undefined|NaN|null|\[object|\.\.|:\s*$|,\s*$/m); assert.ok(r.body.split('\n').length <= 5); return r; };
t('every kind has words on every day of a season, written or not', () => {
  for (const cut of [false, true]) for (let i = 0; i < 28; i++) { const d = C.shift('2027-02-14', i), D = () => { const D = sample(d); if (cut) D.sessions = D.sessions.filter(s => s.date < C.shift(d, -2)); return D; }; words('morning', D(), d, 7); words('evening', D(), d, 21); for (const id of ['sync', 'garmin', 'sheet']) words('data', D(), d, 11, { id, last: '2027-02-01T05:00:00Z' }); const X = D(), L = X.sessions.filter(s => s.status === 'done' && s.actual).slice(-8); L.forEach((s, k) => { s.actual.garmin_id = `g${k}`; }); L.forEach((s, k) => { const r = words('done', plain(X), d, 20, { id: `g${k}` }); assert.match(r.title, / done: /); assert.match(r.open, /^s:/); }); }
  assert.match(words('done', sample(), DAY, 20, { id: 'nobody' }).title, /new workout/i);
});
t('a red morning: the colour, why, what is left of the session, and the food for that', () => {
  const SAT = '2027-03-06', D = sample(SAT), m = D.daily.find(x => x.date === SAT); Object.assign(m, { sleep_hours: 4.2, sleep_score: 42, readiness_flag: null, readiness_score: null }); D.sessions = D.sessions.filter(s => s.date !== SAT || s.sport === 'run');
  const r = words('morning', D, SAT, 7), g = words('morning', sample(SAT), SAT, 7); assert.match(r.title, /^Red morning · \d+$/); assert.match(r.body, /^08:00 Long run: up to 39 min easy, or rest\.\n/); assert.match(r.body, /Sleep score 42/); assert.match(g.title, /^Green morning · \d+$/); assert.match(g.body, /^08:00 Long run, \d+ min\./);
  const kcal = x => +/Food: about ([\d,]+) kcal/.exec(x.body)[1].replace(',', ''); assert.ok(kcal(r) < kcal(g));
});
t('the evening: what is missing and why, then tomorrow. Nothing missing: tomorrow is the headline', () => {
  const SAT = '2027-03-06', feed = y => ({ from: SAT, days: [{ date: SAT, sleep_hours: 7.8, sleep_score: 85, sync_local: y }], acts: [], broken: [] });
  const a = words('evening', sample(SAT), SAT, 21, { read: { feed: feed(`${SAT} 20:41`) } }); assert.equal(a.title, 'Long run not logged today'); assert.match(a.body, /^It was planned for 08:00\.\n/); assert.match(a.body, /Tomorrow/); assert.match(a.body, /Week 10: /);
  assert.match(words('evening', sample(SAT), SAT, 21, { read: { feed: feed('2027-03-05 22:00') } }).body, /The watch last synced before today, open Garmin Connect\./);
  const id = C.sesId(sample(SAT).sessions.find(s => s.date === SAT && s.sport === 'run')), rest = words('evening', sample(SAT), SAT, 21, { read: { answers: { [id]: { do: 'rest' } } } }); assert.match(rest.title, /^Tomorrow/);
});
t('rain is said for a session outside, with a dry hour when there is one', () => {
  const SAT = '2027-03-06', hours = f => Array.from({ length: 24 }, (_, h) => f(h)), wx = { [SAT]: { p: hours(h => h < 11 ? 80 : 5), r: hours(h => h < 11 ? 1 : 0), w: hours(() => 10) } }, D = sample(SAT); D.sessions.filter(s => s.date === SAT).forEach(s => { s.place = 'out'; });
  assert.match(words('morning', D, SAT, 7, { wx }).body, /Rain likely at 08:00, 80%\. It looks dry at 11:00\./);
});

// ---------- a real browser: turning it on, a push, a tap ----------
// The site as it is, its real worker, and a small server in place of Google. Only the phone's push address is made up.
const TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' };
async function site(o = {}) {
  const net = { how: 'ok', data: sample(), feed: {}, pings: [], phone: [], ...o }, now = Date.now(), day = C.ymd(new Date(now)); net.data = sample(day);
  const srv = http.createServer(async (q, r) => {
    const f = q.url.split('?')[0] === '/' ? '/index.html' : q.url.split('?')[0]; let body = ''; for await (const c of q) body += c; const say = x => { r.setHeader('content-type', 'application/json'); r.end(JSON.stringify(x)); };
    if (f === '/api' || f === '/feed') {
      if (net.how === 'down') return q.socket.destroy(); const j = JSON.parse(body); if (j.password !== PW) return say({ ok: false, error: 'unauthorized' });
      if (j.action === 'phone') { net.phone.push(j); return say(net.old ? { ok: false, error: 'unknown_action' } : { ok: true, key: 'BPdQ' + 'A'.repeat(83) }); }
      return say(f === '/feed' ? { ok: true, at: new Date().toISOString(), last: new Date().toISOString(), days: [], acts: [], broken: [], pings: net.pings, ...net.feed } : { ok: true, data: net.data, updates: [] });
    }
    try { let b = fs.readFileSync(path.join(ROOT, f)); const at = `http://localhost:${srv.address().port}`; if (f === '/config.js') b = `window.IRONMAN_API='${at}/api';window.IRONMAN_FEED='${at}/feed';`; if (f === '/app.js') b = b.toString().replace('// ---------- load ----------', 'window.T = { get D() { return D; }, get SRC() { return SRC; }, sesId, ddOpen };\n// ---------- load ----------'); r.setHeader('content-type', TYPE[path.extname(f)] || 'text/plain'); r.end(b); } catch { r.statusCode = 404; r.end(); }
  });
  await new Promise(ok => srv.listen(0, ok)); return { net, day, url: `http://localhost:${srv.address().port}/`, close: () => srv.close() };
}
let browser; const ready /* the whole Chromium: its small headless build refuses every notification */ = chromium.launch({ channel: 'chromium' }).then(b => { browser = b; });
async function phone(s, { allow = true, ls = {} } = {}) {
  await ready; const x = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Jerusalem', locale: 'en-GB', reducedMotion: 'reduce' }); if (allow) await x.grantPermissions(['notifications'], { origin: s.url.slice(0, -1) }); await x.route(/open-meteo/, r => r.abort()); const p = await x.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.setDefaultTimeout(9000);
  await p.addInitScript(([pw, ls]) => { if (!localStorage.im_pw) { localStorage.im_pw = pw; for (const k in ls) localStorage[k] = JSON.stringify(ls[k]); }
    let sub = JSON.parse(localStorage.fakeSub || 'null'); const wrap = e => e && { endpoint: e, unsubscribe: async () => { sub = null; localStorage.removeItem('fakeSub'); return true; } }; // the one thing a browser without a push service can't do
    PushManager.prototype.subscribe = async function (o) { window.askedKey = o.applicationServerKey.length; sub = `https://web.push.apple.com/${Math.random()}`; localStorage.fakeSub = JSON.stringify(sub); return wrap(sub); }; PushManager.prototype.getSubscription = async () => wrap(sub);
    const real = Notification.requestPermission; Notification.requestPermission = async () => { window.askedLeave = (window.askedLeave || 0) + 1; return Notification.permission === 'default' ? 'denied' : real.call(Notification); }; }, [PW, ls]);
  await p.goto(s.url); await p.waitForFunction(() => window.T?.SRC === 'api'); const sw = x.serviceWorkers()[0] || await x.waitForEvent('serviceworker'); await p.evaluate(() => navigator.serviceWorker.ready.then(r => r.active.state === 'activated' ? 0 : new Promise(ok => { r.active.onstatechange = ok; })));
  const cdp = await x.newCDPSession(p), reg = new Promise(ok => cdp.on('ServiceWorker.workerRegistrationUpdated', e => e.registrations[0] && ok(e.registrations[0].registrationId))); await cdp.send('ServiceWorker.enable'); const registrationId = await reg;
  // About once in 30 this Chromium says a notification is shown and has none in its list. Then it is asked again, here only: what the app itself asked for stays as it is.
  await sw.evaluate(() => { const r = self.registration, show = r.showNotification.bind(r); r.showNotification = async (title, o) => { for (let i = 0; i < 5; i++) { await show(title, o); if ((await r.getNotifications()).some(n => n.tag === o.tag)) return; } }; });
  p.seen = () => sw.evaluate(() => self.registration.getNotifications().then(L => L.map(n => ({ title: n.title, body: n.body, tag: n.tag, open: n.data.open })))); p.wipe = () => sw.evaluate(() => self.registration.getNotifications().then(L => L.forEach(n => n.close())));
  p.push = async () => { await cdp.send('ServiceWorker.deliverPushMessage', { origin: s.url.slice(0, -1), registrationId, data: '' }); for (let i = 0; i < 80; i++) { const L = await p.seen(); if (L.length) { await p.waitForTimeout(150); return p.seen(); } await p.waitForTimeout(100); } return []; };
  p.click = tag => sw.evaluate(async tag => { const n = (await self.registration.getNotifications()).find(n => n.tag === tag); self.dispatchEvent(new NotificationEvent('notificationclick', { notification: n })); }, tag);
  p.sheet = () => p.evaluate(() => { const d = document.querySelector('#dd'); return d.hidden ? null : d.innerText; }); p.sw = sw; return p;
}
const turnOn = async p => { await p.evaluate(() => { location.hash = '#plan'; }); await p.locator('[data-dd="phone"]').click(); await p.locator('[data-ph="on"]').click(); await p.locator('[data-ph="off"]').waitFor(); };
t('turn on, a test, a switch, turn off', async () => {
  const s = await site(), p = await phone(s); await turnOn(p); await p.waitForFunction(() => /It is on/.test(document.querySelector('#dd').innerText)); const [, join, test] = s.net.phone.filter(j => j.on || j.test || !j.off); assert.equal(s.net.phone.find(j => j.on).site, s.url); assert.deepEqual(s.net.phone.find(j => j.on).kinds, ALL); assert.ok(s.net.phone.some(j => j.test === s.net.phone.find(j => j.on).on)); assert.equal(await p.evaluate(() => askedKey), 65);
  const L = await p.push(); assert.equal(L.length, 1); assert.match(L[0].title, /^Test · \w+ morning/); assert.match(L[0].body, /Food: about/); await p.wipe();
  await p.locator('[data-ph="k:evening"]').click(); await p.waitForFunction(() => document.querySelector('[data-ph="k:evening"]').getAttribute('aria-checked') === 'false'); assert.deepEqual(s.net.phone.at(-1).kinds, ['morning', 'done', 'data']);
  s.net.pings = [{ kind: 'evening', at: Date.now() }, { kind: 'data', id: 'sync', at: Date.now() + 1 }]; const M = await p.push(); assert.deepEqual(M.map(n => n.tag), ['data:sync']); await p.wipe();
  await p.locator('[data-ph="off"]').click(); await p.locator('[data-ph="on"]').waitFor(); assert.ok(s.net.phone.at(-1).off); assert.equal(await p.evaluate(() => caches.has('phone-notes')), false); assert.equal(await p.evaluate(() => localStorage.im_phone ?? null), null); assert.deepEqual(p.errs, []); s.close();
});
t('a push shows what is new, each thing once, and a tap opens it', async () => {
  const s = await site(), p = await phone(s), D = s.net.data, x = D.sessions.filter(q => q.status === 'done' && q.actual).slice(-1)[0]; x.actual.garmin_id = '77'; await p.reload(); await p.waitForFunction(() => window.T?.SRC === 'api'); await turnOn(p); await p.push(); await p.wipe();
  s.net.pings = [{ kind: 'morning', at: Date.now() }, { kind: 'done', id: '77', at: Date.now() + 1 }]; const L = await p.push(); assert.equal(L.length, 2); assert.ok(L.some(n => / done: /.test(n.title) && n.tag === 'done:77')); await p.click('done:77'); await p.waitForFunction(t => document.querySelector('#dd').innerText.includes(t), x.title.replace(/\s+\d+$/, '')); await p.wipe();
  s.net.pings.push({ kind: 'done', id: 'later', at: Date.now() + 2 }); const M = await p.push(); assert.deepEqual(M.map(n => n.title), ['A new workout came in']); await p.wipe(); const again = await p.push(); assert.equal(again.length, 1); await p.wipe(); // a push must always show something
  s.net.pings.push({ kind: 'data', id: 'garmin', at: Date.now() + 3 }); await p.push(); await p.click('data:garmin'); await p.waitForFunction(() => location.hash === '#log' && document.querySelector('#dd').hidden); assert.deepEqual(p.errs, []); s.close();
});
t('no connection, signed out or a wrong password: there is still a word, and nothing private', async () => {
  const s = await site(), p = await phone(s); await turnOn(p); await p.push(); await p.wipe(); s.net.how = 'down'; await p.sw.evaluate(() => { last = null; }); const L = await p.push(); assert.deepEqual(L.map(n => n.title), ['Something new in your training']); await p.wipe(); s.net.how = 'ok';
  await p.evaluate(() => { location.hash = '#log'; }); await p.evaluate(() => { const b = document.querySelector('#logout'); b.click(); }); await p.waitForFunction(() => document.querySelector('#login')); await p.waitForFunction(async () => !(await caches.has('phone-notes'))); assert.ok(s.net.phone.at(-1).off); await p.sw.evaluate(() => { last = null; }); s.net.pings = [{ kind: 'morning', at: Date.now() }]; assert.deepEqual((await p.push()).map(n => n.title), ['Something new in your training']); s.close();
});
t('blocked, or an older script on Google: it says so, and no button that can’t work', async () => {
  const s = await site(), p = await phone(s, { allow: false }); await p.evaluate(() => { Object.defineProperty(Notification, 'permission', { get: () => 'denied' }); }); await p.evaluate(() => T.ddOpen('phone')); assert.match(await p.sheet(), /blocked/); assert.equal(await p.locator('[data-ph="on"]').count(), 0); s.close();
  const o = await site({ old: true }), q = await phone(o); await q.evaluate(() => T.ddOpen('phone')); await q.waitForFunction(() => /older version/.test(document.querySelector('#dd').innerText)); assert.equal(await q.locator('[data-ph="on"]').count(), 0); assert.deepEqual(q.errs, []); o.close();
});
t('your answer to the morning goes along: resting today is not asked about in the evening', async () => {
  const s = await site(), p = await phone(s); await turnOn(p); const id = await p.evaluate(() => { const s = T.D.sessions.find(s => s.status === 'planned' && s.date === new Date().toLocaleDateString('sv')); return s ? T.sesId(s) : null; }); if (id) { await p.evaluate(id => { localStorage.im_own = JSON.stringify({ day: new Date().toLocaleDateString('sv'), ids: [], less: [], rest: { [id]: 'Tired' } }); }, id); await p.reload(); await p.waitForFunction(() => window.T?.SRC === 'api'); await p.waitForFunction(async id => { const r = await (await caches.open('phone-notes')).match('./phone/me'); return r && (await r.json()).answers.set[id]?.do === 'rest'; }, id); } s.close();
});
t('the phone dropped the address: it signs up again by itself', async () => {
  const s = await site(), p = await phone(s); await turnOn(p); const n = s.net.phone.filter(j => j.on).length; await p.evaluate(() => localStorage.removeItem('fakeSub')); await p.reload(); await p.waitForFunction(() => window.T?.SRC === 'api'); for (let i = 0; i < 90 && s.net.phone.filter(j => j.on).length === n; i++) await p.waitForTimeout(100); assert.equal(s.net.phone.filter(j => j.on).length, n + 1); s.close();
});
Promise.all(jobs).then(async () => { console.log(`${good} passed, ${bad} failed`); await ready; await browser.close(); process.exit(bad ? 1 : 0); });
