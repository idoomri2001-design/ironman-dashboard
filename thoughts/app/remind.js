// A reminder once a day, on days when nothing was written yet. The Sheet's script sends an empty push; what is shown is kept here, on the device,
// so no text goes through the push service. On an iPhone this works only for a site that was opened from the home screen.
const Remind = (() => {
  const NOTE = 'notebook-reminder', can = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const now = () => Store.read('remind', null); // { hour, endpoint }
  const subscription = async () => (await navigator.serviceWorker.ready).pushManager.getSubscription();
  let noted = '';
  async function note() { // what the next reminder will say: the sentence that is carried now
    if (!now() || !can()) return;
    const body = anchor()?.text || 'מה קורה בי היום?'; if (body === noted) return; noted = body;
    try { await (await caches.open(NOTE)).put('note', new Response(JSON.stringify({ title: 'הדף של היום מחכה', body: firstWords(body, 170) }))); } catch { noted = ''; }
  }
  async function on(hour) {
    if (await Notification.requestPermission() !== 'granted') throw new Error('permission'); // first, while the touch still counts
    const { key } = await Store.ask({ action: 'remind' }), m = (await navigator.serviceWorker.ready).pushManager;
    await (await m.getSubscription())?.unsubscribe(); // it may belong to another key
    const bytes = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), { endpoint } = await m.subscribe({ userVisibleOnly: true, applicationServerKey: bytes });
    await Store.ask({ action: 'remind', on: endpoint, hour }); Store.write('remind', { hour, endpoint }); noted = ''; await note();
  }
  async function move(hour) { const r = now(); await Store.ask({ action: 'remind', on: r.endpoint, hour }); Store.write('remind', { ...r, hour }); }
  async function off() { const r = now(); await Store.ask({ action: 'remind', off: r.endpoint }); await clear(); }
  async function clear() { Store.forget('remind'); noted = ''; try { await caches.delete(NOTE); if (can()) await (await subscription())?.unsubscribe(); } catch {} }
  async function check() { // the phone may have dropped the subscription, or it was blocked in the phone's settings
    if (!now() || !can()) return; await note();
    try { const s = await subscription(); if (Notification.permission !== 'granted' || !s || s.endpoint !== now().endpoint) Store.forget('remind'); } catch {}
  }
  return { can, now, on, move, off, clear, check, note, test: () => Store.ask({ action: 'remind', test: now().endpoint }) };
})();
