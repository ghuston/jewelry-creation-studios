import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { CatalogData } from "../catalog/schema.ts";
import type { CartRing } from "./cart.ts";
import { cartTotals, judgePayNow, paymentRange } from "./totals.ts";

const data: Pick<CatalogData, "items" | "pricing"> = {
  pricing: {
    currency: "USD",
    rounding: 5,
    spread: 0,
    note: "n",
    taxRate: 8.2,
    groups: [
      { id: "metal", name: "Metal", choices: [{ id: "14k-gold", label: "14K gold", add: 0 }, { id: "sterling-silver", label: "Sterling silver", add: 0 }] },
      { id: "stones", name: "Stone type", choices: [{ id: "lab-grown-diamonds", label: "Lab-grown diamonds", add: 0 }] },
    ],
    perPerson: null,
    exact: {},
    amounts: {
      "51591": { metal: { "14k-gold": 1715 }, stones: { "lab-grown-diamonds": 808 } },
      "d-32": { metal: { "sterling-silver": 0 } },
    },
  },
  items: {
    "51591": { name: "A", price: { low: 249, high: 249 }, options: ["metal", "stones"], perPerson: false, status: "live", photo: null },
    "d-32": { name: "B", price: { low: 249, high: 249 }, options: ["metal"], perPerson: false, status: "live", photo: null },
  },
};
const a: CartRing = { id: "a", item: "51591", options: { metal: "14k-gold", stones: "lab-grown-diamonds" }, ringSize: "7" };
const b: CartRing = { id: "b", item: "d-32", options: { metal: "sterling-silver" }, ringSize: "" };

describe("cartTotals", () => {
  test("sums two rings", () => {
    const t = cartTotals([a, b], data);
    assert.equal(t.materialsCents, 252300);
    assert.equal(t.feesCents, 49800);
    assert.equal(t.taxCents, 20689);
    assert.equal(t.totalCents, 322789);
    assert.equal(t.lines.length, 2);
    assert.deepEqual(t.stale, []);
    assert.equal(t.hasStones, true);
  });
  test("a removed slug or unpriceable options is stale and not priced", () => {
    const t = cartTotals([a, { ...b, id: "c", item: "gone" }, { ...b, id: "d", options: { metal: "nope" } }], data);
    assert.deepEqual(t.stale.map((r) => r.id), ["c", "d"]);
    assert.equal(t.lines.length, 1);
    assert.equal(t.totalCents, 297889);
  });
  test("hasStones is false for silver-only rings", () => {
    assert.equal(cartTotals([b], data).hasStones, false);
  });
  test("empty cart", () => {
    const t = cartTotals([], data);
    assert.equal(t.totalCents, 0);
    assert.equal(t.hasStones, false);
  });
});

describe("paymentRange", () => {
  const t = { feesCents: 49800, totalCents: 322789 };
  test("gift lowers both ends", () => {
    assert.deepEqual(paymentRange(t as never, 10000), { minCents: 39800, maxCents: 312789 });
  });
  test("a big gift floors the minimum at zero", () => {
    assert.deepEqual(paymentRange(t as never, 60000), { minCents: 0, maxCents: 262789 });
  });
  test("a gift above the total is zero both", () => {
    assert.deepEqual(paymentRange(t as never, 400000), { minCents: 0, maxCents: 0 });
  });
});

describe("judgePayNow", () => {
  const range = { minCents: 24900, maxCents: 100000 };
  test("accepts min, max and between", () => {
    for (const v of [24900, 50000, 100000]) assert.deepEqual(judgePayNow(v, range, false), { ok: true, cents: v });
  });
  test("refuses out of range and non-integers", () => {
    for (const v of [24899, 100001, 1.5, "100", undefined, null, NaN, -1]) assert.deepEqual(judgePayNow(v, range, false), { ok: false });
  });
  test("when full, only the max", () => {
    assert.deepEqual(judgePayNow(100000, range, true), { ok: true, cents: 100000 });
    assert.deepEqual(judgePayNow(50000, range, true), { ok: false });
  });
});
