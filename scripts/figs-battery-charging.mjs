// Figures and numbers for the battery charging article (18 Dec 2026).
// Run: node scripts/figs-battery-charging.mjs
// Charge curves come from the charging mode of the DC-DC lab (src/sim/charger.js); the float chart from the
// −3.9 mV/°C per cell rule (Wikipedia, Float voltage; UC3906 reference coefficient).
import { writeFileSync } from 'node:fs';
import * as C from '../src/sim/charger.js';
import { fmtSI } from '../src/sim/format.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const INK = '#0F172A', RED = '#BE123C', GREY = '#475569', BLUE = '#1D4ED8';
const fmt = (v, u) => fmtSI(v, u);
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };
const D = C.DEFAULTS;

// ---------- stacked charge chart: stage ribbon, voltage, current and state of charge against time ----------
function stack(p, title, file, { vt, it, vfmt = (v) => `${v} V`, ifmt = (v) => fmt(v, 'A'), marks = [], tt }) {
  const r = C.simulate(p), rec = r.rec, T = r.hours, ax = C.axes(p), names = Object.keys(C.STAGES);
  const W = 720, L = 84, Rr = 696, ph = 108, gap = 22, y00 = 78, H = y00 + 3 * ph + 2 * gap + 74;
  const X = (t) => L + (t / 3600 / T) * (Rr - L);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  // stage ribbon with labels
  const segs = [];
  for (let k = 0; k < rec.t.length - 1; k++) { const st = names[rec.st[k]]; if (!segs.length || segs[segs.length - 1].st !== st) segs.push({ st, a: rec.t[k], b: rec.t[k + 1] }); else segs[segs.length - 1].b = rec.t[k + 1]; }
  segs.forEach((g) => { s += `<rect x="${X(g.a).toFixed(1)}" y="40" width="${(X(g.b) - X(g.a) + 0.5).toFixed(1)}" height="16" fill="${C.STAGES[g.st].c}"/>`; });
  segs.forEach((g) => { const w = X(g.b) - X(g.a), lab = { trickle: 'trickle', cc: 'CC', cv: 'CV', done: 'done', bulk: 'bulk', oc: 'over-charge', float: 'float' }[g.st]; if (w > lab.length * 7 + 6) s += `<text x="${(X(g.a) + X(g.b)) / 2}" y="52" text-anchor="middle" ${F} font-size="11" font-weight="600" fill="#0E1828">${lab}</text>`; });
  const bands = [['v', '#F472B6', ax.v, vt, vfmt, 'battery voltage'], ['i', '#22D3EE', ax.i, it, ifmt, 'charge current'], ['soc', '#34D399', [0, 1], [0, 0.5, 1], (v) => `${v * 100} %`, 'state of charge']];
  bands.forEach(([k, col, [lo, hi], ticks, tf, name], j) => {
    const y0 = y00 + j * (ph + gap), Y = (v) => y0 + ph - ((v - lo) / (hi - lo)) * ph;
    s += `<rect x="${L}" y="${y0}" width="${Rr - L}" height="${ph}" fill="none" stroke="#1E293B"/>`;
    s += `<g stroke="#1E293B">${ticks.map((v) => `<path d="M${L} ${Y(v)}H${Rr}"/>`).join('')}${tt.map((h) => `<path d="M${L + (h / T) * (Rr - L)} ${y0}V${y0 + ph}"/>`).join('')}</g>`;
    s += `<g ${M} font-size="11" fill="#94A3B8" text-anchor="end">${ticks.map((v) => `<text x="${L - 7}" y="${Y(v) + 4}">${tf(v)}</text>`).join('')}</g>`;
    marks.filter((m) => m.k === k).forEach((m) => { s += `<path d="M${L} ${Y(m.y)}H${Rr}" stroke="#64748B" stroke-dasharray="4 4"/><text x="${m.x ?? Rr - 6}" y="${Y(m.y) + (m.dy ?? -5)}" ${M} font-size="11" fill="#CBD5E1" text-anchor="end">${m.t}</text>`; });
    let d = ''; rec.t.forEach((t, i) => (d += `${i ? 'L' : 'M'}${X(t).toFixed(1)} ${Y(rec[k][i]).toFixed(1)}`));
    s += `<path d="${d}" fill="none" stroke="${col}" stroke-width="2.4"/>`;
    s += `<text x="${L + 8}" y="${y0 + 15}" ${F} font-size="12" font-weight="600" fill="${col}">${name}</text>`;
  });
  const yb = y00 + 3 * ph + 2 * gap;
  s += `<g ${M} font-size="11" fill="#94A3B8">${tt.map((h) => `<text x="${L + (h / T) * (Rr - L)}" y="${yb - 4}" text-anchor="middle">${h === 0 ? '0' : h < 1 ? `${h * 60} min` : `${h} h`}</text>`).join('')}</g>`;
  s += `<text x="${(L + Rr) / 2}" y="${yb + 18}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">time from switch on</text>`;
  save(file, s + brand(W, H, { dark: true }) + '</svg>');
  return r;
}

// ---------- Figure 1: Li-ion CC-CV, LTC4054 rules, 750 mAh, RPROG 1.65 kΩ, from empty ----------
const li = stack({ ...D }, 'Li-ion charge, LTC4054 rules: 750 mAh cell, RPROG 1.65 kΩ (606 mA), from empty', 'battery-charging-li-ion-cc-cv.svg', {
  vt: [2.5, 3, 3.5, 4, 4.5], it: [0, 0.5, 1], ifmt: (v) => (v ? fmt(v, 'A') : '0'), tt: [0, 0.5, 1, 1.5, 2],
  marks: [{ k: 'v', y: 4.2, t: '4.2 V (CV)' }, { k: 'v', y: 2.9, t: '2.9 V trickle limit', dy: 14 }, { k: 'i', y: 0.0606, t: 'ICHG/10 = 60.61 mA' }],
});
// ---------- Figure 2: lead acid three stage, UC3906 rules, SLUA115 example 6 V 2.5 Ah at C/5 ----------
const pb = stack({ ...D, chem: 'pb' }, 'Lead acid charge, UC3906 rules: 6 V 2.5 Ah (3 cells), bulk C/5 = 500 mA, 25 °C', 'battery-charging-lead-acid-three-stage.svg', {
  vt: [5.7, 6.5, 7.3, 8.1], vfmt: (v) => `${v} V`, it: [0, 0.5, 1], ifmt: (v) => (v ? fmt(v, 'A') : '0'), tt: [0, 2, 4, 6, 8],
  marks: [{ k: 'v', y: 7.5, t: 'Voc 7.5 V' }, { k: 'v', y: 7.0, t: 'VF 7.0 V', dy: 14 }, { k: 'v', y: 7.125, t: '0.95 Voc = 7.125 V', x: 330 }, { k: 'i', y: 0.05, t: 'IOCT = C/50 = 50 mA' }],
});

// ---------- Figure 3: block diagram of the two chargers ----------
{
  const svg = (w, hh, body) => { const H = hh + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
  const W_ = (d, c = INK, w = 2.5) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linejoin="round"/>`;
  const t = (x, y, s, { c = INK, a = 'start', sz = 13, w = 400 } = {}) => `<text x="${x}" y="${y}" ${F} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
  const box = (x, y, w, h, fill = '#F8FAFC') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" stroke="${INK}" stroke-width="2"/>`;
  const arrow = (x1, y, x2, c = INK) => W_(`M${x1} ${y}H${x2 - 8}`, c) + `<path d="M${x2} ${y}l-10 -5v10z" fill="${c}"/>`;
  const cell = (x, y, plus = true) => W_(`M${x - 16} ${y}H${x + 16}`, INK, 3) + W_(`M${x - 9} ${y + 9}H${x + 9}`, INK, 5) + (plus ? t(x + 22, y + 2, '+', { sz: 13, w: 700 }) : '');
  let b = '';
  // Top: LTC4054 Li-ion charger
  b += t(20, 26, 'Li-ion: LTC4054-4.2 charger (one cell)', { w: 700, c: RED, sz: 14 });
  b += t(30, 72, 'USB or 5 V', { c: GREY }) + t(30, 90, '4.25 to 6.5 V', { c: GREY });
  b += arrow(120, 78, 200);
  b += box(200, 44, 230, 132);
  b += t(315, 66, 'LTC4054', { a: 'middle', w: 700 }) + t(210, 82, 'VCC', { w: 600, sz: 12 }) + t(420, 82, 'BAT', { a: 'end', w: 600, sz: 12 });
  b += t(315, 104, 'trickle below 2.9 V at ICHG/10', { a: 'middle', sz: 11, c: GREY }) + t(315, 120, 'CC at ICHG, then CV at 4.2 V', { a: 'middle', sz: 11, c: GREY }) + t(315, 136, 'stop at ICHG/10, restart below 4.05 V', { a: 'middle', sz: 11, c: GREY });
  b += t(315, 168, 'PROG', { a: 'middle', w: 600, sz: 12 });
  b += W_('M315 176V200') + `<rect x="303" y="200" width="24" height="44" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>` + W_('M315 244V262M301 262H329M306 268H324M311 274H319');
  b += t(337, 220, 'RPROG', { w: 600 }) + t(337, 238, 'ICHG = 1000 × 1 V / RPROG', { c: RED, sz: 12 });
  b += arrow(430, 78, 540, BLUE) + t(485, 70, 'ICHG', { a: 'middle', c: BLUE, sz: 12, w: 600 });
  b += W_('M540 78H580V108') + cell(580, 116) + W_('M580 125V160') + W_('M566 160H594M571 166H589M576 172H584');
  b += t(612, 122, 'Li-ion cell', { w: 600 }) + t(612, 140, '4.2 V full', { c: GREY, sz: 12 });
  // Bottom: UC3906 lead acid charger
  const y1 = 300;
  b += W_(`M20 ${y1 - 14}H700`, '#E2E8F0', 1.5);
  b += t(20, y1 + 12, 'Lead acid: UC3906 dual level float charger', { w: 700, c: RED, sz: 14 });
  b += t(30, y1 + 58, 'DC input', { c: GREY }) + t(30, y1 + 76, '9 to 13 V (6 V pack)', { c: GREY, sz: 11 });
  b += arrow(140, y1 + 64, 200);
  b += box(200, y1 + 32, 230, 140);
  b += t(315, y1 + 54, 'UC3906 controller', { a: 'middle', w: 700, sz: 12 });
  b += t(315, y1 + 76, 'bulk: constant current', { a: 'middle', sz: 11, c: GREY }) + t(315, y1 + 92, 'over-charge: hold Voc until I = IOCT', { a: 'middle', sz: 11, c: GREY }) + t(315, y1 + 108, 'float: hold VF', { a: 'middle', sz: 11, c: GREY });
  b += t(315, y1 + 134, 'temperature compensated reference', { a: 'middle', sz: 11, c: BLUE }) + t(315, y1 + 150, '−3.9 mV/°C per cell', { a: 'middle', sz: 11, c: BLUE, w: 600 });
  b += arrow(430, y1 + 64, 540, BLUE) + t(485, y1 + 56, 'I', { a: 'middle', c: BLUE, sz: 12, w: 600 });
  b += W_(`M540 ${y1 + 64}H580V${y1 + 90}`) + cell(580, y1 + 98) + W_(`M580 ${y1 + 107}V${y1 + 118}`) + cell(580, y1 + 126, false) + W_(`M580 ${y1 + 135}V${y1 + 146}`) + cell(580, y1 + 154, false) + W_(`M580 ${y1 + 163}V${y1 + 180}M566 ${y1 + 180}H594M571 ${y1 + 186}H589M576 ${y1 + 192}H584`);
  b += t(630, y1 + 120, '3 cells, 6 V', { w: 600 }) + t(630, y1 + 138, '2.5 Ah sealed', { c: GREY, sz: 12 });
  save('battery-charging-block-diagram.svg', svg(720, 500, b));
}

// ---------- Figure 4: float voltage of a 12 V (6 cell) battery against temperature ----------
{
  const types = [['AGM, 2.27 V/cell', 2.27, '#F472B6'], ['flooded, 2.23 V/cell', 2.23, '#22D3EE'], ['gel, 2.18 V/cell', 2.18, '#FBBF24']];
  const W = 720, L = 84, Rr = 696, y0 = 50, h = 300, H = h + 120, xr = [0, 50], yr = [12.4, 14.4];
  const X = (v) => L + ((v - xr[0]) / (xr[1] - xr[0])) * (Rr - L), Y = (v) => y0 + h - ((v - yr[0]) / (yr[1] - yr[0])) * h;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="28" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">Float voltage of a 12 V (6 cell) battery, compensated at −3.9 mV/°C per cell</text>`;
  const xt = [0, 10, 20, 25, 30, 40, 50], yt = [12.4, 12.8, 13.2, 13.6, 14.0, 14.4];
  s += `<g stroke="#1E293B">${xt.map((v) => `<path d="M${X(v)} ${y0}V${y0 + h}"/>`).join('')}${yt.map((v) => `<path d="M${L} ${Y(v)}H${Rr}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${xt.map((v) => `<text x="${X(v)}" y="${y0 + h + 17}" text-anchor="middle">${v} °C</text>`).join('')}${yt.map((v) => `<text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${v.toFixed(1)} V</text>`).join('')}</g>`;
  types.forEach(([name, vf, c], i) => {
    const a = C.floatAt(vf, 6, 0), b = C.floatAt(vf, 6, 50);
    s += `<path d="M${X(0)} ${Y(a)}L${X(50)} ${Y(b)}" stroke="${c}" stroke-width="2.6"/>`;
    s += `<circle cx="${X(25)}" cy="${Y(vf * 6)}" r="4.5" fill="${c}"/>`;
    s += `<text x="${Rr - 8}" y="${y0 + 20 + i * 18}" text-anchor="end" ${F} font-size="12" fill="${c}">${name}: ${fmt(a, 'V')} at 0 °C, ${fmt(vf * 6, 'V')} at 25 °C, ${fmt(b, 'V')} at 50 °C</text>`;
  });
  const ex = C.floatAt(2.27, 6, 35);
  s += `<circle cx="${X(35)}" cy="${Y(ex)}" r="6" fill="none" stroke="#FFFFFF" stroke-width="2"/><text x="${X(35) + 12}" y="${Y(ex) - 12}" ${F} font-size="12" font-weight="600" fill="#FFFFFF">example: ${fmt(ex, 'V')} at 35 °C</text>`;
  s += `<text x="${(L + Rr) / 2}" y="${y0 + h + 40}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">battery temperature</text>`;
  s += `<text transform="translate(16 ${y0 + h / 2}) rotate(-90)" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">float voltage, 6 cells</text>`;
  save('battery-charging-float-temperature.svg', s + brand(W, H, { dark: true }) + '</svg>');
}

// ---------- Numbers quoted in the article ----------
const show = (name, r) => {
  const st = C.stageTimes(r.pre.log);
  console.log(name, Object.entries(st).map(([k, v]) => `${k} ${(v / 60).toFixed(2)} min`).join(', '), `| done ${(r.pre.ev.tDone / 3600).toFixed(4)} h, SOC at end ${(r.pre.ev.sDone * 100).toFixed(2)} %, charge in ${(r.pre.qIn / 3600).toFixed(4)} Ah`);
  r.pre.log.forEach((x) => console.log(`   ${x.stage}: SOC ${(x.s0 * 100).toFixed(2)} -> ${(x.s1 * 100).toFixed(2)} %, ${((x.s1 - x.s0) * r.S.cap).toFixed(4)} Ah`));
};
show('Fig 1 Li-ion default', li);
show('Fig 2 lead acid default', pb);
// Worked example: 1 Ah cell, ICHG 500 mA (RPROG 2 kΩ) from empty; 12 V AGM float at 35 °C.
const we = { ...D, capLi: 1, rprog: 2000 }, wr = C.simulate(we), S = C.settings(we);
show('Worked example Li-ion 1 Ah, 2 kΩ', wr);
const cc = wr.pre.log.find((x) => x.stage === 'cc');
console.log('WE: ICHG', S.ichg, 'RPROG for 0.5 A', 1000 * 1 / 0.5, 'iterm', S.iterm, 'itr', S.itr);
console.log('WE: CC charge', ((cc.s1 - cc.s0) * 1).toFixed(4), 'Ah, time', ((cc.s1 - cc.s0) * 1 / 0.5).toFixed(4), 'h =', ((cc.s1 - cc.s0) / 0.5 * 60).toFixed(2), 'min, lab', ((cc.t1 - cc.t0) / 60).toFixed(2), 'min');
console.log('WE: AGM 25 °C', 6 * 2.27, 'shift', 6 * -0.0039 * 10, 'at 35', C.floatAt(2.27, 6, 35));
console.log('Wikipedia check: flooded 13.4 at 30 °C', 13.4 - 6 * 0.0039 * 5, 'at 20', 13.4 + 6 * 0.0039 * 5);
for (const rate of [20, 10, 5, 3]) { const p = { ...D, chem: 'pb', rate }, s2 = C.settings(p); console.log(`bulk C/${rate}: SOC at the 0.95 Voc switch ${(C.sAtV(p, s2.ibulk, s2.v12) * 100).toFixed(1)} %`); }
for (const [T, comp] of [[0, false], [25, true], [50, false], [0, true]]) { const r = C.simulate({ ...D, chem: 'pb', temp: T, comp }); const st = C.stageTimes(r.pre.log); console.log(`lead ${T} °C comp ${comp}: bulk ${(st.bulk / 60).toFixed(1)} min, oc ${(st.oc / 60).toFixed(1)} min, SOC at float ${(r.pre.ev.sDone * 100).toFixed(2)} %`); }
for (const rk of [1, 2, 4]) { const r = C.simulate({ ...D, rk }); const st = C.stageTimes(r.pre.log); console.log(`li rk ${rk}: cc ${(st.cc / 60).toFixed(1)} min cv ${(st.cv / 60).toFixed(1)} min`); }
// Thermal regulation estimate at the start of CC in the datasheet's figure setup (5 V in, 600 mA, θJA 130 °C/W).
for (const vb of [3.0, 3.6, 4.2]) console.log(`LTC4054 at VBAT ${vb} V, 606 mA, 5 V in: P = ${((5 - vb) * 0.606).toFixed(3)} W, TA for regulation = ${(120 - (5 - vb) * 0.606 * 130).toFixed(1)} °C`);
