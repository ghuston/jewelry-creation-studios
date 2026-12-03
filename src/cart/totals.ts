// What a cart costs, ring by ring, from the same itemized price the item page shows. Import-free apart from siblings.
import { itemizedPrice, type Itemized } from "../catalog/final-price.ts";
import type { CatalogData } from "../catalog/schema.ts";
import { redeemSplit, type Split } from "../gift-cards/redeem.ts";
import type { CartRing } from "./cart.ts";

export type CartTotals = {
  lines: { ring: CartRing; result: Itemized }[];
  /** Rings whose piece is gone or whose choices no longer price: never charged. */
  stale: CartRing[];
  materialsCents: number;
  feesCents: number;
  taxCents: number;
  totalCents: number;
  hasStones: boolean;
};

export function cartTotals(rings: readonly CartRing[], data: Pick<CatalogData, "items" | "pricing">): CartTotals {
  const totals: CartTotals = { lines: [], stale: [], materialsCents: 0, feesCents: 0, taxCents: 0, totalCents: 0, hasStones: false };
  for (const ring of rings) {
    const item = Object.hasOwn(data.items, ring.item) ? data.items[ring.item] : undefined;
    const priced = item === undefined ? null : itemizedPrice(item, data.pricing, { options: ring.options }, ring.item);
    if (item === undefined || priced === null || !priced.ok) {
      totals.stale.push(ring);
      continue;
    }
    const { result } = priced;
    totals.lines.push({ ring, result });
    totals.materialsCents += result.materialsCents;
    totals.feesCents += result.feeCents;
    totals.taxCents += result.taxCents;
    totals.totalCents += result.totalCents;
    if (item.options.includes("stones")) totals.hasStones = true;
  }
  return totals;
}

/**
 * What a gift certificate pays of a cart, by the one shared rule (`redeemSplit`): it comes off the workshop fees first, then off
 * the rest. The visitor may then pay anything from the fees to the whole total (each less the certificate), so both ends must be 0 or
 * chargeable (at least the card minimum). `redeemSplit` already makes the card's share of the fees so; this also makes what is left
 * of the total so: when the certificate would leave 1 to (minimum - 1) of it, it pays that much less. When the whole amount is due
 * now (`full`), the same holds for the whole amount, so the one accepted figure is chargeable too. `appliedMinor` never exceeds the total.
 */
export function cartGiftSplit(totals: Pick<CartTotals, "feesCents" | "totalCents">, balanceMinor: number, cardMinimumMinor: number, full = false): Split {
  const dueNowMinor = full ? totals.totalCents : totals.feesCents;
  const laterBase = totals.totalCents - dueNowMinor;
  const first = redeemSplit({ dueNowMinor, dueLaterMinor: laterBase }, balanceMinor, cardMinimumMinor);
  const chargeable = (cents: number): boolean => cents <= 0 || cents >= cardMinimumMinor;
  const valid = (applied: number): boolean => chargeable(totals.totalCents - applied) && (full || chargeable(totals.feesCents - applied));
  let applied = first.appliedMinor;
  // Less certificate, one cent at a time, until both ends of the range can be charged; the search is short (at most twice the minimum).
  for (let steps = 0; applied > 0 && !valid(applied) && steps < 2 * cardMinimumMinor + 2; steps += 1) applied -= 1;
  if (applied === first.appliedMinor || !valid(applied)) return first;
  const toNow = Math.min(applied, dueNowMinor);
  return { appliedMinor: applied, cardMinor: dueNowMinor - toNow, laterMinor: laterBase - (applied - toNow) };
}

const isCents = (value: number): boolean => Number.isSafeInteger(value) && value >= 0;

/**
 * What may be paid now: at least the fees, at most everything, each less the gift certificate. A gift that is not a whole number
 * of cents, 0 or more, counts as no gift, which never lowers what must be paid; the Worker only ever passes its own whole figure.
 */
export function paymentRange(totals: Pick<CartTotals, "feesCents" | "totalCents">, giftAppliedCents: number): { minCents: number; maxCents: number } {
  const gift = isCents(giftAppliedCents) ? giftAppliedCents : 0;
  return { minCents: Math.max(0, totals.feesCents - gift), maxCents: Math.max(0, totals.totalCents - gift) };
}

/**
 * The amount to charge now, or not ok. A whole number of cents within the range; the maximum when the whole balance is due. A card
 * charge must be 0 (the certificate covers what is due) or at least `cardMinimumCents`, the smallest charge a card takes.
 */
export function judgePayNow(payNowCents: unknown, range: { minCents: number; maxCents: number }, full: boolean, cardMinimumCents = 0): { ok: true; cents: number } | { ok: false } {
  if (typeof payNowCents !== "number" || !Number.isSafeInteger(payNowCents)) return { ok: false };
  if (payNowCents < range.minCents || payNowCents > range.maxCents) return { ok: false };
  if (full && payNowCents !== range.maxCents) return { ok: false };
  if (payNowCents > 0 && payNowCents < cardMinimumCents) return { ok: false };
  // `-0` passes every comparison above; it is always handed back as a plain 0.
  return { ok: true, cents: payNowCents === 0 ? 0 : payNowCents };
}
