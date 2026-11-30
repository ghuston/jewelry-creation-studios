import type { ImageFocus } from "@/blocks/schema";

/** Where a cropped photo keeps its focus, written out so Tailwind sees every class. */
export const FOCUS: Record<ImageFocus, string> = {
  center: "object-center",
  top: "object-top",
  bottom: "object-bottom",
  left: "object-left",
  right: "object-right",
};
