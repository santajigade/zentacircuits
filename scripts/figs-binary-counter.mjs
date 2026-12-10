// Figures for the binary counter article. Waveforms, settle times and the 15 to 0 edge come from the sequential
// logic engine (src/sim/seq.js, modes ripple and sync); the wiring diagram is hand drawn. Run: node scripts/figs-binary-counter.mjs
import { writeFileSync } from 'node:fs';
import { run, regValue, regTheory, K } from '../src/sim/seq.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const INK = '#0F172A', RED = '#BE123C', BLUE = '#2563EB', GREY = '#475569', GREEN = '#047857';
const svg = (w, h, body) => { const H = h + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const wire = (d, c = INK, w = 2.5) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
const t = (x, y, s, { c = INK, a = 'start', sz = 14, w = 400, f = F } = {}) => `<text x="${x}" y="${y}" ${f} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const ob = (s) => `<tspan text-decoration="overline">${s}</tspan>`;
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="${INK}"/>`;
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };

const TPD = 8e-9, OPT = { period: 24, phase: 0.2, m: 0.1 }; // 74HC model, 8 ns per gate, lab defaults
const COL = { CLK: '#34D399', Q0: '#FBBF24', Q1: '#F472B6', Q2: '#22D3EE', Q3: '#A78BFA' };
const ns = (gd) => +(gd * TPD * 1e9).toFixed(1);

// Settle data for all 16 transitions. Theory from regTheory, checked against the engine wherever the 8 period runs reach it.
const settle = { ripple: [], sync: [] };
for (const mode of ['ripple', 'sync']) {
  const meas = new Map();
  for (const q0 of [0, 1]) { const { a } = run({ mode, ...OPT, q0 }); for (const st of a.states) { const d = a.delays.find((x) => x.s === st.s); if (d) meas.set(st.before, d.last); } }
  for (let v = 0; v < 16; v++) {
    const th = regTheory(mode, v, (v + 1) & 15, OPT.m).last;
    if (meas.has(v) && Math.abs(meas.get(v) - th) > 1e-9) throw new Error(`${mode} ${v}: engine ${meas.get(v)} vs theory ${th}`);
    settle[mode].push({ v, gd: th, measured: meas.has(v) });
  }
}
console.log('ripple settle (ns):', settle.ripple.map((x) => ns(x.gd)).join(' '));
console.log('sync settle (ns):', settle.sync.map((x) => ns(x.gd)).join(' '));
console.log('measured transitions:', settle.ripple.filter((x) => x.measured).map((x) => x.v).join(' '));

// 1. Ripple counter waveforms from power up at 1111: CLK, Q0 to Q3 and the count in each period.
{
  const { r } = run({ mode: 'ripple', ...OPT, q0: 1 });
  const rows = ['CLK', 'Q0', 'Q1', 'Q2', 'Q3'];
  const W = 720, L = 70, R = 700, rh = 48, y0 = 74, N = r.N, H = y0 + rows.length * rh + 56;
  const X = (s) => L + (s / N) * (R - L);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">4 bit ripple counter from 1111: each Q runs at half the rate of the one above it</text>`;
  s += `<g stroke="#1E293B">${Array.from({ length: 9 }, (_, k) => `<path d="M${X(k * r.P)} ${y0 - 22}V${y0 + rows.length * rh}"/>`).join('')}</g>`;
  // Count in each clock period, read once everything has settled (just before the next rising edge).
  // Intervals between rising edges (edges sit at k·P + P/2); the value is read just before the next edge.
  const bounds = [0, ...Array.from({ length: 8 }, (_, k) => k * r.P + r.P / 2), N];
  for (let k = 0; k + 1 < bounds.length; k++) { const a0 = bounds[k], a1 = bounds[k + 1]; if (a1 - a0 < r.P / 3) continue;
    const v = regValue(r, a1 - 1);
    s += `<text x="${X((a0 + a1) / 2)}" y="${y0 - 6}" text-anchor="middle" ${M} font-size="12" fill="#E2E8F0">${v}</text>`; }
  s += `<text x="${L - 6}" y="${y0 - 6}" text-anchor="end" ${M} font-size="11" fill="#94A3B8">count</text>`;
  rows.forEach((name, ri) => {
    const d = r.sig[name], c = COL[name], yh = y0 + ri * rh + 10, yl = y0 + (ri + 1) * rh - 10;
    let p = `M${L} ${d[0] ? yh : yl}`, prev = d[0];
    for (let i = 1; i <= N; i++) if (d[i] !== prev) { p += `H${X(i).toFixed(1)}V${d[i] ? yh : yl}`; prev = d[i]; }
    s += `<path d="${p}H${R}" fill="none" stroke="${c}" stroke-width="2.4"/><text x="10" y="${(yh + yl) / 2 + 5}" ${M} font-size="13" fill="${c}">${name}</text>`;
  });
  s += `<g ${M} font-size="11" fill="#94A3B8">${[0, 2, 4, 6, 8].map((k) => `<text x="${X(k * r.P)}" y="${y0 + rows.length * rh + 16}" text-anchor="${k === 8 ? 'end' : 'middle'}">${Math.round(k * r.P / K * TPD * 1e9)} ns</text>`).join('')}</g>`;
  s += `<text x="${L}" y="${H - 12}" ${M} font-size="11" fill="#94A3B8">Lab engine, 74HC model at 8 ns per gate, clock period 192 ns</text>${brand(W, H, { dark: true })}</svg>`;
  save('binary-counter-ripple-waveforms.svg', s);
}

// 2. Settle time of every count transition, ripple against synchronous.
{
  const W = 720, H = 400, L = 64, R = 700, T = 60, B = 320, ymax = 80;
  const Y = (v) => B - (v / ymax) * (B - T), gw = (R - L) / 16;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">Clock edge to last output change, every count transition (74HC model)</text>`;
  s += `<rect x="${L + 6}" y="38" width="12" height="12" fill="#F472B6"/><text x="${L + 24}" y="49" ${F} font-size="12" fill="#E2E8F0">Ripple</text>`;
  s += `<rect x="${L + 86}" y="38" width="12" height="12" fill="#22D3EE"/><text x="${L + 104}" y="49" ${F} font-size="12" fill="#E2E8F0">Synchronous</text>`;
  for (let v = 0; v <= ymax; v += 20) s += `<path d="M${L} ${Y(v)}H${R}" stroke="#1E293B"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end" ${M} font-size="11" fill="#94A3B8">${v}</text>`;
  s += `<text x="18" y="${(T + B) / 2}" transform="rotate(-90 18 ${(T + B) / 2})" text-anchor="middle" ${F} font-size="12" fill="#94A3B8">settle time (ns)</text>`;
  for (let v = 0; v < 16; v++) {
    const x = L + v * gw, rp = ns(settle.ripple[v].gd), sy = ns(settle.sync[v].gd);
    s += `<rect x="${x + 4}" y="${Y(rp)}" width="${gw / 2 - 5}" height="${B - Y(rp)}" fill="#F472B6"/><rect x="${x + gw / 2 + 1}" y="${Y(sy)}" width="${gw / 2 - 5}" height="${B - Y(sy)}" fill="#22D3EE"/>`;
    s += `<text x="${x + gw / 2}" y="${B + 16}" text-anchor="middle" ${M} font-size="10" fill="#CBD5E1">${v}</text><text x="${x + gw / 2}" y="${B + 28}" text-anchor="middle" ${M} font-size="10" fill="#CBD5E1">${(v + 1) & 15}</text>`;
    if (v === 15 || v === 7) s += `<text x="${x + gw / 4 + 2}" y="${Y(rp) - 6}" text-anchor="middle" ${M} font-size="11" fill="#F472B6">${rp}</text>`;
  }
  s += `<text x="${R}" y="49" text-anchor="end" ${M} font-size="11" fill="#22D3EE">sync never above ${ns(Math.max(...settle.sync.map((x) => x.gd)))} ns</text>`;
  s += `<text x="${L - 8}" y="${B + 16}" text-anchor="end" ${M} font-size="10" fill="#94A3B8">from</text><text x="${L - 8}" y="${B + 28}" text-anchor="end" ${M} font-size="10" fill="#94A3B8">to</text>`;
  s += `<text x="${L}" y="${H - 12}" ${M} font-size="11" fill="#94A3B8">8 ns per gate, extra Q̄ delay 10 %</text>${brand(W, H, { dark: true })}</svg>`;
  save('binary-counter-settle-chart.svg', s);
}

// 3. Zoom on the 15 to 0 edge: ripple against synchronous, with the value an observer would read at each moment.
{
  const W = 720, L = 70, R = 700, span = 12; // gate delays after the edge
  const panels = ['ripple', 'sync'].map((mode) => { const { r } = run({ mode, ...OPT, q0: 1 }); return { mode, r, e: r.P / 2 }; });
  const rh = 30, ph = 4 * rh + 60, y0 = 64, H = y0 + 2 * ph + 46;
  const X = (gd) => L + (gd / span) * (R - L);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">The 15 to 0 edge, 0 to 96 ns after the rising clock edge</text>`;
  for (let g = 0; g <= span; g += 2) s += `<path d="M${X(g)} ${y0 - 10}V${y0 + 2 * ph - 26}" stroke="#1E293B"/>`;
  panels.forEach(({ mode, r, e }, pi) => {
    const top = y0 + pi * ph;
    s += `<text x="${L}" y="${top + 4}" ${F} font-size="13" font-weight="600" fill="#FFFFFF">${mode === 'ripple' ? 'Ripple counter' : 'Synchronous counter'}</text>`;
    ['Q0', 'Q1', 'Q2', 'Q3'].forEach((name, ri) => {
      const d = r.sig[name], yh = top + 12 + ri * rh + 6, yl = top + 12 + (ri + 1) * rh - 6;
      const s0 = e, s1 = e + span * K;
      let p = `M${X(0)} ${d[s0] ? yh : yl}`, prev = d[s0];
      for (let i = s0 + 1; i <= s1; i++) if (d[i] !== prev) { p += `H${X((i - e) / K).toFixed(1)}V${d[i] ? yh : yl}`; prev = d[i]; }
      s += `<path d="${p}H${R}" fill="none" stroke="${COL[name]}" stroke-width="2.4"/><text x="10" y="${(yh + yl) / 2 + 5}" ${M} font-size="12" fill="${COL[name]}">${name}</text>`;
    });
    // Value strip
    const yv = top + 12 + 4 * rh + 4; let segStart = e, val = regValue(r, e);
    const segs = [];
    for (let i = e + 1; i <= e + span * K + 1; i++) { const v = i <= e + span * K ? regValue(r, i) : -1; if (v !== val) { segs.push([segStart, i, val]); segStart = i; val = v; } }
    for (const [a0, a1, v] of segs) {
      const xa = X((a0 - e) / K), xb = X((a1 - e) / K), ok = v === 15 || v === 0;
      s += `<rect x="${xa + 1}" y="${yv}" width="${Math.max(1, xb - xa - 2)}" height="18" rx="3" fill="${ok ? '#14532D' : '#7F1D1D'}"/>`;
      if (xb - xa > 18) s += `<text x="${(xa + xb) / 2}" y="${yv + 13}" text-anchor="middle" ${M} font-size="11" fill="#FFFFFF">${v}</text>`;
    }
    s += `<text x="10" y="${yv + 13}" ${M} font-size="11" fill="#94A3B8">count</text>`;
  });
  s += `<g ${M} font-size="11" fill="#94A3B8">${[0, 2, 4, 6, 8, 10, 12].map((g) => `<text x="${X(g)}" y="${y0 + 2 * ph - 6}" text-anchor="${g === 12 ? 'end' : 'middle'}">${ns(g)} ns</text>`).join('')}</g>`;
  s += `<rect x="${L}" y="${H - 26}" width="12" height="12" fill="#7F1D1D"/><text x="${L + 18}" y="${H - 16}" ${F} font-size="11" fill="#CBD5E1">false count a decoder could catch</text>${brand(W, H, { dark: true })}</svg>`;
  save('binary-counter-15-to-0-edge.svg', s);
}

// 4. Wiring: ripple chain against a shared clock with AND gates (T flip flops, as the lab builds them).
{
  const ff = (x, y, i) => `<rect x="${x}" y="${y}" width="80" height="70" rx="6" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>` + t(x + 40, y - 8, `FF${i}`, { a: 'middle', w: 600, c: RED }) +
    t(x + 8, y + 24, 'T', { sz: 13 }) + `<path d="M${x} ${y + 44}l10 6l-10 6" fill="none" stroke="${INK}" stroke-width="2"/>` + t(x + 72, y + 24, 'Q', { a: 'end', sz: 13 }) + t(x + 72, y + 56, ob('Q'), { a: 'end', sz: 13 });
  const xs = [110, 290, 470, 650], yA = 70;
  let b = t(20, 28, 'Ripple: each stage is clocked by the Q̄ of the one before', { sz: 15, w: 600 });
  xs.forEach((x, i) => { b += ff(x, yA, i) + wire(`M${x + 80} ${yA + 19}H${x + 100}`) + t(x + 104, yA + 24, `Q${i}`, { c: BLUE, w: 600, sz: 13 }) + wire(`M${x - 22} ${yA + 19}H${x}`) + t(x - 26, yA + 24, '1', { a: 'end', sz: 13 }); });
  b += wire(`M50 ${yA + 50}H110`) + t(46, yA + 55, 'CLK', { a: 'end', w: 600, sz: 13 });
  for (let i = 0; i < 3; i++) b += wire(`M${xs[i] + 80} ${yA + 50}H${xs[i] + 110}V${yA + 90}H${xs[i + 1] - 40}V${yA + 50}H${xs[i + 1]}`);
  const yB = 290, gy = yB - 40;
  b += t(20, yB - 92, 'Synchronous: one clock for all, AND gates decide who toggles', { sz: 15, w: 600 });
  const gate = (x, y) => `<path d="M${x} ${y - 16}H${x + 16}A16 16 0 0 1 ${x + 16} ${y + 16}H${x}Z" fill="#fff" stroke="${INK}" stroke-width="2.2"/>`;
  xs.forEach((x, i) => { b += ff(x, yB, i) + wire(`M${x + 80} ${yB + 19}H${x + 100}`) + t(x + 96, yB + 42, `Q${i}`, { c: BLUE, w: 600, sz: 13 }); });
  // EN line into T0 and gate 1
  b += t(46, gy - 3, 'EN', { a: 'end', w: 600, sz: 13 }) + wire(`M50 ${gy - 8}H${xs[1] - 70}`) + wire(`M${xs[0] - 30} ${gy - 8}V${yB + 19}H${xs[0]}`) + dot(xs[0] - 30, gy - 8);
  [1, 2, 3].forEach((i) => {
    const g = xs[i] - 70, x = xs[i - 1];
    b += gate(g, gy) + t(g + 16, gy - 22, `T${i}`, { a: 'middle', sz: 12, c: GREY });
    b += wire(`M${x + 90} ${yB + 19}V${gy + 8}H${g}`, INK, 2) + dot(x + 90, yB + 19); // Q of the stage before
    b += wire(`M${g + 32} ${gy}H${xs[i] - 12}V${yB + 19}H${xs[i]}`); // T input of this stage
    if (i < 3) { const g2 = xs[i + 1] - 70; b += wire(`M${xs[i] - 12} ${gy}H${xs[i] + 104}V${gy - 8}H${g2}`, INK, 2) + dot(xs[i] - 12, gy); }
  });
  b += wire(`M50 ${yB + 115}H${xs[3] - 20}`) + t(46, yB + 120, 'CLK', { a: 'end', w: 600, sz: 13 });
  xs.forEach((x) => { b += wire(`M${x - 20} ${yB + 115}V${yB + 50}H${x}`) + dot(x - 20, yB + 115); });
  b += t(20, yB + 150, 'T0 = EN, T1 = EN·Q0, T2 = EN·Q0·Q1, T3 = EN·Q0·Q1·Q2', { sz: 13, c: GREEN, f: M });
  save('binary-counter-ripple-vs-sync-wiring.svg', svg(780, yB + 160, b));
}
