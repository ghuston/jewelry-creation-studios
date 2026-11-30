import { siteConfig as base } from "../../site.config";
import { providers } from "./providers";

export const siteConfig = {
  name: base.business.name,
  founder: base.owner.name,
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? base.domain.url).replace(/\/+$/, ""),
  /** The one-line positioning. Feeds the JSON-LD description. */
  oneLiner: base.business.oneLiner,
  copyrightYear: base.business.copyrightYear,
  tagline: base.business.tagline,
  footerBrandLine: `${base.business.name} is part of Choice Jewelers`,
  /** Provider-dependent values, set in `site.config.ts` and re-exported by `providers.ts`. */
  email: providers.email,
  schedulerUrl: providers.schedulerUrl,
  turnstileSiteKey: providers.turnstileSiteKey,
} as const;

export const SCHEDULER_FALLBACK_HREF = "/contact#book";

/** The site's own address from site.config.ts, so a booking link that points back at this site can be an internal link. */
export const OWN_ORIGIN = base.domain.url.replace(/\/+$/, "");
