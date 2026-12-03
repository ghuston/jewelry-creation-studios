import { bookingWords } from "@/content/booking";
import { catalogWords } from "@/content/catalog";
import { siteChrome } from "@/content/site-chrome";
import { bookingItemHref } from "@/lib/booking";
import type { CatalogView } from "@/blocks/types";
import { Text } from "@/components/ui/Text";
import { Button } from "./Button";
import { formatWholeRange, itemizedPrice } from "@/catalog/final-price";
import { offeredChoices } from "@/catalog/price";
import { CatalogDraftTag } from "./CatalogCard";
import { cardPrice, factsOf, materialsRangeOf, priceItemOf, pricingFor, type ItemView } from "./catalog-data";
import { ItemizedPrice } from "./ItemizedPrice";
import { Container } from "./Container";
import { Eyebrow } from "./Eyebrow";
import { Glow } from "./Glow";
import { ItemBackLink } from "./ItemBackLink";
import { ItemPhotos } from "./ItemPhotos";
import { QuoteBuilder } from "./on-demand";
import { TextLink } from "./TextLink";
import { ViewItemTracker } from "./ViewItemTracker";

/**
 * A piece's own page (spec R12): the way back, the photos, the name as the page's one H1, the description, its facts
 * between hairlines and the quote builder. Photos left and details right from 900px up; stacked on phones. Without JavaScript the details show the default price and the contact route.
 */
export function CatalogItemView({
  view,
  catalog,
}: {
  view: ItemView;
  catalog: CatalogView;
}) {
  const { settings, pricing, pagePath, quote } = catalog;
  const facts = factsOf(view, settings);
  const eyebrow = facts[0]?.labels[0];
  const price = cardPrice(view, pricing);
  const range = materialsRangeOf(view, pricing);
  // Without JavaScript the box shows the default selection: each group's first offered choice and the smallest party.
  const defaults = Object.fromEntries(
    view.options.flatMap((id) => {
      const group = pricing.groups.find((candidate) => candidate.id === id);
      const first = group === undefined ? undefined : offeredChoices(group, pricing, view.slug)[0];
      return first === undefined ? [] : [[id, first.id]];
    }),
  );
  const final = itemizedPrice(priceItemOf(view), pricing, { options: defaults }, view.slug);
  const itemized = final.ok ? final.result : null;
  const bookHref = bookingItemHref(view.slug);
  return (
    <article className="hl-item relative overflow-x-clip pb-16 pt-10 md:pb-24 md:pt-14">
      <Glow variant="green" className="hl-glow-hero" />
      <ViewItemTracker slug={view.slug} name={view.name} />
      <Container className="relative z-10">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {pagePath === null ? null : (
            <ItemBackLink
              pagePath={pagePath}
              plural={settings.itemWord.plural}
            />
          )}
          {view.draft ? <CatalogDraftTag /> : null}
        </div>
        <div className="mt-6 grid items-start gap-10 split:grid-cols-[7fr_5fr] split:gap-14">
          <div className="split:sticky split:top-28">
            <ItemPhotos photos={view.photos} name={view.name} />
          </div>
          <div>
            {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
            <h1
              className={`${eyebrow ? "mt-4.5 " : ""}font-ui text-page-title font-bold`}
            >
              <Text>{view.name}</Text>
            </h1>
            <p className="mt-6 max-w-narrow text-body">
              <Text>{view.description}</Text>
            </p>
            {facts.length > 0 || range !== null ? (
              <dl className="mt-8 border-t border-hairline">
                {facts.map((fact) => (
                  <div
                    key={fact.name}
                    className="grid grid-cols-[7rem_1fr] gap-x-4 border-b border-hairline py-3"
                  >
                    <dt className="font-ui text-label font-medium text-ink-2">
                      {fact.name}
                    </dt>
                    <dd className="text-list">{fact.labels.join(", ")}</dd>
                  </div>
                ))}
                {range !== null ? (
                  <div className="flex items-baseline justify-between gap-x-4 border-b border-hairline py-3">
                    <dt className="font-ui text-label font-medium text-ink-2">
                      {catalogWords.rangeFact}
                    </dt>
                    <dd className="text-list tabular-nums">
                      {formatWholeRange(range, pricing.currency, catalogWords.to)}
                    </dd>
                  </div>
                ) : null}
              </dl>
            ) : null}
            <div className="mt-10">
              <QuoteBuilder
                pricing={pricingFor(pricing, view.slug)}
                items={[
                  {
                    slug: view.slug,
                    name: view.name,
                    price: view.price,
                    options: view.options,
                    perPerson: view.perPerson,
                  },
                ]}
                initialSlug={view.slug}
                itemWord={settings.itemWord}
                quote={quote}
                headingLevel="h2"
              />
              <noscript>
                <div className="rounded-panel bg-white p-6 shadow-card md:p-9">
                  <p className="font-ui text-label font-medium text-ink-2">
                    {catalogWords.price.heading}
                  </p>
                  {itemized !== null ? (
                    <ItemizedPrice
                      result={itemized}
                      currency={pricing.currency}
                      className="mt-2"
                    />
                  ) : (
                    <p className="mt-2 font-ui text-h3 font-bold">
                      {price.text}
                    </p>
                  )}
                  <p className="mt-3 max-w-narrow text-small text-ink-2">
                    {pricing.note}
                  </p>
                  <p className="mt-6 text-body">
                    {catalogWords.quote.noScript}
                  </p>
                  <div className="mt-2">
                    <TextLink href="/contact">
                      {catalogWords.contactRoute}
                    </TextLink>
                  </div>
                </div>
              </noscript>
              <div className="mt-6">
                {/* With booking on, the address carries the piece; until then the booking page says how to book. */}
                <Button href={bookHref ?? siteChrome.book.href} fullWidthOnMobile>
                  {bookingWords.bookATime}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </article>
  );
}
