// Figures and numbers for the temperature sensor article. Run: node scripts/figs-temperature-sensor.mjs
// Sources: Vishay NTCLE201E3 / NTCLE300E3 datasheet (doc 29051): 10 kΩ at 25 °C, B25/85 = 3977 K, R/T table points.
// TI LM35 datasheet (SNIS159): 10 mV/°C. IEC 60751 Callendar-Van Dusen for the Pt100. All curves from src/sim/tempsensor.js.
import { writeFileSync } from 'node:fs';
import * as TS from '../src/sim/tempsensor.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const INK = '#0F172A', RED = '#BE123C', GREY = '#475569';
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };

// Vishay table points for the 10 kΩ part (B25/85 = 3977 K).
export const VISHAY = [[0, 32560], [25, 10000], [50, 3606], [85, 1070], [100, 677.3]];
for (const [t, r] of VISHAY) console.log(`Vishay ${t} °C: table ${r} Ω, Beta ${TS.ntcR(t, 1e4, 3977).toFixed(1)} Ω, reading from table R ${(TS.ntcT(r, 1e4, 3977) - t).toFixed(3)} °C`);
const NTC = { mode: 'ntc', Vs: 3.3, R25: 1e4, Rf: 1e4, Bv: 3977, bits: 10, Vref: 3.3 };
const RTD = { mode: 'rtd', r0: 100, I: 0.001, wire: 4, Rl: 0, bits: 10, Vref: 3.3 };
const LM = { mode: 'lm35', bits: 10, Vref: 3.3 };
for (const T of [0, 25, 50, 100]) {
  const s = [NTC, RTD, LM].map((p) => { const a = TS.analyse({ ...p, T }); return `${p.mode} V ${a.v.toFixed(4)} slope ${(a.s * 1e3).toFixed(3)} mV/°C step ${(a.a.lsb / Math.abs(a.s)).toFixed(4)} °C`; });
  console.log(T, s.join(' | '));
}
{ const a = TS.analyse({ ...NTC, T: 50, sh: true, d: 0.002 }); console.log('WE NTC at 50 °C: Vout', a.v.toFixed(4), 'P', (a.P * 1e6).toFixed(2), 'µW, rise', (a.ts - 50).toFixed(4), '°C, ts', a.ts.toFixed(4)); }

// ---------- helpers ----------
const svg = (w, h, body) => { const H = h + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const W_ = (d, c = INK, w = 2.5) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linejoin="round"/>`;
const t = (x, y, s, { c = INK, a = 'start', sz = 14, w = 400 } = {}) => `<text x="${x}" y="${y}" ${F} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const resV = (x, y, h = 56, fill = '#FFF1F2') => `<rect x="${x - 11}" y="${y - h / 2}" width="22" height="${h}" rx="3" fill="${fill}" stroke="${INK}" stroke-width="2.5"/>`;
const gnd = (x, y) => W_(`M${x} ${y - 12}V${y}M${x - 16} ${y}H${x + 16}M${x - 10} ${y + 6}H${x + 10}M${x - 4} ${y + 12}H${x + 4}`);
const circ = (x, y) => `<circle cx="${x}" cy="${y}" r="5" fill="#fff" stroke="${INK}" stroke-width="2"/>`;
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="${INK}"/>`;

function chart({ title, xr, yr, xt, yt, xl, yl, series = [], pts = [], xlab, ylab, h = 300, leg = [], logY = false }) {
  const W = 720, L = 78, Rr = 696, y0 = 48, H = h + 116;
  const fy = (v) => (logY ? Math.log10(v) : v);
  const X = (v) => L + ((v - xr[0]) / (xr[1] - xr[0])) * (Rr - L), Y = (v) => y0 + h - ((fy(v) - fy(yr[0])) / (fy(yr[1]) - fy(yr[0]))) * h;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><defs><clipPath id="plot"><rect x="${L}" y="${y0 - 2}" width="${Rr - L}" height="${h + 4}"/></clipPath></defs><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="28" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  s += `<g stroke="#1E293B">${xt.map((v) => `<path d="M${X(v)} ${y0}V${y0 + h}"/>`).join('')}${yt.map((v) => `<path d="M${L} ${Y(v)}H${Rr}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${xt.map((v) => `<text x="${X(v)}" y="${y0 + h + 17}" text-anchor="middle">${xl(v)}</text>`).join('')}${yt.map((v) => `<text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${yl(v)}</text>`).join('')}</g>`;
  series.forEach((sr) => { let d = ''; sr.x.forEach((x, i) => (d += `${i ? 'L' : 'M'}${X(x).toFixed(2)} ${Y(sr.y[i]).toFixed(2)}`)); s += `<path d="${d}" fill="none" stroke="${sr.c}" stroke-width="${sr.w ?? 2.4}" clip-path="url(#plot)"${sr.dash ? ` stroke-dasharray="${sr.dash}"` : ''}/>`; });
  pts.forEach((p) => { s += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="5" fill="${p.c}"/>`; if (p.t) s += `<text x="${X(p.x) + (p.dx ?? 8)}" y="${Y(p.y) + (p.dy ?? -8)}" ${M} font-size="11" fill="${p.c}" text-anchor="${p.a ?? 'start'}">${p.t}</text>`; });
  leg.forEach((g, i) => { s += `<text x="${g.x ?? Rr - 10}" y="${(g.y ?? y0 + 20) + i * 18}" text-anchor="${g.a ?? 'end'}" ${F} font-size="12" fill="${g.c}">${g.t}</text>`; });
  s += `<text x="${(L + Rr) / 2}" y="${y0 + h + 40}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${xlab}</text>`;
  s += `<text transform="translate(16 ${y0 + h / 2}) rotate(-90)" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${ylab}</text>`;
  return s + brand(W, H, { dark: true }) + '</svg>';
}
const deg = (v) => `${String(v).replace('-', '−')} °C`;

// ---------- Figure 1: the three circuits ----------
{
  let b = '';
  const panel = (x, title, sub) => `<rect x="${x}" y="14" width="236" height="300" rx="10" fill="#F8FAFC" stroke="#CBD5E1"/>` + t(x + 118, 40, title, { a: 'middle', w: 700, sz: 15 }) + t(x + 118, 58, sub, { a: 'middle', sz: 12, c: GREY });
  // NTC divider
  b += panel(10, 'NTC thermistor', 'resistance falls as T rises');
  b += W_('M128 80V110M128 166V196M128 252V286M128 196H200') + t(128, 76, '+3.3 V', { a: 'middle', c: RED, w: 600, sz: 13 }) + resV(128, 138) + t(146, 142, 'Rfix 10 kΩ', { sz: 12 });
  b += resV(128, 224, 56, '#FCE7F3') + W_('M108 248L148 200', RED, 2) + t(146, 228, 'NTC', { sz: 12, w: 600, c: RED }) + t(146, 244, '10 kΩ, B 3977 K', { sz: 11, c: GREY }) + gnd(128, 298) + dot(128, 196) + circ(205, 196) + t(205, 184, 'Vout', { a: 'middle', sz: 12, w: 600 });
  // RTD on a current source, 4 wire
  b += panel(256, 'Pt100 RTD', 'resistance rises as T rises');
  b += `<circle cx="306" cy="180" r="20" fill="#fff" stroke="${INK}" stroke-width="2.5"/>` + W_('M306 192V168M298 176L306 168L314 176') + t(306, 220, '1 mA', { a: 'middle', sz: 12, w: 600 });
  b += W_('M306 160V96H392V150M306 200V266H392V206') + resV(392, 178, 56, '#FCE7F3') + t(412, 172, 'Pt100', { sz: 12, w: 600, c: RED }) + t(412, 188, '100 Ω at 0 °C', { sz: 11, c: GREY });
  b += W_('M392 150H440V110H470M392 206H440V246H470', '#047857', 2) + circ(470, 110) + circ(470, 246) + t(462, 132, 'sense +', { a: 'end', sz: 11, c: '#047857' }) + t(462, 238, 'sense −', { a: 'end', sz: 11, c: '#047857' });
  b += t(349, 88, 'force leads carry I', { a: 'middle', sz: 11, c: GREY }) + t(374, 290, '4 wire: V = I × R only', { a: 'middle', sz: 12, c: '#047857' });
  // LM35
  b += panel(502, 'LM35', '10 mV per °C, voltage out');
  b += `<rect x="572" y="132" width="96" height="76" rx="8" fill="#FCE7F3" stroke="${INK}" stroke-width="2.5"/>` + t(620, 176, 'LM35', { a: 'middle', w: 700 });
  b += W_('M620 132V96M668 170H712M620 208V262') + t(620, 88, '+VS, 4 V to 30 V', { a: 'middle', c: RED, w: 600, sz: 12 }) + circ(712, 170) + t(712, 158, 'Vout', { a: 'middle', sz: 12, w: 600 }) + gnd(620, 274);
  b += t(620, 300, '250 mV at 25 °C', { a: 'middle', sz: 12, c: GREY });
  save('temperature-sensor-circuits.svg', svg(748, 324, b));
}

// ---------- Figure 2: Beta model against the Vishay table ----------
{
  const x = [], y = [];
  for (let T = -40; T <= 125; T += 1) { x.push(T); y.push(0); }
  const pts = VISHAY.map(([T, r]) => { const e = TS.ntcT(r, 1e4, 3977) - T; return { x: T, y: e, c: Math.abs(e) > 0.5 ? '#F87171' : '#34D399', t: `${e >= 0 ? '+' : '−'}${Math.abs(e).toFixed(2)} °C`, dy: T === 85 ? 22 : T === 100 ? 5 : e >= 0 ? -12 : 18, a: 'start', dx: 10 }; });
  const ex = [], ey = [];
  pts.forEach((p) => { ex.push(p.x); ey.push(p.y); });
  save('temperature-sensor-beta-error.svg', chart({
    title: 'Reading the Vishay 10 kΩ NTC table with the Beta equation (B = 3977 K)', xr: [-10, 110], yr: [-1, 1], xt: [-10, 10, 30, 50, 70, 90, 110], yt: [-1, -0.5, 0, 0.5, 1],
    xl: deg, yl: (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)} °C`, series: [{ x: ex, y: ey, c: '#FBBF24', w: 2, dash: '6 5' }, { x: [-10, 110], y: [0.5, 0.5], c: '#64748B', w: 1.2, dash: '4 4' }, { x: [-10, 110], y: [-0.5, -0.5], c: '#64748B', w: 1.2, dash: '4 4' }], pts,
    xlab: 'temperature of the datasheet table point', ylab: 'Beta reading minus true temperature',
    leg: [{ t: 'grey lines: ±0.5 °C, the part accuracy from 0 to 50 °C', c: '#CBD5E1', x: 690, y: 330 }],
  }));
}

// ---------- Figure 3: output voltage of the three sensors ----------
const sweep = (p) => { const x = [], y = [], r = []; for (let T = -40; T <= 150; T += 1) { const a = TS.analyse({ ...p, T }, 3); x.push(T); y.push(a.v); r.push(a.a.lsb / Math.abs(a.s)); } return { x, y, r }; };
const sN = sweep(NTC), sR = sweep({ ...RTD }), sL = sweep(LM);
{
  save('temperature-sensor-outputs.svg', chart({
    title: 'What a 3.3 V, 10 bit ADC sees from each sensor (lab engine)', xr: [-40, 150], yr: [0, 3.3], xt: [-40, 0, 50, 100, 150], yt: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.3],
    xl: deg, yl: (v) => `${v} V`, series: [{ x: sN.x, y: sN.y, c: '#22D3EE', w: 2.8 }, { x: sR.x, y: sR.y, c: '#F472B6', w: 2.8 }, { x: sL.x, y: sL.y, c: '#FBBF24', w: 2.8 }],
    xlab: 'temperature', ylab: 'voltage at the ADC input',
    leg: [{ t: 'NTC 10 kΩ with 10 kΩ from 3.3 V', c: '#22D3EE', x: 690, y: 76 }, { t: 'LM35, 10 mV/°C (0 V below 0 °C)', c: '#FBBF24', x: 690, y: 76 }, { t: 'Pt100 at 1 mA: 0.08 to 0.16 V, a flat line here', c: '#F472B6', x: 690, y: 76 }],
  }));
}

// ---------- Figure 4: degrees per ADC step ----------
{
  save('temperature-sensor-resolution.svg', chart({
    title: 'Temperature per ADC step, 10 bit on a 3.3 V reference (log scale)', xr: [-40, 150], yr: [0.01, 100], xt: [-40, 0, 50, 100, 150], yt: [0.01, 0.1, 1, 10, 100], logY: true,
    xl: deg, yl: (v) => `${v} °C`, series: [{ x: sN.x, y: sN.r, c: '#22D3EE', w: 2.8 }, { x: sR.x, y: sR.r, c: '#F472B6', w: 2.8 }, { x: sL.x.filter((v) => v > 0), y: sL.r.filter((v, i) => sL.x[i] > 0), c: '#FBBF24', w: 2.8 }],
    xlab: 'temperature', ylab: 'one ADC step, in °C',
    leg: [{ t: 'Pt100 at 1 mA, no amplifier', c: '#F472B6', x: 690, y: 88 }, { t: 'LM35', c: '#FBBF24', x: 690, y: 196 }, { t: 'NTC divider: finest at about 18 °C', c: '#22D3EE', x: 330, y: 268, a: 'middle' }],
  }));
}
