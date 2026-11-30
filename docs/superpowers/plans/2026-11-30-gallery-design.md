# Plan: the Gallery design (Final 1)

Spec: the design-run message (its "Decisions already made", the home page words and the two later changes) and
`incoming/design/` (DESIGN-REFERENCE.md, mockups). One branch `feat/gallery-design`, one PR, inline, commit per task after
`npm run check:fast`. Facts come from the message, the page files, VOICE-GUIDE and settings, never from the mockup's deck.
Limits: no edit under `src/blocks/library`; edits to other shared template files stay small and are listed in the PR.

## 1. Tokens, type, shape
- `brand.json`: page #ffffff, surface #f6f5f2, text #111111, muted #5a5e63, gold text #7e6128 (`green`), gold #b8954a
  (`greenEdge`), panel #edebe6 (`tint`, `mint`), rust #9a3b1e, line #e2e0db. `npm run sync:config`.
- `src/brand/fonts.ts`: `weight` per curated font; display `newsreader` (opsz, 300), accent `newsreader-light` (italic, opsz,
  300); a local display family gets its own name. `fetch-font-files.mjs`, `fetch-certificate-fonts.mjs`, tests.
- DM Mono 400 for small labels through `src/lib/site-fonts.ts`; kept only if Lighthouse passes.
- `hl.css` and `globals.css`: type steps, radii 0, hairline panels instead of shadows, glows off, headings in Newsreader 300
  by redefining `--font-ui` and the weight tokens on headings, uppercase button and eyebrow steps, page 1280, gutters 56/22.

## 2. Header and footer
- `src/components/site/`: SiteHeader, SiteMenu (client), SiteFooter, Wordmark; words in `src/content/site-chrome.ts`.
  `SiteChrome.tsx` imports them. Panel: aria-expanded, aria-controls, `inert` when closed, Escape returns focus, closes on
  navigation, on focus leaving and on a click outside.
- Footer: ten pages, address and phone from business.json, the Choice Jewelers link.

## 3. This site's blocks (rule 16 gate)
- `slideshow-hero`, `facts-row`, `statement`, `feature`, `step-columns`, `image-tiles`, `photo-band`, `closing-photo`,
  `questions` (two columns, with a link: the gap the library faq has). Each: definition, component, example, showcase.
- `rhythm` gains `band`, `feature`, `grand` (the renderer owns the space; a band owns only its inside).
- Rating: `src/content/google-rating.json` (rating, reviews, business); never in structured data.
- Motion in `hl.css`: `hl-signature-slideshow` (18 s token) and the feature's view-timeline reveal and drift inside
  `@supports`; off under reduced motion. Pause button; photos 2 and 3 load after `load`.
- Photos: cropped webp under `public/images/stock/`; the launch gate fails while any file uses that folder (test first).

## 4. Pages
- Home: the message's words in order. Inner pages keep their words; steps, features, questions and the closing use the new
  blocks; `/designs` gets its "Ask about a custom design" link, `/questions` shows both sections as questions.
- Check: a word-for-word diff of the inner pages' strings before and after.

## 5. Catalog, quote, booking and gift blocks
- CSS only where possible: numbered steps by counters, square chips and fields, sticky photo, price line under an ink rule.
  `CatalogItemView`: "Book this design" to the booking page. Booking, payments and sales stay off.
- Check: `/blocks` and `/blocks/catalog/<slug>` screenshots at both widths; booking fixture build.

## 6. "How many people are coming?"
- `forms/booking.json`: required dropdown, 1 to 6. The visitor email shows the answers of choice questions only (never free
  text); the Sheet row and owner email already carry every answer. Tests first in `worker/booking.test.ts`.

## 7. Finish
- `docs/STYLE-GUIDE.md` filled in. `check`, `test:a11y`, `test:lighthouse`. review-code, review-a11y, review-security once,
  then the design critique from screenshots. Fix. SEO rows B1 to B10. STATUS.md. PR.

## Review Focus
- Contrast of words over all three hero photos, the band and the closing photo, at both widths, sampled from pixels.
- Menu panel by keyboard, at 320 px and at 400% zoom; hero words at 200% text size and on short screens.
- The slideshow with JavaScript off, reduced motion on, and when photo 2 or 3 fails to load.
- Booking answers: a free-text answer never reaches the visitor email.
- The editor's content rules: page data carries no styling; every new field has a limit.
