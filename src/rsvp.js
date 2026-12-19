// RSVP client. Runs only on 404.html, which GitHub Pages serves for /rsvp/<code>.
// Talks to the Apps Script web app bound to the Google Sheet. No cookies, no storage.
(function () {
  var app = document.getElementById('app');
  if (!app) return;
  var BASE = app.dataset.base || '', API = app.dataset.api, LABEL = app.dataset.deadline, JONAS = app.dataset.jonas, DANIEL = app.dataset.daniel;
  var PARTS = JSON.parse(app.dataset.parts);
  var tpl = function (id) { return document.getElementById(id).innerHTML; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var shield = function (c, w, h, sw) { return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 100 120" aria-hidden="true" style="color:' + c + ';flex-shrink:0"><path d="M50 4 L92 15 L92 55 C92 85 73 105 50 116 C27 105 8 85 8 55 L8 15 Z" fill="none" stroke="currentColor" stroke-width="' + sw + '" stroke-linejoin="round"/></svg>'; };

  var path = location.pathname.indexOf(BASE + '/') === 0 ? location.pathname.slice(BASE.length) : location.pathname;
  var m = path.match(/^\/rsvp\/([A-Za-z0-9]{16})\/?$/);
  var code = m && m[1];
  var state = null, view = 'form';

  function show(html, focusSel) {
    app.innerHTML = tpl('tpl-header') + html;
    var f = focusSel && app.querySelector(focusSel);
    if (f) { f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: false }); }
  }

  function notFound() { document.title = 'Page not found · PhD defence Karsten Meijer'; app.innerHTML = tpl('tpl-notfound'); }
  function unknown() { document.title = 'RSVP · PhD defence Karsten Meijer'; show(tpl('tpl-unknown')); }
  function failure(msg, retry) {
    show('<section class="panel"><p class="notice" role="alert">' + esc(msg) + '</p><div class="actions"><button class="btn" type="button" id="retry">Try again</button></div><p class="small muted">Still stuck? Email <a href="mailto:' + esc(JONAS) + '">Jonas</a> or <a href="mailto:' + esc(DANIEL) + '">Daniel</a>.</p></section>');
    document.getElementById('retry').onclick = retry;
  }

  function chosen() { return PARTS.filter(function (p) { return state.invite[p.id] && state.rsvp[p.id]; }); }

  function renderDone() {
    var c = chosen(), declined = state.status === 'declined' || !c.length;
    show('<section class="panel thanks" aria-labelledby="done-title"><div>' + tpl('tpl-shield') + '</div>' +
      '<h2 id="done-title">' + (declined ? 'Sorry to miss you' : 'Thank you, see you there') + '</h2>' +
      '<p class="lead">' + (declined ? 'We’ve noted that you can’t make it. Karsten will be sorry to miss you.' : 'We’ve saved your RSVP. You can open your personal link again to change it. You’ll join:') + '</p>' +
      (declined ? '' : '<ul class="chosen">' + c.map(function (p) { return '<li><span style="color:var(--cream)">' + esc(p.title) + '</span><span>' + esc(p.short) + '</span></li>'; }).join('') + '</ul>') +
      (state.closed ? '' : '<p class="small">Plans changed? You can open your personal link again to update your answer' + (LABEL ? ' until ' + esc(LABEL) : '') + '.</p>') +
      '<div class="actions">' + (state.closed ? '' : '<button class="btn" type="button" id="edit">Change my answer</button>') + '<a class="btn light-ghost" href="' + BASE + '/programme">See the programme</a></div></section>', '#done-title');
    var e = document.getElementById('edit'); if (e) e.onclick = function () { view = 'form'; render(); };
  }

  function renderForm(error) {
    var s = state, closed = s.closed, first = !s.status;
    var rows = PARTS.map(function (p) {
      var off = !s.invite[p.id], on = !off && !first && s.rsvp[p.id];
      return '<label class="part' + (off ? ' off' : '') + '"><input type="checkbox" name="' + p.id + '"' + (on ? ' checked' : '') + (off || closed ? ' disabled' : '') + '>' +
        '<span class="part-body"><span class="part-head"><span class="part-title">' + esc(p.title) + '</span><span class="part-time">' + esc(p.time) + '</span></span><span class="part-where">' + esc(p.where) + '</span>' +
        (off ? '<span class="part-off">Not part of your invitation</span>' : '') + '</span></label>';
    }).join('');
    show('<section class="panel" aria-labelledby="form-title">' +
      '<div class="banner">' + shield('#f3e9d0', 24, 29, 7) + '<span class="b-text"><span class="b-eyebrow">Your personal invitation</span><span class="b-line">This link is just for you. Please don’t forward it.</span></span></div>' +
      '<div class="welcome"><h2 id="form-title">Welcome, ' + esc(s.name || 'guest') + '</h2><p>' + (closed ? 'The RSVP deadline has passed, so your answer can no longer be changed here.' : 'Tick every part of the day you’ll be there for. Parts shown in grey aren’t included in your invitation. You can come back and change your answer' + (LABEL ? ' until ' + esc(LABEL) : ' at any time') + '.') + '</p></div>' +
      (closed ? '<p class="notice">To change your answer, please email <a href="mailto:' + esc(JONAS) + '">Jonas</a> or <a href="mailto:' + esc(DANIEL) + '">Daniel</a>.</p>' : '') +
      (error ? '<p class="notice" role="alert">' + esc(error) + '</p>' : '') +
      '<form id="rsvp-form" novalidate><fieldset class="parts"><legend>Which parts of the day will you join?</legend>' + rows + '</fieldset>' +
      (s.invite.dinner ? '<div class="field" id="diet-field" style="margin-top:24px"><label for="rsvp-diet">Dietary wishes for dinner</label><textarea id="rsvp-diet" rows="2" maxlength="500" placeholder="Vegetarian, allergies, …"' + (closed ? ' disabled' : '') + '>' + esc(s.dietary) + '</textarea><span class="hint">Optional. Only used if you tick Dinner.</span></div>' : '') +
      (closed ? '' : '<div class="actions" style="margin-top:32px"><button class="btn" type="submit" id="accept">Send my RSVP</button><button class="btn ghost" type="button" id="decline">I can’t make it</button></div>') +
      '</form></section>', error ? '[role=alert]' : null);

    var form = document.getElementById('rsvp-form'), diet = document.getElementById('diet-field'), dinner = form.elements.dinner;
    if (diet && dinner) { var u = function () { diet.style.display = dinner.checked ? '' : 'none'; }; dinner.addEventListener('change', u); u(); }
    if (closed) return;
    form.addEventListener('submit', function (e) { e.preventDefault(); submit('accept'); });
    document.getElementById('decline').onclick = function () { submit('decline'); };
  }

  function submit(action) {
    var form = document.getElementById('rsvp-form'), parts = {};
    PARTS.forEach(function (p) { var el = form.elements[p.id]; parts[p.id] = !!(el && el.checked && !el.disabled); });
    var d = document.getElementById('rsvp-diet');
    var body = JSON.stringify({ code: code, action: action, parts: parts, dietary: d ? d.value : '' });
    form.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
    // text/plain keeps this a "simple" CORS request (Apps Script web apps do not answer preflights).
    fetch(API, { method: 'POST', body: body, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, referrerPolicy: 'no-referrer', credentials: 'omit' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j.ok) { if (j.error === 'closed') { state.closed = true; render(); return; } throw new Error(j.error || 'save_failed'); }
        state = j; view = 'done'; render();
      })
      .catch(function () { renderForm('Sorry, we couldn’t save your answer. Please try again in a moment.'); });
  }

  function render() { if (view === 'done' && state.status) renderDone(); else renderForm(); }

  function load() {
    app.innerHTML = '<p class="lead muted" role="status">Loading…</p>';
    fetch(API + '?code=' + encodeURIComponent(code), { referrerPolicy: 'no-referrer', credentials: 'omit', cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j.ok) return unknown();
        state = j; view = j.status ? 'done' : 'form';
        document.title = 'RSVP · PhD defence Karsten Meijer'; render();
      })
      .catch(function () { failure('We couldn’t reach the RSVP system.', load); });
  }

  if (!/^\/rsvp\//.test(path)) return notFound();
  if (!code) return unknown();
  load();
})();
