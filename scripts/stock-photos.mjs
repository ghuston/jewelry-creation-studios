// The launch gate's stock photo rule: the placeholder photos live in public/images/stock/, and no content file may use one
// on a site that launches, unless the owner approved that photo for launch in docs/stock-photos-approved.json (a recorded
// decision, with its date). Pure function: text in, problems out (one per use).
const STOCK = /\/images\/stock\/[A-Za-z0-9_.-]+/g;

export const APPROVED_PATH = "docs/stock-photos-approved.json";

/** `approved` is the list of stock photo paths the owner approved for launch ("/images/stock/bench-square.webp"). */
export function stockPhotoProblems(file, text, approved = []) {
  const ok = new Set(approved);
  return text
    .split("\n")
    .flatMap((line, index) => [...line.matchAll(STOCK)].filter((match) => !ok.has(match[0])).map((match) => `${file}:${index + 1}  stock photo ${match[0]}: replace it with Christian's own`));
}
