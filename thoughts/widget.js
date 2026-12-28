// The notebook on the iPhone's home and lock screens, through the Scriptable app. A few lines in Scriptable (dev/README.md) bring this file and run it.
// The first run asks for the password of the site; what it gets for it stays in the phone's Keychain. The texts come from the owner's Sheet.
const SITE = 'https://idoomri2001-design.github.io/ironman-dashboard/thoughts/', KEY = 'thoughts-token';
const NAVY = new Color('#202934'), IVORY = new Color('#ebe2d0'), SOFT = new Color('#b3ae9f'), ACCENT = new Color('#e9a283');
const files = FileManager.local(), kept = files.joinPath(files.documentsDirectory(), 'thoughts-last.json'), picture = files.joinPath(files.documentsDirectory(), 'thoughts-bust.png');

async function call(body) {
  const api = ((await new Request(SITE + 'app/config.js').loadString()).match(/api:\s*'([^']+)'/) || [])[1]; if (!api) throw new Error('הגיליון עוד לא חובר לאתר');
  const r = new Request(api); r.method = 'POST'; r.headers = { 'Content-Type': 'text/plain;charset=utf-8' }; r.body = JSON.stringify(body); r.timeoutInterval = 20;
  return r.loadJSON();
}
async function say(title, message) { const a = new Alert(); a.title = title; if (message) a.message = message; a.addAction('בסדר'); await a.present(); }
async function signIn() {
  const a = new Alert(); a.title = 'מחשבות לעצמי'; a.message = 'הסיסמה של האתר. נשאלת פעם אחת.'; a.addSecureTextField('סיסמה', ''); a.addAction('כניסה'); a.addCancelAction('ביטול');
  if (await a.present() === -1) return false;
  const x = await call({ action: 'login', password: a.textFieldValue(0) });
  if (!x.token) { await say({ password: 'הסיסמה לא נכונה', unset: 'קודם בוחרים סיסמה באתר, בהגדרות', wait: 'יותר מדי ניסיונות. לנסות שוב בעוד עשר דקות' }[x.error] || 'הכניסה לא הצליחה'); return false; }
  Keychain.set(KEY, x.token); return true;
}
async function load() { // the last answer is shown when there is no connection
  if (!Keychain.contains(KEY)) return { none: 'לפתוח את Scriptable ולהיכנס' };
  try {
    const x = await call({ action: 'widget', token: Keychain.get(KEY) });
    if (x.error === 'token') { Keychain.remove(KEY); return { none: 'לפתוח את Scriptable ולהיכנס מחדש' }; }
    if (!x.error) { files.writeString(kept, JSON.stringify(x)); return x; }
  } catch {}
  return files.fileExists(kept) ? { ...JSON.parse(files.readString(kept)), old: true } : { none: 'אין חיבור' };
}
async function bust() {
  try { if (!files.fileExists(picture)) files.writeImage(picture, await new Request(SITE + 'icons/icon-180.png').loadImage()); return files.readImage(picture); } catch { return null; }
}

const serif = n => new Font('TimesNewRomanPSMT', n), plain = n => Font.systemFont(n);
function line(to, text, font, color, lines = 1, least = 1) { // to the right, as Hebrew is written
  const row = to.addStack(); row.layoutHorizontally(); row.addSpacer();
  const t = row.addText(text); t.font = font; t.textColor = color; t.lineLimit = lines; t.minimumScaleFactor = least; t.rightAlignText(); return t;
}
function square(w, d) { // the small one: the sentence fills it, in the middle, so that Hebrew and English sit alike; one quiet line below
  const text = d.anchor || 'עוד לא בחרת עוגן', n = text.length, [size, lines] = n <= 12 ? [34, 2] : n <= 32 ? [27, 3] : n <= 55 ? [22, 4] : n <= 90 ? [18, 5] : n <= 130 ? [15, 7] : [13, 8];
  const middle = (text, font, color, lines, least) => { const row = w.addStack(); row.layoutHorizontally(); row.addSpacer(); const t = row.addText(text); t.font = font; t.textColor = color; t.lineLimit = lines; t.minimumScaleFactor = least; t.centerAlignText(); row.addSpacer(); };
  w.setPadding(14, 12, 12, 12); w.addSpacer();
  middle(text, serif(size - (Device.screenSize().width < 385 ? 2 : 0)), IVORY, lines, .6); w.addSpacer();
  middle(d.old ? 'ללא חיבור' : !d.anchor ? 'לחיצה כאן, ובוחרים' : !d.wrote ? 'הדף של היום מחכה' : d.days === 0 ? 'איתך מהיום' : d.days === 1 ? 'איתך מאתמול' : `איתך ${d.days + 1} ימים`, plain(11), d.wrote || d.old || !d.anchor ? SOFT : ACCENT, 1, .8);
  return w;
}
function draw(d, family, image) {
  const w = new ListWidget(); w.url = SITE + (d.none || d.anchor ? '' : '#/anchor'); w.refreshAfterDate = new Date(Date.now() + 30 * 6e4);
  const main = d.anchor || 'עוד לא בחרת עוגן', under = !d.anchor ? 'לחיצה כאן, ובוחרים' : 'העוגן השבועי · ' + (d.days === 0 ? 'איתך מהיום' : d.days === 1 ? 'איתך מאתמול' : `איתך ${d.days + 1} ימים`);
  if (/^accessory/.test(family)) {
    if (family === 'accessoryInline') w.addText(d.none || main);
    else if (family === 'accessoryCircular') { w.addAccessoryWidgetBackground = true; const s = SFSymbol.named(d.wrote ? 'checkmark' : 'pencil'); const i = w.addImage(s.image); i.imageSize = new Size(26, 26); i.centerAlignImage(); }
    else line(w, d.none || main, serif(15), Color.white(), 3, .8);
    return w;
  }
  const large = family === 'large'; w.backgroundColor = NAVY; w.setPadding(16, 16, 14, 16);
  if (d.none) { w.addSpacer(); line(w, d.none, plain(14), IVORY, 3); w.addSpacer(); return w; }
  if (family === 'small') return square(w, d);
  if (large && image) { const row = w.addStack(); row.addSpacer(); const i = row.addImage(image); i.imageSize = new Size(92, 92); i.cornerRadius = 8; row.addSpacer(); }
  w.addSpacer();
  line(w, main, serif(large ? 26 : 23), IVORY, large ? 7 : 4, .6);
  w.addSpacer(5); line(w, under, plain(12), SOFT);
  w.addSpacer(); line(w, d.old ? 'ללא חיבור' : d.wrote ? 'כתבת היום' : 'הדף של היום מחכה', plain(12), d.wrote || d.old ? SOFT : ACCENT);
  return w;
}

module.exports.run = async () => {
  if (config.runsInWidget) { const d = await load(); Script.setWidget(draw(d, config.widgetFamily || 'medium', config.widgetFamily === 'large' ? await bust() : null)); return Script.complete(); }
  try { if (!Keychain.contains(KEY) && !await signIn()) return Script.complete(); let d = await load(); if (!Keychain.contains(KEY) && await signIn()) d = await load(); await draw(d, 'large', await bust()).presentLarge(); }
  catch (e) { await say('לא הצליח', e.message); }
  Script.complete();
};
