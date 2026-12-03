import { itemizedPrice } from "../../src/catalog/final-price.ts";
import type { CatalogData } from "../../src/catalog/schema.ts";
import { dueDateText } from "../../src/cart/due-text.ts";
import type { ContactEnv } from "../env.ts";
import { formatMoney } from "../payments/money.ts";
import { loadCatalogData } from "../quote.ts";
import type { BookedRing, Booking, BookingCart } from "./metadata.ts";
import { cardMinor, laterMinor } from "./metadata.ts";

/**
 * A cart booking's rings and figures as text, for the ledger row, the emails, the calendar and the thank-you page. The metadata
 * holds slugs and option ids only, so the names come from `/catalog.json` when the booking is confirmed (`withRingLines`). A catalog
 * that cannot be read, or a design or option removed since, never fails a paid booking: the slug and ids are written instead.
 */

const sizeText = (ring: BookedRing): string => (ring.ringSize.trim() === "" ? "size not given" : `size ${ring.ringSize.trim()}`);

/** "Halo ring, 14K gold, Lab-grown diamonds" (no size): what a visitor's own email may repeat, because the size is text they typed. */
export function ringName(ring: BookedRing, catalog: Pick<CatalogData, "items" | "pricing"> | null): string {
  const item = catalog !== null && Object.hasOwn(catalog.items, ring.item) ? catalog.items[ring.item] : undefined;
  const priced = catalog !== null && item !== undefined ? itemizedPrice(item, catalog.pricing, { options: ring.options }, ring.item) : null;
  const choices = priced !== null && priced.ok ? priced.result.choices.map((choice) => choice.label) : Object.values(ring.options);
  return [item?.name ?? ring.item, ...choices].join(", ");
}

/** "Halo ring, 14K gold, Lab-grown diamonds, size 7" from today's catalog; the slug and option ids where it cannot say. */
export const ringLine = (ring: BookedRing, catalog: Pick<CatalogData, "items" | "pricing"> | null): string => `${ringName(ring, catalog)}, ${sizeText(ring)}`;

/** One line per ring: the names when they were looked up, the slugs and ids when not. */
export const ringLines = (cart: BookingCart): string[] => cart.ringLines ?? cart.rings.map((ring) => ringLine(ring, null));

/** The same rings without their sizes, for the visitor's emails. */
export const ringNames = (cart: BookingCart): string[] => cart.ringNames ?? cart.rings.map((ring) => ringName(ring, null));

/** The booking with its ring lines written from this catalog. A booking that is not from the cart, or already has them, is returned as it is. */
export function attachRingLines(booking: Booking, catalog: Pick<CatalogData, "items" | "pricing"> | null): Booking {
  const { cart } = booking;
  if (cart === null || cart.ringLines !== undefined) return booking;
  return { ...booking, cart: { ...cart, ringLines: cart.rings.map((ring) => ringLine(ring, catalog)), ringNames: cart.rings.map((ring) => ringName(ring, catalog)) } };
}

/** The same, reading `/catalog.json` through the site's own assets (a failed read keeps the slugs). */
export async function withRingLines(deps: { env: ContactEnv; url: URL }, booking: Booking): Promise<Booking> {
  if (booking.cart === null || booking.cart.ringLines !== undefined) return booking;
  return attachRingLines(booking, await loadCatalogData(deps.env, deps.url.href));
}

export interface CartFigures {
  rings: string[];
  /** The rings without their sizes. */
  ringNames: string[];
  materials: string;
  fees: string;
  tax: string;
  total: string;
  /** Everything paid so far, by card and by certificate. */
  paidNow: string;
  /** What is still due, with cents ("$0.00" when nothing). */
  balance: string;
  balanceMinor: number;
  /** "Thu, Dec 17, 2026", "Thursday, December 17" and "Thursday, December 17, 2026". */
  dueBySheet: string;
  dueByLong: string;
  dueByFull: string;
}

/** The cart's figures as text, or null for a booking not made from the cart. */
export function cartFigures(booking: Booking): CartFigures | null {
  const { cart } = booking;
  if (cart === null) return null;
  const money = (minor: number): string => formatMoney(minor, booking.currency);
  const balanceMinor = laterMinor(booking);
  return {
    rings: ringLines(cart),
    ringNames: ringNames(cart),
    materials: money(cart.materialsMinor),
    fees: money(cart.feesMinor),
    tax: money(cart.taxMinor),
    total: money(booking.totalMinor),
    paidNow: money(cardMinor(booking) + (booking.gift?.appliedMinor ?? 0)),
    balance: money(balanceMinor),
    balanceMinor,
    dueBySheet: dueDateText(cart.dueBy, "sheet"),
    dueByLong: dueDateText(cart.dueBy, "long"),
    dueByFull: dueDateText(cart.dueBy, "full"),
  };
}
