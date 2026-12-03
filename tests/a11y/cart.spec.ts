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

const headerCart = (page: Page) => page.locator("header").getByRole("link", { name: /^Cart,/ });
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
  await expect(headerCart(page)).toHaveAccessibleName("Cart, 2 rings");
  await expectClean(page, "/cart (two rings)");
});

test("removing a ring moves focus to the next ring, then to the page heading, and the header count follows", async ({ page }) => {
  await seed(page, [GOLD, SILVER]);
  await page.goto("/cart", { waitUntil: "networkidle" });
  const names = await ringHeadings(page).allInnerTexts();
  await page.getByRole("button", { name: cartWords.removeName(names[0]!) }).click();
  await expect(ringHeadings(page)).toHaveCount(1);
  await expect(ringHeadings(page).first()).toBeFocused();
  await expect(headerCart(page)).toHaveAccessibleName("Cart, 1 ring");
  await page.getByRole("button", { name: cartWords.removeName(names[1]!) }).click();
  await expect(page.getByText(cartWords.empty)).toBeVisible();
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
  await page.getByRole("button", { name: cartWords.removeName("no-such-design") }).click();
  await expect(page.getByText(cartWords.unavailable)).toHaveCount(0);
});

test("Add to cart on a design's page adds a ring, says so, and the header shows the count; the same design can be added again", async ({ page }) => {
  await page.goto("/designs/51591", { waitUntil: "networkidle" });
  await expect(headerCart(page)).toHaveCount(0);
  const add = page.getByRole("button", { name: cartWords.addToCart });
  await add.click();
  await expect(page.getByRole("status").filter({ hasText: cartWords.added })).toContainText(cartWords.viewCart(1));
  await expect(headerCart(page)).toHaveAccessibleName("Cart, 1 ring");
  await add.click();
  await expect(page.getByRole("status").filter({ hasText: cartWords.added })).toContainText(cartWords.viewCart(2));
  await expect(headerCart(page)).toHaveAccessibleName("Cart, 2 rings");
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
  await expect(headerCart(page)).toHaveAccessibleName("Cart, 6 rings");
});

test("with rings in the cart the header's menu, wordmark, cart link and booking button never overlap", async ({ page }) => {
  await seed(page, [GOLD, SILVER]);
  for (const width of [320, 360, 390, 768, 1024]) {
    await page.setViewportSize({ width, height: 700 });
    await page.goto("/", { waitUntil: "networkidle" });
    // Below 360px the link is left out so the booking button stays on screen.
    await expect(headerCart(page)).toBeVisible({ visible: width >= 360 });
    const [menu, wordmark, cart, book] = await Promise.all(
      [page.locator("header button[aria-expanded]"), page.locator("header a[href='/']"), headerCart(page), page.locator("header > div > div").last().locator("a").last()].map((box) => box.boundingBox()),
    );
    expect(menu && wordmark && menu.x + menu.width <= wordmark.x, `menu and wordmark at ${width}`).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `no sideways scroll at ${width}`).toBeLessThanOrEqual(width);
    if (width < 360) continue;
    expect(wordmark && cart && wordmark.x + wordmark.width <= cart.x, `wordmark and cart link at ${width}`).toBe(true);
    expect(cart && book && cart.x + cart.width <= book.x, `cart link and button at ${width}`).toBe(true);
  }
});
