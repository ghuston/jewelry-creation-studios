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
| Amounts | One whole-dollar column per choice. Metal 14K, Metal 18K, Metal 10K and Metal silver are the metal amounts. Stones lab, Stones natural and Stones CZ are the stone amounts. Blank stone cells mean no stones. |
| Carats | The total carat weight, from `carats_total`. See "What the next import needs" below. |
| Photos and alt text | The photo file names, split on `;`, and the alt text written in the export. |

The old `Price range` column is not used any more. Do not map it.

## Values the site computes (never imported)

The site works these out from the piece's data and the settings. Do not put them in the import.

- The materials range on a card: the cheapest metal plus the cheapest stone, to the most expensive metal plus the most expensive stone, in whole dollars. A design with no stones uses metal only.
- The price range row on a design page, before the workshop fee and tax.
- The itemized price in cents: materials, the workshop fee, sales tax and total.
- Sales tax: the materials times `taxRate` in `src/content/pricing.json` (8.2), rounded half up to the cent. Tax is never on the workshop fee.
- The budget filter ("Materials under $500 / $1,000 / $2,000"). The budget values are in `src/content/catalog.json`.
- Sorting on the catalog page: Featured, price low to high, price high to low, and carat weight.

## What the next import needs

Two changes to `build-import.py`. Make both before the next run.

1. Add a `Carats` column. Its value is `carats_total` with trailing zeros dropped, so `1.01`, `0.03` and `0`. The mapping already names this column (`"carats": "Carats"`), so the import needs it.
2. Drop the `Price range` column. The site computes the range now.

The script still computes How many stones from the carat total, as described above. It still writes Options `metal` alone when there are no stones, and it still writes the $249 Price.

## Hand check (2026-12-02)

Checked by hand on 2026-12-02: 51591, CRG011, D-32, DC LR-0195 and PR-543 match the export. The carat totals, the amounts and the price figures agree with `rings-clean.csv`.

| Design | Carats (export / site) | Amounts match export | Range (before fee and tax) | 14K + lab-grown: materials, tax, total |
|---|---|---|---|---|
| 51591 | 1.01 / 1.01 | yes | $408 to $4,588 | $2,523.00, $206.89, $2,978.89 |
| CRG011 | 0.03 / 0.03 | yes | $188 to $1,766 | $1,256.00, $102.99, $1,607.99 |
| D-32 (no stones) | 0 / 0 | yes (silver $0 by the owner's Nov 30 call) | $0 to $1,408 | $1,020.00, $83.64, $1,352.64 |
| DC LR-0195 | 0.09 / 0.09 | yes | $136 to $1,320 | $885.00, $72.57, $1,206.57 |
| PR-543 | 1.4 / 1.4 | yes | $601 to $6,684 | $3,732.00, $306.02, $4,287.02 |

The totals include the $249 workshop fee. The tax is on the materials only.
