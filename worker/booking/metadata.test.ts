import assert from "node:assert/strict";
import { test } from "node:test";
import { bookingMetadata, METADATA_KEY_BUDGET, newBookingReference, parseBooking, ringsJson, type BookingCart, type BookingInput } from "./metadata.ts";

const INPUT: BookingInput = {
  reference: "BK-ABCD2345",
  serviceId: "workshop",
  serviceName: "Workshop",
  party: 3,
  starts: [1_800_000_000_000, 1_800_200_000_000],
  ends: [1_800_007_200_000, 1_800_207_200_000],
  eventIds: ["hl0123456789abcdefghijklm", "hl0123456789abcdefghijkln"],
  totalMinor: 45_000,
  dueNowMinor: 11_250,
  dueLaterMinor: 33_750,
  currency: "usd",
  name: "Ada Lovelace",
  email: "ada@example.org",
  phone: "555 0100",
  answers: [{ label: "Anything I should know?", text: "Allergic to cats" }],
  item: { slug: "vase", name: "Blue vase" },
  siteMode: "production",
  site: "example-site",
  releaseToken: "0123456789abcdef0123456789abcdef",
};

test("a booking survives its trip through metadata, every value within Stripe's limits", () => {
  const metadata = bookingMetadata(INPUT, null, "2026-11-27T12:00:00.000Z");
  assert.ok(Object.keys(metadata).length <= 50);
  for (const value of Object.values(metadata)) assert.ok(value.length <= 500);
  const parsed = parseBooking(metadata);
  assert.ok(parsed);
  assert.equal(parsed.reference, "BK-ABCD2345");
  assert.deepEqual(parsed.starts, INPUT.starts);
  assert.deepEqual(parsed.eventIds, INPUT.eventIds);
  assert.deepEqual(parsed.answers, INPUT.answers);
  assert.deepEqual(parsed.item, { slug: "vase", name: "Blue vase" });
  assert.equal(parsed.dueLaterMinor, 33_750);
  assert.equal(metadata["cal_preview"], "0");
  assert.deepEqual(parsed.cells, ["Not known", "", "", "", ""]);
});

test("long answers are shortened to fit and still parse", () => {
  const long = { ...INPUT, answers: [{ label: "Notes", text: "x".repeat(3000) }, { label: "More", text: "y".repeat(3000) }] };
  const metadata = bookingMetadata(long, null, "2026-11-27T12:00:00.000Z");
  for (const value of Object.values(metadata)) assert.ok(value.length <= 500);
  assert.equal(parseBooking(metadata)?.answers.length, 2);
});

test("anything malformed is not a booking", () => {
  const good = bookingMetadata(INPUT, null, "2026-11-27T12:00:00.000Z");
  assert.ok(parseBooking(good));
  const broken: Record<string, string>[] = [
    { ...good, kind: "gift_card" },
    { ...good, ref: "BK-0000" },
    { ...good, starts: "1,x" },
    { ...good, ends: "1" },
    { ...good, events: "a,b" },
    { ...good, events: `${INPUT.eventIds[0]},${INPUT.eventIds[0]}` },
    { ...good, due_minor: "1" },
    { ...good, party: "0" },
    { ...good, currency: "xyz" },
  ];
  for (const metadata of broken) assert.equal(parseBooking(metadata), null, JSON.stringify(metadata).slice(0, 80));
});

test("a booking with no email (a phone number only) is read back, with no email key written", () => {
  const input = { ...INPUT, email: "", phone: "555 0100" };
  const metadata = bookingMetadata(input, null, "2026-11-27T12:00:00.000Z");
  assert.equal(Object.hasOwn(metadata, "email"), false);
  assert.equal(parseBooking(metadata)?.email, "");
});

test("a reference is BK- and eight characters that cannot be confused aloud", () => {
  for (let i = 0; i < 50; i++) assert.match(newBookingReference(), /^BK-[2-9A-HJKMNP-TV-Z]{8}$/);
});

test("a custom unit travels as `unit`; the default adds no key (design G17)", () => {
  const plain = bookingMetadata(INPUT, null, "2026-11-27T12:00:00.000Z");
  assert.equal("unit" in plain, false);
  assert.equal(parseBooking(plain)?.unit, null);
  const rings = bookingMetadata({ ...INPUT, unit: { one: "ring", many: "rings" } }, null, "2026-11-27T12:00:00.000Z");
  assert.equal(rings["unit"], "ring|rings");
  assert.deepEqual(parseBooking(rings)?.unit, { one: "ring", many: "rings" });
  for (const bad of ["ring", "Ring|rings", "a|b|c", ""]) assert.equal(parseBooking({ ...rings, unit: bad })?.unit, null);
});

const CART: BookingCart = {
  rings: [
    { item: "51591", options: { metal: "14k-gold", stones: "lab-grown-diamonds" }, ringSize: "7" },
    { item: "d-32", options: { metal: "sterling-silver" }, ringSize: "" },
  ],
  materialsMinor: 252_300,
  feesMinor: 49_800,
  taxMinor: 20_689,
  dueBy: "2026-11-28",
};
const CART_INPUT: BookingInput = { ...INPUT, totalMinor: 322_789, dueNowMinor: 49_800, dueLaterMinor: 272_989, cart: CART };

test("a cart booking keeps its rings and how its total is made up; one without a cart has no cart keys", () => {
  const metadata = bookingMetadata(CART_INPUT, null, "2026-11-27T12:00:00.000Z");
  assert.deepEqual([metadata["mat"], metadata["fees"], metadata["tax"], metadata["due_by"]], ["252300", "49800", "20689", "2026-11-28"]);
  assert.equal(metadata["rg0"], JSON.stringify([["51591", { metal: "14k-gold", stones: "lab-grown-diamonds" }, "7"], ["d-32", { metal: "sterling-silver" }, ""]]));
  assert.equal(metadata["rg1"], undefined);
  assert.deepEqual(parseBooking(metadata)?.cart, CART);
  const plain = bookingMetadata(INPUT, null, "2026-11-27T12:00:00.000Z");
  for (const key of ["mat", "fees", "tax", "due_by", "rg0"]) assert.equal(plain[key], undefined);
  assert.equal(parseBooking(plain)?.cart, null);
});

test("six long rings fit in the ring keys, each value within Stripe's limit; a cart past them is refused by ringsJson", () => {
  const long = { item: "a".repeat(40), options: { ["g".repeat(40)]: "c".repeat(40), ["h".repeat(40)]: "d".repeat(40) }, ringSize: "s".repeat(40) };
  const six = Array.from({ length: 6 }, () => long);
  assert.ok(ringsJson(six));
  const metadata = bookingMetadata({ ...CART_INPUT, cart: { ...CART, rings: six } }, null, "2026-11-27T12:00:00.000Z");
  for (const value of Object.values(metadata)) assert.ok(value.length <= 500);
  assert.equal(parseBooking(metadata)?.cart?.rings.length, 6);
  assert.equal(ringsJson(Array.from({ length: 20 }, () => long)), null);
});

test("a cart that cannot be read, or whose parts do not add up to the total, makes the booking malformed", () => {
  const good = bookingMetadata(CART_INPUT, null, "2026-11-27T12:00:00.000Z");
  const broken: Record<string, string>[] = [
    { ...good, mat: "1" },
    { ...good, tax: "-5" },
    { ...good, due_by: "28/11/2026" },
    { ...good, rg0: "[" },
    { ...good, rg0: "[]" },
    { ...good, rg0: JSON.stringify([["Not A Slug", {}, "7"]]) },
    { ...good, rg0: JSON.stringify([["51591", { metal: 5 }, "7"]]) },
    { ...good, rg0: JSON.stringify([["51591", {}, "x".repeat(41)]]) },
    { ...good, rg0: JSON.stringify([["51591", {}]]) },
  ];
  for (const metadata of broken) assert.equal(parseBooking(metadata), null, JSON.stringify(metadata));
  const missing = { ...good };
  delete missing["fees"];
  assert.equal(parseBooking(missing), null);
});

test("the booking's own keys leave room for every step mark: answers, unit, phone, item and a certificate still fit", () => {
  assert.equal(METADATA_KEY_BUDGET, 39);
  const answers = Array.from({ length: 8 }, (_, i) => ({ label: `Question ${i}`, text: "z".repeat(400) }));
  const full = bookingMetadata({ ...INPUT, unit: { one: "ring", many: "rings" }, answers, gift: { code: "ABCD-EFGH-JKMN", appliedMinor: 100, leftMinor: 0, accountId: "acct_1" } }, null, "2026-11-27T12:00:00.000Z");
  assert.ok(Object.keys(full).length <= METADATA_KEY_BUDGET, String(Object.keys(full).length));
});
