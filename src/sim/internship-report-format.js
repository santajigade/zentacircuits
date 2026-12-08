// Internship report format (/tools/internship-report-format/): the section by section structure of an internship
// report for ECE, EEE and electronics students (Indian university and AICTE style), the formatting rules, the filled
// front pages (cover, company certificate, department certificate, declaration), a page and word budget per chapter,
// a submission checklist, URL hash state, and a tiny ZIP reader and writer that fills the editable DOCX template in the
// browser. Plain JS, no DOM. Shared with the page, scripts/make-internship-docx.mjs and scripts/test-sims.mjs.

// ---------- Student details ----------
// k is the hash key, ph the placeholder written in the DOCX template and shown in the preview while a field is empty.
export const FIELDS = [
  { k: 'n', label: 'Your full name', ph: '[STUDENT NAME]', max: 60, hint: 'Priya Kulkarni' },
  { k: 'r', label: 'Roll or USN number', ph: '[ROLL NUMBER]', max: 24, hint: '21EC045' },
  { k: 'deg', label: 'Degree', ph: '[DEGREE]', max: 60, hint: 'Bachelor of Engineering' },
  { k: 'd', label: 'Branch (programme)', ph: '[BRANCH]', max: 80, hint: 'Electronics and Communication Engineering' },
  { k: 'c', label: 'College', ph: '[COLLEGE NAME]', max: 100, hint: 'XYZ Institute of Technology, Pune' },
  { k: 'u', label: 'University', ph: '[UNIVERSITY]', max: 100, hint: 'ABC Technological University' },
  { k: 'co', label: 'Company', ph: '[COMPANY NAME]', max: 80, hint: 'Deccan PCB Works Pvt. Ltd.' },
  { k: 'cl', label: 'Company city', ph: '[COMPANY CITY]', max: 40, hint: 'Pune' },
  { k: 'cg', label: 'Company guide', ph: '[COMPANY GUIDE]', max: 60, hint: 'Mr. Rohan Deshpande' },
  { k: 'cgd', label: 'Company guide designation', ph: '[GUIDE DESIGNATION]', max: 60, hint: 'Senior Hardware Engineer' },
  { k: 'fg', label: 'Faculty guide', ph: '[FACULTY GUIDE]', max: 60, hint: 'Prof. S. R. Patil' },
  { k: 'hod', label: 'Head of department', ph: '[HEAD OF DEPARTMENT]', max: 60, hint: 'Dr. M. K. Joshi' },
  { k: 't', label: 'Internship title', ph: '[INTERNSHIP TITLE]', max: 140, hint: 'Design of a four layer STM32 sensor board' },
  { k: 's', label: 'Start date', ph: '[START DATE]', max: 10, hint: '', date: true },
  { k: 'e', label: 'End date', ph: '[END DATE]', max: 10, hint: '', date: true },
];
// Placeholders the engine works out from the dates.
export const DERIVED = { dur: '[DURATION]', ay: '[ACADEMIC YEAR]' };
export const fieldOf = (k) => FIELDS.find((f) => f.k === k) || null;
export const DEFAULT_PAGES = 40, MIN_PAGES = 20, MAX_PAGES = 150;

// Strip control characters, squeeze spaces, trim and cut to the field's length.
export function clean(v, max = 100) {
  return String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max).trim();
}

// ---------- Dates ----------
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// A real calendar date in yyyy-mm-dd form between 2000 and 2100, as a UTC day number; null otherwise.
export function dayNumber(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3];
  if (y < 2000 || y > 2100 || mo < 1 || mo > 12 || d < 1) return null;
  const t = Date.UTC(y, mo - 1, d), dt = new Date(t);
  if (dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return Math.round(t / 864e5);
}
export function fmtDate(iso) {
  const n = dayNumber(iso);
  if (n === null) return '';
  const dt = new Date(n * 864e5);
  return `${dt.getUTCDate()} ${MONTHS[dt.getUTCMonth()]} ${dt.getUTCFullYear()}`;
}
// Inclusive length of the internship: 1 June to 12 July is 42 days, which is 6 weeks.
export function duration(s, e) {
  const a = dayNumber(s), b = dayNumber(e);
  if (a === null || b === null || b < a) return null;
  const days = b - a + 1, weeks = Math.floor(days / 7), rest = days % 7;
  const w = weeks ? `${weeks} week${weeks === 1 ? '' : 's'}` : '', d = rest ? `${rest} day${rest === 1 ? '' : 's'}` : '';
  return { days, weeks, rest, text: [w, d].filter(Boolean).join(' and ') };
}
// Indian academic year of the start date: June onwards belongs to the year that starts that June (2026-27).
export function academicYear(s) {
  const n = dayNumber(s);
  if (n === null) return '';
  const dt = new Date(n * 864e5), y = dt.getUTCFullYear(), first = dt.getUTCMonth() >= 5 ? y : y - 1;
  return `${first}-${String((first + 1) % 100).padStart(2, '0')}`;
}

// ---------- State and URL hash ----------
export function blank() {
  const st = { p: DEFAULT_PAGES, ck: 0 };
  for (const f of FIELDS) st[f.k] = '';
  return st;
}
export function normalize(st = {}) {
  const out = blank();
  for (const f of FIELDS) out[f.k] = clean(st[f.k], f.max);
  for (const f of FIELDS.filter((x) => x.date)) if (!/^\d{4}-\d{2}-\d{2}$/.test(out[f.k])) out[f.k] = '';
  const p = Number(st.p);
  out.p = Number.isFinite(p) && p > 0 ? Math.round(p) : DEFAULT_PAGES;
  const ck = Number(st.ck);
  out.ck = Number.isInteger(ck) && ck > 0 ? ck & ((1 << CHECKS.length) - 1) : 0;
  return out;
}
export function makeHash(st) {
  const s = normalize(st), p = new URLSearchParams();
  for (const f of FIELDS) if (s[f.k]) p.set(f.k, s[f.k]);
  if (s.p !== DEFAULT_PAGES) p.set('p', String(s.p));
  if (s.ck) p.set('ck', s.ck.toString(36));
  return p.toString();
}
// "#ex=pcb" loads a worked example; any other keys in the hash override it.
export function parseHash(h = '') {
  const q = new URLSearchParams(String(h).replace(/^#/, ''));
  const ex = EXAMPLES.find((x) => x.id === q.get('ex'));
  const raw = ex ? { ...ex.st } : {};
  for (const f of FIELDS) if (q.has(f.k)) raw[f.k] = q.get(f.k);
  if (q.has('p')) raw.p = q.get('p');
  if (q.has('ck')) raw.ck = parseInt(q.get('ck') || '0', 36);
  return normalize(raw);
}

// ---------- Worked examples ("Try it" buttons) ----------
// Sample people, college and companies, made up for the examples.
export const EXAMPLES = [
  { id: 'pcb', name: 'PCB design, 6 weeks', st: {
    n: 'Priya Kulkarni', r: '21EC045', deg: 'Bachelor of Engineering', d: 'Electronics and Communication Engineering',
    c: 'XYZ Institute of Technology, Pune', u: 'ABC Technological University', co: 'Deccan PCB Works Pvt. Ltd.', cl: 'Pune',
    cg: 'Mr. Rohan Deshpande', cgd: 'Senior Hardware Engineer', fg: 'Prof. S. R. Patil', hod: 'Dr. M. K. Joshi',
    t: 'Design of a four layer STM32 sensor board', s: '2026-06-01', e: '2026-07-12', p: 40 } },
  { id: 'fw', name: 'Embedded firmware, 4 weeks', st: {
    n: 'Arjun Nair', r: '22EE118', deg: 'Bachelor of Technology', d: 'Electrical and Electronics Engineering',
    c: 'PQR College of Engineering, Kochi', u: 'State Technological University', co: 'Konkan Embedded Systems LLP', cl: 'Kochi',
    cg: 'Ms. Anitha Menon', cgd: 'Firmware Team Lead', fg: 'Dr. K. Varghese', hod: 'Dr. L. Thomas',
    t: 'Firmware for an ESP32 smart energy meter', s: '2026-05-18', e: '2026-06-14', p: 30 } },
  { id: 'sem', name: 'Semester internship, 6 months', st: {
    n: 'Sneha Reddy', r: '20ECE087', deg: 'Bachelor of Technology', d: 'Electronics and Communication Engineering',
    c: 'LMN Engineering College, Hyderabad', u: 'DEF University', co: 'Godavari Power Electronics Pvt. Ltd.', cl: 'Hyderabad',
    cg: 'Mr. Vikram Rao', cgd: 'Test Engineering Manager', fg: 'Dr. P. Lakshmi', hod: 'Dr. R. Srinivas',
    t: 'Automated test jig for battery management system boards', s: '2026-01-05', e: '2026-06-26', p: 70 } },
];

// ---------- Validation ----------
export function validate(st) {
  const s = normalize(st), errors = [], warnings = [];
  const missing = FIELDS.filter((f) => !s[f.k]).map((f) => f.label);
  const a = dayNumber(s.s), b = dayNumber(s.e);
  if (s.s && a === null) errors.push('The start date is not a real date.');
  if (s.e && b === null) errors.push('The end date is not a real date.');
  if (a !== null && b !== null && b < a) errors.push('The end date is before the start date.');
  const dur = duration(s.s, s.e);
  if (dur && dur.days < 14) warnings.push(`${dur.text} is short. AICTE industry internships usually run 4 to 6 weeks.`);
  if (dur && dur.days > 366) warnings.push('That is more than a year. Check the dates.');
  return { ok: !errors.length && !missing.length, errors, warnings, missing, dur };
}

// ---------- Front pages with the student's details ----------
// Every value comes back as its placeholder while the field is empty, so the preview always shows a whole page.
export function values(st) {
  const s = normalize(st), v = {};
  for (const f of FIELDS) v[f.ph] = f.date ? fmtDate(s[f.k]) : s[f.k];
  const dur = duration(s.s, s.e);
  v[DERIVED.dur] = dur ? dur.text : '';
  v[DERIVED.ay] = academicYear(s.s);
  return v;
}
export function fill(text, st) {
  const v = values(st);
  return String(text).replace(/\[[A-Z ]+\]/g, (m) => (m in v && v[m] ? v[m] : m));
}
// Each page is a list of lines: k is the style (title, big, name, text, small, sign, gap).
export const PAGES = [
  { id: 'cover', name: 'Cover page', lines: [
    ['small', 'An internship report on'],
    ['title', '[INTERNSHIP TITLE]'],
    ['small', 'Submitted in partial fulfilment of the requirements for the award of the degree of'],
    ['big', '[DEGREE]'],
    ['small', 'in'],
    ['big', '[BRANCH]'],
    ['gap', ''],
    ['small', 'Submitted by'],
    ['name', '[STUDENT NAME]'],
    ['text', 'Roll No. [ROLL NUMBER]'],
    ['gap', ''],
    ['small', 'Internship carried out at'],
    ['big', '[COMPANY NAME], [COMPANY CITY]'],
    ['text', 'from [START DATE] to [END DATE]'],
    ['gap', ''],
    ['small', 'Under the guidance of'],
    ['text', '[COMPANY GUIDE], [GUIDE DESIGNATION] (company guide)'],
    ['text', '[FACULTY GUIDE] (faculty guide)'],
    ['gap', ''],
    ['logo', 'College logo'],
    ['big', 'Department of [BRANCH]'],
    ['big', '[COLLEGE NAME]'],
    ['text', 'Affiliated to [UNIVERSITY]'],
    ['text', 'Academic year [ACADEMIC YEAR]'],
  ] },
  { id: 'company', name: 'Company certificate', lines: [
    ['small', 'Print this page on the company letterhead'],
    ['title', 'Certificate'],
    ['text', 'This is to certify that [STUDENT NAME] (Roll No. [ROLL NUMBER]), a student of [DEGREE] in [BRANCH] at [COLLEGE NAME], has completed an internship at [COMPANY NAME], [COMPANY CITY] from [START DATE] to [END DATE], a period of [DURATION].'],
    ['text', 'During the internship the student worked on "[INTERNSHIP TITLE]" under my supervision. The student\'s conduct and work during this period were satisfactory.'],
    ['gap', ''],
    ['sign', '[COMPANY GUIDE]|[GUIDE DESIGNATION]|[COMPANY NAME]'],
    ['small', 'Date and company seal'],
  ] },
  { id: 'dept', name: 'Department certificate', lines: [
    ['big', '[COLLEGE NAME]'],
    ['text', 'Department of [BRANCH]'],
    ['title', 'Certificate'],
    ['text', 'This is to certify that the internship report titled "[INTERNSHIP TITLE]" is a bonafide record of the internship done by [STUDENT NAME] (Roll No. [ROLL NUMBER]) at [COMPANY NAME], [COMPANY CITY] from [START DATE] to [END DATE], in partial fulfilment of the requirements for the award of the degree of [DEGREE] in [BRANCH] of [UNIVERSITY] during the academic year [ACADEMIC YEAR].'],
    ['gap', ''],
    ['sign', '[FACULTY GUIDE]|Faculty guide||[HEAD OF DEPARTMENT]|Head of the department'],
    ['small', 'External examiner: name, signature and date'],
  ] },
  { id: 'decl', name: 'Declaration', lines: [
    ['title', 'Declaration'],
    ['text', 'I, [STUDENT NAME], Roll No. [ROLL NUMBER], hereby declare that the internship report titled "[INTERNSHIP TITLE]" is a record of the work I did at [COMPANY NAME], [COMPANY CITY] from [START DATE] to [END DATE] under the guidance of [COMPANY GUIDE], [GUIDE DESIGNATION], and [FACULTY GUIDE].'],
    ['text', 'This report has not been submitted to any other university or institution for the award of any degree or diploma.'],
    ['gap', ''],
    ['sign', 'Place:|Date:||[STUDENT NAME]|Signature of the student'],
  ] },
];
export function frontPages(st) {
  return PAGES.map((pg) => ({ id: pg.id, name: pg.name, lines: pg.lines.map(([k, t]) => ({ k, t: fill(t, st) })) }));
}
// Plain text of the front pages for the clipboard.
export function frontText(st) {
  return frontPages(st).map((pg) => {
    const body = pg.lines.map(({ k, t }) => (k === 'gap' ? '' : k === 'logo' ? '[College logo]' : k === 'sign' ? t.split('||').map((b) => b.split('|').join('\n')).join('\n\n') : t));
    return [`${pg.name.toUpperCase()}`, '', ...body].join('\n').replace(/\n{3,}/g, '\n\n');
  }).join('\n\n----------\n\n');
}

// ---------- The report structure ----------
// part: front (roman page numbers), body (arabic from Chapter 1), back. pct: share of the chapter pages.
// text: share of a chapter's pages that is running text (the rest is figures, tables and white space), for the word
// budget. fig: about one figure or table per this many pages' worth, for the suggested count.
export const SECTIONS = [
  { id: 'cover', part: 'front', title: 'Cover page', pages: 1,
    what: 'Report title, degree and branch, your name and roll number, the company, both guides, the department, college, university and academic year.',
    sample: 'AN INTERNSHIP REPORT ON DESIGN OF A FOUR LAYER STM32 SENSOR BOARD. Submitted by Priya Kulkarni (21EC045). Internship carried out at Deccan PCB Works Pvt. Ltd., Pune.',
    tips: ['No page number is printed on the cover.', 'Title in capitals, 16 to 18 pt bold.'] },
  { id: 'cert-company', part: 'front', title: 'Certificate from the company', pages: 1,
    what: 'Proof from the company that you did the internship: your name, the dates, the project and the signature and seal of your company guide.',
    sample: 'This is to certify that Priya Kulkarni has completed an internship at Deccan PCB Works Pvt. Ltd., Pune from 1 June 2026 to 12 July 2026, a period of 6 weeks.',
    tips: ['Ask for it on the company letterhead, signed and sealed.', 'Scan the signed copy and put it in place of this page.'] },
  { id: 'cert-dept', part: 'front', title: 'Certificate from the department', pages: 1,
    what: 'The bonafide certificate signed by your faculty guide and head of department, with a line for the external examiner.',
    sample: 'This is to certify that the internship report titled "Design of a four layer STM32 sensor board" is a bonafide record of the internship done by Priya Kulkarni.',
    tips: ['Use the exact wording your department gives, if it gives one.'] },
  { id: 'declaration', part: 'front', title: 'Declaration', pages: 1,
    what: 'You state that the report is your own work and has not been submitted anywhere else. Sign and date it.',
    sample: 'I, Priya Kulkarni, hereby declare that this report is a record of the work I did at Deccan PCB Works Pvt. Ltd. and has not been submitted for any other degree.',
    tips: ['Sign in blue ink on every printed copy.'] },
  { id: 'ack', part: 'front', title: 'Acknowledgement', pages: 1,
    what: 'Thank the company, your company guide, the team you worked with, your faculty guide, the head of department and the principal, in that order.',
    sample: 'I thank Mr. Rohan Deshpande, Senior Hardware Engineer, for reviewing every schematic I drew and for teaching me how a design review really works.',
    tips: ['Keep it to one page.', 'Name people with their designation.'] },
  { id: 'abstract', part: 'front', title: 'Abstract', pages: 1,
    what: 'One paragraph of 150 to 250 words: the company, the problem you worked on, what you did, the main result with a number, and what you learned. Add 4 to 6 keywords.',
    sample: 'This report describes a six week internship at Deccan PCB Works Pvt. Ltd. I designed a four layer sensor board around an STM32 microcontroller, from schematic capture to Gerber files. The first prototype passed bring up with a 3.3 V rail ripple of 18 mV.',
    tips: ['Write it last.', 'Single paragraph, no references, no figures.'] },
  { id: 'contents', part: 'front', title: 'Table of contents', pages: 1,
    what: 'Every chapter, section and appendix with its page number, generated from the heading styles.',
    sample: 'In Word: References, Table of Contents. Right click it and choose Update Field after every edit.',
    tips: ['Never type the contents by hand.'] },
  { id: 'lists', part: 'front', title: 'List of figures, tables and abbreviations', pages: 1,
    what: 'Every figure and table with its number, caption and page, then each abbreviation with its full form.',
    sample: 'Fig. 3.2 Stack up of the four layer board. Table 4.1 Measured rail voltages. PCB: printed circuit board. DRC: design rule check.',
    tips: ['In Word: References, Insert Table of Figures, once for figures and once for tables.'] },
  { id: 'ch1', part: 'body', n: 1, title: 'Company profile', pct: 10, text: 0.85, fig: 0.15,
    subs: ['About the company', 'Products and services', 'The team and your role'],
    what: 'Who the company is, what it makes or does, its size and customers, and where your team sits in it. Use the company website and brochures, and ask before you print anything internal.',
    sample: 'Deccan PCB Works Pvt. Ltd. designs and assembles printed circuit boards for industrial controllers. I joined the four member hardware design team, which takes a board from block diagram to the first tested prototype.',
    tips: ['Add an organisation chart as Fig. 1.1.', 'Leave out revenue or client names unless the company agrees.'] },
  { id: 'ch2', part: 'body', n: 2, title: 'Introduction and objectives', pct: 12, text: 0.9, fig: 0.1,
    subs: ['Background', 'Problem statement', 'Objectives', 'Tools and equipment used'],
    what: 'The problem you were given, why it mattered to the company, 3 to 5 measurable objectives, and the tools you used (software, instruments, boards).',
    sample: 'The company needed a smaller sensor board for its data logger. Objectives: fit the design on a 50 mm by 40 mm board, keep the 3.3 V ripple below 30 mV, and pass the design rule check with no errors. Tools: KiCad, a 100 MHz oscilloscope and a bench supply.',
    tips: ['Write objectives you can check against a number in Chapter 4.'] },
  { id: 'ch3', part: 'body', n: 3, title: 'Work done and technical details', pct: 45, text: 0.6, fig: 0.4,
    subs: ['System block diagram', 'Design and calculations', 'Implementation', 'Testing'],
    what: 'The heart of the report: the block diagram, your design decisions with the calculations behind them, the implementation (schematic, layout, firmware or test setup) and how you tested it. Show your own contribution clearly.',
    sample: 'Fig. 3.1 shows the block diagram. The LDO regulator was sized for a 150 mA load. A four layer stack up was chosen so that layer 2 is an unbroken ground plane under the SPI lines.',
    tips: ['Explain every figure in the text before it appears.', 'Number equations as (3.1), (3.2).', 'Use screenshots of your own work only.'] },
  { id: 'ch4', part: 'body', n: 4, title: 'Results and learning outcomes', pct: 25, text: 0.7, fig: 0.3,
    subs: ['Results', 'Skills learned', 'Link to coursework', 'Challenges faced'],
    what: 'Measured results against each objective, in a table, then the technical and soft skills you picked up and the subjects from your course that helped.',
    sample: 'Table 4.1 compares each rail with its target. The 3.3 V rail measured 3.29 V with 18 mV of ripple, inside the 30 mV objective. The analog electronics course helped me read the regulator datasheet.',
    tips: ['Put the objective, target and measured value side by side.', 'Be honest about what did not work.'] },
  { id: 'ch5', part: 'body', n: 5, title: 'Conclusion and future scope', pct: 8, text: 0.6, fig: 0,
    subs: ['Conclusion', 'Future scope'],
    what: 'What you achieved in a few sentences, what the internship taught you, and two or three things the next intern or the company could improve.',
    sample: 'The board met all three objectives on the first prototype. A future version could add a USB C port and move to a six layer board for the radio module.',
    tips: ['No new results here.'] },
  { id: 'refs', part: 'back', title: 'References', pages: 1,
    what: 'Every datasheet, book, standard and web page you used, in IEEE style, numbered in the order you first cite them in the text.',
    sample: '[1] STMicroelectronics, "STM32F103x8, STM32F103xB datasheet," DS5319. Accessed: Jun. 3, 2026. [Online]. Available: https://www.st.com [2] H. W. Johnson and M. Graham, High-Speed Digital Design: A Handbook of Black Magic. Upper Saddle River, NJ, USA: Prentice Hall, 1993.',
    tips: ['Cite as [1] in the text.', 'Give the URL and the date you accessed it for web pages.'] },
  { id: 'log', part: 'back', title: 'Appendix A: weekly log and daily diary', pages: 0,
    what: 'One row per week: dates, the work done, what you learned, and your supervisor\'s signature. Attach the signed daily diary pages after it.',
    sample: 'Week 1 (1 to 7 June): induction, safety training, read the IPC design rules and the STM32 datasheet. Week 2: schematic capture of the power and sensor sections.',
    tips: ['AICTE asks for the diary to be signed by the supervisor every day.'] },
  { id: 'appx', part: 'back', title: 'Appendix B: datasheet extracts, code and drawings', pages: 1,
    what: 'Long material that would break the flow of a chapter: full schematics, code listings, bills of material, test logs.',
    sample: 'Appendix B.1: full schematic, 3 sheets. Appendix B.2: bill of material, 46 lines.',
    tips: ['Only what you refer to in the text.'] },
];
export const sectionById = (id) => SECTIONS.find((s) => s.id === id) || null;
export const CHAPTERS = SECTIONS.filter((s) => s.part === 'body');

// ---------- Formatting rules ----------
export const FORMAT = [
  ['Paper', 'A4 (210 mm by 297 mm), one side'],
  ['Margins', 'Left 1.5 in (38 mm) for binding, top, right and bottom 1 in (25 mm)'],
  ['Body text', 'Times New Roman 12 pt, justified'],
  ['Line spacing', '1.5 lines, 6 pt after each paragraph'],
  ['Chapter heading', '16 pt bold capitals, new page, centred'],
  ['Section heading', '14 pt bold, numbered 3.1, 3.2'],
  ['Subsection heading', '12 pt bold, numbered 3.1.1'],
  ['Figure caption', 'Below the figure, centred, Fig. 3.1 style'],
  ['Table caption', 'Above the table, centred, Table 4.1 style'],
  ['Equations', 'Centred, numbered (3.1) at the right margin'],
  ['Page numbers', 'Bottom centre. Roman (i, ii, iii) for the front matter, Arabic from 1 at Chapter 1, none on the cover'],
  ['References', 'IEEE style, numbered [1], [2] in order of first citation'],
];

// ---------- Page and word budget ----------
export const WORDS_PER_PAGE = 350; // a full page of Times New Roman 12 pt at 1.5 line spacing with these margins
// Split a target page count into front matter, chapters and back matter. Chapter pages use the largest remainder
// method, so the parts always add up to the target exactly.
export function budget(total, weeks) {
  const warnings = [];
  let t = Math.round(Number(total));
  if (!Number.isFinite(t) || t <= 0) { warnings.push(`Enter a page target. Using ${DEFAULT_PAGES} pages.`); t = DEFAULT_PAGES; }
  if (t < MIN_PAGES) { warnings.push(`${t} pages is too few for every section. Using the minimum of ${MIN_PAGES}.`); t = MIN_PAGES; }
  if (t > MAX_PAGES) { warnings.push(`${t} pages is more than any department asks for. Using ${MAX_PAGES}.`); t = MAX_PAGES; }
  const big = t >= 60;
  const front = SECTIONS.filter((s) => s.part === 'front').map((s) => ({ id: s.id, title: s.title, pages: s.id === 'contents' && big ? 2 : s.pages }));
  const fp = front.reduce((a, s) => a + s.pages, 0);
  const refs = big ? 2 : 1, appx = t >= 40 ? 1 : 0;
  const wk = Number.isFinite(weeks) && weeks > 0 ? weeks : 0;
  let log = wk ? Math.ceil(wk / 4) : 2; // a log table holds about 4 weeks a page
  log = Math.max(1, Math.min(log, 8, t - fp - refs - appx - 10));
  const back = [
    { id: 'refs', title: sectionById('refs').title, pages: refs },
    { id: 'log', title: sectionById('log').title, pages: log },
    ...(appx ? [{ id: 'appx', title: sectionById('appx').title, pages: appx }] : []),
  ];
  const bp = back.reduce((a, s) => a + s.pages, 0), bodyPages = t - fp - bp;
  const quota = CHAPTERS.map((c) => (bodyPages * c.pct) / 100);
  const pages = quota.map((q) => Math.max(1, Math.floor(q)));
  let left = bodyPages - pages.reduce((a, b) => a + b, 0);
  const order = quota.map((q, i) => [q - Math.floor(q), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0; left > 0; k = (k + 1) % order.length, left--) pages[order[k][1]]++;
  const body = CHAPTERS.map((c, i) => ({ id: c.id, n: c.n, title: `Chapter ${c.n}: ${c.title}`, pages: pages[i],
    words: Math.round((pages[i] * WORDS_PER_PAGE * c.text) / 50) * 50, figs: c.fig ? Math.max(1, Math.round(pages[i] * c.fig)) : 0 }));
  const sum = (a) => a.reduce((x, s) => x + s.pages, 0);
  return { total: t, front, body, back, frontPages: sum(front), bodyPages: sum(body), backPages: sum(back),
    words: body.reduce((a, s) => a + s.words, 0), warnings };
}

// ---------- Submission checklist ----------
export const CHECKS = [
  'Company certificate on letterhead, signed and sealed',
  'Department certificate signed by your guide and HoD',
  'Declaration signed and dated',
  'Roman page numbers on the front matter, 1 at Chapter 1',
  'Table of contents and list of figures updated after the last edit',
  'Every figure has a caption below it, every table a caption above it',
  'Every figure and table is mentioned in the text before it appears',
  'Each objective in Chapter 2 has a measured result in Chapter 4',
  'References in IEEE style, cited in the text as [1], [2]',
  'Daily diary and weekly log signed by your supervisor',
  'Company confidential data removed or cleared by your guide',
  'Spell check, plagiarism check and your department\'s format rules',
];
export const isChecked = (ck, i) => ((ck >> i) & 1) === 1;
export const toggleCheck = (ck, i) => (ck ^ (1 << i)) & ((1 << CHECKS.length) - 1);

// ---------- DOCX filling (a DOCX file is a ZIP of XML parts) ----------
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
const u16 = (b, o) => b[o] | (b[o + 1] << 8), u32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
async function inflateRaw(data) {
  if (typeof DecompressionStream === 'undefined') throw new Error('This browser cannot unpack the template.');
  const ds = new DecompressionStream('deflate-raw');
  const buf = await new Response(new Blob([data]).stream().pipeThrough(ds)).arrayBuffer();
  return new Uint8Array(buf);
}
// Read every entry through the central directory. Supports stored (0) and deflated (8) entries.
export async function readZip(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let e = b.length - 22;
  while (e >= 0 && u32(b, e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Not a ZIP file.');
  const count = u16(b, e + 10);
  let p = u32(b, e + 16);
  const out = [];
  for (let i = 0; i < count; i++) {
    if (u32(b, p) !== 0x02014b50) throw new Error('Broken ZIP directory.');
    const method = u16(b, p + 10), csize = u32(b, p + 20), nlen = u16(b, p + 28), xlen = u16(b, p + 30), clen = u16(b, p + 32), off = u32(b, p + 42);
    const name = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nlen));
    const start = off + 30 + u16(b, off + 26) + u16(b, off + 28), raw = b.subarray(start, start + csize);
    if (method !== 0 && method !== 8) throw new Error(`Unsupported ZIP method ${method}.`);
    out.push({ name, data: method === 0 ? raw.slice() : await inflateRaw(raw) });
    p += 46 + nlen + xlen + clen;
  }
  return out;
}
// Write a ZIP with stored entries ([Content_Types].xml first, as Word expects).
export function writeZip(entries) {
  const enc = new TextEncoder(), parts = [], dir = [];
  let off = 0;
  const sorted = [...entries].sort((a, b) => (a.name === '[Content_Types].xml' ? -1 : b.name === '[Content_Types].xml' ? 1 : 0));
  for (const { name, data } of sorted) {
    const nm = enc.encode(name), crc = crc32(data), h = new Uint8Array(30 + nm.length), v = new DataView(h.buffer);
    v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x0800, true); v.setUint16(8, 0, true);
    v.setUint16(10, 0, true); v.setUint16(12, 0x21, true); v.setUint32(14, crc, true); v.setUint32(18, data.length, true);
    v.setUint32(22, data.length, true); v.setUint16(26, nm.length, true); v.setUint16(28, 0, true); h.set(nm, 30);
    const c = new Uint8Array(46 + nm.length), w = new DataView(c.buffer);
    w.setUint32(0, 0x02014b50, true); w.setUint16(4, 20, true); w.setUint16(6, 20, true); w.setUint16(8, 0x0800, true);
    w.setUint16(10, 0, true); w.setUint16(12, 0, true); w.setUint16(14, 0x21, true); w.setUint32(16, crc, true);
    w.setUint32(20, data.length, true); w.setUint32(24, data.length, true); w.setUint16(28, nm.length, true);
    w.setUint32(42, off, true); c.set(nm, 46);
    parts.push(h, data); dir.push(c); off += h.length + data.length;
  }
  const dsize = dir.reduce((a, c) => a + c.length, 0), end = new Uint8Array(22), x = new DataView(end.buffer);
  x.setUint32(0, 0x06054b50, true); x.setUint16(8, sorted.length, true); x.setUint16(10, sorted.length, true);
  x.setUint32(12, dsize, true); x.setUint32(16, off, true);
  const all = new Uint8Array(off + dsize + 22);
  let p = 0;
  for (const a of [...parts, ...dir, end]) { all.set(a, p); p += a.length; }
  return all;
}
export const xmlEscape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Replace the [PLACEHOLDER] text in the document, headers and footers with the student's details. Empty fields keep
// their placeholder so nothing silently goes missing.
export async function fillDocx(bytes, st) {
  const v = values(st), dec = new TextDecoder(), enc = new TextEncoder();
  const entries = (await readZip(bytes)).filter((en) => !en.name.endsWith('/'));
  let replaced = 0;
  for (const en of entries) {
    if (!/^word\/(document|header\d*|footer\d*)\.xml$/.test(en.name)) continue;
    const xml = dec.decode(en.data).replace(/\[[A-Z ]+\]/g, (m) => {
      if (m in v && v[m]) { replaced++; return xmlEscape(v[m]); }
      return m;
    });
    en.data = enc.encode(xml);
  }
  return { bytes: writeZip(entries), replaced };
}
export function fileName(st) {
  const s = normalize(st), base = [s.r, 'internship-report'].filter(Boolean).join('-');
  return base.replace(/[^A-Za-z0-9-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').toLowerCase() + '.docx';
}
