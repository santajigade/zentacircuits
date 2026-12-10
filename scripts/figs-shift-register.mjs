// Figures for the shift register article. The two timing diagrams come from the sequential logic engine
// (src/sim/seq.js, modes shift and piso, lab defaults); the block diagram is hand drawn and the 74HC595 chain
// uses pin names from the TI SN74HC595 datasheet. Run: node scripts/figs-shift-register.mjs
import { writeFileSync } from 'node:fs';
import { run, regValue, K } from '../src/sim/seq.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const INK = '#0F172A', RED = '#BE123C', BLUE = '#2563EB', GREY = '#475569', GREEN = '#047857';
const svg = (w, h, body) => { const H = h + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const wire = (d, c = INK, w = 2.5) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
const t = (x, y, s, { c = INK, a = 'start', sz = 14, w = 400, f = F } = {}) => `<text x="${x}" y="${y}" ${f} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const ob = (s) => `<tspan text-decoration="overline">${s}</tspan>`;
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="${INK}"/>`;
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };
const bin = (v) => [3, 2, 1, 0].map((i) => (v >> i) & 1).join('');

// 1. Four D flip flops in a chain: serial in, serial out from Q3, parallel outputs Q0 to Q3, one shared clock.
{
  const ff = (x, i) => `<rect x="${x}" y="70" width="90" height="110" rx="8" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>` +
    t(x + 45, 60, `FF${i}`, { a: 'middle', w: 600, c: RED }) + t(x + 10, 105, 'D') + t(x + 80, 105, 'Q', { a: 'end' }) +
    wire(`M${x} 152L${x + 14} 162L${x} 172`, INK, 2) + t(x + 18, 167, 'CLK', { sz: 11, c: GREY });
  const xs = [110, 250, 390, 530];
  let b = t(360, 28, 'A 4 bit shift register: four D flip flops on one clock', { a: 'middle', sz: 15, w: 600 });
  xs.forEach((x, i) => { b += ff(x, i); });
  b += wire('M40 100H110') + t(32, 105, 'Din', { a: 'end', w: 600 });
  for (let i = 0; i < 3; i++) { const x = xs[i] + 90; b += wire(`M${x} 100H${xs[i + 1]}`) + dot(x + 20, 100) + wire(`M${x + 20} 100V230`); }
  b += wire('M620 100H680') + dot(645, 100) + wire('M645 100V230') + t(686, 105, 'Serial out', { w: 600 }) + t(686, 122, '(SISO)', { sz: 12, c: GREY });
  [220, 360, 500, 645].forEach((x, i) => { b += `<circle cx="${x}" cy="236" r="5" fill="#fff" stroke="${BLUE}" stroke-width="2"/>` + t(x, 260, `Q${i}`, { a: 'middle', w: 600, c: BLUE }); });
  b += t(432, 282, 'Parallel outputs Q0 to Q3 (SIPO)', { a: 'middle', sz: 13, c: BLUE });
  b += wire('M40 200H570', GREEN) + t(32, 205, 'CLK', { a: 'end', w: 600, c: GREEN });
  xs.forEach((x) => { b += wire(`M${x - 12} 200V162H${x}`, GREEN, 2) + dot(x - 12, 200); });
  b += t(40, 310, 'Each rising edge copies Din into FF0 and every Q into the next flip flop, all at the same moment.', { sz: 13, c: GREY });
  save('shift-register-four-flip-flops.svg', svg(780, 320, b));
}

// Dark timing chart helper from the engine: rows of [label, signal, colour]; edge numbers on top, state row under the plot.
function timing(file, title, r, rows, foot, stateLabel) {
  const W = 760, L = 96, R = 740, rh = 44, y0 = 66, N = r.N, H = y0 + rows.length * rh + 92;
  const X = (s) => L + (s / N) * (R - L);
  const tpd = 8e-9, ns = (st) => Math.round((st / K) * tpd * 1e9);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  s += `<g stroke="#1E293B">${Array.from({ length: 9 }, (_, k) => `<path d="M${X(k * r.P)} ${y0}V${y0 + rows.length * rh}"/>`).join('')}</g>`;
  const edges = Array.from({ length: 8 }, (_, k) => k * r.P + r.P / 2);
  s += `<g stroke="#475569" stroke-dasharray="3 4">${edges.map((e) => `<path d="M${X(e)} ${y0}V${y0 + rows.length * rh}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="12" fill="#FDE68A">${edges.map((e, k) => `<text x="${X(e)}" y="${y0 - 8}" text-anchor="middle">${k + 1}</text>`).join('')}</g>`;
  s += `<text x="10" y="${y0 - 8}" ${M} font-size="11" fill="#FDE68A">edge</text>`;
  rows.forEach(([name, d, c], ri) => {
    const yh = y0 + ri * rh + 10, yl = y0 + (ri + 1) * rh - 10;
    let p = `M${L} ${d[0] ? yh : yl}`, prev = d[0];
    for (let i = 1; i <= N; i++) if (d[i] !== prev) { p += `H${X(i).toFixed(1)}V${d[i] ? yh : yl}`; prev = d[i]; }
    s += `<path d="${p}H${R}" fill="none" stroke="${c}" stroke-width="2.4"/><text x="10" y="${(yh + yl) / 2 + 5}" ${M} font-size="13" fill="${c}">${name}</text>`;
  });
  // Register state Q3Q2Q1Q0 in the middle of each period after its edge.
  const ys = y0 + rows.length * rh + 22;
  s += `<text x="10" y="${ys}" ${M} font-size="11" fill="#E2E8F0">${stateLabel}</text>`;
  s += `<g ${M} font-size="12" fill="#E2E8F0">${edges.map((e) => { const sm = Math.min(N, Math.round(e + r.P * 0.45)); return `<text x="${X(sm)}" y="${ys}" text-anchor="middle">${bin(regValue(r, sm))}</text>`; }).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${[0, 2, 4, 6].map((k) => `<text x="${X(k * r.P)}" y="${ys + 22}" text-anchor="middle">${ns(k * r.P)} ns</text>`).join('')}</g>`;
  s += `<text x="${L}" y="${H - 12}" ${M} font-size="11" fill="#94A3B8">${foot}</text>${brand(W, H, { dark: true })}</svg>`;
  save(file, s);
}

// 2. Serial in: the default lab pattern Din = 1 0 1 1 0 0 0 0 walks in and out (74HC, 8 ns per gate, 24 gate delay clock).
{
  const { r } = run({ mode: 'shift', period: 24, phase: 0.2, m: 0.1, q0: 0 });
  const g = r.sig;
  timing('shift-register-serial-timeline.svg', '1011 enters at Din, fills Q0 to Q3 by edge 4, then leaves from Q3', r,
    [['Din', g.Din, '#A78BFA'], ['CLK', g.CLK, '#34D399'], ['Q0', g.Q0, '#22D3EE'], ['Q1', g.Q1, '#60A5FA'], ['Q2', g.Q2, '#F472B6'], ['Q3 out', g.Q3, '#FBBF24']],
    '74HC model, 8 ns per gate, clock period 192 ns, Din changes at 20 %', 'Q3..Q0');
}

// 3. Parallel load: SH/LD low before edges 1 and 5 loads P3..P0 = 1101, then three shifts push it out of Q3.
{
  const { r } = run({ mode: 'piso', period: 24, phase: 0.2, m: 0.1, q0: 0 });
  const g = r.sig;
  timing('shift-register-piso-load.svg', 'PISO: SH/LD low loads 1101 in one edge, then each edge shifts one bit out of Q3', r,
    [['SH/LD', g.SH, '#A78BFA'], ['CLK', g.CLK, '#34D399'], ['Q0', g.Q0, '#22D3EE'], ['Q1', g.Q1, '#60A5FA'], ['Q2', g.Q2, '#F472B6'], ['Q3 out', g.Q3, '#FBBF24']],
    '74HC model, 8 ns per gate, P3..P0 = 1101, SH/LD low in periods 1 and 5', 'Q3..Q0');
}

// 4. Three 74HC595s in a daisy chain (pin names and numbers from the TI SN74HC595 datasheet).
{
  const chip = (x, n) => `<rect x="${x}" y="70" width="150" height="190" rx="8" fill="#1E293B"/>` + t(x + 75, 60, `74HC595 #${n}`, { a: 'middle', w: 600, c: RED }) +
    t(x + 10, 100, 'SER 14', { c: '#fff', sz: 12 }) + t(x + 10, 140, 'SRCLK 11', { c: '#fff', sz: 12 }) + t(x + 10, 180, 'RCLK 12', { c: '#fff', sz: 12 }) +
    t(x + 10, 220, `${ob('OE')} 13`, { c: '#fff', sz: 12 }) + t(x + 10, 250, `${ob('SRCLR')} 10`, { c: '#CBD5E1', sz: 11 }) +
    t(x + 140, 100, 'QA..QH', { c: '#fff', sz: 12, a: 'end' }) + t(x + 140, 220, "QH' 9", { c: '#fff', sz: 12, a: 'end' });
  const xs = [150, 380, 610];
  let b = t(430, 28, 'Three 74HC595s share SRCLK and RCLK; QH′ of each feeds SER of the next', { a: 'middle', sz: 15, w: 600 });
  xs.forEach((x, i) => { b += chip(x, i + 1); b += wire(`M${x + 150} 95H${x + 175}V48`, BLUE, 2) + t(x + 180, 44, '8 outputs', { sz: 11, c: BLUE }); });
  b += wire('M70 95H150', '#7C3AED') + t(14, 92, 'Data', { w: 600, c: '#7C3AED', sz: 13 }) + t(14, 108, '(from MCU)', { sz: 11, c: GREY });
  b += wire('M300 215H340V95H380', '#7C3AED') + wire('M530 215H570V95H610', '#7C3AED');
  b += wire('M70 300H700', GREEN) + t(14, 297, 'SRCLK', { w: 600, c: GREEN, sz: 13 }) + t(14, 313, '(clock)', { sz: 11, c: GREY });
  b += wire('M70 345H720', '#B45309') + t(14, 342, 'RCLK', { w: 600, c: '#B45309', sz: 13 }) + t(14, 358, '(latch)', { sz: 11, c: GREY });
  b += wire('M70 390H740', GREY) + t(14, 394, `${ob('OE')}`, { w: 600, c: GREY, sz: 13 });
  xs.forEach((x) => {
    b += wire(`M${x - 25} 300V135H${x}`, GREEN, 2) + dot(x - 25, 300);
    b += wire(`M${x - 15} 345V175H${x}`, '#B45309', 2) + dot(x - 15, 345);
    b += wire(`M${x - 5} 390V215H${x}`, GREY, 2) + dot(x - 5, 390);
  });
  b += wire('M760 215H782', GREY, 2) + t(788, 219, 'spare', { sz: 12, c: GREY });
  b += t(80, 426, `${ob('SRCLR')} (pin 10) tied to VCC on every chip. Bits sent first end up in chip #3.`, { sz: 13, c: GREY });
  save('shift-register-74hc595-chain.svg', svg(860, 436, b));
}
