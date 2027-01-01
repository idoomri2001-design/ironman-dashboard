// The site in a real browser, on the made-up season of sample.js. Needs Playwright:  NODE_PATH=$(npm root -g) node test/site.js
// A small server plays the Sheet's script and the Garmin script. Nothing leaves this computer.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), DAY = '2027-03-02', PW = 'open sesame', TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' };
const ctx = { window: {}, Intl }; vm.createContext(ctx); vm.runInContext(['sample.js', 'coach.js', 'plan.js'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n') + ';this.Coach = Coach;', ctx);
const sample = (day = DAY) => JSON.parse(JSON.stringify(ctx.window.makeSample(day))), SUN = '2027-02-28', silent = () => { const D = sample(); D.sessions = D.sessions.filter(s => s.date < SUN); return D; };

// how: 'ok', 'down' (no connection), 'error' (the Sheet has a broken cell), 'empty'
function site(o = {}) {
  const net = { how: 'ok', data: sample(), feed: null, ...o };
  const srv = http.createServer(async (q, r) => {
    const f = q.url.split('?')[0] === '/' ? '/index.html' : q.url.split('?')[0]; let body = ''; for await (const c of q) body += c;
    if (f === '/api' || f === '/feed') {
      if (net.how === 'down') return q.socket.destroy(); const j = JSON.parse(body); r.setHeader('content-type', 'application/json');
      return r.end(JSON.stringify(j.password !== PW ? { ok: false, error: 'unauthorized' } : f === '/feed' ? { ok: true, days: [], broken: [], ...net.feed, ...(j.now ? net.fresh : {}) } : net.how === 'error' ? { ok: false, error: 'server_error' } : { ok: true, data: net.how === 'empty' ? null : net.data, updates: [] }));
    }
    try {
      let b = fs.readFileSync(path.join(ROOT, f)); const at = `http://localhost:${srv.address().port}`;
      if (f === '/config.js') b = `window.IRONMAN_API='${at}/api';window.IRONMAN_FEED='${net.feed ? at + '/feed' : ''}';window.IRONMAN_SW=false;`;
      if (f === '/app.js') b = b.toString().replace('// ---------- load ----------', 'window.T = { get D() { return D; }, get SRC() { return SRC; }, sesId, ddOpen, ddClose };\n// ---------- load ----------'); // a way in for the checks below
      r.setHeader('content-type', TYPE[path.extname(f)] || 'text/plain'); r.end(b);
    } catch { r.statusCode = 404; r.end(); }
  });
  return new Promise(ok => srv.listen(0, () => ok({ net, url: `http://localhost:${srv.address().port}/` })));
}

(async () => {
  const b = await chromium.launch(), jobs = []; let good = 0, bad = 0;
  const open = async (s, { w = 390, at = `${DAY}T13:30:00+02:00`, signed = true, ls = {}, src = 'api' } = {}) => {
    const x = await b.newContext({ viewport: { width: w, height: 844 }, timezoneId: 'Asia/Jerusalem', locale: 'en-GB', hasTouch: w < 800, isMobile: w < 800, reducedMotion: 'reduce', serviceWorkers: 'block' }), p = await x.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.setDefaultTimeout(8000);
    await p.route(/open-meteo/, r => r.abort()); await p.clock.setFixedTime(new Date(at)); await p.addInitScript(o => { if (!sessionStorage.seeded) { sessionStorage.seeded = 1; for (const k in o) localStorage.setItem(k, typeof o[k] === 'string' ? o[k] : JSON.stringify(o[k])); } }, { ...(signed ? { im_pw: PW } : {}), ...ls });
    p.txt = () => p.evaluate(() => document.querySelector('#app').innerText); p.sheet = () => p.evaluate(() => { const d = document.querySelector('#dd'); return d.hidden ? null : d.innerText; }); p.go = async r => { await p.evaluate(r => { location.hash = r; }, r); await p.waitForTimeout(60); }; p.open = async k => { await p.evaluate(k => T.ddOpen(k), k); await p.waitForTimeout(40); }; p.tap = async q => { await p.locator(q).first().click(); await p.waitForTimeout(150); };
    await p.goto(s.url); if (src) await p.waitForFunction(src => window.T?.SRC === src, src); return p;
  };
  const t = (what, f) => jobs.push((async () => { try { await f(); good++; } catch (e) { bad++; console.log(`FAIL ${what}\n     ${String(e.stack).split('\n').slice(0, 6).join('\n     ')}`); } })()), clean = p => assert.deepEqual(p.errs, []);

  // Text wider than the screen, and texts of one row that lie on each other.
  const look = root => { const el = document.querySelector(root), out = [], box = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); }; for (const e of el.querySelectorAll('b,small,span,em,p,td,th,h2,h3,button,a,li')) if (e.offsetParent && !e.closest('svg,.fig,.scr,details:not([open])>:not(summary)') && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && box(e).right > innerWidth + .5) out.push('too wide: ' + e.textContent.trim().slice(0, 40)); for (const g of el.querySelectorAll('.figs,.vit,.mini,.wkr,.sts,.lrow2,.st,tr,.spb,.ft3,.mrow')) { const K = [...g.children].filter(e => e.offsetParent && e.textContent.trim()).map(e => [e, box(e)]); K.forEach(([a, x], i) => K.slice(i + 1).forEach(([c, y]) => { if (x.width && y.width && Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 3) out.push(`on each other: "${a.textContent.trim().slice(0, 24)}" and "${c.textContent.trim().slice(0, 24)}"`); })); } return [...new Set(out)].slice(0, 5); };
  const SCREENS = ['today', 'week', 'trends', 'food', 'plan', 'tests', 'history', 'rules', 'log', 'reads'], SHEETS = ['fit', 'pred', 'vol', 'effort', 'sleep', 'basis', 'race', 'sp:run', 'sp:swim', 'sp:bike', 'sp:rings', 'm:hrv_overnight_ms', 'm:readiness_score', 'z:run', 'z:bike', 'z:swim', 'test:FTP', 'wk:9', 'wk:10', 'ph:build', 'steady:run', 'eff:swim', `day:${DAY}`, 'day:2027-02-26', 'tell:eat', 'tell:morning', 'tell:fix', 'tell:week:11', 'tell:race'];
  for (const [name, data] of [['a full season', sample], ['a week nobody wrote', silent]]) for (const w of [320, 390, 1100]) t(`${name}, every screen and sheet at ${w} px`, async () => {
    const p = await open(await site({ data: data() }), { w }), wrong = [], see = async (k, root) => { for (const x of await p.evaluate(look, root)) wrong.push(`${k}: ${x}`); };
    for (const r of SCREENS) { await p.go(r); if ((await p.txt()).length < 80) wrong.push(`${r} is empty`); if (/couldn.t be shown|undefined|NaN|\[object/.test(await p.txt())) wrong.push(`${r}: ${/.{20}(?:couldn.t be shown|undefined|NaN|\[object).{20}/s.exec(await p.txt())?.[0]}`); await see(r, '#app'); if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) wrong.push(`${r} scrolls sideways`); }
    for (const k of [...SHEETS, ...await p.evaluate(() => T.D.sessions.slice(-40).map(s => 's:' + T.sesId(s)))]) { await p.open(k); const x = await p.sheet(); if (!x || /undefined|NaN|\[object/.test(x)) wrong.push(`${k}: ${x ? 'odd text' : 'does not open'}`); await see(k, '#dd'); await p.evaluate(() => T.ddClose()); await p.waitForTimeout(5); }
    assert.deepEqual(wrong, []); clean(p);
  });
  t('signing in: a wrong password says so, the right one opens Today', async () => { const p = await open(await site(), { signed: false, src: null }); await p.fill('#pw', 'nope'); await p.click('#login .btn'); await p.waitForFunction(() => /Wrong password/.test(document.body.innerText)); await p.fill('#pw', PW); await p.click('#login .btn'); await p.waitForFunction(() => window.T?.SRC === 'api'); assert.match(await p.txt(), /Ready to train/); clean(p); });
  t('no connection: the copy on the phone, with a word about it', async () => { const p = await open(await site({ how: 'down' }), { src: 'cache', ls: { im_cache: sample(), im_cache_at: `${DAY}T09:00:00+02:00` } }); await p.waitForFunction(() => /Showing the copy saved/.test(document.body.innerText)); assert.match(await p.txt(), /Swim/); clean(p); });
  t('a broken cell in the Sheet: the copy stays and the coach is told', async () => { const p = await open(await site({ how: 'error' }), { src: 'cache', ls: { im_cache: sample(), im_cache_at: `${DAY}T09:00:00+02:00` } }); await p.waitForFunction(() => /can.t be read right now/.test(document.body.innerText)); await p.go('log'); assert.match(await p.txt(), /can.t read the Sheet/); clean(p); });
  t('an empty Sheet shows the sample, marked as such', async () => { const p = await open(await site({ how: 'empty' }), { src: 'sample' }); assert.match(await p.txt(), /sample data/i); clean(p); });
  t('a week nobody wrote: a draft on Today, one tap moves it, and it stays moved', async () => {
    const p = await open(await site({ data: silent() })); assert.match(await p.txt(), /The app’s draft/); assert.doesNotMatch(await p.txt(), /Rest day/); const list = () => p.evaluate(a => T.D.sessions.filter(s => s.draft && s.date <= a).map(s => s.date + s.type).join(), '2027-03-06');
    const was = await list(); await p.go('week'); await p.tap('#app [data-off="2027-03-04"]'); const now = await list(); assert.notEqual(now, was); assert.ok(!now.includes('2027-03-04')); await p.reload(); await p.waitForFunction(() => window.T?.SRC === 'api'); assert.equal(await list(), now); await p.go('week'); await p.tap('#app [data-dd="tell:week:10"]'); assert.match(await p.sheet(), /"type":"long_run"/); clean(p);
  });
  t('no bike this week: one tap, the rides go, it stays so, and a second tap brings them back', async () => {
    const p = await open(await site({ data: silent() })), list = () => p.evaluate(a => T.D.sessions.filter(s => s.draft && s.date <= a).map(s => s.date + s.sport + s.type).join(), '2027-03-06'), was = await list(); assert.match(was, /bike/);
    await p.go('week'); const b = '#app [data-away="10:bike"]'; assert.equal(await p.getAttribute(b, 'aria-pressed'), 'false'); await p.tap(b); const now = await list(); assert.ok(!/2027-03-0[2-6]bike/.test(now)); assert.match(now, /run/); assert.equal(await p.getAttribute(b, 'aria-pressed'), 'true'); assert.match(await p.txt(), /No bike this week/);
    await p.reload(); await p.waitForFunction(() => window.T?.SRC === 'api'); assert.equal(await list(), now); await p.go('week'); await p.tap('#app [data-dd="tell:week:10"]'); assert.match(await p.sheet(), /I have no bike in week 10/); await p.evaluate(() => T.ddClose()); await p.tap(b); assert.equal(await list(), was); clean(p);
  });
  t('no pool in a week the coach wrote: the sheet says what to skip, and the coach’s rows stay', async () => {
    const p = await open(await site()); await p.go('week'); const n = await p.evaluate(() => T.D.sessions.filter(s => s.date >= '2027-03-02' && s.date <= '2027-03-06' && s.sport === 'swim' && s.status === 'planned').length); await p.tap('#app [data-dd="tell:off:10"]'); assert.match(await p.sheet(), /Tap what you can’t do this week/); await p.tap('#dd [data-away="10:swim"]'); const x = await p.sheet();
    assert.match(x, /I have no pool in week 10/); assert.equal((x.match(/reason: no pool/g) || []).length, n); assert.ok(n > 0); await p.evaluate(() => T.ddClose()); assert.match(await p.txt(), /No pool · see what changes/); assert.match(await p.txt(), /you marked no pool this week/); clean(p);
  });
  t('left open: the morning shows the new day and the evening its night, also with no connection', async () => { const s = await site({ data: silent() }), p = await open(s, { at: `${DAY}T22:30:00+02:00` }); assert.match(await p.txt(), /Tuesday 2 March/); s.net.how = 'down'; await p.clock.setFixedTime(new Date('2027-03-03T06:40:00+02:00')); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(150); assert.match(await p.txt(), /Wednesday 3 March/); assert.doesNotMatch(await p.txt(), /In bed by/); await p.clock.setFixedTime(new Date('2027-03-03T20:40:00+02:00')); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(150); assert.match(await p.txt(), /In bed by/); clean(p); });
  t('a message to the coach is written with a few taps', async () => { const p = await open(await site()), id = await p.evaluate(d => 's:' + T.sesId(T.D.sessions.find(s => s.date === d)), DAY); await p.tap(`#app [data-dd="tell:${id}"]`); await p.tap('#dd [data-tf="done"][data-tv="All of it"]'); await p.tap('#dd [data-tf="rpe"][data-tv="6"]'); assert.match(await p.evaluate(() => document.querySelector('#tmsg').textContent), /^I finished .*Effort 6\/10\./); clean(p); });
  t('a review in words still has a score, and what is missing is said in words', async () => {
    const D = sample(), s = D.sessions.filter(s => s.sport === 'run' && s.status === 'done' && s.review).pop(), x = D.daily.find(x => x.date === '2027-02-27'); delete s.review.verdict; delete s.review.score; delete s.actual.rpe; delete x.nutrition.kcal_out; delete x.rhr_bpm;
    const p = await open(await site({ data: D })); await p.open(await p.evaluate(d => 's:' + T.sesId(T.D.sessions.find(s => s.date === d && s.sport === 'run')), s.date)); assert.match(await p.sheet(), /by the numbers/); assert.match(await p.evaluate(() => document.querySelector('#dd .rvs').getAttribute('aria-label')), /out of 10/); await p.evaluate(() => T.ddClose());
    await p.go('log'); const L = await p.txt(); for (const w of [/missing how hard it felt/, /missing calories burned/, /missing resting heart rate/]) assert.match(L, w); assert.doesNotMatch(L, /[a-z]_[a-z]/); clean(p);
  });
  t('Garmin’s own numbers come in by themselves', async () => { const p = await open(await site({ feed: { from: DAY, at: 'x', last: `${DAY}T11:20:00.000Z`, acts: [{ id: '7', type: 'lap_swimming', date: DAY, start: '12:10', sec: 2640, km: 2, avg_hr: 131, calories: 380, load: 40 }] } })); await p.waitForFunction(d => T.D.sessions.some(s => s.date === d && s.sport === 'swim' && s.status === 'done'), DAY); assert.match(await p.txt(), /1 of 2 done/); clean(p); });
  t('Garmin is asked at once when the app opens, and again by the refresh button', async () => {
    const swim = { id: '7', type: 'lap_swimming', date: DAY, start: '12:10', sec: 2640, km: 2, avg_hr: 131, calories: 380, load: 40 }, climb = { id: '8', type: 'bouldering', date: DAY, start: '10:00', sec: 3600, avg_hr: 110, calories: 300 };
    const s = await site({ feed: { from: DAY, at: 'x', last: 'x', acts: [] }, fresh: { acts: [swim] } }), p = await open(s), has = k => p.waitForFunction(([d, k]) => T.D.sessions.some(s => s.date === d && s.sport === k && s.status === 'done'), [DAY, k]);
    await has('swim'); s.net.fresh = { acts: [swim, climb] }; await p.clock.setFixedTime(new Date(`${DAY}T13:31:00+02:00`)); await p.locator('#todayRefresh').click(); await has('climb'); await p.waitForFunction(() => /Updated/.test(document.querySelector('#todayRefresh').textContent)); clean(p);
  });
  // Opens the site with Garmin's numbers, and gives a way to change them as if the watch has just synced.
  const live = async (acts = [], o) => {
    const day = k => ({ date: DAY, sync_local: `${DAY} 13:0${k}`, kcal_total: 1000 + k }), s = await site({ feed: { from: DAY, at: 'x', last: 'x', acts, days: [day(0)] } }), p = await open(s, o), burn = v => p.waitForFunction(([d, v]) => T.D.daily.find(x => x.date === d)?.nutrition?.kcal_out_now === v, [DAY, v]); await burn(1000);
    return { s, p, burn, news: async (k, acts) => { Object.assign(s.net.feed, { days: [day(k)], ...(acts ? { acts } : {}) }); await p.clock.setFixedTime(new Date(`${DAY}T13:${30 + 2 * k}:00+02:00`)); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); } };
  };
  t('news wait while something is typed, and come when it is done', async () => {
    const { p, burn, news } = await live(); await p.open('tell:food'); const a = p.locator('#dd textarea'); await a.click(); await a.pressSequentially('two eggs'); await a.evaluate(e => { e.mine = true; }); await news(1); await p.waitForTimeout(500); await p.keyboard.type(' and tea');
    assert.deepEqual(await a.evaluate(e => [e.mine, e === document.activeElement, e.value]), [true, true, 'two eggs and tea']); await a.evaluate(e => e.blur()); await burn(1001); assert.equal(await a.inputValue(), 'two eggs and tea');
    await a.click(); await news(2); await p.waitForTimeout(400); await p.evaluate(() => { document.querySelector('#dd textarea').remove(); document.dispatchEvent(new Event('visibilitychange')); }); await burn(1002); clean(p); // also when the field went away without a word
  });
  t('an open detail stays where it was, with what was opened in it, when new numbers come', async () => {
    const swim = calories => [{ id: '7', type: 'lap_swimming', date: DAY, start: '12:10', sec: 2640, km: 2, avg_hr: 131, calories, load: 40 }], { p, news } = await live(swim(380)), now = () => p.evaluate(() => { const n = document.querySelector('#dd .pn'); return [n.scrollTop, [...n.querySelectorAll('details')].map(d => d.open).join()]; });
    await p.open(await p.evaluate(d => 's:' + T.sesId(T.D.sessions.find(s => s.date === d && s.sport === 'swim')), DAY)); await p.evaluate(() => { const n = document.querySelector('#dd .pn'); n.querySelectorAll('details').forEach(d => { d.open = !d.open; }); n.scrollTop = 90; }); const was = await now(); assert.equal(was[0], 90); assert.match(was[1], /true/);
    await news(1, swim(397)); await p.waitForFunction(() => /397/.test(document.querySelector('#dd').innerText)); assert.deepEqual(await now(), was); clean(p);
  });
  t('no room left on the phone: what was read last stays on the screen', async () => {
    const { s, p, burn, news } = await live(); await p.evaluate(() => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'im_cache') throw new DOMException('full', 'QuotaExceededError'); set.call(this, k, v); }; });
    const has = () => p.evaluate(() => T.D.coach_log.some(x => x.change === 'Brand new')); s.net.data.coach_log.push({ date: DAY, change: 'Brand new' }); await news(1); await p.waitForFunction(() => T.D.coach_log.some(x => x.change === 'Brand new')); await news(3); await burn(1003); assert.ok(await has()); clean(p);
  });
  t('a number changed by hand is shown with what it replaced and why', async () => { const D = sample(), s = D.sessions.filter(s => s.sport === 'run' && s.status === 'done').pop(), was = s.actual.avg_hr, x = D.daily.find(x => x.date === s.date); s.force = { why: 'The strap slipped', avg_hr: 131 }; x.force = { why: 'Slept without the watch', sleep_hours: 7.25 };
    const p = await open(await site({ data: D })); await p.open(await p.evaluate(d => 's:' + T.sesId(T.D.sessions.find(s => s.date === d && s.sport === 'run')), s.date)); assert.match(await p.sheet(), new RegExp(`Changed by hand\\s+Average heart rate: 131 bpm, not ${was} bpm\\s+The strap slipped`)); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/hand1.png' });
    await p.open('day:' + s.date); assert.match(await p.sheet(), /Sleep: 7:15 h, not \d:\d\d h\s+Slept without the watch/); await p.evaluate(() => T.ddClose()); await p.go('log'); assert.match(await p.txt(), /Changed by hand[^]*not \d+ bpm[^]*ask the coach to take its force away/); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/hand2.png', fullPage: true }); clean(p); });
  await Promise.all(jobs); console.log(`${good} passed, ${bad} failed`); await b.close(); process.exit(bad ? 1 : 0);
})();
