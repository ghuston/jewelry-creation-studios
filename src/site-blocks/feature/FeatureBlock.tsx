import Image from "next/image";
import { Eyebrow } from "@/components/hl/Eyebrow";
import { TextLink } from "@/components/hl/TextLink";
import { Text } from "@/components/ui/Text";
import { resolveHref } from "@/blocks/links";
import type { BlockProps } from "@/blocks/types";
import type { ContentOf } from "@/blocks/schema";
import { FOCUS } from "../focus";
import type { featureDefinition } from "./definition";

export function FeatureBlock({ content, variant, anchor, headingId }: BlockProps<ContentOf<typeof featureDefinition.fields>>) {
  const right = variant === "photo-right";
  return (
    <section id={anchor} aria-labelledby={headingId} className={`scroll-mt-24 grid items-center ${right ? "lg:grid-cols-[1fr_58%]" : "lg:grid-cols-[58%_1fr]"}`}>
      <div className={right ? "lg:order-2" : ""}>
        <div className="hl-feature-frame bg-ink">
          <Image
            src={content.image.src}
            alt={content.image.alt}
            width={1100}
            height={1100}
            sizes="(min-width: 1024px) 58vw, 100vw"
            className={`hl-feature-photo ${FOCUS[content.image.focus ?? "center"]}`}
          />
        </div>
        {content.number && content.eyebrow ? (
          <p aria-hidden="true" className={`mt-3.5 flex gap-3.5 px-5.5 font-label text-mono normal-case text-ink-2 ${right ? "lg:pl-6" : "lg:pl-14"}`}>
            <span className="text-green">{content.number}</span>
            <span>{content.eyebrow}</span>
          </p>
        ) : null}
      </div>
      <div className={`hl-feature-words mt-6.5 max-w-feature lg:mt-0 ${right ? "lg:justify-self-end" : ""}`} data-side={right ? "right" : "left"}>
        {content.eyebrow ? <Eyebrow className="mb-4">{content.eyebrow}</Eyebrow> : null}
        <h2 id={headingId} className="text-h2">
          <Text>{content.heading}</Text>
        </h2>
        <div className="mt-4 max-w-copy space-y-4 text-body text-ink-2 md:mt-5.5">
          {content.paragraphs.map((paragraph, index) => (
            <p key={index}>
              <Text>{paragraph}</Text>
            </p>
          ))}
        </div>
        {content.link ? (
          <div className="mt-4.5 md:mt-6.5">
            <TextLink href={resolveHref(content.link.href)}>{content.link.label}</TextLink>
          </div>
        ) : null}
      </div>
    </section>
  );
}
