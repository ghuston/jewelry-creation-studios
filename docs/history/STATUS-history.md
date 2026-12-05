# Status: site-template

Business priorities live in the Google Doc "00 Huston Logic: Source of Truth"; this file is the repo's status.
Rules for keeping it: CLAUDE.md, "Status and source of truth". Task list for the Nov 18 autonomous run: `docs/PLAN.md`.
Last verified with `gh` on 2026-11-22.

## Current state

- **Repo:** `huston-logic/site-template`, a GitHub template (`is_template` is true). Default branch `main`, ruleset
  "Protect main" active, "Allow auto-merge" on.
- **Live:** not checked from the repo. Whether Cloudflare Workers Builds is connected to the template itself is not
  recorded here; client sites deploy from their own repos.
- **Merged:** PRs #1 to #21, all merged except #3 (Dependabot, closed unmerged). Includes the generic starter (#6), the
  generic contact Worker with Apps Script writer and `docs/SECRETS.md` (#10), Organization JSON-LD (#8), the redirect
  slot (#9), the pipeline docs, ruleset export and launch checklist stub (#11), the dependency bumps (#13, #15), the
  installed hook and settings changes that allow `gh pr merge --auto --squash` (#16), the CLAUDE.md cleanup (#17, #18), the STATUS.md format with the CLAUDE.md "Status and source of truth" rules (#19), the change scope check and change report, steps 1 and 2 of the client change requests plan (#20), and hidden camera and location data stripped from client images plus a blocking alt text check (#21).
- **Open:** #22, the `change-scope` and `change-report` CI jobs (proposed in #20, copied into
  `.github/workflows/ci.yml` by Grant). Until it merges, no scope, image-data or alt text check runs on pull requests.
  The jobs are not required checks. No other open PRs.
- **Still open per `docs/TEMPLATE.md`** (that file's PR table may lag the merged PRs): template README polish, and
  deciding which Huston content rules in AGENTS.md stay as template defaults.

## Changelog

- 2026-11-17: #1 generic template identity and `docs/TEMPLATE.md`; #2 remove `engine-strict` so Dependabot's npm 12 can
  update; #4 `site.config.ts` with `sync:config` and `check:config`; #5 CI runs `check:config`. #3 (Dependabot) closed.
- 2026-11-18, autonomous run, product code: #6 generic starter site; #8 Organization JSON-LD on the homepage only;
  #9 redirect slot and `check-redirects`; #10 generic Worker, Apps Script Sheet writer, `docs/SECRETS.md`.
- 2026-11-18, autonomous run, docs and tooling: #7 run rules, PLAN.md, STATUS.md; #11 ruleset export, pipeline docs,
  launch checklist stub; #12 and #14 STATUS updates; #13 `@lhci/cli` 0.16.1 and Playwright 1.65.0 (one-time 7-day
  exception, below); #15 Dependabot npm group bump.
- 2026-11-18, owner install and cleanup: #16 hook, settings, agent and workflow changes hand-copied by Grant; #17 generic
  package description and CLAUDE.md matches the installed hooks; #18 note that new repos need "Allow auto-merge".
- 2026-11-21: #19 STATUS.md rewritten into four sections, CLAUDE.md gets the "Status and source of truth" rules.
- 2026-11-22: #20 `scripts/change-scope-rules.mjs`, `check-change-scope.mjs` (`npm run check:scope`) and `change-report.mjs`
  (`npm run report:changes`) with tests (`npm run test:scripts`), `docs/CHANGE-SCOPE.md`. No new dependencies.
- 2026-11-22: #21 `npm run strip:images` (`scripts/strip-image-metadata.mjs`, `image-metadata.mjs`) removes EXIF,
  GPS, XMP, IPTC, comments and thumbnails from jpg, png and webp without re-encoding; `check:scope` fails a `change/` branch
  whose images still carry them or are not used with real alt text (`scripts/image-alt.mjs`); the change report lists each
  image with its alt text. Pure Node, no new dependencies; STATUS.md corrected for #20.
- 2026-11-22: #22 `change-scope` and `change-report` jobs added to `.github/workflows/ci.yml` (Grant hand-copied
  them; Claude cannot write workflows). Not required checks; strict only on `change/` branches.

## Needs Grant

In order:

1. Review and merge #22. It only adds the two CI jobs (`change-scope`, `change-report`) to `ci.yml`; the four
   required jobs are unchanged and the new jobs are not required checks. Watch its first run: both jobs run on this PR too.
2. Decide how strict mode is enforced. Today it applies only to branches named `change/...`, so it trusts the branch name
   (limit written up in `docs/CHANGE-SCOPE.md`). The ruleset or CODEOWNERS can close that; I did not touch the ruleset.
3. After 5 clean runs of `change-scope`, and a deliberate-failure proof PR on a `change/` branch, decide whether to make it
   a required check (change the ruleset first, then the workflow).
4. Check that the master doc "00 Huston Logic: Source of Truth" links to `docs/STATUS.md` in this repo (I cannot see the
   Google Doc).
5. Decide the AGENTS.md question from `docs/TEMPLATE.md` section E: which Huston content rules (voice, framework,
   testimonials, pricing) stay as template defaults.
6. For each new client repo made from this template, turn on "Allow auto-merge", apply the ruleset, and set the Worker
   secrets yourself. Steps: `docs/pipeline/client-onboarding-checklist.md`, `docs/SECRETS.md`,
   `docs/ruleset-protect-main.json`, `docs/LAUNCH-CHECKLIST.md` (still a stub headed "Filled in by Grant").

## For the master

- Template: the repo is now a GitHub template; client sites start from it. Auto-merge is on, behind the four required
  checks and CodeQL.
- Decision (Grant, Nov 18): the contact form's Sheet writer defaults to a Google Apps Script web app with a shared
  secret; the service-account writer stays as an option.
- Decision (Grant, Nov 18): the B7b automatic reply was made generic (no "demo" line, biography replaced by a
  placeholder, "Partner" label). `docs/website-plan.md` was not updated.
- Decision (Grant, Nov 18): CLAUDE.md, AGENTS.md, `package.json`, `wrangler.jsonc` and `.gitignore` no longer ask for
  approval; Claude may enable auto-merge only in autonomous runs and only with `--auto --squash` or `--auto --merge`.
- Decision (Grant, Nov 18): one-time waiver of the 7-day dependency rule for `@lhci/cli` 0.16.1 (below).

- Client change requests v1, steps 1 and 2 built and merged (scope check, change report), plus image privacy and alt text
  checks (#21, merged). Still to build: the agent, the Changes page, notifications, the rehearsal on Dylan's site
  and the after-live checks. The scope check is report-only in CI until it has earned "required" (item 3 above); its CI jobs are added by #22 (item 1).
- Decision (Claude, while Grant was away): the tier 1 list excludes `src/content/site.ts`, `providers.ts` and `auto-reply.ts`
  (wiring, not copy). Details and the other judgment calls: the PR description and `docs/CHANGE-SCOPE.md`.
- Decision (Claude, while Grant was away, #21): client photos must be clean of camera and location data and used
  with real alt text to pass on a `change/` branch. Calls made: a phone photo's rotation flag is kept (one EXIF block holding
  only that), because dropping it turns the picture sideways and fixing that needs re-encoding; an image used nowhere, or
  with empty ("decorative") or non-literal alt text, fails and stops for Grant rather than passing; alt text is checked for
  being real, not for being accurate (Grant reads it in the change report).

## Record: one-time exception to the 7-day dependency rule (owner-approved Nov 18)

`@lhci/cli` 0.16.1 (published 2026-11-11 23:40Z) was about 2 hours short of 7 days when PR #13 was made. Grant waived the
rule for that release only, once; its sibling `@lhci/utils` 0.16.1 came with it. Nothing else is waived:
`@playwright/test` and `overrides.playwright-core` 1.65.0 were 13 days old, and the lockfile was written with
`npx npm@12 install --package-lock-only --before=2026-11-11T23:41:00Z`, so no other package newer than the waived
release is in it. Without `--before`, npm picked about 20 transitive versions that were 1 to 6 days old.

## Record: judgment calls from the Nov 18 run

- T3b: `@type` is `Organization` (was `ProfessionalService`). Founder `jobTitle` is built but not emitted, because the
  site does not show `owner.role`. The optional `brand.logo` config key is not a launch blocker.
- T2: Wrangler allows 2,000 characters per redirect rule, so `public/_redirects` says 2,000. The checker's tests run with
  `node --test scripts/check-redirects.test.mjs` and are not wired into CI (workflows are owner-only).
- T4: `sheetTabs` stay "Submissions" / "Preview". `siteEmail` and `schedulerUrl` are `null` in the template, so the
  Worker answers 502 `config_incomplete` until they are set. CodeQL's `js/incomplete-url-substring-sanitization` alert in
  `worker/contact.test.ts` was fixed in the code, not dismissed.
- T1c: Playwright 1.65.0, not 1.65.1 (1.65.1 was 5 days old).
- Branches were made one at a time in the main checkout, not in worktrees. `gh pr merge --auto --squash` was blocked by
  the owner-only hook until #16, so the PRs before it were merged by hand.

## Record: Website process run (2026-11-24, moved from STATUS.md unchanged)

Process run, unattended, from Grant's approved brief. Plan: `docs/superpowers/plans/2026-11-24-website-process.md`.
Opus planned and reviewed; Sonnet wrote the scripts and the hook proposals; Haiku drafted the docs.

- #24: `npm run check:fast` (everything in `check` except the build); `npm run check` is now `check:fast` then
  `build`; `npm run check:process` with 11 tests; Lighthouse `numberOfRuns` 5 to 3 (no threshold touched); STATUS.md
  cut down, old file kept in `docs/history/`.
- #25: `docs/PROCESS.md` (Where facts live, 12 rules, what still stops for Grant, before and after timings);
  `docs/LAUNCH-CHECKLIST.md` moved from `incoming/` (formatting only) and linked from the README; CLAUDE.md "Autonomous
  runs" rewritten; one line at the top of `docs/pipeline/README.md`.
- Owner-only proposals in the scratchpad (Needs Grant, item 2). Hook selftest: 104 cases today, 132 with the
  proposals, none removed.
- Judgment calls: #25 is stacked on #24 because `check:process` needs `docs/PROCESS.md` and a short STATUS.md
  to pass, so #24 carries both. CLAUDE.md lines outside "Autonomous runs" that said "full check on every commit" or
  described the old STATUS changelog were updated to match. The README keeps its site-specific launch items under a
  pointer to the full checklist. No auto-merge was enabled: the brief did not call this an autonomous run.

| Measure | This run |
|---|---|
| Wall-clock time | 16 minutes (13:04 to 13:20, both PRs open) |
| Commits | 10 (5 in #24, 5 in #25) |
| Time in checks | about 5 minutes (the installed hook ran the full check on each commit, plus timing runs) |
| Time waiting on CI | 0: #24's CI ran while #25 was written; nothing waited on it. #24's slowest job, `lighthouse` (3 runs per page), took 3 min 35 s |

## Record: Managed hosting and form routing run (2026-11-24, moved from STATUS.md unchanged)

Process run, unattended, from Grant's approved brief (09 doc items H1 and H2). Plan:
`docs/superpowers/plans/2026-11-24-managed-hosting-and-form-routing.md`. Sonnet planned, built and reviewed; Haiku drafted
the docs; the review-code and review-security agents each read the code branch once.

- #27 (docs): PROCESS.md rules 13 (hosting), 14 (own rate-limit ids), 15 (form contacts); `docs/HOSTING.md` register;
  `docs/OFFBOARDING.md` (not yet rehearsed); managed-hosting changes to the launch checklist (section A, every proof
  kept) and the onboarding checklist; README link.
- #28 (code): `contact.destination`, `contact.pipelineUrl`, `contact.rateLimitIds`; `scripts/config-rules.mjs` (17
  tests); the Worker posts to `<pipelineUrl>/intake` with `INTAKE_SECRET` (16 new Worker tests, plus 1 added after
  review); `secrets.required` follows the destination; docs updated.
- Judgment calls: the hosting fee is not written in the repo (business facts live in the master). Rule 15 is in #27 so the
  two PRs do not both edit PROCESS.md. `contact.rateLimit.namespaceIds` was renamed `contact.rateLimitIds` and the
  template keeps 1001/1002; `check:config` rejects them only once the Worker name is real. Previews never post to the
  real app. The form's other answers are added to `message` (5,000 character cap, the email holds the whole note).
  Review fix: `redirect: "manual"` instead of `"error"`, because the Workers runtime may reject `"error"`; this has not
  been run in a real Worker. Not built: a third destination ("another tool the client names").

| Measure | This run |
|---|---|
| Wall-clock time | about 25 minutes (about 21:15 to 21:40, both PRs open and reviewed) |
| Commits | 7 (2 in #27, 5 in #28) |
| Time in checks | about 4 minutes (`check:fast` per commit, the full check on each push) |
| Time waiting on CI | 0: nothing waited on it. #27's slowest job, `lighthouse`, took 3 min 31 s |

## Record: Pages as blocks run (2026-11-25, moved from STATUS.md unchanged)

Process run, unattended, from Grant's brief. Design: `docs/superpowers/specs/2026-11-25-pages-as-blocks-design.md`
(its rulings are marked "Ruling"). Plan: `docs/superpowers/plans/2026-11-25-pages-as-blocks.md`. Opus designed,
coordinated and reviewed; Sonnet implemented Tasks 1 to 7a; Haiku drafted the client docs and the scope and process docs;
the review-code, review-a11y and review-security agents each read the branch once, and the design critique used
screenshots of `/blocks` at 1440 and 390 wide. One PR (one feature area).

- **No visible change:** the five pages and the thanks page, screenshotted against a build of `main` at 390 and 1440 wide
  (reduced motion), are pixel-identical apart from 1 to 2 levels of 255 inside the soft glows. `main`'s own pictures
  differ by the same amounts between two runs of the same build, so that is gradient rendering noise.
- **Checks:** full `npm run check` passes; the a11y scan passes (50 tests, `/blocks` included; run on Google Chrome);
  Lighthouse is 100 in every category on every page (`/blocks` SEO not asserted: noindex by design).
- **Judgment calls:** pages are JSON (no code in a page file); one-level paths; no colored bands (style guide v3 uses
  glows); the entrance is a 16px rise with no fade, by `IntersectionObserver` (a first scroll-driven version broke
  AGENTS.md's no-scroll-linked rule, and its fade made Lighthouse read faint text); YouTube and Vimeo frame and autoplay
  permissions are on for every site; Lighthouse checks `/blocks` without SEO through `assertMatrix` (existing pages keep
  all four thresholds); the contact-fields module and the route list moved to tier 3; deleting a page file is tier 3;
  the "Flagged for Grant" list and the new-page code grammar were removed (nothing else used it); a video grid always has
  a heading; three-column grids need three items to use three columns; no photo section yet (`docs/EDITING-LANES.md`
  says so).
- **Review fixes:** video play control named for what a press does; video words made plain data (a client may edit
  them); a removed picture now runs the content check; the change report photographs the before side of a new page file
  (needed for conversions); `/404` and `/index` reserved; per-page entrance reset.
- **Not done, noted:** the thanks page's own links (in `contact.ts`) are not checked against archived pages; the change
  report still photographs every page for most component changes (slow, not wrong); the header and footer nav labels
  are written in JSX (older than this run); the README's "Framework step names" row is stale (older than this run).
- **New dependencies:** none.

| Measure | This run |
|---|---|
| Wall-clock time | about 80 minutes (about 12:15 to 13:35, PR open and reviewed) |
| Commits | 13 |
| Time in checks | about 20 minutes (`check:fast` per commit, 4 cold builds, 3 a11y runs, 3 Lighthouse runs, 4 screenshot reports) |
| Time waiting on CI | 0: auto-merge is queued; nothing waited on CI |

## Record: Owner sign-in and chat tools (2026-11-25) run, moved from STATUS.md unchanged (2026-11-25)

Process run, unattended, from Grant's brief. Design: `docs/superpowers/specs/2026-11-25-owner-chat-tools-design.md`
(rulings marked "Ruling", builder-check answers included). Plan: `docs/superpowers/plans/2026-11-25-owner-chat-tools.md`.
Opus designed, coordinated and did the correctness review; Sonnet implemented (the two leftovers and the owner page in
their own git worktrees, in parallel with the editor work); Haiku read the Pipeline app's sign-in and wrote the docs.
Two PRs: #30 (leftovers, merged) and #31 (site editor, open, auto-merge queued).

- **Checks:** full `npm run check` passes (244 Worker tests, 432 script tests, content and design checks, build);
  `npm run test:a11y` passes locally (78, owner page at 390 and 1440 included); the Worker bundles (406 KB).
- **Reviews:** #30: review-code and review-security (1 medium, 4 low, all fixed). #31: review-security (nothing High or
  Critical), review-code, review-a11y, an Opus correctness review, and a design critique of the owner page; all
  findings fixed in two fix waves or recorded as rulings.
- **Judgment calls:** consent page inside the Access-protected `/owner/connect` (no Access for SaaS app); hand-written
  MCP, no SDK; drafts in KV for 3 days, history stays in git; one change in flight; the owner's yes is relayed by their
  AI app (the brief's direction; risk written down); a "clean" auto-merge answer never merges directly (fail closed);
  "Remove the second testimonial" is tested on a highlights list (no testimonial block exists).
- **Speed:** required CI takes about 4 minutes per PR (Lighthouse is the slowest job, 6 pages x 3 runs); yes-to-live is
  that plus the Workers Builds deploy, not yet measured live. The fast lane would cut Lighthouse to the changed pages.
- **New dependencies:** `@cloudflare/workers-oauth-provider` 1.2.4 (exact, 34 days old, Worker only).

| Measure | This run |
|---|---|
| Wall-clock time | about 95 minutes (about 16:20 to 17:55, both PRs open and reviewed) |
| Commits | 24 (6 in #30, 18 in #31) plus 2 merge commits |
| Time in checks | about 10 minutes (`check:fast` per commit, 3 full checks, one local a11y run) |
| Time waiting on CI | about 3 minutes (B5 waited for #30's last checks; other work filled the rest) |

## Record: For the master lines up to the owner sign-in run (moved from STATUS.md unchanged, 2026-11-25)

- Website build rules now live in docs/PROCESS.md in huston-logic/site-template; the master links to it.
- Website docs describe managed hosting and offboarding; template sites can send form contacts to a Pipeline app copy.
- Website pages are now data: each page is a list of designed sections, so most client changes are data a check can verify.
- Clients change their own words, prices, contact details, legal text, links and pages; these no longer wait for Huston Logic review.
- Pages are archived, never deleted, and can be restored.
- A new section design joins a site's library only after the block gate: example, showcase, token and motion checks, and a design review at desktop and phone width.
- Every site can show YouTube and Vimeo videos; nothing loads from those sites until a visitor presses play.
- Clients get a plain "what you can change" guide in three lanes: do it yourself, do it once it is built, Huston Logic builds it.
- Site owners can change their pages by chatting with their own AI app; the site checks each change, shows exactly what will change, and publishes only after the owner says yes.
- Only the owner emails Huston Logic lists for a site can sign in; each site can write only its own pages, in its own repo.
- Requests the site's sections cannot handle are recorded for Huston Logic automatically.
- The block showcase now appears on preview sites only, never on a live site.

## Record: Uploads and photos run (2026-11-25), moved from STATUS.md unchanged (2026-11-25)

Process run, unattended, from Grant's brief. Design: `docs/superpowers/specs/2026-11-25-uploads-and-photos-design.md`
(rulings marked "Ruling", costs, builder-check answers). Plan: `docs/superpowers/plans/2026-11-25-uploads-and-photos.md`.
Opus designed, coordinated, did the correctness review and the design critique; Sonnet implemented seven tasks (three
in parallel git worktrees, then two fix waves in parallel); a Sonnet builder check read the design; Haiku wrote the docs.
One PR: #32 (open, auto-merge queued).

- **Checks:** full `npm run check` passes (349 Worker tests, 478 script tests, content and design checks, build);
  `npm run test:a11y` passes locally (102 passed, 4 skipped; owner page upload states at 390 and 1440); the Worker
  bundles with esbuild (476 KB; the guard hook blocks `wrangler deploy --dry-run`, so esbuild was used instead).
- **Reviews:** review-security (nothing High or Critical; 1 Medium: a PDF name ended by a NUL byte slipped past the
  Worker's scan; fixed with one shared scanner and a parity test), review-code (PDF parity; module state in the change
  list; soft limits), review-a11y (2 High: focus lost during uploads, failures not announced; 5 Medium), and the design
  critique (upload cards too heavy on phones: redesigned). All fixed.
- **Judgment calls:** Cloudflare Images binding for conversion (no dependency, no paid service); one private R2 bucket
  per site; WebP at 1600 px and at most 450 KB, one size (no `srcset` yet); photos named by id in the repo, PDFs by a
  readable slug plus id; previews may show an upload before the yes (the preview link is unlisted); the hero stays
  photo-free (the approved first screen has none); example photos are abstract still lifes drawn locally (no stock
  downloads); daily cap and inbox total are soft limits under concurrent uploads; PDF document properties are kept.
- **New dependencies:** none.

| Measure | This run |
|---|---|
| Wall-clock time | about 55 minutes (about 17:40 to 18:35, PR open and reviewed) |
| Commits | 13 plus 3 merge commits |
| Time in checks | about 12 minutes (`check:fast` per commit and in each worktree, 2 full checks, 2 local a11y runs) |
| Time waiting on CI | 0: auto-merge is queued; nothing waited on CI |

## Record: For the master lines from the uploads and photos run (moved from STATUS.md unchanged, 2026-11-25)

- Site owners can upload photos and PDFs from their phone on their owner page, then ask their AI app to use them.
- Phone photos, iPhone ones included, are made web-ready automatically: right size, fast to load, location and camera data removed; owners never resize or convert.
- Uploads stay private until the owner says yes to a change that uses them; unused uploads are removed after 30 days.
- Every photo on a site needs a description for people who cannot see it; the owner sees it before saying yes.
- Sites gain two new section designs, a photo with text and a photo gallery, and photos on the highlights section.
- Owners can offer a PDF to download from any button or link; PDFs with scripts or attached files are refused.
- Video files are not uploaded; owners add videos as YouTube or Vimeo links.
- Uploads cost next to nothing per site: storage and photo conversion fit Cloudflare's free allowances at expected use.

## Record: For the master lines from the collections and brand settings run (moved from STATUS.md unchanged, 2026-11-25)

- Site owners can keep a blog by chatting: write a post in their voice, save it as a draft, preview it, then publish it.
- Owners can list their videos and podcast episodes (YouTube, Vimeo, Spotify, Apple Podcasts) and show testimonials and their team.
- A testimonial needs a quote and a named person the owner gives; the AI is told never to invent quotes, people or numbers.
- Owners can change their phone, email, address, opening hours and social links themselves; the whole site follows.
- Owners can change their brand color and accent, choose fonts from a short designed list, and swap in a new logo.
- A brand color that would make any text hard to read is refused, with the nearest color that works.
- A brand change is always previewed before the owner says yes, because it changes every page.
- Owners can put up a one-line notice on every page with an end date, and take it down by chatting.
- Spacing, shapes, motion, background colors, SVG logos and new fonts stay Huston Logic changes.
- Where form notes are sent, the booking link and the email settings stay with Huston Logic.

## Record: Collections and brand settings run (2026-11-25), moved from STATUS.md unchanged (2026-11-25)

Process run, unattended, from Grant's brief. Design: `docs/superpowers/specs/2026-11-25-collections-and-brand-design.md`
(30 rulings with costs, builder-check answers). Plan: `docs/superpowers/plans/2026-11-25-collections-and-brand.md`. Opus
designed, coordinated, did the design critique and the final rulings; Sonnet implemented nine tasks (in parallel git
worktrees, four at once) and two fix waves; a Sonnet builder check read the design; Haiku wrote the docs. One PR: #33.

- **Checks:** full `npm run check` passes (554 Worker and shared-module tests, 512 script tests, content and design
  checks, build); `npm run test:a11y` passes locally (110 passed, 4 skipped); `npm run test:lighthouse` passes locally (every page 100 for performance, accessibility, best practices and SEO; the showcase 98, its SEO 69 as a noindex page).
  All seven acceptance sayings are tests in `worker/editor/collections-acceptance.test.ts`. A trial brand change to a
  darker green was built and looked at; a pale mint was refused with the nearest passing color.
- **Reviews:** review-code (3 Medium: notice end date wording, brand changes on a site without previews, a drafts flag
  in the build stamp), review-security (4 Low: header comment, a commit-path allow-list, iframe sandbox parked, a
  comment), review-a11y (5 Medium copy-in-JSX, a link name that did not start with its visible words), the axe scan (2
  more), a local Lighthouse run (a post led by a photo scored 78; traced to the uncompressed test server and queued for Grant), and the design critique (post page without a hero, testimonial hierarchy, team grid, empty card panels on
  phones, thin showcase examples; glows and shadows that ignored the brand colors). All fixed except the parked sandbox.
- **Judgment calls:** one PR (the parts share the editor and the checks); brand values moved from `site.config.ts` to
  `src/content/brand.json`, with `palette.css` and `fonts.ts` generated from it; the owner changes two color roles,
  the rest derive; drafts build everywhere except a Workers Builds production build; one catch-all blog route (a static
  export cannot have an empty dynamic route); 10 posts per page; the auto-reply email and owner page keep their own
  colors; the OG image keeps Outfit; the notice is judged at build time in `business.timeZone`; the template's example post leads with text, not a photo, until the Lighthouse server question (Needs Grant 2) is decided.
- **New dependencies:** none.

| Measure | This run |
|---|---|
| Wall-clock time | about 1 hour 30 minutes (19:11 to about 20:40, PR open and reviewed) |
| Commits | 18 plus 10 merge commits |
| Time in checks | about 20 minutes (`check:fast` per commit and in each worktree, 3 full checks, 2 local a11y runs, 1 local Lighthouse run) |
| Time waiting on CI | 0: auto-merge is queued; nothing waited on CI |

## Record: For the master lines from the forms and downloads run (moved from STATUS.md unchanged, 2026-11-27)

- Site owners can add their own forms by chatting: quote requests, booking requests, sign-ups and "get the free guide".
- A form is built only from seven kinds of question; owners cannot add code, hidden fields or their own checks.
- A form can send the visitor a PDF by email; this collects an email address but does not lock the file.
- A form never asks for card numbers, ID numbers or passwords; health questions get a warning; consent boxes start empty.
- When a form collects a new kind of personal data, the owner is offered a matching privacy page change.
- The site's contact form stays Huston Logic's to change; owners add other forms beside it.
- Where form answers go and who is emailed stay Huston Logic settings; sites on the Sheet need one script update first.
- Phone screens no longer fail the speed check on pages led by a photo; the bar itself is unchanged.

## Record: Forms and downloads run (2026-11-25), moved from STATUS.md unchanged (2026-11-27)

Process run, unattended, from Grant's brief. Design: `docs/superpowers/specs/2026-11-25-forms-and-downloads-design.md`
(16 rulings with costs, builder-check answers). Plan: `docs/superpowers/plans/2026-11-25-forms-and-downloads.md`. Opus
designed, coordinated, did the design critique and the final rulings; Sonnet implemented five tasks (four in parallel
git worktrees) and one fix wave; a Sonnet builder check read the design; Haiku wrote the docs. Two PRs: #34 (the approved
Lighthouse compression, PROCESS.md rule 17, merged) and #35.

- **Checks:** full `npm run check` passes (725 Worker and shared-module tests, 531 script tests, content and design
  checks, build); `npm run test:a11y` passes locally (118 passed, 4 skipped); `npm run test:lighthouse` passes locally (every page 100 for performance, accessibility, best practices and SEO; the showcase 100 with SEO 69 as a noindex page). The contact page is
  pixel-identical to `main` at 390 and 1440 (`npm run report:changes`, `npm run compare:screens`); the partner and
  topic variants were checked by hand. The Worker bundles with the form files (esbuild). All six owner sayings, plus the
  refused card-number field, are tests in `worker/editor/forms-acceptance.test.ts`.
- **Reviews:** review-code (client JS carried the authoring checks, a field id that reads inherited properties, the
  showcase id could shadow a file, the change report missed the contact form, key order, duplicated registry parsing,
  dead test stubs), review-security (no high or medium; an answers cell that could reach 6001 characters, a contact
  defence-in-depth gap), review-a11y (the button-style question lacked `aria-invalid`, a weak test), and the design
  critique ("(optional)" after checkbox sentences; a showcase checkbox that promised an email). All fixed except two
  parked: a field error can be read twice (the contact form's unchanged pattern), and without JavaScript the send button
  still shows beside the note.
- **Judgment calls:** one file per form plus a generated registry the Worker bundles; the contact form's topic, partner
  variant and delivery stay code; owners cannot change the contact form in this run; every form has one required email
  field; "works without JavaScript" means it renders and says how else to reach the owner, since nothing can pass the
  human check without it; per-form rate limits on the existing ids; only download forms email the visitor; two new Sheet
  tabs with one fixed header; new forms get 32 KB, the contact form keeps 16 KB; TIN, PIN and passport narrowed so "tin
  roof", "bowling pins" and "terms and conditions" pass; `src/content/contact.ts` is now wiring (tier 3).
- **New dependencies:** none.

| Measure | This run |
|---|---|
| Wall-clock time | about 1 hour 15 minutes (21:30 to about 22:45, PR open and reviewed) |
| Commits | 19 (2 in #34, 17 in #35) plus 5 merge commits |
| Time in checks | about 25 minutes (`check:fast` per commit and in each worktree, 3 full checks, 2 change reports, 1 local a11y run, 1 local Lighthouse run) |
| Time waiting on CI | about 9 minutes for #34 (queued before the main work, merged while it ran); 0 for #35 (auto-merge queued) |

## Record: For the master lines from the ad tracking and lead source run (moved from STATUS.md unchanged, 2026-11-27)

Earlier lines were copied to the master and moved to `docs/history/STATUS-history.md`.

- Sites can carry Google Analytics, Google Ads and Meta Pixel tags; Huston Logic sets the IDs, owners cannot by chat.
- The tags load only on the live site, and never for a visitor whose browser sends Global Privacy Control; no banner.
- Every lead in the Sheet, the owner's email and the Pipeline app now shows which ad or site it came from.
- A visitor who clicks an ad and comes back within 90 days is still credited to that ad.
- Google Ads gets conversions only, with no remarketing lists, so no third-party cookies land on every page.
- No personal data goes to Google or Meta; their automatic matching settings must stay off in each ad account.
- A site with tracking on must say so on its privacy page; suggested wording is in the tracking guide.
- In the weekly ad report the Sheet is the lead count; spend comes from the ad accounts and the funnel from GA4.

## Record: Ad tracking and lead source (2026-11-27) run, moved from STATUS.md unchanged (2026-11-27)

Process run, unattended. Design (18 rulings with costs): `docs/superpowers/specs/2026-11-27-ad-tracking-design.md`; plan:
`docs/superpowers/plans/2026-11-27-ad-tracking.md`. Opus designed, integrated, tested and fixed; three Sonnet
implementers in parallel worktrees; Haiku drafted the docs; the three reviewers ran once. One PR: #36.

- **Checks:** full `npm run check` passes (832 Worker and shared-module tests, 543 script tests, content and design
  checks, build). With no IDs, `public/_headers` is byte-identical to `main`, all 9 pages are pixel-identical at
  desktop and phone (`npm run report:changes`, `npm run compare:screens`), no page asks a new host or `/api/visit`;
  each page makes one more same-origin request (a JS chunk Turbopack split in two after it grew about 460 bytes;
  ruling 4). With the fixture IDs: `npm run test:tracking` (new, 6 browser tests, outside hosts stubbed) passes,
  including a page and form made by the editor's own operations, and GPC loading nothing; Lighthouse with the tags on
  scores 100/100/100/100 on every page (the showcase SEO 69 as a noindex page, as on `main`).
- **Fixture Lighthouse found and fixed:** a missing Ads script host; Ads page views setting third-party cookies (73).
- **Reviews:** review-code (a throwing ad script could stop a form's success step; a stale page title; a bare visit could
  create an empty first touch; a utm tag without utm_source read "Direct"), review-security (no high; medium: the Meta
  Pixel's automatic configuration and advanced matching could read forms; low: the fixture on a preview build, the
  page address sent to GA4 kept every parameter, the GA4 wildcard origins undocumented), review-a11y (none; the same
  success-step point), a final pre-merge review (full URL on other GA4 events; the cookie missing from the privacy
  checklist; owner-added Sheet columns; mount-effect events); CodeQL (5 alerts in test regexes). All fixed. No design
  critique: nothing visible changed.
- **Judgment calls (all in the design):** the cookie comes from `POST /api/visit`, not a Worker before every page; capture
  only tagged or referred visits; a build-time alias keeps tag code out of builds without IDs; the capture script stays
  under 400 characters (Next's 2 KB prefetch-inlining limit); GA4 gets `generate_lead`; page views to GA4 only.
- **New dependencies:** none.

| Measure | This run |
|---|---|
| Wall-clock time | about 1 hour (12:22 to about 13:20, PR open, reviewed and fixed) |
| Commits | 14 plus 3 merge commits |
| Time in checks | about 25 minutes (`check:fast` per commit in four places, 4 full checks, 10 builds, 2 local Lighthouse runs, 5 browser test runs, 2 change reports) |
| Time waiting on CI | 0 (auto-merge queued; the next run does not depend on it) |

## Record: For the master lines from the catalog, price ranges and quotes run (moved from STATUS.md unchanged, 2026-11-27)

Earlier lines were copied to the master and moved to `docs/history/STATUS-history.md`.

- Sites can now sell from a portfolio: a filterable gallery, a page per piece and an instant price estimate.
- Every price shown is an estimate (a range or "About"), never a firm price, and comes only from the owner's table.
- A visitor can request a quote; it reaches the owner the usual way and emails the visitor their estimate.
- Owners add pieces, change filters and change prices by chat; a price change shows which pieces it moves.
- A first load of many pieces is Huston Logic's job: an import from a spreadsheet and a folder of photos.
- Catalog photos stay in each site's repo; past about 1,500 pieces a site would need photo storage (a later build).

## Record: Catalog, price ranges and quotes (2026-11-27) run, moved from STATUS.md unchanged (2026-11-27)

Process run, unattended. Design (23 rulings, measured numbers): `docs/superpowers/specs/2026-11-27-catalog-and-quotes-design.md`;
plan beside it in `plans/`. Opus designed, integrated and verified; Sonnet built the core, then four parts in parallel
worktrees, then two fix waves; Haiku drafted the docs; the three reviewers ran once. One PR: #37.

- **Checks:** full `npm run check` passes (1,027 Worker and shared-module tests, 580 script tests, content and design
  checks, build); `npm run test:a11y` 139 passed; `npm run test:tracking` 8 passed, including the acceptance walk (ad
  landing, two filters, a piece, options, a quote through the real Worker code: Sheet row, owner email and visitor
  email carry the page's estimate and the source); local Lighthouse 100 on every audited page (`/blocks` SEO 69 as a
  noindex page, as on `main`); the 500-piece fixture builds (578 pages in under 2 s of page generation).
- **Owner sayings** pass as editor tests (add a piece with a photo, raise 18k gold 5 percent, add a Style filter, hide
  a price, archive). A forged range is refused (400); a stale selection answers 409.
- **Reviews and critique, all fixed:** utm and click IDs stripped from the address on landing; every exact price sent
  to the browser and listed in `/catalog.json` for drafts; the catalog read before the cheap layers; focus, stepper,
  live-region and no-JS photo issues; a duplicate Estimate label, an empty people box and a letterboxed photo frame.
- **Judgment calls (all in the design):** exact prices in `pricing.json`; server-rendered cards with a small filter
  island; pieces at `<catalog page>/<slug>`; the Worker reads `/catalog.json` through ASSETS; photos in the repo.
- **New dependencies:** none.

| Measure | This run |
|---|---|
| Wall-clock time | about 1 hour 20 minutes (13:55 to about 15:15, PR open, reviewed and fixed) |
| Commits | 30 plus 5 merge commits |
| Time in checks | about 35 minutes (`check:fast` per commit and in 7 worktrees, 5 full checks, 6 builds, 3 a11y runs, 4 tracking runs, 1 Lighthouse CI run and 12 single Lighthouse runs, 3 fixture builds) |
| Time waiting on CI | 0 (auto-merge queued) |

## Record: For the master lines from the font loading, payments and gift cards run (moved from STATUS.md unchanged, 2026-11-27)

Earlier lines were copied to the master and moved to `docs/history/STATUS-history.md`.

- Sites can sell gift cards: the buyer pays on Stripe's own page and gets a printable certificate with a code by email.
- Money goes straight to the client's own Stripe account; the site never sees a card number and loads no Stripe script.
- Every sale lands in the owner's Sheet (or Pipeline app) and their inbox; the ledger is where balances are kept.
- Owners change amounts, the any-amount range, the certificate wording and selling on or off by chat.
- Payments are set up per site by Huston Logic (the client's Stripe account, keys, webhook); booking will reuse them.
- Not offered: online redeeming, balance checks, scheduled delivery, automatic refunds, tax, other payment providers.
- Pages led by a photo now load faster: fonts load only the styles the design uses.

## Record: Font loading, and payments base with gift cards (2026-11-27) run, moved from STATUS.md unchanged (2026-11-27)

Process run, unattended, two PRs. Design: `docs/superpowers/specs/2026-11-27-payments-and-gift-cards-design.md`. Opus
designed, built PR 1 and integrated; Sonnet built PR 2's parts in parallel worktrees and one fix wave; Haiku drafted docs.

- **#38, fonts (merged):** median of 5 Lighthouse runs on the 500-piece fixture: gallery 89 to 92, piece page 89 to 92;
  142 of 142 page screenshots identical, and every accent font checked; thresholds unchanged.
- **#39, payments and gift cards:** `npm run check` passes (1,217 Worker and shared-module tests, 614 script tests);
  `test:a11y` 183 passed; `test:tracking` 10 passed, including the walk against the real Worker code (begin_checkout and
  purchase once, a reload fires nothing, the webhook three times gives one email, one row and one owner email with the
  same code, amount and source); Lighthouse 100 on every audited page. Payments off: production pages pixel-identical,
  same `_headers` and sitemap, no gift card script (shared CSS 1.1 KB larger).
- **Reviews (all fixed):** a misreported Sheet row, checkout without the webhook secret, a silent paid mismatch, sales
  bound to their site, the session id kept out of the Meta Pixel.
- **New dependencies:** none (the certificate PDF is made without a library).

| Measure | This run |
|---|---|
| Wall-clock time | about 1 hour 55 minutes (16:23 to about 18:18, both PRs open, reviewed and fixed) |
| Commits | 5 on #38; 20 plus 4 merge commits on #39 |
| Time in checks | about 45 minutes (Lighthouse 4 x 10 fixture runs and 2 suites, 9 pixel comparisons, about 25 builds, a11y twice, tracking 3 times, `check:fast` per commit) |
| Time waiting on CI | 0 (auto-merge queued on both) |

## Template status when the Jewelry Creation Studios build started (2026-11-30)

Moved here unchanged from `docs/STATUS.md`. It describes `huston-logic/site-template`, not this site.

# Status: site-template

Business priorities live in the Google Doc "00 Huston Logic: Source of Truth"; this file is the repo's status.
How sites are built: `docs/PROCESS.md`. Rules for keeping this file: CLAUDE.md, "Status and source of truth", and the
caps in `docs/PROCESS.md` (max 150 lines; current state, Needs Grant, For the master and the last run only). Older
history, unchanged: `docs/history/STATUS-history.md`. Last verified with `gh` on 2026-11-27.

## Current state

- **Repo:** `huston-logic/site-template`, a GitHub template (`is_template` is true). Default branch `main`, ruleset
  "Protect main" active, "Allow auto-merge" on.
- **Live:** not checked from the repo; client sites deploy from their own repos.
- **Merged:** PRs #1 to #39, all merged except #3 (Dependabot, closed unmerged). #39 (payments and gift cards) merged on
  2026-11-27.
- **Open:** #40, booking (`feat/booking`), queued for auto-merge behind the required checks.
- **In `main`:** the site editor, uploads, collections, brand, forms and ad tracking (owners change pages, photos,
  PDFs, posts, videos, episodes, testimonials, team, business details, brand, a notice and forms by chatting; editor and
  uploads off by default, mocks only; tags off until IDs are set); catalog and quotes (#37; `/blocks` shows a 60-piece
  example); fonts loading only the faces the design uses (#38: photo-led pages 89 to 92, every page pixel-identical).
- **Payments and gift cards (#39, in `main`):** off by default (`payments: null`). Stripe hosted Checkout,
  Worker-computed amounts, a PDF certificate by email, ledger row, owner email, owner tools. Mocked Stripe only.
- **Booking (#40):** off by default (`booking: null`; a production build ships none of it). Google Calendar is the one
  record; services, sessions, deposits and hours by chat; holds, a lock, exactly-once confirmation. Mocked Google and
  Stripe only (`docs/BOOKING.md`).
- **Still open per `docs/TEMPLATE.md`:** README polish; which Huston content rules in AGENTS.md stay as defaults.

## Needs Grant

In order:

1. Check that #40 (booking) merged (auto-merge queued). "Needs your eyes": AGENTS.md (Booking paragraph, Worker imports,
   secrets, `BOOKING_FIXTURE`), README, package.json (test globs; no dependency). Copy: `src/content/booking.ts`,
   `booking-emails.ts`, event text in `worker/booking/events.ts`, `src/content/forms/booking.json`, `booking.json`'s and
   (from #39) `gift-cards.json`'s placeholders, `gift-cards.ts`, `gift-card-emails.ts`, `gift-certificate.ts`.
2. First booking site (accounts, so yours): `docs/BOOKING.md` sections 3 and 4 (key, calendar sharing, test calendar,
   time zone, `checkout.session.expired`, Bookings tabs, test booking). Confirm what mocks could not: the two Google
   scopes on a shared calendar, the lock (a Durable Object) deploys, the 15-minute cron runs on the live Worker.
3. Decide whether booking's times route needs its own rate-limit binding (design R8's cost; one more namespace id per site).
4. Before the first site sells gift cards, with a real Stripe test-mode key (accounts, so yours; `docs/PAYMENTS.md`):
   confirm the restricted key works with Checkout Sessions write, PaymentIntents write and Charges read (the Worker
   expands the charge; a missing permission fails every confirm), that the pinned `Stripe-Version` (`2025-10-29.clover`)
   is accepted, that Resend accepts the PDF attachment, and walk one test purchase with card 4242 4242 4242 4242.
5. For each site that sells gift cards on the Google Sheet: add the tabs "Gift cards" and "Gift cards preview" with the
   header row in `docs/PAYMENTS.md`, paste the new `docs/apps-script/contact-sheet.gs` and deploy a new version.
6. Pipeline app (separate repo): `/intake` has no idempotency key, so a same-second duplicate webhook could add a gift
   card or booking lead twice; consider accepting the payment id as a key. Certificates draw the logo through the Images binding.
7. First catalog site: `docs/EDITING.md`, "Catalog" (settings, import dry run then `--write`, a page with the `catalog`
   block), then one real quote on the preview (Sheet row, both emails); delete the test row.
8. Watch item (design R7): about 1,600 pieces at 3 photos reaches Workers' default 20,000 asset files; each uploaded
   photo now takes 3 to 6 Images transformations (5,000 free a month across all sites).
9. For each site that saves to the Google Sheet: add five header cells to row 1, `Came from | Campaign | Click ID |
   First seen (UTC) | Days to note`: columns L to P on "Submissions" and "Preview", G to K on "Forms" and "Forms
   preview". First check those columns are empty and move any column the owner added there to the right. Rows already
   save with the new cells (the Apps Script takes up to 20 columns); sites on the Pipeline app need nothing. Every
   site's privacy page should mention the source cookie, tags or not (`docs/TRACKING.md`, wording).
10. Before ads run on a site (accounts, so yours): `docs/TRACKING.md`, "Set up one site", steps 1 to 11: GA4 property and
   two enhanced-measurement switches off, Google Ads Lead and Purchase conversion actions and labels, auto-tagging on,
   enhanced conversions off, link Ads to GA4, key events, the Meta Pixel with Automatic advanced matching off. Put the
   IDs in `site.config.ts`, `npm run sync:config`, PR. Then test each tag on the live site and update the privacy page
   (`docs/LAUNCH-CHECKLIST.md` D12 to D15; the privacy wording is a copy decision for you and the client).
11. On the first live site with tracking, confirm what local tests could not: GA4 DebugView and Meta Test events show the
   events, the console has no CSP error, and a Safari visitor back after 7+ days still shows the ad (ruling 2).
12. Pipeline app (separate repo): confirm `/intake` treats the new `source` and `attribution` as outside text (a visitor
   can forge the cookie), and decide whether to store `attribution`.
13. Decide whether Google Ads should build remarketing lists. Off now: page views go to GA4 only, because a page view to
   Ads sets third-party cookies on every page (best practices fell to 73). Ruling 17 in
   `docs/superpowers/specs/2026-11-27-ad-tracking-design.md`.
14. For each site that saves to the Google Sheet, before its owner adds a form: open the Sheet, add two tabs named
   "Forms" and "Forms preview", each with the header row `Received (UTC) | Form | Name | Email | Answers | Mode`; for the
   Apps Script writer, paste the new `docs/apps-script/contact-sheet.gs` into the script, set Script Properties
   `TAB_FORMS` and `TAB_FORMS_PREVIEW` only if you named the tabs differently, then Deploy, Manage deployments, edit the
   web app, New version (same URL, so no Worker secret changes). Until then a new form's answers still reach the owner
   by email, which says "Sheet: NOT saved - add this one by hand". Sites on the Pipeline app need nothing.
15. On the first real site with a download form, send one test submission and look at the email the visitor gets (only
   mocked so far), then delete the test row or lead.
16. For each client site, set the per-client values from the last run: `business.timeZone` in `site.config.ts`, the
   palette, fonts and logo in `src/content/brand.json`, the business details in `src/content/business.json`, then
   `npm run sync:config`. Remove or archive the template's example posts, videos, episodes, testimonials and team member
   the site does not use (the launch gate fails on their placeholders).
17. Your working copy of `.github/workflows/ci.yml` still holds the uncommitted content and design check steps from an
   earlier run. Either commit them on their own branch and PR, or do item 6, whose file already includes them.
18. Decide the content fast lane: `docs/proposals/content-fast-lane.md` (its rule is now numbered 18). To adopt it: first
   change the "Protect main" ruleset to add `change-scope` as a required check, then on a new branch run
   `cp docs/proposals/content-fast-lane-files/ci.yml.proposed .github/workflows/ci.yml`,
   `cp docs/proposals/content-fast-lane-files/lighthouserc.cjs.proposed lighthouserc.cjs` and
   `cp docs/proposals/content-fast-lane-files/site.a11y.spec.ts.proposed tests/a11y/site.a11y.spec.ts`, then PR. Per
   CLAUDE.md a new required check needs 5 clean runs and a deliberate-failure proof PR first. Then add rule 18 to
   PROCESS.md (text in the proposal). Forms add to the reasons: the scope check's form rules block an editor change only
   once `change-scope` is required.
19. Turn the editor on for the first site (accounts and secrets, so yours): `docs/EDITING.md`, "Set up the editor on one
   site", steps a to g. Brand changes by chat also need `editor.workersSubdomain` set.
20. On that first site, confirm what mocks could not: a real AI app connects; `/site-version.json` shows the deployed
   commit and `drafts: false`; `/blocks` is the 404 page; a preview link opens; the yes-to-live minutes; a draft post
   shows on its preview and not on the live site; a Spotify and an Apple Podcasts episode play; a form added by chat
   sends, lands in the Sheet's Forms tab (after item 2) and emails the owner.
21. Turn uploads on for that site: `docs/EDITING.md`, "Set up uploads on one site", steps h to l. Then confirm a portrait
   iPhone HEIC photo shows upright, a PDF downloads with the sandbox header, a phone video is refused, and a transparent
   PNG logo stays transparent.
22. Decide the one-connector option for clients with a site and the Pipeline app: `docs/proposals/one-connector.md`.
23. Update Playwright's Chromium on your Mac (installing a browser needs your OK): `npx playwright install chromium`.
24. Convert the client sites to blocks with `docs/CONVERT-TO-BLOCKS.md`, then add the editor, uploads, collections and
    brand settings, and forms with the ready-to-paste messages in `docs/EDITING.md`: huston-logic/structural-integrity-engineering
    and ghuston/huston-tech-website. Port the earlier process items (managed hosting, the Pipeline destination) in the
    same runs.
25. Connect a site to a Pipeline app copy (only mocked tests so far): set `INTAKE_SECRET` in the app copy and the site,
    set `contact.destination` to `"pipeline"`, `contact.pipelineUrl` and `contact.rateLimitIds`, `npm run sync:config`,
    merge, then send one test note and delete the test lead. Optional: teach the intake a form-name field (today the
    form's name is the first line of the message).
26. Rehearse `docs/OFFBOARDING.md` once on a test site, then change its status line from "Not yet rehearsed".
27. Grant's site and Dylan's site both use rate-limit ids 1001/1002 (`docs/HOSTING.md`). Once two sites share a
    Cloudflare account, give one a new pair. A site with the editor takes a third id. Forms add no id.
28. Copy decision (yours): older client sites may still say "Websites are hosted on Cloudflare, in an account in your
    name". That is false under managed hosting.
29. Decide whether CI's `check` job should also run `npm run check:process` (owner-only CI edit, like item 5).
30. Decide the AGENTS.md question from `docs/TEMPLATE.md` section E: which Huston content rules stay as template defaults.
31. Optional, later: an expired site notice comes down only at the next publish; a daily scheduled rebuild would fix it
    (an account step, not built).
32. For each new client repo made from this template: turn on "Allow auto-merge", apply the ruleset, set the Worker
    secrets yourself (`docs/pipeline/client-onboarding-checklist.md`, `docs/SECRETS.md`,
    `docs/ruleset-protect-main.json`, `docs/LAUNCH-CHECKLIST.md`).

## For the master

Earlier lines were copied to the master and moved to `docs/history/STATUS-history.md`.

- Sites can take bookings: visitors pick a service, party size and a time for each session, and pay a deposit, the full
  price or nothing, with no phone call. Multi-session services (sessions days apart) are supported.
- The owner's own Google Calendar is the one record: busy times there are never offered, bookings land there, and
  moving or deleting an event moves or frees the time. Refunds stay in Stripe.
- Owners change services, prices, deposits, hours, notice, closed dates and session rules by chat.
- Not offered: classes with seats, visitor rescheduling or cancelling, reminders, staff or rooms, calendars other than Google.

## Last run: Booking (2026-11-27)

Process run, unattended, one PR (#40). Design: `docs/superpowers/specs/2026-11-27-booking-design.md` (R1 to R19). Opus designed,
wrote the contracts and integrated; Sonnet built seven parts in parallel worktrees and two fix waves; Haiku wrote docs.
- `npm run check` passes (1,427 Worker and shared tests, 635 script tests); `test:a11y` 179 passed (incl. no-JavaScript), booking and gift card
  specs on a fixture build 70 passed; Lighthouse CI passes, unchanged thresholds. Booking off: 18 of 18 page
  screenshots identical to `main`, same `_headers` and sitemap, no booking script on any page (shared CSS 1.9 KB larger).
- Reviews (all fixed): a clash a retry could call booked, an insert retry that orphaned an event, the times route open to
  quota abuse, a missing time zone check, a paid booking ignored while booking is off, 38 px day buttons on phones.
- New dependencies: none. New binding: the `BookingLock` Durable Object and a cron, only while `booking` is set.

| Measure | This run |
|---|---|
| Wall-clock time | about 1 hour 10 minutes (19:21 to about 20:30, PR open, reviewed and fixed) |
| Commits | 26 plus 6 merge commits |
| Time in checks | about 30 minutes (`check:fast` per commit and in 9 worktrees, 3 full checks, 6 builds, 2 a11y runs, 2 fixture spec runs, 1 Lighthouse CI run, 2 pixel comparisons) |
| Time waiting on CI | 0 (auto-merge queued) |

---

From docs/STATUS.md, moved 2026-11-30 (design run), unchanged:

## Last run: Setup and content (2026-11-30)

Site build, autonomous, one Sonnet session inline (`superpowers:executing-plans`), one PR. PROCESS rule 1 (design first) was
set aside by Grant for this run: setup and words first, design after.
- Settings from the deck, the voice guide, ten pages from existing blocks, booking, gift card, catalog and pricing
  settings, the template's sample pages and items removed, structured data with the address and phone.
- Found on the way, all fixed: the contact form sent fields the Worker refuses once the form file loses them, so no note
  could have been sent; `/blog` on a site with no blog built a page with two main landmarks; the launch gate misread the
  opening-hours arrays as placeholders. Tests that pinned the template's own content now use fixtures.
- Checks run: `check:fast`, the build, `test:a11y` and `test:lighthouse` all pass; `check:placeholders` fails on purpose.
- New dependencies: none.

| Measure | This run |
|---|---|
| Wall-clock time | about 1 hour (09:33 to about 10:30, PR open) |
| Commits | 5 |
| Time in checks | about 15 minutes (`check:fast` 3 times, 4 builds, `test:a11y` 3 times, Lighthouse once) |
| Time waiting on CI | 0 (PR not yet open) |

From docs/STATUS.md, moved 2026-11-30 (catalog run), unchanged:

## Last run: The Gallery design (2026-11-30)

Site build, autonomous, one Opus session inline (`superpowers:executing-plans`), one PR. Plan:
`docs/superpowers/plans/2026-11-30-gallery-design.md`. Screenshots beside the mockups: `docs/design/`.
- Tokens, Newsreader 300 (roman and italic) and DM Mono, square corners; header with a menu panel, black footer; nine site
  blocks; Home's new words; the inner pages restyled; the catalog, quote, booking and gift blocks restyled by CSS; "Book this
  design"; the people question; a launch gate for stock photos.
- Reviews: code, accessibility and security once each, then the design critique from screenshots. Fixed: stars that always
  drew full, a menu that could reopen on Back, a dead menu button without JavaScript, header overlap under 360px, a focus ring
  that could vanish on a bright photo, forced colors, 36px footer links, an email guard test.
- Rules that beat the design: gold text over photos (veils are darker), the numerals (a deeper gold), field borders, a hero
  that fits the screen, no sticky price panel. The full list is in the PR.
- Checks: `check`, 212 browser accessibility tests and Lighthouse pass (Home 92 for speed, About 96, every other page 100).
  Accessibility and Lighthouse ran on port 4830, because another project held 4822.
- New dependencies: none.

| Measure | This run |
|---|---|
| Wall-clock time | about 1 hour 5 minutes (13:06 to 14:10, one short stop for the zip) |
| Commits | 5 |
| Time in checks | about 20 minutes (`check:fast` 8 times, 8 builds, a11y 5 times, Lighthouse 3 times plus short probes) |
| Time waiting on CI | 0 (PR not yet open) |

From docs/STATUS.md, moved 2026-12-02 (required checks run), unchanged:

## Last run: Port template PRs 41, 44 and 45 (2026-12-01)

Live-site change, one Sonnet session inline, one PR. The brief's email From address and Turnstile site key were already
merged in PR #7, so nothing changed for them (the brief's key was blank; the merged one stays).
- Ported `0672884..80b0428` of `huston-logic/site-template` as one patch, STATUS files left out. That range is PR 41 (photo
  views; it was missed by the PR 42 port), PR 44 (certificates spent at booking, a service's unit) and PR 45 (PayPal).
- Payments stays `null` and `giftCardRedemption` stays `false`; no PayPal secret is needed. The Apps Script file is the template's new version.
- Kept ours: the glow rule in `hl.css`, the sticky photos in `CatalogItemView`, the we-voice and the how-many-people
  answer in the booking emails, `sendFromEmail`. Seven conflicts resolved by hand.
- Both services got `"unit": "ring"`. Our tests now answer this site's two required booking questions; two expectations went back to the template's.
- New dependencies: none (`package.json` gains one script, `backfill:certificates`, for Stripe certificates; unused here).

| Measure | This run |
|---|---|
| Wall-clock time | about 12 minutes (15:18 to 15:30, PR not yet open) |
| Commits | 2 |
| Time in checks | about 4 minutes (`check:fast` 4 times, worker tests 6 times, 1 full check with the build) |
| Time waiting on CI | 0 (PR not yet open) |

## Last run: Required checks green (2026-12-02)

Fix run, one Opus session. The port run before it is in `docs/history/STATUS-history.md`.
- `lighthouse` (PR #10): `/` and `/designs/51591` scored 0.89 (bar 0.9) on `main` and every PR. They were already 0.90 and
  0.91 before the catalog import; `/designs` itself scores 0.99. Every page shipped every block's client code; it now loads
  with `next/dynamic` only where it shows (`src/components/hl/on-demand.tsx`), and item thumbnails wait for the load
  event. Local: `/` 0.92 to 0.93, `/designs/51591` 0.93 to 0.94, `/about` 0.95 to 0.97. No threshold or page list changed.
- `a11y` (PR #8): no violation. Playwright's 5-minute cap ended the run (316 tests need about 5.2 minutes on one worker).
  The cap is now 10 minutes, inside the job's 15; no test or axe rule changed.
- `change-report` (not required) times out because of the repo's size: a change outside content files reaches every page,
  so it shoots all 338 pages, before and after, at two widths (about 1,350 screenshots). Proposal, not done, in
  `scripts/change-report.mjs` (not the workflow): then shoot the other pages, three designs and any design whose file changed.
- PROCESS rule 18: a run is finished only when every required GitHub check on its PRs is green.
- One `check:fast` run on PR #8 failed once, then passed twice; output cut off. Watch `test:worker` for a flake. No new dependencies.

### For the template

- Same rule: a run is finished only when its PRs are green on GitHub (PROCESS rule 18).
- Same bug: `src/blocks/components.tsx` imports every block, so every page ships every block's client code. Port
  `on-demand.tsx`, the two `-on` slots and `usePageLoaded` (PR #10). `next/dynamic` in the server-side map does not split.
- Same limit: the template's a11y suite runs 278 tests in 4.3 minutes against the same 5-minute cap.

| Measure | This run |
|---|---|
| Wall-clock time | about 40 minutes to this commit (12:45 to 13:25), plus PR #8's CI after it |
| Commits | 4 (PR #10: 1, squashed; PR #8: the a11y cap, the merge of `main`, this STATUS) |
| Time in checks | about 25 minutes (`check:fast` 5 times, `check` twice, 5 builds, local Lighthouse 4 times) |
| Time waiting on CI | about 8 minutes on PR #10's `lighthouse` (the docs were written meanwhile); PR #8's run follows this commit |

## Record: FR-25, final prices, cart, booking and payment (2026-12-02), moved from STATUS.md unchanged (2026-12-03)

Grant away; one Opus session ran superpowers subagent-driven development: Sonnet implementers, a review per task, Opus
for the money-critical task and the final reviews, then review-code, review-a11y and review-security once per PR.
- **PR #12, merged (squash):** final itemized prices, materials ranges, sorting and filters, carat weights, import docs.
  Required checks green: `check`, `a11y`, `lighthouse`, `dependency-review`, CodeQL (`change-report` pending, not required).
- **PR (FR-25 part 2), open, not merged (Grant merges):** cart, Ask Christian, booking from the cart with partial payment,
  the Worker's amount checks, the 29-column Bookings row, emails, thank-you page, terms, docs. Local before opening: `npm
  run check` green (1,913 + 680 tests), full a11y suite 380 passed, Lighthouse green on `/`, `/designs/51591`, `/cart`,
  `/book`. Its GitHub checks run after this commit; the run's report gives their result.
- Hand check of 5 designs against the export (51591, CRG011, D-32, DC LR-0195, PR-543): all match; in PR #12's body.

### Calls I made

- Tax is rounded per ring and summed; the workshop fee is each design's base price ($249), never taxed.
- "Stones" (how many) became "How many stones"; the budget filter is called "Budget". With a metal or stone type
  chosen, a budget matches when the cheapest chosen combination is under it.
- D-32 shows "$0 to $1,408" (silver is $0 by Grant's Nov 30 call). The workshop page's "about $250" example stays (page copy).
- The template's example catalog filter `size` became `piece-size`: a filter id may no longer equal a price option's id.
- `/cart` is a noindex code page; Lighthouse audits it like `/blocks` (no SEO bar, every other bar unchanged), because
  a noindex page fails Lighthouse's "is crawlable" check by design. On phones the cart link is in the menu panel.
- A card charge of 1 to 49 cents is impossible (PayPal and Stripe minimum): when a certificate would leave that, it
  applies slightly less so the remainder is 0 or at least 50 cents.
- Bookings may give an email or a phone (at least one). Phone only: no customer email; Christian's note says to call.
- Customer emails never repeat what the customer typed (ring sizes stay in Christian's email, the Sheet and the calendar).
- The template's service-picker booking flow keeps its browser tests on a new preview-only page, `/blocks/booking-services`.
- Copy changed to match the new rules: `/questions` "When do I pay?", the workshop page and the booking policy no longer
  say materials are paid at the studio; full payment is required when the first session is 3 days away or less.
- PR 2 was started from PR 1's branch while PR 1's checks ran, then rebased onto `main` after it merged.

### For the template

- The itemized price (`src/catalog/final-price.ts`: materials, a fee per unit, tax on materials at `taxRate`, integer cents).
- Option-aware sorting and filters (`src/blocks/catalog-browse.ts`) and the `budgets` and `cartMax` settings.
- The cart (`src/cart/`, `/cart`, `CartCount`), the form-level `oneOf` (email or phone) rule, and booking from a cart
  with partial payment (`booking.json` `cart`, `payNow`, `cartGiftSplit`, the 29-column Bookings row).
- The owner chat editor's price tools still show totals before tax (`worker/editor/price-impact.ts`, `read-tools.ts`).

| Measure | This run |
|---|---|
| Wall-clock time | about 3 hours 45 minutes to opening PR 2 (19:50 to 23:35), plus its CI |
| Commits | PR #12: 12 on the branch, squashed into 1; PR 2: 18 (this STATUS included) |
| Time in checks | about 2 hours, mostly inside subagents run back to back: `check:fast` before every commit, `check` 4 times, the full a11y suite 5 times (about 10 minutes each), local Lighthouse 4 times |
| Time waiting on CI | 0 idle: PR #12's 11 minutes of CI ran while PR 2's first two tasks were built |

## Record: The launch PR (2026-12-03), moved from STATUS.md unchanged (2026-12-03)

Grant away; one Opus session, superpowers executing the plan inline, one Sonnet subagent for the logo in its own
worktree, then review-code, review-a11y and review-security once on the whole branch.
- **Launch PR, open, not merged (Grant merges after the sandbox walk):** prices to the cent with `check:prices`, final
  wording, calendar, PayPal, gift certificates and redemption switched on, the Christian Tyler Designs line, the logo,
  the change report's design sample, and a fix for the `a11y` test that failed on `main` since #13 (a gift certificate
  message shown twice). GitHub on the last run: `check`, `lighthouse`, `dependency-review`, CodeQL, `change-scope`,
  `change-report` (3m43s, no longer timing out) and Workers Builds pass. `a11y` hit the 10 minute cap on one worker, so
  CI now runs it on two workers, and Grant copied in the three parallel parts (`docs/proposals/ci.yml.proposed`, the
  required check is still `a11y`): about 5 minutes each. One part's runner hung in the build once; re-running it passed.
  The gift certificate's redeem wording (site, emails, PDF) now sends people to checkout on `/book`.

### Calls I made

- The export named in the request (`incoming/airtable/Rings-Export-2026-12-02.csv`) did not exist; the only export is
  `choice-jewelers-catalog/Rings-Export.csv` (Nov 30), copied to that name. 1,244 amounts were rounded (not 1,212);
  none by more than 50 cents.
- Card ranges round their low end down and their high end up to whole dollars (51591 shows $407 to $4,589).
- `check:placeholders` failed on the 14 stock photo uses too; a recorded approval list lets them launch, and any other
  stock photo still fails.
- The privacy page uses the no-tags cookie sentence and no longer mentions Google or Meta tools, because none load.
- The booking block's heading is "Your booking" and the gift card block's "Choose a gift certificate" (the deck has none).
- The logo: `brand.json` points at a WebP stacked lockup (the template accepts only uploads, and the certificate needs a
  raster); the header and footer use the SVGs in `public/brand/`. No web manifest exists, so no 192 and 512 icons.
  There is no 1200x630 file in the set, so the generated `/og.png` now carries the lockup. No email has a logo slot.
- Tests that used the committed settings as their "off" fixture now build their own, so they judge the rules whatever
  the site's switches are.
- Grant's new redeem wording is in `gift-cards.json`; the PDF still fits at full size (two lines). `booking.json`'s
  `giftCardLine` keeps the old words, but this site's cart booking never shows it.

| Measure | This run |
|---|---|
| Wall-clock time | about 1 hour 15 minutes (16:07 to 17:22), CI included |
| Commits | 14 on the branch (this STATUS included) |
| Time in checks | about 25 minutes: `check:fast` before every commit, `check` once, the full a11y suite once (2 minutes locally) and the booking and cart specs 3 times, Lighthouse on 13 pages (7 minutes) |
| Time waiting on CI | about 35 minutes: GitHub queued the first runs late, then one full run (`a11y` 12m42s, `lighthouse` 10m34s) |
