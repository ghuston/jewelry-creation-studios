import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// This site's own header menu and hero slideshow (src/components/site, src/site-blocks/slideshow-hero).

const menuButton = (page: Page) => page.locator("header button[aria-expanded]");

test.describe("the menu panel", () => {
  test("opens by keyboard, holds the eight pages, and Escape closes it and returns focus", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const button = menuButton(page);
    await expect(button).toHaveAccessibleName("Menu");
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(button).toHaveAttribute("aria-expanded", "true");
    const links = page.locator("#site-menu a");
    await expect(links).toHaveText(["Designs", "The Workshop", "Wedding Bands", "Gift Certificates", "Questions", "About", "Book", "Contact"]);
    await page.keyboard.press("Tab");
    await expect(links.first()).toBeFocused();
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(button).toBeFocused();
  });

  test("a closed panel is out of the tab order", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await menuButton(page).focus();
    await page.keyboard.press("Tab");
    await expect(page.locator("header a[href='/']")).toBeFocused();
  });

  test("closes when focus moves past it, on a press outside, and when a link is followed", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const button = menuButton(page);
    await button.click();
    await page.locator("#site-menu a").last().focus();
    await page.keyboard.press("Tab");
    await expect(button).toHaveAttribute("aria-expanded", "false");

    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await page.mouse.click(5, (page.viewportSize()?.height ?? 700) - 5);
    await expect(button).toHaveAttribute("aria-expanded", "false");

    await button.click();
    await page.locator("#site-menu a", { hasText: "Questions" }).click();
    await page.waitForURL("**/questions");
    await expect(menuButton(page)).toHaveAttribute("aria-expanded", "false");
  });

  test("nothing spills sideways at 320 pixels", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/", { waitUntil: "networkidle" });
    await menuButton(page).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    const last = page.locator("#site-menu a").last();
    await last.focus();
    await expect(last).toBeInViewport();
  });
});

test("the menu button, wordmark and booking button never overlap", async ({ page }) => {
  for (const width of [320, 360, 390, 768, 1024]) {
    await page.setViewportSize({ width, height: 700 });
    await page.goto("/", { waitUntil: "networkidle" });
    const boxes = [menuButton(page), page.locator("header a[href='/']"), page.locator("header > div > div").last().locator("a").last()];
    const [menu, wordmark, book] = await Promise.all(boxes.map((box) => box.boundingBox()));
    expect(menu && wordmark && menu.x + menu.width <= wordmark.x, `menu and wordmark at ${width}`).toBe(true);
    expect(wordmark && book && wordmark.x + wordmark.width <= book.x, `wordmark and button at ${width}`).toBe(true);
  }
});

test("without JavaScript there is no dead menu button, and the footer lists the pages", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto("/");
  await expect(menuButton(page)).toBeHidden();
  await expect(page.locator("footer a[href='/workshop']")).toBeVisible();
  await expect(page.locator(".hl-slide")).toHaveCount(1);
  await context.close();
});

test.describe("the hero slideshow", () => {
  test("has a pause button that stops and starts it", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ reducedMotion: "no-preference", baseURL });
    const page = await context.newPage();
    await page.goto("/", { waitUntil: "networkidle" });
    const pause = page.getByRole("button", { name: "Pause the photos" });
    await expect(pause).toBeVisible();
    const state = () => page.locator(".hl-slide").first().evaluate((slide) => getComputedStyle(slide).animationPlayState);
    expect(await state()).toBe("running");
    await pause.click();
    expect(await state()).toBe("paused");
    await page.getByRole("button", { name: "Play the photos" }).click();
    expect(await state()).toBe("running");
    await context.close();
  });

  test("under reduced motion it is one still photo with no button and nothing more to load", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator(".hl-slide")).toHaveCount(1);
    await expect(page.locator(".hl-slides-toggle")).toHaveCount(0);
  });

  test("a photo that fails to load leaves the first one standing", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ reducedMotion: "no-preference", baseURL });
    const page = await context.newPage();
    await page.route("**/images/stock/bands-*", (route) => route.abort());
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator(".hl-slides")).not.toHaveAttribute("data-running", "");
    await expect(page.locator(".hl-slides-toggle")).toHaveCount(0);
    expect(await page.locator(".hl-slide").first().evaluate((slide) => getComputedStyle(slide).opacity)).toBe("1");
    await context.close();
  });
});
