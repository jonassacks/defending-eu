# defending.eu: open items

Last updated: 2026-12-19. Tick items off as they are done. Setup steps are in README.md.

## Needs a decision or input from Jonas
- [x] RSVP deadline: removed for now (2026-12-19), there is no real deadline
- [ ] Maybe later: put a deadline back. Set `RSVP_DEADLINE` (ISO date/time) at the top of `apps-script/Api.gs` and redeploy a new version, and set `rsvpDeadlineLabel` (e.g. "15 February 2027") in `site.config.json`. The form then turns read-only after that moment and the pages mention the date. The code for this is still in place, it is just switched off
- [ ] Dress code text
- [ ] Gift info text
- [ ] Publisher / ISBN for the book page
- [ ] GitHub username or org, and public or private repo (private needs a paid plan for Pages)
- [ ] Reminder timing (`REMINDER_AFTER_DAYS` in `Code.gs`, now 7) and wording of the invitation email (`Template` tab or `DEFAULT_BODY`)
- [ ] Confirm the programme details on the pages (times, venues, "ten-minute walk", "doors close once the committee enters")

## Go-live switch (when DNS is ready)
- [ ] In `site.config.json` set `"basePath": ""` (currently `/defending-eu` so the github.io preview works), push and let the deploy finish
- [ ] Repo Settings > Pages: custom domain `defending.eu`, tick Enforce HTTPS once the certificate is ready
- [ ] Check https://defending.eu/ loads styled and a test `/rsvp/<code>` link works; after that the github.io address redirects to the domain

## To set up (needs Jonas's accounts)
- [ ] Create the Google Sheet (tab `Guests`, headers A–P per BRIEF.md §3) and add `Code.gs` + `Api.gs` in Apps Script
- [ ] Run "Generate missing codes", then deploy `Api.gs` as a Web app (Execute as Me, access Anyone) and copy the `/exec` URL
- [ ] Put the URL in `site.config.json` (`appsScriptUrl`) and fill the other placeholders there
- [ ] Create the GitHub repo, push, set Pages source to GitHub Actions, add custom domain `defending.eu`, enforce HTTPS
- [ ] TransIP DNS: A/AAAA records for `@`, CNAME for `www` (exact values in README.md step 6; re-check against GitHub's docs first)

- [x] Contact emails decided: jonas+karsten@nativedsd.com and daniel.merkus+karsten@gmail.com (in `site.config.json`). No `@defending.eu` mailboxes needed

## To test once it is live
- [ ] Real end-to-end RSVP against the real Sheet and Apps Script (the preview only used a local mock). Check columns I–O and re-opening the link
- [ ] Apps Script menu: generate codes (run twice, must not change existing codes), test send, send invitations, reminders, resend one
- [ ] Gmail daily sending limit vs. guest count (`DAILY_LIMIT` in `Code.gs`)
- [ ] Browser check: no cookies, no requests outside defending.eu except `script.google.com`/`googleusercontent.com` on `/rsvp/<code>`
- [ ] Lighthouse accessibility score of at least 95, keyboard-only RSVP
- [ ] Desktop layout review of Home, Programme and Book against the design canvas (only glanced at so far)
- [ ] Phone check on real iPhone and Android, including opening an RSVP link from an email app
- [ ] Deadline behaviour: set a past date once in a test copy and confirm the form is read-only

## Known trade-offs to keep in mind
- RSVP needs JavaScript and access to `script.google.com`. Fallback: guest emails Jonas or Daniel, who edit the Sheet by hand
- `/rsvp/<code>` is served as HTTP 404 by GitHub Pages (the page still works). Link previews in some chat apps may look odd
- No server-side rate limiting. Codes are 16 characters, so guessing is impractical
- `no-store`, `noindex` and `no-referrer` are meta tags only, GitHub Pages can't set headers
- Footer no longer claims EU hosting (decision 2026-12-19). BRIEF.md still mentions it and is out of date on hosting, thesis PDF stays out

## After the event
- [ ] Delete the Sheet and the Apps Script deployment (target 1 April 2027)
- [ ] Decide whether to keep the site up, replace the RSVP with a thank-you page, or take it down
