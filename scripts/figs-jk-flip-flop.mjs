// Figures for the JK flip flop article. The toggle timing comes from the sequential logic engine (src/sim/seq.js);
// the gate diagram is the netlist the lab simulates; the K map is derived from the characteristic table;
// the timing window uses the TI CD74HC73 datasheet values. Run: node scripts/figs-jk-flip-flop.mjs
import { writeFileSync } from 'node:fs';
import { simulate, K } from '../src/sim/seq.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const INK = '#0F172A', RED = '#BE123C', BLUE = '#2563EB', GREY = '#475569', GREEN = '#047857', AMBER = '#B45309';
const svg = (w, h, body) => { const H = h + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const wire = (d, c = INK, w = 2.5) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
const t = (x, y, s, { c = INK, a = 'start', sz = 14, w = 400, f = F } = {}) => `<text x="${x}" y="${y}" ${f} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const ob = (s) => `<tspan text-decoration="overline">${s}</tspan>`;
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };

// 1. Toggle mode from the engine: J = K = 1 for all 8 periods, 74HC at 8 ns per gate, period 24 gate delays.
{
  const tpd = 8e-9, r = simulate({ mode: 'jkff', pat: { J: '11111111', K: '11111111' }, period: 24, phase: 0.2, m: 0.1, q0: 0 });
  const rows = [['CLK', r.sig.CLK, '#34D399'], ['Qm', r.sig.Qm, '#22D3EE'], ['Q', r.sig.Q, '#FBBF24'], ['Q̄', r.sig.Qb, '#F472B6']];
  const W = 720, L = 70, R = 700, rh = 54, y0 = 50, N = r.N, H = y0 + rows.length * rh + 60;
  const X = (s) => L + (s / N) * (R - L);
  const qr = []; for (let s = 1; s <= N; s++) if (r.sig.Q[s] && !r.sig.Q[s - 1]) qr.push(s);
  const qf = []; for (let s = 1; s <= N; s++) if (!r.sig.Q[s] && r.sig.Q[s - 1]) qf.push(s);
  const Tq = (qr[1] - qr[0]) / K, high = (qf[0] - qr[0]) / K;
  const fclk = 1 / (r.period * tpd), fq = 1 / (Tq * tpd);
  console.log('toggle: clock', (fclk / 1e6).toFixed(3), 'MHz, Q', (fq / 1e6).toFixed(3), 'MHz, Q period', Tq, 'gd, high', high, 'gd, duty', (100 * high / Tq).toFixed(1), '%');
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="28" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">J = K = 1: Q flips once after every rising edge, so it runs at half the clock</text>`;
  s += `<g stroke="#475569" stroke-dasharray="3 4">${Array.from({ length: 8 }, (_, k) => `<path d="M${X(k * r.P + r.P / 2)} ${y0}V${y0 + rows.length * rh}"/>`).join('')}</g>`;
  rows.forEach(([name, d, c], ri) => {
    const yh = y0 + ri * rh + 12, yl = y0 + (ri + 1) * rh - 12;
    let p = `M${L} ${d[0] ? yh : yl}`, prev = d[0];
    for (let i = 1; i <= N; i++) if (d[i] !== prev) { p += `H${X(i).toFixed(1)}V${d[i] ? yh : yl}`; prev = d[i]; }
    s += `<path d="${p}H${R}" fill="none" stroke="${c}" stroke-width="2.4"/><text x="12" y="${(yh + yl) / 2 + 5}" ${M} font-size="13" fill="${c}">${name}</text>`;
  });
  const ns = (st) => Math.round((st / K) * tpd * 1e9);
  s += `<g ${M} font-size="11" fill="#94A3B8">${[0, 2, 4, 6, 8].map((k) => `<text x="${X(k * r.P)}" y="${y0 + rows.length * rh + 16}" text-anchor="${k === 8 ? 'end' : k === 0 ? 'start' : 'middle'}">${ns(k * r.P)} ns</text>`).join('')}</g>`;
  s += `<text x="${L}" y="${H - 14}" ${M} font-size="11" fill="#94A3B8">74HC model, 8 ns per gate: clock ${(fclk / 1e6).toFixed(3)} MHz, Q ${(fq / 1e6).toFixed(3)} MHz</text>${brand(W, H, { dark: true })}</svg>`;
  save('jk-flip-flop-toggle-divide-by-2.svg', s);
}

// 2. The gate network the lab simulates: Dj = J·Q̄ + K̄·Q from three NANDs and an inverter, into a master slave D flip flop.
{
  const nand = (x, y) => `<path d="M${x} ${y - 26}H${x + 30}A26 26 0 0 1 ${x + 30} ${y + 26}H${x}Z" fill="#fff" stroke="${INK}" stroke-width="2.5"/><circle cx="${x + 62}" cy="${y}" r="5" fill="#fff" stroke="${INK}" stroke-width="2.5"/>`;
  const inv = (x, y) => `<path d="M${x} ${y - 14}L${x + 28} ${y}L${x} ${y + 14}Z" fill="#fff" stroke="${INK}" stroke-width="2.5"/><circle cx="${x + 33}" cy="${y}" r="5" fill="#fff" stroke="${INK}" stroke-width="2.5"/>`;
  let b = t(350, 28, 'JK flip flop as the lab builds it', { a: 'middle', sz: 15, w: 600 });
  // NAND p: J and Q̄ fed back. NAND q: K̄ and Q fed back.
  b += nand(210, 100) + nand(210, 230) + nand(370, 165);
  b += t(30, 93, 'J', { w: 600 }) + wire('M50 88H210');
  b += t(118, 124, ob('Q') + ' (fed back)', { sz: 12, c: BLUE, a: 'end' }) + wire('M125 112H210', BLUE);
  b += t(30, 223, 'K', { w: 600 }) + wire('M50 218H90') + inv(90, 218) + wire('M128 218H210') + t(160, 210, ob('K'), { sz: 12, c: GREY, a: 'middle' });
  b += t(118, 254, 'Q (fed back)', { sz: 12, c: BLUE, a: 'end' }) + wire('M125 242H210', BLUE);
  b += wire('M277 100H330V153H370') + wire('M277 230H330V177H370');
  b += t(300, 92, 'p', { sz: 12, c: GREY }) + t(300, 248, 'q', { sz: 12, c: GREY });
  b += wire('M437 165H480') + t(458, 150, 'Dj', { a: 'middle', c: RED, w: 600, sz: 13 });
  b += `<rect x="480" y="110" width="150" height="150" rx="8" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>`;
  b += t(490, 170, 'D') + t(620, 140, 'Q', { a: 'end' }) + t(620, 240, ob('Q'), { a: 'end' }) + wire('M480 232L494 242L480 252', INK, 2);
  b += t(555, 102, 'master slave D flip flop', { a: 'middle', sz: 12, c: RED });
  b += wire('M440 242H480') + t(432, 247, 'CLK', { a: 'end', w: 600 });
  b += wire('M630 135H680') + t(684, 140, 'Q', { w: 600, a: 'start' }) + wire('M630 235H680') + t(684, 240, ob('Q'), { w: 600, a: 'start' });
  b += t(350, 300, 'Dj = NAND(p, q) = J·' + ob('Q') + ' + ' + ob('K') + '·Q, the value stored at the next rising edge', { a: 'middle', sz: 13, c: GREY });
  save('jk-flip-flop-gate-network.svg', svg(720, 316, b));
}

// 3. K map of Q(next) against J, K and Q, from the characteristic table.
{
  const next = (q, j, k) => (j && k ? 1 - q : j ? 1 : k ? 0 : q);
  const cols = [[0, 0], [0, 1], [1, 1], [1, 0]], cw = 90, ch = 70, x0 = 200, y0 = 90;
  let b = t(320, 28, 'K map of Q(next) for the JK flip flop', { a: 'middle', sz: 15, w: 600 });
  b += t(x0 + 2 * cw, y0 - 36, 'J K', { a: 'middle', w: 600, c: BLUE });
  cols.forEach(([j, k], c) => { b += t(x0 + c * cw + cw / 2, y0 - 12, `${j}${k}`, { a: 'middle', f: M, c: BLUE }); });
  b += t(x0 - 60, y0 + ch + 6, 'Q', { a: 'middle', w: 600, c: BLUE });
  [0, 1].forEach((q) => { b += t(x0 - 18, y0 + q * ch + ch / 2 + 6, String(q), { a: 'middle', f: M, c: BLUE }); });
  for (let q = 0; q < 2; q++) cols.forEach(([j, k], c) => {
    b += `<rect x="${x0 + c * cw}" y="${y0 + q * ch}" width="${cw}" height="${ch}" fill="#fff" stroke="${INK}" stroke-width="2"/>`;
    b += t(x0 + c * cw + cw / 2, y0 + q * ch + ch / 2 + 8, String(next(q, j, k)), { a: 'middle', sz: 22, w: 600 });
  });
  // J·Q̄: row Q = 0, columns 11 and 10.
  b += `<rect x="${x0 + 2 * cw + 8}" y="${y0 + 8}" width="${2 * cw - 16}" height="${ch - 16}" rx="22" fill="none" stroke="${RED}" stroke-width="3"/>`;
  b += t(x0 + 4 * cw + 14, y0 + ch / 2 + 6, 'J·' + ob('Q'), { c: RED, w: 600 });
  // K̄·Q: row Q = 1, columns 00 and 10, wrapping round the edge.
  b += wire(`M${x0 - 4} ${y0 + ch + 8}H${x0 + cw - 30}A22 22 0 0 1 ${x0 + cw - 8} ${y0 + ch + 30}V${y0 + 2 * ch - 30}A22 22 0 0 1 ${x0 + cw - 30} ${y0 + 2 * ch - 8}H${x0 - 4}`, GREEN, 3);
  b += wire(`M${x0 + 4 * cw + 4} ${y0 + ch + 8}H${x0 + 3 * cw + 30}A22 22 0 0 0 ${x0 + 3 * cw + 8} ${y0 + ch + 30}V${y0 + 2 * ch - 30}A22 22 0 0 0 ${x0 + 3 * cw + 30} ${y0 + 2 * ch - 8}H${x0 + 4 * cw + 4}`, GREEN, 3);
  b += t(x0 + 2 * cw, y0 + 2 * ch + 34, ob('K') + '·Q wraps round the left and right edges', { a: 'middle', c: GREEN, w: 600, sz: 13 });
  b += t(x0 + 2 * cw, y0 + 2 * ch + 64, 'Q(next) = J·' + ob('Q') + ' + ' + ob('K') + '·Q', { a: 'middle', sz: 17, w: 600 });
  save('jk-flip-flop-k-map.svg', svg(640, 300, b));
}

// 4. Timing window around a falling clock edge, TI CD74HC73 at VCC = 4.5 V, 25 °C (50 pF): tsu 16 ns, th 3 ns, CP to Q 32 ns.
{
  const px = 6, x0 = 300, X = (ns) => x0 + ns * px;
  const tsu = 16, th = 3, tpdMax = 32;
  let b = t(340, 28, 'CD74HC73 at 4.5 V, 25 °C: the window around a falling edge', { a: 'middle', sz: 15, w: 600 });
  b += `<rect x="${X(-tsu)}" y="50" width="${(tsu + th) * px}" height="180" fill="#FFE4E6"/>`;
  b += t(X(-tsu / 2), 66, 'J, K must not change', { a: 'middle', sz: 12, c: RED });
  b += t(40, 105, 'CLK', { w: 600 }) + wire(`M90 80H${X(0)}V115H${X(58)}`, GREEN);
  b += t(40, 165, 'J, K', { w: 600 }) + wire(`M90 150H${X(-36)}L${X(-33)} 180H${X(48)}L${X(51)} 150H${X(58)}`, '#7C3AED') + wire(`M90 180H${X(-36)}L${X(-33)} 150H${X(48)}L${X(51)} 180H${X(58)}`, '#7C3AED');
  b += t(X(-32), 140, 'inputs settle', { sz: 12, c: GREY });
  b += `<rect x="${X(0)}" y="200" width="${tpdMax * px}" height="40" fill="#FEF3C7"/>` + t(X(tpdMax / 2), 196, 'Q changes within this time', { a: 'middle', sz: 12, c: AMBER });
  b += t(40, 225, 'Q', { w: 600 }) + wire(`M90 235H${X(tpdMax - 3)}L${X(tpdMax)} 205H${X(58)}`, AMBER);
  b += wire(`M${X(0)} 50V250`, GREY, 1.5);
  const dim = (a, bx, y, label, c, al = 'middle', lx = (a + bx) / 2) => wire(`M${a} ${y}H${bx}`, c, 1.8) + `<path d="M${a} ${y}l8 -5v10z" fill="${c}"/><path d="M${bx} ${y}l-8 -5v10z" fill="${c}"/>` + t(lx, y + 18, label, { a: al, sz: 13, c });
  b += dim(X(-tsu), X(0), 270, 'tsu = 16 ns', RED);
  b += t(X(th) + 8, 262, 'th = 3 ns', { sz: 13, c: RED });
  b += dim(X(0), X(tpdMax), 306, 'CP to Q = 32 ns at 25 °C', AMBER);
  b += t(X(0), 344, 'falling edge (the 74HC73 acts on the high to low clock transition)', { a: 'middle', sz: 12, c: GREY });
  save('jk-flip-flop-74hc73-window.svg', svg(680, 356, b));
}
