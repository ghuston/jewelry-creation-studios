import { Container } from "@/components/hl/Container";
import { TextLink } from "@/components/hl/TextLink";
import { Text } from "@/components/ui/Text";
import { resolveHref } from "@/blocks/links";
import type { BlockProps } from "@/blocks/types";
import type { ContentOf } from "@/blocks/schema";
import type { statementDefinition } from "./definition";

export function StatementBlock({ content, variant, anchor, headingId }: BlockProps<ContentOf<typeof statementDefinition.fields>>) {
  const link = content.link ? <TextLink href={resolveHref(content.link.href)}>{content.link.label}</TextLink> : null;
  if (variant === "plain") {
    return (
      <section id={anchor} aria-labelledby={headingId} className="scroll-mt-24">
        <Container className="grid gap-x-16 gap-y-6 lg:grid-cols-[0.8fr_1.2fr]">
          <h2 id={headingId} className="text-h2">
            <Text>{content.heading}</Text>
          </h2>
          <div>
            <p className="max-w-line text-blurb text-ink-2">
              <Text>{content.text}</Text>
            </p>
            {link ? <div className="mt-5">{link}</div> : null}
          </div>
        </Container>
      </section>
    );
  }
  return (
    <section id={anchor} aria-labelledby={headingId} className="scroll-mt-24">
      <div className="mx-auto max-w-statement px-5.5 md:px-14">
        <h2 id={headingId} className="hl-eyebrow text-eyebrow text-green">
          <Text>{content.heading}</Text>
        </h2>
        <p className="hl-drop-cap mt-6.5 font-display text-statement text-ink">
          <Text>{content.text}</Text>
        </p>
        {link ? <div className="clear-both mt-7 md:mt-10">{link}</div> : null}
      </div>
    </section>
  );
}
