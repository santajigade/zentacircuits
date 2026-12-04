// Figures for the diode pillar article (4 Dec 2026).
// Every number in a label comes from the diode I-V lab engine (src/sim/diode.js).
// Run: node scripts/figs-diode-iv.mjs
import { writeFileSync } from 'node:fs';
import { operate, vf, model, iAt, DEFAULTS } from '../src/sim/diode.js';
import { fmtSI } from '../src/sim/format.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const INK = '#0F172A', RED = '#BE123C';
const fmt = (v, u) => fmtSI(v, u).replace(/(\.\d*?)0+ /, '$1 ').replace(/\. /, ' ');
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };
const svg = (w, h, body) => { const H = h + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const t = (x, y, s, { c = INK, a = 'start', sz = 14, w = 400 } = {}) => `<text x="${x}" y="${y}" ${F} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const wire = (d, c = INK, w = 2.5) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linejoin="round"/>`;

// Dark x-y chart with the logo in the bottom right corner.
function chart({ title, series, xr, yr, xticks, yticks, xfmt, yfmt, xlab, legX, legY = 18, h = 300 }) {
  const W = 720, L = 74, R = 700, y0 = 46, H = h + 96, [x0, x1] = xr, [mn, mx] = yr;
  const X = (x) => L + ((x - x0) / (x1 - x0)) * (R - L), Y = (v) => y0 + h - ((Math.min(mx, Math.max(mn, v)) - mn) / (mx - mn)) * h;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/><text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  s += `<g stroke="#1E293B">${xticks.map((x) => `<path d="M${X(x)} ${y0}V${y0 + h}"/>`).join('')}${yticks.map((v) => `<path d="M${L} ${Y(v)}H${R}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${xticks.map((x) => `<text x="${X(x)}" y="${y0 + h + 17}" text-anchor="middle">${xfmt(x)}</text>`).join('')}${yticks.map((v) => `<text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${yfmt(v)}</text>`).join('')}</g>`;
  series.forEach((sr) => {
    s += `<path d="${sr.x.map((x, i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(sr.y[i]).toFixed(1)}`).join('')}" fill="none" stroke="${sr.c}" stroke-width="2.4"${sr.dash ? ' stroke-dasharray="6 5"' : ''}/>`;
    (sr.pts || []).forEach(([x, y, txt, dx = 8, dy = -8, a = 'start']) => (s += `<circle cx="${X(x)}" cy="${Y(y)}" r="4.5" fill="${sr.c}"/><text x="${X(x) + dx}" y="${Y(y) + dy}" text-anchor="${a}" ${M} font-size="11" fill="${sr.c}">${txt}</text>`));
  });
  s += `<g ${F} font-size="12">${series.map((sr, i) => `<text x="${legX ?? R - 8}" y="${y0 + legY + i * 17}" text-anchor="${legX ? 'start' : 'end'}" fill="${sr.c}">${sr.name}</text>`).join('')}</g>`;
  s += `<text x="${W / 2}" y="${H - 16}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${xlab}</text>${brand(W, H, { dark: true })}</svg>`;
  return s;
}
const B = { ...DEFAULTS };
// Stop a curve where it leaves the top of the chart, with the crossing point interpolated, so it never runs along the frame.
const cut = (x, y, top) => { const k = y.findIndex((v) => v > top); if (k < 1) return { x, y }; const f = (top - y[k - 1]) / (y[k] - y[k - 1]); return { x: [...x.slice(0, k), x[k - 1] + f * (x[k] - x[k - 1])], y: [...y.slice(0, k), top] }; };
const dot = (x, y, c = INK) => `<circle cx="${x}" cy="${y}" r="4" fill="${c}"/>`;
const diodeSym = (x, y, c = INK) => `<g transform="translate(${x} ${y})"><path d="M-16 -16L16 0L-16 16Z" fill="#FFF1F2" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/><path d="M16 -17V17" stroke="${c}" stroke-width="3"/></g>`;

// Figure 1: PN junction, depletion region and the symbol, with the forward and reverse bias directions.
{
  let b = '';
  b += `<rect x="40" y="40" width="200" height="110" fill="#FEE2E2" stroke="${INK}" stroke-width="2"/><rect x="240" y="40" width="200" height="110" fill="#DBEAFE" stroke="${INK}" stroke-width="2"/>`;
  b += `<rect x="215" y="40" width="50" height="110" fill="#F1F5F9" stroke="#94A3B8" stroke-dasharray="4 3"/>`;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { b += `<text x="${62 + i * 40}" y="${72 + j * 30}" ${F} font-size="18" fill="${RED}">+</text><text x="${270 + i * 40}" y="${72 + j * 30}" ${F} font-size="20" fill="#1D4ED8">−</text>`; }
  b += t(120, 30, 'P type (anode)', { a: 'middle', w: 600 }) + t(360, 30, 'N type (cathode)', { a: 'middle', w: 600 }) + t(240, 172, 'depletion region', { a: 'middle', c: '#475569', sz: 13 });
  b += t(140, 172, 'holes', { a: 'middle', c: RED, sz: 13 }) + t(340, 172, 'electrons', { a: 'middle', c: '#1D4ED8', sz: 13 });
  b += wire('M500 95H560M592 95H660') + diodeSym(576, 95);
  b += t(520, 80, 'A', { a: 'middle', w: 600 }) + t(640, 80, 'K', { a: 'middle', w: 600 }) + t(580, 135, 'symbol', { a: 'middle', c: '#475569', sz: 13 });
  b += t(40, 215, 'Forward bias: anode more positive than cathode by about 0.6 to 0.7 V (silicon). Current flows.', { sz: 13 });
  b += t(40, 238, 'Reverse bias: cathode more positive. Only a tiny leakage flows until breakdown.', { sz: 13 });
  save('diode-pn-junction.svg', svg(700, 250, b));
}

// Figure 2: forward I-V curves of the four lab presets at 25 °C.
{
  const devs = [['si', '1N4148 silicon', '#F472B6'], ['rect', '1N4007 rectifier', '#A78BFA'], ['schottky', '1N5819 Schottky', '#34D399'], ['led', 'Red LED', '#FB7185']];
  const series = devs.map(([dev, name, c]) => { const m = model({ ...B, dev }), x = [], y = []; for (let k = 0; k <= 300; k++) { const v = (2.2 * k) / 300; x.push(v); y.push(iAt(m, v)); } const v10 = vf({ ...B, dev }, 10e-3); return { name: `${name}: ${fmt(v10, 'V')} at 10 mA`, ...cut(x, y, 0.1), c }; });
  save('diode-forward-curves.svg', chart({ title: 'Forward I-V curves at 25 °C (diode I-V lab models)', series, xr: [0, 2.2], yr: [0, 0.1], xticks: [0, 0.4, 0.8, 1.2, 1.6, 2.0], yticks: [0, 0.025, 0.05, 0.075, 0.1], xfmt: (x) => fmt(x, 'V'), yfmt: (v) => fmt(v, 'A').replace('0 A', '0'), xlab: 'forward voltage', legX: 400, legY: 110 }));
}

// Figure 3: load line of 5 V and 1 kΩ on the 1N4148 curve at −40, 25 and 125 °C.
{
  const temps = [[-40, '#60A5FA'], [25, '#F472B6'], [125, '#FBBF24']];
  const series = temps.map(([T, c]) => { const m = model({ ...B, T }), q = operate({ ...B, T }), x = [], y = []; for (let k = 0; k <= 300; k++) { const v = (1.0 * k) / 300; x.push(v); y.push(iAt(m, v)); } return { name: `${String(T).replace('-', '−')} °C: Q at ${fmt(q.vd, 'V')}, ${fmt(q.i, 'A')}`, ...cut(x, y, 0.006), c }; });
  series.push({ name: 'load line, 5 V through 1 kΩ', x: [0, 1], y: [5e-3, 4e-3], c: '#22D3EE', dash: true });
  save('diode-load-line.svg', chart({ title: '1N4148 with 5 V and 1 kΩ: the Q point moves with temperature', series, xr: [0, 1], yr: [0, 0.006], xticks: [0, 0.2, 0.4, 0.6, 0.8, 1], yticks: [0, 0.002, 0.004, 0.006], xfmt: (x) => fmt(x, 'V'), yfmt: (v) => fmt(v, 'A').replace('0 A', '0'), xlab: 'diode voltage', legX: 90, legY: 150 }));
}
