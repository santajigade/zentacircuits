# Free Tools standard (2 tools a day)

The daily task (08:30 IST) builds the rows of docs/tools-plan.csv dated today with status `planned` (2 a day), next to the 2 articles and 1 design (from 18 Dec 2026; owner reduced articles from 3 to 2 a day on 17 Dec 2026), and publishes them the same day.
Quality beats count: if a tool cannot be finished and fully tested in the run, ship one, set the other back to `planned`
with the next free date, and say so in the summary. Never ship a thin or template page. This is what keeps us clear of scaled content.

## Hard rules
- No en or em dashes anywhere. No emojis. Humanized, plain English, short blocks.
- SEO friendly slugs (owner, 14 Dec 2026, from 15 Dec 2026): the tool slug is the focus keyword itself, lowercase and hyphenated, 2 to 4 words where possible (at most 5 words and 40 characters), with no stop words, years or filler, and never a different word than the searcher types ("thermocouple chart" gives `thermocouple-chart`). Rules and exceptions are in the "Slug and file" section of docs/WRITING-GUIDE.md. Fix a planned row whose slug breaks them before building it; never rename a published tool.
- Never rebuild a calculator that zentacalculator.com already has (docs/zentacalculator-urls.txt). Link to it instead.
- One tool, one page, one focus keyword. Never make near duplicate pages for keyword variants (no separate hex to binary page when the number system converter covers it).
- Each tool must do something a basic converter does not: step by step working, a visual (plot, bit grid, diagram), and at least one of: share link, CSV or SVG export, worked example loader.
- Facts in the guide come from real sources, linked as natural text (allowed hosts in scripts/check-content.mjs).
- Prefer instrumentationblog.in among own sites (owner's request, 8 Dec 2026): each new tool page links one matching instrumentationblog.in article in its guide text when one exists, found by a site search and fetched first, with an anchor that describes it.
- Internal links only to live pages (articles with pubDate reached, tools whose `live` date has passed by the go live time).

## Files for a tool with slug X
1. Engine: `src/sim/X.js` (plain JS, no DOM). Reuse `src/sim/boolean.js` and `src/sim/format.js` where it fits.
2. Tests: append a block to `scripts/test-sims.mjs` with textbook or standard test vectors (for example the CRC "123456789" check values, IEEE 754 known bit patterns), round trips on random inputs and edge cases (zero, max, negative, invalid input). Must print `PASS  <name>: ...` and exit 1 on failure.
3. Component: `src/components/tools/<Name>Tool.astro`, dark bench style from `src/styles/tool.css` (classes: tool, t-top, inp, tb, keys, ex, cards, card2, res, meta, err, btns, note). State saved in the URL hash and read back on `hashchange`, so "Try it" links work.
4. Page: `src/tool-pages/X.astro` using `ToolLayout` (props slug, title under 60 characters, description 140 to 160 characters, h1, lead, updated, faq with 4 items). Copy the structure of `src/tool-pages/k-map-calculator.astro`.
5. Register in `src/data/tools.ts`: add to TOOLS with `group`, `live: '<today>T00:00:00+05:30'` (live as soon as it deploys), `short`, `sub`, `blurb`, `icon` (one SVG path, 24 by 24 grid, stroke style) and `fmt` for downloads. Leave its PLANNED row; it hides itself once live.
6. Share image: `npm run build` (scripts/make-featured.mjs) draws `/images/tools/<slug>.png`, 1200 by 630, from the tool's name, `sub`, `group` and `icon` in src/data/tools.ts, and ToolLayout uses it as og:image (owner's request, 17 Dec 2026, so links pasted into WhatsApp and LinkedIn show a picture). Open the PNG and check the title wraps cleanly; keep `sub` short.
7. Mark the row `published` in docs/tools-plan.csv. A row that could not ship moves to the next day with fewer than 2 rows.

## Guide text (below the tool)
Written in plain conversational English and passed through the humanize-writing plugin (`humanize-writing:humanize-writing`) as docs/WRITING-GUIDE.md describes. 600 to 900 words plus the FAQ, built only from the light blocks in `src/styles/guide.css`, never long paragraphs:
- `g-steps` numbered how to use list
- `g-cards` with `g-card c-red|c-blue|c-green|c-amber|c-violet|c-slate` (rows of 2, 3 or 4 cards)
- `g-tabs` with `data-gtabs` for worked examples (2 or 3 tabs), `g-math` for formulas
- `g-try` with `<a class="g-trybtn" data-try href="#...">` loading an example into the tool
- `g-ops` chips for input syntax, `g-quiz` with a details reveal
- at least one worked example whose numbers the engine reproduces, and 3 or more internal links to live articles or tools.
- Inbound link too (added 7 Dec 2026, after electronic-symbols and final-year-projects-for-ece failed Search Console validation with almost no pages linking back to them). Outbound links from the tool page are not enough. The same day a tool goes live, add one natural sentence link to it from an existing live article whose topic genuinely fits (not a forced mention). If no live article fits yet, say so in the day's summary instead of forcing one, and add the link from the next article that does fit.

## Downloads (group downloads)
- The page shows the full content as HTML (indexable) inside an element with `data-print`, plus a download button to `/downloads/X.pdf` (or `.docx`).
- PDF: `PREVIEW=1 npx astro build`, `npx astro preview --port 4321 &`, then `python3 scripts/make-pdf.py X` (add `A4 landscape` for wide charts). Commit the file in `public/downloads/`. Open it and check every page.
- DOCX: build with the docx skill, save to `public/downloads/X.docx`, and check it opens.
- Footer line on every printable page: "ZentaCircuits.com · Free to print and share".
- XLSX (added 8 Dec 2026, owner's request for more genuinely useful free downloads, Excel included): build with the xlsx skill (openpyxl), save to `public/downloads/X.xlsx`, and make it a working tool, not a pasted table: live formulas (lookups, totals, finders) with input cells marked, a short "How to use" sheet, frozen headers, print area and page setup, and the footer line in the page footer. Recalculate it with LibreOffice (`soffice --headless --convert-to xlsx` round trip or the xlsx skill's recalc script) and fail the run on any formula error; spot check at least 10 cells against the engine. A tool with both files passes `fmt: 'PDF+XLSX'` in src/data/tools.ts and `also={{ file: '/downloads/X.xlsx', format: 'XLSX' }}` to DownloadCard.
- Reference tables (pinouts, cable ratings, RTD and thermocouple tables, E series) come only from the primary source named in the plan row (datasheet, standard, NIST, official board docs). Computed tables are generated by the engine and checked against published points in scripts/test-sims.mjs. Never type a pinout or a rating from memory.

## Practice (group practice)
- Real questions with correct, checked answers. Viva and interview pages: 40 or more questions in `g-acc` accordions, grouped by unit. MCQ: 30 or more questions, scored in the browser, each with an explanation.

## Before pushing
- `npm run build` passes (content checks, all engine tests, `scripts/check-tools.mjs`, link check).
- `PREVIEW=1` build, open the tool page at 1366 and 390 wide with Playwright: no console errors, no overflow, the worked example gives the stated answer, every "Try it" button works.

## Order (set by Santaji on 3 Dec 2026)
- 4 to 18 Dec: one Download and one Practice page a day. Solvers and Simulators start on 19 Dec. Follow the dates in docs/tools-plan.csv.
- Changed 8 Dec 2026 (owner: more useful free downloads, Excel or PDF, 2 a day): from 9 Dec both daily tools are Downloads, highest search volume first (pinouts, cable size chart, breadboard diagram, standard resistor values, RTD and thermocouple tables, BOM template), until the download rows run out on 18 Dec. Practice pages follow at 2 a day, then Solvers and Simulators. Follow the dates in docs/tools-plan.csv.

## Reusable parts (build once, then reuse; never copy and paste a whole page)
- Downloads: the first download builds `src/components/tools/DownloadCard.astro` (file name, format, size, pages, a big Download button, "Print this page" button) and every later download reuses it. The HTML version on the page must hold all the content of the file.
- MCQ pages: the first MCQ page builds `src/components/tools/Quiz.astro` (questions passed as data: question, 4 options, answer, explanation; shuffle option, score, review of wrong answers, retry, progress bar, light colours). Every later MCQ page reuses it with its own questions in `src/data/practice/<slug>.ts`.
- Viva and interview pages: the first one builds `src/components/tools/QAList.astro` (search box, unit filter chips, expand all, accordions, light colours). Questions live in `src/data/practice/<slug>.ts`.
- Project lists: the first one builds `src/components/tools/ProjectList.astro` (filter by difficulty and domain, cards with block diagram, parts list and how it works).
- Every practice page still needs its own intro, a "how to prepare" block, worked answers written for that subject, and the FAQ. Questions must be correct: check facts against textbooks and datasheets, never invent part numbers or values.
- Never repeat a question across two pages unless the page genuinely needs it.

## No placeholders (Santaji, 9 Dec 2026)
- Never show "coming soon" or "Soon" items anywhere on the site (menu, hub, pages). AdSense treats them as low value content. Only link and list pages that exist and are live.
