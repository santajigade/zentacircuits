// Figures for the multiplexer article (14 Dec 2026). The gate drawing follows MUX_NETS in src/sim/logic.js, every
// timing trace comes from muxTiming, and the delay chart uses TI datasheet values (CD74HC151 SCHS150D, SN74HC157
// SCLS113F). Run: node scripts/figs-multiplexer.mjs
import { writeFileSync } from 'node:fs';
import { MUX_NETS, evalMux, muxTiming, FAMILIES } from '../src/sim/logic.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"', K = '#0F172A', RED = '#BE123C';
const svg = (w, h, body) => { const H = h + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const T = (x, y, s, c = K, sz = 14, a = 'middle', f = F, w = 400) => `<text x="${x}" y="${y}" ${f} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const sym = (s, x, y, h) => {
  const t = h / 2;
  const d = s === 'and' ? `M${x} ${y - t}H${x + 70 - t}A${t} ${t} 0 0 1 ${x + 70 - t} ${y + t}H${x}Z` : `M${x} ${y - t}Q${x + 45} ${y - t} ${x + 70} ${y}Q${x + 45} ${y + t} ${x} ${y + t}Q${x + 14} ${y} ${x} ${y - t}Z`;
  return `<path d="${d}" fill="#FFF1F2" stroke="${K}" stroke-width="2.5"/>`;
};
const offs = (n) => (n === 2 ? [-10, 10] : n === 3 ? [-14, 0, 14] : [-36, -12, 12, 36]);

// Figure 1: 4 to 1 mux at gate level, with the function table.
{
  const net = MUX_NETS.M4, bus = { I0: 60, I1: 90, I2: 120, I3: 150, S1: 200, nS1: 240, S0: 290, nS0: 330 };
  const gy = { a0: 70, a1: 130, a2: 190, a3: 250, Y: 160 }, AX = 390, OX = 560;
  let s = '';
  const low = {};
  net.gates.filter((g) => g[1] !== 'NOT').forEach(([id, , src]) => src.forEach((q, k) => { if (bus[q]) low[q] = Math.max(low[q] ?? 0, gy[id] + offs(src.length)[k]); }));
  Object.entries(bus).forEach(([k, x]) => { const top = k.startsWith('n') ? 44 : 36; s += `<path d="M${x} ${top}V${low[k]}" stroke="${K}" stroke-width="2"/>`; if (!k.startsWith('n')) s += T(x, top - 6, k, k.startsWith('S') ? RED : K, 13, 'middle', F, 600); });
  [['S1', 'nS1'], ['S0', 'nS0']].forEach(([a, b]) => { const x = bus[a]; s += `<path d="M${x} 44H${x + 8}" stroke="${K}" stroke-width="2"/><circle cx="${x}" cy="44" r="2.8" fill="${K}"/><path d="M${x + 8} 36L${x + 24} 44L${x + 8} 52Z" fill="#FFF1F2" stroke="${K}" stroke-width="2"/><circle cx="${x + 28}" cy="44" r="4" fill="#fff" stroke="${K}" stroke-width="2"/><path d="M${x + 32} 44H${bus[b]}" stroke="${K}" stroke-width="2"/>`; s += T(bus[b] + 5, 41, b === 'nS1' ? 'S1′' : 'S0′', '#475569', 11, 'start', M); });
  net.gates.filter((g) => g[1] !== 'NOT').forEach(([id, type, src]) => {
    const o = offs(src.length), gx = type === 'OR' ? OX : AX;
    src.forEach((q, k) => {
      const yy = gy[id] + o[k];
      if (bus[q]) { s += `<path d="M${bus[q]} ${yy}H${type === 'OR' ? gx + 6 : gx}" fill="none" stroke="${K}" stroke-width="2"/><circle cx="${bus[q]}" cy="${yy}" r="2.8" fill="${K}"/>`; return; }
      const sy = gy[q], mx = Math.abs(sy - yy) < 40 ? 515 : 490;
      s += `<path d="M${AX + 70} ${sy}H${mx}V${yy}H${OX + 6}" fill="none" stroke="${K}" stroke-width="2"/>`;
    });
    s += sym(type === 'OR' ? 'or' : 'and', gx, gy[id], type === 'OR' ? 92 : 48) + T(gx + 30, gy[id] + 4, type === 'OR' ? 'OR' : id, '#475569', 11, 'middle', M);
  });
  s += `<path d="M${OX + 70} ${gy.Y}H${OX + 100}" stroke="${K}" stroke-width="2"/>` + T(OX + 106, gy.Y + 5, 'Y', RED, 16, 'start', F, 600);
  // Function table
  const tx = 545, ty = 222;
  s += `<rect x="${tx}" y="${ty}" width="186" height="126" rx="10" fill="#F8FAFC" stroke="#E2E8F0"/>`;
  ['S1', 'S0', 'Y'].forEach((c, i) => (s += T(tx + 34 + i * 58, ty + 22, c, '#475569', 13, 'middle', M)));
  s += `<path d="M${tx + 10} ${ty + 30}H${tx + 176}" stroke="#CBD5E1"/>`;
  for (let k = 0; k < 4; k++) [k >> 1, k & 1, `I${k}`].forEach((b, i) => (s += T(tx + 34 + i * 58, ty + 50 + k * 22, b, i === 2 ? RED : K, 13, 'middle', M)));
  s += T(60, 330, 'Y = S1′S0′·I0 + S1′S0·I1 + S1S0′·I2 + S1S0·I3', K, 14, 'start', M);
  writeFileSync(out + 'multiplexer-4-to-1-gates.svg', svg(750, 374, T(375, 22, '4 to 1 multiplexer: four 3 input AND gates, one 4 input OR gate', K, 15, 'middle', F, 600) + `<g transform="translate(0 24)">${s}</g>`));
}

// Dark timing chart of chosen nodes from muxTiming.
function timingChart({ type, data, fam = '74HC', skew = 0, rows, title, file, note }) {
  const tpd = FAMILIES[fam].tpd, r = muxTiming({ type, data, tpd, skew: skew * tpd }), W = 720, L = 70, R = 700, top = 50, rh = 32, H = top + rows.length * rh + 66;
  const n = r.t.length - 1, Tend = r.t[n], X = (i) => L + (i / n) * (R - L);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/><text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  const states = Math.round(Tend / r.hold);
  s += `<g stroke="#1E293B">${Array.from({ length: states + 1 }, (_, k) => `<path d="M${X((k * r.hold / Tend) * n).toFixed(1)} ${top - 6}V${top + rows.length * rh}"/>`).join('')}</g>`;
  rows.forEach((k, ri) => {
    const d = r.sig[k], yh = top + ri * rh + 6, yl = top + ri * rh + rh - 8, isOut = k === 'Y', isIn = r.ins.includes(k);
    let p = `M${L} ${d[0] ? yh : yl}`, prev = d[0];
    for (let i = 1; i <= n; i++) if (d[i] !== prev) { p += `H${X(i).toFixed(1)}V${d[i] ? yh : yl}`; prev = d[i]; }
    p += `H${R}`;
    s += `<path d="${p}" fill="none" stroke="${isOut ? '#FBBF24' : isIn ? '#A78BFA' : '#22D3EE'}" stroke-width="${isOut ? 2.6 : 2}"/><text x="${L - 10}" y="${(yh + yl) / 2 + 4}" text-anchor="end" ${M} font-size="12" fill="${isOut ? '#FBBF24' : '#94A3B8'}">${k}</text>`;
  });
  for (let g = 0; g <= 4; g++) s += `<text x="${L + (g * (R - L)) / 4}" y="${top + rows.length * rh + 18}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${Math.round((Tend * g) / 4 * 1e9)} ns</text>`;
  s += `<text x="${L}" y="${H - 14}" ${M} font-size="11" fill="#94A3B8">${note(r, tpd)}</text>${brand(W, H, { dark: true })}</svg>`;
  writeFileSync(out + file, s);
  return { r, W, H };
}
// Figure 2: the static 1 hazard of the plain 2 to 1 mux, I0 = I1 = 1, 74HC delays.
const f2 = timingChart({ type: 'M2', data: [1, 1], rows: ['S', 'nS', 'a0', 'a1', 'Y'], title: '2 to 1 mux, I0 = I1 = 1, 8 ns per gate: Y dips each time S falls', file: 'multiplexer-hazard-timing.svg',
  note: (r, tpd) => `${r.glitches} glitches in ${r.cycles} select cycles, each ${Math.round(r.minPulse * 1e9)} ns wide (one gate delay)` });
// Figure 3: the same inputs with the consensus term I0·I1 added.
const f3 = timingChart({ type: 'M2H', data: [1, 1], rows: ['S', 'nS', 'a0', 'a1', 'a2', 'Y'], title: 'Same mux with the cover term a2 = I0·I1: Y holds at 1', file: 'multiplexer-hazard-free-timing.svg',
  note: (r) => `${r.glitches} glitches: a2 stays high while a0 and a1 hand over` });

// Figure 4: datasheet propagation delays at VCC = 4.5 V.
{
  const rows = [
    ['74HC151 data to Y', 14, 34, 43], ['74HC151 select to Y', 15, 37, 46], ['74HC151 enable to Y', 11, 28, 35],
    ['74HC157 data to Y', 13, 25, 38], ['74HC157 select to Y', 18, 25, 38], ['74HC157 strobe to Y', 16, 23, 34],
  ];
  const W = 720, L = 190, R = 680, top = 64, bh = 13, gap = 46, H = top + rows.length * gap + 74, X = (v) => L + (v / 50) * (R - L);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/><text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">Propagation delay at VCC = 4.5 V (TI datasheets)</text>`;
  [['#22D3EE', 'typical'], ['#FBBF24', 'max at 25 °C'], ['#F87171', 'max, −40 to 85 °C']].forEach(([c, l], i) => (s += `<rect x="${L + i * 160}" y="38" width="12" height="12" fill="${c}"/><text x="${L + i * 160 + 18}" y="48" ${F} font-size="12" fill="#CBD5E1">${l}</text>`));
  for (let v = 0; v <= 50; v += 10) s += `<path d="M${X(v)} ${top - 4}V${top + rows.length * gap - 8}" stroke="#1E293B"/><text x="${X(v)}" y="${top + rows.length * gap + 8}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${v} ns</text>`;
  rows.forEach(([name, ...v], i) => {
    const y = top + i * gap;
    s += `<text x="${L - 10}" y="${y + 18}" text-anchor="end" ${F} font-size="12" fill="#E2E8F0">${name}</text>`;
    ['#22D3EE', '#FBBF24', '#F87171'].forEach((c, k) => (s += `<rect x="${L}" y="${y + k * bh}" width="${X(v[k]) - L}" height="${bh - 2}" fill="${c}"/><text x="${X(v[k]) + 5}" y="${y + k * bh + 10}" ${M} font-size="10" fill="#CBD5E1">${v[k]}</text>`));
  });
  s += `<text x="${L}" y="${H - 36}" ${M} font-size="11" fill="#94A3B8">151 typical at 5 V, 15 pF; 157 typical at 4.5 V, 50 pF; all max at 50 pF</text>${brand(W, H, { dark: true })}</svg>`;
  writeFileSync(out + 'multiplexer-74hc-delays.svg', s);
  console.log('delay chart', W, H);
}
console.log('fig1 750 x 400; fig2', f2.W, f2.H, f2.r.glitches, f2.r.minPulse, '; fig3', f3.W, f3.H, f3.r.glitches);
