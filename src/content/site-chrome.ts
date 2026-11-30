/**
 * The words of this site's own header and footer (src/components/site). Page links come from the page files' menu entries,
 * and the business name, address, phone and email from business.json.
 */
export const siteChrome = {
  byline: "by Choice Jewelers",
  /** Read out after the name on the wordmark, which links home. */
  homeLabel: "home",
  menuPanelLabel: "Main",
  /** The two standing links at the right of the header. On a phone the button shows only its first word; the rest is read out. */
  prices: { label: "Designs and prices", href: "/designs" },
  book: { label: "Book", rest: " a workshop", href: "/book" },
  hoursLine: "Monday to Saturday, by booking",
  parent: { label: "Jewelry Creation Studios is part of Choice Jewelers", href: "https://www.choice-jewelers.com" },
  callLabel: (phone: string) => `Call ${phone}`,
} as const;
