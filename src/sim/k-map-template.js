// K map template engine: map layouts for 2, 3, 4 and 5 variables with Gray code labels and the minterm number of
// every cell, worked out from the variable bits. Plain JS, no DOM; shared by the page, the tool and scripts/test-sims.mjs.
//
// Variable order: the first variable (A) is the most significant bit of the cell number, the last one the least.
// The layout matches the K map calculator on this site:
//   2 variables: rows A, columns B          (2 x 2)
//   3 variables: rows A, columns BC         (2 x 4)
//   4 variables: rows AB, columns CD        (4 x 4)
//   5 variables: two 4 x 4 maps, one for A = 0 and one for A = 1, each with rows BC and columns DE.

/** Gray code of a binary number: g = b XOR (b >> 1). */
export const gray = (b) => b ^ (b >> 1);
/** Binary number back from its Gray code: XOR of every right shift. */
export function grayInv(g) { let b = 0; for (let x = g; x; x >>= 1) b ^= x; return b; }
/** The reflected Gray sequence of `bits` bits, as numbers. */
export const graySeq = (bits) => Array.from({ length: 1 << bits }, (_, i) => gray(i));
/** Fixed width bit string. */
export const bin = (x, w) => (w ? x.toString(2).padStart(w, '0') : '');

export const SIZES = [2, 3, 4, 5];
export const DEFAULT_VARS = 'ABCDE';

/** Geometry of the map for n variables. cell(map, r, c) gives the minterm number of a grid position. */
export function layout(n) {
  if (!SIZES.includes(n)) throw new Error('K map templates cover 2 to 5 variables');
  const mapBits = n === 5 ? 1 : 0;
  const rb = n <= 3 ? 1 : 2, cb = n - mapBits - rb;
  const rows = graySeq(rb), cols = graySeq(cb);
  const cell = (mp, r, c) => (mp << (rb + cb)) | (rows[r] << cb) | cols[c];
  const grid = Array.from({ length: 1 << mapBits }, (_, mp) => rows.map((_, r) => cols.map((_, c) => cell(mp, r, c))));
  return { n, maps: 1 << mapBits, mapBits, rb, cb, rows, cols, cell, grid };
}

/** Which variables label the map selector, the rows and the columns. */
export function axisVars(n, vars = DEFAULT_VARS) {
  const L = layout(n), v = vars.slice(0, n).split('');
  return { map: v.slice(0, L.mapBits), row: v.slice(L.mapBits, L.mapBits + L.rb), col: v.slice(L.mapBits + L.rb) };
}

/** Where a minterm sits: map, row and column positions plus the Gray labels it sits under. */
export function locate(k, n) {
  const L = layout(n);
  if (!(Number.isInteger(k) && k >= 0 && k < 1 << n)) throw new Error(`Cell numbers for ${n} variables run from 0 to ${(1 << n) - 1}`);
  const mp = k >> (L.rb + L.cb), rc = (k >> L.cb) & ((1 << L.rb) - 1), cc = k & ((1 << L.cb) - 1);
  const row = L.rows.indexOf(rc), col = L.cols.indexOf(cc);
  return { k, map: mp, row, col, bits: bin(k, n), rowCode: bin(rc, L.rb), colCode: bin(cc, L.cb) };
}

/** The grid neighbours of a position, with wrap around on every edge, and the same position on the other 5 variable map. */
export function neighbours(n, mp, r, c) {
  const L = layout(n), R = L.rows.length, C = L.cols.length, out = [];
  const add = (m, rr, cc) => { const k = L.cell(m, rr, cc); if (k !== L.cell(mp, r, c) && !out.includes(k)) out.push(k); };
  add(mp, (r + 1) % R, c); add(mp, (r + R - 1) % R, c); add(mp, r, (c + 1) % C); add(mp, r, (c + C - 1) % C);
  if (L.maps === 2) add(1 - mp, r, c);
  return out;
}

/** Literals of a row or column label: for SOP a 1 is the plain variable and a 0 its complement; for POS the reverse. */
export function literals(code, names, kind = 'sop') {
  const w = names.length;
  return names.map((name, i) => { const one = ((code >> (w - 1 - i)) & 1) === 1; return { name, neg: kind === 'pos' ? one : !one }; });
}
/** Plain text of a label term: A′B for SOP, (A + B′) for POS. */
export function termText(code, names, kind = 'sop') {
  const L = literals(code, names, kind).map((l) => l.name + (l.neg ? '′' : ''));
  return kind === 'pos' ? (L.length > 1 ? `(${L.join(' + ')})` : L[0]) : L.join('');
}
/** HTML of a label term with one overline per complemented letter, so the bars never merge into one long bar. */
export function termHtml(code, names, kind = 'sop') {
  const L = literals(code, names, kind).map((l) => (l.neg ? `<span class="kt-ov">${l.name}</span>` : `<span class="kt-lt">${l.name}</span>`));
  return kind === 'pos' ? (L.length > 1 ? `(${L.join('+')})` : L[0]) : L.join('');
}

// ---------- Settings, kept in the URL hash ----------
export const PER_PAGE = [2, 4, 6];
export const DEFAULTS = { n: 0, vars: DEFAULT_VARS, kind: 'sop', gray: true, nums: true, terms: false, per: 4, ones: [], zeros: [], dcs: [] };

/** Valid variable names: n distinct single letters A to Z, else the default letters. */
export function cleanVars(s, n) {
  const v = String(s || '').toUpperCase().replace(/[^A-Z]/g, '');
  return v.length === n && new Set(v).size === n ? v : DEFAULT_VARS.slice(0, n);
}

/** Fills a name list up to 5 letters with unused letters, so every size in the full pack has names (ABCD gives ABCDE). */
export function padVars(v) { let out = v; for (const ch of 'ABCDEVWXYZ') { if (out.length >= 5) break; if (!out.includes(ch)) out += ch; } return out; }

const list = (s, max) => [...new Set(String(s || '').split(',').map((x) => x.trim()).filter((x) => /^\d+$/.test(x)).map(Number).filter((x) => x < max))].sort((a, b) => a - b);

/** n = 0 means the full pack (every size); the practice map then uses 4 variables. */
export function parseHash(h) {
  const p = new URLSearchParams(String(h || '').replace(/^#/, ''));
  const nn = Number(p.get('n'));
  const n = SIZES.includes(nn) ? nn : 0, pn = n || 4, N = 1 << pn;
  const per = Number(p.get('per'));
  const ones = list(p.get('m'), N), dcs = list(p.get('d'), N).filter((x) => !ones.includes(x)), zeros = list(p.get('z'), N).filter((x) => !ones.includes(x) && !dcs.includes(x));
  return {
    n, vars: padVars(cleanVars(p.get('v'), pn)), kind: p.get('k') === 'pos' ? 'pos' : 'sop',
    gray: p.get('g') !== '0', nums: p.get('i') !== '0', terms: p.get('t') === '1',
    per: PER_PAGE.includes(per) ? per : DEFAULTS.per, ones, zeros, dcs,
  };
}
export function makeHash(s) {
  const p = new URLSearchParams();
  const pn = s.n || 4;
  if (s.n) p.set('n', String(s.n));
  const v = s.vars.slice(0, pn);
  if (v !== DEFAULT_VARS.slice(0, pn)) p.set('v', v);
  if (s.kind === 'pos') p.set('k', 'pos');
  if (!s.gray) p.set('g', '0');
  if (!s.nums) p.set('i', '0');
  if (s.terms) p.set('t', '1');
  if (s.per !== DEFAULTS.per) p.set('per', String(s.per));
  if (s.ones.length) p.set('m', s.ones.join(','));
  if (s.zeros.length) p.set('z', s.zeros.join(','));
  if (s.dcs.length) p.set('d', s.dcs.join(','));
  return p.toString().replace(/%2C/g, ',');
}

/** Link that opens the same map in the K map calculator (its hash: n, m, d, k, v). Unfilled cells count as 0 there. */
export function calcLink(s) {
  const n = s.n || 4, p = new URLSearchParams({ n: String(n), m: s.ones.join(',') });
  if (s.dcs.length) p.set('d', s.dcs.join(','));
  if (s.kind === 'pos') p.set('k', 'pos');
  const v = s.vars.slice(0, n);
  if (v !== DEFAULT_VARS.slice(0, n)) p.set('v', v);
  return `/tools/k-map-calculator/#${p.toString().replace(/%2C/g, ',')}`;
}

/** Click cycle for practice: blank, 1, 0, X, blank. Returns the new lists. */
export function cycle(s, k) {
  const ones = s.ones.filter((x) => x !== k), zeros = s.zeros.filter((x) => x !== k), dcs = s.dcs.filter((x) => x !== k);
  if (s.ones.includes(k)) zeros.push(k);
  else if (s.zeros.includes(k)) dcs.push(k);
  else if (!s.dcs.includes(k)) ones.push(k);
  const srt = (a) => a.sort((x, y) => x - y);
  return { ones: srt(ones), zeros: srt(zeros), dcs: srt(dcs) };
}
export const valueOf = (s, k) => (s.ones.includes(k) ? '1' : s.zeros.includes(k) ? '0' : s.dcs.includes(k) ? 'X' : '');

/** Sizes that print for a setting: one size, or all four in the full pack. */
export const sheetSizes = (n) => (n ? [n] : SIZES);
/** Maps on one printed page: 5 variable pairs are twice as wide, so they print half as many. */
export const mapsOnPage = (n, per) => (n === 5 ? Math.max(1, per / 2) : per);

// ---------- Worked examples (also checked in scripts/test-sims.mjs) ----------
/** JK flip flop next state with Q on the rows and J K on the columns: the minterms where Q(next) = 1. */
export function jkOnes() {
  const out = [];
  for (let k = 0; k < 8; k++) { const q = (k >> 2) & 1, j = (k >> 1) & 1, kk = k & 1; const next = j && kk ? 1 - q : j ? 1 : kk ? 0 : q; if (next) out.push(k); }
  return out;
}

// ---------- HTML for the maps (strings only, used by the page at build time and by the tool in the browser) ----------
const word = { 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five' };

/** One K map as a CSS grid of boxes. opts: vars, kind, gray, nums, terms, value(k) for practice fills, live (clickable cells). */
export function mapHtml(n, o = {}) {
  const { vars = DEFAULT_VARS, kind = 'sop', gray: showGray = true, nums = true, terms = false, value = () => '', live = false } = o;
  const L = layout(n), ax = axisVars(n, vars), C = L.cols.length;
  const head = (code, names, w) => `${showGray ? `<span class="kt-g">${bin(code, w)}</span>` : ''}${terms ? `<span class="kt-t">${termHtml(code, names, kind)}</span>` : ''}`;
  const one = (mp) => {
    let h = `<div class="kt-grid kt-c${C}" style="--cols:${C}">`;
    h += `<div class="kt-corner"><span class="kt-cv">${ax.col.join('')}</span><span class="kt-rv">${ax.row.join('')}</span></div>`;
    L.cols.forEach((c) => (h += `<div class="kt-ch">${head(c, ax.col, L.cb)}</div>`));
    L.rows.forEach((r, i) => {
      h += `<div class="kt-rh">${head(r, ax.row, L.rb)}</div>`;
      L.cols.forEach((_, j) => {
        const k = L.cell(mp, i, j), v = value(k);
        const cls = `kt-cell${v === '1' ? ' v1' : v === '0' ? ' v0' : v === 'X' ? ' vx' : ''}`;
        const attrs = live ? ` data-k="${k}" tabindex="0" role="button" aria-label="Cell ${k}${v ? `, value ${v}` : ', empty'}"` : ` data-k="${k}"`;
        h += `<div class="${cls}"${attrs}>${nums ? `<i>${k}</i>` : ''}${v ? `<b>${v}</b>` : ''}</div>`;
      });
    });
    return h + '</div>';
  };
  if (L.maps === 1) return `<div class="kt-map kt-n${n}">${one(0)}</div>`;
  const sel = (mp) => `<p class="kt-sel">${ax.map[0]} = ${mp}${terms ? ` <span class="kt-t">${termHtml(mp, ax.map, kind)}</span>` : ''}</p>`;
  return `<div class="kt-map kt-n5"><div class="kt-half">${sel(0)}${one(0)}</div><div class="kt-half">${sel(1)}${one(1)}</div></div>`;
}

/** Answer lines under each printed map. */
const answer = (kind) => `<p class="kt-line"><span>F = ${kind === 'pos' ? 'ΠM' : 'Σm'}(</span><span class="kt-fill"></span><span>)</span></p><p class="kt-line"><span>F =</span><span class="kt-fill"></span></p>`;

/** Cell size in CSS px when printed on A4 (186 mm wide, about 700 px), so each page fills the sheet without overflowing. */
export const PRINT_CELL = { 2: { 2: 110, 4: 100, 6: 80 }, 3: { 2: 68, 4: 66, 6: 66 }, 4: { 2: 84, 4: 66, 6: 42 }, 5: { 2: 70, 4: 64, 6: 36 } };

/** One printed page of blank maps for n variables. */
export function pageHtml(n, s) {
  const ax = axisVars(n, s.vars), count = mapsOnPage(n, s.per), all = s.vars.slice(0, n).split('');
  const lay = n === 5 ? 'Two maps side by side, one for each value of the first variable' : `Rows ${ax.row.join('')}, columns ${ax.col.join('')}`;
  let h = `<section class="kts-page" data-size="${n}"><h2 class="kts-h">${word[n]} variable K maps <small>${1 << n} cells, ${s.kind === 'pos' ? 'POS (group the 0s)' : 'SOP (group the 1s)'}</small></h2>`;
  h += `<p class="kts-lay">${lay}${n === 5 ? ` (${ax.map[0]}), rows ${ax.row.join('')}, columns ${ax.col.join('')}` : ''}. Cell number = ${all.join('')} read as binary, ${all[0]} the most significant bit.</p>`;
  h += `<div class="kts-maps kts-p${s.per}${n === 5 ? ' kts-wide' : ''}" style="--pc:${PRINT_CELL[n][s.per]}px">`;
  for (let i = 1; i <= count; i++) h += `<div class="kts-one"><p class="kts-no">Map ${i}</p>${mapHtml(n, { vars: s.vars, kind: s.kind, gray: s.gray, nums: s.nums, terms: s.terms })}${answer(s.kind)}</div>`;
  return h + '</div></section>';
}

/** Gray code reference rows for `bits` bits: decimal, binary, Gray. */
export const grayRows = (bits) => Array.from({ length: 1 << bits }, (_, b) => ({ dec: b, bin: bin(b, bits), gray: bin(gray(b), bits) }));
