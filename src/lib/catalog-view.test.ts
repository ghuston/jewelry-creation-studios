import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { exampleCatalog } from "../catalog/example.ts";
import { readFileSync } from "node:fs";
import { formatWholeRange, materialsRange } from "../catalog/final-price.ts";
import type { PricingTable } from "../catalog/schema.ts";
import { catalogWords } from "../content/catalog.ts";
import { cardPrice, factsOf, itemView, listPrice, materialsRangeOf, pricingForItems, quietFacts } from "../components/hl/catalog-data.ts";

const { settings, pricing, items } = exampleCatalog;
const first = items[0]!;

describe("the catalog's card and item lines", () => {
  it("the item page shows the default range with the first choices", () => {
    const price = cardPrice(itemView(first), pricing);
    assert.match(price.text, /^\$[\d,]+ to \$[\d,]+$|^\$[\d,]+$/);
  });
  it("a piece whose price is left to ask about shows the on-request words", () => {
    const ask = items.find((item) => item.data["price"] === "ask");
    assert.ok(ask);
    assert.deepEqual(cardPrice(itemView(ask), pricing), { text: "Price on request" });
    assert.equal(listPrice(itemView(ask), pricing), "Price on request");
  });
  it("a card shows the base range when the piece has no amounts", () => {
    assert.equal(listPrice({ ...itemView(first), price: { low: 189, high: 1766 } }, pricing), "$189 to $1,766");
    assert.equal(listPrice({ ...itemView(first), price: { low: 249, high: 249 } }, pricing), "$249");
  });
  it("facts follow the site's filter order and use labels, not ids", () => {
    const facts = factsOf(itemView(first), settings);
    assert.equal(facts[0]?.name, "Type");
    assert.deepEqual(facts[0]?.labels, ["Jugs"]);
    assert.equal(quietFacts(itemView(first), settings, 2).split(", ").length, 2);
  });
});

describe("the materials range of a piece", () => {
  const read = (path: string): Record<string, unknown> => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8")) as Record<string, unknown>;
  const real = read("../content/pricing.json") as unknown as PricingTable;
  const piece = (slug: string) => itemView({ kind: "catalog", slug, status: "live", data: read(`../content/collections/catalog/${slug}.json`) });
  it("is the cheapest to the dearest combination of a piece's own amounts", () => {
    assert.deepEqual(materialsRangeOf(piece("51591"), real), materialsRange(real.amounts?.["51591"] ?? {}));
  });
  it("covers only the groups the piece has amounts for (d-32 is metal only)", () => {
    const view = piece("d-32");
    assert.deepEqual(Object.keys(real.amounts?.["d-32"] ?? {}), ["metal"]);
    const range = materialsRangeOf(view, real);
    assert.ok(range !== null && range.low <= range.high);
  });
  it("is null for a piece with no amounts, so no $0 is shown", () => {
    assert.equal(materialsRangeOf(itemView(first), pricing), null);
    assert.equal(materialsRangeOf(piece("51591"), pricingForItems(real, [])), null);
  });
  it("a card shows the whole-dollar materials range of a piece with amounts", () => {
    const range = materialsRange(real.amounts?.["51591"] ?? {});
    assert.ok(range !== null);
    assert.equal(listPrice(piece("51591"), real), formatWholeRange(range, real.currency, catalogWords.to));
  });
  it("carries the carats, or null", () => {
    assert.equal(piece("51591").carats, 1.01);
    assert.equal(itemView(first).carats, null);
  });
});

describe("the pricing sent to the browser", () => {
  it("keeps exact prices only for the named pieces", () => {
    const table = { ...pricing, exact: { a: { g: { c: 1 } }, b: { g: { c: 2 } } } };
    assert.deepEqual(pricingForItems(table, ["a"]).exact, { a: { g: { c: 1 } } });
    assert.deepEqual(pricingForItems(table, ["z"]).exact, {});
    assert.deepEqual(Object.keys(pricingForItems(table, ["a", "b"]).exact), ["a", "b"]);
    assert.equal(pricingForItems(table, ["a"]).currency, pricing.currency);
  });
  it("keeps amounts only for the named pieces, own keys only", () => {
    const table = { ...pricing, amounts: { a: { g: { c: 1 } }, b: { g: { c: 2 } } } };
    assert.deepEqual(pricingForItems(table, ["a"]).amounts, { a: { g: { c: 1 } } });
    assert.deepEqual(pricingForItems(table, ["z", "constructor"]).amounts, {});
    assert.deepEqual(pricingForItems(pricing, ["a"]).amounts, {});
  });
});
