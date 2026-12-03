import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { zonedToUtc } from "../booking/zone.ts";
import { balanceDueDate, fullRequired } from "./payment.ts";

const TZ = "America/Denver";

describe("balance due date", () => {
  test("three days before the first session's local date", () => {
    const start = zonedToUtc("2026-12-20", "10:00", TZ);
    assert.ok(start !== null);
    assert.equal(balanceDueDate(start, TZ), "2026-12-17");
  });
  test("uses the local date, not the UTC one (late evening local)", () => {
    const start = zonedToUtc("2026-12-20", "20:00", TZ);
    assert.ok(start !== null);
    assert.equal(balanceDueDate(start, TZ), "2026-12-17");
  });
  test("crosses a month boundary", () => {
    const start = zonedToUtc("2027-01-02", "10:00", TZ);
    assert.ok(start !== null);
    assert.equal(balanceDueDate(start, TZ), "2026-12-30");
  });
});

describe("fullRequired", () => {
  test("true on the due date and after, false before", () => {
    const on = zonedToUtc("2026-12-17", "09:00", TZ);
    const before = zonedToUtc("2026-12-16", "23:59", TZ);
    const after = zonedToUtc("2026-12-18", "00:30", TZ);
    assert.ok(on !== null && before !== null && after !== null);
    assert.equal(fullRequired("2026-12-17", on, TZ), true);
    assert.equal(fullRequired("2026-12-17", before, TZ), false);
    assert.equal(fullRequired("2026-12-17", after, TZ), true);
  });
});
