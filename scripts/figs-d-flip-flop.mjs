// Figures for the D flip flop article. The timing diagram comes from the sequential logic engine (src/sim/seq.js);
// the setup and hold figure and the pinout use the TI SN74HC74 datasheet values. Run: node scripts/figs-d-flip-flop.mjs
import { writeFileSync } from 'node:fs';
import { simulate, K } from '../src/sim/seq.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const INK = '#0F172A', RED = '#BE123C', BLUE = '#2563EB', GREY = '#475569', GREEN = '#047857';
const svg = (w, h, body) => { const H = h + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const wire = (d, c = INK, w = 2.5) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
const t = (x, y, s, { c = INK, a = 'start', sz = 14, w = 400, f = F } = {}) => `<text x="${x}" y="${y}" ${f} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const ob = (s) => `<tspan text-decoration="overline">${s}</tspan>`; // overline bar for active low names and Q̄
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="${INK}"/>`;
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };

// 1. Master slave D flip flop: two D latches with opposite enables.
{
  const latch = (x, y, name) => `<rect x="${x}" y="${y}" width="150" height="120" rx="8" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>` +
    t(x + 75, y - 10, name, { a: 'middle', w: 600, c: RED }) + t(x + 12, y + 40, 'D') + t(x + 12, y + 95, 'EN') + t(x + 138, y + 40, 'Q', { a: 'end' }) + t(x + 138, y + 95, ob('Q'), { a: 'end' });
  const inv = (x, y) => `<path d="M${x} ${y - 12}L${x + 24} ${y}L${x} ${y + 12}Z" fill="#fff" stroke="${INK}" stroke-width="2.5"/><circle cx="${x + 29}" cy="${y}" r="5" fill="#fff" stroke="${INK}" stroke-width="2.5"/>`;
  let b = latch(170, 60, 'Master D latch') + latch(430, 60, 'Slave D latch');
  b += wire('M40 95H170') + t(30, 100, 'D', { a: 'end', w: 600 });
  b += wire('M40 215H90M124 215H150V150H170') + inv(90, 215) + dot(60, 215) + t(30, 220, 'CLK', { a: 'end', w: 600 });
  b += wire('M60 215V250H410V150H430');
  b += wire('M320 95H430') + t(375, 86, 'Qm', { a: 'middle', c: BLUE, w: 600 });
  b += wire('M580 95H640') + t(648, 100, 'Q', { w: 600 }) + wire('M580 150H640') + t(648, 155, ob('Q'), { w: 600 });
  b += t(170, 280, 'CLK low: master open, follows D', { sz: 13, c: GREY }) + t(170, 300, 'slave closed, Q holds', { sz: 13, c: GREY });
  b += t(430, 280, 'CLK rises: master closes on D', { sz: 13, c: GREY }) + t(430, 300, 'slave opens, Q takes Qm', { sz: 13, c: GREY });
  b += t(340, 28, 'Positive edge D flip flop from two D latches', { a: 'middle', sz: 15, w: 600 });
  save('d-flip-flop-master-slave.svg', svg(680, 310, b));
}

// 2. Timing: D latch against D flip flop with the same D, from the engine (74HC, 8 ns per gate, period 24 tpd, D changes at 80 %).
{
  const tpd = 8e-9, opts = { period: 24, phase: 0.8, m: 0.1, q0: 0 };
  const ff = simulate({ mode: 'dff', ...opts }), dl = simulate({ mode: 'dlatch', ...opts });
  const rows = [['D', ff.sig.D, '#A78BFA'], ['CLK = EN', ff.sig.CLK, '#34D399'], ['Q latch', dl.sig.Q, '#F472B6'], ['Qm', ff.sig.Qm, '#22D3EE'], ['Q flip flop', ff.sig.Q, '#FBBF24']];
  const W = 720, L = 100, R = 700, rh = 50, y0 = 50, N = ff.N, H = y0 + rows.length * rh + 56;
  const X = (s) => L + (s / N) * (R - L);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="28" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">Same D, two circuits: the latch follows D while EN is high, the flip flop waits for the edge</text>`;
  s += `<g stroke="#1E293B">${Array.from({ length: 9 }, (_, k) => `<path d="M${X(k * ff.P)} ${y0}V${y0 + rows.length * rh}"/>`).join('')}</g>`;
  // Rising clock edges, dashed.
  s += `<g stroke="#475569" stroke-dasharray="3 4">${Array.from({ length: 8 }, (_, k) => `<path d="M${X(k * ff.P + ff.P / 2)} ${y0}V${y0 + rows.length * rh}"/>`).join('')}</g>`;
  rows.forEach(([name, d, c], ri) => {
    const yh = y0 + ri * rh + 12, yl = y0 + (ri + 1) * rh - 12;
    let p = `M${L} ${d[0] ? yh : yl}`, prev = d[0];
    for (let i = 1; i <= N; i++) if (d[i] !== prev) { const x = X(i).toFixed(1); p += `H${x}V${d[i] ? yh : yl}`; prev = d[i]; }
    s += `<path d="${p}H${R}" fill="none" stroke="${c}" stroke-width="2.4"/><text x="10" y="${(yh + yl) / 2 + 5}" ${M} font-size="13" fill="${c}">${name}</text>`;
  });
  const ns = (st) => Math.round((st / K) * tpd * 1e9);
  s += `<g ${M} font-size="11" fill="#94A3B8">${[0, 2, 4, 6, 8].map((k) => `<text x="${X(k * ff.P)}" y="${y0 + rows.length * rh + 16}" text-anchor="middle">${ns(k * ff.P)} ns</text>`).join('')}</g>`;
  s += `<text x="${L}" y="${H - 12}" ${M} font-size="11" fill="#94A3B8">74HC model, 8 ns per gate, clock period 192 ns, D changes at 80 %</text>${brand(W, H, { dark: true })}</svg>`;
  save('d-flip-flop-latch-vs-flip-flop-timing.svg', s);
}

// 3. Setup, hold and clock to Q around one rising edge, SN74HC74 at 4.5 V and 25 °C.
{
  const px = 6, x0 = 330, X = (ns) => x0 + ns * px; // 6 px per ns, edge at 0 ns
  const tsu = 20, th = 0, tpdTyp = 20, tpdMax = 35;
  let b = t(340, 28, 'SN74HC74 at 4.5 V, 25 °C: the window around a rising edge', { a: 'middle', sz: 15, w: 600 });
  b += `<rect x="${X(-tsu)}" y="50" width="${(tsu + th) * px + 4}" height="180" fill="#FFE4E6"/>`;
  b += t(X(-tsu / 2), 66, 'D must not change', { a: 'middle', sz: 12, c: RED });
  // CLK
  b += t(40, 105, 'CLK', { w: 600 }) + wire(`M90 115H${X(0)}V80H${X(55)}`, GREEN);
  // D: a data change long before setup, stable through the window.
  b += t(40, 165, 'D', { w: 600 }) + wire(`M90 150H${X(-40)}L${X(-37)} 180H${X(45)}L${X(48)} 150H${X(55)}`, '#7C3AED') + wire(`M90 180H${X(-40)}L${X(-37)} 150H${X(45)}L${X(48)} 180H${X(55)}`, '#7C3AED');
  b += t(X(-36), 140, 'D settles', { sz: 12, c: GREY });
  // Q: changes between typ and max.
  b += `<rect x="${X(tpdTyp)}" y="200" width="${(tpdMax - tpdTyp) * px}" height="40" fill="#FEF3C7"/>` + t(X((tpdTyp + tpdMax) / 2), 196, 'Q changes here', { a: 'middle', sz: 12, c: '#B45309' });
  b += t(40, 225, 'Q', { w: 600 }) + wire(`M90 235H${X(tpdTyp)}L${X(tpdTyp + 3)} 205H${X(55)}`, '#B45309');
  b += wire(`M${X(0)} 50V250`, GREY, 1.5);
  // Dimension arrows
  const dim = (a, bx, y, label, c) => wire(`M${a} ${y}H${bx}`, c, 1.8) + `<path d="M${a} ${y}l8 -5v10z" fill="${c}"/><path d="M${bx} ${y}l-8 -5v10z" fill="${c}"/>` + t((a + bx) / 2, y + 18, label, { a: 'middle', sz: 13, c });
  b += dim(X(-tsu), X(0), 270, 'tsu = 20 ns', RED);
  b += dim(X(0), X(tpdTyp), 306, 'tpd = 20 ns typ', '#B45309') + dim(X(0), X(tpdMax), 342, 'tpd = 35 ns max', '#B45309');
  b += t(X(0) + 6, 262, 'th = 0 ns', { sz: 13, c: RED, a: 'start' });
  b += t(X(0), 380, 'rising edge', { a: 'middle', sz: 12, c: GREY });
  save('d-flip-flop-setup-hold-window.svg', svg(680, 386, b));
}

// 4. 74HC74 pinout (TI SN74HC74, 14 pin DIP).
{
  let b = `<rect x="200" y="40" width="240" height="280" rx="10" fill="#1E293B"/><path d="M305 40a15 15 0 0 0 30 0" fill="#fff"/>` + t(320, 180, '74HC74', { a: 'middle', c: '#fff', sz: 22 }) + t(320, 204, 'dual D flip flop', { a: 'middle', c: '#CBD5E1', sz: 12 }) + t(320, 222, 'with preset and clear', { a: 'middle', c: '#CBD5E1', sz: 12 });
  const lp = [['1', ob('CLR'), 'clear, active low'], ['1', 'D', 'data'], ['1', 'CLK', 'clock, rising edge'], ['1', ob('PRE'), 'preset, active low'], ['1', 'Q', 'output'], ['1', ob('Q'), 'inverted output'], ['', 'GND', 'ground']];
  const rp = [['', 'VCC', '2 V to 6 V'], ['2', ob('CLR'), 'clear, active low'], ['2', 'D', 'data'], ['2', 'CLK', 'clock, rising edge'], ['2', ob('PRE'), 'preset, active low'], ['2', 'Q', 'output'], ['2', ob('Q'), 'inverted output']];
  lp.forEach(([n, s, d], i) => { const y = 70 + i * 38; b += `<rect x="178" y="${y - 7}" width="22" height="14" fill="#94A3B8"/>` + t(170, y + 2, n + s, { a: 'end', c: s === 'GND' ? BLUE : INK, w: 600 }) + t(170, y + 16, d, { a: 'end', sz: 11, c: GREY }) + t(218, y + 5, i + 1, { a: 'middle', c: '#94A3B8', sz: 12, f: M }); });
  rp.forEach(([n, s, d], i) => { const y = 70 + i * 38; b += `<rect x="440" y="${y - 7}" width="22" height="14" fill="#94A3B8"/>` + t(470, y + 2, n + s, { c: s === 'VCC' ? RED : INK, w: 600 }) + t(470, y + 16, d, { sz: 11, c: GREY }) + t(422, y + 5, 14 - i, { a: 'middle', c: '#94A3B8', sz: 12, f: M }); });
  b += t(320, 350, 'Pin order from the TI SN74HC74 datasheet, 14 pin DIP and SOIC packages', { a: 'middle', sz: 12, c: GREY });
  save('d-flip-flop-74hc74-pinout.svg', svg(640, 360, b));
}
