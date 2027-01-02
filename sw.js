// Keeps a copy of the app on the phone, so it opens at once and also without a connection (gym, pool, basement).
// It only ever holds the app's own files. The training data stays where app.js keeps it, and other sites (the Sheet, the weather) are never touched.
// bump.sh stamps V. One version = one cache, filled in one go, so the saved page and its scripts always belong together.
const V = '202701021948';
const CACHE = 'im-' + V, WAIT = 2500; // ms to wait for the network before showing the saved page
const FILES = [`config.js?v=${V}`, `sample.js?v=${V}`, `coach.js?v=${V}`, `plan.js?v=${V}`, `feed.js?v=${V}`, `notes.js?v=${V}`, `reads.js?v=${V}`, `app.js?v=${V}`, 'manifest.webmanifest', 'icons/icon-32.png?v=3', 'icons/icon-180.png?v=3', 'icons/icon-512.png?v=3'];

// After a stuck deploy a server can answer "200 OK" with an empty file. That is a white screen, so it counts as no answer.
const full = async x => x.ok && (await x.clone().blob()).size ? x : null;

async function install() {
  const c = await caches.open(CACHE), page = await fetch('./', { cache: 'no-store' });
  // During a deploy the old page can still come back for a moment. Then this install fails and the browser tries again later.
  if (!page.ok || !(await page.clone().text()).includes(`app.js?v=${V}`)) throw new Error('page and worker are from different versions');
  await Promise.all(FILES.map(async f => { const x = await full(await fetch(f, { cache: 'reload' })); if (!x) throw new Error('empty or missing: ' + f); await c.put(f, x); }));
  await c.put('./', page);
  await self.skipWaiting();
}
async function activate() {
  for (const k of await caches.keys()) if (k.startsWith('im-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
}
// The page: the newest from the network, or the saved one when the network is slow or missing.
async function page(r) {
  const saved = await caches.match('./', { cacheName: CACHE });
  const net = fetch(r.url, { cache: 'no-store' }).then(async x => { if (x.redirected || !await full(x)) throw new Error('not usable'); return x; });
  if (!saved) return net.catch(() => fetch(r.url, { cache: 'no-store' }));
  return Promise.race([net.catch(() => saved), new Promise(ok => setTimeout(() => ok(saved), WAIT))]);
}
async function file(r) {
  const saved = await caches.match(r, { cacheName: CACHE }); if (saved) return saved;
  const x = await fetch(r); if (x.type !== 'basic' || !x.ok || await full(x)) return x;
  return fetch(r.url, { cache: 'reload' }); // empty: ask once more
}

// ---------- notifications ----------
// The Garmin script sends an empty push when something new came in. The words are written here, on the phone, from the same data and by the same code as the app, so nothing about you passes through Apple or Google.
// PHONE is a cache of its own, which a new version leaves alone. me: what the page left here (password, kinds, your marks). data, feed: the last answers. shown: which news were shown. go: where a tap leads.
self.window = self;
importScripts(...['config', 'coach', 'plan', 'feed', 'notes'].map(f => `${f}.js?v=${V}`));
const PHONE = 'phone-notes', HOUR = 36e5;
const box = { async get(k) { try { return await (await caches.match(`./phone/${k}`, { cacheName: PHONE })).json(); } catch { return null; } }, async put(k, v) { await (await caches.open(PHONE)).put(`./phone/${k}`, new Response(JSON.stringify(v))); } };
async function ask(url, ms, body) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), ms);
  try { return await (await fetch(url, { signal: stop.signal, ...(body ? { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) } : {}) })).json(); } catch { return null; } finally { clearTimeout(timer); }
}
const ANY = { title: 'Something new in your training', body: 'Tap to see it.', open: 'today' };
// The chance of rain is asked for only when a session of today or tomorrow is outside.
async function sky(D, t) {
  const L = window.IRONMAN_LOCATION, days = [t, Coach.shift(t, 1)]; if (!L || !D.sessions.some(s => days.includes(s.date) && s.status === 'planned' && Notes.outdoor(s))) return {};
  const H = (await ask(`https://api.open-meteo.com/v1/forecast?latitude=${L.lat}&longitude=${L.lon}&hourly=precipitation_probability,precipitation,wind_speed_10m&timezone=auto&forecast_days=3`, 4000))?.hourly, by = {};
  H?.time?.forEach((x, i) => { const d = by[x.slice(0, 10)] ??= { p: [], r: [], w: [] }; d.p.push(H.precipitation_probability?.[i] ?? 0); d.r.push(H.precipitation?.[i] || 0); d.w.push(H.wind_speed_10m?.[i] || 0); }); return by;
}
// Everything that is new, in words. Each: { title, body, open, tag }.
async function news() {
  const me = await box.get('me'); if (!me?.pw) return [ANY];
  const old = { data: await box.get('data'), feed: await box.get('feed'), shown: (await box.get('shown')) || [] }, now = new Date(), test = me.test && now - me.test < 3e5 && me.test !== await box.get('tested');
  const [a, f] = await Promise.all([ask(window.IRONMAN_API, 12000, { action: 'read', password: me.pw }), ask(window.IRONMAN_FEED, 12000, { action: 'feed', since: old.feed?.at || '', password: me.pw })]);
  const feed = f?.ok ? Feed.join(old.feed, f) : old.feed, data = a?.ok && a.data ? Coach.guard(a.data, old.data, Coach.ymd(now)).data : old.data;
  if (f?.ok) await box.put('feed', feed); if (a?.ok && a.data) await box.put('data', data);
  const fresh = (f?.pings || []).filter(p => p.at > me.since && !old.shown.includes(p.at)), L = test ? [{ kind: 'morning', at: +now }] : fresh.filter(p => me.kinds.includes(p.kind) && now - p.at < (p.kind === 'evening' ? 4 : 12) * HOUR), out = [];
  for (const p of L) {
    try {
      const at = new Date(p.at), t = Coach.ymd(at), min = t === Coach.ymd(now) ? now.getHours() * 60 + now.getMinutes() : 1439, D = structuredClone(data);
      if (D) Feed.read(D, t, { feed, off: me.off, without: me.away, answers: me.answers?.day === t ? me.answers.set : {}, now: min });
      out.push({ ...Notes.say(p.kind, D, { t, now: min, at, id: p.id, last: f?.last, problem: f?.problem, broken: f?.broken, wx: D && /morning|evening/.test(p.kind) ? await sky(D, t) : {} }), tag: p.kind === 'done' || p.kind === 'data' ? `${p.kind}:${p.id}` : p.kind });
    } catch (e) { console.error(e); out.push({ ...ANY, tag: p.kind }); }
  }
  if (test) { await box.put('tested', me.test); return [{ ...(out[0]?.title === ANY.title || !data ? { ...ANY, body: 'It works.' } : out[0]), title: `Test · ${out[0]?.title || ANY.title}`, tag: 'test' }]; }
  if (fresh.length) await box.put('shown', [...old.shown, ...fresh.map(p => p.at)].slice(-40));
  return out;
}
// An iPhone takes the permission away from a site that gets a push and shows nothing. So there is always a word, also when nobody answers in time.
let last = null, turn = Promise.resolve();
async function pushed() {
  const L = await Promise.race([news().catch(() => []), new Promise(ok => setTimeout(() => ok([]), 22000))]), again = !L.length && last && Date.now() - last.at < HOUR / 6;
  for (const n of L.length ? L : [again ? last.n : ANY]) { await self.registration.showNotification(n.title, { body: n.body, tag: n.tag || 'any', icon: 'icons/icon-180.png?v=3', silent: again || undefined, data: { open: n.open } }); last = { n, at: Date.now() }; }
}
self.addEventListener('push', e => e.waitUntil(turn = turn.then(pushed, pushed)));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    await box.put('go', { open: e.notification.data?.open || 'today', at: Date.now() });
    const mine = new URL(self.registration.scope).pathname, c = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).find(c => [mine, `${mine}index.html`].includes(new URL(c.url).pathname));
    if (!c) return self.clients.openWindow('./#today');
    try { await c.focus(); } catch {} c.postMessage('go');
  })());
});

self.addEventListener('install', e => e.waitUntil(install()));
self.addEventListener('activate', e => e.waitUntil(activate()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin || u.pathname.endsWith('/version.txt') || u.pathname.startsWith(new URL('thoughts', self.registration.scope).pathname) || r.cache === 'reload' || r.cache === 'no-store') return;
  e.respondWith(r.mode === 'navigate' ? page(r) : file(r));
});
