import { Container } from "@/components/hl/Container";
import { TextLink } from "@/components/hl/TextLink";
import { Text } from "@/components/ui/Text";
import { resolveHref } from "@/blocks/links";
import type { BlockProps } from "@/blocks/types";
import type { ContentOf } from "@/blocks/schema";
import type { questionsDefinition } from "./definition";

/** Native details, so it works by keyboard and without JavaScript. The plus turns to a minus at once. */
export function QuestionsBlock({ content, anchor, headingId }: BlockProps<ContentOf<typeof questionsDefinition.fields>>) {
  return (
    <section id={anchor} aria-labelledby={headingId} className="scroll-mt-24">
      <Container className="grid gap-x-16 gap-y-7 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <h2 id={headingId} className="text-h2">
            <Text>{content.heading}</Text>
          </h2>
          {content.link ? (
            <div className="mt-5">
              <TextLink href={resolveHref(content.link.href)}>{content.link.label}</TextLink>
            </div>
          ) : null}
        </div>
        <div className="border-b border-hairline">
          {content.items.map((item) => (
            <details key={item.question} className="group border-t border-hairline">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-5 text-question font-semibold text-ink [&::-webkit-details-marker]:hidden">
                <span>
                  <Text>{item.question}</Text>
                </span>
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4.5 shrink-0 text-rust" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M5 12h14" />
                  <path d="M12 5v14" className="group-open:hidden" />
                </svg>
              </summary>
              <p className="max-w-answer pb-5.5 text-body text-ink-2">
                <Text>{item.answer}</Text>
              </p>
            </details>
          ))}
        </div>
      </Container>
    </section>
  );
}
