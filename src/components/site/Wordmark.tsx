import Link from "next/link";
import { Text } from "@/components/ui/Text";
import { chrome } from "@/content/chrome";
import { siteChrome } from "@/content/site-chrome";
import { getBusiness } from "@/lib/settings";

const SIZES = {
  header: "text-wordmark lg:text-wordmark-wide",
  footer: "text-wordmark lg:text-wordmark-wide",
} as const;

/** The business name in Newsreader with "by Choice Jewelers" small under it, linking home: centered in the header, left-aligned in the footer. */
export function Wordmark({ place }: { place: keyof typeof SIZES }) {
  const { name } = getBusiness();
  return (
    <Link
      href="/"
      aria-label={chrome.logoHomeLabel(`${name} ${siteChrome.byline}`)}
      className={`inline-flex min-h-11 flex-col justify-center gap-1.5 whitespace-nowrap ${place === "header" ? "items-center text-ink" : "items-start text-paper focus-visible:outline-white"}`}
    >
      <span className={`font-display ${SIZES[place]}`}>
        <Text>{name}</Text>
      </span>
      <span className="font-ui text-byline font-medium opacity-80">{siteChrome.byline}</span>
    </Link>
  );
}
