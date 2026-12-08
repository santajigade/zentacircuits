// Figures for the buck-boost converter article. Waveforms and the gain curve come from the DC-DC lab engine
// (src/sim/buck.js, topo 'buckboost'). Run: node scripts/figs-buckboost.mjs
import { writeFileSync } from 'node:fs';
import { steadyState, theory, DEFAULTS, IDEAL } from '../src/sim/buck.js';
import { fmtSI } from '../src/sim/format.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const fmt = (v, u) => fmtSI(v, u).replace(/(\.\d*?)0+ /, '$1 ').replace(/\. /, ' ').replace(/^-/, '−');
const INK = '#0F172A', RED = '#BE123C', BLUE = '#2563EB', GREEN = '#047857', GREY = '#475569';
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };
const t = (x, y, s, { c = INK, a = 'start', sz = 14, w = 400 } = {}) => `<text x="${x}" y="${y}" ${F} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;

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


// Worked example operating point: 12 V in, −12 V at 1 A, L 100 µH, C 100 µF, 100 kHz, ideal parts.
const EX = { ...DEFAULTS, ...IDEAL, topo: 'buckboost', vin: 12, d: 0.5, L: 100e-6, C: 100e-6, R: 12, fs: 100e3 };

// ===== Figure 1: circuit with the two current loops =====
{
  const W = 660, h = 300, Hh = h + 26, wire = (d, c = INK, extra = '') => `<path d="${d}" stroke="${c}" stroke-width="2.5" fill="none"${extra}/>`;
  const jn = (x, y) => `<circle cx="${x}" cy="${y}" r="3.5" fill="${INK}"/>`;
  const gnd = (x, y) => `<path d="M${x - 14} ${y}H${x + 14}M${x - 9} ${y + 6}H${x + 9}M${x - 4} ${y + 12}H${x + 4}" stroke="${INK}" stroke-width="2"/>`;
  const bat = (x, y) => `<path d="M${x - 16} ${y - 6}H${x + 16}M${x - 9} ${y + 6}H${x + 9}" stroke="${INK}" stroke-width="2.5"/>`;
  const capH = (x, y) => `<path d="M${x - 16} ${y - 5}H${x + 16}M${x - 16} ${y + 5}H${x + 16}" stroke="${INK}" stroke-width="2.5"/>`;
  const res = (x, y) => `<rect x="${x - 11}" y="${y - 26}" width="22" height="52" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>`;
  const coilV = (x, y0) => `<path d="M${x} ${y0}${'q18 10 0 20'.repeat(4)}" stroke="${INK}" stroke-width="2.5" fill="none"/>`;
  // switch drawn as a box labelled Q1 between Vin+ and the switch node
  const sw = (x, y) => `<rect x="${x - 30}" y="${y - 16}" width="60" height="32" rx="4" fill="#F8FAFC" stroke="${INK}" stroke-width="2.5"/>` + t(x, y + 5, 'Q1', { a: 'middle', sz: 14, w: 600 });
  // diode pointing left (cathode at the switch node, anode at the output)
  const diodeL = (x, y) => `<path d="M${x + 12} ${y - 12}v24l-22-12z" fill="${INK}"/><path d="M${x - 10} ${y - 13}v26" stroke="${INK}" stroke-width="2.5"/>`;
  const yT = 70, yB = 250, xV = 70, xQ = 170, xN = 260, xD = 360, xC = 470, xR = 570;
  let b = '';
  b += wire(`M${xV} ${yT}H${xQ - 30}M${xQ + 30} ${yT}H${xD - 12}M${xD + 12} ${yT}H${xR}V${yB - 92}M${xR} ${yB - 40}V${yB}H${xV}V${yT + 106}M${xV} ${yT + 94}V${yT}`);
  b += wire(`M${xN} ${yT}V120M${xN} 200V${yB}M${xC} ${yT}V${yB / 2 + 30}M${xC} ${yB / 2 + 40}V${yB}`);
  b += bat(xV, yT + 100) + sw(xQ, yT) + coilV(xN, 120) + diodeL(xD, yT) + capH(xC, yB / 2 + 35) + res(xR, yB - 66) + gnd(xN, yB + 6);
  b += jn(xN, yT) + jn(xN, yB) + jn(xC, yT) + jn(xC, yB);
  b += t(xV - 22, yT + 96, 'Vin', { a: 'end' }) + t(xV - 22, yT + 114, '12 V', { a: 'end', sz: 13, c: RED }) + t(xV - 22, yT + 82, '+', { a: 'end', sz: 13 });
  b += t(xN + 26, 166, 'L', { sz: 14 }) + t(xN - 8, yT - 10, 'switch node', { a: 'middle', sz: 12, c: RED }) + t(xD, yT - 22, 'D', { a: 'middle' });
  b += t(xC + 24, yB / 2 + 40, 'C', { sz: 14 }) + t(xR + 20, yB - 60, 'R', { sz: 14 });
  b += t(xR + 14, yT + 4, 'Vout', { sz: 14, c: RED }) + t(xR + 14, yT + 22, 'negative', { sz: 12, c: RED }) + t(xR + 14, yB + 4, '0 V', { sz: 12, c: GREY });
  // ON loop (blue): Vin+ -> Q1 -> switch node -> L -> ground -> back to Vin-
  b += wire(`M${xV + 20} ${yT + 14}H${xN - 14}V${yB - 14}H${xV + 20}Z`, BLUE, ' stroke-dasharray="6 5"');
  b += t((xV + xN) / 2 + 10, yT + 60, 'Q1 on:', { a: 'middle', sz: 12, c: BLUE, w: 600 }) + t((xV + xN) / 2 + 10, yT + 76, 'Vin charges L', { a: 'middle', sz: 12, c: BLUE });
  // OFF loop (green): L top -> ... current flows up out of L? L current flows down (node to ground); in off state it continues: ground -> C/R -> D -> node -> L -> ground
  b += wire(`M${xN + 14} ${yT + 14}H${xC - 12}M${xC + 12} ${yT + 14}H${xR - 22}V${yB - 14}H${xN + 46}`, GREEN, ' stroke-dasharray="6 5"');
  b += t((xN + xC) / 2 + 10, yT + 60, 'Q1 off:', { a: 'middle', sz: 12, c: GREEN, w: 600 }) + t((xN + xC) / 2 + 10, yT + 76, 'L pulls current', { a: 'middle', sz: 12, c: GREEN }) + t((xN + xC) / 2 + 10, yT + 92, 'up from ground', { a: 'middle', sz: 12, c: GREEN });
  save('buck-boost-converter-circuit.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Hh}" width="${W * 2}" height="${Hh * 2}"><rect width="${W}" height="${Hh}" fill="#FFFFFF"/>${b}${brand(W, Hh)}</svg>`);
}

// ===== Figure 2: steady state waveforms of the worked example =====
{
  const ss = steadyState(EX), r = ss.rec, a0 = r.t[0] - (r.t[1] - r.t[0]), x = r.t.map((v) => v - a0), T = 2 / EX.fs;
  const xt = [0, 2.5e-6, 5e-6, 7.5e-6, 10e-6, 12.5e-6, 15e-6, 17.5e-6, 20e-6];
  const vm = ss.voAvg, rp = ss.ripple;
  save('buck-boost-converter-waveforms.svg', scope({
    title: 'Buck-boost waveforms: 12 V in, D 0.5, L 100 µH, C 100 µF, 12 Ω (lab engine)', T, xticks: xt, xlab: 'time, two switching periods at 100 kHz',
    panels: [
      { h: 130, yr: [-16, 22], ticks: ['−16 V', '22 V'], series: [{ x, y: r.vsw, c: '#A78BFA', name: 'V switch node' }],
        marks: [{ y: 12, t: '+Vin = 12 V', x: 76, a: 'start', below: true }, { y: vm, t: `Vout = ${fmt(vm, 'V')}`, x: 470, a: 'middle', below: false }] },
      { h: 120, yr: [0, 3], ticks: ['0 A', '3 A'], legLeft: true, series: [{ x, y: r.iL, c: '#22D3EE', name: `i inductor, ${fmt(ss.iLmin, 'A')} to ${fmt(ss.iLpk, 'A')}` }, { x, y: r.iD, c: '#FBBF24', name: 'i diode' }] },
      { h: 100, yr: [vm - 0.05, vm + 0.05], ticks: [fmt(vm - 0.05, 'V'), fmt(vm + 0.05, 'V')], series: [{ x, y: r.vo, c: '#F472B6', name: `V out, ripple ${fmt(rp, 'V')}` }] },
    ],
  }));
  console.log('fig2', { vo: vm, rp, ipk: ss.iLpk, imin: ss.iLmin, iavg: ss.iLavg, vds: ss.vdsPk });
}

// ===== Figure 3: gain curve, ideal formula, ideal sim and real parts =====
{
  const P = { ...DEFAULTS, topo: 'buckboost', vin: 12, L: 100e-6, C: 100e-6, R: 12, fs: 100e3 };
  const ds = []; for (let d = 0.1; d <= 0.8501; d += 0.025) ds.push(+d.toFixed(3));
  const ideal = ds.map((d) => d / (1 - d)), real = ds.map((d) => -steadyState({ ...P, d }).voAvg / P.vin);
  const W = 720, L = 70, R = 700, y0 = 50, h = 300, H = y0 + h + 76;
  const X = (d) => L + ((d - 0.1) / 0.75) * (R - L), Y = (g) => y0 + h - (g / 6) * h;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/><text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">Buck-boost gain |Vout| / Vin against duty cycle (12 V in, 12 Ω load)</text>`;
  const xt = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8];
  s += `<g stroke="#1E293B">${xt.map((d) => `<path d="M${X(d)} ${y0}V${y0 + h}"/>`).join('')}${[0, 1, 2, 3, 4, 5, 6].map((g) => `<path d="M${L} ${Y(g)}H${R}"/>`).join('')}</g>`;
  s += `<path d="M${L} ${Y(1)}H${R}" stroke="#64748B" stroke-dasharray="4 4"/><path d="M${X(0.5)} ${y0}V${y0 + h}" stroke="#64748B" stroke-dasharray="4 4"/>`;
  s += `<text x="${X(0.5) - 8}" y="${y0 + 80}" text-anchor="end" ${F} font-size="12" fill="#CBD5E1">step down (gain below 1)</text><text x="${X(0.5) + 8}" y="${y0 + 80}" ${F} font-size="12" fill="#CBD5E1">step up (gain above 1)</text>`;
  const path = (ys) => ds.map((d, i) => `${i ? 'L' : 'M'}${X(d).toFixed(1)} ${Y(Math.min(6.2, ys[i])).toFixed(1)}`).join('');
  s += `<path d="${path(ideal)}" fill="none" stroke="#22D3EE" stroke-width="2.4"/><path d="${path(real)}" fill="none" stroke="#F472B6" stroke-width="2.4" stroke-dasharray="7 5"/>`;
  const d85 = ds.length - 1;
  s += `<g ${F} font-size="12"><text x="${L + 10}" y="${y0 + 18}" fill="#22D3EE">ideal: D / (1 − D)</text><text x="${L + 10}" y="${y0 + 36}" fill="#F472B6">lab with real parts (25 mΩ, 0.45 V diode, 30 mΩ DCR)</text></g>`;
  s += `<text x="${X(0.8) - 10}" y="${Y(real[d85]) + 4}" text-anchor="end" ${M} font-size="11" fill="#F472B6">${real[d85].toFixed(2)} at D 0.85</text>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${[0, 1, 2, 3, 4, 5, 6].map((g) => `<text x="${L - 8}" y="${Y(g) + 4}" text-anchor="end">${g}</text>`).join('')}${xt.map((d) => `<text x="${X(d)}" y="${y0 + h + 16}" text-anchor="middle">${d}</text>`).join('')}</g>`;
  s += `<text x="${(L + R) / 2}" y="${H - 34}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">duty cycle D</text>${brand(W, H, { dark: true })}</svg>`;
  save('buck-boost-converter-gain.svg', s);
  console.log('gain', ds.map((d, i) => `${d}:${ideal[i].toFixed(3)}/${real[i].toFixed(3)}`).join(' '));
}
