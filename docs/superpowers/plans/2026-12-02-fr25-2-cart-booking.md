# FR-25 PR 2: cart, booking and payment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A browser cart of rings, booking from the cart, and a customer-chosen payment between the workshop fees and the full total, with the Worker recomputing and enforcing every amount.

**Architecture:** Pure import-free modules in `src/cart/` (cart storage, totals, payment rules) shared by the browser and the Worker, built on PR 1's `src/catalog/final-price.ts`. The booking flow gets a cart mode (`booking.json` `"cart": true`): the cart replaces the service and unit picker, the Worker reads `cart` and `payNow` from the checkout body, recomputes from `/catalog.json`, and books `dueNow = payNow + gift applied`, `dueLater = total - dueNow`. All new client code loads on demand.

**Tech Stack:** Next.js static export, strict TS, Tailwind v4 tokens, Cloudflare Worker, `node --test`, Playwright + axe, PayPal/Stripe fakes in the Worker tests.

**Spec:** `docs/superpowers/specs/2026-12-02-fr25-final-prices-cart-design.md` (PR 2 part). Booking facts: `.superpowers/sdd/booking-map.md`.

## Global Constraints

- The browser never decides an amount. The checkout body carries `payNow` (cents, the card part) only as a request; the Worker recomputes the range and refuses anything else (409 `amount_refused`). No price/amount/total keys besides `payNow`.
- Workshop fee per ring = the design's base price ($249). Tax 8.2% (`pricing.json` `taxRate`) on materials only, per ring, half-up; cart tax = sum of ring taxes.
- Minimum now = rings x fee - gift applied (not below 0). Full = total - gift applied. Balance due = first session's local date (site time zone) minus 3 days; on or before today: full required.
- Cart: `localStorage` key `jcs-cart`, every access in try/catch; max rings = `cartMax` in `src/content/catalog.json` (6). No accounts.
- Payments stay off (`payments: null`, `taking: false`). Copy only in `src/content/`. Tokens only. No new dependency.
- Terms (one constant, `src/content/terms.ts`, used everywhere): "To book, you pay the workshop fee for each ring. Your materials and sales tax are due at least 3 days before your first session, because that's when Christian orders your metal and stones. You can pay it all now, or he'll email you a PayPal link for the balance. If it isn't paid in time, you keep what you've paid, but your session may need to move to a new date. Christian is happy to work that out with you." Refunds: "[[Refund on cancellation: Christian to confirm]]".

## Review Focus

- A cart whose design was archived or whose option lost its amount: shown as "no longer available", excluded from totals, and the Worker refuses the checkout (409 `changed`).
- `payNow` of 24899 for one ring, 1 cent over full, a float, a string, or missing: refused, nothing held or charged.
- Gift balance larger than the fees, or larger than the total: minimum 0, full 0 (gift-only path), never negative.
- First session 3 days away exactly (due today): full required; 4 days away: partial allowed. Time zone is the site's, not UTC.
- Storage blocked (Safari private mode, quota): cart degrades to empty with no crash; header count hidden.

---

### Task 1: Cart core (TDD)

**Files:** Create `src/cart/cart.ts`, `src/cart/totals.ts`, `src/cart/payment.ts` and a `.test.ts` beside each (import-free; `.ts` imports). Modify `src/content/catalog.json` (`"cartMax": 6`), `src/catalog/schema.ts` + `validate.ts` (`cartMax` 1..20 whole), `src/catalog/data.ts` (items gain `photo: string | null`, the cover's card path via `cardPathFor`, for `/cart`), worker/editor tests that enumerate settings keys.

**Produces:**
- `CART_KEY = "jcs-cart"`, `CART_EVENT = "hl-cart-change"`; `type CartRing = { id: string; item: string; options: Record<string, string>; ringSize: string }`
- `parseCart(raw: unknown, max: number): CartRing[]` (drops malformed rings, ids/slugs must match `ID_RE`-like slugs, ringSize trimmed to 40 chars, keeps the first `max`)
- `addRing(rings, ring: Omit<CartRing,"id">, max, id: string): { ok: true; rings } | { ok: false; reason: "full" }`; `removeRing(rings, id)`; `setRingSize(rings, id, size)`
- `readCart(storage: Storage | null, max): CartRing[]` and `writeCart(storage, rings): boolean` — every access in try/catch; `writeCart` dispatches `CART_EVENT` on `globalThis` when it can
- `type CartTotals = { lines: { ring: CartRing; result: Itemized }[]; stale: CartRing[]; materialsCents; feesCents; taxCents; totalCents; hasStones: boolean }`; `cartTotals(rings, data: Pick<CatalogData,"items"|"pricing">): CartTotals` (a ring whose item is gone or whose options no longer price is `stale`, never priced; `hasStones` = any priced ring whose item's options include `"stones"`)
- `paymentRange(totals, giftAppliedCents): { minCents; maxCents }` = `max(0, fees - gift)`, `max(0, total - gift)`
- `balanceDueDate(firstStartMs: number, timeZone: string): string` ("YYYY-MM-DD" = local date of the first session minus 3 days); `fullRequired(dueDate: string, nowMs: number, timeZone: string): boolean` (true when dueDate <= today's local date)
- `judgePayNow(payNowCents: unknown, range, full: boolean): { ok: true; cents: number } | { ok: false }` (integer, min..max; when `full`, must equal max)
- [ ] Step 1: tests: 51591 (14K + lab) + d-32 (silver) → materials 252300, fees 49800, tax 20689, total 322789; a removed slug is stale; gift 10000 → min 39800 max 312789; gift 60000 → min 0; gift above total → 0/0; due date for a 2026-12-20 10:00 America/Denver session is "2026-12-17"; fullRequired on 2026-12-17 true, on 2026-12-16 false; judgePayNow refuses 24899 for one ring, max+1, 1.5, "100", undefined, and a partial when full; parseCart caps at 6 and survives junk; readCart with a throwing storage returns []. RED, implement, GREEN, `npm run check:fast`, commit.

### Task 2: "Ask Christian" form (email or phone)

**Files:** `src/forms/schema.ts`, `src/forms/validate.ts` (+ tests): a form may set `oneOf: [["email","phone"]]` — at least one of the listed fields answered; error text per group in the form file. `src/content/forms/quote.json`: name "Question about a design"; fields name (required), email (optional), phone (optional), message "Your question" (required); `oneOf` email/phone ("Please add an email or a phone number so Christian can reply."); button "Send my question"; thanks "Thanks. Christian will get back to you soon." `worker/quote.ts`: subject "Question about <design> from <name>"; the visitor's copy email only when an email was given; the Sheet row and Christian's email carry the design, the chosen options and the itemized lines. `QuoteBuilder.tsx`: drop "Request this quote"; under the price, a small link-styled button "Questions about this design? Ask Christian" (`aria-expanded`) opens the form in place. `CatalogItemView.tsx`: drop the "Book this design" button. Copy in `src/content/catalog.ts`.
- [ ] Tests: validate refuses neither email nor phone, accepts either; worker test: phone-only question saves the row and Christian's email, sends no visitor email; the email body has no "estimate". a11y: the link opens the form, focus moves to its heading. Commit.

### Task 3: Add to cart, header count, /cart, terms

**Files:** Create `src/content/terms.ts` (`bookingTerms`, `refundLine`, `ringSizeHint: "Not sure? Christian confirms it before your session"`), `src/components/hl/AddToCart.tsx` (client, loaded through `on-demand.tsx`), `src/components/site/CartCount.tsx` (client, tiny, no imports beyond `src/cart/cart.ts`), `src/components/hl/CartView.tsx` (client, on demand), `src/app/(site)/cart/page.tsx` (noindex, `pageMetadata`), modify `QuoteBuilder.tsx` (the main button becomes "Add to cart" carrying the chosen options; after adding: "Added. View your cart (N)" link; at the cap: "Your cart holds 6 rings."), `SiteHeader.tsx`, `src/lib/routes.ts` (`/cart` in `auditRoutes` and `noindexRoutes`, not the sitemap), `CatalogItemView.tsx` (terms under the button).
- `/cart`: empty → "Your cart is empty." + link to /designs. Else one row per ring: card photo, name (links to the design), options, a ring-size text field (label "Ring size", hint), the itemized price, "Remove" (button named "Remove <name>"); totals (materials, workshop fees, tax, total); terms; "Book your sessions" link to /book. Prices from `/catalog.json` + `cartTotals`; stale rings say "This design is no longer available" and are left out of totals.
- [ ] Tests: a11y on /cart (seed `localStorage`), empty state, remove moves focus to the next ring or the heading, ring size persists, header count updates; Lighthouse covers /cart through `auditRoutes`. Commit.

### Task 4: Worker: book from the cart (TDD)

**Files:** `src/booking/schema.ts` + `validate.ts` (`BookingSettings.cart?: { withStones: string; withoutStones: string }`, ids must be live services), `src/content/booking.json` (`"cart": { "withStones": "workshop-with-stones", "withoutStones": "workshop-without-stones" }`), `src/booking/api.ts` (`CheckoutRequest.cart?`, `payNow?`), `worker/booking/checkout.ts`, `worker/booking/metadata.ts`, tests in `worker/booking-cart.test.ts` (PayPal fakes as `worker/paypal.test.ts`).
- With `settings.cart`, the body must carry `cart` (1..cartMax rings) and `payNow`; without it they are refused as unknown keys. The Worker loads `/catalog.json`, runs `cartTotals`: any stale ring → 409 `changed`; `service` must be the derived one (stones → `withStones`) → else 400 `rejected`; party = people (service party range). Gift as today (`giftApplied` checked with `redeemSplit`). `due = payNow + giftApplied`, `later = total - due`; `judgePayNow` with `paymentRange(totals, giftApplied)` and `fullRequired(balanceDueDate(starts[0]))` → else 409 `{ kind: "amount_refused", minCents, maxCents, full }`, nothing held or charged.
- Metadata: rings as compact JSON in `rg0..rg3` (480-char chunks), `due_by`, `mat`, `fees`, `tax`. `parseBooking` reads them back.
- [ ] Tests: min, full and another amount accepted (PayPal order value = payNow); tampered payNow (fee - 1 cent, total + 1, float, string) → 409 and no PayPal order, no hold; stale slug → 409; wrong service → 400; gift covering part of the fees; gift covering all fees (payNow 0, gift-only path); session 3 days away requires full; cart over cartMax refused. Commit.

### Task 5: Booking flow: cart mode

**Files:** `src/components/hl/BookingFlow.tsx`, `src/components/hl/booking/*` (new `CartSummary.tsx`, `PaymentChoice.tsx`), `src/lib/booking-flow.ts` (Resume carries cart + payNow), `src/content/booking.ts`, `src/content/forms/booking.json` (drop `people`, `design`, `ring-size`; email and phone optional with `oneOf`), `src/lib/booking.ts` (showcase uses the site's settings when `cart` is set), `tests/a11y/booking.spec.ts`.
- Empty cart: "Designs come first, because Christian orders your metal and stones ahead of your sessions." + link "Choose your designs" (/designs). With a cart: rings and totals → "How many people are coming?" (1 to 6, the party stepper) → sessions (service from the cart) → contact (name; email or phone) → gift code ("Have a gift certificate? Enter its code at checkout; its value comes off what you pay now.") → payment radios "Workshop fees only $X", "Pay in full $Y", "Another amount" (a cents-aware number field, min..max) with the due-date line "The balance is due by <date>." or, when full is required, "Your first session is less than 3 days away, so the full amount is due now." → terms → pay button. Posts `cart` and `payNow`; handles `amount_refused` and `changed`.
- [ ] a11y tests on the showcase with a seeded cart: each step, the three amounts, another amount out of range, full-required message, no price keys besides `payNow` in the body. Commit.

### Task 6: Records, emails, thanks

**Files:** `worker/booking/ledger.ts` (cart rows: A..T as today, S/T always present, then U Rings (one line each: "51591, 14K gold, Lab-grown diamonds, size 7"), V Materials, W Workshop fees, X Tax, Y Total, Z Paid now, AA Gift codes used, AB Balance, AC Balance due by), `docs/apps-script/contact-sheet.gs` (`MAX_COLUMNS = 30`), `worker/booking/emails.ts`, `src/content/booking-emails.ts` (customer: rings, totals, paid now, balance and due date, terms, refund line; Christian: "Send a PayPal request for $<balance> by <date>" when balance > 0), `src/components/hl/BookingThanks.tsx` (balance line + terms), `worker/booking/events.ts` (rings in the calendar description). Tests pin the exact header row and both email lines. Commit.

### Task 7: Content and docs

`src/content/pages/questions.json` (a "Paying for your booking" question with `bookingTerms` wording and the refund placeholder), `src/content/pages/book.json` (designs-first line; the gift line), `docs/BOOKING.md`, `docs/PAYMENTS.md`, `AGENTS.md` (cart and partial payment; `src/cart/*.ts` and `content/terms.ts` on the Worker's import list). Commit.
