/** The words of the cart: the button on a design's page, the count in the header and the /cart page. */
export const cartWords = {
  path: "/cart",
  title: "Your cart",
  description: "The rings you have chosen, with their prices.",
  addToCart: "Add to cart",
  added: "Added to your cart.",
  viewCart: (count: number) => `View your cart (${count})`,
  full: (max: number) => `Your cart holds ${max} rings.`,
  /** Shown when the browser will not save the cart (private mode, blocked storage). */
  notSaved: "This browser would not save your cart.",
  header: {
    label: "Cart",
    count: (count: number) => `(${count})`,
    /** The link's accessible name, which starts with its visible word. */
    name: (count: number) => `Cart, ${count} ${count === 1 ? "ring" : "rings"}`,
  },
  empty: "Your cart is empty.",
  choose: { label: "Choose a design", href: "/designs" },
  loading: "Loading your cart.",
  loadError: "We could not load your cart. Please reload the page.",
  retry: "Try again",
  ringSize: "Ring size",
  remove: "Remove",
  removeName: (name: string) => `Remove ${name}`,
  unavailable: "This design is no longer available.",
  removeUnavailable: "Remove the designs that are no longer available before you book.",
  /** The heading of a ring whose design could not be looked up. */
  unnamed: "A design in your cart",
  /** Tells apart the buttons of several rings that all show the fallback name. */
  positioned: (name: string, n: number, of: number) => `${name} (${n} of ${of})`,
  /** Said politely after a removal: the name, and the new total when it is known. */
  removed: (name: string) => `Removed ${name} from your cart.`,
  removedTotal: (name: string, total: string) => `Removed ${name} from your cart. Your total is now ${total}.`,
  removedLast: (name: string) => `Removed ${name} from your cart. Your cart is empty.`,
  totalsHeading: "Your total",
  totals: { materials: "Materials", fees: "Workshop fees", tax: "Sales tax", total: "Total" },
  termsHeading: "Booking terms",
  book: { label: "Book your sessions", href: "/book" },
} as const;
