// Figures for the bridge rectifier, voltage multiplier and Schottky diode articles (3 Dec 2026).
// Waveforms and every number in a label come from the rectifier lab engine (src/sim/rectifier.js).
// Run: node scripts/figs-diode.mjs
import { writeFileSync } from 'node:fs';
import { steadyState, startup, DEFAULTS } from '../src/sim/rectifier.js';
import { fmtSI } from '../src/sim/format.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const INK = '#0F172A', RED = '#BE123C', GREY = '#94A3B8', BLUE = '#2563EB', GREEN = '#047857';
const fmt = (v, u) => fmtSI(v, u).replace(/(\.\d*?)0+ /, '$1 ').replace(/\. /, ' ');
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };
const svg = (w, h, body) => { const H = h + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const t = (x, y, s, { c = INK, a = 'start', sz = 14, w = 400 } = {}) => `<text x="${x}" y="${y}" ${F} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const wire = (d, c = INK, w = 2.5) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linejoin="round"/>`;
const dot = (x, y, c = INK) => `<circle cx="${x}" cy="${y}" r="4" fill="${c}"/>`;
// Diode symbol centred at (x, y), pointing from anode to cathode along angle a (degrees).
const diode = (x, y, a, c = INK) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-15" y="-13" width="30" height="26" fill="#fff"/><path d="M-11 -11L11 0L-11 11Z" fill="${c === INK ? '#FFF1F2' : c}" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/><path d="M11 -12V12" stroke="${c}" stroke-width="2.8"/></g>`;
const capH = (x, y, c = INK) => `<rect x="${x - 7}" y="${y - 18}" width="14" height="36" fill="#fff"/><path d="M${x - 5} ${y - 16}V${y + 16}M${x + 5} ${y - 16}V${y + 16}" stroke="${c}" stroke-width="3"/>`;
const capV = (x, y, c = INK) => `<rect x="${x - 18}" y="${y - 7}" width="36" height="14" fill="#fff"/><path d="M${x - 16} ${y - 5}H${x + 16}M${x - 16} ${y + 5}H${x + 16}" stroke="${c}" stroke-width="3"/>`;
const resV = (x, y, c = INK) => `<rect x="${x - 11}" y="${y - 32}" width="22" height="64" rx="3" fill="#FFF1F2" stroke="${c}" stroke-width="2.5"/>`;
const src = (x, y, r = 24) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="2.5"/><path d="M${x - 13} ${y}c4 -12 9 -12 13 0s9 12 13 0" fill="none" stroke="${INK}" stroke-width="2"/>`;
const hop = (x, y, c = INK) => `<rect x="${x - 7}" y="${y - 3}" width="14" height="6" fill="#fff"/><path d="M${x - 7} ${y}a7 7 0 0 1 14 0" fill="none" stroke="${c}" stroke-width="2.5"/>`;

// Dark waveform plot with stacked panels (as in figs-rect.mjs) and the logo in the bottom right corner.
function plot(title, panels, foot = 'two mains cycles, 50 Hz (40 ms)', W = 720) {
  const L = 70, R = W - 20, ph = panels.map((pn) => 130 + 17 * pn.lines.length), H = 40 + ph.reduce((a, b) => a + b + 20, 0) + 14;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="24" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  panels.forEach((pn, k) => {
    const y0 = 40 + ph.slice(0, k).reduce((a, b) => a + b + 20, 0), h = ph[k], dTop = y0 + 17 * pn.lines.length + 6; // legend strip above the traces
    let mn = 0, mx = 0;
    pn.lines.forEach((l) => l.y.forEach((v) => { mn = Math.min(mn, v); mx = Math.max(mx, v); }));
    const top = mx, bot = mn, pad = (mx - mn) * 0.08; mn -= pad; mx += pad;
    const Y = (v) => y0 + h - ((v - mn) / (mx - mn)) * (y0 + h - dTop), n = pn.lines[0].y.length, X = (i) => L + (i / (n - 1)) * (R - L);
    s += `<g stroke="#1E293B">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((g) => `<path d="M${L + (g * (R - L)) / 8} ${y0}V${y0 + h}"/>`).join('')}<path d="M${L} ${y0}H${R}M${L} ${y0 + h}H${R}"/></g>`;
    s += `<path d="M${L} ${Y(0).toFixed(1)}H${R}" stroke="#475569" stroke-dasharray="4 4"/>`;
    pn.lines.forEach((l) => { const st = Math.max(1, Math.floor(n / 900)); let d = ''; for (let i = 0; i < n; i += st) d += `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(l.y[i]).toFixed(1)}`; s += `<path d="${d}" fill="none" stroke="${l.c}" stroke-width="2.2"${l.dash ? ' stroke-dasharray="6 4"' : ''}/>`; });
    s += `<g ${M} font-size="11" fill="#94A3B8"><text x="6" y="${Y(top) + 4}">${fmt(top, pn.unit)}</text><text x="6" y="${Y(0) + 4}">0</text>${bot < -0.01 * top ? `<text x="6" y="${Y(bot) + 4}">${fmt(bot, pn.unit)}</text>` : ''}</g>`;
    s += `<g ${F} font-size="12">${pn.lines.map((l, i) => `<text x="${(pn.legX ?? R - 6)}" y="${y0 + 16 + i * 16}" text-anchor="${pn.legX ? 'start' : 'end'}" fill="${l.c}">${l.name}</text>`).join('')}</g>`;
  });
  s += `<text x="${W / 2}" y="${H - 12}" text-anchor="middle" ${M} font-size="11" fill="#64748B">${foot}</text>${brand(W, H, { dark: true })}</svg>`;
  return s;
}
// Dark x-y chart.
function chart({ title, xs, series, xr, yr, xticks, yticks, xfmt, yfmt, xlab, legX, legY = 18, pts = false, h = 300 }) {
  const W = 720, L = 74, R = 700, y0 = 46, H = h + 96, [x0, x1] = xr, [mn, mx] = yr;
  const X = (x) => L + ((x - x0) / (x1 - x0)) * (R - L), Y = (v) => y0 + h - ((v - mn) / (mx - mn)) * h;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/><text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  s += `<g stroke="#1E293B">${xticks.map((x) => `<path d="M${X(x)} ${y0}V${y0 + h}"/>`).join('')}${yticks.map((v) => `<path d="M${L} ${Y(v)}H${R}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${xticks.map((x) => `<text x="${X(x)}" y="${y0 + h + 17}" text-anchor="middle">${xfmt(x)}</text>`).join('')}${yticks.map((v) => `<text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${yfmt(v)}</text>`).join('')}</g>`;
  series.forEach((sr) => {
    const xx = sr.x ?? xs;
    s += `<path d="${xx.map((x, i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(sr.y[i]).toFixed(1)}`).join('')}" fill="none" stroke="${sr.c}" stroke-width="2.4"${sr.dash ? ' stroke-dasharray="6 5"' : ''}/>`;
    if (pts || sr.pts) s += xx.map((x, i) => `<circle cx="${X(x).toFixed(1)}" cy="${Y(sr.y[i]).toFixed(1)}" r="4.5" fill="${sr.c}"/>`).join('');
    (sr.labels || []).forEach(([i, txt, dx = 0, dy = -10]) => (s += `<text x="${X(xx[i]) + dx}" y="${Y(sr.y[i]) + dy}" text-anchor="middle" ${M} font-size="11" fill="${sr.c}">${txt}</text>`));
  });
  s += `<g ${F} font-size="12">${series.map((sr, i) => `<text x="${legX ?? R - 8}" y="${y0 + legY + i * 17}" text-anchor="${legX ? 'start' : 'end'}" fill="${sr.c}">${sr.name}</text>`).join('')}</g>`;
  s += `<text x="${W / 2}" y="${H - 16}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${xlab}</text>${brand(W, H, { dark: true })}</svg>`;
  return s;
}

// ===== Bridge rectifier =====
{
  // Current paths: the conducting pair is drawn in red, the blocking pair in grey.
  const panel = (ox, pos) => {
    const cx = ox + 300, cy = 170, r = 88, A = [cx, cy - r], B = [cx, cy + r], P = [cx + r, cy], N = [cx - r, cy];
    const on = pos ? ['D1', 'D4'] : ['D3', 'D2'], col = (d) => (on.includes(d) ? RED : '#94A3B8');
    const ac = pos ? RED : RED, sx = ox + 80;
    let s = '';
    // diamond edges: D1 A to +, D3 B to +, D2 − to A, D4 − to B
    const edge = (p, q, name, lx, ly) => { const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], a = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI; return wire(`M${p[0]} ${p[1]}L${q[0]} ${q[1]}`, col(name)) + diode(m[0], m[1], a, col(name)) + t(m[0] + lx, m[1] + ly, name, { c: col(name), w: 600, a: 'middle', sz: 13 }); };
    s += edge(A, P, 'D1', 26, -14) + edge(B, P, 'D3', 26, 26) + edge(N, A, 'D2', -26, -14) + edge(N, B, 'D4', -26, 26);
    // source wires: top terminal to A, bottom terminal to B
    s += wire(`M${sx} ${cy - 26}V40H${cx}V${A[1]}`, ac) + wire(`M${sx} ${cy + 26}V300H${cx}V${B[1]}`, ac) + src(sx, cy);
    // load: + to the top of RL, − around the bottom to the foot of RL
    const lx = ox + 520;
    s += wire(`M${P[0]} ${P[1]}H${ox + 450}V96H${lx}V${cy - 32}`, RED) + wire(`M${N[0]} ${N[1]}V326H${lx}V${cy + 32}`, RED) + hop(N[0], 300, ac) + resV(lx, cy, RED);
    s += dot(...A) + dot(...B) + dot(...P) + dot(...N);
    s += t(A[0] + 12, A[1] - 8, 'A', { w: 600 }) + t(B[0] + 12, B[1] + 20, 'B', { w: 600 }) + t(P[0] + 10, P[1] - 10, '+', { w: 700, sz: 17 }) + t(N[0] - 18, N[1] - 8, '−', { w: 700, sz: 17 });
    s += t(lx + 20, cy - 4, 'RL') + t(lx + 20, cy + 14, 'load', { c: '#475569', sz: 12 }) + t(sx - 34, cy + 5, 'Vs', { a: 'end' });
    s += t(sx + 14, cy - 34, pos ? 'A +' : 'A −', { c: RED, sz: 13 }) + t(sx + 14, cy + 46, pos ? 'B −' : 'B +', { c: RED, sz: 13 });
    s += t(ox + 300, 372, pos ? 'Positive half cycle: D1 and D4 conduct' : 'Negative half cycle: D3 and D2 conduct', { a: 'middle', w: 600, sz: 15 });
    s += t(ox + 300, 394, pos ? 'A → D1 → + → RL → − → D4 → B' : 'B → D3 → + → RL → − → D2 → A', { a: 'middle', c: '#475569', sz: 13 });
    return s;
  };
  save('bridge-rectifier-current-paths.svg', svg(1200, 404, panel(0, true) + panel(600, false) + '<path d="M600 30V380" stroke="#E2E8F0" stroke-width="2"/>'));

  // Waveforms: bridge, 12 V RMS, 2200 µF, 33 Ω. Each diode pair conducts on its own half cycle.
  const p = { ...DEFAULTS, topo: 'bridge', vrms: 12, C: 2200e-6, R: 33 }, s1 = steadyState(p), r1 = s1.rec, r0 = steadyState({ ...p, C: 0 }).rec;
  const pairA = r1.id.map((v, i) => (r1.vs[i] > 0 ? v : 0)), pairB = r1.id.map((v, i) => (r1.vs[i] < 0 ? v : 0));
  save('bridge-rectifier-waveforms.svg', plot(`Bridge rectifier, 12 V RMS, 33 Ω load (${fmt(s1.iLoad, 'A')} DC)`, [
    { unit: 'V', lines: [{ y: r0.vs, c: '#A78BFA', name: 'Secondary voltage' }, { y: r0.vo, c: '#64748B', name: 'Output, no capacitor', dash: true }, { y: r1.vo, c: '#F472B6', name: `Output with 2200 µF: ${fmt(s1.vdc, 'V')} DC, ${fmt(s1.ripple, 'V')} ripple` }], legX: 80 },
    { unit: 'A', lines: [{ y: pairA, c: '#FBBF24', name: 'D1 and D4 (positive half)' }, { y: pairB, c: '#22D3EE', name: 'D3 and D2 (negative half)' }] },
  ]));
  console.log('bridge example', { vdc: s1.vdc, ripple: s1.ripple, pk: s1.idPk, avg: s1.idAvg / 2, rms: s1.idRms / Math.SQRT2, piv: s1.piv, pd: s1.pDiode, vpk: s1.vpk });

  // Load regulation: DC output vs load current for a bridge and a centre tap from the same 12 V winding.
  const Rs = [6.8, 8.2, 10, 12, 15, 18, 22, 27, 33, 47, 68, 100, 150, 220, 470, 1000, 4700];
  const br = Rs.map((R) => steadyState({ ...p, R })), ct = Rs.map((R) => steadyState({ ...p, topo: 'ct', R }));
  const Vm = 12 * Math.SQRT2;
  save('bridge-rectifier-load-regulation.svg', chart({
    title: 'DC output vs load current, 12 V RMS winding, 2200 µF (simulated)',
    series: [
      { x: ct.map((s) => s.iLoad), y: ct.map((s) => s.vdc), c: '#22D3EE', name: 'Centre tap (one diode drop, 12-0-12 V)' },
      { x: br.map((s) => s.iLoad), y: br.map((s) => s.vdc), c: '#F472B6', name: 'Bridge (two diode drops)' },
      { x: [0, 2], y: [Vm, Vm], c: '#64748B', dash: true, name: `Winding peak Vm = ${fmt(Vm, 'V')}` },
    ],
    xr: [0, 2], yr: [8, 18], xticks: [0, 0.5, 1, 1.5, 2], yticks: [8, 10, 12, 14, 16, 18], xfmt: (x) => `${x} A`, yfmt: (v) => `${v} V`, xlab: 'DC load current', legY: 222, legX: 90,
  }));
  console.log('regulation', br.map((s, i) => `${Rs[i]}Ω ${s.iLoad.toFixed(3)}A ${s.vdc.toFixed(2)}V`).join(' | '));

  // Bridge module pins and the diode test readings.
  const mod = (x, y) => `<rect x="${x}" y="${y}" width="150" height="150" rx="10" fill="#1E293B"/><text x="${x + 75}" y="${y + 66}" ${F} font-size="15" font-weight="600" fill="#fff" text-anchor="middle">bridge</text><text x="${x + 75}" y="${y + 86}" ${F} font-size="13" fill="#CBD5E1" text-anchor="middle">module</text>` +
    [['+', 25], ['~', 58], ['~', 92], ['−', 125]].map(([l, dx]) => `<path d="M${x + dx} ${y + 150}V${y + 205}" stroke="#94A3B8" stroke-width="5"/><text x="${x + dx}" y="${y + 138}" ${F} font-size="18" font-weight="700" fill="#FDE68A" text-anchor="middle">${l}</text>`).join('');
  const rows = [['Red on ~, black on +', '0.5 to 0.7 V', GREEN], ['Red on +, black on ~', 'OL (open)', GREEN], ['Red on −, black on ~', '0.5 to 0.7 V', GREEN], ['Red on ~, black on −', 'OL (open)', GREEN], ['About 0 V both ways', 'shorted diode', RED], ['OL both ways', 'open diode', RED]];
  let tb = `<rect x="260" y="40" width="380" height="${40 + rows.length * 30}" rx="10" fill="#F8FAFC" stroke="#CBD5E1"/>` + t(280, 66, 'Meter on diode test, power off', { w: 600 }) ;
  rows.forEach(([a, b, c], i) => (tb += t(280, 98 + i * 30, a, { sz: 13 }) + t(620, 98 + i * 30, b, { sz: 13, c, a: 'end', w: 600 })));
  save('bridge-rectifier-module-test.svg', svg(660, 270, mod(60, 40) + t(135, 268, 'Typical in-line pin order', { a: 'middle', sz: 12, c: '#475569' }) + tb));
}

// ===== Voltage multiplier =====
{
  const g = (x, y) => `<path d="M${x - 12} ${y}H${x + 12}M${x - 7} ${y + 5}H${x + 7}M${x - 3} ${y + 10}H${x + 3}" stroke="${INK}" stroke-width="2"/>`;
  // Half wave (Greinacher) doubler.
  {
    const p = { ...DEFAULTS, topo: 'cw', stages: 1, vrms: 12, C: 100e-6, R: 10000 }, s = steadyState(p), Vm = 12 * Math.SQRT2;
    let b = wire('M80 146V70H190M210 70H330H400M440 70H520V146M520 194V250H80V194M330 70V250M520 70H620V128M620 192V250H520') + src(80, 170) + capH(200, 70) + diode(330, 160, -90) + diode(420, 70, 0) + capV(520, 170) + resV(620, 160);
    b += dot(330, 70) + dot(520, 70) + dot(330, 250) + dot(520, 250) + g(330, 262);
    b += t(200, 44, 'C1', { a: 'middle', w: 600 }) + t(200, 108, `holds Vm − Vf`, { a: 'middle', sz: 12, c: '#475569' }) + t(345, 165, 'D1', { w: 600 }) + t(420, 48, 'D2', { a: 'middle', w: 600 });
    b += t(540, 166, 'C2', { w: 600 }) + t(540, 184, 'holds 2Vm', { sz: 12, c: '#475569' }) + t(638, 156, 'RL') + t(40, 175, 'Vs', { a: 'end' });
    b += t(330, 30, 'clamp node: swings 0 to 2Vm', { a: 'middle', sz: 12, c: RED }) + t(640, 60, `Vout ≈ 2Vm`, { a: 'end', sz: 13, c: RED, w: 600 });
    b += t(350, 296, `12 V RMS, 100 µF, 10 kΩ: ${fmt(s.vdc, 'V')} DC from a ${fmt(Vm, 'V')} peak (simulated)`, { a: 'middle', sz: 13, c: '#475569' });
    save('voltage-multiplier-half-wave-doubler.svg', svg(700, 306, b));
    console.log('doubler', s.vdc, s.ripple, s.piv, s.vcMax);
  }
  // Two stage Cockcroft-Walton ladder (quadrupler).
  {
    const yT = 80, yB = 230, a = 150, P1 = 290, P2 = 430, Q0 = 220, Q1 = 360, Q2 = 500;
    const dia = (x1, y1, x2, y2, name, lx) => { const m = [(x1 + x2) / 2, (y1 + y2) / 2], an = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI; return wire(`M${x1} ${y1}L${x2} ${y2}`) + diode(m[0], m[1], an) + t(m[0] + lx, m[1] + 5, name, { w: 600, sz: 13, a: lx < 0 ? 'end' : 'start' }); };
    let b = wire(`M70 ${150 - 24}V${yT}H${a}H${P2}`) + wire(`M70 ${150 + 24}V300H${Q0}V${yB}H${Q2}`) + src(70, 150);
    b += dia(Q0, yB, P1, yT, 'D1', -18) + dia(P1, yT, Q1, yB, 'D2', -20) + dia(Q1, yB, P2, yT, 'D3', 20) + dia(P2, yT, Q2, yB, 'D4', 18);
    b += capH(220, yT) + capH(360, yT) + capH(290, yB) + capH(430, yB);
    b += wire(`M${Q2} ${yB}H620V${180 - 32}M620 ${180 + 32}V300H${Q0}`) + resV(620, 180);
    b += [[P1, yT], [P2, yT], [Q0, yB], [Q1, yB], [Q2, yB]].map(([x, y]) => dot(x, y)).join('') + dot(Q0, 300) + g(Q0, 312);
    b += t(220, yT - 26, 'C1', { a: 'middle', w: 600 }) + t(360, yT - 26, 'C3', { a: 'middle', w: 600 }) + t(290, yB + 36, 'C2', { a: 'middle', w: 600 }) + t(430, yB + 36, 'C4', { a: 'middle', w: 600 });
    b += t(P1, yT - 46, 'Vm + AC', { a: 'middle', sz: 12, c: RED }) + t(P2, yT - 46, '3Vm + AC', { a: 'middle', sz: 12, c: RED });
    b += t(Q1, yB + 24, '2Vm', { a: 'middle', sz: 12, c: RED }) + t(Q2 + 8, yB + 20, '4Vm', { sz: 12, c: RED, w: 600 }) + t(640, 176, 'RL') + t(30, 155, 'Vs', { a: 'end' });
    b += t(560, 40, 'pump column (top)', { a: 'middle', sz: 12, c: '#475569' }) + t(560, 58, 'smoothing column (bottom)', { a: 'middle', sz: 12, c: '#475569' });
    save('voltage-multiplier-cockcroft-walton.svg', svg(700, 330, b));
  }
  // Switch on: the doubler output climbs in steps.
  {
    const p = { ...DEFAULTS, topo: 'cw', stages: 1, vrms: 12, C: 100e-6, R: 10000 }, su = startup(p).rec;
    save('voltage-multiplier-startup.svg', plot('Half wave doubler switching on, 12 V RMS, 100 µF, 10 kΩ', [
      { unit: 'V', lines: [{ y: su.vs, c: '#A78BFA', name: 'Secondary voltage' }, { y: su.vz, c: '#34D399', name: 'Clamp node (C1 and source)' }, { y: su.vo, c: '#F472B6', name: 'Output (C2)' }], legX: 470 },
      { unit: 'A', lines: [{ y: su.id, c: '#FBBF24', name: 'D1 charging pulses' }], legX: 470 },
    ], `first ${Math.round(su.t[su.t.length - 1] * 50)} mains cycles after switch on, 50 Hz`));
  }
  // Output vs number of stages.
  {
    const base = { ...DEFAULTS, topo: 'cw', vrms: 12, C: 100e-6 }, Vm = 12 * Math.SQRT2, st = [1, 2, 3, 4];
    const noLoad = st.map((n) => 2 * n * Vm);
    const res = [[1e5, '#22D3EE', '100 kΩ'], [10000, '#F472B6', '10 kΩ'], [2200, '#FBBF24', '2.2 kΩ']].map(([R, c, l]) => ({ R, c, l, s: st.map((n) => steadyState({ ...base, stages: n, R })) }));
    save('voltage-multiplier-stages.svg', chart({
      title: 'Output vs number of stages, 12 V RMS, 100 µF per stage (simulated)',
      series: [{ x: st, y: noLoad, c: '#64748B', dash: true, pts: true, name: 'Ideal no-load, 2N × Vm' }, ...res.map((r) => ({ x: st, y: r.s.map((s) => s.vdc), c: r.c, pts: true, name: `Load ${r.l}`, labels: r.R === 2200 ? r.s.map((s, i) => [i, fmt(s.vdc, 'V'), 0, 18]) : [] }))],
      xr: [0.8, 4.2], yr: [0, 140], xticks: [1, 2, 3, 4], yticks: [0, 35, 70, 105, 140], xfmt: (x) => `${x} (×${2 * x})`, yfmt: (v) => `${v} V`, xlab: 'stages N (multiplication 2N)', legX: 90,
    }));
    res.forEach((r) => console.log('stages', r.l, r.s.map((s) => s.vdc.toFixed(2)).join(' ')));
  }
}

// ===== Schottky diode =====
{
  // Structure: PN junction vs metal to semiconductor (Schottky) junction.
  const blk = (x, y, w, h, fill, label, sub) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${INK}" stroke-width="2"/>` + t(x + w / 2, y + h / 2 + 2, label, { a: 'middle', w: 600 }) + (sub ? t(x + w / 2, y + h / 2 + 20, sub, { a: 'middle', sz: 11, c: '#475569' }) : '');
  let b = t(170, 30, 'PN junction diode', { a: 'middle', w: 700, sz: 15 }) + t(510, 30, 'Schottky diode', { a: 'middle', w: 700, sz: 15 });
  b += blk(60, 60, 220, 22, '#CBD5E1', 'metal contact') + blk(60, 82, 220, 70, '#FECDD3', 'P type silicon', 'holes') + blk(60, 152, 220, 70, '#BFDBFE', 'N type silicon', 'electrons') + blk(60, 222, 220, 22, '#CBD5E1', 'metal contact');
  b += `<path d="M60 152H280" stroke="${RED}" stroke-width="3"/>` + t(290, 156, 'PN junction', { sz: 12, c: RED });
  b += blk(400, 60, 220, 56, '#E2E8F0', 'metal anode', 'for example Mo, Pt, Cr') + blk(400, 116, 220, 106, '#BFDBFE', 'N type silicon', 'electrons only') + blk(400, 222, 220, 22, '#CBD5E1', 'ohmic contact');
  b += `<path d="M400 116H620" stroke="${RED}" stroke-width="3"/>` + t(626, 120, 'barrier', { sz: 12, c: RED });
  b += t(170, 272, 'Vf about 0.6 to 0.7 V, slow reverse recovery', { a: 'middle', sz: 12, c: '#475569' }) + t(510, 272, 'Vf about 0.15 to 0.45 V, almost no recovery', { a: 'middle', sz: 12, c: '#475569' });
  b += t(170, 292, 'minority carriers stored in the junction', { a: 'middle', sz: 12, c: '#475569' }) + t(510, 292, 'majority carriers only, more leakage', { a: 'middle', sz: 12, c: '#475569' });
  save('schottky-diode-structure.svg', svg(700, 300, b));

  // Same 6 V bridge with silicon and Schottky diodes.
  const p = { ...DEFAULTS, topo: 'bridge', vrms: 6, C: 4700e-6, R: 10, rd: 0.05 };
  const si = steadyState({ ...p, vf: 0.75 }), sc = steadyState({ ...p, vf: 0.35 });
  save('schottky-diode-bridge-comparison.svg', plot('6 V RMS bridge, 4700 µF, 10 Ω load: Schottky vs silicon diodes', [
    { unit: 'V', lines: [{ y: sc.rec.vs, c: '#A78BFA', name: 'Secondary voltage' }, { y: sc.rec.vo, c: '#34D399', name: `Schottky, Vf 0.35 V: ${fmt(sc.vdc, 'V')} DC` }, { y: si.rec.vo, c: '#F472B6', name: `Silicon, Vf 0.75 V: ${fmt(si.vdc, 'V')} DC` }], legX: 80 },
    { unit: 'A', lines: [{ y: sc.rec.id, c: '#34D399', name: 'Schottky diode current' }, { y: si.rec.id, c: '#F472B6', name: 'Silicon diode current' }] },
  ]));
  console.log('schottky cmp', { sc: [sc.vdc, sc.iLoad, sc.pDiode, sc.pLoad, sc.idPk], si: [si.vdc, si.iLoad, si.pDiode, si.pLoad, si.idPk] });

  // Diode loss vs load current, 5 V class bridge.
  const Rs = [2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2, 10, 15, 22, 33, 68];
  const a = Rs.map((R) => steadyState({ ...p, R, vf: 0.35 })), c = Rs.map((R) => steadyState({ ...p, R, vf: 0.75 }));
  save('schottky-diode-loss.svg', chart({
    title: 'Total bridge diode loss vs load current, 6 V RMS, 4700 µF (simulated)',
    series: [{ x: c.map((s) => s.iLoad), y: c.map((s) => s.pDiode), c: '#F472B6', name: 'Silicon, Vf 0.75 V, Rd 0.05 Ω', pts: true }, { x: a.map((s) => s.iLoad), y: a.map((s) => s.pDiode), c: '#34D399', name: 'Schottky, Vf 0.35 V, Rd 0.05 Ω', pts: true }],
    xr: [0, 2], yr: [0, 4], xticks: [0, 0.5, 1, 1.5, 2], yticks: [0, 1, 2, 3, 4], xfmt: (x) => `${x} A`, yfmt: (v) => `${v} W`, xlab: 'DC load current', legX: 90,
  }));
  console.log('loss', Rs.map((R, i) => `${R}Ω Si ${c[i].iLoad.toFixed(3)}A ${c[i].pDiode.toFixed(3)}W | Sch ${a[i].iLoad.toFixed(3)}A ${a[i].pDiode.toFixed(3)}W`).join('\n'));
}
