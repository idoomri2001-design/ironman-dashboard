// The texts live on the device first, so the site opens and saves without a connection.
// When signed in, every change also goes to the private database, and changes from other devices come back.
const Store = (() => {
  const K = 'thoughts:', C = window.CONFIG || {}, ready = !!(C.supabaseUrl && C.supabaseKey), base = (C.supabaseUrl || '').replace(/\/+$/, '');
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(K + k)) ?? d; } catch { return d; } };
  const write = (k, v) => localStorage.setItem(K + k, JSON.stringify(v));

  // Fixed ids and time 0, so two devices start from the same shelf and any real edit wins over it.
  const FIRST = [
    ['מה בשליטתי?', 'שליטה לשלוט רצון בחירה החלטה חירות חופש לקבל לשחרר גורל כעס פחד דאגה תגובה'],
    ['מה זה לחיות טוב?', 'חיים אושר שמחה משמעות הרגל מידה טובה סיפוק הנאה עבודה גוף מנוחה פשטות'],
    ['לאן הולך הזמן?', 'זמן רגע עבר עתיד הווה זיכרון שעה שנה ילדות להזדקן המתנה סבלנות'],
    ['מי אני?', 'עצמי זהות נפש אופי שינוי להשתנות תודעה אגו בדידות לבד'],
    ['מה מגיע לאחרים ממני?', 'אנשים אהבה חברות חבר משפחה הורים צדק מוסר חסד סליחה אחריות נתינה הקשבה'],
    ['מה אפשר לדעת?', 'ידיעה אמת ספק שפה מילים מדע אמונה אלוהים מציאות שכל הבנה ודאות טעות'],
    ['מה יישאר?', 'מוות למות סוף אובדן געגוע מורשת טבע יקום נצח חולף שכחה']
  ].map(([question, words], i) => ({ id: 'book-' + (i + 1), kind: 'book', updated: 0, data: { question, words, order: i + 1 } }));

  let items = load(), state = read('session', null) ? 'waiting' : 'local';
  const listeners = [], tell = why => listeners.forEach(f => f(why));
  function load() { const m = new Map(FIRST.map(x => [x.id, x])); for (const x of read('items', [])) m.set(x.id, x); return m; }
  const keep = () => write('items', [...items.values()].filter(x => x.updated));

  function put(id, kind, data) {
    const old = items.get(id);
    items.set(id, { id, kind, data, updated: Math.max(Date.now(), (old?.updated || 0) + 1), dirty: true });
    try { keep(); } catch (e) { old ? items.set(id, old) : items.delete(id); throw e; }
    later();
  }
  const list = kind => [...items.values()].filter(x => x.kind === kind && !x.data.deleted).map(x => ({ id: x.id, ...x.data }));
  const thoughts = () => list('thought').sort((a, b) => b.created - a.created);
  const books = () => list('book').sort((a, b) => a.order - b.order);
  const strip = ({ id, ...d }) => d;

  /* ---- the private database ---- */
  class Denied extends Error {}
  async function call(path, opt = {}, token) {
    const r = await fetch(base + path, { ...opt, headers: { apikey: C.supabaseKey, 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }), ...opt.headers } });
    const text = await r.text(); let body = null; try { body = text ? JSON.parse(text) : null; } catch {}
    if (!r.ok) { const E = [400, 401, 403].includes(r.status) ? Denied : Error; throw new E(body?.msg || body?.message || body?.error_description || 'HTTP ' + r.status); }
    return body;
  }
  const saveSession = s => write('session', { access: s.access_token, refresh: s.refresh_token, until: Date.now() + s.expires_in * 1000, user: s.user.id, email: s.user.email });
  async function token() {
    const s = read('session', null); if (!s) return null;
    if (s.until - Date.now() > 60000) return s;
    try { saveSession(await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: s.refresh }) })); }
    catch (e) { if (e instanceof Denied) e.expired = true; throw e; }
    return read('session', null);
  }
  async function signIn(email, password) {
    saveSession(await call('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) }));
    await sync();
  }
  async function signOut() {
    await sync();
    if (state !== 'synced' || [...items.values()].some(x => x.dirty)) return false; // would lose texts that exist only here
    const s = read('session', null); call('/auth/v1/logout?scope=local', { method: 'POST' }, s?.access).catch(() => {});
    for (const k of Object.keys(localStorage)) if (k.startsWith(K)) localStorage.removeItem(k);
    items = load(); state = 'local'; tell('remote'); return true;
  }

  const PAGE = 500;
  async function round() {
    const s = await token(); if (!s) return;
    let changed = false;
    for (let from = 0; ; from += PAGE) {
      const rows = await call(`/rest/v1/thoughts_items?select=id,kind,data,updated_at&order=id&limit=${PAGE}&offset=${from}`, {}, s.access);
      for (const r of rows) if (r.updated_at > (items.get(r.id)?.updated ?? -1)) { items.set(r.id, { id: r.id, kind: r.kind, data: r.data, updated: r.updated_at }); changed = true; }
      if (rows.length < PAGE) break;
    }
    if (changed) { keep(); tell('remote'); }
    const dirty = [...items.values()].filter(x => x.dirty);
    for (let i = 0; i < dirty.length; i += PAGE) {
      const part = dirty.slice(i, i + PAGE);
      await call('/rest/v1/thoughts_items?on_conflict=user_id,id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(part.map(x => ({ user_id: s.user, id: x.id, kind: x.kind, data: x.data, updated_at: x.updated }))) }, s.access);
      for (const x of part) if (items.get(x.id) === x) items.set(x.id, { ...x, dirty: false }); // edited meanwhile: stays for the next round
      keep();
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
  function later() { if (!read('session', null)) return; if (state === 'synced') state = 'waiting'; tell('state'); clearTimeout(timer); timer = setTimeout(async () => { await running; sync(); }, 800); }

  addEventListener('online', sync);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  setInterval(() => { if (!document.hidden) sync(); }, 60000);
  addEventListener('storage', e => { if (e.key === K + 'items') { items = load(); tell('remote'); } });

  /* ---- a copy to keep ---- */
  const dump = () => JSON.stringify({ app: 'thoughts', version: 1, items: [...items.values()].map(({ dirty, ...x }) => x) }, null, 1);
  function restore(text) {
    const d = JSON.parse(text); if (d.app !== 'thoughts' || !Array.isArray(d.items)) throw new Error('not a backup');
    let n = 0;
    for (const x of d.items) {
      if (typeof x?.id !== 'string' || !['thought', 'book'].includes(x.kind) || typeof x.updated !== 'number' || !x.data || typeof x.data !== 'object') continue;
      if (!x.data.deleted && (x.kind === 'thought' ? typeof x.data.text !== 'string' || typeof x.data.created !== 'number' : typeof x.data.question !== 'string')) continue;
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
    get state() { return state; }, get email() { return read('session', null)?.email; }, get unsent() { return [...items.values()].filter(x => x.dirty).length; },
    onChange: f => listeners.push(f)
  };
})();
