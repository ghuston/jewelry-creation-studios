"use client";

import { useSyncExternalStore } from "react";
import { browserStorage, subscribeToCart } from "@/cart/browser";
import { readCart } from "@/cart/cart";
import catalogSettings from "@/content/catalog.json";
import { cartWords } from "@/content/cart";
import { HlLink } from "@/components/hl/HlLink";

// The header counts what the cart page shows: the cap is the catalog's own (a tiny file; the price code stays out of the header).
const READ_MAX = catalogSettings.cartMax;

const count = () => readCart(browserStorage(), READ_MAX).length;

/** How many rings the cart holds. 0 on the server and before the browser's storage is read. */
export function useCartCount(): number {
  return useSyncExternalStore(subscribeToCart, count, () => 0);
}

/**
 * "Cart (2)" in the header from 768px up: a link to the cart, shown only when it holds a ring. On a phone the header has no
 * room for it beside the wordmark and the booking button, so the menu panel carries the link instead (CartMenuItem).
 */
export function CartCount() {
  const rings = useCartCount();
  if (rings === 0) return null;
  return (
    <HlLink href={cartWords.path} className="hidden min-h-11 items-center font-ui text-nav font-medium text-ink md:inline-flex">
      <span className="hl-u whitespace-nowrap" aria-hidden="true">
        {cartWords.header.label} {cartWords.header.count(rings)}
      </span>
      <span className="sr-only">{cartWords.header.name(rings)}</span>
    </HlLink>
  );
}

/** The cart's link as the last line of the menu panel, on phones only. Nothing while the cart is empty. */
export function CartMenuItem({ onFollow }: { onFollow: () => void }) {
  const rings = useCartCount();
  if (rings === 0) return null;
  return (
    <li className="border-b border-hairline md:hidden">
      <HlLink href={cartWords.path} className="flex min-h-14 items-center py-2 font-display text-menu text-ink" onClick={onFollow}>
        <span className="hl-u">{cartWords.header.name(rings)}</span>
      </HlLink>
    </li>
  );
}
