import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { bookingTerms } from "../content/terms.ts";

const page = (name: string): string => JSON.stringify(JSON.parse(readFileSync(new URL(`../content/pages/${name}.json`, import.meta.url), "utf8")));
const escaped = JSON.stringify(bookingTerms).slice(1, -1);

describe("the booking terms on the pages are the ones in src/content/terms.ts", () => {
  for (const name of ["book", "questions"]) {
    test(`${name}.json has the terms word for word`, () => {
      assert.ok(page(name).includes(escaped), `${name}.json does not hold bookingTerms exactly`);
    });
  }
});
