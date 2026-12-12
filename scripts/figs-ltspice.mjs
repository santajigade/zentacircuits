// Figures for the LTspice article (12 Dec 2026): schematic, workflow, step response and a stepped R family.
// Waveforms come from the RLC lab engine (src/sim/rlc.js); closed form values are printed for the article.
// Run: node scripts/figs-ltspice.mjs
import { writeFileSync } from 'node:fs';
import { params, timeResponse } from '../src/sim/rlc.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const INK = '#0F172A', RED = '#BE123C', GREY = '#475569';
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };

const svg = (w, h, body) => { const H = h + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const W_ = (d, c = INK, w = 2.5) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
const t = (x, y, s, { c = INK, a = 'start', sz = 14, w = 400, f = F } = {}) => `<text x="${x}" y="${y}" ${f} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="${INK}"/>`;
const gnd = (x, y) => W_(`M${x} ${y - 12}V${y}M${x - 16} ${y}H${x + 16}M${x - 10} ${y + 6}H${x + 10}M${x - 4} ${y + 12}H${x + 4}`);

function chart({ title, xr, yr, xt, yt, xl, yl, series = [], marks = [], bands = [], xlab, ylab, h = 300, leg = [], extra = '' }) {
  const W = 720, L = 78, R = 696, y0 = 48, H = h + 116;
  const X = (v) => L + ((v - xr[0]) / (xr[1] - xr[0])) * (R - L);
  const Y = (v) => y0 + h - ((v - yr[0]) / (yr[1] - yr[0])) * h;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><defs><clipPath id="plot"><rect x="${L}" y="${y0 - 2}" width="${R - L}" height="${h + 4}"/></clipPath></defs><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="28" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  bands.forEach((b) => { s += `<rect x="${L}" y="${Y(b.y1)}" width="${R - L}" height="${Y(b.y0) - Y(b.y1)}" fill="${b.c}" opacity="${b.o ?? 0.14}"/>`; });
  s += `<g stroke="#1E293B">${xt.map((v) => `<path d="M${X(v)} ${y0}V${y0 + h}"/>`).join('')}${yt.map((v) => `<path d="M${L} ${Y(v)}H${R}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${xt.map((v) => `<text x="${X(v)}" y="${y0 + h + 17}" text-anchor="middle">${xl(v)}</text>`).join('')}${yt.map((v) => `<text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${yl(v)}</text>`).join('')}</g>`;
  marks.forEach((m) => {
    if (m.x !== undefined) s += `<path d="M${X(m.x)} ${y0}V${y0 + h}" stroke="${m.c ?? '#64748B'}" stroke-dasharray="4 4"/><text x="${X(m.x) + (m.left ? -5 : 5)}" y="${y0 + (m.ty ?? 14)}" ${M} font-size="11" fill="${m.c ?? '#CBD5E1'}" text-anchor="${m.left ? 'end' : 'start'}">${m.t}</text>`;
    else s += `<path d="M${L} ${Y(m.y)}H${R}" stroke="${m.c ?? '#64748B'}" stroke-dasharray="4 4"/><text x="${m.tx ? X(m.tx) : L + 6}" y="${Y(m.y) + (m.below ? 15 : -6)}" ${M} font-size="11" fill="${m.c ?? '#CBD5E1'}" text-anchor="${m.right ? 'end' : 'start'}">${m.t}</text>`;
  });
  series.forEach((sr) => { let d = ''; const st = Math.max(1, Math.floor(sr.x.length / 900)); sr.x.forEach((x, i) => (i % st && i !== sr.x.length - 1) || (d += `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(sr.y[i]).toFixed(1)}`)); s += `<path d="${d}" fill="none" stroke="${sr.c}" stroke-width="${sr.w ?? 2.4}" clip-path="url(#plot)"${sr.dash ? ' stroke-dasharray="6 5"' : ''}/>`; });
  s += typeof extra === 'function' ? extra(X, Y) : extra;
  leg.forEach((g, i) => { s += `<text x="${R - 10}" y="${y0 + 18 + i * 17}" text-anchor="end" ${F} font-size="12" fill="${g.c}">${g.t}</text>`; });
  s += `<text x="${(L + R) / 2}" y="${y0 + h + 40}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${xlab}</text>`;
  s += `<text transform="translate(16 ${y0 + h / 2}) rotate(-90)" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${ylab}</text>`;
  return s + brand(W, H, { dark: true }) + '</svg>';
}

// ---------- the example circuit ----------
const base = { circ: 'rlc', src: 'step', out: 'vC', V: 10, fsrc: 1000, R: 47, L: 10e-3, C: 1e-6 };
const closed = (p) => {
  const c = params(p), a = c.alpha, wd = 2 * Math.PI * c.fd, V = p.V;
  const v = (tt) => V * (1 - Math.exp(-a * tt) * (Math.cos(wd * tt) + (a / wd) * Math.sin(wd * tt)));
  const cross = (lvl) => { let hi = 0; while (v(hi) < lvl) hi += 1e-7; let lo = hi - 1e-7; for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; v(m) < lvl ? (lo = m) : (hi = m); } return (lo + hi) / 2; };
  let ts = 0; for (let tt = 0; tt < 6 / a; tt += 1e-7) if (Math.abs(v(tt) - V) > 0.02 * V) ts = tt;
  return { ...c, wd, Td: 1 / c.fd, tp: Math.PI / wd, vp: v(Math.PI / wd), os: 100 * Math.exp((-a * Math.PI) / wd), tr: cross(0.9 * V) - cross(0.1 * V), ts, v };
};
const engine = (p) => {
  const { rec } = timeResponse(p), tt = rec.t, y = rec.vC, V = p.V;
  let pk = -1, ipk = 0; y.forEach((x, i) => { if (x > pk) { pk = x; ipk = i; } });
  const up = (lvl) => { const r = []; for (let i = 1; i < tt.length; i++) if (y[i - 1] < lvl && y[i] >= lvl) r.push(tt[i - 1] + ((lvl - y[i - 1]) / (y[i] - y[i - 1])) * (tt[i] - tt[i - 1])); return r; };
  let ts = 0; for (let i = 0; i < tt.length; i++) if (Math.abs(y[i] - V) > 0.02 * V) ts = tt[i];
  const u = up(V);
  return { t: tt, y, pk, tpk: tt[ipk], tr: up(0.9 * V)[0] - up(0.1 * V)[0], period: u[1] - u[0], ts, os: ((pk - V) / V) * 100 };
};
export const CL = closed(base), EN = engine(base);
console.log('closed', { f0: CL.f0, zeta: CL.zeta, Q: CL.Q, alpha: CL.alpha, wd: CL.wd, fd: CL.fd, Td: CL.Td, tp: CL.tp, vp: CL.vp, os: CL.os, tr: CL.tr, ts: CL.ts });
console.log('engine', { pk: EN.pk, tpk: EN.tpk, tr: EN.tr, period: EN.period, ts: EN.ts, os: EN.os });
console.log('rser 1 mOhm overshoot', closed({ ...base, R: 47.001 }).os);

// Figure 1: schematic, hand drawn in the site style (not an LTspice screenshot)
{
  let b = '';
  // source
  b += `<circle cx="80" cy="190" r="30" fill="#F8FAFC" stroke="${INK}" stroke-width="2.5"/>` + W_('M66 198H74V180H86V198H94', RED, 2.2) + t(80, 170, '+', { a: 'middle', sz: 13, w: 700 });
  b += t(122, 186, 'V1', { w: 600 }) + t(122, 204, '10 V step', { sz: 12, c: GREY }) + t(122, 220, 'PULSE(0 10 0 1n 1n 10m 20m)', { sz: 11, c: GREY, f: M });
  b += W_('M80 160V90H150M80 220V300H560V270');
  // R1
  b += `<rect x="150" y="80" width="70" height="20" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>` + t(185, 70, 'R1  47 Ω', { a: 'middle', sz: 13, w: 600 });
  b += W_('M220 90H290') + dot(250, 90) + t(250, 116, 'mid', { a: 'middle', sz: 12, c: RED, f: M });
  // L1 coil
  b += W_('M290 90q12 -24 24 0q12 -24 24 0q12 -24 24 0q12 -24 24 0') + t(338, 58, 'L1  10 mH', { a: 'middle', sz: 13, w: 600 }) + t(338, 116, 'Rser=0', { a: 'middle', sz: 12, c: GREY, f: M });
  b += W_('M386 90H560V232') + dot(560, 90) + t(572, 84, 'out', { sz: 13, c: RED, w: 600, f: M });
  // C1
  b += W_('M536 232H584M536 248H584', INK, 3) + W_('M560 248V270') + t(596, 238, 'C1', { w: 600, sz: 13 }) + t(596, 255, '1 µF', { sz: 12, c: GREY });
  b += t(80, 82, 'in', { a: 'middle', sz: 12, c: RED, f: M }) + dot(80, 90);
  b += dot(320, 300) + gnd(320, 312);
  // directives block
  b += `<rect x="20" y="340" width="640" height="112" rx="6" fill="#F8FAFC" stroke="#CBD5E1"/>`;
  b += t(32, 362, 'SPICE directives placed on the schematic (key: period)', { sz: 12, c: GREY });
  ['.tran 1u 3m 0 1u', '.meas TRAN vpeak MAX V(out)', '.meas TRAN trise TRIG V(out) VAL=1 RISE=1 TARG V(out) VAL=9 RISE=1', '.meas TRAN tring TRIG V(out) VAL=10 RISE=1 TARG V(out) VAL=10 RISE=2']
    .forEach((s, i) => (b += t(32, 384 + i * 19, s, { sz: 12, c: '#1D4ED8', f: M })));
  save('ltspice-rlc-schematic.svg', svg(680, 462, b));
}

// Figure 2: workflow diagram
{
  let b = '';
  const box = (x, y, w, h, head, lines, fill = '#F8FAFC', stroke = '#CBD5E1') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>` + t(x + 12, y + 24, head, { sz: 14, w: 700 }) + lines.map((l, i) => t(x + 12, y + 46 + i * 18, l, { sz: 12, c: GREY })).join('');
  const arr = (x1, y1, x2, y2) => W_(`M${x1} ${y1}L${x2} ${y2}`, RED, 2.2) + `<circle cx="${x2}" cy="${y2}" r="4" fill="${RED}"/>`;
  b += box(20, 20, 200, 110, '1. Draw', ['R, C, L, D: parts', 'G: ground, W: wire', 'P: any component', 'N: label a net']);
  b += arr(222, 75, 258, 75);
  b += box(260, 20, 200, 110, '2. Add directives', ['period key: SPICE text', '.tran, .ac or .op', '.meas to log numbers', '.step to sweep a part']);
  b += arr(462, 75, 498, 75);
  b += box(500, 20, 200, 110, '3. Run and probe', ['click a wire: voltage', 'click a part: current', 'drag node to node:', 'voltage difference']);
  b += arr(600, 132, 600, 168);
  b += box(500, 170, 200, 110, '4. Read the log', ['.meas results land in', 'the text log after the', 'run, one line per', 'measurement'], '#FFF1F2', '#FDA4AF');
  b += arr(498, 225, 462, 225);
  b += box(260, 170, 200, 110, '5. Check by hand', ['f0, ζ, overshoot', 'from the formulas', 'or the RLC lab', 'within a few %?']);
  b += arr(258, 225, 222, 225);
  b += box(20, 170, 200, 110, '6. Then lay out', ['swap in vendor', 'models (.lib)', 'add parasitics', 'build and measure'], '#ECFDF5', '#6EE7B7');
  b += t(360, 316, 'If step 5 disagrees, fix the schematic or the directive before you trust any other number.', { a: 'middle', sz: 12, c: GREY });
  save('ltspice-workflow.svg', svg(720, 326, b));
}

// Figure 3: step response of the example from the lab engine
{
  const tt = EN.t.map((x) => x * 1e3), V = 10;
  save('ltspice-step-response.svg', chart({
    title: 'Series RLC step: 10 V, R = 47 Ω, L = 10 mH, C = 1 µF (lab engine)',
    xr: [0, 2.0], yr: [0, 16], xt: [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2.0], yt: [0, 2, 4, 6, 8, 10, 12, 14, 16], xl: (v) => `${v} ms`, yl: (v) => `${v} V`,
    bands: [{ y0: 9.8, y1: 10.2, c: '#34D399', o: 0.22 }],
    series: [{ x: tt, y: EN.y, c: '#22D3EE' }],
    marks: [
      { y: 1, t: '1 V (10 %)', c: '#94A3B8', tx: 1.2 }, { y: 9, t: '9 V (90 %)', c: '#94A3B8', below: true, tx: 1.2 },
      { x: EN.tpk * 1e3, t: `peak ${EN.pk.toFixed(2)} V at ${(EN.tpk * 1e6).toFixed(0)} µs`, c: '#FBBF24', ty: 14 },
      { x: EN.ts * 1e3, t: `inside ±2 % after ${(EN.ts * 1e3).toFixed(3)} ms`, c: '#34D399', ty: 64, left: true },
    ],
    leg: [{ t: 'V(out) across C1', c: '#22D3EE' }],
    xlab: 'time after the step', ylab: 'V(out)',
  }));
}

// Figure 4: what .step param R list 22 47 100 shows, computed with the same engine
{
  const cols = { 22: '#F472B6', 47: '#22D3EE', 100: '#FBBF24' };
  const series = [], leg = [];
  for (const R of [22, 47, 100]) {
    const p = { ...base, R }, e = engine(p), c = closed(p);
    const keep = e.t.map((x, i) => i).filter((i) => e.t[i] <= 2.5e-3);
    series.push({ x: keep.map((i) => e.t[i] * 1e3), y: keep.map((i) => e.y[i]), c: cols[R] });
    leg.push({ t: `R = ${R} Ω: ζ = ${c.zeta.toFixed(3)}, peak ${e.pk.toFixed(2)} V`, c: cols[R] });
  }
  // extend the 100 Ω trace (its window ends at 1 ms) with the settled closed form
  const c100 = closed({ ...base, R: 100 }), last = series[2];
  for (let x = 1.01; x <= 2.5; x += 0.01) { last.x.push(x); last.y.push(c100.v(x * 1e-3)); }
  save('ltspice-step-family.svg', chart({
    title: 'Three runs, as .step param Rval list 22 47 100 would give (lab engine)',
    xr: [0, 2.5], yr: [0, 18], xt: [0, 0.5, 1, 1.5, 2, 2.5], yt: [0, 3, 6, 9, 12, 15, 18], xl: (v) => `${v} ms`, yl: (v) => `${v} V`,
    series, leg, xlab: 'time after the 10 V step, L = 10 mH, C = 1 µF', ylab: 'V(out)',
  }));
}
