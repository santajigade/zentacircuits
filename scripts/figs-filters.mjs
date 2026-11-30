// Generates the low pass, high pass and band pass filter figures from the RLC engine (run: node scripts/figs-filters.mjs).
// Graphs come from src/sim/rlc.js; circuit diagrams are hand-drawn SVG in the site style.
import { writeFileSync } from 'node:fs';
import { timeResponse, H, mag, phase, params, DEFAULTS } from '../src/sim/rlc.js';
const out = 'public/images/figures/', W = 720, L = 78, R = 700;
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const logspace = (a, b, n) => Array.from({ length: n }, (_, k) => a * (b / a) ** (k / (n - 1)));
const db = (z) => 20 * Math.log10(Math.max(mag(z), 1e-12));
const fmtHz = (f) => (f >= 1000 ? `${+(f / 1000).toPrecision(3)} kHz` : `${+f.toPrecision(3)} Hz`);

// Multi-panel chart on a dark scope background. panels: [{ series, yr, ticks, unit, h, marks }]
function chart({ title, xs, logx = false, panels, xlab, xticks = [] }) {
  const top = 46, gap = 18, Hh = top + panels.reduce((a, p) => a + p.h + gap, 0) + 40;
  const fx = (x) => (logx ? Math.log10(x) : x), x0 = fx(xs[0]), x1 = fx(xs[xs.length - 1]);
  const X = (x) => L + ((fx(x) - x0) / (x1 - x0)) * (R - L);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Hh}" width="${W * 2}" height="${Hh * 2}"><rect width="${W}" height="${Hh}" fill="#0E1828"/><text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  let y0 = top;
  for (const p of panels) {
    const [mn, mx] = p.yr, Y = (v) => y0 + p.h - ((Math.max(mn, Math.min(mx, v)) - mn) / (mx - mn)) * p.h;
    s += `<g stroke="#1E293B">`;
    (xticks.length ? xticks : Array.from({ length: 9 }, (_, g) => xs[0] + (g * (xs[xs.length - 1] - xs[0])) / 8)).forEach((t) => (s += `<path d="M${X(t).toFixed(1)} ${y0}V${y0 + p.h}"/>`));
    p.ticks.forEach((t) => (s += `<path d="M${L} ${Y(t).toFixed(1)}H${R}"/>`));
    s += `</g><g ${M} font-size="11" fill="#94A3B8">${p.ticks.map((t) => `<text x="${L - 6}" y="${Y(t) + 4}" text-anchor="end">${String(t).replace('-', '−')}${p.unit}</text>`).join('')}</g>`;
    (p.marks || []).forEach((m) => {
      if (m.x !== undefined) s += `<path d="M${X(m.x).toFixed(1)} ${y0}V${y0 + p.h}" stroke="#64748B" stroke-dasharray="4 4"/><text x="${X(m.x) + (m.left ? -4 : 4)}" y="${y0 + 14 + (m.dy || 0)}" ${m.left ? 'text-anchor="end"' : ''} ${M} font-size="11" fill="#CBD5E1">${m.t}</text>`;
      else s += `<path d="M${L} ${Y(m.y).toFixed(1)}H${R}" stroke="#64748B" stroke-dasharray="4 4"/><text x="${m.right ? R - 6 : L + 6}" y="${Y(m.y) + (m.below ? 15 : -5)}" ${m.right ? 'text-anchor="end"' : ''} ${M} font-size="11" fill="#CBD5E1">${m.t}</text>`;
    });
    p.series.forEach((sr) => {
      const xx = sr.xs || xs; let d = '';
      for (let i = 0; i < xx.length; i++) d += `${i ? 'L' : 'M'}${X(xx[i]).toFixed(1)} ${Y(sr.y[i]).toFixed(1)}`;
      s += `<path d="${d}" fill="none" stroke="${sr.c}" stroke-width="2.4"${sr.dash ? ' stroke-dasharray="6 4"' : ''}/>`;
    });
    const ly = p.legY ?? 18;
    s += `<g ${F} font-size="12">${p.series.map((sr, i) => `<text x="${p.legX ?? R - 8}" y="${y0 + ly + i * 17}" text-anchor="${p.legX ? 'start' : 'end'}" fill="${sr.c}">${sr.name}</text>`).join('')}</g>`;
    y0 += p.h + gap;
  }
  if (xticks.length) s += `<g ${M} font-size="11" fill="#94A3B8">${xticks.map((t, i) => `<text x="${X(t)}" y="${y0 - 2}" text-anchor="${i === xticks.length - 1 && X(t) > R - 30 ? 'end' : 'middle'}">${logx ? fmtHz(t) : t}</text>`).join('')}</g>`;
  return s + `<text x="${W / 2}" y="${Hh - 10}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${xlab}</text></svg>`;
}

// Circuit drawing helpers (white background, #0F172A strokes, #BE123C labels).
const K = '#0F172A', RED = '#BE123C', T = (x, y, t, o = {}) => `<text x="${x}" y="${y}" ${F} font-size="${o.s || 14}" fill="${o.c || K}" text-anchor="${o.a || 'middle'}">${t}</text>`;
const wire = (d) => `<path d="${d}" stroke="${K}" stroke-width="2.5" fill="none"/>`;
const resH = (x, y, w = 70) => `<rect x="${x}" y="${y - 12}" width="${w}" height="24" rx="3" fill="#FFF1F2" stroke="${K}" stroke-width="2.5"/>`;
const resV = (x, y, h = 60) => `<rect x="${x - 12}" y="${y}" width="24" height="${h}" rx="3" fill="#FFF1F2" stroke="${K}" stroke-width="2.5"/>`;
const capV = (x, y) => `<path d="M${x - 26} ${y}H${x + 26}M${x - 26} ${y + 14}H${x + 26}" stroke="${K}" stroke-width="3"/>`; // plates at y and y+14
const capH = (x, y) => `<path d="M${x} ${y - 24}V${y + 24}M${x + 14} ${y - 24}V${y + 24}" stroke="${K}" stroke-width="3"/>`; // plates at x and x+14
const indH = (x, y) => `<path d="M${x} ${y}q10-22 20 0q10-22 20 0q10-22 20 0q10-22 20 0" stroke="${K}" stroke-width="2.5" fill="none"/>`; // 80 wide
const indV = (x, y) => `<path d="M${x} ${y}q22 10 0 20q22 10 0 20q22 10 0 20" stroke="${K}" stroke-width="2.5" fill="none"/>`; // 60 tall
const src = (x, y) => `<circle cx="${x}" cy="${y}" r="22" fill="#fff" stroke="${K}" stroke-width="2.5"/><path d="M${x - 11} ${y}q5.5-11 11 0t11 0" stroke="${K}" stroke-width="2" fill="none"/>`;
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="3.5" fill="${K}"/>`;
const term = (x, y) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#fff" stroke="${K}" stroke-width="2"/>`;
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 2}" height="${h * 2}"><rect width="${w}" height="${h}" fill="#FFFFFF"/>${body}</svg>`;

// One L-section filter: series element then shunt element, input source on the left, output terminals on the right.
// ox is the panel's left edge. series: 'R' | 'C' | 'L'; shunt: 'R' | 'C' | 'L'.
function section(ox, series, shunt, title, sub, labS, labP) {
  const yT = 70, yB = 210, xs = ox + 40, xn = ox + 230, xo = ox + 300;
  let b = T(ox + 160, 30, title, { s: 15 });
  b += src(xs, 140) + wire(`M${xs} 118V${yT}H${ox + 100}M${ox + 180} ${yT}H${xo}M${xs} 162V${yB}H${xo}`);
  if (series === 'R') b += resH(ox + 100, yT, 80);
  if (series === 'C') b += wire(`M${ox + 100} ${yT}H${ox + 133}M${ox + 147} ${yT}H${ox + 180}`) + capH(ox + 133, yT);
  if (series === 'L') b += indH(ox + 100, yT);
  b += T(ox + 140, series === 'C' ? yT + 46 : yT - 22, labS, { c: RED });
  if (shunt === 'C') b += wire(`M${xn} ${yT}V133M${xn} 147V${yB}`) + capV(xn, 133);
  if (shunt === 'R') b += wire(`M${xn} ${yT}V110M${xn} 170V${yB}`) + resV(xn, 110, 60);
  if (shunt === 'L') b += wire(`M${xn} ${yT}V110M${xn} 170V${yB}`) + indV(xn, 110);
  b += T(xn - 32, 145, labP, { c: RED, a: 'end' });
  b += dot(xn, yT) + dot(xn, yB) + term(xo, yT) + term(xo, yB);
  b += T(xo + 8, 145, 'Vout', { a: 'start' }) + T(xo + 2, yT + 22, '+', { c: RED, a: 'start' }) + T(xs - 30, 145, 'Vin', { a: 'end' });
  b += T(ox + 160, 245, sub, { s: 12, c: '#475569' });
  return b;
}

const base = { ...DEFAULTS, src: 'sine', V: 10 };
const xt = [10, 100, 1000, 10000, 100000];

// ---------- Low pass ----------
{
  writeFileSync(out + 'low-pass-filter-rc-rl-circuits.svg', svg(760, 262, section(20, 'R', 'C', 'RC low pass filter', 'fc = 1 / (2πRC), output across C', 'R', 'C') + section(410, 'L', 'R', 'RL low pass filter', 'fc = R / (2πL), output across R', 'L', 'R')));
  const p = { ...base, circ: 'rc', R: 1000, C: 100e-9 }, fc = params(p).fc, f = logspace(10, 100000, 500);
  writeFileSync(out + 'low-pass-filter-bode-plot.svg', chart({ title: 'RC low pass filter Bode plot, R = 1 kΩ, C = 100 nF (fc = 1.59 kHz)', xs: f, logx: true, xticks: xt, xlab: 'frequency (log scale)',
    panels: [
      { h: 200, yr: [-50, 5], ticks: [0, -10, -20, -30, -40, -50], unit: ' dB', series: [{ y: f.map((x) => db(H(p, x, 'vC'))), c: '#F472B6', name: 'Gain' }], marks: [{ x: fc, t: 'fc' }, { y: -3, t: '−3 dB', below: true }, { x: 15915.5, t: '−20 dB at 10 fc', dy: 112, left: true }], legY: 150, legX: 90 },
      { h: 130, yr: [-95, 5], ticks: [0, -45, -90], unit: '°', series: [{ y: f.map((x) => phase(H(p, x, 'vC'))), c: '#22D3EE', name: 'Phase' }], marks: [{ x: fc, t: '−45° at fc', dy: 50 }], legY: 110, legX: 90 },
    ] }));
  // Square wave through the low pass: rounded edges
  const q = { ...p, src: 'square', fsrc: 1000 }, r = timeResponse(q).rec, tus = r.t.map((t) => t * 1e3);
  writeFileSync(out + 'low-pass-filter-square-wave.svg', chart({ title: '1 kHz square wave into the RC low pass filter (τ = 100 µs, fc = 1.59 kHz)', xs: tus, xticks: [0, 0.5, 1, 1.5, 2], xlab: 'time in ms, two periods of the steady state',
    panels: [{ h: 260, yr: [-0.5, 13.5], ticks: [0, 5, 10], unit: ' V', series: [{ y: r.vs, c: '#A78BFA', name: 'Input (square wave)' }, { y: r.vC, c: '#F472B6', name: 'Output across C' }], legY: 14, legX: 90 }] }));
  // First order vs second order
  const so = { ...base, circ: 'rlc', R: Math.sqrt(10e-3 / 1e-6) * Math.SQRT2, L: 10e-3, C: 1e-6 };
  writeFileSync(out + 'low-pass-filter-first-vs-second-order.svg', chart({ title: 'First order RC vs second order RLC low pass, both with fc = 1.59 kHz', xs: f, logx: true, xticks: xt, xlab: 'frequency (log scale)',
    panels: [{ h: 280, yr: [-85, 5], ticks: [0, -20, -40, -60, -80], unit: ' dB', series: [{ y: f.map((x) => db(H(p, x, 'vC'))), c: '#F472B6', name: 'RC, first order: −20 dB per decade' }, { y: f.map((x) => db(H(so, x, 'vC'))), c: '#FBBF24', name: 'RLC (Q = 0.707), second order: −40 dB per decade' }], marks: [{ x: fc, t: 'fc' }, { y: -3, t: '−3 dB', right: true }], legY: 220, legX: 90 }] }));
}

// ---------- High pass ----------
{
  writeFileSync(out + 'high-pass-filter-rc-rl-circuits.svg', svg(760, 262, section(20, 'C', 'R', 'RC high pass filter', 'fc = 1 / (2πRC), output across R', 'C', 'R') + section(410, 'R', 'L', 'RL high pass filter', 'fc = R / (2πL), output across L', 'R', 'L')));
  const p = { ...base, circ: 'rc', R: 1000, C: 100e-9 }, fc = params(p).fc, f = logspace(10, 100000, 500);
  writeFileSync(out + 'high-pass-filter-bode-plot.svg', chart({ title: 'RC high pass filter Bode plot, R = 1 kΩ, C = 100 nF (fc = 1.59 kHz)', xs: f, logx: true, xticks: xt, xlab: 'frequency (log scale)',
    panels: [
      { h: 200, yr: [-50, 5], ticks: [0, -10, -20, -30, -40, -50], unit: ' dB', series: [{ y: f.map((x) => db(H(p, x, 'vR'))), c: '#34D399', name: 'Gain' }], marks: [{ x: fc, t: 'fc' }, { y: -3, t: '−3 dB', right: true, below: true }, { x: 159.155, t: '−20 dB at fc / 10', dy: 112 }], legY: 150, legX: 560 },
      { h: 130, yr: [-5, 95], ticks: [90, 45, 0], unit: '°', series: [{ y: f.map((x) => phase(H(p, x, 'vR'))), c: '#22D3EE', name: 'Phase' }], marks: [{ x: fc, t: '+45° at fc', dy: 30 }], legY: 20 },
    ] }));
  const q = { ...p, src: 'square', fsrc: 200 }, r = timeResponse(q).rec, tms = r.t.map((t) => t * 1e3);
  writeFileSync(out + 'high-pass-filter-square-wave.svg', chart({ title: '200 Hz square wave into the RC high pass filter (τ = 100 µs)', xs: tms, xticks: [0, 2.5, 5, 7.5, 10], xlab: 'time in ms, two periods of the steady state',
    panels: [{ h: 280, yr: [-11, 11], ticks: [-10, -5, 0, 5, 10], unit: ' V', series: [{ y: r.vs, c: '#A78BFA', name: 'Input (0 to 10 V square)' }, { y: r.vR, c: '#34D399', name: 'Output across R (spikes on each edge)' }], legY: 210, legX: 300 }] }));
  writeFileSync(out + 'high-pass-filter-vs-low-pass.svg', chart({ title: 'Same R and C, two filters: output across C vs output across R', xs: f, logx: true, xticks: xt, xlab: 'frequency (log scale), R = 1 kΩ, C = 100 nF',
    panels: [{ h: 260, yr: [-45, 5], ticks: [0, -10, -20, -30, -40], unit: ' dB', series: [{ y: f.map((x) => db(H(p, x, 'vC'))), c: '#F472B6', name: 'Low pass (across C)' }, { y: f.map((x) => db(H(p, x, 'vR'))), c: '#34D399', name: 'High pass (across R)' }], marks: [{ x: fc, t: 'both −3 dB at fc = 1.59 kHz' }], legY: 200, legX: 300 }] }));
}

// ---------- Band pass ----------
{
  // Series RLC with output across R, and a cascaded RC high pass plus low pass.
  let b = `<g transform="translate(24 0)">` + T(190, 30, 'Series RLC band pass', { s: 15 });
  b += src(50, 140) + wire('M50 118V70H95M175 70H200M214 70H300V110M300 170V210H50V162') + indH(95, 70) + wire('M200 70H200') + capH(200, 70) + resV(300, 110, 60);
  b += T(135, 48, 'L', { c: RED }) + T(207, 116, 'C', { c: RED }) + T(268, 145, 'R', { c: RED, a: 'end' }) + dot(300, 70) + dot(300, 210) + wire('M300 70H350M300 210H350') + term(350, 70) + term(350, 210) + T(358, 145, 'Vout', { a: 'start' }) + T(22, 145, 'Vin', { a: 'end' });
  b += T(190, 245, 'f0 = 1 / (2π√(LC)), BW = R / (2πL)', { s: 12, c: '#475569' }) + '</g>';
  const o = 470;
  b += T(o + 175, 30, 'Cascaded RC band pass', { s: 15 }) + src(o + 30, 140) + wire(`M${o + 30} 118V70H${o + 75}M${o + 89} 70H${o + 200}M${o + 260} 70H${o + 340}M${o + 30} 162V210H${o + 340}`);
  b += capH(o + 75, 70) + wire(`M${o + 130} 70V105M${o + 130} 165V210`) + resV(o + 130, 105, 60) + resH(o + 200, 70, 60) + wire(`M${o + 290} 70V133M${o + 290} 147V210`) + capV(o + 290, 133);
  b += T(o + 82, 116, 'C1', { c: RED }) + T(o + 100, 140, 'R1', { c: RED, a: 'end' }) + T(o + 230, 48, 'R2', { c: RED }) + T(o + 258, 128, 'C2', { c: RED, a: 'end' });
  b += dot(o + 130, 70) + dot(o + 130, 210) + dot(o + 290, 70) + dot(o + 290, 210) + term(o + 340, 70) + term(o + 340, 210) + T(o + 346, 145, 'Vout', { a: 'start' }) + T(o + 2, 145, 'Vin', { a: 'end' });
  b += T(o + 175, 245, 'High pass (C1, R1) sets fL, low pass (R2, C2) sets fH', { s: 12, c: '#475569' });
  writeFileSync(out + 'band-pass-filter-circuits.svg', svg(870, 262, b));

  const f = logspace(100, 25000, 600), f0 = params({ ...base, R: 22 }).f0;
  const qs = [[10, '#F472B6', 'R = 10 Ω, Q = 10, BW = 159 Hz'], [22, '#FBBF24', 'R = 22 Ω, Q = 4.55, BW = 350 Hz'], [100, '#22D3EE', 'R = 100 Ω, Q = 1, BW = 1.59 kHz']];
  writeFileSync(out + 'band-pass-filter-q-factor-curves.svg', chart({ title: 'Series RLC band pass, L = 10 mH, C = 1 µF (f0 = 1.59 kHz), output across R', xs: f, logx: true, xticks: [100, 1000, 10000], xlab: 'frequency (log scale)',
    panels: [{ h: 280, yr: [-50, 3], ticks: [0, -10, -20, -30, -40, -50], unit: ' dB', series: qs.map(([R, c, name]) => ({ y: f.map((x) => db(H({ ...base, R }, x, 'vR'))), c, name })), marks: [{ x: f0, t: 'f0' }, { y: -3, t: '−3 dB', right: true }], legY: 238, legX: 400 }] }));

  const p = { ...base, R: 22 }, c = params(p), Q = c.Q, f1 = c.f0 * (Math.sqrt(1 + 1 / (4 * Q * Q)) - 1 / (2 * Q)), f2 = c.f0 * (Math.sqrt(1 + 1 / (4 * Q * Q)) + 1 / (2 * Q));
  const fz = logspace(700, 3600, 500);
  writeFileSync(out + 'band-pass-filter-bandwidth.svg', chart({ title: `Band pass bandwidth, R = 22 Ω: f1 = ${fmtHz(f1)}, f2 = ${fmtHz(f2)}, BW = ${fmtHz(f2 - f1)}`, xs: fz, logx: true, xticks: [1000, 2000, 3000], xlab: 'frequency (log scale), 700 Hz to 3.6 kHz',
    panels: [
      { h: 200, yr: [0, 1.05], ticks: [0, 0.25, 0.5, 0.707, 1], unit: '', series: [{ y: fz.map((x) => mag(H(p, x, 'vR'))), c: '#FBBF24', name: 'Gain Vout / Vin' }], marks: [{ x: f1, t: 'f1', left: true }, { x: f2, t: 'f2' }, { x: c.f0, t: 'f0', dy: 170 }], legY: 30 },
      { h: 130, yr: [-95, 95], ticks: [90, 45, 0, -45, -90], unit: '°', series: [{ y: fz.map((x) => phase(H(p, x, 'vR'))), c: '#22D3EE', name: 'Phase: +45° at f1, 0° at f0, −45° at f2' }], marks: [{ x: f1 }, { x: f2 }].map((m) => ({ ...m, t: '' })), legY: 118, legX: 90 },
    ] }));

  // Sine at f0 and at 2 f0 (steady state). Two periods at f0 = four periods at 2 f0.
  const a = timeResponse({ ...p, fsrc: c.f0 }).rec, bq = timeResponse({ ...p, fsrc: 2 * c.f0 }).rec;
  const tb = bq.t.concat(bq.t.slice(1).map((t) => t + bq.t[bq.t.length - 1])), vb = bq.vR.concat(bq.vR.slice(1)), sb = bq.vs.concat(bq.vs.slice(1));
  const tA = a.t.map((t) => t * 1e3), tB = tb.map((t) => t * 1e3), amp = Math.max(...bq.vR);
  writeFileSync(out + 'band-pass-filter-sine-response.svg', chart({ title: `10 V sine at f0 passes, at 2 f0 only ${amp.toFixed(2)} V gets through (R = 22 Ω, Q = 4.55)`, xs: tA, xticks: [0, 0.3, 0.6, 0.9, 1.2], xlab: 'time in ms, steady state',
    panels: [
      { h: 150, yr: [-11, 17], ticks: [-10, 0, 10], unit: ' V', series: [{ y: a.vs, c: '#A78BFA', name: 'Input at f0 = 1.59 kHz (dashed, hidden under the output)', dash: true }, { y: a.vR, c: '#FBBF24', name: 'Output: same amplitude, in phase' }], legY: 14, legX: 300 },
      { h: 150, yr: [-11, 17], ticks: [-10, 0, 10], unit: ' V', series: [{ xs: tB, y: sb, c: '#A78BFA', name: 'Input at 2 f0 = 3.18 kHz (dashed)', dash: true }, { xs: tB, y: vb, c: '#FBBF24', name: 'Output: 1.45 V peak' }], legY: 14, legX: 300 },
    ] }));
  console.log({ f1, f2, bw: f2 - f1, amp });
}
console.log('ok');
