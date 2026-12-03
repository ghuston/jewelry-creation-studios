import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { decodeAmounts, encodeAmounts } from "./catalog-browse.ts";

describe("a piece's amounts on its card", () => {
  const amounts = { metal: { "14k-gold": 1715, "18k-gold": 2366 }, stones: { "lab-grown-diamonds": 808 } };
  const text = "metal=14k-gold:1715,18k-gold:2366;stones=lab-grown-diamonds:808";

  it("encodes groups with ';' and choices with ','", () => {
    assert.equal(encodeAmounts(amounts), text);
  });
  it("round-trips", () => {
    assert.deepEqual(decodeAmounts(encodeAmounts(amounts)), amounts);
  });
  it("an empty set is empty text and back", () => {
    assert.equal(encodeAmounts({}), "");
    assert.deepEqual(decodeAmounts(""), {});
  });
  it("junk decodes to nothing", () => {
    for (const junk of ["junk", "=", ";;;", "metal", "metal=", "metal=a:b", "metal=a:", "=a:1"]) assert.deepEqual(decodeAmounts(junk), {}, junk);
  });
  it("keeps the good parts and ignores the malformed ones", () => {
    assert.deepEqual(decodeAmounts("metal=a:1,bad,b:x,c:3;oops;stones=d:4"), { metal: { a: 1, c: 3 }, stones: { d: 4 } });
  });
  it("ids that are not plain slugs are ignored, and no prototype is written", () => {
    const result = decodeAmounts("__proto__=a:1;constructor=b:2;metal=__proto__:1,Bad:2,ok:3");
    // "constructor" is a plain slug: it becomes an own key, never a write to the prototype.
    assert.deepEqual(Object.keys(result).sort(), ["constructor", "metal"]);
    assert.deepEqual(result["metal"], { ok: 3 });
    assert.ok(Object.hasOwn(result, "constructor"));
    assert.equal(Object.getPrototypeOf(result), Object.prototype);
    assert.equal(({} as Record<string, unknown>)["a"], undefined);
  });
  it("decimals are kept", () => {
    assert.deepEqual(decodeAmounts("metal=a:12.5"), { metal: { a: 12.5 } });
  });
});
