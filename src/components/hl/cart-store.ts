import { useEffect, useRef, useState } from "react";
import { browserStorage } from "@/cart/browser";
import { CART_EVENT, CART_KEY, parseCart, type CartRing } from "@/cart/cart";
import { parseCatalogData } from "@/catalog/data";
import type { CatalogData } from "@/catalog/schema";

/** For `useSyncExternalStore`: tells the page when the cart changes here (the cart event) or in another tab (the storage event). */
export function subscribeToCart(notify: () => void) {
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

/** The saved text of the cart: a string, or null when there is none. `undefined` (the server's answer) means the browser's storage has not been read yet. */
export function savedCartText(): string | null {
  try {
    return browserStorage()?.getItem(CART_KEY) ?? null;
  } catch {
    return null;
  }
}

export function ringsOf(text: string | null | undefined, max: number): CartRing[] {
  if (!text) return [];
  try {
    return parseCart(JSON.parse(text), max);
  } catch {
    return [];
  }
}

export type LoadedCatalog = { state: "loading" } | { state: "failed" } | { state: "ready"; data: CatalogData };

/** Fetches /catalog.json once, and only while `needed` (the cart holds a ring). `retry` asks again after a failure. */
export function useCartCatalog(needed: boolean): { loaded: LoadedCatalog; retry: () => void } {
  const [loaded, setLoaded] = useState<LoadedCatalog>({ state: "loading" });
  const [attempt, setAttempt] = useState(0);
  const fetching = useRef(false);

  useEffect(() => {
    if (!needed || fetching.current) return;
    fetching.current = true;
    fetch("/catalog.json", { credentials: "same-origin", headers: { accept: "application/json" } })
      .then((response) => (response.ok ? response.json() : null))
      .then((json: unknown) => {
        const data = parseCatalogData(json);
        if (data === null) fetching.current = false;
        setLoaded(data === null ? { state: "failed" } : { state: "ready", data });
      })
      .catch(() => {
        fetching.current = false;
        setLoaded({ state: "failed" });
      });
  }, [needed, attempt]);

  function retry() {
    setLoaded({ state: "loading" });
    setAttempt((n) => n + 1);
  }

  return { loaded, retry };
}
