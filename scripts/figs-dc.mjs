// Figures for the DC circuit articles (Ohm's law, voltage divider, series and parallel circuits).
// Every number in a label comes from the DC lab engine (src/sim/dc.js). Run: node scripts/figs-dc.mjs
import { writeFileSync } from 'node:fs';
import { solve, sweep, DEFAULTS } from '../src/sim/dc.js';
import { fmtSI } from '../src/sim/format.js';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const fmt = (v, u) => fmtSI(v, u).replace(/(\.\d*?)0+ /, '$1 ').replace(/\. /, ' ');
const INK = '#0F172A', RED = '#BE123C', BLUE = '#2563EB', GREY = '#475569';

// ---------- schematic helpers (white background, dark strokes, red labels) ----------
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 2}" height="${h * 2}"><rect width="${w}" height="${h}" fill="#FFFFFF"/>${body}</svg>`;
const wire = (d) => `<path d="${d}" stroke="${INK}" stroke-width="2.5" fill="none"/>`;
const resH = (x, y) => `<rect x="${x - 36}" y="${y - 12}" width="72" height="24" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>`;
const resV = (x, y) => `<rect x="${x - 12}" y="${y - 36}" width="24" height="72" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>`;
const bat = (x, y) => `<circle cx="${x}" cy="${y}" r="24" fill="#fff" stroke="${INK}" stroke-width="2.5"/><path d="M${x} ${y - 18}V${y - 6}M${x - 6} ${y - 12}H${x + 6}M${x - 6} ${y + 12}H${x + 6}" stroke="${INK}" stroke-width="2"/>`;
const meter = (x, y, ch) => `<circle cx="${x}" cy="${y}" r="17" fill="#fff" stroke="${INK}" stroke-width="2.5"/><text x="${x}" y="${y + 6}" ${F} font-size="16" font-weight="600" fill="${INK}" text-anchor="middle">${ch}</text>`;
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="${INK}"/>`;
const t = (x, y, s, { c = INK, a = 'start', sz = 14, w = 400 } = {}) => `<text x="${x}" y="${y}" ${F} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const arrowR = (x, y, len = 50) => `<g stroke="${BLUE}" stroke-width="2" fill="${BLUE}"><path d="M${x} ${y}H${x + len}"/><path d="M${x + len} ${y}l-8-5v10z"/></g>`;
const arrowD = (x, y, len = 40) => `<g stroke="${BLUE}" stroke-width="2" fill="${BLUE}"><path d="M${x} ${y}V${y + len}"/><path d="M${x} ${y + len}l-5-8h10z"/></g>`;

// ---------- chart helper (dark scope style, as the other figure scripts) ----------
function chart({ title, xs, series, ylab, xlab, logx = false, h = 300, marks = [], yr, legY = 18, xticks = [], legLeft = false }) {
  const W = 720, L = 70, R = 700, H = h + 90, y0 = 46, ph = h, [mn, mx] = yr;
  const fx = (x) => (logx ? Math.log10(x) : x), x0 = fx(xs[0]), x1 = fx(xs[xs.length - 1]);
  const X = (x) => L + ((fx(x) - x0) / (x1 - x0)) * (R - L), Y = (v) => y0 + ph - ((Math.max(mn - (mx - mn), Math.min(mx + (mx - mn), v)) - mn) / (mx - mn)) * ph;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><defs><clipPath id="plot"><rect x="${L}" y="${y0 - 2}" width="${R - L}" height="${ph + 4}"/></clipPath></defs><rect width="${W}" height="${H}" fill="#0E1828"/><text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  s += `<g stroke="#1E293B">${xticks.map((x) => `<path d="M${X(x)} ${y0}V${y0 + ph}"/>`).join('')}${Array.from({ length: 5 }, (_, g) => `<path d="M${L} ${y0 + (g * ph) / 4}H${R}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${xticks.map((x) => `<text x="${X(x)}" y="${y0 + ph + 16}" text-anchor="middle">${logx ? fmt(x, 'Ω') : fmt(x, 'V')}</text>`).join('')}</g>`;
  marks.forEach((m) => { s += `<path d="${m.x !== undefined ? `M${X(m.x)} ${y0}V${y0 + ph}` : `M${L} ${Y(m.y)}H${R}`}" stroke="#64748B" stroke-dasharray="4 4"/><text x="${m.x !== undefined ? X(m.x) + 5 : m.right ? R - 6 : L + 6}" y="${m.x !== undefined ? y0 + (m.ty ?? 14) : Y(m.y) - 6}" ${M} font-size="11" fill="#CBD5E1" text-anchor="${m.right ? 'end' : 'start'}">${m.t}</text>`; });
  series.forEach((sr) => { let d = ''; xs.forEach((x, i) => (d += `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(sr.y[i]).toFixed(1)}`)); s += `<path d="${d}" fill="none" stroke="${sr.c}" stroke-width="2.4" clip-path="url(#plot)"${sr.dash ? ' stroke-dasharray="6 5"' : ''}/>`; });
  s += `<g ${F} font-size="12">${series.map((sr, i) => `<text x="${legLeft ? L + 10 : R - 8}" y="${y0 + legY + i * 17}" text-anchor="${legLeft ? 'start' : 'end'}" fill="${sr.c}">${sr.name}</text>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8"><text x="6" y="${Y(mx) + 10}">${ylab[0]}</text><text x="6" y="${Y(mn) + 4}">${ylab[1]}</text></g><text x="${W / 2}" y="${H - 14}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${xlab}</text></svg>`;
  return s;
}
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };

// ===== Ohm's law =====
{
  const p = { ...DEFAULTS, mode: 'ohm', V: 12, R1: 1000 }, s = solve(p);
  save('ohms-law-circuit.svg', svg(560, 280,
    wire('M70 116V60H230M266 60H440V100M440 172V230H70V164M440 60H520V122M520 156V230H440') + bat(70, 140) + meter(248, 60, 'A') + resV(440, 136) + meter(520, 139, 'V') + dot(440, 60) + dot(440, 230) +
    t(20, 145, 'V') + t(104, 122, `${fmt(p.V, 'V')}`, { c: RED }) + t(248, 32, `I = ${fmt(s.I, 'A')}`, { c: BLUE, a: 'middle' }) + arrowR(130, 44) +
    t(420, 132, 'R', { a: 'end' }) + t(420, 150, fmt(p.R1, 'Ω'), { c: RED, a: 'end' }) + t(510, 190, fmt(s.el.R1.v, 'V'), { c: RED, a: 'end', sz: 13 }) +
    t(280, 262, 'Ammeter in series reads the current; voltmeter in parallel reads the voltage across R', { c: GREY, a: 'middle', sz: 12 })));

  save('ohms-law-triangle.svg', svg(560, 280,
    `<path d="M140 30L250 230H30Z" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/><path d="M78 145H202M140 145V230" stroke="${INK}" stroke-width="2"/>` +
    t(140, 120, 'V', { sz: 34, w: 600, a: 'middle', c: RED }) + t(95, 205, 'I', { sz: 30, w: 600, a: 'middle', c: BLUE }) + t(185, 205, 'R', { sz: 30, w: 600, a: 'middle' }) +
    t(300, 70, 'Cover the quantity you want:', { sz: 15, w: 600 }) +
    t(300, 110, 'V = I × R', { sz: 18, c: RED }) + t(300, 150, 'I = V ÷ R', { sz: 18, c: BLUE }) + t(300, 190, 'R = V ÷ I', { sz: 18 }) +
    t(300, 232, 'Units: volts, amperes, ohms', { sz: 13, c: GREY })));

  const Rs = [[470, '#22D3EE'], [1000, '#F472B6'], [2200, '#34D399']];
  // Sweep runs 0 to 30 V: keep the 0 to 12 V part.
  const vx = sweep(p, 'V', 61).xs.filter((v) => v <= 12.0001), n = vx.length;
  const at12 = Rs.map(([R]) => solve({ ...p, R1: R, V: 12 }).I);
  save('ohms-law-iv-graph.svg', chart({ title: 'Current against voltage for three resistors (I = V / R)', xs: vx, series: Rs.map(([R, c], k) => ({ y: sweep({ ...p, R1: R }, 'V', 61).data.I.slice(0, n).map((i) => i * 1000), c, name: `${fmt(R, 'Ω')}: ${fmt(at12[k], 'A')} at 12 V` })), ylab: ['30 mA', '0'], xlab: 'voltage across the resistor, 0 to 12 V', yr: [0, 30], legLeft: true, xticks: [0, 2, 4, 6, 8, 10, 12] }));

  // Ohmic resistor against a non-ohmic silicon diode (Shockley equation, Is = 10 nA, n = 1.8, VT = 25.85 mV at 27 °C).
  const vd = Array.from({ length: 121 }, (_, k) => (1.2 * k) / 120), Is = 10e-9, nVT = 1.8 * 0.025852;
  const diode = vd.map((v) => Math.min(200, (Is * (Math.exp(v / nVT) - 1)) * 1000)), res = vd.map((v) => solve({ ...p, V: Math.max(v, 1e-9), R1: 22 }).I * 1000);
  const v10 = nVT * Math.log(10e-3 / Is + 1);
  save('ohms-law-ohmic-vs-non-ohmic.svg', chart({ title: 'Ohmic resistor vs non-ohmic diode', xs: vd, series: [{ y: res, c: '#F472B6', name: '22 Ω resistor: straight line, obeys Ohm’s law' }, { y: diode, c: '#22D3EE', name: 'Silicon diode model: curved, does not' }], ylab: ['60 mA', '0'], xlab: 'voltage, 0 to 1.2 V', yr: [0, 60], marks: [{ x: v10, t: `diode: 10 mA at ${fmt(v10, 'V')}`, ty: 240 }], legY: 18, legLeft: true, xticks: [0, 0.2, 0.4, 0.6, 0.8, 1.0, 1.2] }));
}

// ===== Voltage divider =====
{
  const p = { ...DEFAULTS, mode: 'divider', V: 12, R1: 5600, R2: 3900 }, s = solve(p);
  save('voltage-divider-circuit.svg', svg(560, 300,
    wire('M70 126V50H260V74M260 146V170M260 170V194M260 266V280M70 174V280H260M260 170H420M260 280H420M420 170V200M420 260V280') + bat(70, 150) + resV(260, 110) + resV(260, 230) + dot(260, 170) + dot(260, 280) +
    `<rect x="408" y="200" width="24" height="60" rx="3" fill="#F1F5F9" stroke="${INK}" stroke-width="2.5" stroke-dasharray="5 4"/>` + `<circle cx="420" cy="170" r="5" fill="#fff" stroke="${INK}" stroke-width="2"/>` +
    t(20, 155, 'Vin') + t(104, 132, fmt(p.V, 'V'), { c: RED }) +
    t(240, 106, 'R1', { a: 'end' }) + t(240, 124, fmt(p.R1, 'Ω'), { c: RED, a: 'end' }) + t(240, 226, 'R2', { a: 'end' }) + t(240, 244, fmt(p.R2, 'Ω'), { c: RED, a: 'end' }) +
    t(436, 162, `Vout = ${fmt(s.vout, 'V')}`, { c: RED }) + t(440, 236, 'RL (load,', { c: GREY, sz: 12 }) + t(440, 252, 'optional)', { c: GREY, sz: 12 }) + arrowD(290, 66, 40) + t(298, 92, `I = ${fmt(s.I, 'A')}`, { c: BLUE, sz: 13 }) +
    t(280, 22, 'Vout = Vin × R2 / (R1 + R2)', { a: 'middle', sz: 15, w: 600 })));

  const sw1 = sweep({ ...p, load: true }, 'RL', 241), sw2 = sweep({ ...p, R1: 56000, R2: 39000, load: true }, 'RL', 241);
  const v0 = s.vout;
  save('voltage-divider-loading-effect.svg', chart({ title: `Loading a 12 V divider: Vout against load resistance (open circuit ${fmt(v0, 'V')})`, xs: sw1.xs, logx: true, series: [{ y: sw1.data.vout, c: '#F472B6', name: `5.6 kΩ / 3.9 kΩ divider (Rth = ${fmt(solve(p).rth, 'Ω')})` }, { y: sw2.data.vout, c: '#22D3EE', name: `56 kΩ / 39 kΩ divider (Rth = ${fmt(solve({ ...p, R1: 56000, R2: 39000 }).rth, 'Ω')})` }], ylab: ['6 V', '0'], xlab: 'load resistance RL, 10 Ω to 1 MΩ (log scale)', yr: [0, 6], marks: [{ y: v0, t: 'unloaded Vout', right: false }], legY: 80, legLeft: true, xticks: [10, 100, 1e3, 1e4, 1e5, 1e6] }));

  // Potentiometer as an adjustable divider: 10 kΩ track, wiper at 30% from the bottom, 5 V supply.
  const pot = solve({ ...p, V: 5, R1: 7000, R2: 3000 });
  save('voltage-divider-potentiometer.svg', svg(560, 280,
    wire('M70 116V40H260V70M260 210V240H70V164M300 140H420') + bat(70, 140) + `<rect x="248" y="70" width="24" height="140" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>` +
    `<path d="M300 140H282" stroke="${INK}" stroke-width="2.5"/><path d="M276 140l12-7v14z" fill="${INK}"/><circle cx="420" cy="140" r="5" fill="#fff" stroke="${INK}" stroke-width="2"/>` +
    t(20, 145, 'V') + t(20, 192, fmt(5, 'V'), { c: RED }) + t(236, 105, '7 kΩ above wiper', { a: 'end', sz: 13, c: GREY }) + t(236, 185, '3 kΩ below wiper', { a: 'end', sz: 13, c: GREY }) +
    t(310, 128, 'wiper', { sz: 13 }) + t(432, 145, `Vout = ${fmt(pot.vout, 'V')}`, { c: RED }) +
    t(280, 268, '10 kΩ potentiometer, wiper set at 30% of the track: Vout = 5 V × 3 kΩ / 10 kΩ', { a: 'middle', sz: 12, c: GREY })));
}

// ===== Series and parallel =====
{
  const ps = { ...DEFAULTS, mode: 'series', topo: 'series', V: 12, R1: 1000, R2: 2200, R3: 3300 }, s = solve(ps), e = s.el;
  save('series-circuit-voltage-drops.svg', svg(560, 300,
    wire('M70 126V50H124M196 50H444V100M444 172V250H316M244 250H70V174') + bat(70, 150) + resH(160, 50) + resV(444, 136) + resH(280, 250) +
    t(20, 155, 'V') + t(104, 132, fmt(12, 'V'), { c: RED }) + arrowR(380, 22) + t(370, 26, `same I = ${fmt(s.I, 'A')} everywhere`, { c: BLUE, a: 'end', sz: 13 }) +
    t(160, 84, `R1 ${fmt(1000, 'Ω')}`, { a: 'middle', sz: 13 }) + t(160, 101, `V1 = ${fmt(e.R1.v, 'V')}`, { c: RED, a: 'middle', sz: 13 }) +
    t(424, 130, `R2 ${fmt(2200, 'Ω')}`, { a: 'end', sz: 13 }) + t(424, 147, `V2 = ${fmt(e.R2.v, 'V')}`, { c: RED, a: 'end', sz: 13 }) +
    t(280, 222, `R3 ${fmt(3300, 'Ω')}`, { a: 'middle', sz: 13 }) + t(280, 287, `V3 = ${fmt(e.R3.v, 'V')}`, { c: RED, a: 'middle', sz: 13 }) +
    t(470, 200, `Req = ${fmt(s.Req, 'Ω')}`, { sz: 13, w: 600 }) + t(470, 218, 'V1 + V2 + V3', { sz: 12, c: GREY }) + t(470, 234, `= ${fmt(e.R1.v + e.R2.v + e.R3.v, 'V')}`, { sz: 12, c: GREY })));

  const pp = { ...ps, topo: 'parallel' }, q = solve(pp), f = q.el;
  save('parallel-circuit-branch-currents.svg', svg(560, 300,
    wire('M70 126V50H470V250H70V174M230 50V250M350 50V250') + bat(70, 150) + resV(230, 150) + resV(350, 150) + resV(470, 150) + dot(230, 50) + dot(350, 50) + dot(230, 250) + dot(350, 250) +
    t(20, 155, 'V') + t(104, 132, fmt(12, 'V'), { c: RED }) + arrowR(110, 34, 60) + t(140, 26, `I = ${fmt(q.I, 'A')}`, { c: BLUE, a: 'middle', sz: 13 }) +
    [[230, 'R1', 1000, f.R1.i], [350, 'R2', 2200, f.R2.i], [470, 'R3', 3300, f.R3.i]].map(([x, nm, R, i]) => t(x - 18, 140, `${nm} ${fmt(R, 'Ω')}`, { a: 'end', sz: 12 }) + t(x - 18, 157, fmt(i, 'A'), { a: 'end', sz: 12, c: BLUE }) + arrowD(x + 22, 72, 28)).join('') +
    t(280, 280, `Same ${fmt(12, 'V')} across every branch; I = I1 + I2 + I3, Req = ${fmt(q.Req, 'Ω')}`, { a: 'middle', sz: 13, c: GREY })));

  const pm = { ...ps, topo: 'mixed' }, m = solve(pm), r23 = (2200 * 3300) / 5500;
  const box = (x, y, w, h, title, lines) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#F8FAFC" stroke="#CBD5E1"/>` + t(x + w / 2, y + 24, title, { a: 'middle', sz: 13, w: 600 }) + lines.map((l, i) => t(x + w / 2, y + 50 + i * 20, l, { a: 'middle', sz: 13, c: i === lines.length - 1 ? RED : INK })).join('');
  save('series-parallel-reduction.svg', svg(640, 230,
    box(10, 20, 190, 150, 'Step 1: the circuit', ['R1 = 1 kΩ in series with', 'R2 = 2.2 kΩ ‖ R3 = 3.3 kΩ', 'across 12 V']) +
    `<path d="M206 95H232" stroke="${GREY}" stroke-width="2"/><path d="M232 95l-8-5v10z" fill="${GREY}"/>` +
    box(238, 20, 180, 150, 'Step 2: parallel pair', ['R2 ‖ R3 = R2 R3 / (R2 + R3)', '= 2.2 k × 3.3 k / 5.5 k', `= ${fmt(r23, 'Ω')}`]) +
    `<path d="M424 95H450" stroke="${GREY}" stroke-width="2"/><path d="M450 95l-8-5v10z" fill="${GREY}"/>` +
    box(456, 20, 174, 150, 'Step 3: series sum', [`Req = 1 kΩ + ${fmt(r23, 'Ω')}`, `= ${fmt(m.Req, 'Ω')}`, `I = 12 V / Req = ${fmt(m.I, 'A')}`]) +
    t(320, 205, `Then V across the pair = ${fmt(m.el.R2.v, 'V')}, I2 = ${fmt(m.el.R2.i, 'A')}, I3 = ${fmt(m.el.R3.i, 'A')}`, { a: 'middle', sz: 13, c: GREY })));

  // Equivalent resistance of R1 = 1 kΩ with R2, in series and in parallel, as R2 sweeps.
  const xs = sweep({ ...ps }, 'R2', 241).xs;
  const reqS = xs.map((r) => solve({ ...ps, R2: r, R3: 10 }).Req - 10), reqP = xs.map((r) => 1 / (1 / 1000 + 1 / r));
  // The engine has three resistors: R3 = 10 Ω is subtracted for the series pair, R3 = 1e15 Ω is open for the parallel pair.
  if (xs.some((r, i) => Math.abs(reqS[i] - (1000 + r)) > 1e-6 * (1000 + r))) throw new Error('series Req check failed');
  const pr = xs.map((r) => { const v = solve({ ...ps, topo: 'parallel', R2: r, R3: 1e15 }); return v.Req; });
  if (xs.some((r, i) => Math.abs(pr[i] - reqP[i]) > 1e-6 * reqP[i])) throw new Error('parallel Req check failed');
  save('series-vs-parallel-resistance.svg', chart({ title: 'Equivalent resistance of 1 kΩ combined with R2', xs, logx: true, series: [{ y: reqS.map((v) => Math.log10(v)), c: '#F472B6', name: 'Series: 1 kΩ + R2 (always above both)' }, { y: pr.map((v) => Math.log10(v)), c: '#22D3EE', name: 'Parallel: 1 kΩ ‖ R2 (always below both)' }, { y: xs.map(() => 3), c: '#94A3B8', name: '1 kΩ', dash: true }], ylab: ['1 MΩ', '10 Ω'], xlab: 'R2, 10 Ω to 1 MΩ (log scale); y axis log scale, 10 Ω to 1 MΩ', yr: [1, 6], legY: 24, legLeft: true, marks: [{ x: 1000, t: 'R2 = 1 kΩ: series 2 kΩ, parallel 500 Ω', ty: 290 }], xticks: [10, 100, 1e3, 1e4, 1e5, 1e6] }));
}
