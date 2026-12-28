// The pages. Text is always placed with textContent, never as HTML.
const $ = s => document.querySelector(s), DAY = 864e5, MAX_BOOKS = 12;
const NUM = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט', 'י', 'י״א', 'י״ב'];

function el(tag, props = {}, ...kids) {
  const [name, ...cls] = tag.split('.'), n = document.createElement(name || 'div');
  if (cls.length) n.className = cls.join(' ');
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (k === 'value') n.value = v; else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.flat(9).filter(x => x != null && x !== false)); return n;
}
const button = (text, onclick, cls = 'act', props = {}) => el('button.' + cls, { type: 'button', onclick, ...props }, text);

/* ---- small helpers ---- */
const safeUrl = s => { try { const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(s) ? s : 'https://' + s); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : null; } catch { return null; } };
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };
const midnight = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const dateOf = ms => new Date(ms).toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric' });
const monthOf = ms => new Date(ms).toLocaleDateString('he-IL', { month: 'long', year: 'numeric' });
function ago(ms) {
  const d = Math.round((midnight(new Date()) - midnight(new Date(ms))) / DAY), rtf = new Intl.RelativeTimeFormat('he', { numeric: 'auto' }), f = { format: (n, unit) => rtf.format(n, unit).replace(/\s*\(2\)/, '') }; // some browsers say "חודשיים (2)"
  if (d < 14) return f.format(-d, 'day'); if (d < 60) return f.format(-Math.round(d / 7), 'week');
  if (d < 350) return f.format(-Math.round(d / 30.4), 'month'); return f.format(-Math.round(d / 365.25), 'year');
}
const countOf = n => n === 0 ? 'ריק' : n === 1 ? 'מחשבה אחת' : `${n} מחשבות`;
function linked(text) {
  const out = []; let at = 0;
  for (const m of text.matchAll(/https?:\/\/[^\s<>"]+/g)) {
    const raw = m[0].replace(/[.,;:!?)\]]+$/, ''), u = safeUrl(raw); if (!u) continue;
    out.push(text.slice(at, m.index), el('a', { href: u, target: '_blank', rel: 'noopener noreferrer', dir: 'ltr' }, raw)); at = m.index + raw.length;
  }
  return [...out, text.slice(at)];
}
let toastTimer;
function toast(text, label, act) {
  clearTimeout(toastTimer);
  $('#toast').replaceChildren(el('div', {}, el('span', {}, text), label && button(label, () => { $('#toast').replaceChildren(); act(); }, 'quiet')));
  toastTimer = setTimeout(() => $('#toast').replaceChildren(), label ? 9000 : 4000);
}
function guarded(f) { try { f(); return true; } catch { toast('לא נשמר: האחסון בדפדפן מלא או חסום. כדאי להעתיק את הטקסט.'); return false; } }

/* ---- shared pieces ---- */
const sourceLink = t => t.url && safeUrl(t.url) && el('span', {}, el('a.link', { href: safeUrl(t.url), target: '_blank', rel: 'noopener noreferrer' }, t.urlTitle || el('bdi', {}, host(t.url))), t.urlTitle && [' ', el('bdi.host', {}, host(t.url))]);

function pad({ t, onsave, oncancel }) {
  const d = t || Store.read('draft', {}), edit = !!t;
  const text = el('textarea', { 'aria-label': 'המחשבה', placeholder: 'מה עולה בך?', value: d.text || '', rows: 6 });
  const url = el('input', { type: 'text', inputmode: 'url', dir: 'ltr', 'aria-label': 'כתובת הקישור', placeholder: 'https://', value: d.url || '', autocomplete: 'off', autocapitalize: 'off' });
  const name = el('input', { type: 'text', 'aria-label': 'שם לקישור', placeholder: 'שם, כדי לזכור מה זה (לא חובה)', value: d.urlTitle || '', autocomplete: 'off' });
  const source = el('div.source', { hidden: !d.url }, url, name);
  const more = button('הוספת קישור', () => { source.hidden = false; more.remove(); url.focus(); }, 'quiet');
  const draft = () => { if (!edit) try { Store.write('draft', { text: text.value, url: url.value, urlTitle: name.value }); } catch {} };
  function save() {
    let body = text.value.trim(), link = url.value.trim();
    if (link && !(link = safeUrl(link))) { toast('הכתובת של הקישור לא נראית תקינה.'); url.focus(); return; }
    // A link pasted alone on a line becomes the source of the thought.
    if (!link) { const m = body.match(/^[ \t]*(https?:\/\/\S+)[ \t]*$/m); if (m && safeUrl(m[1])) { link = safeUrl(m[1]); body = body.replace(m[0], '').replace(/\n{3,}/g, '\n\n').trim(); } }
    if (!body && !link) { text.focus(); return; }
    onsave({ text: body, url: link || '', urlTitle: link ? name.value.trim() : '' });
  }
  const box = el('.pad', {}, text, source,
    el('.under', {}, el('div', {}, !d.url && more), el('.row', {}, oncancel && button('ביטול', oncancel), button('שמירה', save, 'act.main'))));
  box.addEventListener('input', draft);
  box.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save(); } });
  box.focusText = () => { text.focus(); text.setSelectionRange(text.value.length, text.value.length); };
  return box;
}

function move(t, bookId) {
  if (!guarded(() => Store.saveThought({ ...t, book: bookId }))) return;
  render(); const b = Store.book(bookId); toast(b ? `הונח בספר „${b.question}”` : 'הוחזר לדפים הפזורים', 'ביטול', () => { const now = Store.thought(t.id); if (now) guarded(() => Store.saveThought({ ...now, book: t.book || '' })); render(); });
}
function picker(t) {
  const loose = !Store.book(t.book);
  return el('select', { 'aria-label': 'ספר', onchange: e => move(t, e.target.value) },
    el('option', { value: '', selected: loose }, loose ? 'לבחור ספר' : 'דפים פזורים'),
    Store.books().map((b, i) => el('option', { value: b.id, selected: b.id === t.book }, `${NUM[i] || ''} · ${b.question}`)));
}
function passages(list, { showBook = true, sort = false } = {}) {
  const books = Store.books(), all = Store.thoughts();
  return el('ul.passages', {}, list.map(t => {
    const b = books.find(x => x.id === t.book), guess = sort && Mind.suggest(t, books, all);
    return el('li', {},
      el('a.words.clip', { href: '#/t/' + t.id }, t.text || t.urlTitle || host(t.url)),
      el('.meta', {}, el('time', { datetime: new Date(t.created).toISOString() }, dateOf(t.created)), t.text && sourceLink(t), showBook && b && el('a', { href: '#/book/' + b.id }, b.question), t.fav && el('span.fav', {}, 'מועדף')),
      sort && el('.row', {}, guess && button(`לשים ב„${guess.question}”`, () => move(t, guess.id)), picker(t)));
  }));
}
function byMonth(list, opt) {
  const out = []; let key, group;
  for (const t of list) { const m = monthOf(t.created); if (m !== key) { key = m; group = []; out.push([m, group]); } group.push(t); }
  return out.map(([m, g]) => [el('h2.month', {}, m), passages(g, opt)]);
}

/* ---- the thought from the past ---- */
let pastId;
function choosePast(other) {
  const now = new Date(), old = Store.thoughts().filter(t => midnight(now) - midnight(new Date(t.created)) >= DAY && t.id !== other);
  if (!old.length) return null;
  const seen = Store.read('seen', {}), fresh = old.filter(t => !(Date.now() - (seen[t.id] || 0) < DAY / 2));
  const sameDay = fresh.filter(t => { const d = new Date(t.created); return d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() < now.getFullYear(); });
  // Otherwise one of those not met for the longest time; anything older than a week comes first.
  const ripe = old.filter(t => Date.now() - t.created > 7 * DAY), pool = (ripe.length ? ripe : old).sort((a, b) => (seen[a.id] || 0) - (seen[b.id] || 0));
  const top = sameDay.length ? sameDay : pool.slice(0, Math.max(1, Math.ceil(pool.length / 4)));
  return top[Math.floor(Math.random() * top.length)];
}
function past() {
  let t = pastId && Store.thought(pastId);
  if (!t && (t = choosePast())) meet(t);
  if (!t) return el('section.past', {}, el('p.from', {}, 'עד שיהיה לך עבר לחזור אליו'), el('blockquote', {}, 'כמחשבות שתרבה לחשוב, כן תהיה רוחך; כי הנפש נצבעת בצבע מחשבותיה.'), el('p.meta', {}, 'מרקוס אורליוס, מחשבות, ספר ה׳, 16'));
  const text = t.text || t.urlTitle || host(t.url);
  return el('section.past', { 'aria-label': 'מחשבה מהעבר' }, el('p.from', {}, `כתבת ${ago(t.created)}`),
    el('blockquote', {}, el('a', { href: '#/t/' + t.id }, text.length > 260 ? text.slice(0, 250).replace(/\s+\S*$/, '') + '…' : text)), t.text && sourceLink(t),
    el('.row', {}, favButton(t), Store.thoughts().length > 2 && button('מחשבה אחרת', () => { const n = choosePast(t.id); if (n) { meet(n); render(); } }, 'quiet')));
}
function meet(t) { pastId = t.id; try { Store.write('seen', { ...Store.read('seen', {}), [t.id]: Date.now() }); } catch {} }
const favButton = t => button(t.fav ? 'במועדפים' : 'למועדפים', () => { guarded(() => Store.saveThought({ ...t, fav: !t.fav })); render(); }, 'quiet', { 'aria-pressed': String(!!t.fav) });

/* ---- pages ---- */
function home() {
  const all = Store.thoughts(), loose = all.filter(t => !Store.book(t.book)), rest = all.filter(t => Store.book(t.book)).slice(0, 5);
  const box = pad({ onsave: v => {
    const t = { id: Store.newId(), ...v, book: '', fav: false, created: Date.now() };
    if (!guarded(() => Store.saveThought(t))) return;
    Store.write('draft', {}); render();
    const g = Mind.suggest(t, Store.books(), Store.thoughts());
    g ? toast(`נשמר. נראה שזה שייך ל„${g.question}”`, 'לשים שם', () => move(Store.thought(t.id) || t, g.id)) : toast('נשמר בדפים הפזורים');
  } });
  return [el('h1.sr', {}, 'כתיבה'), box, past(),
    loose.length > 0 && el('section', {}, el('.head', {}, el('h2', {}, 'דפים פזורים'), loose.length > 4 && el('a', { href: '#/loose' }, `כל ה־${loose.length}`)), el('p.lead', {}, 'מה שנכתב ועוד לא מצא ספר. אין מה למהר.'), passages(loose.slice(0, 4), { sort: true })),
    rest.length > 0 && el('section', {}, el('h2', {}, 'לאחרונה בספרים'), passages(rest))];
}
const loosePage = () => { const l = Store.thoughts().filter(t => !Store.book(t.book)); return [el('h1', {}, 'דפים פזורים'), l.length ? passages(l, { sort: true }) : el('p.lead', {}, 'הכול מצא את מקומו.')]; };

function shelf() {
  const books = Store.books(), all = Store.thoughts(), loose = all.filter(t => !Store.book(t.book)).length;
  const input = el('input.field', { 'aria-label': 'השאלה של הספר החדש', placeholder: 'איזו שאלה חוזרת אליך?', maxlength: 80 });
  const add = e => { e.preventDefault(); const q = input.value.trim(); if (!q) return input.focus(); const b = { id: Store.newId(), question: q, order: Math.max(0, ...books.map(x => x.order)) + 1 }; if (guarded(() => Store.saveBook(b))) go('#/book/' + b.id); };
  return [el('h1', {}, 'ספרים'), el('p.lead', {}, 'כל ספר הוא שאלה שחוזרים אליה, והמחשבות שבו הן ניסיונות לענות.'),
    el('ul.contents', {}, books.map((b, i) => { const n = all.filter(t => t.book === b.id).length, a = el('a', { href: '#/book/' + b.id }, el('span.no', { 'aria-hidden': 'true' }, NUM[i]), el('h2', {}, b.question), el('span.dots'), el('span.count', {}, countOf(n))); return el('li', {}, a); })),
    loose > 0 && el('p', {}, el('a.quiet', { href: '#/loose' }, `דפים פזורים: ${countOf(loose)}`)),
    el('section', {}, el('h2', {}, 'ספר חדש'), books.length < MAX_BOOKS ? el('form.inline', { onsubmit: add }, input, el('button.act', {}, 'פתיחה')) : el('p.lead', {}, 'שנים־עשר ספרים, כמו אצל מרקוס. כדי לפתוח חדש צריך להיפרד מאחד, או לנסח אותו מחדש.'))];
}
let renaming = false;
function bookPage(id) {
  const books = Store.books(), i = books.findIndex(b => b.id === id), b = books[i]; if (!b) return lost();
  const list = Store.thoughts().filter(t => t.book === id), input = el('input.field.big', { value: b.question, maxlength: 80, 'aria-label': 'השאלה' });
  const save = e => { e.preventDefault(); const q = input.value.trim(); if (q && guarded(() => Store.saveBook({ ...b, question: q }))) { renaming = false; render(); } };
  const remove = () => { if (guarded(() => Store.removeBook(b))) { go('#/books'); toast('הספר נסגר, והמחשבות שבו חזרו לדפים הפזורים', 'ביטול', () => { guarded(() => Store.saveBook(b)); render(); }); } };
  return [el('p.from', {}, `ספר ${NUM[i]}`), renaming ? el('form.inline', { onsubmit: save }, input, el('button.act', {}, 'שמירה')) : el('h1', {}, b.question),
    el('.row', {}, el('span.meta', {}, countOf(list.length)), !renaming && button('ניסוח מחדש', () => { renaming = true; render(); $('.big').focus(); }, 'quiet'), button('סגירת הספר', remove, 'quiet')),
    list.length ? byMonth(list, { showBook: false }) : el('p.lead', {}, 'עוד לא נכתב כאן דבר. מחשבה נכנסת לספר מתוך הדפים הפזורים, או מתוך העמוד שלה.')];
}

let editing = false;
function thoughtPage(id) {
  const t = Store.thought(id); if (!t) return lost();
  if (editing) return [el('h1.sr', {}, 'עריכה'), el('.one', {}, pad({ t, oncancel: () => { editing = false; render(); }, onsave: v => { const now = Store.thought(id) || t; if (guarded(() => Store.saveThought({ ...now, ...v }))) { editing = false; render(); toast('נשמר'); } } }))];
  const near = Mind.echoes(t, Store.thoughts());
  const remove = () => { if (guarded(() => Store.removeThought(t))) { go(Store.book(t.book) ? '#/book/' + t.book : '#/'); toast('המחשבה נמחקה', 'ביטול', () => { guarded(() => Store.saveThought(t)); render(); }); } };
  return [el('article.one', {}, el('h1.sr', {}, 'מחשבה'), el('p.from', {}, el('time', { datetime: new Date(t.created).toISOString() }, `${dateOf(t.created)}, ${ago(t.created)}`)),
    t.text && el('.full', {}, linked(t.text)), sourceLink(t) && el('p.cite', {}, sourceLink(t)),
    el('.row.tools', {}, picker(t), favButton(t), button('עריכה', () => { editing = true; render(); $('.pad').focusText(); }, 'quiet'), button('מחיקה', remove, 'quiet'))),
    near.length > 0 && el('section', {}, el('h2', {}, 'הדים'), el('p.lead', {}, 'מחשבות אחרות שלך שמדברות עם זו.'), passages(near))];
}
const favorites = () => { const l = Store.thoughts().filter(t => t.fav); return [el('h1', {}, 'מועדפים'), l.length ? passages(l) : el('p.lead', {}, 'מחשבות ששווה לשמור קרוב יופיעו כאן. מסמנים אותן מתוך העמוד של כל מחשבה.')]; };

let query = '', onlyLinks = false;
function search() {
  const out = el('div', { 'aria-live': 'polite' });
  const input = el('input.field.big', { type: 'search', 'aria-label': 'חיפוש', placeholder: 'מילה, שאלה או אתר', value: query, oninput: e => { query = e.target.value; show(); } });
  const toggle = button('רק עם קישור', () => { onlyLinks = !onlyLinks; toggle.setAttribute('aria-pressed', onlyLinks); show(); }, 'quiet', { 'aria-pressed': String(onlyLinks) });
  function show() {
    const books = new Map(Store.books().map(b => [b.id, b.question])), parts = Mind.fold(query).split(/\s+/).filter(Boolean);
    const hit = Store.thoughts().filter(t => { if (onlyLinks && !t.url && !/https?:\/\//.test(t.text)) return false; const s = Mind.fold(`${t.text} ${t.url} ${t.urlTitle} ${books.get(t.book) || ''}`); return parts.every(p => s.includes(p)); });
    out.replaceChildren(...[el('p.meta', {}, hit.length ? countOf(hit.length) : parts.length || onlyLinks ? 'לא נמצאה מחשבה כזאת. אפשר לנסות מילה קצרה יותר.' : 'כאן יופיע כל מה שייכתב.'), byMonth(hit)].flat(9));
  }
  show(); return [el('h1.sr', {}, 'חיפוש'), input, toggle, out];
}

const STATUS = { local: () => Store.ready ? 'נשמר רק במכשיר הזה. כניסה לסנכרון' : 'נשמר רק במכשיר הזה', waiting: () => 'ממתין לסנכרון', synced: () => 'מסונכרן', offline: () => 'אין חיבור. הכול שמור כאן ויסונכרן בהמשך', expired: () => 'צריך להיכנס מחדש כדי לסנכרן', refused: () => 'הסנכרון נדחה. לפרטים' };
function status() { $('#status').textContent = STATUS[Store.state](); }
function settings() {
  const msg = el('p.warn', { role: 'alert' }), s = Store.state;
  const email = el('input.field', { type: 'email', dir: 'ltr', autocomplete: 'username', required: true, value: Store.email || '' }), pass = el('input.field', { type: 'password', dir: 'ltr', autocomplete: 'current-password', required: true }), send = el('button.act.main', {}, 'כניסה');
  const enter = async e => { e.preventDefault(); send.disabled = true; msg.textContent = ''; try { await Store.signIn(email.value.trim(), pass.value); render(); toast(Store.state === 'synced' ? 'מסונכרן' : STATUS[Store.state]()); } catch (x) { msg.textContent = x instanceof TypeError ? 'אין חיבור לשרת. כדאי לנסות שוב.' : 'הכניסה לא הצליחה. כדאי לבדוק את הדוא״ל והסיסמה.'; } send.disabled = false; };
  const leave = async () => { if (await Store.signOut()) { pastId = null; render(); toast('יצאת, והטקסטים הוסרו מהמכשיר הזה'); } else toast('לא יצאת: יש כאן טקסטים שעוד לא סונכרנו.'); };
  const save = () => { const a = el('a', { href: URL.createObjectURL(new Blob([Store.dump()], { type: 'application/json' })), download: `מחשבות-${new Date().toLocaleDateString('sv')}.json` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); };
  const file = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => { const f = file.files[0]; if (!f) return; try { const n = Store.restore(await f.text()); toast(n ? `שוחזרו ${n} פריטים` : 'הכול כבר נמצא כאן'); } catch { toast('הקובץ הזה הוא לא גיבוי של האתר.'); } } });
  return [el('h1', {}, 'הגדרות'),
    el('section', {}, el('h2', {}, 'סנכרון'),
      !Store.ready ? el('p.lead', {}, 'מסד הנתונים עוד לא חובר, ולכן הטקסטים נשמרים רק בדפדפן הזה. עד אז כדאי להוריד גיבוי מדי פעם.')
      : s === 'local' || s === 'expired' ? [el('p.lead', {}, 'כניסה תחבר את המכשיר הזה לשאר המכשירים שלך. מה שכבר נכתב כאן יצטרף.'), el('form.stack', { onsubmit: enter }, el('label', {}, 'דוא״ל', email), el('label', {}, 'סיסמה', pass), msg, el('div', {}, send))]
      : [el('p.lead', {}, s === 'refused' ? 'השרת דחה את הבקשה. ייתכן שהקובץ setup.sql עוד לא הורץ.' : STATUS[s]()), el('p.lead', {}, el('bdi', {}, Store.email)), el('.row', {}, button('סנכרון עכשיו', async () => { await Store.sync(); render(); toast(STATUS[Store.state]()); }), button('יציאה מהמכשיר הזה', leave, 'quiet'))]),
    el('section', {}, el('h2', {}, 'גיבוי'), el('p.lead', {}, 'קובץ אחד עם כל המחשבות והספרים. שחזור מוסיף ומעדכן, ולא מוחק.'), el('.row', {}, button('הורדת גיבוי', save), button('שחזור מקובץ', () => file.click()), file))];
}
const lost = () => [el('h1', {}, 'הדף הזה כבר לא כאן'), el('p.lead', {}, el('a', { href: '#/' }, 'חזרה לכתיבה'))];

/* ---- moving between pages ---- */
let stale = false;
const go = h => { if (location.hash === h) render(); else location.hash = h; };
function render() {
  const [, page = '', id] = location.hash.split('/'); stale = false;
  const pages = { '': home, loose: loosePage, books: shelf, book: () => bookPage(id), t: () => thoughtPage(id), favorites, search, settings };
  $('#main').replaceChildren(...[(pages[page] || lost)()].flat(9).filter(Boolean)); status();
  const tab = { '': '#/', loose: '#/', books: '#/books', book: '#/books', favorites: '#/favorites', search: '#/search' }[page];
  document.querySelectorAll('nav a').forEach(a => a.getAttribute('href') === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
}
addEventListener('hashchange', () => { editing = renaming = false; render(); scrollTo(0, 0); $('#main').focus({ preventScroll: true }); });
// News from another device never pulls the page from under someone who is typing.
const typing = () => editing || renaming || /^(TEXTAREA|INPUT|SELECT)$/.test(document.activeElement?.tagName);
Store.onChange(why => { status(); if (why !== 'remote') return; if (typing()) stale = true; else render(); });
document.addEventListener('focusout', () => setTimeout(() => { if (stale && !typing()) render(); }, 200));

render(); Store.sync();
navigator.storage?.persist?.();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
