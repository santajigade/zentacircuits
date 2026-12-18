// Digital electronics MCQ engine: recomputes every numeric or coded answer key (number bases, two's complement, BCD,
// Gray code, truth tables, K map minimisation, adders, decoders, multiplexers, counters) so a wrong key fails the build.
// Plain JS, no DOM. scripts/test-sims.mjs runs every question's `calc` spec through `calc` and compares it with the key.
import { truthTable, minimise, equivalent } from './boolean.js';
import { gray, grayInv, graySeq, bin, locate, layout } from './k-map-template.js';

// ---------- Number systems and codes ----------
export function fromBase(s, base) {
  const t = String(s).replace(/\s/g, '').toUpperCase(), digits = '0123456789ABCDEF'.slice(0, base);
  if (!t || [...t].some((ch) => !digits.includes(ch))) throw new Error(`"${s}" is not a base ${base} number`);
  return parseInt(t, base);
}
export const toBase = (v, base, width = 0) => v.toString(base).toUpperCase().padStart(width, '0');
/** N bit two's complement pattern of a signed value (throws when out of range). */
export function twos(v, bits) {
  const [lo, hi] = range(bits);
  if (!Number.isInteger(v) || v < lo || v > hi) throw new Error(`${v} does not fit in ${bits} bit two's complement`);
  return bin(v < 0 ? (1 << bits) + v : v, bits);
}
/** Signed value of a two's complement pattern. */
export const twosValue = (s) => { const b = String(s).replace(/\s/g, ''), u = parseInt(b, 2); return b[0] === '1' ? u - (1 << b.length) : u; };
/** Negate by the textbook rule: invert every bit, then add one. */
export const negate = (s) => { const b = String(s).replace(/\s/g, ''), w = b.length; return bin(((~parseInt(b, 2) & ((1 << w) - 1)) + 1) & ((1 << w) - 1), w); };
export const range = (bits) => [-(1 << (bits - 1)), (1 << (bits - 1)) - 1];
/** Packed 8421 BCD, one 4 bit group per decimal digit. */
export const bcd = (v) => String(v).split('').map((d) => bin(Number(d), 4)).join(' ');
export const bcdInvalid = () => Array.from({ length: 16 }, (_, k) => k).filter((k) => k > 9).length;
export { gray, grayInv, graySeq };
export const grayOf = (b, w) => bin(gray(fromBase(b, 2)), w);
export const binOfGray = (g, w) => bin(grayInv(fromBase(g, 2)), w);
/** The code that follows `code` in the reflected Gray sequence of its width. */
export const grayNext = (code) => { const w = code.length, s = graySeq(w), i = s.indexOf(fromBase(code, 2)); return bin(s[(i + 1) % s.length], w); };

// ---------- Gates and Boolean algebra ----------
/** Minterms of an expression over the given variables. */
export const mintermsOf = (expr, vars) => truthTable([expr], { vars }).outputs[0].minterms;
/** Output of a gate for a list of inputs. */
export function gate(kind, ins) {
  const and = ins.every(Boolean), or = ins.some(Boolean), x = ins.reduce((a, b) => a ^ b, 0);
  return { AND: +and, NAND: +!and, OR: +or, NOR: +!or, XOR: x, XNOR: 1 - x }[kind];
}
/** Inputs for which a 2 input gate gives 1. */
export const onesOfGate = (kind) => [[0, 0], [0, 1], [1, 0], [1, 1]].filter((p) => gate(kind, p)).map((p) => p.join(''));
export const rows = (n) => 2 ** n;
export const sameFunction = (a, b) => equivalent(a, b).equal;
/** Minimal SOP of a minterm list (prime notation, like A′B). */
export const minSop = (n, ones, dcs = [], vars) => minimise(n, ones, dcs, vars).sop.text;
export { locate };
export const cells = (n) => 2 ** n;

// ---------- Combinational blocks ----------
export const halfAdder = (a, b) => ({ s: a ^ b, c: a & b });
export const fullAdder = (a, b, ci) => ({ s: a ^ b ^ ci, c: (a & b) | (ci & (a ^ b)) });
/** Minimum select lines for a multiplexer with `inputs` data inputs. */
export const selectLines = (inputs) => Math.ceil(Math.log2(inputs));
export const decoderOut = (bits) => fromBase(bits, 2);
export const decoderOutputs = (n) => 2 ** n;
export const muxPick = (sel) => fromBase(sel, 2);

// ---------- Sequential ----------
export const maxModulus = (ffs) => 2 ** ffs;
export const ringStates = (ffs) => ffs;
export const johnsonStates = (ffs) => 2 * ffs;
export const ffsForMod = (mod) => Math.ceil(Math.log2(mod));
/** Next state of each flip flop type. */
export const next = {
  JK: (q, j, k) => (j && k ? 1 - q : j ? 1 : k ? 0 : q),
  T: (q, t) => (t ? 1 - q : q),
  D: (_q, d) => d,
  SR: (q, s, r) => { if (s && r) throw new Error('S = R = 1 is not allowed'); return s ? 1 : r ? 0 : q; },
};
/** Q after a run of clock edges for a T flip flop held at T = 1, from Q = q0. */
export const toggles = (q0, edges) => (edges % 2 ? 1 - q0 : q0);

// ---------- Calc specs used by the question data ----------
export const CALC = {
  fromBase, toBase, twos, twosValue, negate, range, bcd, bcdInvalid, grayOf, binOfGray, grayNext,
  gate: (kind, ...ins) => gate(kind, ins), onesOfGate, rows, minSop, cells,
  locate: (k, n) => { const l = locate(k, n); return `row ${l.rowCode}, column ${l.colCode}`; },
  halfAdder: (a, b) => { const r = halfAdder(a, b); return `S = ${r.s}, C = ${r.c}`; },
  fullAdder: (a, b, ci) => { const r = fullAdder(a, b, ci); return `S = ${r.s}, Cout = ${r.c}`; },
  selectLines, decoderOut, decoderOutputs, muxPick, maxModulus, ringStates, johnsonStates, ffsForMod, toggles,
};
export const calc = (spec) => CALC[spec[0]](...spec.slice(1));

// ---------- Quiz helpers (shared by every MCQ page) ----------
export { rng, shuffle, shuffleOptions, buildSet, score } from './quiz.js';

/** The cell across the left and right edges from a cell in the first or last column (wrap around neighbour). */
export function wrapCol(k, n) {
  const L = layout(n), l = locate(k, n), C = L.cols.length;
  if (l.col !== 0 && l.col !== C - 1) throw new Error(`cell ${k} is not on the left or right edge`);
  return L.cell(l.map, l.row, C - 1 - l.col);
}
CALC.wrapCol = wrapCol;
