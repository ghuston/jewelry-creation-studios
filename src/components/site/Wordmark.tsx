import Link from "next/link";
import { Text } from "@/components/ui/Text";
import { siteChrome } from "@/content/site-chrome";
import { getBusiness } from "@/lib/settings";

/** The business name in Newsreader with "by Choice Jewelers" small under it, linking home: centered in the header, left-aligned in the footer. */
export function Wordmark({ place }: { place: "header" | "footer" }) {
  const { name } = getBusiness();
  return (
    <Link
      href="/"
      className={`inline-flex min-h-11 flex-col justify-center gap-1.5 whitespace-nowrap ${place === "header" ? "items-center text-ink" : "items-start text-paper focus-visible:outline-white"}`}
    >
      <span className="font-display text-wordmark lg:text-wordmark-wide">
        <Text>{name}</Text>
      </span>
      <span className="font-ui text-byline font-medium opacity-80">{siteChrome.byline}</span>
      <span className="sr-only">{siteChrome.homeLabel}</span>
    </Link>
  );
}
