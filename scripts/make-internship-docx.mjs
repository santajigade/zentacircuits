// Builds public/downloads/internship-report-format.docx, the editable internship report template, from the same
// sections, front pages and formatting rules the tool page shows (src/sim/internship-report-format.js).
// Uses the `docx` npm package (installed globally on the build machine, not a site dependency):
//   NODE_PATH="$(npm root -g)" node scripts/make-internship-docx.mjs
// The browser fills the [PLACEHOLDER] text later, so each placeholder must stay inside one text run.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { SECTIONS, CHAPTERS, PAGES, FORMAT, CHECKS, EXAMPLES, duration, budget } from '../src/sim/internship-report-format.js';

let D;
try { D = createRequire(import.meta.url)('docx'); } catch { D = createRequire(join(execSync('npm root -g').toString().trim(), 'x'))('docx'); }
const { Document, Packer, Paragraph, TextRun, AlignmentType, HeadingLevel, Footer, PageNumber, NumberFormat, TableOfContents,
  Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType, PageBreak, LevelFormat, TabStopType } = D;

const FONT = 'Times New Roman', GREY = '6B7280';
const W = 11906 - 2160 - 1440; // A4 width minus the 1.5 in left and 1 in right margins, in DXA
const P = (text, o = {}) => new Paragraph({ alignment: o.align ?? AlignmentType.JUSTIFIED, spacing: o.spacing, keepNext: o.keepNext,
  children: [new TextRun({ text, bold: o.bold, italics: o.italics, size: o.size, color: o.color, allCaps: o.caps })] });
const C = (text, o = {}) => P(text, { ...o, align: AlignmentType.CENTER });
const gap = (n = 1) => Array.from({ length: n }, () => new Paragraph({ children: [] }));
const brk = () => new Paragraph({ children: [new PageBreak()] });
// Grey italic guidance the student deletes before printing.
const guide = (label, text) => new Paragraph({ alignment: AlignmentType.LEFT, spacing: { after: 80, line: 276 },
  border: { left: { style: BorderStyle.SINGLE, size: 12, color: 'BE123C', space: 6 } },
  children: [new TextRun({ text: `${label}: `, bold: true, italics: true, color: GREY, size: 21 }), new TextRun({ text, italics: true, color: GREY, size: 21 })] });
const bullet = (text) => new Paragraph({ numbering: { reference: 'tips', level: 0 }, spacing: { after: 40, line: 276 },
  children: [new TextRun({ text, italics: true, color: GREY, size: 21 })] });
const H1 = (text, pageBreak = true) => new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: pageBreak, children: [new TextRun(text)] });
const H2 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(text)] });
const front = (text) => new Paragraph({ style: 'FrontTitle', children: [new TextRun(text)] });
const write = (text = 'Start writing here.') => P(text, { color: '374151' });
const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const noBorders = { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none };
const thin = { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' };
const cellBorders = { top: thin, bottom: thin, left: thin, right: thin };

function table(widths, rows, head = true) {
  return new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: widths,
    rows: rows.map((r, i) => new TableRow({ tableHeader: head && i === 0, children: r.map((t, j) => new TableCell({
      width: { size: widths[j], type: WidthType.DXA }, borders: cellBorders,
      shading: head && i === 0 ? { type: ShadingType.CLEAR, color: 'auto', fill: 'F1F5F9' } : undefined,
      margins: { top: 60, bottom: 60, left: 100, right: 100 },
      children: [new Paragraph({ spacing: { line: 276, after: 0 }, alignment: AlignmentType.LEFT, children: [new TextRun({ text: t, bold: head && i === 0, size: 22 })] })] })) })) });
}
// Signature blocks: "a|b|c||d|e" is a left block and a right block.
function sign(spec) {
  const blocks = spec.split('||').map((b) => b.split('|'));
  const lines = (b, right) => b.map((t, i) => new Paragraph({ alignment: right ? AlignmentType.RIGHT : AlignmentType.LEFT, spacing: { after: 0 },
    children: [new TextRun({ text: t, bold: i === 0 && !t.endsWith(':') })] }));
  if (blocks.length === 1) return [...gap(2), ...lines(blocks[0], true)];
  const w = [W / 2, W / 2];
  return [...gap(2), new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: w, borders: noBorders,
    rows: [new TableRow({ children: blocks.map((b, i) => new TableCell({ width: { size: w[i], type: WidthType.DXA }, borders: { top: none, bottom: none, left: none, right: none }, children: lines(b, i === 1) })) })] })];
}
// One of the filled front pages, from the same line list the tool previews.
function page(id) {
  const out = [];
  let titled = false;
  for (const [k, t] of PAGES.find((p) => p.id === id).lines) {
    if (k === 'title') titled = true;
    if (k === 'gap') out.push(...gap(1));
    else if (k === 'title') out.push(id === 'cover' ? C(t, { bold: true, size: 34, caps: true, spacing: { before: 120, after: 240 } }) : front(t));
    else if (k === 'big') out.push(C(t, { bold: true, size: 28 }));
    else if (k === 'name') out.push(C(t, { bold: true, size: 30 }));
    else if (k === 'small') out.push(C(t, { italics: true, size: 22 }));
    else if (k === 'logo') out.push(C('[ Place the college logo here ]', { color: GREY, size: 20 }));
    else if (k === 'sign') out.push(...sign(t));
    else out.push(id === 'cover' || !titled ? C(t) : P(t, { spacing: { line: id === 'dept' ? 480 : 360, after: 160 } }));
  }
  return out;
}
const sec = (id) => SECTIONS.find((s) => s.id === id);
const help = (s) => [guide('What goes here', s.what), guide('Example', s.sample), ...s.tips.map(bullet)];

// ---------- Front matter ----------
const cover = [
  ...page('cover'),
  ...gap(1),
  P('Template from ZentaCircuits.com · Free to print and share. Replace every [PLACEHOLDER] (or fill them all at once on zentacircuits.com/tools/internship-report-format/), delete the grey guidance, then right click the table of contents and choose Update Field.', { italics: true, color: GREY, size: 18, align: AlignmentType.CENTER }),
];
const frontMatter = [
  ...page('company'), brk(),
  ...page('dept'), brk(),
  ...page('decl'),
  H1('Acknowledgement'), ...help(sec('ack')), write(),
  H1('Abstract'), ...help(sec('abstract')), write(), P('Keywords: [keyword 1], [keyword 2], [keyword 3], [keyword 4]', { bold: true }),
  H1('Table of contents'), guide('How to update', sec('contents').sample),
  new TableOfContents('Table of contents', { hyperlink: true, headingStyleRange: '1-2' }),
  H1('List of figures'), guide('What goes here', 'Every figure with its number, caption and page. In Word: References, Insert Table of Figures, caption label Figure.'),
  table([1600, W - 1600 - 1100, 1100], [['Figure', 'Caption', 'Page'], ['Fig. 1.1', 'Organisation chart of [COMPANY NAME]', '2'], ['Fig. 3.1', 'Block diagram of the system', '9']]),
  H1('List of tables'), guide('What goes here', 'Every table with its number, caption and page. In Word: References, Insert Table of Figures, caption label Table.'),
  table([1600, W - 1600 - 1100, 1100], [['Table', 'Caption', 'Page'], ['Table 2.1', 'Tools and equipment used', '5'], ['Table 4.1', 'Objectives against measured results', '18']]),
  H1('List of abbreviations'), guide('What goes here', 'Each abbreviation with its full form, in alphabetical order.'),
  table([2200, W - 2200], [['Abbreviation', 'Full form'], ['DRC', 'Design rule check'], ['LDO', 'Low dropout regulator'], ['PCB', 'Printed circuit board']]),
];

// ---------- Chapters ----------
const body = [];
CHAPTERS.forEach((ch, i) => {
  body.push(H1(`Chapter ${ch.n}: ${ch.title}`, i > 0), ...help(ch));
  ch.subs.forEach((s, j) => {
    body.push(H2(`${ch.n}.${j + 1} ${s}`), write());
    if (ch.n === 3 && j === 0) body.push(
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 60 }, border: { top: thin, bottom: thin, left: thin, right: thin },
        children: [new TextRun({ text: '[ Insert the block diagram here ]', color: GREY })] }),
      new Paragraph({ style: 'Caption', children: [new TextRun('Fig. 3.1 Block diagram of the system')] }),
      guide('Rule', 'Figure captions go below the figure, numbered by chapter. Mention Fig. 3.1 in the text before it appears.'));
    if (ch.n === 3 && j === 1) body.push(
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 120 }, tabStops: [{ type: TabStopType.RIGHT, position: W }],
        children: [new TextRun({ text: 'P = V × I', italics: true }), new TextRun({ text: '\t(3.1)' })] }),
      guide('Rule', 'Equations are centred and numbered (3.1), (3.2) at the right margin.'));
    if (ch.n === 2 && j === 3) body.push(
      new Paragraph({ style: 'Caption', keepNext: true, children: [new TextRun('Table 2.1 Tools and equipment used')] }),
      table([2600, W - 2600], [['Tool', 'Used for'], ['KiCad', 'Schematic capture and PCB layout'], ['Oscilloscope, 100 MHz', 'Ripple and signal checks'], ['Bench power supply', 'Board bring up']]));
    if (ch.n === 4 && j === 0) body.push(
      new Paragraph({ style: 'Caption', keepNext: true, children: [new TextRun('Table 4.1 Objectives against measured results')] }),
      table([3000, 2000, 1900, W - 6900], [['Objective', 'Target', 'Measured', 'Met'], ['3.3 V rail ripple', 'Below 30 mV', '18 mV', 'Yes'], ['Board size', '50 mm by 40 mm', '[your value]', '[yes or no]'], ['Design rule check', 'No errors', '[your value]', '[yes or no]']]),
      guide('Rule', 'Table captions go above the table, numbered by chapter.'));
  });
});

// ---------- Back matter ----------
const ex = EXAMPLES[0].st, wk = duration(ex.s, ex.e).weeks;
const back = [
  H1('References'), ...help(sec('refs')),
  P('[1] Author initials and surname, "Title of the datasheet or article," Publisher or journal, document number, year.'),
  P('[2] A. Author and B. Author, Title of the Book, xth ed. City, Country: Publisher, year.'),
  P('[3] Company, "Title of the web page," Website name. Accessed: Mon. day, year. [Online]. Available: URL'),
  H1('Appendix A: Weekly log and daily diary'), ...help(sec('log')),
  table([900, 1500, W - 900 - 1500 - 2000 - 1500, 2000, 1500], [
    ['Week', 'Dates', 'Work done', 'What I learned', 'Supervisor'],
    ['1', '1 to 7 June', 'Induction, safety training, read the IPC design rules and the STM32 datasheet', 'How a design review is run', ''],
    ...Array.from({ length: wk - 1 }, (_, i) => [String(i + 2), '', '', '', '']),
  ]),
  guide('Note', 'Add one row for every week of your internship. Attach the signed daily diary pages after this table.'),
  H1('Appendix B: Datasheet extracts, code and drawings'), ...help(sec('appx')), write(),
  H1('Formatting rules'),
  guide('Delete this page', 'It is here to help you format the report. Remove it before you print.'),
  table([2600, W - 2600], [['Item', 'Rule'], ...FORMAT]),
  ...gap(1),
  guide('Page budget', `For a ${EXAMPLES[0].st.p} page report: ` + budget(EXAMPLES[0].st.p, wk).body.map((b) => `Chapter ${b.n} about ${b.pages} pages`).join(', ') + '. Work out your own split on the tool page.'),
  H1('Checklist before you submit'),
  guide('Delete this page', 'Tick each line on a printout, then remove the page from your report.'),
  table([W - 1200, 1200], [['Before you submit', 'Done'], ...CHECKS.map((c) => [c, ''])]),
];

const footer = (fmt) => new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 22 })] })] });
const props = (fmt, start) => ({ page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 2160, right: 1440, footer: 708 }, pageNumbers: start ? { start, formatType: fmt } : undefined } });

const doc = new Document({
  creator: 'ZentaCircuits', title: 'Internship report format', description: 'Editable internship report template for ECE and EEE students',
  features: { updateFields: true },
  styles: {
    default: { document: { run: { font: FONT, size: 24 }, paragraph: { spacing: { line: 360, after: 120 } } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FONT, size: 32, bold: true, allCaps: true }, paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 360 }, keepNext: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FONT, size: 28, bold: true }, paragraph: { spacing: { before: 240, after: 120 }, keepNext: true, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FONT, size: 24, bold: true }, paragraph: { spacing: { before: 200, after: 100 }, keepNext: true, outlineLevel: 2 } },
      { id: 'FrontTitle', name: 'Front Title', basedOn: 'Normal', next: 'Normal',
        run: { font: FONT, size: 32, bold: true, allCaps: true }, paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 240, after: 360 }, keepNext: true } },
      { id: 'Caption', name: 'caption', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FONT, size: 22, bold: true }, paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 60, after: 200 } } },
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
const out = 'public/downloads/internship-report-format.docx';
writeFileSync(out, await Packer.toBuffer(doc));
// Drop the ZIP's folder entries: Word has refused files that carry them when opened through online co-editing.
try { execSync(`zip -d ${out} '*/'`, { stdio: 'ignore' }); } catch { /* none to drop */ }
console.log(`${out} written`);
