// What the cart's browser code needs from the page: its storage, a fresh ring id and the way to hear about changes. Imports only its sibling.
import { CART_EVENT, CART_KEY, readCart, removeRings, writeCart } from "./cart.ts";

/** The browser's local storage, or null when there is none or the browser refuses it (some private modes throw on access). */
export function browserStorage(): Storage | null {
  try {
    return typeof globalThis.localStorage === "undefined" ? null : globalThis.localStorage;
  } catch {
    return null;
  }
}

/** A new ring id: a random UUID when the browser has one, else the time and random digits. Letters, digits and hyphens only. */
export function newRingId(): string {
  const crypto = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (typeof crypto?.randomUUID === "function") return crypto.randomUUID();
  return `r${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Who gets focus after a ring is removed: the next ring, else the one before it, else null (the page's heading). */
export function focusAfterRemoval(ids: readonly string[], removed: string): string | null {
  const at = ids.indexOf(removed);
  const rest = ids.filter((id) => id !== removed);
  return rest[at] ?? rest[at - 1] ?? null;
}

/** For `useSyncExternalStore`: tells the page when the cart changes here (the cart event) or in another tab (the storage event). */
export function subscribeToCart(notify: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === CART_KEY) notify();
  };
  window.addEventListener(CART_EVENT, notify);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CART_EVENT, notify);
    window.removeEventListener("storage", onStorage);
  };
}

/** Takes the booked rings out of the saved cart, by ring id. Rings added after the booking started (other ids) stay. */
export function removeBookedRings(ids: readonly string[]): void {
  if (ids.length === 0) return;
  const storage = browserStorage();
  const current = readCart(storage, Number.MAX_SAFE_INTEGER);
  const left = removeRings(current, ids);
  if (left.length !== current.length) writeCart(storage, left);
}
