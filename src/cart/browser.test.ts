import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { addRing } from "./cart.ts";
import { browserStorage, focusAfterRemoval, newRingId } from "./browser.ts";

const original = Object.getOwnPropertyDescriptor(globalThis, "crypto");
afterEach(() => {
  if (original) Object.defineProperty(globalThis, "crypto", original);
});

describe("newRingId", () => {
  it("makes ids a cart accepts, and different each time", () => {
    const a = newRingId();
    const b = newRingId();
    assert.notEqual(a, b);
    assert.equal(addRing([], { item: "d-32", options: {}, ringSize: "" }, 6, a).ok, true);
    assert.match(a, /^[A-Za-z0-9-]{1,64}$/);
  });
  it("falls back to the time and random digits without crypto.randomUUID", () => {
    Object.defineProperty(globalThis, "crypto", { value: {}, configurable: true });
    assert.match(newRingId(), /^r[a-z0-9]+-[a-z0-9]+$/);
  });
});

describe("browserStorage", () => {
  it("is null when the browser refuses access to its storage", () => {
    const before = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    Object.defineProperty(globalThis, "localStorage", {
      get() {
        throw new Error("blocked");
      },
      configurable: true,
    });
    try {
      assert.equal(browserStorage(), null);
    } finally {
      if (before) Object.defineProperty(globalThis, "localStorage", before);
      else Reflect.deleteProperty(globalThis, "localStorage");
    }
  });
});

describe("focusAfterRemoval", () => {
  it("goes to the next ring, else the one before, else the page heading", () => {
    assert.equal(focusAfterRemoval(["a", "b", "c"], "a"), "b");
    assert.equal(focusAfterRemoval(["a", "b", "c"], "b"), "c");
    assert.equal(focusAfterRemoval(["a", "b", "c"], "c"), "b");
    assert.equal(focusAfterRemoval(["a"], "a"), null);
  });
});
