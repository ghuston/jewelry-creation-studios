import { OWN_ORIGIN, SCHEDULER_FALLBACK_HREF, siteConfig } from "@/content/site";

/** Every "book a call" CTA resolves its target here, so one setting in `site.ts` switches them all. */
export function bookCallHref(): string {
  const url = siteConfig.schedulerUrl;
  if (!url) return SCHEDULER_FALLBACK_HREF;
  // A booking link that points at this site's own page is an internal link: same tab, and it works on a preview too.
  return url.startsWith(`${OWN_ORIGIN}/`) ? url.slice(OWN_ORIGIN.length) : url;
}
