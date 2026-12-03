import assert from "node:assert/strict";
import { test } from "node:test";
import { formFilesFor, type Snapshot } from "./site-reader.ts";

const snapshot = { forms: new Map<string, unknown>(), formBroken: [] } as unknown as Snapshot;

test("a form file is written with name first, then status, then the rest in their order", () => {
  const form = { status: "live", fields: [{ id: "email", type: "email", label: "Email" }], name: "Quote request", button: "Send", thanks: "Thanks." };
  const [file] = formFilesFor(snapshot, new Map([["quote", form]]), ["quote"]);
  assert.ok(file);
  assert.deepEqual(Object.keys(JSON.parse(file.content) as object), ["name", "status", "fields", "button", "thanks"]);
});

test("a form's oneOf groups are kept as written, after the fields", () => {
  const oneOf = [{ fields: ["email", "phone"], error: "Please add an email or a phone number." }];
  const form = { status: "live", name: "Question", fields: [{ id: "email", type: "email", label: "Email", required: false }, { id: "phone", type: "phone", label: "Phone" }], oneOf, button: "Send", thanks: "Thanks." };
  const [file] = formFilesFor(snapshot, new Map([["quote", form]]), ["quote"]);
  assert.ok(file);
  const written = JSON.parse(file.content) as Record<string, unknown>;
  assert.deepEqual(Object.keys(written), ["name", "status", "fields", "oneOf", "button", "thanks"]);
  assert.deepEqual(written.oneOf, oneOf);
});
