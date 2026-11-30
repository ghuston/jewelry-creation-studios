import assert from "node:assert/strict";
import { test } from "node:test";
import setting from "../content/google-rating.json" with { type: "json" };
import { ratingView } from "./google-rating.ts";

test("the setting is a rating from 1 to 5 in tenths, a whole review count and the business the reviews belong to", () => {
  assert.ok(setting.rating >= 1 && setting.rating <= 5);
  assert.equal(Math.round(setting.rating * 10), setting.rating * 10);
  assert.ok(Number.isInteger(setting.reviews) && setting.reviews > 0);
  assert.equal(setting.business, "Choice Jewelers");
});

test("the row says whose reviews they are, and the stars fill to the rating", () => {
  assert.deepEqual(ratingView({ rating: 4.9, reviews: 90, business: "Choice Jewelers" }), {
    value: "4.9",
    label: "on Google: Choice Jewelers, 90 reviews",
    share: 0.98,
  });
  assert.equal(ratingView({ rating: 5, reviews: 1, business: "Choice Jewelers" }).value, "5.0");
  assert.equal(ratingView({ rating: 5, reviews: 1, business: "Choice Jewelers" }).label, "on Google: Choice Jewelers, 1 review");
});
