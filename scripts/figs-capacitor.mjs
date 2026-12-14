// Figures for the capacitor article (14 Dec 2026). Run: node scripts/figs-capacitor.mjs
// Charging curves come from the RC lab engine (src/sim/rlc.js). Bar charts use datasheet numbers stated in each block:
//   DC bias: Analog Devices (Maxim) article "Temperature and Voltage Variation of Ceramic Capacitors", 4.7 µF X7R at 12 V.
//   Temperature: KEMET C0G (±30 ppm/°C), KEMET R71H polypropylene film (−(200 ± 100) ppm/°C), KEMET X7R (±15 %).
import { writeFileSync } from 'node:fs';
import { timeResponse } from '../src/sim/rlc.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const INK = '#0F172A', RED = '#BE123C', GREY = '#475569';
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };
const t = (x, y, s, { c = INK, a = 'start', sz = 14, w = 400, f = F } = {}) => `<text x="${x}" y="${y}" ${f} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;

function chart({ title, xr, yr, xt, yt, xl, yl, series = [], marks = [], xlab, ylab, h = 300, leg = [] }) {
  const W = 720, L = 78, R = 696, y0 = 48, H = h + 116;
  const X = (v) => L + ((v - xr[0]) / (xr[1] - xr[0])) * (R - L);
  const Y = (v) => y0 + h - ((v - yr[0]) / (yr[1] - yr[0])) * h;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><defs><clipPath id="plot"><rect x="${L}" y="${y0 - 2}" width="${R - L}" height="${h + 4}"/></clipPath></defs><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="28" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  s += `<g stroke="#1E293B">${xt.map((v) => `<path d="M${X(v)} ${y0}V${y0 + h}"/>`).join('')}${yt.map((v) => `<path d="M${L} ${Y(v)}H${R}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${xt.map((v) => `<text x="${X(v)}" y="${y0 + h + 17}" text-anchor="middle">${xl(v)}</text>`).join('')}${yt.map((v) => `<text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${yl(v)}</text>`).join('')}</g>`;
  marks.forEach((m) => {
    if (m.x !== undefined) s += `<path d="M${X(m.x)} ${y0}V${y0 + h}" stroke="${m.c ?? '#64748B'}" stroke-dasharray="4 4"/><text x="${X(m.x) + (m.left ? -5 : 5)}" y="${y0 + (m.ty ?? 14)}" ${M} font-size="11" fill="${m.c ?? '#CBD5E1'}" text-anchor="${m.left ? 'end' : 'start'}">${m.t}</text>`;
    else s += `<path d="M${L} ${Y(m.y)}H${R}" stroke="${m.c ?? '#64748B'}" stroke-dasharray="4 4"/><text x="${m.tx ? X(m.tx) : L + 6}" y="${Y(m.y) - 6}" ${M} font-size="11" fill="${m.c ?? '#CBD5E1'}">${m.t}</text>`;
  });
  series.forEach((sr) => { let d = ''; sr.x.forEach((x, i) => (d += `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(sr.y[i]).toFixed(1)}`)); s += `<path d="${d}" fill="none" stroke="${sr.c}" stroke-width="${sr.w ?? 2.4}" clip-path="url(#plot)"${sr.dash ? ' stroke-dasharray="6 5"' : ''}/>`; });
  leg.forEach((g) => { s += `<text x="${g.x ?? R - 10}" y="${g.y}" text-anchor="${g.a ?? 'end'}" ${F} font-size="12" fill="${g.c}">${g.t}</text>`; });
  s += `<text x="${(L + R) / 2}" y="${y0 + h + 40}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${xlab}</text>`;
  s += `<text transform="translate(16 ${y0 + h / 2}) rotate(-90)" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${ylab}</text>`;
  return s + brand(W, H, { dark: true }) + '</svg>';
}

// ---------- Worked example numbers from the engine: 100 kΩ, 10 V step, time to reach 7 V ----------
const R = 100e3, V = 10, Vth = 7;
const cross = (C) => {
  const r = timeResponse({ circ: 'rc', src: 'step', V, R, C, L: 1e-3, fsrc: 1000, out: 'vC' }).rec;
  for (let k = 1; k < r.t.length; k++) if (r.vC[k] >= Vth) return { t: r.t[k - 1] + ((Vth - r.vC[k - 1]) / (r.vC[k] - r.vC[k - 1])) * (r.t[k] - r.t[k - 1]), r };
};
const caps = [8e-6, 10e-6, 12e-6], res = caps.map(cross);
caps.forEach((C, i) => console.log(`C = ${C * 1e6} µF: tau = ${(R * C).toFixed(3)} s, engine t(7 V) = ${res[i].t.toFixed(4)} s, exact = ${(R * C * Math.log(V / (V - Vth))).toFixed(4)} s`));
console.log('ln(10/3) =', Math.log(10 / 3).toFixed(4));
// Leakage of the ESK 100 µF 25 V example and the ESR from its DF at 120 Hz
console.log('ESK 100 µF 25 V: 0.01CV =', 0.01 * 100 * 25, 'µA; ESR from DF 14 % at 120 Hz =', (0.14 / (2 * Math.PI * 120 * 100e-6)).toFixed(3), 'Ω');
console.log('T491 10 µF 10 V: 0.01CV =', 0.01 * 10 * 10, 'µA');
console.log('104 =', 10 * 1e4, 'pF; 223 =', 22 * 1e3, 'pF; 102 =', 10 * 1e2, 'pF; 106 =', 10 * 1e6, 'pF');

// ---------- Figure: charging curves for a ±20 % (M) part ----------
{
  const cols = ['#FBBF24', '#22D3EE', '#F472B6'];
  save('capacitor-rc-charging-tolerance.svg', chart({
    title: '100 kΩ and a 10 µF ±20 % capacitor on a 10 V step: when does it reach 7 V?',
    xr: [0, 5], yr: [0, 10.5], xt: [0, 1, 2, 3, 4, 5], yt: [0, 2, 4, 6, 8, 10], xl: (v) => `${v} s`, yl: (v) => `${v} V`,
    series: res.map((q, i) => ({ x: q.r.t, y: q.r.vC, c: cols[i], w: i === 1 ? 2.6 : 1.9, dash: i !== 1 })),
    marks: [{ y: Vth, t: '7 V threshold', c: '#94A3B8', tx: 3.6 }].concat(res.map((q, i) => ({ x: q.t, t: `${q.t.toFixed(2)} s`, c: cols[i], ty: 250 + i * 18, left: i === 0 }))),
    leg: caps.map((C, i) => ({ t: `${C * 1e6} µF${i === 1 ? ' (marked value)' : i === 0 ? ' (−20 %)' : ' (+20 %)'}: τ = ${(R * C).toFixed(1)} s`, c: cols[i], y: 248 + i * 17 })),
    xlab: 'time after the step', ylab: 'capacitor voltage VC',
  }));
}

// ---------- Figure: DC bias, 4.7 µF X7R at 12 V by case size (ADI article data) ----------
{
  const rows = [['0805', 1.53], ['1206', 3.43], ['1210', 4.16], ['1812', 4.18]], nom = 4.7;
  const W = 720, L = 120, Rr = 640, y0 = 60, rowH = 52, H = y0 + rows.length * rowH + 90;
  const X = (v) => L + (v / 5) * (Rr - L);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/><text x="${W / 2}" y="28" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">4.7 µF X7R capacitors with 12 V DC across them: what is left</text>`;
  s += `<g stroke="#1E293B">${[0, 1, 2, 3, 4, 5].map((v) => `<path d="M${X(v)} ${y0 - 10}V${y0 + rows.length * rowH}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${[0, 1, 2, 3, 4, 5].map((v) => `<text x="${X(v)}" y="${y0 + rows.length * rowH + 18}" text-anchor="middle">${v} µF</text>`).join('')}</g>`;
  s += `<path d="M${X(nom)} ${y0 - 14}V${y0 + rows.length * rowH}" stroke="#94A3B8" stroke-dasharray="5 4"/><text x="${X(nom) - 4}" y="${y0 - 18}" text-anchor="end" ${M} font-size="11" fill="#CBD5E1">marked 4.7 µF</text>`;
  rows.forEach(([n, c], i) => {
    const y = y0 + i * rowH + 10, pct = ((c / nom) * 100).toFixed(1);
    s += `<text x="${L - 12}" y="${y + 19}" text-anchor="end" ${F} font-size="13" fill="#E2E8F0">${n} case</text><rect x="${X(0)}" y="${y}" width="${X(c) - X(0)}" height="28" rx="4" fill="${i === 0 ? '#F472B6' : '#22D3EE'}" opacity="0.88"/>`;
    s += i === 0 ? `<text x="${X(c) + 8}" y="${y + 19}" ${M} font-size="12" fill="#F9A8D4">${c} µF (${pct} % of marked)</text>` : `<text x="${X(c) - 8}" y="${y + 19}" text-anchor="end" ${M} font-size="12" fill="#0E1828">${c} µF (${pct} %)</text>`;
  });
  s += `<text x="${(L + Rr) / 2}" y="${y0 + rows.length * rowH + 44}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">Typical values from Analog Devices. Same rating, bigger case, far less loss.</text>` + brand(W, H, { dark: true }) + '</svg>';
  save('capacitor-x7r-dc-bias.svg', s);
}

// ---------- Figure: worst case value change from 25 °C to 125 °C ----------
{
  const dT = 100;
  const rows = [
    ['C0G ceramic', -0.003 * 100, 0.003 * 100, '±30 ppm/°C'],
    ['Polypropylene film', -0.0003 * dT * 100, -0.0001 * dT * 100, '−(200 ± 100) ppm/°C'],
    ['X7R ceramic', -15, 15, '±15 % limit over the range'],
  ];
  rows[0][1] = -30e-6 * dT * 100; rows[0][2] = 30e-6 * dT * 100;
  rows.forEach((r) => console.log(r[0], r[1].toFixed(2), 'to', r[2].toFixed(2), '%'));
  const W = 720, L = 200, Rr = 690, y0 = 62, rowH = 56, H = y0 + rows.length * rowH + 92;
  const X = (v) => L + ((v + 16) / 32) * (Rr - L);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/><text x="${W / 2}" y="28" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">How far the value may move between 25 °C and 125 °C</text>`;
  const ticks = [-15, -10, -5, 0, 5, 10, 15];
  s += `<g stroke="#1E293B">${ticks.map((v) => `<path d="M${X(v)} ${y0 - 8}V${y0 + rows.length * rowH}"/>`).join('')}</g><path d="M${X(0)} ${y0 - 8}V${y0 + rows.length * rowH}" stroke="#64748B"/>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${ticks.map((v) => `<text x="${X(v)}" y="${y0 + rows.length * rowH + 18}" text-anchor="middle">${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)} %</text>`).join('')}</g>`;
  const cols = ['#34D399', '#FBBF24', '#F472B6'];
  rows.forEach(([n, a, b, note], i) => {
    const y = y0 + i * rowH + 8, w = Math.max(X(b) - X(a), 4);
    const range = `${a.toFixed(1).replace('-', '−')} to ${b > 0 ? '+' : ''}${b.toFixed(1).replace('-', '−')} %`;
    s += `<text x="${L - 12}" y="${y + 18}" text-anchor="end" ${F} font-size="13" fill="#E2E8F0">${n}</text><rect x="${X(a) - (w === 4 ? 2 : 0)}" y="${y + 2}" width="${w}" height="24" rx="3" fill="${cols[i]}" opacity="0.9"/>`;
    s += `<text x="${i === 2 ? X(-15) : X(1.2)}" y="${i === 2 ? y + 44 : y + 19}" text-anchor="start" ${M} font-size="11" fill="#CBD5E1">${range}, ${note}</text>`;
  });
  s += `<text x="${(L + Rr) / 2}" y="${y0 + rows.length * rowH + 44}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">Limits from KEMET datasheets: C0G, R71H film, X7R (no bias applied)</text>` + brand(W, H, { dark: true }) + '</svg>';
  save('capacitor-temperature-drift.svg', s);
}

// ---------- Figure: reading the codes (white diagram) ----------
{
  const w = 720, h = 330, Hh = h + 26;
  let b = '';
  // A leaded disc ceramic body marked 104 J, with a breakdown on the right
  b += `<path d="M120 200V290M160 200V290" stroke="${GREY}" stroke-width="3"/><ellipse cx="140" cy="140" rx="78" ry="74" fill="#FDE68A" stroke="${INK}" stroke-width="2.5"/>`;
  b += t(140, 132, '104', { a: 'middle', sz: 30, w: 700 }) + t(140, 166, 'J', { a: 'middle', sz: 22, w: 700 });
  b += t(140, 318, 'leaded ceramic, body marking', { a: 'middle', sz: 12, c: GREY });
  const bx = 280;
  b += t(bx, 46, 'Three digit value code, in picofarads', { sz: 15, w: 700, c: RED });
  b += t(bx, 74, '1  0  4  =  1, 0, then four zeros', { sz: 14, f: M });
  b += t(bx, 98, '=  100 000 pF  =  100 nF  =  0.1 µF', { sz: 14, f: M });
  b += t(bx, 122, 'Same rule: 102 = 1 nF, 223 = 22 nF, 106 = 10 µF', { sz: 13, c: GREY });
  b += t(bx, 164, 'Tolerance letter', { sz: 15, w: 700, c: RED });
  b += t(bx, 190, 'F ±1 %   G ±2 %   J ±5 %   K ±10 %   M ±20 %', { sz: 14, f: M });
  b += t(bx, 214, 'For small values: B ±0.10 pF, C ±0.25 pF, D ±0.5 pF', { sz: 13, c: GREY });
  b += t(bx, 256, 'Voltage code (maker specific)', { sz: 15, w: 700, c: RED });
  b += t(bx, 282, 'KEMET: 4 = 16 V, 3 = 25 V, 5 = 50 V, 1 = 100 V', { sz: 13, f: M });
  b += t(bx, 304, 'Murata part number: 1H = 50 V, 2A = 100 V', { sz: 13, f: M });
  b += `<path d="M222 140H258" stroke="${RED}" stroke-width="2"/><path d="M256 134L266 140L256 146z" fill="${RED}"/>`;
  const defs = '';
  save('capacitor-code-reading.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${Hh}" width="${w * 2}" height="${Hh * 2}">${defs}<rect width="${w}" height="${Hh}" fill="#FFFFFF"/>${b}${brand(w, Hh)}</svg>`);
}
