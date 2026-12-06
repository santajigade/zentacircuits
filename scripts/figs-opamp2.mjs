// Figures for the voltage follower, summing amplifier and differential amplifier articles (6 Dec 2026).
// Every curve and every number in a chart label comes from the op amp lab engine (src/sim/opamp.js).
// Run: node scripts/figs-opamp.mjs
import { writeFileSync } from 'node:fs';
import { model, gainAt, openLoopAt, simulate, transfer, DEFAULTS } from '../src/sim/opamp.js';
import { fmtSI } from '../src/sim/format.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const INK = '#0F172A', RED = '#BE123C', BLUE = '#1D4ED8', GREY = '#475569', AMBER = '#B45309';
const fmt = (v, u) => fmtSI(v, u).replace(/(\.\d*?)0+ /, '$1 ').replace(/\. /, ' ').replace(/^-/, '−');
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };
const svg = (w, h, body) => { const H = h + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const t = (x, y, s, { c = INK, a = 'start', sz = 14, w = 400 } = {}) => `<text x="${x}" y="${y}" ${F} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const wire = (d, c = INK, w = 2.5) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linejoin="round"/>`;
const dot = (x, y, c = INK) => `<circle cx="${x}" cy="${y}" r="4" fill="${c}"/>`;
const term = (x, y) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#fff" stroke="${INK}" stroke-width="2"/>`;
const resV = (x, y) => `<rect x="${x - 11}" y="${y - 30}" width="22" height="60" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>`;
const resH = (x, y) => `<rect x="${x - 30}" y="${y - 11}" width="60" height="22" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>`;
const gnd = (x, y) => `<path d="M${x - 12} ${y}H${x + 12}M${x - 7} ${y + 5}H${x + 7}M${x - 3} ${y + 10}H${x + 3}" stroke="${INK}" stroke-width="2"/>`;
// Op amp triangle with its tip at (x + 100, y); top input at y − 25, bottom input at y + 25. top = '−' or '+'.
const amp = (x, y, top = '−') => `<path d="M${x} ${y - 52}V${y + 52}L${x + 100} ${y}Z" fill="#F8FAFC" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>` +
  t(x + 9, y - 19, top, { w: 700, sz: 18 }) + t(x + 9, y + 32, top === '−' ? '+' : '−', { w: 700, sz: top === '−' ? 16 : 18 });
const arrow = (x1, y1, x2, y2, c) => { const a = Math.atan2(y2 - y1, x2 - x1), h = 8; return `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="2"/><path d="M${x2} ${y2}L${x2 - h * Math.cos(a - 0.4)} ${y2 - h * Math.sin(a - 0.4)}L${x2 - h * Math.cos(a + 0.4)} ${y2 - h * Math.sin(a + 0.4)}Z" fill="${c}"/>`; };

// Dark x-y chart with the logo in the bottom right corner (same style as the other figure scripts).
function chart({ title, series, xr, yr, xticks, yticks, xfmt, yfmt, xlab, legX, legY = 18, h = 300, X: Xf }) {
  const W = 720, L = 74, R = 700, y0 = 46, H = h + 96, [x0, x1] = xr, [mn, mx] = yr;
  const X = Xf ? (x) => L + Xf(x) * (R - L) : (x) => L + ((x - x0) / (x1 - x0)) * (R - L), Y = (v) => y0 + h - ((Math.min(mx, Math.max(mn, v)) - mn) / (mx - mn)) * h;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/><text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  s += `<g stroke="#1E293B">${xticks.map((x) => `<path d="M${X(x)} ${y0}V${y0 + h}"/>`).join('')}${yticks.map((v) => `<path d="M${L} ${Y(v)}H${R}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${xticks.map((x) => `<text x="${X(x)}" y="${y0 + h + 17}" text-anchor="middle">${String(xfmt(x)).replace(/^-/, '−')}</text>`).join('')}${yticks.map((v) => `<text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${String(yfmt(v)).replace(/^-/, '−')}</text>`).join('')}</g>`;
  series.forEach((sr) => {
    s += `<path d="${sr.x.map((x, i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(sr.y[i]).toFixed(1)}`).join('')}" fill="none" stroke="${sr.c}" stroke-width="${sr.w ?? 2.4}"${sr.dash ? ' stroke-dasharray="6 5"' : ''}/>`;
    (sr.marks || []).forEach(([x, y, txt, dx = 8, dy = -8, al = 'start']) => (s += `<circle cx="${X(x)}" cy="${Y(y)}" r="4.5" fill="${sr.c}"/><text x="${X(x) + dx}" y="${Y(y) + dy}" text-anchor="${al}" ${M} font-size="11" fill="${sr.c}">${txt}</text>`));
  });
  s += `<g ${F} font-size="12">${series.filter((sr) => sr.name).map((sr, i) => `<text x="${legX ?? R - 8}" y="${y0 + legY + i * 17}" text-anchor="${legX ? 'start' : 'end'}" fill="${sr.c}">${sr.name}</text>`).join('')}</g>`;
  s += `<text x="${W / 2}" y="${H - 16}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${xlab}</text>${brand(W, H, { dark: true })}</svg>`;
  return s;
}
const B = { ...DEFAULTS };
const logs = (a, b, n) => Array.from({ length: n + 1 }, (_, k) => 10 ** (a + ((b - a) * k) / n));
const db = (x) => 20 * Math.log10(x);
const pick = (s, every = 1) => ({ t: [...s.t].filter((_, k) => k % every === 0), vin: [...s.vin].filter((_, k) => k % every === 0), vo: [...s.vo].filter((_, k) => k % every === 0), ideal: [...s.ideal].filter((_, k) => k % every === 0) });

// ---------- Op amp article ----------
// Figure 1: op amp symbol with its five terminals, and the LM741 8 pin DIP pinout.
const res = (x, y, v = false) => (v ? resV(x, y) : resH(x, y));

// ---------- Voltage follower article ----------
// Figure 1: the loading problem. A 1 V source with 10 kΩ inside drives a 1 kΩ load directly, then through a follower.
{
  let b = '';
  const Vs = 1, Rs = 10e3, RL = 1e3, direct = (Vs * RL) / (Rs + RL);
  const mb = model({ ...B, cfg: 'buf', amp: '741' }), buffered = Vs * mb.G0;
  // Left: direct connection.
  b += `<circle cx="70" cy="170" r="26" fill="#fff" stroke="${INK}" stroke-width="2.5"/>` + t(70, 166, '+', { a: 'middle', sz: 16, w: 700 }) + t(70, 184, '−', { a: 'middle', sz: 16, w: 700 });
  b += wire('M70 144V90H110') + resH(140, 90) + wire('M170 90H260V140') + resV(260, 170) + wire('M260 200V250H70V196') + dot(260, 90);
  b += t(30, 175, 'Vs', { a: 'end', w: 600, c: AMBER }) + t(140, 70, 'Rs 10 kΩ', { a: 'middle', w: 600 }) + t(280, 175, 'RL 1 kΩ', { w: 600 });
  b += t(140, 116, 'inside the sensor', { a: 'middle', sz: 11, c: GREY });
  b += t(170, 290, `Vload = ${fmt(direct, 'V')} for Vs = 1 V`, { a: 'middle', w: 700, c: RED, sz: 15 });
  // Right: through a follower.
  const ox = 420;
  b += `<circle cx="${ox + 50}" cy="170" r="26" fill="#fff" stroke="${INK}" stroke-width="2.5"/>` + t(ox + 50, 166, '+', { a: 'middle', sz: 16, w: 700 }) + t(ox + 50, 184, '−', { a: 'middle', sz: 16, w: 700 });
  b += wire(`M${ox + 50} 144V90H${ox + 85}`) + resH(ox + 115, 90) + wire(`M${ox + 145} 90H${ox + 175}V145H${ox + 200}`);
  b += amp(ox + 200, 170, '+') + wire(`M${ox + 200} 195H${ox + 185}V230H${ox + 320}V170M${ox + 300} 170H${ox + 360}V185`) + dot(ox + 320, 170) + resV(ox + 360, 215) + wire(`M${ox + 360} 245V265H${ox + 50}V196`);
  b += t(ox + 10, 175, 'Vs', { a: 'end', w: 600, c: AMBER }) + t(ox + 115, 70, 'Rs 10 kΩ', { a: 'middle', w: 600 }) + t(ox + 378, 220, 'RL 1 kΩ', { w: 600 });
  b += t(ox + 175, 80, 'I ≈ 0', { a: 'middle', sz: 12, c: RED });
  b += t(ox + 200, 300, `Vload = ${fmt(buffered, 'V').replace(/(\.\d{4})\d+/, '$1')} (gain ${mb.G0.toFixed(6)})`, { a: 'middle', w: 700, c: RED, sz: 15 });
  b += '<path d="M380 30V300" stroke="#E2E8F0" stroke-width="2"/>';
  console.log('vf fig1', direct, buffered);
  save('voltage-follower-loading.svg', svg(860, 310, b));
}

// Figure 2: LM741 follower step response, small step (exponential) and large step (slew limited), each scaled to its final level.
{
  const sm = simulate({ ...B, cfg: 'buf', wave: 'square', vin: 0.02, f: 20e3 }), lg = simulate({ ...B, cfg: 'buf', wave: 'square', vin: 5, f: 20e3 });
  const edge = (s, L) => { const n = s.vo.length - 1 - s.N, x = [], y = []; for (let k = 0; k <= s.N / 2; k += 2) { x.push(k * s.dt * 1e6); y.push((s.vo[n + k] + L) / (2 * L)); } return { x, y }; };
  const a = edge(sm, sm.vo[sm.vo.length - 1 - sm.N + sm.N / 2]), c = edge(lg, lg.vo[lg.vo.length - 1 - lg.N + lg.N / 2]);
  const m = model({ ...B, cfg: 'buf' }), trSmall = m.tau * Math.log(9), trBig = (0.8 * 10) / 0.5e6;
  console.log('vf fig2', trSmall, trBig);
  save('voltage-follower-step.svg', chart({
    title: 'LM741 follower: small and large steps, each scaled to its final level (simulated)',
    series: [{ x: a.x, y: a.y, c: '#22D3EE', name: `±20 mV square: exponential, rise time ${fmt(trSmall, 's')}` }, { x: c.x, y: c.y, c: '#FBBF24', name: `±5 V square: slew limited ramp, rise time ${fmt(trBig, 's')}` }],
    xr: [0, 25], yr: [-0.1, 1.2], xticks: [0, 5, 10, 15, 20, 25], yticks: [0, 0.2, 0.4, 0.6, 0.8, 1], xfmt: (x) => `${x} µs`, yfmt: (v) => `${Math.round(v * 100)} %`,
    xlab: 'Time after the input edge. Large step slope = slew rate, 0.5 V/µs', legX: 380, legY: 235,
  }));
}

// Figure 3: follower bandwidth on the LM741 and the TL071: the closed loop gain stays at 0 dB up to about GBW.
{
  const fs = logs(2, 8, 240), X = (f) => (Math.log10(f) - 2) / 6;
  const series = [];
  [['741', '#94A3B8', '#22D3EE'], ['tl071', '#64748B', '#FBBF24']].forEach(([amp, co, cc]) => {
    const m = model({ ...B, cfg: 'buf', amp });
    series.push({ x: fs, y: fs.map((f) => db(openLoopAt(m, f))), c: co, w: 1.6, name: `${m.a.name} open loop` });
    series.push({ x: fs, y: fs.map((f) => db(gainAt(m, f).mag)), c: cc, name: `${m.a.name} follower: fc = ${fmt(m.fc, 'Hz')}`, marks: [[m.fc, db(m.G0 / Math.SQRT2), fmt(m.fc, 'Hz'), -8, 18, 'end']] });
    console.log('vf fig3', amp, m.fc);
  });
  save('voltage-follower-bandwidth.svg', chart({
    title: 'Voltage follower bandwidth: LM741 and TL071 (simulated)', series, X, xr: [100, 1e8], yr: [-40, 80],
    xticks: [100, 1e3, 1e4, 1e5, 1e6, 1e7], yticks: [-40, -20, 0, 20, 40, 60, 80], xfmt: (f) => fmt(f, 'Hz'), yfmt: (v) => `${v} dB`,
    xlab: 'Frequency (log scale). A follower gets the full GBW', legX: 90, legY: 222,
  }));
}

// ---------- Summing amplifier article ----------
// Figure 1: three input inverting summer with the currents adding at the virtual ground.
{
  let b = '';
  const ax = 360, ay = 190, nx = 250;
  [[90, 'V1', 'R1', 'I1'], [150, 'V2', 'R2', 'I2'], [210, 'V3', 'R3', 'I3']].forEach(([y, v, r, i]) => {
    b += term(46, y) + wire(`M50 ${y}H120`) + resH(150, y) + wire(`M180 ${y}H${nx}`) + dot(nx, y);
    b += t(30, y + 5, v, { a: 'end', w: 600, c: AMBER }) + t(150, y - 18, r, { a: 'middle', w: 600 }) + arrow(195, y + 14, 235, y + 14, RED) + t(215, y + 30, i, { a: 'middle', sz: 11, c: RED });
  });
  b += wire(`M${nx} 90V${ay - 25}H${ax}`) + wire(`M${nx} 210V${ay - 25}`);
  b += amp(ax, ay) + wire(`M${ax} ${ay + 25}H${ax - 30}V${ay + 70}`) + gnd(ax - 30, ay + 70);
  b += wire(`M${nx} 90V40H${ax + 20}`) + resH(ax + 50, 40) + wire(`M${ax + 80} 40H${ax + 140}V${ay}`) + wire(`M${ax + 100} ${ay}H${ax + 190}`) + dot(ax + 140, ay) + term(ax + 194, ay);
  b += t(ax + 50, 22, 'Rf', { a: 'middle', w: 600 }) + arrow(ax + 22, 62, ax + 80, 62, RED) + t(ax + 50, 80, 'If = I1 + I2 + I3', { a: 'middle', sz: 12, c: RED });
  b += t(ax + 194, ay - 16, 'Vout', { a: 'middle', w: 600, c: BLUE }) + t(nx + 8, ay - 34, 'virtual ground, 0 V', { sz: 11, c: GREY });
  b += t(300, 330, 'Vout = −Rf × (V1/R1 + V2/R2 + V3/R3)', { a: 'middle', w: 700, c: RED, sz: 16 });
  save('summing-amplifier-circuit.svg', svg(600, 345, b));
}

// Figure 2: TL071 summer, all resistors 10 kΩ: V1 = 1 V peak sine, V2 = 2 V DC. Output −(V1 + V2).
{
  const p = { ...B, cfg: 'sum', amp: 'tl071', R1: 10e3, R2: 10e3, Rf: 10e3, vin: 1, v2: 2 }, s = simulate(p), d = pick(s);
  const hi = Math.max(...s.vo), lo = Math.min(...s.vo);
  save('summing-amplifier-waveforms.svg', chart({
    title: 'Summing amplifier, TL071, all resistors 10 kΩ, 1 kHz (simulated)',
    series: [{ x: d.t.map((x) => x * 1e3), y: d.t.map(() => 2), c: '#A78BFA', name: 'V2: 2 V DC' }, { x: d.t.map((x) => x * 1e3), y: d.vin, c: '#FBBF24', name: 'V1: 1 V peak sine' },
      { x: d.t.map((x) => x * 1e3), y: d.vo, c: '#22D3EE', name: `Vout = −(V1 + V2): ${fmt(lo, 'V')} to ${fmt(hi, 'V')}` }],
    xr: [0, 2], yr: [-4, 4], xticks: [0, 0.5, 1, 1.5, 2], yticks: [-4, -3, -2, -1, 0, 1, 2, 3, 4], xfmt: (x) => `${x} ms`, yfmt: (v) => `${v} V`,
    xlab: 'Time: two periods. The DC input shifts the inverted sine down by 2 V', legX: 90, legY: 18,
  }));
  console.log('sum fig2', hi, lo);
}

// Figure 3: bandwidth of a unity gain per input summer with 1, 2 and 4 inputs on a TL071 (noise gain 1 + n).
// n inputs of 10 kΩ act like one 10 kΩ input plus (n − 1) inputs in parallel, so R2 = 10 kΩ/(n − 1) with V2 = 0.
{
  const fs = logs(3, 7, 240), X = (f) => (Math.log10(f) - 3) / 4;
  const series = [[1, '#F472B6'], [2, '#FBBF24'], [4, '#22D3EE']].map(([n, c]) => {
    const m = n === 1 ? model({ ...B, cfg: 'inv', amp: 'tl071', R1: 10e3, Rf: 10e3 }) : model({ ...B, cfg: 'sum', amp: 'tl071', R1: 10e3, R2: 10e3 / (n - 1), Rf: 10e3 });
    console.log('sum fig3', n, m.noiseGain, m.fc);
    return { x: fs, y: fs.map((f) => db(gainAt(m, f).mag)), c, name: `${n} input${n > 1 ? 's' : ''}: noise gain ${Math.round(m.noiseGain)}, fc = ${fmt(m.fc, 'Hz')}`, marks: [[m.fc, db(Math.abs(m.G0) / Math.SQRT2), '', 0, 0]] };
  });
  save('summing-amplifier-bandwidth.svg', chart({
    title: 'Gain from one input of a TL071 summer, every input 10 kΩ (simulated)', series, X, xr: [1e3, 1e7], yr: [-30, 10],
    xticks: [1e3, 1e4, 1e5, 1e6, 1e7], yticks: [-30, -20, -10, 0, 10], xfmt: (f) => fmt(f, 'Hz'), yfmt: (v) => `${v} dB`,
    xlab: 'Frequency (log scale). More inputs, more noise gain, less bandwidth', legX: 90, legY: 175,
  }));
}

// ---------- Differential amplifier article ----------
// Figure 1: four resistor difference amplifier.
{
  let b = '';
  const ax = 330, ay = 170;
  b += amp(ax, ay) + term(56, ay - 25) + wire(`M60 ${ay - 25}H120`) + resH(150, ay - 25) + wire(`M180 ${ay - 25}H${ax}`) + dot(250, ay - 25);
  b += wire(`M250 ${ay - 25}V70H${ax + 20}`) + resH(ax + 50, 70) + wire(`M${ax + 80} 70H${ax + 150}V${ay}`) + wire(`M${ax + 100} ${ay}H${ax + 200}`) + dot(ax + 150, ay) + term(ax + 204, ay);
  b += term(56, ay + 25) + wire(`M60 ${ay + 25}H120`) + resH(150, ay + 25) + wire(`M180 ${ay + 25}H${ax}`) + dot(250, ay + 25) + wire(`M250 ${ay + 25}V${ay + 55}`) + resV(250, ay + 85) + wire(`M250 ${ay + 115}V${ay + 125}`) + gnd(250, ay + 125);
  b += t(40, ay - 20, 'V1', { a: 'end', w: 600, c: AMBER }) + t(40, ay + 30, 'V2', { a: 'end', w: 600, c: '#7C3AED' });
  b += t(150, ay - 43, 'R1', { a: 'middle', w: 600 }) + t(150, ay + 57, 'R3', { a: 'middle', w: 600 }) + t(ax + 50, 50, 'R2 (Rf)', { a: 'middle', w: 600 }) + t(232, ay + 90, 'R4', { a: 'end', w: 600 });
  b += t(ax + 204, ay - 16, 'Vout', { a: 'middle', w: 600, c: BLUE });
  b += t(275, ay + 72, 'V+ = V2 × R4/(R3 + R4)', { sz: 11, c: RED });
  b += t(330, 340, 'R3 = R1 and R4 = R2:  Vout = (R2 / R1) × (V2 − V1)', { a: 'middle', w: 700, c: RED, sz: 15 });
  save('differential-amplifier-circuit.svg', svg(660, 355, b));
}

// Figure 2: TL071, R1 = R3 = 10 kΩ, R2 = R4 = 100 kΩ. V1 = 0.2 V peak sine, V2 = 0.5 V DC: Vout = 10 × (V2 − V1).
{
  const p = { ...B, cfg: 'diff', amp: 'tl071', R1: 10e3, Rf: 100e3, vin: 0.2, v2: 0.5 }, s = simulate(p), d = pick(s);
  const hi = Math.max(...s.vo), lo = Math.min(...s.vo);
  save('differential-amplifier-waveforms.svg', chart({
    title: 'Difference amplifier, gain 10, TL071, 1 kHz (simulated)',
    series: [{ x: d.t.map((x) => x * 1e3), y: d.t.map(() => 0.5), c: '#A78BFA', name: 'V2: 0.5 V DC' }, { x: d.t.map((x) => x * 1e3), y: d.vin, c: '#FBBF24', name: 'V1: 0.2 V peak sine' },
      { x: d.t.map((x) => x * 1e3), y: d.vo, c: '#22D3EE', name: `Vout = 10 × (V2 − V1): ${fmt(lo, 'V')} to ${fmt(hi, 'V')}` }],
    xr: [0, 2], yr: [-2, 10], xticks: [0, 0.5, 1, 1.5, 2], yticks: [-2, 0, 2, 4, 6, 8, 10], xfmt: (x) => `${x} ms`, yfmt: (v) => `${v} V`,
    xlab: 'Time: two periods. Output centred on 10 × 0.5 V = 5 V', legX: 90, legY: 18,
  }));
  console.log('diff fig2', hi, lo);
}

// Figure 3: common mode rejection set by one mismatched resistor (R4 high by ε), for gains 1, 10 and 100 (near ideal op amp).
{
  const eps = logs(-4, -1, 120), X = (e) => (Math.log10(e) + 4) / 3;
  const series = [[10e3, 10e3, '#F472B6'], [10e3, 100e3, '#FBBF24'], [1e3, 100e3, '#22D3EE']].map(([R1, Rf, c]) => {
    const y = eps.map((e) => { const m = model({ ...B, amp: 'ideal', cfg: 'diff', R1, Rf, mis: e, cm: true }); return db(m.Ad / m.gIdeal); });
    const m1 = model({ ...B, amp: 'ideal', cfg: 'diff', R1, Rf, mis: 0.01, cm: true });
    console.log('diff fig3', Rf / R1, db(m1.Ad / m1.gIdeal));
    return { x: eps, y, c, name: `Gain ${Rf / R1}: ${db(m1.Ad / m1.gIdeal).toFixed(1)} dB at 1 %`, marks: [[0.01, db(m1.Ad / m1.gIdeal), '', 0, 0]] };
  });
  save('differential-amplifier-cmrr.svg', chart({
    title: 'CMRR set by one resistor that is off by ε (simulated model)', series, X, xr: [1e-4, 0.1], yr: [20, 120],
    xticks: [1e-4, 1e-3, 1e-2, 1e-1], yticks: [20, 40, 60, 80, 100, 120], xfmt: (e) => `${+(e * 100).toPrecision(2)} %`, yfmt: (v) => `${v} dB`,
    xlab: 'Mismatch ε (log scale). 10 times better matching, 20 dB more', legX: 430, legY: 18,
  }));
}
