// The visitor's cart: a short list of rings saved in the browser. Import-free apart from siblings, so the browser and the Worker share it.
import { ID_RE } from "../catalog/schema.ts";

export const CART_KEY = "jcs-cart";
export const CART_EVENT = "hl-cart-change";

export type CartRing = { id: string; item: string; options: Record<string, string>; ringSize: string };

const RING_ID_RE = /^[A-Za-z0-9-]{1,64}$/;
const SIZE_MAX = 40;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const cleanSize = (size: string): string => size.trim().slice(0, SIZE_MAX);

function parseRing(raw: unknown): CartRing | null {
  if (!isRecord(raw)) return null;
  const { id, item, options, ringSize } = raw;
  if (typeof id !== "string" || !RING_ID_RE.test(id) || typeof item !== "string" || !ID_RE.test(item) || typeof ringSize !== "string" || !isRecord(options)) return null;
  const clean: Record<string, string> = {};
  for (const [key, value] of Object.entries(options)) {
    if (!ID_RE.test(key) || typeof value !== "string" || !ID_RE.test(value)) return null;
    clean[key] = value;
  }
  return { id, item, options: clean, ringSize: cleanSize(ringSize) };
}

/** The rings in saved data: malformed rings are dropped, and only the first `max` stay. */
export function parseCart(raw: unknown, max: number): CartRing[] {
  if (!Array.isArray(raw)) return [];
  const rings: CartRing[] = [];
  for (const entry of raw) {
    const ring = parseRing(entry);
    if (ring !== null) rings.push(ring);
    if (rings.length >= max) break;
  }
  return rings;
}

export function addRing(rings: readonly CartRing[], ring: Omit<CartRing, "id">, max: number, id: string): { ok: true; rings: CartRing[] } | { ok: false; reason: "full" } {
  if (rings.length >= max) return { ok: false, reason: "full" };
  return { ok: true, rings: [...rings, { id, item: ring.item, options: { ...ring.options }, ringSize: cleanSize(ring.ringSize) }] };
}

export function removeRing(rings: readonly CartRing[], id: string): CartRing[] {
  return rings.filter((ring) => ring.id !== id);
}

export function setRingSize(rings: readonly CartRing[], id: string, size: string): CartRing[] {
  return rings.map((ring) => (ring.id === id ? { ...ring, ringSize: cleanSize(size) } : ring));
}

/** The saved cart, or an empty one when storage is missing, blocked or holds junk. */
export function readCart(storage: Storage | null, max: number): CartRing[] {
  try {
    const text = storage?.getItem(CART_KEY);
    return text ? parseCart(JSON.parse(text), max) : [];
  } catch {
    return [];
  }
}

/** Saves the cart and tells the page. False when storage refuses. */
export function writeCart(storage: Storage | null, rings: readonly CartRing[]): boolean {
  if (storage === null) return false;
  try {
    storage.setItem(CART_KEY, JSON.stringify(rings));
  } catch {
    return false;
  }
  try {
    if (typeof globalThis.dispatchEvent === "function" && typeof Event === "function") globalThis.dispatchEvent(new Event(CART_EVENT));
  } catch {
    // The save worked; a listener's failure is not the cart's problem.
  }
  return true;
}
