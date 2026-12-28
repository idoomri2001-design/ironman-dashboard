// Keeps the site's own files on the device, so it opens without a connection. The texts are not kept here (see store.js).
const CACHE = 'thoughts-v1';
const FILES = ['./', 'style.css', 'config.js', 'mind.js', 'store.js', 'app.js', 'manifest.webmanifest', 'icons/icon-180.png',
  ...['bellefair-hebrew-400', 'bellefair-latin-400', 'david-libre-hebrew-400', 'david-libre-hebrew-700', 'david-libre-latin-400', 'david-libre-latin-700', 'cardo-greek-400'].map(f => `fonts/${f}-normal.woff2`)];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('thoughts-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
// Newest from the network, the saved copy when there is none.
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), saved = await c.match(r, { ignoreSearch: true });
    const net = fetch(r, { cache: 'no-cache' }).then(async x => { if (x.ok && saved) await c.put(r, x.clone()); return x; });
    if (!saved) return net;
    net.catch(() => {});
    return Promise.race([net.then(x => x.ok ? x : saved, () => saved), new Promise(ok => setTimeout(() => ok(saved), 2500))]);
  })());
});
