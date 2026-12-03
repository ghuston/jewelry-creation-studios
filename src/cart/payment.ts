// When the balance of a cart is due. Import-free apart from siblings.
import { addDays, localParts } from "../booking/zone.ts";

/** The balance is due three days before the first session, as a local date. */
export function balanceDueDate(firstStartMs: number, timeZone: string): string {
  return addDays(localParts(firstStartMs, timeZone).date, -3);
}

/** True once the due date has come: the whole amount must then be paid now. */
export function fullRequired(dueDate: string, nowMs: number, timeZone: string): boolean {
  return dueDate <= localParts(nowMs, timeZone).date;
}
