"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { browserStorage, focusAfterRemoval } from "@/cart/browser";
import { CART_EVENT, CART_KEY, parseCart, readCart, removeRing, setRingSize, writeCart, type CartRing } from "@/cart/cart";
import { cartTotals } from "@/cart/totals";
import { parseCatalogData } from "@/catalog/data";
import { formatCents } from "@/catalog/final-price";
import { itemPathFor, type CatalogData } from "@/catalog/schema";
import { Text } from "@/components/ui/Text";
import { cartWords } from "@/content/cart";
import { bookingTerms, refundLine, ringSizeHint } from "@/content/terms";
import { Button } from "./Button";
import { Container } from "./Container";
import { HlLink } from "./HlLink";
import { ItemizedPrice } from "./ItemizedPrice";
import { TextLink } from "./TextLink";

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

/** The saved text of the cart: a string, or null when there is none. `undefined` (the server's answer) means the browser's storage has not been read yet. */
function savedText(): string | null {
  try {
    return browserStorage()?.getItem(CART_KEY) ?? null;
  } catch {
    return null;
  }
}

function ringsOf(text: string | null | undefined, max: number): CartRing[] {
  if (!text) return [];
  try {
    return parseCart(JSON.parse(text), max);
  } catch {
    return [];
  }
}

type Loaded = { state: "loading" } | { state: "failed" } | { state: "ready"; data: CatalogData };

/**
 * The cart page (spec: cart, booking and payment): the rings saved in this browser, each with its photo, choices, ring size
 * field and itemized price, then the totals, the booking terms and the way on to booking. Prices come from /catalog.json,
 * fetched once and only when the cart holds a ring, and are worked out with the same function the design's page uses.
 */
export function CartView({ max }: { max: number }) {
  const text = useSyncExternalStore(subscribe, savedText, () => undefined);
  const rings = useMemo(() => ringsOf(text, max), [text, max]);
  const [loaded, setLoaded] = useState<Loaded>({ state: "loading" });
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const fetching = useRef(false);
  const focusTarget = useRef<string | null | undefined>(undefined);
  const [attempt, setAttempt] = useState(0);
  const needData = text !== undefined && rings.length > 0;

  useEffect(() => {
    if (!needData || fetching.current) return;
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
  }, [needData, attempt]);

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
    focusTarget.current = focusAfterRemoval(
      current.map((ring) => ring.id),
      id,
    );
    if (!writeCart(storage, removeRing(current, id))) focusTarget.current = undefined;
  }

  function retry() {
    setLoaded({ state: "loading" });
    setAttempt((n) => n + 1);
  }

  if (text === undefined) return <CartFrame>{null}</CartFrame>;
  if (rings.length === 0) {
    return (
      <CartFrame>
        <p className="text-body">{cartWords.empty}</p>
        <div className="mt-4">
          <TextLink href={cartWords.choose.href}>{cartWords.choose.label}</TextLink>
        </div>
      </CartFrame>
    );
  }
  if (loaded.state === "loading") {
    return (
      <CartFrame>
        <p role="status" className="text-body">
          {cartWords.loading}
        </p>
      </CartFrame>
    );
  }
  if (loaded.state === "failed") {
    return (
      <CartFrame>
        <p role="alert" className="text-body">
          {cartWords.loadError}
        </p>
        <button type="button" onClick={retry} className="mt-3 inline-flex min-h-11 items-center font-ui font-medium text-green underline underline-offset-quarter-em">
          {cartWords.retry}
        </button>
        <ul className="mt-8 space-y-4">
          {rings.map((ring) => (
            <li key={ring.id} className="flex flex-wrap items-center justify-between gap-x-6 border-t border-hairline pt-4">
              <h2 id={`cart-ring-${ring.id}`} tabIndex={-1} className="font-ui text-item font-semibold">
                {ring.item}
              </h2>
              <button
                type="button"
                aria-label={cartWords.removeName(ring.item)}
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

  const row = "flex items-baseline justify-between gap-x-4 border-b border-hairline py-2.5 text-list";
  const totalRows = [
    { key: "materials", label: cartWords.totals.materials, cents: totals.materialsCents },
    { key: "fees", label: cartWords.totals.fees, cents: totals.feesCents },
    { key: "tax", label: cartWords.totals.tax, cents: totals.taxCents },
  ];

  return (
    <CartFrame>
      <ul className="space-y-10">
        {rings.map((ring) => {
          const item = Object.hasOwn(data.items, ring.item) ? data.items[ring.item] : undefined;
          const result = results.get(ring.id);
          const name = item?.name ?? ring.item;
          return (
            <li key={ring.id} className="grid gap-5 border-t border-hairline pt-8 sm:grid-cols-[8rem_1fr] sm:gap-8">
              {item?.photo ? (
                <Image src={item.photo} alt={name} width={720} height={900} sizes="128px" className="aspect-photo-4-5 w-32 rounded-card bg-tint object-cover" />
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
                        maxLength={40}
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
                  aria-label={cartWords.removeName(name)}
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
          <dl className="mt-4 border-t border-hairline">
            {totalRows.map((entry) => (
              <div key={entry.key} className={row}>
                <dt className="text-ink-2">{entry.label}</dt>
                <dd className="font-ui tabular-nums">{formatCents(entry.cents, currency)}</dd>
              </div>
            ))}
            <div className={`${row} font-bold`}>
              <dt>{cartWords.totals.total}</dt>
              <dd className="font-ui text-h3 tabular-nums">{formatCents(totals.totalCents, currency)}</dd>
            </div>
          </dl>
        </section>
      ) : null}

      <section aria-labelledby="cart-terms" className="mt-10 max-w-narrow">
        <h2 id="cart-terms" className="font-ui text-card-title font-bold">
          {cartWords.termsHeading}
        </h2>
        <div className="mt-3 space-y-2 text-small text-ink-2">
          <p>
            <Text>{bookingTerms}</Text>
          </p>
          <p>
            <Text>{refundLine}</Text>
          </p>
        </div>
      </section>

      {totals.lines.length > 0 ? (
        <div className="mt-10">
          <Button href={cartWords.book.href} fullWidthOnMobile>
            {cartWords.book.label}
          </Button>
        </div>
      ) : null}
    </CartFrame>
  );
}

function CartFrame({ children }: { children: ReactNode }) {
  return (
    <section className="pb-16 md:pb-24">
      <Container>{children}</Container>
    </section>
  );
}
