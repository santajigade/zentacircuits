// Mini project report format (/tools/mini-project-report-format/): the chapter by chapter structure of a mini project
// report for a small electronics team build (hardware, software or both) done in one semester, how that structure
// lines up with three published college formats, the filled front pages (cover, bonafide certificate, team declaration),
// the components and cost table, the test results table, a page and word budget that depends on the kind of project,
// a submission checklist, URL hash state, and filling the editable DOCX template in the browser.
// Plain JS, no DOM. Shared with the page, scripts/make-mini-project-docx.mjs and scripts/test-sims.mjs.
// The ZIP reader and writer are the ones the internship report tool already ships.
import { crc32, readZip, writeZip, xmlEscape } from './internship-report-format.js';
export { crc32, readZip, writeZip, xmlEscape };

// ---------- Project details ----------
// k is the hash key, ph the placeholder written in the DOCX template and shown in the preview while a field is empty.
export const FIELDS = [
  { k: 't', label: 'Project title', ph: '[PROJECT TITLE]', max: 140, hint: 'IR object counter with a 555 timer and seven segment display' },
  { k: 'cc', label: 'Course name', ph: '[COURSE NAME]', max: 60, hint: 'Mini Project' },
  { k: 'deg', label: 'Degree', ph: '[DEGREE]', max: 60, hint: 'Bachelor of Engineering' },
  { k: 'd', label: 'Branch (programme)', ph: '[BRANCH]', max: 80, hint: 'Electronics and Telecommunication Engineering' },
  { k: 'c', label: 'College', ph: '[COLLEGE NAME]', max: 100, hint: 'XYZ College of Engineering, Nashik' },
  { k: 'u', label: 'University', ph: '[UNIVERSITY]', max: 100, hint: 'ABC University' },
  { k: 'g', label: 'Project guide', ph: '[GUIDE NAME]', max: 60, hint: 'Prof. A. B. Kale' },
  { k: 'gd', label: 'Guide designation', ph: '[GUIDE DESIGNATION]', max: 60, hint: 'Assistant Professor' },
  { k: 'hod', label: 'Head of department', ph: '[HEAD OF DEPARTMENT]', max: 60, hint: 'Dr. S. M. Pawar' },
];
export const fieldOf = (k) => FIELDS.find((f) => f.k === k) || null;
// Worked out from the semester, the year and the lists.
export const DERIVED = { sem: '[SEMESTER]', yr: '[YEAR OF STUDY]', ay: '[ACADEMIC YEAR]', team: '[TEAM NAMES]', total: '[TOTAL COST]' };
export const MIN_TEAM = 2, MAX_TEAM = 5, MAX_BOM = 8, MAX_TESTS = 6;
export const DEFAULT_PAGES = 35, MIN_PAGES = 20, MAX_PAGES = 80;
export const KINDS = [
  { id: 'hw', name: 'Mostly hardware' },
  { id: 'mix', name: 'Hardware and code' },
  { id: 'sw', name: 'Mostly software' },
];
export const RESULTS = { p: 'Pass', f: 'Fail' };

// Strip control characters and the list separator, squeeze spaces, trim and cut to the length.
export function clean(v, max = 100) {
  return String(v ?? '').replace(/[\u0000-\u001f\u007f~]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max).trim();
}

// ---------- Semester and academic year ----------
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const YEARS = ['', 'First year', 'Second year', 'Third year', 'Final year'];
export const semRoman = (n) => (Number.isInteger(n) && n >= 1 && n <= 8 ? ROMAN[n] : '');
// Semesters 1 and 2 are the first year, 7 and 8 the final year of a four year degree.
export const yearOfStudy = (n) => (Number.isInteger(n) && n >= 1 && n <= 8 ? YEARS[Math.ceil(n / 2)] : '');
// The academic year that starts in year y: 2026 gives 2026-27.
export function academicYear(y) {
  const n = Number(y);
  if (!Number.isInteger(n) || n < 2000 || n > 2099) return '';
  return `${n}-${String((n + 1) % 100).padStart(2, '0')}`;
}

// ---------- Money ----------
// Indian digit grouping: 123456.5 gives ₹1,23,456.50. Whole rupees print without paise.
export function inr(x) {
  const v = Math.round(Number(x) * 100) / 100;
  if (!Number.isFinite(v)) return '';
  const neg = v < 0, a = Math.abs(v), whole = Math.floor(a), paise = Math.round((a - whole) * 100);
  const s = String(whole), last = s.slice(-3), rest = s.slice(0, -3);
  const grouped = rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last : last;
  return `${neg ? '-' : ''}₹${grouped}${paise ? '.' + String(paise).padStart(2, '0') : ''}`;
}

// ---------- State and URL hash ----------
export function blank() {
  const st = { k: 'mix', p: DEFAULT_PAGES, sem: 0, y: 0, ck: 0, m: [], b: [], x: [] };
  for (const f of FIELDS) st[f.k] = '';
  return st;
}
const int = (v, lo, hi) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };
function members(list) {
  const out = [];
  for (const it of Array.isArray(list) ? list : []) {
    const n = clean(it && it.n, 60), r = clean(it && it.r, 24);
    if (n || r) out.push({ n, r });
  }
  return out.slice(0, MAX_TEAM);
}
function bomRows(list) {
  const out = [];
  for (const it of Array.isArray(list) ? list : []) {
    const p = clean(it && it.p, 60);
    if (!p) continue;
    const q = int(it.q, 1, 9999) ?? 1;
    const c0 = Number(it.c), c = Number.isFinite(c0) && c0 >= 0 && c0 <= 1e6 ? Math.round(c0 * 100) / 100 : 0;
    out.push({ p, q, c });
  }
  return out.slice(0, MAX_BOM);
}
function testRows(list) {
  const out = [];
  for (const it of Array.isArray(list) ? list : []) {
    const t = clean(it && it.t, 60);
    if (!t) continue;
    out.push({ t, e: clean(it.e, 40), m: clean(it.m, 40), r: it.r === 'p' || it.r === 'f' ? it.r : '' });
  }
  return out.slice(0, MAX_TESTS);
}
export function normalize(st = {}) {
  const out = blank();
  for (const f of FIELDS) out[f.k] = clean(st[f.k], f.max);
  out.k = KINDS.some((x) => x.id === st.k) ? st.k : 'mix';
  const p = Number(st.p);
  out.p = Number.isFinite(p) && p > 0 ? Math.round(p) : DEFAULT_PAGES;
  out.sem = int(st.sem, 1, 8) ?? 0;
  out.y = int(st.y, 2000, 2099) ?? 0;
  const ck = Number(st.ck);
  out.ck = Number.isInteger(ck) && ck > 0 ? ck & ((1 << CHECKS.length) - 1) : 0;
  out.m = members(st.m);
  out.b = bomRows(st.b);
  out.x = testRows(st.x);
  return out;
}
// Lists go in numbered keys: m1 and r1 for the first member, b1 "part~qty~rate", x1 "test~expected~measured~result".
export function makeHash(st) {
  const s = normalize(st), p = new URLSearchParams();
  for (const f of FIELDS) if (s[f.k]) p.set(f.k, s[f.k]);
  if (s.k !== 'mix') p.set('k', s.k);
  if (s.p !== DEFAULT_PAGES) p.set('p', String(s.p));
  if (s.sem) p.set('sem', String(s.sem));
  if (s.y) p.set('y', String(s.y));
  s.m.forEach((m, i) => { if (m.n) p.set(`m${i + 1}`, m.n); if (m.r) p.set(`r${i + 1}`, m.r); });
  s.b.forEach((b, i) => p.set(`b${i + 1}`, [b.p, b.q, b.c].join('~')));
  s.x.forEach((x, i) => p.set(`x${i + 1}`, [x.t, x.e, x.m, x.r].join('~')));
  if (s.ck) p.set('ck', s.ck.toString(36));
  return p.toString();
}
// "#ex=counter" loads a worked example; any other keys in the hash override it.
export function parseHash(h = '') {
  const q = new URLSearchParams(String(h).replace(/^#/, ''));
  const ex = EXAMPLES.find((x) => x.id === q.get('ex'));
  const raw = ex ? JSON.parse(JSON.stringify(ex.st)) : {};
  for (const f of FIELDS) if (q.has(f.k)) raw[f.k] = q.get(f.k);
  for (const k of ['k', 'p', 'sem', 'y']) if (q.has(k)) raw[k] = q.get(k);
  if (q.has('ck')) raw.ck = parseInt(q.get('ck') || '0', 36);
  const has = (pre, n) => Array.from({ length: n }, (_, i) => i + 1).some((i) => q.has(`${pre}${i}`));
  if (has('m', MAX_TEAM) || has('r', MAX_TEAM)) raw.m = Array.from({ length: MAX_TEAM }, (_, i) => ({ n: q.get(`m${i + 1}`) || '', r: q.get(`r${i + 1}`) || '' }));
  if (has('b', MAX_BOM)) raw.b = Array.from({ length: MAX_BOM }, (_, i) => { const [p = '', qq = '', c = ''] = (q.get(`b${i + 1}`) || '').split('~'); return { p, q: qq, c }; });
  if (has('x', MAX_TESTS)) raw.x = Array.from({ length: MAX_TESTS }, (_, i) => { const [t = '', e = '', m = '', r = ''] = (q.get(`x${i + 1}`) || '').split('~'); return { t, e, m, r }; });
  return normalize(raw);
}

// ---------- Worked examples ("Try it" buttons) ----------
// Sample students, college and prices, made up for the examples.
export const EXAMPLES = [
  { id: 'counter', name: '555 object counter, 3 members', st: {
    t: 'IR object counter with a 555 timer and seven segment display', cc: 'Mini Project', deg: 'Bachelor of Engineering',
    d: 'Electronics and Telecommunication Engineering', c: 'XYZ College of Engineering, Nashik', u: 'ABC University',
    g: 'Prof. A. B. Kale', gd: 'Assistant Professor', hod: 'Dr. S. M. Pawar', k: 'hw', p: 30, sem: 5, y: 2026,
    m: [{ n: 'Aditya Joshi', r: 'T2301' }, { n: 'Meera Shinde', r: 'T2317' }, { n: 'Kunal Patil', r: 'T2324' }],
    b: [
      { p: 'NE555 timer IC', q: 1, c: 12 }, { p: 'CD4510 BCD counter IC', q: 2, c: 30 }, { p: 'CD4511 display decoder IC', q: 2, c: 25 },
      { p: 'Common cathode seven segment display', q: 2, c: 15 }, { p: 'IR LED and photodiode pair', q: 1, c: 20 },
      { p: 'Resistors, capacitors and IC bases', q: 1, c: 45 }, { p: 'General purpose PCB', q: 1, c: 40 }, { p: '9 V battery with clip', q: 1, c: 35 },
    ],
    x: [
      { t: 'One count per beam break', e: '20 counts for 20 breaks', m: '20 counts', r: 'p' },
      { t: '555 output pulse width', e: 'About 0.5 s', m: '0.52 s', r: 'p' },
      { t: 'Supply current at 9 V', e: 'Below 60 mA', m: '48 mA', r: 'p' },
      { t: 'Three objects per second', e: 'No missed counts', m: '2 missed in 20', r: 'f' },
    ] } },
  { id: 'soil', name: 'Arduino plant watering, 4 members', st: {
    t: 'Arduino based soil moisture monitor with automatic pump control', cc: 'Mini Project', deg: 'Bachelor of Technology',
    d: 'Electronics and Communication Engineering', c: 'PQR Institute of Technology, Coimbatore', u: 'DEF Technological University',
    g: 'Dr. R. Lakshmi', gd: 'Associate Professor', hod: 'Dr. K. Senthil', k: 'mix', p: 40, sem: 6, y: 2025,
    m: [{ n: 'Divya Raman', r: '22EC014' }, { n: 'Harish Kumar', r: '22EC031' }, { n: 'Nandhini S', r: '22EC048' }, { n: 'Vignesh P', r: '22EC057' }],
    b: [
      { p: 'Arduino Uno board', q: 1, c: 450 }, { p: 'Capacitive soil moisture sensor', q: 2, c: 120 }, { p: '5 V single channel relay module', q: 1, c: 60 },
      { p: '5 V mini submersible pump with tube', q: 1, c: 90 }, { p: '16 by 2 LCD with I2C adapter', q: 1, c: 180 },
      { p: 'Jumper wires and breadboard', q: 1, c: 110 }, { p: '9 V 1 A adapter', q: 1, c: 150 },
    ],
    x: [
      { t: 'Sensor reading, dry soil', e: 'Above 600 counts', m: '742 counts', r: 'p' },
      { t: 'Sensor reading, wet soil', e: 'Below 400 counts', m: '318 counts', r: 'p' },
      { t: 'Pump switches on when dry', e: 'Within 2 s', m: '1.1 s', r: 'p' },
      { t: 'Pump stops when wet', e: 'Within 5 s of watering', m: '4 s', r: 'p' },
      { t: 'LCD shows moisture level', e: 'Updates every second', m: 'Updates every second', r: 'p' },
    ] } },
  { id: 'logger', name: 'ESP32 web logger, 5 members', st: {
    t: 'ESP32 classroom temperature logger with a web dashboard', cc: 'Mini Project', deg: 'Bachelor of Engineering',
    d: 'Electronics and Computer Engineering', c: 'LMN Engineering College, Hubballi', u: 'GHI Technological University',
    g: 'Prof. N. V. Hegde', gd: 'Assistant Professor', hod: 'Dr. P. R. Kulkarni', k: 'sw', p: 50, sem: 4, y: 2026,
    m: [{ n: 'Rahul Desai', r: '2GI24EC061' }, { n: 'Sana Mulla', r: '2GI24EC072' }, { n: 'Pooja Naik', r: '2GI24EC077' },
      { n: 'Omkar Bhat', r: '2GI24EC083' }, { n: 'Tejas Rao', r: '2GI24EC090' }],
    b: [
      { p: 'ESP32 development board', q: 1, c: 420 }, { p: 'DS18B20 temperature sensor, waterproof', q: 3, c: 95 },
      { p: '4.7 kilohm pull up resistor', q: 1, c: 2 }, { p: 'USB cable and 5 V charger', q: 1, c: 180 },
    ],
    x: [
      { t: 'Reading against a lab thermometer', e: 'Within 1 °C', m: '0.4 °C apart', r: 'p' },
      { t: 'Dashboard refresh', e: 'Every 10 s', m: 'Every 10 s', r: 'p' },
      { t: 'Reconnects after Wi-Fi drop', e: 'Within 30 s', m: '22 s', r: 'p' },
      { t: 'Logs kept after power cut', e: 'Last 24 h kept', m: 'Last 6 h kept', r: 'f' },
    ] } },
];

// ---------- Validation ----------
export function validate(st) {
  const s = normalize(st), errors = [], warnings = [];
  const missing = FIELDS.filter((f) => !s[f.k]).map((f) => f.label);
  if (!s.sem) missing.push('Semester');
  if (!s.y) missing.push('Academic year');
  const named = s.m.filter((m) => m.n);
  if (!s.m.length) missing.push('Team members');
  else if (named.length < MIN_TEAM) errors.push(`Add at least ${MIN_TEAM} team members with names. This template is for teams of ${MIN_TEAM} to ${MAX_TEAM}.`);
  if (s.m.some((m) => !m.n && m.r)) errors.push('A roll number has no name next to it.');
  if (s.m.some((m) => m.n && !m.r)) warnings.push('Some members have no roll number yet.');
  const rolls = s.m.map((m) => m.r.toUpperCase()).filter(Boolean);
  if (new Set(rolls).size !== rolls.length) errors.push('Two members share a roll number.');
  if (s.b.length && total(s.b) === 0) warnings.push('Every component has a zero price. Enter what you paid.');
  if (s.x.some((x) => !x.r)) warnings.push('Mark each test as pass or fail.');
  return { ok: !errors.length && !missing.length, errors, warnings, missing };
}

// ---------- Values for the placeholders ----------
export const total = (rows) => rows.reduce((a, b) => a + b.q * b.c, 0);
export function teamNames(list) {
  const n = list.filter((m) => m.n).map((m) => (m.r ? `${m.n} (${m.r})` : m.n));
  return n.length <= 1 ? n.join('') : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`;
}
export const memberPh = (i, part) => `[MEMBER ${i} ${part}]`;
export const bomPh = (i, part) => `[PART ${i} ${part}]`;
export const testPh = (i, part) => `[TEST ${i} ${part}]`;
// Every value comes back empty while its field is empty, so the placeholder stays visible.
export function values(st) {
  const s = normalize(st), v = {};
  for (const f of FIELDS) v[f.ph] = s[f.k];
  v[DERIVED.sem] = semRoman(s.sem);
  v[DERIVED.yr] = yearOfStudy(s.sem);
  v[DERIVED.ay] = academicYear(s.y);
  v[DERIVED.team] = teamNames(s.m);
  v[DERIVED.total] = s.b.length ? inr(total(s.b)) : '';
  for (let i = 1; i <= MAX_TEAM; i++) { const m = s.m[i - 1]; v[memberPh(i, 'NAME')] = m ? m.n : ''; v[memberPh(i, 'ROLL')] = m ? m.r : ''; }
  for (let i = 1; i <= MAX_BOM; i++) {
    const b = s.b[i - 1];
    v[bomPh(i, 'NAME')] = b ? b.p : ''; v[bomPh(i, 'QTY')] = b ? String(b.q) : '';
    v[bomPh(i, 'RATE')] = b ? inr(b.c) : ''; v[bomPh(i, 'AMOUNT')] = b ? inr(b.q * b.c) : '';
  }
  for (let i = 1; i <= MAX_TESTS; i++) {
    const x = s.x[i - 1];
    v[testPh(i, 'NAME')] = x ? x.t : ''; v[testPh(i, 'TARGET')] = x ? x.e || 'Not set' : '';
    v[testPh(i, 'MEASURED')] = x ? x.m || 'Not measured' : ''; v[testPh(i, 'RESULT')] = x ? RESULTS[x.r] || 'Not marked' : '';
  }
  return v;
}
export const PH = /\[[A-Z0-9 ]+\]/g;
export function fill(text, st) {
  const v = values(st);
  return String(text).replace(PH, (m) => (m in v && v[m] ? v[m] : m));
}

// Each page is a list of lines: k is the style (title, big, name, text, small, sign, gap, logo, team).
export const PAGES = [
  { id: 'cover', name: 'Cover page', lines: [
    ['small', 'A mini project report on'],
    ['title', '[PROJECT TITLE]'],
    ['small', 'Submitted for the course [COURSE NAME], semester [SEMESTER], in partial fulfilment of the requirements for the degree of'],
    ['big', '[DEGREE]'],
    ['small', 'in'],
    ['big', '[BRANCH]'],
    ['gap', ''],
    ['small', 'Submitted by'],
    ['team', ''],
    ['gap', ''],
    ['small', 'Under the guidance of'],
    ['text', '[GUIDE NAME], [GUIDE DESIGNATION]'],
    ['gap', ''],
    ['logo', 'College logo'],
    ['big', 'Department of [BRANCH]'],
    ['big', '[COLLEGE NAME]'],
    ['text', 'Affiliated to [UNIVERSITY]'],
    ['text', 'Academic year [ACADEMIC YEAR]'],
  ] },
  { id: 'cert', name: 'Bonafide certificate', lines: [
    ['big', '[COLLEGE NAME]'],
    ['text', 'Department of [BRANCH]'],
    ['title', 'Bonafide certificate'],
    ['text', 'Certified that this mini project report titled "[PROJECT TITLE]" is the bonafide work of [TEAM NAMES], who carried out the project under my supervision as part of the course [COURSE NAME] in semester [SEMESTER] ([YEAR OF STUDY]) of [DEGREE] in [BRANCH], [UNIVERSITY], during the academic year [ACADEMIC YEAR].'],
    ['gap', ''],
    ['sign', '[GUIDE NAME]|Project guide|[GUIDE DESIGNATION]||[HEAD OF DEPARTMENT]|Head of the department'],
    ['small', 'Submitted for the mini project viva held on ____________'],
    ['sign', 'Internal examiner||External examiner'],
  ] },
  { id: 'decl', name: 'Team declaration', lines: [
    ['title', 'Declaration'],
    ['text', 'We declare that this mini project report titled "[PROJECT TITLE]" describes work that we did ourselves as a team under the guidance of [GUIDE NAME], [GUIDE DESIGNATION], Department of [BRANCH], [COLLEGE NAME]. Where we have used the work of others, we have cited it.'],
    ['text', 'This report has not been submitted for any other course, degree or diploma.'],
    ['team-sign', ''],
    ['sign', 'Place:|Date:'],
  ] },
];
// Members as they appear on the cover and the declaration: the filled ones, or two placeholders on an empty form.
export function teamLines(st) {
  const s = normalize(st), v = values(s), n = Math.max(s.m.length, s.m.length ? 0 : MIN_TEAM);
  return Array.from({ length: n }, (_, i) => {
    const nm = v[memberPh(i + 1, 'NAME')] || memberPh(i + 1, 'NAME'), r = v[memberPh(i + 1, 'ROLL')] || memberPh(i + 1, 'ROLL');
    return { n: nm, r };
  });
}
export function frontPages(st) {
  return PAGES.map((pg) => ({ id: pg.id, name: pg.name, lines: pg.lines.map(([k, t]) => ({ k, t: fill(t, st) })), team: teamLines(st) }));
}
// Plain text of the front pages for the clipboard.
export function frontText(st) {
  const team = teamLines(st);
  return frontPages(st).map((pg) => {
    const body = pg.lines.flatMap(({ k, t }) => (k === 'gap' ? [''] : k === 'logo' ? ['[College logo]']
      : k === 'team' ? team.map((m) => `${m.n} (Roll No. ${m.r})`)
      : k === 'team-sign' ? ['', ...team.map((m) => `${m.n}, ${m.r}: signature ____________`)]
      : k === 'sign' ? ['', ...t.split('||').map((b) => b.split('|').join('\n'))] : [t]));
    return [pg.name.toUpperCase(), '', ...body].join('\n').replace(/\n{3,}/g, '\n\n');
  }).join('\n\n----------\n\n');
}

// ---------- The report structure ----------
// part: front (roman page numbers), body (arabic from Chapter 1), back. pct: share of the chapter pages for each kind
// of project. text: share of a chapter's pages that is running text, for the word budget. fig: figures or tables per page.
export const SECTIONS = [
  { id: 'cover', part: 'front', title: 'Title page', pages: 1,
    what: 'Project title, course and semester, degree and branch, every team member with roll number, the guide, the department, college, university and academic year.',
    sample: 'A MINI PROJECT REPORT ON IR OBJECT COUNTER WITH A 555 TIMER AND SEVEN SEGMENT DISPLAY. Submitted by Aditya Joshi (T2301), Meera Shinde (T2317) and Kunal Patil (T2324).',
    tips: ['List members in the order your department uses, usually by roll number.', 'No page number on the title page.'] },
  { id: 'cert', part: 'front', title: 'Bonafide certificate', pages: 1,
    what: 'Your guide and head of department confirm that the team did this project in this course and semester. Space for the internal and external examiners after the viva.',
    sample: 'Certified that this mini project report titled "IR object counter with a 555 timer and seven segment display" is the bonafide work of Aditya Joshi (T2301), Meera Shinde (T2317) and Kunal Patil (T2324).',
    tips: ['Copy your department\'s exact certificate wording if it has one.'] },
  { id: 'decl', part: 'front', title: 'Declaration', pages: 1,
    what: 'The team states that the work is its own and that borrowed material is cited. Every member signs.',
    sample: 'We declare that this mini project report describes work that we did ourselves as a team under the guidance of Prof. A. B. Kale.',
    tips: ['One signature line per member, in the same order as the title page.'] },
  { id: 'ack', part: 'front', title: 'Acknowledgement', pages: 1,
    what: 'A short thank you to your guide, the head of department, lab staff who issued parts or instruments, and anyone outside the team who helped.',
    sample: 'We thank Prof. A. B. Kale for checking our counter circuit before we soldered it, and the lab assistant who lent us the oscilloscope for the pulse width tests.',
    tips: ['Half a page is plenty.', 'Say what each person helped with.'] },
  { id: 'abstract', part: 'front', title: 'Abstract', pages: 1,
    what: 'About 150 to 250 words: the problem, what the team built, the main parts, one measured result and where it could be used. End with 4 to 6 keywords.',
    sample: 'This project counts objects that pass an infrared beam. A 555 timer in monostable mode turns each beam break into a clean pulse, two CD4510 counters store the count, and CD4511 decoders drive two seven segment displays. The counter registered 20 of 20 test objects at one object per second. Keywords: 555 timer, IR sensor, counter, seven segment display.',
    tips: ['Write it after the testing chapter.', 'One paragraph, no citations.'] },
  { id: 'contents', part: 'front', title: 'Contents', pages: 1,
    what: 'Chapters, sections and appendices with page numbers, built from the heading styles.',
    sample: 'Right click the contents in Word and choose Update Field, then Update entire table.',
    tips: ['Update it again after the last edit.'] },
  { id: 'lists', part: 'front', title: 'List of figures, tables and abbreviations', pages: 1,
    what: 'Each figure and table with its number, caption and page, then the short forms you use with their full forms.',
    sample: 'Fig 3.1 Block diagram of the object counter. Table 4.1 Components and cost. IR: infrared. BCD: binary coded decimal.',
    tips: ['Leave out a list your report does not need, such as abbreviations in a short report.'] },
  { id: 'ch1', part: 'body', n: 1, title: 'Introduction and objectives', pct: { hw: 10, mix: 10, sw: 10 }, text: 0.9, fig: 0.1,
    subs: ['Motivation', 'Problem statement', 'Objectives', 'Scope of the project'],
    what: 'Why the team picked this problem, the problem in two or three sentences, 3 to 5 objectives you can test, and what the project does not try to do.',
    sample: 'Counting cartons by hand at a small packing unit is slow and error prone. Objectives: count each object once, show counts up to 99, and run for a full shift on a 9 V battery.',
    tips: ['Every objective should come back as a row in the test results table.'] },
  { id: 'ch2', part: 'body', n: 2, title: 'Literature survey and existing solutions', pct: { hw: 12, mix: 12, sw: 12 }, text: 0.9, fig: 0.1,
    subs: ['Existing products', 'Related projects and papers', 'Gap this project fills'],
    what: 'What already exists: commercial products, published projects, application notes. Say what each does well and what it lacks, then how your design differs.',
    sample: 'Commercial digital counters use a slotted optical switch and a microcontroller. This project keeps the parts count low with logic ICs, so every stage can be probed on a breadboard.',
    tips: ['Cite every source as you use it.', 'Five to eight sources is a fair target for a mini project.'] },
  { id: 'ch3', part: 'body', n: 3, title: 'Block diagram and circuit design', pct: { hw: 30, mix: 25, sw: 20 }, text: 0.55, fig: 0.45,
    subs: ['Block diagram', 'Circuit diagram', 'Design calculations', 'Component selection'],
    what: 'The block diagram with each block explained, the full circuit diagram, the calculations behind component values, and why you chose each main part. For a software heavy project, add the flowchart or state diagram here.',
    sample: 'Fig 3.1 shows four blocks: IR sensor, pulse shaper, counter and display. The 555 pulse shaper stretches each beam break into a pulse of about 0.5 s, so a slow object cannot be counted twice.',
    tips: ['Draw diagrams with standard symbols, not photos of a notebook.', 'Number equations (3.1), (3.2).'] },
  { id: 'ch4', part: 'body', n: 4, title: 'Hardware and software implementation', pct: { hw: 22, mix: 25, sw: 30 }, text: 0.6, fig: 0.4,
    subs: ['Components and cost', 'Hardware build', 'Software and code', 'Work split among team members'],
    what: 'How the team built it: the components and cost table, breadboard and PCB stages, photos, the program structure with a flowchart, and who did which part.',
    sample: 'Table 4.1 lists the eight parts used and their cost. The circuit was tested on a breadboard, then soldered on a general purpose PCB. Meera built the sensor stage, Kunal the counter and display, Aditya the enclosure and testing.',
    tips: ['Use photos of your own prototype.', 'Put long code in the appendix and only key parts here.'] },
  { id: 'ch5', part: 'body', n: 5, title: 'Testing and results', pct: { hw: 18, mix: 20, sw: 20 }, text: 0.6, fig: 0.4,
    subs: ['Test setup', 'Test results', 'Discussion'],
    what: 'How you tested each objective, the results table with target, measured value and pass or fail, oscilloscope captures or screenshots, and what explains any failure.',
    sample: 'Table 5.1 gives the results. The counter missed 2 of 20 objects at three objects per second, because the 0.5 s pulse is longer than the gap between them.',
    tips: ['Report failed tests honestly and explain them.', 'Give units with every measured value.'] },
  { id: 'ch6', part: 'body', n: 6, title: 'Conclusion and future scope', pct: { hw: 8, mix: 8, sw: 8 }, text: 0.65, fig: 0,
    subs: ['Conclusion', 'Future scope'],
    what: 'What the team achieved against the objectives, and two or three concrete improvements for a final year version.',
    sample: 'The counter met three of its four objectives. A shorter pulse or a microcontroller input would allow faster conveyor speeds.',
    tips: ['No new results in this chapter.'] },
  { id: 'refs', part: 'back', title: 'References', pages: 1,
    what: 'Datasheets, books, papers and web pages you cited, in the style your department asks for.',
    sample: '[1] Texas Instruments, "NE555, SA555, SE555 precision timers," datasheet. [2] A. Author, Title of the book, edition. City: Publisher, year.',
    tips: ['Numbered in order of first use, or alphabetical, as your guidelines say.'] },
  { id: 'code', part: 'back', title: 'Appendix A: Program code', pages: 1,
    what: 'The full program with comments, in a fixed width font, split by file.',
    sample: 'A.1 moisture_pump.ino, 142 lines. A.2 lcd_display.h, 38 lines.',
    tips: ['Leave it out for a project with no code.'] },
  { id: 'data', part: 'back', title: 'Appendix B: Datasheet extracts and photos', pages: 1,
    what: 'Pin diagrams and key tables from the datasheets you relied on, and extra photos of the prototype.',
    sample: 'B.1 NE555 pin diagram. B.2 CD4511 truth table. B.3 Photo of the finished counter.',
    tips: ['Only the pages you refer to.'] },
];
export const sectionById = (id) => SECTIONS.find((s) => s.id === id) || null;
export const CHAPTERS = SECTIONS.filter((s) => s.part === 'body');

// ---------- How this chapter set lines up with published formats ----------
// Each row: our chapter, then the matching part of the Sathyabama 2024 guidelines and of the MESCOE mini project
// template. The MJP Rohilkhand University guidelines fix the order of the parts but leave chapter names to you.
export const MAP = [
  ['Introduction and objectives', 'Ch 1 Introduction and Ch 3 Aim and scope', 'Introduction (with Motivation) and Problem statement'],
  ['Literature survey and existing solutions', 'Ch 2 Literature survey', 'Not a separate chapter'],
  ['Block diagram and circuit design', 'Ch 4 Materials and methods', 'Software requirement specification (requirements, ER diagram)'],
  ['Hardware and software implementation', 'Ch 4 Materials and methods', 'Implementation (modules, screenshots)'],
  ['Testing and results', 'Ch 5 Results and discussion', 'Part of Implementation'],
  ['Conclusion and future scope', 'Ch 6 Summary and conclusions', 'Conclusion'],
];
export const SOURCES = [
  { id: 'sist', name: 'Sathyabama Institute of Science and Technology', short: 'Sathyabama', url: 'https://www.sathyabama.ac.in/sites/default/files/2024-04/Project%20Guidelines_2024.pdf',
    rules: [['Font', 'Arial, body 12 pt'], ['Headings', 'Chapter 14 pt capitals, sub headings 12 pt capitals'], ['Spacing', '1.5 lines'], ['Margins', 'Left 3 cm, others 2.5 cm'], ['References', 'Alphabetical order']] },
  { id: 'mjpru', name: 'MJP Rohilkhand University', short: 'MJPRU', url: 'https://mjpru.ac.in/pdf/2023/GuidelinesProjectReport12052023.pdf',
    rules: [['Font', 'Times New Roman, text 12 pt'], ['Headings', 'Headings 14 pt bold, subheadings 12 pt bold'], ['Spacing', '1.5 lines, justified'], ['Length', '30 to 50 pages'], ['References', 'Numbered [1] in order of use, single spaced']] },
  { id: 'mescoe', name: 'MESCOE mini project template (Overleaf)', short: 'MESCOE', url: '',
    rules: [['Font', 'Times New Roman 12 pt'], ['Paper', 'A4'], ['Margins', 'Left 3 cm, right 2.5 cm, top and bottom 2.5 cm'], ['Length', 'Up to 35 pages, not counting figures, tables, captions, notes and references']] },
];

// ---------- Formatting rules used in the template ----------
export const FORMAT = [
  ['Paper', 'A4, printed on one side'],
  ['Margins', 'Left 3 cm for binding, right, top and bottom 2.5 cm'],
  ['Body text', 'Times New Roman 12 pt, justified'],
  ['Line spacing', '1.5 lines'],
  ['Chapter heading', '14 pt bold capitals, each chapter on a new page'],
  ['Section heading', '12 pt bold, numbered 1.1, then 1.1.1'],
  ['Figure caption', 'Below the figure, Fig 3.1 style, numbering restarts in each chapter'],
  ['Table caption', 'Above the table, Table 4.1 style, numbering restarts in each chapter'],
  ['Page numbers', 'Bottom centre. Roman (i, ii) for the front pages, 1, 2, 3 from Chapter 1'],
  ['References', 'Numbered [1], [2] in order of first use, unless your guidelines say alphabetical'],
];

// ---------- Page and word budget ----------
export const WORDS_PER_PAGE = 360; // about a full page of 12 pt text at 1.5 spacing with these margins
// Split a target page count into front pages, chapters and back pages. Chapter pages use the largest remainder method,
// so the parts always add up to the target exactly.
export function budget(total, kind = 'mix') {
  const warnings = [];
  const k = KINDS.some((x) => x.id === kind) ? kind : 'mix';
  let t = Math.round(Number(total));
  if (!Number.isFinite(t) || t <= 0) { warnings.push(`Enter a page target. Using ${DEFAULT_PAGES} pages.`); t = DEFAULT_PAGES; }
  if (t < MIN_PAGES) { warnings.push(`${t} pages is too few for every chapter. Using the minimum of ${MIN_PAGES}.`); t = MIN_PAGES; }
  if (t > MAX_PAGES) { warnings.push(`${t} pages is long for a mini project. Using ${MAX_PAGES}.`); t = MAX_PAGES; }
  const big = t >= 50;
  const front = SECTIONS.filter((s) => s.part === 'front').map((s) => ({ id: s.id, title: s.title, pages: s.id === 'contents' && big ? 2 : s.pages }));
  const code = k === 'hw' ? 0 : k === 'sw' && big ? 2 : 1;
  const back = [
    { id: 'refs', title: sectionById('refs').title, pages: big ? 2 : 1 },
    ...(code ? [{ id: 'code', title: sectionById('code').title, pages: code }] : []),
    ...(t >= 30 ? [{ id: 'data', title: sectionById('data').title, pages: 1 }] : []),
  ];
  const sum = (a) => a.reduce((x, s) => x + s.pages, 0);
  const bodyPages = t - sum(front) - sum(back);
  const quota = CHAPTERS.map((c) => (bodyPages * c.pct[k]) / 100);
  const pages = quota.map((q) => Math.max(1, Math.floor(q)));
  let left = bodyPages - pages.reduce((a, b) => a + b, 0);
  const order = quota.map((q, i) => [q - Math.floor(q), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let j = 0; left > 0; j = (j + 1) % order.length, left--) pages[order[j][1]]++;
  const body = CHAPTERS.map((c, i) => ({ id: c.id, n: c.n, title: `Chapter ${c.n}: ${c.title}`, pages: pages[i],
    words: Math.round((pages[i] * WORDS_PER_PAGE * c.text) / 50) * 50, figs: c.fig ? Math.max(1, Math.round(pages[i] * c.fig)) : 0 }));
  return { total: t, kind: k, front, body, back, frontPages: sum(front), bodyPages: sum(body), backPages: sum(back),
    words: body.reduce((a, s) => a + s.words, 0), figs: body.reduce((a, s) => a + s.figs, 0), warnings };
}

// ---------- Submission checklist ----------
export const CHECKS = [
  'Every member\'s name and roll number spelled as in college records',
  'Certificate signed by your guide and head of department',
  'Declaration signed by every team member',
  'Roman page numbers on the front pages, 1 at Chapter 1',
  'Contents, list of figures and list of tables updated after the last edit',
  'Figure captions below (Fig 3.1), table captions above (Table 4.1)',
  'Block and circuit diagrams drawn with standard symbols',
  'Components table total matches what the team spent',
  'Every objective in Chapter 1 has a row in the test results table',
  'Photos of your own working prototype in Chapters 4 and 5',
  'Code listing in the appendix, with comments',
  'Every reference cited in the text, in your department\'s style',
  'Plagiarism check done and your department\'s format sheet followed',
];
export const isChecked = (ck, i) => ((ck >> i) & 1) === 1;
export const toggleCheck = (ck, i) => (ck ^ (1 << i)) & ((1 << CHECKS.length) - 1);

// ---------- DOCX filling ----------
// Find the start of the element `tag` (w:p or w:tr) that holds position pos, and its end.
function enclosing(xml, tag, pos) {
  let s = pos;
  for (;;) {
    s = xml.lastIndexOf(`<${tag}`, s - 1);
    if (s < 0) return null;
    const ch = xml[s + tag.length + 1];
    if (ch === ' ' || ch === '>') break;
  }
  const close = xml.lastIndexOf(`</${tag}>`, pos);
  if (close > s) return null; // pos is not inside this element
  const e = xml.indexOf(`</${tag}>`, pos);
  return e < 0 ? null : [s, e + tag.length + 3];
}
// Remove the table row (or, outside a table, the paragraph) that holds a placeholder. Used for unused member, part
// and test rows. Returns the new XML and how many blocks went.
export function dropRows(xml, ph) {
  let n = 0, i;
  while ((i = xml.indexOf(ph)) >= 0) {
    const r = enclosing(xml, 'w:tr', i) || enclosing(xml, 'w:p', i);
    if (!r) break;
    xml = xml.slice(0, r[0]) + xml.slice(r[1]);
    n++;
  }
  return { xml, n };
}
// Replace the placeholders in the document, headers and footers. Lists with entries drop their unused rows; an empty
// list keeps its placeholder rows, and every empty field keeps its placeholder, so nothing silently goes missing.
export async function fillDocx(bytes, st) {
  const s = normalize(st), v = values(s), dec = new TextDecoder(), enc = new TextEncoder();
  const entries = (await readZip(bytes)).filter((en) => !en.name.endsWith('/'));
  let replaced = 0, dropped = 0;
  for (const en of entries) {
    if (!/^word\/(document|header\d*|footer\d*)\.xml$/.test(en.name)) continue;
    let xml = dec.decode(en.data);
    const drop = (count, max, ph) => { if (count) for (let i = count + 1; i <= max; i++) { const r = dropRows(xml, ph(i)); xml = r.xml; dropped += r.n; } };
    drop(s.m.length, MAX_TEAM, (i) => memberPh(i, 'NAME'));
    drop(s.b.length, MAX_BOM, (i) => bomPh(i, 'NAME'));
    drop(s.x.length, MAX_TESTS, (i) => testPh(i, 'NAME'));
    xml = xml.replace(PH, (m) => {
      if (m in v && v[m]) { replaced++; return xmlEscape(v[m]); }
      return m;
    });
    en.data = enc.encode(xml);
  }
  return { bytes: writeZip(entries), replaced, dropped };
}
export function fileName(st) {
  const s = normalize(st), lead = s.m.find((m) => m.r);
  const base = [lead ? lead.r : '', 'mini-project-report'].filter(Boolean).join('-');
  return base.replace(/[^A-Za-z0-9-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').toLowerCase() + '.docx';
}
