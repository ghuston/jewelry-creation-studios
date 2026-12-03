// What the booking block and the Worker say to each other (design R8 to R13). Import-free types and names only, so the
// browser and the Worker share one shape. Times are Unix milliseconds; money is minor units with a display text beside it.
import type { CartRing } from "../cart/cart.ts";
import { BOOKING_THANKS_PATH } from "./schema.ts";

export const TIMES_PATH = "/api/booking/times";
export const CHECKOUT_PATH = "/api/booking/checkout";
export const RELEASE_PATH = "/api/booking/release";
export const CONFIRM_PATH = "/api/booking/confirm";
/** POST { code }: what a gift certificate can pay (only while `giftCardRedemption` is on; a 404 otherwise). */
export const GIFT_CERTIFICATE_PATH = "/api/booking/gift-certificate";
/** The certificate field's form name on the page: a code typed and not applied is found by it when the booking is sent. */
export const GIFT_FIELD = "gift-certificate-code";
/** The Turnstile action of every booking checkout, paid or free. */
export const TURNSTILE_ACTION = "booking";
/** Before leaving for Stripe the block keeps its choices and the session id here (sessionStorage), never in a URL. */
export const RESUME_KEY = "hl-booking-resume";
/** A free booking's summary, handed to the thank-you page (sessionStorage). */
export const FREE_SUMMARY_KEY = "hl-booking-free";
/** Where a booking that needs no payment goes next: the thank-you page, told by `booked=1` that no payment page came first. */
export const FREE_THANKS_PATH = `${BOOKING_THANKS_PATH}?booked=1`;

/**
 * GET /api/booking/times?service=<id>&party=<n>&index=<i>&from=<YYYY-MM-DD>&days=<1..14>&chosen=<ms,ms>
 * `chosen` holds the starts already picked for sessions 0..index-1 (empty for the first session).
 */
export interface TimesQuery {
  service: string;
  party: number;
  index: number;
  from: string;
  days: number;
  chosen: number[];
}

export interface TimesDay {
  date: string;
  /** Ascending. `label` is the local time in the business's zone, like "9:00 AM". */
  times: { start: number; label: string }[];
}

export type TimesAnswer =
  | {
      ok: true;
      /** The business's IANA zone and its long name at the first day asked for ("Central Standard Time"). */
      zone: string;
      zoneName: string;
      days: TimesDay[];
      /** The dates this session may fall on at all (today to the horizon for the first; the rule's window for later ones), so the block knows where paging stops. */
      window: { first: string; last: string };
    }
  | { ok: false; error: "closed" | "rejected" | "unavailable" | "not_found" };

/** POST /api/booking/checkout. The browser never sends a price: the Worker computes every amount. Unknown keys are refused. */
export interface CheckoutRequest {
  service: string;
  party: number;
  starts: number[];
  /** The booking form's answers, keyed by field id (src/content/forms/booking.json). */
  answers: Record<string, string | boolean>;
  /** A catalog piece's slug, when the visitor came from a piece page. */
  item?: string;
  /** The block's page, for Stripe's cancel address. */
  returnPath: string;
  turnstileToken: string;
  /** A gift certificate code the visitor applied, and what the page showed it paying (minor units, now and later together). Both or neither; the Worker uses its own figure and answers `gift_changed` when it differs. */
  giftCode?: string;
  giftApplied?: number;
  /**
   * Booking from the cart (only while the booking settings have `cart`; unknown keys otherwise, and both required then): the rings
   * as the cart holds them (1 to the catalog's `cartMax`, no ring id twice), and what the visitor chose to pay now by card, in
   * minor units. The Worker prices the rings itself and only judges `payNow`: a whole number from the workshop fees to the total,
   * each less the certificate; 0 or at least the card minimum; the total once the balance would be due (3 days before the first
   * session). `service` must be the one the rings need (`cart.withStones` when any ring has stones).
   */
  cart?: CartRing[];
  payNow?: number;
  /** The honeypot (`honeypot.name` in src/content/contact-fields.ts), always empty from a person. */
  [honeypot: string]: unknown;
}

export interface BookedSession {
  start: number;
  end: number;
  /** "Tuesday, December 1, 2026, 9:00 AM" in the business's zone. */
  label: string;
}

/** What the thank-you page shows, for both kinds. */
export interface BookingSummary {
  reference: string;
  service: string;
  party: number;
  sessions: BookedSession[];
  zoneName: string;
  /** "$112.50", or "" when nothing was paid. */
  paidText: string;
  /** "$337.50 due later", or "" when nothing is due later. */
  dueLaterText: string;
  /** "" without a gift certificate; otherwise like "$249.00 from gift certificate ending JKMN, $249.00 left on it". Only the last four characters of the code. */
  certificateText: string;
  item: string | null;
  /** A cart booking only: one line per ring ("Halo ring, 14K gold, Lab-grown diamonds, size 7"), and while a balance is due the date it is due by ("Thursday, December 17, 2026"). The balance itself is `dueLaterText`. */
  rings?: string[];
  balanceDueBy?: string;
}

/** POST /api/booking/gift-certificate { code }. 404 while the setting is off. `ending` is the last four characters of the code, never more. */
export interface GiftCertificateRequest {
  code: string;
}

export type GiftCertificateAnswer =
  | { ok: true; ending: string; balanceMinor: number; currency: string }
  | { ok: false; error: "not_found" | "expired" | "refunded" | "empty" | "rate_limited" | "rejected" | "unavailable" };

export type CheckoutAnswer =
  /** A paid booking: leave for `url`. `dueNow` is in whole currency units with cents (for begin_checkout). */
  | { ok: true; kind: "checkout"; url: string; sessionId: string; dueNow: number; currency: string; /** Proves to the release route that this browser started the checkout (kept in sessionStorage beside the session id). */ releaseToken: string }
  /** A free booking: confirmed already. */
  /** `emailed`: the visitor gave an email address, so the details are on their way to it (false for a phone number only). */
  | { ok: true; kind: "booked"; summary: BookingSummary; emailed: boolean }
  | { ok: false; error: "invalid"; fields: string[] }
  /** `index` is the session whose time just went to someone else. */
  | { ok: false; error: "taken"; index: number }
  /** The certificate's balance is not what the page showed: nothing was charged or taken. The page shows the new balance and asks again. */
  | { ok: false; error: "gift_changed"; balanceMinor: number }
  /** The certificate cannot pay this booking: nothing was charged or taken. */
  | { ok: false; error: "gift_refused"; problem: "not_found" | "expired" | "refunded" | "empty" }
  /**
   * Cart only: `payNow` is not an amount the Worker takes. Nothing was held or charged. The range is the Worker's own, in minor
   * units, after the certificate; `full` is true when only `maxCents` is accepted (the first session is 3 days away or less).
   * A card part must also be 0 or at least the card minimum (`CARD_MINIMUM`), which the range alone does not show.
   */
  | { ok: false; error: "amount_refused"; minCents: number; maxCents: number; full: boolean }
  /** Cart only: a ring's design is gone or no longer has a chosen option, so the cart's prices are out of date. Nothing was held or charged. */
  | { ok: false; error: "changed" }
  | { ok: false; error: "rejected" | "closed" | "rate_limited" | "failed" | "unavailable" | "payments_misconfigured" | "preview_calendar_missing" };

/**
 * POST /api/booking/release { sessionId, releaseToken }: the visitor came back from Stripe without paying. Always `{ ok: true }`
 * for a well-formed request; nothing is released unless the token matches the one the checkout gave this browser.
 */
export interface ReleaseRequest {
  sessionId: string;
  releaseToken: string;
}

/**
 * GET /api/booking/confirm?session_id=cs_...: the thank-you page's question. `booked` says what the calendar holds:
 * "booked", "clash" (the owner will contact the visitor) or "waiting" (paid, not written yet).
 */
export type ConfirmAnswer =
  | {
      status: "paid";
      booked: "booked" | "clash" | "waiting";
      summary: BookingSummary;
      /** For `purchase`: what was paid now, in whole units with cents, its currency in capitals, and the payment id. */
      value: number;
      currency: string;
      transactionId: string;
      emailed: boolean;
    }
  /** `lapsed` (PayPal only): the time is no longer held and nothing was charged. */
  | { status: "pending" | "unpaid" | "lapsed" | "error" };
