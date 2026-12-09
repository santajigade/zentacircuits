// Figures for the SR flip flop article (run: node scripts/figs-sr-flip-flop.mjs).
// The timing figure comes from the sequential logic engine (src/sim/seq.js); the diagrams are hand drawn.
import { writeFileSync } from 'node:fs';
import { simulate, analyse, FAMILIES } from '../src/sim/seq.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const K = '#0F172A', RED = '#BE123C', GREY = '#475569', BLUE = '#2563EB';
// White diagram with a 26 px strip under the drawing for the logo: the figure is w × (h + 26).
const svg = (w, h, body) => { const H = h + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const T = (x, y, s, { c = K, a = 'start', sz = 14, w = 400, f = F } = {}) => `<text x="${x}" y="${y}" ${f} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
// A one letter name with a drawn overline bar (S̄, R̄, Q̄), centred on x.
const OV = (x, y, s, { c = K, sz = 15, w = 600 } = {}) => { const hw = sz * 0.36; return T(x, y, s, { c, a: 'middle', sz, w }) + `<path d="M${x - hw} ${y - sz * 0.86}H${x + hw}" stroke="${c}" stroke-width="1.6"/>`; };
const wire = (d, c = K, sw = 2.4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${sw}"/>`;
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="${K}"/>`;
// Gate symbols 70 wide with a bubble: output wire starts at x + 80. h is the body height.
const gate = (kind, x, y, h = 50) => {
  const t = h / 2;
  const d = kind === 'nand' ? `M${x} ${y - t}H${x + 70 - t}A${t} ${t} 0 0 1 ${x + 70 - t} ${y + t}H${x}Z` : `M${x} ${y - t}Q${x + 45} ${y - t} ${x + 70} ${y}Q${x + 45} ${y + t} ${x} ${y + t}Q${x + 14} ${y} ${x} ${y - t}Z`;
  return `<path d="${d}" fill="#FFF1F2" stroke="${K}" stroke-width="2.5"/><circle cx="${x + 75}" cy="${y}" r="5" fill="#fff" stroke="${K}" stroke-width="2.5"/>`;
};
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };

// 1. Cross coupled NOR latch: Q = NOR(R, Q̄), Q̄ = NOR(S, Q), the same netlist as mode srnor in src/sim/seq.js.
save('sr-flip-flop-nor-latch.svg', svg(640, 290,
  T(320, 30, 'SR latch from two cross coupled NOR gates (one 74HC02)', { a: 'middle', sz: 15, w: 600 }) +
  wire('M70 88H232M70 232H232') + // R and S inputs (OR shaped back is concave, so wires run a little inside)
  wire('M300 100H470M300 220H470') +
  wire('M380 100V170H190V208H232') + dot(380, 100) + // Q fed back to the lower gate
  wire('M400 220V150H170V112H232') + dot(400, 220) + // Q̄ fed back to the upper gate
  gate('nor', 220, 100) + gate('nor', 220, 220) +
  T(255, 70, 'G1', { c: GREY, sz: 12, a: 'middle' }) + T(255, 260, 'G2', { c: GREY, sz: 12, a: 'middle' }) +
  T(56, 93, 'R', { a: 'end', sz: 16, w: 600, c: RED }) + T(56, 237, 'S', { a: 'end', sz: 16, w: 600, c: RED }) +
  T(56, 112, 'reset', { a: 'end', sz: 12, c: GREY }) + T(56, 256, 'set', { a: 'end', sz: 12, c: GREY }) +
  T(482, 105, 'Q', { sz: 16, w: 600, c: RED }) + OV(488, 225, 'Q', { c: RED, sz: 16 }) +
  T(482, 126, 'output', { sz: 12, c: GREY }) + T(482, 246, 'complement', { sz: 12, c: GREY }) +
  T(320, 286, 'Each output feeds the other gate. S = 1 forces Q̄ to 0, then Q goes to 1. S = R = 0 holds the state.', { a: 'middle', sz: 12, c: GREY })));

// 2. NAND S̄R̄ latch as a switch debouncer: SPDT button, pull ups, Q = NAND(S̄, Q̄), Q̄ = NAND(R̄, Q).
save('sr-flip-flop-nand-debouncer.svg', svg(720, 316,
  T(360, 28, 'Active low SR latch from a 74HC00 used as a push button debouncer', { a: 'middle', sz: 15, w: 600 }) + '<g transform="translate(0 18)">' +
  // pull ups to +5 V on both inputs
  wire('M200 44V50M200 86V98') + `<rect x="189" y="50" width="22" height="36" rx="3" fill="#FFF1F2" stroke="${K}" stroke-width="2.5"/>` + T(200, 39, '+5 V', { a: 'middle', sz: 12, c: RED }) + T(217, 73, '10 kΩ', { sz: 12 }) +
  wire('M260 150V158M260 222V194') + `<rect x="249" y="158" width="22" height="36" rx="3" fill="#FFF1F2" stroke="${K}" stroke-width="2.5"/>` + T(260, 145, '+5 V', { a: 'middle', sz: 12, c: RED }) + T(277, 181, '10 kΩ', { sz: 12 }) +
  // S̄ and R̄ nodes
  wire('M110 98H360M110 222H360') + dot(200, 98) + dot(260, 222) +
  wire('M110 98V140M110 222V180') +
  // SPDT switch: common to ground, resting on contact B (R̄ side)
  `<circle cx="110" cy="144" r="4" fill="#fff" stroke="${K}" stroke-width="2"/><circle cx="110" cy="176" r="4" fill="#fff" stroke="${K}" stroke-width="2"/><circle cx="60" cy="160" r="4" fill="${K}"/>` +
  wire('M60 160L106 178') + wire('M60 160V250M44 250H76M50 258H70M56 266H64') +
  T(34, 128, 'SPDT', { a: 'middle', sz: 12, c: GREY }) + T(34, 144, 'button', { a: 'middle', sz: 12, c: GREY }) +
  T(124, 150, 'A', { sz: 12, c: GREY }) + T(124, 182, 'B', { sz: 12, c: GREY }) +
  OV(150, 88, 'S', { c: RED }) + OV(150, 246, 'R', { c: RED }) +
  // NAND latch: Q = NAND(S̄, Q̄), Q̄ = NAND(R̄, Q)
  wire('M440 110H560M440 210H560') +
  wire('M500 110V150H340V198H360') + dot(500, 110) +
  wire('M520 210V170H330V122H360') + dot(520, 210) +
  gate('nand', 360, 110) + gate('nand', 360, 210) +
  T(572, 115, 'Q', { sz: 16, w: 600, c: RED }) + OV(578, 215, 'Q', { c: RED, sz: 16 }) +
  T(600, 115, 'to counter', { sz: 12, c: GREY }) +
  '</g>' + T(360, 306, 'Press: A goes low, Q = 1. Bounce on A only returns both inputs to 1, the hold row, so Q makes one clean edge.', { a: 'middle', sz: 12, c: GREY })));

// 3. Gated SR latch (four NAND) and the clocked SR flip flop built from two of them.
{
  let b = T(280, 28, 'Gated SR latch: four NAND gates', { a: 'middle', sz: 15, w: 600 }) + T(780, 28, 'Clocked SR flip flop', { a: 'middle', sz: 15, w: 600 });
  // inputs to the steering gates a = NAND(S, EN), b = NAND(R, EN)
  b += wire('M60 68H200M60 232H200M60 150H170V92H200M170 150V208H200') + dot(170, 150);
  b += gate('nand', 200, 80) + gate('nand', 200, 220);
  b += T(46, 73, 'S', { a: 'end', sz: 16, w: 600, c: RED }) + T(46, 237, 'R', { a: 'end', sz: 16, w: 600, c: RED }) + T(46, 155, 'EN', { a: 'end', sz: 16, w: 600, c: BLUE });
  // steering outputs into the latch Q = NAND(a, Q̄), Q̄ = NAND(b, Q)
  b += wire('M280 80H380M280 220H380') + T(320, 72, 'a', { sz: 13, c: GREY, f: M }) + T(320, 212, 'b', { sz: 13, c: GREY, f: M });
  b += wire('M460 92H550M460 208H550') + wire('M490 92V160H360V196H380') + dot(490, 92) + wire('M510 208V140H350V104H380') + dot(510, 208);
  b += gate('nand', 380, 92) + gate('nand', 380, 208);
  b += T(560, 97, 'Q', { sz: 16, w: 600, c: RED }) + OV(566, 213, 'Q', { c: RED, sz: 16 });
  b += T(280, 270, 'EN = 0: a = b = 1, latch holds. EN = 1: S and R pass through, active high.', { a: 'middle', sz: 12, c: GREY });
  // flip flop block diagram
  const bx = (x, y, l1, l2) => `<rect x="${x}" y="${y}" width="120" height="110" rx="8" fill="#F8FAFC" stroke="${K}" stroke-width="2.2"/>` + T(x + 60, y + 50, l1, { a: 'middle', sz: 13, w: 600 }) + T(x + 60, y + 70, l2, { a: 'middle', sz: 12, c: GREY });
  b += bx(650, 90, 'Master', 'gated SR latch') + bx(830, 90, 'Slave', 'gated SR latch');
  b += wire('M620 110H650M620 180H650M770 110H830M770 180H830M950 110H975M950 180H975');
  b += T(612, 115, 'S', { a: 'end', sz: 15, w: 600, c: RED }) + T(612, 185, 'R', { a: 'end', sz: 15, w: 600, c: RED });
  b += T(800, 104, 'Qm', { a: 'middle', sz: 12, f: M }) + OV(796, 174, 'Q', { sz: 12, w: 400 }) + T(802, 174, 'm', { sz: 12, f: M });
  b += T(980, 115, 'Q', { sz: 15, w: 600, c: RED }) + OV(986, 185, 'Q', { c: RED, sz: 15 });
  // clock: straight to the slave EN, inverted to the master EN
  b += wire('M620 250H890V200', BLUE) + wire('M680 250V236', BLUE) + `<path d="M670 236L690 236L680 220Z" fill="#fff" stroke="${BLUE}" stroke-width="2"/><circle cx="680" cy="215" r="4" fill="#fff" stroke="${BLUE}" stroke-width="2"/>` + wire('M680 211V200', BLUE) + `<circle cx="680" cy="250" r="3.5" fill="${BLUE}"/>`;
  b += T(612, 255, 'CLK', { a: 'end', sz: 15, w: 600, c: BLUE }) + T(700, 228, 'EN', { sz: 11, c: BLUE }) + T(900, 228, 'EN', { sz: 11, c: BLUE });
  b += T(810, 290, 'CLK low: master follows S, R. Rising edge: slave copies the master.', { a: 'middle', sz: 12, c: GREY });
  save('sr-flip-flop-gated-clocked.svg', svg(1020, 300, b));
}

// 4. Race on release, from the engine: SR NOR latch, default pattern, 74HC model (8 ns), periods 6 to 8.
{
  const tpd = FAMILIES['74HC'].tpd, runs = [0.1, 0].map((m) => { const r = simulate({ mode: 'srnor', m, period: 24, phase: 0.2 }); return { r, a: analyse(r) }; });
  const [slow, even] = runs;
  if (slow.a.osc !== 0 || even.a.osc < 1) throw new Error('race figure: expected settle at m = 0.1 and oscillation at m = 0');
  const r = slow.r, s0 = 5 * r.P, s1 = 8 * r.P, Kk = r.K;
  const rows = [['S', slow.r.sig.S, '#A78BFA'], ['R', slow.r.sig.R, '#A78BFA'], ['Q', slow.r.sig.Q, '#FBBF24'], ['Q̄', slow.r.sig.Qb, '#F472B6'], ['Q', even.r.sig.Q, '#FBBF24'], ['Q̄', even.r.sig.Qb, '#F472B6']];
  const W = 760, L = 150, R = 740, top = 74, rh = 44, H = top + rows.length * rh + 74;
  const X = (s) => L + ((s - s0) / (s1 - s0)) * (R - L);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += T(W / 2, 26, 'SR NOR latch, 74HC model (8 ns per gate): what happens after S = R = 1', { a: 'middle', sz: 15, c: '#FFFFFF' });
  // period grid and labels
  s += `<g stroke="#1E293B">${[5, 6, 7, 8].map((k) => `<path d="M${X(k * r.P)} ${top - 8}V${top + rows.length * rh}"/>`).join('')}</g>`;
  [['period 6: set', 5], ['period 7: S = R = 1', 6], ['period 8: both released', 7]].forEach(([t, k]) => (s += T(X((k + 0.5) * r.P), top - 14, t, { a: 'middle', sz: 12, c: '#CBD5E1' })));
  // group labels
  s += T(10, top + 2 * rh + 26, 'Q̄ gate', { sz: 11, c: '#94A3B8' }) + T(10, top + 2 * rh + 40, '10 % slower', { sz: 11, c: '#94A3B8' });
  s += T(10, top + 4 * rh + 26, 'gates', { sz: 11, c: '#94A3B8' }) + T(10, top + 4 * rh + 40, 'matched', { sz: 11, c: '#94A3B8' });
  s += `<path d="M8 ${top + 2 * rh + 2}H${R}M8 ${top + 4 * rh + 2}H${R}" stroke="#334155" stroke-dasharray="3 4"/>`;
  rows.forEach(([name, d, col], i) => {
    const y0 = top + i * rh, yh = y0 + 10, yl = y0 + rh - 8;
    let p = `M${L} ${d[s0] ? yh : yl}`, prev = d[s0];
    for (let j = s0 + 1; j <= s1; j++) if (d[j] !== prev) { const x = X(j).toFixed(1); p += `H${x}V${d[j] ? yh : yl}`; prev = d[j]; }
    s += `<path d="${p}H${R}" fill="none" stroke="${col}" stroke-width="2.2"/>`;
    const lx = 118, ly = (yh + yl) / 2 + 5;
    s += name === 'Q̄' ? T(lx, ly, 'Q', { a: 'middle', sz: 14, c: col, f: M }) + `<path d="M${lx - 5} ${ly - 12}H${lx + 5}" stroke="${col}" stroke-width="1.5"/>` : T(lx, ly, name, { a: 'middle', sz: 14, c: col, f: M });
  });
  // time axis in ns
  const ns = (st) => ((st / Kk) * tpd * 1e9).toFixed(0);
  s += `<g ${M} font-size="11" fill="#94A3B8">${[5, 6, 7, 8].map((k) => `<text x="${X(k * r.P)}" y="${top + rows.length * rh + 16}" text-anchor="${k === 8 ? 'end' : 'middle'}">${ns(k * r.P)} ns</text>`).join('')}</g>`;
  const relNs = ((7 * r.P + r.ph) / Kk) * tpd * 1e9;
  s += T(L, H - 34, `Release at ${relNs.toFixed(1)} ns. Slower Q̄ gate: Q wins and settles at 1. Matched gates: Q and Q̄ toggle every 8 ns.`, { sz: 11.5, c: '#CBD5E1' });
  s += brand(W, H, { dark: true }) + '</svg>';
  save('sr-flip-flop-race-timing.svg', s);
  console.log('release ns', relNs, 'osc', even.a.osc);
}
