// Bill of materials template (/tools/bill-of-materials-template/): the costing and checking engine behind the browser
// BOM editor, the printable sheet and the Excel file (scripts/make-xlsx-1215.py uses the same rules).
//   order qty     = roundup(qty per board × build qty × (1 + spare % / 100))
//   extended cost = order qty × unit cost
//   cost per board = total extended cost / build qty
// Reference designators are read from text such as "R1, R2, R5" or ranges such as "R1-R4" (also "R1-4"), and the
// quantity per board is checked against the number of designators. Warnings: duplicate designators, quantity
// mismatch, bad ranges or tokens, missing MPN, missing unit cost, zero quantity. CSV export and import (RFC 4180
// quoting), and a share link that packs the rows into the URL hash. Plain JS, no DOM. Tests in scripts/test-sims.mjs.
//
// The example board is a small 555 LED flasher with a 5 V regulator. Every part number was checked on the maker's
// page or datasheet, or a distributor listing, on 15 Dec 2026 (see EXAMPLE_SOURCES). Unit costs in the examples are
// made up for illustration only and are not real prices.

export const FIELDS = ['refs', 'qty', 'value', 'desc', 'mfr', 'mpn', 'pkg', 'unit', 'spare'];
export const HEAD = ['Item', 'Ref designators', 'Qty per board', 'Value', 'Description', 'Manufacturer', 'MPN', 'Package', 'Unit cost', 'Spare %', 'Order qty', 'Extended cost'];
export const MAX_RANGE = 500; // longest range expanded, so "R1-R99999" cannot freeze the page
export const MAX_ROWS = 200;

export const EXAMPLE_SOURCES = [
  { mpn: 'NE555DR', url: 'https://ti.com/product/NE555/part-details/NE555D', note: 'TI NE555 part details: NE555DR active, SOIC (D), 8 pins' },
  { mpn: 'UA78M05CDCYR', url: 'https://www.ti.com/lit/gpn/ua78m', note: 'TI uA78M datasheet package addendum: UA78M05CDCYR active, SOT-223 (DCY)' },
  { mpn: 'CRCW080510K0FKEA', url: 'https://www.vishay.com/docs/20035/dcrcwe3.pdf', note: 'Vishay D/CRCW e3 datasheet, part number scheme' },
  { mpn: 'C0805C104K5RACTU', url: 'https://www.digikey.ca/en/products/detail/kemet/C0805C104K5RACTU/411169', note: 'KEMET 0.1 µF 50 V X7R 0805, active' },
  { mpn: '150080RS75000', url: 'https://www.digikey.com/en/products/detail/w%C3%BCrth-elektronik/150080RS75000/4489916', note: 'Würth red 625 nm LED, 0805, active' },
];

const r = (refs, qty, value, desc, mfr, mpn, pkg, unit, spare) => ({ refs, qty, value, desc, mfr, mpn, pkg, unit, spare });
// Example costs are illustration values, not prices.
const FLASHER = [
  r('U1', 1, 'NE555', 'Timer IC', 'Texas Instruments', 'NE555DR', 'SOIC-8', 0.4, 0),
  r('U2', 1, '5 V', 'Linear regulator, 500 mA', 'Texas Instruments', 'UA78M05CDCYR', 'SOT-223', 0.55, 0),
  r('R1', 1, '10 kΩ', 'Resistor, 1 %, timing', 'Vishay Dale', 'CRCW080510K0FKEA', '0805', 0.02, 10),
  r('R2', 1, '68 kΩ', 'Resistor, 1 %, timing', 'Vishay Dale', 'CRCW080568K0FKEA', '0805', 0.02, 10),
  r('R3, R4', 2, '330 Ω', 'Resistor, 1 %, LED current', 'Vishay Dale', 'CRCW0805330RFKEA', '0805', 0.02, 10),
  r('C1', 1, '10 µF', 'Capacitor, X5R, 16 V, timing', 'KEMET', 'C0805C106K4PACTU', '0805', 0.12, 10),
  r('C2', 1, '10 nF', 'Capacitor, X7R, 50 V, control pin', 'KEMET', 'C0805C103K5RACTU', '0805', 0.03, 10),
  r('C3, C4', 2, '100 nF', 'Capacitor, X7R, 50 V, regulator bypass', 'KEMET', 'C0805C104K5RACTU', '0805', 0.03, 10),
  r('D1, D2', 2, 'Red', 'LED, red, 625 nm', 'Würth Elektronik', '150080RS75000', '0805', 0.06, 5),
  r('J1', 1, '2 pin', 'Pin header, 2.54 mm, power in', 'Würth Elektronik', '61300211121', 'THT 1x2', 0.1, 0),
];
// The same board with four typical mistakes, for the "check" example.
const CHECK = FLASHER.map((x) => ({ ...x }));
CHECK[3] = { ...CHECK[3], refs: 'R2, R1' };          // R1 listed twice
CHECK[4] = { ...CHECK[4], refs: 'R3-R4', qty: 3 };   // range is fine, quantity is wrong
CHECK[7] = { ...CHECK[7], refs: 'C4-C3' };          // range written backwards
CHECK[8] = { ...CHECK[8], mpn: '' };                // no part number

export const EXAMPLES = {
  flasher: { name: '555 LED flasher board', rows: FLASHER, build: 100 },
  check: { name: 'Flasher BOM with four mistakes', rows: CHECK, build: 100 },
  blank: { name: 'Blank BOM', rows: [r('', null, '', '', '', '', '', null, 0), r('', null, '', '', '', '', '', null, 0), r('', null, '', '', '', '', '', null, 0)], build: 1 },
};
export const exampleRows = (k) => (EXAMPLES[k] || EXAMPLES.flasher).rows.map((x) => ({ ...x }));

export const fix = (v, d = 2) => (Number.isFinite(v) ? (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d) : '');
export const money = (v) => (Number.isFinite(v) ? v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '');

// Text to number: blank gives null, "1,5" or "1.5" give 1.5, anything else NaN.
export function num(s) {
  if (s === null || s === undefined) return null;
  if (typeof s === 'number') return Number.isFinite(s) ? s : NaN;
  const t = String(s).trim().replace(/−/g, '-').replace(/^(-?\d+),(\d+)$/, '$1.$2');
  if (t === '') return null;
  return /^-?(\d+\.?\d*|\.\d+)(e-?\d+)?$/i.test(t) ? Number(t) : NaN;
}

// A number field read from text: blank gives null (spare gives 0), a number gives the number, bad text stays as
// text so the editor shows it and the check flags it.
export function numField(f, v) {
  const n = num(v);
  if (n === null) return f === 'spare' ? 0 : null;
  return Number.isFinite(n) ? n : String(v).slice(0, 40);
}

// "R1, R2, R5-R7 r9;C3-5" gives R1 R2 R5 R6 R7 R9 C3 C4 C5. Returns { refs, errors }.
export function parseRefs(text) {
  const refs = [], errors = [];
  const s = String(text ?? '').replace(/[‐-―]/g, '-').replace(/\s*-\s*/g, '-').toUpperCase();
  for (const tok of s.split(/[\s,;]+/).filter(Boolean)) {
    const single = tok.match(/^([A-Z]+)(\d+)$/);
    if (single) { refs.push(tok); continue; }
    const m = tok.match(/^([A-Z]+)(\d+)-([A-Z]*)(\d+)$/);
    if (!m) { errors.push(`"${tok}" is not a designator (use a letter prefix and a number, like R12)`); continue; }
    const [, p, a, p2, b] = m, lo = Number(a), hi = Number(b);
    if (p2 && p2 !== p) { errors.push(`"${tok}" mixes ${p} and ${p2}`); continue; }
    if (hi < lo) { errors.push(`"${tok}" runs backwards; write ${p}${hi}-${p}${lo}`); continue; }
    if (hi - lo + 1 > MAX_RANGE) { errors.push(`"${tok}" covers more than ${MAX_RANGE} parts`); continue; }
    for (let k = lo; k <= hi; k++) refs.push(p + k);
  }
  return { refs, errors };
}

// Natural order R2 before R10, then a compact text with runs of 3 or more as ranges: R1-R4, R7.
export const refKey = (x) => { const m = x.match(/^([A-Z]+)(\d+)$/); return m ? [m[1], Number(m[2])] : [x, 0]; };
export function sortRefs(list) { return [...list].sort((a, b) => { const [pa, na] = refKey(a), [pb, nb] = refKey(b); return pa < pb ? -1 : pa > pb ? 1 : na - nb; }); }
export function compactRefs(list) {
  const out = [], s = sortRefs([...new Set(list)]);
  for (let i = 0; i < s.length;) {
    const [p, n] = refKey(s[i]); let j = i;
    while (j + 1 < s.length && refKey(s[j + 1])[0] === p && refKey(s[j + 1])[1] === refKey(s[j])[1] + 1) j++;
    if (j - i >= 2) out.push(`${p}${n}-${p}${refKey(s[j])[1]}`); else for (let k = i; k <= j; k++) out.push(s[k]);
    i = j + 1;
  }
  return out.join(', ');
}

// Order quantity: rounded to 6 places first, so 1 × 100 × 1.1 = 110.00000000000001 still orders 110.
export function orderQty(qty, build, spare = 0) {
  if (![qty, build, spare].every(Number.isFinite) || qty <= 0 || build <= 0) return 0;
  return Math.ceil(Number((qty * build * (1 + spare / 100)).toFixed(6)));
}

const blankRow = (x) => FIELDS.every((f) => x[f] === null || x[f] === undefined || String(x[f]).trim() === '' || (f === 'spare' && Number(x[f]) === 0));

// Full calculation with warnings. rows: objects with FIELDS (qty, unit, spare as numbers, null or text).
export function computeBOM(rows, build) {
  const B = num(build), warn = [], out = [];
  const okBuild = Number.isInteger(B) && B >= 1;
  if (!okBuild) warn.push({ row: 0, kind: 'build', msg: 'Build quantity must be a whole number of 1 or more.' });
  const seen = new Map();
  rows.forEach((x, i) => {
    const item = i + 1;
    if (blankRow(x)) { out.push({ item, blank: true, refs: [], count: 0, qty: 0, unit: 0, spare: 0, order: 0, ext: 0, bad: [] }); return; }
    const pr = parseRefs(x.refs), bad = [];
    for (const e of pr.errors) bad.push({ kind: 'range', msg: e });
    const inRow = new Set();
    for (const ref of pr.refs) {
      if (inRow.has(ref)) bad.push({ kind: 'dup', msg: `${ref} appears twice in this line` });
      else if (seen.has(ref)) bad.push({ kind: 'dup', msg: `${ref} is also on line ${seen.get(ref)}` });
      inRow.add(ref); if (!seen.has(ref)) seen.set(ref, item);
    }
    const count = pr.refs.length;
    let q = num(x.qty), auto = false;
    if (q === null) { q = count; auto = true; }
    if (!Number.isFinite(q) || q < 0 || !Number.isInteger(q)) { bad.push({ kind: 'qty', msg: 'Quantity per board must be a whole number' }); q = 0; }
    else if (q === 0) bad.push({ kind: 'qty', msg: 'Quantity per board is 0, so nothing is ordered (mark the part DNP instead)' });
    else if (count > 0 && q !== count) bad.push({ kind: 'mismatch', msg: `Quantity ${q} but ${count} designator${count === 1 ? '' : 's'}` });
    else if (count === 0 && !pr.errors.length) bad.push({ kind: 'refs', msg: 'No reference designators' });
    let u = num(x.unit);
    if (u === null) { bad.push({ kind: 'cost', msg: 'No unit cost' }); u = 0; }
    else if (!Number.isFinite(u) || u < 0) { bad.push({ kind: 'cost', msg: 'Unit cost must be a number of 0 or more' }); u = 0; }
    let sp = num(x.spare);
    if (sp === null) sp = 0;
    if (!Number.isFinite(sp) || sp < 0 || sp > 100) { bad.push({ kind: 'spare', msg: 'Spare % must be between 0 and 100' }); sp = 0; }
    if (!String(x.mpn ?? '').trim()) bad.push({ kind: 'mpn', msg: 'No manufacturer part number (MPN)' });
    const order = okBuild ? orderQty(q, B, sp) : 0;
    const ext = order * u;
    out.push({ item, blank: false, refs: pr.refs, count, qty: q, auto, unit: u, spare: sp, order, ext, bad });
    for (const b of bad) warn.push({ row: item, ...b });
  });
  const live = out.filter((o) => !o.blank);
  const total = live.reduce((a, o) => a + o.ext, 0);
  const bare = live.reduce((a, o) => a + o.qty * o.unit, 0);
  return {
    rows: out, warn, build: okBuild ? B : 0,
    lines: live.length,
    placements: live.reduce((a, o) => a + o.qty, 0),
    parts: live.reduce((a, o) => a + o.order, 0),
    total, perBoard: okBuild ? total / B : 0, bare,
  };
}

// CSV (RFC 4180): quote a field holding a comma, quote or line break; double inner quotes.
const q = (v) => { const s = v === null || v === undefined ? '' : String(v); return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const n6 = (v) => (Number.isFinite(v) ? String(Number(v.toFixed(6))) : '');
export function toCSV(rows, build) {
  const c = computeBOM(rows, build), lines = [HEAD.map(q).join(',')];
  rows.forEach((x, i) => {
    const o = c.rows[i];
    if (o.blank) return;
    lines.push([i + 1, x.refs, x.qty ?? '', x.value, x.desc, x.mfr, x.mpn, x.pkg, x.unit ?? '', x.spare ?? '', o.order, n6(o.ext)].map(q).join(','));
  });
  lines.push(['', `Build quantity ${c.build}`, '', '', '', '', '', '', '', 'Total', c.parts, n6(c.total)].map(q).join(','));
  return lines.join('\r\n') + '\r\n';
}
export function parseCSV(text) {
  const rows = []; let row = [], f = '', i = 0, inq = false;
  const s = String(text ?? '').replace(/^﻿/, '');
  while (i < s.length) {
    const ch = s[i];
    if (inq) {
      if (ch === '"' && s[i + 1] === '"') { f += '"'; i += 2; continue; }
      if (ch === '"') { inq = false; i++; continue; }
      f += ch; i++; continue;
    }
    if (ch === '"') { inq = true; i++; continue; }
    if (ch === ',') { row.push(f); f = ''; i++; continue; }
    if (ch === '\r' || ch === '\n') { row.push(f); rows.push(row); row = []; f = ''; i += ch === '\r' && s[i + 1] === '\n' ? 2 : 1; continue; }
    f += ch; i++;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  return rows;
}
// Reads our own CSV back, or any CSV whose header names the columns (Designator, Quantity, Part Number and the like).
const ALIAS = {
  refs: /^(ref(erence)?s?( ?des(ignators?)?)?|designators?|refdes|parts?)$/, qty: /^(qty|quantity)( per board)?$/, value: /^(value|val)$/,
  desc: /^(description|desc|comment)$/, mfr: /^(manufacturer|mfr|mfg|maker)$/, mpn: /^(mpn|manufacturer part (number|no)|part ?(number|no|#)|mfr part)$/,
  pkg: /^(package|footprint|case|package ?\/ ?footprint)$/, unit: /^(unit cost|unit price|cost|price)$/, spare: /^(spare|attrition|overage)( ?%)?$/,
};
export function fromCSV(text) {
  const t = parseCSV(text).filter((r) => r.some((c) => c.trim() !== ''));
  if (!t.length) return { rows: [], build: null, errors: ['The file is empty.'] };
  const head = t[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, ' ').replace(/[()]/g, ''));
  const col = {};
  for (const f of FIELDS) { const k = head.findIndex((h) => ALIAS[f].test(h)); if (k >= 0) col[f] = k; }
  if (col.refs === undefined && col.mpn === undefined) return { rows: [], build: null, errors: ['No designator or MPN column found in the header row.'] };
  const rows = [], errors = []; let build = null;
  for (const line of t.slice(1)) {
    const tot = line.findIndex((c) => /^build quantity \d+$/i.test(c.trim()));
    if (tot >= 0) { build = Number(line[tot].trim().split(' ').pop()); continue; }
    if (rows.length >= MAX_ROWS) { errors.push(`Only the first ${MAX_ROWS} lines were read.`); break; }
    const g = (f) => (col[f] === undefined ? '' : (line[col[f]] ?? '').trim());
    const x = {};
    for (const f of FIELDS) x[f] = g(f);
    for (const f of ['qty', 'unit', 'spare']) x[f] = numField(f, x[f]);
    rows.push(x);
  }
  return { rows, build, errors };
}

// Share link: rows packed as JSON arrays in base64url (UTF-8 safe, works in Node and the browser).
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function b64enc(str) {
  const b = new TextEncoder().encode(str); let o = '';
  for (let i = 0; i < b.length; i += 3) {
    const n = (b[i] << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0);
    o += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (i + 1 < b.length ? B64[(n >> 6) & 63] : '') + (i + 2 < b.length ? B64[n & 63] : '');
  }
  return o;
}
function b64dec(s) {
  const v = [...String(s)].map((c) => B64.indexOf(c));
  if (v.some((x) => x < 0)) throw new Error('bad base64');
  const out = [];
  for (let i = 0; i < v.length; i += 4) {
    const n = (v[i] << 18) | ((v[i + 1] ?? 0) << 12) | ((v[i + 2] ?? 0) << 6) | (v[i + 3] ?? 0);
    out.push((n >> 16) & 255); if (i + 2 < v.length) out.push((n >> 8) & 255); if (i + 3 < v.length) out.push(n & 255);
  }
  return new TextDecoder().decode(new Uint8Array(out));
}
export function makeHash({ rows, build, ex } = {}) {
  const p = new URLSearchParams();
  if (ex && EXAMPLES[ex]) p.set('ex', ex);
  else p.set('d', b64enc(JSON.stringify(rows.filter((x) => !blankRow(x)).map((x) => FIELDS.map((f) => x[f] ?? '')))));
  p.set('b', String(build));
  return p.toString();
}
export function parseHash(h = '') {
  const p = new URLSearchParams(String(h).replace(/^#/, ''));
  const bv = num(p.get('b'));
  const fixB = (d) => (Number.isInteger(bv) && bv >= 1 && bv <= 1e7 ? bv : d);
  if (p.has('d')) {
    try {
      const a = JSON.parse(b64dec(p.get('d')));
      if (Array.isArray(a)) {
        const rows = a.slice(0, MAX_ROWS).filter(Array.isArray).map((v) => Object.fromEntries(FIELDS.map((f, k) => [f, ['qty', 'unit', 'spare'].includes(f) ? numField(f, v[k]) : String(v[k] ?? '').slice(0, 200)])));
        return { ex: null, rows: rows.length ? rows : exampleRows('blank'), build: fixB(1) };
      }
    } catch { /* fall through to the example */ }
  }
  const ex = EXAMPLES[p.get('ex')] ? p.get('ex') : 'flasher';
  return { ex, rows: exampleRows(ex), build: fixB(EXAMPLES[ex].build) };
}
