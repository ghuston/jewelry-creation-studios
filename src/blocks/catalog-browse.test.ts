import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ItemAmounts } from "../catalog/final-price.ts";
import { matchingPositions, type FilterDef, type Selected } from "./catalog-filtering.ts";
import {
  SORTS,
  browseCounts,
  budgetFilter,
  cardValues,
  chosenRange,
  decodeAmounts,
  encodeAmounts,
  optionFilters,
  parseSort,
  sortPositions,
  type BrowseCard,
} from "./catalog-browse.ts";

describe("a piece's amounts on its card", () => {
  const amounts = { metal: { "14k-gold": 1715, "18k-gold": 2366 }, stones: { "lab-grown-diamonds": 808 } };
  const text = "metal=14k-gold:1715,18k-gold:2366;stones=lab-grown-diamonds:808";

  it("encodes groups with ';' and choices with ','", () => {
    assert.equal(encodeAmounts(amounts), text);
  });
  it("round-trips", () => {
    assert.deepEqual(decodeAmounts(encodeAmounts(amounts)), amounts);
  });
  it("an empty set is empty text and back", () => {
    assert.equal(encodeAmounts({}), "");
    assert.deepEqual(decodeAmounts(""), {});
  });
  it("junk decodes to nothing", () => {
    for (const junk of ["junk", "=", ";;;", "metal", "metal=", "metal=a:b", "metal=a:", "=a:1"]) assert.deepEqual(decodeAmounts(junk), {}, junk);
  });
  it("keeps the good parts and ignores the malformed ones", () => {
    assert.deepEqual(decodeAmounts("metal=a:1,bad,b:x,c:3;oops;stones=d:4"), { metal: { a: 1, c: 3 }, stones: { d: 4 } });
  });
  it("ids that are not plain slugs are ignored, and no prototype is written", () => {
    const result = decodeAmounts("__proto__=a:1;constructor=b:2;metal=__proto__:1,Bad:2,ok:3");
    // "constructor" is a plain slug: it becomes an own key, never a write to the prototype.
    assert.deepEqual(Object.keys(result).sort(), ["constructor", "metal"]);
    assert.deepEqual(result["metal"], { ok: 3 });
    assert.ok(Object.hasOwn(result, "constructor"));
    assert.equal(Object.getPrototypeOf(result), Object.prototype);
    assert.equal(({} as Record<string, unknown>)["a"], undefined);
  });
  it("decimals are kept", () => {
    assert.deepEqual(decodeAmounts("metal=a:12.5"), { metal: { a: 12.5 } });
  });
});

describe("a huge amount", () => {
  it("is dropped when it is not a finite number", () => {
    assert.deepEqual(decodeAmounts(`metal=a:${"9".repeat(400)},b:2`), { metal: { b: 2 } });
  });
});

const GROUPS = ["metal", "stones"];
const BUDGETS = [500, 1000, 2000];
const card = (amounts: ItemAmounts, carats: number | null): BrowseCard => ({ values: { style: ["x"] }, amounts, carats });
const D51591 = card({ metal: { "14k-gold": 1715, "sterling-silver": 256 }, stones: { "lab-grown-diamonds": 808, "natural-diamonds": 2222, "cubic-zirconia": 152 } }, 1.01);
const CRG011 = card({ metal: { "14k-gold": 1232, "sterling-silver": 184 }, stones: { "lab-grown-diamonds": 24, "natural-diamonds": 66, "cubic-zirconia": 4 } }, 0.03);
const D32 = card({ metal: { "14k-gold": 1020, "18k-gold": 1408, "10k-gold": 249, "sterling-silver": 0 } }, 0);
const DC = card({ metal: { "14k-gold": 813, "18k-gold": 1122, "10k-gold": 541, "sterling-silver": 122 }, stones: { "lab-grown-diamonds": 72, "natural-diamonds": 198, "cubic-zirconia": 14 } }, 0.09);
const NOAMOUNTS = card({}, null);
const ALL = [D51591, CRG011, D32, DC];
const shown = (cards: BrowseCard[], selected: Selected) => matchingPositions(cards.map((c) => cardValues(c, selected, GROUPS, BUDGETS)), selected);

describe("filter definitions", () => {
  it("option filters take the group's id, name and choices", () => {
    const filters = optionFilters([{ id: "metal", name: "Metal", choices: [{ id: "14k-gold", label: "14K gold" }] }]);
    assert.deepEqual(filters, [{ id: "metal", name: "Metal", values: [{ id: "14k-gold", label: "14K gold" }] }]);
  });
  it("the budget filter has one value per limit, with the figure in the label", () => {
    const filter = budgetFilter(BUDGETS, "USD", { name: "Budget", under: (amount) => `Materials under ${amount}` });
    assert.equal(filter.id, "budget");
    assert.equal(filter.name, "Budget");
    assert.deepEqual(filter.values.map((v) => v.id), ["under-500", "under-1000", "under-2000"]);
    assert.deepEqual(filter.values.map((v) => v.label), ["Materials under $500", "Materials under $1,000", "Materials under $2,000"]);
  });
});

describe("option-aware filtering", () => {
  it("a Stone type choice hides a design with no stones", () => {
    assert.deepEqual(shown(ALL, { stones: ["natural-diamonds"] }), [0, 1, 3]);
  });
  it("Metal 14K gold with Materials under $1,000 keeps the one design that stays under", () => {
    assert.deepEqual(shown(ALL, { metal: ["14k-gold"], budget: ["under-1000"] }), [3]);
  });
  it("Metal sterling silver with under $500 keeps every design", () => {
    assert.deepEqual(shown(ALL, { metal: ["sterling-silver"], budget: ["under-500"] }), [0, 1, 2, 3]);
  });
  it("without a metal choice the budget uses the cheapest of every group", () => {
    assert.deepEqual(shown(ALL, { budget: ["under-500"] }), [0, 1, 2, 3]);
  });
  it("a design with no amounts never matches a budget", () => {
    assert.deepEqual(shown([NOAMOUNTS], { budget: ["under-2000"] }), []);
    assert.deepEqual(shown([NOAMOUNTS], {}), [0]);
  });
  it("a design lacking every chosen choice is hidden", () => {
    assert.deepEqual(shown([D51591, D32], { metal: ["18k-gold"] }), [1]);
  });
  it("carries the choice ids a card has for each group", () => {
    const values = cardValues(D32, {}, GROUPS, BUDGETS);
    assert.deepEqual(values["metal"], ["14k-gold", "18k-gold", "10k-gold", "sterling-silver"]);
    assert.deepEqual(values["stones"], []);
    assert.deepEqual(values["style"], ["x"]);
  });
});

describe("browse counts", () => {
  const filters: FilterDef[] = [
    ...optionFilters([
      { id: "metal", name: "Metal", choices: [{ id: "14k-gold", label: "14K" }, { id: "sterling-silver", label: "Silver" }] },
      { id: "stones", name: "Stones", choices: [{ id: "natural-diamonds", label: "Natural" }] },
    ]),
    budgetFilter(BUDGETS, "USD", { name: "Budget", under: (a) => `under ${a}` }),
  ];
  it("a metal value's count recomputes the budget with that metal added", () => {
    const counts = browseCounts(ALL, filters, { budget: ["under-1000"] }, GROUPS, BUDGETS);
    // With 14K added only the design under $1,000 on 14K counts; with silver every design is under.
    assert.equal(counts["metal"]?.["14k-gold"], 1);
    assert.equal(counts["metal"]?.["sterling-silver"], 4);
  });
  it("counts the other filters as they stand", () => {
    const counts = browseCounts(ALL, filters, { metal: ["14k-gold"] }, GROUPS, BUDGETS);
    assert.equal(counts["stones"]?.["natural-diamonds"], 3);
    assert.equal(counts["budget"]?.["under-1000"], 1);
    assert.equal(counts["budget"]?.["under-2000"], 4);
  });
});

describe("sorting", () => {
  const cards = [D51591, CRG011, D32, DC, NOAMOUNTS];
  const all = [0, 1, 2, 3, 4];
  it("featured keeps the order it was given", () => {
    assert.deepEqual(sortPositions([3, 0, 2], cards, "featured", {}), [3, 0, 2]);
  });
  it("price low to high orders by the lowest materials, no amounts last", () => {
    // lows: 51591 256+152=408, crg 184+4=188, d-32 0, dc 122+14=136
    assert.deepEqual(sortPositions(all, cards, "price-low", {}), [2, 3, 1, 0, 4]);
  });
  it("price high to low orders by the highest materials, no amounts last", () => {
    // highs: 51591 1715+2222=3937, crg 1232+66=1298, d-32 1408, dc 1122+198=1320
    assert.deepEqual(sortPositions(all, cards, "price-high", {}), [0, 2, 3, 1, 4]);
  });
  it("the sorts use only the chosen choices", () => {
    assert.deepEqual(sortPositions([0, 1, 3], cards, "price-low", { metal: ["14k-gold"] }), [3, 1, 0]);
  });
  it("carat weight orders most first, no carats last, ties keep featured order", () => {
    assert.deepEqual(sortPositions(all, cards, "carats", {}), [0, 3, 1, 2, 4]);
    assert.deepEqual(sortPositions([2, 4, 1], cards, "carats", {}), [1, 2, 4]);
  });
  it("a card with no choices in the chosen group sorts last on price", () => {
    assert.deepEqual(sortPositions([0, 2], cards, "price-low", { metal: ["18k-gold"] }), [2, 0]);
  });
  it("an unknown sort reads as featured", () => {
    assert.equal(parseSort("?sort=nonsense"), "featured");
    assert.equal(parseSort(""), "featured");
    assert.equal(parseSort("?type=a&sort=price-high"), "price-high");
    assert.equal(parseSort("?sort=carats"), "carats");
    assert.deepEqual([...SORTS], ["featured", "price-low", "price-high", "carats"]);
  });
});

describe("the range for the chosen choices", () => {
  it("covers every choice when none is chosen", () => {
    assert.deepEqual(chosenRange(D51591, {}), { low: 408, high: 1715 + 2222 });
  });
  it("limits each group to its chosen choices", () => {
    assert.deepEqual(chosenRange(D51591, { stones: ["natural-diamonds"] }), { low: 256 + 2222, high: 1715 + 2222 });
    assert.deepEqual(chosenRange(D51591, { metal: ["14k-gold"], stones: ["cubic-zirconia"] }), { low: 1867, high: 1867 });
  });
  it("is null with no amounts or a group the piece lacks", () => {
    assert.equal(chosenRange(NOAMOUNTS, {}), null);
    assert.equal(chosenRange(D32, { stones: ["natural-diamonds"] }), null);
  });
});
