// The practice: a page a day, a sentence that goes along with it, and a look back at the end of the week.
//   יומן → what is left of the week → הגות → עוגן → יומן

/* ---- the page of a day ---- */
// In the first person: the one who asks is the one who writes. Some are old exercises: Epictetus (what is up to me), Seneca and the Pythagoreans
// (looking back at the day before sleep), Marcus Aurelius (preparing for what will come), Nietzsche (would I want it all again).
const QUESTIONS = {
  morning: ['מה תלוי בי היום, ומה לא?', 'איזה קושי עלול לבוא היום, ואיך אני רוצה לפגוש אותו?', 'מה היום הזה מבקש ממני?', 'על מה אני מוכן לוותר היום בלי להתנגד?', 'לו זה היה היום האחרון, מה היה נשאר חשוב?', 'במה אני רוצה להיות נוכח היום לגמרי?'],
  evening: ['מה עשיתי היום, ומה השארתי בלי לעשות?', 'איפה הגבתי היום מתוך הרגל?', 'מתי הייתי היום באמת נוכח?', 'במה הייתי היום טוב יותר מאתמול?', 'למה התנגדתי היום, ומה היה קורה אילו לא?', 'על מה אני מודה היום?', 'איזה רגע מהיום הייתי רוצה לחיות שוב?'],
  any: ['מה אני לא אומר לעצמי?', 'לאן אני ממהר?', 'מה הייתי משאיר, אילו הייתי צריך לפשט?', 'מה אני יודע היום שלא ידעתי לפני שנה?', 'ממה אני מפחד, ומה יש מעבר לזה?', 'מה כאן הוא המציאות, ומה הסיפור שלי עליה?', 'האם הייתי רוצה לחיות את החיים האלה שוב, בדיוק כך?']
};
const partOfDay = () => { const h = new Date().getHours(); return h >= 3 && h < 12 ? 'morning' : h >= 17 || h < 3 ? 'evening' : 'any'; };
let asked = '';
function question() {
  const p = partOfDay(), pool = [...QUESTIONS[p], ...(p === 'any' ? [] : QUESTIONS.any)].filter(q => q !== asked), first = !asked && p !== 'any' ? QUESTIONS[p] : pool;
  return asked = first[Math.floor(Math.random() * first.length)];
}

// It saves by itself while writing. Another device writing on the same day makes a second entry, so neither covers the other.
let flush = () => {};
function sheet(key, entry) {
  const id = entry?.id || Store.newId(), now = key === today(), created = entry?.created || (now ? Date.now() : dateAt(key).getTime());
  const hint = !now ? 'הדף הזה ריק. אפשר לכתוב בו גם עכשיו.' : { morning: 'עם מה אני יוצא אל היום?', evening: 'מה נשאר מהיום הזה?', any: 'מה קורה בי עכשיו?' }[partOfDay()];
  const text = el('textarea', { 'aria-label': now ? 'הכתיבה של היום' : `הכתיבה של ${dayName(key)}`, placeholder: hint, value: entry?.text || '', rows: 8, maxlength: 40000, 'data-keep': 'sheet' });
  const note = el('span.meta', {}), tools = el('.row', {});
  const dress = () => {
    const t = Store.thought(id); note.textContent = t ? 'נשמר' : '';
    if (tools.dataset.for === (t ? 'text' : 'empty')) return;
    tools.dataset.for = t ? 'text' : 'empty';
    tools.replaceChildren(...t ? [el('a.icon', { href: pageOf(t), 'aria-label': 'עוד על הדף הזה', title: 'עוד על הדף הזה' }, icon('more')), favourite(t)] : [button('שאלה לפתיחה', () => {
      const was = asked, body = text.value.trim(); if (body && body !== was) return void text.focus();
      text.value = question() + '\n'; text.fit(); text.focus(); text.setSelectionRange(text.value.length, text.value.length);
    }, 'quiet')]);
  };
  let timer = 0;
  const save = () => {
    clearTimeout(timer); timer = 0;
    const old = Store.thought(id), body = text.value.trim();
    if (body === (old?.text || '') || (!old && body === asked)) return;
    if (guarded(() => body ? Store.saveThought({ url: '', urlTitle: '', fav: false, book: DAILY, created, day: key, ...old, id, text: body }) : Store.removeThought({ id }))) {
      dress(); document.querySelectorAll(`[data-day="${key}"]`).forEach(a => a.classList.toggle('written', !!body));
    }
  };
  text.addEventListener('input', () => { note.textContent = ''; clearTimeout(timer); timer = setTimeout(save, 600); });
  text.addEventListener('blur', () => { save(); if (now) answer(); });
  flush = () => { if (timer) save(); };
  dress(); return el('.pad.sheet', {}, growing(text), el('.under', {}, note, tools));
}
// Two devices wrote on the same day before they met: both texts are here, and one press makes them one.
const secondSheet = (t, first) => el('section.also', {}, el('p.about', {}, 'נכתב באותו יום ממכשיר אחר'), textBox(t.text), button('לאחד לדף אחד', () => {
  flush(); const now = Store.thought(first.id), other = Store.thought(t.id); if (!now || !other) return render();
  if (guarded(() => { Store.saveThought({ ...now, text: `${now.text}\n\n${other.text}` }); Store.removeThought(other); })) { render(); toast('שני הדפים אוחדו'); }
}));

const diary = key => texts().filter(t => isDaily(t) && (!key || dayKey(t) === key)).sort((a, b) => a.created - b.created);
function dayPage(key = today()) {
  if (!isDay(key) || key > today()) return lost();
  const now = key === today(), all = texts(), [first, ...rest] = diary(key), also = all.filter(t => !isDaily(t) && dayKey(t) === key).reverse();
  const carried = !now && anchors().find(a => dayFrom(a.created) <= key && (!a.end || dayFrom(a.end) >= key));
  const head = el('.head', {}, el('div', {}, el('h1', {}, dayName(key)), !now && el('p.lead', {}, ago(key))), el('a.icon', { href: '#/month/' + key.slice(0, 7), 'aria-label': 'לוח החודש', title: 'לוח החודש' }, icon('month')));
  const late = now && new Date().getHours() < 3 && el('p.lead', {}, 'הלילה עוד שייך לאתמול.');
  const page = [strip(key), head, late, now && (welcome() || stone(anchor())), carried && el('p.about', {}, 'העוגן באותו יום: ', el('a', { href: '#/anchor/' + carried.id }, firstWords(carried.text, 60))),
    sheet(key, first), rest.map(t => secondSheet(t, first)),
    also.length > 0 && el('section', {}, el('h2', {}, now ? 'נוסף היום' : 'נוסף באותו יום'), el('ul.plain', { role: 'list' }, also.slice(0, 7).map(t => el('li', {}, el('a', { href: pageOf(t) }, firstWords(words(t), 70)), ' ', el('span.meta', {}, placeName(t.book)))), also.length > 7 && el('li.meta', {}, `ועוד ${also.length - 7}`)))];
  if (!now) return [back('#/'), ...page];
  const days = [...new Set(diary().map(dayKey))].filter(k => k !== key).sort().reverse().slice(0, 5);
  return el('.spread', {}, el('div', {}, page, weekCall()), el('.beside', {}, el('.only-wide', {}, monthGrid(key.slice(0, 7), key)), meeting()),
    days.length > 0 && el('section.before', {}, el('h2', {}, 'ימים קודמים'), days.map(k => dayRead(k)), el('.row', {}, el('a.act', { href: '#/month/' + days.at(-1).slice(0, 7) }, 'כל היומן'), el('a.quiet', { href: '#/week/' + weekOf(days[0]) }, 'לקרוא שבוע ברצף'))));
}
const dayRead = (key, text = t => textBox(t.text), level = 'h3') => el('article.day', {}, el(level, {}, el('a', { href: '#/day/' + key }, dayName(key))), diary(key).map(t => text(t)));

/* ---- the calendar: which days have writing. No counting of streaks: an empty day is only an empty day ---- */
const LETTERS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'], NAMES = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
function dayCell(k, chosen, written) {
  const now = today(), n = dateAt(k).getDate();
  return k > now ? el('span.cell', {}, el('b', {}, n)) : el('a.cell' + (written.has(k) ? '.written' : ''), { href: k === now ? '#/' : '#/day/' + k, 'data-day': k, 'aria-label': dayName(k) + (written.has(k) ? ', יש כתיבה' : ''), 'aria-current': k === chosen ? 'date' : null }, el('b', {}, n));
}
const writtenDays = () => new Set(diary().map(dayKey));
function strip(key) {
  const w = weekOf(key), written = writtenDays();
  return el('nav.strip', { 'aria-label': 'ימי השבוע' }, LETTERS.map((l, i) => el('div', {}, el('span', { 'aria-hidden': 'true' }, l), dayCell(addDays(w, i), key, written))));
}
function monthGrid(month, chosen) {
  const written = writtenDays(), rows = [];
  for (let w = weekOf(month + '-01'); w.slice(0, 7) <= month; w = addDays(w, 7)) rows.push(el('tr', {}, LETTERS.map((_, i) => { const k = addDays(w, i); return el('td', {}, k.slice(0, 7) === month && dayCell(k, chosen, written)); })));
  return el('table.grid', {}, el('caption', {}, el('a', { href: '#/month/' + month }, monthOf(dateAt(month + '-01')))), el('thead', {}, el('tr', {}, LETTERS.map((l, i) => el('th', { scope: 'col', abbr: NAMES[i] }, l)))), el('tbody', {}, rows));
}
const turning = (before, after) => el('.turning', {}, before && el('a.quiet', { href: before[0] }, icon('back'), before[1]), after && el('a.quiet', { href: after[0] }, after[1], icon('on')));

function monthPage(month) {
  if (!isDay(month + '-01') || month > today().slice(0, 7)) return lost();
  const at = dateAt(month + '-01'), step = n => keyOf(new Date(at.getFullYear(), at.getMonth() + n, 1, 12)).slice(0, 7), name = m => he(dateAt(m + '-01'), { month: 'long' });
  const days = [...new Set(diary().map(dayKey))].filter(k => k.startsWith(month)).sort(), kept = texts().filter(t => t.week?.startsWith(month)).reverse(), next = step(1);
  return [back('#/'), el('h1', {}, monthOf(at)), turning(['#/month/' + step(-1), name(step(-1))], next <= today().slice(0, 7) && ['#/month/' + next, name(next)]),
    monthGrid(month, today()),
    kept.length > 0 && el('section', {}, el('h2', {}, 'מה נשאר מהשבועות'), passages(kept, { place: false, date: false })),
    days.length ? el('section', {}, el('h2', {}, 'החודש ברצף'), days.map(k => dayRead(k))) : el('p.lead', {}, 'החודש הזה עוד ריק. לחיצה על יום פותחת את הדף שלו.')];
}

/* ---- the week: read it through, and leave one sentence ---- */
const weekSentence = w => texts().find(t => t.week === w), daysOfWeek = w => [...Array(7)].map((_, i) => addDays(w, i)).filter(k => diary(k).length);
function weekCall() { // from Friday to Tuesday, if there is something to read
  const t = today(), d = dateAt(t).getDay(), w = d >= 5 ? weekOf(t) : d <= 2 ? addDays(t, -d - 7) : null, n = w && !weekSentence(w) ? daysOfWeek(w).length : 0;
  return n > 1 && el('a.call', { href: '#/week/' + w }, el('b', {}, d >= 5 ? 'השבוע מתקרב לסופו' : 'השבוע שעבר מחכה לקריאה'), el('span', {}, `${many(n, 'יום אחד', 'ימים')} של כתיבה. לקרוא ברצף, ולהשאיר משפט אחד.`));
}
function weekPage(w) {
  if (!isDay(w) || weekOf(w) !== w || w > today()) return lost();
  const days = daysOfWeek(w), kept = weekSentence(w), last = addDays(w, 6), also = texts().filter(t => !isDaily(t) && !t.week && dayKey(t) >= w && dayKey(t) <= last).reverse();
  let picked = '';
  const box = writer({ key: 'week-' + w, hint: 'משפט אחד', label: 'מה נשאר מהשבוע' }, { week: w }, () => { render(); $('#kept')?.scrollIntoView({ block: 'center' }); toast('נשמר בהגות'); });
  const pick = s => { const now = $('textarea', box).value.trim(); box.write(!now || now === picked ? s : `${now}\n${s}`); picked = s; toast('המשפט מחכה למטה', 'לשם', () => { box.scrollIntoView({ block: 'center' }); box.focusText(); }); };
  const carry = kept && button('ללכת איתו השבוע', () => { takeAnchor(kept.text, kept.id); go('#/'); });
  return [back('#/'), el('h1', {}, `שבוע ${weekName(w)}`), turning(['#/week/' + addDays(w, -7), 'שבוע קודם'], addDays(w, 7) <= today() && ['#/week/' + addDays(w, 7), 'שבוע הבא']),
    !days.length ? el('p.lead', {}, 'בשבוע הזה לא נכתב ביומן.') : [el('p.lead', {}, kept ? 'השבוע ברצף, והמשפט שנשאר ממנו.' : 'לקרוא לאט, מההתחלה. אם משפט מבקש להישאר, לוחצים עליו.'), days.map(k => dayRead(k, t => kept ? textBox(t.text) : pickable(t.text, pick), 'h2'))],
    (days.length > 0 || kept) && el('section', { id: 'kept' }, el('h2', {}, kept ? 'מה שנשאר' : 'מה נשאר מהשבוע?'), kept ? [passages([kept], { place: false, date: false }), anchor()?.of !== kept.id && carry] : [el('p.lead', {}, 'משפט אחד, במילים שלך. הוא ייכנס להגות.'), box]),
    also.length > 0 && el('section', {}, el('h2', {}, 'נוסף השבוע'), passages(also, { date: false }))];
}
function pickable(text, pick) {
  const lines = text.trim().split('\n').map(l => l.trim()), box = el('.prose.pick', {}, lines.map((line, i) => line && el('p' + (!i ? '' : lines[i - 1] ? '.next' : '.gap'), tongue(line), sentences(line).filter(Boolean).map(s => [el('span', { onclick: e => { if (String(getSelection())) return; box.querySelectorAll('.on').forEach(x => x.classList.remove('on')); e.currentTarget.classList.add('on'); pick(s); } }, s), ' ']))));
  return box;
}

/* ---- the anchor: one sentence to go with for a while ---- */
function anchors() { // the earlier first; each ends when it was put down, or when the next began
  const l = Store.thoughts().filter(isAnchor).sort((a, b) => a.created - b.created); return l.map((a, i) => ({ ...a, end: a.until || l[i + 1]?.created || 0 }));
}
const anchor = () => { const a = anchors().at(-1); return a && !a.end ? a : null; };
function putDown() { const a = anchor(); if (a) { const { end, ...rest } = a; Store.saveThought({ ...rest, until: Date.now() }); } }
function takeAnchor(text, of) {
  const id = Store.newId(), was = anchor();
  if (!guarded(() => { putDown(); Store.saveThought({ id, text, url: '', urlTitle: '', book: ANCHOR, fav: false, created: Date.now(), ...(of && { of }) }); })) return;
  toast('זה העוגן שלך עכשיו', 'ביטול', () => { guarded(() => { Store.removeThought({ id }); if (was) { const { end, ...rest } = was; Store.saveThought({ ...rest, until: 0 }); } }); render(); });
}
const together = a => { const d = between(dayFrom(a.created), a.end ? dayFrom(a.end) : today()); return a.end ? `${many(d + 1, 'יום אחד', 'ימים')}, מ־${shortDay(dayFrom(a.created))}` : d === 0 ? 'איתך מהיום' : d === 1 ? 'איתך מאתמול' : `איתך ${d + 1} ימים`; };
const anchorSource = a => { const t = a.of && Store.thought(a.of); return t ? source(t) : ''; };
const long = a => a.text.length > 170 ? '.long' : '';
const stone = a => a ? el('a.stone' + long(a), { href: '#/anchor' }, el('p', tongue(a.text), a.text), el('small', {}, icon('anchor'), [together(a), anchorSource(a)].filter(Boolean).join(' · ')))
  : texts().length > 2 && el('a.call', { href: '#/anchor' }, el('b', {}, 'לבחור עוגן'), el('span', {}, 'משפט אחד מתוך המחברת, שילווה אותך כמה ימים בראש היומן.'));

// What could be carried: short texts as they are, and good sentences out of the favourites.
function candidates() {
  const all = texts().filter(t => !isDaily(t) && t.text), short = all.filter(t => t.text.length > 12 && t.text.length <= 170 && !/:\s*$/m.test(t.text)).map(t => ({ text: t.text, of: t.id, fav: t.fav }));
  const cut = all.filter(t => t.fav && t.text.length > 170).flatMap(t => sentences(t.text).filter(s => s.length > 24 && s.length < 130 && /[.!?]["”״]?$/.test(s)).map(s => ({ text: s, of: t.id, fav: true })));
  return [...short, ...cut];
}
let offered = null;
function offer() { const l = candidates().filter(c => c.text !== offered?.text), best = l.filter(c => c.fav), from = best.length && Math.random() < .6 ? best : l; return offered = from[Math.floor(Math.random() * from.length)] || null; }

function anchorPage(id) {
  const all = anchors(), a = id ? all.find(x => x.id === id) : anchor(), past = all.filter(x => x.end && x.id !== id).reverse();
  if (id && !a) return lost();
  const earlier = past.length > 0 && el('section', {}, el('h2', {}, 'עוגנים שהיו'), el('ul.contents', { role: 'list' }, past.map(x => el('li', {}, el('a', { href: '#/anchor/' + x.id }, el('span.titles', {}, el('span.line', tongue(x.text), x.text), el('small', {}, together(x))))))));
  if (!a) {
    const c = offered && candidates().some(x => x.text === offered.text) ? offered : offer(), t = c && Store.thought(c.of);
    return [back('#/'), el('h1', {}, 'עוגן'), el('p.lead', {}, 'משפט אחד ללכת איתו כמה ימים. הוא יחכה בראש היומן, ומה שייכתב בימים האלה יישאר לידו.'),
      c && [el('.stone.large', {}, el('p', { ...tongue(c.text), 'aria-live': 'polite' }, c.text), source(t) && el('small', {}, source(t))), el('.row', {}, button('ללכת איתו', () => { offered = null; takeAnchor(c.text, c.of); go('#/'); }, 'act.main'), button('משפט אחר', () => { offer(); render(); }, 'act', { 'data-keep': 'other' })), el('p.lead', {}, 'אפשר גם לפתוח כל קטע במחברת ולבחור שם ״עוגן״.')],
      el('section', {}, el('h2', {}, 'משפט משלך'), writer({ key: 'anchor', hint: 'מה אני רוצה לזכור בימים האלה?', send: 'ללכת איתו', link: false }, {}, t => { takeAnchor(t.text, t.id); go('#/'); })), earlier];
  }
  const from = dayFrom(a.created), to = a.end ? dayFrom(a.end) : today(), days = [...new Set(diary().map(dayKey))].filter(k => k >= from && k <= to).sort(), t = a.of && Store.thought(a.of), left = texts().filter(x => x.anchor === a.id).reverse();
  const finish = text => { const ok = guarded(() => { if (text) Store.saveThought({ id: Store.newId(), text, url: '', urlTitle: '', book: '', fav: false, created: Date.now(), anchor: a.id, parent: a.of || a.id }); putDown(); }); if (ok) { render(); scrollTo(0, 0); toast(text ? 'נשמר בהגות. אפשר לבחור משפט אחר.' : 'המשפט הונח. אפשר לבחור אחר.'); } };
  const box = !a.end && pad({ key: 'end-' + a.id, hint: 'מה המשפט הזה השאיר בי?', link: false, send: 'לסיים איתו', extra: button('לסיים בלי לכתוב', () => { box.drop(); finish(''); }, 'quiet'), onsave: v => { box.drop(); finish(v.text); } });
  return [back(id ? '#/anchor' : '#/'), el('h1', {}, a.end ? 'עוגן שהיה' : 'העוגן'), el('.stone.large' + long(a), {}, el('p', tongue(a.text), a.text), el('small', {}, together(a))),
    t && !isDaily(t) && el('p.about', {}, 'מתוך ', el('a', { href: pageOf(t) }, source(t) || placeName(t.book))),
    left.length > 0 && el('section', {}, el('h2', {}, 'מה הוא השאיר'), left.map(x => textBox(x.text))),
    el('section', {}, el('h2', {}, 'הימים איתו'), days.length ? days.map(k => dayRead(k)) : el('p.lead', {}, a.end ? 'בימים האלה לא נכתב ביומן.' : 'מה שייכתב ביומן מהיום ואילך ייאסף כאן.')),
    box && el('section', {}, el('h2', {}, 'להמשיך הלאה'), el('p.lead', {}, 'כשהמשפט עשה את שלו: מה נשאר ממנו?'), box), earlier];
}

// On the phone, the first opening of each day is the cover, with the sentence on it. One touch, and the page is open.
function gate() {
  const a = anchor(), t = today();
  if (!a || dayFrom(a.created) === t || Look.get().gate === false || Store.read('gate', '') === t || location.hash.length > 2 || !matchMedia('(max-width: 999px)').matches || $('dialog')) return;
  try { Store.write('gate', t); } catch {}
  const leave = () => { d.classList.add('out'); setTimeout(() => d.close(), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 260); };
  const d = el('dialog.gate' + long(a), { 'aria-label': 'העוגן שלך', tabindex: -1, onclick: leave, oncancel: e => { e.preventDefault(); leave(); }, onclose: () => { d.remove(); Look.set({}); $('h1')?.focus({ preventScroll: true }); } },
    el('img', { src: 'icons/bust.webp', alt: '', width: 220, height: 220 }), el('div', {}, el('p', tongue(a.text), a.text), el('small', {}, [anchorSource(a), together(a)].filter(Boolean).join(' · '))), button('לדף של היום', leave));
  document.body.append(d); d.showModal(); d.focus(); $('meta[name=theme-color]').content = '#202934'; // the edges of the screen too
}

/* ---- a meeting with something from before, under the page of the day ---- */
let met = null; // { id, why }
const waiting = () => texts().filter(t => t.due && t.due <= Date.now()).sort((a, b) => a.due - b.due)[0];
function reply() { // something here speaks of what was written today
  const t = diary(today()).at(-1); if (!t || t.text.length < 24) return null;
  const others = texts().filter(o => !isDaily(o) && dayKey(o) !== today()), [o] = Mind.echoes(t, others, 1, .24); if (!o) return null;
  const mine = Mind.about(t), both = Mind.about(o).filter(n => mine.includes(n)); return { id: o.id, why: both.length ? ['כתבת היום על ', el('a', { href: ideaPageOf(both[0]) }, both[0]), '. גם כאן:'] : 'זה מתחבר למה שכתבת היום', reply: true };
}
function fromBefore(except) {
  const now = today(), old = texts().filter(t => dayKey(t) < now && t.id !== except); if (!old.length) return null;
  const seen = Store.read('seen', {}), fresh = old.filter(t => !(Date.now() - (seen[t.id] || 0) < DAY / 2)), sameDate = fresh.filter(t => dayKey(t).slice(5) === now.slice(5));
  // Otherwise one of those not met for the longest time; anything older than a week comes first.
  const ripe = old.filter(t => between(dayKey(t), now) > 7), pool = (ripe.length ? ripe : old).sort((a, b) => (seen[a.id] || 0) - (seen[b.id] || 0));
  const top = sameDate.length ? sameDate : pool.slice(0, Math.max(1, Math.ceil(pool.length / 4))), t = top[Math.floor(Math.random() * top.length)];
  return { id: t.id, why: '' };
}
function meet(m) { met = m; if (m) try { Store.write('seen', { ...Store.read('seen', {}), [m.id]: Date.now() }); } catch {} return m; }
function meeting() {
  const due = waiting(), m = due ? { id: due.id, why: 'ביקשת לחזור לזה', due: true } : met && Store.thought(met.id) ? met : meet(reply() || fromBefore()), t = m && Store.thought(m.id);
  if (!t) return el('section.past', { id: 'meeting' }, el('p.from', {}, 'עד שיהיה לך עבר לחזור אליו'), textBox('כמחשבות שתרבה לחשוב, כן תהיה רוחך; כי הנפש נצבעת בצבע מחשבותיה.'), el('p.meta', {}, 'מרקוס אורליוס, מחשבות, ספר ה׳'));
  const b = Store.book(t.book), href = isDaily(t) ? '#/day/' + dayKey(t) : pageOf(t);
  const why = m.why || (b ? ['מתוך ', el('a', { href: '#/book/' + b.id }, b.title), b.author && `, ${b.author}`] : isQuote(t) ? t.by || 'ציטוט' : `כתבת ${ago(dayKey(t))}`);
  return el('section.past', { id: 'meeting', 'aria-label': 'מפגש עם מחשבה מהעבר' }, el('p.from', {}, why), favourite(t), textBox(words(t)), m.why && source(t) && el('p.cite', {}, source(t)), t.text && sourceLink(t),
    el('.foot', {}, el('a.quiet', { href }, isDaily(t) ? 'לדף של אותו יום' : 'להמשיך את המחשבה'),
      due ? button('ראיתי', () => { const now = Store.thought(t.id); if (now) guarded(() => Store.saveThought({ ...now, due: 0 })); met = null; again(); }, 'quiet') : texts().length > 2 && button('משהו אחר', () => { meet(fromBefore(t.id)); again(true); }, 'quiet', { 'data-keep': 'else' })));
}
function again(focus) { const old = $('#meeting'); if (!old) return; const now = meeting(); old.replaceWith(now); if (focus) $('[data-keep=else]', now)?.focus({ preventScroll: true }); }
// After writing, if there is an answer, it takes the place of what stood there.
let answered = '';
function answer() {
  const text = diary(today()).at(-1)?.text || ''; if (!$('#meeting') || waiting() || Math.abs(text.length - answered.length) < 30) return;
  const r = reply(); answered = text; if (r && (r.id !== met?.id || !met.reply)) { meet(r); again(); } // also when it happens to be the one that stood there: now there is a reason
}
