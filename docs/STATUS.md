# Status: Jewelry Creation Studios

Business priorities live in the Google Doc "00 Huston Logic: Source of Truth"; this file is the repo's status.
How sites are built: `docs/PROCESS.md`. Rules for keeping this file: CLAUDE.md, "Status and source of truth", and the
caps in `docs/PROCESS.md` (max 150 lines; current state, Needs Grant, For the master and the last run only). The
template's own earlier status, unchanged: `docs/history/STATUS-history.md`.

## Current state

- **Site:** jewelrycreationstudios.com, a client site of Christian Watts (Choice Jewelers), made from
  `huston-logic/site-template`. Repo `ghuston/jewelry-creation-studios` (PROCESS rule 13 says client repos live in the
  `huston-logic` org: moving it there is a Needs Grant item).
- **Built:** setup and words only, in a plain placeholder look (white, black, one gold accent, the template's fonts).
  No design is picked yet (PROCESS rule 1), so a design run comes next. Ten pages from existing blocks: Home,
  The Workshop, Designs, Wedding Bands, Gift Certificates, Book, Questions, About, Contact, Privacy. Build input:
  `incoming/copy-deck.md`. Voice: `docs/VOICE-GUIDE.md`.
- **Off:** bookings (`booking: null`, `taking: false`), payments (`payments: null`), gift certificate sales
  (`selling: false`). The catalog has settings and no designs. Tags (GA4, Google Ads, Meta) have no IDs.
- **Not live:** nothing is deployed. Workers Builds, the domain, email and every account are still to do.
- **Launch gate:** `npm run check:placeholders` fails on purpose. 17 `[[placeholders]]` wait on Christian, plus the
  Turnstile site key. Four more placeholders in the deck are numbers and dates that a JSON setting cannot hold, so the gate
  cannot see them: the booking start times (11 AM to 7 PM), the 30-minute gap, the 90 days ahead and Christian's holiday
  dates. They are set to the deck's values in `src/content/booking.json` and must be confirmed.
- **Booking and payments, as set:** both services are priced at $249 per ring, but their payment is "nothing online, the
  price is paid on the day" because a service cannot take payment while `payments` is `null`. When Stripe is connected,
  set `payments` in `site.config.ts` and change both services' `payment` to `{ "kind": "full" }`.
- **Pages that wait on a switch:** `/book` has no booking block and `/gift-certificates` has no gift card block, because
  the content check refuses a live page with either while booking and payments are off. Add each block when its feature
  is on (`docs/BOOKING.md`, `docs/PAYMENTS.md`).

- **Gaps for the design run (a block or component cannot do them today):** the header has no "Book a workshop" button
  and no "by Choice Jewelers" link in smaller type; the footer line "Jewelry Creation Studios is part of Choice Jewelers"
  is plain text; Highlights items and Q&A blocks cannot carry links, so the deck's links to /wedding-bands,
  /gift-certificates, /questions and "Ask about a custom design" are missing. Do not deploy publicly yet: `/book` and
  `/gift-certificates` describe actions their pages cannot do until booking and payments are on, and `/designs` shows no
  designs until the catalog is imported.

## Needs Grant

In order. Every step here is an account, a secret, DNS, money or a decision, so it is yours.

1. Review and merge the PR. First turn on Dependency graph (GitHub, this repo, Settings, Advanced Security) and re-run the
   failed `dependency-review` check: it is a required check and fails with "Dependency review is not supported on this
   repository" until the graph is on. Then, for this repo: "Allow auto-merge" on, the "Protect main" ruleset applied
   (`docs/ruleset-protect-main.json`, `docs/pipeline/client-onboarding-checklist.md`). Decide whether the repo moves to
   the `huston-logic` org (PROCESS rule 13).
2. Hosting: connect Workers Builds to the repo in Huston Logic's Cloudflare account; the Worker is named
   `jewelry-creation-studios` (`docs/HOSTING.md`, `docs/LAUNCH-CHECKLIST.md` section A, `docs/pipeline/gate3-deploy-ops.md`).
3. Domain: point jewelrycreationstudios.com's nameservers at a Cloudflare zone, add the Worker route, and make www
   redirect to the bare domain. The registration stays in Christian's name (`docs/LAUNCH-CHECKLIST.md`,
   `docs/pipeline/client-onboarding-checklist.md`, PROCESS rule 13).
4. Email: verify a sending domain in Resend and set `RESEND_API_KEY`. Mail goes to christian@choiceji.com, a Choice
   Jewelers mailbox (`docs/SECRETS.md`).
5. Turnstile: make the widget, put the public key in `contact.turnstileSiteKey` in `site.config.ts`, set
   `TURNSTILE_SECRET_KEY` (`docs/pipeline/contact-form.md`, `docs/SECRETS.md`).
6. Google Sheet and Apps Script for form contacts: the tabs Submissions, Preview, Forms, Forms preview, Gift cards and
   Gift cards preview, Bookings and Bookings preview, each with its header row; paste `docs/apps-script/contact-sheet.gs`;
   set `SHEET_WEBHOOK_URL` and `SHEET_WEBHOOK_SECRET`. The Business, Tools and Website columns of the Submissions tab stay
   empty on this site (`docs/SECRETS.md`, `docs/PAYMENTS.md`, `docs/BOOKING.md` step 8).
7. Google Calendar for bookings: service account, share the calendar, a test calendar, the IDs into `booking` in
   `site.config.ts`, `GOOGLE_SERVICE_ACCOUNT_KEY`, then a test booking (`docs/BOOKING.md` sections 3 and 4). Then set
   `taking: true` and add the `booking` block to `/book`.
8. Stripe: account, restricted key, the webhook with its events, test mode first, one test purchase and one test booking
   (`docs/PAYMENTS.md`). Then set `payments`, change both services to `{ "kind": "full" }`, turn `selling` on, add the
   `gift-card` block to `/gift-certificates`, and switch the redeem wording to "Book at jewelrycreationstudios.com and
   enter your code at checkout." once codes work at checkout.
9. Tag IDs: GA4, Google Ads (account ID and the Lead and Purchase labels) and the Meta Pixel. Put them in
   `site.config.ts`, test each tag, then update the privacy page (`docs/TRACKING.md`, "Set up one site", steps 1 to 11;
   `docs/LAUNCH-CHECKLIST.md` D12 to D15).
10. The catalog: export the Airtable data to a CSV, set the filters (5 to 7) and the metal and stone option groups with
    their exact prices, import the designs, then one real quote on the preview (`docs/EDITING.md`, "Catalog"). Today
    `catalog.json` holds four filters taken from the deck and `pricing.json` has no option groups, because the Airtable
    data is not in the repo.
11. Christian: answer every placeholder, confirm the booking numbers above, approve the copy and the tagline, send photos
    (finished pieces, people at the bench, the pour, the studio, a portrait).
12. Decide the privacy wording with Christian (`docs/TRACKING.md`, "Privacy page wording"), and whether the old workshop
    page on choice-jewelers.com links to the new site at launch.
13. Start the design run (PROCESS rule 1): the home page and one inner page mocked up and approved, then the design built.
    It also decides what the blocks cannot do today: the header "Book a workshop" button, the "by Choice Jewelers" link in
    smaller type, and links inside Highlights and Q&A blocks.
14. Optional, later: the owner's chat editor and uploads (`docs/EDITING.md`), and Cloudflare Web Analytics (on in the
    config, switched on in the dashboard).

## For the master

- Jewelry Creation Studios is set up and written, in a plain placeholder look; the design run follows.
- Workshop prices are $249 per ring, paid in full online at booking once Stripe is connected; materials are paid at the studio.
- Bookings, gift certificate sales and payments are off until the calendar and Stripe are connected and tested.
- Gift certificates are $249 (one workshop) and $498 (workshop for two), with no expiry.
- The catalog is empty until Christian's design data is imported; the page builds without it.

## Last run: Setup and content (2026-11-30)

Site build, autonomous, one Sonnet session inline (`superpowers:executing-plans`), one PR. PROCESS rule 1 (design first) was
set aside by Grant for this run: setup and words first, design after.
- Settings from the deck, the voice guide, ten pages from existing blocks, booking, gift card, catalog and pricing
  settings, the template's sample pages and items removed, structured data with the address and phone.
- Found on the way, all fixed: the contact form sent fields the Worker refuses once the form file loses them, so no note
  could have been sent; `/blog` on a site with no blog built a page with two main landmarks; the launch gate misread the
  opening-hours arrays as placeholders. Tests that pinned the template's own content now use fixtures.
- Checks run: `check:fast`, the build, `test:a11y` and `test:lighthouse` all pass; `check:placeholders` fails on purpose.
- New dependencies: none.

| Measure | This run |
|---|---|
| Wall-clock time | about 1 hour (09:33 to about 10:30, PR open) |
| Commits | 5 |
| Time in checks | about 15 minutes (`check:fast` 3 times, 4 builds, `test:a11y` 3 times, Lighthouse once) |
| Time waiting on CI | 0 (PR not yet open) |
