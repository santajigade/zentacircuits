// Figures and numbers for the BLDC motor article (17 Dec 2026).
// Run: node scripts/figs-bldc.mjs
// Every curve and number comes from the BLDC mode of src/sim/inverter.js at the lab defaults unless noted:
// 24 V, duty 0.8, ke 0.02 V·s/rad per phase, R 0.5 Ω, L 0.05 mH, load 0.05 N·m, 4 pole pairs.
import { writeFileSync } from 'node:fs';
import * as I from '../src/sim/inverter.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const INK = '#0F172A', RED = '#BE123C', GREY = '#475569';
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };

// ---------- helpers ----------
const svg = (w, hh, body) => { const H = hh + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const W_ = (dd, c = INK, w = 2.5) => `<path d="${dd}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linejoin="round"/>`;
const t = (x, y, s, { c = INK, a = 'start', sz = 13, w = 400 } = {}) => `<text x="${x}" y="${y}" ${F} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="${INK}"/>`;

// ---------- dark chart helper ----------
function chart({ title, xr, yr, xt, yt, xl, yl, series = [], bars = [], marks = [], xlab, ylab, h = 300, leg = [], dots = [], L = 84 }) {
  const W = 720, Rr = 696, y0 = 48, H = h + 116;
  const X = (v) => L + ((v - xr[0]) / (xr[1] - xr[0])) * (Rr - L), Y = (v) => y0 + h - ((v - yr[0]) / (yr[1] - yr[0])) * h;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><defs><clipPath id="plot"><rect x="${L}" y="${y0 - 2}" width="${Rr - L}" height="${h + 4}"/></clipPath></defs><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="28" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  s += `<g stroke="#1E293B">${xt.map((v) => `<path d="M${X(v)} ${y0}V${y0 + h}"/>`).join('')}${yt.map((v) => `<path d="M${L} ${Y(v)}H${Rr}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${xt.map((v) => `<text x="${X(v)}" y="${y0 + h + 17}" text-anchor="middle">${xl(v)}</text>`).join('')}${yt.map((v) => `<text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${yl(v)}</text>`).join('')}</g>`;
  bars.forEach((b) => { s += `<rect x="${(X(b.x) + (b.dx ?? 0) - b.w / 2).toFixed(2)}" y="${Y(Math.min(b.y, yr[1])).toFixed(2)}" width="${b.w}" height="${(Y(yr[0]) - Y(Math.min(b.y, yr[1]))).toFixed(2)}" fill="${b.c}"/>`; });
  marks.forEach((m) => { if (m.x !== undefined) s += `<path d="M${X(m.x)} ${y0}V${y0 + h}" stroke="${m.c ?? '#64748B'}" stroke-dasharray="4 4"/><text x="${X(m.x) + (m.left ? -5 : 5)}" y="${y0 + (m.ty ?? 14)}" ${M} font-size="11" fill="${m.c ?? '#CBD5E1'}" text-anchor="${m.left ? 'end' : 'start'}">${m.t}</text>`; else s += `<path d="M${L} ${Y(m.y)}H${Rr}" stroke="${m.c ?? '#475569'}" stroke-dasharray="${m.solid ? '' : '4 4'}"/>`; });
  series.forEach((sr) => { let p = ''; sr.x.forEach((x, i) => (p += `${i ? 'L' : 'M'}${X(x).toFixed(2)} ${Y(sr.y[i]).toFixed(2)}`)); s += `<path d="${p}" fill="none" stroke="${sr.c}" stroke-width="${sr.w ?? 2.4}" clip-path="url(#plot)"${sr.dash ? ` stroke-dasharray="${sr.dash}"` : ''}/>`; });
  dots.forEach((q) => { s += `<circle cx="${X(q.x)}" cy="${Y(q.y)}" r="6" fill="${q.c}"/><text x="${X(q.x) + (q.left ? -10 : 10)}" y="${Y(q.y) + (q.dy ?? -8)}" ${F} font-size="13" font-weight="600" fill="${q.c}" text-anchor="${q.left ? 'end' : 'start'}">${q.t}</text>`; });
  leg.forEach((g, i) => { s += `<text x="${g.x ?? Rr - 10}" y="${(g.y ?? y0 + 20) + i * 18}" text-anchor="${g.a ?? 'end'}" ${F} font-size="12" fill="${g.c}">${g.t}</text>`; });
  s += `<text x="${(L + Rr) / 2}" y="${y0 + h + 40}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${xlab}</text>`;
  s += `<text transform="translate(16 ${y0 + h / 2}) rotate(-90)" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${ylab}</text>`;
  return s + brand(W, H, { dark: true }) + '</svg>';
}


// ---------- Figure 1: six switch bridge, Y connected motor and Hall sensors ----------
{
  const sw = (x, y, name) => `<rect x="${x - 16}" y="${y - 20}" width="32" height="40" rx="5" fill="#F8FAFC" stroke="${INK}" stroke-width="2.5"/>` + t(x, y + 5, name, { a: 'middle', sz: 12, w: 600 });
  let b = '';
  b += W_('M40 50H420M40 330H420') + t(40, 38, '+Vdc', { c: RED, w: 600 }) + t(40, 352, '0 V', { c: GREY });
  const xs = [140, 240, 340], ph = ['A', 'B', 'C'], cols = ['#B45309', '#0E7490', '#BE185D'];
  xs.forEach((x, k) => {
    b += W_(`M${x} 50V110M${x} 150V230M${x} 270V330`) + sw(x, 130, `Q${2 * k + 1}`) + sw(x, 250, `Q${2 * k + 2}`) + dot(x, 50) + dot(x, 330) + dot(x, 190);
    b += W_(`M${x} 190H${x + 26}`) + t(x + 30, 186 + 0, '', {});
  });
  // phase wires to the motor
  b += W_('M166 190V400H520V300', cols[0], 2.5) + W_('M266 190V385H560V300', cols[1], 2.5) + W_('M366 190V370H600V300', cols[2], 2.5);
  b += t(160, 212, 'A', { c: cols[0], w: 700, a: 'end' }) + t(260, 212, 'B', { c: cols[1], w: 700, a: 'end' }) + t(360, 212, 'C', { c: cols[2], w: 700, a: 'end' });
  // motor: circle with Y connected windings
  b += `<circle cx="560" cy="210" r="92" fill="#FFF7ED" stroke="${INK}" stroke-width="2.5"/>`;
  const coil = (x0, y0, x1, y1, c) => { const n = 4, dx = (x1 - x0) / n, dy = (y1 - y0) / n; let d = `M${x0} ${y0}`; for (let i = 0; i < n; i++) d += `q${dx / 2 - dy / 2} ${dy / 2 + dx / 2} ${dx} ${dy}`; return W_(d, c, 2.4); };
  b += coil(520, 300, 548, 230, cols[0]) + coil(560, 300, 560, 228, cols[1]) + coil(600, 300, 572, 230, cols[2]);
  b += W_('M548 230L560 214M560 228V214M572 230L560 214') + dot(560, 214) + t(572, 200, 'star point', { c: GREY, sz: 11 });
  // rotor magnet
  b += `<rect x="530" y="140" width="60" height="22" rx="4" fill="${RED}"/><rect x="560" y="140" width="30" height="22" rx="4" fill="#1D4ED8"/>` + t(545, 156, 'N', { a: 'middle', c: '#FFF', w: 700, sz: 12 }) + t(575, 156, 'S', { a: 'middle', c: '#FFF', w: 700, sz: 12 });
  // Hall sensors
  [[488, 150], [560, 112], [632, 150]].forEach(([x, y], k) => { b += `<rect x="${x - 13}" y="${y - 9}" width="26" height="18" rx="3" fill="#ECFDF5" stroke="#047857" stroke-width="2"/>` + t(x, y + 4, `H${k + 1}`, { a: 'middle', sz: 10, c: '#047857', w: 700 }); });
  b += W_('M560 103V70H700M488 141V60H700M632 141V80H700', '#047857', 1.8);
  b += `<rect x="700" y="40" width="110" height="70" rx="8" fill="#ECFDF5" stroke="#047857" stroke-width="2.2"/>` + t(755, 68, 'Controller', { a: 'middle', w: 600, c: '#047857' }) + t(755, 88, '6 step table', { a: 'middle', sz: 11, c: GREY });
  b += W_('M755 110V160', '#047857', 1.8) + t(755, 178, '6 gate signals', { a: 'middle', sz: 11, c: GREY }) + t(755, 194, 'to Q1 to Q6', { a: 'middle', sz: 11, c: GREY });
  b += t(664, 280, 'BLDC motor', { w: 600 }) + t(664, 298, 'Y connected', { c: GREY, sz: 11 });
  b += t(40, 440, 'Two phases conduct at a time: one high side switch and one low side switch in different legs.', { c: GREY, sz: 12 });
  save('bldc-motor-drive.svg', svg(830, 452, b));
}

// ---------- Figure 2: Hall signals, back EMF and phase currents over two electrical cycles ----------
{
  const W0 = I.bldcWindow({}, 2), r = W0.run, n = r.t.length, T = r.t[n - 1];
  const W = 720, L = 84, Rr = 696, H = 600;
  const X = (k) => L + (r.t[k] / T) * (Rr - L);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="28" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">Hall signals, back EMF and phase currents (lab defaults, ${W0.ws.toFixed(1)} rad/s)</text>`;
  const cols = ['#FBBF24', '#22D3EE', '#F472B6'];
  const path = (f, Y, st = 1) => { let d = ''; for (let k = 0; k < n; k += st) d += `${k ? 'L' : 'M'}${X(k).toFixed(1)} ${Y(f(k)).toFixed(1)}`; return d; };
  // Hall lanes
  const hs = [r.ha, r.hb, r.hc];
  hs.forEach((h, j) => { const y0 = 70 + j * 34, Y = (v) => y0 + 20 - v * 18; s += `<path d="M${L} ${y0 + 20}H${Rr}" stroke="#1E293B"/><path d="${path((k) => h[k], Y)}" fill="none" stroke="${cols[j]}" stroke-width="2"/><text x="${L - 8}" y="${y0 + 16}" ${M} font-size="11" fill="${cols[j]}" text-anchor="end">H${j + 1}</text>`; });
  // EMF panel
  const ey0 = 190, eh = 150, epk = 12, Ye = (v) => ey0 + eh / 2 - (v / epk) * (eh / 2);
  s += `<rect x="${L}" y="${ey0}" width="${Rr - L}" height="${eh}" fill="none" stroke="#1E293B"/><path d="M${L} ${ey0 + eh / 2}H${Rr}" stroke="#334155"/>`;
  [r.eb, r.ec, r.ea].forEach((e, j) => (s += `<path d="${path((k) => e[k], Ye)}" fill="none" stroke="${[cols[1], cols[2], cols[0]][j]}" stroke-width="${j === 2 ? 2.6 : 1.4}" stroke-opacity="${j === 2 ? 1 : 0.6}"/>`));
  s += `<g ${M} font-size="11" fill="#94A3B8" text-anchor="end"><text x="${L - 7}" y="${Ye(10) + 4}">+10 V</text><text x="${L - 7}" y="${Ye(0) + 4}">0</text><text x="${L - 7}" y="${Ye(-10) + 4}">−10 V</text></g>`;
  s += `<text x="${L + 8}" y="${ey0 + 16}" ${F} font-size="12" fill="#E2E8F0">back EMF: ea bold, eb and ec thin</text>`;
  // current panel
  const iy0 = 370, ih = 150, ipk = 2, Yi = (v) => iy0 + ih / 2 - (v / ipk) * (ih / 2);
  s += `<rect x="${L}" y="${iy0}" width="${Rr - L}" height="${ih}" fill="none" stroke="#1E293B"/><path d="M${L} ${iy0 + ih / 2}H${Rr}" stroke="#334155"/>`;
  [r.ib, r.ic, r.ia].forEach((e, j) => (s += `<path d="${path((k) => e[k], Yi)}" fill="none" stroke="${[cols[1], cols[2], cols[0]][j]}" stroke-width="${j === 2 ? 2.6 : 1.4}" stroke-opacity="${j === 2 ? 1 : 0.6}"/>`));
  s += `<g ${M} font-size="11" fill="#94A3B8" text-anchor="end"><text x="${L - 7}" y="${Yi(2) + 4}">+2 A</text><text x="${L - 7}" y="${Yi(0) + 4}">0</text><text x="${L - 7}" y="${Yi(-2) + 4}">−2 A</text></g>`;
  s += `<text x="${L + 8}" y="${iy0 + 16}" ${F} font-size="12" fill="#E2E8F0">phase currents: ia bold, ib and ic thin</text>`;
  const per = 1 / W0.fe;
  s += `<g ${M} font-size="11" fill="#94A3B8" text-anchor="middle">${[0, 0.5, 1, 1.5, 2].map((c) => `<text x="${L + ((c * per) / T) * (Rr - L)}" y="${iy0 + ih + 17}">${c}</text>`).join('')}</g>`;
  s += `<text x="${(L + Rr) / 2}" y="${iy0 + ih + 40}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">electrical cycles (one cycle = ${(per * 1e3).toFixed(3)} ms)</text>`;
  save('bldc-motor-waveforms.svg', s + brand(W, H, { dark: true }) + '</svg>');
  console.log('window', W0.ws, W0.fe, 'max ia', Math.max(...r.ia), 'ea pk', Math.max(...r.ea));
}

// ---------- Figure 3: speed against load torque for three phase inductances ----------
{
  const th = I.bldcTheory({}), sets = [[0.05e-3, '#22D3EE'], [0.2e-3, '#FBBF24'], [0.5e-3, '#F472B6']];
  const series = sets.map(([L, c]) => { const cv = I.bldcCurve({ L }, 13); return { x: cv.map((p) => p.T), y: cv.map((p) => p.w), c, w: 2.4 }; });
  series.push({ x: [0, th.stall], y: [th.w0, 0], c: '#CBD5E1', w: 1.3, dash: '6 5' });
  const d = I.bldcWindow({});
  save('bldc-motor-speed-torque.svg', chart({
    title: 'Speed against load torque, 24 V at 80 % duty (lab, speed held at each point)', xr: [0, 0.8], yr: [0, 500], xt: [0, 0.2, 0.4, 0.6, 0.8], yt: [0, 100, 200, 300, 400, 500],
    xl: (v) => `${v}`, yl: (v) => `${v}`, xlab: 'shaft torque in N·m', ylab: 'speed in rad/s', series,
    leg: [{ c: '#22D3EE', t: 'L = 0.05 mH' }, { c: '#FBBF24', t: 'L = 0.2 mH' }, { c: '#F472B6', t: 'L = 0.5 mH' }, { c: '#CBD5E1', t: 'dashed: DC motor formula' }, { c: '#34D399', t: `dot: lab default, ${d.ws.toFixed(1)} rad/s at 0.05 N·m` }],
    dots: [{ x: 0.05 + I.BL.B * d.ws, y: d.ws, c: '#34D399', t: '' }],
  }));
}
