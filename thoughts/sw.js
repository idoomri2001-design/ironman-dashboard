// Keeps the site's own files on the device, and opens from them at once, with or without a connection. The texts are not kept here (see app/store.js).
// The next two lines are written by dev/release.js. Every file is checked against its hash, so that a version is never put together from two.
const VERSION = 34;
const FILES = {"./":"8e6e59c4504bec65","manifest.webmanifest":"0e04fa36b2376844","app/app.js":"ab8e22e60417a96d","app/concepts.js":"2e4c9fd8858b7204","app/config.js":"a4f424fef22aee06","app/journal.js":"b19c3bd2ae5d2f58","app/library.js":"0e27f7e3216bd82c","app/look.js":"4df79fb6fc92205a","app/marks.js":"50dcf398674b4fd0","app/mind.js":"69fccc1eb6e0a8bd","app/remind.js":"1e8dbb9a7bfa7dc6","app/settings.js":"d1dedf28371f2543","app/store.js":"d7664b98dd2b37ce","app/style.css":"d631402e894553bf","app/ui.js":"069a2a5258423c99","app/update.js":"66a22f36d6839d9b","fonts/david-libre-hebrew-400-normal.woff2":"747b1edf06d49f02","fonts/david-libre-hebrew-700-normal.woff2":"d3673306da570f37","fonts/david-libre-latin-400-normal.woff2":"3700d2347c1b5953","fonts/david-libre-latin-700-normal.woff2":"ed7331cf41d67b76","fonts/frank-ruhl-libre-hebrew-400-normal.woff2":"01f31bbc623e3e55","fonts/frank-ruhl-libre-hebrew-500-normal.woff2":"f6a3a4ec6ea72cec","fonts/frank-ruhl-libre-latin-400-normal.woff2":"35c374e15901a9b2","fonts/frank-ruhl-libre-latin-500-normal.woff2":"addc3fb2962ac32a","icons/bust.webp":"6125f47e7bc42d3f","icons/icon-180.png":"d31af154a14ae0f5"};

const CACHE = 'thoughts-v' + VERSION, HOME = new URL('./', self.location).pathname;
const hash = async r => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await r.arrayBuffer())), b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
async function bring(name, wanted) { // what did not change comes from the version before
  const c = await caches.open(CACHE);
  for (const get of [() => caches.match(name), () => fetch(name, { cache: 'reload' })]) { const r = await get(); if (r?.ok && await hash(r.clone()) === wanted) return c.put(name, r); }
  throw new Error('not of this version: ' + name); // in the middle of a publish: the browser will try again
}
self.addEventListener('install', e => e.waitUntil(Promise.all(Object.entries(FILES).map(f => bring(...f))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('thoughts-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== self.location.origin) return;
  const page = u.pathname === HOME || u.pathname === HOME + 'index.html'; if (r.mode === 'navigate' && !page) return;
  e.respondWith((async () => await (await caches.open(CACHE)).match(page ? './' : r, { ignoreSearch: true }) || fetch(r))()); // what is not on the list (update.json) comes from the network
});

// The daily reminder (app/remind.js). A push must always be shown, so there is something to say even when nothing was kept.
self.addEventListener('push', e => e.waitUntil((async () => {
  let n = { title: 'הדף של היום מחכה', body: '' }; try { n = await (await (await caches.open('notebook-reminder')).match('note')).json(); } catch {}
  await self.registration.showNotification(n.title, { body: n.body, tag: 'day', dir: 'rtl', lang: 'he', icon: 'icons/icon-180.png' });
})()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(([open]) => open ? open.focus() : self.clients.openWindow('./')));
});
