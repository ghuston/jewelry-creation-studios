// The two things the cart's browser code needs from the page: its storage and a fresh ring id. Import-free.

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
