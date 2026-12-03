// What a catalog card carries so the browser can sort and filter by final price: the piece's own materials amounts as
// one line of text on the card (`data-amounts`). Import-free apart from a type.
import type { ItemAmounts } from "../catalog/final-price.ts";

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
      row[choice] = Number(amount);
    }
    if (Object.keys(row).length > 0) result[group] = row;
  }
  return result;
}
