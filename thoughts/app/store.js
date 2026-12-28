// The texts live on the device first, so the site opens and saves without a connection.
// When signed in, every change also goes to the private database, and changes from other devices come back. The database is the owner's own Google Sheet (sheet-script.gs).
const Store = (() => {
  const K = 'thoughts:', API = window.CONFIG?.api || '', ready = !!API, DAYS = 864e5;
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(K + k)) ?? d; } catch { return d; } };
  const write = (k, v) => localStorage.setItem(K + k, JSON.stringify(v)), forget = k => localStorage.removeItem(K + k);

  let items = load(), state = read('session', null) ? 'waiting' : 'local', sorted = null;
  const listeners = [], tell = why => listeners.forEach(f => f(why));
  function load() {
    const m = new Map(), raw = localStorage.getItem(K + 'items');
    try { for (const x of JSON.parse(raw) || []) m.set(x.id, x); } catch { localStorage.setItem(K + 'items-broken', raw); } // kept aside; the daily copy steps in (see rescue)
    return m;
  }
  const keep = () => { sorted = null; write('items', [...items.values()]); };

  function put(id, kind, data) {
    const old = items.get(id);
    items.set(id, { id, kind, data, updated: Math.max(Date.now(), (old?.updated || 0) + 1), dirty: true });
    try { keep(); } catch (e) { old ? items.set(id, old) : items.delete(id); sorted = null; throw e; }
    if (old && !old.data.deleted && (data.deleted || shrank(old.data.text, data.text))) toBin(old, data.deleted ? 'deleted' : 'before');
    if (old?.data.deleted && !data.deleted) outOfBin(id);
    later(); copySoon();
  }
  const strip = ({ id, ...d }) => d;
  const show = x => x && !x.data.deleted ? { id: x.id, ...x.data } : undefined;
  const list = kind => [...items.values()].filter(x => x.kind === kind && !x.data.deleted).map(show);
  const thoughts = () => sorted ||= list('thought').sort((a, b) => b.created - a.created); // shared by all who ask: not to be changed in place
  // Books are real ones, with a title and an author. (Before, a book was a question; those are left out, and their thoughts show under הגות.)
  const titled = () => list('book').filter(b => b.title).sort((a, b) => a.order - b.order), books = () => titled().filter(b => !b.waiting);
  const toRead = () => titled().filter(b => b.waiting); // not on the shelf yet

  /* ---- what was deleted, or cut short, stays here for 30 days ---- */
  const shrank = (a = '', b = '') => a.length > 80 && b.length < a.length * .6;
  const bin = () => read('bin', []).filter(x => Date.now() - x.at < 30 * DAYS);
  function toBin(x, why) { try { write('bin', [{ id: x.id, kind: x.kind, data: x.data, why, at: Date.now() }, ...bin()].slice(0, 100)); } catch {} }
  const outOfBin = id => { try { write('bin', bin().filter(x => x.id !== id || x.why !== 'deleted')); } catch {} };
  function bringBack(x) {
    const now = items.get(x.id);
    if (now && !now.data.deleted) put(newId(), x.kind, { ...x.data, text: x.data.text }); // an older version comes back beside the newer one
    else put(x.id, x.kind, x.data);
    write('bin', bin().filter(y => y.at !== x.at || y.id !== x.id));
  }

  /* ---- a copy a day, in another corner of the device, in case this one is lost ---- */
  const copies = (() => {
    const open = () => new Promise((ok, no) => { const r = indexedDB.open('thoughts', 1); r.onupgradeneeded = () => r.result.createObjectStore('copies', { keyPath: 'day' }); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error); });
    const run = async (mode, f) => { const db = await open(); try { return await new Promise((ok, no) => { const tx = db.transaction('copies', mode), q = f(tx.objectStore('copies')); tx.oncomplete = () => ok(q?.result); tx.onerror = tx.onabort = () => no(tx.error); }); } finally { db.close(); } };
    return { save: c => run('readwrite', s => s.put(c)), all: () => run('readonly', s => s.getAll()), drop: day => run('readwrite', s => s.delete(day)), clear: () => run('readwrite', s => s.clear()) };
  })();
  let copyTimer = 0, copied = '';
  const copySoon = (wait = 20000) => { copyTimer ||= setTimeout(copy, wait); };
  async function copy() {
    clearTimeout(copyTimer); copyTimer = 0;
    const count = thoughts().length; if (!count) return;
    const text = dump(); if (text === copied) return; copied = text;
    try {
      const day = new Date().toLocaleDateString('sv'); await copies.save({ day, at: Date.now(), count, text });
      const all = (await copies.all()).map(c => c.day).sort().reverse(), months = new Set();
      for (const d of all.slice(10)) { const m = d.slice(0, 7); if (months.has(m) || months.size >= 12) await copies.drop(d); else months.add(m); } // ten days, then one for each month
    } catch { copied = ''; }
  }
  // The browser lost the texts, but the copy is still there.
  async function rescue() {
    if (items.size) return 0;
    try { const last = (await copies.all()).sort((a, b) => b.at - a.at)[0]; return last && !items.size ? restore(last.text) : 0; } catch { return 0; }
  }
  // From an older copy, only what is missing now comes back. What exists stays as it is.
  function fillFrom(text) {
    let n = 0;
    for (const x of JSON.parse(text).items) { const now = items.get(x.id); if (!x.data.deleted && (!now || now.data.deleted)) { put(x.id, x.kind, x.data); n++; } }
    tell('remote'); return n;
  }

  /* ---- the private database ---- */
  class Denied extends Error {}
  async function call(body) {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const x = await r.json(); if (x.error === 'failed') throw new Error('busy');
    if (x.error) { const e = new Denied(x.error); e.expired = x.error === 'token'; throw e; }
    return x;
  }
  const ask = body => call({ ...body, token: read('session', null)?.token });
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
    clearTimeout(copyTimer); copyTimer = 0; try { await copies.clear(); } catch {}
    for (const k of Object.keys(localStorage)) if (k.startsWith(K) && k !== K + 'look') localStorage.removeItem(k);
    items = load(); sorted = null; state = 'local'; tell('remote'); return true;
  }

  const PART = 200;
  async function round() {
    for (;;) {
      const s = read('session', null); if (!s) return;
      const part = [...items.values()].filter(x => x.dirty).slice(0, PART), sent = new Set(part.map(x => x.id)), since = read('since', 0);
      const got = await call({ action: 'sync', token: s.token, since, items: part.map(({ dirty, ...x }) => x) });
      let changed = false;
      for (const x of part) if (items.get(x.id) === x) items.set(x.id, { ...x, dirty: false }); // edited meanwhile: stays for the next round
      for (const r of got.items) {
        const mine = items.get(r.id); if (r.updated <= (mine?.updated ?? -1)) continue;
        // Written on two devices at once: the later one stays, and the other is not lost.
        if (mine && !mine.data.deleted && mine.data.text !== r.data.text && (mine.dirty || sent.has(r.id) || shrank(mine.data.text, r.data.text))) toBin(mine, 'other');
        items.set(r.id, r); changed = true;
      }
      keep(); write('since', got.rev < since ? 0 : got.rev);
      if (changed) { tell('remote'); copySoon(); }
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
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); else if (copyTimer) copy(); });
  setInterval(() => { if (!document.hidden) sync(); }, 30000);
  addEventListener('storage', e => { if (e.key === K + 'items') { items = load(); sorted = null; tell('remote'); } });

  /* ---- a file to keep ---- */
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
      if (x.updated > (mine?.updated ?? -1)) {
        if (mine && !mine.data.deleted && mine.kind === 'thought' && mine.data.text !== x.data.text) toBin(mine, x.data.deleted ? 'deleted' : 'before');
        items.set(x.id, { id: x.id, kind: x.kind, data: x.data, updated: x.updated, dirty: true }); n++;
      }
    }
    keep(); later(); copySoon(); tell('remote'); return n;
  }
  const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');

  copySoon(4000);
  return {
    ready, read, write, forget, thoughts, books, toRead, sync, ask, signIn, signOut, dump, restore, newId, bin, bringBack, copy, copies: copies.all, fillFrom, rescue,
    thought: id => { const x = items.get(id); return x?.kind === 'thought' ? show(x) : undefined; }, book: id => { const b = show(items.get(id)); return b?.title ? b : undefined; },
    saveThought: t => put(t.id, 'thought', strip(t)), saveBook: b => put(b.id, 'book', strip(b)),
    removeThought: t => put(t.id, 'thought', { deleted: true }), removeBook: b => put(b.id, 'book', { deleted: true }),
    emptyBin: () => write('bin', []),
    // Which prepared update was already applied. It travels with the texts, so it is applied once for all devices.
    get applied() { return Math.max(read('update', 0), items.get('meta-update')?.data.version || 0); },
    set applied(version) { write('update', version); put('meta-update', 'thought', { deleted: true, version }); },
    get state() { return state; }, get unsent() { return [...items.values()].filter(x => x.dirty).length; },
    onChange: f => listeners.push(f)
  };
})();
