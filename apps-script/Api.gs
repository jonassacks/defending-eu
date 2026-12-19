/**
 * defending.eu: RSVP web app. Lives in the same Apps Script project as Code.gs (bound to the Sheet).
 *
 * Deploy: Deploy > New deployment > type "Web app" > Execute as: Me > Who has access: Anyone.
 * Copy the /exec URL into site.config.json ("appsScriptUrl") in the repo.
 * After changing this file you must create a NEW VERSION of the deployment (Deploy > Manage deployments > Edit).
 *
 * GET  ?code=XXXXXXXXXXXXXXXX              -> { ok, name, invite, status, rsvp, dietary, closed }
 * POST body (text/plain JSON) { code, action: 'accept'|'decline', parts: {defence:true,...}, dietary } -> same shape
 * Unknown or malformed codes always return { ok:false } (no hint whether a code exists).
 */
var RSVP_DEADLINE = '';   // e.g. '2027-02-15T23:59:00+01:00'. Empty = no deadline (current setting). To add one later, also set rsvpDeadlineLabel in site.config.json.
var PART_IDS = ['defence', 'reception', 'dinner', 'drinks'];
var CODE_RE = /^[A-Za-z0-9]{16}$/;
var API_COL = { name: 2, invite: 3, code: 7, status: 9 };   // invite = first of C..F; status..updated_at = I..O

function doGet(e) {
  return json_(getGuest_(e && e.parameter && e.parameter.code));
}

function doPost(e) {
  var body;
  try { body = JSON.parse(e.postData.contents); } catch (x) { return json_({ ok: false, error: 'bad_request' }); }
  return json_(saveGuest_(body || {}));
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function isClosed_() {
  if (!RSVP_DEADLINE) return false;
  var d = new Date(RSVP_DEADLINE);
  return !isNaN(d.getTime()) && new Date() > d;
}

/** Row number (>=2) of the guest with this exact code, or 0. Matches on code only, never on email. */
function findRow_(sh, code) {
  if (!CODE_RE.test(String(code || ''))) return 0;
  var last = sh.getLastRow();
  if (last < 2) return 0;
  var codes = sh.getRange(2, API_COL.code, last - 1, 1).getValues();
  for (var i = 0; i < codes.length; i++) if (String(codes[i][0]) === code) return i + 2;
  return 0;
}

function yes_(v) { return String(v == null ? '' : v).trim().toLowerCase() === 'yes'; }

function readGuest_(sh, row) {
  var v = sh.getRange(row, 1, 1, 16).getValues()[0];
  var invite = {}, rsvp = {};
  PART_IDS.forEach(function (id, i) { invite[id] = yes_(v[2 + i]); rsvp[id] = yes_(v[9 + i]); });
  return { ok: true, name: String(v[1] || '').trim(), invite: invite, status: String(v[8] || ''), rsvp: rsvp, dietary: String(v[13] || ''), closed: isClosed_() };
}

function getGuest_(code) {
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEET);
  var row = findRow_(sh, code);
  return row ? readGuest_(sh, row) : { ok: false };
}

/** Pure validation: only parts the guest is invited to can be "yes". Never trust the client. */
function buildAnswer_(invite, input) {
  var accept = input.action !== 'decline', parts = input.parts || {}, rsvp = {}, any = false;
  PART_IDS.forEach(function (id) {
    rsvp[id] = accept && invite[id] === true && parts[id] === true;
    if (rsvp[id]) any = true;
  });
  var dietary = '';
  if (rsvp.dinner) dietary = String(input.dietary == null ? '' : input.dietary).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, 500);
  return { status: any ? 'attending' : 'declined', rsvp: rsvp, dietary: dietary };
}

function saveGuest_(input) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return { ok: false, error: 'busy' };
  try {
    if (isClosed_()) return { ok: false, error: 'closed' };
    var sh = SpreadsheetApp.getActive().getSheetByName(SHEET);
    var row = findRow_(sh, input.code);
    if (!row) return { ok: false };
    var g = readGuest_(sh, row), a = buildAnswer_(g.invite, input);
    var range = sh.getRange(row, API_COL.status, 1, 7);                 // I..O
    range.setNumberFormat('@');                                          // store as plain text: nothing is evaluated as a formula or date
    range.setValues([[a.status, a.rsvp.defence ? 'yes' : 'no', a.rsvp.reception ? 'yes' : 'no', a.rsvp.dinner ? 'yes' : 'no', a.rsvp.drinks ? 'yes' : 'no', a.dietary, new Date().toISOString()]]);
    SpreadsheetApp.flush();
    return readGuest_(sh, row);
  } finally { lock.releaseLock(); }
}
