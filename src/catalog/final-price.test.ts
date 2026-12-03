import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { formatCents, formatWholeRange, itemizedPrice, materialsRange, taxCents } from "./final-price.ts";
import type { PriceItem, PricingTable } from "./schema.ts";

const pricing: PricingTable = {
  currency: "USD",
  rounding: 1,
  spread: 0,
  note: "n",
  taxRate: 8.2,
  groups: [
    { id: "metal", name: "Metal", choices: [{ id: "14k-gold", label: "14K gold", add: 0 }, { id: "18k-gold", label: "18K gold", add: 0 }, { id: "10k-gold", label: "10K gold", add: 0 }, { id: "sterling-silver", label: "Sterling silver", add: 0 }] },
    { id: "stones", name: "Stones", choices: [{ id: "lab-grown-diamonds", label: "Lab-grown diamonds", add: 0 }, { id: "natural-diamonds", label: "Natural diamonds", add: 0 }, { id: "cubic-zirconia", label: "Cubic zirconia", add: 0 }] },
  ],
  perPerson: null,
  exact: {},
  amounts: {
    "51591": {
      metal: { "14k-gold": 1715, "18k-gold": 2366, "10k-gold": 1141, "sterling-silver": 256 },
      stones: { "lab-grown-diamonds": 808, "natural-diamonds": 2222, "cubic-zirconia": 152 },
    },
    "d-32": { metal: { "14k-gold": 1020, "18k-gold": 1408, "10k-gold": 249, "sterling-silver": 0 } },
  },
};
const both: PriceItem = { price: { low: 249, high: 249 }, options: ["metal", "stones"] };
const metalOnly: PriceItem = { price: { low: 249, high: 249 }, options: ["metal"] };

describe("taxCents", () => {
  test("rounds half up in integer math", () => {
    assert.equal(taxCents(250, 8.2), 21);
    assert.equal(taxCents(252300, 8.2), 20689);
    assert.equal(taxCents(0, 8.2), 0);
  });
});

describe("itemizedPrice", () => {
  test("adds materials, the workshop fee and tax on materials only", () => {
    const priced = itemizedPrice(both, pricing, { options: { metal: "14k-gold", stones: "lab-grown-diamonds" } }, "51591");
    assert.ok(priced.ok);
    assert.equal(priced.result.materialsCents, 252300);
    assert.equal(priced.result.feeCents, 24900);
    assert.equal(priced.result.taxCents, 20689);
    assert.equal(priced.result.totalCents, 297889);
    assert.equal(priced.result.taxRate, 8.2);
    assert.deepEqual(priced.result.choices, [{ group: "Metal", label: "14K gold" }, { group: "Stones", label: "Lab-grown diamonds" }]);
  });
  test("a $0 piece costs only the fee", () => {
    const priced = itemizedPrice(metalOnly, pricing, { options: { metal: "sterling-silver" } }, "d-32");
    assert.ok(priced.ok);
    assert.equal(priced.result.taxCents, 0);
    assert.equal(priced.result.totalCents, 24900);
  });
  test("a missing taxRate means no tax", () => {
    const priced = itemizedPrice(metalOnly, { ...pricing, taxRate: undefined }, { options: { metal: "14k-gold" } }, "d-32");
    assert.ok(priced.ok);
    assert.equal(priced.result.taxCents, 0);
    assert.equal(priced.result.totalCents, 102000 + 24900);
  });
  test("refuses a per-person piece when the table has a per-person fee", () => {
    const perPerson: PricingTable = { ...pricing, perPerson: { label: "Guests", amount: 20, min: 1, max: 50 } };
    assert.equal(itemizedPrice({ ...metalOnly, perPerson: true }, perPerson, { options: { metal: "14k-gold" } }, "d-32").ok, false);
    assert.equal(itemizedPrice({ ...metalOnly, perPerson: true }, pricing, { options: { metal: "14k-gold" } }, "d-32").ok, true);
  });
  test("refuses a range price, a group without amounts and a bad selection", () => {
    assert.equal(itemizedPrice({ ...both, price: { low: 249, high: 300 } }, pricing, {}, "51591").ok, false);
    assert.equal(itemizedPrice(both, pricing, {}, "no-amounts").ok, false);
    assert.equal(itemizedPrice(both, pricing, { options: { metal: "nope" } }, "51591").ok, false);
  });
});

describe("materialsRange", () => {
  const amounts = pricing.amounts ?? {};
  test("spans every offered choice", () => {
    assert.deepEqual(materialsRange(amounts["51591"] ?? {}), { low: 256 + 152, high: 2366 + 2222 });
  });
  test("limits a group to the chosen ones", () => {
    assert.deepEqual(materialsRange(amounts["51591"] ?? {}, { metal: ["10k-gold"] }), { low: 1141 + 152, high: 1141 + 2222 });
  });
  test("an empty chosen list means no limit", () => {
    assert.deepEqual(materialsRange(amounts["d-32"] ?? {}, { metal: [] }), { low: 0, high: 1408 });
  });
  test("is null when a chosen group leaves nothing offered", () => {
    assert.equal(materialsRange(amounts["d-32"] ?? {}, { stones: ["natural-diamonds"] }), null);
    assert.equal(materialsRange(amounts["d-32"] ?? {}, { metal: ["nope"] }), null);
  });
});

describe("formatting", () => {
  test("formatCents shows dollars and cents", () => {
    assert.equal(formatCents(297889, "USD"), "$2,978.89");
  });
  test("formatWholeRange", () => {
    assert.equal(formatWholeRange({ low: 189, high: 1766 }, "USD", "to"), "$189 to $1,766");
    assert.equal(formatWholeRange({ low: 189, high: 189 }, "USD", "to"), "$189");
  });
});
