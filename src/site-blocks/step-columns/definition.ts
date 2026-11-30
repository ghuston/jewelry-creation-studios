import { defineBlock } from "../../blocks/schema.ts";

export const stepColumnsDefinition = defineBlock({
  type: "step-columns",
  title: "Steps in columns",
  description: "Two to four numbered steps side by side on a quiet band, under a heading, with a short line beside it if wanted.",
  source: "site",
  fields: {
    eyebrow: { kind: "text", label: "Small line above the heading", max: 40, required: false },
    heading: { kind: "text", label: "Heading", max: 70 },
    aside: { kind: "text", label: "Line beside the heading", max: 120, required: false },
    steps: {
      kind: "list",
      label: "Steps",
      min: 2,
      max: 4,
      of: {
        kind: "object",
        label: "Step",
        fields: {
          lead: { kind: "text", label: "Opening words", max: 80 },
          body: { kind: "text", label: "Text", max: 280 },
        },
      },
    },
  },
  variants: [{ name: "default", description: "Gold numerals in two to four columns on the surface color; one column on phones." }],
  placement: { position: "any", maxPerPage: 1, rhythm: "band" },
  motion: { entrance: "none", reason: "A full-width band: rising into place would open a gap against the block above it." },
  example: {
    eyebrow: "A small line",
    heading: "A heading for the steps",
    aside: "A short line that answers the first worry.",
    steps: [
      { lead: "The first step.", body: "A sentence that describes the first step." },
      { lead: "The second step.", body: "A sentence that describes the second step." },
      { lead: "The third step.", body: "A sentence that describes the third step." },
      { lead: "The fourth step.", body: "A sentence that describes the fourth step." },
    ],
  },
});
