// Figures for the photodiode article (4 Dec 2026). Every curve and every number in a label comes from the
// diode I-V lab engine (src/sim/diode.js), BPW34 photodiode preset.
// Run: node scripts/figs-photodiode.mjs
import { writeFileSync } from 'node:fs';
import { operate, model, iAt, DEFAULTS } from '../src/sim/diode.js';
import { fmtSI } from '../src/sim/format.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const INK = '#0F172A', RED = '#BE123C', AMBER = '#B45309';
const fmt = (v, u) => fmtSI(v, u).replace(/(\.\d*?)0+ /, '$1 ').replace(/\. /, ' ').replace(/^-/, '−');
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };
const svg = (w, h, body) => { const H = h + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const t = (x, y, s, { c = INK, a = 'start', sz = 14, w = 400 } = {}) => `<text x="${x}" y="${y}" ${F} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const wire = (d, c = INK, w = 2.5) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linejoin="round"/>`;
const dot = (x, y, c = INK) => `<circle cx="${x}" cy="${y}" r="4" fill="${c}"/>`;
// Diode pointing from anode to cathode along angle a, with two incoming light arrows.
const pdiode = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-15" y="-13" width="30" height="26" fill="#fff"/><path d="M-11 -11L11 0L-11 11Z" fill="#FFF1F2" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M11 -12V12" stroke="${INK}" stroke-width="2.8"/></g>` +
  `<g stroke="${AMBER}" stroke-width="2.2"><path d="M${x + 44} ${y - 40}L${x + 18} ${y - 18}M${x + 54} ${y - 26}L${x + 28} ${y - 4}"/></g><path d="M${x + 18} ${y - 18}l9 -2 -5 -5zM${x + 28} ${y - 4}l9 -2 -5 -5z" fill="${AMBER}"/>`;
const resV = (x, y) => `<rect x="${x - 11}" y="${y - 32}" width="22" height="64" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>`;
const resH = (x, y) => `<rect x="${x - 32}" y="${y - 11}" width="64" height="22" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>`;
const bat = (x, y) => `<rect x="${x - 18}" y="${y - 10}" width="36" height="20" fill="#fff"/><path d="M${x - 16} ${y - 6}H${x + 16}M${x - 9} ${y + 6}H${x + 9}" stroke="${INK}" stroke-width="3"/>`;
const gnd = (x, y) => `<path d="M${x - 12} ${y}H${x + 12}M${x - 7} ${y + 5}H${x + 7}M${x - 3} ${y + 10}H${x + 3}" stroke="${INK}" stroke-width="2"/>`;

// Dark x-y chart with the logo in the bottom right corner.
function chart({ title, series, xr, yr, xticks, yticks, xfmt, yfmt, xlab, legX, legY = 18, h = 300 }) {
  const W = 720, L = 74, R = 700, y0 = 46, H = h + 96, [x0, x1] = xr, [mn, mx] = yr;
  const X = (x) => L + ((x - x0) / (x1 - x0)) * (R - L), Y = (v) => y0 + h - ((Math.min(mx, Math.max(mn, v)) - mn) / (mx - mn)) * h;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/><text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  s += `<g stroke="#1E293B">${xticks.map((x) => `<path d="M${X(x)} ${y0}V${y0 + h}"/>`).join('')}${yticks.map((v) => `<path d="M${L} ${Y(v)}H${R}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${xticks.map((x) => `<text x="${X(x)}" y="${y0 + h + 17}" text-anchor="middle">${xfmt(x)}</text>`).join('')}${yticks.map((v) => `<text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${yfmt(v)}</text>`).join('')}</g>`;
  series.forEach((sr) => {
    s += `<path d="${sr.x.map((x, i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(sr.y[i]).toFixed(1)}`).join('')}" fill="none" stroke="${sr.c}" stroke-width="${sr.w ?? 2.4}"${sr.dash ? ' stroke-dasharray="6 5"' : ''}/>`;
    (sr.marks || []).forEach(([x, y, txt, dx = 8, dy = -8, al = 'start']) => (s += `<circle cx="${X(x)}" cy="${Y(y)}" r="4.5" fill="${sr.c}"/><text x="${X(x) + dx}" y="${Y(y) + dy}" text-anchor="${al}" ${M} font-size="11" fill="${sr.c}">${txt}</text>`));
  });
  s += `<g ${F} font-size="12">${series.filter((sr) => sr.name).map((sr, i) => `<text x="${legX ?? R - 8}" y="${y0 + legY + i * 17}" text-anchor="${legX ? 'start' : 'end'}" fill="${sr.c}">${sr.name}</text>`).join('')}</g>`;
  s += `<text x="${W / 2}" y="${H - 16}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${xlab}</text>${brand(W, H, { dark: true })}</svg>`;
  return s;
}

const B = { ...DEFAULTS, dev: 'pd', T: 25 };
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, k) => a + ((b - a) * k) / n);

// Figure 1: I-V curves at four light levels, third and fourth quadrant, with the 10 kΩ load line from −5 V.
{
  const vs = range(-5.5, 0.5, 300), cols = ['#94A3B8', '#22D3EE', '#FBBF24', '#F472B6'], levels = [0, 0.25e-3, 0.5e-3, 1e-3];
  const series = levels.map((ee, k) => { const m = model({ ...B, ee }); return { x: vs, y: vs.map((v) => iAt(m, v) * 1e6), c: cols[k], name: ee ? `Ee = ${fmt(ee, 'W/cm²')}` : 'Dark' }; });
  const q = operate({ ...B, vs: -5, R: 10e3, ee: 1e-3 }), voc = operate({ ...B, ee: 1e-3 }).voc;
  series.push({ x: [-5, -4.4], y: [0, -60], c: '#A78BFA', dash: true, w: 1.8, name: 'Load line: −5 V through 10 kΩ', marks: [[q.vd, q.i * 1e6, `Q: ${fmt(q.vd, 'V')}, ${fmt(q.i, 'A')}`, 10, -10]] });
  series[3].marks = [[voc, 0, `Voc ${fmt(voc, 'V')}`, -14, -12, 'end']];
  save('photodiode-iv-curves.svg', chart({
    title: 'BPW34 photodiode I-V curves at four light levels (simulated)', series,
    xr: [-5.5, 0.5], yr: [-60, 10], xticks: [-5, -4, -3, -2, -1, 0], yticks: [-60, -50, -40, -30, -20, -10, 0, 10],
    xfmt: (x) => `${x} V`, yfmt: (v) => `${v} µA`, xlab: 'Diode voltage (negative = reverse bias)', legX: 330, legY: 158,
  }));
  console.log('fig1 Q', q.vd, q.i, 'voc', voc);
}

// Figure 2: photoconductive circuit with a load resistor, and a transimpedance amplifier.
{
  // Left: −5 V supply, R from the anode to ground... drawn as: Vbias + to cathode, anode to R to ground, Vout across R.
  let b = '';
  b += wire('M80 150V60H200V92') + wire('M200 168V200') + wire('M200 260V300H80V200') + bat(80, 175) + pdiode(200, 130, -90) + resV(200, 230);
  b += t(52, 165, '+', { w: 700, a: 'end' }) + t(52, 196, '5 V', { a: 'end' }) + t(216, 236, 'R') + t(216, 254, '10 kΩ', { sz: 12, c: '#475569' });
  b += dot(200, 200) + wire('M200 200H290') + `<circle cx="294" cy="200" r="4" fill="#fff" stroke="${INK}" stroke-width="2"/>` + t(304, 205, 'Vout = Iph × R', { c: RED, w: 600, sz: 13 });
  b += gnd(80, 300) + t(182, 112, 'cathode', { sz: 12, c: '#475569', a: 'end' }) + t(182, 160, 'anode', { sz: 12, c: '#475569', a: 'end' });
  b += t(200, 340, 'Photoconductive: reverse biased, fast, linear', { a: 'middle', w: 600, sz: 14 });
  // Right: TIA. Op amp triangle, photodiode from − input to ground, Rf from output to − input, + input grounded.
  const ox = 470, ax = ox + 180, ay = 190;
  b += `<path d="M${ax} ${ay - 50}V${ay + 50}L${ax + 90} ${ay}Z" fill="#F8FAFC" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
  b += t(ax + 10, ay - 20, '−', { w: 700, sz: 18 }) + t(ax + 10, ay + 32, '+', { w: 700, sz: 16 });
  b += wire(`M${ax} ${ay - 25}H${ox + 80}V${ay + 20}`) + pdiode(ox + 80, ay + 56, -90) + wire(`M${ox + 80} ${ay + 90}V${ay + 120}`) + gnd(ox + 80, ay + 120);
  b += wire(`M${ax} ${ay + 25}H${ax - 30}V${ay + 120}`) + gnd(ax - 30, ay + 120);
  b += dot(ox + 80 + 40, ay - 25) + wire(`M${ox + 120} ${ay - 25}V${ay - 100}H${ax + 13}`) + resH(ax + 45, ay - 100) + wire(`M${ax + 77} ${ay - 100}H${ax + 130}V${ay}`) + wire(`M${ax + 90} ${ay}H${ax + 150}`) + dot(ax + 130, ay);
  b += t(ax + 45, ay - 120, 'Rf', { a: 'middle', w: 600 }) + `<circle cx="${ax + 154}" cy="${ay}" r="4" fill="#fff" stroke="${INK}" stroke-width="2"/>` + t(ax + 100, ay + 32, 'Vout = Iph × Rf', { c: RED, w: 600, sz: 13 });
  b += t(ox + 100, ay - 6, 'Iph', { c: AMBER, w: 600, sz: 13, a: 'end' });
  b += t(ox + 170, 340, 'Transimpedance amplifier: diode held at 0 V', { a: 'middle', w: 600, sz: 14 });
  b += '<path d="M440 30V330" stroke="#E2E8F0" stroke-width="2"/>';
  save('photodiode-circuits.svg', svg(880, 350, b));
}

// Figure 3: output voltage across R against light, −5 V bias, for three load resistors.
{
  const ees = range(0, 2e-3, 200), Rs = [[10e3, '#22D3EE'], [47e3, '#FBBF24'], [100e3, '#F472B6']];
  const series = Rs.map(([R, c]) => ({ x: ees.map((e) => e * 1e3), y: ees.map((ee) => -operate({ ...B, vs: -5, R, ee }).vr), c, name: `R = ${fmt(R, 'Ω')}` }));
  const sat = -operate({ ...B, vs: -5, R: 100e3, ee: 2e-3 }).vr;
  series.push({ x: [0, 2], y: [5, 5], c: '#64748B', dash: true, w: 1.6, name: 'Bias 5 V' });
  series[2].marks = [[2, sat, `flat at ${fmt(sat, 'V')}: saturated`, -8, -10, 'end']];
  save('photodiode-output-vs-light.svg', chart({
    title: 'Output across R vs light, BPW34 at −5 V bias (simulated)', series,
    xr: [0, 2.12], yr: [0, 6], xticks: [0, 0.5, 1, 1.5, 2], yticks: [0, 1, 2, 3, 4, 5, 6], xfmt: (x) => `${x} mW/cm²`, yfmt: (v) => `${v} V`, xlab: 'Irradiance Ee', legX: 470, legY: 206,
  }));
  console.log('fig3 sat', sat, 'R10k at 2mW', series[0].y.at(-1));
}

// Figure 4: open circuit voltage against light on a log scale, with the short circuit current at each decade.
{
  const lg = range(-5, -2, 120), voc = lg.map((l) => operate({ ...B, ee: 10 ** l }).voc);
  const marks = [-5, -4, -3, -2].map((l) => { const q = operate({ ...B, ee: 10 ** l }); return [l, q.voc, `Isc ${fmt(q.isc, 'A')}`, 0, 22, 'middle']; });
  const series = [{ x: lg, y: voc, c: '#34D399', name: 'Open circuit voltage Voc (Isc labelled at each decade)', marks }];
  save('photodiode-voc-isc.svg', chart({
    title: 'BPW34 Voc and Isc against light, 25 °C (simulated)', series,
    xr: [-5.2, -1.8], yr: [0.2, 0.45], xticks: [-5, -4, -3, -2], yticks: [0.2, 0.25, 0.3, 0.35, 0.4, 0.45],
    xfmt: (x) => fmt(10 ** x, 'W/cm²'), yfmt: (v) => `${Math.round(v * 1000)} mV`, xlab: 'Irradiance Ee (log scale): Voc rises 59 mV per decade, Isc ten times', legX: 90, legY: 18,
  }));
  console.log('fig4', marks.map((m) => [m[1], m[2]]));
}
