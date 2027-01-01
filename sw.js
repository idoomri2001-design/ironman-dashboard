// Keeps a copy of the app on the phone, so it opens at once and also without a connection (gym, pool, basement).
// It only ever holds the app's own files. The training data stays where app.js keeps it, and other sites (the Sheet, the weather) are never touched.
// bump.sh stamps V. One version = one cache, filled in one go, so the saved page and its scripts always belong together.
const V = '202701011611';
const CACHE = 'im-' + V, WAIT = 2500; // ms to wait for the network before showing the saved page
const FILES = [`config.js?v=${V}`, `sample.js?v=${V}`, `coach.js?v=${V}`, `plan.js?v=${V}`, `feed.js?v=${V}`, `reads.js?v=${V}`, `app.js?v=${V}`, 'manifest.webmanifest', 'icons/icon-32.png?v=3', 'icons/icon-180.png?v=3', 'icons/icon-512.png?v=3'];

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

self.addEventListener('install', e => e.waitUntil(install()));
self.addEventListener('activate', e => e.waitUntil(activate()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin || u.pathname.endsWith('/version.txt') || u.pathname.startsWith(new URL('thoughts', self.registration.scope).pathname) || r.cache === 'reload' || r.cache === 'no-store') return;
  e.respondWith(r.mode === 'navigate' ? page(r) : file(r));
});
