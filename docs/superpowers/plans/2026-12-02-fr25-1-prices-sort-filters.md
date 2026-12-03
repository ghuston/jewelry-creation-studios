# FR-25 PR 1: final prices, sorting, filters Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Final itemized prices on the design page, materials ranges on `/designs`, four sorts and option-aware Metal, Stone type and budget filters.

**Architecture:** One new import-free module `src/catalog/final-price.ts` does all money math in integer cents (browser and Worker share it). One new import-free module `src/blocks/catalog-browse.ts` holds the island's sort and option-aware filter rules. The server writes each card's amounts and carats as `data-` attributes; the filter island (already loaded on demand) reads them.

**Tech Stack:** Next.js static export, strict TS, Tailwind v4 tokens, `node --test` (`npm run test:worker`), Playwright + axe.

**Spec:** `docs/superpowers/specs/2026-12-02-fr25-final-prices-cart-design.md` (PR 1 part)

## Global Constraints

- Money math in integer cents. Tax = materials cents x rate, rounded half-up to the cent; never on the workshop fee.
- Tax rate is `taxRate` in `src/content/pricing.json` (8.2, a percent). No rate literal in code.
- A final amount shows cents (`$2,978.89`); ranges show whole dollars (`$189 to $1,766`). No "About" or "Estimate" wording.
- Copy lives in `src/content/catalog.ts` / content JSON, never inline in JSX. Tokens only; no hex. No new dependency.
- Every client component change stays inside the existing on-demand island (`src/components/hl/on-demand.tsx`).
- `npm run check:fast` before each commit. Commit messages end with the Co-Authored-By line from the session.

## Review Focus

- A design with no stones (d-32): range is metal only; Stone type filter hides it; tax on silver at $0 materials is $0.00.
- An item without amounts (the template example catalog on `/blocks`): cards and builder still render, no crash, no "About".
- Old filter ids in an address (`?price-range=over-2000&stones=no-stones`) are dropped, never break the page.
- Choosing a metal the design does not offer, or a stone type on a no-stone design: the card is hidden, not priced at $0.
- Sort changes keep DOM order = visual order (keyboard order follows the sort); "Show more" pages through the sorted list.

---

### Task 1: The money module (TDD)

**Files:** Create `src/catalog/final-price.ts`, `src/catalog/final-price.test.ts`. Modify `src/catalog/schema.ts` (`PricingTable.taxRate?: number`), `src/catalog/validate.ts` (taxRate 0 to 25, at most 3 decimals), `src/catalog/validate.test.ts`, `src/content/pricing.json` (`"taxRate": 8.2`; note becomes `"The workshop fee is an introductory price. Sales tax applies to materials only, never to the workshop fee."`).

**Produces:**
- `type ItemAmounts = Record<string, Record<string, number>>` (group id to choice id to whole dollars)
- `taxCents(materialsCents: number, ratePercent: number): number` — integer math: `Math.floor((c * Math.round(rate*1000) + 50000) / 100000)`
- `materialsRange(amounts: ItemAmounts, chosen?: Record<string, readonly string[]>): { low: number; high: number } | null` — per group min/max over offered choices (limited to chosen ones when that group has a non-empty chosen list); null when a chosen group leaves nothing offered for a group the item has; groups summed.
- `type Itemized = { choices: { group: string; label: string }[]; materialsCents: number; feeCents: number; taxCents: number; totalCents: number; taxRate: number }`
- `itemizedPrice(item: PriceItem, pricing: PricingTable, selection: Selection, slug: string): { ok: true; result: Itemized } | { ok: false; problem: string }` — uses `resolveSelection`; fee = `item.price.low` (must equal `high`, else fail); materials = sum of the piece's amounts for each chosen choice (a group without amounts fails); `taxRate` absent means 0.
- `formatCents(cents: number, currency: string): string` ("$2,978.89"); `formatWholeRange(range: {low;high}, currency): string` ("$189 to $1,766", or "$189" when equal).

- [ ] Step 1: Tests in `final-price.test.ts`: `taxCents(250, 8.2) === 21` (half-up), `taxCents(252300, 8.2) === 20689`, `taxCents(0, 8.2) === 0`; 51591 with 14K + lab: materials 252300, fee 24900, tax 20689, total 297889; d-32 sterling silver (metal only, $0): tax 0, total 24900; `materialsRange` 51591 all = {low: 256+152, high: 2366+2222}, chosen `{metal:["10k-gold"]}` = {low: 1141+152, high: 1141+2222}, chosen `{stones:["natural-diamonds"]}` on d-32 → null; range price item → `ok:false`; `formatCents(297889,"USD") === "$2,978.89"`; `formatWholeRange({low:189,high:1766},"USD") === "$189 to $1,766"`. Validator: taxRate 8.2 ok, -1 / 30 / 8.2345 rejected.
- [ ] Step 2: `node --test src/catalog/final-price.test.ts` fails (module missing). Step 3: implement. Step 4: passes; `npm run check:fast` passes.
- [ ] Step 5: Commit "Final price math: itemized materials, fee and tax in cents; taxRate setting".

### Task 2: Catalog data: carats, filter ids, budgets

**Files:** `src/collections/definitions.ts` (catalog field `carats: { kind: "number", label: "Total carat weight", min: 0, max: 100, required: false }`, allowing up to 3 decimals — add a `decimals` option to the number field kind and its validator if it accepts only whole numbers), `src/catalog/schema.ts` (`CatalogItem.carats?: number`; `CatalogSettings.budgets?: number[]`), `src/catalog/validate.ts` (budgets: 1 to 6 ascending whole numbers 1..1,000,000; a filter id may not equal a pricing group id — put that check where settings and pricing meet, `src/collections/site-validate.ts` or the content check), `src/content/catalog.json`, `src/content/pricing.json` (group `stones` name "Stone type"), all 324 `src/content/collections/catalog/*.json`, `docs/catalog-import-mapping.json`, `scripts/import-catalog.mjs` (+ test: reads a `carats` column into the field).

- [ ] Step 1: Failing tests: settings with `budgets: [500, 1000, 2000]` valid, `[1000, 500]` and `[0]` rejected; a filter `id: "metal"` beside pricing group `metal` rejected; an item with `carats: 1.01` valid, `-1` and `1.0001` rejected; the importer maps a `Carats` column.
- [ ] Step 2: Implement; then a one-off script in the scratchpad (not committed) that, for each catalog file, sets `carats` from `choice-jewelers-catalog/rings-clean.csv` (`carats_total`, matched on item `name` == `code`; slug = file name), renames filter key `stones` to `stone-count`, drops `price-range`. Every file must match; print any miss and stop.
- [ ] Step 3: `catalog.json`: filter `stones` becomes `{ id: "stone-count", name: "How many stones", values unchanged }`; delete `price-range`; add `"budgets": [500, 1000, 2000]`. Mapping JSON: `"stone-count": "Stones"`, drop `price-range`, add `"carats": "Carats"`.
- [ ] Step 4: `npm run check:fast` (check:content covers 324 files). Commit "Catalog: carat weights, How many stones, budgets; drop the price-range filter".

### Task 3: Design page: range row and itemized price box

**Consumes:** Task 1. **Files:** `src/components/hl/catalog-data.ts` (`materialsRangeOf(view, pricing): {low;high} | null`; `ItemView.carats: number | null`), `src/components/hl/CatalogItemView.tsx`, `src/components/hl/QuoteBuilder.tsx`, `src/content/catalog.ts`, `src/lib/catalog-view.test.ts`, `tests/a11y/catalog.spec.ts`.

- `catalogWords` gains: `rangeFact: "Price range (before workshop fee and tax)"`, `price: { heading: "Your price", materials: (labels: string[]) => \`Materials (${labels.join(", ")})\`, fee: "Workshop fee (per ring)", tax: (rate: number) => \`Sales tax (${rate}%, materials only)\`, total: "Total" }`. Remove `estimateTag`, `about`, `quote.estimateLabel`, `quote.estimateSpoken` and every "estimate" string (`pickToSee` → "Choose a design to see its price.", `noScript` → "To ask about a design, write to us from the contact page.").
- [ ] Step 1: Failing unit test: `materialsRangeOf` for 51591 = {low: 408, high: 4588}; d-32 = metal only. Implement, pass.
- [ ] Step 2: Facts list ends with the range row (`formatWholeRange`), when the range exists. Remove `EstimateTag`.
- [ ] Step 3: QuoteBuilder: replace the estimate paragraph with a `<dl>` of four rows (materials label uses the chosen choice labels in group order; amounts via `formatCents`); the Total row is `aria-live="polite"`. Items without a final price (no amounts) keep the range text via `formatWholeRange`, else "Price on request". The summary above the quote form shows the same four rows. Noscript box shows the default selection's itemized rows (server-rendered).
- [ ] Step 4: Update the a11y test at `catalog.spec.ts:339` to expect "Total" and "$" with cents and no "Estimate"/"About"; add one test: changing metal changes the Total text. `npm run check:fast`. Commit.

### Task 4: Cards, the grid line, the quote form and email words

**Consumes:** Task 1, 3. **Files:** `src/components/hl/CatalogCard.tsx`, `src/blocks/library/catalog/CatalogBlock.tsx`, `src/content/catalog.ts`, `src/content/forms.ts`, `src/content/forms/quote.json`, `worker/quote.ts`, `worker/quote.test.ts`, `src/blocks/library/catalog/definition.ts` (description wording).

- Card price = `formatWholeRange(materialsRangeOf(...))`, else the base range, else "Price on request", inside `<span data-price="">`. The `<li>` gains `data-amounts` (`metal=14k-gold:1715,18k-gold:2366;stones=lab-grown-diamonds:808` — encoder/decoder in Task 5's module) and `data-carats` ("1.01", empty when unknown).
- Line above the grid (`CatalogBlock`, before the filter bar): `catalogWords.materialsNote(fee)` = `` `Prices shown are for materials. The workshop fee (${fee} a ring) and sales tax are added at checkout.` `` with fee = `formatMoney` of the one base price all visible items share; omit the line when they differ.
- Quote form file: button "Send my question", reply subject "Your Jewelry Creation Studios price". `formWords.changed`: "...Reload the page to see the current price." `quoteSubject`: "Your price".
- Worker: `quoteLines` ends with the four itemized lines (`Materials (14K gold, Lab-grown diamonds): $2,523.00`, `Workshop fee (per ring): $249.00`, `Sales tax (8.2%, materials only): $206.89`, `Total: $2,978.89`), falling back to `Price: $X to $Y` for an item without amounts. Email intro "Here is the price you asked for."; drop the estimate disclaimer, keep `pricing.note`.
- [ ] Step 1: Failing worker tests: the 51591 14K + lab quote's lines contain exactly those four strings; no line contains "Estimate" or "About". Implement, pass, `npm run check:fast`, commit.

### Task 5: Sort and option-aware filters in the island (TDD)

**Files:** Create `src/blocks/catalog-browse.ts`, `src/blocks/catalog-browse.test.ts`. Modify `src/blocks/library/catalog/CatalogFilters.tsx`, `CatalogBlock.tsx`, `src/content/catalog.ts`, `tests/a11y/catalog.spec.ts`.

**Produces (catalog-browse.ts, import-free apart from `final-price.ts` and `catalog-filtering.ts`):**
- `encodeAmounts(a: ItemAmounts): string`, `decodeAmounts(s: string): ItemAmounts` (round-trip; junk → `{}`)
- `type SortId = "featured" | "price-low" | "price-high" | "carats"`; `SORTS: readonly SortId[]`; `parseSort(search: string): SortId` (`?sort=`; unknown → featured)
- `type BrowseCard = { values: CardValues; amounts: ItemAmounts; carats: number | null }`
- `optionFilters(groups: OptionGroup[]): FilterDef[]` (id = group id, name = group name, values = choices)
- `budgetFilter(budgets: number[], currency: string): FilterDef` (id `budget`, values `under-500` labelled "Materials under $500")
- `cardValues(card, selected, groupIds, budgets): CardValues` — the card's own values + for each group the choice ids it has amounts for + budget ids where `materialsRange(amounts, chosen).low < budget` (chosen = the selected values of the option groups)
- `browseCounts(cards, filters, selected, groupIds, budgets)` — like `facetCounts`, but for a value of an option group the card's budget is recomputed with that value added to the chosen list
- `sortPositions(positions: number[], cards: BrowseCard[], sort: SortId, chosen): number[]` — featured keeps input order; price-low by range low asc, price-high by range high desc, carats by carats desc; ties and null ranges/carats keep featured order, nulls last.
- [ ] Step 1: Tests (fixtures: 51591, crg011, d-32 amounts): Stone type `natural-diamonds` hides d-32; Metal `14k-gold` + budget `under-1000` keeps dc-lr-0195 (813+14) and drops 51591 (1715+152), crg011 (1232+4) and d-32 (1020); Metal `sterling-silver` + `under-500` keeps all four; price-low order; price-high order; carats order with a null last; unknown sort → featured; counts for metal value with budget chosen.
- [ ] Step 2: fail, implement, pass.
- [ ] Step 3: Island: filters = option filters, budget, then the site's filters. A labelled `<select>` "Sort by" (`catalogWords.sort.label`, option labels "Featured", "Price: low to high", "Price: high to low", "Carat weight: most first") beside the count. On change: reorder the grid's `<li>`s with `grid.append(...)` in sorted order (DOM order = visual order), keep `sort=` in the address via `mergeSearch` (treat `sort` as owned) and in `RETURN_KEY`, and rewrite each card's `[data-price]` text from the chosen options (`formatWholeRange` or `catalogWords.notOffered` "Not in your choices" when null — such cards are hidden anyway).
- [ ] Step 4: a11y tests: sort select has a name; choosing "Price: low to high" puts the cheapest first; Stone type hides a no-stone design. Run `npm run build` then `npm run test:a11y -- tests/a11y/catalog.spec.ts`. Commit.

### Task 6: Docs and the hand check

**Files:** Create `docs/catalog-import.md` (how each value is computed: Price = the $249 fee per ring; amounts columns; `Carats` from `carats_total`; How many stones from carats: 0 → No stones, ≤ 0.15 → A few accents, else Lots of sparkle; Options `metal` alone when no stones; ranges and budgets computed by the site, never imported). Modify `AGENTS.md` (Catalog paragraph: "Every price shown is final: materials ranges on cards, itemized cents on the design page"), `docs/EDITING.md` catalog wording where it says estimate, `npm run blocks:catalog` outputs.
- [ ] Step 1: Hand-check 5 designs (51591, crg011, d-32, dc-lr-0195 and one more with high carats) against `rings-clean.csv`: carats, the range row, the 14K + lab itemized total. Record the table in the PR body. Commit.
