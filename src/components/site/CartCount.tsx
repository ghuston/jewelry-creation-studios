"use client";

import { useSyncExternalStore } from "react";
import { browserStorage } from "@/cart/browser";
import { CART_EVENT, CART_KEY, readCart } from "@/cart/cart";
import { cartWords } from "@/content/cart";
import { HlLink } from "@/components/hl/HlLink";

// Only the length is read, so any count up to the most a cart can ever hold is fine here; the price code stays out of the header.
const READ_MAX = 20;

function subscribe(notify: () => void) {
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

const count = () => readCart(browserStorage(), READ_MAX).length;

/** "Cart (2)" in the header: a link to the cart, shown only when it holds a ring (and not below 360px, where it would push the booking button off the screen; the Add to cart message links to the cart there). Empty on the server and before the browser's storage is read. */
export function CartCount() {
  const rings = useSyncExternalStore(subscribe, count, () => 0);
  if (rings === 0) return null;
  return (
    <HlLink href={cartWords.path} className="inline-flex max-[359px]:hidden min-h-11 items-center font-ui text-nav font-medium text-ink">
      <span className="hl-u whitespace-nowrap" aria-hidden="true">
        {cartWords.header.label} {cartWords.header.count(rings)}
      </span>
      <span className="sr-only">{cartWords.header.name(rings)}</span>
    </HlLink>
  );
}
