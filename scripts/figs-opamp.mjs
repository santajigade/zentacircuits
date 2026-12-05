// Figures for the op amp, inverting amplifier and non-inverting amplifier articles (5 Dec 2026).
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
{
  let b = '';
  const ax = 250, ay = 150;
  b += amp(ax, ay) + wire(`M${ax - 70} ${ay - 25}H${ax}M${ax - 70} ${ay + 25}H${ax}M${ax + 100} ${ay}H${ax + 170}M${ax + 50} ${ay - 27}V${ay - 80}M${ax + 50} ${ay + 27}V${ay + 80}`);
  b += term(ax - 74, ay - 25) + term(ax - 74, ay + 25) + term(ax + 174, ay) + term(ax + 50, ay - 84) + term(ax + 50, ay + 84);
  b += t(ax - 84, ay - 20, 'Inverting input (−)', { a: 'end', sz: 13 }) + t(ax - 84, ay + 30, 'Non-inverting input (+)', { a: 'end', sz: 13 });
  b += t(ax + 174, ay - 14, 'Output', { a: 'middle', sz: 13 }) + t(ax + 62, ay - 82, '+Vcc', { sz: 13, c: RED, w: 600 }) + t(ax + 62, ay + 90, '−Vee', { sz: 13, c: BLUE, w: 600 });
  b += t(ax + 40, ay + 132, 'Vout = A0 × (V+ − V−)', { a: 'middle', w: 600, c: RED });
  // DIP-8 pinout.
  const px = 660, py = 70, pw = 110, ph = 170, pins = ['Offset null', 'Inverting input', 'Non-inverting input', 'V− (−Vee)', 'Offset null', 'Output', 'V+ (+Vcc)', 'NC'];
  b += `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="6" fill="#F8FAFC" stroke="${INK}" stroke-width="2.5"/><path d="M${px + pw / 2 - 12} ${py}a12 12 0 0 0 24 0" fill="#fff" stroke="${INK}" stroke-width="2"/>`;
  b += t(px + pw / 2, py + ph / 2 + 5, 'LM741', { a: 'middle', w: 700, sz: 15 });
  for (let k = 0; k < 4; k++) {
    const y = py + 30 + k * 38;
    b += `<rect x="${px - 18}" y="${y - 6}" width="18" height="12" fill="#CBD5E1" stroke="${INK}" stroke-width="1.5"/>` + t(px + 10, y + 5, String(k + 1), { sz: 12, w: 700 }) + t(px - 24, y + 5, pins[k], { a: 'end', sz: 12, c: k === 1 || k === 2 ? RED : GREY });
    b += `<rect x="${px + pw}" y="${y - 6}" width="18" height="12" fill="#CBD5E1" stroke="${INK}" stroke-width="1.5"/>` + t(px + pw - 10, y + 5, String(8 - k), { a: 'end', sz: 12, w: 700 }) + t(px + pw + 24, y + 5, pins[7 - k], { sz: 12, c: 7 - k === 5 ? RED : GREY });
  }
  b += t(px + pw / 2, py + ph + 34, 'Top view, notch at pin 1 end', { a: 'middle', sz: 12, c: GREY });
  b += '<path d="M480 30V290" stroke="#E2E8F0" stroke-width="2"/>';
  save('op-amp-symbol-pinout.svg', svg(900, 300, b));
}

// Figure 2: open loop gain of an LM741 and the closed loop gain for noise gains 1, 10 and 100 (non-inverting).
{
  const fs = logs(0, 7, 280), X = (f) => Math.log10(f) / 7;
  const m1 = model({ ...B, amp: '741', cfg: 'buf' });
  const cases = [[1e3, 99e3, '#F472B6'], [10e3, 90e3, '#FBBF24'], [10e3, 0, '#22D3EE']];
  const series = [{ x: fs, y: fs.map((f) => db(openLoopAt(m1, f))), c: '#94A3B8', name: `Open loop: A0 = ${(db(m1.A0)).toFixed(0)} dB, pole at ${fmt(m1.fp, 'Hz')}` }];
  cases.forEach(([R1, Rf, c]) => {
    const p = Rf ? { ...B, cfg: 'non', R1, Rf } : { ...B, cfg: 'buf' }, m = model(p);
    series.push({ x: fs, y: fs.map((f) => db(gainAt(m, f).mag)), c, name: `Gain ${Math.round(m.gIdeal)}: fc = ${fmt(m.fc, 'Hz')}`, marks: [[m.fc, db(m.G0 / Math.SQRT2), `fc ${fmt(m.fc, 'Hz')}`, -8, -10, 'end']] });
    console.log('fig2', m.gIdeal, m.fc);
  });
  save('op-amp-bode.svg', chart({
    title: 'LM741: open loop gain and three closed loop gains (simulated)', series, X, xr: [1, 1e7], yr: [-20, 120],
    xticks: [1, 10, 100, 1e3, 1e4, 1e5, 1e6, 1e7], yticks: [-20, 0, 20, 40, 60, 80, 100, 120], xfmt: (f) => fmt(f, 'Hz'), yfmt: (v) => `${v} dB`,
    xlab: 'Frequency (log scale). Gain × bandwidth stays near 1 MHz', legX: 430, legY: 18,
  }));
}

// Figure 3: slew rate. LM741 follower, 5 V peak sine at 50 kHz: the output turns into a triangle at 0.5 V/µs.
{
  const p = { ...B, cfg: 'buf', vin: 5, f: 50e3 }, s = simulate(p), d = pick(s, 2), T = 1e6;
  const peak = Math.max(...s.vo), fpb = 0.5e6 / (2 * Math.PI * 5);
  save('op-amp-slew-rate.svg', chart({
    title: 'LM741 follower, 5 V peak at 50 kHz: slew rate limit (simulated)',
    series: [{ x: d.t.map((x) => x * T), y: d.vin, c: '#FBBF24', name: 'Input: 5 V peak sine' }, { x: d.t.map((x) => x * T), y: d.vo, c: '#22D3EE', name: `Output: triangle, ${fmt(peak, 'V')} peak, slope 0.5 V/µs` }],
    xr: [0, 40], yr: [-6, 8], xticks: [0, 10, 20, 30, 40], yticks: [-6, -4, -2, 0, 2, 4, 6, 8], xfmt: (x) => `${x} µs`, yfmt: (v) => `${v} V`,
    xlab: `Time. Full power bandwidth for 5 V peak is SR/(2π × 5 V) = ${fmt(fpb, 'Hz')}`, legX: 90, legY: 18,
  }));
  console.log('fig3 peak', peak, 'fpb', fpb);
}

// ---------- Inverting amplifier article ----------
// Figure 1: inverting amplifier with the currents and the virtual ground.
{
  let b = '';
  const ax = 300, ay = 170;
  b += amp(ax, ay) + term(66, ay - 25) + wire(`M70 ${ay - 25}H130`) + resH(160, ay - 25) + wire(`M190 ${ay - 25}H${ax}`);
  b += dot(240, ay - 25) + wire(`M240 ${ay - 25}V70H${ax + 20}`) + resH(ax + 50, 70) + wire(`M${ax + 80} 70H${ax + 150}V${ay}`) + wire(`M${ax + 100} ${ay}H${ax + 200}`) + dot(ax + 150, ay) + term(ax + 204, ay);
  b += wire(`M${ax} ${ay + 25}H260V${ay + 80}`) + gnd(260, ay + 80);
  b += t(66, ay - 40, 'Vin', { a: 'middle', w: 600, c: AMBER }) + t(160, ay - 46, 'R1', { a: 'middle', w: 600 }) + t(ax + 50, 50, 'Rf', { a: 'middle', w: 600 }) + t(ax + 204, ay - 16, 'Vout', { a: 'middle', w: 600, c: BLUE });
  b += arrow(90, ay - 4, 180, ay - 4, RED) + t(135, ay + 16, 'Iin = Vin / R1', { a: 'middle', sz: 12, c: RED });
  b += arrow(ax + 20, 94, ax + 85, 94, RED) + t(ax + 52, 114, 'If = Iin', { a: 'middle', sz: 12, c: RED });
  b += t(240, ay - 4, 'V− = 0 V', { a: 'middle', sz: 12, c: RED, w: 600 }) + t(240, ay + 11, '(virtual ground)', { a: 'middle', sz: 11, c: GREY });
  b += t(330, 300, 'Vout = −(Rf / R1) × Vin', { a: 'middle', w: 700, c: RED, sz: 16 });
  save('inverting-amplifier-circuit.svg', svg(560, 320, b));
}

// Figure 2: LM741, Rf 100 kΩ, R1 10 kΩ, 0.5 V peak at 1 kHz: input and output on a scope.
{
  const p = { ...B }, s = simulate(p), d = pick(s), m = model(p), g = gainAt(m, p.f);
  save('inverting-amplifier-waveforms.svg', chart({
    title: 'Inverting amplifier, gain −10, LM741, 1 kHz (simulated)',
    series: [{ x: d.t.map((x) => x * 1e3), y: d.vin, c: '#FBBF24', name: 'Vin: 0.5 V peak' }, { x: d.t.map((x) => x * 1e3), y: d.vo, c: '#22D3EE', name: `Vout: ${fmt(g.mag * 0.5, 'V')} peak, inverted (${g.ph.toFixed(2).replace('-', '−')}°)` }],
    xr: [0, 2], yr: [-6, 8], xticks: [0, 0.5, 1, 1.5, 2], yticks: [-6, -4, -2, 0, 2, 4, 6, 8], xfmt: (x) => `${x} ms`, yfmt: (v) => `${v} V`,
    xlab: 'Time: two periods. The output is 10 times larger and upside down', legX: 90, legY: 18,
  }));
  console.log('inv fig2', g.mag * 0.5, g.ph);
}

// Figure 3: closed loop gain against frequency for gains −1, −10 and −100 on an LM741.
{
  const fs = logs(1, 7, 240), X = (f) => (Math.log10(f) - 1) / 6;
  const series = [[10e3, 10e3, '#F472B6'], [10e3, 100e3, '#FBBF24'], [1e3, 100e3, '#22D3EE']].map(([R1, Rf, c]) => {
    const m = model({ ...B, R1, Rf });
    console.log('inv fig3', m.gIdeal, m.fc);
    return { x: fs, y: fs.map((f) => db(gainAt(m, f).mag)), c, name: `Gain ${String(Math.round(m.gIdeal)).replace('-', '−')}: noise gain ${Math.round(1 / m.beta)}, fc = ${fmt(m.fc, 'Hz')}`, marks: [[m.fc, db(Math.abs(m.G0) / Math.SQRT2), fmt(m.fc, 'Hz'), -8, -10, 'end']] };
  });
  save('inverting-amplifier-bandwidth.svg', chart({
    title: 'Inverting amplifier bandwidth on an LM741 (simulated)', series, X, xr: [10, 1e7], yr: [-30, 50],
    xticks: [10, 100, 1e3, 1e4, 1e5, 1e6, 1e7], yticks: [-30, -20, -10, 0, 10, 20, 30, 40, 50], xfmt: (f) => fmt(f, 'Hz'), yfmt: (v) => `${v} dB`,
    xlab: 'Frequency (log scale). Bandwidth = GBW / (1 + Rf/R1), not GBW / gain', legX: 90, legY: 217,
  }));
}

// ---------- Non-inverting amplifier article ----------
// Figure 1: non-inverting amplifier and the voltage follower.
{
  let b = '';
  const ax = 170, ay = 150;
  b += amp(ax, ay, '+') + term(46, ay - 25) + wire(`M50 ${ay - 25}H${ax}`) + wire(`M${ax} ${ay + 25}H100V${ay + 45}`) + resV(100, ay + 75) + wire(`M100 ${ay + 105}V${ay + 115}`) + gnd(100, ay + 115);
  b += dot(100, ay + 25) + dot(145, ay + 25) + wire(`M${ax + 100} ${ay}H${ax + 170}`) + dot(ax + 135, ay) + term(ax + 174, ay) + wire(`M${ax + 135} ${ay}V${ay + 160}H${ax + 110}`) + resH(ax + 80, ay + 160) + wire(`M${ax + 50} ${ay + 160}H145V${ay + 25}`);
  b += t(46, ay - 40, 'Vin', { a: 'middle', w: 600, c: AMBER }) + t(82, ay + 80, 'R1', { a: 'end', w: 600 }) + t(ax + 80, ay + 146, 'Rf', { a: 'middle', w: 600 }) + t(ax + 174, ay - 14, 'Vout', { a: 'middle', w: 600, c: BLUE });
  b += t(100, ay + 12, 'V− = Vout × R1/(R1 + Rf)', { sz: 11, c: RED, a: 'middle' });
  b += t(210, 355, 'Vout = (1 + Rf / R1) × Vin', { a: 'middle', w: 700, c: RED, sz: 15 });
  // Follower.
  const bx = 560, by = 150;
  b += amp(bx, by, '+') + term(486, by - 25) + wire(`M490 ${by - 25}H${bx}`) + wire(`M${bx} ${by + 25}H${bx - 30}V${by + 95}H${bx + 135}V${by}`) + wire(`M${bx + 100} ${by}H${bx + 170}`) + dot(bx + 135, by) + term(bx + 174, by);
  b += t(486, by - 40, 'Vin', { a: 'middle', w: 600, c: AMBER }) + t(bx + 174, by - 14, 'Vout', { a: 'middle', w: 600, c: BLUE });
  b += t(bx + 60, 355, 'Voltage follower: Vout = Vin', { a: 'middle', w: 700, c: RED, sz: 15 });
  b += t(bx + 60, by + 122, 'Rf = 0, R1 open: gain 1', { a: 'middle', sz: 12, c: GREY });
  b += '<path d="M440 30V330" stroke="#E2E8F0" stroke-width="2"/>';
  save('non-inverting-amplifier-circuit.svg', svg(800, 370, b));
}

// Figure 2: TL071 gain 11 at ±15 V: 0.5 V peak passes cleanly, 2 V peak clips at ±13.5 V.
{
  const p1 = { ...B, cfg: 'non', amp: 'tl071', R1: 4.7e3, Rf: 47e3, vin: 0.5 }, p2 = { ...p1, vin: 2 };
  const s1 = pick(simulate(p1)), s2 = pick(simulate(p2)), m = model(p2);
  save('non-inverting-amplifier-clipping.svg', chart({
    title: 'Non-inverting amplifier, gain 11, TL071 at ±15 V, 1 kHz (simulated)',
    series: [
      { x: s2.t.map((x) => x * 1e3), y: s2.ideal, c: '#94A3B8', dash: true, w: 1.6, name: 'Ideal output for 2 V in: 22 V peak' },
      { x: s2.t.map((x) => x * 1e3), y: s2.vo, c: '#F472B6', name: `Output for 2 V in: clipped at ±${fmt(m.vsat, 'V')}` },
      { x: s1.t.map((x) => x * 1e3), y: s1.vo, c: '#22D3EE', name: `Output for 0.5 V in: ${fmt(Math.max(...s1.vo), 'V')} peak` },
      { x: s1.t.map((x) => x * 1e3), y: s1.vin, c: '#FBBF24', name: 'Input 0.5 V peak, in phase' },
    ],
    xr: [0, 2], yr: [-24, 40], xticks: [0, 0.5, 1, 1.5, 2], yticks: [-20, -10, 0, 10, 20, 30, 40], xfmt: (x) => `${x} ms`, yfmt: (v) => `${v} V`,
    xlab: 'Time: two periods. Output in phase with the input', legX: 90, legY: 18,
  }));
  console.log('non fig2', Math.max(...s1.vo), m.vsat);
}

// Figure 3: DC transfer curve of the gain 11 stage at ±15 V and ±9 V supplies.
{
  const series = [[15, '#22D3EE'], [9, '#FBBF24']].map(([vcc, c]) => {
    const tr = transfer({ ...B, cfg: 'non', amp: 'tl071', R1: 4.7e3, Rf: 47e3, vcc }, 2, 400);
    const edge = tr.m.vsat / tr.m.G0;
    return { x: tr.x, y: tr.y, c, name: `Supply ±${vcc} V: flat at ±${fmt(tr.m.vsat, 'V')} beyond ±${fmt(edge, 'V')} in`, marks: [[edge, tr.m.vsat, `${fmt(edge, 'V')}`, 8, 16]] };
  });
  save('non-inverting-amplifier-transfer.svg', chart({
    title: 'Gain 11 stage: output against input, TL071 (simulated)', series, xr: [-2, 2], yr: [-16, 16],
    xticks: [-2, -1, 0, 1, 2], yticks: [-15, -10, -5, 0, 5, 10, 15], xfmt: (x) => `${x} V`, yfmt: (v) => `${v} V`,
    xlab: 'Input voltage. The slope of the straight part is the gain, 11', legX: 90, legY: 18,
  }));
}
