import { existsSync, readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page, type Route } from "@playwright/test";
import { FREE_SUMMARY_KEY, GIFT_CERTIFICATE_PATH, RESUME_KEY, type BookingSummary, type CheckoutRequest, type ConfirmAnswer, type GiftCertificateAnswer, type TimesAnswer } from "../../src/booking/api";
import { addDays, formatTime, localParts, zonedToUtc } from "../../src/booking/zone";
import { CART_KEY } from "../../src/cart/cart";
import { bookingWords } from "../../src/content/booking";
import { cartWords as CART_WORDS } from "../../src/content/cart";
import { bookingTerms, refundLine } from "../../src/content/terms";
import { dayName } from "../../src/lib/booking-flow";

// The booking block on the block showcase (/blocks) and the thank-you page. This site books from its cart, so the showcase shows
// the real flow: the rings in the cart (seeded into localStorage here, priced from the built /catalog.json), the people, the
// sessions the rings need, the details, a gift certificate, how much to pay now, the terms and one button. The Worker isn't
// running here: times, checkout, release and confirmation are answered by page.route, Turnstile by a stub that hands back a
// token, and the payment page by a stand-in. Nothing leaves the machine.

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const PANEL = "#showcase-booking-panel";
const PAY_PAGE = "https://checkout.stripe.test/c/pay/cs_test_abc123";
const ZONE = "America/Denver";
const words = bookingWords;
const cartWords = bookingWords.cart;

// 51591 in 14K gold with lab-grown diamonds (it has stones) and d-32 in sterling silver (none): $498.00 in workshop fees, $3,227.82 in all.
const STONES = { id: "r-stones", item: "51591", options: { metal: "14k-gold", stones: "lab-grown-diamonds" }, ringSize: "7" };
const SILVER = { id: "r-silver", item: "d-32", options: { metal: "sterling-silver" }, ringSize: "" };
const FEES = "$498.00";
const TOTAL = "$3,227.82";
const FEES_CENTS = 49800;
const TOTAL_CENTS = 322782;

const TURNSTILE_STUB = `(() => {
  let options = null;
  let count = 0;
  const issue = () => setTimeout(() => options.callback("test-token-" + ++count), 0);
  window.turnstile = {
    render(el, o) { options = o; issue(); return "w1"; },
    reset() { issue(); },
    remove() {},
  };
})();`;

async function expectClean(page: Page, label: string, include?: string) {
  const builder = new AxeBuilder({ page }).withTags(TAGS);
  if (include) builder.include(include);
  const results = await builder.analyze();
  expect(results.violations, `Accessibility violations on ${label}: ${results.violations.map((v) => `${v.id} ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`).join("; ")}`).toEqual([]);
}

const today = () => localParts(Date.now(), ZONE).date;
const isWeekend = (date: string) => ["sat", "sun"].includes(localParts(zonedToUtc(date, "12:00", ZONE) ?? 0, ZONE).weekday);
/** The first weekday on or after `days` days from today: the day the stub's first session falls on. */
function weekdayFrom(days: number): string {
  let date = addDays(today(), days);
  while (isWeekend(date)) date = addDays(date, 1);
  return date;
}

/** Weekdays only, 9:00 to 11:30 every 30 minutes, from `first` days away; a later session only inside the rule (1 to 30 days after the one before). */
function timesAnswer(url: URL, firstOffset: number): TimesAnswer {
  const index = Number(url.searchParams.get("index"));
  const from = url.searchParams.get("from") ?? today();
  const days = Number(url.searchParams.get("days") ?? "7");
  const chosen = (url.searchParams.get("chosen") ?? "").split(",").filter(Boolean).map(Number);
  const previous = chosen[index - 1];
  const first = index === 0 || previous === undefined ? addDays(today(), firstOffset) : addDays(localParts(previous, ZONE).date, 1);
  const last = index === 0 || previous === undefined ? addDays(today(), 90) : addDays(localParts(previous, ZONE).date, 30);
  const out: TimesAnswer = { ok: true, zone: ZONE, zoneName: "Mountain Standard Time", days: [], window: { first, last } };
  for (let step = 0; step < days; step += 1) {
    const date = addDays(from, step);
    if (date < first || date > last || isWeekend(date)) continue;
    const times = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30"].map((clock) => {
      const start = zonedToUtc(date, clock, ZONE) ?? 0;
      return { start, label: formatTime(start, ZONE) };
    });
    out.days.push({ date, times });
  }
  return out;
}

function summaryFor(request: CheckoutRequest): BookingSummary {
  return {
    reference: "bk_test_1",
    service: request.service === "workshop-with-stones" ? "Workshop with stones (two sessions)" : "Workshop without stones (one session)",
    party: request.party,
    sessions: request.starts.map((start) => ({ start, end: start + 3_600_000, label: `Tuesday, December 1, 2026, ${formatTime(start, ZONE)}` })),
    zoneName: "Mountain Standard Time",
    paidText: "",
    dueLaterText: "",
    item: null,
    certificateText: "",
  };
}

type Setup = {
  checkout?: { status: number; body: unknown };
  confirm?: unknown;
  gift?: { status?: number; body: GiftCertificateAnswer | string };
  /** The rings in the cart; an empty list is an empty cart. Default: both rings. */
  rings?: unknown[];
  /** How many days away the stub's first session may be. Default 10, so the balance is due after today. */
  firstOffset?: number;
};

async function setUp(page: Page, options: Setup = {}) {
  const sent: CheckoutRequest[] = [];
  const released: unknown[] = [];
  const lookups: unknown[] = [];
  const rings = options.rings ?? [STONES, SILVER];
  // Only when there is none, so a cart the page emptied stays empty on the next page.
  await page.addInitScript(
    ([key, value]) => {
      if (window.localStorage.getItem(key as string) === null) window.localStorage.setItem(key as string, value as string);
    },
    [CART_KEY, JSON.stringify(rings)],
  );
  await page.route("https://challenges.cloudflare.com/**", (route: Route) => route.fulfill({ status: 200, contentType: "text/javascript", body: TURNSTILE_STUB }));
  await page.route("**/api/booking/times**", (route: Route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(timesAnswer(new URL(route.request().url()), options.firstOffset ?? 10)) }));
  await page.route("**/api/booking/checkout", async (route: Route) => {
    const request = route.request().postDataJSON() as CheckoutRequest;
    sent.push(request);
    if (options.checkout) return route.fulfill({ status: options.checkout.status, contentType: "application/json", body: JSON.stringify(options.checkout.body) });
    const body = { ok: true, kind: "checkout", url: PAY_PAGE, sessionId: "cs_test_abc123", releaseToken: "rt_test_1", dueNow: (request.payNow ?? 0) / 100, currency: "usd" };
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  });
  await page.route(`**${GIFT_CERTIFICATE_PATH}`, async (route: Route) => {
    lookups.push(route.request().postDataJSON());
    const gift = options.gift ?? { body: { ok: true, ending: "JKMN", balanceMinor: 10000, currency: "usd" } };
    await route.fulfill({ status: gift.status ?? 200, contentType: "application/json", body: typeof gift.body === "string" ? gift.body : JSON.stringify(gift.body) });
  });
  await page.route("**/api/booking/release", async (route: Route) => {
    released.push(route.request().postDataJSON());
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  });
  await page.route("**/api/booking/confirm**", (route: Route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(options.confirm ?? { status: "error" }) }));
  await page.route("**/catalog.json", (route: Route) => route.fulfill({ status: 200, contentType: "application/json", path: "out/catalog.json" }));
  await page.route("https://checkout.stripe.test/**", (route: Route) => route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>Payment stand-in</title><p>Pay</p>" }));
  return { sent, released, lookups };
}

async function recordEvents(page: Page): Promise<unknown[][]> {
  const events: unknown[][] = [];
  await page.exposeFunction("__record", (name: string, params: unknown) => void events.push([name, params]));
  await page.addInitScript(() => {
    window.hlTrack = (name: string, params?: unknown) => void (window as unknown as { __record: (n: string, p: unknown) => void }).__record(name, params);
  });
  return events;
}

const block = (page: Page) => page.locator(PANEL);
const session = (flow: Locator, n: number, of: number) => flow.getByRole("region", { name: of === 1 ? words.singleSessionHeading : words.sessionHeading(n, of) });
const payGroup = (flow: Locator) => flow.getByRole("group", { name: cartWords.paymentLegend });
const payRadio = (flow: Locator, name: RegExp | string) => payGroup(flow).getByRole("radio", { name });
const amountField = (flow: Locator) => flow.getByLabel(cartWords.amountLabel, { exact: true });
const pay = (flow: Locator, amount: string) => flow.getByRole("button", { name: words.payButton(amount) });

/** Picks the first day with times (paging to later days when this week has none) and the first time on it. */
async function pickTime(section: Locator) {
  const group = section.getByRole("group", { name: words.dayGroupLegend });
  const open = group.locator("button:not([disabled])");
  await expect(section.getByText(words.loading)).toHaveCount(0);
  for (let weeks = 0; weeks < 8 && (await open.count()) === 0; weeks += 1) {
    await section.getByRole("button", { name: words.nextWeek }).click();
    await expect(section.getByText(words.loading)).toHaveCount(0);
  }
  const day = open.first();
  await expect(day).toBeVisible();
  await day.click();
  const first = section.getByRole("radio").first();
  await first.check({ force: true });
  await expect(first).toBeChecked();
}

/** Both sessions of the two-ring cart (the stones need two). */
async function pickBoth(flow: Locator) {
  await pickTime(session(flow, 1, 2));
  await expect(session(flow, 2, 2)).toBeVisible();
  await pickTime(session(flow, 2, 2));
}

/** The details form's one required question and one of the two ways to reach the visitor. */
async function fillDetails(flow: Locator, how: "email" | "phone" | "both" = "both") {
  await flow.getByLabel("Your name", { exact: true }).fill("Ada Lovelace");
  if (how !== "phone") await flow.getByLabel("Email", { exact: true }).fill("ada@example.org");
  if (how !== "email") await flow.getByLabel("Phone", { exact: true }).fill("555 0142");
}

/** The whole way to the payment step with both rings. */
async function toPayment(page: Page, flow: Locator) {
  await page.goto("/blocks", { waitUntil: "networkidle" });
  await pickBoth(flow);
  await fillDetails(flow);
  await expect(payGroup(flow)).toBeVisible();
}

test.describe("booking from the cart, on the showcase", () => {
  test("an empty cart says designs come first and links to them; no steps", async ({ page }) => {
    await setUp(page, { rings: [] });
    await page.goto("/blocks", { waitUntil: "networkidle" });
    const flow = block(page);
    await expect(flow.getByText(cartWords.empty)).toBeVisible();
    await expect(flow.getByRole("link", { name: cartWords.choose.label })).toHaveAttribute("href", cartWords.choose.href);
    await expect(flow.getByRole("button", { name: words.partyIncrease() })).toHaveCount(0);
    await expect(flow.getByRole("heading", { level: 3 })).toHaveCount(0);
    await expectClean(page, "/blocks (booking, empty cart)", PANEL);
  });

  test("the rings and totals come first, then the people and the first of two sessions", async ({ page }) => {
    await setUp(page);
    await page.goto("/blocks", { waitUntil: "networkidle" });
    const flow = block(page);
    const rings = flow.getByRole("region", { name: cartWords.ringsHeading });
    await expect(rings.getByRole("listitem")).toHaveCount(2);
    await expect(rings.getByText("Workshop fees", { exact: true })).toBeVisible();
    await expect(rings.getByText(FEES, { exact: true })).toBeVisible();
    await expect(rings.getByText(TOTAL, { exact: true }).first()).toBeVisible();
    await expect(flow.getByText(cartWords.twoSessions)).toBeVisible();
    await expect(flow.getByText(words.partyOutput(1))).toBeVisible();
    await expect(session(flow, 1, 2)).toBeVisible();
    await expect(session(flow, 2, 2)).toHaveCount(0);
    // The rings come before the people, and the people before the sessions.
    const top = async (locator: Locator) => (await locator.boundingBox())?.y ?? Number.NaN;
    const ringsAt = await top(rings);
    const peopleAt = await top(flow.getByText(cartWords.partyLegend));
    const sessionAt = await top(session(flow, 1, 2));
    expect(ringsAt).toBeLessThan(peopleAt);
    expect(peopleAt).toBeLessThan(sessionAt);
    await expectClean(page, "/blocks (booking, rings and first session)", PANEL);
  });

  test("rings without stones need one session", async ({ page }) => {
    await setUp(page, { rings: [SILVER] });
    await page.goto("/blocks", { waitUntil: "networkidle" });
    const flow = block(page);
    await expect(flow.getByText(cartWords.oneSession)).toBeVisible();
    await expect(session(flow, 1, 1)).toBeVisible();
    await pickTime(session(flow, 1, 1));
    await expect(session(flow, 2, 2)).toHaveCount(0);
    await fillDetails(flow, "email");
    await expect(pay(flow, "$249.00")).toBeVisible();
    await expect(payRadio(flow, /^Pay in full \$249\.00$/)).toBeVisible();
  });

  test("a ring that cannot be priced stops the flow and links to the cart", async ({ page }) => {
    await setUp(page, { rings: [STONES, { id: "r-gone", item: "no-such-design", options: {}, ringSize: "" }] });
    await page.goto("/blocks", { waitUntil: "networkidle" });
    const flow = block(page);
    await expect(flow.getByText(cartWords.stale)).toBeVisible();
    await expect(flow.getByRole("link", { name: cartWords.review.label })).toHaveAttribute("href", cartWords.review.href);
    await expect(flow.getByRole("button", { name: words.partyIncrease() })).toHaveCount(0);
    await expectClean(page, "/blocks (booking, stale ring)", PANEL);
  });

  test("how many people: one to six, separate from the rings; a change clears the times", async ({ page }) => {
    await setUp(page);
    await page.goto("/blocks", { waitUntil: "networkidle" });
    const flow = block(page);
    await expect(flow.getByText(cartWords.partyLegend)).toBeVisible();
    for (let i = 0; i < 5; i += 1) await flow.getByRole("button", { name: words.partyIncrease() }).click();
    await expect(flow.locator("output")).toHaveText(words.partyOutput(6));
    await expect(flow.getByRole("button", { name: words.partyIncrease() })).toHaveAttribute("aria-disabled", "true");
    await flow.getByRole("button", { name: words.partyDecrease() }).click();
    await expect(flow.locator("output")).toHaveText(words.partyOutput(5));
    await pickTime(session(flow, 1, 2));
    await expect(session(flow, 2, 2)).toBeVisible();
    await flow.getByRole("button", { name: words.partyDecrease() }).click();
    await expect(flow.getByText(words.clearedByParty()).first()).toBeVisible();
    await expect(session(flow, 2, 2)).toHaveCount(0);
  });

  test("contact details: a phone number alone is enough; neither is refused with the group's own words", async ({ page }) => {
    const { sent } = await setUp(page);
    await page.goto("/blocks", { waitUntil: "networkidle" });
    const flow = block(page);
    await pickBoth(flow);
    await expect(flow.getByRole("heading", { name: words.detailsHeading })).toBeFocused();
    await flow.getByLabel("Your name", { exact: true }).fill("Ada Lovelace");
    await pay(flow, FEES).click();
    const email = flow.getByLabel("Email", { exact: true });
    await expect(flow.getByText("Please add an email or a phone number.")).toBeVisible();
    await expect(email).toBeFocused();
    await expect(email).toHaveAttribute("aria-invalid", "true");
    expect(sent).toHaveLength(0);
    await expectClean(page, "/blocks (booking, contact error)", PANEL);
    await flow.getByLabel("Phone", { exact: true }).fill("555 0142");
    await pay(flow, FEES).click();
    await page.waitForURL(PAY_PAGE);
    expect(sent).toHaveLength(1);
    expect(sent[0]?.answers).toMatchObject({ name: "Ada Lovelace", email: "", phone: "555 0142" });
  });

  test("the payment step: three amounts, the due date, the terms and the gift line", async ({ page }) => {
    await setUp(page);
    const flow = block(page);
    await toPayment(page, flow);
    await expect(payRadio(flow, `Workshop fees only ${FEES}`)).toBeChecked();
    await expect(payRadio(flow, `Pay in full ${TOTAL}`)).not.toBeChecked();
    await expect(payRadio(flow, cartWords.another)).not.toBeChecked();
    await expect(payGroup(flow).getByRole("radio")).toHaveCount(3);
    const first = weekdayFrom(10);
    await expect(flow.getByText(cartWords.balanceDue(dayName(addDays(first, -3))))).toBeVisible();
    await expect(flow.getByText(cartWords.fullRequired)).toHaveCount(0);
    await expect(flow.getByText(cartWords.giftLine)).toBeVisible();
    await expect(flow.getByText(bookingTerms.slice(0, 40))).toBeVisible();
    const summary = flow.getByRole("region", { name: words.summaryHeading });
    await expect(summary.getByText(TOTAL, { exact: true })).toBeVisible();
    await expect(summary.getByText(FEES, { exact: true })).toBeVisible();
    await expect(summary.getByText("$2,729.82", { exact: true })).toBeVisible();
    await expect(pay(flow, FEES)).toBeVisible();
    await payRadio(flow, `Pay in full ${TOTAL}`).check({ force: true });
    await expect(pay(flow, TOTAL)).toBeVisible();
    await expect(summary.getByText(words.summary.dueLater)).toHaveCount(0);
    await expectClean(page, "/blocks (booking, payment)", PANEL);
  });

  test("another amount: any amount between the two; one outside says so and nothing is sent", async ({ page }) => {
    const { sent } = await setUp(page);
    const flow = block(page);
    await toPayment(page, flow);
    await payRadio(flow, cartWords.another).check({ force: true });
    const amount = amountField(flow);
    await expect(amount).toBeVisible();
    await expect(amount).toHaveAttribute("inputmode", "decimal");
    await expect(flow.getByText(cartWords.amountHint(FEES, TOTAL))).toBeVisible();
    await amount.fill("100");
    // The problem is said when the visitor leaves the field or sends the form, not while they type.
    await expect(flow.getByText(cartWords.amountProblems.range(FEES, TOTAL))).toHaveCount(0);
    await pay(flow, FEES).or(flow.getByRole("button", { name: cartWords.payNowGeneric })).click();
    const problem = flow.getByText(cartWords.amountProblems.range(FEES, TOTAL));
    await expect(problem).toBeVisible();
    await expect(amount).toBeFocused();
    await expect(amount).toHaveAttribute("aria-invalid", "true");
    const errorId = await problem.evaluate((el) => el.parentElement?.id ?? "");
    expect(((await amount.getAttribute("aria-describedby")) ?? "").split(" ")).toContain(errorId);
    expect(sent).toHaveLength(0);
    await expectClean(page, "/blocks (booking, amount error)", PANEL);
    await amount.fill("abc");
    await amount.blur();
    await expect(flow.getByText(cartWords.amountProblems.format)).toBeVisible();
    await amount.fill("1,000.50");
    await expect(pay(flow, "$1,000.50")).toBeVisible();
    await pay(flow, "$1,000.50").click();
    await page.waitForURL(PAY_PAGE);
    expect(sent[0]?.payNow).toBe(100050);
  });

  test("the balance's due date is said only while something is left to pay", async ({ page }) => {
    await setUp(page);
    const flow = block(page);
    await toPayment(page, flow);
    const line = flow.getByText(/The balance is due by/);
    await expect(line).toBeVisible();
    await payRadio(flow, `Pay in full ${TOTAL}`).check({ force: true });
    await expect(line).toHaveCount(0);
    await payRadio(flow, `Workshop fees only ${FEES}`).check({ force: true });
    await expect(line).toBeVisible();
  });

  test("a certificate that covers everything leaves one line, not two options, and no balance", async ({ page }) => {
    const booked = { ok: true, kind: "booked", summary: { ...summaryFor({ service: "workshop-with-stones", party: 1, starts: [1, 2] } as CheckoutRequest), certificateText: "Paid by gift certificate" }, emailed: true };
    const { sent } = await setUp(page, { gift: { body: { ok: true, ending: "JKMN", balanceMinor: TOTAL_CENTS + 5000, currency: "usd" } }, checkout: { status: 200, body: booked } });
    const flow = block(page);
    await page.goto("/blocks", { waitUntil: "networkidle" });
    await pickBoth(flow);
    await fillDetails(flow);
    await apply(flow);
    await expect(flow.getByText(cartWords.giftCovers)).toBeVisible();
    await expect(payGroup(flow).getByRole("radio")).toHaveCount(0);
    await expect(flow.getByText(/The balance is due by/)).toHaveCount(0);
    await expect(flow.getByText("$0.00")).toHaveCount(0);
    await expectClean(page, "/blocks (booking, certificate covers everything)", PANEL);
    await flow.getByRole("button", { name: words.confirmButton }).click();
    await page.waitForURL(/\/booking\/thanks\?booked=1/);
    expect(sent[0]).toMatchObject({ giftApplied: TOTAL_CENTS, payNow: 0 });
  });

  test("the details form says before sending that an email or a phone number is needed, and a failed group marks both fields", async ({ page }) => {
    await setUp(page);
    const flow = block(page);
    const group = (JSON.parse(readFileSync("src/content/forms/booking.json", "utf8")) as { oneOf: { hint: string; error: string }[] }).oneOf[0]!;
    await page.goto("/blocks", { waitUntil: "networkidle" });
    await pickBoth(flow);
    await flow.getByLabel("Your name", { exact: true }).fill("Ada Lovelace");
    const hint = flow.getByText(group.hint, { exact: true });
    await expect(hint).toBeVisible();
    const hintId = (await hint.getAttribute("id")) ?? "";
    expect(hintId).not.toBe("");
    const email = flow.getByLabel("Email", { exact: true });
    const phone = flow.getByLabel("Phone", { exact: true });
    const [hintBox, emailBox] = await Promise.all([hint.boundingBox(), email.boundingBox()]);
    expect(hintBox && emailBox && hintBox.y + hintBox.height <= emailBox.y, "the instruction comes before the first field").toBe(true);
    for (const field of [email, phone]) {
      expect(((await field.getAttribute("aria-describedby")) ?? "").split(" ")).toContain(hintId);
      await expect(field).not.toHaveAttribute("aria-invalid", "true");
    }
    await expect(flow.getByText(/^(Email|Phone) \(optional\)$/)).toHaveCount(0);
    await pay(flow, FEES).click();
    const error = flow.getByText(group.error, { exact: true });
    await expect(error).toBeVisible();
    const errorId = await error.evaluate((el) => el.parentElement?.id ?? "");
    for (const field of [email, phone]) {
      await expect(field).toHaveAttribute("aria-invalid", "true");
      const described = ((await field.getAttribute("aria-describedby")) ?? "").split(" ");
      expect(described).toContain(hintId);
      expect(described).toContain(errorId);
    }
    await expectClean(page, "/blocks (booking, email or phone missing)", PANEL);
  });

  test("what is posted: the rings and the card part, no price, amount or total of any kind", async ({ page }) => {
    const { sent } = await setUp(page);
    const events = await recordEvents(page);
    const flow = block(page);
    await toPayment(page, flow);
    await flow.getByRole("button", { name: words.partyIncrease() }).click();
    await expect(flow.getByText(words.clearedByParty()).first()).toBeVisible();
    await pickBoth(flow);
    await fillDetails(flow, "email");
    await pay(flow, FEES).click();
    await page.waitForURL(PAY_PAGE);
    expect(sent).toHaveLength(1);
    const request = sent[0]!;
    expect(request.service).toBe("workshop-with-stones");
    expect(request.party).toBe(2);
    expect(request.starts).toHaveLength(2);
    expect(request.cart).toEqual([STONES, SILVER]);
    expect(request.payNow).toBe(FEES_CENTS);
    expect(request.turnstileToken).toMatch(/^test-token-/);
    expect(request).not.toHaveProperty("item");
    expect(request).not.toHaveProperty("giftCode");
    // Exactly these keys: choices only, never a price, an amount or a total (the Worker prices the rings and judges payNow).
    expect(Object.keys(request).sort()).toEqual(["answers", "cart", "company_fax", "party", "payNow", "returnPath", "service", "starts", "turnstileToken"]);
    expect(events).toContainEqual(["begin_checkout", { value: 498, currency: "USD" }]);
  });

  test("the first session within three days: only the full amount, and the page says why", async ({ page }) => {
    const { sent } = await setUp(page, { firstOffset: 1 });
    const flow = block(page);
    await toPayment(page, flow);
    await expect(flow.getByText(cartWords.fullRequired)).toBeVisible();
    await expect(payGroup(flow).getByRole("radio")).toHaveCount(1);
    await expect(payRadio(flow, `Pay in full ${TOTAL}`)).toBeChecked();
    await expect(flow.getByText(/The balance is due by/)).toHaveCount(0);
    await expect(pay(flow, TOTAL)).toBeVisible();
    await expectClean(page, "/blocks (booking, full amount required)", PANEL);
    await pay(flow, TOTAL).click();
    await page.waitForURL(PAY_PAGE);
    expect(sent[0]?.payNow).toBe(TOTAL_CENTS);
  });

  test("an amount the Worker refuses: its range replaces the one shown and the visitor chooses again", async ({ page }) => {
    const { sent } = await setUp(page, { checkout: { status: 409, body: { ok: false, error: "amount_refused", minCents: TOTAL_CENTS, maxCents: TOTAL_CENTS, full: true } } });
    const flow = block(page);
    await toPayment(page, flow);
    await pay(flow, FEES).click();
    await expect(flow.getByText(cartWords.amountsChanged).first()).toBeVisible();
    await expect(flow.getByText(cartWords.fullRequired)).toBeVisible();
    await expect(payGroup(flow).getByRole("radio")).toHaveCount(1);
    await expect(payGroup(flow)).toBeVisible();
    await expect(flow.getByText(cartWords.paymentLegend)).toBeFocused();
    await expect(pay(flow, TOTAL)).not.toHaveAttribute("aria-busy", "true");
    expect(sent).toHaveLength(1);
    await expect(flow.getByLabel("Your name", { exact: true })).toHaveValue("Ada Lovelace");
  });

  test("a cart that changed: nothing was charged, and the visitor is sent to the cart", async ({ page }) => {
    await setUp(page, { checkout: { status: 409, body: { ok: false, error: "changed" } } });
    const flow = block(page);
    await toPayment(page, flow);
    await pay(flow, FEES).click();
    await expect(flow.getByText(words.errors.cartChanged)).toBeVisible();
    await expect(flow.getByRole("link", { name: cartWords.review.label })).toHaveAttribute("href", cartWords.review.href);
    await expect(flow.getByLabel("Your name", { exact: true })).toHaveValue("Ada Lovelace");
  });

  test("a time that was just taken sends focus back to that session", async ({ page }) => {
    await setUp(page, { checkout: { status: 409, body: { ok: false, error: "taken", index: 1 } } });
    const flow = block(page);
    await toPayment(page, flow);
    await pay(flow, FEES).click();
    await expect(flow.getByText(words.taken)).toBeVisible();
    await expect(session(flow, 2, 2).getByRole("heading", { name: words.sessionHeading(2, 2) })).toBeFocused();
    await expect(pay(flow, FEES)).toHaveCount(0);
  });

  test("a times failure says so and offers the contact link", async ({ page }) => {
    await setUp(page);
    await page.route("**/api/booking/times**", (route: Route) => route.fulfill({ status: 502, contentType: "application/json", body: JSON.stringify({ ok: false, error: "unavailable" }) }));
    await page.goto("/blocks", { waitUntil: "networkidle" });
    const flow = block(page);
    await expect(flow.getByText(words.timesFailed)).toBeVisible();
    await expect(flow.getByRole("link", { name: words.contactLink })).toBeVisible();
    await expectClean(page, "/blocks (booking, times failed)", PANEL);
  });

  test("back from the payment page: the rings, choices and amount return and the held times are released", async ({ page }) => {
    const { released } = await setUp(page);
    const first = zonedToUtc(weekdayFrom(10), "10:00", ZONE) ?? 0;
    const second = zonedToUtc(weekdayFrom(13), "10:00", ZONE) ?? 0;
    const resume = { service: "workshop-with-stones", party: 3, starts: [first, second], answers: { name: "Ada Lovelace", email: "ada@example.org", phone: "555 0142", occasion: "" }, sessionId: "cs_test_abc123", releaseToken: "rt_test_1", item: null, cart: [STONES, SILVER], payChoice: "other", payNow: 100000 };
    await page.addInitScript(([key, value]) => window.sessionStorage.setItem(key as string, value as string), [RESUME_KEY, JSON.stringify(resume)]);
    await page.goto("/blocks?checkout=cancelled", { waitUntil: "networkidle" });
    const flow = block(page);
    await expect(flow.getByText(words.cancelled)).toBeVisible();
    await expect(flow.locator("output")).toHaveText(words.partyOutput(3));
    await expect(flow.getByLabel("Your name", { exact: true })).toHaveValue("Ada Lovelace");
    await expect(payRadio(flow, cartWords.another)).toBeChecked();
    await expect(amountField(flow)).toHaveValue("1000");
    await expect(pay(flow, "$1,000.00")).toBeVisible();
    expect(released).toEqual([{ sessionId: "cs_test_abc123", releaseToken: "rt_test_1" }]);
    expect(await page.evaluate((key) => window.sessionStorage.getItem(key), RESUME_KEY)).toBeNull();
  });

  test("keyboard only: the three amounts are one radio group that the arrow keys move through", async ({ page }) => {
    await setUp(page);
    const flow = block(page);
    await toPayment(page, flow);
    await payRadio(flow, `Workshop fees only ${FEES}`).focus();
    await page.keyboard.press("ArrowDown");
    await expect(payRadio(flow, `Pay in full ${TOTAL}`)).toBeChecked();
    await page.keyboard.press("ArrowDown");
    await expect(payRadio(flow, cartWords.another)).toBeChecked();
    await page.keyboard.press("Tab");
    await expect(amountField(flow)).toBeFocused();
    await page.keyboard.type("750");
    await expect(pay(flow, "$750.00")).toBeVisible();
  });

  for (const width of [320, 390, 1440]) {
    test(`at ${width} wide: nothing scrolls sideways, targets are 44 px and axe is clean at the payment step`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
      await setUp(page);
      const flow = block(page);
      await toPayment(page, flow);
      await payRadio(flow, cartWords.another).check({ force: true });
      await amountField(flow).fill("1");
      await amountField(flow).blur();
      await expectClean(page, `/blocks (booking, payment, ${width})`, PANEL);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      for (const box of await payGroup(flow).locator("label > span, input[type=text]").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON() as { height: number }))) {
        expect(box.height).toBeGreaterThanOrEqual(44);
      }
    });
  }

  for (const emailed of [true, false]) {
  test(`a booking a certificate covers entirely goes to the thank-you page (${emailed ? "with an email" : "phone number only"})`, async ({ page }) => {
    test.skip(!existsSync("out/booking/thanks.html"), "this build has no booking thank-you page");
    const certificateText = "$498.00 from gift certificate ending JKMN, nothing left on it";
    const booked = { ok: true, kind: "booked", summary: { ...summaryFor({ service: "workshop-with-stones", party: 1, starts: [1, 2] } as CheckoutRequest), certificateText }, emailed };
    const { sent } = await setUp(page, { gift: { body: { ok: true, ending: "JKMN", balanceMinor: FEES_CENTS, currency: "usd" } }, checkout: { status: 200, body: booked } });
    const flow = block(page);
    await page.goto("/blocks", { waitUntil: "networkidle" });
    await pickBoth(flow);
    await fillDetails(flow, emailed ? "email" : "phone");
    await apply(flow);
    await expect(payRadio(flow, "Workshop fees only $0.00")).toBeChecked();
    await expect(flow.getByText(words.coveredNote)).toBeVisible();
    await flow.getByRole("button", { name: words.confirmButton }).click();
    await page.waitForURL(/\/booking\/thanks\?booked=1/);
    expect(sent[0]).toMatchObject({ giftCode: CODE, giftApplied: FEES_CENTS, payNow: 0 });
    await expect(page.getByRole("heading", { name: words.thanks.booked.heading })).toBeVisible();
    await expect(page.getByText(certificateText)).toBeVisible();
    await expect(page.getByText(words.thanks.booked.emailed)).toHaveCount(emailed ? 1 : 0);
    await expect(page.getByText(words.thanks.booked.notEmailed)).toHaveCount(emailed ? 0 : 1);
    await expectClean(page, "/booking/thanks (free booking)");
    // The booked rings have left the cart: no count in the header, and /cart is empty.
    await expect(page.locator("header a[href='/cart']")).toHaveCount(0);
    await page.goto("/cart", { waitUntil: "networkidle" });
    await expect(page.getByText(CART_WORDS.empty)).toBeVisible();
  });
  }
});

// The gift certificate step (design G1, G4, G10 to G13), now off the rings' own total: $498.00 in fees, $3,227.82 in all.
const CODE = "ABCD-EFGH-JKMN";
const GIFT_LABEL = words.gift.label;
const gift = (balanceMinor: number): { body: GiftCertificateAnswer } => ({ body: { ok: true, ending: "JKMN", balanceMinor, currency: "usd" } });
const codeField = (flow: Locator) => flow.getByLabel(GIFT_LABEL, { exact: true });
const appliedMessage = (flow: Locator) => flow.getByText(words.gift.applied("JKMN"), { exact: true }).locator("xpath=..");

async function apply(flow: Locator, text = CODE) {
  await codeField(flow).fill(text);
  await flow.getByRole("button", { name: words.gift.apply, exact: true }).click();
}

test.describe("a gift certificate at booking", () => {
  test("a certificate that covers part: the amounts follow it and what is sent", async ({ page }) => {
    const { sent, lookups } = await setUp(page, { gift: gift(10000) });
    const flow = block(page);
    await toPayment(page, flow);
    await expect(codeField(flow)).toBeVisible();
    await expect(flow.getByText(words.gift.help)).toBeVisible();
    await apply(flow);
    expect(lookups).toEqual([{ code: CODE }]);
    await expect(flow.getByText(words.gift.applied("JKMN"), { exact: true })).toBeVisible();
    await expect(flow.getByText(words.gift.takesOff("$100.00"))).toBeVisible();
    await expect(payRadio(flow, "Workshop fees only $398.00")).toBeChecked();
    await expect(payRadio(flow, "Pay in full $3,127.82")).toBeVisible();
    const summary = flow.getByRole("region", { name: words.summaryHeading });
    await expect(summary.getByText(TOTAL, { exact: true })).toBeVisible();
    await expect(summary.getByText("−$100.00", { exact: true })).toBeVisible();
    await expect(summary.getByText("$398.00", { exact: true })).toBeVisible();
    await expect(summary.getByText("$2,729.82", { exact: true })).toBeVisible();
    await pay(flow, "$398.00").click();
    await page.waitForURL(PAY_PAGE);
    expect(sent[0]).toMatchObject({ giftCode: CODE, giftApplied: 10000, payNow: 39800 });
    expect(Object.keys(sent[0] ?? {}).sort()).toEqual(["answers", "cart", "company_fax", "giftApplied", "giftCode", "party", "payNow", "returnPath", "service", "starts", "turnstileToken"]);
  });

  test("lower case, spaces and a trailing line break are read as the code", async ({ page }) => {
    const { sent, lookups } = await setUp(page, { gift: gift(10000) });
    const flow = block(page);
    await toPayment(page, flow);
    await codeField(flow).fill("abcd efgh-jkmn\n");
    await codeField(flow).press("Enter");
    await expect(flow.getByText(words.gift.applied("JKMN"), { exact: true })).toBeVisible();
    expect(lookups).toEqual([{ code: CODE }]);
    expect(sent).toHaveLength(0);
  });

  const problems: [string, GiftCertificateAnswer, number][] = [
    ["not_found", { ok: false, error: "not_found" }, 200],
    ["expired", { ok: false, error: "expired" }, 200],
    ["refunded", { ok: false, error: "refunded" }, 200],
    ["empty", { ok: false, error: "empty" }, 200],
    ["rate_limited", { ok: false, error: "rate_limited" }, 429],
    ["unavailable", { ok: false, error: "unavailable" }, 502],
  ];
  for (const [name, body, status] of problems) {
    test(`a ${name} code says so under the field and keeps focus there`, async ({ page }) => {
      await setUp(page, { gift: { status, body } });
      const flow = block(page);
      await toPayment(page, flow);
      await apply(flow);
      const message = flow.getByText(words.gift.problems[name as keyof typeof words.gift.problems], { exact: true });
      await expect(message).toBeVisible();
      await expect(codeField(flow)).toBeFocused();
      await expect(codeField(flow)).toHaveAttribute("aria-invalid", "true");
      const errorId = await message.evaluate((el) => el.parentElement?.id ?? "");
      expect(((await codeField(flow).getAttribute("aria-describedby")) ?? "").split(" ")).toContain(errorId);
      await expect(pay(flow, FEES)).toBeVisible();
    });
  }

  test("the Worker's changed balance keeps the choices and shows the new amounts", async ({ page }) => {
    const { sent } = await setUp(page, { gift: gift(10000), checkout: { status: 409, body: { ok: false, error: "gift_changed", balanceMinor: 5000 } } });
    const flow = block(page);
    await toPayment(page, flow);
    await apply(flow);
    await pay(flow, "$398.00").click();
    await expect(flow.getByText(words.errors.giftChanged)).toBeVisible();
    // Said once, by the status region beside the button: a second, delayed announcement used to repeat it on slow machines.
    await page.waitForTimeout(250);
    await expect(flow.getByText(words.errors.giftChanged)).toHaveCount(1);
    await expect(flow.getByText(words.gift.takesOff("$50.00"))).toBeVisible();
    await expect(pay(flow, "$448.00")).toBeVisible();
    await expect(flow.getByLabel("Your name", { exact: true })).toHaveValue("Ada Lovelace");
    expect(sent).toHaveLength(1);
  });

  test("a refused certificate comes off, says why under the field and takes focus", async ({ page }) => {
    await setUp(page, { gift: gift(10000), checkout: { status: 409, body: { ok: false, error: "gift_refused", problem: "expired" } } });
    const flow = block(page);
    await toPayment(page, flow);
    await apply(flow);
    await pay(flow, "$398.00").click();
    await expect(flow.getByText(words.gift.problems.expired, { exact: true })).toBeVisible();
    await expect(flow.getByText(words.gift.applied("JKMN"))).toHaveCount(0);
    await expect(codeField(flow)).toBeFocused();
    await expect(pay(flow, FEES)).toBeVisible();
  });

  test("Remove takes it off, puts focus back in the field and restores the amounts", async ({ page }) => {
    await setUp(page, { gift: gift(10000) });
    const flow = block(page);
    await toPayment(page, flow);
    await apply(flow);
    await expect(appliedMessage(flow)).toBeFocused();
    await flow.getByRole("button", { name: new RegExp(`^${words.gift.remove}`) }).click();
    await expect(codeField(flow)).toBeFocused();
    await expect(pay(flow, FEES)).toBeVisible();
    await expect(flow.getByRole("region", { name: words.summaryHeading }).getByText(words.summary.gift, { exact: true })).toHaveCount(0);
  });

  test("a code typed but not applied stops the booking, so nobody pays in full by forgetting Apply", async ({ page }) => {
    const { sent } = await setUp(page, { gift: gift(10000) });
    const flow = block(page);
    await toPayment(page, flow);
    await codeField(flow).fill("abcd-efgh-jkmn");
    await pay(flow, FEES).click();
    await expect(flow.getByText(words.gift.problems.pending)).toBeVisible();
    await expect(codeField(flow)).toBeFocused();
    expect(sent).toEqual([]);
    await codeField(flow).fill("");
    await pay(flow, FEES).click();
    await page.waitForURL(PAY_PAGE);
    expect(sent[0]).not.toHaveProperty("giftCode");
  });

  for (const width of [320, 1440]) {
    test(`axe is clean at ${width} wide: empty, error and applied`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await setUp(page, { gift: gift(10000) });
      const flow = block(page);
      await toPayment(page, flow);
      await expectClean(page, `/blocks (certificate, empty, ${width})`, PANEL);
      await apply(flow, "12345");
      await expect(flow.getByText(words.gift.problems.format)).toBeVisible();
      await expectClean(page, `/blocks (certificate, error, ${width})`, PANEL);
      await apply(flow);
      await expect(flow.getByText(words.gift.applied("JKMN"), { exact: true })).toBeVisible();
      await expectClean(page, `/blocks (certificate, applied, ${width})`, PANEL);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    });
  }
});

test.describe("the thank-you page", () => {
  test.skip(!existsSync("out/booking/thanks.html"), "this build has no booking thank-you page");
  const summary: BookingSummary = {
    reference: "pi_test_1",
    service: "Workshop",
    party: 3,
    sessions: [
      { start: 1, end: 2, label: "Tuesday, December 1, 2026, 9:00 AM" },
      { start: 3, end: 4, label: "Friday, December 4, 2026, 9:00 AM" },
    ],
    zoneName: "Central Standard Time",
    paidText: "$112.50",
    dueLaterText: "$337.50 due later",
    item: null,
    certificateText: "",
  };
  const paid = (booked: "booked" | "clash" | "waiting"): ConfirmAnswer => ({ status: "paid", booked, summary, value: 112.5, currency: "USD", transactionId: "pi_test_1", emailed: true });

  test("booked: the times, the amount paid, what is due later, and one purchase", async ({ page }) => {
    await setUp(page, { confirm: paid("booked") });
    const events = await recordEvents(page);
    await page.goto("/booking/thanks?session_id=cs_test_abc123", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: words.thanks.booked.heading })).toBeFocused();
    await expect(page.getByText(words.thanks.booked.paid("$112.50"))).toBeVisible();
    await expect(page.getByText("$337.50 due later")).toBeVisible();
    await expect(page.getByText("Friday, December 4, 2026, 9:00 AM")).toBeVisible();
    await expect(page.getByText(words.thanks.booked.emailed)).toBeVisible();
    expect(page.url()).not.toContain("session_id");
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: words.thanks.booked.heading })).toBeVisible();
    expect(events.filter(([name]) => name === "purchase")).toEqual([["purchase", { value: 112.5, currency: "USD", transaction_id: "pi_test_1" }]]);
    await expectClean(page, "/booking/thanks (booked)");
  });

  for (const booked of ["booked", "clash", "waiting"] as const) {
    test(`${booked}: the booked rings leave the cart, and a ring added since stays`, async ({ page }) => {
      const added = { id: "r-added-later", item: "d-32", options: { metal: "sterling-silver" }, ringSize: "" };
      await setUp(page, { confirm: paid(booked), rings: [STONES, SILVER, added] });
      // What /book saved before the visitor went to the payment page: the rings it booked.
      await page.addInitScript(
        ([key, value]) => {
          if (window.sessionStorage.getItem(key as string) === null) window.sessionStorage.setItem(key as string, value as string);
        },
        [RESUME_KEY, JSON.stringify({ service: "workshop-with-stones", party: 1, starts: [1, 2], answers: {}, sessionId: "cs_test_abc123", releaseToken: "rt_test_1", item: null, cart: [STONES, SILVER], payChoice: "fees", payNow: FEES_CENTS })],
      );
      await page.goto("/booking/thanks?session_id=cs_test_abc123", { waitUntil: "networkidle" });
      await expect(page.locator("header a[href='/cart']").first()).toContainText("Cart, 1 ring");
      expect(await page.evaluate((key) => window.localStorage.getItem(key), CART_KEY)).toContain("r-added-later");
      expect(await page.evaluate((key) => window.localStorage.getItem(key), CART_KEY)).not.toContain("r-stones");
    });
  }

  test("a cart booking: the rings, what is due later and by when, and the terms", async ({ page }) => {
    const cart: BookingSummary = { ...summary, paidText: "$498.00", dueLaterText: "$2,729.82 due later", rings: ["Halo ring, 14K gold, Lab-grown diamonds, size 7", "Plain band, Sterling silver, size not given"], balanceDueBy: "Friday, December 18, 2026" };
    await setUp(page, { confirm: { ...paid("booked"), summary: cart } });
    await page.goto("/booking/thanks?session_id=cs_test_abc123", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: words.thanks.booked.heading })).toBeFocused();
    await expect(page.getByText(words.thanks.booked.paid("$498.00"))).toBeVisible();
    await expect(page.getByText("$2,729.82 due later")).toBeVisible();
    await expect(page.getByText(words.thanks.booked.balanceDueBy("Friday, December 18, 2026"))).toBeVisible();
    await expect(page.getByText("Halo ring, 14K gold, Lab-grown diamonds, size 7")).toBeVisible();
    await expect(page.getByText(bookingTerms)).toBeVisible();
    await expect(page.getByText(refundLine.replace(/^\[\[|\]\]$/g, ""))).toBeVisible();
    await expectClean(page, "/booking/thanks (cart booking)");
  });

  test("clash: the owner will be in touch, and no times are promised", async ({ page }) => {
    await setUp(page, { confirm: paid("clash") });
    await page.goto("/booking/thanks?session_id=cs_test_abc123", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: words.thanks.clash.heading })).toBeVisible();
    await expect(page.getByText(/will contact you about your time/)).toBeVisible();
    await expect(page.getByText("Friday, December 4, 2026, 9:00 AM")).toHaveCount(0);
    await expectClean(page, "/booking/thanks (clash)");
  });

  test("waiting, not paid and error each say so", async ({ page }) => {
    for (const [confirm, heading] of [
      [paid("waiting"), words.thanks.waiting.heading],
      [{ status: "unpaid" }, words.thanks.notPaid.heading],
      [{ status: "lapsed" }, words.thanks.lapsed.heading],
      [{ status: "error" }, words.thanks.error.heading],
    ] as const) {
      await setUp(page, { confirm });
      await page.goto("/booking/thanks?session_id=cs_test_abc123", { waitUntil: "networkidle" });
      await expect(page.getByRole("heading", { name: heading })).toBeVisible();
      await expectClean(page, `/booking/thanks (${heading})`);
      await page.unrouteAll({ behavior: "ignoreErrors" });
    }
  });

  test("without a session id the page says nothing was found", async ({ page }) => {
    await setUp(page);
    await page.goto("/booking/thanks", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: words.thanks.notPaid.heading })).toBeVisible();
  });

  test("a booking a certificate covered says what it paid and never says money was taken", async ({ page }) => {
    const certificateText = "$450 from gift certificate ending JKMN, $50 left on it";
    await setUp(page);
    await page.addInitScript(([key, value]) => window.sessionStorage.setItem(key as string, value as string), [FREE_SUMMARY_KEY, JSON.stringify({ ...summary, paidText: "", dueLaterText: "", certificateText })]);
    await page.goto("/booking/thanks?booked=1", { waitUntil: "networkidle" });
    await expect(page.getByText(words.thanks.booked.free)).toBeVisible();
    await expect(page.getByText(certificateText)).toBeVisible();
    await expect(page.getByText(/payment of/i)).toHaveCount(0);
    await expectClean(page, "/booking/thanks (covered by a certificate)");
  });

  test("a paid booking with a certificate shows its line beside the payment", async ({ page }) => {
    const certificateText = "$100 from gift certificate ending JKMN, nothing left on it";
    await setUp(page, { confirm: { ...paid("booked"), summary: { ...summary, paidText: "$12.50", certificateText } } });
    await page.goto("/booking/thanks?session_id=cs_test_abc123", { waitUntil: "networkidle" });
    await expect(page.getByText(words.thanks.booked.paid("$12.50"))).toBeVisible();
    await expect(page.getByText(certificateText)).toBeVisible();
  });

  test("a free booking without its kept summary still says it is confirmed", async ({ page }) => {
    await setUp(page);
    await page.addInitScript((key) => window.sessionStorage.removeItem(key), FREE_SUMMARY_KEY);
    await page.goto("/booking/thanks?booked=1", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: words.thanks.freeMissing.heading })).toBeVisible();
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the block lists the services and a way to get in touch, and shows no flow", async ({ page }) => {
    await page.goto("/blocks", { waitUntil: "load" });
    const fallback = page.getByRole("heading", { level: 3, name: words.noScript.heading });
    await expect(fallback).toBeVisible();
    const panel = fallback.locator("xpath=..");
    await expect(panel.getByText("Workshop with stones (two sessions)", { exact: true })).toBeVisible();
    await expect(panel.getByText("Workshop without stones (one session)", { exact: true })).toBeVisible();
    await expect(panel.getByRole("link", { name: words.contactLink })).toBeVisible();
    await expect(page.getByRole("group", { name: cartWords.partyLegend })).toHaveCount(0);
  });
});
