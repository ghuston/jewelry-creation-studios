import { ArrowLabel } from "./Arrow";
import { HlLink } from "./HlLink";

type ButtonProps = {
  href: string;
  /** The label as written in the copy, with its trailing arrow character when it has one. */
  children: string;
  fullWidthOnMobile?: boolean;
  /** White on a photo or a dark band, black everywhere else. */
  tone?: "ink" | "paper";
  className?: string;
};

const TONES = {
  ink: "bg-ink text-silver [--hl-u-color:var(--hl-silver)]",
  paper: "bg-white text-ink [--hl-u-color:var(--hl-ink)] focus-visible:outline-white",
} as const;

/** Primary button (§7.10): solid, square, uppercase, 54px tall. Hover and focus draw an underline; no color change. */
export function Button({ href, children, fullWidthOnMobile = false, tone = "ink", className = "" }: ButtonProps) {
  const width = fullWidthOnMobile ? "w-full md:w-auto" : "";
  return (
    <HlLink
      href={href}
      className={`inline-flex min-h-13.5 items-center justify-center rounded-btn px-7.5 py-3 text-center font-ui text-btn font-semibold ${TONES[tone]} ${width} ${className}`}
    >
      <ArrowLabel>{children}</ArrowLabel>
    </HlLink>
  );
}
