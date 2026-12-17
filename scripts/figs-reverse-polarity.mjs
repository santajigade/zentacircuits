// Figures for the design walkthrough /designs/reverse-polarity-protection/. Run: node scripts/figs-reverse-polarity.mjs
// Every number comes from src/sim/reverse-polarity.js (datasheet values and the stated models).
import { writeFileSync } from 'node:fs';
import * as RP from '../src/sim/reverse-polarity.js';
import { fmtSI } from '../src/sim/format.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const INK = '#0F172A', RED = '#BE123C', GREY = '#475569', GREEN = '#047857', BLUE = '#1D4ED8';
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };
const mv = (v) => `${(v * 1000).toFixed(1)} mV`;
const svg = (w, h, body) => { const H = h + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const W_ = (d, c = INK, w = 2.5) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linejoin="round"/>`;
const t = (x, y, s, { c = INK, a = 'start', sz = 14, w = 400 } = {}) => `<text x="${x}" y="${y}" ${F} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="${INK}"/>`;
const gnd = (x, y) => W_(`M${x} ${y - 12}V${y}M${x - 16} ${y}H${x + 16}M${x - 10} ${y + 6}H${x + 10}M${x - 4} ${y + 12}H${x + 4}`);
const D = RP.design();

// ---------- Figure 1: the circuit ----------
{
  let b = '';
  // Battery on the left, Q1 P-MOSFET in the + line (drain on the battery side, source on the load side), D1 Zener from the
  // gate (anode) to the source (cathode), R1 gate to ground, load on the right.
  b += `<rect x="40" y="110" width="56" height="110" rx="8" fill="#F8FAFC" stroke="${INK}" stroke-width="2.5"/>` + t(68, 160, '+', { a: 'middle', sz: 22, w: 700, c: RED }) + t(68, 196, '−', { a: 'middle', sz: 22, w: 700 });
  b += t(110, 244, 'Battery', { sz: 13, w: 600 }) + t(110, 262, '9 to 16 V', { sz: 12, c: GREY });
  b += W_('M68 110V70H250') + W_('M330 70H560V128') + W_('M68 220V300H560V212');
  // MOSFET: channel bar under the line, gate below.
  b += W_('M250 70V96M330 70V96') + W_('M250 96H270M310 96H330') + W_('M262 104H318', INK, 3.5) + W_('M262 116H318', INK, 3) + W_('M290 116V150');
  b += `<path d="M297 96l-7 -9l-7 9z" fill="${INK}"/>`;
  b += t(410, 40, 'Q1  SQD90P04-9m4L', { sz: 13, w: 700, c: RED }) + t(244, 92, 'D', { a: 'end', sz: 12, c: GREY }) + t(336, 92, 'S', { sz: 12, c: GREY }) + t(278, 140, 'G', { a: 'end', sz: 12, c: GREY });
  // Body diode: anode at the drain (battery side), cathode at the source (load side), like a series diode.
  b += W_('M250 70V36H270M310 36H330V70', GREY, 1.6) + `<path d="M290 26V46L310 36Z" fill="${GREY}"/>` + W_('M310 26V46', GREY, 2) + t(290, 18, 'body diode', { a: 'middle', sz: 11, c: GREY });
  // D1 Zener from the gate (anode, bottom) up to the source node (cathode, top).
  b += W_('M290 150H390V120') + W_('M390 96V70') + dot(390, 70) + `<path d="M378 120H402L390 100Z" fill="#fff" stroke="${INK}" stroke-width="2"/>` + W_('M376 96H404M376 96L372 92M404 96L408 100', INK, 2.2);
  b += t(410, 116, 'D1', { sz: 13, w: 700, c: RED }) + t(410, 132, 'BZX84-C12', { sz: 11, c: GREY }) + t(410, 146, '12 V clamp', { sz: 11, c: GREY });
  // R1 from gate to ground.
  b += W_('M290 150V180') + `<rect x="279" y="180" width="22" height="56" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>` + W_('M290 236V300') + dot(290, 300) + dot(290, 150);
  b += t(310, 206, 'R1', { sz: 13, w: 700, c: RED }) + t(310, 222, '10 kΩ', { sz: 12, c: GREY });
  // Load.
  b += `<rect x="530" y="128" width="60" height="84" rx="8" fill="#ECFEFF" stroke="${INK}" stroke-width="2.5"/>` + t(560, 166, 'Load', { a: 'middle', sz: 13, w: 700 }) + t(560, 184, '3 A', { a: 'middle', sz: 12, c: GREY });
  b += gnd(430, 322) + dot(430, 300) + W_('M430 300V310');
  b += t(340, 250, `drop ${mv(D.typ.drop)} at 3 A`, { sz: 12, c: GREEN, w: 600 }) + t(340, 266, '(12 V, 25 °C, typical)', { sz: 11, c: GREY });
  b += t(330, 352, 'Reversed battery: the body diode is reverse biased and VGS stays near 0 V, so Q1 stays off.', { a: 'middle', sz: 12, c: GREY });
  save('reverse-polarity-protection-circuit.svg', svg(640, 364, b));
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
  hlines.forEach((hl) => { s += `<path d="M${L} ${Y(hl.y)}H${Rr}" stroke="${hl.c}" stroke-width="1.8" stroke-dasharray="7 5"/><text x="${Rr - 8}" y="${Y(hl.y) - 7}" text-anchor="end" ${M} font-size="11" fill="${hl.c}">${hl.t}</text>`; });
  series.forEach((sr) => { let d = ''; sr.x.forEach((x, i) => (d += `${i ? 'L' : 'M'}${X(x).toFixed(2)} ${Y(sr.y[i]).toFixed(2)}`)); s += `<path d="${d}" fill="none" stroke="${sr.c}" stroke-width="${sr.w ?? 2.4}" clip-path="url(#plot)"${sr.dash ? ` stroke-dasharray="${sr.dash}"` : ''}/>`; });
  pts.forEach((p) => { s += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${p.r ?? 5}" fill="${p.c}"/>`; if (p.t) s += `<text x="${X(p.x) + (p.dx ?? 8)}" y="${Y(p.y) + (p.dy ?? -8)}" ${M} font-size="11" fill="${p.c}" text-anchor="${p.a ?? 'start'}">${p.t}</text>`; });
  leg.forEach((g, i) => { s += `<text x="${g.x ?? L + 12}" y="${(g.y ?? y0 + 20) + i * 18}" text-anchor="${g.a ?? 'start'}" ${F} font-size="12" fill="${g.c}">${g.t}</text>`; });
  s += `<text x="${(L + Rr) / 2}" y="${y0 + h + 40}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${xlab}</text>`;
  s += `<text transform="translate(16 ${y0 + h / 2}) rotate(-90)" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${ylab}</text>`;
  return s + brand(W, H, { dark: true }) + '</svg>';
}

// ---------- Figure 2: the 36 worst case corners ----------
{
  const cs = [...D.corners].sort((a, b) => a.drop - b.drop);
  const col = (c) => (c.ta === 85 ? '#F472B6' : c.ta === 25 ? '#FBBF24' : '#22D3EE');
  const pts = cs.map((c, i) => ({ x: i + 1, y: c.drop * 1000, c: col(c), r: c.worst ? 5.5 : 4 }));
  const w = cs[cs.length - 1];
  pts.push({ x: cs.length, y: w.drop * 1000, c: '#FFFFFF', r: 2, t: `worst ${mv(w.drop)} (${w.vin} V, ${w.ta} °C, max RDS)`, a: 'end', dx: -10, dy: -10 });
  save('reverse-polarity-protection-corners.svg', chart({
    title: 'Drop at 3 A over all 36 corners, sorted', xr: [0, 37], yr: [0, 120], xt: [1, 6, 12, 18, 24, 30, 36], yt: [0, 20, 40, 60, 80, 100, 120],
    xl: (v) => String(v), yl: (v) => `${v} mV`, pts, hlines: [{ y: 100, c: '#F87171', t: 'spec limit 100 mV' }],
    xlab: 'corner, sorted by drop: 9, 12, 16 V × 3 ambients × RDS(on) typ or max × Zener min or max', ylab: 'drop across Q1 (mV)',
    leg: [{ t: '−40 °C ambient', c: '#22D3EE' }, { t: '25 °C ambient', c: '#FBBF24' }, { t: '85 °C ambient', c: '#F472B6' }, { t: 'large dots: max RDS(on) parts', c: '#CBD5E1' }].map((g) => ({ ...g, y: 140 })),
  }));
}

// ---------- Figure 3: the three options at 3 A and 85 °C ----------
{
  const W = 720, H = 360, L = 200, R = 680;
  const rows = D.opts.map((o) => ({ ...o, name: RP.MODE_NAME[o.mode] }));
  const X = (p) => L + (p / 3.2) * (R - L);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="28" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">Heat in the protection part at 3 A, 85 °C ambient, 12 V in</text>`;
  s += `<g stroke="#1E293B">${[0, 0.5, 1, 1.5, 2, 2.5, 3].map((v) => `<path d="M${X(v)} 52V280"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${[0, 0.5, 1, 1.5, 2, 2.5, 3].map((v) => `<text x="${X(v)}" y="298" text-anchor="middle">${v} W</text>`).join('')}</g>`;
  rows.forEach((r, i) => {
    const y = 72 + i * 70, c = r.ok ? '#34D399' : '#F87171';
    s += `<text x="${L - 12}" y="${y + 18}" text-anchor="end" ${F} font-size="14" font-weight="600" fill="#FFFFFF">${r.name}</text>`;
    s += `<rect x="${L}" y="${y}" width="${Math.max(3, X(r.P) - L)}" height="28" rx="4" fill="${c}"/>`;
    const inside = X(r.P) > R - 200, tx = inside ? L + 10 : X(r.P) + 8;
    s += `<text x="${tx}" y="${y + 13}" ${M} font-size="11" fill="${inside ? '#0F172A' : '#E2E8F0'}">${fmtSI(r.P, 'W')}, drop ${fmtSI(r.drop, 'V')}</text>`;
    s += `<text x="${tx}" y="${y + 25}" ${M} font-size="11" fill="${inside ? '#0F172A' : c}">TJ ${r.tj.toFixed(1)} °C of ${r.tjMax} °C max</text>`;
  });
  s += `<text x="${W / 2}" y="322" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">power = 3 A × drop; TJ = 85 °C + power × RthJA (datasheet RthJA; worst case parts)</text>`;
  save('reverse-polarity-protection-options.svg', s + brand(W, H, { dark: true }) + '</svg>');
}

// ---------- Figure 4: drop against input voltage (gate drive) ----------
{
  const p = { mode: 'pmos', il: 3, ta: 85, r1: RP.R1_CHOSEN };
  const c = RP.dropVsInput(p, 128);
  save('reverse-polarity-protection-drop-input.svg', chart({
    title: 'Drop at 3 A against battery voltage, 85 °C ambient', xr: [3, 35], yr: [0, 200], xt: [5, 9, 12, 16, 20, 25, 30, 35], yt: [0, 50, 100, 150, 200],
    xl: (v) => `${v} V`, yl: (v) => `${v} mV`, bands: [[9, 16]],
    series: [{ x: c.V, y: c.typ.map((v) => v * 1000), c: '#22D3EE' }, { x: c.V, y: c.max.map((v) => v * 1000), c: '#F472B6', dash: '6 5' }],
    hlines: [{ y: 100, c: '#F87171', t: 'spec limit 100 mV' }],
    xlab: 'battery voltage (green: the 9 to 16 V spec range; above 12 V the Zener holds the gate drive)', ylab: 'drop across Q1 (mV)',
    leg: [{ t: 'typical parts', c: '#22D3EE', x: 470 }, { t: 'worst case parts', c: '#F472B6', x: 470 }],
  }));
  const at = (v) => RP.steady({ ...p, vin: v, worst: true }).drop;
  console.log('worst drop at 5 V', at(5), 'at 4 V', at(4), 'at 9 V', at(9));
}
console.log('typ', D.typ.drop, 'worst', D.worst, 'hot', D.hot.tj, 'r1c', D.r1c, 'opts', D.opts);
