import Image from "next/image";
import Link from "next/link";
import { siteChrome } from "@/content/site-chrome";
import { getBusiness } from "@/lib/settings";

// The logo files in public/brand (never redrawn): the mark alone, and the mark with the name and "by Choice Jewelers".
const MARK = { src: "/brand/jcs-mark-color-light.svg", width: 370, height: 280 } as const;
const MARK_ON_DARK = { src: "/brand/jcs-mark-color-dark.svg", width: 370, height: 280 } as const;
const LOCKUP = { src: "/brand/jcs-horizontal-color-light.svg", width: 7920, height: 1298 } as const;
const LOCKUP_ON_DARK = { src: "/brand/jcs-horizontal-color-dark.svg", width: 7920, height: 1298 } as const;

/** The logo linking home: the mark alone on a phone and the full lockup from md up, centered in the header and left-aligned in the footer. The images are decorative; the link's own text names the business and says "home". */
export function Wordmark({ place }: { place: "header" | "footer" }) {
  const { name } = getBusiness();
  const dark = place === "footer";
  const mark = dark ? MARK_ON_DARK : MARK;
  const lockup = dark ? LOCKUP_ON_DARK : LOCKUP;
  return (
    <Link
      href="/"
      className={`inline-flex min-h-11 items-center ${dark ? "text-paper focus-visible:outline-white" : "text-ink"}`}
    >
      <Image
        src={mark.src}
        alt=""
        width={mark.width}
        height={mark.height}
        unoptimized
        loading="eager"
        className={`w-auto md:hidden ${dark ? "hidden" : "h-10"}`}
      />
      <Image
        src={lockup.src}
        alt=""
        width={lockup.width}
        height={lockup.height}
        unoptimized
        loading="eager"
        className={`w-auto ${dark ? "h-9 md:h-10" : "hidden h-11 md:block lg:h-14"}`}
      />
      <span className="sr-only">
        {name} {siteChrome.byline}, {siteChrome.homeLabel}
      </span>
    </Link>
  );
}
