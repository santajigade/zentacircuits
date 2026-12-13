// Figures for the half adder and full adder articles (13 Dec 2026). Gate drawings follow the ADDER_NETS in
// src/sim/logic.js and every timing trace comes from the lab engine. Run: node scripts/figs-adders.mjs
import { writeFileSync } from 'node:fs';
import { GATES, ADDER_NETS, evalAdder, adderTiming, adderDepth, FAMILIES } from '../src/sim/logic.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"', K = '#0F172A', RED = '#BE123C';
const svg = (w, h, body) => { const H = h + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const T = (x, y, s, c = K, sz = 14, a = 'middle', f = F, w = 400) => `<text x="${x}" y="${y}" ${f} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const sym = (s, bubble, x, y, h) => {
  const t = h / 2; let d;
  if (s === 'and') d = `M${x} ${y - t}H${x + 70 - t}A${t} ${t} 0 0 1 ${x + 70 - t} ${y + t}H${x}Z`;
  else d = `M${x} ${y - t}Q${x + 45} ${y - t} ${x + 70} ${y}Q${x + 45} ${y + t} ${x} ${y + t}Q${x + 14} ${y} ${x} ${y - t}Z`;
  let o = `<path d="${d}" fill="#FFF1F2" stroke="${K}" stroke-width="2.5"/>`;
  if (s === 'xor') o += `<path d="M${x - 10} ${y - t}Q${x + 4} ${y} ${x - 10} ${y + t}" fill="none" stroke="${K}" stroke-width="2.5"/>`;
  if (bubble) o += `<circle cx="${x + 75}" cy="${y}" r="5" fill="#fff" stroke="${K}" stroke-width="2.5"/>`;
  return o;
};
const inX = (s, x) => (s === 'or' || s === 'xor' ? x + 6 : x);

// Draws an adder network as a gate diagram at offset (ox, oy). Inputs run on vertical bus lines; gates tap them.
const LAYOUT = { HA: { A: [-1, -12], B: [1, 12] }, HAN: { A: [-1, -12], B: [1, 12] }, FA: { A: [-1, -12], B: [-1, 12], Cin: [0.05, 0] } };
function netDiagram(type, ox, oy, { colW = 150, rowH = 70, tags = {} } = {}) {
  const net = ADDER_NETS[type], pos = {}, colX = (c) => ox + 150 + c * colW, rowY = (r) => oy + 120 + r * rowH;
  let s = '';
  const bus = {};
  net.ins.forEach((k, i) => { const [r, d] = LAYOUT[type][k]; pos[k] = [ox + 50, rowY(r) + d]; bus[k] = ox + 78 + 16 * i; });
  net.gates.forEach(([id, ty, , , c, r]) => (pos[id] = [colX(c) + 70 + (GATES[ty].bubble ? 10 : 0), rowY(r)]));
  net.ins.forEach((k) => (s += `<path d="M${pos[k][0]} ${pos[k][1]}H${bus[k]}" stroke="${K}" stroke-width="2"/>`));
  net.gates.forEach(([id, ty, a, b, c, r]) => {
    const gx = colX(c), gy = rowY(r), sy = GATES[ty].sym;
    [[a, gy - 12], [b, gy + 12]].forEach(([src, yy], k) => {
      const [sx, py] = pos[src];
      if (net.ins.includes(src)) { s += `<path d="M${bus[src]} ${py}V${yy}H${inX(sy, gx)}" fill="none" stroke="${K}" stroke-width="2"/>`; if (yy !== py) s += `<circle cx="${bus[src]}" cy="${yy}" r="2.8" fill="${K}"/>`; return; }
      const mx = gx - 18 - (k ? 0 : 9);
      s += `<path d="M${sx} ${py}H${mx}V${yy}H${inX(sy, gx)}" fill="none" stroke="${K}" stroke-width="2"/>`;
    });
  });
  // Junction dots where one gate output feeds two places.
  const uses = {}; net.gates.forEach(([, , a, b]) => [a, b].forEach((x) => (uses[x] = (uses[x] || 0) + 1)));
  net.gates.forEach(([id]) => { if ((uses[id] || 0) + (Object.values(net.outs).includes(id) ? 1 : 0) > 1 && !Object.values(net.outs).includes(id)) { const g = net.gates.filter((q) => q[2] === id || q[3] === id); const xs = g.map((q) => colX(q[4]) - 18 - (q[2] === id && q[3] !== id ? 9 : 0)); s += `<circle cx="${Math.min(...xs)}" cy="${pos[id][1]}" r="2.8" fill="${K}"/>`; } });
  net.gates.forEach(([id, ty, , , c, r]) => { s += sym(GATES[ty].sym, !!GATES[ty].bubble, colX(c), rowY(r), 44) + T(colX(c) + 30, rowY(r) + 4, ty, '#475569', 10, 'middle', M) + T(colX(c) + 35, rowY(r) - 29, tags[id] ?? id, '#64748B', 11, 'middle', M); });
  const right = Math.max(...Object.values(net.outs).map((id) => pos[id][0])) + 40;
  for (const id of new Set(Object.values(net.outs))) { const [lx, ly] = pos[id]; s += `<path d="M${lx} ${ly}H${right}" stroke="${K}" stroke-width="2"/>` + T(right + 8, ly + 5, id, RED, 15, 'start', F, 600); }
  net.ins.forEach((k) => (s += T(pos[k][0] - 10, pos[k][1] + 5, k, K, 15, 'end', F, 600)));
  return { s, right };
}
// Truth table block: inputs, then carry and sum, computed from the network.
function truthBlock(type, x, y) {
  const net = ADDER_NETS[type], n = net.n, cols = [...net.ins, net.outs.C, 'S'], cw = 44;
  let s = `<rect x="${x - 10}" y="${y - 24}" width="${cols.length * cw + 20}" height="${(1 << n) * 22 + 40}" rx="10" fill="#F8FAFC" stroke="#E2E8F0"/>`;
  cols.forEach((c, i) => (s += T(x + cw / 2 + i * cw, y, c, '#475569', 13, 'middle', M)));
  s += `<path d="M${x} ${y + 7}H${x + cols.length * cw}" stroke="#CBD5E1"/><path d="M${x + n * cw} ${y - 14}V${y + (1 << n) * 22 + 8}" stroke="#CBD5E1"/>`;
  for (let k = 0; k < 1 << n; k++) {
    const xs = Array.from({ length: n }, (_, i) => (k >> (n - 1 - i)) & 1), v = evalAdder(net, xs);
    [...xs, v[net.outs.C], v[net.outs.S]].forEach((b, i) => (s += T(x + cw / 2 + i * cw, y + 26 + k * 22, b, i >= n ? (b ? RED : K) : K, 13, 'middle', M)));
  }
  return s;
}

// Dark timing chart of selected nodes from adderTiming.
function timingChart(type, fam, title, rowsWanted, file, note) {
  const tpd = FAMILIES[fam].tpd, r = adderTiming({ type, tpd }), W = 720, L = 70, R = 700, top = 50, rh = 34, H = top + rowsWanted.length * rh + 70;
  const T0 = r.t[r.t.length - 1] / 2, n = Math.round(T0 / (r.t[1] - r.t[0])); // first walk only
  const X = (i) => L + (i / n) * (R - L);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/>` + `<text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  const states = Math.round(T0 / r.hold);
  s += `<g stroke="#1E293B">${Array.from({ length: states + 1 }, (_, k) => `<path d="M${X((k * r.hold / T0) * n).toFixed(1)} ${top - 6}V${top + rowsWanted.length * rh}"/>`).join('')}</g>`;
  rowsWanted.forEach((k, ri) => {
    const d = r.sig[k], yh = top + ri * rh + 6, yl = top + ri * rh + rh - 8, isOut = Object.values(r.outs).includes(k), isIn = r.ins.includes(k);
    let p = `M${L} ${d[0] ? yh : yl}`, prev = d[0];
    for (let i = 1; i <= n; i++) if (d[i] !== prev) { p += `H${X(i).toFixed(1)}V${d[i] ? yh : yl}`; prev = d[i]; }
    p += `H${R}`;
    s += `<path d="${p}" fill="none" stroke="${isOut ? '#FBBF24' : isIn ? '#A78BFA' : '#22D3EE'}" stroke-width="${isOut ? 2.6 : 2}"/>` + `<text x="${L - 10}" y="${(yh + yl) / 2 + 4}" text-anchor="end" ${M} font-size="12" fill="${isOut ? '#FBBF24' : '#94A3B8'}">${k}</text>`;
  });
  const ticks = 4; for (let g = 0; g <= ticks; g++) s += `<text x="${L + (g * (R - L)) / ticks}" y="${top + rowsWanted.length * rh + 18}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${Math.round((T0 * g) / ticks * 1e9)} ns</text>`;
  s += `<text x="${L}" y="${H - 14}" ${M} font-size="11" fill="#94A3B8">${note(r)}</text>${brand(W, H, { dark: true })}</svg>`;
  writeFileSync(out + file, s);
  return r;
}

// 1. Half adder: XOR plus AND, with its truth table.
{
  const d = netDiagram('HA', 0, 20, { tags: { S: 'sum', C: 'carry' } });
  writeFileSync(out + 'half-adder-circuit-truth-table.svg', svg(640, 270, T(20, 24, 'Half adder: S = A ⊕ B, C = A · B', RED, 15, 'start', F, 600) + d.s + truthBlock('HA', 430, 90)));
}
// 2. Half adder from five NAND gates.
{
  const d = netDiagram('HAN', 0, 20, { colW: 125 });
  const dep = adderDepth(ADDER_NETS.HAN);
  writeFileSync(out + 'half-adder-nand.svg', svg(640, 280, T(20, 24, 'Half adder from 5 NAND gates', RED, 15, 'start', F, 600) + d.s + T(20, 272, `Sum path: ${dep.S} gate levels. Carry path: ${dep.C} gate levels. n1 = (A · B)′ is shared by both outputs.`, '#475569', 12, 'start')));
}
// 3. Half adder from NAND, timing at 74HC delays.
const han = timingChart('HAN', '74HC', 'Half adder from NAND, 74HC (8 ns per gate)', ['A', 'B', 'n1', 'n2', 'n3', 'S', 'C'], 'half-adder-nand-timing.svg',
  (r) => `Worst sum delay ${Math.round(r.S.maxDelay * 1e9)} ns, worst carry delay ${Math.round(r.C.maxDelay * 1e9)} ns, glitches per walk ${Math.round(r.glitches / 2)}`);
console.log('HAN 74HC', han.S.maxDelay, han.C.maxDelay, han.glitches);

// 4. Full adder: two half adders and an OR gate, with its truth table.
{
  const d = netDiagram('FA', 0, 40, { colW: 140, rowH: 75 });
  let s = T(20, 24, 'Full adder: two half adders (x1, a1 and S, a2) and an OR gate', RED, 15, 'start', F, 600) + d.s;
  s += truthBlock('FA', 610, 80);
  writeFileSync(out + 'full-adder-circuit-truth-table.svg', svg(860, 320, s));
}
// 5. Full adder timing at 74HC delays, showing the carry glitch.
const fa = timingChart('FA', '74HC', 'Full adder, 74HC (8 ns per gate), one input changing per step', ['A', 'B', 'Cin', 'x1', 'a1', 'a2', 'S', 'Cout'], 'full-adder-timing.svg',
  (r) => `Worst sum delay ${Math.round(r.S.maxDelay * 1e9)} ns, worst carry delay ${Math.round(r.C.maxDelay * 1e9)} ns, glitches per walk ${Math.round(r.glitches / 2)}`);
console.log('FA 74HC', fa.S.maxDelay, fa.C.maxDelay, fa.S.glitches, fa.C.glitches);

// 6. Ripple carry adder: n full adder cells chained, simulated gate by gate with transport delay.
// Worst case: A = all ones, B = all zeros, carry in rises, so the carry walks through every cell.
export function ripple(nBits, tpd) {
  const K = 20, h = tpd / K, steps = Math.round(((2 * nBits + 4) * tpd) / h);
  const nodes = {}, gates = [];
  for (let i = 0; i < nBits; i++) {
    const c = i ? `co${i - 1}` : 'cin';
    gates.push([`x${i}`, 'XOR', `a${i}`, `b${i}`], [`g${i}`, 'AND', `a${i}`, `b${i}`], [`s${i}`, 'XOR', `x${i}`, c], [`p${i}`, 'AND', `x${i}`, c], [`co${i}`, 'OR', `p${i}`, `g${i}`]);
  }
  const v0 = { cin: 0 }; for (let i = 0; i < nBits; i++) { v0[`a${i}`] = 1; v0[`b${i}`] = 0; }
  for (const [id, ty, a, b] of gates) v0[id] = GATES[ty].f([v0[a], v0[b]]);
  for (const k of Object.keys(v0)) nodes[k] = new Uint8Array(steps + 1).fill(v0[k]);
  for (let s = 0; s <= steps; s++) { nodes.cin[s] = s >= K ? 1 : 0; if (s >= K) for (const [id, ty, a, b] of gates) nodes[id][s] = GATES[ty].f([nodes[a][s - K], nodes[b][s - K]]); }
  const last = (k) => { let t = 0; for (let s = 1; s <= steps; s++) if (nodes[k][s] !== nodes[k][s - 1]) t = (s - K) * h; return t; };
  let settle = 0; for (let i = 0; i < nBits; i++) settle = Math.max(settle, last(`s${i}`)); settle = Math.max(settle, last(`co${nBits - 1}`));
  return { settle, cout: last(`co${nBits - 1}`), sumMsb: last(`s${nBits - 1}`) };
}
{
  const bits = [1, 2, 4, 8, 12, 16, 20, 24, 28, 32];
  const fams = [['74HC', '#FB7185'], ['74LVC', '#22D3EE']];
  const res = fams.map(([f]) => bits.map((b) => ripple(b, FAMILIES[f].tpd).settle));
  console.log('ripple', JSON.stringify(Object.fromEntries(fams.map(([f], i) => [f, res[i].map((x) => Math.round(x * 1e10) / 10)]))));
  const W = 720, L = 70, R = 690, top = 50, ph = 300, H = top + ph + 80, ymax = 600e-9;
  const X = (b) => L + ((b - 0) / 32) * (R - L), Y = (v) => top + ph - (v / ymax) * ph;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/><text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">Ripple carry adder: worst case add time against word length</text>`;
  s += `<g stroke="#1E293B">${[0, 8, 16, 24, 32].map((b) => `<path d="M${X(b)} ${top}V${top + ph}"/>`).join('')}${[0, 1, 2, 3, 4, 5, 6].map((k) => `<path d="M${L} ${Y(k * 100e-9)}H${R}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${[0, 8, 16, 24, 32].map((b) => `<text x="${X(b)}" y="${top + ph + 18}" text-anchor="middle">${b}</text>`).join('')}${[0, 2, 4, 6].map((k) => `<text x="${L - 8}" y="${Y(k * 100e-9) + 4}" text-anchor="end">${k * 100} ns</text>`).join('')}</g>`;
  fams.forEach(([f, c], i) => {
    let d = ''; bits.forEach((b, j) => (d += `${j ? 'L' : 'M'}${X(b).toFixed(1)} ${Y(res[i][j]).toFixed(1)}`));
    s += `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.4"/>${bits.map((b, j) => `<circle cx="${X(b).toFixed(1)}" cy="${Y(res[i][j]).toFixed(1)}" r="3.5" fill="${c}"/>`).join('')}`;
    s += `<text x="${L + 12}" y="${top + 20 + i * 18}" ${F} font-size="12" fill="${c}">${f} gates, ${Math.round(FAMILIES[f].tpd * 1e9)} ns each: ${Math.round(res[i][bits.indexOf(16)] * 1e9)} ns at 16 bits, ${Math.round(res[i][bits.length - 1] * 1e9)} ns at 32 bits</text>`;
  });
  s += `<text x="${(L + R) / 2}" y="${H - 34}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">bits in the word (one full adder per bit, carry in rising with A all ones and B all zeros)</text>${brand(W, H, { dark: true })}</svg>`;
  writeFileSync(out + 'full-adder-ripple-delay.svg', s);
}
