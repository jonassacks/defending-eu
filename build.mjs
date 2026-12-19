// Renders the static site into dist/ (what GitHub Pages serves).
import { mkdirSync, writeFileSync, cpSync, rmSync } from 'node:fs';
import { homePage, programmePage, bookPage, rsvpLookupPage, rsvpAppPage } from './src/pages.js';

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist', { recursive: true });
cpSync('public', 'dist', { recursive: true });
cpSync('src/rsvp.js', 'dist/rsvp.js');
const page = (path, html) => { mkdirSync(`dist/${path}`, { recursive: true }); writeFileSync(`dist/${path}/index.html`, html); };
writeFileSync('dist/index.html', homePage());
page('programme', programmePage());
page('book', bookPage());
page('rsvp', rsvpLookupPage());
writeFileSync('dist/404.html', rsvpAppPage());          // served for /rsvp/<code> (and any unknown URL)
writeFileSync('dist/CNAME', 'defending.eu\n');
writeFileSync('dist/.nojekyll', '');
writeFileSync('dist/robots.txt', 'User-agent: *\nDisallow: /rsvp/\n');
console.log('built dist/');
