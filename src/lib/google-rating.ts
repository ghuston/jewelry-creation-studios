import { siteBlockWords } from "../content/site-blocks.ts";

/** The Google rating shown in the facts row (src/content/google-rating.json, the one place to update it). Never structured data. */
export type GoogleRating = { rating: number; reviews: number; business: string };

/** The words of the row and how much of the stars is filled (0 to 1). The reviews are the named business's, and the row says so. */
export function ratingView({ rating, reviews, business }: GoogleRating): { value: string; label: string; share: number } {
  return {
    value: rating.toFixed(1),
    label: siteBlockWords.googleRating(business, reviews),
    share: Math.round(rating * 20) / 100,
  };
}
