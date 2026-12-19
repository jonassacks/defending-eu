/**
 * defending.eu: guest list tools. Bound to the Google Sheet (Extensions > Apps Script).
 * Tab "Guests". Columns (row 1 = headers):
 *  A email | B name | C-F invite_defence/reception/dinner/drinks | G code | H link
 *  I status | J-M rsvp_* | N dietary | O updated_at | P invited_at
 * No open/click tracking: plain links only.
 */
var SITE = 'https://defending.eu';
var SHEET = 'Guests';
var TEMPLATE_SHEET = 'Template';        // optional tab: A1 = subject, A2 = HTML body with {{name}} and {{link}}
var REMINDER_AFTER_DAYS = 7;
var PAUSE_MS = 1500;                    // pause between sends
var DAILY_LIMIT = 90;                   // stay under Gmail's limit (100 for consumer, 1500 for Workspace); raise for Workspace
var CODE_LENGTH = 16;
var ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'; // no look-alikes (0 O 1 l I)
var COL = { email: 1, name: 2, code: 7, link: 8, status: 9, invitedAt: 16 };

var DEFAULT_SUBJECT = 'You are invited: PhD defence of Karsten Meijer, 1 March 2027';
var DEFAULT_BODY =
  '<p>Dear {{name}},</p>' +
  '<p>Karsten Meijer will publicly defend his doctoral thesis, <em>Defending European Democracies</em>, ' +
  'on <b>Monday 1 March 2027</b> at the Agnietenkapel in Amsterdam, and we would love to celebrate with you.</p>' +
  '<p>Please let us know which parts of the day you will join, using your personal link:</p>' +
  '<p><a href="{{link}}">{{link}}</a></p>' +
  '<p>The link is just for you, so please do not forward it. You can open it again to change your answer.</p>' +
  '<p>Warm regards,<br>Jonas Sacks and Daniel Merkus<br>Paranymphs</p>';
var REMINDER_SUBJECT = 'Reminder: PhD defence of Karsten Meijer, 1 March 2027';
var REMINDER_INTRO = '<p><i>A friendly reminder: we have not received your RSVP yet.</i></p>';

function onOpen() {
  SpreadsheetApp.getUi().createMenu('defending.eu')
    .addItem('Generate missing codes', 'generateMissingCodes')
    .addSeparator()
    .addItem('Test send (selected row, to me only)', 'testSend')
    .addItem('Send invitations', 'sendInvitations')
    .addItem('Send reminders', 'sendReminders')
    .addItem('Resend one link (selected row)', 'resendOne')
    .addToUi();
}

function sheet_() { return SpreadsheetApp.getActive().getSheetByName(SHEET); }

/* 1. Codes: written once as fixed values, never recalculated. Idempotent. */
function generateMissingCodes() {
  var sh = sheet_(), last = sh.getLastRow();
  if (last < 2) return;
  var codes = sh.getRange(2, COL.code, last - 1, 1).getValues();
  var emails = sh.getRange(2, COL.email, last - 1, 1).getValues();
  var existing = {}; codes.forEach(function (r) { if (r[0]) existing[String(r[0])] = true; });
  var made = 0;
  for (var i = 0; i < codes.length; i++) {
    if (codes[i][0] || !emails[i][0]) continue;
    var c; do { c = randomCode_(); } while (existing[c]);
    existing[c] = true; codes[i][0] = c; made++;
  }
  sh.getRange(2, COL.code, codes.length, 1).setValues(codes);   // plain values, not formulas
  // Link column H: formula referencing the code cell, filled only where missing.
  var links = sh.getRange(2, COL.link, codes.length, 1);
  var f = links.getFormulas();
  for (var j = 0; j < f.length; j++) if (!f[j][0] && codes[j][0]) f[j][0] = '="' + SITE + '/rsvp/"&G' + (j + 2);
  links.setFormulas(f);
  SpreadsheetApp.getActive().toast(made + ' new code(s) generated.', 'defending.eu');
}

function randomCode_() {
  // Utilities.getUuid() is backed by a cryptographically strong generator; use its bytes.
  var hex = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');   // 64 hex chars = 32 random bytes
  var out = '', n = ALPHABET.length, limit = 256 - (256 % n);
  for (var i = 0; i < hex.length && out.length < CODE_LENGTH; i += 2) {
    var b = parseInt(hex.substr(i, 2), 16);
    if (b < limit) out += ALPHABET.charAt(b % n);           // rejection sampling: no modulo bias
  }
  return out.length === CODE_LENGTH ? out : randomCode_();
}

/* Templates */
function template_(reminder) {
  var t = SpreadsheetApp.getActive().getSheetByName(TEMPLATE_SHEET);
  var subject = DEFAULT_SUBJECT, body = DEFAULT_BODY;
  if (t) { subject = t.getRange('A1').getValue() || subject; body = t.getRange('A2').getValue() || body; }
  if (reminder) { subject = REMINDER_SUBJECT; body = REMINDER_INTRO + body; }
  return { subject: subject, body: body };
}
function fill_(s, name, link) {
  return s.replace(/\{\{name\}\}/g, escapeHtml_(name)).replace(/\{\{link\}\}/g, link);
}
function escapeHtml_(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function plain_(html) { return html.replace(/<br\s*\/?>/g, '\n').replace(/<\/p>/g, '\n\n').replace(/<[^>]+>/g, ''); }

function send_(to, name, code, reminder) {
  var t = template_(reminder), link = SITE + '/rsvp/' + code;
  var html = fill_(t.body, name, link);
  GmailApp.sendEmail(to, t.subject, plain_(html), { htmlBody: html, name: 'Jonas & Daniel (paranymphs)', replyTo: Session.getActiveUser().getEmail() });
}

/* Bulk sending with quota awareness and pauses. */
function bulk_(reminder) {
  var sh = sheet_(), last = sh.getLastRow();
  if (last < 2) return;
  var data = sh.getRange(2, 1, last - 1, COL.invitedAt).getValues();
  var left = MailApp.getRemainingDailyQuota(), cap = Math.min(DAILY_LIMIT, left), sent = 0, now = Date.now();
  var due = REMINDER_AFTER_DAYS * 86400000;
  for (var i = 0; i < data.length; i++) {
    var r = data[i], email = r[COL.email - 1], code = r[COL.code - 1], status = r[COL.status - 1], inv = r[COL.invitedAt - 1];
    if (!email || !code) continue;
    if (reminder ? (status || !inv || now - new Date(inv).getTime() < due) : inv) continue;
    if (sent >= cap) { SpreadsheetApp.getUi().alert('Stopped after ' + sent + ' emails to stay within the daily quota. Run again tomorrow for the rest.'); return; }
    try {
      send_(email, r[COL.name - 1] || 'guest', code, reminder);
      sh.getRange(i + 2, COL.invitedAt).setValue(new Date());   // reminders refresh the timestamp
      sent++; SpreadsheetApp.flush(); Utilities.sleep(PAUSE_MS);
    } catch (e) { SpreadsheetApp.getUi().alert('Failed for ' + email + ': ' + e.message + '\nSent so far: ' + sent); return; }
  }
  SpreadsheetApp.getActive().toast(sent + ' email(s) sent.', 'defending.eu');
}
function sendInvitations() {
  var ui = SpreadsheetApp.getUi();
  if (ui.alert('Send invitations to all guests with a code and no invitation yet?', ui.ButtonSet.YES_NO) === ui.Button.YES) bulk_(false);
}
function sendReminders() {
  var ui = SpreadsheetApp.getUi();
  if (ui.alert('Send reminders to guests who have not answered after ' + REMINDER_AFTER_DAYS + ' days?', ui.ButtonSet.YES_NO) === ui.Button.YES) bulk_(true);
}

/* Selected-row helpers */
function selectedRow_() {
  var sh = sheet_(), row = SpreadsheetApp.getActiveRange().getRow();
  if (SpreadsheetApp.getActiveSheet().getName() !== SHEET || row < 2) { SpreadsheetApp.getUi().alert('Select a guest row in the "' + SHEET + '" tab first.'); return null; }
  var v = sh.getRange(row, 1, 1, COL.invitedAt).getValues()[0];
  if (!v[COL.code - 1]) { SpreadsheetApp.getUi().alert('This row has no code yet. Run "Generate missing codes" first.'); return null; }
  return { row: row, email: v[COL.email - 1], name: v[COL.name - 1] || 'guest', code: v[COL.code - 1] };
}
function resendOne() {
  var r = selectedRow_(); if (!r) return;
  send_(r.email, r.name, r.code, false);
  sheet_().getRange(r.row, COL.invitedAt).setValue(new Date());
  SpreadsheetApp.getActive().toast('Link resent to ' + r.email, 'defending.eu');
}
function testSend() {
  var r = selectedRow_(); if (!r) return;
  var me = Session.getActiveUser().getEmail();
  send_(me, r.name, r.code, false);                         // does not touch invited_at
  SpreadsheetApp.getActive().toast('Test sent to ' + me, 'defending.eu');
}
