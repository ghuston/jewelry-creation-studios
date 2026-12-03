import { itemPathFor, type CatalogData } from "@/catalog/schema";
import { formatCents } from "@/catalog/final-price";
import type { CartTotals } from "@/cart/totals";
import { bookingWords } from "@/content/booking";
import { CartTotalsList } from "../CartParts";
import { HlLink } from "../HlLink";

const words = bookingWords.cart;

/**
 * The rings on /book, read only: each with its choices, ring size and price, then the cart's totals. The cart itself (changing
 * a ring, its size or removing it) stays on /cart. `headingId` names the section for assistive technology.
 */
export function CartSummary({ totals, data, headingId }: { totals: CartTotals; data: Pick<CatalogData, "items" | "pagePath" | "pricing">; headingId: string }) {
  const currency = data.pricing.currency;
  return (
    <section aria-labelledby={headingId}>
      <h3 id={headingId} className="font-ui text-item font-bold">
        {words.ringsHeading}
      </h3>
      <ul className="mt-3 divide-y divide-hairline border-y border-hairline">
        {totals.lines.map(({ ring, result }) => {
          const item = Object.hasOwn(data.items, ring.item) ? data.items[ring.item] : undefined;
          const name = item?.name ?? ring.item;
          return (
            <li key={ring.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3 text-list">
              <div className="min-w-0">
                <p className="font-ui font-semibold">
                  {data.pagePath !== null && item !== undefined ? (
                    <HlLink href={itemPathFor(data.pagePath, ring.item)}>
                      <span className="hl-u">{name}</span>
                    </HlLink>
                  ) : (
                    name
                  )}
                </p>
                <p className="text-ink-2">{result.choices.map((choice) => choice.label).join(", ")}</p>
                {ring.ringSize !== "" ? <p className="text-small text-ink-2">{words.ringSize(ring.ringSize)}</p> : null}
              </div>
              <p className="font-ui tabular-nums">{formatCents(result.totalCents, currency)}</p>
            </li>
          );
        })}
      </ul>
      <CartTotalsList totals={totals} currency={currency} className="mt-4 border-t-0" />
    </section>
  );
}
