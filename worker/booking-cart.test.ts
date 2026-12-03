// Tests for booking from the cart (docs/superpowers/specs/2026-12-02-fr25-final-prices-cart-design.md, PR 2 items 9 and 10).
// The whole Worker runs against a mocked PayPal, the real Apps Script over a fake Sheet and a fake calendar; the catalog's
// price data is served through the ASSETS binding, like the site's own /catalog.json. The browser never decides an amount:
// every figure here is the Worker's own. Every value is fake.
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, test } from "node:test";
import type { CheckoutAnswer } from "../src/booking/api.ts";
import type { BookingSettings, Interval, Service } from "../src/booking/schema.ts";
import { zonedToUtc } from "../src/booking/zone.ts";
import type { CartRing } from "../src/cart/cart.ts";
import { buildCatalogData } from "../src/catalog/data.ts";
import type { CatalogData, PricingTable } from "../src/catalog/schema.ts";
import { bookingTerms, refundLine } from "../src/content/terms.ts";
import type { GiftCardSettings } from "../src/gift-cards/schema.ts";
import type { CalendarClient, CalendarEvent, EventChanges, NewEvent } from "./booking/calendar.ts";
import { CART_LEDGER_HEADERS } from "./booking/ledger.ts";
import { resetBusyCache } from "./booking/events.ts";
import { LockCore, memoryLock } from "./booking/lock.ts";
import { parseBooking, type Booking } from "./booking/metadata.ts";
import { buildWorkerConfig, type WorkerSiteConfig } from "./config.ts";
import { createWorker } from "./contact.ts";
import type { ContactEnv } from "./env.ts";
import { FakePayPal, FakeSheet } from "./payments/fake-paypal-world.ts";
import { resetPayPalToken } from "./payments/paypal.ts";
import type { Outcome } from "./payments/types.ts";

const ORIGIN = "https://example.test";
const TZ = "America/Chicago";
/** Friday, November 27, 2026, noon in Chicago. */
const START = Date.UTC(2026, 10, 27, 18, 0, 0);
const CAL = "owner-cal@example.test";
const NAME = "Ada Lovelace";
const EMAIL = "ada@example.org";
const CODE = "ABCD-EFGH-JKMN";
const CODE_SHAPE = /[2-9A-HJKMNP-TV-Z]{4}-[2-9A-HJKMNP-TV-Z]{4}-[2-9A-HJKMNP-TV-Z]{4}/;
const TABS = ["Submissions", "Gift cards", "Gift cards preview", "Bookings", "Bookings preview", "PayPal orders", "PayPal orders preview", "Gift card uses", "Gift card uses preview"];

const SITE: WorkerSiteConfig = {
  business: { name: "Example Co", tagline: "Plain words for plain work", timeZone: TZ },
  owner: { name: "Pat Example", role: "Founder" },
  domain: { url: ORIGIN, workerName: "example-site", previewHostSuffix: ".workers.dev" },
  payments: { provider: "paypal", currency: "usd" },
  booking: { calendarId: CAL, busyCalendarIds: [], previewCalendarId: "test-cal@example.test" },
  giftCardRedemption: true,
  contact: {
    siteEmail: "hello@example.test",
    fromName: "Example Co",
    replyFromName: "Pat Example",
    schedulerUrl: "https://example.test/book",
    sheetWriter: "apps-script",
    sheetTabs: { production: "Submissions", preview: "Preview" },
    emailColors: { green: "#112233", ink: "#223344", ink2: "#334455", rust: "#445566", line: "#556677" },
  },
};

// The services set the sessions and the party range only: their own price and payment are not used for a cart.
const WITH: Service = { id: "workshop-with-stones", name: "Workshop with stones", description: "Two sessions.", status: "live", sessions: [{ minutes: 120 }, { minutes: 240 }], between: { minDays: 1, maxDays: 30 }, party: { min: 1, max: 6 }, price: { amount: 249, per: "person" }, payment: { kind: "free" }, unit: "ring" };
const WITHOUT: Service = { id: "workshop-without-stones", name: "Workshop without stones", description: "One session.", status: "live", sessions: [{ minutes: 180 }], between: null, party: { min: 1, max: 6 }, price: { amount: 249, per: "person" }, payment: { kind: "free" }, unit: "ring" };
const HOURS: BookingSettings["hours"] = {
  weekly: { mon: [["09:00", "17:00"]], tue: [["09:00", "17:00"]], wed: [["09:00", "17:00"]], thu: [["09:00", "17:00"]], fri: [["09:00", "17:00"]], sat: [], sun: [] },
  starts: { every: 60 },
  bufferMinutes: 15,
  noticeHours: 24,
  aheadDays: 60,
  closed: [],
};
const BOOKING: BookingSettings = {
  taking: true,
  policy: "Your workshop fee is paid when you book.",
  changeWording: "To change your booking, reply to this email.",
  giftCardLine: "Gift cards are welcome.",
  hours: HOURS,
  services: [WITH, WITHOUT],
  cart: { withStones: WITH.id, withoutStones: WITHOUT.id },
};
const CARDS: GiftCardSettings = { selling: true, amounts: [{ amount: 50 }], custom: null, redeemWording: "Enter the code when you book.", termsLine: "Not redeemable for cash.", validForMonths: null };

const pricing: PricingTable = {
  currency: "USD",
  rounding: 5,
  spread: 0,
  note: "Final prices are confirmed when you book.",
  taxRate: 8.2,
  groups: [
    { id: "metal", name: "Metal", choices: [{ id: "14k-gold", label: "14K gold", add: 0 }, { id: "sterling-silver", label: "Sterling silver", add: 0 }] },
    { id: "stones", name: "Stone type", choices: [{ id: "lab-grown-diamonds", label: "Lab-grown diamonds", add: 0 }, { id: "moissanite", label: "Moissanite", add: 0 }] },
  ],
  perPerson: null,
  exact: {},
  amounts: { "51591": { metal: { "14k-gold": 1715 }, stones: { "lab-grown-diamonds": 808, moissanite: 300 } }, "d-32": { metal: { "sterling-silver": 0 } } },
};
const item = (slug: string, data: Record<string, unknown>) => ({ kind: "catalog" as const, slug, status: "live" as const, data });
const catalog: CatalogData = buildCatalogData({
  items: [
    item("51591", { name: "Halo ring", price: { low: 249, high: 249 }, options: ["metal", "stones"], perPerson: false }),
    item("d-32", { name: "Plain band", price: { low: 249, high: 249 }, options: ["metal"], perPerson: false }),
  ],
  settings: { itemWord: { singular: "design", plural: "designs" }, filters: [] },
  pricing,
  pagePath: "/designs",
});

const STONES: CartRing = { id: "r1", item: "51591", options: { metal: "14k-gold", stones: "lab-grown-diamonds" }, ringSize: "7" };
const BAND: CartRing = { id: "r2", item: "d-32", options: { metal: "sterling-silver" }, ringSize: "" };
/** One 51591 ring in 14K gold with lab-grown diamonds: materials 2,523.00, fee 249.00, tax 206.89. */
const FEES = 24_900;
const TOTAL = 297_889;

interface Stored extends CalendarEvent {
  description: string;
}

class FakeCalendar implements CalendarClient {
  events = new Map<string, Stored>();
  get list(): Stored[] {
    return [...this.events.values()];
  }
  kind(kind: string): Stored[] {
    return this.list.filter((event) => event.props["hl_kind"] === kind);
  }
  async freeBusy(_ids: string[], from: number, to: number): Promise<Outcome<Interval[]>> {
    return { ok: true, value: this.list.filter((event) => !event.transparent && event.start < to && event.end > from).map(({ start, end }) => ({ start, end })) };
  }
  async listHolds(): Promise<Outcome<CalendarEvent[]>> {
    return { ok: true, value: this.kind("hold") };
  }
  async insertEvent(_calendar: string, event: NewEvent): Promise<Outcome<CalendarEvent>> {
    const stored: Stored = { id: event.id, start: event.start, end: event.end, transparent: event.transparent, status: "confirmed", summary: event.summary, props: { ...event.props }, description: event.description };
    this.events.set(event.id, stored);
    return { ok: true, value: stored };
  }
  async getEvent(_calendar: string, id: string): Promise<Outcome<CalendarEvent | null>> {
    return { ok: true, value: this.events.get(id) ?? null };
  }
  async patchEvent(_calendar: string, id: string, changes: EventChanges): Promise<Outcome<CalendarEvent>> {
    const found = this.events.get(id);
    if (!found) return { ok: false, status: 404, code: null };
    Object.assign(found, { ...changes, props: { ...found.props, ...changes.props } });
    return { ok: true, value: found };
  }
  async deleteEvent(_calendar: string, id: string): Promise<Outcome<null>> {
    this.events.delete(id);
    return { ok: true, value: null };
  }
}

let clock = START;
let paypal = new FakePayPal(() => clock);
let sheet = new FakeSheet("webhook-test-secret", TABS);
let calendar = new FakeCalendar();
let logs: string[] = [];
let assetRequests: string[] = [];
let emails: { to: string; subject: string; text: string }[] = [];
const real = { fetch: globalThis.fetch, log: console.log, now: Date.now };
const ok = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

beforeEach(() => {
  clock = START;
  paypal = new FakePayPal(() => clock);
  sheet = new FakeSheet("webhook-test-secret", TABS);
  calendar = new FakeCalendar();
  logs = [];
  assetRequests = [];
  emails = [];
  resetPayPalToken();
  resetBusyCache();
  Date.now = () => clock;
  console.log = (...args: unknown[]) => logs.push(args.join(" "));
  globalThis.fetch = (async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = String(input);
    if (Object.hasOwn(paypal.keys, new URL(url).hostname)) return paypal.fetch(url, init);
    if (url.startsWith("https://script.google.com/")) return sheet.fetch(init);
    if (url.includes("turnstile/v0/siteverify")) return ok({ success: true, hostname: new URL(ORIGIN).hostname, action: "booking" });
    if (url === "https://api.resend.com/emails") {
      const sent = JSON.parse(String(init.body)) as { to: string | string[]; subject: string; text?: string };
      emails.push({ to: String(sent.to), subject: sent.subject, text: sent.text ?? "" });
      return ok({ id: "email" });
    }
    throw new Error(`Unexpected fetch: ${url}`);
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = real.fetch;
  console.log = real.log;
  Date.now = real.now;
  for (const line of logs) {
    for (const secret of [NAME, EMAIL, "live-secret", "live-id", "webhook-test-secret", "EXAMPLE_DEPLOYMENT_ID", "pp_", CAL, "re_test", "297889", "24900"]) assert.ok(!line.includes(secret), `log line leaked "${secret}": ${line}`);
    assert.ok(!CODE_SHAPE.test(line), `log line holds a code: ${line}`);
  }
});

const env = (overrides: Partial<ContactEnv> = {}): ContactEnv => ({
  SITE_ENV: "production",
  RESEND_API_KEY: "re_test",
  TURNSTILE_SECRET_KEY: "turnstile-test-secret",
  SHEET_WEBHOOK_URL: "https://script.google.com/macros/s/EXAMPLE_DEPLOYMENT_ID/exec",
  SHEET_WEBHOOK_SECRET: "webhook-test-secret",
  PAYPAL_CLIENT_ID: "live-id",
  PAYPAL_CLIENT_SECRET: "live-secret",
  CONTACT_RATE_LIMIT: { limit: async () => ({ success: true }) },
  ASSETS: {
    fetch: async (input: Request | string | URL) => {
      assetRequests.push(input instanceof Request ? input.url : String(input));
      return ok(catalog);
    },
  } as unknown as Fetcher,
  ...overrides,
});

function worker(settings: BookingSettings = BOOKING) {
  return createWorker(buildWorkerConfig(SITE), [], false, { booking: settings, calendar, lock: memoryLock(new LockCore(() => clock)), giftCards: CARDS, makeCertificate: async () => new TextEncoder().encode("%PDF-1.7 fake"), now: () => clock });
}
type W = ReturnType<typeof worker>;

const post = (path: string, body: unknown): Request =>
  new Request(`${ORIGIN}${path}`, { method: "POST", headers: { origin: ORIGIN, "content-type": "application/json", "sec-fetch-site": "same-origin", "cf-connecting-ip": "203.0.113.9" }, body: JSON.stringify(body) });
const get = (path: string): Request => new Request(`${ORIGIN}${path}`, { headers: { "sec-fetch-site": "same-origin", "cf-connecting-ip": "203.0.113.9" } });

/** A local start in Chicago on a day of November or December 2026. */
const at = (date: string, hour = "09:00"): number => zonedToUtc(date, hour, TZ) as number;
/** Tuesday December 1 and Wednesday December 2: the balance is due Saturday November 28, the day after the clock. */
const TWO_DAYS = [at("2026-12-01"), at("2026-12-02")];

type Body = Record<string, unknown>;
const cartBody = (overrides: Body = {}): Body => ({
  service: WITH.id,
  party: 2,
  starts: TWO_DAYS,
  answers: { name: NAME, email: EMAIL, phone: "(555) 010-0100" },
  returnPath: "/book",
  turnstileToken: "t",
  company_fax: "",
  cart: [STONES],
  payNow: FEES,
  ...overrides,
});

async function checkout(w: W, body: Body): Promise<{ status: number; body: CheckoutAnswer }> {
  const response = await w.fetch(post("/api/booking/checkout", body), env());
  return { status: response.status, body: (await response.json()) as CheckoutAnswer };
}
const returned = (): string => new URL(paypal.orders.at(-1)?.returnUrl ?? "").searchParams.get("session_id") ?? "";
async function confirmBooking(w: W, id = returned()): Promise<{ status: number; body: Record<string, unknown> }> {
  const response = await w.fetch(get(`/api/booking/confirm?session_id=${id}`), env());
  return { status: response.status, body: (await response.json()) as Record<string, unknown> };
}

/** The booking as the Worker wrote it into the open PayPal order's row (its metadata), read back by the one parser. */
function orderBooking(): Booking | null {
  for (const cell of sheet.rows("PayPal orders").at(-1) ?? []) {
    try {
      const data = JSON.parse(cell) as { metadata?: Record<string, string> };
      if (data.metadata?.["kind"] === "booking") return parseBooking(data.metadata);
    } catch {
      // Not the details cell.
    }
  }
  return null;
}

/** A row of the Gift cards tab as the site wrote it. */
const cardRow = (code: string, amount: string): string[] => ["2026-01-05T10:00:00.000Z", code, amount, NAME, EMAIL, "", "", "pi_sold_with_stripe", "", "", "", "", "", "", "", "", ""];

function assertNothingStarted(): void {
  assert.equal(paypal.orders.length, 0, "no PayPal order");
  assert.equal(calendar.list.length, 0, "no hold or booking on the calendar");
  assert.equal(sheet.rows("PayPal orders").length, 0);
}

describe("booking from the cart: the amount paid now", () => {
  test("the workshop fees only: the order is for the fees, the rest is due later, and the booking carries the cart", async () => {
    const w = worker();
    const started = await checkout(w, cartBody());
    assert.equal(started.status, 200, JSON.stringify(started.body));
    assert.ok(started.body.ok && started.body.kind === "checkout");
    assert.equal(started.body.dueNow, 249);
    assert.equal(paypal.orders[0]?.value, "249.00");
    assert.deepEqual(assetRequests, [`${ORIGIN}/catalog.json`]);
    assert.equal(calendar.kind("hold").length, 2, "one hold per session");

    const booking = orderBooking();
    assert.ok(booking);
    assert.deepEqual([booking.totalMinor, booking.dueNowMinor, booking.dueLaterMinor, booking.party, booking.serviceId], [TOTAL, FEES, TOTAL - FEES, 2, WITH.id]);
    assert.deepEqual(booking.cart, { rings: [{ item: "51591", options: { metal: "14k-gold", stones: "lab-grown-diamonds" }, ringSize: "7" }], materialsMinor: 252_300, feesMinor: FEES, taxMinor: 20_689, dueBy: "2026-11-28" });

    paypal.approve();
    const answer = await confirmBooking(w);
    assert.deepEqual([answer.body["status"], answer.body["booked"], answer.body["value"]], ["paid", "booked", 249]);
    const summary = answer.body["summary"] as Record<string, unknown>;
    assert.equal(summary["paidText"], "$249.00");
    assert.equal(summary["dueLaterText"], "$2,729.89 due later");
    assert.equal(calendar.kind("booking").length, 2);
    assert.equal(sheet.rows("Bookings").length, 1);
  });

  test("the full amount: the order is for everything and nothing is due later", async () => {
    const w = worker();
    const started = await checkout(w, cartBody({ payNow: TOTAL }));
    assert.equal(started.status, 200, JSON.stringify(started.body));
    assert.equal(paypal.orders[0]?.value, "2978.89");
    const booking = orderBooking();
    assert.deepEqual([booking?.dueNowMinor, booking?.dueLaterMinor], [TOTAL, 0]);
  });

  test("another amount between the two is accepted as it is", async () => {
    const started = await checkout(worker(), cartBody({ payNow: 100_000 }));
    assert.equal(started.status, 200, JSON.stringify(started.body));
    assert.equal(paypal.orders[0]?.value, "1000.00");
    assert.deepEqual([orderBooking()?.dueNowMinor, orderBooking()?.dueLaterMinor], [100_000, TOTAL - 100_000]);
  });

  test("a tampered amount is refused with the allowed range, and nothing is held or charged", async () => {
    for (const payNow of [FEES - 1, TOTAL + 1, 249.5, 0, -FEES]) {
      const refused = await checkout(worker(), cartBody({ payNow }));
      assert.equal(refused.status, 409, String(payNow));
      assert.deepEqual(refused.body, { ok: false, error: "amount_refused", minCents: FEES, maxCents: TOTAL, full: false }, String(payNow));
      assertNothingStarted();
    }
  });

  test("an amount that is not a number, or is missing, is malformed: nothing is held or charged", async () => {
    for (const payNow of ["24900", null, true, [FEES], undefined]) {
      const refused = await checkout(worker(), cartBody({ payNow }));
      assert.equal(refused.status, 400, String(payNow));
      assert.deepEqual(refused.body, { ok: false, error: "rejected" });
      assertNothingStarted();
    }
  });

  test("a first session three days away or less: only the full amount is accepted, and the page is told why", async () => {
    const soon = [at("2026-11-30"), at("2026-12-01")];
    const refused = await checkout(worker(), cartBody({ starts: soon }));
    assert.equal(refused.status, 409);
    assert.deepEqual(refused.body, { ok: false, error: "amount_refused", minCents: FEES, maxCents: TOTAL, full: true });
    assertNothingStarted();
    const started = await checkout(worker(), cartBody({ starts: soon, payNow: TOTAL }));
    assert.equal(started.status, 200, JSON.stringify(started.body));
    assert.equal(paypal.orders[0]?.value, "2978.89");
    assert.equal(orderBooking()?.cart?.dueBy, "2026-11-27");
  });

  test("a plain band books the one-session workshop; its fees are its whole price", async () => {
    const started = await checkout(worker(), cartBody({ service: WITHOUT.id, starts: [at("2026-12-01")], cart: [BAND] }));
    assert.equal(started.status, 200, JSON.stringify(started.body));
    assert.equal(paypal.orders[0]?.value, "249.00");
    assert.deepEqual(orderBooking()?.cart?.rings, [{ item: "d-32", options: { metal: "sterling-silver" }, ringSize: "" }]);
  });

  test("two rings add up, and one with stones needs the two-session workshop", async () => {
    const started = await checkout(worker(), cartBody({ cart: [STONES, BAND], payNow: 2 * FEES }));
    assert.equal(started.status, 200, JSON.stringify(started.body));
    const booking = orderBooking();
    assert.deepEqual([booking?.totalMinor, booking?.dueNowMinor, booking?.cart?.feesMinor, booking?.cart?.rings.length], [322_789, 49_800, 49_800, 2]);
  });
});

describe("booking from the cart: the cart itself", () => {
  test("a design that is gone, or a choice it no longer has, answers changed: nothing is held or charged", async () => {
    for (const ring of [{ ...STONES, item: "gone-ring" }, { ...STONES, options: { metal: "platinum", stones: "lab-grown-diamonds" } }]) {
      const refused = await checkout(worker(), cartBody({ cart: [ring] }));
      assert.equal(refused.status, 409);
      assert.deepEqual(refused.body, { ok: false, error: "changed" });
      assertNothingStarted();
    }
  });

  test("the price data cannot be read: unavailable, nothing started", async () => {
    const w = worker();
    const response = await w.fetch(post("/api/booking/checkout", cartBody()), env({ ASSETS: { fetch: async () => ok({}, 500) } as unknown as Fetcher }));
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { ok: false, error: "unavailable" });
    assertNothingStarted();
  });

  test("the service must be the one the cart needs", async () => {
    const wrong = [
      cartBody({ service: WITHOUT.id, starts: [at("2026-12-01")] }),
      cartBody({ service: WITH.id, cart: [BAND] }),
    ];
    for (const body of wrong) {
      const refused = await checkout(worker(), body);
      assert.equal(refused.status, 400);
      assert.deepEqual(refused.body, { ok: false, error: "rejected" });
      assertNothingStarted();
    }
  });

  test("more rings than the cart holds, an empty cart, a repeated ring or a malformed one is refused", async () => {
    const seven = Array.from({ length: 7 }, (_, index) => ({ ...BAND, id: `r${index}` }));
    for (const cart of [seven, [], [STONES, STONES], [{ ...STONES, options: "14k" }], [{ ...STONES, extra: 1, id: 5 }], "r1", null, undefined]) {
      const refused = await checkout(worker(), cartBody({ cart }));
      assert.equal(refused.status, 400, JSON.stringify(cart));
      assert.deepEqual(refused.body, { ok: false, error: "rejected" });
      assertNothingStarted();
    }
  });

  test("a party outside the service's range is refused, whatever the cart", async () => {
    const refused = await checkout(worker(), cartBody({ party: 7 }));
    assert.equal(refused.status, 400);
    assertNothingStarted();
  });

  test("without the cart setting, a cart or an amount is an unknown key", async () => {
    const plain: BookingSettings = { ...BOOKING, cart: undefined, services: [{ ...WITH, payment: { kind: "full" } }] };
    for (const extra of [{ cart: [STONES] }, { payNow: FEES }]) {
      const body: Body = { ...cartBody(), cart: undefined, payNow: undefined, ...extra };
      const refused = await checkout(worker(plain), body);
      assert.equal(refused.status, 400);
      assert.deepEqual(refused.body, { ok: false, error: "rejected" });
    }
    assertNothingStarted();
  });
});

describe("booking from the cart: gift certificates", () => {
  test("a certificate covering part of the fees lowers the minimum, and the order is for what the visitor chose", async () => {
    sheet.add("Gift cards", cardRow(CODE, "$100.00"));
    const w = worker();
    const low = await checkout(w, cartBody({ giftCode: CODE, giftApplied: 10_000, payNow: 14_899 }));
    assert.equal(low.status, 409);
    assert.deepEqual(low.body, { ok: false, error: "amount_refused", minCents: 14_900, maxCents: TOTAL - 10_000, full: false });
    assertNothingStarted();

    const started = await checkout(w, cartBody({ giftCode: CODE, giftApplied: 10_000, payNow: 14_900 }));
    assert.equal(started.status, 200, JSON.stringify(started.body));
    assert.equal(paypal.orders[0]?.value, "149.00");
    const booking = orderBooking();
    assert.deepEqual([booking?.dueNowMinor, booking?.dueLaterMinor, booking?.gift?.appliedMinor], [FEES, TOTAL - FEES, 10_000]);
    paypal.approve();
    assert.equal((await confirmBooking(w)).body["booked"], "booked");
    assert.equal(sheet.rows("Bookings").length, 1);
  });

  test("a figure the Worker does not agree with is gift_changed, before anything is held", async () => {
    sheet.add("Gift cards", cardRow(CODE, "$100.00"));
    const refused = await checkout(worker(), cartBody({ giftCode: CODE, giftApplied: 20_000, payNow: 4_900 }));
    assert.equal(refused.status, 409);
    assert.deepEqual(refused.body, { ok: false, error: "gift_changed", balanceMinor: 10_000 });
    assertNothingStarted();
  });

  test("a certificate covering all the fees: paying nothing now books at once, with no PayPal order", async () => {
    sheet.add("Gift cards", cardRow(CODE, "$300.00"));
    const w = worker();
    const booked = await checkout(w, cartBody({ giftCode: CODE, giftApplied: 30_000, payNow: 0 }));
    assert.equal(booked.status, 200, JSON.stringify(booked.body));
    assert.ok(booked.body.ok && booked.body.kind === "booked");
    assert.equal(booked.body.emailed, true, "the visitor gave an email, so the page may say the details are in their inbox");
    assert.equal(booked.body.summary.paidText, "");
    assert.equal(booked.body.summary.dueLaterText, "$2,678.89 due later");
    assert.equal(paypal.calls.length, 0, "nothing to pay by card, so PayPal is never asked");
    assert.equal(calendar.kind("booking").length, 2);
    assert.equal(sheet.rows("Bookings").length, 1);
    assert.equal(sheet.rows("Gift card uses")[0]?.[2], "300.00");
  });

  test("a phone-only visitor whose certificate covers what is due now: booked, and the answer says no email goes to them", async () => {
    sheet.add("Gift cards", cardRow(CODE, "$300.00"));
    const w = worker();
    const booked = await checkout(w, cartBody({ answers: { name: NAME, phone: "(555) 010-0100" }, giftCode: CODE, giftApplied: 30_000, payNow: 0 }));
    assert.equal(booked.status, 200, JSON.stringify(booked.body));
    assert.ok(booked.body.ok && booked.body.kind === "booked");
    assert.equal(booked.body.emailed, false);
    assert.equal(sheet.rows("Bookings").length, 1);
  });

  test("a card charge under the card minimum is refused even inside the range", async () => {
    sheet.add("Gift cards", cardRow(CODE, "$300.00"));
    const refused = await checkout(worker(), cartBody({ giftCode: CODE, giftApplied: 30_000, payNow: 49 }));
    assert.equal(refused.status, 409);
    assert.deepEqual(refused.body, { ok: false, error: "amount_refused", minCents: 0, maxCents: TOTAL - 30_000, full: false });
    assertNothingStarted();
  });
});

describe("booking from the cart: the records and the emails", () => {
  /** Monday December 21 and Tuesday December 22: the balance is due Friday, December 18. */
  const LATER = [at("2026-12-21"), at("2026-12-22")];
  const TWO_RINGS = [STONES, BAND];
  const SIZED_BAND: CartRing = { ...BAND, ringSize: "6" };

  async function booked(w: W, overrides: Body): Promise<void> {
    const started = await checkout(w, cartBody({ starts: LATER, cart: TWO_RINGS, ...overrides }));
    assert.equal(started.status, 200, JSON.stringify(started.body));
    paypal.approve();
    assert.equal((await confirmBooking(w)).body["booked"], "booked");
  }
  const ownerNote = () => emails.find((email) => email.subject.startsWith("New booking"));
  const visitorNote = () => emails.find((email) => email.to === EMAIL);

  test("the Bookings row has 29 cells: the rings, the money, the balance and the date it is due", async () => {
    await booked(worker(), { payNow: 49_800 });
    const row = sheet.rows("Bookings")[0] ?? [];
    assert.equal(row.length, 29);
    assert.equal(row.length, CART_LEDGER_HEADERS.length);
    assert.deepEqual(row.slice(7, 9), ["$498.00", "$2,729.89"], "Paid and Due later keep their meaning");
    assert.deepEqual(row.slice(18), [
      "$498.00",
      "",
      "Halo ring, 14K gold, Lab-grown diamonds, size 7\nPlain band, Sterling silver, size not given",
      "$2,523.00",
      "$498.00",
      "$206.89",
      "$3,227.89",
      "$498.00",
      "",
      "$2,729.89",
      "Fri, Dec 18, 2026",
    ]);
  });

  test("the party is people, never rings: one ring and 3 people say 3 people everywhere", async () => {
    await booked(worker(), { payNow: 49_800, party: 3, cart: [STONES] });
    const owner = ownerNote();
    assert.ok(owner?.text.includes("People: 3"), owner?.text);
    assert.ok(!owner?.text.includes("Rings: 3"), owner?.text);
    assert.equal((sheet.rows("Bookings")[0] ?? [])[3], "3 people", "Party size");
    const entry = calendar.kind("booking")[0];
    assert.ok(entry?.summary.includes("(3 people)"), entry?.summary);
    assert.ok(entry?.description.includes("People: 3"), entry?.description);
    assert.equal(paypal.orders.at(-1)?.description, "Workshop with stones booking, 1 ring, 3 people (deposit)");
    assert.ok(orderBooking()?.unit?.many === "people");
  });

  test("Christian's note says to send a PayPal request for the balance, and the visitor's email carries the terms", async () => {
    await booked(worker(), { payNow: 49_800 });
    const owner = ownerNote();
    assert.ok(owner, "the owner's note was sent");
    assert.ok(owner.text.includes("Send a PayPal request for $2,729.89 by Friday, December 18"), owner.text);
    assert.ok(owner.text.includes("- Halo ring, 14K gold, Lab-grown diamonds, size 7"));
    assert.ok(owner.text.includes("- Plain band, Sterling silver, size not given"));
    for (const line of ["Materials: $2,523.00", "Workshop fees: $498.00", "Sales tax: $206.89", "Total: $3,227.89", "Paid now: $498.00"]) assert.ok(owner.text.includes(line), line);
    const visitor = visitorNote();
    assert.ok(visitor, "the visitor's email was sent");
    assert.ok(visitor.text.includes("Your balance of $2,729.89 is due by Friday, December 18, 2026."), visitor.text);
    assert.ok(visitor.text.includes(bookingTerms));
    assert.ok(visitor.text.includes(refundLine));
    assert.ok(visitor.text.includes("- Halo ring, 14K gold, Lab-grown diamonds\n"), "the ring is named");
    assert.ok(!visitor.text.includes("size 7") && !visitor.text.includes("size not given"), "the size they typed is not repeated to them");
    assert.ok(visitor.text.includes("Total: $3,227.89"));
  });

  test("a formula typed as the name or the ring size reaches the Sheet as plain text (fails if safeCell is removed from the writer)", async () => {
    await booked(worker(), { payNow: 49_800, answers: { name: "=HYPERLINK(\"http://x\",\"y\")", email: EMAIL, phone: "(555) 010-0100" }, cart: [{ ...STONES, ringSize: '=HYPERLINK("http://x","y")' }, BAND] });
    const row = sheet.rows("Bookings")[0] ?? [];
    assert.ok(row[4]?.startsWith("'="), `the name cell is guarded: ${row[4]}`);
    assert.ok(!(row[20] ?? "").startsWith("="), row[20]);
    assert.ok((row[20] ?? "").includes('=HYPERLINK("http://x","y")'), row[20]);
  });

  test("the calendar entry lists the rings", async () => {
    await booked(worker(), { payNow: 49_800, cart: [STONES, SIZED_BAND] });
    const entry = calendar.kind("booking")[0];
    assert.ok(entry?.description.includes("- Halo ring, 14K gold, Lab-grown diamonds, size 7"), entry?.description);
    assert.ok(entry?.description.includes("- Plain band, Sterling silver, size 6"));
  });

  test("paying everything leaves a balance of $0.00 and no PayPal request to send", async () => {
    await booked(worker(), { payNow: 322_789 });
    const row = sheet.rows("Bookings")[0] ?? [];
    assert.equal(row.length, 29);
    assert.deepEqual([row[7], row[8], row[25], row[27]], ["$3,227.89", "$0.00", "$3,227.89", "$0.00"]);
    assert.ok(!ownerNote()?.text.includes("Send a PayPal request"), ownerNote()?.text);
    assert.ok(!visitorNote()?.text.includes("Your balance of"));
    assert.ok(visitorNote()?.text.includes(bookingTerms), "the terms are in the email either way");
  });

  test("a certificate's code is listed, and its part is in Paid by certificate and Paid now", async () => {
    sheet.add("Gift cards", cardRow(CODE, "$100.00"));
    await booked(worker(), { cart: [STONES], giftCode: CODE, giftApplied: 10_000, payNow: 14_900 });
    const row = sheet.rows("Bookings")[0] ?? [];
    assert.equal(row.length, 29);
    assert.deepEqual([row[18], row[19], row[25], row[26], row[27]], ["$149.00", `$100.00 (${CODE})`, "$249.00", CODE, "$2,729.89"]);
  });

  test("a catalog that cannot be read at that point never fails a paid booking: the slugs and ids are written", async () => {
    const w = worker();
    const started = await checkout(w, cartBody({ starts: LATER, payNow: FEES }));
    assert.equal(started.status, 200, JSON.stringify(started.body));
    paypal.approve();
    const noAssets = env({ ASSETS: { fetch: async () => new Response("", { status: 500 }) } as unknown as Fetcher });
    const response = await w.fetch(get(`/api/booking/confirm?session_id=${returned()}`), noAssets);
    assert.equal(((await response.json()) as Record<string, unknown>)["booked"], "booked");
    const row = sheet.rows("Bookings")[0] ?? [];
    assert.equal(row[20], "51591, 14k-gold, lab-grown-diamonds, size 7");
  });

  test("a booking that is not from the cart keeps its 20 cells (18 plus the two payment columns)", async () => {
    const w = worker({ ...BOOKING, cart: undefined });
    const free = await w.fetch(post("/api/booking/checkout", { service: WITHOUT.id, party: 1, starts: [at("2026-12-01")], answers: { name: NAME, email: EMAIL, phone: "(555) 010-0100" }, returnPath: "/book", turnstileToken: "t", company_fax: "" }), env());
    assert.equal(free.status, 200);
    assert.equal(sheet.rows("Bookings")[0]?.length, 20, "redemption is on, so the two payment columns are there and no more");
  });
});
