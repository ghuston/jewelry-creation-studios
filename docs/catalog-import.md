# Catalog import: how each value is computed

This page is for the person who prepares a catalog import (Huston Logic). It says where each value comes from, which values the site works out itself, and what the next import needs from the export.

The import runs with `npm run import:catalog` (see [EDITING.md](EDITING.md), "Setting up a catalog on one site"). The column names are in `docs/catalog-import-mapping.json`. The export folder `choice-jewelers-catalog/` is not in git. Its script `build-import.py` builds `catalog-import.csv` from `rings-clean.csv` and `tags.txt`.

## What each value is

| Value | Where it comes from |
|---|---|
| Name | The design code, for example `51591`. |
| Description | Written in the export script from the tag phrase, with the carat total when there is one. |
| Price | The workshop fee: $249 per ring. It is the piece's base price, so the low and high ends are both 249. |
| Style, Motif, Good for | The filter columns, split on `;`. |
| How many stones (filter id `stone-count`) | Computed from the carat total: 0 gives No stones, up to 0.15 gives A few accents, more gives Lots of sparkle. The mapping reads it from the `Stones` column. |
| Options | `metal` alone when the design has no stones. `metal;stones` otherwise. |
| Amounts | One column per choice, in dollars and cents exactly as the export has them (never rounded). Metal 14K, Metal 18K, Metal 10K and Metal silver are the metal amounts. Stones lab, Stones natural and Stones CZ are the stone amounts. Blank stone cells mean no stones. |
| Carats | The total carat weight, from `carats_total`. See "What the next import needs" below. |
| Photos and alt text | The photo file names, split on `;`, and the alt text written in the export. |

The old `Price range` column is not used any more. Do not map it.

## Values the site computes (never imported)

The site works these out from the piece's data and the settings. Do not put them in the import.

- The materials range on a card: the cheapest metal plus the cheapest stone, to the most expensive metal plus the most expensive stone, added in cents and shown in whole dollars (the low end rounded down, the high end rounded up). A design with no stones uses metal only.
- The price range row on a design page, before the workshop fee and tax.
- The itemized price in cents: materials, the workshop fee, sales tax and total.
- Sales tax: the materials times `taxRate` in `src/content/pricing.json` (8.2), rounded half up to the cent. Tax is never on the workshop fee.
- The budget filter ("Materials under $500 / $1,000 / $2,000"). The budget values are in `src/content/catalog.json`.
- Sorting on the catalog page: Featured, price low to high, price high to low, and carat weight.

## Export columns and the price check

Every amount in `src/content/pricing.json` equals Christian's Airtable export to the cent. The export's columns map to
the site's choices like this:

| Export column | Site choice (`<group>/<choice>`) |
|---|---|
| Cost-14K | `metal/14k-gold` |
| Cost-18K | `metal/18k-gold` |
| Cost-10K | `metal/10k-gold` |
| Cost-SILV | `metal/sterling-silver` |
| C-Lab | `stones/lab-grown-diamonds` |
| C-Nat | `stones/natural-diamonds` |
| C-CZ | `stones/cubic-zirconia` |

A design's slug is its `Name` in lower case with hyphens. A code used on more than one row (R-01, DR-6388, DR-6403)
is numbered in row order, as the import named them: `r-01-1`, `r-01-2`.

`npm run check:prices` compares every amount with the export and fails on any difference. Give it the export's path
after `--` (the default is `incoming/airtable/Rings-Export-2026-12-02.csv`; the export is not in git because it holds
customer names, so CI cannot run this check: run it by hand after every import or price edit). It prints how many
amounts it checked, the overrides it applied, the export designs that are not on the site (held back or hidden) and
every difference.

The only allowed differences are the deliberate entry prices in `docs/catalog-price-overrides.json`, each with its
reason and the date it was decided (master Decisions, 2026-12-03): D-32 in 10K gold at $249, and D-32 and DR-6658 in
sterling silver at $0. An override that no longer matches the site fails the check too. Add one only for a decision
recorded in the master doc.

Result on 2026-12-03: 2,262 amounts on 324 designs checked, 3 overrides applied, every amount matches the export to
the cent. (Before this, 1,244 amounts were rounded to whole dollars, none by more than 50 cents.)

## What the next import needs

Three changes to `build-import.py`. Make them before the next run.

1. Write the amounts in dollars and cents from the export, not the whole dollars of `rings-clean.csv`: the site and
   the import (`npm run import:catalog`) take up to two decimals in the amount columns. Then run `npm run check:prices`.
2. Add a `Carats` column. Its value is `carats_total` with trailing zeros dropped, so `1.01`, `0.03` and `0`. The mapping already names this column (`"carats": "Carats"`), so the import needs it.
3. Drop the `Price range` column. The site computes the range now.

The script still computes How many stones from the carat total, as described above. It still writes Options `metal` alone when there are no stones, and it still writes the $249 Price.

## Hand check (2026-12-03)

Checked on 2026-12-03 after the amounts moved to cents: 51591, CRG011, D-32, DC LR-0195 and PR-543, with the site's
own price functions. Every amount equals the export (D-32's 10K and silver amounts are the overrides above).

| Design | Carats (export / site) | Amounts match export | Range (before fee and tax) | 14K + lab-grown: materials, tax, total |
|---|---|---|---|---|
| 51591 | 1.01 / 1.01 | yes | $407 to $4,589 | $2,522.94, $206.88, $2,978.82 |
| CRG011 | 0.03 / 0.03 | yes | $188 to $1,766 | $1,256.00, $102.99, $1,607.99 |
| D-32 (no stones) | 0 / 0 | yes, with the 10K and silver overrides | $0 to $1,408 | $1,020.10, $83.65, $1,352.75 |
| DC LR-0195 | 0.09 / 0.09 | yes | $135 to $1,320 | $885.12, $72.58, $1,206.70 |
| PR-543 | 1.4 / 1.4 | yes | $600 to $6,684 | $3,731.84, $306.01, $4,286.85 |

The totals include the $249 workshop fee. The tax is on the materials only. D-32 has no stones, so its row is 14K
gold alone.
