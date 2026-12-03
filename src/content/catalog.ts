/**
 * The catalog's interface words: the price wording, the filter bar, the empty state, the quote builder and the lines of
 * the price email. Plain defaults in the owner's first-person voice, like src/content/blog.ts. Piece names, prices and
 * filter labels live in the content files. A client wanting other wording edits this module. The email lines carry no
 * greeting and no visitor input: the Worker fills in the piece, choices and price from its own figures.
 */
export const catalogWords = {
  to: "to",
  /** The facts row on a piece's page: the materials range, before the workshop fee and tax. */
  rangeFact: "Price range (before workshop fee and tax)",
  /** The itemized price: the same four rows on the page, in the summary above the quote form and without JavaScript. */
  price: {
    heading: "Your price",
    materials: (labels: string[]) => `Materials (${labels.join(", ")})`,
    fee: "Workshop fee (per ring)",
    tax: (rate: number) => `Sales tax (${rate}%, materials only)`,
    total: "Total",
  },
  onRequest: "Price on request",
  /** The line above the grid. `fee` is the one workshop fee every piece shares, already formatted ("$249"). */
  materialsNote: (fee: string) => `Prices shown are for materials. The workshop fee (${fee} a ring) and sales tax are added at checkout.`,
  /** The budget filter's name and its values ("Materials under $500"; the figure is formatted in the site's currency). */
  budget: { name: "Budget", under: (amount: string) => `Materials under ${amount}` },
  sort: {
    label: "Sort by",
    featured: "Featured",
    "price-low": "Price: low to high",
    "price-high": "Price: high to low",
    carats: "Carat weight: most first",
  },
  /** A card's price when none of its metals or stones is among the visitor's choices. */
  notOffered: "Not in your choices",
  filter: "Filter",
  filters: "Filters",
  clearAll: "Clear all",
  clearFilters: "Clear filters",
  undo: "Undo the last filter",
  showMore: (n: number) => `Show ${n} more`,
  /** "12 of 61 pieces". */
  count: (shown: number, total: number, plural: string) => (shown === total ? `${total} ${plural}` : `${shown} of ${total} ${plural}`),
  /** "Show 12 pieces", on the phone's filter panel. */
  showResults: (n: number, singular: string, plural: string) => `Show ${n} ${n === 1 ? singular : plural}`,
  emptyHeading: (plural: string) => `No ${plural} match these filters`,
  emptyBody: "Try fewer filters, or tell us what you have in mind.",
  removeFilter: (label: string) => `Remove filter: ${label}`,
  noScript: "The filters need JavaScript. Every piece is listed below.",
  askRoute: (singular: string) => `Ask about a custom ${singular}`,
  askRouteBody: "Don't see what you have in mind? Tell us about it and we'll reply with what's possible and what it would cost.",
  contactRoute: "Contact us",
  backToCatalog: (plural: string) => `All ${plural}`,
  backToFiltered: "Back to your filtered view",
  draftTag: "Draft: not on your live site",
  closeMenu: "Close",
  photos: "Photos",
  photo: (n: number, of: number, alt: string) => `Photo ${n} of ${of}: ${alt}`,
  /** The link to a full photo for a visitor without JavaScript. */
  photoLink: (n: number, of: number) => `Photo ${n} of ${of}`,
  /** The button laid over a photo on a piece's page: "Open photo 2 of 4 larger: <alt>". */
  openLarge: (n: number, of: number, alt: string) => `Open photo ${n} of ${of} larger: ${alt}`,
  /** The name of the closer-look window. */
  largeView: (name: string) => `Photos of ${name}`,
  previousPhoto: "Previous photo",
  nextPhoto: "Next photo",
  closeLarge: "Close",
  /** Said as the photo changes in the closer look: "Photo 2 of 4". */
  photoCount: (n: number, of: number) => `Photo ${n} of ${of}`,
  /** Said after a filter value's number: "12 (12 pieces)". */
  facetCount: (n: number, singular: string, plural: string) => ` (${n} ${n === 1 ? singular : plural})`,
  quote: {
    askLink: "Questions about this design? Ask Christian",
    yourSelection: "Your selection",
    choosePiece: (singular: string) => `${singular.charAt(0).toUpperCase()}${singular.slice(1)}`,
    /** The select's first option, the prompt. */
    choosePrompt: (singular: string) => `Choose a ${singular}`,
    pickToSee: (singular: string) => `Choose a ${singular} to see its price.`,
    peopleHint: (min: number, max: number) => `${min} to ${max}`,
    /** The stepper buttons, named with the field's label in lowercase. */
    decrease: (label: string) => `Fewer ${label}`,
    increase: (label: string) => `More ${label}`,
    noScript: "To ask about a design, write to us from the contact page.",
    summaryPiece: "Piece",
    formHeading: "Ask Christian about this design",
    changeSelection: "Change my selection",
  },
  email: {
    intro: "Thanks for your question. Christian will reply soon. Here is the design you asked about.",
    piece: "Piece:",
    /** The line for a piece with no materials amounts: its base price, before materials, the workshop fee and tax are itemized. */
    price: "Price:",
    link: "Link:",
  },
} as const;
