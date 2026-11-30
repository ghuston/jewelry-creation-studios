import { defineBlock } from "../../blocks/schema.ts";

export const questionsDefinition = defineBlock({
  type: "questions",
  title: "Questions beside a heading",
  description: "A heading at the left and questions at the right that open to show their answers, with a link under the heading if wanted.",
  source: "site",
  fields: {
    heading: { kind: "text", label: "Heading", max: 60 },
    link: { kind: "action", label: "Link under the heading", labelMax: 40, required: false },
    items: {
      kind: "list",
      label: "Questions",
      min: 1,
      max: 12,
      of: {
        kind: "object",
        label: "Question",
        fields: {
          question: { kind: "text", label: "Question", max: 140 },
          answer: { kind: "text", label: "Answer", max: 900 },
        },
      },
    },
  },
  variants: [{ name: "default", description: "Two columns on wide screens, one on phones. Works without JavaScript." }],
  placement: { position: "any", maxPerPage: 3, rhythm: "section" },
  motion: { entrance: "default" },
  example: {
    heading: "A heading for the questions",
    link: { label: "A link that says where it goes", href: "/contact" },
    items: [
      { question: "A question a visitor might ask?", answer: "A plain answer that describes itself." },
      { question: "Another question a visitor might ask?", answer: "A second plain answer." },
    ],
  },
});
