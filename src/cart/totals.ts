// What a cart costs, ring by ring, from the same itemized price the item page shows. Import-free apart from siblings.
import { itemizedPrice, type Itemized } from "../catalog/final-price.ts";
import type { CatalogData } from "../catalog/schema.ts";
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

/** What may be paid now: at least the fees, at most everything, each less the gift certificate. */
export function paymentRange(totals: Pick<CartTotals, "feesCents" | "totalCents">, giftAppliedCents: number): { minCents: number; maxCents: number } {
  return { minCents: Math.max(0, totals.feesCents - giftAppliedCents), maxCents: Math.max(0, totals.totalCents - giftAppliedCents) };
}

/** The amount to charge now, or not ok. A whole number of cents within the range; the maximum when the whole balance is due. */
export function judgePayNow(payNowCents: unknown, range: { minCents: number; maxCents: number }, full: boolean): { ok: true; cents: number } | { ok: false } {
  if (typeof payNowCents !== "number" || !Number.isInteger(payNowCents)) return { ok: false };
  if (payNowCents < range.minCents || payNowCents > range.maxCents) return { ok: false };
  if (full && payNowCents !== range.maxCents) return { ok: false };
  return { ok: true, cents: payNowCents };
}
