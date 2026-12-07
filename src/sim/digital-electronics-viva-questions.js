// Digital electronics viva questions (/tools/digital-electronics-viva-questions/).
// Every number the model answers quote is computed here (conversions, codes, complements, K maps,
// counters, noise margins, converters), plus the small logic sketches drawn next to some answers.
// Plain JS, no DOM. Search, filter and hash state live in qalist.js.
import { minimise } from './boolean.js';
export { num } from './basic-electronics-interview-questions.js';

// ---------- Number systems and codes ----------
const pad = (s, bits) => (bits ? String(s).padStart(bits, '0') : String(s));
export const toBase = (n, base, bits = 0) => pad(n.toString(base).toUpperCase(), bits);
export const fromBase = (s, base) => parseInt(String(s).replace(/\s/g, ''), base);
// Group a bit string from the right: group('1011010', 4) = '101 1010'.
export const group = (s, k = 4) => s.replace(new RegExp(`(?=(?:.{${k}})+$)`, 'g'), ' ').trim();

// Fraction part by repeated multiplication by 2. Returns the bits and the integer part bits.
export function fracToBin(x, maxBits = 12) {
  const ip = Math.floor(x); let f = x - ip, bits = '';
  const steps = [];
  while (f > 0 && bits.length < maxBits) { const p = f * 2, b = p >= 1 ? 1 : 0; steps.push({ f, p, b }); bits += b; f = p - b; }
  return { int: ip.toString(2), frac: bits, text: bits ? `${ip.toString(2)}.${bits}` : ip.toString(2), exact: f === 0, steps };
}
// Repeated division by 2: the remainders, read bottom to top, give the binary number.
export function divSteps(n, base = 2) { const out = []; while (n > 0) { out.push({ n, q: Math.floor(n / base), r: n % base }); n = Math.floor(n / base); } return out; }

export const bcd = (n) => String(n).split('').map((d) => toBase(+d, 2, 4)).join(' ');
export const excess3 = (n) => String(n).split('').map((d) => toBase(+d + 3, 2, 4)).join(' ');
export const binToGray = (b) => b ^ (b >> 1);
export function grayToBin(g) { let b = 0; for (let s = g; s; s >>= 1) b ^= s; return b; }
// Bitwise steps of Gray to binary: each binary bit is the previous binary bit XOR this Gray bit.
export function grayToBinBits(gs) { let out = '', prev = 0; for (const c of gs) { prev ^= +c; out += prev; } return out; }

// BCD addition of two digits: add in binary, then add 0110 if the sum is above 9 or a carry came out.
export function bcdAdd(a, b) {
  const raw = a + b, fix = raw > 9;
  const corrected = fix ? raw + 6 : raw;
  return { raw, rawBin: toBase(raw, 2, raw > 15 ? 5 : 4), fix, corrected: toBase(corrected, 2, 8), bcd: bcd(raw) };
}

// Signed forms in n bits.
export const signMag = (n, bits = 8) => (n < 0 ? '1' : '0') + toBase(Math.abs(n), 2, bits - 1);
export const onesComp = (n, bits = 8) => (n < 0 ? toBase(((1 << bits) - 1) ^ -n, 2, bits) : toBase(n, 2, bits));
export const twosComp = (n, bits = 8) => toBase((n + (1 << bits)) % (1 << bits), 2, bits);
export const fromTwos = (s) => { const v = parseInt(s, 2), bits = s.length; return v >= 1 << (bits - 1) ? v - (1 << bits) : v; };
export const invert = (s) => s.replace(/[01]/g, (c) => (c === '0' ? '1' : '0'));
export const signedRange = (bits) => [-(1 << (bits - 1)), (1 << (bits - 1)) - 1];

// a minus b by adding the two's complement of b. Carry out of the top bit is dropped.
export function twosSub(a, b, bits = 8) {
  const M = 1 << bits, nb = twosComp(-b, bits), raw = (a + (M - b));
  const carry = raw >= M ? 1 : 0, res = raw % M, rs = toBase(res, 2, bits);
  return { a: twosComp(a, bits), b: twosComp(b, bits), inv: invert(twosComp(b, bits)), negB: nb, carry, result: rs, value: fromTwos(rs), magnitude: res >= M / 2 ? twosComp(-fromTwos(rs), bits) : rs };
}
// Signed addition with the overflow rule: same input signs, different result sign.
export function addSigned(a, b, bits = 8) {
  const M = 1 << bits, raw = (twosVal(a, bits) + twosVal(b, bits)) % M, rs = toBase(raw, 2, bits);
  const sa = a < 0, sb = b < 0, sr = rs[0] === '1';
  return { a: twosComp(a, bits), b: twosComp(b, bits), result: rs, value: fromTwos(rs), overflow: sa === sb && sr !== sa, true: a + b };
}
const twosVal = (n, bits) => (n + (1 << bits)) % (1 << bits);

export const ones = (s) => [...s].filter((c) => c === '1').length;
export const parityBit = (s, kind = 'even') => (ones(s) % 2 === (kind === 'even' ? 0 : 1) ? 0 : 1);
export const ascii = (ch) => ch.charCodeAt(0);

// ---------- Boolean algebra ----------
export const functionsOf = (n) => 2 ** (2 ** n);
// Minterm and maxterm of index k for the given variables (A is the most significant bit).
export function minterm(k, vars = ['A', 'B', 'C']) { const n = vars.length; return vars.map((v, i) => ((k >> (n - 1 - i)) & 1 ? v : v + '′')).join(''); }
export function maxterm(k, vars = ['A', 'B', 'C']) { const n = vars.length; return '(' + vars.map((v, i) => ((k >> (n - 1 - i)) & 1 ? v + '′' : v)).join(' + ') + ')'; }
export const kmap = (n, ones, dcs = []) => minimise(n, ones, dcs);
// Truth table check that two functions of n inputs agree everywhere.
export function sameFn(n, f, g) { for (let k = 0; k < 1 << n; k++) { const b = Array.from({ length: n }, (_, i) => (k >> (n - 1 - i)) & 1); if (+!!f(...b) !== +!!g(...b)) return false; } return true; }
export const nand = (a, b) => +!(a && b);
export const nor = (a, b) => +!(a || b);

// ---------- Combinational ----------
export const halfAdder = (a, b) => ({ s: a ^ b, c: a & b });
export const fullAdder = (a, b, c) => ({ s: a ^ b ^ c, c: (a & b) | (c & (a ^ b)) });
export const halfSub = (a, b) => ({ d: a ^ b, b: +(!a && b) });
export const selectLines = (inputs) => Math.ceil(Math.log2(inputs));
// Minterms of a 3 input function given as a JS predicate.
export function mintermsOf(n, f) { const out = []; for (let k = 0; k < 1 << n; k++) { const b = Array.from({ length: n }, (_, i) => (k >> (n - 1 - i)) & 1); if (f(...b)) out.push(k); } return out; }
// Highest active input wins in a priority encoder.
export const priorityEncode = (inputs) => { const i = inputs.lastIndexOf(1); return i < 0 ? null : toBase(i, 2, selectLines(inputs.length)); };
export const rippleCarryDelay = (bits, gatesPerStage = 2) => bits * gatesPerStage;

// ---------- Sequential ----------
export const jkNext = (j, k, q) => +((j && !q) || (!k && q));
export const tNext = (t, q) => t ^ q;
// JK excitation for a transition q to qn: X marks a don't care.
export const jkExcite = (q, qn) => (q === 0 ? [String(qn), 'X'] : ['X', String(1 - qn)]);
export const fmax = (tcq, tcomb, tsu) => 1 / (tcq + tcomb + tsu);

// ---------- Counters and registers ----------
export const ffNeeded = (mod) => Math.ceil(Math.log2(mod));
// Asynchronous reset of a ripple counter: the outputs that are 1 in N feed the NAND gate.
export function resetGate(mod) { const b = toBase(mod, 2, ffNeeded(mod)), n = b.length; return { bin: b, qs: [...b].map((c, i) => (c === '1' ? `Q${n - 1 - i}` : null)).filter(Boolean) }; }
export const rippleFmax = (stages, tpd) => 1 / (stages * tpd);
export const ringStates = (n) => n;
export const johnsonStates = (n) => 2 * n;
export function johnsonSeq(n) { let s = '0'.repeat(n); const out = []; for (let i = 0; i < 2 * n; i++) { out.push(s); s = (s[n - 1] === '1' ? '0' : '1') + s.slice(0, n - 1); } return out; }
export function ringSeq(n) { const out = []; for (let i = 0; i < n; i++) out.push('0'.repeat(i) + '1' + '0'.repeat(n - 1 - i)); return out; }
export const sisoClocks = (n) => ({ load: n, all: 2 * n - 1 });
// Synchronous mod N up counter with JK flip flops: next state table and minimised J, K inputs.
export function syncCounter(mod) {
  const n = ffNeeded(mod), rows = [];
  for (let s = 0; s < mod; s++) rows.push({ s: toBase(s, 2, n), next: toBase((s + 1) % mod, 2, n) });
  const unused = []; for (let s = mod; s < 1 << n; s++) unused.push(s);
  const vars = Array.from({ length: n }, (_, i) => `Q${n - 1 - i}`);
  const ins = [];
  for (let bit = n - 1; bit >= 0; bit--) {
    const J = { on: [], dc: [...unused] }, K = { on: [], dc: [...unused] };
    for (let s = 0; s < mod; s++) {
      const q = (s >> bit) & 1, qn = (((s + 1) % mod) >> bit) & 1, [j, k] = jkExcite(q, qn);
      (j === '1' ? J.on : j === 'X' ? J.dc : []).push(s); (k === '1' ? K.on : k === 'X' ? K.dc : []).push(s);
    }
    const mj = minimise(n, J.on, J.dc, vars), mk = minimise(n, K.on, K.dc, vars);
    ins.push({ q: `Q${bit}`, j: mj.sop.text, k: mk.sop.text });
  }
  return { n, rows, unused: unused.map((u) => toBase(u, 2, n)), ins };
}
// Simulate the synchronous counter from its own equations to prove it counts.
export function runSync(mod, ins, start = 0, steps = 12) {
  const n = ffNeeded(mod), seq = [start];
  const ev = (expr, st) => expr.split(' + ').some((term) => term === '1' || (term.match(/Q\d′?/g) || []).every((lit) => { const b = (st >> +lit[1]) & 1; return lit.endsWith('′') ? !b : !!b; }));
  let s = start;
  for (let i = 0; i < steps; i++) {
    let nx = 0;
    for (const f of ins) { const bit = +f.q[1], q = (s >> bit) & 1; nx |= jkNext(ev(f.j, s), ev(f.k, s), q) << bit; }
    s = nx; seq.push(s);
  }
  return { n, seq };
}

// ---------- Logic families ----------
export const noiseMargin = ({ voh, vih, vil, vol }) => ({ high: voh - vih, low: vil - vol });
export const fanOut = ({ iol, iil, ioh, iih }) => Math.min(Math.floor(iol / iil + 1e-9), Math.floor(ioh / iih + 1e-9));
export const avgTpd = (tplh, tphl) => (tplh + tphl) / 2;
export const powerDelay = (p, t) => p * t;
// Data sheet values (Texas Instruments SN74LS00 and SN7400, SDLS025D). VOH 2.7 V is the classic 74LS value
// most textbooks quote; TI's current combined 54LS/74LS table lists 2.5 V.
export const LS = { vih: 2.0, vil: 0.8, vohClassic: 2.7, vohTI: 2.5, vol: 0.5, vol4: 0.4, iol: 8e-3, iil: 0.4e-3, ioh: 0.4e-3, iih: 20e-6, tplh: 9e-9, tphl: 10e-9 };
export const STD = { vih: 2.0, vil: 0.8, voh: 2.4, vol: 0.4, iol: 16e-3, iil: 1.6e-3, ioh: 0.4e-3, iih: 40e-6 };

// ---------- Memories and converters ----------
export const addrLines = (words) => Math.log2(words);
export const memBits = (words, width) => words * width;
export const chipsNeeded = (wTotal, bTotal, wChip, bChip) => (wTotal / wChip) * (bTotal / bChip);
export const dacLsb = (vref, n) => vref / 2 ** n;
export const dacOut = (code, vref, n) => (code * vref) / 2 ** n;
export const dacPctRes = (n) => 100 / (2 ** n - 1);
export const adcCode = (vin, vref, n) => Math.min(2 ** n - 1, Math.floor((vin / vref) * 2 ** n));
export const flashComparators = (n) => 2 ** n - 1;
export const sarClocks = (n) => n;

// ---------- Logic sketches ----------
// White background, #0F172A strokes, #BE123C labels, Open Sans; same style as the other practice pages.
const INK = '#0F172A', RED = '#BE123C', FONT = "'Open Sans', Arial, sans-serif";
const r1 = (v) => Math.round(v * 10) / 10;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const wire = (...pts) => `<polyline points="${pts.map(([x, y]) => `${r1(x)},${r1(y)}`).join(' ')}" fill="none"/>`;
const dot = (x, y) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="3.2" fill="${INK}" stroke="none"/>`;
const term = (x, y) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="4" fill="#fff"/>`;
const bubble = (x, y) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="4" fill="#fff"/>`;
const label = (x, y, t, anchor = 'start', size = 13) => `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${anchor}" font-size="${size}" font-weight="600" fill="${RED}" stroke="none">${esc(t)}</text>`;
const ink = (x, y, t, anchor = 'middle', size = 12) => `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${anchor}" font-size="${size}" font-weight="600" fill="${INK}" stroke="none">${esc(t)}</text>`;

// Two input gates: left edge x, centre y, inputs at y − 10 and y + 10. Each returns the drawing and the pins.
export function andGate(x, y, inv = false) {
  const body = `<path d="M${x} ${y - 20} H${x + 25} A20 20 0 0 1 ${x + 25} ${y + 20} H${x} Z" fill="#fff"/>`;
  return { svg: body + (inv ? bubble(x + 49, y) : ''), a: [x, y - 10], b: [x, y + 10], out: [x + (inv ? 53 : 45), y] };
}
export function orGate(x, y, inv = false, xor = false) {
  const o = xor ? 7 : 0, X = x + o;
  const body = `<path d="M${X} ${y - 20} Q${X + 32} ${y - 20} ${X + 48} ${y} Q${X + 32} ${y + 20} ${X} ${y + 20} Q${X + 10} ${y} ${X} ${y - 20} Z" fill="#fff"/>`
    + (xor ? `<path d="M${x} ${y - 20} Q${x + 10} ${y} ${x} ${y + 20}" fill="none"/>` : '');
  return { svg: body + (inv ? bubble(X + 52, y) : ''), a: [x + 4, y - 10], b: [x + 4, y + 10], out: [X + (inv ? 56 : 48), y] };
}
// Flip flop box with a T input, a falling edge clock and a Q output.
function tff(x, y, name) {
  const w = 60, h = 80;
  const svg = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/>`
    + wire([x, y + 53], [x + 9, y + 60], [x, y + 67]) + bubble(x - 4, y + 60)
    + ink(x + 10, y + 24, 'T', 'start') + ink(x + w - 8, y + 24, 'Q', 'end') + ink(x + w / 2, y + h + 16, name, 'middle', 11);
  return { svg, t: [x, y + 20], clk: [x - 8, y + 60], q: [x + w, y + 20] };
}

function frame(w, h, title, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(title)}" font-family="${esc(FONT)}">`
    + `<title>${esc(title)}</title><rect width="${w}" height="${h}" fill="#fff"/>`
    + `<g stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none">${body}</g></svg>`;
}

export const FIGS = {
  nandnot: () => {
    const g1 = andGate(120, 60, true), g2 = andGate(120, 150, true);
    return frame(280, 200, 'NAND gate used as a NOT gate: (a) both inputs tied together, (b) one input held at logic 1', [
      term(36, 60), wire([40, 60], [90, 60]), dot(90, 60), wire([90, 60], [90, g1.a[1]], g1.a), wire([90, 60], [90, g1.b[1]], g1.b), g1.svg,
      wire(g1.out, [226, 60]), term(230, 60),
      term(36, g2.a[1]), wire([40, g2.a[1]], g2.a), wire([92, g2.b[1]], g2.b), g2.svg, wire(g2.out, [226, 150]), term(230, 150),
      label(20, 64, 'A', 'middle'), label(20, g2.a[1] + 4, 'A', 'middle'), label(86, g2.b[1] + 5, '1', 'end'),
      label(230, 44, 'Y = A′', 'middle'), label(230, 134, 'Y = A′', 'middle'), label(14, 22, '(a)'), label(14, 112, '(b)'),
    ].join(''));
  },
  halfadder: () => {
    const x = orGate(170, 60, false, true), a = andGate(170, 130);
    return frame(330, 180, 'Half adder: an XOR gate gives the sum S and an AND gate gives the carry C', [
      term(36, x.a[1]), wire([40, x.a[1]], x.a), dot(100, x.a[1]), wire([100, x.a[1]], [100, a.a[1]], a.a),
      term(36, x.b[1]), wire([40, x.b[1]], x.b), dot(130, x.b[1]), wire([130, x.b[1]], [130, a.b[1]], a.b),
      x.svg, a.svg, wire(x.out, [286, 60]), term(290, 60), wire(a.out, [286, 130]), term(290, 130),
      label(20, x.a[1] + 4, 'A', 'middle'), label(20, x.b[1] + 4, 'B', 'middle'),
      label(290, 44, 'S = A ⊕ B', 'middle', 12), label(290, 114, 'C = AB', 'middle', 12),
    ].join(''));
  },
  srlatch: () => {
    const t = orGate(120, 60, true), b = orGate(120, 150, true);
    return frame(320, 210, 'SR latch made from two cross coupled NOR gates, with R driving the Q gate and S driving the Q′ gate', [
      term(36, t.a[1]), wire([40, t.a[1]], t.a), term(36, b.b[1]), wire([40, b.b[1]], b.b),
      t.svg, b.svg,
      wire(t.out, [270, 60]), term(274, 60), dot(200, 60), wire([200, 60], [200, 85], [95, 120], [95, b.a[1]], b.a),
      wire(b.out, [270, 150]), term(274, 150), dot(200, 150), wire([200, 150], [200, 125], [95, 90], [95, t.b[1]], t.b),
      label(20, t.a[1] + 4, 'R', 'middle'), label(20, b.b[1] + 4, 'S', 'middle'),
      label(274, 44, 'Q', 'middle'), label(274, 178, 'Q′', 'middle'),
      label(160, 202, 'S = R = 1 is not allowed', 'middle', 12),
    ].join(''));
  },
  ripple2: () => {
    const f0 = tff(80, 40, 'FF0'), f1 = tff(220, 40, 'FF1');
    return frame(340, 180, '2 bit ripple counter: two T flip flops with T held at 1, the clock drives FF0 and Q0 clocks FF1 on its falling edge', [
      f0.svg, f1.svg,
      wire([56, 32], [56, 60], f0.t), wire([196, 32], [196, 60], f1.t),
      term(30, 100), wire([34, 100], f0.clk),
      wire(f0.q, [170, 60], [170, 100], f1.clk), dot(170, 60),
      wire(f1.q, [306, 60]), term(310, 60),
      label(56, 26, '1', 'middle'), label(196, 26, '1', 'middle'), label(30, 124, 'CLK', 'middle', 12),
      label(158, 52, 'Q0', 'middle', 12), label(310, 44, 'Q1', 'middle', 12),
      label(195, 168, 'Q0 = f/2, Q1 = f/4', 'middle', 12),
    ].join(''));
  },
};
export const figSvg = (key) => (FIGS[key] ? FIGS[key]() : '');
