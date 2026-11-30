import { defineBlock } from "../../blocks/schema.ts";

export const featureDefinition = defineBlock({
  type: "feature",
  title: "Feature with a photo to the edge",
  description: "A large photo that runs to the edge of the page beside a heading, text and a link. The photo opens and drifts gently as the page scrolls.",
  source: "site",
  fields: {
    image: { kind: "image", shape: "1:1", label: "Photo", help: "Cropped close to square on wide screens, taller on phones." },
    number: { kind: "text", label: "Number under the photo", max: 2, required: false, help: "Like 01. Shown with the small line above the heading as the photo's caption." },
    eyebrow: { kind: "text", label: "Small line above the heading", max: 40, required: false },
    heading: { kind: "text", label: "Heading", max: 70 },
    paragraphs: { kind: "list", label: "Paragraphs", min: 1, max: 3, of: { kind: "text", label: "Paragraph", max: 400 } },
    link: { kind: "action", label: "Link", labelMax: 50, required: false },
  },
  variants: [
    { name: "photo-left", description: "The photo runs to the left edge on wide screens. On phones it is above the words." },
    { name: "photo-right", description: "The photo runs to the right edge on wide screens. On phones it is above the words." },
  ],
  placement: { position: "any", maxPerPage: 4, rhythm: "feature" },
  motion: { entrance: "none", reason: "The photo has its own scroll-driven opening and drift (hl-feature-*, off under reduced motion)." },
  example: {
    image: { src: "/images/stock/bench-square.webp", alt: "Stock photo: a jeweler's hands polishing a gold ring over a wooden bench" },
    number: "01",
    eyebrow: "A small line",
    heading: "A heading for this part of the story",
    paragraphs: ["A few sentences that say what the photo cannot, in plain words."],
    link: { label: "A link that says where it goes", href: "/contact" },
  },
});
