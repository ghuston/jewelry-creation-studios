# Status: Jewelry Creation Studios

Business priorities live in the Google Doc "00 Huston Logic: Source of Truth"; this file is the repo's status.
How sites are built: `docs/PROCESS.md`. Rules for keeping this file: CLAUDE.md, "Status and source of truth", and the
caps in `docs/PROCESS.md` (max 150 lines; current state, Needs Grant, For the master and the last run only). The
template's own earlier status, unchanged: `docs/history/STATUS-history.md`.

## Current state

- **Site:** jewelrycreationstudios.com, a client site of Christian Watts (Choice Jewelers), made from
  `huston-logic/site-template`. Repo `huston-logic/jewelry-creation-studios` (PROCESS
  rule 13; GitHub redirects the old `ghuston/` address), "Protect main" ruleset active, auto-merge allowed.
- **Built:** ten pages in the approved design, "Final 1 · Gallery" (`docs/STYLE-GUIDE.md`): Home, The Workshop, Designs,
  Wedding Bands, Gift Certificates, Book, Questions, About, Contact, Privacy. Words: the design-run message for Home,
  `incoming/copy-deck.md` for the rest. Voice: `docs/VOICE-GUIDE.md`. Nine blocks of this site's own are in
  `src/site-blocks/`; the header and footer are in `src/components/site/`.
- **Google rating:** 4.9 and 90 reviews, Choice Jewelers', shown in Home's facts row. The one place to update it is
  `src/content/google-rating.json`. It is never in structured data.
- **Off:** bookings (`booking: null`, `taking: false`), payments (`payments: null`), gift certificate sales
  (`selling: false`). Tags (GA4, Google Ads, Meta) have no IDs.
- **Catalog:** 324 designs from Christian's export are in and set live (`src/content/collections/catalog/`, photos in
  `public/images/catalog/`: 1,220 photos, each with a card). Five filters (`catalog.json`); two option groups, metal and
  stones, with an amount per design for each choice (`pricing.json`); each design's base price is the $249 workshop fee.
  Two designs use metal only. They show on `/designs` once this is merged (Grant asked for live, 2026-11-30). The mapping used is `docs/catalog-import-mapping.json`;
  the raw export stays in `choice-jewelers-catalog/` (git ignores it through the `.gitignore` inside that folder; it
  holds customer names, so never delete that file).
- **Not live:** Workers Builds is connected (seen on the design PR, 2026-11-30), so a merge into `main` deploys to the
  Worker's workers.dev address, which sends noindex. The public domain still shows Squarespace's "Coming Soon" page. The
  domain, email and the other accounts are still to do.
- **Launch gate:** `npm run check:placeholders` fails on purpose. 16 `[[placeholders]]` wait on Christian, plus 15 uses of the stock photos (the gate fails while any content file uses `public/images/stock/`). Four more placeholders in the deck are numbers and dates that a JSON setting cannot hold, so the gate
  cannot see them: the booking start times (11 AM to 7 PM), the 30-minute gap, the 90 days ahead and Christian's holiday
  dates. They are set to the deck's values in `src/content/booking.json` and must be confirmed.
- **Booking and payments, as set:** both services are priced at $249 per ring, but their payment is "nothing online, the
  price is paid on the day" because a service cannot take payment while `payments` is `null`. When Stripe is connected,
  set `payments` in `site.config.ts` and change both services' `payment` to `{ "kind": "full" }`.
- **Pages that wait on a switch:** `/book` has no booking block and `/gift-certificates` has no gift card block, because
  the content check refuses a live page with either while booking and payments are off. Add each block when its feature
  is on (`docs/BOOKING.md`, `docs/PAYMENTS.md`).

- **Gaps for the design run:** closed. The header has the "Book a workshop" button; the footer line links to Choice
  Jewelers; the tiles, the questions block and the custom-design section carry their links. One is explained, not built:
  "by Choice Jewelers" under the wordmark is part of the link home (as in the mockup), so the link to
  choice-jewelers.com is the footer's. Do not point the domain here yet: `/book` and `/gift-certificates` describe actions
  their pages cannot do until booking and payments are on, and `/designs` shows no designs until they are set live.
- **Booking question:** "How many people are coming?" (1 to 6, required) is in the booking form; it never changes the
  price. The visitor's email repeats it; the Sheet row and Christian's note carry it. The template still calls the ring
  count "party" in the calendar title ("party of 3") and in the Sheet's "Party size" column: there it means rings.

## Needs Grant

In order. Every step here is an account, a secret, DNS, money or a decision, so it is yours.

1. Review the design PR. If its `dependency-review` check fails with "Dependency review is not supported on this repository",
   turn on Dependency graph (GitHub, this repo, Settings, Advanced Security) and re-run it. Optional: point the local clone
   at the new address with `git remote set-url origin https://github.com/huston-logic/jewelry-creation-studios.git`.
2. Hosting: Workers Builds is connected; check its settings and the first deploy against `docs/HOSTING.md`,
   `docs/LAUNCH-CHECKLIST.md` section A and `docs/pipeline/gate3-deploy-ops.md`.
3. Domain: point jewelrycreationstudios.com's nameservers at a Cloudflare zone, add the Worker route, and make www
   redirect to the bare domain. The registration stays in Christian's name (`docs/LAUNCH-CHECKLIST.md`,
   `docs/pipeline/client-onboarding-checklist.md`, PROCESS rule 13).
4. Email: verify jewelrycreationstudios.com in Resend (done for the From address) and set `RESEND_API_KEY`. Mail goes to
   christian@choiceji.com, a Choice Jewelers mailbox (`docs/SECRETS.md`).
5. Turnstile: the site key is set; set the secret `TURNSTILE_SECRET_KEY` (`docs/pipeline/contact-form.md`, `docs/SECRETS.md`).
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
10. The catalog: the 324 designs are live. Look at `/designs` on the preview, have Christian check the prices (D-32's 10K
    amount of $249 looks high), then one real quote on the preview (`docs/EDITING.md`, "Catalog"). To hide a design, set it
    to archived (the owner's chat editor, or `status` in its file). The repo grew by about 81 MB of photos; decide whether that is acceptable before launch.
11. Christian: answer every placeholder, confirm the booking numbers above, approve the copy and the tagline, and confirm
    the Google rating and count (they change; `src/content/google-rating.json`).
12. Photos from Christian. Three stock photos (Unsplash) stand in, cropped into 14 files in `public/images/stock/`: the torch,
    the bench and the two gold bands. They are on Home (hero, features, tiles, gift band, closing) and About. The sizes to
    replace are in `docs/BLOCKS.md` (hero: a 3:2 and a 4:5 for phones; features 1:1; tiles 4:5; bands 16:9).
13. Decide the privacy wording with Christian (`docs/TRACKING.md`, "Privacy page wording"); it should now also mention that a
    booking asks how many people are coming. Decide whether the old workshop page on choice-jewelers.com links here.
14. Optional, later: the owner's chat editor and uploads (`docs/EDITING.md`), and Cloudflare Web Analytics (on in the
    config, switched on in the dashboard).

## For the master

- The approved Gallery design is built on all ten pages of Jewelry Creation Studios.
- Workshop prices are $249 per ring, paid in full online at booking once Stripe is connected; materials are paid at the studio.
- Booking now asks how many people are coming (1 to 6); the price still follows the number of rings.
- Home shows Choice Jewelers' Google rating (4.9, 90 reviews) and says whose reviews they are.
- Bookings, gift certificate sales and payments are off until the calendar and Stripe are connected and tested.
- Gift certificates are $249 (one workshop) and $498 (workshop for two), with no expiry.
- 324 designs are imported and live; an estimate is the $249 workshop fee plus an amount for the metal and one for the stones.
- A sterling silver ring with no stones has no materials charge (the deck said "with cubic zirconia"; fixed).
- Email is sent from hello@jewelrycreationstudios.com (the verified domain); notifications still go to Christian's Choice Jewelers mailbox, and replies come back to it.
- Stock photos stand in for Christian's; the site cannot launch while any remain.


## Last run: The catalog import (2026-11-30)

Live-site change, autonomous, one Sonnet session inline (`superpowers:executing-plans`), one PR.
- Ported template PR 42 (per-piece amounts that add to the base price) first; STATUS.md left out of the port.
- Imported 324 designs with 1,220 photos, first as drafts, then set live at Grant's word (`docs/catalog-import-mapping.json`); none skipped. The site's estimate
  equals the CSV's figure for all 3,872 metal and stone combinations. Five filters, metal and stones groups.
- Copy fix: "a sterling silver ring with no stones has no materials charge" in the deck and on three pages. The deck is in
  `incoming/`, which git ignores, so only the three pages are in the PR.
- Three tests that used this site's real content as a stand-in for an empty catalog now use fixtures.
- Reviews: code, accessibility and security once each. No change needed; the one flag (D-32's 10K amount of $249) is the
  CSV's own figure and your brief's $498.
- New dependencies: none.

| Measure | This run |
|---|---|
| Wall-clock time | about 40 minutes (14:20 to about 15:00, PR not yet open) |
| Commits | 3 |
| Time in checks | about 12 minutes (`check:fast` 2 times, 3 builds, script tests 3 times) |
| Time waiting on CI | 0 (PR not yet open) |
