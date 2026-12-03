import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { addRing, CART_EVENT, CART_KEY, parseCart, readCart, removeRing, removeRings, setRingSize, writeCart, type CartRing } from "./cart.ts";

const ring = (id: string, extra: Partial<CartRing> = {}): CartRing => ({ id, item: "51591", options: { metal: "14k-gold" }, ringSize: "7", ...extra });

describe("parseCart", () => {
  test("keeps good rings and trims the size to 40 characters", () => {
    const out = parseCart([ring("a1", { ringSize: ` ${"9".repeat(60)} ` })], 6);
    assert.equal(out.length, 1);
    assert.equal(out[0]?.ringSize, "9".repeat(40));
  });
  test("control characters and line breaks in a size become single spaces, in the browser and in the Worker", () => {
    const out = parseCart([ring("a1", { ringSize: "7\r\n=SUM(1)\u0000\u202f\tx\u0007" })], 6);
    assert.equal(out[0]?.ringSize, "7 =SUM(1) x");
    assert.equal(setRingSize([ring("a1")], "a1", "6\n1/2")[0]?.ringSize, "6 1/2");
  });
  test("caps at max", () => {
    const many = Array.from({ length: 10 }, (_, i) => ring(`r${i}`));
    assert.equal(parseCart(many, 6).length, 6);
    assert.equal(parseCart(many, 6)[5]?.id, "r5");
  });
  test("survives junk", () => {
    for (const junk of [null, undefined, 5, "x", {}, [null, 1, "a", [], {}], [{ id: "a b", item: "x", options: {}, ringSize: "" }]]) {
      assert.deepEqual(parseCart(junk, 6), []);
    }
    const mixed = parseCart([ring("good"), { id: "bad id!", item: "x", options: {}, ringSize: "" }, { ...ring("b2"), item: "Not A Slug" }, { ...ring("b3"), options: { metal: "BAD" } }, { ...ring("b4"), options: { "Bad Key": "x" } }, { ...ring("b5"), ringSize: 7 }, { ...ring("b6"), options: [] }], 6);
    assert.deepEqual(mixed.map((r) => r.id), ["good"]);
  });
  test("a repeated ring id keeps only its first ring", () => {
    const out = parseCart([ring("a"), ring("b"), ring("a", { ringSize: "9" })], 6);
    assert.deepEqual(out.map((r) => [r.id, r.ringSize]), [["a", "7"], ["b", "7"]]);
  });
  test("an empty ring size is allowed and extra keys are dropped", () => {
    const out = parseCart([{ ...ring("a"), ringSize: "", extra: 1 }], 6);
    assert.deepEqual(out, [{ id: "a", item: "51591", options: { metal: "14k-gold" }, ringSize: "" }]);
  });
});

describe("add, remove, size", () => {
  test("addRing appends until full", () => {
    let rings: CartRing[] = [];
    for (let i = 0; i < 2; i += 1) {
      const r = addRing(rings, { item: "d-32", options: {}, ringSize: "" }, 2, `id-${i}`);
      assert.ok(r.ok);
      if (r.ok) rings = r.rings;
    }
    assert.equal(rings.length, 2);
    assert.deepEqual(addRing(rings, { item: "d-32", options: {}, ringSize: "" }, 2, "id-3"), { ok: false, reason: "full" });
  });
  test("removeRings takes out the booked ring ids and leaves a ring added since", () => {
    const rings = [ring("a"), ring("b"), ring("later")];
    assert.deepEqual(removeRings(rings, ["a", "b"]).map((r) => r.id), ["later"]);
    assert.deepEqual(removeRings(rings, []).map((r) => r.id), ["a", "b", "later"]);
    assert.equal(rings.length, 3);
  });
  test("removeRing and setRingSize change one ring and not the input", () => {
    const rings = [ring("a"), ring("b")];
    assert.deepEqual(removeRing(rings, "a").map((r) => r.id), ["b"]);
    assert.equal(setRingSize(rings, "b", "  8.5 ")[1]?.ringSize, "8.5");
    assert.equal(rings[1]?.ringSize, "7");
    assert.equal(setRingSize(rings, "b", "x".repeat(50))[1]?.ringSize.length, 40);
  });
});

function memory(): Storage {
  const map = new Map<string, string>();
  return {
    get length() { return map.size; },
    clear: () => map.clear(),
    getItem: (k) => map.get(k) ?? null,
    key: (i) => [...map.keys()][i] ?? null,
    removeItem: (k) => void map.delete(k),
    setItem: (k, v) => void map.set(k, v),
  };
}
const throwing: Storage = {
  get length(): number { throw new Error("no"); },
  clear() { throw new Error("no"); },
  getItem() { throw new Error("no"); },
  key() { throw new Error("no"); },
  removeItem() { throw new Error("no"); },
  setItem() { throw new Error("no"); },
};

describe("storage", () => {
  test("write then read round-trips", () => {
    const s = memory();
    assert.equal(writeCart(s, [ring("a")]), true);
    assert.ok(s.getItem(CART_KEY));
    assert.deepEqual(readCart(s, 6), [ring("a")]);
  });
  test("a throwing or missing storage reads empty and writes false", () => {
    assert.deepEqual(readCart(throwing, 6), []);
    assert.deepEqual(readCart(null, 6), []);
    assert.equal(writeCart(throwing, [ring("a")]), false);
    assert.equal(writeCart(null, [ring("a")]), false);
  });
  test("bad JSON reads empty", () => {
    const s = memory();
    s.setItem(CART_KEY, "{nope");
    assert.deepEqual(readCart(s, 6), []);
  });
  test("writeCart dispatches the change event when it can", () => {
    let seen = 0;
    const g = globalThis as unknown as { dispatchEvent?: (e: unknown) => boolean };
    const had = g.dispatchEvent;
    g.dispatchEvent = (e) => { if ((e as { type?: string }).type === CART_EVENT) seen += 1; return true; };
    try {
      writeCart(memory(), []);
    } finally {
      if (had === undefined) delete g.dispatchEvent;
      else g.dispatchEvent = had;
    }
    assert.equal(seen, 1);
  });
  test("writeCart works with no dispatchEvent", () => {
    assert.equal(writeCart(memory(), []), true);
  });
});
