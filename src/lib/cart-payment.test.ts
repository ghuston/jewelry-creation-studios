import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { dollarsText, judgeAmount, parseDollars } from "./cart-payment.ts";

describe("parseDollars", () => {
  test("reads dollars, cents, a dollar sign and thousands commas", () => {
    assert.equal(parseDollars("500"), 50000);
    assert.equal(parseDollars("500.5"), 50050);
    assert.equal(parseDollars("500.50"), 50050);
    assert.equal(parseDollars(" $1,234.05 "), 123405);
    assert.equal(parseDollars("0.5"), 50);
    assert.equal(parseDollars("0"), 0);
  });
  test("refuses anything that is not money", () => {
    for (const text of ["", "abc", "1.234", "-5", "1e3", "5.", ".5", "1,23", "12 34", "$", "99999999999999999999"]) assert.equal(parseDollars(text), null, text);
  });
});

describe("judgeAmount", () => {
  const range = { minCents: 49800, maxCents: 322789 };
  test("accepts an amount from the minimum to the maximum", () => {
    assert.deepEqual(judgeAmount("498", range, 50), { ok: true, cents: 49800 });
    assert.deepEqual(judgeAmount("1000.50", range, 50), { ok: true, cents: 100050 });
    assert.deepEqual(judgeAmount("3,227.89", range, 50), { ok: true, cents: 322789 });
  });
  test("says why it refuses", () => {
    assert.deepEqual(judgeAmount(" ", range, 50), { ok: false, problem: "blank" });
    assert.deepEqual(judgeAmount("a lot", range, 50), { ok: false, problem: "format" });
    assert.deepEqual(judgeAmount("497.99", range, 50), { ok: false, problem: "range" });
    assert.deepEqual(judgeAmount("3227.90", range, 50), { ok: false, problem: "range" });
  });
  test("a card part between 1 and the card minimum is refused even inside the range; 0 is fine", () => {
    const covered = { minCents: 0, maxCents: 10000 };
    assert.deepEqual(judgeAmount("0.49", covered, 50), { ok: false, problem: "cardMinimum" });
    assert.deepEqual(judgeAmount("0.50", covered, 50), { ok: true, cents: 50 });
    assert.deepEqual(judgeAmount("0", covered, 50), { ok: true, cents: 0 });
  });
});

describe("dollarsText", () => {
  test("whole dollars have no cents", () => {
    assert.equal(dollarsText(50000), "500");
    assert.equal(dollarsText(50050), "500.50");
    assert.equal(dollarsText(5), "0.05");
  });
});
