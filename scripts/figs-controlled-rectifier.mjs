// Figures and numbers for the controlled rectifier article. Run: node scripts/figs-controlled-rectifier.mjs
// Ideal SCRs and diode. Every waveform and number comes from src/sim/powerswitch.js (mode rect).
import { writeFileSync } from 'node:fs';
import * as PS from '../src/sim/powerswitch.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const INK = '#0F172A', RED = '#BE123C', GREY = '#475569';
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name, s.match(/viewBox="([^"]+)"/)[1]); };
const fx = (v, d = 2) => v.toFixed(d);
const R2D = 180 / Math.PI;

// ---------- numbers for the article ----------
const BASE = { src: '230', alpha: 60, Rr: 22 };
const CASES = [
  { key: 'hr', q: { ...BASE, topo: 'half', Lr: 0 }, name: 'Half wave, R load' },
  { key: 'hrl', q: { ...BASE, topo: 'half', Lr: 0.1 }, name: 'Half wave, R-L load (L = 100 mH)' },
  { key: 'frl', q: { ...BASE, topo: 'full', Lr: 0.22 }, name: 'Full bridge, R-L load (L = 220 mH)' },
];
const RUN = {};
for (const c of CASES) {
  const a = PS.analyseRect(c.q), m = a.meas; RUN[c.key] = a;
  console.log(`${c.name}: phi ${fx(a.c.phi * R2D, 3)}°, Vavg ${fx(m.vavg, 3)} V (closed form ${fx(a.th.vavg, 3)}), Iavg ${fx(m.iavg, 4)} A, Vrms ${fx(m.vrms, 3)} V, Irms ${fx(m.irms, 4)} A, P ${fx(m.p, 2)} W, beta ${Number.isFinite(m.beta) ? fx(m.beta, 3) + '°' : 'none'}, ${a.c.L === 0 ? 'resistive' : m.cont ? 'continuous' : 'discontinuous'}, ripple ${fx(m.ripple, 3)} A, i ${fx(m.imin, 3)} to ${fx(m.imax, 3)} A`);
}
{ const a = PS.analyseRect({ ...BASE, topo: 'half', Lr: 0.1, fwd: true }); console.log(`Half wave R-L 100 mH with freewheel diode: Vavg ${fx(a.meas.vavg, 3)} V, diode avg ${fx(a.meas.dAvg, 4)} A, ${a.meas.cont ? 'continuous' : 'discontinuous'}`); }
{ const a = PS.analyseRect({ ...BASE, topo: 'full', Lr: 0.1 }); console.log(`Full bridge 100 mH (phi ${fx(a.c.phi * R2D, 2)}°) at α 60°: Vavg ${fx(a.meas.vavg, 3)} V, beta ${fx(a.meas.beta, 3)}°, ${a.meas.cont ? 'continuous' : 'discontinuous'}`); }
console.log('L for continuous at α 60°, 22 Ω, 50 Hz: L ≥', fx((22 * Math.tan(Math.PI / 3)) / (100 * Math.PI) * 1e3, 1), 'mH');

// ---------- white diagram helpers ----------
const svg = (w, h, body) => { const H = h + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const W_ = (d, c = INK, w = 2.5, dash = '') => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
const t = (x, y, s, { c = INK, a = 'start', sz = 13, w = 400 } = {}) => `<text x="${x}" y="${y}" ${F} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="${INK}"/>`;
// SCR centred at (x, y), anode to cathode pointing along rot (0 right, −90 up). The gate leaves the cathode side.
const scr = (x, y, rot = 0, fill = '#FFF1F2') => `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M-11 -13V13L11 0Z" fill="${fill}" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/><path d="M11 -13V13" stroke="${INK}" stroke-width="3"/><path d="M7 6L18 18" stroke="${INK}" stroke-width="2.3"/></g>`;
const diode = (x, y, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M-11 -13V13L11 0Z" fill="#ECFDF5" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/><path d="M11 -13V13" stroke="${INK}" stroke-width="3"/></g>`;
const res = (x, y0, y1) => `<rect x="${x - 10}" y="${y0}" width="20" height="${y1 - y0}" rx="2" fill="#FFFFFF" stroke="${INK}" stroke-width="2.3"/>`;
const coil = (x, y0, n = 4, r = 7) => { let d = `M${x} ${y0}`; for (let k = 0; k < n; k++) d += `a${r} ${r} 0 0 1 0 ${2 * r}`; return W_(d); };
const src = (x, y, r = 22) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#FFFFFF" stroke="${INK}" stroke-width="2.3"/><path d="M${x - 12} ${y}q6 -11 12 0t12 0" stroke="${RED}" stroke-width="2.2" fill="none"/>`;

// ---------- Figure: the two circuits ----------
{
  let b = '';
  // Half wave: source, SCR T1, R-L load, freewheel diode D across the load (optional, dashed leads).
  b += W_('M60 138V70H138M160 70H300V92M300 142V160M300 216V250H60V182');
  b += src(60, 160) + scr(150, 70) + res(300, 92, 142) + coil(300, 160) + W_('M300 216V218');
  b += W_('M232 70V146M232 172V250', INK, 2.5, '6 5') + diode(232, 160, -90) + dot(232, 70) + dot(232, 250);
  b += t(144, 50, 'T1', { a: 'middle', w: 700, c: RED }) + t(172, 98, 'G', { w: 700, c: RED, sz: 12 });
  b += t(318, 122, 'R', { w: 700 }) + t(318, 194, 'L', { w: 700 });
  b += t(214, 164, 'D', { a: 'end', w: 700, c: '#047857' }) + t(214, 180, 'optional', { a: 'end', sz: 11, c: GREY });
  b += t(24, 164, 'vs', { a: 'middle', w: 600 }) + t(350, 84, '+', { a: 'middle', w: 700 }) + t(350, 162, 'vo', { a: 'middle', w: 600 }) + t(350, 244, '−', { a: 'middle', w: 700 });
  b += t(190, 290, 'Half wave: T1 fired at α each cycle', { a: 'middle', c: GREY, w: 600 });
  // Full bridge: legs at x 450 and 570, source between the leg midpoints, R-L load on the right.
  const A = 450, B = 570, L = 660;
  b += W_(`M${A} 102V70H${L}V92M${L} 142V160M${L} 216V250H${A}V218M${B} 102V70M${B} 218V250`);
  b += W_(`M${A} 128V192M${B} 128V192M${A} 160H${(A + B) / 2 - 20}M${(A + B) / 2 + 20} 160H${B}`);
  b += scr(A, 115, -90) + scr(A, 205, -90) + scr(B, 115, -90) + scr(B, 205, -90) + src((A + B) / 2, 160, 20);
  b += res(L, 92, 142) + coil(L, 160) + W_(`M${L} 216V218`);
  b += dot(A, 160) + dot(B, 160) + dot(B, 70) + dot(B, 250);
  b += t(A - 20, 120, 'T1', { a: 'end', w: 700, c: RED }) + t(A - 20, 210, 'T4', { a: 'end', w: 700, c: '#6D28D9' });
  b += t(B + 28, 108, 'T3', { w: 700, c: '#6D28D9' }) + t(B + 28, 230, 'T2', { w: 700, c: RED });
  b += t((A + B) / 2, 196, 'vs', { a: 'middle', w: 600 });
  b += t(L + 18, 122, 'R', { w: 700 }) + t(L + 18, 194, 'L', { w: 700 });
  b += t(L + 40, 84, '+', { a: 'middle', w: 700 }) + t(L + 40, 162, 'vo', { a: 'middle', w: 600 }) + t(L + 40, 244, '−', { a: 'middle', w: 700 });
  b += t(555, 290, 'Full bridge: T1, T2 at α; T3, T4 at α + 180°', { a: 'middle', c: GREY, w: 600 });
  save('controlled-rectifier-circuits.svg', svg(720, 300, b));
}

// ---------- dark stacked waveform helper (as in figs-scr.mjs) ----------
function stack({ title, panels, xmax, xt, xl, foot }) {
  const W = 720, L = 84, Rr = 696, y00 = 56, gap = 30;
  const H = y00 + panels.reduce((s, p) => s + p.h, 0) + gap * (panels.length - 1) + 74 + 18 * ([].concat(foot).length - 1);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="28" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  let y0 = y00;
  const X = (x) => L + (x / xmax) * (Rr - L);
  panels.forEach((p) => {
    const Y = (v) => y0 + p.h - ((v - p.yr[0]) / (p.yr[1] - p.yr[0])) * p.h;
    s += `<rect x="${L}" y="${y0}" width="${Rr - L}" height="${p.h}" fill="none" stroke="#1E293B"/>`;
    s += `<g stroke="#1E293B">${xt.map((v) => `<path d="M${X(v)} ${y0}V${y0 + p.h}"/>`).join('')}</g>`;
    if (p.yr[0] < 0) s += `<path d="M${L} ${Y(0)}H${Rr}" stroke="#334155"/>`;
    (p.hl ?? []).forEach((h) => { s += `<path d="M${L} ${Y(h.y)}H${Rr}" stroke="${h.c}" stroke-dasharray="5 5"/><text x="${Rr - 6}" y="${Y(h.y) - 5}" ${M} font-size="11" fill="${h.c}" text-anchor="end">${h.t}</text>`; });
    p.series.forEach((sr) => { let d = ''; sr.x.forEach((x, i) => (d += `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(sr.y[i]).toFixed(1)}`)); s += `<path d="${d}" fill="none" stroke="${sr.c}" stroke-width="${sr.w ?? 2.4}"${sr.op ? ` stroke-opacity="${sr.op}"` : ''}/>`; });
    s += `<g ${M} font-size="11" text-anchor="end" fill="#94A3B8">${p.yt.map(([v, txt]) => `<text x="${L - 7}" y="${Y(v) + 4}">${txt}</text>`).join('')}</g>`;
    s += `<text x="${L + 8}" y="${y0 - 8}" ${F} font-size="12.5" font-weight="600" fill="${p.lc ?? '#FFFFFF'}">${p.label}</text>`;
    if (p.right) s += `<text x="${Rr}" y="${y0 - 8}" ${F} font-size="12" fill="${p.right.c}" text-anchor="end">${p.right.t}</text>`;
    y0 += p.h + gap;
  });
  y0 -= gap;
  s += `<g ${M} font-size="11" fill="#94A3B8">${xt.map((v) => `<text x="${X(v)}" y="${y0 + 17}" text-anchor="middle">${xl(v)}</text>`).join('')}</g>`;
  [].concat(foot).forEach((ln, j) => { s += `<text x="${L}" y="${y0 + 42 + j * 18}" ${F} font-size="12" fill="#CBD5E1">${ln}</text>`; });
  return s + brand(W, H, { dark: true }) + '</svg>';
}

// ---------- Figure: load voltage and current for the three cases, two cycles ----------
{
  const T = 20; // ms
  const two = (a, k) => { const s = a.sim, x = [], y = []; for (let c = 0; c < 2; c++) s.th.forEach((th, j) => { x.push(((th / (2 * Math.PI)) + c) * T); y.push(s[k][j]); }); return { x, y }; };
  const panels = [];
  const vt = [[-325, '−325 V'], [0, '0'], [325, '+325 V']], it = [[0, '0'], [8, '8 A'], [16, '16 A']];
  CASES.forEach((c, j) => {
    const a = RUN[c.key], m = a.meas, v = two(a, 'v'), vo = two(a, 'vo'), io = two(a, 'i');
    const st = a.c.L === 0 ? 'stops at 180°' : m.cont ? 'continuous' : `stops at β = ${fx(m.beta, 1)}°`;
    panels.push({ h: 92, yr: [-360, 360], yt: vt, label: `${String.fromCharCode(97 + j)}) ${c.name}: load voltage`, lc: '#22D3EE', right: { c: '#CBD5E1', t: `average ${fx(m.vavg, 2)} V` }, series: [{ ...v, c: '#FBBF24', w: 1.3, op: 0.5 }, { ...vo, c: '#22D3EE', w: 2.4 }] });
    panels.push({ h: 62, yr: [0, 16], yt: it, label: `load current, ${st}`, lc: '#FBBF24', right: { c: '#CBD5E1', t: `average ${fx(m.iavg, 3)} A` }, series: [{ ...io, c: '#FBBF24', w: 2.4 }] });
  });
  save('controlled-rectifier-waveforms.svg', stack({
    title: '230 V, 50 Hz, R = 22 Ω, fired at α = 60°: three controlled rectifiers',
    xmax: 2 * T, xt: [0, 5, 10, 15, 20, 25, 30, 35, 40], xl: (q) => `${q} ms`, panels,
    foot: ['Faint yellow: the mains. With L the SCR stays on after 180°, the load voltage dips negative and the average falls.', `In the bridge, 220 mH puts φ at ${fx(RUN.frl.c.phi * R2D, 1)}°, above α, so the current never reaches zero.`],
  }));
}

// ---------- Figure: average output voltage against α ----------
{
  const W = 720, L = 84, Rr = 696, y0 = 50, h = 340, H = h + 168, X = (a) => L + (a / 180) * (Rr - L), Y = (v) => y0 + h / 2 - (v / 250) * (h / 2);
  const Vm = PS.sourceOf({ src: '230' }).Vm;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="28" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">230 V, 50 Hz: average output voltage against firing angle α</text>`;
  // Region where only a load with its own source keeps the current flowing (inversion).
  s += `<rect x="${X(90)}" y="${y0}" width="${X(180) - X(90)}" height="${h}" fill="#7F1D1D" fill-opacity="0.25"/>`;
  const xt = [0, 30, 60, 90, 120, 150, 180], yt = [-250, -200, -150, -100, -50, 0, 50, 100, 150, 200, 250];
  s += `<g stroke="#1E293B">${xt.map((v) => `<path d="M${X(v)} ${y0}V${y0 + h}"/>`).join('')}${yt.map((v) => `<path d="M${L} ${Y(v)}H${Rr}"/>`).join('')}</g>`;
  s += `<path d="M${L} ${Y(0)}H${Rr}" stroke="#475569"/>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${xt.map((v) => `<text x="${X(v)}" y="${y0 + h + 17}" text-anchor="middle">${v}°</text>`).join('')}${yt.filter((v) => v % 100 === 0 || Math.abs(v) === 250).map((v) => `<text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${v < 0 ? '−' + -v : v} V</text>`).join('')}</g>`;
  const path = (xs, ys) => xs.map((a, j) => `${j ? 'L' : 'M'}${X(a).toFixed(1)} ${Y(ys[j]).toFixed(1)}`).join('');
  const hr = PS.sweepRect({ src: '230', topo: 'half', Rr: 22, Lr: 0 }, 61), fr = PS.sweepRect({ src: '230', topo: 'full', Rr: 22, Lr: 0 }, 61), fl = PS.sweepRect({ src: '230', topo: 'full', Rr: 22, Lr: 0.22 }, 61);
  const xs = Array.from({ length: 181 }, (_, k) => k), cont = xs.map((a) => ((2 * Vm) / Math.PI) * Math.cos(a / R2D));
  s += `<path d="${path(xs, cont)}" fill="none" stroke="#F472B6" stroke-width="2.6"/>`;
  s += `<path d="${path(fl.xs, fl.vavg)}" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-dasharray="5 4"/>`;
  s += `<path d="${path(fr.xs, fr.vavg)}" fill="none" stroke="#22D3EE" stroke-width="2.6"/>`;
  s += `<path d="${path(hr.xs, hr.vavg)}" fill="none" stroke="#FBBF24" stroke-width="2.6"/>`;
  const phi = PS.analyseRect({ src: '230', topo: 'full', Rr: 22, Lr: 0.22, alpha: 0 }).c.phi * R2D;
  s += `<path d="M${X(phi)} ${y0}V${y0 + h}" stroke="#94A3B8" stroke-dasharray="3 4"/><text x="${X(phi) - 5}" y="${Y(-150)}" ${F} font-size="12" fill="#CBD5E1" text-anchor="end">φ = ${fx(phi, 1)}°</text>`;
  s += `<text x="${X(178)}" y="${Y(222)}" ${F} font-size="12" fill="#FCA5A5" text-anchor="end">Shaded: a negative average needs a source in the load</text><text x="${X(178)}" y="${Y(222) + 17}" ${F} font-size="12" fill="#FCA5A5" text-anchor="end">(inversion). A passive R-L load goes discontinuous</text><text x="${X(178)}" y="${Y(222) + 34}" ${F} font-size="12" fill="#FCA5A5" text-anchor="end">once α passes φ, so its average stays above zero.</text>`;
  s += `<text x="${(L + Rr) / 2}" y="${y0 + h + 36}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">firing angle α</text>`;
  s += `<text transform="translate(16 ${y0 + h / 2}) rotate(-90)" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">average output voltage</text>`;
  const leg = (x, y, c, dash, txt) => `<path d="M${x} ${y - 4}h26" stroke="${c}" stroke-width="${dash ? 1.8 : 2.6}"${dash ? ' stroke-dasharray="5 4"' : ''}/><text x="${x + 34}" y="${y}" ${F} font-size="12.5" fill="#E2E8F0">${txt}</text>`;
  const ly = y0 + h + 62;
  s += leg(L, ly, '#FBBF24', false, `Half wave, R load: Vm(1 + cos α)/2π, ${fx(hr.vavg[0], 1)} V at 0°`) + leg(L + 360, ly, '#22D3EE', false, 'Full bridge, R load: Vm(1 + cos α)/π');
  s += leg(L, ly + 22, '#F472B6', false, `Full bridge, continuous: 2Vm cos α/π, ${fx(2 * Vm / Math.PI, 1)} V at 0°`) + leg(L + 360, ly + 22, '#FFFFFF', true, 'Full bridge, 22 Ω + 220 mH');
  s += `<text x="${L}" y="${ly + 48}" ${F} font-size="12" fill="#94A3B8">Yellow, cyan, dashed white: simulated (ideal SCRs). Pink: closed form.</text>`;
  save('controlled-rectifier-transfer.svg', s + brand(W, H, { dark: true }) + '</svg>');
}
