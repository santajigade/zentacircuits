// Figures for the flyback converter article. Waveforms come from the DC-DC lab engine (src/sim/buck.js, topo 'flyback').
// The lab has no leakage inductance or MOSFET capacitance, so the leakage spike (Figure 1) and the DCM ringing (Figure 3)
// are drawn as dashed overlays from simple closed form models stated next to them. Run: node scripts/figs-flyback.mjs
import { writeFileSync } from 'node:fs';
import { steadyState, DEFAULTS } from '../src/sim/buck.js';
import { fmtSI } from '../src/sim/format.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const fmt = (v, u) => fmtSI(v, u).replace(/(\.\d*?)0+ /, '$1 ').replace(/\. /, ' ').replace(/^-/, '−');
const INK = '#0F172A', RED = '#BE123C', GREY = '#475569';
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };
const t = (x, y, s, { c = INK, a = 'start', sz = 14, w = 400 } = {}) => `<text x="${x}" y="${y}" ${F} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;

// Worked example operating point: 48 V in, Np:Ns = 4:1, 12 V out after the 0.45 V diode, 6 Ω load, Lm 220 µH, 100 kHz.
const base = { ...DEFAULTS, topo: 'flyback', vin: 48, n: 0.25, L: 220e-6, C: 100e-6, R: 6, fs: 100e3 };
export const OP = { ...base, d: (12 + base.vf) / (12 + base.vf + base.n * 48) };
const Llk = 0.02 * OP.L, Coss = 100e-12, Vclamp = 80; // assumed: leakage 2 % of Lm, 100 pF at the drain, clamp capacitor at 80 V

// ---------- dark scope style chart with stacked panels ----------
// panels: [{ h, yr: [min, max], ticks: [labels at min and max], series: [{ x, y, c, name, dash }], marks: [{ y, t }], notes: [{ x, y, t, c }] }]
function scope({ title, T, panels, xlab, xticks }) {
  const W = 720, L = 70, R = 700, gap = 34;
  let y = 46; const H = 46 + panels.reduce((s, p) => s + p.h + gap, 0) + 30;
  const X = (x) => L + (x / T) * (R - L);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/><text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  panels.forEach((p, k) => {
    const [mn, mx] = p.yr, Y = (v) => y + p.h - ((v - mn) / (mx - mn)) * p.h;
    s += `<defs><clipPath id="c${k}"><rect x="${L}" y="${y - 2}" width="${R - L}" height="${p.h + 4}"/></clipPath></defs>`;
    s += `<g stroke="#1E293B">${xticks.map((x) => `<path d="M${X(x)} ${y}V${y + p.h}"/>`).join('')}${Array.from({ length: 5 }, (_, g) => `<path d="M${L} ${y + (g * p.h) / 4}H${R}"/>`).join('')}</g>`;
    (p.marks || []).forEach((m) => { s += `<path d="M${L} ${Y(m.y)}H${R}" stroke="#64748B" stroke-dasharray="4 4"/><text x="${m.x ?? R - 6}" y="${Y(m.y) + (m.below ? 14 : -6)}" ${M} font-size="11" fill="#CBD5E1" text-anchor="${m.a ?? 'end'}">${m.t}</text>`; });
    p.series.forEach((sr) => { let d = ''; sr.x.forEach((x, i) => (d += `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(sr.y[i]).toFixed(1)}`)); s += `<path d="${d}" fill="none" stroke="${sr.c}" stroke-width="${sr.w ?? 2.2}" clip-path="url(#c${k})"${sr.dash ? ' stroke-dasharray="5 4"' : ''}/>`; });
    s += `<g ${F} font-size="12">${p.series.filter((sr) => sr.name).map((sr, i) => `<text x="${p.legLeft ? L + 8 : R - 8}" y="${y + 16 + i * 16}" text-anchor="${p.legLeft ? 'start' : 'end'}" fill="${sr.c}">${sr.name}</text>`).join('')}</g>`;
    (p.notes || []).forEach((n) => { s += `<text x="${X(n.x)}" y="${Y(n.y)}" ${F} font-size="12" fill="${n.c ?? '#E2E8F0'}" text-anchor="${n.a ?? 'middle'}">${n.t}</text>`; });
    s += `<g ${M} font-size="11" fill="#94A3B8"><text x="6" y="${y + 10}">${p.ticks[1]}</text><text x="6" y="${y + p.h}">${p.ticks[0]}</text></g>`;
    y += p.h + gap;
  });
  s += `<g ${M} font-size="11" fill="#94A3B8">${xticks.map((x) => `<text x="${X(x)}" y="${y - gap + 16}" text-anchor="middle">${x === 0 ? '0' : fmt(x, 's')}</text>`).join('')}</g>`;
  s += `<text x="${W / 2}" y="${H - 12}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${xlab}</text>${brand(W, H, { dark: true })}</svg>`;
  return s;
}

// ===== Figure 1: drain waveform in CCM, the measurement the article opens with =====
const ss = steadyState(OP), r = ss.rec, T = 2 / OP.fs, t0 = r.t[0] - (r.t[1] - r.t[0]);
const tt = r.t.map((x) => x - t0);
const vo = ss.voAvg, vor = (vo + OP.vf) / OP.n, plateau = OP.vin + vor;
// Leakage spike model: at turn-off the drain jumps to Vin + Vclamp and stays there while the clamp drains the leakage current,
// dt = Llk × Ipk / (Vclamp − Vor), then Llk rings with Coss around the plateau (Q about 5).
const ipk = ss.iLpk, dtc = Llk * ipk / (Vclamp - vor), wl = 1 / Math.sqrt(Llk * Coss), tauL = 2 * 5 / wl;
const spike = (tau) => (tau < 0 ? NaN : tau <= dtc ? OP.vin + Vclamp : plateau + (Vclamp - vor) * Math.cos(wl * (tau - dtc)) * Math.exp(-(tau - dtc) / tauL));
const ton = OP.d / OP.fs, sx = [], sy = [];
for (const k of [0, 1]) { const a = k / OP.fs + ton; sx.push(a); sy.push(plateau); for (let i = 0; i <= 300; i++) { const tau = i * 1.2e-6 / 300; sx.push(a + tau); sy.push(spike(tau)); } sx.push(NaN); sy.push(NaN); }
const segs = []; { let cx = [], cy = []; sx.forEach((x, i) => { if (!Number.isFinite(x)) { segs.push([cx, cy]); cx = []; cy = []; } else { cx.push(x); cy.push(sy[i]); } }); }
save('flyback-converter-drain-waveform.svg', scope({
  title: `Flyback drain and winding currents, CCM (Vin 48 V, Np:Ns 4:1, D ${OP.d.toFixed(3)}, 12 V at 2 A)`, T, xticks: [0, 2.5e-6, 5e-6, 7.5e-6, 10e-6, 12.5e-6, 15e-6, 17.5e-6, 20e-6], xlab: 'time, two switching periods at 100 kHz',
  panels: [
    { h: 210, yr: [0, 180], ticks: ['0 V', '180 V'], legLeft: false,
      series: [{ x: tt, y: r.vsw, c: '#A78BFA', name: 'V drain (lab engine)' }, ...segs.map(([x, y], i) => ({ x, y, c: '#F87171', dash: true, w: 1.8, name: i ? '' : 'leakage spike with clamp (model)' }))],
      marks: [{ y: plateau, t: `Vin + Vor = ${fmt(plateau, 'V')}`, x: 470 , a: 'middle', below: true }, { y: OP.vin, t: `Vin = ${fmt(OP.vin, 'V')}`, x: 76, a: 'start', below: true }, { y: OP.vin + Vclamp, t: `clamp ${fmt(OP.vin + Vclamp, 'V')}`, x: 76, a: 'start' }],
      notes: [{ x: ton / 2, y: 14, t: 'switch on: ~0 V' }, { x: 1 / OP.fs + ton / 2, y: 14, t: 'switch on' }] },
    { h: 150, yr: [0, 8], ticks: ['0 A', '8 A'], legLeft: true,
      series: [{ x: tt, y: r.iL, c: '#22D3EE', name: 'i primary (magnetizing), peak ' + fmt(ipk, 'A') }, { x: tt, y: r.iD, c: '#FBBF24', name: 'i secondary (diode), peak ' + fmt(ipk / OP.n, 'A') }] },
  ],
}));

// ===== Figure 2: circuit with the RCD clamp =====
{
  const W = 700, h = 330, Hh = h + 26, wire = (d) => `<path d="${d}" stroke="${INK}" stroke-width="2.5" fill="none"/>`;
  const coilL = (x, y0) => `<path d="M${x} ${y0}${'q-18 10 0 20'.repeat(4)}" stroke="${INK}" stroke-width="2.5" fill="none"/>`;
  const coilR = (x, y0) => `<path d="M${x} ${y0}${'q18 10 0 20'.repeat(4)}" stroke="${INK}" stroke-width="2.5" fill="none"/>`;
  const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="4.5" fill="${INK}"/>`;
  const jn = (x, y) => `<circle cx="${x}" cy="${y}" r="3.5" fill="${INK}"/>`;
  const res = (x, y, wv = 20, hv = 50) => `<rect x="${x - wv / 2}" y="${y - hv / 2}" width="${wv}" height="${hv}" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>`;
  const capH = (x, y) => `<path d="M${x - 16} ${y - 5}H${x + 16}M${x - 16} ${y + 5}H${x + 16}" stroke="${INK}" stroke-width="2.5"/>`;
  // diode pointing right (anode left) at y, or up (anode bottom)
  const diodeR = (x, y) => `<path d="M${x - 12} ${y - 12}v24l22-12z" fill="${INK}"/><path d="M${x + 10} ${y - 13}v26" stroke="${INK}" stroke-width="2.5"/>`;
  const diodeU = (x, y) => `<path d="M${x - 12} ${y + 10}h24l-12-20z" fill="${INK}"/><path d="M${x - 13} ${y - 10}h26" stroke="${INK}" stroke-width="2.5"/>`;
  const gnd = (x, y) => `<path d="M${x - 14} ${y}H${x + 14}M${x - 9} ${y + 6}H${x + 9}M${x - 4} ${y + 12}H${x + 4}" stroke="${INK}" stroke-width="2"/>`;
  const bat = (x, y) => `<path d="M${x - 16} ${y - 6}H${x + 16}M${x - 9} ${y + 6}H${x + 9}" stroke="${INK}" stroke-width="2.5"/>`;
  // MOSFET (n channel) drain at top (x, yd), source at bottom (x, ys), gate from left
  const fet = (x, yc) => `<path d="M${x} ${yc - 30}V${yc - 14}H${x - 16}M${x - 16} ${yc + 14}H${x}V${yc + 30}M${x - 16} ${yc - 20}V${yc + 20}M${x - 24} ${yc - 14}V${yc + 14}M${x - 44} ${yc}H${x - 24}" stroke="${INK}" stroke-width="2.5" fill="none"/><path d="M${x - 14} ${yc + 14}l10 -5v10z" fill="${INK}"/>`;
  const xP = 300, xS = 360, yT = 80; // primary coil x, secondary coil x, coil top
  let b = '';
  // input source, Vin rail and primary return (primary side ground)
  b += wire(`M80 60H${xP}V${yT}M80 60V164M80 176V290H${xP}M80 290V296`) + bat(80, 170) + gnd(80, 296);
  // primary winding, drain node, MOSFET
  b += coilL(xP, yT) + wire(`M${xP} ${yT + 80}V200M${xP} 260V290`) + fet(xP, 230) + jn(xP, 180);
  b += t(xP - 8, 198, 'drain', { a: 'end', sz: 12, c: RED });
  // RCD clamp: drain, D1 up to the clamp node, then R and C in parallel back to the Vin rail
  b += wire(`M${xP} 180H180V150M180 130V110M130 110H225M130 110V105M130 65V60M225 110V90M225 80V60`) + diodeU(180, 140) + res(130, 85, 18, 40) + capH(225, 85) + jn(180, 110) + jn(130, 60) + jn(225, 60);
  b += t(114, 90, 'R', { a: 'end', sz: 14 }) + t(246, 90, 'C', { sz: 14 }) + t(164, 146, 'D1', { a: 'end', sz: 14 });
  b += `<rect x="96" y="44" width="166" height="114" rx="8" fill="none" stroke="${RED}" stroke-dasharray="5 4"/>` + t(179, 34, 'RCD clamp', { a: 'middle', sz: 13, c: RED, w: 600 });
  // core, dots: primary dot at the top, secondary dot at the bottom, so D2 blocks while Q1 is on
  b += wire(`M${(xP + xS) / 2 - 5} ${yT - 6}V${yT + 86}M${(xP + xS) / 2 + 5} ${yT - 6}V${yT + 86}`) + dot(xP - 16, yT - 2) + dot(xS + 16, yT + 82);
  b += t((xP + xS) / 2, 22, 'coupled inductor', { a: 'middle', sz: 12, c: RED }) + t((xP + xS) / 2, 38, '(Lm stores the energy)', { a: 'middle', sz: 11, c: GREY });
  // secondary, output diode, capacitor and load (isolated return)
  b += coilR(xS, yT) + wire(`M${xS} ${yT}V60H440M462 60H630M600 60V150M600 200V290H${xS}V${yT + 80}M530 60V145M530 155V290`) + diodeR(452, 60) + capH(530, 150) + res(600, 175, 22, 50) + jn(530, 60) + jn(600, 60) + jn(530, 290);
  b += t(452, 40, 'D2', { a: 'middle', sz: 14 }) + t(552, 154, 'Cout', { sz: 14 }) + t(620, 180, 'Load', { sz: 14 }) + t(636, 65, '+Vout', { sz: 14, c: RED });
  b += t(xP - 24, yT + 44, 'Np', { a: 'end', sz: 14 }) + t(xS + 24, yT + 44, 'Ns', { sz: 14 });
  b += t(48, 166, 'Vin', { a: 'end', sz: 14 }) + t(48, 184, '48 V', { a: 'end', sz: 13, c: RED }) + t(xP - 50, 236, 'Q1', { a: 'end', sz: 14 }) + t(xP - 50, 252, 'gate', { a: 'end', sz: 11, c: GREY });
  b += `<path d="M${(xP + xS) / 2} 200V322" stroke="${GREY}" stroke-dasharray="3 4"/>` + t((xP + xS) / 2 + 8, 318, 'isolation barrier', { sz: 11, c: GREY });
  save('flyback-converter-circuit.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Hh}" width="${W * 2}" height="${Hh * 2}"><rect width="${W}" height="${Hh}" fill="#FFFFFF"/>${b}${brand(W, Hh)}</svg>`);
}

// ===== Figure 3: DCM at light load, with the Lm and Coss ring after the secondary current stops =====
{
  const P = { ...base, d: 0.235, R: 50 }, s3 = steadyState(P), r3 = s3.rec, T3 = 2 / P.fs, a0 = r3.t[0] - (r3.t[1] - r3.t[0]);
  const x3 = r3.t.map((x) => x - a0);
  // Find where the secondary current stops in each period (first idle sample after turn-off).
  const vor3 = (s3.voAvg + P.vf) / P.n, w = 1 / Math.sqrt(P.L * Coss), Q = 10, tau = 2 * Q / w;
  const ringX = [], ringY = [];
  for (const k of [0, 1]) {
    const i0 = r3.t.findIndex((x, i) => x - a0 > k / P.fs + P.d / P.fs + 0.1e-6 && r3.iD[i] <= 0);
    const te = x3[i0 - 1], tend = (k + 1) / P.fs;
    const rx = [], ry = [];
    for (let i = 0; i <= 600; i++) { const tt2 = te + (tend - te) * i / 600; rx.push(tt2); ry.push(P.vin + vor3 * Math.cos(w * (tt2 - te)) * Math.exp(-(tt2 - te) / tau)); }
    ringX.push(rx); ringY.push(ry);
  }
  const valley = P.vin - vor3 * Math.exp(-Math.PI / w / tau);
  save('flyback-converter-dcm-ringing.svg', scope({
    title: `Light load DCM (R ${fmt(P.R, 'Ω')}, D ${P.d}): the drain rings once the secondary current stops`, T: T3, xticks: [0, 2.5e-6, 5e-6, 7.5e-6, 10e-6, 12.5e-6, 15e-6, 17.5e-6, 20e-6], xlab: 'time, two switching periods at 100 kHz',
    panels: [
      { h: 210, yr: [0, 150], ticks: ['0 V', '150 V'],
        series: [{ x: x3, y: r3.vsw, c: '#A78BFA', name: 'V drain (lab engine, no capacitance)' }, ...ringX.map((x, i) => ({ x, y: ringY[i], c: '#F87171', dash: true, w: 1.8, name: i ? '' : 'ringing of Lm with 100 pF (model)' }))],
        marks: [{ y: P.vin, t: `Vin ${fmt(P.vin, 'V')}`, x: 76, a: 'start', below: true }, { y: P.vin + vor3, t: `Vin + Vor = ${fmt(P.vin + vor3, 'V')}`, x: 76, a: 'start' }],
        notes: [] },
      { h: 120, yr: [0, 3], ticks: ['0 A', '3 A'], legLeft: false,
        series: [{ x: x3, y: r3.iL, c: '#22D3EE', name: 'i primary' }, { x: x3, y: r3.iD, c: '#FBBF24', name: 'i secondary, drops to zero' }] },
    ],
  }));
  console.log('DCM', { vo: s3.voAvg, vor3, ringHz: w / 2 / Math.PI, valley });
}

// ===== Figure 4: turns ratio trade off for a 36 V to 72 V input and 12 V out =====
{
  const Vo = 12 + base.vf, ratios = [], dmax = [], vds = [];
  for (let a = 2; a <= 10.0001; a += 0.05) { const n = 1 / a; ratios.push(a); dmax.push(Vo / (Vo + n * 36)); vds.push(72 + Vo / n); }
  const W = 720, L = 70, R = 650, y0 = 50, h = 280, H = y0 + h + 76;
  const X = (a) => L + ((a - 2) / 8) * (R - L), Yv = (v) => y0 + h - (v / 200) * h, Yd = (d) => y0 + h - d * h;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/><text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">Choosing Np:Ns for 36 V to 72 V in, 12 V out (ideal, before the leakage spike)</text>`;
  s += `<g stroke="#1E293B">${[2, 3, 4, 5, 6, 7, 8, 9, 10].map((a) => `<path d="M${X(a)} ${y0}V${y0 + h}"/>`).join('')}${[0, 1, 2, 3, 4].map((g) => `<path d="M${L} ${y0 + g * h / 4}H${R}"/>`).join('')}</g>`;
  const path = (ys, Y) => ratios.map((a, i) => `${i ? 'L' : 'M'}${X(a).toFixed(1)} ${Y(ys[i]).toFixed(1)}`).join('');
  s += `<path d="${path(vds, Yv)}" fill="none" stroke="#A78BFA" stroke-width="2.4"/><path d="${path(dmax, Yd)}" fill="none" stroke="#22D3EE" stroke-width="2.4"/>`;
  // operating choice 4:1
  const a4 = 4, d4 = Vo / (Vo + 36 / a4), v4 = 72 + Vo * a4;
  s += `<path d="M${X(a4)} ${y0}V${y0 + h}" stroke="#64748B" stroke-dasharray="4 4"/><circle cx="${X(a4)}" cy="${Yv(v4)}" r="4.5" fill="#A78BFA"/><circle cx="${X(a4)}" cy="${Yd(d4)}" r="4.5" fill="#22D3EE"/>`;
  s += `<text x="${X(a4) - 8}" y="${Yv(v4) - 10}" text-anchor="end" ${M} font-size="11" fill="#E2E8F0">${fmt(v4, 'V')}</text><text x="${X(a4) + 8}" y="${Yd(d4) + 16}" ${M} font-size="11" fill="#E2E8F0">D = ${d4.toFixed(3)}</text><text x="${X(a4) + 6}" y="${y0 + 14}" ${F} font-size="12" fill="#CBD5E1">4:1 (worked example)</text>`;
  s += `<g ${F} font-size="12"><text x="${R - 8}" y="${y0 + h - 40}" text-anchor="end" fill="#A78BFA">drain plateau at 72 V in (left axis)</text><text x="${R - 8}" y="${y0 + h - 22}" text-anchor="end" fill="#22D3EE">duty cycle at 36 V in (right axis)</text></g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${[0, 50, 100, 150, 200].map((v) => `<text x="${L - 6}" y="${Yv(v) + 4}" text-anchor="end">${v} V</text>`).join('')}${[0, 0.25, 0.5, 0.75, 1].map((d) => `<text x="${R + 6}" y="${Yd(d) + 4}">${d}</text>`).join('')}${[2, 3, 4, 5, 6, 7, 8, 9, 10].map((a) => `<text x="${X(a)}" y="${y0 + h + 16}" text-anchor="middle">${a}:1</text>`).join('')}</g>`;
  s += `<text x="${(L + R) / 2}" y="${H - 34}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">turns ratio Np:Ns</text>${brand(W, H, { dark: true })}</svg>`;
  save('flyback-converter-turns-ratio.svg', s);
  console.log('ratio', { d4, v4, d3: Vo / (Vo + 12), v3: 72 + 3 * Vo, d5: Vo / (Vo + 36 / 5), v5: 72 + 5 * Vo });
}
console.log('OP', { d: OP.d, vo, vor, plateau, ipk, isec: ipk / OP.n, dtc, ringL: wl / 2 / Math.PI, clampPeak: OP.vin + Vclamp });
