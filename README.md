# defending.eu

Static site for Karsten Meijer's PhD defence (Monday 1 March 2027), hosted on GitHub Pages.
RSVPs go to a Google Sheet through a small Google Apps Script web app. No server, no secrets in this repo.

```
src/pages.js      page templates          src/rsvp.js    browser script for /rsvp/<code>
build.mjs         renders dist/           apps-script/   Code.gs (menu, emails) + Api.gs (RSVP endpoint)
site.config.json  optional deadline label, placeholders, contact emails, Apps Script URL
```

## How /rsvp/<code> works on GitHub Pages
Pages serves `404.html` for any unknown path, so `/rsvp/<code>` loads that page. `src/rsvp.js` reads the code from the URL,
asks the Apps Script for that guest, and renders the form. (The browser therefore sees HTTP 404 for these URLs. That is expected and harmless.)
The script shows the generic "use your personal link" page for unknown codes and for every other missing URL.

## Where the site is served from
- **Now (build phase):** `https://jonassacks.github.io/defending-eu/`. `site.config.json` has `"basePath": "/defending-eu"`, so every link, image and the RSVP script account for the subfolder.
- **Later (go-live on defending.eu):** set `"basePath": ""` in `site.config.json`, push, then add the custom domain in Settings > Pages (DNS steps below). Do both in the same week: with an empty `basePath` the github.io URL stops looking right.

## Setup, in order
1. **Sheet + script.** Create the Sheet (tab `Guests`, headers A–P as in BRIEF.md §3). Extensions > Apps Script: add `Code.gs` and `Api.gs`.
   Reload the Sheet, run **defending.eu > Generate missing codes**.
2. **Deploy the API.** Deploy > New deployment > Web app > Execute as *Me* > Who has access *Anyone* > Deploy. Copy the `/exec` URL.
   (Anyone-access is required so guests can reach it. It only ever returns data for a valid 16-character code.)
3. **Config.** Put that URL in `site.config.json` as `appsScriptUrl`, plus dress code, gift info, publisher/ISBN.
4. **GitHub.** Push to a repo, branch `main`. Settings > Pages > Source: **GitHub Actions**. The workflow tests, builds and deploys.
   Public repo is free; a private repo needs a paid GitHub plan for Pages. Nothing secret is in the repo either way.
5. **Domain.** Settings > Pages > Custom domain `defending.eu` (the `CNAME` file is already built), tick *Enforce HTTPS* once the certificate is ready.
6. **TransIP DNS** (Domain > DNS): remove any old A/AAAA/CNAME on `@` and `www`, then add:
   - `A` `@` → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - `AAAA` `@` → `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`
   - `CNAME` `www` → `<your-github-username>.github.io.`
   Check the current addresses in GitHub's docs ("Managing a custom domain for your GitHub Pages site") before saving.
   Contact emails are plain Gmail/Workspace plus-addresses (see `site.config.json`), so no mail records are needed.
7. Send a **Test send** from the Sheet menu, open the link, submit, check the row.

## Changing the API
After editing `Api.gs`, make a new version: Deploy > Manage deployments > edit > Version: New version. The `/exec` URL stays the same.

## Local preview and tests
```bash
npm test            # build checks + validation logic from Api.gs
npm run preview     # http://localhost:3111 with a mock RSVP API (guests: abcdEFGH23456789, zzzzEFGH23456789)
```

## Known trade-offs of this setup
- RSVP needs JavaScript. Without it guests see a note to email Jonas or Daniel.
- The browser contacts `script.google.com` to read and save an answer. Nothing else leaves the site.
- GitHub Pages can't set response headers, so `noindex` and `no-referrer` use meta tags, and `robots.txt` disallows `/rsvp/`.
- No rate limiting. Guessing is impractical (16 characters from a 54-character alphabet), and Apps Script has its own quotas.
- Delete the Sheet and the Apps Script deployment after the event (target 1 April 2027).
