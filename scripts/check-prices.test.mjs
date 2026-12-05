import assert from "node:assert/strict";
import { test } from "node:test";
import { cents, comparePrices, exportBySlug } from "./check-prices.mjs";
import { parseCsvTable } from "./catalog-csv.mjs";

const HEADER = "Name,cw/tw,Cost-18K,Cost-14K,Cost-10K,Cost-SILV,C-Lab,C-Nat,C-CZ";
const rowsOf = (...lines) => parseCsvTable([HEADER, ...lines].join("\n")).rows;
const ROWS = rowsOf(
  ",,$0.00,$0.00,$0.00,$0.00,$0.00,$0.00,$0.00",
  "51591,1.010,$2366.40,$1714.94,$1140.74,$256.48,$808.00,$2222.00,$151.50",
  "D-32,0.000,$1407.60,$1020.10,$678.55,$152.56,$0.00,$0.00,$0.00",
  "R-01,0.140,$1768.00,$1281.28,$852.00,$191.00,$40.00,$110.00,$7.50",
  "R-01,0.150,$1768.00,$1281.28,$852.00,$191.00,$48.00,$132.00,$9.00",
);
const exact = () => ({
  "51591": { metal: { "14k-gold": 1714.94, "18k-gold": 2366.4, "10k-gold": 1140.74, "sterling-silver": 256.48 }, stones: { "lab-grown-diamonds": 808, "natural-diamonds": 2222, "cubic-zirconia": 151.5 } },
  "d-32": { metal: { "14k-gold": 1020.1, "18k-gold": 1407.6, "10k-gold": 249, "sterling-silver": 0 } },
  "r-01-2": { stones: { "lab-grown-diamonds": 48 } },
});
const OVERRIDES = [
  { slug: "d-32", group: "metal", choice: "10k-gold", amount: 249 },
  { slug: "d-32", group: "metal", choice: "sterling-silver", amount: 0 },
];

test("cents reads money text and numbers", () => {
  assert.equal(cents("$1,714.94"), 171494);
  assert.equal(cents(1714.94), 171494);
  assert.equal(cents("$0.00"), 0);
  assert.equal(cents(""), null);
  assert.equal(cents("abc"), null);
});

test("a code used on several rows is numbered in row order, like the import", () => {
  const map = exportBySlug(ROWS);
  assert.deepEqual([...map.keys()], ["51591", "d-32", "r-01-1", "r-01-2"]);
  assert.equal(map.get("r-01-2")?.values["C-Lab"], "$48.00");
});

test("amounts equal to the export, or to a listed override, pass", () => {
  const result = comparePrices({ rows: ROWS, pricing: { amounts: exact() }, overrides: OVERRIDES });
  assert.deepEqual(result.differences, []);
  assert.equal(result.checked, 12);
  assert.equal(result.overridesUsed, 2);
  assert.deepEqual(result.notOnSite, ["R-01 (line 5)"]);
});

test("a rounded amount fails with the export's figure", () => {
  const amounts = exact();
  amounts["51591"].metal["14k-gold"] = 1715;
  const { differences } = comparePrices({ rows: ROWS, pricing: { amounts }, overrides: OVERRIDES });
  assert.deepEqual(differences, ["51591 metal/14k-gold: site 1715, export 1714.94 (Cost-14K, line 3)"]);
});

test("without its override, an entry price fails; an override that does not hold fails too", () => {
  assert.match(comparePrices({ rows: ROWS, pricing: { amounts: exact() }, overrides: [OVERRIDES[0]] }).differences.join("\n"), /d-32 metal\/sterling-silver: site 0, export 152\.56/);
  const amounts = exact();
  amounts["d-32"].metal["10k-gold"] = 250;
  assert.match(comparePrices({ rows: ROWS, pricing: { amounts }, overrides: OVERRIDES }).differences.join("\n"), /d-32 metal\/10k-gold: site 250, override says 249/);
});

test("a stale override, a slug missing from the export and an unknown choice all fail", () => {
  const amounts = { ...exact(), ghost: { metal: { "14k-gold": 1 } } };
  amounts["51591"].metal["platinum"] = 5;
  const { differences } = comparePrices({ rows: ROWS, pricing: { amounts }, overrides: [...OVERRIDES, { slug: "x", group: "metal", choice: "10k-gold", amount: 1 }] });
  assert.ok(differences.includes("ghost: not in the export"));
  assert.ok(differences.includes("51591 metal/platinum: no export column for this choice"));
  assert.ok(differences.includes("override x/metal/10k-gold: no such amount on the site"));
});
