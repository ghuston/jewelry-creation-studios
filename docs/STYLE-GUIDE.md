# Jewelry Creation Studios: Design System (style guide)

> Version: Gallery (Final 1), approved by Grant 2026-11-30. The `human-touch-design` skill, the `scan-src` hook and the
> code comments read this file by section number, so keep the headings and numbers. The approved mockups are in
> `incoming/design/` (not in git). Where this file and the mockups differ, the reason is in the design PR.

## 1. Direction
A gallery: white walls, black type, large photographs, one quiet gold. Newsreader at its lightest weight carries the
voice. It is not a craft-class site: no cards with shadows, no rounded corners, no color blocks.

## 2. Color
Brand tokens (`src/content/brand.json`, generated into `src/app/palette.css`; the names are the template's):

| Token | Value | Use |
|---|---|---|
| `silver`, `white` | #FFFFFF | Page and panels |
| `silver-2` | #F6F5F2 | Surface: facts row, steps band, form fields |
| `tint`, `mint`, `glow` | #EDEBE6 | Quiet fills, selected text, text on photos |
| `ink` | #111111 | Headings, body, buttons |
| `ink-2` | #5A5E63 | Secondary text, field borders |
| `green` | #7E6128 | Gold text: eyebrows |
| `green-edge` (`gold`) | #B8954A | Gold for large text on dark, stars. Never small text, never text on white |
| `green-deep` | #5C4517 | Unused by this design; the brand color's deep companion |
| `rust` | #9A3B1E | Drop cap, focus ring, errors, the plus on questions, step numbers in the flows |
| `line` | #E2E0DB | Hairlines |

Fixed values in `src/app/hl.css`: `dark` #0B0B0B, `paper` #F4F3F0, `mist` #B4B7BB (closing band and footer), the veil
#0E0B09 and `gold-deep` (the numerals: the gold deepened to 3:1 on the surface).
Contrast pairs: every foreground and background pair the design uses is listed in src/brand/contrast-pairs.ts; a brand change must pass all of them.
Text over photos is judged on the brightest photo it can sit on: 4.5:1, or 3:1 from 24px. The veils in `hl.css` hold that.

## 3. Typography
Newsreader 300 (headings) and Newsreader 300 italic (the second voice, `font-voice`), Inter 400, 500 and 600 (everything
else), DM Mono 400 (small labels, `font-label`, `src/lib/site-fonts.ts`). All through next/font.
Fonts come from the curated list in src/brand/fonts.ts; the chosen fonts are in src/content/brand.json. A heading element
draws in Newsreader 300 whatever `font-ui` or weight class it carries: the base layer (`globals.css`) redefines those
tokens on h1 to h4. `font-display` is Newsreader on anything else.

| Step | Size | Use |
|---|---|---|
| `text-hero` | 52 to 112 (42 to 52 on phones), line 0.98 | Home headline |
| `text-page-title` | 44 to 76, line 1 | Inner page headline |
| `text-closing` | 44 to 80 | Closing band |
| `text-h2` | 38 to 56, line 1.04 | Section headings |
| `text-statement` | 30 to 46, line 1.3 | The statement |
| `text-subhead`, `text-card-title`, `text-h3` | 26 to 40 | Tile titles, panel headings, the estimate |
| `text-item` | 18 to 19, Inter 500 | Step and idea titles |
| `text-body` | 16 to 17, line 1.75 | Body |
| `text-list`, `text-small` | 15, 14 | Supporting text |
| `text-eyebrow` | 11, uppercase, 0.28em | Eyebrows |
| `text-btn` | 14, uppercase, 0.12em | Buttons |
| `text-mono` | 11 to 12, uppercase, 0.06em | Hero line, photo captions |

## 4. Space, shape, depth, grid
Page 1280px wide with 56px side padding (22px on phones). Radius 0 everywhere. No shadows: a panel is a 1px hairline.
The renderer owns the space between blocks (`src/blocks/rhythm.ts`): `section`, `compact`, `hero`, and this design's
`feature`, `grand` and `band` (a full-width band, which owns only its inside).

## 5. Layout: the Home first screen
At 1440 × 900: header 88px, then the hero fills the rest (812px). Words start at x 136 and end 56px above the fold: kicker,
three-line headline (112px), a hairline, then the class line at left and the button and link at right.
At 390 × 844: header 68px, hero 776px. Headline 52px, class line, full-width button, link, all above the fold.
The hero is never taller than 940px (800px on phones) or shorter than its words need.

## 6. Signature elements
The wordmark ("Jewelry Creation Studios" in Newsreader, "by Choice Jewelers" small under it). Gold italic for the last two
words of the headline and the kicker. The rust drop cap, once, on Home. Photos that run to the page edge.

## 7. Components
- Header (`src/components/site/SiteHeader.tsx`): Menu at left, wordmark centered, "Designs and prices" and "Book a workshop" at
  right (the link from 1024px, the button's full label from 768px). Sticky.
- Menu panel (`SiteMenu.tsx`): eight pages, two columns. A disclosure: `inert` when closed, Escape closes and returns
  focus, closes when focus leaves, on a press outside and on navigation.
- Footer (`SiteFooter.tsx`): black, wordmark, address, hours line, every page, the Choice Jewelers link.
- Buttons: solid ink, white on photos. 54px, square, uppercase. One per section. Second actions are underlined text links.
- This site's blocks (`src/site-blocks/`): slideshow-hero, facts-row, statement, feature, step-columns, image-tiles, photo-band,
  questions, closing-photo. `docs/BLOCKS.md` lists their fields.
- The catalog, quote, booking and gift certificate blocks are the template's, styled in `hl.css` by structure.
- Form fields: surface fill, a 1px `ink-2` border (a hairline is under 3:1), square.

## 8. Line art and icons
Four inline SVG icons: menu and close, pause and play, plus and minus, stars. 1.8px strokes, `currentColor`.

## 9. Motion
- Home's focal animation: the hero crossfade (`hl-signature-slideshow`), 18s, three photos, slow zoom, with a pause button.
  Photos two and three load after the page. Grant approved it as an exception to "no auto-play" on 2026-11-30.
- The feature's photo opens and drifts as the page scrolls (`hl-feature-reveal`, `hl-feature-drift`): CSS view timelines
  inside `@supports`, no listener. Grant approved it as an exception to "no scroll-linked effects" on 2026-11-30.
- Everything else is the template's: the 16px entrance, the slow underline, the 2px card lift.
- Reduced motion: nothing animates, only the first hero photo loads, and the pause button is not drawn.

## 10. Responsive
Steps and tiles: four columns from 1024px, two from 768px, one on phones (tiles become a strip that scrolls sideways).
Features, questions, text sections: two columns from 1024px. Nothing scrolls sideways at 320px.

## 11. Accessibility (WCAG 2.2 AA; the `a11y` check)
2px rust focus ring (white on dark). 44px targets. One h1. The statement's small heading is its h2. The photo captions
under features repeat the eyebrow, so they are hidden from screen readers. `tests/a11y/site-chrome.spec.ts` holds the menu
and the slideshow to this section.

## 12. Performance budget (the `lighthouse` check: 90 or higher on mobile, all four categories)
Hero photo first with high priority (under 70 KB; phones get their own crop). Four font files, two preloaded. Client
JavaScript added by this design: the menu panel and the hero slideshow.

## 13. Banned
Shadows, rounded corners, gradients except the photo veils, gold text on white, uppercase body text, a second focal
animation, stock photos at launch (the launch gate fails on `public/images/stock/`).

## 14. Acceptance check
First screens as in §5. Every word over a photo legible on all three hero photos. Keyboard path: skip link, Menu,
wordmark, links, pause button, hero actions. `npm run check`, a11y and Lighthouse pass.
