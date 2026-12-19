// Server-rendered HTML. No client-side JS is required for anything.
import { config, PARTS } from './config.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Emblem: shield around the arched window of the cover, with sky, trees and the two cones (Magritte).
const SHIELD_PATH = 'M50 4 L92 15 L92 55 C92 85 73 105 50 116 C27 105 8 85 8 55 L8 15 Z';
const WINDOW = 'M29 84 V46 A21 21 0 0 1 71 46 V84 Z';
let shieldN = 0;
export function shield(size, { floating = false, label = true } = {}) {
  const id = `sh${++shieldN}`;
  const w = Math.round((size * 100) / 120);
  const sw = size < 48 ? 5 : 2.5;
  const shadow = floating
    ? `<span class="shield-shadow" aria-hidden="true" style="width:${Math.round(w * 0.7)}px;height:${Math.max(4, Math.round(size * 0.06))}px;filter:blur(${Math.max(2, Math.round(size * 0.04))}px);margin-top:${Math.round(size * 0.18)}px"></span>`
    : '';
  return `<span class="shield-wrap${floating ? ' float' : ''}"><svg class="shield" viewBox="0 0 100 120" width="${w}" height="${size}" ${label ? 'role="img" aria-label="Shield with an arched window onto a sky, trees and two cones"' : 'aria-hidden="true"'}><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f93c7"/><stop offset="1" stop-color="#cfdcee"/></linearGradient><clipPath id="${id}c"><path d="${WINDOW}"/></clipPath></defs><path d="${SHIELD_PATH}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linejoin="round"/><g clip-path="url(#${id}c)"><rect x="29" y="20" width="42" height="64" fill="url(#${id})"/><rect x="29" y="74" width="42" height="10" fill="#255B4F"/><path d="M40 40 L47 68 V84 H33 V68 Z" fill="#46587c"/><path d="M60 47 L67 84 H53 Z" fill="#7d8eaf"/></g></svg>${shadow}</span>`;
}

const smallShield = (color, w, h, sw) => `<svg width="${w}" height="${h}" viewBox="0 0 100 120" aria-hidden="true" style="color:${color};flex-shrink:0"><path d="M50 4 L92 15 L92 55 C92 85 73 105 50 116 C27 105 8 85 8 55 L8 15 Z" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linejoin="round"/></svg>`;

/* Venues and map links (plain outbound links, new tab, no embeds) */
const enc = encodeURIComponent;
export const VENUES = {
  kapel: { name: 'Agnietenkapel', addr: 'Oudezijds Voorburgwal 229, Amsterdam' },
  schiller: { name: 'Café Schiller', addr: 'Rembrandtplein, Amsterdam' },
  zeppos: { name: 'Café Kapitein Zeppos', addr: 'Gebed Zonder End 5, Amsterdam' },
};
export function directions(v, cls = '') {
  const plus = (s) => enc(s).replace(/%20/g, '+');
  const g = `https://www.google.com/maps/search/?api=1&amp;query=${plus(`${v.name} ${v.addr.replace(',', '')}`)}`;
  const a = `https://maps.apple.com/?q=${enc(`${v.name}, ${v.addr}`)}`;
  const w = `https://waze.com/ul?q=${enc(`${v.name}, ${v.addr}`)}&amp;navigate=yes`;
  const l = (href, t) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${t}<span class="sr-only"> (opens in a new tab)</span></a>`;
  return `<div class="dirs ${cls}" role="group" aria-label="Directions to ${esc(v.name)}"><span>Directions</span>${l(g, 'Google Maps')}${l(a, 'Apple Maps')}${l(w, 'Waze')}</div>`;
}

function nav(active) {
  const a = (k, href, t) => `<a href="${href}"${active === k ? ' aria-current="page"' : ''}>${t}</a>`;
  return `<header class="site-header"><nav class="nav" aria-label="Main">
<a class="brand" href="/">${shield(40, { label: false })}<span class="brand-name"><b>Karsten Meijer</b><span>PhD defence · 1 March 2027</span></span></a>
<div class="nav-links">${a('home', '/', 'Home')}${a('program', '/programme', 'Programme')}${a('book', '/book', 'The book')}<a class="btn" href="/rsvp"${active === 'rsvp' ? ' aria-current="page"' : ''}>RSVP</a></div>
</nav></header>`;
}

function footer() {
  return `<footer class="site-footer"><div class="footer-in">
<div class="footer-grid">
<div class="footer-col">${shield(72, { label: false })}<p class="big">Defending European Democracies</p><p class="tagline">PhD defence of Karsten Meijer<br>Monday 1 March 2027 · Agnietenkapel, Amsterdam</p></div>
<div class="footer-col"><h2>Questions? Ask the paranymphs</h2><p class="small">Jonas and Daniel stand beside Karsten during the defence and are your contacts for everything on the day.</p>
<div class="paras"><div class="para"><span>Jonas Sacks</span><a class="btn light" href="mailto:${esc(config.contactJonas)}">Email Jonas</a></div><div class="para"><span>Daniel Merkus</span><a class="btn light" href="mailto:${esc(config.contactDaniel)}">Email Daniel</a></div></div></div>
</div>
<div class="footer-bottom"><nav class="footer-nav" aria-label="Footer"><a href="/">Home</a><a href="/programme">Programme</a><a href="/book">The book</a><a href="/rsvp">RSVP</a></nav>
<span class="privacy"><b>No cookies, no tracking</b><span>This site doesn’t use cookies or analytics. Your RSVP is only used to organise the day and is deleted after the event. · defending.eu</span></span></div>
</div></footer>`;
}

// Prefix root-relative links with the site's base path ("" on defending.eu, "/defending-eu" on the github.io project URL).
const withBase = (html) => (config.basePath ? html.replace(/(href|src)="\/(?!\/)/g, `$1="${config.basePath}/`) : html);

export function layout({ title, active, body, noindex = false, desc = '', rsvpApp = false }) {
  return withBase(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${desc ? `<meta name="description" content="${esc(desc)}">` : ''}
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; script-src 'self'; connect-src ${rsvpApp ? "'self' https://script.google.com https://script.googleusercontent.com" : "'none'"}; form-action 'none'; base-uri 'none'">
${noindex ? '<meta name="robots" content="noindex, nofollow">' : ''}
<meta name="theme-color" content="#122240">
<link rel="icon" href="/img/shield.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/cormorant-garamond-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/styles.css">
<style>.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}</style>
</head><body>
<a class="skip" href="#main">Skip to content</a>
${nav(active)}
<main id="main">${body}</main>
${footer()}
</body></html>`);
}

/* ---------- pages ---------- */
export function homePage() {
  const cards = [
    ['01 · 13:00', 'Defence', 'The public defence before the doctorate committee, in the Agnietenkapel.', VENUES.kapel],
    ['02 · 14:00', 'Reception', 'A borrel right after the ceremony, in the Agnietenkapel, to congratulate the new doctor.', null],
    ['03 · 17:00', 'Dinner', 'Dinner together at Café Schiller, Rembrandtplein.', VENUES.schiller],
    ['04 · 19:00', 'Drinks &amp; party', 'The night continues at Café Kapitein Zeppos, Gebed Zonder End 5.', VENUES.zeppos],
  ].map(([n, t, p, v], i) => `<article class="card${i === 3 ? ' green on-green' : ''}"><span class="num">${n}</span><h3>${t}</h3><p>${p}</p>${v ? directions(v) : ''}</article>`).join('');
  const body = `
<section class="band-ink"><div class="hero wrap">
<div class="hero-copy">
<div style="padding-left:4px;align-self:flex-start">${shield(96, { floating: true })}</div>
<p class="eyebrow">Public PhD defence · University of Amsterdam</p>
<h1>Defending European Democracies</h1>
<p class="subtitle">Constitutional Principles for European Defence Powers</p>
<p class="lead">Karsten Meijer will publicly defend his doctoral thesis in the Agnietenkapel in Amsterdam. We would love to celebrate with you: at the defence, the reception, dinner and drinks afterwards.</p>
<div class="facts">
<div class="fact"><small>Date</small><strong>Monday 1 March 2027</strong></div>
<div class="fact"><small>Defence starts</small><strong>13:00 <span>(doors 12:30)</span></strong></div>
<div class="fact"><small>Place</small><a class="place" href="https://www.google.com/maps/search/?api=1&amp;query=Agnietenkapel+Oudezijds+Voorburgwal+229+Amsterdam" target="_blank" rel="noopener noreferrer">Agnietenkapel, Amsterdam<span class="sr-only"> (opens in a new tab)</span></a>${directions(VENUES.kapel)}</div>
</div>
<div class="btn-row"><a class="btn light big" href="/rsvp">RSVP</a><a class="btn light-ghost big" href="/programme">See the programme</a></div>
</div>
<div class="cover-panel"><a href="/book" aria-label="About the book"><img src="/img/book-cover.jpg" width="1054" height="1493" alt="Cover of Defending European Democracies by Karsten Meijer"></a></div>
</div></section>
<section class="wrap section" aria-labelledby="day-title">
<div class="section-head"><h2 id="day-title">The day at a glance</h2><a class="text-link" href="/programme">Full programme »</a></div>
<div class="cards">${cards}</div></section>
<section class="wrap" style="padding-top:32px;padding-bottom:96px"><div class="cta">
<div class="cta-left">${shield(84, { floating: true, label: false })}<div class="cta-text"><h2>Will you be there?</h2><p>Let us know which parts of the day you will join${config.rsvpDeadlineLabel ? ` before ${esc(config.rsvpDeadlineLabel)}` : ''}. Use the personal link in your invitation email.</p></div></div>
<a class="btn big" href="/rsvp">RSVP now</a></div></section>`;
  return layout({ title: 'Home · PhD defence Karsten Meijer', active: 'home', body, desc: 'Public PhD defence of Karsten Meijer, University of Amsterdam, Monday 1 March 2027.' });
}

export function programmePage() {
  const item = (time, note, h, p, v) => `<li><div class="t-time"><b>${time}</b><span>${note}</span></div><div class="t-body"><h2>${h}</h2><p>${p}</p>${v ? directions(v, 'lg') : ''}</div></li>`;
  const body = `<div class="main-col">
<div class="stack"><p class="eyebrow">Monday 1 March 2027 · Amsterdam</p><h1 class="page-title">Programme</h1><p class="lead muted">From the defence in the Agnietenkapel to a late night at Kapitein Zeppos. Join for as much of the day as you can.</p></div>
<ol class="timeline">
${item('12:30', 'Please be seated', 'Doors open', 'Agnietenkapel, Oudezijds Voorburgwal 229–231, Amsterdam. The ceremony starts exactly on time and the doors close once the committee enters, so please arrive early.', VENUES.kapel)}
${item('13:00', 'Public ceremony', 'The defence', 'Karsten defends <em>Defending European Democracies</em> before the doctorate committee. After “hora est” the committee withdraws to deliberate, then returns to confer the doctorate.')}
${item('14:00', 'Same location', 'Reception', 'A borrel to congratulate Dr. Meijer, in the Agnietenkapel itself. No need to move.')}
${item('17:00', 'Evening', 'Dinner', 'Dinner together at Café Schiller, Rembrandtplein, the art deco café a ten-minute walk from the Agnietenkapel. Let us know about dietary wishes in your RSVP.', VENUES.schiller)}
${item('19:00', 'Until late', 'Drinks &amp; party', 'Café Kapitein Zeppos, Gebed Zonder End 5, a short walk from Café Schiller.', VENUES.zeppos)}
</ol>
<section class="practical" aria-labelledby="practical-title"><h2 id="practical-title">Practical</h2>
<div class="tiles">
<div class="tile"><h3>Getting there</h3><p>The Agnietenkapel is in the city centre, a short walk from Amsterdam Centraal and metro Rokin. Parking nearby is scarce; public transport is easiest.</p></div>
<div class="tile"><h3>Dress code</h3><p>${esc(config.dressCode)}</p></div>
<div class="tile"><h3>Gifts</h3><p>${esc(config.giftInfo)}</p></div>
</div><div style="padding-top:16px"><a class="btn big" href="/rsvp">RSVP for the day</a></div></section>
</div>`;
  return layout({ title: 'Programme · PhD defence Karsten Meijer', active: 'program', body });
}

export function bookPage() {
  const approach = ['A normative framework for the democratic legitimacy of military force, drawn from political philosophy', 'How France, Germany and the Netherlands decide on troop deployment', 'Institutional models for a European defence structure', 'Possibilities and limits under European Union law', 'Possibilities and limits under Dutch, French and German constitutional law'];
  const toc = [['1 · Introduction', 1], ['2 · Assessing Democratic Legitimacy of Military Authority', 19], ['3 · National Decision-Making on Military Deployments', 31], ['4 · Models for a European Defence Structure', 59], ['5 · European Legal and Institutional Constraints', 81], ['6 · National Constitutional Constraints', 97], ['7 · Synthesis and Conclusions', 137]];
  const body = `<div class="main-col book-main">
<section class="book-top"><img src="/img/book-cover.jpg" width="1054" height="1493" alt="Cover of Defending European Democracies by Karsten Meijer">
<div class="copy"><p class="eyebrow">The thesis</p><h1>Defending European Democracies</h1><p class="subtitle">Constitutional Principles for European Defence Powers</p>
<p class="lead">Europe’s security environment has changed fundamentally. Russia’s full-scale war against Ukraine, the United States’ pivot to the Indo-Pacific and growing doubts about American security guarantees have revived a question that long seemed theoretical: should the European Union acquire autonomous military power, and if so, under what constitutional conditions?</p>
<p class="lead">PESCO, the European Defence Fund and the Rapid Deployment Capacity have turned defence into an increasingly common European endeavour, without a coherent constitutional debate to match. What forms of integration are constitutionally feasible, what is democratically legitimate, and where are the limits to transferring the use of force to the European level?</p>
<p class="muted" style="font-size:16px">Doctoral thesis, University of Amsterdam · 2027 · ${esc(config.publisher)}</p></div></section>
<section class="col-section" aria-labelledby="approach-title"><h2 id="approach-title">A five-part approach</h2><ol class="approach">${approach.map((t, i) => `<li><b aria-hidden="true">${i + 1}</b><span>${t}</span></li>`).join('')}</ol></section>
<section class="col-section contents" aria-labelledby="contents-title"><h2 id="contents-title">Contents</h2><ol>${toc.map(([t, p]) => `<li><span>${t}</span><span aria-label="page ${p}">${p}</span></li>`).join('')}</ol></section>
<section class="about" aria-labelledby="about-title"><div class="pic"><img src="/img/karsten-portrait.jpg" width="480" height="480" alt="Portrait of Karsten Meijer"></div>
<div class="txt"><p class="eyebrow">Constitutional lawyer · Amsterdam</p><h2 id="about-title">About Karsten</h2>
<p class="lead">Karsten Meijer is a constitutional lawyer specialising in the constitutional and democratic foundations of European security and defence. He studied constitutional law and philosophy at the University of Amsterdam and McGill University, and worked as a legal advisor at the Dutch Ministry of the Interior, the Dutch Ministry of Defence and the European External Action Service.</p>
<p class="lead dim">He teaches “Armed Forces and Constitutional Law” at the University of Amsterdam, guest-lectures at the Netherlands Defence Academy, and was a visiting fellow at the Centre for European Policy Studies in Brussels during his PhD.</p></div></section>
<section class="committee" aria-labelledby="committee-title"><h2 id="committee-title">Doctorate committee</h2><div class="committee-grid">
<div><h3>Supervisors</h3><p>Prof. dr. L.F.M. Besselink<br><span>University of Amsterdam</span></p><p>Dr. S.F. Blockmans<br><span>International Centre for Defence and Security, Estonia</span></p></div>
<div><h3>Other members</h3><p class="small">Prof. dr. L.H.J. Adams · Tilburg University<br>Prof. dr. T.W.B. Beukers · University of Amsterdam<br>Prof. dr. P.A.L. Ducheine · University of Amsterdam<br>Dr. C. Moser · Max Planck Institute, Heidelberg<br>Dr. J.H. Reestman · University of Amsterdam</p></div>
</div></section></div>`;
  return layout({ title: 'The book · Defending European Democracies', active: 'book', body });
}

/* ---------- RSVP (static shells; src/rsvp.js does the rest in the browser) ---------- */
const header = `<div style="display:flex;flex-direction:column;gap:12px"><p class="eyebrow">Monday 1 March 2027 · Amsterdam</p><h1 class="page-title">RSVP</h1></div>`;

export function lookupPanel({ unknown = false } = {}) {
  return `<section class="panel" aria-labelledby="lookup-title">
${unknown ? '<p class="notice" role="alert">This link isn’t recognised. Please use the link from your invitation or ask Jonas or Daniel.</p>' : ''}
<h2 id="lookup-title">Use your personal link</h2>
<p class="lead">Every guest received a personal RSVP link in their invitation email. Open that link to see your invitation and let us know which parts of the day you’ll join. You can use the same link again to change your answer${config.rsvpDeadlineLabel ? ` until ${esc(config.rsvpDeadlineLabel)}` : ''}.</p>
<div class="helpbox"><b>Can’t find your invitation?</b><p>Ask one of the paranymphs and we’ll send your link again.</p>
<div class="btn-row" style="gap:12px"><a class="btn ghost small" href="mailto:${esc(config.contactJonas)}">Email Jonas</a><a class="btn ghost small" href="mailto:${esc(config.contactDaniel)}">Email Daniel</a></div></div>
<p class="privacy-line">${smallShield('#255b4f', 18, 22, 9)}<span>Your personal link only opens your own invitation. We don’t ask for any personal details, and your answers stay within the RSVP system.</span></p>
</section>`;
}

/** /rsvp: no code, so a plain static page. */
export function rsvpLookupPage() {
  return layout({ title: 'RSVP · PhD defence Karsten Meijer', active: 'rsvp', noindex: true, body: `<div class="rsvp-main">${header}${lookupPanel()}</div>` });
}

/** 404.html: GitHub Pages serves it for /rsvp/<code>. The script decides what to show from the URL. */
export function rsvpAppPage() {
  const data = {
    'data-api': config.appsScriptUrl,
    'data-base': config.basePath || '',
    'data-parts': JSON.stringify(PARTS),
    'data-deadline': config.rsvpDeadlineLabel,
    'data-jonas': config.contactJonas,
    'data-daniel': config.contactDaniel,
  };
  const attrs = Object.entries(data).map(([k, v]) => `${k}="${esc(v)}"`).join(' ');
  const body = `<div class="rsvp-main" id="app" ${attrs}>
<noscript><section class="panel"><h2>JavaScript needed</h2><p class="lead">This page needs JavaScript to open your invitation. Please enable it, or email <a href="mailto:${esc(config.contactJonas)}">Jonas</a> or <a href="mailto:${esc(config.contactDaniel)}">Daniel</a> and we’ll take your answer by email.</p></section></noscript>
<p id="loading" class="lead muted" role="status">Loading…</p>
</div>
<template id="tpl-shield">${shield(80, { floating: true, label: false })}</template>
<template id="tpl-header">${header}</template>
<template id="tpl-lookup">${lookupPanel()}</template>
<template id="tpl-unknown">${lookupPanel({ unknown: true })}</template>
<template id="tpl-notfound"><section class="panel"><h2>Page not found</h2><p class="lead">We couldn’t find that page.</p><div class="actions"><a class="btn" href="/">Go to the home page</a></div></section></template>
<script src="/rsvp.js" defer></script>`;
  return layout({ title: 'PhD defence Karsten Meijer', active: 'rsvp', noindex: true, rsvpApp: true, body });
}
