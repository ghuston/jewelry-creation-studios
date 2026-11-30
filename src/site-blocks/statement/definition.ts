import { defineBlock } from "../../blocks/schema.ts";

export const statementDefinition = defineBlock({
  type: "statement",
  title: "Statement",
  description: "One large paragraph in the headline font under a small heading, with a link if wanted. Good for saying what the place is in a breath.",
  source: "site",
  fields: {
    heading: { kind: "text", label: "Small heading", max: 60 },
    text: { kind: "text", label: "Text", max: 420 },
    link: { kind: "action", label: "Link", labelMax: 50, required: false },
  },
  variants: [
    { name: "drop-cap", description: "The first letter is a large rust capital." },
    { name: "plain", description: "A full-size heading at the left and the text, a little smaller, at the right. One column on phones." },
  ],
  placement: { position: "any", maxPerPage: 2, rhythm: "grand" },
  motion: { entrance: "default" },
  example: {
    heading: "A small heading",
    text: "A sentence or two in large type that says what this place is, written so it can be read in one breath.",
    link: { label: "A link that says where it goes", href: "/contact" },
  },
});
