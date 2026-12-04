// Figures for the light emitting diode article (4 Dec 2026).
// Every number in a label comes from the diode I-V lab engine (src/sim/diode.js).
// Run: node scripts/figs-led.mjs
import { writeFileSync } from 'node:fs';
import { operate, vf, model, iAt, LEDS, DEFAULTS } from '../src/sim/diode.js';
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
const B = { ...DEFAULTS, dev: 'led' };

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

// Figure 1: how an LED makes light. PN junction with recombination and a photon, plus the colour to bandgap table.
{
  let b = `<rect x="60" y="70" width="180" height="120" fill="#FEE2E2" stroke="${INK}" stroke-width="2"/><rect x="240" y="70" width="180" height="120" fill="#DBEAFE" stroke="${INK}" stroke-width="2"/>`;
  b += t(150, 62, 'P type (holes)', { a: 'middle', w: 600 }) + t(330, 62, 'N type (electrons)', { a: 'middle', w: 600 });
  for (let k = 0; k < 6; k++) b += `<circle cx="${90 + (k % 3) * 45}" cy="${100 + Math.floor(k / 3) * 50}" r="9" fill="#fff" stroke="${RED}" stroke-width="2"/><text x="${90 + (k % 3) * 45}" y="${104 + Math.floor(k / 3) * 50}" ${F} font-size="13" fill="${RED}" text-anchor="middle">+</text>`;
  for (let k = 0; k < 6; k++) b += `<circle cx="${300 + (k % 3) * 45}" cy="${100 + Math.floor(k / 3) * 50}" r="9" fill="#1D4ED8"/><text x="${300 + (k % 3) * 45}" y="${104 + Math.floor(k / 3) * 50}" ${F} font-size="13" fill="#fff" text-anchor="middle">−</text>`;
  b += `<path d="M240 70V190" stroke="${RED}" stroke-width="3" stroke-dasharray="6 4"/>`;
  b += `<path d="M232 176l8 -16 8 8 10 -20" fill="none" stroke="#F59E0B" stroke-width="2.5"/><path d="M262 140l-1 12 -8 -5z" fill="#F59E0B"/>`;
  b += t(240, 214, 'electron meets hole at the junction: energy Eg leaves as a photon', { a: 'middle', sz: 13, c: '#475569' });
  b += wire('M60 130H20V250H220') + wire('M420 130H460V250H260') + `<path d="M222 236V264M232 242V258" stroke="${INK}" stroke-width="3"/>` + t(230, 280, 'forward bias', { a: 'middle', sz: 12, c: '#475569' });
  b += t(40, 244, '+', { w: 700, sz: 16 }) + t(440, 244, '−', { w: 700, sz: 16 });
  // Table: colour, material, wavelength, photon energy 1240 / λ.
  const rows = [['Infrared', 'GaAs', 940], ['Red', 'AlGaInP', 625], ['Yellow', 'AlGaInP', 590], ['Green', 'InGaN', 525], ['Blue', 'InGaN', 470]];
  const cols = ['#64748B', '#E11D48', '#CA8A04', '#16A34A', '#2563EB'];
  b += `<rect x="500" y="50" width="330" height="${54 + rows.length * 30}" rx="10" fill="#F8FAFC" stroke="#CBD5E1"/>`;
  b += t(520, 76, 'Colour', { w: 600, sz: 13 }) + t(610, 76, 'Material', { w: 600, sz: 13 }) + t(735, 76, 'λ', { w: 600, sz: 13, a: 'end' }) + t(815, 76, 'E = 1240/λ', { w: 600, sz: 13, a: 'end' });
  rows.forEach(([c, mat, nm], i) => { const y = 106 + i * 30; b += `<circle cx="526" cy="${y - 5}" r="6" fill="${cols[i]}"/>` + t(540, y, c, { sz: 13 }) + t(610, y, mat, { sz: 13 }) + t(735, y, `${nm} nm`, { sz: 13, a: 'end' }) + t(815, y, `${(1240 / nm).toFixed(2)} eV`, { sz: 13, a: 'end' }); });
  b += t(665, 282, 'Shorter wavelength needs a wider bandgap,', { a: 'middle', sz: 12, c: '#475569' }) + t(665, 298, 'so blue LEDs need a higher forward voltage.', { a: 'middle', sz: 12, c: '#475569' });
  save('light-emitting-diode-how-it-works.svg', svg(860, 304, b));
}

// Figure 2: I-V curves of the LED colours from the lab (white uses a blue chip, so it matches blue).
{
  const cols = { red: '#FB7185', yellow: '#FACC15', green: '#4ADE80', blue: '#60A5FA' };
  const series = Object.keys(cols).map((k) => {
    const m = model({ ...B, led: k }), x = [], y = [];
    for (let v = 1.5; v <= 3.6001; v += 0.005) { const i = iAt(m, v) * 1e3; if (i > 30) { x.push(vf({ ...B, led: k }, 30e-3)); y.push(30); break; } x.push(v); y.push(i); }
    const v20 = vf({ ...B, led: k }, 20e-3);
    return { x, y, c: cols[k], name: `${LEDS[k].name}: ${fmt(v20, 'V')} at 20 mA`, pts: [[v20, 20, fmt(v20, 'V'), ...(k === 'yellow' || k === 'blue' ? [8, 16, 'start'] : [-8, -8, 'end'])]] };
  });
  save('light-emitting-diode-iv-curves.svg', chart({
    title: 'LED forward characteristics by colour (Diode I-V lab, 25 °C)', series, xr: [1.5, 3.6], yr: [0, 30],
    xticks: [1.5, 2, 2.5, 3, 3.5], yticks: [0, 10, 20, 30], xfmt: (x) => `${x} V`, yfmt: (v) => `${v} mA`, xlab: 'forward voltage across the LED (white LEDs follow the blue curve)', legX: 90, legY: 22,
  }));
}

// Figure 3: series resistor circuit, 12 V supply, red LED, 1 kΩ (the worked example).
{
  const p = { ...B, led: 'red', vs: 12, R: 1000 }, o = operate(p);
  let b = wire('M80 90V50H200M280 50H420V110M420 170V230H80V150');
  b += `<circle cx="80" cy="120" r="28" fill="#fff" stroke="${INK}" stroke-width="2.5"/>` + t(80, 114, '+', { a: 'middle', w: 700, sz: 16 }) + t(80, 136, '−', { a: 'middle', w: 700, sz: 16 });
  b += `<rect x="200" y="38" width="80" height="24" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>`;
  b += `<path d="M402 110H438L420 140Z" fill="#FECDD3" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M400 140H440" stroke="${INK}" stroke-width="3"/><path d="M420 140V170" stroke="${INK}" stroke-width="2.5"/>`;
  b += `<path d="M446 114l20 -12M452 130l20 -12" stroke="${RED}" stroke-width="2"/><path d="M468 101l-8 0 4 6zM474 117l-8 0 4 6z" fill="${RED}"/>`;
  b += t(30, 125, '12 V', { a: 'end', w: 600 }) + t(240, 28, `R = 1 kΩ`, { a: 'middle', w: 600 }) + t(240, 84, `VR = ${fmt(o.vr, 'V')}`, { a: 'middle', sz: 13, c: RED });
  b += t(480, 150, `VF = ${fmt(o.vd, 'V')}`, { sz: 13, c: RED }) + t(480, 168, 'red LED', { sz: 12, c: '#475569' });
  b += `<path d="M320 50h40" stroke="${RED}" stroke-width="2"/><path d="M366 50l-10 -5v10z" fill="${RED}"/>` + t(340, 40, `I = ${fmt(o.i, 'A')}`, { a: 'middle', sz: 13, c: RED, w: 600 });
  b += t(300, 262, `R = (Vs − VF) / I · resistor power ${fmt(o.pr, 'W')} · LED power ${fmt(o.pd, 'W')}`, { a: 'middle', sz: 13, c: '#475569' });
  save('light-emitting-diode-series-resistor.svg', svg(600, 272, b));
  console.log('fig3', o.i, o.vd, o.vr, o.pr, o.pd);
}

// Figure 4: why a resistor and not a fixed voltage. LED current against temperature for a red LED.
{
  const Ts = [], fixed = [], withR = [];
  for (let T = -40; T <= 85; T += 1) { Ts.push(T); fixed.push(iAt(model({ ...B, led: 'red', T }), 2.0) * 1e3); withR.push(operate({ ...B, led: 'red', vs: 5, R: 150, T }).i * 1e3); }
  const at = (arr, T) => arr[Ts.indexOf(T)];
  save('light-emitting-diode-temperature.svg', chart({
    title: 'Red LED current against temperature (Diode I-V lab)',
    series: [
      { x: Ts, y: fixed, c: '#F87171', name: 'LED fed from a fixed 2.0 V', pts: [[25, 20, '20 mA', -8, -10, 'end'], [85, at(fixed, 85), `${at(fixed, 85).toFixed(1)} mA`, -8, -10, 'end']] },
      { x: Ts, y: withR, c: '#34D399', name: '5 V supply with 150 Ω in series', pts: [[85, at(withR, 85), `${at(withR, 85).toFixed(1)} mA`, -8, 18, 'end']] },
    ],
    xr: [-40, 85], yr: [0, 40], xticks: [-40, -15, 10, 35, 60, 85], yticks: [0, 10, 20, 30, 40], xfmt: (x) => `${x} °C`, yfmt: (v) => `${v} mA`, xlab: 'LED temperature', legX: 90, legY: 22,
  }));
  console.log('fig4 fixed', at(fixed, -40), at(fixed, 25), at(fixed, 85), 'withR', at(withR, -40), at(withR, 85));
}
