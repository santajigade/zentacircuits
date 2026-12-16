// Figures and numbers for the MOSFET amplifier and power amplifier articles (16 Dec 2026).
// Run: node scripts/figs-amplifiers-1216.mjs
// Every curve and number comes from the cs and pa modes of src/sim/transistor.js at the lab defaults.
import { writeFileSync } from 'node:fs';
import * as T from '../src/sim/transistor.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const INK = '#0F172A', RED = '#BE123C', GREY = '#475569';
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };
const fx = (v, d = 3) => v.toFixed(d).replace('-', '−');
const CS = (o = {}) => ({ ...T.DEFAULTS, mode: 'cs', ...o });
const PA = (o = {}) => ({ ...T.DEFAULTS, mode: 'pa', ...o });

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


const diodeV = (x, y0, y1) => { const m = (y0 + y1) / 2; return W_(`M${x} ${y0}V${m - 10}M${x} ${m + 10}V${y1}`) + `<path d="M${x - 11} ${m - 10}H${x + 11}L${x} ${m + 8}Z" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>` + W_(`M${x - 11} ${m + 10}H${x + 11}`, INK, 3); };

// ================= MOSFET amplifier =================
const A0 = T.csAmp(CS()), d = A0.dc, s = A0.sm, U0 = T.csAmp(CS({ bys: false }));
console.log('CS: VG', fx(d.vgq, 4), 'VS', fx(d.vs, 4), 'VD', fx(d.vd, 4), 'Id', fx(d.id * 1e3, 4), 'Vov', fx(d.vov, 4), 'VDS', fx(d.vds, 4), 'gm', fx(s.gm * 1e3, 3), 'av', fx(s.av, 2), 'unbyp', fx(U0.sm.av, 3));

// Figure 1: the common source stage
{
  let b = '';
  b += W_('M200 50H600') + t(600, 40, '+12 V (VDD)', { c: RED, w: 600, a: 'end' }) + dot(200, 50) + dot(330, 50);
  b += W_('M40 380H640') + gnd(340, 392);
  b += resV(200, 50, 170) + t(186, 105, 'R1', { a: 'end', w: 600 }) + t(186, 121, '1 MΩ', { a: 'end', c: GREY });
  b += W_('M200 170V250') + resV(200, 250, 380) + t(186, 305, 'R2', { a: 'end', w: 600 }) + t(186, 321, '470 kΩ', { a: 'end', c: GREY }) + dot(200, 210) + dot(200, 380);
  b += `<circle cx="60" cy="295" r="22" fill="#FFFBEB" stroke="${INK}" stroke-width="2.5"/>` + W_('M48 295q6 -14 12 0t12 0', '#B45309', 2.2);
  b += W_('M60 273V210H124M136 210H200M60 317V380') + capH(130, 210) + t(130, 190, 'Cin', { a: 'middle', w: 600 });
  b += t(72, 246, 'vin', { w: 600, c: '#B45309' }) + t(72, 262, '10 mV pk', { c: GREY, sz: 12 });
  // MOSFET: gate plate, three channel segments, drain and source leads, body arrow pointing in
  b += W_('M200 210H286') + W_('M286 180V240', INK, 4);
  b += W_('M298 176V194M298 201V219M298 226V244', INK, 4);
  b += W_('M298 185H330V160M298 235H330V265M330 210H312') + W_('M330 210V235');
  b += `<path d="M300 210l12 -6v12z" fill="${INK}"/>` + t(346, 214, 'Q1 N-MOSFET', { w: 600 }) + t(346, 230, 'Vth 2 V, k 0.2 A/V² (lab)', { c: GREY, sz: 12 });
  b += resV(330, 50, 160) + t(344, 100, 'RD', { w: 600 }) + t(344, 116, '4.7 kΩ', { c: GREY }) + dot(330, 160);
  b += W_('M330 160H454M466 160H560') + capH(460, 160) + t(460, 140, 'Cout', { a: 'middle', w: 600 }) + dot(560, 160);
  b += resV(560, 160, 380) + t(576, 265, 'RL', { w: 600 }) + t(576, 281, '10 kΩ', { c: GREY }) + dot(560, 380) + t(570, 152, 'vout', { w: 600, c: '#0E7490' });
  b += resV(330, 265, 380) + t(316, 318, 'RS', { a: 'end', w: 600 }) + t(316, 334, '1 kΩ', { a: 'end', c: GREY }) + dot(330, 265) + dot(330, 380);
  b += W_('M330 265H430V316M430 328V380') + capV(430, 322) + t(450, 318, 'CS', { w: 600 }) + t(450, 334, 'bypass', { c: GREY, sz: 12 }) + dot(430, 380);
  b += t(214, 232, `VG ${fx(d.vgq, 3)} V`, { c: RED, sz: 12, w: 600 });
  b += t(344, 182, `VD ${fx(d.vd, 3)} V`, { c: RED, sz: 12, w: 600 });
  b += t(344, 258, `VS ${fx(d.vs, 3)} V`, { c: RED, sz: 12, w: 600 });
  b += t(40, 412, 'Red: DC node voltages from the lab engine', { c: RED, sz: 11 });
  save('mosfet-amplifier-circuit.svg', svg(660, 420, b));
}
// Figure 2: THD against input, bypassed and unbypassed (log x)
{
  const xs = [], tb = [], tu = [];
  for (let k = 0; k <= 60; k++) { const v = 1e-3 * 10 ** (3 * k / 60); xs.push(v); tb.push(T.csAmp(CS({ vin: v }), 120).thd * 100); tu.push(T.csAmp(CS({ vin: v, bys: false }), 120).thd * 100); }
  const lx = (v) => (Math.log10(v) + 3) / 3, ly = (v) => (Math.log10(Math.max(v, 1e-4)) + 4) / 6;
  const at10 = T.csAmp(CS({ vin: 10e-3 })).thd * 100, at10u = T.csAmp(CS({ vin: 10e-3, bys: false })).thd * 100;
  console.log('THD at 10 mV', fx(at10, 3), fx(at10u, 4));
  save('mosfet-amplifier-thd.svg', chart({
    title: 'Distortion against input amplitude (lab engine, default stage)', xr: [0, 1], yr: [0, 1], X: lx, Y: ly,
    xt: [1e-3, 1e-2, 1e-1, 1], yt: [1e-4, 1e-3, 1e-2, 1e-1, 1, 10, 100], xl: (v) => (v < 1 ? `${v * 1e3} mV` : '1 V'), yl: (v) => `${v < 0.01 ? v.toExponential(0).replace('e-', 'e−') : v} %`,
    xlab: 'input amplitude, peak (log scale)', ylab: 'THD (log scale)', L: 92,
    series: [{ x: xs, y: tb, c: '#22D3EE', w: 2.6 }, { x: xs, y: tu, c: '#FBBF24', w: 2.6 }],
    dots: [{ x: 10e-3, y: at10, c: '#22D3EE', t: `${fx(at10, 2)} %` }, { x: 10e-3, y: at10u, c: '#FBBF24', t: `${fx(at10u, 4)} %` }],
    leg: [{ t: 'RS bypassed, gain −77.4', c: '#22D3EE', x: 110, a: 'start', y: 70 }, { t: 'RS unbypassed, gain −3.07', c: '#FBBF24', x: 110, a: 'start', y: 70 }],
  }));
}
// Figure 3: Q point against threshold voltage for two bias designs
{
  const xs = [], idA = [], vdA = [], idB = [], vdB = [];
  for (let k = 0; k <= 100; k++) { const vth = 0.8 + (2.2 * k) / 100; xs.push(vth); const a = T.csDC(CS({ vth })), q = T.csDC(CS({ vth, g1: 470e3, g2: 470e3, rs: 4700 })); idA.push(a.id * 1e3); vdA.push(a.vds); idB.push(q.id * 1e3); vdB.push(q.vds); }
  const cross = xs.find((x, i) => vdA[i] > (T.csDC(CS({ vth: x })).vov));
  console.log('default design leaves triode at Vth', fx(cross, 3));
  save('mosfet-amplifier-vth-spread.svg', chart({
    title: 'VDS at the Q point across the 2N7000 threshold range 0.8 to 3 V', xr: [0.8, 3], yr: [0, 10], xt: [0.8, 1.2, 1.6, 2, 2.4, 2.8, 3], yt: [0, 2, 4, 6, 8, 10],
    xl: (v) => `${v} V`, yl: (v) => `${v} V`, xlab: 'threshold voltage Vth', ylab: 'drain to source voltage VDS',
    series: [{ x: xs, y: vdA, c: '#22D3EE', w: 2.6 }, { x: xs, y: vdB, c: '#34D399', w: 2.6 }],
    marks: [{ x: cross, t: `triode below ${fx(cross, 2)} V`, c: '#F87171', left: true, ty: 160 }],
    leg: [{ t: 'VG 3.84 V, RS 1 kΩ (lab default)', c: '#22D3EE', x: 110, a: 'start', y: 70 }, { t: 'VG 6 V, RS 4.7 kΩ (stiffer bias)', c: '#34D399', x: 110, a: 'start', y: 70 }],
  }));
}
// Figure 4: load lines with the signal path at 20 mV
{
  const a = T.csAmp(CS({ vin: 20e-3 })), dc = a.dc, sm = a.sm, vmax = 12, imax = 3;
  const fam = [0.6, 0.8, 1, 1.2, 1.4].map((f) => T.mosCurve(CS(), 2 + f * dc.vov, vmax, 200));
  const rac = sm.RDL, iDC = 12 / (4700 + 1000);
  console.log('load lines: DC Isat', fx(iDC * 1e3, 3), 'mA, AC slope ohms', fx(rac, 1));
  save('mosfet-amplifier-load-lines.svg', chart({
    title: 'MOSFET output curves with the DC and AC load lines (lab engine)', xr: [0, vmax], yr: [0, imax], xt: [0, 2, 4, 6, 8, 10, 12], yt: [0, 0.5, 1, 1.5, 2, 2.5, 3],
    xl: (v) => `${v} V`, yl: (v) => `${v} mA`, xlab: 'drain to source voltage VDS', ylab: 'drain current Id',
    series: [...fam.map((c) => ({ x: c.v, y: c.i.map((v) => v * 1e3), c: '#475569', w: 1.4 })),
      { x: [0, 12], y: [iDC * 1e3, 0], c: '#F472B6', w: 1.8, dash: '6 4' },
      { x: [Math.max(0, dc.vds - (imax * 1e-3 - dc.id) * rac), dc.vds + dc.id * rac], y: [Math.min(imax, (dc.id + dc.vds / rac) * 1e3), 0], c: '#34D399', w: 1.8, dash: '6 4' },
      { x: a.vds.concat([a.vds[0]]), y: a.id.concat([a.id[0]]).map((v) => v * 1e3), c: '#FBBF24', w: 4 }],
    dots: [{ x: dc.vds, y: dc.id * 1e3, c: '#FBBF24', t: 'Q' }],
    leg: [{ t: 'pink: DC load line, 1/(RD + RS)', c: '#F472B6', y: 70 }, { t: 'green: AC load line, 1/(RD‖RL)', c: '#34D399', y: 70 }, { t: 'amber: 20 mV signal path', c: '#FBBF24', y: 70 }],
  }));
}

// ================= Power amplifier =================
// Figure 5: class AB push-pull stage
{
  let b = '';
  b += W_('M120 40H620') + t(620, 30, '+12 V (+VCC)', { c: RED, w: 600, a: 'end' }) + W_('M120 400H620') + t(620, 420, '−12 V (−VCC)', { c: RED, w: 600, a: 'end' });
  // bias string: R, D1, D2, R
  b += resV(220, 40, 140) + t(206, 92, 'Rb', { a: 'end', w: 600 }) + dot(220, 40) + dot(220, 400);
  b += diodeV(220, 140, 215) + t(204, 182, 'D1', { a: 'end', w: 600 }) + diodeV(220, 225, 300) + t(204, 267, 'D2', { a: 'end', w: 600 });
  b += W_('M220 215V225') + resV(220, 300, 400) + t(206, 352, 'Rb', { a: 'end', w: 600 });
  b += dot(220, 140) + dot(220, 220) + dot(220, 300);
  // input
  b += `<circle cx="70" cy="300" r="22" fill="#FFFBEB" stroke="${INK}" stroke-width="2.5"/>` + W_('M58 300q6 -14 12 0t12 0', '#B45309', 2.2);
  b += W_('M70 278V220H134M146 220H220M70 322V352') + capH(140, 220) + gnd(70, 352) + t(102, 270, 'vin', { w: 600, c: '#B45309' });
  // NPN Q1 (base at y 140)
  b += W_('M220 140H300') + W_('M300 116V164', INK, 4) + W_('M300 130L340 106V40M300 150L340 174V220');
  b += `<path d="M340 174l-14 -1l7 -10z" fill="${INK}"/>` + t(356, 112, 'Q1 NPN', { w: 600 });
  // PNP Q2 (base at y 300)
  b += W_('M220 300H300') + W_('M300 276V324', INK, 4) + W_('M300 290L340 266V220M300 310L340 334V400');
  b += `<path d="M302 289l13 -2l-6 10z" fill="${INK}"/>` + t(356, 336, 'Q2 PNP', { w: 600 });
  b += dot(340, 220) + dot(340, 40) + dot(340, 400);
  // output and load
  b += W_('M340 220H520V250') + resV(520, 250, 340) + W_('M520 340V352') + gnd(520, 352) + t(536, 300, 'RL', { w: 600 }) + t(536, 316, '8 Ω', { c: GREY }) + t(380, 212, 'vout', { w: 600, c: '#0E7490' });
  b += t(236, 236, 'VBB across', { c: RED, w: 600, sz: 11 }) + t(236, 250, 'D1 + D2', { c: RED, w: 600, sz: 11 });
  b += t(40, 446, 'The diodes D1 and D2 set VBB, so both transistors idle at a small current IQ. The lab uses an ideal VBB.', { c: GREY, sz: 11 });
  save('power-amplifier-circuit.svg', svg(660, 456, b));
}
// Figure 6: transfer curves, class B against AB
{
  const pB = PA({ cls: 'B' }), pAB = PA({ cls: 'AB' }), tB = T.paTransfer(pB, T.paBias(pB), 2, 400), tAB = T.paTransfer(pAB, T.paBias(pAB), 2, 400);
  save('power-amplifier-transfer.svg', chart({
    title: 'Output against input near zero: class B against class AB (lab engine)', xr: [-2, 2], yr: [-2, 2], xt: [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2], yt: [-2, -1, 0, 1, 2],
    xl: (v) => `${fx(v, 1)} V`, yl: (v) => `${fx(v, 0)} V`, xlab: 'input vin', ylab: 'output vout',
    series: [{ x: [-2, 2], y: [-2, 2], c: '#94A3B8', w: 1.4, dash: '6 5' }, { x: tAB.x, y: tAB.y, c: '#34D399', w: 2.6 }, { x: tB.x, y: tB.y, c: '#F472B6', w: 2.8 }],
    leg: [{ t: 'class B: flat from about −0.67 V to +0.67 V', c: '#F472B6', x: 110, a: 'start', y: 70 }, { t: 'class AB, IQ 20 mA: no flat step', c: '#34D399', x: 110, a: 'start', y: 70 }, { t: 'dashed: vout = vin', c: '#94A3B8', x: 110, a: 'start', y: 70 }],
  }));
}
// Figure 7: class B powers and efficiency against drive
{
  const p = PA({ cls: 'B' }), sw = T.paSweep(p, T.paBias(p), 48, 128), mx = Math.max(...sw.pq), at = sw.amp[sw.pq.indexOf(mx)];
  const ideal = (2 * 144) / (Math.PI ** 2 * 8);
  console.log('class B sweep: max loss', fx(mx, 3), 'W at input', fx(at, 2), 'V; ideal', fx(ideal, 3), 'full drive eff', fx(sw.eff.at(-1) * 100, 2));
  save('power-amplifier-power-sweep.svg', chart({
    title: 'Class B, ±12 V into 8 Ω: power against input peak (lab engine)', xr: [0, 12], yr: [0, 12], xt: [0, 2, 4, 6, 8, 10, 12], yt: [0, 2, 4, 6, 8, 10, 12],
    xl: (v) => `${v} V`, yl: (v) => `${v} W`, xlab: 'input peak', ylab: 'average power',
    series: [{ x: sw.amp, y: sw.ps, c: '#94A3B8', w: 2.4 }, { x: sw.amp, y: sw.pl, c: '#34D399', w: 2.6 }, { x: sw.amp, y: sw.pq, c: '#FBBF24', w: 2.6 }],
    marks: [{ y: ideal, t: `ideal peak loss 2VCC²/(π²RL) = ${fx(ideal, 2)} W`, c: '#F87171', tx: 0.3 }],
    dots: [{ x: at, y: mx, c: '#FBBF24', t: `${fx(mx, 2)} W` }],
    leg: [{ t: 'grey: supply power PS', c: '#94A3B8', x: 110, a: 'start', y: 70 }, { t: 'green: load power PL', c: '#34D399', x: 110, a: 'start', y: 70 }, { t: 'amber: loss in both transistors', c: '#FBBF24', x: 110, a: 'start', y: 70 }],
  }));
}
// Figure 8: one period at 1.2 V drive, class B against AB
{
  const run = (cls) => { const p = PA({ cls, drv: 0.1 }), r = T.paRun(p, T.paBias(p), 1.2, 256); return { x: r.vo.concat([r.vo[0]]).map((_, k) => k / 256), y: r.vo.concat([r.vo[0]]), thd: r.thd }; };
  const B = run('B'), AB = run('AB');
  const vin = { x: B.x, y: B.x.map((u) => 1.2 * Math.sin(2 * Math.PI * u)) };
  console.log('1.2 V drive THD: B', fx(B.thd * 100, 2), 'AB', fx(AB.thd * 100, 2));
  save('power-amplifier-crossover.svg', chart({
    title: 'One period at 1.2 V peak input (lab engine)', xr: [0, 1], yr: [-1.5, 1.5], xt: [0, 0.25, 0.5, 0.75, 1], yt: [-1.5, -1, -0.5, 0, 0.5, 1, 1.5],
    xl: (v) => `${v} ms`, yl: (v) => `${fx(v, 1)} V`, xlab: 'time (1 kHz signal)', ylab: 'voltage',
    series: [{ ...vin, c: '#94A3B8', w: 1.4, dash: '6 5' }, { ...AB, c: '#34D399', w: 2.6 }, { ...B, c: '#F472B6', w: 2.8 }],
    leg: [{ t: `class B: THD ${fx(B.thd * 100, 1)} %`, c: '#F472B6', y: 66 }, { t: `class AB: THD ${fx(AB.thd * 100, 2)} %`, c: '#34D399', y: 66 }, { t: 'dashed: input', c: '#94A3B8', y: 66 }],
  }));
}
