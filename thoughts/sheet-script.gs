/**
 * מחשבות לעצמי: keeps the site's texts in this Google Sheet.
 * @OnlyCurrentDoc
 * Setup: in the Sheet, Extensions > Apps Script, paste this file, Deploy > New deployment > Web app,
 * Execute as: Me, Who has access: Anyone. The password is chosen in the site, the first time it connects.
 */
const HEAD = ['id', 'kind', 'updated', 'rev', 'תאריך', 'מקום', 'טקסט', 'data'];
const PLACES = { '': 'הגות', quotes: 'ציטוטים', daily: 'יומן', anchor: 'עוגן' };

function doGet() { return ContentService.createTextOutput('thoughts ok'); }

function doPost(e) {
  let out;
  const lock = LockService.getScriptLock();
  try { lock.waitLock(20000); out = handle(JSON.parse(e.postData.contents)); }
  catch (x) { out = { error: 'failed' }; }
  finally { lock.releaseLock(); }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function handle(q) {
  const P = PropertiesService.getScriptProperties();
  if (q.action === 'login' || q.action === 'claim') {
    const pw = String(q.password || ''), set = P.getProperty('HASH');
    if (q.action === 'claim') {
      if (set) return { error: 'taken' };
      if (pw.length < 8) return { error: 'short' };
      const salt = Utilities.getUuid(), token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
      P.setProperties({ SALT: salt, HASH: hash(salt + pw), TOKEN: token });
      return { token: token };
    }
    if (!set) return { error: 'unset' };
    const C = CacheService.getScriptCache(), fails = Number(C.get('fails') || 0);
    if (fails >= 20) return { error: 'wait' };
    if (hash(P.getProperty('SALT') + pw) !== set) { C.put('fails', String(fails + 1), 600); return { error: 'password' }; }
    return { token: P.getProperty('TOKEN') };
  }
  if (q.action === 'sync') {
    const token = P.getProperty('TOKEN');
    if (!token || q.token !== token) return { error: 'token' };
    return sync(P, Array.isArray(q.items) ? q.items : [], Number(q.since) || 0);
  }
  return { error: 'action' };
}

function hash(s) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)); }

function sync(P, items, since) {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let sh = book.getSheetByName('thoughts');
  if (!sh) {
    sh = book.insertSheet('thoughts'); sh.setRightToLeft(true); sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold');
  }
  const last = sh.getLastRow(), rows = last > 1 ? sh.getRange(2, 1, last - 1, HEAD.length).getValues() : [], at = {};
  rows.forEach((r, i) => { at[r[0]] = i; });
  let rev = Number(P.getProperty('REV') || 0);
  rows.forEach(r => { rev = Math.max(rev, Number(r[3]) || 0); });
  const titles = {};
  rows.forEach(r => { if (r[1] === 'book') titles[r[0]] = JSON.parse(r[7]).title; });
  items.forEach(x => { if (x && x.kind === 'book' && x.data) titles[x.id] = x.data.title; });
  const fresh = rows.length;
  items.forEach(x => {
    if (!x || typeof x.id !== 'string' || !x.id || ['thought', 'book'].indexOf(x.kind) < 0 || typeof x.updated !== 'number' || !x.data) return;
    const i = at[x.id]; if (i !== undefined && Number(rows[i][2]) >= x.updated) return; // what is kept is newer
    const d = x.data, text = d.deleted ? '' : x.kind === 'book' ? d.title + (d.author ? ', ' + d.author : '') : d.text + (d.by ? '\n– ' + d.by : '') + (d.url ? '\n' + d.url : '');
    const place = d.deleted ? 'נמחק' : x.kind === 'book' ? 'ספר' : PLACES[d.book] || titles[d.book] || 'הגות';
    const row = ["'" + x.id, x.kind, x.updated, ++rev, d.day ? "'" + d.day : d.created ? Utilities.formatDate(new Date(d.created), 'Asia/Jerusalem', 'yyyy-MM-dd HH:mm') : '', "'" + place, "'" + text, JSON.stringify(d)];
    if (i === undefined) { at[x.id] = rows.length; rows.push(row); }
    else { rows[i] = row; if (i < fresh) sh.getRange(i + 2, 1, 1, HEAD.length).setValues([row]); }
  });
  if (rows.length > fresh) sh.getRange(fresh + 2, 1, rows.length - fresh, HEAD.length).setValues(rows.slice(fresh));
  P.setProperty('REV', String(rev));
  return { rev: rev, items: rows.filter(r => Number(r[3]) > since).map(r => ({ id: String(r[0]).replace(/^'/, ''), kind: r[1], updated: Number(r[2]), data: JSON.parse(r[7]) })) };
}
