import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { runInNewContext } from 'node:vm';

execFileSync('node', ['build.mjs'], { stdio: 'pipe', env: { ...process.env, APPS_SCRIPT_URL: 'https://script.google.com/macros/s/TEST/exec' } });
const read = (f) => readFileSync(`dist/${f}`, 'utf8');

test('build outputs every page plus Pages files', () => {
  for (const f of ['index.html', 'programme/index.html', 'book/index.html', 'rsvp/index.html', '404.html', 'CNAME', '.nojekyll', 'robots.txt', 'rsvp.js', 'styles.css'])
    assert.ok(existsSync(`dist/${f}`), f);
  assert.equal(read('CNAME').trim(), 'defending.eu');
});

test('no third-party hosts except the Apps Script endpoint; no cookies/storage; no PDF download', () => {
  for (const f of ['index.html', 'programme/index.html', 'book/index.html', 'rsvp/index.html', '404.html', 'styles.css', 'rsvp.js']) {
    const t = read(f);
    assert.ok(!/fonts\.googleapis|fonts\.gstatic|<iframe|google-analytics|gtag|plausible|\.pdf\b/i.test(t), f);
    assert.ok(!/localStorage|sessionStorage|document\.cookie/.test(t), f);
  }
  for (const f of ['index.html', 'programme/index.html', 'book/index.html', 'rsvp/index.html']) assert.match(read(f), /connect-src 'none'/);
  assert.match(read('404.html'), /connect-src 'self' https:\/\/script\.google\.com/);
  assert.match(read('404.html'), /data-api="https:\/\/script\.google\.com\/macros\/s\/TEST\/exec"/);
  assert.ok(!/<script>/.test(read('index.html')));
});

test('referrer and noindex on RSVP pages', () => {
  for (const f of ['index.html', 'rsvp/index.html', '404.html']) assert.match(read(f), /name="referrer" content="no-referrer"/);
  for (const f of ['rsvp/index.html', '404.html']) assert.match(read(f), /noindex/);
});

// Load the Apps Script validation and run it, since it is the only place access is enforced.
const api = {};
runInNewContext(readFileSync('apps-script/Api.gs', 'utf8') + '\nthis.buildAnswer_=buildAnswer_;this.CODE_RE=CODE_RE;', api);
const invite = { defence: true, reception: true, dinner: false, drinks: false };

test('Apps Script: uninvited parts can never be "yes"', () => {
  const a = api.buildAnswer_(invite, { action: 'accept', parts: { defence: true, reception: false, dinner: true, drinks: true }, dietary: 'vegan' });
  assert.deepEqual({ ...a.rsvp }, { defence: true, reception: false, dinner: false, drinks: false });
  assert.equal(a.status, 'attending'); assert.equal(a.dietary, '');
});
test('Apps Script: decline wipes answers; truthy strings are not accepted', () => {
  assert.equal(api.buildAnswer_(invite, { action: 'decline', parts: { defence: true } }).status, 'declined');
  assert.equal(api.buildAnswer_(invite, { action: 'accept', parts: { defence: 'yes' } }).status, 'declined');
});
test('Apps Script: dietary only with dinner, trimmed to 500, control chars removed', () => {
  const all = { defence: true, reception: true, dinner: true, drinks: true };
  const a = api.buildAnswer_(all, { action: 'accept', parts: { dinner: true }, dietary: 'x'.repeat(600) });
  assert.equal(a.dietary.length, 500);
  assert.equal(api.buildAnswer_(all, { action: 'accept', parts: { dinner: true }, dietary: 'a\nb\u0000c' }).dietary, 'a b c');
});
test('Apps Script: code format', () => {
  assert.ok(api.CODE_RE.test('abcdEFGH23456789')); assert.ok(!api.CODE_RE.test('short')); assert.ok(!api.CODE_RE.test('abcdEFGH2345678!'));
});

function localLinks(html) { return [...html.matchAll(/(?:href|src)="(\/[^"]*)"/g)].map((m) => m[1]).filter((u) => !u.startsWith('//')); }
const FILES = ['index.html', 'programme/index.html', 'book/index.html', 'rsvp/index.html', '404.html'];

test('base path: every local link is prefixed on the github.io project URL, and none on a custom domain', () => {
  execFileSync('node', ['build.mjs'], { stdio: 'pipe', env: { ...process.env, BASE_PATH: '/defending-eu' } });
  for (const f of FILES) {
    const links = localLinks(read(f)); assert.ok(links.length > 5, f);
    for (const u of links) assert.ok(u === '/defending-eu/' || u.startsWith('/defending-eu/'), `${f}: ${u}`);
  }
  assert.match(read('404.html'), /data-base="\/defending-eu"/);
  assert.ok(!/url\(\//.test(readFileSync('dist/styles.css', 'utf8')), 'css font urls must be relative');
  execFileSync('node', ['build.mjs'], { stdio: 'pipe', env: { ...process.env, BASE_PATH: '' } });
  for (const f of FILES) for (const u of localLinks(read(f))) assert.ok(!u.startsWith('/defending-eu'), `${f}: ${u}`);
  assert.match(read('404.html'), /data-base=""/);
});
