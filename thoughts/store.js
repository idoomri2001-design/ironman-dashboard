// The texts live on the device first, so the site opens and saves without a connection.
// When signed in, every change also goes to the private database, and changes from other devices come back. The database is the owner's own Google Sheet (sheet-script.gs).
const Store = (() => {
  const K = 'thoughts:', API = window.CONFIG?.api || '', ready = !!API;
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(K + k)) ?? d; } catch { return d; } };
  const write = (k, v) => localStorage.setItem(K + k, JSON.stringify(v));

  let items = load(), state = read('session', null) ? 'waiting' : 'local';
  const listeners = [], tell = why => listeners.forEach(f => f(why));
  function load() { const m = new Map(); for (const x of read('items', [])) m.set(x.id, x); return m; }
  const keep = () => write('items', [...items.values()]);

  function put(id, kind, data) {
    const old = items.get(id);
    items.set(id, { id, kind, data, updated: Math.max(Date.now(), (old?.updated || 0) + 1), dirty: true });
    try { keep(); } catch (e) { old ? items.set(id, old) : items.delete(id); throw e; }
    later();
  }
  const list = kind => [...items.values()].filter(x => x.kind === kind && !x.data.deleted).map(x => ({ id: x.id, ...x.data }));
  const thoughts = () => list('thought').sort((a, b) => b.created - a.created);
  // Books are real ones, with a title and an author. (Before, a book was a question; those are left out, and their thoughts show under הגות.)
  const books = () => list('book').filter(b => b.title).sort((a, b) => a.order - b.order);
  const strip = ({ id, ...d }) => d;

  /* ---- the private database ---- */
  class Denied extends Error {}
  async function call(body) {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const x = await r.json(); if (x.error === 'failed') throw new Error('busy');
    if (x.error) { const e = new Denied(x.error); e.expired = x.error === 'token'; throw e; }
    return x;
  }
  // The first connection ever chooses the password (claim). After that it is asked for once on each device.
  async function signIn(password, first) {
    const { token } = await call({ action: first ? 'claim' : 'login', password });
    write('session', { token }); write('since', 0);
    for (const [id, x] of items) items.set(id, { ...x, dirty: true });
    keep(); await sync();
  }
  async function signOut() {
    await sync();
    if (state !== 'synced' || [...items.values()].some(x => x.dirty)) return false; // would lose texts that exist only here
    for (const k of Object.keys(localStorage)) if (k.startsWith(K)) localStorage.removeItem(k);
    items = load(); state = 'local'; tell('remote'); return true;
  }

  const PART = 200;
  async function round() {
    for (;;) {
      const s = read('session', null); if (!s) return;
      const part = [...items.values()].filter(x => x.dirty).slice(0, PART), since = read('since', 0);
      const got = await call({ action: 'sync', token: s.token, since, items: part.map(({ dirty, ...x }) => x) });
      let changed = false;
      for (const x of part) if (items.get(x.id) === x) items.set(x.id, { ...x, dirty: false }); // edited meanwhile: stays for the next round
      for (const r of got.items) if (r.updated > (items.get(r.id)?.updated ?? -1)) { items.set(r.id, r); changed = true; }
      keep(); write('since', got.rev < since ? 0 : got.rev);
      if (changed) tell('remote');
      if (part.length < PART && got.rev >= since) return;
    }
  }
  let running = null, timer = 0;
  function sync() {
    if (!ready || !read('session', null)) return Promise.resolve();
    return running ||= (async () => {
      try {
        if (navigator.locks) await navigator.locks.request('thoughts-sync', round); else await round();
        state = 'synced';
      } catch (e) { state = e.expired ? 'expired' : e instanceof Denied ? 'refused' : 'offline'; }
      running = null; tell('state');
    })();
  }
  function later() { if (!read('session', null)) return; if (state === 'synced') state = 'waiting'; tell('state'); clearTimeout(timer); timer = setTimeout(async () => { await running; sync(); }, 2000); }

  addEventListener('online', sync);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  setInterval(() => { if (!document.hidden) sync(); }, 30000);
  addEventListener('storage', e => { if (e.key === K + 'items') { items = load(); tell('remote'); } });

  /* ---- a copy to keep ---- */
  const dump = () => JSON.stringify({ app: 'thoughts', version: 1, items: [...items.values()].map(({ dirty, ...x }) => x) }, null, 1);
  function restore(text) {
    const d = JSON.parse(text); if (d.app !== 'thoughts' || !Array.isArray(d.items)) throw new Error('not a backup');
    let n = 0;
    for (const x of d.items) {
      if (typeof x?.id !== 'string' || !['thought', 'book'].includes(x.kind) || typeof x.updated !== 'number' || !x.data || typeof x.data !== 'object') continue;
      if (!x.data.deleted && (x.kind === 'thought' ? typeof x.data.text !== 'string' || typeof x.data.created !== 'number' : typeof x.data.title !== 'string' && typeof x.data.question !== 'string')) continue;
      // An item that says what its text used to be only re-files a thought: whatever was changed here since then stays.
      const mine = items.get(x.id);
      if (typeof x.was === 'string' && mine) {
        if (mine.data.deleted || (mine.data.book === x.data.book && (mine.data.text !== x.was || x.was === x.data.text))) continue;
        items.set(x.id, { ...mine, data: { ...mine.data, book: x.data.book, text: mine.data.text === x.was ? x.data.text : mine.data.text, ...(x.data.by && !mine.data.by && { by: x.data.by }) }, updated: Math.max(Date.now(), mine.updated + 1), dirty: true }); n++; continue;
      }
      if (x.updated > (items.get(x.id)?.updated ?? -1)) { items.set(x.id, { id: x.id, kind: x.kind, data: x.data, updated: x.updated, dirty: true }); n++; }
    }
    keep(); later(); tell('remote'); return n;
  }

  return {
    ready, read, write, thoughts, books, sync, signIn, signOut, dump, restore,
    thought: id => thoughts().find(t => t.id === id), book: id => books().find(b => b.id === id),
    saveThought: t => put(t.id, 'thought', strip(t)), saveBook: b => put(b.id, 'book', strip(b)),
    removeThought: t => put(t.id, 'thought', { deleted: true }), removeBook: b => put(b.id, 'book', { deleted: true }),
    newId: () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join(''),
    // Which prepared update was already applied. It travels with the texts, so it is applied once for all devices.
    get applied() { return Math.max(read('update', 0), items.get('meta-update')?.data.version || 0); },
    set applied(version) { write('update', version); put('meta-update', 'thought', { deleted: true, version }); },
    get state() { return state; }, get unsent() { return [...items.values()].filter(x => x.dirty).length; },
    onChange: f => listeners.push(f)
  };
})();
