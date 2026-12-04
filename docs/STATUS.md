# Status: Jewelry Creation Studios

Business priorities live in the Google Doc "00 Huston Logic: Source of Truth"; this file is the repo's status.
How sites are built: `docs/PROCESS.md`. Rules for keeping this file: CLAUDE.md, "Status and source of truth", and the
caps in `docs/PROCESS.md` (max 150 lines; current state, Needs Grant, For the master and the last run only). Earlier
runs, unchanged: `docs/history/STATUS-history.md`.

## Current state

- **Site:** jewelrycreationstudios.com, a client site of Christian Watts (Choice Jewelers), made from
  `huston-logic/site-template`. Repo `huston-logic/jewelry-creation-studios`, "Protect main" ruleset active, auto-merge allowed.
- **Built:** ten pages in the approved "Final 1 · Gallery" design (`docs/STYLE-GUIDE.md`), plus `/cart`. Words:
  `incoming/copy-deck.md`; voice `docs/VOICE-GUIDE.md`. This site's own blocks are in `src/site-blocks/`.
- **Merged:** final prices, cart and booking from the cart with partial payment (PRs #12, #13).
- **Open: the launch PR** (`feat/launch-payments-on`, not merged; Grant merges after the sandbox walk):
  - Prices to the cent: every amount in `src/content/pricing.json` equals Christian's export; `npm run check:prices`
    proves it, except the three entry prices in `docs/catalog-price-overrides.json` (`docs/catalog-import.md`).
  - Final wording everywhere; `npm run check:placeholders` passes. The stock photos stay for launch, listed in
    `docs/stock-photos-approved.json`.
  - Booking on Christian's Google Calendar (a test calendar for previews), PayPal payments, gift certificate sales and
    redemption at booking, the booking block on `/book` and the gift card block on `/gift-certificates`.
  - The pay step and the emails say the payment goes to Christian Tyler Designs, the name on the statement.
  - The final logo in the header (the mark alone on phones), footer, favicon, sharing image and gift certificate.
- **Live today:** a merge into `main` deploys through Workers Builds. The domain is on Cloudflare; the cutover to the
  live site is `docs/LAUNCH-CHECKLIST.md` C5 and section D, after the launch PR merges.
- **Google rating:** 4.9 and 90 reviews (Choice Jewelers'), on Home; update `src/content/google-rating.json`. Never in structured data.
- **Tags:** GA4, Google Ads and Meta have no IDs, so none load; the privacy page says the site uses no outside analytics.
- **Catalog:** 324 designs from Christian's export, each with its carat weight. The raw export stays in
  `choice-jewelers-catalog/` (git-ignored; it holds customer names); the copy the price check reads is in `incoming/airtable/`.

## Done by Grant (Nov 30 to Dec 3)

- Cloudflare zone active and the nameservers switched; Workers Builds connected.
- Resend domain verified; DMARC at p=none.
- Turnstile set up, with its secret.
- The Sheet's tabs and header rows, and the new Apps Script deployment.
- Christian's calendar shared with the service account.
- PayPal apps (live and sandbox) and every secret: `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`,
  `GOOGLE_SERVICE_ACCOUNT_KEY` (live and preview), the Sheet secrets, `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`.

## Needs Grant

In order. Every step here is an account, a secret, DNS, money or a decision, so it is yours.

1. The sandbox walk on the launch PR's preview, with PayPal's sandbox (`docs/PAYMENTS.md`, "PayPal" and "Partial
   payments"; `docs/BOOKING.md` sections 3 and 4). Include the cart cases: a cart of two rings paying the workshop
   fees only, then Christian sends the PayPal request for the balance from his email's line; a full payment; a gift
   certificate covering the fees; a gift certificate bought on `/gift-certificates`. Check that the test calendar,
   the Sheet's preview tabs and the emails get each one, and that the emails name Christian Tyler Designs.
2. Merge the launch PR when the walk passes and its required checks are green.
3. Cutover: `docs/LAUNCH-CHECKLIST.md` C5 and section D (the Worker route on jewelrycreationstudios.com, www to the
   bare domain, then the live checks).
4. One real purchase on the live site as a guest; refund it in PayPal and note it on the Sheet.
5. Christian: the booking numbers in `src/content/booking.json` (11 AM to 7 PM starts, the 30-minute gap, 90 days
   ahead, his holiday dates), and his own photos to replace the stock ones (sizes in `docs/BLOCKS.md`; remove each from
   `docs/stock-photos-approved.json` as it is replaced), plus more of his story for About.
6. Tag IDs: GA4, Google Ads and the Meta Pixel in `site.config.ts`, then the privacy page's tags paragraph
   (`docs/TRACKING.md`, "Privacy page wording").
7. Decide whether choice-jewelers.com links here.
8. Optional, later: the owner's chat editor (its price tools still show totals before tax) and Cloudflare Web Analytics.

## For the master

- The approved Gallery design is built on all ten pages of Jewelry Creation Studios.
- Payments are PayPal, in Christian's own business account (Christian Tyler Designs), which is the name on customers' statements; guests pay by card without a PayPal account, and the Google Sheet is the only record.
- Prices are exact to the cent from Christian's export, plus a $249 workshop fee per ring and 8.2% sales tax on materials only.
- Three entry prices differ from the export on purpose: D-32 in 10K gold at $249, D-32 and DR-6658 in sterling silver at $0.
- Customers choose designs into a cart (up to 6 rings) and book from it; party size (1 to 6 people) is separate from rings.
- To book, customers pay at least the workshop fees; materials and tax are due 3 days before the first session.
- Changing a date: call or email Christian 48 hours ahead for a new time; to cancel, call him and he works it out.
- Guests must be 18 or older, or come with a parent or guardian.
- Gift certificates are $249 and $498, with no expiry, and can pay at booking.
- The site launches with stock photos in place of Christian's; his own replace them when they arrive.
- Email is sent from hello@jewelrycreationstudios.com; notifications go to Christian's Choice Jewelers mailbox.
- site-template has the same contact form bug (a form without business, tools or website never saves its Sheet row) and needs the same fix.

## Last run: contact form Sheet row fix (2026-12-03)

Grant asked for a fix on the launch PR (#14). One Opus session, test first, then review-code and review-security on
the fix. No review-a11y or design critique: nothing visible changed.
- **Bug:** on the preview, contact notes were emailed but the Sheet said "NOT saved". This site's contact form has no
  business, tools or website fields, so `validateContact` (`src/lib/contact-validation.ts`) returned them as
  `undefined`; the Sheet row carried `null`, and the Apps Script refuses any cell that is not text.
- **Fix:** `validateContact` now returns "" for a text field the form does not have. A new Worker test uses a fake web
  app that refuses non-text cells like the real one; two older tests that expected `null` now expect "". The
  notification email, the automatic reply and the Pipeline lead already skip empty answers, and the tests check none
  prints "undefined". The Apps Script and the secrets are unchanged.
- **Moved:** the launch PR run's section to `docs/history/STATUS-history.md`, unchanged.

| Measure | This run |
|---|---|
| Wall-clock time | about 30 minutes to the push |
| Commits | 1 (this STATUS included) |
| Time in checks | about 3 minutes: the two test files 3 times, `check:fast` once, `check` once |
| Time waiting on CI | not counted here: CI runs after this commit is pushed; the result is in the summary to Grant |
