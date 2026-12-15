// Figures and numbers for the transistor amplifier article. Run: node scripts/figs-transistor-amplifier.mjs
// Every waveform, load line and distortion figure comes from the common emitter mode of src/sim/transistor.js
// (ceDC, ceHybridPi, ceAmp) at the lab defaults: VCC 12 V, R1 47 kΩ, R2 10 kΩ, RC 2.2 kΩ, RE 470 Ω, RL 10 kΩ, βF 150.
import { writeFileSync } from 'node:fs';
import * as T from '../src/sim/transistor.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const INK = '#0F172A', RED = '#BE123C', GREY = '#475569';
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };
const fx = (v, d = 3) => v.toFixed(d);
const P = (o = {}) => ({ ...T.DEFAULTS, mode: 'ce', ...o });
const par = (a, b) => (a * b) / (a + b);

// ---------- numbers used in the article ----------
const A0 = T.ceAmp(P()), d = A0.dc, h = A0.hp;
console.log('DC: VTH', fx(d.vth, 4), 'RTH', fx(d.rth, 1), 'VB', fx(d.vb, 4), 'VE', fx(d.ve, 4), 'VC', fx(d.vc, 4), 'VBE', fx(d.vbe, 4), 'VCE', fx(d.vce, 4));
console.log('DC: IC', fx(d.ic * 1e3, 4), 'mA, IB', fx(d.ib * 1e6, 3), 'µA, IE', fx(d.ie * 1e3, 4), 'mA, beta', fx(d.ic / d.ib, 2), 'IB·RTH', fx(d.ib * d.rth, 4), 'V, beta·RE', 150 * 470);
console.log('quick IC = (VTH − 0.7)/RE', fx(((d.vth - 0.7) / 470) * 1e3, 4), 'mA');
console.log('AC: re', fx(d.re_, 3), 'gm', fx(h.gm * 1e3, 2), 'mS, rpi', fx(h.rpi, 1), 'ro', fx(h.ro, 0), 'RC||RL', fx(h.RLp, 1));
console.log('gain: hybrid-pi', fx(h.av, 2), 'textbook −(RC||RL)/re', fx(h.avSimple, 2), '−RC/re', fx(-2200 / d.re_, 2), 'measured 10 mV', fx(A0.gain, 2), 'THD', fx(A0.thd * 100, 3), '%');
console.log('clip: cutoff', fx(A0.cut, 3), 'sat', fx(A0.satOut, 3), 'swing', fx(A0.swing, 3), 'out max/min at 10 mV', fx(Math.max(...A0.vout), 3), fx(Math.min(...A0.vout), 3));
const U0 = T.ceAmp(P({ byp: false }));
console.log('unbypassed: hybrid-pi', fx(U0.hp.av, 4), 'textbook', fx(U0.hp.avSimple, 4), 'measured', fx(U0.gain, 4), 'THD', fx(U0.thd * 100, 4), '%, swing', fx(U0.swing, 3));
const beta = d.ic / d.ib;
console.log('input resistance: bypassed rpi||RTH', fx(par(h.rpi, d.rth), 1), ' unbypassed (rpi + (β+1)RE)||RTH', fx(par(h.rpi + (beta + 1) * 470, d.rth), 1), ' base alone', fx(h.rpi + (beta + 1) * 470, 0));
console.log('\nTable: gain and THD against input');
for (const vin of [1e-4, 1e-3, 5e-3, 10e-3, 20e-3, 50e-3, 0.1, 1]) {
  const b = T.ceAmp(P({ vin })), u = T.ceAmp(P({ vin, byp: false }));
  const cl = (a) => (a.flags.sat && a.flags.cut ? 'both' : a.flags.sat ? 'sat' : a.flags.cut ? 'cut' : 'none');
  console.log(`${vin * 1e3} mV | byp ${fx(b.gain, 1)} ${fx(b.thd * 100, 3)} % ${cl(b)} | unbyp ${fx(u.gain, 3)} ${fx(u.thd * 100, 4)} % ${cl(u)} vpp ${fx(Math.max(...u.vout) - Math.min(...u.vout), 3)}`);
}
console.log('\nTable: beta');
for (const bf of [50, 100, 150, 300, 500]) {
  const b = T.ceAmp(P({ bf })), u = T.ceAmp(P({ bf, byp: false }));
  console.log(`β ${bf}: IC ${fx(b.dc.ic * 1e3, 3)} mA VCE ${fx(b.dc.vce, 3)} V | byp ${fx(b.hp.av, 1)} | unbyp ${fx(u.hp.av, 3)}`);
}
const S = T.ceAmp(P({ r1: 2.2e3 }));
console.log('\nR1 2.2k: VB', fx(S.dc.vb, 3), 'VCE', fx(S.dc.vce, 3), 'IC', fx(S.dc.ic * 1e3, 3));
for (const rl of [1e3, 1e6]) { const b = T.ceAmp(P({ rl })); console.log('RL', rl, 'gain', fx(b.hp.av, 1), 'cutoff clip', fx(b.cut, 3)); }

// ---------- helpers ----------
const svg = (w, hh, body) => { const H = hh + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const W_ = (dd, c = INK, w = 2.5) => `<path d="${dd}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linejoin="round"/>`;
const t = (x, y, s, { c = INK, a = 'start', sz = 13, w = 400 } = {}) => `<text x="${x}" y="${y}" ${F} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="${INK}"/>`;
const resV = (x, y0, y1) => W_(`M${x} ${y0}V${y0 + 10}M${x} ${y1 - 10}V${y1}`) + `<rect x="${x - 10}" y="${y0 + 10}" width="20" height="${y1 - y0 - 20}" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>`;
const capH = (x, y) => W_(`M${x - 6} ${y - 14}V${y + 14}M${x + 6} ${y - 14}V${y + 14}`, INK, 3); // plates for a horizontal wire
const capV = (x, y) => W_(`M${x - 14} ${y - 6}H${x + 14}M${x - 14} ${y + 6}H${x + 14}`, INK, 3); // plates for a vertical wire
const gnd = (x, y) => W_(`M${x - 16} ${y}H${x + 16}M${x - 10} ${y + 6}H${x + 10}M${x - 4} ${y + 12}H${x + 4}`);

function chart({ title, xr, yr, xt, yt, xl, yl, series = [], marks = [], xlab, ylab, h = 300, leg = [], X: Xf, Y: Yf, dots = [], L = 84 }) {
  const W = 720, Rr = 696, y0 = 48, H = h + 116;
  const X = Xf ? (v) => L + Xf(v) * (Rr - L) : (v) => L + ((v - xr[0]) / (xr[1] - xr[0])) * (Rr - L);
  const Y = Yf ? (v) => y0 + h - Yf(v) * h : (v) => y0 + h - ((v - yr[0]) / (yr[1] - yr[0])) * h;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><defs><clipPath id="plot"><rect x="${L}" y="${y0 - 2}" width="${Rr - L}" height="${h + 4}"/></clipPath></defs><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="28" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  s += `<g stroke="#1E293B">${xt.map((v) => `<path d="M${X(v)} ${y0}V${y0 + h}"/>`).join('')}${yt.map((v) => `<path d="M${L} ${Y(v)}H${Rr}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${xt.map((v) => `<text x="${X(v)}" y="${y0 + h + 17}" text-anchor="middle">${xl(v)}</text>`).join('')}${yt.map((v) => `<text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${yl(v)}</text>`).join('')}</g>`;
  marks.forEach((m) => {
    if (m.x !== undefined) s += `<path d="M${X(m.x)} ${y0}V${y0 + h}" stroke="${m.c ?? '#64748B'}" stroke-dasharray="4 4"/><text x="${X(m.x) + (m.left ? -5 : 5)}" y="${y0 + (m.ty ?? 14)}" ${M} font-size="11" fill="${m.c ?? '#CBD5E1'}" text-anchor="${m.left ? 'end' : 'start'}">${m.t}</text>`;
    else s += `<path d="M${L} ${Y(m.y)}H${Rr}" stroke="${m.c ?? '#64748B'}" stroke-dasharray="4 4"/><text x="${m.tx ? X(m.tx) : L + 6}" y="${Y(m.y) + (m.below ? 15 : -6)}" ${M} font-size="11" fill="${m.c ?? '#CBD5E1'}" text-anchor="${m.right ? 'end' : 'start'}">${m.t}</text>`;
  });
  series.forEach((sr) => { let p = ''; sr.x.forEach((x, i) => (p += `${i ? 'L' : 'M'}${X(x).toFixed(2)} ${Y(sr.y[i]).toFixed(2)}`)); s += `<path d="${p}" fill="none" stroke="${sr.c}" stroke-width="${sr.w ?? 2.4}" clip-path="url(#plot)"${sr.dash ? ` stroke-dasharray="${sr.dash}"` : ''}/>`; });
  dots.forEach((q) => { s += `<circle cx="${X(q.x)}" cy="${Y(q.y)}" r="6" fill="${q.c}"/><text x="${X(q.x) + 10}" y="${Y(q.y) - 8}" ${F} font-size="13" font-weight="600" fill="${q.c}">${q.t}</text>`; });
  leg.forEach((g, i) => { s += `<text x="${g.x ?? Rr - 10}" y="${(g.y ?? y0 + 20) + i * 18}" text-anchor="${g.a ?? 'end'}" ${F} font-size="12" fill="${g.c}">${g.t}</text>`; });
  s += `<text x="${(L + Rr) / 2}" y="${y0 + h + 40}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${xlab}</text>`;
  s += `<text transform="translate(16 ${y0 + h / 2}) rotate(-90)" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${ylab}</text>`;
  return s + brand(W, H, { dark: true }) + '</svg>';
}

// ---------- Figure 1: the common emitter stage ----------
{
  let b = '';
  b += W_('M200 50H600') + t(600, 40, '+12 V (VCC)', { c: RED, w: 600, a: 'end' }) + dot(200, 50) + dot(330, 50);
  b += W_('M40 380H640') + gnd(340, 392);
  // divider
  b += resV(200, 50, 170) + t(186, 105, 'R1', { a: 'end', w: 600 }) + t(186, 121, '47 kΩ', { a: 'end', c: GREY });
  b += W_('M200 170V250') + resV(200, 250, 380) + t(186, 305, 'R2', { a: 'end', w: 600 }) + t(186, 321, '10 kΩ', { a: 'end', c: GREY }) + dot(200, 210) + dot(200, 380);
  // source and input capacitor
  b += `<circle cx="60" cy="295" r="22" fill="#FFFBEB" stroke="${INK}" stroke-width="2.5"/>` + W_('M48 295q6 -14 12 0t12 0', '#B45309', 2.2);
  b += W_('M60 273V210H124M136 210H200M60 317V380') + capH(130, 210) + t(130, 190, 'Cin', { a: 'middle', w: 600 });
  b += t(60, 345 - 10, '', {}) + t(92, 300, 'vin', { w: 600, c: '#B45309' }) + t(92, 316, '10 mV pk', { c: GREY, sz: 12 }) + t(92, 331, '1 kHz', { c: GREY, sz: 12 });
  // transistor
  b += W_('M200 210H290') + W_('M290 182V238', INK, 4) + W_('M290 197L330 172V160M290 223L330 248V265');
  b += `<path d="M330 248l-14 -1l7 -10z" fill="${INK}"/>` + t(346, 214, 'Q1 NPN', { w: 600 }) + t(346, 230, 'βF 150 (lab)', { c: GREY, sz: 12 });
  // collector side
  b += resV(330, 50, 160) + t(344, 100, 'RC', { w: 600 }) + t(344, 116, '2.2 kΩ', { c: GREY }) + dot(330, 160);
  b += W_('M330 160H454M466 160H560') + capH(460, 160) + t(460, 140, 'Cout', { a: 'middle', w: 600 }) + dot(560, 160);
  b += resV(560, 160, 380) + t(576, 265, 'RL', { w: 600 }) + t(576, 281, '10 kΩ', { c: GREY }) + dot(560, 380) + t(570, 152, 'vout', { w: 600, c: '#0E7490' });
  // emitter side
  b += resV(330, 265, 380) + t(316, 318, 'RE', { a: 'end', w: 600 }) + t(316, 334, '470 Ω', { a: 'end', c: GREY }) + dot(330, 265) + dot(330, 380);
  b += W_('M330 265H430V316M430 328V380') + capV(430, 322) + t(450, 318, 'CE', { w: 600 }) + t(450, 334, 'bypass', { c: GREY, sz: 12 }) + dot(430, 380);
  // DC node voltages from the engine
  b += t(214, 232, `VB ${fx(d.vb, 3)} V`, { c: RED, sz: 12, w: 600 });
  b += t(344, 182, `VC ${fx(d.vc, 3)} V`, { c: RED, sz: 12, w: 600 });
  b += t(344, 258, `VE ${fx(d.ve, 3)} V`, { c: RED, sz: 12, w: 600 });
  b += t(40, 412, 'Red: DC node voltages from the lab engine', { c: RED, sz: 11 });
  save('transistor-amplifier-circuit.svg', svg(660, 420, b));
}

// ---------- Figure 2: output waveforms at 10 mV and 50 mV ----------
{
  const per = (a, Tms = 1) => { const x = [], y = []; for (let k = 0; k <= 2 * a.N; k++) { x.push((k / a.N) * Tms); y.push(a.vout[k % a.N]); } return { x, y }; };
  const a10 = A0, a50 = T.ceAmp(P({ vin: 50e-3 }));
  const lin = per(a10); lin.y = lin.x.map((tt) => h.av * 10e-3 * Math.sin(2 * Math.PI * tt));
  save('transistor-amplifier-waveforms.svg', chart({
    title: 'Output of the bypassed stage, two periods at 1 kHz (lab engine)', xr: [0, 2], yr: [-6, 8], xt: [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2], yt: [-6, -4, -2, 0, 2, 4, 6, 8],
    xl: (v) => `${v} ms`, yl: (v) => `${String(v).replace('-', '−')} V`, xlab: 'time', ylab: 'vout (AC part at the load)',
    series: [{ ...lin, c: '#94A3B8', w: 1.6, dash: '6 5' }, { ...per(a50), c: '#FBBF24', w: 2.4 }, { ...per(a10), c: '#22D3EE', w: 3 }],
    marks: [{ y: a10.cut, t: `cutoff limit +${fx(a10.cut, 2)} V`, c: '#F87171', tx: 0.02 }, { y: a10.satOut, t: `saturation limit ${fx(a10.satOut, 2).replace('-', '−')} V`, c: '#F87171', tx: 0.02, below: true }],
    leg: [{ t: `vin 10 mV pk: +${fx(Math.max(...a10.vout), 2)} / ${fx(Math.min(...a10.vout), 2).replace('-', '−')} V, THD ${fx(a10.thd * 100, 2)} %`, c: '#22D3EE', x: 690, y: 66 },
      { t: `vin 50 mV pk: clipped, THD ${fx(a50.thd * 100, 1)} %`, c: '#FBBF24', x: 690, y: 66 }, { t: 'dashed: ideal −180.8 × 10 mV sine', c: '#94A3B8', x: 690, y: 66 }],
  }));
}

// ---------- Figure 3: DC and AC load lines with the Q point ----------
{
  const alpha = d.ic / d.ie, iDC = 12 / (2200 + 470 / alpha), vAC = d.vce + d.ic * h.RLp, iAC = d.ic + d.vce / h.RLp;
  console.log('load lines: DC Isat', fx(iDC * 1e3, 3), 'mA; AC line ends', fx(vAC, 3), 'V and', fx(iAC * 1e3, 3), 'mA');
  const a50 = T.ceAmp(P({ vin: 50e-3 }));
  const path = (a) => ({ x: a.vce.concat([a.vce[0]]), y: a.ic.concat([a.ic[0]]).map((v) => v * 1e3) });
  save('transistor-amplifier-load-lines.svg', chart({
    title: 'DC and AC load lines with the Q point (lab engine, default stage)', xr: [0, 12], yr: [0, 6], xt: [0, 2, 4, 6, 8, 10, 12], yt: [0, 1, 2, 3, 4, 5, 6],
    xl: (v) => `${v} V`, yl: (v) => `${v} mA`, xlab: 'collector-emitter voltage VCE', ylab: 'collector current IC',
    series: [{ x: [0, 12], y: [iDC * 1e3, 0], c: '#F472B6', w: 2, dash: '7 5' }, { x: [0, vAC], y: [iAC * 1e3, 0], c: '#34D399', w: 2, dash: '7 5' },
      { ...path(a50), c: '#FBBF24', w: 4 }, { ...path(A0), c: '#22D3EE', w: 5 }],
    dots: [{ x: d.vce, y: d.ic * 1e3, c: '#FFFFFF', t: `Q (${fx(d.vce, 2)} V, ${fx(d.ic * 1e3, 2)} mA)` }],
    leg: [{ t: `DC load line: slope −1/(RC + RE), ends at ${fx(iDC * 1e3, 2)} mA`, c: '#F472B6', x: 690, y: 70 }, { t: `AC load line: slope −1/(RC‖RL), ends at ${fx(vAC, 2)} V`, c: '#34D399', x: 690, y: 70 },
      { t: 'signal path at 10 mV input', c: '#22D3EE', x: 690, y: 70 }, { t: 'signal path at 50 mV input (clips)', c: '#FBBF24', x: 690, y: 70 }],
  }));
}

// ---------- Figure 4: THD against input, bypassed and unbypassed ----------
{
  const vs = []; for (let k = 0; k <= 40; k++) vs.push(1e-4 * 10 ** (k / 10));
  const thd = (byp) => vs.map((v) => Math.max(T.ceAmp(P({ vin: v, byp })).thd, 1e-9) * 100);
  const lx = (v) => (Math.log10(v) + 4) / 4, ly = (p) => (Math.log10(p) + 6) / 8; // 0.1 mV to 1 V, 0.000001 % to 100 %
  const yb = thd(true), yu = thd(false);
  console.log('fig4 byp THD at 0.1 mV', fx(yb[0], 4), '% at 1 V', fx(yb[40], 2), '%; unbyp at 0.1 mV', yu[0].toExponential(3), '% at 1 V', fx(yu[40], 3), '%');
  const pct = (p) => (p >= 1 ? `${p} %` : `${p.toFixed(Math.round(-Math.log10(p)))} %`);
  save('transistor-amplifier-thd.svg', chart({
    title: 'Distortion (THD) against input amplitude, bypassed and unbypassed RE (lab engine)', X: lx, Y: ly, L: 112,
    xt: [1e-4, 1e-3, 1e-2, 1e-1, 1], yt: [1e-6, 1e-5, 1e-4, 1e-3, 1e-2, 1e-1, 1, 10, 100],
    xl: (v) => (v < 1e-3 ? '0.1 mV' : v < 1 ? `${Math.round(v * 1e3)} mV` : '1 V'), yl: pct,
    xlab: 'input amplitude vin (peak), log scale', ylab: 'total harmonic distortion, log scale',
    series: [{ x: vs, y: yb, c: '#22D3EE', w: 3 }, { x: vs, y: yu, c: '#34D399', w: 3 }],
    marks: [{ x: 10e-3, t: 'lab default 10 mV', c: '#FBBF24', ty: 290 }],
    leg: [{ t: 'RE bypassed by CE: gain −180.8', c: '#22D3EE', x: 128, y: 70, a: 'start' }, { t: 'RE unbypassed (swamped): gain −3.73', c: '#34D399', x: 128, y: 70, a: 'start' }],
  }));
}
