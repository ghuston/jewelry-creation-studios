// The launch gate's stock photo rule: the placeholder photos live in public/images/stock/, and no content file may use one
// on a site that launches. Pure function: text in, problems out (one per use).
const STOCK = /\/images\/stock\/[A-Za-z0-9_.-]+/g;

export function stockPhotoProblems(file, text) {
  return text.split("\n").flatMap((line, index) => [...line.matchAll(STOCK)].map((match) => `${file}:${index + 1}  stock photo ${match[0]}: replace it with Christian's own`));
}
