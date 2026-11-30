/** Words this site's own blocks (src/site-blocks) show or announce that no page file holds. */
export const siteBlockWords = {
  factsLabel: "The workshop at a glance",
  googleRating: (business: string, reviews: number) => `on Google: ${business}, ${reviews} ${reviews === 1 ? "review" : "reviews"}`,
  pausePhotos: "Pause the photos",
  playPhotos: "Play the photos",
} as const;
