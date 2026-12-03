import assert from "node:assert/strict";
import { test } from "node:test";
import { buildCatalogData } from "../../src/catalog/data.ts";
import type { PricingTable } from "../../src/catalog/schema.ts";
import { attachRingLines, ringLine, ringLines } from "./cart-lines.ts";
import { CART_LEDGER_HEADERS, LEDGER_HEADERS } from "./ledger.ts";
import type { BookedRing, BookingCart } from "./metadata.ts";

const pricing: PricingTable = {
  currency: "USD",
  rounding: 5,
  spread: 0,
  note: "n",
  taxRate: 8.2,
  groups: [{ id: "metal", name: "Metal", choices: [{ id: "14k-gold", label: "14K gold", add: 0 }, { id: "sterling-silver", label: "Sterling silver", add: 0 }] }],
  perPerson: null,
  exact: {},
  amounts: { "51591": { metal: { "14k-gold": 1715 } }, "d-32": { metal: { "sterling-silver": 0 } } },
};
const data = buildCatalogData({
  items: [
    { kind: "catalog", slug: "51591", status: "live", data: { name: "51591", price: { low: 249, high: 249 }, options: ["metal"], perPerson: false } },
    { kind: "catalog", slug: "d-32", status: "live", data: { name: "D-32", price: { low: 249, high: 249 }, options: ["metal"], perPerson: false } },
  ],
  settings: { itemWord: { singular: "design", plural: "designs" }, filters: [] },
  pricing,
  pagePath: "/designs",
});
const gold: BookedRing = { item: "51591", options: { metal: "14k-gold" }, ringSize: "7" };
const silver: BookedRing = { item: "d-32", options: { metal: "sterling-silver" }, ringSize: "" };

test("a ring is one line: the design, its choices by name, and the size", () => {
  assert.equal(ringLine(gold, data), "51591, 14K gold, size 7");
  assert.equal(ringLine({ ...silver, ringSize: " 6 " }, data), "D-32, Sterling silver, size 6");
  assert.equal(ringLine(silver, data), "D-32, Sterling silver, size not given");
});

test("a design or choice the catalog no longer has is written as its slug and ids, never an error", () => {
  assert.equal(ringLine(gold, null), "51591, 14k-gold, size 7");
  assert.equal(ringLine({ item: "gone", options: { metal: "x" }, ringSize: "" }, data), "gone, x, size not given");
  assert.equal(ringLine({ ...gold, options: { metal: "platinum" } }, data), "51591, platinum, size 7");
});

test("ring lines are attached once, and read back with a fallback when none were", () => {
  const cart: BookingCart = { rings: [gold, silver], materialsMinor: 1, feesMinor: 1, taxMinor: 1, dueBy: "2026-12-18" };
  assert.deepEqual(ringLines(cart), ["51591, 14k-gold, size 7", "d-32, sterling-silver, size not given"]);
  const booking = { cart } as Parameters<typeof attachRingLines>[0];
  const named = attachRingLines(booking, data);
  assert.deepEqual(named.cart?.ringLines, ["51591, 14K gold, size 7", "D-32, Sterling silver, size not given"]);
  assert.equal(attachRingLines(named, null), named);
  const plain = { cart: null } as Parameters<typeof attachRingLines>[0];
  assert.equal(attachRingLines(plain, data), plain);
});

test("the cart's Bookings header row is pinned: the 20 columns as today, then nine", () => {
  assert.equal(LEDGER_HEADERS.length, 20);
  assert.deepEqual([...CART_LEDGER_HEADERS], [
    "Booked (UTC)",
    "Service",
    "Sessions",
    "Party size",
    "Name",
    "Email",
    "Phone",
    "Paid",
    "Due later",
    "Stripe reference",
    "Catalog item",
    "Came from",
    "Campaign",
    "Click ID",
    "First seen (UTC)",
    "Days to note",
    "Status",
    "Notes",
    "Paid by card",
    "Paid by certificate",
    "Rings",
    "Materials",
    "Workshop fees",
    "Sales tax",
    "Total",
    "Paid now",
    "Gift codes used",
    "Balance",
    "Balance due by",
  ]);
});
