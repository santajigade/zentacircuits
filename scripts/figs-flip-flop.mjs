// Figures for the flip flop pillar article. Timing waveforms come from the sequential logic engine (src/sim/seq.js).
// Run: node scripts/figs-flip-flop.mjs
import { writeFileSync } from 'node:fs';
import { simulate, analyse, EQUATION } from '../src/sim/seq.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const INK = '#0F172A', RED = '#BE123C', GREY = '#475569', BLUE = '#2563EB', GREEN = '#047857';
const t = (x, y, s, { c = INK, a = 'start', sz = 14, w = 400, f = F } = {}) => `<text x="${x}" y="${y}" ${f} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
// Q with an overline drawn as its own line, so it never depends on font support for combining marks.
const qbar = (x, y, { c = INK, sz = 14, a = 'start', f = F } = {}) => {
  const w = sz * 0.78, x0 = a === 'middle' ? x - w / 2 : a === 'end' ? x - w : x;
  return t(x, y, 'Q', { c, sz, a, f }) + `<path d="M${x0 + 0.5} ${y - sz * 0.86}H${x0 + w - 0.5}" stroke="${c}" stroke-width="1.5"/>`;
};
const svg = (w, h, body) => { const H = h + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };

// Dark timing chart of engine signals. rows: [{ k, label, col, bar }]
function timing(r, title, rows, { foot, notes = [] } = {}) {
  const W = 720, rh = 44, top = notes.length ? 66 : 48, L = 74, R = 700, H = top + rows.length * rh + 44, N = r.N;
  const X = (s) => L + (s / N) * (R - L);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/>` + t(W / 2, 26, title, { c: '#FFFFFF', a: 'middle', sz: 15 });
  // Grid at each rising clock edge (middle of each period).
  const edges = Array.from({ length: 8 }, (_, k) => Math.round((k + 0.5) * r.P));
  s += `<g stroke="#1E293B">${edges.map((e) => `<path d="M${X(e)} ${top}V${top + rows.length * rh}"/>`).join('')}</g>`;
  notes.forEach((n, k) => (s += t(X(edges[k]), top - 8, n, { c: '#FDE68A', a: 'middle', sz: 11, f: M })));
  rows.forEach((row, ri) => {
    const y0 = top + ri * rh, yh = y0 + 10, yl = y0 + rh - 10, d = r.sig[row.k];
    let p = `M${L} ${d[0] ? yh : yl}`, prev = d[0];
    for (let i = 1; i <= N; i++) if (d[i] !== prev) { p += `H${X(i).toFixed(1)}V${d[i] ? yh : yl}`; prev = d[i]; }
    s += `<path d="${p}H${R}" fill="none" stroke="${row.col}" stroke-width="2.4"/>`;
    s += row.bar ? qbar(14, (yh + yl) / 2 + 5, { c: row.col, sz: 13, f: M }) + (row.sub ? t(26, (yh + yl) / 2 + 5, row.sub, { c: row.col, sz: 11, f: M }) : '') : t(14, (yh + yl) / 2 + 5, row.label, { c: row.col, sz: 13, f: M });
  });
  s += t(L, H - 14, foot, { c: '#94A3B8', sz: 11, f: M });
  return s + brand(W, H, { dark: true }) + '</svg>';
}

// 1. Latch vs flip flop: same D, same clock, inputs changing while the clock is high.
{
  const D = '10110100', base = { period: 24, phase: 0.8, m: 0.1, q0: 0 };
  const lat = simulate({ ...base, mode: 'dlatch', pat: { D } }), ff = simulate({ ...base, mode: 'dff', pat: { D } });
  for (const k of ['D', 'EN']) if (lat.sig[k].join('') !== (k === 'EN' ? ff.sig.CLK : ff.sig.D).join('')) throw new Error('stimulus mismatch ' + k);
  const al = analyse(lat), af = analyse(ff);
  if (al.ok !== al.checked || af.ok !== af.checked) throw new Error('reference check failed');
  const r = { ...lat, sig: { D: lat.sig.D, EN: lat.sig.EN, QL: lat.sig.Q, QF: ff.sig.Q } };
  save('flip-flop-latch-vs-flip-flop.svg', timing(r, 'Same D, same clock: the latch follows D while the clock is high, the flip flop waits for ↑', [
    { k: 'D', label: 'D', col: '#A78BFA' }, { k: 'EN', label: 'CLK', col: '#94A3B8' }, { k: 'QL', label: 'Q latch', col: '#22D3EE' }, { k: 'QF', label: 'Q FF', col: '#FBBF24' },
  ], { foot: 'Grid lines: rising clock edges. 74HC model, tpd 8 ns, period 24 tpd = 192 ns' }));
}

// 2. Four flip flop symbols with their characteristic equations.
{
  const types = [
    { n: 'SR flip flop', ins: ['S', 'R'], eq: 'Q+ = S + R′Q  (S·R = 0)', use: 'set and reset flags' },
    { n: 'D flip flop', ins: ['D'], eq: 'Q+ = D', use: 'registers, synchronisers' },
    { n: 'JK flip flop', ins: ['J', 'K'], eq: 'Q+ = JQ′ + K′Q', use: 'counters, no invalid input' },
    { n: 'T flip flop', ins: ['T'], eq: 'Q+ = T ⊕ Q', use: 'divide by 2, ripple counters' },
  ];
  const cw = 200, W = cw * 4, h = 250;
  let b = '';
  types.forEach((ty, i) => {
    const x = i * cw, bx = x + 62, by = 52, bw = 80, bh = 104;
    b += `<rect x="${x + 6}" y="8" width="${cw - 12}" height="${h - 14}" rx="12" fill="#F8FAFC" stroke="#E2E8F0"/>` + t(x + cw / 2, 34, ty.n, { c: RED, a: 'middle', sz: 15, w: 600 });
    b += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="4" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>`;
    const iy = ty.ins.length === 2 ? [by + 24, by + 56] : [by + 30];
    ty.ins.forEach((name, k) => (b += `<path d="M${bx - 30} ${iy[k]}H${bx}" stroke="${INK}" stroke-width="2.5"/>` + t(bx - 34, iy[k] + 5, name, { a: 'end', sz: 14 }) + t(bx + 8, iy[k] + 5, name, { sz: 12, c: GREY })));
    const cy = by + 86;
    b += `<path d="M${bx - 30} ${cy}H${bx}" stroke="${INK}" stroke-width="2.5"/><path d="M${bx} ${cy - 8}L${bx + 12} ${cy}L${bx} ${cy + 8}" fill="none" stroke="${INK}" stroke-width="2"/>` + t(bx - 34, cy + 5, 'CLK', { a: 'end', sz: 12 });
    b += `<path d="M${bx + bw} ${by + 24}H${bx + bw + 28}M${bx + bw} ${by + 80}H${bx + bw + 28}" stroke="${INK}" stroke-width="2.5"/>` + t(bx + bw - 8, by + 29, 'Q', { a: 'end', sz: 12, c: GREY }) + qbar(bx + bw - 8, by + 85, { a: 'end', sz: 12, c: GREY });
    b += t(bx + bw + 32, by + 29, 'Q', { sz: 14 }) + qbar(bx + bw + 32, by + 85, { sz: 14 });
    b += t(x + cw / 2, 196, ty.eq, { a: 'middle', sz: 13, f: M, c: INK }) + t(x + cw / 2, 220, ty.use, { a: 'middle', sz: 12, c: GREY });
  });
  b += t(W / 2, h + 14, 'Triangle on CLK: edge triggered. Q+ is the state after the next active clock edge.', { a: 'middle', sz: 12, c: GREY });
  save('flip-flop-four-types.svg', svg(W, h + 22, b));
}

// 3. JK flip flop timing from the engine, with the action at each rising edge.
{
  const r = simulate({ mode: 'jkff', period: 24, phase: 0.2, m: 0.1, q0: 0 }), a = analyse(r);
  if (a.ok !== a.checked || a.violations.length) throw new Error('jk reference check failed');
  const notes = [];
  for (let k = 0; k < 8; k++) { const J = +r.pat.J[k], K = +r.pat.K[k]; notes.push(J && K ? 'toggle' : J ? 'set' : K ? 'reset' : 'hold'); }
  const q = Array.from({ length: 8 }, (_, k) => r.sig.Q[(k + 1) * r.P - 1]).join('');
  if (q !== '11100100') throw new Error('unexpected Q sequence ' + q);
  save('flip-flop-jk-timing.svg', timing(r, 'JK flip flop from the lab engine: set, hold, reset and toggle at each ↑', [
    { k: 'J', label: 'J', col: '#A78BFA' }, { k: 'K', label: 'K', col: '#A78BFA' }, { k: 'CLK', label: 'CLK', col: '#94A3B8' },
    { k: 'Qm', label: 'Qm', col: '#64748B' }, { k: 'Q', label: 'Q', col: '#FBBF24' }, { k: 'Qb', bar: true, col: '#22D3EE' },
  ], { notes, foot: `Qm: master latch. Q after each edge: ${q.split('').join(' ')}. 74HC model` }));
}

// 4. Ripple divider: four D flip flops (74HC74 style), D tied to Q̄, each stage clocked by the previous Q̄.
// Waveforms computed event by event with the SN74HC74 maximum clock to Q delay (44 ns at 4.5 V, −40 to 85 °C).
{
  const fclk = 1e6, tcq = 44e-9, n = 4, periods = 16, Tc = 1 / fclk;
  // Event simulation: stage 0 toggles tcq after each rising CLK edge; stage k toggles tcq after Q(k−1) falls (Q̄ rises).
  const ev = Array.from({ length: n }, () => []), q = Array(n).fill(0);
  for (let c = 0; c < periods; c++) {
    let t = c * Tc + Tc / 2, k = 0;
    while (k < n) { t += tcq; q[k] ^= 1; ev[k].push([t, q[k]]); if (q[k] === 1) break; k++; }
  }
  const freq = (k) => 1 / (2 * (ev[k][1][0] - ev[k][0][0])); // a toggle every half period of the stage output
  const f = Array.from({ length: n }, (_, k) => freq(k));
  const want = [500e3, 250e3, 125e3, 62.5e3];
  f.forEach((v, k) => { if (!(Math.abs(v - want[k]) < 1)) throw new Error('divider frequency ' + k + ' ' + v); });
  // Longest ripple: the edge where all four stages change (count 7 to 8 and 15 to 0).
  let worst = 0;
  for (let c = 0; c < periods; c++) { const e = c * Tc + Tc / 2; const last = Math.max(...ev.flat().filter((x) => x[0] > e && x[0] < e + Tc / 2).map((x) => x[0])); if (Number.isFinite(last)) worst = Math.max(worst, last - e); }
  if (Math.abs(worst - n * tcq) > 1e-12) throw new Error('ripple ' + worst);
  const W = 720, h = 392;
  let b = t(W / 2, 28, 'Four D flip flops, each with D tied to its own Q bar: every stage halves the frequency', { a: 'middle', sz: 15, w: 600 });
  // Schematic.
  const bx = (k) => 92 + k * 160, by = 56, bw = 70, bh = 76;
  for (let k = 0; k < n; k++) {
    const x = bx(k);
    b += `<rect x="${x}" y="${by}" width="${bw}" height="${bh}" rx="4" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>` + t(x + 8, by + 24, 'D', { sz: 12, c: GREY }) + t(x + bw - 6, by + 24, 'Q', { sz: 12, c: GREY, a: 'end' }) + qbar(x + bw - 6, by + 64, { sz: 12, c: GREY, a: 'end' });
    b += `<path d="M${x} ${by + 52}L${x + 10} ${by + 60}L${x} ${by + 68}" fill="none" stroke="${INK}" stroke-width="2"/>`;
    // D from Q̄: loop under the box.
    b += `<path d="M${x + bw} ${by + 60}H${x + bw + 16}V${by + bh + 16}H${x - 14}V${by + 20}H${x}" fill="none" stroke="${INK}" stroke-width="2"/>`;
    b += `<path d="M${x + bw} ${by + 20}H${x + bw + 34}" stroke="${RED}" stroke-width="2"/>` + t(x + bw + 38, by + 25, `Q${k}`, { sz: 13, c: RED, w: 600 });
    b += t(x + bw / 2, by + bh + 36, `${+(f[k] / 1e3).toFixed(3)} kHz`, { a: 'middle', sz: 12, c: GREEN, w: 600 });
    if (k < n - 1) b += `<path d="M${x + bw + 16} ${by + 60}H${bx(k + 1) - 26}V${by + 60}H${bx(k + 1)}" fill="none" stroke="${BLUE}" stroke-width="2"/>`;
  }
  b += `<path d="M12 ${by + 60}H${bx(0)}" stroke="${BLUE}" stroke-width="2"/>` + t(12, by + 52, 'CLK', { sz: 12, c: BLUE }) + t(12, by + 82, '1 MHz', { sz: 12, c: BLUE });
  // Waveforms over 16 clock periods.
  const L = 70, R = 700, y0 = 200, rh = 32, X = (tt) => L + (tt / (periods * Tc)) * (R - L);
  const rows = [['CLK', (() => { const e = []; for (let c = 0; c < periods; c++) e.push([c * Tc + Tc / 2, 1], [(c + 1) * Tc, 0]); return e; })(), BLUE], ...ev.map((e, k) => [`Q${k}`, e, RED])];
  rows.forEach(([name, e, col], r) => {
    const yh = y0 + r * rh + 6, yl = y0 + r * rh + rh - 6; let d = `M${L} ${yl}`;
    e.forEach(([tt, v]) => (d += `H${X(tt).toFixed(1)}V${v ? yh : yl}`));
    b += `<path d="${d}H${R}" fill="none" stroke="${col}" stroke-width="2"/>` + t(L - 10, (yh + yl) / 2 + 5, name, { a: 'end', sz: 12, f: M, c: col });
  });
  b += t(L, y0 + 5 * rh + 22, `Count 7 to 8 and 15 to 0: all four stages ripple, ${n} × ${tcq * 1e9} ns = ${(worst * 1e9).toFixed(0)} ns after the clock edge`, { sz: 12, c: INK });
  save('flip-flop-ripple-divider.svg', svg(W, h, b));
  console.log({ f, worst, fread: 1 / worst, fregs: 1 / (worst + 25e-9) });
}
