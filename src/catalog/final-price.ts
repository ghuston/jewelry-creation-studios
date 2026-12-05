// Final itemized prices: materials from the piece's own amounts, the workshop fee, and sales tax on materials only.
// All money here is whole cents (integers) so nothing drifts. Import-free apart from sibling modules.
import { resolveSelection } from "./price.ts";
import type { PriceItem, PricingTable, Selection } from "./schema.ts";

/** Group id to choice id to dollars, with at most two decimals (whole cents). */
export type ItemAmounts = Record<string, Record<string, number>>;

export type Itemized = {
  choices: { group: string; label: string }[];
  materialsCents: number;
  feeCents: number;
  taxCents: number;
  totalCents: number;
  taxRate: number;
};

const fail = (problem: string): { ok: false; problem: string } => ({ ok: false, problem });

/** Dollars with at most two decimals as whole cents. */
export const toCents = (dollars: number): number => Math.round(dollars * 100);

/** Tax on materials, rounded half up, in integer math (the rate is held in thousandths of a percent). */
export function taxCents(materialsCents: number, ratePercent: number): number {
  return Math.floor((materialsCents * Math.round(ratePercent * 1000) + 50000) / 100000);
}

/**
 * The lowest and highest materials, in dollars and cents (summed in whole cents), across the choices on offer: per group the cheapest and dearest
 * offered choice (limited to the chosen ones when that group has a non-empty chosen list), summed over the groups.
 * Null when a chosen group leaves nothing on offer, including a group the piece has no amounts for.
 */
export function materialsRange(amounts: ItemAmounts, chosen: Record<string, readonly string[]> = {}): { low: number; high: number } | null {
  for (const [groupId, ids] of Object.entries(chosen)) {
    if (ids.length > 0 && !Object.hasOwn(amounts, groupId)) return null;
  }
  let low = 0;
  let high = 0;
  for (const [groupId, row] of Object.entries(amounts)) {
    const picked = Object.hasOwn(chosen, groupId) ? (chosen[groupId] ?? []) : [];
    const values = Object.entries(row)
      .filter(([choiceId]) => picked.length === 0 || picked.includes(choiceId))
      .map(([, amount]) => toCents(amount));
    if (values.length === 0) return null;
    low += Math.min(...values);
    high += Math.max(...values);
  }
  return { low: low / 100, high: high / 100 };
}

/** The itemized price for one selection. The workshop fee is the piece's base price, which must be one figure. */
export function itemizedPrice(
  item: PriceItem,
  pricing: PricingTable,
  selection: Selection,
  slug: string,
): { ok: true; result: Itemized } | { ok: false; problem: string } {
  const resolved = resolveSelection(item, pricing, selection);
  if (!resolved.ok) return resolved;
  if (item.price === "ask" || item.price.low !== item.price.high) return fail("This piece does not have one workshop fee.");
  if (item.perPerson === true && pricing.perPerson !== null) return fail("This piece is priced per person.");

  const all = pricing.amounts ?? {};
  const amounts = Object.hasOwn(all, slug) ? (all[slug] ?? {}) : {};
  let materialsCents = 0;
  for (const { group, choice } of resolved.choices) {
    const row = Object.hasOwn(amounts, group.id) ? amounts[group.id] : undefined;
    const amount = row !== undefined && Object.hasOwn(row, choice.id) ? row[choice.id] : undefined;
    if (amount === undefined) return fail("This piece has no price for one of the choices.");
    materialsCents += toCents(amount);
  }
  const rate = pricing.taxRate ?? 0;
  const feeCents = toCents(item.price.low);
  const tax = taxCents(materialsCents, rate);
  return {
    ok: true,
    result: {
      choices: resolved.choices.map(({ group, choice }) => ({ group: group.name, label: choice.label })),
      materialsCents,
      feeCents,
      taxCents: tax,
      totalCents: materialsCents + feeCents + tax,
      taxRate: rate,
    },
  };
}

const formatters = new Map<string, Intl.NumberFormat>();

function formatterFor(currency: string, whole: boolean): Intl.NumberFormat {
  const key = `${currency}|${whole ? "w" : "c"}`;
  let found = formatters.get(key);
  if (found === undefined) {
    found = new Intl.NumberFormat("en-US", whole ? { style: "currency", currency, maximumFractionDigits: 0, minimumFractionDigits: 0 } : { style: "currency", currency });
    formatters.set(key, found);
  }
  return found;
}

/** Dollars and cents, like $2,978.89. */
export function formatCents(cents: number, currency: string): string {
  return formatterFor(currency, false).format(cents / 100);
}

/** Whole dollars, like $1,766. */
export function formatWhole(amount: number, currency: string): string {
  return formatterFor(currency, true).format(amount);
}

/**
 * Whole dollars: "$189 to $1,766", or "$189" when both ends match. The low end rounds down and the high end up, so a range
 * of cents never shows less room than the real prices have. `to` is the site's word between the two ends.
 */
export function formatWholeRange(range: { low: number; high: number }, currency: string, to: string): string {
  const low = Math.floor(toCents(range.low) / 100);
  const high = Math.ceil(toCents(range.high) / 100);
  return low === high ? formatWhole(low, currency) : `${formatWhole(low, currency)} ${to} ${formatWhole(high, currency)}`;
}
