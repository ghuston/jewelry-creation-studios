"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { browserStorage, focusAfterRemoval, subscribeToCart } from "@/cart/browser";
import { readCart, removeRing, setRingSize, SIZE_MAX, writeCart } from "@/cart/cart";
import { cartTotals } from "@/cart/totals";
import { formatCents } from "@/catalog/final-price";
import { itemPathFor } from "@/catalog/schema";
import { cartWords } from "@/content/cart";
import { ringSizeHint } from "@/content/terms";
import { Button } from "./Button";
import { BookingTerms, CartTotalsList } from "./CartParts";
import { ringsOf, savedCartText, useCartCatalog } from "./cart-store";
import { Container } from "./Container";
import { HlLink } from "./HlLink";
import { ItemizedPrice } from "./ItemizedPrice";
import { TextLink } from "./TextLink";

/**
 * The cart page (spec: cart, booking and payment): the rings saved in this browser, each with its photo, choices, ring size
 * field and itemized price, then the totals, the booking terms and the way on to booking. Prices come from /catalog.json,
 * fetched once and only when the cart holds a ring, and are worked out with the same function the design's page uses.
 */
export function CartView({ max }: { max: number }) {
  const text = useSyncExternalStore(subscribeToCart, savedCartText, () => undefined);
  const rings = useMemo(() => ringsOf(text, max), [text, max]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [status, setStatus] = useState("");
  const focusTarget = useRef<string | null | undefined>(undefined);
  const needData = text !== undefined && rings.length > 0;
  const { loaded, retry } = useCartCatalog(needData);

  // After a removal the removed ring's button is gone, so focus goes to a ring's name or the page's heading.
  useEffect(() => {
    const target = focusTarget.current;
    if (target === undefined) return;
    focusTarget.current = undefined;
    const element = target === null ? document.querySelector<HTMLElement>("main h1") : document.getElementById(`cart-ring-${target}`);
    if (element !== null) {
      element.tabIndex = -1;
      element.focus();
    }
  }, [rings]);

  function remove(id: string) {
    const storage = browserStorage();
    const current = readCart(storage, max);
    const removed = current.find((ring) => ring.id === id);
    focusTarget.current = focusAfterRemoval(
      current.map((ring) => ring.id),
      id,
    );
    const left = removeRing(current, id);
    if (!writeCart(storage, left)) {
      focusTarget.current = undefined;
      return;
    }
    // Said in a polite status, because the removed ring's button is gone and focus moves.
    const name = removed !== undefined && loaded.state === "ready" && Object.hasOwn(loaded.data.items, removed.item) ? loaded.data.items[removed.item]?.name : undefined;
    const shown = name ?? cartWords.unnamed;
    if (left.length === 0 || loaded.state !== "ready") setStatus(left.length === 0 ? cartWords.removedLast(shown) : cartWords.removed(shown));
    else setStatus(cartWords.removedTotal(shown, formatCents(cartTotals(left, loaded.data).totalCents, loaded.data.pricing.currency)));
  }

  if (text === undefined) return <CartFrame status={status}>{null}</CartFrame>;
  if (rings.length === 0) {
    return (
      <CartFrame status={status}>
        <p className="text-body">{cartWords.empty}</p>
        <div className="mt-4">
          <TextLink href={cartWords.choose.href}>{cartWords.choose.label}</TextLink>
        </div>
      </CartFrame>
    );
  }
  if (loaded.state === "loading") {
    return (
      <CartFrame status={status}>
        <p role="status" className="text-body">
          {cartWords.loading}
        </p>
      </CartFrame>
    );
  }
  if (loaded.state === "failed") {
    return (
      <CartFrame status={status}>
        <p role="alert" className="text-body">
          {cartWords.loadError}
        </p>
        <button type="button" onClick={retry} className="mt-3 inline-flex min-h-11 items-center font-ui font-medium text-green underline underline-offset-quarter-em">
          {cartWords.retry}
        </button>
        <ul className="mt-8 space-y-4">
          {rings.map((ring, position) => (
            <li key={ring.id} className="flex flex-wrap items-center justify-between gap-x-6 border-t border-hairline pt-4">
              <h2 id={`cart-ring-${ring.id}`} tabIndex={-1} className="font-ui text-item font-semibold">
                {cartWords.unnamed}
              </h2>
              <button
                type="button"
                aria-label={cartWords.removeName(cartWords.positioned(cartWords.unnamed, position + 1, rings.length))}
                onClick={() => remove(ring.id)}
                className="inline-flex min-h-11 items-center font-ui font-medium text-green underline underline-offset-quarter-em"
              >
                {cartWords.remove}
              </button>
            </li>
          ))}
        </ul>
      </CartFrame>
    );
  }

  const { data } = loaded;
  const totals = cartTotals(rings, data);
  const results = new Map(totals.lines.map((line) => [line.ring.id, line.result]));
  const currency = data.pricing.currency;

  function saveSize(id: string, value: string) {
    setDrafts((previous) => ({ ...previous, [id]: value }));
    const storage = browserStorage();
    writeCart(storage, setRingSize(readCart(storage, max), id, value));
  }

  return (
    <CartFrame status={status}>
      <ul className="space-y-10">
        {rings.map((ring, position) => {
          const item = Object.hasOwn(data.items, ring.item) ? data.items[ring.item] : undefined;
          const result = results.get(ring.id);
          const name = item?.name ?? cartWords.unnamed;
          return (
            <li key={ring.id} className="grid gap-5 border-t border-hairline pt-8 sm:grid-cols-[8rem_1fr] sm:gap-8">
              {item?.photo ? (
                <Image src={item.photo} alt="" width={720} height={900} sizes="128px" className="aspect-photo-4-5 w-32 rounded-card bg-tint object-cover" />
              ) : (
                <div aria-hidden="true" className="aspect-photo-4-5 hidden w-32 rounded-card bg-tint sm:block" />
              )}
              <div className="max-w-narrow">
                <h2 id={`cart-ring-${ring.id}`} tabIndex={-1} className="font-ui text-item font-semibold">
                  {item !== undefined && data.pagePath !== null && result !== undefined ? (
                    <HlLink href={itemPathFor(data.pagePath, ring.item)}>
                      <span className="hl-u">{name}</span>
                    </HlLink>
                  ) : (
                    name
                  )}
                </h2>
                {result === undefined ? (
                  <p className="mt-3 text-body">{cartWords.unavailable}</p>
                ) : (
                  <>
                    <p className="mt-1 text-list text-ink-2">{result.choices.map((choice) => choice.label).join(", ")}</p>
                    <div className="mt-5">
                      <label htmlFor={`size-${ring.id}`} className="block font-ui text-label font-medium text-ink">
                        {cartWords.ringSize}
                      </label>
                      <input
                        id={`size-${ring.id}`}
                        type="text"
                        maxLength={SIZE_MAX}
                        autoComplete="off"
                        value={drafts[ring.id] ?? ring.ringSize}
                        onChange={(event) => saveSize(ring.id, event.target.value)}
                        onBlur={() => setDrafts((previous) => Object.fromEntries(Object.entries(previous).filter(([id]) => id !== ring.id)))}
                        aria-describedby={`size-hint-${ring.id}`}
                        className="mt-2 block h-13 w-full max-w-56 rounded-field border border-ink-2 bg-white px-3.5 font-text text-control text-ink"
                      />
                      <p id={`size-hint-${ring.id}`} className="mt-2 text-small text-ink-2">
                        {ringSizeHint}
                      </p>
                    </div>
                    <ItemizedPrice result={result} currency={currency} className="mt-5" />
                  </>
                )}
                <button
                  type="button"
                  aria-label={cartWords.removeName(item === undefined ? cartWords.positioned(name, position + 1, rings.length) : name)}
                  onClick={() => remove(ring.id)}
                  className="mt-3 inline-flex min-h-11 items-center font-ui font-medium text-green underline underline-offset-quarter-em"
                >
                  {cartWords.remove}
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {totals.lines.length > 0 ? (
        <section aria-labelledby="cart-totals" className="mt-12 max-w-narrow border-t border-ink pt-8">
          <h2 id="cart-totals" className="font-ui text-card-title font-bold">
            {cartWords.totalsHeading}
          </h2>
          <CartTotalsList totals={totals} currency={currency} className="mt-4" />
        </section>
      ) : null}

      <section aria-labelledby="cart-terms" className="mt-10 max-w-narrow">
        <h2 id="cart-terms" className="font-ui text-card-title font-bold">
          {cartWords.termsHeading}
        </h2>
        <BookingTerms />
      </section>

      {totals.stale.length > 0 ? (
        <p role="alert" className="mt-10 max-w-narrow text-body">
          {cartWords.removeUnavailable}
        </p>
      ) : totals.lines.length > 0 ? (
        <div className="mt-10">
          <Button href={cartWords.book.href} fullWidthOnMobile>
            {cartWords.book.label}
          </Button>
        </div>
      ) : null}
    </CartFrame>
  );
}

function CartFrame({ children, status }: { children: ReactNode; status: string }) {
  return (
    <section className="pb-16 md:pb-24">
      <Container>
        <p role="status" className="sr-only">
          {status}
        </p>
        {children}
      </Container>
    </section>
  );
}
