// What the visitor types into "Another amount" on /book, as money. No React and no Next, so node:test loads it.
import { judgePayNow } from "../cart/totals.ts";

/** Dollars and cents typed by a person ("500", "500.5", "$1,234.50") as whole cents, or null when it is not an amount of money. */
export function parseDollars(text: string): number | null {
  const match = /^\$?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/.exec(text.trim());
  if (match === null) return null;
  const dollars = Number((match[1] ?? "").replace(/,/g, ""));
  const cents = Number((match[2] ?? "").padEnd(2, "0"));
  const total = dollars * 100 + cents;
  return Number.isSafeInteger(total) ? total : null;
}

export type AmountProblem = "blank" | "format" | "range" | "cardMinimum";

/** The typed amount judged against what may be paid now: the same rule the Worker applies (`judgePayNow`), with the reason when it fails. */
export function judgeAmount(text: string, range: { minCents: number; maxCents: number }, cardMinimumCents: number): { ok: true; cents: number } | { ok: false; problem: AmountProblem } {
  if (text.trim() === "") return { ok: false, problem: "blank" };
  const cents = parseDollars(text);
  if (cents === null) return { ok: false, problem: "format" };
  if (cents < range.minCents || cents > range.maxCents) return { ok: false, problem: "range" };
  const judged = judgePayNow(cents, range, false, cardMinimumCents);
  return judged.ok ? { ok: true, cents: judged.cents } : { ok: false, problem: "cardMinimum" };
}

/** Whole cents as the plain number a person would type back: "500" or "500.50". */
export function dollarsText(cents: number): string {
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);
}
