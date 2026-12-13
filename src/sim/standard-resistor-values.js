// Standard resistor values (/tools/standard-resistor-values/): the IEC 60063 E series E6, E12, E24, E48, E96 and E192,
// typed from the standard lists (cross-checked in scripts/test-sims.mjs against the lists in the eseries Python package,
// github.com/rob-smallshire/eseries, and against the formula round(10^(i/n)) with its documented exceptions).
// Adds a nearest standard value finder across decades, the next value up and down, a two resistor series or parallel
// match, colour bands, URL hash state and the printable tables. Plain JS, no DOM, shared with the page, the XLSX
// builder and scripts/test-sims.mjs.

export const SOURCES = {
  wiki: { name: 'Wikipedia, E series of preferred numbers', url: 'https://en.wikipedia.org/wiki/E_series_of_preferred_numbers' },
  vishay: { name: 'Vishay, standard resistance values table', url: 'https://www.vishay.com/docs/31001/dectable.pdf' },
  mit: { name: 'MIT 6.101, standard component values', url: 'https://web.mit.edu/6.101/www/reference/standard-values.pdf' },
};

// Two significant digits for E6 to E24, three for E48 to E192. Values are mantissas: 10 means 1.0, 100 means 1.00.
const E24 = [10, 11, 12, 13, 15, 16, 18, 20, 22, 24, 27, 30, 33, 36, 39, 43, 47, 51, 56, 62, 68, 75, 82, 91];
const E192 = [100, 101, 102, 104, 105, 106, 107, 109, 110, 111, 113, 114, 115, 117, 118, 120, 121, 123, 124, 126, 127, 129,
  130, 132, 133, 135, 137, 138, 140, 142, 143, 145, 147, 149, 150, 152, 154, 156, 158, 160, 162, 164, 165, 167,
  169, 172, 174, 176, 178, 180, 182, 184, 187, 189, 191, 193, 196, 198, 200, 203, 205, 208, 210, 213, 215, 218,
  221, 223, 226, 229, 232, 234, 237, 240, 243, 246, 249, 252, 255, 258, 261, 264, 267, 271, 274, 277, 280, 284,
  287, 291, 294, 298, 301, 305, 309, 312, 316, 320, 324, 328, 332, 336, 340, 344, 348, 352, 357, 361, 365, 370,
  374, 379, 383, 388, 392, 397, 402, 407, 412, 417, 422, 427, 432, 437, 442, 448, 453, 459, 464, 470, 475, 481,
  487, 493, 499, 505, 511, 517, 523, 530, 536, 542, 549, 556, 562, 569, 576, 583, 590, 597, 604, 612, 619, 626,
  634, 642, 649, 657, 665, 673, 681, 690, 698, 706, 715, 723, 732, 741, 750, 759, 768, 777, 787, 796, 806, 816,
  825, 835, 845, 856, 866, 876, 887, 898, 909, 920, 931, 942, 953, 965, 976, 988];
const every = (a, k) => a.filter((_, i) => i % k === 0);

export const SERIES = {
  E6: { n: 6, digits: 2, tol: 20, list: every(E24, 4) },
  E12: { n: 12, digits: 2, tol: 10, list: every(E24, 2) },
  E24: { n: 24, digits: 2, tol: 5, list: E24 },
  E48: { n: 48, digits: 3, tol: 2, list: every(E192, 4) },
  E96: { n: 96, digits: 3, tol: 1, list: every(E192, 2) },
  E192: { n: 192, digits: 3, tol: 0.5, list: E192 },
};
export const NAMES = Object.keys(SERIES);
// Mantissa as a number from 1 to just under 10.
export const mant = (s) => SERIES[s].list.map((v) => v / 10 ** (SERIES[s].digits - 1));
export const tolText = (s) => (s === 'E192' ? '0.5 %, 0.25 %, 0.1 %' : `${SERIES[s].tol} %`);

// Formula value for position i: round(10^(i/n)) to the series' significant digits.
export function formula(s, i) {
  const { n, digits } = SERIES[s];
  return Math.round(10 ** (i / n) * 10 ** (digits - 1));
}
// Positions where the official list differs from the formula.
export function exceptions(s) {
  return SERIES[s].list.map((v, i) => ({ i, official: v, formula: formula(s, i) })).filter((x) => x.official !== x.formula);
}

const clean = (x) => Number(x.toPrecision(6));
// Every value of a series between lo and hi ohms, inclusive.
export function valuesBetween(s, lo = 1, hi = 10e6) {
  const out = [], m = mant(s);
  for (let d = Math.floor(Math.log10(lo)) - 1; d <= Math.ceil(Math.log10(hi)); d++) for (const x of m) { const v = clean(x * 10 ** d); if (v >= lo * (1 - 1e-9) && v <= hi * (1 + 1e-9)) out.push(v); }
  return out;
}

// Format ohms the resistor way: 4.7 Ω, 470 Ω, 4.7 kΩ, 1 MΩ (trailing zeros dropped).
export function ohms(v) {
  if (!Number.isFinite(v) || v <= 0) return '';
  const [d, p] = v >= 1e6 ? [1e6, 'M'] : v >= 1e3 ? [1e3, 'k'] : [1, ''];
  return `${String(Number((v / d).toPrecision(6)))} ${p}Ω`;
}
// RKM code used on schematics and parts lists: 4R7, 470R, 4K7, 1M0.
export function rkm(v) {
  if (!Number.isFinite(v) || v <= 0) return '';
  const [d, p] = v >= 1e6 ? [1e6, 'M'] : v >= 1e3 ? [1e3, 'K'] : [1, 'R'];
  const s = String(Number((v / d).toPrecision(6)));
  return s.includes('.') ? s.replace('.', p) : s + p;
}

// Parse "4.7k", "4k7", "470R", "1M", "2,200", "1.5 kΩ", "10 ohm". Returns ohms or NaN.
export function parseOhms(t) {
  let s = String(t ?? '').trim().replace(/,/g, '').replace(/\s+/g, '').replace(/(Ω|ohms?)$/i, '');
  if (!s) return NaN;
  const mult = { R: 1, r: 1, k: 1e3, K: 1e3, m: 1e6, M: 1e6, G: 1e9, g: 1e9 };
  let m = s.match(/^(\d+)([RrKkMmGg])(\d+)$/); // 4k7 style
  if (m) return Number(`${m[1]}.${m[3]}`) * mult[m[2]];
  m = s.match(/^(\d*\.?\d+(?:e[+-]?\d+)?)([RrKkMmGg]?)$/);
  if (!m) return NaN;
  const v = Number(m[1]) * (m[2] ? mult[m[2]] : 1);
  return Number.isFinite(v) ? v : NaN;
}

// Nearest values in a series to a target in ohms: below (largest value at or under), above (smallest at or over),
// and the nearest by percentage error. Works across decades (9.5 kΩ in E12 gives 8.2 kΩ and 10 kΩ).
export function nearest(s, r) {
  if (!SERIES[s] || !(r > 0) || !Number.isFinite(r)) return null;
  const d = Math.floor(Math.log10(r)), m = mant(s);
  const cand = [];
  for (const dd of [d - 1, d, d + 1]) for (const x of m) cand.push(clean(x * 10 ** dd));
  cand.sort((a, b) => a - b);
  const eq = cand.find((v) => Math.abs(v - r) <= r * 1e-9);
  const below = eq ?? [...cand].reverse().find((v) => v <= r);
  const above = eq ?? cand.find((v) => v >= r);
  const err = (v) => ((v - r) / r) * 100;
  const best = Math.abs(err(below)) <= Math.abs(err(above)) ? below : above;
  const idx = cand.indexOf(best);
  return { target: r, below, above, best, err: err(best), errBelow: err(below), errAbove: err(above), exact: eq !== undefined, prev: cand[idx - 1], next: cand[idx + 1], tol: SERIES[s].tol };
}

// The same target in every series, for the comparison table.
export const allSeries = (r) => NAMES.map((s) => ({ s, ...nearest(s, r) }));

// Best two resistor match from one series: series pair (a + b) or parallel pair (a ‖ b), within a decade of r.
export function pair(s, r) {
  if (!SERIES[s] || !(r > 0) || !Number.isFinite(r)) return null;
  // Search from r/100 up to r × 100, but not above 10 MΩ (or r itself when r is larger), the usual top of a parts range.
  const lo = r / 100, hi = Math.max(r * 1.2, Math.min(r * 100, 10e6));
  const vals = valuesBetween(s, lo, hi);
  let ser = null, par = null;
  for (let i = 0; i < vals.length; i++) for (let j = i; j < vals.length; j++) {
    const a = vals[i], b = vals[j];
    const vs = a + b, es = Math.abs(vs - r) / r;
    if (!ser || es < ser.e - 1e-12) ser = { a, b, v: vs, e: es };
    const vp = (a * b) / (a + b), ep = Math.abs(vp - r) / r;
    if (!par || ep < par.e - 1e-12) par = { a, b, v: vp, e: ep };
  }
  const f = (x) => ({ a: x.a, b: x.b, v: x.v, err: ((x.v - r) / r) * 100 });
  return { series: f(ser), parallel: f(par), lo, hi };
}

// Colour bands: 4 band for 2 digit series, 5 band for 3 digit series. Tolerance colour from the series tolerance.
export const COLOURS = ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white'];
const TOL_COL = { 20: 'none', 10: 'silver', 5: 'gold', 2: 'red', 1: 'brown', 0.5: 'green' };
export function bands(v, s) {
  if (!(v > 0) || !SERIES[s]) return null;
  const digits = SERIES[s].digits;
  const e = Math.floor(Math.log10(v)) - (digits - 1);
  const sig = Math.round(v / 10 ** e);
  if (e < -2 || e > 9) return null;
  const ds = String(sig).padStart(digits, '0').split('').map(Number);
  const mul = e === -1 ? 'gold' : e === -2 ? 'silver' : COLOURS[e];
  return [...ds.map((d) => COLOURS[d]), mul, TOL_COL[SERIES[s].tol]];
}

// URL hash: #s=E24&r=4700
export function parseHash(h = '') {
  const q = new URLSearchParams(String(h).replace(/^#/, ''));
  const s = SERIES[q.get('s')] ? q.get('s') : 'E24';
  const r = parseOhms(q.get('r'));
  return { s, r: r > 0 && r < 1e12 ? r : 4700 };
}
export function makeHash({ s = 'E24', r = 4700 } = {}) {
  return new URLSearchParams({ s, r: String(clean(r)) }).toString();
}
