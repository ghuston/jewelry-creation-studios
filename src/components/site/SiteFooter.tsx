import { Container } from "@/components/hl/Container";
import { HlLink } from "@/components/hl/HlLink";
import { Text } from "@/components/ui/Text";
import { chrome } from "@/content/chrome";
import { siteChrome } from "@/content/site-chrome";
import { siteConfig } from "@/content/site";
import { contactLines, socialLinks } from "@/lib/chrome-view";
import { getMenu } from "@/lib/pages";
import { getBusiness } from "@/lib/settings";
import { Wordmark } from "./Wordmark";

const linkClass = "inline-flex min-h-11 items-center font-ui text-small text-paper [--hl-u-color:var(--hl-paper)] focus-visible:outline-white md:min-h-9";

type FooterLink = { label: string; href: string };

function LinkColumn({ links }: { links: readonly FooterLink[] }) {
  return (
    <ul>
      {links.map((link) => (
        <li key={link.href}>
          <HlLink href={link.href} className={linkClass}>
            <span className="hl-u">{link.label}</span>
          </HlLink>
        </li>
      ))}
    </ul>
  );
}

/** The black footer (docs/STYLE-GUIDE.md §7): the wordmark (home), the studio's address and phone, and every other page. */
export function SiteFooter() {
  const business = getBusiness();
  const { phone, email } = contactLines(business);
  const pages = getMenu("header");
  const half = Math.ceil(pages.length / 2) + 1;
  const reach: FooterLink[] = [
    ...(phone?.href ? [{ label: siteChrome.callLabel(phone.text), href: phone.href }] : []),
    ...(email?.href ? [{ label: email.text, href: email.href }] : []),
    ...socialLinks(business).map((social) => ({ label: social.label, href: social.url })),
    ...getMenu("legal"),
  ];
  return (
    <footer className="bg-dark pb-9 pt-14 text-paper md:pb-11 md:pt-22">
      <Container>
        <div className="grid gap-x-12 gap-y-8 md:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div>
            <Wordmark place="footer" />
            <address className="mt-5 text-small leading-7 text-mist not-italic">
              {business.address.map((line) => (
                <span key={line} className="block">
                  <Text>{line}</Text>
                </span>
              ))}
              <span className="block">{siteChrome.hoursLine}</span>
            </address>
            <p className="mt-3">
              <HlLink href={siteChrome.parent.href} className={linkClass}>
                <span className="underline underline-offset-4">{siteChrome.parent.label}</span>
              </HlLink>
            </p>
          </div>
          <nav aria-label={chrome.footerNavLabel} className="grid gap-y-8 sm:grid-cols-2 sm:gap-x-12 lg:col-span-3 lg:grid-cols-3">
            <LinkColumn links={pages.slice(0, half)} />
            <LinkColumn links={[...pages.slice(half), ...getMenu("footer")]} />
            <LinkColumn links={reach} />
          </nav>
        </div>
        <p className="mt-10 border-t border-paper/15 pt-5 text-tag leading-normal text-mist md:mt-16">
          &copy; {siteConfig.copyrightYear} <Text>{business.name}</Text>
        </p>
      </Container>
    </footer>
  );
}
