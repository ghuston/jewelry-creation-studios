import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { CatalogData } from "../catalog/schema.ts";
import type { CartRing } from "./cart.ts";
import { cartGiftSplit, cartTotals, judgePayNow, paymentRange } from "./totals.ts";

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
  test("a gift that is not whole cents, 0 or more, counts as none and never lowers the range", () => {
    for (const bad of [-1, -10000, 0.5, NaN, Infinity, -Infinity]) assert.deepEqual(paymentRange(t as never, bad), { minCents: 49800, maxCents: 322789 }, String(bad));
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
  test("never hands back -0", () => {
    const answer = judgePayNow(-0, { minCents: 0, maxCents: 100 }, false);
    assert.ok(answer.ok);
    assert.ok(Object.is(answer.cents, 0));
  });
  test("a card charge is 0 or at least the card minimum", () => {
    const open = { minCents: 0, maxCents: 100000 };
    for (const v of [1, 49]) assert.deepEqual(judgePayNow(v, open, false, 50), { ok: false }, String(v));
    for (const v of [0, 50, 100000]) assert.deepEqual(judgePayNow(v, open, false, 50), { ok: true, cents: v }, String(v));
  });
  test("refuses Infinity and numbers past safe integers", () => {
    for (const v of [Infinity, -Infinity, 2 ** 53]) assert.deepEqual(judgePayNow(v, { minCents: 0, maxCents: Number.MAX_VALUE }, false), { ok: false }, String(v));
  });
});

describe("cartGiftSplit", () => {
  const t = { feesCents: 24900, totalCents: 297889 };
  test("comes off the fees first, then the rest, never past the total", () => {
    assert.equal(cartGiftSplit(t, 10000, 50).appliedMinor, 10000);
    assert.equal(cartGiftSplit(t, 30000, 50).appliedMinor, 30000);
    assert.equal(cartGiftSplit(t, 400000, 50).appliedMinor, 297889);
  });
  test("leaves the fees at 0 or at least the card minimum, so the range's minimum can always be charged", () => {
    const split = cartGiftSplit(t, 24880, 50);
    assert.equal(split.appliedMinor, 24850);
    assert.deepEqual(paymentRange(t, split.appliedMinor), { minCents: 50, maxCents: 297889 - 24850 });
    for (const balance of [0, 1, 24849, 24850, 24851, 24899, 24900, 24901, 297838, 297839, 297840, 297889, 500000]) {
      const { appliedMinor } = cartGiftSplit(t, balance, 50);
      const range = paymentRange(t, appliedMinor);
      assert.ok(appliedMinor >= 0 && appliedMinor <= t.totalCents, String(balance));
      assert.ok(range.minCents <= range.maxCents, String(balance));
      assert.ok(range.minCents === 0 || range.minCents >= 50, String(balance));
    }
  });
  test("when the whole amount is due now, that amount is 0 or chargeable too", () => {
    assert.equal(cartGiftSplit(t, 297840, 50).appliedMinor, 297839);
    assert.equal(cartGiftSplit(t, 297840, 50, true).appliedMinor, 297839);
    for (const balance of [0, 10000, 24900, 297838, 297839, 297840, 297888, 297889, 500000]) {
      const { maxCents } = paymentRange(t, cartGiftSplit(t, balance, 50, true).appliedMinor);
      assert.ok(maxCents === 0 || maxCents >= 50, String(balance));
      assert.deepEqual(judgePayNow(maxCents, paymentRange(t, cartGiftSplit(t, balance, 50, true).appliedMinor), true, 50), { ok: true, cents: maxCents }, String(balance));
    }
  });
  test("when the balance is not yet due, 'Pay in full' is never 1 to 49 cents: the certificate pays less instead", () => {
    const big = { feesCents: 49800, totalCents: 322789 };
    const split = cartGiftSplit(big, 322750, 50);
    assert.equal(split.appliedMinor, 322739);
    assert.deepEqual(paymentRange(big, split.appliedMinor), { minCents: 0, maxCents: 50 });
    assert.deepEqual(split, { appliedMinor: 322739, cardMinor: 0, laterMinor: big.totalCents - big.feesCents - (322739 - big.feesCents) });
    // Every figure the page offers is one the Worker's judge accepts, whatever the balance and however small the later part is.
    for (const totals of [big, t, { feesCents: 24900, totalCents: 24930 }, { feesCents: 24900, totalCents: 24900 }]) {
      for (const full of [false, true]) {
        for (let balance = 0; balance <= totals.totalCents + 100; balance += balance < 200 || balance > totals.totalCents - 200 ? 1 : 997) {
          const { appliedMinor } = cartGiftSplit(totals, balance, 50, full);
          const range = paymentRange(totals, appliedMinor);
          const offers = full ? [range.maxCents] : [range.minCents, range.maxCents];
          for (const cents of offers) assert.deepEqual(judgePayNow(cents, range, full, 50), { ok: true, cents }, `${JSON.stringify(totals)} balance ${balance} full ${full} offers ${cents}`);
        }
      }
    }
  });
});
