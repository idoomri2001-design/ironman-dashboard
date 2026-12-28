// Building blocks shared by the pages. Text is always placed with textContent, never as HTML.
const $ = (s, n = document) => n.querySelector(s), DAY = 864e5;

function el(tag, props = {}, ...kids) {
  const [name, ...cls] = tag.split('.'), n = document.createElement(name || 'div');
  if (cls.length) n.className = cls.join(' ');
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (k === 'value') n.value = v; else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.flat(9).filter(x => x != null && x !== false)); return n;
}
const button = (label, onclick, cls = 'act', props = {}) => el('button.' + cls, { type: 'button', onclick, ...props }, label);

const ring = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const ICONS = {
  back: 'M5 12h14M13 6l6 6-6 6', b: 'M8 5h5a3.5 3.5 0 010 7H8zM8 12h6a3.5 3.5 0 010 7H8z', u: 'M7 4v7a5 5 0 0010 0V4M6 20h12', marker: 'M9 14l7.5-9 3.5 3-7.5 9zM9 14l-1.5 4.5L12.500 17M4 21h9', list: 'M4 6h11M4 12h11M4 18h11M19.500 6h.01M19.500 12h.01M19.500 18h.01', clean: 'M6 6l12 12M18 6L6 18', up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6', on: 'M19 12H5M11 6l-6 6 6 6', open: 'M14.5 5.5L8 12l6.5 6.5', mark: 'M7 4h10v16l-5-4.2L7 20z', plus: 'M12 5v14M5 12h14',
  anchor: ring(12, 5, 2) + 'M12 7v13.5M8.5 10.5h7M4 13.5c.4 4.2 3.6 7 8 7s7.6-2.8 8-7M2.6 15.6L4 13.2l2.2 1.7M21.4 15.6L20 13.2l-2.2 1.7',
  pen: 'M4 20l1.1-4.2L16.4 4.5a2 2 0 0 1 2.9 0l.2.2a2 2 0 0 1 0 2.9L8.2 18.9zM14.4 6.5l3.1 3.1', more: ring(5, 12, .6) + ring(12, 12, .6) + ring(19, 12, .6),
  month: 'M6 5.5h12a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7.5a2 2 0 0 1 2-2zM4 10h16M8.5 3.5v4M15.5 3.5v4'
};
function icon(name) {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'i-' + name); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICONS[name]); s.append(p); return s;
}

/* ---- links ---- */
const safeUrl = s => { try { const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(s) ? s : 'https://' + s); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : null; } catch { return null; } };
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };

/* ---- days ---- */
// A day is written as 2026-12-28. Until three in the morning it is still the page of the evening before.
const two = n => String(n).padStart(2, '0'), keyOf = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, dayFrom = ms => keyOf(new Date(ms - 3 * 36e5));
const today = () => dayFrom(Date.now()), dateAt = key => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const isDay = key => /^\d{4}-\d\d-\d\d$/.test(key) && keyOf(dateAt(key)) === key;
const addDays = (key, n) => { const d = dateAt(key); d.setDate(d.getDate() + n); return keyOf(d); };
const between = (a, b) => Math.round((dateAt(b) - dateAt(a)) / DAY), weekOf = key => addDays(key, -dateAt(key).getDay());
const he = (d, o) => d.toLocaleDateString('he-IL', o), thisYear = d => d.getFullYear() === dateAt(today()).getFullYear();
const dateOf = ms => he(new Date(ms), { day: 'numeric', month: 'long', year: 'numeric' });
const monthOf = ms => he(new Date(ms), { month: 'long', year: 'numeric' });
const dayName = key => { const d = dateAt(key); return he(d, { weekday: 'long', day: 'numeric', month: 'long', ...(!thisYear(d) && { year: 'numeric' }) }); };
const shortDay = key => { const d = dateAt(key); return he(d, { day: 'numeric', month: 'long', ...(!thisYear(d) && { year: 'numeric' }) }); };
function weekName(w) { // "20 עד 26 בדצמבר"
  const a = dateAt(w), b = dateAt(addDays(w, 6)); return `${a.getMonth() === b.getMonth() ? a.getDate() : shortDay(w)} עד ${shortDay(keyOf(b))}`;
}
function ago(key) {
  const d = between(key, today()), rtf = new Intl.RelativeTimeFormat('he', { numeric: 'auto' }), say = (n, unit) => rtf.format(-n, unit).replace(/\s*\(2\)/, ''); // some browsers say "חודשיים (2)"
  return d < 14 ? say(d, 'day') : d < 60 ? say(Math.round(d / 7), 'week') : d < 350 ? say(Math.round(d / 30.4), 'month') : say(Math.round(d / 365.25), 'year');
}
const many = (n, one, more) => n === 1 ? one : `${n} ${more}`, countOf = n => n ? many(n, 'קטע אחד', 'קטעים') : 'ריק';

/* ---- short messages ---- */
let toastTimer;
function toast(text, label, act) {
  const box = $('#toast'), hide = () => box.replaceChildren(), wait = () => { clearTimeout(toastTimer); toastTimer = setTimeout(hide, label ? 9000 : 4000); };
  box.replaceChildren(el('div', { onpointerenter: () => clearTimeout(toastTimer), onpointerleave: wait, onfocusin: () => clearTimeout(toastTimer), onfocusout: wait },
    el('span', {}, text), label && button(label, () => { clearTimeout(toastTimer); hide(); act(); }, 'quiet')));
  wait();
}
function guarded(f) { try { f(); return true; } catch { toast('לא נשמר: האחסון בדפדפן מלא או חסום. כדאי להעתיק את הטקסט.'); return false; } }

/* ---- where a text belongs ---- */
// Everything written here goes to one of two places: יומן (a page a day) or הגות (''), with the rules I set for myself at its head. What others wrote is under ציטוטים or in a book.
// An anchor is a record of a sentence that was carried for a while; it is shown on its own page only.
const QUOTES = 'quotes', DAILY = 'daily', ANCHOR = 'anchor', RULES = 'rules';
const isQuote = t => t.book === QUOTES, isDaily = t => t.book === DAILY, isAnchor = t => t.book === ANCHOR, isRule = t => t.book === RULES, isMine = t => !isQuote(t) && !isDaily(t) && !isAnchor(t) && !isRule(t) && !Store.book(t.book);
const texts = () => Store.thoughts().filter(t => !isAnchor(t)), dayKey = t => t.day || (isDaily(t) ? keyOf(new Date(t.created)) : dayFrom(t.created));
const placeName = p => p === QUOTES ? 'ציטוטים' : p === DAILY ? 'יומן' : p === RULES ? 'חוקים לתודעה נקייה' : Store.book(p)?.title || 'הגות';
const placePage = p => p === QUOTES ? '#/quotes' : p === DAILY ? '#/' : Store.book(p) ? '#/book/' + p : '#/own';
const pageOf = t => '#/t/' + t.id, ideaPageOf = name => '#/idea/' + encodeURIComponent(name);
const words = t => t.text || t.urlTitle || host(t.url), firstWords = (s, n = 42) => { s = s.replace(/\s+/g, ' ').trim(); return s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, '') + '…'; };
function source(t) { // who said it, or where it is from
  const b = Store.book(t.book); return b ? [b.title, b.author].filter(Boolean).join(', ') : isQuote(t) ? t.by || '' : '';
}

/* ---- setting a text on the page ---- */
const HEB = /[\u0590-\u05FF]/g, LAT = /[A-Za-z\u00C0-\u024F]/g;
const tongue = s => (s.match(LAT) || []).length > (s.match(HEB) || []).length ? { lang: 'en', dir: 'ltr' } : { dir: 'rtl' };
const marked = (text, find, marks, at) => Marks.set(text, marks, at, find ? find(text) : []);
function inline(text, find, marks, start = 0) { // links, marks, and the words that were looked for
  const out = []; let at = 0;
  for (const m of text.matchAll(/https?:\/\/[^\s<>"]+/g)) {
    const raw = m[0].replace(/[.,;:!?)\]]+$/, ''), u = safeUrl(raw); if (!u) continue;
    out.push(marked(text.slice(at, m.index), find, marks, start + at), el('a', { href: u, target: '_blank', rel: 'noopener noreferrer', dir: 'ltr' }, marked(raw, null, marks, start + m.index))); at = m.index + raw.length;
  }
  return [...out, marked(text.slice(at), find, marks, start + at)];
}
// As a book would set it: a title of its own, lists, verses, and the source on a last line.
function prose(text, find, marks) {
  const out = [], blocks = [[]]; let at = 0;
  for (const raw of text.split('\n')) { const line = raw.trim(); if (line) blocks.at(-1).push([line, at + raw.length - raw.trimStart().length]); else if (blocks.at(-1).length) blocks.push([]); at += raw.length + 1; }
  if (!blocks.at(-1).length) blocks.pop();
  const put = ([line, at], skip = 0) => inline(line.slice(skip), find, marks, at + skip);
  blocks.forEach((lines, i) => {
    const alone = lines.length === 1 && blocks.length > 1, first = out.length, [one] = lines[0];
    if (alone && i === 0 && one.length <= 48 && !/[.!?,:;…"”״]$/.test(one)) return void out.push(el('p.title', tongue(one), put(lines[0])));
    if (alone && i === blocks.length - 1 && /^[–—]\s*\S/.test(one)) return void out.push(el('p.cite', tongue(one), put(lines[0], one.match(/^[–—]\s*/)[0].length)));
    let ul = null; const verse = lines.every(([l]) => l.length < 56); // short lines are kept together, as a verse; longer ones are paragraphs
    for (const l of lines) {
      const line = l[0], dot = line.match(/^(?:[•·*]|-(?=\s))\s*(?=.)/), num = line.match(/^(\d{1,3})[.)]\s+(?=.)/), kind = dot ? 'ul' : num ? 'ol' : '';
      if (!kind) { out.push(el('p' + (verse || ul || l === lines[0] ? '' : '.next'), tongue(line), put(l))); ul = null; continue; }
      if (ul?.localName !== kind) out.push(ul = el(kind, tongue(line)));
      ul.append(el('li', num ? { value: num[1] } : {}, put(l, (dot || num)[0].length)));
    }
    if (i && out[first]) out[first].classList.add('gap');
  });
  return out;
}
const isBrief = s => s.length <= 120 && s.split('\n').length <= 3;
const textBox = (t, find) => { const text = words(t); return el('.prose' + (isBrief(text) ? '.brief' : ''), {}, prose(text, find, t.text ? t.marks : [])); };
// A text cut into its sentences, each of which can be chosen with a tap. (Whoever does not tap can always write.)
function sentences(text) {
  return text.split('\n').flatMap(l => l.trim() ? (l.trim().match(/[^.!?…]+(?:[.!?…]+["”״)]*|$)/g) || [l]).map(s => s.trim()) : [''])
    .reduce((a, s) => { if (s && a.length && a.at(-1) && /^["”״)\d]*$/.test(s)) a[a.length - 1] += ' ' + s; else a.push(s); return a; }, []);
}

const sourceLink = t => t.url && safeUrl(t.url) && el('p.from', {}, el('a.link', { href: safeUrl(t.url), target: '_blank', rel: 'noopener noreferrer' }, t.urlTitle || el('bdi', {}, host(t.url))), t.urlTitle && [' ', el('bdi.host', {}, host(t.url))]);
function favourite(t, label) {
  const b = button([icon('mark'), label && el('span', {}, 'מועדף')], () => {
    const now = Store.thought(t.id); if (!now || !guarded(() => Store.saveThought({ ...now, fav: !now.fav }))) return;
    b.setAttribute('aria-pressed', String(!now.fav)); toast(now.fav ? 'הוסר מהמועדפים' : 'נוסף למועדפים');
  }, label ? 'tool' : 'icon', { 'aria-pressed': String(!!t.fav), ...(!label && { 'aria-label': 'מועדף', title: 'מועדף' }) });
  return b;
}
// What a thought of my own was written about: an idea, a week, or another text.
function context(t) {
  const p = t.parent && Store.thought(t.parent);
  if (t.idea) return el('p.about', {}, 'על ', el('a', { href: ideaPageOf(t.idea) }, t.idea));
  if (t.week && isDay(t.week)) return el('p.about', {}, el('a', { href: '#/week/' + t.week }, `מה שנשאר משבוע ${weekName(t.week)}`));
  if (p) return el('p.about', {}, 'בהמשך ל', el('a', { href: isDaily(p) ? '#/day/' + dayKey(p) : isAnchor(p) ? '#/anchor/' + p.id : pageOf(p) }, `„${firstWords(words(p)).replace(/[.,;:]$/, '')}”`));
}
function passages(list, { place = true, date = true, number, find } = {}) {
  const layers = new Map(); for (const t of texts()) if (t.parent) layers.set(t.parent, (layers.get(t.parent) || 0) + 1);
  return el('ul.passages', { role: 'list' }, list.map(t => {
    const href = isDaily(t) ? '#/day/' + dayKey(t) : pageOf(t), n = layers.get(t.id), text = words(t);
    const open = e => { if (!e.target.closest('a, button') && !String(getSelection())) go(href); };
    return el('li', {}, number && el('span.number', { 'aria-hidden': 'true' }, number(t)), isMine(t) && context(t),
      el('.open', { onclick: open }, textBox(t, find)), isQuote(t) && t.by && el('p.by', {}, t.by), t.text && sourceLink(t),
      el('.foot', {}, el('span.meta', {}, place && el('a', { href: placePage(t.book) }, placeName(t.book)), date && el('time', { datetime: dayKey(t) }, isDaily(t) ? shortDay(dayKey(t)) : dateOf(t.created)), n && el('span', {}, many(n, 'המשך אחד', 'המשכים'))),
        el('a.icon', { href, 'aria-label': `לפתוח: ${firstWords(text, 30)}`, title: 'לפתוח ולהמשיך את המחשבה' }, icon('open')), favourite(t)));
  }));
}
// The same list, gathered by where each text comes from: my own first.
function bySource(list, opt) {
  const groups = new Map(), mine = t => isMine(t) ? '' : t.book, order = ['', RULES, DAILY, ...Store.books().map(b => b.id), QUOTES];
  for (const t of list) groups.set(mine(t), [...(groups.get(mine(t)) || []), t]);
  return [...groups].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])).map(([p, l]) => el('section.group', {}, el('h2', {}, el('a', { href: placePage(p) }, placeName(p)), Store.book(p)?.author && el('small', {}, Store.book(p).author)), passages(l, { ...opt, place: false, date: p === '' || p === DAILY })));
}

/* ---- writing ---- */
// `place` is where a new thought will be kept. Each pad keeps its own draft under `key`; so does the editing of a thought (`t`), until it is saved or given up.
function pad({ t, place = '', key = place, hint, label = hint, rows = 3, link = true, send = 'שמירה', extra, onsave, oncancel }) {
  key = t ? 'draft-edit-' + t.id : key ? 'draft-' + key : 'draft'; const kept = Store.read(key, {}), d = t ? { ...t, ...(kept.was === t.text && kept) } : kept;
  const text = el('textarea', { 'aria-label': label, placeholder: hint, value: d.text || '', rows, maxlength: 40000, 'data-keep': key });
  const url = el('input', { type: 'text', inputmode: 'url', dir: 'ltr', 'aria-label': 'כתובת הקישור', placeholder: 'https://', value: d.url || '', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
  const name = el('input', { type: 'text', 'aria-label': 'שם לקישור', placeholder: 'שם, כדי לזכור מה זה (לא חובה)', value: d.urlTitle || '', autocomplete: 'off' });
  const by = (t ? isQuote(t) : place === QUOTES) && el('input', { type: 'text', 'aria-label': 'מי אמר', placeholder: 'מי אמר?', value: d.by || '', maxlength: 120, autocomplete: 'off' });
  const from = el('.source', { hidden: !d.url }, url, name), more = link && button('הוספת קישור', () => { from.hidden = false; more.remove(); url.focus(); }, 'quiet');
  const draft = () => { try { Store.write(key, { text: text.value, url: url.value, urlTitle: name.value, marks: text.marks(), ...(by && { by: by.value }), ...(t && { was: t.text }) }); } catch {} };
  function save() {
    let { text: body, marks } = Marks.trimmed(text.value, text.marks()), href = url.value.trim();
    if (href && !(href = safeUrl(href))) { toast('הכתובת של הקישור לא נראית תקינה.'); url.setAttribute('aria-invalid', 'true'); url.focus(); return; }
    // A link pasted alone on a line becomes the source of the thought.
    if (!href && link) { const m = body.match(/^[ \t]*(https?:\/\/\S+)[ \t]*$/m); if (m && safeUrl(m[1])) { href = safeUrl(m[1]); const cut = body.replace(m[0], ''), one = cut.replace(/\n{3,}/g, '\n\n'); marks = Marks.follow(Marks.follow(marks, body, cut), cut, one); ({ text: body, marks } = Marks.trimmed(one, marks)); } }
    if (!body && !href) { text.focus(); return; }
    onsave({ text: body, marks: marks.length ? marks : undefined, url: href || '', urlTitle: href ? name.value.trim() : '', ...(by && { by: by.value.trim() }) });
  }
  const box = el('.pad', {}, Marks.field(text, d.marks), by, from, el('.under', {}, el('div', {}, !d.url && more), el('.row', {}, oncancel && button('ביטול', oncancel, 'quiet'), extra, button(send, save, 'act.main'))));
  const wake = () => box.classList.add('awake'); if (t || d.text || d.url) wake(); else box.addEventListener('focusin', wake, { once: true }); // small until it is needed
  box.addEventListener('input', draft);
  box.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save(); } if (e.key === 'Escape' && oncancel) oncancel(); });
  box.write = s => { text.value = s; text.fit(); draft(); box.classList.add('awake'); }; box.drop = () => { const last = Store.read(key, {}); Store.forget(key); return last; };
  box.focusText = () => { text.focus(); text.setSelectionRange(text.value.length, text.value.length); };
  return box;
}
// A pad that adds a new thought where it stands, or in הגות with what it is about.
function writer(opt, more = {}, after) {
  const box = pad({ ...opt, onsave: v => {
    const t = { id: Store.newId(), ...v, book: opt.place || '', fav: false, created: Date.now(), ...more };
    if (!guarded(() => Store.saveThought(t))) return;
    box.drop(); if (after) after(t); else { render(); toast('נשמר'); }
  } });
  return box;
}
