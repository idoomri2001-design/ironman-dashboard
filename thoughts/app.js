// The pages. Text is always placed with textContent, never as HTML.
const $ = s => document.querySelector(s), DAY = 864e5;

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
const countOf = n => n === 0 ? 'ריק' : n === 1 ? 'קטע אחד' : `${n} קטעים`;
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
// A thought is kept in one of these places: יומן (one page a day), הגות (''), ציטוטים, or a book.
const QUOTES = 'quotes', DAILY = 'daily', isQuote = t => t.book === QUOTES, isDaily = t => t.book === DAILY, isMine = t => !isQuote(t) && !isDaily(t) && !Store.book(t.book);
const pageOf = place => place === QUOTES ? '#/quotes' : place === DAILY ? '#/' : Store.book(place) ? '#/book/' + place : '#/own';
const sourceLink = t => t.url && safeUrl(t.url) && el('span', {}, el('a.link', { href: safeUrl(t.url), target: '_blank', rel: 'noopener noreferrer' }, t.urlTitle || el('bdi', {}, host(t.url))), t.urlTitle && [' ', el('bdi.host', {}, host(t.url))]);

// `place` is where a new thought will be kept: '' for הגות, or a book. Each keeps its own draft.
function pad({ t, place = '', hint = 'מה עולה בך?', onsave, oncancel }) {
  const key = place ? 'draft-' + place : 'draft', d = t || Store.read(key, {}), edit = !!t;
  const text = el('textarea', { 'aria-label': 'המחשבה', placeholder: hint, value: d.text || '', rows: 6 });
  const url = el('input', { type: 'text', inputmode: 'url', dir: 'ltr', 'aria-label': 'כתובת הקישור', placeholder: 'https://', value: d.url || '', autocomplete: 'off', autocapitalize: 'off' });
  const name = el('input', { type: 'text', 'aria-label': 'שם לקישור', placeholder: 'שם, כדי לזכור מה זה (לא חובה)', value: d.urlTitle || '', autocomplete: 'off' });
  const by = (t ? isQuote(t) : place === QUOTES) && el('input', { type: 'text', 'aria-label': 'מי אמר', placeholder: 'מי אמר?', value: d.by || '', maxlength: 120, autocomplete: 'off' });
  const source = el('div.source', { hidden: !d.url }, url, name);
  const more = button('הוספת קישור', () => { source.hidden = false; more.remove(); url.focus(); }, 'quiet');
  const draft = () => { if (!edit) try { Store.write(key, { text: text.value, url: url.value, urlTitle: name.value, by: by ? by.value : '' }); } catch {} };
  function save() {
    let body = text.value.trim(), link = url.value.trim();
    if (link && !(link = safeUrl(link))) { toast('הכתובת של הקישור לא נראית תקינה.'); url.focus(); return; }
    // A link pasted alone on a line becomes the source of the thought.
    if (!link) { const m = body.match(/^[ \t]*(https?:\/\/\S+)[ \t]*$/m); if (m && safeUrl(m[1])) { link = safeUrl(m[1]); body = body.replace(m[0], '').replace(/\n{3,}/g, '\n\n').trim(); } }
    if (!body && !link) { text.focus(); return; }
    onsave({ text: body, url: link || '', urlTitle: link ? name.value.trim() : '', ...(by && { by: by.value.trim() }) });
  }
  const box = el('.pad', {}, text, by, source,
    el('.under', {}, el('div', {}, !d.url && more), el('.row', {}, oncancel && button('ביטול', oncancel), button('שמירה', save, 'act.main'))));
  box.addEventListener('input', draft);
  box.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save(); } });
  box.focusText = () => { text.focus(); text.setSelectionRange(text.value.length, text.value.length); };
  return box;
}

function move(t, bookId) {
  if (!guarded(() => Store.saveThought({ ...t, book: bookId }))) return;
  render(); const b = Store.book(bookId); toast(b ? `עבר ל„${b.title}”` : bookId === QUOTES ? 'עבר לציטוטים' : bookId === DAILY ? 'עבר ליומן' : 'עבר להגות', 'ביטול', () => { const now = Store.thought(t.id); if (now) guarded(() => Store.saveThought({ ...now, book: t.book || '' })); render(); });
}
const picker = t => el('select', { 'aria-label': 'מקום', onchange: e => move(t, e.target.value) },
  el('option', { value: DAILY, selected: isDaily(t) }, 'יומן'), el('option', { value: '', selected: isMine(t) }, 'הגות'), el('option', { value: QUOTES, selected: isQuote(t) }, 'ציטוטים'), Store.books().map(b => el('option', { value: b.id, selected: b.id === t.book }, b.title)));
function passages(list, { showPlace = true } = {}) {
  const books = Store.books();
  return el('ul.passages', {}, list.map(t => {
    const b = books.find(x => x.id === t.book);
    return el('li', {},
      el('a.words.clip', { href: '#/t/' + t.id }, t.text || t.urlTitle || host(t.url)),
      isQuote(t) && t.by && el('.by', {}, t.by),
      el('.meta', {}, showPlace && (b ? el('a', { href: '#/book/' + b.id }, b.title) : isQuote(t) ? el('a', { href: '#/quotes' }, 'ציטוטים') : isDaily(t) ? el('a', { href: '#/' }, 'יומן') : el('a', { href: '#/own' }, 'הגות')), el('time', { datetime: new Date(t.created).toISOString() }, dateOf(t.created)), t.text && sourceLink(t), t.fav && el('span.fav', {}, 'מועדף')));
  }));
}
// Writes a new thought where the pad stands.
const writer = (place, hint) => pad({ place, hint, onsave: v => {
  if (!guarded(() => Store.saveThought({ id: Store.newId(), ...v, book: place, fav: false, created: Date.now() }))) return;
  Store.write(place ? 'draft-' + place : 'draft', {}); render(); toast('נשמר');
} });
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
  const text = t.text || t.urlTitle || host(t.url), b = Store.book(t.book);
  return el('section.past', { 'aria-label': 'מחשבה מהעבר' }, el('p.from', {}, b ? [`מתוך `, el('a', { href: '#/book/' + b.id }, b.title), b.author && `, ${b.author}`] : isQuote(t) ? t.by || 'ציטוט' : `כתבת ${ago(t.created)}`),
    el('blockquote', {}, el('a', { href: '#/t/' + t.id }, text.length > 260 ? text.slice(0, 250).replace(/\s+\S*$/, '') + '…' : text)), t.text && sourceLink(t),
    el('.row', {}, favButton(t), Store.thoughts().length > 2 && button('מחשבה אחרת', () => { const n = choosePast(t.id); if (n) { meet(n); render(); } }, 'quiet')));
}
function meet(t) { pastId = t.id; try { Store.write('seen', { ...Store.read('seen', {}), [t.id]: Date.now() }); } catch {} }
const favButton = t => button(t.fav ? 'במועדפים' : 'למועדפים', () => { guarded(() => Store.saveThought({ ...t, fav: !t.fav })); render(); }, 'quiet', { 'aria-pressed': String(!!t.fav) });

/* ---- pages ---- */
// The daily page. It saves by itself while writing. Another device writing on the same day makes a second entry, so neither covers the other.
const sameDay = (a, b) => midnight(new Date(a)).getTime() === midnight(new Date(b)).getTime();
const dayOf = ms => new Date(ms).toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long', ...(new Date(ms).getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) });
let shownDay = 0;
function home() {
  shownDay = Date.now();
  const days = Store.thoughts().filter(isDaily), now = days.find(t => sameDay(t.created, shownDay)), rest = days.filter(t => t !== now);
  const id = now?.id || Store.newId(), created = now?.created || Date.now(), note = el('span.meta', { 'aria-live': 'polite' }, now ? 'נשמר' : '');
  const text = el('textarea', { 'aria-label': 'הכתיבה של היום', placeholder: 'מה עבר עליך היום?', value: now?.text || '', rows: 8, maxlength: 40000 });
  let timer = 0;
  const save = () => {
    clearTimeout(timer); timer = 0;
    const old = Store.thought(id), body = text.value.trim();
    if (body === (old?.text || '')) return;
    if (guarded(() => body ? Store.saveThought({ url: '', urlTitle: '', fav: false, book: DAILY, created, ...old, id, text: body }) : Store.removeThought({ id }))) note.textContent = body ? 'נשמר' : '';
  };
  text.addEventListener('input', () => { note.textContent = ''; clearTimeout(timer); timer = setTimeout(save, 700); });
  text.addEventListener('blur', save); flush = () => { if (timer) save(); };
  return [el('h1.day', {}, dayOf(shownDay)), el('.pad.today', {}, text, el('.under', {}, note)), past(),
    rest.length > 0 && el('section', {}, el('h2', {}, 'ימים קודמים'), el('.days', {}, rest.map(t => el('article', {}, el('h3', {}, el('a', { href: '#/t/' + t.id }, dayOf(t.created))), el('p', {}, linked(t.text))))))];
}
let flush = () => {};
function own() {
  const mine = Store.thoughts().filter(isMine);
  return [el('h1', {}, 'הגות'), el('p.lead', {}, 'משפטים ומחשבות פילוסופיות שלי.'), el('.short', {}, writer('', 'משפט, תהייה, שאלה')), mine.length > 0 && el('.whole', {}, byMonth(mine, { showPlace: false }))];
}

function bookForm(b, done) {
  const title = el('input.field', { value: b.title || '', maxlength: 120, required: true, autocomplete: 'off' }), author = el('input.field', { value: b.author || '', maxlength: 120, autocomplete: 'off' });
  return el('form.stack', { onsubmit: e => { e.preventDefault(); if (title.value.trim()) done({ ...b, title: title.value.trim(), author: author.value.trim() }); } },
    el('label', {}, 'שם הספר', title), el('label', {}, 'מאת', author), el('div', {}, el('button.act', {}, b.title ? 'שמירה' : 'הוספה')));
}
function shelf() {
  const books = Store.books(), all = Store.thoughts();
  const add = b => { b = { ...b, id: Store.newId(), order: Math.max(0, ...books.map(x => x.order)) + 1 }; if (guarded(() => Store.saveBook(b))) go('#/book/' + b.id); };
  return [el('h1', {}, 'ספרים'), el('p.lead', {}, books.length ? 'קטעים ששמרת מספרים שקראת.' : 'עוד אין כאן ספרים. הוסף ספר, ושמור ממנו קטעים שתרצה לחזור אליהם.'),
    el('ul.contents', {}, books.map(b => el('li', {}, el('a', { href: '#/book/' + b.id }, el('span.titles', {}, el('h2', {}, b.title), b.author && el('span.author', {}, b.author)), el('span.dots'), el('span.count', {}, countOf(all.filter(t => t.book === b.id).length)))))),
    el('section', {}, el('h2', {}, 'ספר חדש'), bookForm({}, add))];
}
function quotes() {
  const list = Store.thoughts().filter(isQuote);
  return [el('h1', {}, 'ציטוטים'), el('p.lead', {}, 'דברים שאמרו אחרים, ולא מתוך ספר.'), el('.whole', {}, passages(list, { showPlace: false })), el('section', {}, el('h2', {}, 'ציטוט חדש'), writer(QUOTES, 'מה נאמר?'))];
}
let renaming = false;
function bookPage(id) {
  const b = Store.book(id); if (!b) return lost();
  const list = Store.thoughts().filter(t => t.book === id);
  if (renaming) return [el('h1', {}, 'פרטי הספר'), bookForm(b, v => { if (guarded(() => Store.saveBook(v))) { renaming = false; render(); } })];
  const remove = () => { if (guarded(() => Store.removeBook(b))) { go('#/books'); toast('הספר הוסר, והקטעים ממנו עברו להגות', 'ביטול', () => { guarded(() => Store.saveBook(b)); render(); }); } };
  return [el('h1', {}, b.title), b.author && el('p.lead', {}, b.author),
    el('.row', {}, el('span.meta', {}, countOf(list.length)), button('עריכת פרטים', () => { renaming = true; render(); $('.field').focus(); }, 'quiet'), button('הסרת הספר', remove, 'quiet')),
    el('.whole', {}, passages(list, { showPlace: false })), el('section', {}, el('h2', {}, 'קטע חדש'), writer(id, 'מה לשמור מהספר?'))];
}

let editing = false;
function thoughtPage(id) {
  const t = Store.thought(id); if (!t) return lost();
  if (editing) return [el('h1.sr', {}, 'עריכה'), el('.one', {}, pad({ t, oncancel: () => { editing = false; render(); }, onsave: v => { const now = Store.thought(id) || t; if (guarded(() => Store.saveThought({ ...now, ...v }))) { editing = false; render(); toast('נשמר'); } } }))];
  const from = Store.book(t.book), near = Mind.echoes(t, Store.thoughts());
  const remove = () => { if (guarded(() => Store.removeThought(t))) { go(pageOf(t.book)); toast('המחשבה נמחקה', 'ביטול', () => { guarded(() => Store.saveThought(t)); render(); }); } };
  return [el('article.one', {}, el('h1.sr', {}, 'מחשבה'), el('p.from', {}, el('time', { datetime: new Date(t.created).toISOString() }, `${dateOf(t.created)}, ${ago(t.created)}`)),
    from && el('p.from', {}, 'מתוך ', el('a', { href: '#/book/' + from.id }, from.title), from.author && `, ${from.author}`),
    t.text && el('.full', {}, linked(t.text)), isQuote(t) && t.by && el('p.by', {}, t.by), sourceLink(t) && el('p.cite', {}, sourceLink(t)),
    el('.row.tools', {}, picker(t), favButton(t), button('עריכה', () => { editing = true; render(); $('.pad').focusText(); }, 'quiet'), button('מחיקה', remove, 'quiet'))),
    near.length > 0 && el('section', {}, el('h2', {}, 'הדים'), el('p.lead', {}, 'מחשבות אחרות שלך שמדברות עם זו.'), passages(near))];
}
const favorites = () => { const l = Store.thoughts().filter(t => t.fav); return [el('h1', {}, 'מועדפים'), l.length ? el('.whole', {}, passages(l)) : el('p.lead', {}, 'מחשבות ששווה לשמור קרוב יופיעו כאן. מסמנים אותן מתוך העמוד של כל מחשבה.')]; };

let query = '', onlyLinks = false;
function search() {
  const out = el('div', { 'aria-live': 'polite' });
  const input = el('input.field.big', { type: 'search', 'aria-label': 'חיפוש', placeholder: 'מילה, שאלה או אתר', value: query, oninput: e => { query = e.target.value; show(); } });
  const toggle = button('רק עם קישור', () => { onlyLinks = !onlyLinks; toggle.setAttribute('aria-pressed', onlyLinks); show(); }, 'quiet', { 'aria-pressed': String(onlyLinks) });
  function show() {
    const books = new Map(Store.books().map(b => [b.id, `${b.title} ${b.author || ''}`])), parts = Mind.fold(query).split(/\s+/).filter(Boolean);
    const hit = Store.thoughts().filter(t => { if (onlyLinks && !t.url && !/https?:\/\//.test(t.text)) return false; const s = Mind.fold(`${t.text} ${t.url} ${t.urlTitle} ${isQuote(t) ? `ציטוטים ${t.by || ''}` : isDaily(t) ? 'יומן' : books.get(t.book) || 'הגות'}`); return parts.every(p => s.includes(p)); });
    out.replaceChildren(...[el('p.meta', {}, hit.length ? countOf(hit.length) : parts.length || onlyLinks ? 'לא נמצאה מחשבה כזאת. אפשר לנסות מילה קצרה יותר.' : 'כאן יופיע כל מה שייכתב.'), byMonth(hit)].flat(9));
  }
  show(); return [el('h1.sr', {}, 'חיפוש'), input, toggle, out];
}

const STATUS = { local: () => Store.ready ? 'נשמר רק במכשיר הזה. לחיבור' : 'נשמר רק במכשיר הזה', waiting: () => 'ממתין לסנכרון', synced: () => 'מסונכרן', offline: () => 'אין חיבור. הכול שמור כאן ויסונכרן בהמשך', expired: () => 'צריך להיכנס מחדש כדי לסנכרן', refused: () => 'הסנכרון נדחה. כדאי להיכנס מחדש' };
function status() { $('#status').textContent = STATUS[Store.state](); }
function settings() {
  const msg = el('p.warn', { role: 'alert' }), s = Store.state;
  const pass = el('input.field', { type: 'password', dir: 'ltr', autocomplete: 'current-password', required: true }), again = el('input.field', { type: 'password', dir: 'ltr', autocomplete: 'new-password' });
  const second = el('label', { hidden: true }, 'אותה סיסמה שוב', again), send = el('button.act.main', {}, 'כניסה');
  const WHY = { password: 'הסיסמה לא נכונה.', wait: 'היו יותר מדי ניסיונות. אפשר לנסות שוב בעוד עשר דקות.', short: 'הסיסמה צריכה להיות באורך 8 תווים לפחות.', taken: 'כבר נבחרה סיסמה. צריך להיכנס איתה.' };
  const enter = async e => {
    e.preventDefault(); msg.textContent = ''; const first = !second.hidden;
    if (first && pass.value.length < 8) return void (msg.textContent = WHY.short);
    if (first && pass.value !== again.value) return void (msg.textContent = 'שתי הסיסמאות לא זהות.');
    send.disabled = true;
    try { await Store.signIn(pass.value, first); document.activeElement?.blur(); render(); toast(STATUS[Store.state]()); }
    catch (x) {
      if (x.message === 'unset') { second.hidden = false; send.textContent = 'בחירת הסיסמה'; msg.textContent = 'זו הכניסה הראשונה, והסיסמה הזו תהיה הסיסמה של האתר. כתוב אותה שוב.'; again.focus(); }
      else { if (x.message === 'taken') { second.hidden = true; send.textContent = 'כניסה'; } msg.textContent = WHY[x.message] || 'אין חיבור לשרת. כדאי לנסות שוב.'; }
    }
    send.disabled = false;
  };
  const leave = async () => { if (await Store.signOut()) { pastId = null; render(); toast('יצאת, והטקסטים הוסרו מהמכשיר הזה'); } else toast('לא יצאת: יש כאן טקסטים שעוד לא סונכרנו.'); };
  const save = () => { const a = el('a', { href: URL.createObjectURL(new Blob([Store.dump()], { type: 'application/json' })), download: `מחשבות-${new Date().toLocaleDateString('sv')}.json` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); };
  const file = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => { const f = file.files[0]; if (!f) return; try { const n = Store.restore(await f.text()); toast(n ? `שוחזרו ${n} פריטים` : 'הכול כבר נמצא כאן'); } catch { toast('הקובץ הזה הוא לא גיבוי של האתר.'); } } });
  return [el('h1', {}, 'הגדרות'),
    el('section', {}, el('h2', {}, 'סנכרון'),
      !Store.ready ? el('p.lead', {}, 'הגיליון עוד לא חובר, ולכן הטקסטים נשמרים רק בדפדפן הזה. עד אז כדאי להוריד גיבוי מדי פעם.')
      : s === 'local' || s === 'expired' || s === 'refused' ? [el('p.lead', {}, 'כניסה תחבר את המכשיר הזה לשאר המכשירים שלך. מה שכבר נכתב כאן יצטרף.'), el('form.stack', { onsubmit: enter }, el('label', {}, 'סיסמה', pass), second, msg, el('div', {}, send))]
      : [el('p.lead', {}, STATUS[s]()), el('.row', {}, button('סנכרון עכשיו', async () => { await Store.sync(); render(); toast(STATUS[Store.state]()); }), button('יציאה מהמכשיר הזה', leave, 'quiet'))]),
    el('section', {}, el('h2', {}, 'גיבוי'), el('p.lead', {}, 'קובץ אחד עם כל הקטעים והספרים. שחזור מוסיף ומעדכן, ולא מוחק.'), el('.row', {}, button('הורדת גיבוי', save), button('שחזור מקובץ', () => file.click()), file))];
}
const lost = () => [el('h1', {}, 'הדף הזה כבר לא כאן'), el('p.lead', {}, el('a', { href: '#/' }, 'חזרה לכתיבה'))];

/* ---- moving between pages ---- */
let stale = false;
const go = h => { if (location.hash === h) render(); else location.hash = h; };
function render() {
  flush(); flush = () => {};
  const [, page = '', id] = location.hash.split('/'); stale = false;
  const pages = { '': home, own, books: shelf, quotes, book: () => bookPage(id), t: () => thoughtPage(id), favorites, search, settings };
  $('#main').replaceChildren(...[(pages[page] || lost)()].flat(9).filter(Boolean)); status();
  const tab = { '': '#/', own: '#/own', books: '#/books', book: '#/books', quotes: '#/quotes', favorites: '#/favorites', search: '#/search' }[page];
  document.querySelectorAll('nav a').forEach(a => a.getAttribute('href') === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
}
addEventListener('hashchange', () => { editing = renaming = false; render(); scrollTo(0, 0); $('#main').focus({ preventScroll: true }); });
// News from another device never pulls the page from under someone who is typing.
const typing = () => editing || renaming || /^(TEXTAREA|INPUT|SELECT)$/.test(document.activeElement?.tagName);
Store.onChange(why => { status(); if (why !== 'remote') return; if (typing()) stale = true; else render(); });
document.addEventListener('focusout', () => setTimeout(() => { if (stale && !typing()) render(); }, 200));

render(); Store.sync();
// Leaving the app keeps the last words; coming back on another day opens a new page.
for (const e of ['pagehide', 'visibilitychange']) addEventListener(e, () => { if (e === 'pagehide' || document.hidden) flush(); else if (location.hash.length < 3 && !sameDay(shownDay, Date.now())) { document.activeElement?.blur(); render(); } }, true);
navigator.storage?.persist?.();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
