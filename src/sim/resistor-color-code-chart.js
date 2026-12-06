// Resistor colour code chart (/tools/resistor-color-code-chart/): colour data from IEC 60062:2016, value to bands and
// bands to value for 3, 4, 5 and 6 band resistors, the E6, E12, E24 and E96 series from IEC 60063, value formatting,
// search, URL hash state and the SVG resistor drawings. Plain JS, no DOM, shared with the page and scripts/test-sims.mjs.
import { fmtSI } from './format.js';

// IEC 60062:2016 Table 1. exp is the multiplier as a power of ten, tol the tolerance in percent, tc the temperature
// coefficient in ppm/K. null means the colour has no meaning in that position. Swatch colours are chosen to print well.
export const COLORS = [
  { id: 'black', name: 'Black', hex: '#111111', ink: '#fff', digit: 0, exp: 0, tol: null, tc: 250 },
  { id: 'brown', name: 'Brown', hex: '#7c4a1e', ink: '#fff', digit: 1, exp: 1, tol: 1, tc: 100 },
  { id: 'red', name: 'Red', hex: '#dc2626', ink: '#fff', digit: 2, exp: 2, tol: 2, tc: 50 },
  { id: 'orange', name: 'Orange', hex: '#f97316', ink: '#111', digit: 3, exp: 3, tol: 0.05, tc: 15 },
  { id: 'yellow', name: 'Yellow', hex: '#facc15', ink: '#111', digit: 4, exp: 4, tol: 0.02, tc: 25 },
  { id: 'green', name: 'Green', hex: '#16a34a', ink: '#fff', digit: 5, exp: 5, tol: 0.5, tc: 20 },
  { id: 'blue', name: 'Blue', hex: '#2563eb', ink: '#fff', digit: 6, exp: 6, tol: 0.25, tc: 10 },
  { id: 'violet', name: 'Violet', hex: '#7c3aed', ink: '#fff', digit: 7, exp: 7, tol: 0.1, tc: 5 },
  { id: 'grey', name: 'Grey', hex: '#9ca3af', ink: '#111', digit: 8, exp: 8, tol: 0.01, tc: 1 },
  { id: 'white', name: 'White', hex: '#ffffff', ink: '#111', digit: 9, exp: 9, tol: null, tc: null },
  { id: 'gold', name: 'Gold', hex: '#c9a227', ink: '#111', digit: null, exp: -1, tol: 5, tc: null },
  { id: 'silver', name: 'Silver', hex: '#c0c4cc', ink: '#111', digit: null, exp: -2, tol: 10, tc: null },
  { id: 'pink', name: 'Pink', hex: '#f9a8d4', ink: '#111', digit: null, exp: -3, tol: null, tc: null },
];
// Row for "no band" in the tolerance column (3 band resistors).
export const NONE_TOL = 20;
const BY = new Map(COLORS.map((c) => [c.id, c]));
const ALIAS = { gray: 'grey', purple: 'violet' };
export const color = (id) => BY.get(ALIAS[String(id).toLowerCase()] || String(id).toLowerCase()) || null;
const byDigit = (d) => COLORS.find((c) => c.digit === d);
const byExp = (e) => COLORS.find((c) => c.exp === e);
const byTol = (t) => COLORS.find((c) => c.tol === t);
const byTc = (t) => COLORS.find((c) => c.tc === t);

// Multiplier text: ×1, ×10, ×1k ... ×1G, ×0.1, ×0.01, ×0.001.
export function multText(exp) {
  if (exp < 0) return '×' + (1 / 10 ** -exp).toFixed(-exp);
  const v = 10 ** exp;
  return '×' + (exp >= 9 ? v / 1e9 + 'G' : exp >= 6 ? v / 1e6 + 'M' : exp >= 3 ? v / 1e3 + 'k' : String(v));
}
export const tolText = (t) => (t == null ? '' : `±${t}%`);
export const tcText = (t) => (t == null ? '' : `${t} ppm/K`);

// Resistance text: 4.7 kΩ, 100 Ω, 1 MΩ, 0.47 Ω, 0 Ω. Built on fmtSI, with trailing zeros removed.
export function fmtOhm(v) {
  if (!Number.isFinite(v) || v < 0) return '';
  if (v === 0) return '0 Ω';
  if (v < 1) return `${Number(v.toPrecision(4))} Ω`;
  return fmtSI(v, 'Ω').replace(/(\.\d*?)0+(?= )/, '$1').replace(/\.(?= )/, '');
}

// Exact value from integer significand and power of ten, with no float noise (56 × 10^-1 gives 5.6, not 5.6000000001).
const scale = (sig, exp) => (exp >= 0 ? sig * 10 ** exp : sig / 10 ** -exp);

// Bands to value. Accepts colour ids: 1 band (black, the zero ohm link), 3 bands (two digits, multiplier, ±20%),
// 4 bands (two digits, multiplier, tolerance), 5 bands (three digits, multiplier, tolerance), 6 bands (plus tempco).
// Returns null for anything that is not a valid code, never NaN.
export function decode(bands) {
  if (!Array.isArray(bands)) return null;
  const cs = bands.map(color);
  if (cs.some((c) => !c)) return null;
  if (cs.length === 1) return cs[0].id === 'black' ? { ohms: 0, sig: 0, exp: 0, digits: [], tol: null, tc: null, zero: true } : null;
  if (cs.length < 3 || cs.length > 6) return null;
  const nd = cs.length === 5 || cs.length === 6 ? 3 : 2;
  const dig = cs.slice(0, nd), mul = cs[nd], tol = cs.length === 3 ? null : cs[nd + 1], tc = cs.length === 6 ? cs[5] : null;
  if (dig.some((c) => c.digit == null) || dig[0].digit === 0) return null;
  if (mul.exp == null) return null;
  if (tol && tol.tol == null) return null;
  if (tc && tc.tc == null) return null;
  const sig = dig.reduce((a, c) => a * 10 + c.digit, 0);
  return { ohms: scale(sig, mul.exp), sig, exp: mul.exp, digits: dig.map((c) => c.digit), tol: tol ? tol.tol : NONE_TOL, tc: tc ? tc.tc : null, zero: false };
}

// Value to bands. n is 4, 5 or 6. tol in percent (default 5 for 4 band, 1 for 5 and 6 band), tc in ppm/K (6 band only).
// Returns { bands, ohms, sig, exp } or null when the value cannot be written with that many digits, is out of the
// multiplier range (×0.001 to ×1G), or an argument is invalid. Zero returns the single black band.
export function encode(ohms, n = 4, tol, tc = 50) {
  if (typeof ohms !== 'number' || !Number.isFinite(ohms) || ohms < 0 || ![4, 5, 6].includes(n)) return null;
  if (ohms === 0) return { bands: ['black'], ohms: 0, sig: 0, exp: 0 };
  const nd = n === 4 ? 2 : 3;
  const t = tol ?? (n === 4 ? 5 : 1);
  const tolC = byTol(t);
  if (!tolC) return null;
  const tcC = n === 6 ? byTc(tc) : null;
  if (n === 6 && !tcC) return null;
  const [m, e] = ohms.toExponential(11).split('e');
  const digits = m.replace('.', '').replace(/0+$/, '');
  if (digits.length > nd) return null;
  const sig = Number(digits.padEnd(nd, '0'));
  const exp = Number(e) - (nd - 1);
  const mul = byExp(exp);
  if (!mul) return null;
  const bands = [...String(sig)].map((d) => byDigit(Number(d)).id).concat(mul.id, tolC.id);
  if (tcC) bands.push(tcC.id);
  return { bands, ohms: scale(sig, exp), sig, exp };
}

// Tolerance range as formatted text.
export function range(ohms, tol) {
  return { lo: ohms * (1 - tol / 100), hi: ohms * (1 + tol / 100) };
}
// Change in resistance for a temperature change dT (K) at tc ppm/K.
export const drift = (ohms, tc, dT) => (ohms * tc * dT) / 1e6;

// Step by step reading: "47 × 100 = 4.7 kΩ" style lines for the page.
export function explain(bands) {
  const d = decode(bands);
  if (!d) return null;
  if (d.zero) return { value: '0 Ω', math: 'Single black band: a zero ohm link', tol: '', range: '', tc: '' };
  const r = range(d.ohms, d.tol), lo = fmtOhm(r.lo), hi = fmtOhm(r.hi);
  return {
    value: fmtOhm(d.ohms),
    math: `${d.sig} × ${multText(d.exp).slice(1)} = ${fmtOhm(d.ohms)}`,
    tol: tolText(d.tol),
    range: lo === hi ? '' : `${lo} to ${hi}`,
    tc: d.tc == null ? '' : tcText(d.tc),
  };
}

// ---------- E series (IEC 60063), values for one decade from 1 to 10 ----------
// Stored as integers (E6 to E24 times 10, E96 times 100) so nothing is rounded later.
const E24I = [10, 11, 12, 13, 15, 16, 18, 20, 22, 24, 27, 30, 33, 36, 39, 43, 47, 51, 56, 62, 68, 75, 82, 91];
const E96I = [100, 102, 105, 107, 110, 113, 115, 118, 121, 124, 127, 130, 133, 137, 140, 143, 147, 150, 154, 158, 162, 165, 169, 174,
  178, 182, 187, 191, 196, 200, 205, 210, 215, 221, 226, 232, 237, 243, 249, 255, 261, 267, 274, 280, 287, 294, 301, 309, 316, 324,
  332, 340, 348, 357, 365, 374, 383, 392, 402, 412, 422, 432, 442, 453, 464, 475, 487, 499, 511, 523, 536, 549, 562, 576, 590, 604,
  619, 634, 649, 665, 681, 698, 715, 732, 750, 768, 787, 806, 825, 845, 866, 887, 909, 931, 953, 976];
export const SERIES = {
  E6: { tol: 20, list: E24I.filter((_, i) => i % 4 === 0).map((x) => x / 10) },
  E12: { tol: 10, list: E24I.filter((_, i) => i % 2 === 0).map((x) => x / 10) },
  E24: { tol: 5, list: E24I.map((x) => x / 10) },
  E96: { tol: 1, list: E96I.map((x) => x / 100) },
};
// Every value of a series from lo to hi ohms (inclusive), computed exactly from the integer table.
export function seriesValues(name, lo = 1, hi = 1e6) {
  const s = name === 'E96' ? { ints: E96I, p: 2 } : { ints: SERIES[name].list.map((x) => Math.round(x * 10)), p: 1 };
  const out = [];
  for (let dec = -3; dec <= 9; dec++) for (const i of s.ints) {
    const v = scale(i, dec - s.p);
    if (v >= lo * (1 - 1e-12) && v <= hi * (1 + 1e-12)) out.push(v);
  }
  return out;
}
// Is a value in a series (any decade)?
export function inSeries(ohms, name) {
  if (!(ohms > 0)) return false;
  const [m] = ohms.toExponential(11).split('e');
  const x = Number(m);
  return SERIES[name].list.some((s) => Math.abs(s - x) < 1e-9);
}

// The chart of common values: E12 from 1 Ω to 1 MΩ, each drawn as 4 band (±5%) and 5 band (±1%).
export function chartValues() {
  return seriesValues('E12', 1, 1e6).map((ohms) => ({ ohms, key: String(ohms), label: fmtOhm(ohms), b4: encode(ohms, 4, 5).bands, b5: encode(ohms, 5, 1).bands }));
}

// ---------- Parsing typed values: 4.7k, 4k7, 4.7 kΩ, 470, 2R2, 0R47, 1M, 1meg ----------
export function parseValue(str) {
  if (typeof str !== 'string') return null;
  let s = str.trim().toLowerCase().replace(/\s+/g, '').replace(/(ω|ohms?|Ω)$/i, '').replace(/ω$/, '');
  if (!s) return null;
  s = s.replace(/meg$/, 'm');
  const mulOf = { r: 1, k: 1e3, m: 1e6, g: 1e9 };
  let m = s.match(/^(\d+)([rkmg])(\d+)$/);
  if (m) return clean(Number(`${m[1]}.${m[3]}`) * mulOf[m[2]]);
  m = s.match(/^(\d+(?:\.\d+)?|\.\d+)([rkmg]?)$/);
  if (m) return clean(Number(m[1]) * (m[2] ? mulOf[m[2]] : 1));
  return null;
}
const clean = (v) => (Number.isFinite(v) ? Number(v.toPrecision(12)) : null);

// ---------- Search over the chart ----------
// A number finds that value; colour names find cards whose 4 or 5 band code starts with those colours in order;
// anything else matches the start of the value text. Returns keys of matching cards.
export function search(q, cards = chartValues()) {
  const t = String(q || '').trim().toLowerCase();
  if (!t) return cards.map((c) => c.key);
  const words = t.split(/[\s,]+/).filter(Boolean);
  if (words.every((w) => color(w))) {
    const ids = words.map((w) => color(w).id);
    const starts = (b) => ids.every((id, i) => b[i] === id);
    return cards.filter((c) => starts(c.b4) || starts(c.b5)).map((c) => c.key);
  }
  const v = parseValue(t);
  if (v != null) return cards.filter((c) => Math.abs(c.ohms - v) <= c.ohms * 1e-9).map((c) => c.key);
  const txt = t.replace(/\s/g, '');
  return cards.filter((c) => c.label.toLowerCase().replace(/\s/g, '').startsWith(txt)).map((c) => c.key);
}

// ---------- URL hash state: #q=...&show=4|5|both&v=4700 ----------
export function parseHash(h) {
  const p = new URLSearchParams(String(h || '').replace(/^#/, ''));
  const show = ['4', '5', 'both'].includes(p.get('show')) ? p.get('show') : 'both';
  const v = parseValue(p.get('v') || '');
  return { q: (p.get('q') || '').slice(0, 40), show, v: v != null && encode(v, 4) ? String(v) : '' };
}
export function makeHash(s) {
  const p = new URLSearchParams();
  if (s.q) p.set('q', s.q);
  if (s.show && s.show !== 'both') p.set('show', s.show);
  if (s.v) p.set('v', s.v);
  return p.toString();
}

// ---------- SVG resistor drawing ----------
// A beige body for 3 and 4 band (carbon film look), light blue for 5 and 6 band (metal film look).
// The tolerance band is drawn 1.5 times wider with a larger gap before it, as IEC 60062 asks.
// With numbered: true, small numbers above each band match the list printed under the drawing.
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function svg(bands, { numbered = false, title = '' } = {}) {
  const cs = bands.map(color);
  const W = 240, top = numbered ? 26 : 2, H = top + (numbered ? 48 : 46);
  const bx = numbered ? 35 : 50, bw = numbered ? 170 : 140, by = top, bh = 44, cy = by + bh / 2;
  const metal = cs.length >= 5;
  const body = metal ? '#a9cbe8' : '#e9d3a6', edge = metal ? '#5b88b0' : '#a8875a';
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img"${title ? ` aria-label="${esc(title)}"` : ' aria-hidden="true"'}>`;
  if (title) s += `<title>${esc(title)}</title>`;
  s += `<path d="M4 ${cy}H${bx + 4}M${bx + bw - 4} ${cy}H${W - 4}" stroke="#64748b" stroke-width="4" stroke-linecap="round"/>`;
  s += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="16" fill="${body}" stroke="${edge}" stroke-width="1.5"/>`;
  // Band layout.
  // Numbered drawings space the bands wider so the number markers above them never touch.
  const n = cs.length, bandW = numbered ? 9 : 10, wide = numbered ? 14 : 15, gap = numbered ? 11 : 7, bigGap = numbered ? 17 : 16;
  const widths = cs.map((_, i) => (n >= 4 && i === (n === 6 ? 4 : n - 1) ? wide : bandW));
  const gaps = cs.map((_, i) => (i === 0 ? 0 : n >= 4 && i === (n === 6 ? 4 : n - 1) ? bigGap : gap));
  const total = widths.reduce((a, b) => a + b, 0) + gaps.reduce((a, b) => a + b, 0);
  let x = n === 1 ? bx + bw / 2 - bandW / 2 : bx + 20 + Math.max(0, (bw - 40 - total) / 2) - (n === 6 ? 4 : 0);
  cs.forEach((c, i) => {
    x += gaps[i];
    const w = widths[i];
    s += `<rect x="${x}" y="${by + 0.75}" width="${w}" height="${bh - 1.5}" fill="${c.hex}" stroke="${c.id === 'white' || c.id === 'yellow' || c.id === 'silver' || c.id === 'gold' ? '#64748b' : c.hex}" stroke-width="0.8"/>`;
    if (numbered) {
      const mx = x + w / 2;
      s += `<circle cx="${mx}" cy="11" r="8" fill="#0f172a"/><text x="${mx}" y="15" font-family="Arial, Helvetica, sans-serif" font-size="10.5" font-weight="700" text-anchor="middle" fill="#fff">${i + 1}</text>`;
      s += `<path d="M${mx} 20V${by}" stroke="#0f172a" stroke-width="1"/>`;
    }
    x += w;
  });
  return s + '</svg>';
}

// Role of each band for a code of n bands.
export function roles(n) {
  if (n === 1) return ['Zero ohm link'];
  if (n === 3) return ['1st digit', '2nd digit', 'Multiplier'];
  if (n === 4) return ['1st digit', '2nd digit', 'Multiplier', 'Tolerance'];
  if (n === 5) return ['1st digit', '2nd digit', '3rd digit', 'Multiplier', 'Tolerance'];
  if (n === 6) return ['1st digit', '2nd digit', '3rd digit', 'Multiplier', 'Tolerance', 'Tempco'];
  return [];
}
// What each band means, for the list under a numbered drawing.
export function bandMeanings(bands) {
  const rs = roles(bands.length);
  return bands.map((id, i) => {
    const c = color(id), r = rs[i];
    const val = r.endsWith('digit') ? String(c.digit) : r === 'Multiplier' ? multText(c.exp) : r === 'Tolerance' ? tolText(c.tol) : r === 'Tempco' ? tcText(c.tc) : '0 Ω';
    return { id: c.id, name: c.name, hex: c.hex, role: r, val };
  });
}
