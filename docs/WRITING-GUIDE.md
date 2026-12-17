# ZentaCircuits writing guide

Rules for every article. The build (`npm run build`) enforces many of them and must pass before anything is pushed.

## Daily volume (owner, 17 Dec 2026)

From 18 Dec 2026 the daily run publishes 2 articles (was 3), 2 tools and 1 design walkthrough (docs/DESIGNS-GUIDE.md, docs/designs-plan.csv). docs/content-plan.csv was re-dated to 2 rows a day on 17 Dec 2026.

## Content quality rules (owner, 9 Dec 2026; apply to every article from 10 Dec 2026)

These rules win over anything else in this guide that disagrees with them.

1. Rotate structure. Never use one fixed template. Before writing, read the `##` headings of the last 6 published articles and pick a different shape: explainer, deep analysis, Q and A, timeline, comparison, data led, or a story that ends on what to do. Record it in the frontmatter as `shape: explainer | deep-analysis | q-and-a | timeline | comparison | data-led | story`. No two articles in one run share the same section order.
2. Vary these every time: the number of `##` sections (2 to 6), the heading style (statements, questions, names), the intro length, where the table sits (not always first), and how the article ends. Record the ending as `ending: advice | decision-table | faq | outlook | checklist`, and rotate it: never the same ending as the article published just before, nor as another article in the same run.
3. FAQ only when readers have real follow up questions that the body does not answer. Most articles have none, so leave `faq` out unless it earns its place (at most 4).
4. No thin content. Every article adds original value: practical steps, our own analysis, worked examples, a chart or table built from real data or the simulator engine. Never just restate a source.
5. Length 1,000 to 1,300 words of prose, filled with facts from sources read in this run. Never pad or repeat.
6. Every fact, number and quote comes from a source opened (fetched and read) in this run, or is computed by code from such facts. Nothing invented, nothing from memory.
7. Publish fewer rather than weaker. If a topic cannot be done well today (thin sources, a lab that fails its gate), skip it: leave the row `planned`, move it to the next free date and say so in the summary.
8. No em dash or en dash characters anywhere.

The content check enforces the measurable parts for articles dated 10 Dec 2026 or later: prose length, 2 to 6 `##` sections, `shape` and `ending` present, same day articles differing in shape, ending and layout (section count plus where the first table, the simulator and the worked example sit), the ending rotating from the previous day's last article, and an `ending: faq` article actually having FAQ items.

## Site and owner

- Site: https://zentacircuits.com, a free electronics learning site where each topic has a live browser simulator.
- Author: `santaji-gadepatil` (B.E. Electronics and Telecommunication, industrial process instrumentation).
- Audience: engineering and diploma students (largest group in India), hobbyists, technicians and working engineers.
- Tagline: Learn electronics. Run the circuit. See it work.

## Hard rules

1. Never use an em dash or en dash anywhere (text, titles, alt text, captions, figures). Hyphens inside words are fine. Use a minus sign (−) in formulas.
2. Length: 1,000 to 1,300 words of prose for articles from 10 Dec 2026 (the checker counts body prose without tables, figures, components and maths). Never pad or repeat to reach it. Older articles keep the old 1,200 word minimum.
3. Facts must come from real sources. Every number in a worked example, table or caption must be computed by code (the simulator engine or a short Node script), never guessed.
4. References: at least 3, each a real page with a working URL (datasheets from TI, Nexperia, Vishay, onsemi; OpenStax; All About Circuits; publisher pages of standard textbooks). Fetch each URL to confirm it exists before using it.
5. Outbound links: only natural text hyperlinks on relevant words inside sentences, never link boxes or lists of links. Two kinds are allowed:
   - Own sites, 2 or 3 per article where relevant: zentacalculator.com, zentaengineering.com, instrumentationblog.in, kleevme.ae, kleevusa.com. For zentacalculator.com use only URLs in `docs/zentacalculator-urls.txt`; confirm other own-site pages exist with a fetch or search.
   - Prefer instrumentationblog.in (owner's request, 8 Dec 2026). Every new article includes at least one natural text link to a matching instrumentationblog.in article whenever one exists, and it is the first own-site link you choose. Find it with a web search limited to instrumentationblog.in, fetch it to confirm it is live and covers what the sentence says, and write an anchor that describes that article (for example "SEPIC design guide", not a bare keyword). Use the `https://www.instrumentationblog.in/` form of the URL. Skip it only when no article on the site fits the topic. Keep the total own-site links at 2 or 3.
   - High-authority sources, 2 to 4 per article: semiconductor makers' datasheets and application notes (TI, Analog Devices, NXP, Nexperia, onsemi, ST, Infineon, Microchip, Vishay and similar), standards bodies (IEEE, IEC, NIST, BIS), university and government sites (.edu, .gov, .ac.in, NPTEL), OpenStax, Wikipedia, All About Circuits. Link the exact page that supports the sentence, and fetch it first to confirm it exists. The allowed host list is in `scripts/check-content.mjs`; add a host there only if it is a genuine primary or authoritative source.
   Never link to direct competitors' tutorial pages, forums, or low-quality blogs.
6. Internal links: 2 or 3 natural links to related ZentaCircuits articles. In body text, link only to articles that are already live or publish at the same time; never from a live article's body to a future one (the link check would fail). `prev`/`next` may point at future articles: the page shows them only once the target is live. Set `prev` and `next` so articles in a cluster form a chain, and update the neighbouring article's `prev`/`next` to point back.
   - Also check whether any recent Free Tools page (docs/tools-plan.csv, status published) fits a natural mention in today's article, and link to it the same way (added 7 Dec 2026, see docs/TOOLS-GUIDE.md). A tool page with almost no articles linking to it is a real reason Google has given for not indexing one.
7. Never change the slug of a published article.

## Coverage (owner's request, 9 Dec 2026)

Every subcategory in `src/data/categories.ts` must have at least one article, so no topic page shows "coming soon". The plan rows from 12 to 30 Dec fill every empty subcategory once. When adding new plan rows later, check for empty subcategories first.

Hidden categories first (owner's request, 10 Dec 2026): categories with no article yet are hidden from the menu, footer, homepage and routes. When choosing or reordering articles, first give every hidden top level category at least one article, before adding a second article to a category that is already live. The plan was reordered on 10 Dec so that Projects, VLSI and Measurement (11 Dec), PCB and Design, Embedded and Signals and Control (12 Dec) and Communication (13 Dec) each get their first article. If one of those rows has to move, move it to the next day, ahead of rows for categories that are already live.

## Slug and file

- The slug is the exact focus keyword from `docs/content-plan.csv`, lowercase, words joined by hyphens, apostrophes removed (de morgan's law → `de-morgans-law`). Max 40 characters and 4 words. No filler words or years.
- SEO friendly slugs (owner's request, 14 Dec 2026; applies to every article and tool from 15 Dec 2026). Before writing any page, check its slug against the focus keyword and fix it if needed:
  - Built from the focus keyword itself, in the same words and order, lowercase, joined by hyphens, apostrophes removed. A word the searcher types (chart, table, pinout, calculator) is never swapped for a different one: the keyword "thermocouple chart" gives `thermocouple-chart`, not `thermocouple-table`.
  - Short and readable: 2 to 4 words where possible, at most 5 words and 40 characters. No stop words (the, a, of, and, for), no years, dates, numbers that will age, IDs or filler such as "guide", "basics", "tutorial", "online", "free".
  - Only letters, digits and single hyphens. No underscores, capitals, double hyphens or a trailing hyphen.
  - The one allowed exception is a slug that would equal a category or subcategory slug (the build forbids that): then add one meaningful word, never filler.
  - If the plan's `url` breaks these rules, correct the plan row before building and say so in the summary. Never change the slug of a page that is already published (that needs a 301 in public/.htaccess and the owner's say).
- Logic gate articles use the pattern `<gate>-gate-digital-electronics` (for example `/digital/and-gate-digital-electronics/`), as chosen by the owner. Other topics use the plain keyword unless the plan says otherwise. The plan's `url` column is always the final word.
- If a published URL ever changes, add a `Redirect 301` line to `public/.htaccess`.
- URL is `/<category>/<slug>/`. The file goes in `src/content/articles/<category>/<subcategory>/<slug>.mdx`.
- The slug must not equal a category or subcategory slug (see `src/data/categories.ts`).

## Frontmatter

Copy the shape of a recent article, for example `src/content/articles/analog/diode-circuits/smoothing-capacitor.mdx`.

- `title`: at most 70 characters, contains the focus keyword, in the pattern `<Keyword>: <three things it covers>`.
- `seoTitle`: a slightly fuller variant for the browser tab.
- `description`: 110 to 160 characters, contains the focus keyword, says what the reader gets.
- `focusKeyword`: exactly as in the plan (it must appear in title, description and slug).
- `pubDate`: `'YYYY-MM-DDT00:00:00+05:30'` for the plan date, which is the day the article is written. Articles are written at 08:30 IST and go live as soon as they are pushed to main (the push triggers the deploy). A future-dated article stays hidden until its date.
- `readMinutes`: words / 110, rounded (usually 11 to 13).
- `simulator`: the anchor id of the simulator heading, for example `and-gate-simulator` for `## AND gate simulator`.
- `shortAnswer`: 2 or 3 sentences that answer the search directly (featured snippet target).
- `featured`: kicker (category name), line1 (keyword in title case), line2 (short subtitle), art (a key in `scripts/make-featured.mjs`; add a new ART entry for new visual themes).
- `image.alt`: describes the featured image.
- `prerequisites`: 1 or 2 existing articles.
- `learn`: 5 bullet points.
- `interview`: 5 or 6 questions with model answers (viva and interview style).
- `faq`: optional, at most 4. Only real follow up questions that the body does not answer. Most articles have none.
- `shape` and `ending`: required from 10 Dec 2026 (see Content quality rules).
- `references`: 3 or more, with URLs.

## Body structure: vary it (from 7 Dec 2026, owner's request)

Every article gets its own structure. No fixed template, no repeated run of section headings. Up to 7 Dec every article used the same skeleton (What is, How it works, Formulas, Simulator, Worked example, Quick check, Applications, Design steps, Common mistakes). That reads as scaled content, so it stops here.

### What every article must still contain

These are content requirements, not sections. Put each where it serves the topic best, under a heading written for this article:
- A direct definition of the keyword in the first 100 words, so the short answer and the page agree.
- Figures: 3 to 5 original images (see Figures), at least one a chart or table from real data.
- At least one table (formulas, comparison, datasheet values or measurements).
- At least one `<Callout type="insight">` or `type="warning"`.
- The simulator, with 2 or 3 sentences telling the reader exactly what to try. Its heading text is free, but the frontmatter `simulator` value must equal that heading's anchor id (lowercase, spaces to hyphens, punctuation removed).
- One `<WorkedExample>` with numbers computed by code (see "Worked example layout").
- One practical angle from real work (bench testing, industrial use, datasheet reading).

### Optional blocks: choose, do not collect

`<QuickCheck>`, `<Steps>` (design or test procedure), `<Mistakes>`, an applications list and a bench testing section are optional. Use only the ones that genuinely fit the topic, usually two or three of them, and place them where they help, not always at the end. Steps take `{ t, d }` objects and Mistakes take `{ m, fix }` objects; plain strings render empty rows and the content check refuses them.

### How to pick the shape

Before writing, read the `##` headings of the last 6 published articles (`grep "^## " src/content/articles/**/*.mdx`) and of the other articles written in the same run, then choose a shape that fits this topic and differs from them. Examples of shapes:
- Problem first: start from what goes wrong on the bench (chatter, drift, hum), then the circuit that fixes it.
- Design walkthrough: a spec at the top, then build the circuit decision by decision, with the simulator as the check.
- Derivation first: for formula heavy topics, derive step by step, then test the result in the lab.
- Comparison: two or three circuits or parts side by side, with a decision table.
- Measurement led: what you see on the scope or meter, then why.
- Troubleshooting: symptoms, causes and fixes, built around the lab.
- Question led: sections that answer the real questions people search, in their words.

Also vary the details: the opening (a bench scene, a number, a question, a failure, a plain definition), where the worked example and simulator sit, heading wording (no "Applications of the X", "X formulas", "X simulator" by default), and the mix of lists, tables and prose. Headings should say something specific ("Why 0.5 V of noise flips the output six times") rather than a stock label ("How it works").

The content check enforces this: an article dated 8 Dec 2026 or later may share at most 2 `##` headings with any other article once the focus keyword and filler words are taken out ("Applications of the comparator circuit" and "Applications of the Schmitt trigger" count as the same heading). Frontmatter sections that the page layout shows (short answer, learn, interview, FAQ, references) stay as they are.

MDX imports use `'../../../../components/...'`.

### Presenting the text: no walls of prose (owner's request, 17 Dec 2026)

The owner found long runs of grey paragraphs hard to scan (key numbers buried in sentences, definitions halfway through paragraphs, formulas typed inline). Every article from 18 Dec 2026 uses these three tools where the content fits:
- Comparison cards (`src/components/mdx/Cards.astro`) for parallel items: three sensors, three switch states, the parts of a system. Each card has a title `t`, a one line definition `d`, an optional colour `c` (blue, red, green, violet, amber, slate) and 2 to 5 `specs` rows of `[label, value]`. Then the prose explains only what the cards cannot. Use cards only where the items really are parallel, not in every section, so articles do not take on a template look. Card text does not count as prose words. Keep `<` and `>` out of the props.
  ```mdx
  import Cards from '../../../../components/mdx/Cards.astro';
  <Cards items={[
    { t: 'NTC thermistor', c: 'blue', d: 'A resistor that drops in value as it warms.', specs: [['R at 25 °C', '10 kΩ'], ['B25/85', '3977 K']] },
    { t: 'LM35', c: 'green', d: 'A small chip that gives you a voltage.', specs: [['Scale factor', '10 mV per °C']] },
  ]} />
  ```
- Display formulas: every equation a reader may want to copy or check goes in its own `$$ ... $$` block on separate lines (rendered in a boxed panel), never typed inline in a sentence. Short relations inside a sentence (V = IR, ma × Vdc) may stay inline.
- Bold lead-ins: when a section covers several separate points, start each short paragraph with a bold label that names its point (`**RTD: how you read it.**`, `**Over modulation.**`), so a reader can skim the labels. Keep paragraphs to 2 or 3 sentences.

### Worked example layout (from 3 Dec 2026, owner's request)

The owner found the old Callout worked examples hard to read: long equations inside numbered sentences, wrapping across lines. Every worked example now uses `src/components/mdx/WorkedExample.astro`, which lays it out in four clear sections: Given (a table of quantity and value), Find (a list), Solution (numbered step cards, each with a short title, at most one sentence, and typeset equations) and Answer (a green results table). The content check refuses an article from 3 Dec 2026 without it, or with `<Callout type="example">`.

```mdx
import WorkedExample from '../../../../components/mdx/WorkedExample.astro';

<WorkedExample
  given={[['Source V1', '12 V'], ['R1 (V1 to node A)', '1 kΩ'], ['R3 (node A to ground)', '2.2 kΩ']]}
  find={['Node voltage VA', 'The three branch currents']}
  steps={[
    { t: 'Write KCL at node A', d: 'Take every branch current as flowing into A.', math: '\\frac{12 - V_A}{1\\,\\text{k}\\Omega} + \\frac{9 - V_A}{1.5\\,\\text{k}\\Omega} = \\frac{V_A}{2.2\\,\\text{k}\\Omega}' },
    { t: 'Find the branch currents', math: ['I_1 = 3.514\\,\\text{mA}', 'I_2 = 342.9\\,\\mu\\text{A}'] },
  ]}
  answer={[['VA', '8.486 V'], ['I1', '3.514 mA']]}
  note="One sentence that interprets the result, if it adds something."
/>
```

Rules:
- Given: one quantity per row, the value short (`'12 V'`, `'1 kΩ'`), the label saying what it is (`'R1 (V1 to node A)'`). Never a sentence in a value.
- Find: 2 to 4 short items.
- Steps: 4 to 7. `t` is a short title ("Solve for VA"). `d` is optional, one sentence under 20 words. `math` is LaTeX (backslashes doubled inside the JS string); give an array for several equations, one relation per line, each short enough for a phone (about 30 rendered characters). Never put two equations on one line or an equation inside `d`.
- Answer: the final values as label and value rows; `note` is optional, one sentence.
- Never put `<` or `>` characters inside the props (the word counter strips tags). Write "below" or "above" instead.
- On a phone an equation has about 280 px. Keep each line short: name intermediate results (R1 ‖ R2 = 2.222 kΩ) on their own line, and leave units out of long fractions when the step's sentence says which units are used. `npm run test:ui` fails any page where a worked example equation does not fit at 390 px, and you must still look at it in the preview at 390 px.
- Avoid LaTeX spacing commands such as `\\;` inside the strings; use separate lines instead.

## Writing style

- Humanized, plain English. Short sentences (under 25 words), short paragraphs (2 or 3 sentences).
- Conversational and student friendly (from 4 Dec 2026, owner's request): write the way a good lab teacher explains at the bench. Talk to the reader as "you", use everyday words before technical ones, define every term the first time it appears, and keep one idea per sentence. Engineers should still find it precise; nobody should need a dictionary.
- Every article and tool guide goes through the humanize-writing plugin (owner's decision, 7 Dec 2026). After drafting, load it with the Skill tool (`humanize-writing:humanize-writing`) and follow its steps over the body, short answer, FAQ, interview answers and tool guide text:
  - Its first rule is ours too: add nothing. No new facts, numbers, examples, steps or claims in the humanize pass, and no claim made stronger than the draft made it. Facts, figures, links, code, LaTeX, MDX components and their props stay exactly as they are.
  - Edit as its "Articles" row says: cut signposting ("In this article we will"), an intro that announces and a conclusion that restates, a summary line closing each section, inflated significance. Technical parts (steps, tables, formulas, warnings) follow its "Technical" row: keep every step, condition and value, drop decoration.
  - Body headings should not default to questions. Keep question form for the FAQ and interview lists. Mix heading styles across articles (statements, questions, names) as the Content quality rules say.
  - Remove stock AI phrasing ("delve", "crucial", "in today's world", "it is important to note", "plays a vital role") and do not add roughness to look human.
  - Finish with its two way check against the draft: nothing added, nothing dropped.
- Explain from the reader's point of view: what they see, measure or calculate.
- SI units with a space (12 V, 470 µF, 1.59 kHz). Use × for multiplication in prose.
- No emoji, no hype words, no "In this article we will".
- Include one practical angle from real work (bench testing, industrial use, datasheet reading) in every article.

## Simulators

- Every article embeds a live simulator. Reuse an existing lab where the plan says Ready:
  - `src/components/sims/BuckSim.astro` (buck, boost; engine `src/sim/buck.js`)
  - `src/components/sims/RectSim.astro` (rectifiers, smoothing, Zener, voltage doubler and Cockcroft-Walton multiplier modes `cw` and `fwd`; engine `src/sim/rectifier.js`)
  - `src/components/sims/RLCSim.astro` (series RC, RL, RLC, time and frequency; engine `src/sim/rlc.js`)
  - `src/components/sims/LogicSim.astro` (gates, NAND builds, timing; engine `src/sim/logic.js`)
  - `src/components/sims/SeqSim.astro` (sequential logic lab: SR NOR and NAND latches, gated SR, D latch, SR, D, JK and T master slave flip flops, gate level timing; engine `src/sim/seq.js`; props `mode`, `phase`)
- Where the plan says Extend or New, build it in that run before writing. A lab must be deep: several parameters, a multi-channel scope or plot with draggable cursors, readouts, a "Theory vs simulated" table that checks the simulation against textbook formulas, CSV export, copy link (URL hash), full screen, works on mobile. Copy the style block and patterns from an existing lab.
- Engines are plain JS in `src/sim/` shared with Node. Add accuracy cases to `scripts/test-sims.mjs` for every new mode; they must pass with tight tolerances.

### Simulator correctness gate (mandatory, no exceptions)

A simulator ships only when all of these pass. If one cannot be made to pass, do not publish the article that day.

1. **Physics against theory.** `scripts/test-sims.mjs` has cases for every mode at typical values, at small and large values, and a corner sweep over the extremes of every slider (like the RLC lab sweep) that proves every output stays finite and physically bounded. Theory formulas must be the right ones for the case shown (for example the half wave PIV with ripple is Vm(1 + e^(−1/2fRC)), not 2Vm).
2. **Stable numerics.** Linear circuits use an exact or unconditionally stable method (matrix exponential, implicit or analytic), never a plain explicit step that can blow up at extreme R, L or C. Nonlinear circuits use step control or substeps proven by the corner sweep.
3. **Every control does something visible.** Each slider, checkbox and option button must change the plot, a readout or a table on at least one tab. A control that only applies in some modes is disabled with a tooltip in the others, or switches to the tab where it acts. Plots keep fixed axes (or stepped 1, 2, 5 scales) so a change moves the curve, not just the axis labels.
4. **Numbers read correctly.** Use the shared formatter `fmtSI` from `src/sim/format.js` for every number. No NaN, undefined, Infinity or "1000.0 m" style values anywhere, and no words in labels that read like software errors.
5. **Browser test.** Run `npm run test:ui` (or `PREVIEW=1 npx astro build` then `node scripts/test-sim-ui.mjs`). It loads every simulator page on desktop and phone, moves every control to its extremes, and fails on page errors, blank plots, controls with no effect, bad numbers, failing theory rows and sideways scrolling on a phone. It must report all pages passed.
6. **Look at it.** Screenshot each new or changed simulator on desktop and at 390 px width and look at every screenshot: labels not clipped or overlapping, legends readable, nothing cut off.

## Figures

- Save as SVG in `public/images/figures/<slug>-<what>.svg`. The build converts them to WebP. Reference the `.webp` path with `width` and `height` equal to twice the SVG viewBox size, plus descriptive `alt` and a `figcaption` starting `Figure N.`
- Waveforms and graphs must come from the simulator engines (see `scripts/figs-rect.mjs`, `scripts/figs-rlc.mjs`, `scripts/figs-logic.mjs`; add a block or a new script). Circuit diagrams are hand-drawn SVG in the existing style (white background, #0F172A strokes, #BE123C labels, Open Sans).
- Render every new SVG to PNG and look at it before using it. Fix overlaps, clipped labels and wrong symbol directions.

### Logo on every figure (from 3 Dec 2026, owner's request)

Every circuit diagram, chart and other figure carries the ZentaCircuits logo (the IC chip mark and the wordmark) in its bottom right corner. Use `brand(W, H)` from `scripts/fig-brand.mjs`, never a hand-drawn copy:
- White diagrams: make the diagram helper add a 26 px strip under the drawing and put `brand(w, h + 26)` in it, as `svg()` in `scripts/figs-network.mjs` does. The figure is then `w × (h + 26)`, so the img `width` and `height` are `2w` and `2(h + 26)`.
- Dark charts: `brand(W, H, { dark: true })` at the end of the chart SVG, as `chart()` in `scripts/figs-network.mjs` does. Keep the bottom right corner below the x axis free of labels.
- When adding to an older figure script (figs-rect, figs-rlc, figs-logic, figs-dc and others), import `brand` and add it to that script's `svg` and `chart` helpers the same way. Re-running an older script re-draws its older figures too: then update the img sizes in those articles, which the content check verifies.
- The content check refuses an article from 3 Dec 2026 whose figures lack the logo, and any article whose img `width` and `height` are not twice the SVG viewBox.
- Look at the corner in the PNG render: the logo must not touch any label, line or curve.

## Before pushing

1. `npm run build` passes (content check, simulator tests, featured images, link check). The content check also enforces the WorkedExample component and the figure logo for articles from 3 Dec 2026.
2. Run `npm run test:ui`; every simulator page must pass. Then preview with `npx astro preview`, take Playwright screenshots of each new simulator and figure and look at them; there must be no page errors.
3. Update `docs/content-plan.csv` status to `published` for the rows done.
4. Commit with a clear message and push to `main`. The push deploys the site; confirm the GitHub Actions run succeeded.

## Free tools (/tools/)
- Live tools: /tools/truth-table-generator/, /tools/boolean-algebra-calculator/, /tools/k-map-calculator/. Digital logic articles (Boolean algebra, K maps, SOP and POS, combinational circuits) should link to the matching tool once in the body, naturally.
- A tool joins the menu and sitemap only through src/data/tools.ts, and only once it is built and tested. Tool pages carry 600 to 900 words of guide text plus an FAQ (checked by scripts/check-tools.mjs).
- From 4 Dec 2026 the daily task also builds 2 tools a day from docs/tools-plan.csv, following docs/TOOLS-GUIDE.md. Tool pages live in src/tool-pages/ and go live when the `live` date in src/data/tools.ts has passed.
