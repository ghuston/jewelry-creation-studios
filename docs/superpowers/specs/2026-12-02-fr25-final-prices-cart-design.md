# FR-25: final prices, sorting and filters, a cart, booking payment rules

Requested by Grant on 2026-12-02 for Jewelry Creation Studios. Decisions are Grant's; the build calls made while he was
away are listed under "Calls I made" in `docs/STATUS.md`. Two PRs, in order.

## Rules for both PRs

- The workshop fee is $249 per ring, an introductory price (copy may say so). Each ring is one fee.
- Sales tax is 8.2%, on materials only, never on the workshop fee. The rate is a setting (`pricing.json`), not code.
- Prices are final. No "About" or "Estimate" wording anywhere: cards, design page, forms and emails.
- A final amount is shown with cents. Ranges may be whole dollars.
- The browser never decides an amount. The Worker recomputes every price, tax and total from the catalog and
  `pricing.json`, and refuses a mismatch.
- Pages stay fast: new client code loads on demand (as PR #10). Lighthouse stays green.
- Payments stay off (`payments: null`, booking `taking: false`); build and test with the existing mocks.

## PR 1: prices, sorting, filters (no money flow changes)

1. Design page: the "Price range" row reads "Price range (before workshop fee and tax)", from the cheapest metal plus the
   cheapest stone to the most expensive metal plus the most expensive stone, from the design's own amounts. No stones:
   metal only.
2. Design page price box: an itemized final price for the chosen options: Materials (<metal>, <stones>); Workshop fee (per
   ring) $249.00; Sales tax (8.2%, materials only); Total. Tax rounds half-up to the cent. "[[Christian to confirm the tax
   line]]" goes.
3. `/designs` cards show the materials range (for example "$189 to $1,766"). One line above the grid: prices shown are for
   materials; the workshop fee ($249 a ring) and sales tax are added at checkout.
4. Sorting: Featured (default, the catalog's order), Price: low to high (by the lowest price), Price: high to low (by the
   highest price), Carat weight: most first (total carat weight from the import data, stored in the catalog files).
5. Filters: "Metal" and "Stone type" with the design page's choices. The old "Stones" filter (how many stones) is renamed
   so it cannot be confused with Stone type. "Price range" becomes a budget filter: "Materials under $500 / $1,000 /
   $2,000". A chosen metal and/or stone type limits the card prices, the budget filter and the price sorts to those
   options. A Stone type filter hides designs with no stones.
6. The catalog-import mapping doc computes these values the same way; 5 designs checked by hand against the export.

## PR 2: cart, booking and payment (open the PR, do not merge)

7. Cart: "Add to cart" on the design page carries the chosen metal and stones; the same design can be added more than
   once; the header shows the count; `/cart` lists each ring (photo, name, options, itemized price), removes a ring,
   shows totals and leads to booking; each ring has a ring-size field ("Not sure? Christian confirms it before your
   session"). Browser storage in try/catch, no accounts, a cap of 6 rings as a setting.
8. "Book this design" and "Request this quote" go. In their place: "Questions about this design? Ask Christian", a short
   form (name, email or phone, message) that sends the design and chosen options to Christian's inbox and the Sheet,
   through the quote plumbing.
9. `/book`: empty cart says designs come first because materials are ordered ahead, with a link to `/designs`. With a
   cart: rings and totals, party size (1 to 6, separate from rings), sessions (two if any ring has stones, else one),
   contact details (email or phone, at least one), payment.
10. Payment: minimum is rings x $249 less gift certificate codes (FR-20; the Sheet is the ledger for PayPal). Choices:
    "Workshop fees only $X", "Pay in full $Y", "Another amount" (between the two). Balance due date: first session date
    minus 3 days; if that is today or earlier, the full amount is required and the page says why.
11. The terms (wording in the request) on the design page near Add to cart, `/cart`, `/book`, the thank-you page, the
    customer's email and `/questions`. Refunds stay `[[Refund on cancellation: Christian to confirm]]`. The `/book` gift
    line: have a gift certificate? Enter its code at checkout; its value comes off what you pay now.
12. The Bookings row gains: each ring (design, metal, stones, ring size), materials, workshop fees, tax, total, paid now,
    gift codes used, balance, balance due by. Christian's email: "Send a PayPal request for $<balance> by <date>".
13. Tests: pricing math (tax rounding, several rings, a code covering part or all of the fees, the due-date rule), a
    tampered amount refused, the cart's limits, a11y and lighthouse on `/cart` and `/book`.
