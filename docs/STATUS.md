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

0. Optional: copy in the split accessibility job (owner-only file) for more headroom. On one runner the suite hit
   Playwright's 10 minute cap on the launch PR; it now runs on two workers in CI (`playwright.config.ts`), which is
   enough today. The proposal runs three parallel shards and keeps the one required check named `a11y`
   (`docs/proposals/ci.yml.proposed`; the copy commands are in the PR). The ruleset does not change.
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
- Payments are PayPal, in Christian's own business account (Christian Tyler Designs), which is the name on customers' statements.
- Guests pay by card without a PayPal account; the Google Sheet is the only record.
- Prices are exact to the cent from Christian's export, plus a $249 workshop fee per ring and 8.2% sales tax on materials only.
- Three entry prices differ from the export on purpose: D-32 in 10K gold at $249, D-32 and DR-6658 in sterling silver at $0.
- Customers choose designs into a cart (up to 6 rings) and book from it; party size (1 to 6 people) is separate from rings.
- To book, customers pay at least the workshop fees; materials and tax are due 3 days before the first session.
- Changing a date: call or email Christian 48 hours ahead for a new time; to cancel, call him and he works it out.
- Guests must be 18 or older, or come with a parent or guardian.
- Gift certificates are $249 and $498, with no expiry, and can pay at booking.
- The site launches with stock photos in place of Christian's; his own replace them when they arrive.
- Email is sent from hello@jewelrycreationstudios.com; notifications go to Christian's Choice Jewelers mailbox.

## Last run: the launch PR (2026-12-03)

Grant away; one Opus session, superpowers executing the plan inline, one Sonnet subagent for the logo in its own
worktree, then review-code, review-a11y and review-security once on the whole branch.
- **Launch PR, open, not merged (Grant merges after the sandbox walk):** prices to the cent with `check:prices`, final
  wording, calendar, PayPal, gift certificates and redemption switched on, the Christian Tyler Designs line, the logo,
  the change report's design sample, and a fix for the `a11y` test that failed on `main` since #13 (a gift certificate
  message shown twice). GitHub on the last run: `check`, `lighthouse`, `dependency-review`, CodeQL, `change-scope`,
  `change-report` (3m43s, no longer timing out) and Workers Builds pass. `a11y` hit the 10 minute cap on one worker, so
  CI now runs it on two. The gift certificate's redeem wording (site, emails, PDF) now sends people to checkout on `/book`.

### Calls I made

- The export named in the request (`incoming/airtable/Rings-Export-2026-12-02.csv`) did not exist; the only export is
  `choice-jewelers-catalog/Rings-Export.csv` (Nov 30), copied to that name. 1,244 amounts were rounded (not 1,212);
  none by more than 50 cents.
- Card ranges round their low end down and their high end up to whole dollars (51591 shows $407 to $4,589).
- `check:placeholders` failed on the 14 stock photo uses too; a recorded approval list lets them launch, and any other
  stock photo still fails.
- The privacy page uses the no-tags cookie sentence and no longer mentions Google or Meta tools, because none load.
- The booking block's heading is "Your booking" and the gift card block's "Choose a gift certificate" (the deck has none).
- The logo: `brand.json` points at a WebP stacked lockup (the template accepts only uploads, and the certificate needs a
  raster); the header and footer use the SVGs in `public/brand/`. No web manifest exists, so no 192 and 512 icons.
  There is no 1200x630 file in the set, so the generated `/og.png` now carries the lockup. No email has a logo slot.
- Tests that used the committed settings as their "off" fixture now build their own, so they judge the rules whatever
  the site's switches are.
- Grant's new redeem wording is in `gift-cards.json`; the PDF still fits at full size (two lines). `booking.json`'s
  `giftCardLine` keeps the old words, but this site's cart booking never shows it.

| Measure | This run |
|---|---|
| Wall-clock time | about 1 hour 15 minutes (16:07 to 17:22), CI included |
| Commits | 14 on the branch (this STATUS included) |
| Time in checks | about 25 minutes: `check:fast` before every commit, `check` once, the full a11y suite once (2 minutes locally) and the booking and cart specs 3 times, Lighthouse on 13 pages (7 minutes) |
| Time waiting on CI | about 35 minutes: GitHub queued the first runs late, then one full run (`a11y` 12m42s, `lighthouse` 10m34s) |
