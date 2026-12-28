// What was kept: my own sentences, passages from books, quotations. And the ways back to them: a thought's own page, ideas, search.

/* ---- הגות: numbered from the first, as in the books that are written this way ---- */
function letters(n) { // 11 → י״א
  let s = ''; for (const [v, l] of [[400, 'ת'], [300, 'ש'], [200, 'ר'], [100, 'ק'], [90, 'צ'], [80, 'פ'], [70, 'ע'], [60, 'ס'], [50, 'נ'], [40, 'מ'], [30, 'ל'], [20, 'כ'], [10, 'י'], [9, 'ט'], [8, 'ח'], [7, 'ז'], [6, 'ו'], [5, 'ה'], [4, 'ד'], [3, 'ג'], [2, 'ב'], [1, 'א']]) while (n >= v) { s += l; n -= v; }
  s = s.replace(/יה$/, 'טו').replace(/יו$/, 'טז'); return s.length > 1 ? `${s.slice(0, -1)}״${s.at(-1)}` : s + '׳';
}
const rules = () => texts().filter(isRule).sort((a, b) => (a.order ?? 1e9) - (b.order ?? 1e9) || a.created - b.created), nextRule = () => Math.max(0, ...rules().map(t => t.order || 0)) + 1;
function ruleBox() { // a few lines to live by, in an order of their own; open or closed, as it was left
  const list = rules(), set = v => { adding = v; render(); }, sorting = adding === 'order' && list.length > 1;
  const swap = (i, by, e) => { const l = [...list], [t] = l.splice(i, 1); l.splice(i + by, 0, t); if (guarded(() => l.forEach((x, n) => { if (x.order !== n + 1) Store.saveThought({ ...x, order: n + 1 }); }))) { const keep = e.currentTarget.dataset.keep; render(); ($(`[data-keep="${keep}"]:not(:disabled)`) || $(`[data-keep$="${t.id}"]:not(:disabled)`))?.focus({ preventScroll: true }); } };
  const step = (t, i, by) => button(icon(by < 0 ? 'up' : 'down'), e => swap(i, by, e), 'icon', { 'aria-label': `${by < 0 ? 'להעלות' : 'להוריד'}: ${firstWords(t.text, 30)}`, 'data-keep': (by < 0 ? 'up-' : 'down-') + t.id, disabled: !list[i + by] });
  return el('details.rules', { open: Store.read('rules', true) || !!adding, ontoggle: e => { if (e.target === e.currentTarget && !adding) try { Store.write('rules', e.target.open); } catch {} } }, el('summary', {}, el('h2', {}, placeName(RULES))),
    list.length ? el('ol', { role: 'list' }, list.map((t, i) => el('li', {}, sorting ? [el('span', tongue(words(t)), inline(words(t), null, t.marks)), step(t, i, -1), step(t, i, 1)] : el('a', { href: pageOf(t), ...tongue(words(t)) }, Marks.set(words(t), t.marks))))) : el('p.lead', {}, 'משפטים קצרים לחיות לפיהם.'),
    adding === 'rule' && writer({ place: RULES, hint: 'חוק חדש', link: false }, { order: nextRule() }, () => { set(false); toast('נשמר'); }),
    el('.row', {}, adding === 'rule' || sorting ? button('סיום', () => set(false)) : [button([icon('plus'), 'חוק חדש'], () => { set('rule'); $('.rules textarea').focus(); }), list.length > 1 && button('שינוי סדר', () => set('order'), 'quiet')]));
}
function own() {
  const mine = texts().filter(isMine), number = new Map(mine.map((t, i) => [t.id, letters(mine.length - i)])), months = new Map();
  for (const t of mine) { const m = monthOf(t.created); months.set(m, [...(months.get(m) || []), t]); }
  return [el('h1', {}, 'הגות'), el('p.lead', {}, 'משפטים ומחשבות משלי.'), writer({ hint: 'משפט, תהייה, שאלה', label: 'מחשבה חדשה' }), ruleBox(),
    [...months].map(([m, l]) => el('section.group', {}, el('h2.month', {}, m), passages(l, { place: false, date: false, number: t => number.get(t.id) })))];
}

/* ---- ספרים ---- */
function bookForm(b, done, cancel) {
  const title = el('input.field', { value: b.title || '', maxlength: 120, required: true, autocomplete: 'off' }), author = el('input.field', { value: b.author || '', maxlength: 120, autocomplete: 'off' });
  return el('form.stack', { onsubmit: e => { e.preventDefault(); if (title.value.trim()) done({ ...b, title: title.value.trim(), author: author.value.trim() }); else title.focus(); } },
    el('label', {}, 'שם הספר', title), el('label', {}, 'מאת', author), el('.row', {}, el('button.act.main', {}, b.title ? 'שמירה' : 'הוספה'), cancel && button('ביטול', cancel, 'quiet')));
}
// 'shelf', 'queue', 'rule', 'order', or the id of a waiting book whose details are being changed
let adding = false;
const lastOrder = l => Math.max(0, ...l.map(x => x.order)) + 1;
let readOpen = false;
function queue(toggle) { // books that wait to be read, to be ticked off. Only one that passages are kept from goes to the shelf
  const all = Store.toRead(), list = all.filter(b => !b.read), done = all.filter(b => b.read).sort((a, b) => b.read - a.read), save = b => { if (guarded(() => Store.saveBook(b))) toggle(false, 'queue'); };
  const change = (b, now, said) => { if (guarded(now)) { render(); toast(said, 'ביטול', () => { guarded(() => Store.saveBook(b)); render(); }); } };
  const shelve = b => { const { waiting, read, ...rest } = b; change(b, () => Store.saveBook({ ...rest, order: lastOrder(Store.books()) }), `„${b.title}” עבר לספרים`); };
  const tick = b => { const { read, ...rest } = b; change(b, () => Store.saveBook(read ? rest : { ...b, read: Date.now() }), read ? 'חזר לרשימה' : `קראת את „${b.title}”`); };
  const row = (b, i) => adding === b.id ? el('li.changing', {}, bookForm(b, save, () => toggle(false, 'queue'))) : el('li', {},
    el('label', {}, el('input', { type: 'checkbox', checked: !!b.read, onchange: () => tick(b) }), el('span.titles', {}, el('span.name', { ...tongue(b.title) }, b.title), b.author && [' ', el('small', tongue(b.author), b.author)])),
    more(el('summary.icon', { 'aria-label': `עוד על ${b.title}`, title: 'עוד' }, icon('more')), !b.read && i > 0 && button('לראש הרשימה', () => change(b, () => Store.saveBook({ ...b, order: list[0].order - 1 }), 'עבר לראש הרשימה'), 'quiet'),
      button('לשמור ממנו קטעים', () => shelve(b), 'quiet'), button('עריכת פרטים', () => toggle(b.id), 'quiet'), button('מחיקת הספר', () => change(b, () => Store.removeBook(b), `„${b.title}” נמחק`), 'quiet')));
  return el('section.queue', { 'aria-label': 'מחכים לקריאה' }, el('.head', {}, el('h2', {}, 'מחכים לקריאה'), adding !== 'queue' && button([icon('plus'), 'הוספה'], () => toggle('queue'), 'act', { 'data-keep': 'queue', 'aria-label': 'הוספת ספר לרשימה' })),
    adding === 'queue' && bookForm({}, b => save({ ...b, id: Store.newId(), waiting: true, order: lastOrder(list) }), () => toggle(false, 'queue')),
    list.length ? el('ul', { role: 'list' }, list.map(row)) : adding !== 'queue' && el('p.lead', {}, done.length ? 'הרשימה ריקה.' : 'ספרים ששווה להגיע אליהם.'),
    done.length > 0 && el('details.read', { open: readOpen || done.some(b => b.id === adding), ontoggle: e => { if (e.target === e.currentTarget) readOpen = e.target.open; } }, el('summary', {}, `קראתי · ${done.length}`), el('ul', { role: 'list' }, done.map(row))));
}
function shelf() {
  const books = Store.books(), all = texts();
  const add = b => { b = { ...b, id: Store.newId(), order: lastOrder(books) }; if (guarded(() => Store.saveBook(b))) { adding = false; go('#/book/' + b.id); } };
  const toggle = (on, from = 'add') => { adding = on; render(); (on ? $('.field') : $(`[data-keep=${from}]`))?.focus(); };
  return [el('.head', {}, el('h1', {}, 'ספרים'), adding !== 'shelf' && button([icon('plus'), 'ספר חדש'], () => toggle('shelf'), 'act', { 'data-keep': 'add' })),
    adding === 'shelf' && el('section.new', {}, el('h2', {}, 'ספר חדש'), bookForm({}, add, () => toggle(false))),
    !books.length && adding !== 'shelf' && el('p.lead', {}, 'עוד אין כאן ספרים. מוסיפים ספר, ושומרים ממנו קטעים ששווה לחזור אליהם.'),
    el('ul.contents', { role: 'list' }, books.map(b => { const n = all.filter(t => t.book === b.id).length; return el('li', {}, el('a', { href: '#/book/' + b.id }, el('span.titles', {}, el('h2', {}, b.title), b.author && el('small', {}, b.author)), el('span.dots', { 'aria-hidden': 'true' }), el('span.count', {}, countOf(n)))); })), queue(toggle)];
}
let renaming = false;
function bookPage(id) {
  const b = Store.book(id); if (!b) return lost();
  const list = texts().filter(t => t.book === id), close = () => { renaming = false; render(); };
  if (renaming) return [el('h1', {}, 'פרטי הספר'), bookForm(b, v => { if (guarded(() => Store.saveBook(v))) close(); }, close)];
  const remove = () => { if (guarded(() => Store.removeBook(b))) { leave('#/books'); toast(list.length ? 'הספר נמחק, והקטעים ממנו עברו להגות' : 'הספר נמחק', 'ביטול', () => { guarded(() => Store.saveBook(b)); render(); }); } };
  return [back('#/books'), el('.head', {}, el('div', {}, el('h1', {}, b.title), el('p.lead', {}, [b.author, countOf(list.length)].filter(Boolean).join(' · '))),
    more(el('summary.icon', { 'aria-label': 'עוד על הספר', title: 'עוד על הספר' }, icon('more')), button('עריכת פרטים', () => { renaming = true; render(); $('.field').focus(); }, 'quiet'), button('מחיקת הספר', remove, 'quiet'))),
    writer({ place: id, hint: 'קטע חדש מהספר' }), passages(list, { place: false, date: false })];
}

/* ---- ציטוטים, מועדפים ---- */
const quotes = () => [el('h1', {}, 'ציטוטים'), el('p.lead', {}, 'דברים שאמרו אחרים, ולא מתוך ספר.'), writer({ place: QUOTES, hint: 'ציטוט חדש' }), passages(texts().filter(isQuote), { place: false, date: false })];
const favorites = () => { const l = texts().filter(t => t.fav); return [el('h1', {}, 'מועדפים'), l.length ? passages(l, { date: false }) : el('p.lead', {}, 'עוד אין כאן כלום. לחיצה על הסימנייה שליד כל קטע תשמור אותו כאן.')]; };

/* ---- one thought ---- */
const upward = e => { const d = e.currentTarget, s = d.lastChild; d.classList.remove('up'); if (d.open && s.getBoundingClientRect().bottom > innerHeight - 150 && d.getBoundingClientRect().top > s.offsetHeight + 60) d.classList.add('up'); }; // near the bottom of the screen, a list's menu opens above
const more = (summary, ...kids) => el('details.more', { ontoggle: upward, onkeydown: e => { if (e.key === 'Escape') { e.currentTarget.open = false; summary.focus(); } } }, summary, el('.sheetlet', {}, kids)); // closed also by a touch elsewhere (app.js)
function move(t, place) {
  if (!guarded(() => Store.saveThought({ ...t, book: place, ...(place === DAILY && { day: dayKey(t) }), ...(place === RULES && { order: nextRule() }) }))) return;
  render(); toast(`עבר ל${Store.book(place) ? `„${Store.book(place).title}”` : placeName(place)}`, 'ביטול', () => { const now = Store.thought(t.id); if (now) guarded(() => Store.saveThought({ ...now, book: t.book || '' })); render(); });
}
const picker = t => el('select', { onchange: e => move(t, e.target.value) }, el('option', { value: '', selected: isMine(t) }, 'הגות'), el('option', { value: RULES, selected: isRule(t) }, placeName(RULES)), el('option', { value: DAILY, selected: isDaily(t) }, 'יומן'), el('option', { value: QUOTES, selected: isQuote(t) }, 'ציטוטים'), Store.books().map(b => el('option', { value: b.id, selected: b.id === t.book }, b.title)));
function returning(t) { // "bring this back to me in a month"
  const on = t.due > 0, choose = e => {
    const n = +e.target.value, due = n > 0 ? dateAt(addDays(today(), n)).getTime() : 0; if (n < 0) return;
    if (guarded(() => Store.saveThought({ ...Store.thought(t.id), due }))) { render(); toast(due ? `יחזור אליך ב־${shortDay(dayFrom(due))}, בראש היומן` : 'לא יחזור מעצמו'); }
  };
  return el('select', { onchange: choose }, on && el('option', { value: -1, selected: true }, `ב־${shortDay(dayFrom(t.due))}`), el('option', { value: 0, selected: !on }, on ? 'לא להחזיר' : 'לא נקבע'), [[7, 'בעוד שבוע'], [30, 'בעוד חודש'], [182, 'בעוד חצי שנה'], [365, 'בעוד שנה']].map(([n, l]) => el('option', { value: n }, l)));
}
async function share(t) {
  const from = source(t), text = words(t) + (from ? `\n\n${from}` : '') + (t.url && t.text ? `\n${t.url}` : '');
  try { if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ text }); await navigator.clipboard.writeText(text); toast('הועתק'); } catch (e) { if (e.name !== 'AbortError') toast('ההעתקה לא הצליחה.'); }
}
let editing = false, choosing = false;
function thoughtPage(id) {
  const t = Store.thought(id); if (!t) return lost(); if (isAnchor(t)) return anchorPage(id);
  const all = texts(), done = () => { editing = choosing = false; render(); };
  if (editing) {
    const box = pad({ t, hint: '', label: 'הטקסט', rows: 6, onsave: v => { const now = Store.thought(id) || t; if (guarded(() => Store.saveThought({ ...now, ...v }))) { box.drop(); done(); toast('נשמר'); } },
      oncancel: () => { const left = box.drop(); done(); if (left.text != null && left.text !== t.text) toast('השינויים לא נשמרו', 'להחזיר', () => { Store.write('draft-edit-' + id, left); editing = true; render(); $('.pad').focusText(); }); } });
    return [el('h1', {}, 'עריכה'), box];
  }
  if (choosing) return [el('.head', {}, el('h1', {}, 'איזה משפט לקחת?'), button('ביטול', done, 'quiet')), el('p.lead', {}, 'המשפט שייבחר ילווה אותך בראש היומן.'), el('ul.choices', { role: 'list' }, sentences(t.text).filter(s => s.length > 3).map(s => el('li', {}, button(s, () => { choosing = false; takeAnchor(s, t.id); go('#/'); }, 'choice', tongue(s))))), button('את כל הקטע', () => { choosing = false; takeAnchor(t.text, t.id); go('#/'); })];

  const b = Store.book(t.book), daily = isDaily(t), layers = all.filter(x => x.parent === id).reverse(), ideas = Mind.about(t), near = Mind.echoes(t, all.filter(x => x.id !== t.parent && x.parent !== id)), held = anchor()?.of === id;
  const row = daily ? [] : b ? all.filter(x => x.book === b.id) : isQuote(t) ? all.filter(isQuote) : isRule(t) ? rules() : all.filter(isMine), at = row.findIndex(x => x.id === id);
  const remove = () => { if (guarded(() => Store.removeThought(t))) { leave(placePage(t.book)); toast('נמחק. נשאר 30 יום ב„נמחקו לאחרונה” שבהגדרות', 'ביטול', () => { guarded(() => Store.saveThought(t)); render(); }); } };
  const carry = () => { if (held) return go('#/anchor'); if (sentences(t.text).filter(Boolean).length > 1 && t.text.length > 90) { choosing = true; render(); scrollTo(0, 0); } else { takeAnchor(words(t), id); go('#/'); } };
  const next = writer({ key: 're-' + id, hint: layers.length ? 'ומה היום?' : 'מה זה אומר לי היום?', label: 'המשך המחשבה', link: false }, { parent: id }, () => { const now = Store.thought(id); if (now?.due && now.due <= Date.now()) guarded(() => Store.saveThought({ ...now, due: 0 })); render(); toast('נשמר, וגם בהגות'); });
  return [back(daily ? '#/day/' + dayKey(t) : placePage(t.book)), el('.spread', {}, el('div', {},
    el('article.one', {}, el('h1.sr', {}, firstWords(words(t))), context(t),
      el('p.from', {}, b ? [el('a', { href: '#/book/' + b.id }, b.title), b.author && `, ${b.author}`] : daily ? el('a', { href: '#/day/' + dayKey(t) }, dayName(dayKey(t))) : isRule(t) ? el('a', { href: '#/own' }, placeName(RULES)) : isMine(t) ? `${dateOf(t.created)}, ${ago(dayKey(t))}` : ''),
      textBox(t), isQuote(t) && t.by && el('p.by', {}, t.by), t.text && sourceLink(t),
      el('.tools', {}, favourite(t, true), button([icon('anchor'), el('span', {}, 'עוגן')], carry, 'tool', { 'aria-pressed': String(held) }),
        daily ? el('a.tool', { href: '#/day/' + dayKey(t) }, icon('pen'), el('span', {}, 'לדף')) : button([icon('pen'), el('span', {}, 'עריכה')], () => { editing = true; render(); $('.pad').focusText(); }, 'tool'),
        more(el('summary.tool', {}, icon('more'), el('span', {}, 'עוד')), el('label', {}, el('span', {}, 'מקום'), picker(t)), el('label', {}, el('span', {}, 'להחזיר אליי'), returning(t)), el('.row', {}, button(navigator.share && matchMedia('(pointer: coarse)').matches ? 'שיתוף' : 'העתקה', () => share(t), 'quiet'), button('מחיקה', remove, 'quiet'))))),
    el('section.layers', {}, el('h2', {}, 'להמשיך את המחשבה'), layers.map(x => el('article.layer', {}, el('p.meta', {}, el('a', { href: pageOf(x) }, dateOf(x.created))), textBox(x))), next)),
    el('.beside', {}, ideas.length > 0 && el('section', {}, el('h2', {}, 'מושגים'), el('ul.ideas', { role: 'list' }, ideas.slice(0, 8).map(n => el('li', {}, el('a', { href: ideaPageOf(n) }, n))))),
      near.length > 0 && el('section', {}, el('h2', {}, 'הדים'), el('p.lead', {}, 'קטעים אחרים במחברת שמדברים עם זה.'), passages(near, { date: false })))),
    at > -1 && row.length > 1 && turning(row[at - 1] && [pageOf(row[at - 1]), 'הקודם'], row[at + 1] && [pageOf(row[at + 1]), 'הבא'])];
}

/* ---- ideas: everything that was written about one thing, from every source, and my own words for it at the top ---- */
function ideaIndex() { const m = new Map(); for (const t of texts()) for (const n of Mind.about(t)) m.set(n, [...(m.get(n) || []), t]); return m; }
const finds = parts => t => { const s = Mind.fold(`${t.text} ${t.url || ''} ${t.urlTitle || ''} ${isQuote(t) ? `ציטוטים ${t.by || ''}` : isDaily(t) ? 'יומן' : Store.book(t.book) ? `${Store.book(t.book).title} ${Store.book(t.book).author || ''}` : 'הגות'}`); return parts.every(p => s.includes(p)); };
function ideaPage(name) {
  if (!name) return lost();
  const known = name in CONCEPTS, list = known ? ideaIndex().get(name) || [] : texts().filter(t => t.idea === name || finds([Mind.fold(name)])(t)), mine = list.filter(t => t.idea === name), rest = list.filter(t => t.idea !== name), [last, ...before] = mine;
  return [back('#/search'), el('h1', {}, name),
    last && el('.stone.large', {}, el('p', tongue(last.text), last.text), el('small', {}, dateOf(last.created))),
    writer({ key: 'idea-' + name, hint: last ? 'לנסח מחדש' : `מה זה ${name} בשבילי?`, link: false }, { idea: name }, () => { render(); scrollTo(0, 0); toast('נשמר, וגם בהגות'); }),
    before.length > 0 && el('section', {}, el('h2', {}, 'מה חשבתי קודם'), passages(before, { place: false })),
    rest.length ? bySource(rest, { find: known ? Mind.whereIdea(name) : Mind.whereWords([Mind.fold(name)]) }) : !mine.length && el('p.lead', {}, 'עוד אין במחברת קטע שמדבר על זה.')];
}

/* ---- חיפוש ---- */
let query = '', onlyLinks = false;
function search() {
  const out = el('div'), said = el('p.meta', { role: 'status' }); let timer = 0;
  const input = el('input.field.big', { type: 'search', 'aria-label': 'חיפוש במחברת', placeholder: 'מילה, שם או אתר', value: query, enterkeyhint: 'search', autocomplete: 'off', 'data-keep': 'search', oninput: e => { query = e.target.value; clearTimeout(timer); timer = setTimeout(show, 120); }, onkeydown: e => { if (e.key === 'Enter') { show(); input.blur(); } } });
  const toggle = button('רק עם קישור', () => { onlyLinks = !onlyLinks; toggle.setAttribute('aria-pressed', String(onlyLinks)); show(); }, 'quiet', { 'aria-pressed': String(onlyLinks) });
  function show() {
    const parts = Mind.fold(query).split(/\s+/).filter(Boolean);
    if (!parts.length && !onlyLinks) { said.textContent = ''; out.replaceChildren(...index()); return; }
    const pool = texts().filter(t => !onlyLinks || t.url || /https?:\/\//.test(t.text)); let hit = pool.filter(finds(parts)), loose = false;
    if (!hit.length && parts.length) { const roots = parts.map(Mind.stem); hit = pool.filter(t => { const s = new Set(Mind.tokens(Mind.fold(`${t.text} ${t.by || ''}`)).map(m => Mind.stem(m[0]))); return roots.every(r => s.has(r)); }); loose = hit.length > 0; }
    const name = query.trim(), idea = Object.keys(CONCEPTS).find(n => Mind.fold(n) === Mind.fold(name)) || (name && !/\s/.test(name) && name.length > 1 ? name : '');
    said.textContent = hit.length ? countOf(hit.length) + (loose ? ', במילים קרובות' : '') : 'לא נמצא. אפשר לנסות מילה קצרה יותר.';
    out.replaceChildren(...[idea && parts.length === 1 && el('p', {}, el('a.quiet', { href: ideaPageOf(idea) }, `לדף של המושג „${idea}”`, icon('on'))), bySource(hit, { find: parts.length && !loose ? Mind.whereWords(parts) : null })].flat(9).filter(Boolean));
  }
  function index() { // as at the back of a book
    const list = [...ideaIndex()].filter(([n, l]) => l.length > 1 || l.some(t => t.idea === n)).sort((a, b) => a[0].localeCompare(b[0], 'he'));
    return list.length ? [el('h2.gap', {}, 'מפתח מושגים'), el('p.lead', {}, 'מה שחוזר במחברת, מכל המקורות.'), el('ul.index', { role: 'list' }, list.map(([n, l]) => el('li', {}, el('a', { href: ideaPageOf(n), 'aria-label': `${n}, ${countOf(l.length)}` }, el('span', {}, n), el('span.dots'), el('span.count', {}, l.length)))))] : [el('p.lead', {}, 'כאן יופיע כל מה שייכתב, ומפתח של המושגים שחוזרים.')];
  }
  show(); return [el('h1.sr', {}, 'חיפוש'), input, el('.row', {}, toggle, said), out];
}
