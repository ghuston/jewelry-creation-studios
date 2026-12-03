import assert from "node:assert/strict";
import { test } from "node:test";
import { dueDateText } from "./due-text.ts";

test("a due date is written three ways without shifting the day", () => {
  assert.equal(dueDateText("2026-12-17", "sheet"), "Thu, Dec 17, 2026");
  assert.equal(dueDateText("2026-12-17", "long"), "Thursday, December 17");
  assert.equal(dueDateText("2026-12-17", "full"), "Thursday, December 17, 2026");
  assert.equal(dueDateText("2027-01-01", "long"), "Friday, January 1");
});

test("something that is not a calendar date is left as it is", () => {
  assert.equal(dueDateText("soon", "long"), "soon");
  assert.equal(dueDateText("2026-02-30", "long"), "2026-02-30");
});
