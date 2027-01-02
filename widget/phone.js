// Training dashboard: Home Screen and Lock Screen widget for iPhone, in the free Scriptable app.
// Only this small part lives on the phone. The widget itself comes from the site and a copy is kept here, so it follows every change of the site
// and still works with no connection. The password is asked once and stays in this iPhone's Keychain. It is never written in a file.
const SITE = 'https://idoomri2001-design.github.io/ironman-dashboard/', FILES = ['config.js', 'coach.js', 'plan.js', 'feed.js', 'widget/widget.js'];
const window = {}, store = FileManager.local(), copy = store.joinPath(store.documentsDirectory(), 'training-widget-code.json');
const get = async f => { const r = new Request(SITE + f); r.timeoutInterval = 10; const s = await r.loadString(); if (r.response.statusCode !== 200) throw new Error(`${f}: ${r.response.statusCode}`); return s; };
const run = c => eval(`(async () => {\n${c.files.join('\n')}\n})()`);
let old = null, now = null;
try { old = JSON.parse(store.readString(copy)); } catch (e) {}
try { const v = (await get('version.txt')).trim(); now = old && old.v === v ? old : { v, files: await Promise.all(FILES.map(f => get(`${f}?v=${v}`))) }; } catch (e) { now = old; }
if (now) {
  // A new version is kept only after it has worked once. If it fails, the one before it does the job.
  try { await run(now); if (now !== old) store.writeString(copy, JSON.stringify(now)); } catch (e) { console.error(e); if (old && now !== old) await run(old); else throw e; }
} else {
  const w = new ListWidget(); w.addText('No connection. It tries again by itself.'); w.refreshAfterDate = new Date(Date.now() + 9e5); Script.setWidget(w); Script.complete();
}
