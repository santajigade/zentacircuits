// Figures and numbers for the inverter article (17 Dec 2026).
// Run: node scripts/figs-inverter.mjs
// Every curve, bar and number comes from src/sim/inverter.js: 48 V DC link, 50 Hz, R = 10 Ω, L = 20 mH unless noted.
import { writeFileSync } from 'node:fs';
import * as I from '../src/sim/inverter.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const INK = '#0F172A', RED = '#BE123C', GREY = '#475569';
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };
const base = { Vdc: 48, f: 50, R: 10, L: 20e-3 };

// ---------- helpers ----------
const svg = (w, hh, body) => { const H = hh + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const W_ = (dd, c = INK, w = 2.5) => `<path d="${dd}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linejoin="round"/>`;
const t = (x, y, s, { c = INK, a = 'start', sz = 13, w = 400 } = {}) => `<text x="${x}" y="${y}" ${F} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="${INK}"/>`;

// ---------- Figure 1: the H bridge ----------
{
  // An N-channel MOSFET drawn on a vertical leg between y0 (drain) and y1 (source), gate from the left.
  const fet = (x, y0, y1, name, on) => {
    const m = (y0 + y1) / 2;
    let s = W_(`M${x} ${y0}V${m - 24}H${x - 16}M${x - 16} ${m + 24}H${x}V${y1}`);
    s += W_(`M${x - 16} ${m - 30}V${m - 18}M${x - 16} ${m - 6}V${m + 6}M${x - 16} ${m + 18}V${m + 30}`, INK, 4);
    s += W_(`M${x - 26} ${m - 26}V${m + 26}`, INK, 3) + W_(`M${x - 26} ${m}H${x - 50}`);
    s += W_(`M${x - 16} ${m}H${x}V${m + 24}`) + `<path d="M${x - 14} ${m}l10 -5v10z" fill="${INK}"/>`;
    // body diode
    s += W_(`M${x} ${m - 24}H${x + 22}V${m - 8}M${x + 22} ${m + 8}V${m + 24}H${x}`) + `<path d="M${x + 13} ${m + 7}H${x + 31}L${x + 22} ${m - 7}Z" fill="#FFF1F2" stroke="${INK}" stroke-width="2"/>` + W_(`M${x + 13} ${m - 8}H${x + 31}`, INK, 2.5);
    s += t(x - 56, m + 4, name, { a: 'end', w: 600, c: on ? RED : INK });
    return s;
  };
  let b = '';
  b += W_('M42 50H500M42 390H500');
  b += `<rect x="20" y="170" width="44" height="100" rx="6" fill="#F8FAFC" stroke="${INK}" stroke-width="2.5"/>` + W_('M42 50V170M42 270V390') + t(42, 214, '+', { a: 'middle', sz: 18, w: 700 }) + t(42, 246, 'Vdc', { a: 'middle', w: 600 });
  b += t(320, 38, '+Vdc (DC link)', { a: 'middle', c: RED, w: 600 });
  b += fet(220, 50, 200, 'S1', true) + fet(220, 240, 390, 'S2', false) + fet(500, 50, 200, 'S3', false) + fet(500, 240, 390, 'S4', true);
  b += W_('M220 200V240M500 200V240') + dot(220, 220) + dot(500, 220) + dot(220, 50) + dot(500, 50) + dot(220, 390) + dot(500, 390);
  b += t(232, 216, 'A', { w: 700 }) + t(488, 216, 'B', { a: 'end', w: 700 });
  // load between A and B
  b += W_('M220 220H290M426 220H500');
  b += `<rect x="290" y="208" width="54" height="24" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>` + t(317, 200, 'R', { a: 'middle', w: 600 });
  b += W_('M344 220h8q9 -16 18 0q9 -16 18 0q9 -16 18 0q9 -16 18 0h2') + t(387, 200, 'L', { a: 'middle', w: 600 });
  b += t(360, 258, 'load, v = vA − vB', { a: 'middle', c: GREY });
  b += t(320, 406, '0 V', { a: 'middle', c: GREY });
  b += t(320, 432, 'S1 and S4 on: v = +Vdc   ·   S2 and S3 on: v = −Vdc', { a: 'middle', c: RED, sz: 13, w: 600 });
  b += t(320, 452, 'S1 and S3 on, or S2 and S4 on: v = 0 (the zero step of a modified sine)', { a: 'middle', c: GREY, sz: 12 });
  save('inverter-h-bridge.svg', svg(640, 462, b));
}

// ---------- dark chart helper ----------
function chart({ title, xr, yr, xt, yt, xl, yl, series = [], bars = [], marks = [], xlab, ylab, h = 300, leg = [], dots = [], L = 84 }) {
  const W = 720, Rr = 696, y0 = 48, H = h + 116;
  const X = (v) => L + ((v - xr[0]) / (xr[1] - xr[0])) * (Rr - L), Y = (v) => y0 + h - ((v - yr[0]) / (yr[1] - yr[0])) * h;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><defs><clipPath id="plot"><rect x="${L}" y="${y0 - 2}" width="${Rr - L}" height="${h + 4}"/></clipPath></defs><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="28" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  s += `<g stroke="#1E293B">${xt.map((v) => `<path d="M${X(v)} ${y0}V${y0 + h}"/>`).join('')}${yt.map((v) => `<path d="M${L} ${Y(v)}H${Rr}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${xt.map((v) => `<text x="${X(v)}" y="${y0 + h + 17}" text-anchor="middle">${xl(v)}</text>`).join('')}${yt.map((v) => `<text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${yl(v)}</text>`).join('')}</g>`;
  bars.forEach((b) => { s += `<rect x="${(X(b.x) + (b.dx ?? 0) - b.w / 2).toFixed(2)}" y="${Y(Math.min(b.y, yr[1])).toFixed(2)}" width="${b.w}" height="${(Y(yr[0]) - Y(Math.min(b.y, yr[1]))).toFixed(2)}" fill="${b.c}"/>`; });
  marks.forEach((m) => { if (m.x !== undefined) s += `<path d="M${X(m.x)} ${y0}V${y0 + h}" stroke="${m.c ?? '#64748B'}" stroke-dasharray="4 4"/><text x="${X(m.x) + (m.left ? -5 : 5)}" y="${y0 + (m.ty ?? 14)}" ${M} font-size="11" fill="${m.c ?? '#CBD5E1'}" text-anchor="${m.left ? 'end' : 'start'}">${m.t}</text>`; else s += `<path d="M${L} ${Y(m.y)}H${Rr}" stroke="${m.c ?? '#475569'}" stroke-dasharray="${m.solid ? '' : '4 4'}"/>`; });
  series.forEach((sr) => { let p = ''; sr.x.forEach((x, i) => (p += `${i ? 'L' : 'M'}${X(x).toFixed(2)} ${Y(sr.y[i]).toFixed(2)}`)); s += `<path d="${p}" fill="none" stroke="${sr.c}" stroke-width="${sr.w ?? 2.4}" clip-path="url(#plot)"${sr.dash ? ` stroke-dasharray="${sr.dash}"` : ''}/>`; });
  dots.forEach((q) => { s += `<circle cx="${X(q.x)}" cy="${Y(q.y)}" r="6" fill="${q.c}"/><text x="${X(q.x) + (q.left ? -10 : 10)}" y="${Y(q.y) + (q.dy ?? -8)}" ${F} font-size="13" font-weight="600" fill="${q.c}" text-anchor="${q.left ? 'end' : 'start'}">${q.t}</text>`; });
  leg.forEach((g, i) => { s += `<text x="${g.x ?? Rr - 10}" y="${(g.y ?? y0 + 20) + i * 18}" text-anchor="${g.a ?? 'end'}" ${F} font-size="12" fill="${g.c}">${g.t}</text>`; });
  s += `<text x="${(L + Rr) / 2}" y="${y0 + h + 40}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${xlab}</text>`;
  s += `<text transform="translate(16 ${y0 + h / 2}) rotate(-90)" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${ylab}</text>`;
  return s + brand(W, H, { dark: true }) + '</svg>';
}

// ---------- Figure 2: three output waves and their load currents (one cycle each, stacked) ----------
{
  const modes = [['Square wave', { mode: 'square' }], ['Modified sine, δ = 120°', { mode: 'quasi', delta: 120 }], ['Sine PWM, ma 0.8, mf 21, unipolar', { mode: 'spwm', ma: 0.8, mf: 21, scheme: 'unipolar' }]];
  const W = 720, L = 84, Rr = 696, ph = 120, gap = 34, y00 = 72, H = y00 + 3 * ph + 2 * gap + 70;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="28" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">Bridge voltage and load current, 48 V into 10 Ω + 20 mH at 50 Hz</text>`;
  modes.forEach(([name, p], j) => {
    const a = I.analyse({ ...base, ...p }), sm = a.sim, N = sm.t.length, y0 = y00 + j * (ph + gap), X = (k) => L + (k / (N - 1)) * (Rr - L);
    const Yv = (v) => y0 + ph / 2 - (v / 60) * (ph / 2), Yi = (v) => y0 + ph / 2 - (v / 6) * (ph / 2);
    s += `<rect x="${L}" y="${y0}" width="${Rr - L}" height="${ph}" fill="none" stroke="#1E293B"/><path d="M${L} ${y0 + ph / 2}H${Rr}" stroke="#334155"/>`;
    let pv = '', pi = '';
    for (let k = 0; k < N; k += 3) { pv += `${k ? 'L' : 'M'}${X(k).toFixed(1)} ${Yv(sm.v[k]).toFixed(1)}`; pi += `${k ? 'L' : 'M'}${X(k).toFixed(1)} ${Yi(sm.io[k]).toFixed(1)}`; }
    s += `<path d="${pv}" fill="none" stroke="#FBBF24" stroke-width="1.3" stroke-opacity="0.85"/><path d="${pi}" fill="none" stroke="#22D3EE" stroke-width="2.6"/>`;
    s += `<text x="${L + 8}" y="${y0 - 8}" ${F} font-size="13" font-weight="600" fill="#FFFFFF">${name}</text>`;
    s += `<text x="${Rr}" y="${y0 - 8}" ${M} font-size="11" fill="#22D3EE" text-anchor="end">current THD ${(a.meas.thdI * 100).toFixed(2)} %</text>`;
    s += `<g ${M} font-size="11" text-anchor="end"><text x="${L - 7}" y="${Yv(48) + 4}" fill="#FBBF24">+48 V</text><text x="${L - 7}" y="${Yv(-48) + 4}" fill="#FBBF24">−48 V</text><text x="${L - 7}" y="${y0 + ph / 2 + 4}" fill="#94A3B8">0</text></g>`;
  });
  const yb = y00 + 3 * ph + 2 * gap;
  s += `<g ${M} font-size="11" fill="#94A3B8">${[0, 5, 10, 15, 20].map((ms) => `<text x="${L + (ms / 20) * (Rr - L)}" y="${yb + 17}" text-anchor="middle">${ms} ms</text>`).join('')}</g>`;
  s += `<text x="${L}" y="${yb + 40}" ${F} font-size="12" fill="#FBBF24">yellow: bridge voltage (±60 V scale)</text><text x="${L + 260}" y="${yb + 40}" ${F} font-size="12" fill="#22D3EE">cyan: load current (±6 A scale)</text>`;
  save('inverter-waveforms.svg', s + brand(W, H, { dark: true }) + '</svg>');
}

// ---------- Figure 3: harmonic spectra of the three waves ----------
{
  const sets = [[{ mode: 'square' }, '#F87171', -7, 'square'], [{ mode: 'quasi', delta: 120 }, '#FBBF24', 0, 'modified sine 120°'], [{ mode: 'spwm', ma: 0.8, mf: 21, scheme: 'unipolar' }, '#22D3EE', 7, 'sine PWM unipolar']];
  const bars = [];
  sets.forEach(([p, c, dx]) => { const a = I.analyse({ ...base, ...p }); for (let n = 1; n <= 49; n += 2) bars.push({ x: n, y: (a.hv[n] / 48) * 100, c, w: 6, dx }); for (let n = 2; n <= 49; n += 2) { const y = (a.hv[n] / 48) * 100; if (y > 0.5) bars.push({ x: n, y, c, w: 6, dx }); } });
  save('inverter-spectrum.svg', chart({
    title: 'Voltage harmonics of each wave, as a percentage of Vdc (48 V)', xr: [0, 50], yr: [0, 130], xt: [1, 5, 10, 15, 20, 25, 30, 35, 40, 45, 49], yt: [0, 25, 50, 75, 100, 125],
    xl: (v) => String(v), yl: (v) => `${v} %`, bars, xlab: 'harmonic number n (n × 50 Hz)', ylab: 'peak amplitude / Vdc',
    leg: sets.map(([, c, , n]) => ({ c, t: n })),
  }));
}

// ---------- Figure 4: fundamental and THD against pulse width (modified sine) ----------
{
  const sw = I.sweep({ ...base, mode: 'quasi' }, 181), b = I.bestDelta(), t120 = I.analyse({ ...base, mode: 'quasi', delta: 120 }).meas.thdV * 100, t180 = I.analyse({ ...base, mode: 'square' }).meas.thdV * 100;
  const fine = []; for (let d = 30; d <= 180; d += 0.5) { const q = { mode: 'quasi', Vdc: 1, delta: d }; fine.push([d, Math.sqrt(q.delta / 180 / (I.vnTheory(q, 1) ** 2 / 2) - 1) * 100]); }
  save('inverter-thd-pulse-width.svg', chart({
    title: 'Modified sine: voltage THD against pulse width δ (solid: lab, dashed: formula)', xr: [30, 180], yr: [20, 100], xt: [30, 60, 90, 120, 150, 180], yt: [20, 40, 60, 80, 100],
    xl: (v) => `${v}°`, yl: (v) => `${v} %`, xlab: 'pulse width δ in each half cycle', ylab: 'voltage THD',
    series: [{ x: sw.xs.filter((x) => x >= 30), y: sw.thd.filter((_, i) => sw.xs[i] >= 30), c: '#22D3EE', w: 2.6 }, { x: fine.map((p) => p[0]), y: fine.map((p) => p[1]), c: '#CBD5E1', w: 1.2, dash: '5 5' }],
    dots: [{ x: b.d, y: b.thd * 100, c: '#F472B6', t: `lowest: ${(b.thd * 100).toFixed(2)} % at ${b.d.toFixed(1)}°`, dy: 26, left: true }, { x: 120, y: t120, c: '#FBBF24', t: `120°: ${t120.toFixed(2)} %, no 3rd harmonic`, dy: -14, left: true }, { x: 180, y: t180, c: '#F87171', t: `square: ${t180.toFixed(2)} %`, left: true, dy: -10 }],
  }));
}
