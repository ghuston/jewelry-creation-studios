"use client";

import { useState } from "react";
import { browserStorage, newRingId } from "@/cart/browser";
import { addRing, readCart, writeCart } from "@/cart/cart";
import { cartWords } from "@/content/cart";
import { TextLink } from "./TextLink";

type Status = { kind: "idle" } | { kind: "added"; count: number } | { kind: "full" } | { kind: "unsaved" };

/**
 * The main button on a design's page: it puts one ring, with the options chosen in the price box, into the cart saved in this
 * browser. The same design can be added again (each ring has its own id). A polite status says what happened and links to the cart.
 */
export function AddToCart({ item, options, max }: { item: string; options: Record<string, string>; max: number }) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  function add() {
    const storage = browserStorage();
    const result = addRing(readCart(storage, max), { item, options, ringSize: "" }, max, newRingId());
    if (!result.ok) return setStatus({ kind: "full" });
    setStatus(writeCart(storage, result.rings) ? { kind: "added", count: result.rings.length } : { kind: "unsaved" });
  }

  return (
    <div>
      <button
        type="button"
        onClick={add}
        className="inline-flex min-h-13.5 w-full items-center justify-center rounded-btn bg-ink px-7.5 py-3 text-center font-ui text-btn font-semibold text-silver md:w-auto"
      >
        {cartWords.addToCart}
      </button>
      <p role="status" className="mt-3 text-list">
        {status.kind === "added" ? (
          <>
            {cartWords.added}{" "}
            <TextLink inline href={cartWords.path}>{cartWords.viewCart(status.count)}</TextLink>
          </>
        ) : status.kind === "full" ? (
          <>
            {cartWords.full(max)}{" "}
            <TextLink inline href={cartWords.path}>{cartWords.viewCart(max)}</TextLink>
          </>
        ) : status.kind === "unsaved" ? (
          cartWords.notSaved
        ) : null}
      </p>
    </div>
  );
}
