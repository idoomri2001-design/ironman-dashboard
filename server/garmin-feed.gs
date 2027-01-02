/**
 * Garmin feed for the training dashboard.
 *
 * Reads your own Garmin data with your Personal API key and keeps it in two tabs of the Sheet, so nobody has to copy numbers by hand.
 * It only reads from Garmin. In the Sheet it writes to its own tabs (g_days, g_acts) and never touches the coach's tabs.
 * Every night it also saves a copy of the coach's tabs in a second file, one set for each day of the week.
 * And when one bad cell stops the script that usually reads the Sheet, this one reads the rest and says which row is broken.
 * When you turn on notifications in the dashboard, it also wakes your phone when something new came in.
 *
 * Setup, once:
 *  1. Garmin Connect on a computer: Settings > Personal API Key > create a key and copy it.
 *  2. script.google.com > New project > paste this whole file > Save.
 *  3. Project Settings (the gear) > Script Properties, add three:
 *       GARMIN_KEY  the key from step 1
 *       PASSWORD    the password of the dashboard
 *       SHEET_ID    the long part of the Sheet's address, between /d/ and /edit
 *  4. Back in the editor choose the function "check" and press Run. Approve the permissions. The log says what works and what does not.
 *  5. Choose "start" and press Run. From now on it reads Garmin every 15 minutes.
 *  6. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Copy the address. It goes into config.js as IRONMAN_FEED.
 * To stop: run "stop". To replace the key: change GARMIN_KEY.
 * The key stays in Script Properties. Never put it in this code, in the Sheet or in a chat.
 */
const GARMIN = 'https://personal.connectapi.garmin.com';
const BACK_DAYS = 45, BACK_STEP = 6, RECENT = 12; // how far back to fill, how many older days and workouts each run adds, how many of the newest workouts are looked at
const DAY_TAB = 'g_days', ACT_TAB = 'g_acts', COACH_TABS = ['meta', 'sessions', 'daily', 'history', 'updates'];

// ---------- what you run by hand ----------
function check() {
  const say = [], props = PropertiesService.getScriptProperties();
  for (const k of ['GARMIN_KEY', 'PASSWORD', 'SHEET_ID']) say.push(`${props.getProperty(k) ? 'OK' : 'MISSING'}  ${k}`);
  try { say.push(`OK  Sheet: ${sheet_().getSheets().map(s => s.getName()).join(', ')}`); } catch (e) { say.push(`PROBLEM  Sheet: ${e.message}`); }
  try { token_(true); say.push('OK  Garmin accepts the key'); const d = day_(today_()); say.push(`OK  Today from Garmin: ${JSON.stringify(d)}`); const a = list_(0, 3); say.push(`OK  Last workouts: ${a.map(x => `${x.startTimeLocal} ${x.activityName || x.activityType.typeKey}`).join(' | ') || 'none'}`); }
  catch (e) { say.push(`PROBLEM  Garmin: ${e.message}`); }
  say.push(`${ScriptApp.getProjectTriggers().length ? 'OK' : 'NOT YET'}  Timer: run "start"`);
  try { pass_('https://example.com', signer_()); say.push(`OK  Notifications: ${phones_().length} phones${prop_('PUSH_LAST') ? `, the last one: ${prop_('PUSH_LAST')}` : ''}`); } catch (e) { say.push('PROBLEM  Notifications: ' + e.message); }
  Logger.log(say.join('\n')); return say;
}
function start() {
  if (!prop_('FROM')) put_('FROM', today_()); // from this day on, the dashboard takes measured numbers from here
  stop(); ScriptApp.newTrigger('pull').timeBased().everyMinutes(15).create(); ScriptApp.newTrigger('backup').timeBased().everyDays(1).atHour(4).create();
  pull(); Logger.log('Started. Older days and workouts fill in during the next hours.');
}
function stop() { ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t)); }

// ---------- Garmin ----------
const prop_ = k => PropertiesService.getScriptProperties().getProperty(k), put_ = (k, v) => v == null ? PropertiesService.getScriptProperties().deleteProperty(k) : PropertiesService.getScriptProperties().setProperty(k, String(v));
const zone_ = () => prop_('TZ') || 'Asia/Jerusalem', fmt_ = (d, f) => Utilities.formatDate(d, zone_(), f), today_ = () => fmt_(new Date(), 'yyyy-MM-dd');
const shift_ = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const num_ = v => typeof v === 'number' && isFinite(v) ? v : null, rd_ = (v, n = 0) => num_(v) == null ? null : Math.round(v * 10 ** n) / 10 ** n;
// Garmin's times come as text without a zone. gmt_ reads one as the moment it was.
const gmt_ = s => { const t = s ? Date.parse(String(s).replace(' ', 'T').replace(/\.\d+$/, '') + 'Z') : NaN; return isNaN(t) ? null : new Date(t); };

// The key gives a pass for a day. The pass is kept for six hours, so Garmin is asked for a new one only now and then.
function token_(fresh) {
  const c = CacheService.getScriptCache(), have = fresh ? null : c.get('pass'); if (have) return have;
  const r = UrlFetchApp.fetch(`${GARMIN}/personalapitoken-service/personal-api/personal-api-key/token`, { method: 'post', headers: { Accept: '*/*', Authorization: `ApiKey ${String(prop_('GARMIN_KEY') || '').trim()}` }, muteHttpExceptions: true }), code = r.getResponseCode(), t = r.getContentText().trim().replace(/^"|"$/g, '');
  if (code === 401 || code === 404) throw new Error('Garmin does not accept the key. Make a new one and put it in GARMIN_KEY.');
  slow_(r); if (code !== 200 || t.split('.').length !== 3) throw new Error(`Garmin did not give a pass (${code}).`);
  c.put('pass', t, 21600); return t;
}
// Garmin asks to slow down: remember until when, and stay quiet.
function slow_(r) { if (r.getResponseCode() !== 429) return; const h = r.getHeaders(), s = Number(h['Retry-After'] || h['retry-after']) || 900; put_('QUIET_UNTIL', Date.now() + s * 1000); throw new Error(`Garmin asks to wait ${Math.round(s / 60)} min.`); }
// Several requests at once. An answer that is missing or empty is null, so one gap never stops the rest.
function many_(paths, raw) {
  const go = t => UrlFetchApp.fetchAll(paths.map(p => ({ url: GARMIN + p, headers: { Accept: raw ? '*/*' : 'application/json', Authorization: `Bearer ${t}` }, muteHttpExceptions: true })));
  let L = go(token_()); if (L.some(r => r.getResponseCode() === 401)) L = go(token_(true));
  return L.map(r => { slow_(r); if (r.getResponseCode() === 401) throw new Error('Garmin does not accept the pass.'); if (r.getResponseCode() !== 200) return null; if (raw) return r.getBlob(); const s = r.getContentText(); try { return s ? JSON.parse(s) : null; } catch (e) { return null; } });
}
const list_ = (from, n) => many_([`/activitylist-service/activities/search/activities?start=${from}&limit=${n}`])[0] || [];

// One day: the night, the morning and the calories.
function day_(d) {
  const [u, s0, h] = many_([`/usersummary-service/usersummary/daily?calendarDate=${d}`, `/sleep-service/sleep/dailySleep?date=${d}`, `/hrv-service/hrv/${d}`]), s = s0 && (s0.dailySleepDTO || s0), v = h && h.hrvSummary, o = { date: d };
  const set = (k, x) => { if (x != null && x !== '') o[k] = x; }, hhmm = ms => num_(ms) == null ? null : new Date(ms).toISOString().slice(11, 16);
  if (s && num_(s.sleepTimeSeconds)) { set('sleep_hours', rd_(s.sleepTimeSeconds / 3600, 2)); set('sleep_score', num_(s.sleepScores && s.sleepScores.overall && s.sleepScores.overall.value)); set('bedtime', hhmm(s.sleepStartTimestampLocal)); set('wake_time', hhmm(s.sleepEndTimestampLocal)); }
  if (v) { set('hrv_overnight_ms', num_(v.lastNightAvg)); set('hrv_7d_ms', num_(v.weeklyAvg)); if (v.status && v.status !== 'NONE') set('hrv_status', v.status.charAt(0) + v.status.slice(1).toLowerCase().replace(/_/g, ' ')); if (v.baseline) { set('hrv_base_low', num_(v.baseline.balancedLow)); set('hrv_base_high', num_(v.baseline.balancedUpper)); } }
  if (u) {
    set('rhr_bpm', num_(u.restingHeartRate)); set('body_battery_charged', num_(u.bodyBatteryChargedValue)); set('steps', num_(u.totalSteps));
    set('kcal_total', rd_(u.totalKilocalories)); set('kcal_active', rd_(u.activeKilocalories)); set('kcal_bmr', rd_(u.bmrKilocalories));
    const at = gmt_(u.lastSyncTimestampGMT); if (at) { o.sync = at.toISOString(); o.sync_local = fmt_(at, 'yyyy-MM-dd HH:mm'); o.closed = fmt_(at, 'yyyy-MM-dd') > d; } // closed: the watch synced after midnight, so the day's calories are final
  }
  return o;
}

// One workout: the summary from the list, and the laps from the file the watch recorded.
function act_(a) {
  const t = String(a.startTimeLocal || '').replace('T', ' '), o = { id: String(a.activityId), name: a.activityName || null, type: (a.activityType && a.activityType.typeKey) || null, date: t.slice(0, 10), start: t.slice(11, 16) };
  const set = (k, x) => { if (x != null && x !== '') o[k] = x; }, sec = num_(a.duration);
  set('sec', rd_(sec)); set('elapsed_sec', rd_(a.elapsedDuration)); set('km', a.distance ? rd_(a.distance / 1000, 2) : null); set('avg_hr', rd_(a.averageHR)); set('max_hr', rd_(a.maxHR)); set('calories', rd_(a.calories)); set('load', rd_(a.activityTrainingLoad)); set('avg_power', rd_(a.avgPower)); set('up_m', rd_(a.elevationGain));
  const e = num_(a.elapsedDuration) || sec; if (e && o.start) { const m = Number(o.start.slice(0, 2)) * 60 + Number(o.start.slice(3)) + Math.round(e / 60); o.end = `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }
  try {
    const zip = many_([`/download-service/files/activity/${o.id}`], true)[0], f = zip && Utilities.unzip(zip.setContentType('application/zip')).find(b => /\.fit$/i.test(b.getName()));
    if (f) Object.assign(o, fitInfo_(fitRead_(Uint8Array.from(f.getBytes(), b => b & 255)), o.type)); else o.nofile = true;
  } catch (err) { o.nofile = true; o.why = String(err.message).slice(0, 120); if (/wait|pass|key/.test(err.message)) throw err; }
  return o;
}

// ---------- the watch's file (FIT) ----------
// Reads only the messages that matter here: session, lap, swim length and the name of the planned workout.
const FIT_BASE = { 0: ['getUint8', 1, 255], 1: ['getInt8', 1, 127], 2: ['getUint8', 1, 255], 3: ['getInt16', 2, 32767], 4: ['getUint16', 2, 65535], 5: ['getInt32', 4, 2147483647], 6: ['getUint32', 4, 4294967295], 8: ['getFloat32', 4, null], 9: ['getFloat64', 8, null], 10: ['getUint8', 1, 0], 11: ['getUint16', 2, 0], 12: ['getUint32', 4, 0], 13: ['getUint8', 1, 255] };
function fitRead_(u) {
  const dv = new DataView(u.buffer, u.byteOffset, u.byteLength), want = { 18: 'session', 19: 'lap', 26: 'workout', 101: 'length' }, out = { session: [], lap: [], workout: [], length: [] }; let p = 0;
  while (p + 12 <= u.length) {
    const head = u[p]; if ((head !== 12 && head !== 14) || String.fromCharCode(u[p + 8], u[p + 9], u[p + 10], u[p + 11]) !== '.FIT') { if (!p) throw new Error('not a FIT file'); break; }
    const end = Math.min(u.length, p + head + dv.getUint32(p + 4, true)), defs = {}; p += head;
    while (p < end) {
      const h = u[p++], k = h & 128 ? (h >> 5) & 3 : h & 15;
      if (!(h & 128) && h & 64) { // a definition: which fields the next messages of this kind hold
        const le = u[p + 1] === 0, d = { num: dv.getUint16(p + 2, le), le, f: [], size: 0 }; let n = u[p + 4]; p += 5;
        for (; n--; p += 3) { d.f.push([u[p], d.size, u[p + 1], u[p + 2]]); d.size += u[p + 1]; }
        if (h & 32) for (let m = u[p++]; m--; p += 3) d.size += u[p + 1]; // fields of add-on sensors: only their length counts
        defs[k] = d; continue;
      }
      const d = defs[k]; if (!d) throw new Error('the FIT file is damaged');
      if (want[d.num]) {
        const o = {};
        for (const [no, at, size, type] of d.f) {
          const q = p + at; if (type === 7) { let s = ''; for (let i = 0; i < size && u[q + i]; i++) s += String.fromCharCode(u[q + i]); if (s) o[no] = s; continue; }
          const b = FIT_BASE[type & 31]; if (!b || size < b[1] || q + size > u.length) continue; const v = dv[b[0]](q, d.le); if (b[2] === null ? isFinite(v) : v !== b[2]) o[no] = v;
        }
        out[want[d.num]].push(o);
      }
      p += d.size;
    }
    p = end + 2;
  }
  return out;
}
const FIT_KIND = ['work', 'rest', 'warmup', 'cooldown', 'recovery', 'interval', 'other'];
function fitInfo_(F, type) {
  const run = /run/.test(type || ''), swim = /swim/.test(type || ''), S = F.session[0] || {}, o = {};
  const clean = x => { for (const k of Object.keys(x)) if (x[k] == null) delete x[k]; return x; }, over = (v, n, r = 0) => num_(v) == null ? null : rd_(v / n, r), cad = (c, f) => num_(c) == null || !c ? null : Math.round((c + (num_(f) || 0) / 128) * (run ? 2 : 1));
  const dyn = (x, a) => run ? { gct_ms: over(x[a[0]], 10), gct_balance_left_pct: over(x[a[1]], 100, 1), vertical_osc_cm: over(x[a[2]], 100, 1), vertical_ratio_pct: over(x[a[3]], 100, 1), stride_m: over(x[a[4]], 10000, 2) } : {}; // the strap's numbers, in the units of the Sheet
  Object.assign(o, clean({ avg_cadence: cad(S[18], S[92]), max_cadence: swim ? null : cad(S[19], S[93]), np: num_(S[34]), max_power: num_(S[21]), pool_m: over(S[44], 100), total_strokes: swim ? num_(S[10]) : null, avg_strokes_per_length: swim ? over(S[79], 10, 1) : null, avg_swolf: swim ? num_(S[80]) : null, rpe: num_(S[193]) ? rd_(S[193] / 10) : null, feel: num_(S[192]), ...dyn(S, [91, 133, 89, 132, 134]) }));
  const w = F.workout.map(x => x[8]).find(Boolean); if (w) o.workout = w;
  o.laps = F.lap.map(l => {
    const sec = over(l[8], 1000, 1), m = over(l[9], 100, 1), rest = swim && num_(l[32]) != null && !l[40];
    return clean({ kind: rest ? 'rest' : FIT_KIND[l[23]] || null, wi: num_(l[71]), sec, m: swim ? rd_(m) : null, km: swim ? null : over(m, 1000, 2), avg_hr: num_(l[15]), max_hr: num_(l[16]), avg_power: num_(l[19]), np: num_(l[33]), max_power: num_(l[20]), cadence: rest ? null : cad(l[17], l[80]), strokes: swim && !rest ? num_(l[10]) : null, swolf: swim && !rest ? num_(l[73]) : null, calories: num_(l[11]), ...dyn(l, [79, 119, 77, 118, 120]) });
  }).filter(l => l.sec > 0);
  return o;
}

// ---------- the Sheet ----------
const sheet_ = () => SpreadsheetApp.openById(String(prop_('SHEET_ID') || '').trim());
function tab_(name) { const ss = sheet_(); let t = ss.getSheetByName(name); if (!t) { t = ss.insertSheet(name); t.appendRow(['id', 'start', 'what', 'json', 'read_at']); t.setFrozenRows(1); t.getRange('A:E').setNumberFormat('@'); } return t; }
// The Sheet turns a date or a long number in a cell into its own kind of value, so the name of a row is read from its JSON and not from its first cell.
function rows_(name) { const t = tab_(name), n = t.getLastRow() - 1, V = n > 0 ? t.getRange(2, 1, n, 5).getValues() : []; return V.map((r, i) => { let o = null; try { o = JSON.parse(r[3]); } catch (e) {} return { row: i + 2, id: String((o && (o.id || o.date)) || r[0]), at: String(r[4]), json: String(r[3]), o }; }); }
function save_(name, R, id, start, what, o) { const json = JSON.stringify(o), old = R.find(r => r.id === id); if (old && old.json === json) return false; const line = [[id, start, what, json, new Date().toISOString()]], t = tab_(name); if (old) { t.getRange(old.row, 1, 1, 5).setValues(line); Object.assign(old, { json, o, at: line[0][4] }); } else { t.appendRow(line[0]); R.push({ row: t.getLastRow(), id, json, o, at: line[0][4] }); } return true; }

// A day or a workout has one row. Others with the same name are taken out, from the bottom up.
function once_(name) { const R = rows_(name), seen = new Set(), t = tab_(name), L = R.filter(r => seen.has(r.id) || !seen.add(r.id)); for (const r of L.reverse()) t.deleteRow(r.row); return L.length ? rows_(name) : R; }

// Every 15 minutes: today, yesterday until its calories are final, new workouts, and a few older ones until the last weeks are complete.
function pull() { const r = round_(false); told_(false); return r; }
// quick: only what may have changed in the last minutes, for someone who is waiting at the screen.
function round_(quick) {
  const lock = LockService.getScriptLock(); if (!lock.tryLock(1000)) return 'busy'; const began = Date.now(), t = today_(), log = [];
  try {
    if (Date.now() < Number(prop_('QUIET_UNTIL') || 0)) return 'quiet';
    const days = once_(DAY_TAB), have = d => { const r = days.find(x => x.id === d); return r && r.o; }, want = [t];
    for (let i = 1; i <= (quick ? 1 : 3); i++) { const d = shift_(t, -i), o = have(d); if (!o || !o.closed) want.push(d); }
    if (!quick) for (let i = 4, n = 0; i <= BACK_DAYS && n < BACK_STEP; i++) { const d = shift_(t, -i); if (!have(d)) { want.push(d); n++; } }
    for (const d of want) { const o = day_(d), was = have(d);
      // Garmin goes on changing the resting heart rate all day. The one of the morning stays, so the morning's colour does not change in the evening.
      if (was && was.sleep_hours && num_(was.rhr_bpm) && (d < t || Number(fmt_(new Date(), 'HH')) >= 12)) o.rhr_bpm = was.rhr_bpm;
      if (Object.keys(o).length > 1 || d < t) save_(DAY_TAB, days, d, d, 'day', o); log.push(d); }
    const acts = once_(ACT_TAB), got = id => acts.find(x => x.id === String(id)), sign = a => [a.activityName, a.duration, a.distance, a.calories, a.averageHR, a.activityTrainingLoad].join('|');
    let L = list_(0, quick ? 4 : RECENT); const off = Number(prop_('BACK_FROM') || RECENT), oldest = shift_(t, -BACK_DAYS);
    if (!quick && off >= 0) { const M = list_(off, BACK_STEP); L = L.concat(M); put_('BACK_FROM', !M.length || String(M[M.length - 1].startTimeLocal).slice(0, 10) < oldest ? -1 : off + M.length); }
    for (const a of L) {
      if (String(a.startTimeLocal).slice(0, 10) < oldest || Date.now() - began > 240000) continue;
      const r = got(a.activityId), s = sign(a), again = r && r.o && r.o.nofile && (r.o.tries || 1) < 4; if (r && r.o && r.o.sign === s && !again) continue;
      const o = act_(a); o.sign = s; if (o.nofile) o.tries = ((r && r.o && r.o.tries) || 0) + 1; save_(ACT_TAB, acts, o.id, `${o.date} ${o.start}`, `${o.type} ${o.name || ''}`.trim(), o); log.push(`${o.date} ${o.name || o.type}`);
    }
    put_('BROKEN', JSON.stringify(broken_())); put_('LAST_OK', new Date().toISOString()); put_('LAST_ERROR', null); return log;
  } catch (e) { put_('LAST_ERROR', `${new Date().toISOString()} ${e.message}`); return e.message; } finally { lock.releaseLock(); }
}

// ---------- what the dashboard asks for ----------
// {action: 'feed', password, since, now}: the days and workouts that were read after "since", or all of them. now: read Garmin first.
// {action: 'read', password}: the coach's tabs as they are now, without the rows that can't be read.
// {action: 'phone', password, ...}: notifications, see phone_.
function doPost(e) {
  const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON), c = CacheService.getScriptCache(), bad = Number(c.get('wrong') || 0);
  let q = {}; try { q = JSON.parse(e.postData.contents); } catch (err) { return out({ ok: false, error: 'bad_request' }); }
  if (bad >= 20) return out({ ok: false, error: 'try_later' }); // twenty wrong passwords in ten minutes: closed for a while
  if (!prop_('PASSWORD') || q.password !== prop_('PASSWORD')) { c.put('wrong', String(bad + 1), 600); return out({ ok: false, error: 'unauthorized' }); }
  if (q.action === 'read') return out(read_());
  if (q.action === 'phone') return out(phone_(q));
  if (q.action !== 'feed') return out({ ok: false, error: 'unknown_action' });
  // now: ask Garmin first, at most once a minute. If a round is running already, or Garmin does not answer, what is here is sent.
  if (q.now && !c.get('asked')) { c.put('asked', '1', 60); round_(true); told_(true); }
  // Three minutes of overlap, so a row that is being written at this moment is not missed. Sending one twice does no harm.
  const last = Date.parse(q.since || ''), since = isNaN(last) ? '' : new Date(last - 180000).toISOString(), pick = n => rows_(n).filter(r => r.o && r.at > since).map(r => { const o = { ...r.o }; delete o.sign; delete o.tries; delete o.why; return o; });
  const err = prop_('LAST_ERROR'); return out({ ok: true, at: new Date().toISOString(), from: prop_('FROM'), last: prop_('LAST_OK'), ...(err ? { problem: err.slice(25) } : {}), days: pick(DAY_TAB), acts: pick(ACT_TAB), broken: JSON.parse(prop_('BROKEN') || '[]'), pings: kept_('TOLD', {}).pings || [] });
}
const doGet = () => ContentService.createTextOutput('This address serves the training dashboard.');

// The coach's tabs, cell by cell. A cell that is cut off or not valid is left out and named with its row: otherwise the dashboard would silently miss it, or not open at all.
function tabs_() {
  const ss = sheet_(), bad = [], got = { meta: null, sessions: [], daily: [] };
  const m = ss.getSheetByName('meta'), cells = m && m.getLastRow() ? m.getDataRange().getValues().flat().map(String).filter(Boolean) : [], txt = cells.slice(Math.max(0, cells.findIndex(c => c.trim().startsWith('{')))).join(''); // one cell, or cut into several
  try { got.meta = JSON.parse(txt); } catch (e) { bad.push({ tab: 'meta', row: 1, why: txt ? txt.length >= 50000 ? 'cut off at 50,000 characters' : 'not valid JSON' : 'empty' }); }
  for (const n of ['sessions', 'daily']) {
    const s = ss.getSheetByName(n), V = s && s.getLastRow() > 1 ? s.getDataRange().getValues() : [], j = V.length ? V[0].findIndex(h => String(h).trim().toLowerCase() === 'json') : -1; if (j < 0) continue;
    for (let i = 1; i < V.length; i++) {
      const c = String(V[i][j]).trim(); if (!c) { if (V[i].some(x => x !== '')) bad.push({ tab: n, row: i + 1, why: 'empty' }); continue; }
      try { got[n].push(JSON.parse(c)); } catch (e) { bad.push({ tab: n, row: i + 1, why: 'not valid JSON' }); }
    }
  }
  return { got, bad: bad.slice(0, 20) };
}
const broken_ = () => tabs_().bad;
function read_() {
  const { got, bad } = tabs_(); put_('BROKEN', JSON.stringify(bad)); if (!got.meta) return { ok: false, error: 'meta_broken', broken: bad };
  return { ok: true, data: { ...got.meta, sessions: got.sessions, daily: got.daily }, updates: [], broken: bad };
}

// ---------- notifications ----------
// Four kinds: morning (the night came in), done (a workout came in), evening (21:00, what is open and what tomorrow brings) and data (the watch or Garmin went quiet, or a cell in the Sheet is broken).
// What is sent to the phone is empty. The phone then reads from here what happened ("pings") and writes the words by itself, so nothing about you passes through Apple or Google.
const KINDS = ['morning', 'done', 'evening', 'data'], PUSH_TO = /^https:\/\/([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)\//;
const REAL = /run|cycl|bik|ride|swim|strength|climb|boulder|hik|mountain|yoga|pilates|mobility/, NOT_REAL = /^(multi_sport|e_bike|transition)/; // the workouts the dashboard shows
const kept_ = (k, or) => { try { return JSON.parse(prop_(k)) || or; } catch (e) { return or; } }, phones_ = () => kept_('PHONES', []);

// {}: the key a phone signs up with. on, kinds, site: this phone wants these kinds. off: no more. test: send it one now.
function phone_(q) {
  const had = phones_();
  if (q.on) {
    if (typeof q.on !== 'string' || q.on.length > 1000 || !PUSH_TO.test(q.on)) return { ok: false, error: 'address' };
    if (/^https:\/\/[\w./-]{4,200}$/.test(q.site || '')) put_('PUSH_SITE', q.site);
    put_('PHONES', JSON.stringify([{ to: q.on, kinds: KINDS.filter(k => [].concat(q.kinds || []).indexOf(k) >= 0) }].concat(had.filter(p => p.to !== q.on)).slice(0, 4)));
    if (!had.length) told_(true); return { ok: true }; // what is here already is no news
  }
  if (q.off) { put_('PHONES', JSON.stringify(had.filter(p => p.to !== q.off))); return { ok: true }; }
  if (q.test) return push_(had.filter(p => p.to === q.test)) ? { ok: true } : { ok: false, error: 'not_sent' };
  return { ok: true, key: signer_().pub };
}
// After each round. quiet: you are looking at the dashboard at this moment, so what came in is only noted. It must never stop the reading.
function told_(quiet) { try { if (phones_().length) tell_(quiet); } catch (e) { put_('PUSH_LAST', `${new Date().toISOString()} problem: ${e.message}`); } }
function tell_(quiet) {
  const lock = LockService.getScriptLock(), send = []; if (!lock.tryLock(5000)) return;
  try {
    const t = today_(), hm = fmt_(new Date(), 'HH:mm'), T = kept_('TOLD', {}), row = rows_(DAY_TAB).find(r => r.id === t), d = (row && row.o) || {}, by = (a, b) => hm >= a && hm < b;
    const say = (kind, id) => { if (!quiet) send.push({ kind, id, at: Date.now() + send.length }); };
    if (T.day !== t) Object.assign(T, { day: t, morning: false, half: false, sync: false, evening: false, garmin: false });
    // The night can come in two parts. Without its HRV it waits for one more round.
    if (!T.morning && d.sleep_hours) { if (d.hrv_overnight_ms || T.half) { T.morning = true; if (by('04:00', '13:00')) say('morning'); } else if (!quiet) T.half = true; }
    const acts = rows_(ACT_TAB).filter(r => r.o && r.o.date >= shift_(t, -1)), known = T.acts || [];
    if (by('05:00', '23:45')) for (const r of acts) if (known.indexOf(r.id) < 0 && r.o.sec >= 600 && REAL.test(r.o.type) && !NOT_REAL.test(r.o.type)) say('done', r.id);
    T.acts = acts.map(r => r.id);
    if (!quiet) {
      const ago = Date.now() - (Date.parse(prop_('LAST_OK') || '') || 0), cells = prop_('BROKEN') || '[]';
      if (!T.sync && !d.sleep_hours && by('10:30', '13:00') && ago < 36e5 && String(d.sync_local || '') < `${t} 05:00`) { T.sync = true; say('data', 'sync'); }
      if (!T.garmin && by('08:00', '22:00') && ago > 6 * 36e5) { T.garmin = true; say('data', 'garmin'); }
      // A cell can be broken for a moment, while it is being written. Only one that is still broken a round later counts.
      if (cells !== T.cells) { T.cells = cells; T.cell = false; } else if (cells !== '[]' && !T.cell && by('08:00', '22:00')) { T.cell = true; say('data', 'sheet'); }
      if (!T.evening && hm >= '21:00') { T.evening = true; if (by('21:00', '22:45') && evening_(t)) say('evening'); }
    }
    T.pings = (T.pings || []).concat(send).slice(-8); put_('TOLD', JSON.stringify(T)); SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  // One wake-up for everything that is new: the phone reads the list and shows each of them.
  if (send.length) push_(phones_().filter(p => send.some(x => p.kinds.indexOf(x.kind) >= 0)), send[send.length - 1].kind);
}
// Is there anything to say tonight? A session of today that is still open, one tomorrow, the end of the week, or a plan that ends here.
function evening_(t) { const L = tabs_().got.sessions.filter(Boolean), open = d => L.some(s => s.date === d && (s.status || 'planned') === 'planned'); return open(t) || open(shift_(t, 1)) || new Date(`${t}T12:00:00Z`).getUTCDay() === 6 || !L.some(s => s.date > t); }

// An empty push, signed with a key of our own (VAPID, RFC 8292). The key is made once and stays in Script Properties.
function push_(list, kind) {
  if (!list.length) return 0;
  const key = signer_(), codes = UrlFetchApp.fetchAll(list.map(p => ({ url: p.to, method: 'post', payload: '', muteHttpExceptions: true, followRedirects: false, headers: { Authorization: `vapid t=${pass_(p.to.match(/^https:\/\/[^/]+/)[0], key)}, k=${key.pub}`, TTL: kind === 'evening' ? '10800' : '21600', Urgency: 'high' } }))).map(r => r.getResponseCode());
  const gone = list.filter((p, i) => codes[i] === 404 || codes[i] === 410).map(p => p.to); if (gone.length) put_('PHONES', JSON.stringify(phones_().filter(p => gone.indexOf(p.to) < 0))); // the phone took its address back
  put_('PUSH_LAST', `${new Date().toISOString()} ${kind || 'test'} ${codes.join(' ')}`); return codes.filter(c => c >= 200 && c < 300).length;
}
const web_ = x => (typeof x === 'string' ? Utilities.base64EncodeWebSafe(x, Utilities.Charset.UTF_8) : Utilities.base64EncodeWebSafe(x)).replace(/=+$/, '');
const sha_ = s => Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8);
function signer_() {
  if (!prop_('PUSH_KEY')) { const d = EC.random(), Q = EC.mul(d, EC.G); put_('PUSH_PUB', web_([4].concat(EC.bytes(Q[0]), EC.bytes(Q[1])))); put_('PUSH_KEY', EC.hex(d)); }
  return { d: prop_('PUSH_KEY'), pub: prop_('PUSH_PUB') };
}
function pass_(to, key) {
  const said = `${web_(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))}.${web_(JSON.stringify({ aud: to, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: prop_('PUSH_SITE') || 'https://example.com/' }))}`;
  return `${said}.${web_(EC.sign(sha_(said), EC.big(key.d)))}`;
}
// ECDSA on the P-256 curve. Apps Script has no signature of this kind of its own.
const EC = (() => {
  const B = BigInt, Z = B(0), O = B(1), T2 = B(2), T3 = B(3), p = B('0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff'), n = B('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551');
  const G = [B('0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'), B('0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5')], mod = (a, m) => { const r = a % m; return r < Z ? r + m : r; };
  const inv = (a, m) => { let r0 = mod(a, m), r1 = m, s0 = O, s1 = Z; while (r1 !== Z) { const q = r0 / r1; [r0, r1, s0, s1] = [r1, r0 - q * r1, s1, s0 - q * s1]; } return mod(s0, m); };
  const on = (P, l, x2) => { const x = mod(l * l - P[0] - x2, p); return [x, mod(l * (P[0] - x) - P[1], p)]; }, dbl = P => !P || P[1] === Z ? null : on(P, mod((T3 * P[0] * P[0] - T3) * inv(T2 * P[1], p), p), P[0]);
  const add = (P, Q) => !P ? Q : !Q ? P : P[0] === Q[0] ? (mod(P[1] + Q[1], p) === Z ? null : dbl(P)) : on(P, mod((Q[1] - P[1]) * inv(mod(Q[0] - P[0], p), p), p), Q[0]);
  const mul = (k, P) => { let R = null, A = P; while (k > Z) { if (k & O) R = add(R, A); A = dbl(A); k = k >> O; } return R; };
  const hex = x => x.toString(16).padStart(64, '0'), big = h => B(`0x${h}`), from = a => big(a.map(b => ((b & 255) + 256).toString(16).slice(1)).join('')), bytes = x => hex(x).match(/../g).map(h => { const v = parseInt(h, 16); return v > 127 ? v - 256 : v; });
  const random = () => { for (;;) { const k = from(sha_([Utilities.getUuid(), Utilities.getUuid(), Utilities.getUuid(), Date.now(), Math.random()].join('|'))); if (k > Z && k < n) return k; } }; // the random part comes from Java's secure random, inside getUuid
  const sign = (hash, d) => { for (;;) { const k = random(), r = mod(mul(k, G)[0], n), s = mod(inv(k, n) * (from(hash) + r * d), n); if (r !== Z && s !== Z) return bytes(r).concat(bytes(s)); } };
  return { G, mul, sign, random, hex, big, bytes };
})();

// ---------- the nightly copy ----------
// Seven sets in a second file, one for each day of the week, so a bad edit can be undone for a whole week.
function backup() {
  const src = sheet_(); let id = prop_('BACKUP_ID'), dst; try { dst = id && SpreadsheetApp.openById(id); } catch (e) {} if (!dst) { dst = SpreadsheetApp.create('Training dashboard, nightly copies'); put_('BACKUP_ID', dst.getId()); }
  const d = fmt_(new Date(), 'EEE');
  for (const n of COACH_TABS) { const t = src.getSheetByName(n); if (!t) continue; const old = dst.getSheetByName(`${n} ${d}`), c = t.copyTo(dst); if (old) dst.deleteSheet(old); c.setName(`${n} ${d}`); }
  put_('LAST_BACKUP', new Date().toISOString()); return dst.getUrl();
}
