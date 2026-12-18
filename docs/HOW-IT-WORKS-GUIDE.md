# How It Works section

Owner's decision, 18 Dec 2026: a "How It Works" menu with one animated device explainer a day, published at 6:00 AM
India time without asking him. The model page is /how-it-works/dc-motor/. The plan is docs/how-it-works-plan.csv
(one row a day, groups rotating). Quality beats count: if a page cannot pass every gate below, it waits (leave the row
`planned` and move it to the next free date).

## What a page is

One device explained with a live animation the reader controls, so the search phrase "how does a <device> work" is
answered by watching it. Articles teach circuits and components; How It Works pages explain whole devices. Never
publish a How It Works page on a device that already has its own article (check src/content/articles), and never a
near duplicate of another How It Works page.

## Files for a new page (copy the DC motor page for the shape, not the words)

1. Engine `src/sim/<engine>.js`: every number the page and the animation print. Physics or a model fitted to a real
   datasheet or standard fetched in the run (state which in the animation's note). Export the steady state, the time
   step (exact or unconditionally stable), DATA and DEFAULTS. Tests appended to `scripts/test-sims.mjs`: datasheet or
   textbook points, typical, small and large values, and a corner sweep over every slider's extremes (finite,
   physically bounded, energy or charge balance where it applies), like the dcmotor block.
2. Animation `src/components/hiw/<Name>Anim.astro` (model: DCMotorAnim.astro): `<section class="hiw" data-...>` with a
   main canvas marked `data-hiw-hero`, a dark bench card, Pause and Download diagram buttons, 1 to 3 sliders, preset
   buttons, toggles for labels and overlays, live readings through `fmtSI`, a numbered parts list that matches numbered
   markers on the drawing, and a one paragraph note on what is simplified and where the numbers come from. Canvas
   drawing follows the device's real geometry, labels never overlap, and narrow screens (< 560 px) switch to a portrait
   layout. Every control must visibly change the drawing or a reading.
3. Body `src/hiw-pages/<slug>.astro` (loaded automatically by `src/pages/how-it-works/[slug].astro`): see "Content".
4. Data entry in `src/data/howitworks.ts` (HOW_IT_WORKS): slug, name, menuSub (max 40 characters), group, title,
   seoTitle, description, lead, focusKeyword, `live` = today 06:00 India time (`'YYYY-MM-DDT06:00:00+05:30'`), tags,
   toc (ids of the body's h2 plus `references`), references (2 or more, fetched in the run), related (2 to 4 live
   article slugs).
5. Featured and share image: `PREVIEW=1 npx astro build` then `node scripts/make-hiw-image.mjs <slug>`, which writes
   `public/images/how-it-works/<slug>.png` from a real frame of the animation. Look at it.

## SEO rules (title and start of the page)

- H1 (`title`) starts with the search phrase: "How Does a Transformer Work? Working Principle with Animation". Vary
  the second half between pages (with Animation / Explained with a Live Animation / Step by Step), never keyword stuffed.
- `seoTitle` 50 to 60 characters, phrase first. `description` 130 to 160 characters, starts with the phrase or answers it.
- `lead` (the first paragraph under the H1): first sentence is a plain one-line answer that contains the device name;
  second sentence uses "<device> working principle" naturally and says what the reader can do in the animation.
- Slug: plain device name, lowercase, hyphenated, as in the plan.
- One quick answer box (2 to 4 sentences) before the animation, written for a featured snippet.

## Content

- 900 to 1,300 words of prose. Easy, conversational English for students and working engineers; define each term the
  first time; SI units first. Then load the `humanize-writing:humanize-writing` skill and apply it to the wording only.
- Every fact and number from a source opened in this run (datasheet, application note, standard, university page) or
  computed by the engine. Nothing from memory. At least 2 references.
- Required parts, but in an order and with headings that differ from the last 3 published How It Works pages (no fixed
  template): quick answer, the animation with 1 to 3 lines on what to try, a numbered step-by-step of what happens
  inside (matching the numbered parts), a parts table (what it does, what goes wrong), the key formula or relationship
  with one worked example from real datasheet numbers (when the device has one), and practical tips. Choose 1 or 2 of:
  types or variants, comparison with a neighbour device, applications, common faults, how to test it. FAQ only for real
  follow up questions the body does not answer (2 to 4).
- 2 to 4 natural internal links to live articles or tools (use the `links` prop and the `a()` helper), plus the sidebar
  `related` list. Outbound links only in References, to allowed hosts (scripts/check-content.mjs list) or to the
  manufacturer or standards body actually used.
- No em or en dashes anywhere. No emojis. No "coming soon".

## Checks before pushing (all must pass)

1. `npm run build` (simulator tests including the new engine, link check).
2. `PREVIEW=1 npx astro build && node scripts/test-hiw-ui.mjs`: page errors, blank canvas, controls with no effect,
   bad text, sideways scroll on a phone.
3. Screenshots with Playwright at 1280 and 390 px: the full page, the animation after each preset, the menu open on
   desktop and phone, and the share image. Look at every one: no overlapping or clipped labels, nothing cut off, the
   numbers in the readings and the worked example agree.
4. Set the plan row to `published`, commit, push to main, confirm the GitHub Actions deploy succeeded.

## Menu rule

The How It Works menu, the /how-it-works/ hub, the footer link and the sitemap list live pages only. Groups with no
live page are hidden. Groups are HIW_GROUPS in src/data/howitworks.ts; keep their ids.
