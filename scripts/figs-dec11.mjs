// Figures for 11 Dec 2026: automatic street light, CMOS inverter and how to test a capacitor.
// Charts come from the lab engines (src/sim/cmos.js, src/sim/rlc.js) or from datasheet models stated in each block.
// Run: node scripts/figs-dec11.mjs
import { writeFileSync } from 'node:fs';
import * as CM from '../src/sim/cmos.js';
import { timeResponse } from '../src/sim/rlc.js';
import { fmtSI } from '../src/sim/format.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const fmt = (v, u) => fmtSI(v, u).replace(/(\.\d*?)0+ /, '$1 ').replace(/\. /, ' ').replace(/^-/, '−');
const INK = '#0F172A', RED = '#BE123C', GREY = '#475569', BLUE = '#2563EB';
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };

// ---------- helpers ----------
const svg = (w, h, body) => { const H = h + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const W_ = (d, c = INK, w = 2.5) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linejoin="round"/>`;
const t = (x, y, s, { c = INK, a = 'start', sz = 14, w = 400, f = F } = {}) => `<text x="${x}" y="${y}" ${f} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="${INK}"/>`;
const resV = (x, y, h = 60) => `<rect x="${x - 10}" y="${y - h / 2}" width="20" height="${h}" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>`;
const resH = (x, y, w = 60) => `<rect x="${x - w / 2}" y="${y - 10}" width="${w}" height="20" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>`;
const gnd = (x, y) => W_(`M${x} ${y - 12}V${y}M${x - 16} ${y}H${x + 16}M${x - 10} ${y + 6}H${x + 10}M${x - 4} ${y + 12}H${x + 4}`);
const arrowIn = (x, y, dx, dy, c = '#D97706') => `<g stroke="${c}" stroke-width="2" fill="${c}"><path d="M${x} ${y}l${dx} ${dy}"/><path d="M${x + dx} ${y + dy}l${-dx * 0.35 - dy * 0.2} ${-dy * 0.35 + dx * 0.2}l${dy * 0.4} ${-dx * 0.4}z"/></g>`;

function chart({ title, xr, yr, logx = false, logy = false, xt, yt, xl, yl, series = [], marks = [], bands = [], xlab, ylab, h = 300, leg = [], extra = '' }) {
  const W = 720, L = 78, R = 696, y0 = 48, H = h + 116;
  const fx = (v) => (logx ? Math.log10(v) : v), fy = (v) => (logy ? Math.log10(v) : v);
  const X = (v) => L + ((fx(v) - fx(xr[0])) / (fx(xr[1]) - fx(xr[0]))) * (R - L);
  const Y = (v) => y0 + h - ((fy(v) - fy(yr[0])) / (fy(yr[1]) - fy(yr[0]))) * h;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><defs><clipPath id="plot"><rect x="${L}" y="${y0 - 2}" width="${R - L}" height="${h + 4}"/></clipPath></defs><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="28" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  bands.forEach((b) => { s += `<rect x="${X(b.x0)}" y="${y0}" width="${X(b.x1) - X(b.x0)}" height="${h}" fill="${b.c}" opacity="${b.o ?? 0.14}"/>` + (b.t ? `<text x="${(X(b.x0) + X(b.x1)) / 2}" y="${y0 + h - 10}" text-anchor="middle" ${F} font-size="11" fill="${b.tc ?? '#CBD5E1'}">${b.t}</text>` : ''); });
  s += `<g stroke="#1E293B">${xt.map((v) => `<path d="M${X(v)} ${y0}V${y0 + h}"/>`).join('')}${yt.map((v) => `<path d="M${L} ${Y(v)}H${R}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${xt.map((v) => `<text x="${X(v)}" y="${y0 + h + 17}" text-anchor="middle">${xl(v)}</text>`).join('')}${yt.map((v) => `<text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${yl(v)}</text>`).join('')}</g>`;
  marks.forEach((m) => {
    if (m.x !== undefined) s += `<path d="M${X(m.x)} ${y0}V${y0 + h}" stroke="${m.c ?? '#64748B'}" stroke-dasharray="4 4"/><text x="${X(m.x) + (m.left ? -5 : 5)}" y="${y0 + (m.ty ?? 14)}" ${M} font-size="11" fill="${m.c ?? '#CBD5E1'}" text-anchor="${m.left ? 'end' : 'start'}">${m.t}</text>`;
    else s += `<path d="M${L} ${Y(m.y)}H${R}" stroke="${m.c ?? '#64748B'}" stroke-dasharray="4 4"/><text x="${m.tx ? X(m.tx) : L + 6}" y="${Y(m.y) + (m.below ? 15 : -6)}" ${M} font-size="11" fill="${m.c ?? '#CBD5E1'}" text-anchor="${m.right ? 'end' : 'start'}">${m.t}</text>`;
  });
  series.forEach((sr) => { let d = ''; sr.x.forEach((x, i) => (d += `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(sr.y[i]).toFixed(1)}`)); s += `<path d="${d}" fill="none" stroke="${sr.c}" stroke-width="${sr.w ?? 2.4}" clip-path="url(#plot)"${sr.dash ? ' stroke-dasharray="6 5"' : ''}/>`; });
  (typeof extra === 'function' ? [extra(X, Y)] : [extra]).forEach((e) => (s += e));
  leg.forEach((g, i) => { s += `<text x="${g.x ?? R - 10}" y="${(g.y ?? y0 + 18) + (g.y ? 0 : i * 17)}" text-anchor="${g.a ?? 'end'}" ${F} font-size="12" fill="${g.c}">${g.t}</text>`; });
  s += `<text x="${(L + R) / 2}" y="${y0 + h + 40}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${xlab}</text>`;
  s += `<text transform="translate(16 ${y0 + h / 2}) rotate(-90)" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${ylab}</text>`;
  return s + brand(W, H, { dark: true }) + '</svg>';
}
const lin = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
const logs = (a, b, n) => Array.from({ length: n }, (_, i) => a * (b / a) ** (i / (n - 1)));

// ===================== Automatic street light =====================
// Design numbers. LDR: Advanced Photonix PDV-P8001, 3 kΩ to 11 kΩ at 10 lux, gamma 0.6 (R falls 0.6 decades per decade
// of light). Comparator: LM358 on 12 V, output high = V+ − 1.4 V (typical at 1 mA, TI LM358B), low = 0.1 V (typical at
// 50 µA). Hysteresis network Ra = Rb = 100 kΩ, Rh = 1 MΩ. Relay driver BC547 with a 6.8 kΩ base resistor.
export const SL = (() => {
  const Vcc = 12, Voh = Vcc - 1.4, Vol = 0.1, Ra = 100e3, Rb = 100e3, Rh = 1e6, g = 0.6;
  const vplus = (vo) => (Vcc / Ra + vo / Rh) / (1 / Ra + 1 / Rb + 1 / Rh);
  const VL = vplus(Vol), VH = vplus(Voh);
  const R10 = { lo: 3e3, nom: Math.sqrt(3e3 * 11e3), hi: 11e3 };
  const Rldr = (E, r10) => r10 * (E / 10) ** -g;
  const lux = (R, r10) => 10 * (R / r10) ** (-1 / g);
  const target = 20, Ron = Rldr(target, R10.nom), Rset = Ron / (Vcc / VL - 1);
  const Rpick = 3.3e3; // nearest E12 value, set exactly with the 1 kΩ + 10 kΩ pot
  const on = (r10, Rs = Rpick) => lux(Rs * (Vcc / VL - 1), r10), off = (r10, Rs = Rpick) => lux(Rs * (Vcc / VH - 1), r10);
  const RB = 6.8e3, IB = (Voh - 0.7) / RB, Icoil = 30e-3;
  return { Vcc, Voh, Vol, Ra, Rb, Rh, g, VL, VH, R10, Rldr, lux, target, Ron, Rset, Rpick, on, off, RB, IB, Icoil };
})();
{
  const s = SL;
  // Figure 1: circuit (local +12 V label on Ra so no wire crosses another)
  let b = '';
  b += W_('M40 50H760') + t(40, 40, '+12 V', { c: RED, w: 600 }) + W_('M40 380H620') + gnd(330, 392) + dot(330, 380) + dot(90, 380) + dot(200, 380);
  // LDR divider
  b += W_('M90 50V70M90 130V220M90 280V380') + resV(90, 100) + `<circle cx="90" cy="100" r="22" fill="none" stroke="${INK}" stroke-width="2"/>` + arrowIn(126, 70, -16, 14) + arrowIn(134, 86, -16, 14) + dot(90, 50);
  b += t(62, 96, 'LDR', { a: 'end', w: 600 }) + t(64, 114, 'PDV-P8001', { a: 'end', sz: 12, c: GREY });
  b += resV(90, 250) + t(106, 236, 'Rset', { w: 600, sz: 13 }) + t(106, 253, '1 kΩ fixed', { sz: 12, c: GREY }) + t(106, 269, '+ 10 kΩ pot', { sz: 12, c: GREY });
  b += dot(90, 150) + W_('M90 150H280') + t(140, 142, 'Vx', { c: RED, w: 600 });
  // hysteresis network: Ra from a local +12 V to V+, Rb from V+ to ground, Rh from the output to V+
  b += W_('M188 186H212M200 186V196M200 256V270M200 270H280M200 270V330M200 370V380') + t(200, 180, '+12 V', { a: 'middle', sz: 12, c: RED, w: 600 });
  b += resV(200, 226) + t(216, 222, 'Ra', { w: 600, sz: 13 }) + t(216, 239, '100 kΩ', { sz: 12, c: GREY }) + dot(200, 270);
  b += resV(200, 350, 40) + t(216, 346, 'Rb', { w: 600, sz: 13 }) + t(216, 362, '100 kΩ', { sz: 12, c: GREY }) + dot(200, 320);
  // comparator
  b += `<path d="M280 120V300L380 210Z" fill="#EFF6FF" stroke="${INK}" stroke-width="2.5"/>` + t(290, 156, '−', { sz: 18, w: 700 }) + t(290, 276, '+', { sz: 18, w: 700 }) + t(318, 215, 'LM358', { sz: 11, c: GREY });
  b += W_('M380 210H460M430 210V320H358M302 320H200') + resH(330, 320, 56) + t(330, 346, 'Rh 1 MΩ', { a: 'middle', sz: 12 }) + dot(430, 210);
  // base resistor and transistor
  b += W_('M520 210H550') + resH(490, 210) + t(490, 194, 'RB 6.8 kΩ', { a: 'middle', sz: 12 });
  b += W_('M550 185V235', INK, 3.5) + W_('M550 197L590 175V140M550 223L590 245V380') + `<path d="M590 245l-13 -2l6 -9z" fill="${INK}"/>` + t(600, 232, 'BC547', { sz: 12, w: 600 }) + dot(590, 380);
  // relay coil with flyback diode
  b += W_('M590 140V122M590 62V50') + `<rect x="576" y="62" width="28" height="60" rx="3" fill="#F8FAFC" stroke="${INK}" stroke-width="2.5"/>` + t(590, 98, 'K1', { a: 'middle', sz: 12, w: 600 });
  b += W_('M590 130H646V112M646 72V58H590') + `<path d="M636 112h20l-10 -16z" fill="#fff" stroke="${INK}" stroke-width="2"/>` + W_('M636 96H656') + dot(590, 130) + dot(590, 58);
  b += t(664, 86, '1N4007', { sz: 12 }) + t(664, 102, 'flyback', { sz: 12, c: GREY });
  // contacts and lamp
  b += `<rect x="652" y="160" width="116" height="150" rx="8" fill="#FFFBEB" stroke="#D97706" stroke-dasharray="5 4"/>` + t(710, 182, 'relay contact', { a: 'middle', sz: 12, c: '#92400E' }) + t(710, 200, 'switches the', { a: 'middle', sz: 12, c: '#92400E' }) + t(710, 218, 'lamp circuit', { a: 'middle', sz: 12, c: '#92400E' });
  b += `<circle cx="710" cy="264" r="18" fill="#FEF3C7" stroke="${INK}" stroke-width="2"/>` + W_('M697 251L723 277M723 251L697 277', INK, 2);
  b += t(390, 440, 'Dark: LDR resistance rises, Vx falls below the + input, the LM358 output goes high and the relay pulls in.', { a: 'middle', sz: 12, c: GREY });
  save('automatic-street-light-circuit.svg', svg(780, 452, b));

  // Figure 2: LDR resistance against light for the datasheet limits and the geometric mean part
  const E = logs(1, 100, 200);
  const curve = (r10) => E.map((e) => s.Rldr(e, r10));
  save('automatic-street-light-ldr-curve.svg', chart({
    title: 'PDV-P8001 LDR resistance against light, gamma 0.6 from the datasheet',
    xr: [1, 100], yr: [1e3, 1e5], logx: true, logy: true, xt: [1, 2, 5, 10, 20, 50, 100], yt: [1e3, 2e3, 5e3, 1e4, 2e4, 5e4, 1e5], xl: (v) => `${v}`, yl: (v) => fmt(v, 'Ω'),
    series: [{ x: E, y: curve(s.R10.hi), c: '#F472B6' }, { x: E, y: curve(s.R10.nom), c: '#22D3EE' }, { x: E, y: curve(s.R10.lo), c: '#FBBF24' }],
    marks: [{ x: 10, t: 'datasheet test point, 10 lux', ty: 14, c: '#94A3B8', left: true }],
    leg: [{ t: `highest part: ${fmt(s.R10.hi, 'Ω')} at 10 lux`, c: '#F472B6' }, { t: `middle part: ${fmt(s.R10.nom, 'Ω')} at 10 lux`, c: '#22D3EE' }, { t: `lowest part: ${fmt(s.R10.lo, 'Ω')} at 10 lux`, c: '#FBBF24' }],
    xlab: 'illuminance in lux (log scale); below 10 lux the slope is extrapolated', ylab: 'LDR resistance (log scale)',
  }));

  // Figure 3: Vx against light for the middle part with Rset = 3.3 kΩ, and the two thresholds
  const E2 = logs(2, 100, 220), vx = E2.map((e) => (s.Vcc * s.Rpick) / (s.Rpick + s.Rldr(e, s.R10.nom)));
  const on = s.on(s.R10.nom), off = s.off(s.R10.nom);
  save('automatic-street-light-thresholds.svg', chart({
    title: `Vx against light with Rset = 3.3 kΩ: lamp on below ${on.toFixed(1)} lux, off above ${off.toFixed(1)} lux`,
    xr: [2, 100], yr: [0, 12], logx: true, xt: [2, 5, 10, 20, 50, 100], yt: [0, 2, 4, 6, 8, 10, 12], xl: (v) => `${v}`, yl: (v) => `${v} V`,
    bands: [{ x0: on, x1: off, c: '#34D399', o: 0.16, t: 'dead band' }],
    series: [{ x: E2, y: vx, c: '#22D3EE' }],
    marks: [{ y: s.VH, t: `VH = ${s.VH.toFixed(2)} V (lamp on, turn off above this)`, c: '#F472B6', tx: 2.1 }, { y: s.VL, t: `VL = ${s.VL.toFixed(2)} V (lamp off, turn on below this)`, c: '#FBBF24', below: true, tx: 2.1 }, { x: on, t: `${on.toFixed(1)} lux`, ty: 34, c: '#FBBF24', left: true }, { x: off, t: `${off.toFixed(1)} lux`, ty: 34, c: '#F472B6' }],
    xlab: 'illuminance on the LDR in lux (log scale), middle part with 5.745 kΩ at 10 lux', ylab: 'Vx at the − input',
  }));
}

// ===================== CMOS inverter =====================
{
  // Figure 1: circuit
  let b = '';
  const fet = (x, y, p, lab) => W_(`M${x} ${y - 30}V${y - 15}H${x - 20}V${y + 15}H${x}V${y + 30}`) + W_(`M${x - 27} ${y - 17}V${y + 17}`, INK, 3)
    + (p ? `<circle cx="${x - 33}" cy="${y}" r="6" fill="#fff" stroke="${INK}" stroke-width="2.5"/>` + W_(`M${x - 39} ${y}H${x - 80}`) : W_(`M${x - 27} ${y}H${x - 80}`)) + t(x + 14, y + 5, lab, { sz: 13, c: GREY });
  b += W_('M200 40H360') + t(280, 30, 'VDD', { a: 'middle', c: RED, w: 600 }) + W_('M280 40V80') + fet(280, 110, true, 'PMOS, width Wp') + W_('M280 140V200') + fet(280, 230, false, 'NMOS, width Wn') + W_('M280 260V292') + gnd(280, 304);
  b += W_('M80 170H200M200 110V230') + dot(200, 170) + t(70, 175, 'Vin', { a: 'end', w: 600 }) + dot(280, 170) + W_('M280 170H420') + t(430, 175, 'Vout', { c: RED, w: 600 }) + W_('M420 170V200') + `<path d="M404 200H436M404 210H436" stroke="${INK}" stroke-width="2.5"/>` + W_('M420 210V240') + gnd(420, 252) + t(446, 212, 'CL, the next gate and wiring', { sz: 12, c: GREY });
  b += t(520, 96, 'Vin low: PMOS on, NMOS off', { a: 'middle', sz: 12, c: GREY }) + t(520, 114, 'CL charges to VDD', { a: 'middle', sz: 12, c: GREY });
  b += t(520, 286, 'Vin high: NMOS on, PMOS off', { a: 'middle', sz: 12, c: GREY }) + t(520, 304, 'CL discharges to 0 V', { a: 'middle', sz: 12, c: GREY });
  b += t(330, 336, 'Both gates share Vin and both drains meet at Vout. Current flows from VDD to ground only while both are partly on.', { a: 'middle', sz: 12, c: GREY });
  save('cmos-inverter-circuit.svg', svg(660, 346, b));

  // Figure 2: transfer curve with the five regions, Wp/Wn = 2 at 5 V
  const st = { vdd: 5, vtn: 0.7, vtp: 0.7, wr: 2 }, sm = CM.simulate(st), th = CM.theory(st);
  const xs = Array.from(sm.vin), ys = Array.from(sm.vo);
  const reg = [[0, 0.7, 'A'], [0.7, th.vm - 0.06, 'B'], [th.vm - 0.06, th.vm + 0.06, 'C'], [th.vm + 0.06, 4.3, 'D'], [4.3, 5, 'E']];
  const cols = ['#64748B', '#22D3EE', '#F472B6', '#FBBF24', '#64748B'];
  save('cmos-inverter-transfer-regions.svg', chart({
    title: 'CMOS inverter transfer curve, VDD = 5 V, VTn = |VTp| = 0.7 V, Wp/Wn = 2 (lab engine)',
    xr: [0, 5], yr: [0, 5], xt: [0, 1, 2, 3, 4, 5], yt: [0, 1, 2, 3, 4, 5], xl: (v) => `${v} V`, yl: (v) => `${v} V`,
    bands: reg.map(([a, c, l], i) => ({ x0: a, x1: c, c: cols[i], o: 0.12, t: l })),
    series: [{ x: [0, 5], y: [0, 5], c: '#334155', w: 1.2, dash: true }, { x: xs, y: ys, c: '#E2E8F0', w: 2.6 }],
    marks: [{ x: th.vil, t: `VIL ${th.vil.toFixed(2)} V`, ty: 60, c: '#34D399', left: true }, { x: th.vm, t: `VM ${th.vm.toFixed(2)} V`, ty: 14, c: '#F472B6' }, { x: th.vih, t: `VIH ${th.vih.toFixed(2)} V`, ty: 200, c: '#34D399' }],
    leg: [{ t: 'A: NMOS off, PMOS linear', c: '#CBD5E1', x: 470, y: 112, a: 'start' }, { t: 'B: NMOS saturated, PMOS linear', c: '#22D3EE', x: 470, y: 130, a: 'start' }, { t: 'C: both saturated', c: '#F472B6', x: 470, y: 148, a: 'start' }, { t: 'D: NMOS linear, PMOS saturated', c: '#FBBF24', x: 470, y: 166, a: 'start' }, { t: 'E: NMOS linear, PMOS off', c: '#CBD5E1', x: 470, y: 184, a: 'start' }],
    xlab: 'input voltage Vin', ylab: 'output voltage Vout',
  }));

  // Figure 3: through current for Wp/Wn = 1, 2 and 4
  const runs = [1, 2, 4].map((w) => ({ w, s: CM.simulate({ ...st, wr: w }) }));
  save('cmos-inverter-through-current.svg', chart({
    title: 'Current from VDD to ground as Vin sweeps, VDD = 5 V (lab engine)',
    xr: [0, 5], yr: [0, 300e-6], xt: [0, 1, 2, 3, 4, 5], yt: [0, 50e-6, 100e-6, 150e-6, 200e-6, 250e-6, 300e-6], xl: (v) => `${v} V`, yl: (v) => fmt(v, 'A'),
    series: runs.map((r, i) => ({ x: Array.from(r.s.vin), y: Array.from(r.s.id), c: ['#FBBF24', '#22D3EE', '#F472B6'][i] })),
    leg: runs.map((r, i) => ({ t: `Wp/Wn = ${r.w}: peak ${fmt(r.s.ipk, 'A')} at ${r.s.ipkAt.toFixed(2)} V`, c: ['#FBBF24', '#22D3EE', '#F472B6'][i], x: 92, y: 66 + i * 17, a: 'start' })),
    marks: [{ x: 0.7, t: 'VTn', ty: 160, c: '#94A3B8' }, { x: 4.3, t: 'VDD − |VTp|', ty: 160, c: '#94A3B8', left: true }],
    xlab: 'input voltage Vin', ylab: 'drain current',
  }));

  // Figure 4: VM against Wp/Wn at three supplies
  const sz = [1.8, 3.3, 5].map((v) => ({ v, r: CM.sizing({ vdd: v, vtn: 0.5, vtp: 0.5 }) }));
  save('cmos-inverter-vm-sizing.svg', chart({
    title: 'Switching threshold VM against Wp/Wn, VTn = |VTp| = 0.5 V, µn = 2 µp',
    xr: [0.25, 16], yr: [0, 3.5], logx: true, xt: [0.25, 0.5, 1, 2, 4, 8, 16], yt: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], xl: (v) => `${v}`, yl: (v) => `${v} V`,
    series: sz.map((z, i) => ({ x: Array.from(z.r.ws), y: Array.from(z.r.vm), c: ['#FBBF24', '#22D3EE', '#F472B6'][i] })),
    marks: [{ x: 2, t: 'Wp/Wn = 2 puts VM at VDD/2', ty: 14, c: '#34D399' }],
    leg: sz.map((z, i) => ({ t: `VDD = ${z.v} V: VM from ${CM.theory({ vdd: z.v, vtn: 0.5, vtp: 0.5, wr: 0.25 }).vm.toFixed(2)} to ${CM.theory({ vdd: z.v, vtn: 0.5, vtp: 0.5, wr: 16 }).vm.toFixed(2)} V`, c: ['#FBBF24', '#22D3EE', '#F472B6'][i], x: 92, y: 80 + i * 17, a: 'start' })),
    xlab: 'PMOS to NMOS width ratio Wp/Wn (log scale)', ylab: 'switching threshold VM',
  }));
}

// ===================== How to test a capacitor =====================
{
  // Figure 1: time constant test setup
  let b = '';
  b += `<circle cx="80" cy="160" r="26" fill="#fff" stroke="${INK}" stroke-width="2.5"/>` + t(80, 154, '+', { a: 'middle', sz: 16, w: 700 }) + t(80, 176, '−', { a: 'middle', sz: 16, w: 700 }) + t(48, 165, '5 V', { a: 'end', c: RED, w: 600 });
  b += W_('M80 134V70H150M196 70H260M320 70H420V128M420 192V250H80V186') + `<circle cx="150" cy="70" r="4" fill="${INK}"/><circle cx="196" cy="70" r="4" fill="${INK}"/>` + W_('M150 70L190 52') + t(173, 44, 'S1', { a: 'middle', sz: 13, w: 600 });
  b += resH(290, 70) + t(290, 102, 'R 10 kΩ, 1 %', { a: 'middle', sz: 13 });
  b += `<path d="M396 128H444M396 140H444" stroke="${INK}" stroke-width="3"/>` + W_('M420 140V192') + t(456, 132, 'C under test', { sz: 13, w: 600 }) + t(456, 150, 'marked 100 µF', { sz: 12, c: GREY });
  b += dot(420, 70) + dot(420, 250) + W_('M420 70H640M420 250H640') + `<rect x="592" y="120" width="96" height="80" rx="10" fill="#F1F5F9" stroke="${INK}" stroke-width="2.5"/>` + t(640, 152, 'DC volts', { a: 'middle', sz: 13, w: 600 }) + t(640, 172, 'or scope', { a: 'middle', sz: 12, c: GREY }) + W_('M640 70V120M640 200V250') + t(404, 122, '+', { a: 'end', sz: 15, w: 700 });
  b += t(360, 294, 'Close S1 and time how long VC takes to reach 63.2 % of 5 V, which is 3.16 V. That time is τ = R × C.', { a: 'middle', sz: 12, c: GREY });
  save('how-to-test-a-capacitor-time-constant-setup.svg', svg(720, 304, b));

  // Figure 2: charging curve from the RLC lab engine (series RC, step input)
  const p = { circ: 'rc', src: 'step', V: 5, R: 10e3, C: 100e-6, L: 1e-3, fsrc: 1, out: 'vC' };
  const r = timeResponse(p).rec;
  const tt = Array.from(r.t), vc = Array.from(r.vC);
  const tau = 10e3 * 100e-6, hit = (frac) => -tau * Math.log(1 - frac);
  const gC = 110e-6, gC2 = 80e-6, vcAt = (c) => tt.map((x) => 5 * (1 - Math.exp(-x / (10e3 * c))));
  save('how-to-test-a-capacitor-charging-curve.svg', chart({
    title: 'Charging through 10 kΩ from 5 V: the 63.2 % point gives τ, and τ gives C',
    xr: [0, 5], yr: [0, 5.5], xt: [0, 1, 2, 3, 4, 5], yt: [0, 1, 2, 3, 4, 5], xl: (v) => `${v} s`, yl: (v) => `${v} V`,
    series: [{ x: tt, y: vcAt(gC2), c: '#FBBF24', w: 1.8, dash: true }, { x: tt, y: vc.length ? vc : vcAt(100e-6), c: '#22D3EE' }, { x: tt, y: vcAt(gC), c: '#F472B6', w: 1.8, dash: true }],
    marks: [{ y: 5 * (1 - Math.exp(-1)), t: '63.2 % of 5 V = 3.16 V', c: '#94A3B8', tx: 3.0 }, { x: 0.8, t: '0.80 s', ty: 300, c: '#FBBF24', left: true }, { x: 1.0, t: '1.00 s', ty: 282, c: '#22D3EE' }, { x: 1.1, t: '1.10 s', ty: 300, c: '#F472B6' }],
    leg: [{ t: '80 µF (lost 20 %): τ = 0.80 s', c: '#FBBF24', y: 250 }, { t: '100 µF (on value): τ = 1.00 s', c: '#22D3EE', y: 267 }, { t: '110 µF (+10 %): τ = 1.10 s', c: '#F472B6', y: 284 }],
    xlab: 'time after S1 closes', ylab: 'capacitor voltage VC',
  }));
  if (!vc.length) console.log('note: rlc engine field name not found, used the exact formula');
  else { const i = tt.findIndex((x) => x >= tau); console.log('engine VC at tau', vc[i], 'exact', 5 * (1 - Math.exp(-tt[i] / tau))); }

  // Figure 3: discharging a 470 µF bulk capacitor from 400 V through three resistors
  const C = 470e-6, V0 = 400, safe = 50;
  const rs = [20e3, 40e3, 200e3], T = lin(0, 300, 600);
  save('how-to-test-a-capacitor-discharge-time.svg', chart({
    title: '470 µF charged to 400 V: time to fall to 50 V through three bleed resistors',
    xr: [0, 300], yr: [0, 400], xt: [0, 50, 100, 150, 200, 250, 300], yt: [0, 100, 200, 300, 400], xl: (v) => `${v} s`, yl: (v) => `${v} V`,
    series: rs.map((R, i) => ({ x: T, y: T.map((x) => V0 * Math.exp(-x / (R * C))), c: ['#FBBF24', '#22D3EE', '#F472B6'][i] })),
    marks: [{ y: safe, t: '50 V', c: '#34D399', tx: 280 }],
    leg: rs.map((R, i) => ({ t: `${fmt(R, 'Ω')}: τ = ${(R * C).toFixed(1)} s, 50 V after ${(R * C * Math.log(V0 / safe)).toFixed(1)} s, peak ${(V0 * V0 / R).toFixed(1)} W`, c: ['#FBBF24', '#22D3EE', '#F472B6'][i] })),
    xlab: 'time after the resistor is connected', ylab: 'capacitor voltage',
  }));

  // Figure 4: typical ESR ranges (Wikipedia ESR article table)
  const rows = [['22 µF standard', 7, 30], ['100 µF standard', 2, 7], ['470 µF standard', 0.13, 1.5], ['22 µF low ESR', 1, 5], ['100 µF low ESR', 0.3, 1.6]];
  const W = 720, L = 190, R = 690, y0 = 58, rowH = 46, H = y0 + rows.length * rowH + 84;
  const X = (v) => L + (Math.log10(v / 0.1) / Math.log10(100 / 0.1)) * (R - L);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/><text x="${W / 2}" y="28" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">Typical ESR ranges of aluminium electrolytic capacitors</text>`;
  s += `<g stroke="#1E293B">${[0.1, 0.3, 1, 3, 10, 30, 100].map((v) => `<path d="M${X(v)} ${y0 - 8}V${y0 + rows.length * rowH}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${[0.1, 0.3, 1, 3, 10, 30, 100].map((v) => `<text x="${X(v)}" y="${y0 + rows.length * rowH + 18}" text-anchor="middle">${v} Ω</text>`).join('')}</g>`;
  rows.forEach(([n, a, c], i) => { const y = y0 + i * rowH + 12; s += `<text x="${L - 12}" y="${y + 15}" text-anchor="end" ${F} font-size="13" fill="#E2E8F0">${n}</text><rect x="${X(a)}" y="${y}" width="${X(c) - X(a)}" height="22" rx="4" fill="${i < 3 ? '#22D3EE' : '#F472B6'}" opacity="0.85"/><text x="${X(c) + 8}" y="${y + 15}" ${M} font-size="11" fill="#CBD5E1">${a} to ${c} Ω</text>`; });
  s += `<text x="${(L + R) / 2}" y="${y0 + rows.length * rowH + 42}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">ESR in ohms (log scale). Blue: standard parts. Pink: low ESR parts.</text>` + brand(W, H, { dark: true }) + '</svg>';
  save('how-to-test-a-capacitor-esr-ranges.svg', s);
}
