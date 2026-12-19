// Local stand-in for GitHub Pages: static files, directory index, 404.html fallback.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const ROOT = new URL('../dist/', import.meta.url).pathname.replace(/%20/g, ' ');
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.txt': 'text/plain' };
const BASE = process.env.BASE_PATH ?? JSON.parse(readFileSync(new URL('../site.config.json', import.meta.url), 'utf8')).basePath ?? '';
const port = Number(process.env.PORT || 3111);
// Mock of the Apps Script API (same protocol) so the RSVP flow can be tried locally. Not deployed.
const G = { abcdEFGH23456789: { name: 'Anna', invite: { defence: true, reception: true, dinner: false, drinks: false } },
            zzzzEFGH23456789: { name: 'Tom & Eva', invite: { defence: true, reception: true, dinner: true, drinks: true } } };
for (const g of Object.values(G)) Object.assign(g, { status: '', rsvp: { defence: false, reception: false, dinner: false, drinks: false }, dietary: '', closed: false });
const out = (g) => ({ ok: true, name: g.name, invite: g.invite, status: g.status, rsvp: g.rsvp, dietary: g.dietary, closed: g.closed });
async function mock(req, res, url) {
  const h = { 'content-type': 'application/json' };
  let g, body = {};
  if (req.method === 'POST') { let t = ''; for await (const c of req) t += c; body = JSON.parse(t); g = G[body.code]; }
  else g = G[url.searchParams.get('code')];
  await new Promise((r) => setTimeout(r, 400));
  if (!g) { res.writeHead(200, h); return res.end('{"ok":false}'); }
  if (req.method === 'POST') {
    const acc = body.action !== 'decline'; const rsvp = {};
    for (const id of Object.keys(g.invite)) rsvp[id] = acc && g.invite[id] && body.parts?.[id] === true;
    g.rsvp = rsvp; g.status = Object.values(rsvp).some(Boolean) ? 'attending' : 'declined'; g.dietary = rsvp.dinner ? String(body.dietary || '').slice(0, 500) : '';
  }
  res.writeHead(200, h); res.end(JSON.stringify(out(g)));
}
createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/mock-api') return mock(req, res, url);
  let raw = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (BASE) { if (raw === BASE) { res.writeHead(301, { location: BASE + '/' }); return res.end(); } if (!raw.startsWith(BASE + '/')) { res.writeHead(404); return res.end('Not found (outside base path ' + BASE + ')'); } raw = raw.slice(BASE.length); }
  const p = normalize(raw);
  let file = join(ROOT, p);
  try { if ((await stat(file)).isDirectory()) file = join(file, 'index.html'); await stat(file); }
  catch { res.writeHead(404, { 'content-type': MIME['.html'] }); return res.end(await readFile(join(ROOT, '404.html'))); }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
  res.end(await readFile(file));
}).listen(port, () => console.log(`preview on http://localhost:${port}`));
