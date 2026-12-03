# Status: Jewelry Creation Studios

Business priorities live in the Google Doc "00 Huston Logic: Source of Truth"; this file is the repo's status.
How sites are built: `docs/PROCESS.md`. Rules for keeping this file: CLAUDE.md, "Status and source of truth", and the
caps in `docs/PROCESS.md` (max 150 lines; current state, Needs Grant, For the master and the last run only). The
template's own earlier status, unchanged: `docs/history/STATUS-history.md`.

## Current state

- **Site:** jewelrycreationstudios.com, a client site of Christian Watts (Choice Jewelers), made from
  `huston-logic/site-template`. Repo `huston-logic/jewelry-creation-studios`, "Protect main" ruleset active, auto-merge allowed.
- **Built:** ten pages in the approved "Final 1 · Gallery" design (`docs/STYLE-GUIDE.md`), plus `/cart`. Words:
  `incoming/copy-deck.md`; voice `docs/VOICE-GUIDE.md`. This site's own blocks are in `src/site-blocks/`.
- **Google rating:** 4.9 and 90 reviews (Choice Jewelers'), on Home; update `src/content/google-rating.json`. Never in structured data.
- **Off:** bookings (`booking: null`, `taking: false`), payments (`payments: null`), gift certificate sales (`selling: false`).
  Tags (GA4, Google Ads, Meta) have no IDs.
- **Prices (merged, PR #12):** final, never "about" or "estimate". A design's price is materials (its metal and stone
  amounts, `pricing.json`) + the $249 workshop fee per ring + sales tax of 8.2% on materials only (`taxRate`), shown
  itemized in cents on the design page and in emails. Cards show the materials range. `/designs` sorts by Featured,
  price and carat weight, and filters by Metal, Stone type, Budget, Style, Motif, Good for and How many stones.
- **Cart and booking (open PR, FR-25 part 2):** Add to cart on each design (up to 6 rings, browser storage), a header
  count, `/cart`, and "Questions about this design? Ask Christian" (email or phone) in place of the quote request and
  "Book this design". `/book` books from the cart: people (1 to 6), sessions (two if any ring has stones), contact,
  then the amount now: workshop fees only, in full, or between; the balance is due 3 days before the first session.
  The Worker recomputes and enforces every amount. All of it is built and tested with fakes; it goes live with PayPal.
- **Catalog:** 324 designs from Christian's export, each with its carat weight. How a future import computes the values:
  `docs/catalog-import.md`. The raw export stays in `choice-jewelers-catalog/` (git-ignored; it holds customer names).
- **Not live:** a merge into `main` deploys to the Worker's workers.dev address (noindex). The public domain still shows
  Squarespace's "Coming Soon" page; the domain, email and the other accounts are still to do.
- **Launch gate:** `npm run check:placeholders` fails on purpose: placeholders wait on Christian (now including the refund
  on cancellation), plus the stock photos. Booking numbers to confirm in `src/content/booking.json`: start times (11 AM to
  7 PM), the 30-minute gap, 90 days ahead and Christian's holiday dates.
- **Pages that wait on a switch:** `/book` has no booking block and `/gift-certificates` no gift card block until booking
  and payments are on (the content check refuses them before). Do not point the domain here until then.

## Needs Grant

In order. Every step here is an account, a secret, DNS, money or a decision, so it is yours.

1. Read the FR-25 part 2 PR (cart, booking and payment) and merge it when its required checks are green. Its "Needs your
   eyes" line lists the CI and copy changes (Lighthouse now also audits `/cart`, as a noindex page like `/blocks`).
2. Confirm with Christian: the 8.2% tax rate on materials only, the "introductory" $249 fee, the refund on cancellation
   (`[[Refund on cancellation: Christian to confirm]]`), and the prices (D-32's 10K amount of $249 looks high; sterling
   silver with no stones is $0 materials).
3. Hosting: Workers Builds is connected; check its settings and the first deploy against `docs/HOSTING.md`,
   `docs/LAUNCH-CHECKLIST.md` section A and `docs/pipeline/gate3-deploy-ops.md`.
4. Domain: point jewelrycreationstudios.com's nameservers at a Cloudflare zone, add the Worker route, and make www redirect
   to the bare domain. The registration stays in Christian's name (`docs/LAUNCH-CHECKLIST.md`, PROCESS rule 13).
5. Email: `RESEND_API_KEY` (the From domain is verified). Mail goes to christian@choiceji.com (`docs/SECRETS.md`).
6. Turnstile: set the secret `TURNSTILE_SECRET_KEY` (`docs/pipeline/contact-form.md`, `docs/SECRETS.md`).
7. Google Sheet and Apps Script: the tabs Submissions, Preview, Forms, Forms preview, Gift cards and Gift cards preview,
   Bookings and Bookings preview, each with its header row; set `SHEET_WEBHOOK_URL` and `SHEET_WEBHOOK_SECRET`.
   - The Bookings and Bookings preview tabs now take 29 columns. Their header row (row 1, plain text), A to AC:
     `Booked (UTC) | Service | Sessions | Party size | Name | Email | Phone | Paid | Due later | Stripe reference | Catalog item | Came from | Campaign | Click ID | First seen (UTC) | Days to note | Status | Notes | Paid by card | Paid by certificate | Rings | Materials | Workshop fees | Sales tax | Total | Paid now | Gift codes used | Balance | Balance due by`
     If the tabs already have 20 headers, add the last nine (U to AC) after "Paid by certificate".
   - Paste the new `docs/apps-script/contact-sheet.gs` over the old code (it now accepts 30 columns) and deploy a new
     version: Deploy, Manage deployments, the pencil, Version: New version, Deploy. The web app URL stays the same.
8. Google Calendar for bookings: service account, share the calendar, a test calendar, the IDs into `booking` in
   `site.config.ts`, `GOOGLE_SERVICE_ACCOUNT_KEY`, then a test booking (`docs/BOOKING.md` sections 3 and 4).
9. PayPal (`docs/PAYMENTS.md`, "PayPal" and "Partial payments"). Needs steps 7 and 8 first. In order:
   1. Christian has a verified PayPal Business account with his bank linked, with "PayPal account optional" on (live and sandbox).
   2. PayPal Developer Dashboard, as Christian: a Merchant app on the Sandbox tab and one on the Live tab.
   3. Worker secrets `PAYPAL_CLIENT_ID` and `PAYPAL_CLIENT_SECRET`: live for production, sandbox for previews.
   4. Sheet tabs `PayPal orders` (+ preview): `Reference | PayPal order | Started (UTC) | State | Details | Steps`;
      `Gift card uses` (+ preview): `When (UTC) | Code | Used | Given back | For | Entry | Details`; `Gift cards` gets a
      17th header, `Works until` (keep those tabs at least 17 columns wide).
   5. The switch-on PR (I can make it when you say go): `payments: { provider: "paypal", currency: "usd" }` and
      `giftCardRedemption: true` in `site.config.ts`; `npm run sync:config`; `npx wrangler types
      worker/worker-configuration.d.ts`; the `booking` block on `/book` and the `gift-card` block on `/gift-certificates`;
      `taking` on in `booking.json`, `selling` on in `gift-cards.json`. The `/book` page already says "Enter its code at
      checkout", which is true only once `giftCardRedemption` is on, so switch both together.
   6. The sandbox walk on that PR's preview (`docs/PAYMENTS.md`), now also: a cart of two rings, fees only, then Christian
      sends the PayPal request for the balance from his email's line; a full payment; a certificate covering the fees.
   7. One real purchase on the live site as a guest; refund it in PayPal and note it on the Sheet.
10. Tag IDs: GA4, Google Ads and the Meta Pixel in `site.config.ts`, then the privacy page (`docs/TRACKING.md`).
11. Christian: every placeholder, the booking numbers above, the copy and tagline, the Google rating and count.
12. Photos from Christian to replace the three stock photos (sizes in `docs/BLOCKS.md`).
13. The privacy wording with Christian (`docs/TRACKING.md`); it should mention the cart is kept in the visitor's browser
    and that a booking asks how many people are coming. Decide whether choice-jewelers.com links here.
14. Optional, later: the owner's chat editor (its price tools still show totals before tax; see "For the template") and
    Cloudflare Web Analytics.

## For the master

- The approved Gallery design is built on all ten pages of Jewelry Creation Studios.
- Payments will be PayPal: Christian's own account, guests pay by card without a PayPal account, the Google Sheet is the only record.
- Prices are final: materials (metal and stones) plus a $249 workshop fee per ring (introductory) plus 8.2% sales tax on materials only.
- Customers choose designs into a cart (up to 6 rings) and book from it; party size (1 to 6 people) is separate from rings.
- To book, customers pay at least the workshop fees; materials and tax are due 3 days before the first session, by PayPal request from Christian.
- If the balance is not paid in time, the customer keeps what they paid and the session may move; refunds on cancellation wait on Christian.
- Questions about a design go to Christian through a short form that takes an email or a phone number.
- A gift certificate can pay part or all of what is due now once payments are on; it is built and off.
- Gift certificates are $249 (one workshop) and $498 (workshop for two), with no expiry.
- 324 designs are imported and live, sortable by price and carat weight, with metal, stone type and budget filters.
- Email is sent from hello@jewelrycreationstudios.com; notifications go to Christian's Choice Jewelers mailbox.
- Stock photos stand in for Christian's; the site cannot launch while any remain.

## Last run: FR-25, final prices, cart, booking and payment (2026-12-02)

Grant away; one Opus session ran superpowers subagent-driven development: Sonnet implementers, a review per task, Opus
for the money-critical task and the final reviews, then review-code, review-a11y and review-security once per PR.
- **PR #12, merged (squash):** final itemized prices, materials ranges, sorting and filters, carat weights, import docs.
  Required checks green: `check`, `a11y`, `lighthouse`, `dependency-review`, CodeQL (`change-report` pending, not required).
- **PR (FR-25 part 2), open, not merged (Grant merges):** cart, Ask Christian, booking from the cart with partial payment,
  the Worker's amount checks, the 29-column Bookings row, emails, thank-you page, terms, docs. Local before opening: `npm
  run check` green (1,913 + 680 tests), full a11y suite 380 passed, Lighthouse green on `/`, `/designs/51591`, `/cart`,
  `/book`. Its GitHub checks run after this commit; the run's report gives their result.
- Hand check of 5 designs against the export (51591, CRG011, D-32, DC LR-0195, PR-543): all match; in PR #12's body.

### Calls I made

- Tax is rounded per ring and summed; the workshop fee is each design's base price ($249), never taxed.
- "Stones" (how many) became "How many stones"; the budget filter is called "Budget". With a metal or stone type
  chosen, a budget matches when the cheapest chosen combination is under it.
- D-32 shows "$0 to $1,408" (silver is $0 by Grant's Nov 30 call). The workshop page's "about $250" example stays (page copy).
- The template's example catalog filter `size` became `piece-size`: a filter id may no longer equal a price option's id.
- `/cart` is a noindex code page; Lighthouse audits it like `/blocks` (no SEO bar, every other bar unchanged), because
  a noindex page fails Lighthouse's "is crawlable" check by design. On phones the cart link is in the menu panel.
- A card charge of 1 to 49 cents is impossible (PayPal and Stripe minimum): when a certificate would leave that, it
  applies slightly less so the remainder is 0 or at least 50 cents.
- Bookings may give an email or a phone (at least one). Phone only: no customer email; Christian's note says to call.
- Customer emails never repeat what the customer typed (ring sizes stay in Christian's email, the Sheet and the calendar).
- The template's service-picker booking flow keeps its browser tests on a new preview-only page, `/blocks/booking-services`.
- Copy changed to match the new rules: `/questions` "When do I pay?", the workshop page and the booking policy no longer
  say materials are paid at the studio; full payment is required when the first session is 3 days away or less.
- PR 2 was started from PR 1's branch while PR 1's checks ran, then rebased onto `main` after it merged.

### For the template

- The itemized price (`src/catalog/final-price.ts`: materials, a fee per unit, tax on materials at `taxRate`, integer cents).
- Option-aware sorting and filters (`src/blocks/catalog-browse.ts`) and the `budgets` and `cartMax` settings.
- The cart (`src/cart/`, `/cart`, `CartCount`), the form-level `oneOf` (email or phone) rule, and booking from a cart
  with partial payment (`booking.json` `cart`, `payNow`, `cartGiftSplit`, the 29-column Bookings row).
- The owner chat editor's price tools still show totals before tax (`worker/editor/price-impact.ts`, `read-tools.ts`).

| Measure | This run |
|---|---|
| Wall-clock time | about 3 hours 45 minutes to opening PR 2 (19:50 to 23:35), plus its CI |
| Commits | PR #12: 12 on the branch, squashed into 1; PR 2: 18 (this STATUS included) |
| Time in checks | about 2 hours, mostly inside subagents run back to back: `check:fast` before every commit, `check` 4 times, the full a11y suite 5 times (about 10 minutes each), local Lighthouse 4 times |
| Time waiting on CI | 0 idle: PR #12's 11 minutes of CI ran while PR 2's first two tasks were built |
