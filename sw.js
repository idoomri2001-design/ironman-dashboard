// Keeps a copy of the app on the phone, so it opens at once and also without a connection (gym, pool, basement).
// It only ever holds the app's own files. The training data stays where app.js keeps it, and other sites (the Sheet, the weather) are never touched.
// bump.sh stamps V. One version = one cache, filled in one go, so the saved page and its scripts always belong together.
const V = '202612131159';
const CACHE = 'im-' + V, WAIT = 2500; // ms to wait for the network before showing the saved page
const FILES = [`config.js?v=${V}`, `sample.js?v=${V}`, `coach.js?v=${V}`, `app.js?v=${V}`, 'manifest.webmanifest', 'icons/icon-32.png', 'icons/icon-180.png', 'icons/icon-512.png'];

async function install() {
  const c = await caches.open(CACHE), page = await fetch('./', { cache: 'no-store' });
  // During a deploy the old page can still come back for a moment. Then this install fails and the browser tries again later.
  if (!page.ok || !(await page.clone().text()).includes(`app.js?v=${V}`)) throw new Error('page and worker are from different versions');
  await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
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
  const net = fetch(r.url, { cache: 'no-store' }).then(x => { if (!x.ok || x.redirected) throw new Error('not usable'); return x; });
  if (!saved) return net.catch(() => fetch(r));
  return Promise.race([net.catch(() => saved), new Promise(ok => setTimeout(() => ok(saved), WAIT))]);
}
const file = async r => await caches.match(r, { cacheName: CACHE }) || fetch(r);

self.addEventListener('install', e => e.waitUntil(install()));
self.addEventListener('activate', e => e.waitUntil(activate()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin || u.pathname.endsWith('/version.txt') || r.cache === 'reload' || r.cache === 'no-store') return;
  e.respondWith(r.mode === 'navigate' ? page(r) : file(r));
});
