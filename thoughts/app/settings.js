// How it looks, where it is kept, and what can be brought back.
const STATUS = { local: () => Store.ready ? 'נשמר רק במכשיר הזה. לחיבור' : 'נשמר רק במכשיר הזה', waiting: () => 'ממתין לסנכרון', synced: () => 'מסונכרן', offline: () => 'אין חיבור. הכול שמור כאן ויסונכרן בהמשך', expired: () => 'צריך להיכנס מחדש כדי לסנכרן', refused: () => 'הסנכרון נדחה. כדאי להיכנס מחדש' };
const unguarded = () => !Store.ready && texts().length > 0 && Date.now() - Store.read('backup', 0) > 14 * DAY; // one copy only, and no file for two weeks
function showStatus() { $('#status').textContent = STATUS[Store.state]() + (unguarded() ? '. כדאי להוריד גיבוי' : ''); }

function options(name, label, now, list, choose) { // one choice of a few
  return el('fieldset.options', {}, el('legend', {}, label), list.map(([v, text]) => el('label', {}, el('input', { type: 'radio', name, value: v, checked: String(v) === String(now), onchange: () => choose(v) }), el('span', {}, text))));
}
function looks() {
  const l = Look.get();
  return el('section', {}, el('h2', {}, 'מראה'), options('size', 'גודל הכתב', l.size || 1, [[.9, 'קטן'], [1, 'רגיל'], [1.18, 'גדול'], [1.4, 'גדול מאוד']], v => Look.set({ size: v })),
    options('theme', 'יום ולילה', l.theme || '', [['', 'לפי המכשיר'], ['day', 'יום'], ['night', 'לילה']], v => Look.set({ theme: v })),
    el('label.check', {}, el('input', { type: 'checkbox', checked: l.gate !== false, onchange: e => Look.set({ gate: e.target.checked }) }), el('span', {}, 'בטלפון, לפתוח כל יום עם העוגן')));
}

async function copyScript() { // given as a promise: an iPhone allows copying only straight from the touch
  const code = fetch('sheet-script.gs', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }).then(t => new Blob([t], { type: 'text/plain' }));
  try { await navigator.clipboard.write([new ClipboardItem({ 'text/plain': code })]); toast('הקוד הועתק'); } catch { toast('ההעתקה לא הצליחה. כדאי לבדוק את החיבור ולנסות שוב.'); }
}
function syncing() {
  const s = Store.state, msg = el('p.warn', { role: 'alert' });
  if (!Store.ready) return [el('p.lead', {}, 'הגיליון עוד לא חובר, ולכן הטקסטים נשמרים רק במכשיר הזה. עד אז כדאי להוריד גיבוי מדי פעם.'), el('.row', {}, button('העתקת הקוד לגיליון', copyScript))];
  const leaveDevice = async () => { if (await Store.signOut()) { await Remind.clear(); render(); toast('יצאת, והטקסטים הוסרו מהמכשיר הזה'); } else toast('לא יצאת: יש כאן טקסטים שעוד לא סונכרנו.'); };
  if (!['local', 'expired', 'refused'].includes(s)) return [el('p.lead', {}, STATUS[s]()), el('.row', {}, button('סנכרון עכשיו', async () => { await Store.sync(); render(); toast(STATUS[Store.state]()); }), button('יציאה מהמכשיר הזה', leaveDevice, 'quiet'))];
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
  return [el('p.lead', {}, 'כניסה תחבר את המכשיר הזה לשאר המכשירים שלך. מה שכבר נכתב כאן יצטרף.'), el('form.stack', { onsubmit: enter }, el('label', {}, 'סיסמה', pass), second, msg, el('div', {}, send))];
}

function reminding() {
  if (!['synced', 'waiting', 'offline'].includes(Store.state)) return el('p.lead', {}, 'התראה פעם ביום, אם עוד לא כתבת, עם העוגן שלך. תהיה זמינה אחרי שהגיליון יחובר.');
  if (!Remind.can()) return el('p.lead', {}, 'התראות עובדות כשהמחברת נפתחת מהאייקון שבמסך הבית.');
  if (Notification.permission === 'denied') return el('p.lead', {}, 'ההתראות חסומות. אפשר לאפשר אותן בהגדרות הטלפון, תחת „התראות”.');
  const r = Remind.now(), hour = el('select', { onchange: () => r && work(() => Remind.move(+hour.value), 'השעה עודכנה') }, [...Array(18)].map((_, i) => el('option', { value: i + 6, selected: i + 6 === (r?.hour ?? 21) }, `${two(i + 6)}:00`)));
  const work = async (f, done) => { box.inert = true; try { await f(); render(); toast(done); } catch (x) { box.inert = false; if (r) hour.value = r.hour; toast(x.message === 'permission' ? 'לא אישרת התראות. אפשר לנסות שוב.' : 'לא הצליח. כדאי לבדוק את החיבור ולנסות שוב.'); } };
  const box = el('div', {}, el('p.lead', {}, 'התראה פעם ביום, אם עוד לא כתבת, עם העוגן שלך.'), el('.stack', {}, el('label', {}, 'בסביבות השעה', hour)),
    el('.row.gap', {}, r ? [button('לנסות עכשיו', () => work(Remind.test, 'נשלחה התראה')), button('כיבוי', () => work(Remind.off, 'התזכורת כובתה'), 'quiet')] : button('הפעלת תזכורת', () => work(() => Remind.on(+hour.value), 'התזכורת פועלת'))));
  return box;
}

// On the phone a file goes through the sharing sheet ("שמירה בקבצים"); elsewhere it is downloaded.
async function keepFile(name, type, text) {
  const file = new File([text], name, { type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = el('a', { href: URL.createObjectURL(file), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); return true;
}
const stamp = () => new Date().toLocaleDateString('sv');
// The whole notebook as one page that opens anywhere, to read or to print.
function asBook() {
  const d = document.implementation.createHTMLDocument('מחשבות לעצמי'), all = [...texts()].reverse(), part = (title, ...kids) => kids.flat(9).length && el('section', {}, el('h1', {}, title), kids);
  const item = (t, head) => el('article', {}, head && el('h3', {}, head), context(t), prose(words(t), null, t.marks), isQuote(t) && t.by && el('p.by', {}, t.by), t.url && el('p.by', {}, el('a', { href: safeUrl(t.url) }, t.urlTitle || t.url)));
  const css = 'body{font:19px/1.65 "David Libre",David,"Frank Ruehl",Georgia,serif;max-width:36em;margin:3em auto;padding:0 1.5em;color:#222b38}h1{font-size:2em;font-weight:400;margin:3em 0 1em}h2{font-size:1.4em;font-weight:400;margin:2.4em 0 .8em}h3{font-size:1em;color:#96402a;margin:2em 0 .3em}article{margin:0 0 2em;break-inside:avoid}p{margin:.3em 0}.title{font-weight:700}.hl{background:#f3dc94}.gap{margin-top:1em}.cite,.by,.about{color:#625f5a}a{color:inherit}header{text-align:center;margin:20vh 0}section{break-before:page}';
  d.body.append(...[el('header', {}, el('h1', {}, 'מחשבות לעצמי'), el('p', {}, dateOf(Date.now()))), part('יומן', all.filter(isDaily).sort((a, b) => dayKey(a) < dayKey(b) ? -1 : 1).map(t => item(t, dayName(dayKey(t))))), part('הגות', all.filter(isMine).map((t, i) => item(t, letters(i + 1)))), part(placeName(RULES), rules().length > 0 && el('ol', {}, rules().map(t => el('li', {}, Marks.set(words(t), t.marks))))),
    ...Store.books().map(b => part(b.title, b.author && el('p.by', {}, b.author), all.filter(t => t.book === b.id).reverse().map(t => item(t)))), part('ציטוטים', all.filter(isQuote).map(t => item(t)))].filter(Boolean));
  for (const a of d.querySelectorAll('a[href^="#"]')) a.replaceWith(...a.childNodes);
  return `<!DOCTYPE html>\n<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>מחשבות לעצמי</title><style>${css}</style></head>${d.body.outerHTML}</html>`;
}
function safety() {
  const last = Store.read('backup', 0), box = el('div'), bin = Store.bin(), WHY = { deleted: 'נמחק', before: 'הנוסח הקודם', other: 'נכתב במקביל' };
  const file = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => { const f = file.files[0]; if (!f) return; try { const n = Store.restore(await f.text()); toast(n ? `שוחזרו ${many(n, 'פריט אחד', 'פריטים')}` : 'הכול כבר נמצא כאן'); } catch { toast('הקובץ הזה הוא לא גיבוי של האתר.'); } file.value = ''; } });
  const save = async () => { if (await keepFile(`מחשבות-${stamp()}.json`, 'application/json', Store.dump())) { Store.write('backup', Date.now()); render(); } };
  Store.copies().then(l => { if (l.length > 1 && box.isConnected) box.append(el('details.fold', {}, el('summary', {}, 'עותקים יומיים במכשיר הזה'), el('p.lead', {}, 'נשמרים מעצמם. החזרה מוסיפה רק מה שחסר היום, ולא נוגעת במה שקיים.'), el('ul.plain', { role: 'list' }, l.sort((a, b) => b.at - a.at).map(c => el('li.head', {}, el('span', {}, `${shortDay(c.day)}, ${countOf(c.count)}`), button('להחזיר מה שחסר', () => { const n = Store.fillFrom(c.text); toast(n ? `חזרו ${many(n, 'פריט אחד', 'פריטים')}` : 'לא חסר כלום'); }, 'quiet')))))); }).catch(() => {});
  return [el('section', {}, el('h2', {}, 'גיבוי'), el('p.lead', {}, 'קובץ אחד עם הכול. שחזור מוסיף ומעדכן, ולא מוחק.' + (last ? ` הגיבוי האחרון: ${ago(keyOf(new Date(last)))}.` : '')), el('.row', {}, button('הורדת גיבוי', save, unguarded() ? 'act.main' : 'act'), button('שחזור מקובץ', () => file.click(), 'act'), file),
      el('p.lead', {}, 'אפשר גם לשמור את המחברת כספר: דף אחד לקריאה או להדפסה.'), el('.row', {}, button('המחברת כספר', () => keepFile(`מחשבות לעצמי ${stamp()}.html`, 'text/html', asBook())))),
    el('section', {}, el('h2', {}, 'נמחקו לאחרונה'), bin.length ? [el('p.lead', {}, 'נשמר כאן 30 יום, במכשיר הזה.'), el('ul.plain', { role: 'list' }, bin.map(x => el('li.head', {}, el('div', {}, el('p.few', {}, firstWords(x.data.text || x.data.title || x.data.url || '', 90)), el('span.meta', {}, `${WHY[x.why]}, ${ago(keyOf(new Date(x.at)))}`)), button('להחזיר', () => { if (guarded(() => Store.bringBack(x))) { render(); toast('חזר למקומו'); } }, 'quiet'))))] : el('p.lead', {}, 'ריק. מה שיימחק יחכה כאן 30 יום.'), box)];
}
const settings = () => [el('h1', {}, 'הגדרות'), looks(), el('section', {}, el('h2', {}, 'סנכרון'), syncing()), el('section', {}, el('h2', {}, 'תזכורת'), reminding()), safety(), el('section', {}, el('h2', {}, 'על המחברת'), el('p', {}, el('a', { href: '#/guide' }, 'איך היא עובדת')), el('p.meta', {}, `גרסה ${version}`))];

/* ---- how it works ---- */
const NEWS = 1; // raised when there is something new to say
const heard = () => { try { Store.write('met', NEWS); } catch {} };
const guide = () => (heard(), [back('#/'), el('h1', {}, 'איך המחברת עובדת'), el('p.lead', {}, 'מרקוס אורליוס כתב לעצמו, לא לקוראים: אותם רעיונות, שוב ושוב, במילים של אותו יום. זה הרעיון גם כאן.'),
  el('ol.steps', {}, [['יומן', '#/', 'כל יום נפתח דף. כותבים, והוא נשמר לבד. אם קשה להתחיל, יש שאלה לפתיחה.'],
    ['לסמן מילים', '#/', 'בוחרים מילים בזמן הכתיבה או העריכה, ומופיע סרגל קטן: הדגשה, קו מתחת, מרקר ורשימה. לחיצה נוספת מבטלת.'],
    ['עוגן', '#/anchor', 'משפט אחד מתוך המחברת שמלווה אותך כמה ימים בראש היומן. כשהוא עשה את שלו, כותבים מה הוא השאיר ובוחרים אחר.'],
    ['סוף השבוע', '#/week/' + weekOf(today()), 'קוראים את השבוע ברצף, ומשאירים ממנו משפט אחד. הוא נכנס להגות, ויכול להיות העוגן של השבוע הבא.'],
    ['להמשיך מחשבה', '#/own', 'פותחים כל קטע וכותבים מתחתיו מה הוא אומר היום. הישן לא משתנה: נוספת לו שכבה. אפשר גם לבקש שיחזור אליך בעוד שבוע, חודש או שנה.'],
    ['מושגים', '#/search', 'סבל, נשימה, פחד: כל מה שנכתב על אותו דבר, מכל המקורות, בעמוד אחד. בראשו ההגדרה שלך, שאפשר לנסח מחדש.']].map(([h, href, p]) => el('li', {}, el('h2', {}, el('a', { href }, h)), el('p', {}, p)))),
  el('p.lead', {}, 'הכול נשמר במכשיר ונפתח גם בלי אינטרנט. החיבורים בין הקטעים נעשים כאן, ושום טקסט לא נשלח לניתוח.')]);
function welcome() {
  if (Store.read('met', 0) >= NEWS) return;
  const card = el('section.call', { 'aria-label': 'חדש במחברת' }, el('b', {}, 'המחברת השתנתה'), el('span', {}, 'נוספו עוגן, קריאת שבוע, המשך למחשבות ומפתח מושגים.'), el('.row', {}, el('a.act', { href: '#/guide' }, 'איך זה עובד'), button('הבנתי', () => { heard(); card.replaceWith(stone(anchor()) || ''); }, 'quiet')));
  return card;
}
