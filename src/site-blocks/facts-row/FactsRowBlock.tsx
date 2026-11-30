import { Container } from "@/components/hl/Container";
import { Text } from "@/components/ui/Text";
import rating from "@/content/google-rating.json";
import { siteBlockWords } from "@/content/site-blocks";
import { ratingView } from "@/lib/google-rating";
import type { BlockProps } from "@/blocks/types";
import type { ContentOf } from "@/blocks/schema";
import type { factsRowDefinition } from "./definition";
import { Stars } from "./Stars";

const itemClass = "border-t border-hairline py-4.5 lg:border-l lg:border-t-0 lg:px-7 lg:py-6.5";
const valueClass = "font-display text-fact text-ink";
const labelClass = "mt-1.5 text-small text-ink-2";

export function FactsRowBlock({ content, anchor, headingId }: BlockProps<ContentOf<typeof factsRowDefinition.fields>>) {
  const google = content.rating ? ratingView(rating) : null;
  const total = content.facts.length + (google ? 1 : 0);
  return (
    <section id={anchor} aria-label={siteBlockWords.factsLabel} className="scroll-mt-24 border-b border-hairline bg-silver-2">
      <Container className="py-1.5 lg:py-2.5">
        <ul role="list" className={`grid grid-cols-2 gap-x-4 lg:gap-x-0 ${total > 4 ? "lg:grid-cols-5" : total === 4 ? "lg:grid-cols-4" : total === 3 ? "lg:grid-cols-3" : ""}`}>
          {google ? (
            <li className={itemClass}>
              <p className={`${valueClass} flex flex-wrap items-center gap-x-2`}>
                <Stars share={google.share} id={`${headingId}-stars`} />
                <span>{google.value}</span>
              </p>
              <p className={labelClass}>{google.label}</p>
            </li>
          ) : null}
          {content.facts.map((fact, index) => (
            <li key={index} className={itemClass}>
              <p className={valueClass}>
                <Text>{fact.value}</Text>
              </p>
              <p className={labelClass}>
                <Text>{fact.label}</Text>
              </p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
