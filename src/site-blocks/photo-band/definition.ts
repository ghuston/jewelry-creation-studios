import { defineBlock } from "../../blocks/schema.ts";

export const photoBandDefinition = defineBlock({
  type: "photo-band",
  title: "Photo band",
  description: "A photo across the whole page with a few words and one link over a dark gradient.",
  source: "site",
  fields: {
    image: { kind: "image", shape: "16:9", label: "Photo", help: "Leave the left side quiet: the words sit there (at the bottom on phones)." },
    eyebrow: { kind: "text", label: "Small line above the heading", max: 40, required: false },
    heading: { kind: "text", label: "Heading", max: 60 },
    body: { kind: "text", label: "Text", max: 220 },
    link: { kind: "action", label: "Link", labelMax: 40 },
  },
  variants: [{ name: "default", description: "Words at the left over a gradient; at the bottom on phones." }],
  placement: { position: "any", maxPerPage: 1, rhythm: "band" },
  motion: { entrance: "none", reason: "A full-width band: rising into place would open a gap against the block above it." },
  example: {
    image: { src: "/images/stock/bands-band.webp", alt: "Stock photo: two gold bands beside sprigs of baby's breath" },
    eyebrow: "A small line",
    heading: "A heading over the photo",
    body: "A sentence or two that says what this is, kept short so it reads easily over a photo.",
    link: { label: "A link that says where it goes", href: "/contact" },
  },
});
