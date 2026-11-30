import { contactDefinitionFor } from "../forms/contact.ts";

/**
 * Contact form, thank-you page and 404 copy (the contact page itself is src/content/pages/contact.json). 
 * The form's own fields (labels, limits, options, error messages, the button) are in `src/content/forms/contact.json`; `noteForm` reads them
 * from there so a test or a page can still name them, and this module keeps only what is not a field: headings, placeholders that follow
 * the chosen need, the empty choice of a menu and the send errors. The Worker also reads this module's `thanks`.
 */
const fields = new Map(contactDefinitionFor("").fields.map((field) => [field.id, field]));
const labelOf = (id: string): string => fields.get(id)?.label ?? "";
const errorOf = (id: string): string => fields.get(id)?.error ?? "";

export const noteForm = {
  heading: "Send us a note",
  partnerHeading: "Send us a note",
  needLegend: labelOf("need"),
  name: { label: labelOf("name") },
  email: { label: labelOf("email") },
  business: { label: labelOf("business") },
  message: {
    label: labelOf("message"),
    placeholders: {
      website: "Tell us who is coming and what you would like to make.",
      workflow: "Describe the piece you are picturing, and tell us if you want to use a diamond you already own.",
      other: "Tell us what you would like to know.",
    },
  },
  tools: {
    label: labelOf("tools"),
    placeholders: {
      website: "",
      workflow: "",
      other: "",
    },
  },
  website: { label: labelOf("website") },
  source: { label: labelOf("source"), empty: "Choose one" },
  privacyNote: fields.get("message")?.help ?? "",
  submitLabel: contactDefinitionFor("").button,
  errors: {
    need: errorOf("need"),
    name: errorOf("name"),
    email: errorOf("email"),
    message: errorOf("message"),
  },
  sendErrors: {
    notVerified: "That didn't go through. Please try again.",
    rateLimited: "Too many tries in a row. Wait a minute and try again.",
    failed: "That did not send. Please email christian@choiceji.com or call (719) 322-4297.",
  },
};

export const thanks = {
  title: "Thanks for your note | Jewelry Creation Studios",
  description: "We have your note and will answer within one business day.",
  heading: "Thanks, we have your note.",
  /** With the first name the form saved in sessionStorage. */
  headingWithName: "Thanks, {firstName}. We have your note.",
  body: "We answer within one business day. A short confirmation is on its way to your inbox.",
  /** Replaces `body` when the automatic reply failed to send but the note reached the owner. */
  bodyAutoReplyFailed: "We have your note and will answer within one business day. The confirmation email did not send, so watch your inbox for our reply.",
  pickTimeLabel: "Book a workshop",
  after: { lead: "Not sure which piece to make?", label: "Browse the designs", href: "/designs" },
  meanwhile: {
    lead: "While you wait:",
    links: [
      { label: "See how the workshop works", href: "/workshop" },
      { label: "Meet Christian", href: "/about" },
    ],
  },
};

export const notFound = {
  title: "Page not found | Jewelry Creation Studios",
  heading: "Page not found",
  body: "We could not find that page. Head back to the home page, or book a workshop.",
  homeLabel: "Back to home",
  callLabel: "Book a workshop",
};
