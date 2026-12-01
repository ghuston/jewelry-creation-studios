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
  price is paid on the day" because a service cannot take payment while `payments` is `null`. Payments will be PayPal,
  not Stripe (Christian's own PayPal account, the Sheet as the only record). The switch-on is Needs Grant, step 8.
- **Template:** up to date with `huston-logic/site-template` through PR 45: photo views (41), gift certificates spent at
  booking checkout and a service's unit (44), PayPal as a second payment provider (45). All of it is off here:
  `payments: null`, `giftCardRedemption: false`, so no PayPal secret is needed. Both services now name their unit,
  "ring", in `booking.json`; the booking flow reads "How many rings?" (it was "How many rings are you making?").
- **Pages that wait on a switch:** `/book` has no booking block and `/gift-certificates` has no gift card block, because
  the content check refuses a live page with either while booking and payments are off. Add each block when its feature
  is on (`docs/BOOKING.md`, `docs/PAYMENTS.md`).
- **Gaps for the design run:** closed. "By Choice Jewelers" under the wordmark is part of the link home (as in the
  mockup); the link to choice-jewelers.com is the footer's. Do not point the domain here yet: `/book` and
  `/gift-certificates` describe actions their pages cannot do until booking and payments are on.
- **Booking question:** "How many people are coming?" (1 to 6, required) is in the booking form; it never changes the
  price. The visitor's email repeats it; the Sheet row and Christian's note carry it. The ring count is the party, named
  by the service's unit ("ring"), so the emails and the calendar title say rings.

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
   set `SHEET_WEBHOOK_URL` and `SHEET_WEBHOOK_SECRET`. This run changed that file (the template's PayPal and certificate
   version), so paste the new one over the old code even if you pasted it before, then deploy a new version: Deploy,
   Manage deployments, the pencil (Edit), Version: New version, Deploy. The web app URL stays the same.
   The Business, Tools and Website columns of the Submissions tab stay empty on this site (`docs/SECRETS.md`, `docs/PAYMENTS.md`, `docs/BOOKING.md` step 8).
7. Google Calendar for bookings: service account, share the calendar, a test calendar, the IDs into `booking` in
   `site.config.ts`, `GOOGLE_SERVICE_ACCOUNT_KEY`, then a test booking (`docs/BOOKING.md` sections 3 and 4). Then set
   `taking: true` and add the `booking` block to `/book`.
8. PayPal (replaces Stripe for this site; `docs/PAYMENTS.md`, "PayPal"). Needs step 6 (the Sheet and Apps Script) and
   step 7 (the calendar) done first, because redemption needs `payments` and `booking` together. In order:
   1. Christian has a verified PayPal Business account with his bank linked.
   2. In his PayPal: Account Settings, Website payments, Website preferences, turn on "PayPal account optional" (guests
      pay by card without an account). Do the same in the sandbox Business account.
   3. In the PayPal Developer Dashboard, signed in as Christian: Apps & Credentials, make a Merchant app on the Sandbox
      tab and another on the Live tab. Each gives a client ID and a secret.
   4. Set the Worker secrets `PAYPAL_CLIENT_ID` and `PAYPAL_CLIENT_SECRET`: live values for production, sandbox values
      for previews (`docs/SECRETS.md`). A key of the wrong kind is refused and nothing is charged.
   5. Add the Sheet tabs, each with its header row in row 1, plain text columns: `PayPal orders` and `PayPal orders
      preview` with `Reference | PayPal order | Started (UTC) | State | Details | Steps`; `Gift card uses` and `Gift card
      uses preview` with `When (UTC) | Code | Used | Given back | For | Entry | Details`. The `Gift cards` tabs get a 17th
      header, `Works until`, and the `Bookings` tabs the two certificate columns (`docs/BOOKING.md`). Leave the gift
      card tabs at least 17 columns wide.
   6. Paste the new `docs/apps-script/contact-sheet.gs` and deploy a new version of the same web app (step 6 above).
   7. No certificates were sold before this, so there is nothing to carry over.
   8. The switch-on PR (I can make it when you say go): in `site.config.ts` set `payments` to
      `{ provider: "paypal", currency: "usd" }` and `giftCardRedemption` to `true`; run `npm run sync:config` and
      `npx wrangler types worker/worker-configuration.d.ts`; add the `gift-card` block to `/gift-certificates` and the
      `booking` block to `/book` (their page files in `src/content/pages/`); change both services' `payment` in
      `src/content/booking.json` from `{ "kind": "free" }` to `{ "kind": "full" }`; turn `selling` on in
      `src/content/gift-cards.json` and `taking` on in `booking.json`; switch the redeem wording to "Book at
      jewelrycreationstudios.com and enter your code at checkout."
   9. The sandbox walk on that PR's preview (`docs/PAYMENTS.md`, "The sandbox walk": 12 checks, from a first purchase to a
      declined card). Then you merge.
   10. One real purchase on the live site as a guest, with a real card and no PayPal account; then refund it in PayPal,
       write "Refunded" at the start of its Notes cell on the `Gift cards` tab, and check its code is refused.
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
- Payments will be PayPal, not Stripe: Christian's own PayPal account, guests can pay by card without a PayPal account, and the Google Sheet is the only record.
- Workshop prices are $249 per ring, paid in full online at booking once PayPal is connected; materials are paid at the studio.
- A gift certificate will be able to pay for a booking (part or all) once payments are on; it is built and off.
- Booking now asks how many people are coming (1 to 6); the price still follows the number of rings.
- Home shows Choice Jewelers' Google rating (4.9, 90 reviews) and says whose reviews they are.
- Bookings, gift certificate sales and payments are off until the calendar and PayPal are connected and tested.
- Gift certificates are $249 (one workshop) and $498 (workshop for two), with no expiry.
- 324 designs are imported and live; an estimate is the $249 workshop fee plus an amount for the metal and one for the stones.
- A sterling silver ring with no stones has no materials charge (the deck said "with cubic zirconia"; fixed).
- Email is sent from hello@jewelrycreationstudios.com (the verified domain); notifications still go to Christian's Choice Jewelers mailbox, and replies come back to it.
- Stock photos stand in for Christian's; the site cannot launch while any remain.


## Last run: Port template PRs 41, 44 and 45 (2026-12-01)

Live-site change, one Sonnet session inline, one PR. The brief's email From address and Turnstile site key were already
merged in PR #7, so nothing changed for them (the brief's key was blank; the merged one stays).
- Ported `0672884..80b0428` of `huston-logic/site-template` as one patch, STATUS files left out. That range is PR 41 (photo
  views; it was missed by the PR 42 port), PR 44 (certificates spent at booking, a service's unit) and PR 45 (PayPal).
- Payments stays `null` and `giftCardRedemption` stays `false`; no PayPal secret is needed. The Apps Script file is the template's new version.
- Kept ours: the glow rule in `hl.css`, the sticky photos in `CatalogItemView`, the we-voice and the how-many-people
  answer in the booking emails, `sendFromEmail`. Seven conflicts resolved by hand.
- Both services got `"unit": "ring"`. Our tests now answer this site's two required booking questions; two expectations went back to the template's.
- New dependencies: none (`package.json` gains one script, `backfill:certificates`, for Stripe certificates; unused here).

| Measure | This run |
|---|---|
| Wall-clock time | about 12 minutes (15:18 to 15:30, PR not yet open) |
| Commits | 2 |
| Time in checks | about 4 minutes (`check:fast` 4 times, worker tests 6 times, 1 full check with the build) |
| Time waiting on CI | 0 (PR not yet open) |
