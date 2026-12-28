/**
 * מחשבות לעצמי: keeps the site's texts in this Google Sheet.
 * Setup: a new project at script.google.com (it makes the Sheet by itself, the first time it is needed), or in a Sheet, Extensions > Apps Script. Paste this file, Deploy > New deployment > Web app,
 * Execute as: Me, Who has access: Anyone. The password is chosen in the site, the first time it connects.
 */
const HEAD = ['id', 'kind', 'updated', 'rev', 'תאריך', 'מקום', 'טקסט', 'data'];
const PLACES = { '': 'הגות', quotes: 'ציטוטים', daily: 'יומן', anchor: 'עוגן' };

function theBook(make) { // the Sheet this script sits in, or the one it made
  const P = PropertiesService.getScriptProperties(), here = SpreadsheetApp.getActiveSpreadsheet(), id = P.getProperty('BOOK');
  if (here) return here;
  if (id) return SpreadsheetApp.openById(id);
  if (!make) return null;
  const book = SpreadsheetApp.create('מחשבות לעצמי'); P.setProperty('BOOK', book.getId()); return book;
}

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
  if (q.action === 'remind' || q.action === 'widget') {
    const token = P.getProperty('TOKEN');
    if (!token || q.token !== token) return { error: 'token' };
    return q.action === 'remind' ? setReminder(P, q) : glance();
  }
  return { error: 'action' };
}

function hash(s) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)); }

function sync(P, items, since) {
  const book = theBook(true);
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

/* ---- a reminder once a day ----
 * The push is empty and signed with a key of our own (VAPID, RFC 8292). The phone knows by itself what to show. */
const HOSTS = /^https:\/\/([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)\//;
const phones = P => JSON.parse(P.getProperty('PHONES') || '[]');

function setReminder(P, q) {
  if (q.test) return push(P, phones(P).filter(e => e === q.test)) ? { ok: true } : { error: 'failed' };
  if (q.on) {
    const hour = Number(q.hour);
    if (typeof q.on !== 'string' || q.on.length > 1000 || !HOSTS.test(q.on) || !(hour >= 0 && hour < 24 && hour % 1 === 0)) return { error: 'address' };
    schedule(hour);
    P.setProperty('PHONES', JSON.stringify([q.on].concat(phones(P).filter(e => e !== q.on)).slice(0, 5)));
    return { ok: true };
  }
  if (q.off) {
    const left = phones(P).filter(e => e !== q.off); P.setProperty('PHONES', JSON.stringify(left));
    if (!left.length) schedule(null);
    return { ok: true };
  }
  return { key: signer(P).pub };
}
function schedule(hour) {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'remind').forEach(t => ScriptApp.deleteTrigger(t));
  if (hour !== null) ScriptApp.newTrigger('remind').timeBased().inTimezone('Asia/Jerusalem').atHour(hour).nearMinute(0).everyDays(1).create();
}
function remind() { // by the clock, once a day. Whoever wrote today is left alone
  const P = PropertiesService.getScriptProperties();
  if (!wroteToday(all())) push(P, phones(P));
}
const dayOf = ms => Utilities.formatDate(new Date(ms - 3 * 36e5), 'Asia/Jerusalem', 'yyyy-MM-dd'); // until three in the morning it is still the day before, as in the site
const wroteToday = list => list.some(d => d.book === 'daily' && d.day === dayOf(Date.now()));
function all() { // what is not deleted, books too
  const book = theBook(), sh = book && book.getSheetByName('thoughts'), last = sh ? sh.getLastRow() : 0;
  return last < 2 ? [] : sh.getRange(2, 1, last - 1, HEAD.length).getValues().map(r => Object.assign({ id: String(r[0]), kind: r[1] }, JSON.parse(r[7]))).filter(d => !d.deleted);
}
function glance() { // for the widget (widget.js): the anchor, whether today was written, and a short text that changes every day
  const list = all(), titles = {}; list.forEach(d => { if (d.kind === 'book') titles[d.id] = d.title; });
  const last = list.filter(d => d.book === 'anchor').sort((a, b) => b.created - a.created)[0], a = last && !last.until ? last : null, noon = k => Date.parse(k + 'T12:00:00Z');
  const short = list.filter(d => d.kind === 'thought' && d.book !== 'anchor' && d.book !== 'daily' && d.text && d.text.length > 12 && d.text.length <= 170 && !(a && d.text === a.text)).sort((x, y) => x.id < y.id ? -1 : 1);
  const today = noon(dayOf(Date.now())) / 864e5, t = short.length ? short[Math.floor(today) * 7919 % short.length] : null;
  return { anchor: a ? a.text : '', days: a ? Math.round(today - noon(dayOf(a.created)) / 864e5) : 0, wrote: wroteToday(list), thought: t && { text: t.text, from: t.by || titles[t.book] || (t.book === 'quotes' ? 'ציטוטים' : 'הגות') } };
}
function push(P, list) {
  if (!list.length) return 0;
  const key = signer(P), answers = UrlFetchApp.fetchAll(list.map(e => ({ url: e, method: 'post', payload: '', muteHttpExceptions: true, followRedirects: false,
    headers: { Authorization: 'vapid t=' + pass(e.match(/^https:\/\/[^/]+/)[0], key) + ', k=' + key.pub, TTL: '14400', Urgency: 'high' } })));
  const codes = answers.map(r => r.getResponseCode()), gone = list.filter((e, i) => codes[i] === 404 || codes[i] === 410);
  if (gone.length) P.setProperty('PHONES', JSON.stringify(phones(P).filter(e => gone.indexOf(e) < 0)));
  return codes.filter(c => c >= 200 && c < 300).length;
}
const web = x => (typeof x === 'string' ? Utilities.base64EncodeWebSafe(x, Utilities.Charset.UTF_8) : Utilities.base64EncodeWebSafe(x)).replace(/=+$/, '');
function signer(P) { // made once
  if (!P.getProperty('PUSH_KEY')) { const d = EC.randScalar(), Q = EC.mul(d, EC.G); P.setProperties({ PUSH_KEY: EC.hex(d), PUSH_PUB: web([4].concat(EC.bytes(Q[0]), EC.bytes(Q[1]))) }); }
  return { d: P.getProperty('PUSH_KEY'), pub: P.getProperty('PUSH_PUB') };
}
function pass(to, key) {
  const said = web(JSON.stringify({ typ: 'JWT', alg: 'ES256' })) + '.' + web(JSON.stringify({ aud: to, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://idoomri2001-design.github.io/ironman-dashboard/thoughts/' }));
  return said + '.' + web(EC.sign(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, said, Utilities.Charset.UTF_8), EC.big(key.d)));
}

// ECDSA on the P-256 curve.
const EC = (function () {
  const B = BigInt, Z = B(0), O = B(1), T2 = B(2), T3 = B(3);
  const p = B('0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff');
  const n = B('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551');
  const G = [B('0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'),
    B('0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5')];
  const mod = (a, m) => { const r = a % m; return r < Z ? r + m : r; };
  function inv(a, m) {
    let r0 = mod(a, m), r1 = m, s0 = O, s1 = Z;
    while (r1 !== Z) { const q = r0 / r1; let t = r0 - q * r1; r0 = r1; r1 = t; t = s0 - q * s1; s0 = s1; s1 = t; }
    return mod(s0, m);
  }
  function dbl(P) {
    if (!P || P[1] === Z) return null;
    const l = mod((T3 * P[0] * P[0] - T3) * inv(T2 * P[1], p), p);
    const x = mod(l * l - T2 * P[0], p);
    return [x, mod(l * (P[0] - x) - P[1], p)];
  }
  function add(P, Q) {
    if (!P) return Q;
    if (!Q) return P;
    if (P[0] === Q[0]) return mod(P[1] + Q[1], p) === Z ? null : dbl(P);
    const l = mod((Q[1] - P[1]) * inv(Q[0] - P[0], p), p);
    const x = mod(l * l - P[0] - Q[0], p);
    return [x, mod(l * (P[0] - x) - P[1], p)];
  }
  function mul(k, P) {
    let R = null, A = P;
    while (k > Z) { if (k & O) R = add(R, A); A = dbl(A); k = k >> O; }
    return R;
  }
  const hex = x => x.toString(16).padStart(64, '0');
  const big = h => B('0x' + h);
  const fromBytes = a => big(a.map(b => ((b & 255) + 256).toString(16).slice(1)).join(''));
  const bytes = x => hex(x).match(/../g).map(h => { const v = parseInt(h, 16); return v > 127 ? v - 256 : v; });
  // 32 random bytes from Java's secure random (inside getUuid), hashed together.
  function randScalar() {
    for (;;) {
      const seed = [Utilities.getUuid(), Utilities.getUuid(), Utilities.getUuid(), Date.now(), Math.random()].join('|');
      const k = fromBytes(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, seed, Utilities.Charset.UTF_8));
      if (k > Z && k < n) return k;
    }
  }
  function sign(hash, d) {
    const z = fromBytes(hash);
    for (;;) {
      const k = randScalar(), R = mul(k, G), r = mod(R[0], n);
      if (r === Z) continue;
      const s = mod(inv(k, n) * (z + r * d), n);
      if (s === Z) continue;
      return bytes(r).concat(bytes(s));
    }
  }
  return { G: G, mul: mul, sign: sign, randScalar: randScalar, hex: hex, big: big, bytes: bytes };
})();
