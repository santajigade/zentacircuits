// Builds public/downloads/mini-project-report-format.docx, the editable mini project report template, from the same
// sections, front pages, tables and formatting rules the tool page shows (src/sim/mini-project-report-format.js).
// Uses the `docx` npm package (installed globally on the build machine, not a site dependency):
//   NODE_PATH="$(npm root -g)" node scripts/make-mini-project-docx.mjs
// The browser fills the [PLACEHOLDER] text later, so each placeholder must stay inside one text run, and every member,
// part and test placeholder row must be its own paragraph or table row (the tool drops the unused ones).
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { SECTIONS, CHAPTERS, PAGES, FORMAT, CHECKS, MAP, EXAMPLES, MAX_TEAM, MAX_BOM, MAX_TESTS, memberPh, bomPh, testPh, budget } from '../src/sim/mini-project-report-format.js';

let D;
try { D = createRequire(import.meta.url)('docx'); } catch { D = createRequire(join(execSync('npm root -g').toString().trim(), 'x'))('docx'); }
const { Document, Packer, Paragraph, TextRun, AlignmentType, HeadingLevel, Footer, PageNumber, NumberFormat, TableOfContents,
  Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType, PageBreak, LevelFormat, TabStopType } = D;

const FONT = 'Times New Roman', GREY = '6B7280';
const LEFT = 1701, OTHER = 1417; // 3 cm and 2.5 cm in DXA
const W = 11906 - LEFT - OTHER; // A4 text width
const P = (text, o = {}) => new Paragraph({ alignment: o.align ?? AlignmentType.JUSTIFIED, spacing: o.spacing, keepNext: o.keepNext,
  children: [new TextRun({ text, bold: o.bold, italics: o.italics, size: o.size, color: o.color, allCaps: o.caps })] });
const C = (text, o = {}) => P(text, { ...o, align: AlignmentType.CENTER });
const gap = (n = 1) => Array.from({ length: n }, () => new Paragraph({ children: [] }));
const brk = () => new Paragraph({ children: [new PageBreak()] });
// Grey italic guidance the team deletes before printing.
const guide = (label, text) => new Paragraph({ alignment: AlignmentType.LEFT, spacing: { after: 80, line: 276 },
  border: { left: { style: BorderStyle.SINGLE, size: 12, color: '0F766E', space: 6 } },
  children: [new TextRun({ text: `${label}: `, bold: true, italics: true, color: GREY, size: 21 }), new TextRun({ text, italics: true, color: GREY, size: 21 })] });
const bullet = (text) => new Paragraph({ numbering: { reference: 'tips', level: 0 }, spacing: { after: 40, line: 276 },
  children: [new TextRun({ text, italics: true, color: GREY, size: 21 })] });
const H1 = (text, pageBreak = true) => new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: pageBreak, children: [new TextRun(text)] });
const H2 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(text)] });
const front = (text) => new Paragraph({ style: 'FrontTitle', children: [new TextRun(text)] });
const write = (text = 'Start writing here.') => P(text, { color: '374151' });
const caption = (text, keepNext = false) => new Paragraph({ style: 'Caption', keepNext, children: [new TextRun(text)] });
const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const noBorders = { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none };
const thin = { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' };
const cellBorders = { top: thin, bottom: thin, left: thin, right: thin };

// A table; a cell is text, or { t, bold, align } for the total row.
function table(widths, rows, head = true) {
  return new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: widths,
    rows: rows.map((r, i) => new TableRow({ tableHeader: head && i === 0, cantSplit: true, children: r.map((c, j) => {
      const cell = typeof c === 'string' ? { t: c } : c;
      return new TableCell({ width: { size: widths[j], type: WidthType.DXA }, borders: cellBorders,
        shading: head && i === 0 ? { type: ShadingType.CLEAR, color: 'auto', fill: 'F1F5F9' } : undefined,
        margins: { top: 60, bottom: 60, left: 100, right: 100 },
        children: [new Paragraph({ spacing: { line: 276, after: 0 }, alignment: cell.align ?? AlignmentType.LEFT,
          children: [new TextRun({ text: cell.t, bold: cell.bold || (head && i === 0), size: 22 })] })] });
    }) })) });
}
// Signature blocks: "a|b|c||d|e" is a left block and a right block.
function sign(spec) {
  const blocks = spec.split('||').map((b) => b.split('|'));
  const lines = (b, right) => b.map((t, i) => new Paragraph({ alignment: right ? AlignmentType.RIGHT : AlignmentType.LEFT, spacing: { after: 0 },
    children: [new TextRun({ text: t, bold: i === 0 && !t.endsWith(':') })] }));
  if (blocks.length === 1) return [...gap(1), ...lines(blocks[0], false)];
  const w = [W / 2, W / 2];
  return [...gap(2), new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: w, borders: noBorders,
    rows: [new TableRow({ children: blocks.map((b, i) => new TableCell({ width: { size: w[i], type: WidthType.DXA }, borders: { top: none, bottom: none, left: none, right: none }, children: lines(b, i === 1) })) })] })];
}
// One member per paragraph on the title page, so unused members can be dropped as whole paragraphs.
const teamParas = () => Array.from({ length: MAX_TEAM }, (_, k) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40 },
  children: [new TextRun({ text: memberPh(k + 1, 'NAME'), bold: true, size: 26 }), new TextRun({ text: '   Roll No. ', size: 24 }), new TextRun({ text: memberPh(k + 1, 'ROLL'), size: 24 })] }));
// One member per table row in the declaration.
const teamSign = () => [...gap(1), table([W - 2400 - 2600, 2400, 2600], [['Name', 'Roll No.', 'Signature'],
  ...Array.from({ length: MAX_TEAM }, (_, k) => [memberPh(k + 1, 'NAME'), memberPh(k + 1, 'ROLL'), ''])])];
// One of the filled front pages, from the same line list the tool previews.
function page(id) {
  const out = [];
  let titled = false;
  for (const [k, t] of PAGES.find((p) => p.id === id).lines) {
    if (k === 'title') titled = true;
    if (k === 'gap') out.push(...gap(1));
    else if (k === 'title') out.push(id === 'cover' ? C(t, { bold: true, size: 32, caps: true, spacing: { before: 120, after: 240 } }) : front(t));
    else if (k === 'big') out.push(C(t, { bold: true, size: 26 }));
    else if (k === 'small') out.push(C(t, { italics: true, size: 22 }));
    else if (k === 'logo') out.push(C('[ Place the college logo here ]', { color: GREY, size: 20 }));
    else if (k === 'team') out.push(...teamParas());
    else if (k === 'team-sign') out.push(...teamSign());
    else if (k === 'sign') out.push(...sign(t));
    else out.push(id === 'cover' || !titled ? C(t) : P(t, { spacing: { line: 360, after: 160 } }));
  }
  return out;
}
const sec = (id) => SECTIONS.find((s) => s.id === id);
const help = (s) => [guide('What goes here', s.what), guide('Example', s.sample), ...s.tips.map(bullet)];
const box = (text) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 60 }, keepNext: true,
  border: { top: thin, bottom: thin, left: thin, right: thin }, children: [new TextRun({ text, color: GREY })] });

// ---------- Front matter ----------
const cover = [
  ...page('cover'),
  ...gap(1),
  P('Template from ZentaCircuits.com · Free to print and share. Replace every [PLACEHOLDER] (or fill them all at once on zentacircuits.com/tools/mini-project-report-format/), delete unused member rows and the grey guidance, then right click the contents and choose Update Field.', { italics: true, color: GREY, size: 18, align: AlignmentType.CENTER }),
];
const frontMatter = [
  ...page('cert'), brk(),
  ...page('decl'),
  H1('Acknowledgement'), ...help(sec('ack')), write(),
  H1('Abstract'), ...help(sec('abstract')), write(), P('Keywords: [keyword 1], [keyword 2], [keyword 3], [keyword 4]', { bold: true }),
  H1('Contents'), guide('How to update', sec('contents').sample),
  new TableOfContents('Contents', { hyperlink: true, headingStyleRange: '1-2' }),
  H1('List of figures'), guide('What goes here', 'Every figure with its number, caption and page. In Word: References, Insert Table of Figures, caption label Figure.'),
  table([1500, W - 1500 - 1000, 1000], [['Figure', 'Caption', 'Page'], ['Fig 3.1', 'Block diagram of the project', '6'], ['Fig 3.2', 'Circuit diagram', '7'], ['Fig 5.1', 'Photo of the working prototype', '15']]),
  H1('List of tables'), guide('What goes here', 'Every table with its number, caption and page. In Word: References, Insert Table of Figures, caption label Table.'),
  table([1500, W - 1500 - 1000, 1000], [['Table', 'Caption', 'Page'], ['Table 4.1', 'Components and cost', '10'], ['Table 5.1', 'Test results against the objectives', '14']]),
  H1('List of abbreviations'), guide('What goes here', 'Each short form with its full form, in alphabetical order. Leave this page out if your report has none.'),
  table([2200, W - 2200], [['Abbreviation', 'Full form'], ['BCD', 'Binary coded decimal'], ['IC', 'Integrated circuit'], ['IR', 'Infrared']]),
];

// ---------- Chapters ----------
const bomTable = () => [
  caption('Table 4.1 Components and cost', true),
  table([700, W - 700 - 900 - 1500 - 1600, 900, 1500, 1600], [
    ['No.', 'Component', 'Qty', 'Rate', 'Amount'],
    ...Array.from({ length: MAX_BOM }, (_, k) => [String(k + 1), bomPh(k + 1, 'NAME'), bomPh(k + 1, 'QTY'), bomPh(k + 1, 'RATE'), bomPh(k + 1, 'AMOUNT')]),
    ['', { t: 'Total', bold: true }, '', '', { t: '[TOTAL COST]', bold: true }],
  ]),
  guide('Rule', 'Table captions go above the table. Keep the bills: the total should match what the team spent.'),
];
const testTable = () => [
  caption('Table 5.1 Test results against the objectives', true),
  table([600, W - 600 - 2000 - 2000 - 1300, 2000, 2000, 1300], [
    ['No.', 'Test', 'Target', 'Measured', 'Result'],
    ...Array.from({ length: MAX_TESTS }, (_, k) => [String(k + 1), testPh(k + 1, 'NAME'), testPh(k + 1, 'TARGET'), testPh(k + 1, 'MEASURED'), testPh(k + 1, 'RESULT')]),
  ]),
  guide('Rule', 'One row for each objective in Chapter 1. Give units with every value and explain any failed test in 5.3.'),
];
const body = [];
CHAPTERS.forEach((ch, i) => {
  body.push(H1(`Chapter ${ch.n}: ${ch.title}`, i > 0), ...help(ch));
  ch.subs.forEach((s, j) => {
    body.push(H2(`${ch.n}.${j + 1} ${s}`));
    if (ch.n === 3 && j === 0) body.push(write(), box('[ Insert the block diagram here ]'), caption('Fig 3.1 Block diagram of the project'),
      guide('Rule', 'Figure captions go below the figure. Numbering restarts in each chapter: Fig 3.1, Fig 3.2, then Fig 4.1.'));
    else if (ch.n === 3 && j === 1) body.push(write(), box('[ Insert the circuit diagram here ]'), caption('Fig 3.2 Circuit diagram'));
    else if (ch.n === 3 && j === 2) body.push(write(),
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 120 }, tabStops: [{ type: TabStopType.RIGHT, position: W }],
        children: [new TextRun({ text: 'I = V / R', italics: true }), new TextRun({ text: '\t(3.1)' })] }),
      guide('Rule', 'Equations are centred and numbered (3.1), (3.2) at the right margin.'));
    else if (ch.n === 4 && j === 0) body.push(...bomTable());
    else if (ch.n === 4 && j === 3) body.push(guide('Example', 'Member 1: sensor stage and soldering. Member 2: counter and display. Member 3: enclosure, testing and report.'), write());
    else if (ch.n === 5 && j === 1) body.push(...testTable());
    else body.push(write());
  });
});

// ---------- Back matter ----------
const ex = EXAMPLES[0].st, b0 = budget(ex.p, ex.k);
const back = [
  H1('References'), ...help(sec('refs')),
  P('[1] Company, "Title of the datasheet," document number, year. [Online]. Available: URL'),
  P('[2] A. Author and B. Author, Title of the Book, xth ed. City, Country: Publisher, year.'),
  P('[3] A. Author, "Title of the paper," Journal name, vol. x, no. x, pp. xx to xx, year.'),
  H1('Appendix A: Program code'), ...help(sec('code')),
  new Paragraph({ spacing: { line: 240, after: 0 }, alignment: AlignmentType.LEFT, children: [new TextRun({ text: '// Paste your commented code here in Courier New 10 pt.', font: 'Courier New', size: 20 })] }),
  H1('Appendix B: Datasheet extracts and photos'), ...help(sec('data')), write(),
  H1('Formatting rules'),
  guide('Delete this page', 'It is here to help you format the report. Remove it before you print.'),
  table([2600, W - 2600], [['Item', 'Rule'], ...FORMAT]),
  ...gap(1),
  guide('Your department first', 'Colleges differ: some ask for Arial, alphabetical references or a page limit. Where your department\'s format sheet differs from this template, follow the sheet.'),
  guide('Page budget', `For a ${ex.p} page hardware project: ` + b0.body.map((b) => `Chapter ${b.n} about ${b.pages} pages`).join(', ') + '. Work out your own split on the tool page.'),
  H1('Matching another chapter list'),
  guide('Delete this page', 'If your department names its chapters differently, this table shows where each chapter of this template goes.'),
  table([2900, (W - 2900) / 2, (W - 2900) / 2], [['This template', 'Sathyabama 2024 guidelines', 'MESCOE mini project template'], ...MAP]),
  H1('Checklist before you submit'),
  guide('Delete this page', 'Tick each line on a printout, then remove the page from your report.'),
  table([W - 1200, 1200], [['Before you submit', 'Done'], ...CHECKS.map((c) => [c, ''])]),
];

const footer = () => new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 22 })] })] });
const props = (fmt, start) => ({ page: { size: { width: 11906, height: 16838 }, margin: { top: OTHER, bottom: OTHER, left: LEFT, right: OTHER, footer: 708 }, pageNumbers: start ? { start, formatType: fmt } : undefined } });

const doc = new Document({
  creator: 'ZentaCircuits', title: 'Mini project report format', description: 'Editable mini project report template for electronics students',
  features: { updateFields: true },
  styles: {
    default: { document: { run: { font: FONT, size: 24 }, paragraph: { spacing: { line: 360, after: 120 } } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FONT, size: 28, bold: true, allCaps: true }, paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 360 }, keepNext: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FONT, size: 24, bold: true }, paragraph: { spacing: { before: 240, after: 120 }, keepNext: true, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FONT, size: 24, bold: true, italics: true }, paragraph: { spacing: { before: 200, after: 100 }, keepNext: true, outlineLevel: 2 } },
      { id: 'FrontTitle', name: 'Front Title', basedOn: 'Normal', next: 'Normal',
        run: { font: FONT, size: 28, bold: true, allCaps: true }, paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 240, after: 360 }, keepNext: true } },
      { id: 'Caption', name: 'caption', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FONT, size: 24, bold: true }, paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 60, after: 200 } } },
    ],
  },
  numbering: { config: [{ reference: 'tips', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT,
    style: { paragraph: { indent: { left: 540, hanging: 260 } } } }] }] },
  sections: [
    { properties: props(), children: cover },
    { properties: props(NumberFormat.LOWER_ROMAN, 1), footers: { default: footer() }, children: frontMatter },
    { properties: props(NumberFormat.DECIMAL, 1), footers: { default: footer() }, children: [...body, ...back] },
  ],
});
const out = 'public/downloads/mini-project-report-format.docx';
writeFileSync(out, await Packer.toBuffer(doc));
// Drop the ZIP's folder entries: Word has refused files that carry them when opened through online co-editing.
try { execSync(`zip -d ${out} '*/'`, { stdio: 'ignore' }); } catch { /* none to drop */ }
console.log(`${out} written`);
