import { defineBlock } from "../../blocks/schema.ts";

export const imageTilesDefinition = defineBlock({
  type: "image-tiles",
  title: "Image tiles",
  description: "Three or four tall photos, each with a title, a line and a link that says where it goes, under a centered heading.",
  source: "site",
  fields: {
    eyebrow: { kind: "text", label: "Small line above the heading", max: 40, required: false },
    heading: { kind: "text", label: "Heading", max: 60 },
    tiles: {
      kind: "list",
      label: "Tiles",
      min: 3,
      max: 4,
      of: {
        kind: "object",
        label: "Tile",
        fields: {
          image: { kind: "image", shape: "4:5", label: "Photo" },
          title: { kind: "text", label: "Title", max: 40 },
          body: { kind: "text", label: "Text", max: 140 },
          link: { kind: "action", label: "Link", labelMax: 40 },
        },
      },
    },
  },
  variants: [{ name: "default", description: "Side by side on wide screens; a strip that scrolls sideways on phones." }],
  placement: { position: "any", maxPerPage: 1, rhythm: "grand" },
  motion: { entrance: "default" },
  example: {
    eyebrow: "A small line",
    heading: "A short heading",
    tiles: [
      { image: { src: "/images/stock/bench-tile.webp", alt: "Stock photo: a jeweler's hands polishing a gold ring" }, title: "One way", body: "A sentence about the first way.", link: { label: "Where this goes", href: "/contact" } },
      { image: { src: "/images/stock/bands-tile.webp", alt: "Stock photo: two gold bands side by side" }, title: "Another way", body: "A sentence about the second way.", link: { label: "Where this one goes", href: "/contact" } },
      { image: { src: "/images/stock/torch-tile.webp", alt: "Stock photo: a torch flame heating a ring" }, title: "A third way", body: "A sentence about the third way.", link: { label: "And where this goes", href: "/contact" } },
    ],
  },
});
