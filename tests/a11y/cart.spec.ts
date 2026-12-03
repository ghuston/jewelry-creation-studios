import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { CART_KEY } from "../../src/cart/cart";
import { cartWords } from "../../src/content/cart";
import { ringSizeHint } from "../../src/content/terms";

// The cart: the design page's Add to cart, the count in the header and the /cart page. The cart lives in localStorage, so the
// tests seed it before the page loads. Nothing here needs the Worker.

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

async function expectClean(page: Page, label: string) {
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(results.violations, `Accessibility violations on ${label}: ${results.violations.map((v) => `${v.id} ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`).join("; ")}`).toEqual([]);
}

type Seed = { id: string; item: string; options: Record<string, string>; ringSize: string };
const GOLD: Seed = { id: "ring-a", item: "51591", options: { metal: "14k-gold", stones: "lab-grown-diamonds" }, ringSize: "" };
const SILVER: Seed = { id: "ring-b", item: "d-32", options: { metal: "sterling-silver" }, ringSize: "" };

/** Saves a cart before the page's own scripts run. Only when there is none, so a reload keeps what the visitor typed. */
async function seed(page: Page, rings: Seed[]) {
  await page.addInitScript(
    ([key, value]) => {
      if (window.localStorage.getItem(key as string) === null) window.localStorage.setItem(key as string, value as string);
    },
    [CART_KEY, JSON.stringify(rings)],
  );
}

// The cart link is in the header from 768px up and in the menu panel below it; either way its words are "Cart, N rings".
const headerCart = (page: Page) => page.locator("header a[href='/cart']").first();
const ringHeadings = (page: Page) => page.locator("main ul > li h2");

test("an empty cart says so and points to the designs", async ({ page }) => {
  await page.goto("/cart", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { level: 1, name: cartWords.title })).toBeVisible();
  await expect(page.getByText(cartWords.empty)).toBeVisible();
  await expect(page.getByRole("link", { name: cartWords.choose.label })).toHaveAttribute("href", cartWords.choose.href);
  await expect(headerCart(page)).toHaveCount(0);
  await expect(page.getByRole("link", { name: cartWords.book.label })).toHaveCount(0);
  await expectClean(page, "/cart (empty)");
});

test("a cart with two rings lists them, totals them and has no violations", async ({ page }) => {
  await seed(page, [GOLD, SILVER]);
  await page.goto("/cart", { waitUntil: "networkidle" });
  await expect(ringHeadings(page)).toHaveCount(2);
  await expect(page.getByLabel(cartWords.ringSize)).toHaveCount(2);
  await expect(page.getByText(ringSizeHint)).toHaveCount(2);
  await expect(page.locator("#cart-totals + dl")).toContainText("$3,227.89");
  await expect(page.getByRole("button", { name: /^Remove / })).toHaveCount(2);
  await expect(page.getByRole("link", { name: cartWords.book.label })).toHaveAttribute("href", cartWords.book.href);
  await expect(page.getByText("Refund on cancellation: Christian to confirm")).toBeVisible();
  await expect(headerCart(page)).toContainText("Cart, 2 rings");
  await expectClean(page, "/cart (two rings)");
});

test("removing a ring moves focus to the next ring, then to the page heading, and the header count follows", async ({ page }) => {
  await seed(page, [GOLD, SILVER]);
  await page.goto("/cart", { waitUntil: "networkidle" });
  const names = await ringHeadings(page).allInnerTexts();
  await page.getByRole("button", { name: cartWords.removeName(names[0]!) }).click();
  await expect(ringHeadings(page)).toHaveCount(1);
  await expect(ringHeadings(page).first()).toBeFocused();
  await expect(headerCart(page)).toContainText("Cart, 1 ring");
  await page.getByRole("button", { name: cartWords.removeName(names[1]!) }).click();
  await expect(page.getByText(cartWords.empty, { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await expect(headerCart(page)).toHaveCount(0);
});

test("a ring size is saved as it is typed and is still there after a reload", async ({ page }) => {
  await seed(page, [GOLD]);
  await page.goto("/cart", { waitUntil: "networkidle" });
  const size = page.getByLabel(cartWords.ringSize);
  await size.fill("7 1/2");
  await size.blur();
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByLabel(cartWords.ringSize)).toHaveValue("7 1/2");
});

test("a design that is gone is marked, left out of the totals and can be removed", async ({ page }) => {
  await seed(page, [GOLD, { id: "ring-gone", item: "no-such-design", options: {}, ringSize: "" }]);
  await page.goto("/cart", { waitUntil: "networkidle" });
  await expect(page.getByText(cartWords.unavailable)).toBeVisible();
  await expect(page.locator("#cart-totals + dl")).not.toContainText("$0.00");
  await expect(page.getByLabel(cartWords.ringSize)).toHaveCount(1);
  // Until it is removed the page does not offer to book, and says why.
  await expect(page.getByRole("link", { name: cartWords.book.label })).toHaveCount(0);
  await expect(page.getByText(cartWords.removeUnavailable)).toBeVisible();
  await expectClean(page, "/cart (a design is gone)");
  await page.getByRole("button", { name: cartWords.removeName(cartWords.positioned(cartWords.unnamed, 2, 2)) }).click();
  await expect(page.getByText(cartWords.unavailable)).toHaveCount(0);
  await expect(page.getByText(cartWords.removeUnavailable)).toHaveCount(0);
  await expect(page.getByRole("link", { name: cartWords.book.label })).toHaveAttribute("href", cartWords.book.href);
});

test("a ring's photo is decorative beside its linked name, and removing a ring is announced with the new total", async ({ page }) => {
  await seed(page, [GOLD, SILVER]);
  await page.goto("/cart", { waitUntil: "networkidle" });
  const photos = page.locator("main ul > li img");
  expect(await photos.count()).toBeGreaterThan(0);
  for (const photo of await photos.all()) await expect(photo).toHaveAttribute("alt", "");
  const names = await ringHeadings(page).allInnerTexts();
  await page.getByRole("button", { name: cartWords.removeName(names[0]!) }).click();
  const status = page.getByRole("status").filter({ hasText: /^Removed / });
  await expect(status).toContainText(cartWords.removed(names[0]!));
  const said = await status.innerText();
  expect(said).toMatch(/Your total is now \$[\d,]+\.\d\d\.$/);
  await expect(page.locator("#cart-totals + dl")).toContainText(said.replace(/^.*now /, "").replace(/\.$/, ""));
  await page.getByRole("button", { name: cartWords.removeName(names[1]!) }).click();
  await expect(page.getByRole("status").filter({ hasText: /^Removed / })).toHaveText(cartWords.removedLast(names[1]!));
});

test("Add to cart on a design's page adds a ring, says so, and the header shows the count; the same design can be added again", async ({ page }) => {
  await page.goto("/designs/51591", { waitUntil: "networkidle" });
  await expect(headerCart(page)).toHaveCount(0);
  const add = page.getByRole("button", { name: cartWords.addToCart });
  await add.click();
  await expect(page.getByRole("status").filter({ hasText: cartWords.added })).toContainText(cartWords.viewCart(1));
  await expect(headerCart(page)).toContainText("Cart, 1 ring");
  await add.click();
  await expect(page.getByRole("status").filter({ hasText: cartWords.added })).toContainText(cartWords.viewCart(2));
  await expect(headerCart(page)).toContainText("Cart, 2 rings");
  await expect(page.getByText("To book, you pay the workshop fee for each ring.")).toBeVisible();
  await expectClean(page, "/designs/51591 after adding to the cart");
  await page.getByRole("link", { name: cartWords.viewCart(2) }).click();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(ringHeadings(page)).toHaveCount(2);
});

test("a full cart says so instead of adding another ring", async ({ page }) => {
  const six = Array.from({ length: 6 }, (_, n) => ({ ...SILVER, id: `ring-${n}` }));
  await seed(page, six);
  await page.goto("/designs/51591", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: cartWords.addToCart }).click();
  await expect(page.getByRole("status").filter({ hasText: cartWords.full(6) })).toBeVisible();
  await expect(headerCart(page)).toContainText("Cart, 6 rings");
});

test("with rings in the cart, the header shows the cart link from 768px up and the menu panel carries it below, with nothing overlapping", async ({ page }) => {
  await seed(page, [GOLD, SILVER]);
  for (const width of [320, 360, 390, 767, 768, 1024]) {
    await page.setViewportSize({ width, height: 700 });
    await page.goto("/", { waitUntil: "networkidle" });
    const link = page.locator("header .justify-self-end a[href='/cart']");
    await expect(link).toHaveCount(1);
    const wide = width >= 768;
    const header = page.locator("header > div > div").last();
    const [menu, wordmark, book] = await Promise.all([page.locator("header button[aria-expanded]"), page.locator("header a[href='/']"), header.locator("a").last()].map((box) => box.boundingBox()));
    expect(menu && wordmark && menu.x + menu.width <= wordmark.x, `menu and wordmark at ${width}`).toBe(true);
    expect(wordmark && book && wordmark.x + wordmark.width <= book.x, `wordmark and button at ${width}`).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `no sideways scroll at ${width}`).toBeLessThanOrEqual(width);
    if (wide) {
      const cart = await link.boundingBox();
      expect(wordmark && cart && book && wordmark.x + wordmark.width <= cart.x && cart.x + cart.width <= book.x, `cart link between the wordmark and the button at ${width}`).toBe(true);
    } else {
      await expect(link).toBeHidden();
      await page.locator("header button[aria-expanded]").click();
      const item = page.locator("#site-menu").getByRole("link", { name: "Cart, 2 rings" });
      await expect(item).toBeVisible();
    }
  }
});

test("if the prices cannot be loaded the rings can still be removed, and Try again loads them", async ({ page }) => {
  await seed(page, [GOLD, SILVER]);
  let fail = true;
  await page.route("**/catalog.json", (route) => (fail ? route.fulfill({ status: 500, body: "no" }) : route.continue()));
  await page.goto("/cart", { waitUntil: "networkidle" });
  await expect(page.getByText(cartWords.loadError)).toBeVisible();
  await expect(ringHeadings(page)).toHaveCount(2);
  await expectClean(page, "/cart (prices failed)");
  // The prices are not known, so the rings are not named by their slugs.
  await expect(page.getByText("d-32")).toHaveCount(0);
  await expect(ringHeadings(page).first()).toHaveText(cartWords.unnamed);
  await page.getByRole("button", { name: cartWords.removeName(cartWords.positioned(cartWords.unnamed, 2, 2)) }).click();
  await expect(ringHeadings(page)).toHaveCount(1);
  fail = false;
  await page.getByRole("button", { name: cartWords.retry }).click();
  await expect(page.locator("#cart-totals + dl")).toBeVisible();
  await expect(page.getByText(cartWords.loadError)).toHaveCount(0);
});
