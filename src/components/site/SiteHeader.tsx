import { Container } from "@/components/hl/Container";
import { HlLink } from "@/components/hl/HlLink";
import { siteChrome } from "@/content/site-chrome";
import { getMenu } from "@/lib/pages";
import { CartCount } from "./CartCount";
import { SiteMenu } from "./SiteMenu";
import { Wordmark } from "./Wordmark";

/** The header on every page (docs/STYLE-GUIDE.md §7): Menu at left, the wordmark centered, the designs link and the booking button at right. */
export function SiteHeader() {
  const items = [...getMenu("header"), ...getMenu("footer")];
  return (
    <header className="hl-header sticky top-0 z-40">
      <Container className="grid h-(--hl-header) grid-cols-[2.75rem_1fr_auto] items-center gap-1.5 md:grid-cols-[1fr_auto_1fr] md:gap-4">
        <SiteMenu items={items} />
        <div className="justify-self-center">
          <Wordmark place="header" />
        </div>
        <div className="flex items-center gap-3.5 justify-self-end md:gap-6.5">
          <HlLink href={siteChrome.prices.href} className="hidden min-h-11 items-center font-ui text-nav font-medium text-ink lg:inline-flex">
            <span className="hl-u">{siteChrome.prices.label}</span>
          </HlLink>
          <CartCount />
          <HlLink
            href={siteChrome.book.href}
            className="inline-flex min-h-11 items-center bg-ink px-3 font-ui text-bar-small font-medium text-silver [--hl-u-color:var(--hl-silver)] md:px-5.5 md:text-bar"
          >
            <span className="hl-u whitespace-nowrap">
              {siteChrome.book.label}
              <span className="sr-only md:not-sr-only">{siteChrome.book.rest}</span>
            </span>
          </HlLink>
        </div>
      </Container>
    </header>
  );
}
