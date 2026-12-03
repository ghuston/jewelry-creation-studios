// What a catalog card carries so the browser can sort and filter by final price: the piece's own materials amounts as
// one line of text on the card (`data-amounts`), and the rules that sort and filter by it. Import-free apart from its two
// sibling rule modules.
import { materialsRange, formatWholeRange, type ItemAmounts } from "../catalog/final-price.ts";
import { fits, type CardValues, type FilterDef, type Selected } from "./catalog-filtering.ts";

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const AMOUNT = /^\d+(?:\.\d+)?$/;

/** "metal=14k-gold:1715,18k-gold:2366;stones=lab-grown-diamonds:808": groups split by ";", choices by ",". */
export function encodeAmounts(amounts: ItemAmounts): string {
  return Object.entries(amounts)
    .map(([group, row]) => `${group}=${Object.entries(row).map(([choice, amount]) => `${choice}:${amount}`).join(",")}`)
    .join(";");
}

/** The amounts in the text; anything malformed is ignored, and a bad id can never reach the object's prototype. */
export function decodeAmounts(text: string): ItemAmounts {
  const result: ItemAmounts = {};
  for (const part of text.split(";")) {
    const [group, list, ...rest] = part.split("=");
    if (group === undefined || list === undefined || rest.length > 0 || !ID.test(group)) continue;
    const row: Record<string, number> = {};
    for (const entry of list.split(",")) {
      const [choice, amount, ...extra] = entry.split(":");
      if (choice === undefined || amount === undefined || extra.length > 0 || !ID.test(choice) || !AMOUNT.test(amount)) continue;
      const number = Number(amount);
      if (Number.isFinite(number)) row[choice] = number;
    }
    if (Object.keys(row).length > 0) result[group] = row;
  }
  return result;
}

export type SortId = "featured" | "price-low" | "price-high" | "carats";
export const SORTS: readonly SortId[] = ["featured", "price-low", "price-high", "carats"];

/** The sort an address names (`?sort=price-low`); anything else is the owner's order. */
export function parseSort(search: string): SortId {
  const value = new URLSearchParams(search).get("sort");
  return SORTS.find((sort) => sort === value) ?? "featured";
}

/** What the browser knows of one card: its own filter values, its amounts and its carat weight. */
export type BrowseCard = { values: CardValues; amounts: ItemAmounts; carats: number | null };
type Chosen = Record<string, readonly string[]>;

/** One filter per option group (Metal, Stone type): its id, name and choices. */
export function optionFilters(groups: readonly { id: string; name: string; choices: readonly { id: string; label: string }[] }[]): FilterDef[] {
  return groups.map((group) => ({ id: group.id, name: group.name, values: group.choices.map((choice) => ({ id: choice.id, label: choice.label })) }));
}

/** The budget filter: one value per limit, "under-500", labelled by the site's words. */
export function budgetFilter(budgets: readonly number[], currency: string, words: { name: string; under: (amount: string) => string }): FilterDef {
  return {
    id: "budget",
    name: words.name,
    values: budgets.map((limit) => ({ id: `under-${limit}`, label: words.under(formatWholeRange({ low: limit, high: limit }, currency)) })),
  };
}

const hasAmounts = (amounts: ItemAmounts): boolean => Object.keys(amounts).length > 0;
const chosenOf = (selected: Selected, groupIds: readonly string[]): Chosen => Object.fromEntries(groupIds.map((id) => [id, selected[id] ?? []]));

/** The card's lowest and highest materials for the chosen choices; null when it has no amounts or lacks a chosen choice. */
export function chosenRange(card: BrowseCard, chosen: Chosen): { low: number; high: number } | null {
  return hasAmounts(card.amounts) ? materialsRange(card.amounts, chosen) : null;
}

/** The card's values: its own, the choices it has in each option group, and the budgets its lowest materials stay under. */
export function cardValues(card: BrowseCard, selected: Selected, groupIds: readonly string[], budgets: readonly number[]): CardValues {
  const values: Record<string, readonly string[]> = { ...card.values };
  for (const id of groupIds) values[id] = Object.hasOwn(card.amounts, id) ? Object.keys(card.amounts[id] ?? {}) : [];
  const range = chosenRange(card, chosenOf(selected, groupIds));
  values["budget"] = range === null ? [] : budgets.filter((limit) => range.low < limit).map((limit) => `under-${limit}`);
  return values;
}

/** Like `facetCounts`; a value of an option group is counted with it added to the chosen choices, which moves the budgets. */
export function browseCounts(
  cards: readonly BrowseCard[],
  filters: readonly FilterDef[],
  selected: Selected,
  groupIds: readonly string[],
  budgets: readonly number[],
): Record<string, Record<string, number>> {
  const base = cards.map((card) => cardValues(card, selected, groupIds, budgets));
  const out: Record<string, Record<string, number>> = {};
  for (const filter of filters) {
    const counts: Record<string, number> = {};
    const isGroup = groupIds.includes(filter.id);
    for (const value of filter.values) {
      let count = 0;
      const withValue: Selected = { ...selected, [filter.id]: [...(selected[filter.id] ?? []), value.id] };
      cards.forEach((card, index) => {
        const own = isGroup ? cardValues(card, withValue, groupIds, budgets) : base[index];
        if (own !== undefined && fits(own, selected, filter.id) && (own[filter.id] ?? []).includes(value.id)) count++;
      });
      counts[value.id] = count;
    }
    out[filter.id] = counts;
  }
  return out;
}

/** The positions in the order the sort asks: ties and cards without a figure keep the order given, those last. */
export function sortPositions(positions: readonly number[], cards: readonly BrowseCard[], sort: SortId, chosen: Chosen): number[] {
  if (sort === "featured") return [...positions];
  const key = (position: number): number | null => {
    const card = cards[position];
    if (card === undefined) return null;
    if (sort === "carats") return card.carats;
    const range = chosenRange(card, chosen);
    if (range === null) return null;
    return sort === "price-low" ? range.low : -range.high;
  };
  const keyed = positions.map((position, order) => ({ position, order, value: sort === "carats" ? negate(key(position)) : key(position) }));
  keyed.sort((a, b) => {
    if (a.value === null || b.value === null) return a.value === b.value ? a.order - b.order : a.value === null ? 1 : -1;
    return a.value - b.value || a.order - b.order;
  });
  return keyed.map((entry) => entry.position);
}

const negate = (value: number | null): number | null => (value === null ? null : -value);
