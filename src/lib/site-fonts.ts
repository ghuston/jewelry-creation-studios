import { DM_Mono } from "next/font/google";

/**
 * This site's small labels (docs/STYLE-GUIDE.md §3): DM Mono 400, beside the three roles in fonts.ts (which is generated
 * from brand.json). Self-hosted at build time by next/font like the others; not preloaded, because no label is the first
 * thing a visitor reads.
 */
export const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: "400",
  variable: "--hl-mono",
  display: "swap",
  preload: false,
});
