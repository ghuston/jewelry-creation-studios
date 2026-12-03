import assert from "node:assert/strict";
import { test } from "node:test";
import { whoText } from "./finish.ts";

test("the stuck-payment note names the buyer by email, or by phone when there is no email, never with empty brackets", () => {
  assert.equal(whoText({ name: "Ada", email: "ada@example.org", phone: "(555) 010-0100" }), "Ada <ada@example.org>");
  assert.equal(whoText({ name: "Ada", phone: "(555) 010-0100" }), "Ada phone (555) 010-0100");
  assert.equal(whoText({ buyer_name: "Ben", buyer_email: "ben@example.org" }), "Ben <ben@example.org>");
  assert.equal(whoText({ name: "Ada" }), "Ada");
});
