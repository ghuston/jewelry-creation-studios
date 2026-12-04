import assert from "node:assert/strict";
import { test } from "node:test";
import { stockPhotoProblems } from "./stock-photos.mjs";

test("a stock photo in a content file is a launch problem, once per use, with its line", () => {
  const text = '{\n  "src": "/images/stock/torch-wide.webp",\n  "other": "/images/uploads/real.webp",\n  "src": "/images/stock/bench-tile.webp"\n}';
  assert.deepEqual(stockPhotoProblems("src/content/pages/home.json", text), [
    "src/content/pages/home.json:2  stock photo /images/stock/torch-wide.webp: replace it with Christian's own",
    "src/content/pages/home.json:4  stock photo /images/stock/bench-tile.webp: replace it with Christian's own",
  ]);
});

test("a file with no stock photo has no problem", () => {
  assert.deepEqual(stockPhotoProblems("a.json", '{ "src": "/images/uploads/real.webp" }'), []);
});

test("a stock photo the owner approved for launch is not a problem; the others still are", () => {
  const text = '{\n  "src": "/images/stock/torch-wide.webp",\n  "src": "/images/stock/bench-tile.webp"\n}';
  assert.deepEqual(stockPhotoProblems("a.json", text, ["/images/stock/torch-wide.webp"]), [
    "a.json:3  stock photo /images/stock/bench-tile.webp: replace it with Christian's own",
  ]);
});
