// Figures for the design walkthrough /designs/12v-to-5v-converter/. Run: node scripts/figs-12v-to-5v-converter.mjs
// Every number comes from src/sim/buck-12v-5v.js (datasheet values, SLVA477 formulas and our labelled assumptions).
import { writeFileSync } from 'node:fs';
import * as BK from '../src/sim/buck-12v-5v.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/', slug = '12v-to-5v-converter';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const INK = '#0F172A', RED = '#BE123C', GREY = '#475569', GREEN = '#047857';
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };
const svg = (w, h, body) => { const H = h + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const W_ = (d, c = INK, w = 2.5) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
const t = (x, y, s, { c = INK, a = 'start', sz = 14, w = 400 } = {}) => `<text x="${x}" y="${y}" ${F} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="${INK}"/>`;
const capV = (x, y1, y2) => { const m = (y1 + y2) / 2; return W_(`M${x} ${y1}V${m - 5}M${x} ${m + 5}V${y2}`) + W_(`M${x - 14} ${m - 5}H${x + 14}M${x - 14} ${m + 5}H${x + 14}`, INK, 3); };
const resV = (x, y1, y2) => W_(`M${x} ${y1}V${y1 + 12}M${x} ${y2 - 12}V${y2}`) + `<rect x="${x - 9}" y="${y1 + 12}" width="18" height="${y2 - y1 - 24}" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>`;
const D = BK.design();
const mv = (v) => `${(v * 1000).toFixed(1)} mV`;

// ---------- Figure 1: the circuit ----------
{
  let b = '';
  const G = 300;
  b += W_(`M40 ${G}H700`); // ground rail
  b += t(40, 112, 'VIN', { sz: 13, w: 700, c: RED }) + t(40, 126, '9 to 16 V', { sz: 12, c: GREY });
  b += `<circle cx="40" cy="140" r="5" fill="#fff" stroke="${INK}" stroke-width="2.5"/>` + W_('M45 140H200');
  b += dot(110, 140) + capV(110, 140, G) + dot(110, G) + t(86, 206, 'C1, C2', { sz: 13, w: 700, c: RED, a: 'end' }) + t(86, 222, '2 × 10 µF', { sz: 11, c: GREY, a: 'end' }) + t(86, 236, '25 V X7R', { sz: 11, c: GREY, a: 'end' });
  // U1
  b += `<rect x="200" y="100" width="150" height="160" rx="8" fill="#F8FAFC" stroke="${INK}" stroke-width="2.5"/>`;
  b += t(275, 172, 'U1', { a: 'middle', sz: 14, w: 700, c: RED }) + t(275, 190, 'TPS563200', { a: 'middle', sz: 13, w: 600 });
  b += t(208, 144, 'VIN', { sz: 11, c: GREY }) + t(208, 224, 'EN', { sz: 11, c: GREY }) + t(342, 124, 'VBST', { sz: 11, c: GREY, a: 'end' }) + t(342, 164, 'SW', { sz: 11, c: GREY, a: 'end' }) + t(342, 229, 'VFB', { sz: 11, c: GREY, a: 'end' }) + t(275, 252, 'GND', { sz: 11, c: GREY, a: 'middle' });
  b += W_('M200 220H172') + `<circle cx="167" cy="220" r="5" fill="#fff" stroke="${INK}" stroke-width="2.5"/>` + t(167, 206, 'EN', { a: 'middle', sz: 12, w: 600 }) + t(160, 244, 'enable input,', { a: 'middle', sz: 10, c: GREY }) + t(160, 256, 'see datasheet', { a: 'middle', sz: 10, c: GREY });
  b += W_(`M275 260V${G}`) + dot(275, G);
  // VBST, C6 to SW
  b += W_('M350 120H400') + capV(400, 120, 160) + t(400, 106, 'C6 0.1 µF', { sz: 11, c: GREY, a: 'middle' });
  b += W_('M350 160H440') + dot(400, 160);
  // L1
  const hump = (x0, n, r, y) => { let d = `M${x0} ${y}`; for (let k = 0; k < n; k++) d += `a${r} ${r} 0 0 1 ${2 * r} 0`; return d; };
  b += W_(hump(440, 4, 11, 160), INK, 2.6) + W_('M528 160H700');
  b += t(484, 140, 'L1  4.7 µH', { a: 'middle', sz: 13, w: 700, c: RED }) + t(484, 186, 'XAL4030-472ME', { a: 'middle', sz: 11, c: GREY });
  // Divider R2 / R3
  b += dot(570, 160) + resV(570, 160, 225) + dot(570, 225) + resV(570, 225, G) + dot(570, G);
  b += t(586, 192, 'R2 54.9 kΩ', { sz: 11, c: GREY }) + t(586, 268, 'R3 10.0 kΩ', { sz: 11, c: GREY });
  b += W_('M350 225H570');
  b += t(460, 218, 'VFB 0.765 V', { a: 'middle', sz: 11, c: GREY });
  // Cout
  b += dot(650, 160) + capV(650, 160, G) + dot(650, G) + t(672, 205, 'C3 to C5', { sz: 12, w: 700, c: RED, a: 'start' }) + t(672, 221, '3 × 22 µF', { sz: 11, c: GREY }) + t(672, 235, '16 V X5R', { sz: 11, c: GREY });
  b += `<circle cx="705" cy="160" r="5" fill="#fff" stroke="${INK}" stroke-width="2.5"/>` + t(700, 128, 'VOUT', { sz: 13, w: 700, c: RED, a: 'end' }) + t(700, 144, '5 V, 2 A', { sz: 12, c: GREY, a: 'end' });
  b += t(380, 334, `VOUT = 0.765 V × (1 + 54.9 kΩ / 10.0 kΩ) = ${D.vDc.typ.toFixed(3)} V nominal, ${D.vDc.min.toFixed(3)} to ${D.vDc.max.toFixed(3)} V worst case`, { a: 'middle', sz: 12, c: GREEN, w: 600 });
  save(`${slug}-circuit.svg`, svg(760, 290, `<g transform="translate(0 -60)">${b}</g>`));
}

// ---------- chart helper (dark) ----------
function chart({ title, xr, yr, xt, yt, xl, yl, series = [], pts = [], bands = [], hlines = [], xlab, ylab, h = 300, leg = [] }) {
  const W = 720, L = 78, Rr = 696, y0 = 48, H = h + 116;
  const X = (v) => L + ((v - xr[0]) / (xr[1] - xr[0])) * (Rr - L), Y = (v) => y0 + h - ((v - yr[0]) / (yr[1] - yr[0])) * h;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><defs><clipPath id="plot"><rect x="${L}" y="${y0 - 2}" width="${Rr - L}" height="${h + 4}"/></clipPath></defs><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="28" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  bands.forEach((b) => { s += `<rect x="${X(b[0])}" y="${y0}" width="${X(b[1]) - X(b[0])}" height="${h}" fill="#34D399" fill-opacity="0.08"/>`; });
  s += `<g stroke="#1E293B">${xt.map((v) => `<path d="M${X(v)} ${y0}V${y0 + h}"/>`).join('')}${yt.map((v) => `<path d="M${L} ${Y(v)}H${Rr}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${xt.map((v) => `<text x="${X(v)}" y="${y0 + h + 17}" text-anchor="middle">${xl(v)}</text>`).join('')}${yt.map((v) => `<text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${yl(v)}</text>`).join('')}</g>`;
  hlines.forEach((hl) => { s += `<path d="M${L} ${Y(hl.y)}H${Rr}" stroke="${hl.c}" stroke-width="1.8" stroke-dasharray="7 5"/><text x="${Rr - 8}" y="${Y(hl.y) + (hl.below ? 15 : -7)}" text-anchor="end" ${M} font-size="11" fill="${hl.c}">${hl.t}</text>`; });
  series.forEach((sr) => { let d = ''; sr.x.forEach((x, i) => (d += `${i ? 'L' : 'M'}${X(x).toFixed(2)} ${Y(sr.y[i]).toFixed(2)}`)); s += `<path d="${d}" fill="none" stroke="${sr.c}" stroke-width="${sr.w ?? 2.4}" clip-path="url(#plot)"${sr.dash ? ` stroke-dasharray="${sr.dash}"` : ''}/>`; });
  pts.forEach((p) => { s += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${p.r ?? 5}" fill="${p.c}"/>`; if (p.t) s += `<text x="${X(p.x) + (p.dx ?? 8)}" y="${Y(p.y) + (p.dy ?? -8)}" ${M} font-size="11" fill="${p.c}" text-anchor="${p.a ?? 'start'}">${p.t}</text>`; });
  leg.forEach((g, i) => { s += `<text x="${g.x ?? L + 12}" y="${(g.y ?? y0 + 20) + i * 18}" text-anchor="${g.a ?? 'start'}" ${F} font-size="12" fill="${g.c}">${g.t}</text>`; });
  s += `<text x="${(L + Rr) / 2}" y="${y0 + h + 40}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${xlab}</text>`;
  s += `<text transform="translate(16 ${y0 + h / 2}) rotate(-90)" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${ylab}</text>`;
  return s + brand(W, H, { dark: true }) + '</svg>';
}

// ---------- Figure 2: output window over all 243 corners ----------
{
  const cs = [...D.cs].sort((a, b) => a.vo - b.vo || a.ripple - b.ripple);
  const col = (c) => (c.vin === 16 ? '#F472B6' : c.vin === 12 ? '#FBBF24' : '#22D3EE');
  const pts = [];
  cs.forEach((c, i) => { pts.push({ x: i + 1, y: c.vHi, c: col(c), r: 2.6 }); pts.push({ x: i + 1, y: c.vLo, c: col(c), r: 2.6 }); });
  pts.push({ x: 1, y: D.wLo.vLo, c: '#FFFFFF', r: 2, t: `lowest ${D.wLo.vLo.toFixed(3)} V`, dx: 10, dy: 13 });
  pts.push({ x: cs.length, y: D.wHi.vHi, c: '#FFFFFF', r: 2, t: `highest ${D.wHi.vHi.toFixed(3)} V`, a: 'end', dx: -8, dy: -10 });
  save(`${slug}-corners.svg`, chart({
    title: 'Output window at 2 A over all 243 corners, sorted by set point', xr: [0, 244], yr: [4.75, 5.25], xt: [1, 41, 81, 122, 162, 203, 243], yt: [4.75, 4.8, 4.85, 4.9, 4.95, 5, 5.05, 5.1, 5.15, 5.2, 5.25],
    xl: (v) => String(v), yl: (v) => `${v.toFixed(2)} V`, pts,
    hlines: [{ y: 5.2, c: '#F87171', t: 'spec limit 5.20 V' }, { y: 4.8, c: '#F87171', t: 'spec limit 4.80 V', below: true }],
    xlab: 'corner: VIN 9, 12, 16 V × L ±20 % × VFB × divider ±1 % × −40, 25, 85 °C', ylab: 'output: set point ± half the ripple',
    leg: [{ t: '9 V in', c: '#22D3EE' }, { t: '12 V in', c: '#FBBF24' }, { t: '16 V in', c: '#F472B6' }].map((g) => ({ ...g, x: 100, y: 104 })),
  }));
}

// ---------- Figure 3: output ripple against input voltage ----------
{
  const w3 = BK.vsInput({ io: 2, ind: 0, n: 3, ta: 85, corner: 'worst' }, 100), w2 = BK.vsInput({ io: 2, ind: 0, n: 2, ta: 85, corner: 'worst' }, 100), t3 = BK.vsInput({ io: 2, ind: 0, n: 3, ta: 25, corner: 'typ' }, 100);
  const k = (a) => a.ripple.map((v) => v * 1000);
  save(`${slug}-ripple.svg`, chart({
    title: 'Output ripple at 2 A against input voltage', xr: [7, 17], yr: [0, 60], xt: [7, 9, 11, 12, 13, 15, 16, 17], yt: [0, 10, 20, 30, 40, 50, 60],
    xl: (v) => `${v} V`, yl: (v) => `${v} mV`, bands: [[9, 16]],
    series: [{ x: t3.V, y: k(t3), c: '#22D3EE' }, { x: w3.V, y: k(w3), c: '#F472B6' }, { x: w2.V, y: k(w2), c: '#FBBF24', dash: '6 5' }],
    hlines: [{ y: 50, c: '#F87171', t: 'spec limit 50 mV' }],
    xlab: 'input voltage (green: the 9 to 16 V spec range)', ylab: 'ripple, SLVA477: ΔIL/(8 fs C) + ESR ΔIL',
    leg: [{ t: '3 × 22 µF, typical parts', c: '#22D3EE' }, { t: '3 × 22 µF, worst case (L −20 %, C derated, 85 °C)', c: '#F472B6' }, { t: '2 × 22 µF, worst case', c: '#FBBF24' }].map((g) => ({ ...g, x: 100, y: 124 })),
  }));
  console.log('ripple at 16 V: typ', t3.ripple.at(-11), 'worst 3', w3.ripple.at(-11), 'worst 2', w2.ripple.at(-11));
}

// ---------- Figure 4: losses against load current ----------
{
  const l = BK.vsLoad({ vin: 12, ind: 0, n: 3, ta: 25, corner: "worst" }, 140);
  const tot = l.I.map((_, i) => l.hs[i] + l.ls[i] + l.margin[i] + l.dcr[i]);
  const i2 = l.I.reduce((b, x, i) => (Math.abs(x - 2) < Math.abs(l.I[b] - 2) ? i : b), 0);
  save(`${slug}-losses.svg`, chart({
    title: 'Where the heat goes at 12 V in', xr: [0, 3], yr: [0, 1.6], xt: [0, 0.5, 1, 1.5, 2, 2.5, 3], yt: [0, 0.4, 0.8, 1.2, 1.6],
    xl: (v) => `${v} A`, yl: (v) => `${v.toFixed(1)} W`,
    series: [{ x: l.I, y: l.hs, c: '#F472B6' }, { x: l.I, y: l.ls, c: '#22D3EE' }, { x: l.I, y: l.dcr, c: '#A78BFA' }, { x: l.I, y: l.margin, c: '#94A3B8', dash: '4 4' }, { x: l.I, y: tot, c: '#FBBF24', w: 3 }],
    pts: [{ x: 2, y: tot[i2], c: '#FBBF24', t: `${tot[i2].toFixed(2)} W at 2 A`, a: 'end', dx: -10, dy: -10 }],
    xlab: 'load current (L1 DCR at its maximum, RDS(on) at 25 °C)', ylab: 'power (W)',
    leg: [{ t: 'total, with our 2 × margin on the IC', c: '#FBBF24' }, { t: 'L1 DCR loss', c: '#A78BFA' }, { t: 'high side FET conduction', c: '#F472B6' }, { t: 'low side FET conduction', c: '#22D3EE' }, { t: 'our margin (one more copy of the FET loss)', c: '#94A3B8' }].map((g) => ({ ...g, x: 100, y: 70 })),
  }));
  console.log('loss at 2 A', tot[i2], 'eff', l.eff[i2]);
}
console.log('worst', { hi: D.wHi.vHi, lo: D.wLo.vLo, rip: D.wRip.ripple, pk: D.wPk.ipk, tj: D.wTj.tj, rel: D.wRel.release, avail: D.iAvail });
