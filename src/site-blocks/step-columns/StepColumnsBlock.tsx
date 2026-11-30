import { Container } from "@/components/hl/Container";
import { Eyebrow } from "@/components/hl/Eyebrow";
import { Text } from "@/components/ui/Text";
import type { BlockProps } from "@/blocks/types";
import type { ContentOf } from "@/blocks/schema";
import type { stepColumnsDefinition } from "./definition";

const COLUMNS: Record<number, string> = { 2: "md:grid-cols-2", 3: "md:grid-cols-3", 4: "md:grid-cols-2 lg:grid-cols-4" };

export function StepColumnsBlock({ content, anchor, headingId }: BlockProps<ContentOf<typeof stepColumnsDefinition.fields>>) {
  return (
    <section id={anchor} aria-labelledby={headingId} className="scroll-mt-24 bg-silver-2">
      <Container className="py-20 md:py-32">
        <div className="mb-7.5 flex flex-wrap items-end justify-between gap-4.5 md:mb-14">
          <div>
            {content.eyebrow ? <Eyebrow className="mb-4">{content.eyebrow}</Eyebrow> : null}
            <h2 id={headingId} className="max-w-heading text-h2">
              <Text>{content.heading}</Text>
            </h2>
          </div>
          {content.aside ? (
            <p className="max-w-aside text-list text-ink-2">
              <Text>{content.aside}</Text>
            </p>
          ) : null}
        </div>
        <ol role="list" className={`grid gap-7 lg:gap-9 ${COLUMNS[content.steps.length] ?? ""}`}>
          {content.steps.map((step, index) => (
            <li key={index} className="border-t border-hairline pt-4.5 md:pt-6.5">
              <span aria-hidden="true" className="block font-display text-step text-gold-deep">
                {String(index + 1).padStart(2, "0")}
              </span>
              <p className="mt-4 text-item font-medium text-ink">
                <Text>{step.lead}</Text>
              </p>
              <p className="mt-2 text-list text-ink-2">
                <Text>{step.body}</Text>
              </p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
