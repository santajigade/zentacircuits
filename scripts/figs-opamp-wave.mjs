// Figures for the comparator circuit, Schmitt trigger and op amp integrator articles (7 Dec 2026).
// Every curve and every number in a chart label comes from the op amp lab engine (src/sim/opamp-wave.js).
// Run: node scripts/figs-opamp-wave.mjs
import { writeFileSync } from 'node:fs';
import { DEFAULTS, model, simulateSwitch, measureSwitch, switchTheory, switchTransfer, simulateInt, measureInt, intGain, intGainTb, intSquareTb } from '../src/sim/opamp-wave.js';
import { fmtSI } from '../src/sim/format.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const INK = '#0F172A', RED = '#BE123C', BLUE = '#1D4ED8', GREY = '#475569', AMBER = '#B45309', VIOLET = '#6D28D9';
const fmt = (v, u) => fmtSI(v, u).replace(/(\.\d*?)0+ /, '$1 ').replace(/\. /, ' ').replace(/^-/, '−');
const sizes = [];
const save = (name, s) => { writeFileSync(out + name, s); const m = s.match(/viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/); sizes.push(`${name}  ${m[1]} × ${m[2]}`); };
const svg = (w, h, body) => { const H = h + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const t = (x, y, s, { c = INK, a = 'start', sz = 14, w = 400 } = {}) => `<text x="${x}" y="${y}" ${F} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const wire = (d, c = INK, w = 2.5) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linejoin="round"/>`;
const dot = (x, y, c = INK) => `<circle cx="${x}" cy="${y}" r="4" fill="${c}"/>`;
const term = (x, y) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#fff" stroke="${INK}" stroke-width="2"/>`;
const resV = (x, y) => `<rect x="${x - 11}" y="${y - 30}" width="22" height="60" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>`;
const resH = (x, y) => `<rect x="${x - 30}" y="${y - 11}" width="60" height="22" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>`;
const gnd = (x, y) => `<path d="M${x - 12} ${y}H${x + 12}M${x - 7} ${y + 5}H${x + 7}M${x - 3} ${y + 10}H${x + 3}" stroke="${INK}" stroke-width="2"/>`;
const capH = (x, y) => `<path d="M${x - 5} ${y - 16}V${y + 16}M${x + 5} ${y - 16}V${y + 16}" stroke="${INK}" stroke-width="3"/>`;
// DC source (battery symbol, + plate on top), centred at (x, y).
const bat = (x, y) => `<path d="M${x - 14} ${y - 5}H${x + 14}M${x - 8} ${y + 5}H${x + 8}" stroke="${INK}" stroke-width="3"/>` + t(x + 18, y - 4, '+', { sz: 12, w: 700 });
// Op amp triangle with its tip at (x + 100, y); top input at y − 25, bottom input at y + 25.
const amp = (x, y, top = '−') => `<path d="M${x} ${y - 52}V${y + 52}L${x + 100} ${y}Z" fill="#F8FAFC" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>` +
  t(x + 9, y - 19, top, { w: 700, sz: 18 }) + t(x + 9, y + 32, top === '−' ? '+' : '−', { w: 700, sz: top === '−' ? 16 : 18 });
const neg = (s) => String(s).replace(/^-/, '−');

// Dark chart with one or more stacked panels sharing the x axis, logo in the bottom right corner.
// panel: { h, yr, yticks, yfmt, series: [{ x, y, c, w, dash, name }], refs: [{ y, txt, c, right }], legend: [[text, colour]] , legRight }
function panels({ title, xr, xticks, xfmt, xlab, list, X: Xf, gap = 30 }) {
  const W = 720, L = 74, R = 700, y0 = 46;
  const H = y0 + list.reduce((a, p) => a + p.h, 0) + gap * (list.length - 1) + 58;
  const X = Xf ? (x) => L + Xf(x) * (R - L) : (x) => L + ((x - xr[0]) / (xr[1] - xr[0])) * (R - L);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/><text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  let top = y0, id = 0;
  for (const p of list) {
    const [mn, mx] = p.yr, Y = (v) => top + p.h - ((Math.min(mx, Math.max(mn, v)) - mn) / (mx - mn)) * p.h;
    s += `<defs><clipPath id="c${id}"><rect x="${L}" y="${top - 1}" width="${R - L}" height="${p.h + 2}"/></clipPath></defs>`;
    s += `<rect x="${L}" y="${top}" width="${R - L}" height="${p.h}" fill="none" stroke="#1E293B"/>`;
    s += `<g stroke="#1E293B">${xticks.map((x) => `<path d="M${X(x)} ${top}V${top + p.h}"/>`).join('')}${p.yticks.map((v) => `<path d="M${L} ${Y(v)}H${R}"/>`).join('')}</g>`;
    s += `<g ${M} font-size="11" fill="#94A3B8">${p.yticks.map((v) => `<text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${neg(p.yfmt(v))}</text>`).join('')}</g>`;
    (p.refs || []).forEach((r) => {
      const w = r.txt.length * 6.7 + 8, ty = Y(r.y) + (r.below ? 15 : -6), x0 = r.right ? R - 4 - w : L + 4;
      s += `<path d="M${L} ${Y(r.y)}H${R}" stroke="${r.c}" stroke-width="1.4" stroke-dasharray="7 5"/>`;
      r.label = `<rect x="${x0}" y="${ty - 11}" width="${w}" height="15" rx="3" fill="#0E1828"/><text x="${r.right ? R - 8 : L + 8}" y="${ty}" text-anchor="${r.right ? 'end' : 'start'}" ${M} font-size="11" fill="${r.c}">${r.txt}</text>`;
    });
    p.series.forEach((sr) => { s += `<path clip-path="url(#c${id})" d="${sr.x.map((x, i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(sr.y[i]).toFixed(1)}`).join('')}" fill="none" stroke="${sr.c}" stroke-width="${sr.w ?? 2.2}"${sr.dash ? ' stroke-dasharray="6 5"' : ''} stroke-linejoin="round"/>`; });
    (p.refs || []).forEach((r) => (s += r.label));
    (p.marks || []).forEach(([x, y, txt, c, dx = 8, dy = -8, al = 'start']) => (s += `<circle cx="${X(x)}" cy="${Y(y)}" r="4.5" fill="${c}"/>${txt ? `<text x="${X(x) + dx}" y="${Y(y) + dy}" text-anchor="${al}" ${M} font-size="11" fill="${c}">${txt}</text>` : ''}`));
    (p.legend || []).forEach(([txt, c], i) => { const x = p.legRight ? R - 8 : L + 10; s += `<text x="${x}" y="${top + 18 + i * 16}" text-anchor="${p.legRight ? 'end' : 'start'}" ${F} font-size="12" fill="${c}">${txt}</text>`; });
    top += p.h + gap; id++;
  }
  top -= gap;
  s += `<g ${M} font-size="11" fill="#94A3B8">${xticks.map((x) => `<text x="${X(x) > R - 20 ? R + 6 : X(x)}" y="${top + 17}" text-anchor="${X(x) > R - 20 ? 'end' : 'middle'}">${neg(xfmt(x))}</text>`).join('')}</g>`;
  s += `<text x="${(L + R) / 2 - 40}" y="${H - 16}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${xlab}</text>${brand(W, H, { dark: true })}</svg>`;
  return s;
}
const ms = (s, every = 1) => ({ t: [...s.t].filter((_, k) => k % every === 0).map((x) => x * 1e3), vin: [...s.vin].filter((_, k) => k % every === 0), sig: [...s.sig].filter((_, k) => k % every === 0), vo: [...s.vo].filter((_, k) => k % every === 0) });
const log = [];

// ================= Comparator circuit =================
// Figure: non-inverting comparator with a reference source on the − input.
{
  let b = '';
  const ax = 300, ay = 150;
  b += amp(ax, ay) + term(60, ay + 25) + wire(`M64 ${ay + 25}H${ax}`) + t(46, ay + 30, 'Vin', { a: 'end', w: 600, c: AMBER });
  b += wire(`M${ax} ${ay - 25}H220V${ay - 85}H170V${ay - 70}`) + bat(170, ay - 62) + wire(`M170 ${ay - 57}V${ay - 40}`) + gnd(170, ay - 40);
  b += t(146, ay - 66, 'Vref', { a: 'end', w: 600, c: VIOLET }) + t(146, ay - 48, '1 V', { a: 'end', sz: 13, c: VIOLET });
  b += wire(`M${ax + 100} ${ay}H${ax + 190}`) + term(ax + 194, ay) + t(ax + 194, ay - 16, 'Vout', { a: 'middle', w: 600, c: BLUE });
  b += t(ax + 50, ay + 85, '±15 V supply, LM741', { a: 'middle', sz: 12, c: GREY });
  b += t(320, 300, 'Vin above Vref: Vout = +Vsat.  Vin below Vref: Vout = −Vsat', { a: 'middle', w: 700, c: RED, sz: 15 });
  save('comparator-circuit-diagram.svg', svg(640, 315, b));
}
// Figure: sine in, reference and square out (LM741, the lab default: 2 V peak, 1 kHz, Vref 1 V).
{
  const p = { ...DEFAULTS.cmp }, s = simulateSwitch(p), r = measureSwitch(s), th = switchTheory(p), d = ms(s, 2), vs = s.m.vsat;
  log.push(`comparator waveforms: duty theory ${th.duty}, sim ${r.duty}, edge ${th.edge} s, delay ${th.delay} s, high at ${th.tHigh} s, low at ${th.tLow} s`);
  save('comparator-circuit-waveforms.svg', panels({
    title: 'Comparator, LM741: 2 V sine against Vref = 1 V (simulated)', xr: [0, 2], xticks: [0, 0.5, 1, 1.5, 2], xfmt: (x) => `${x} ms`, xlab: 'Time: two periods of a 1 kHz input',
    list: [
      { h: 150, yr: [-3, 3], yticks: [-2, 0, 2], yfmt: (v) => `${v} V`, series: [{ x: d.t, y: d.vin, c: '#FBBF24' }], refs: [{ y: 1, txt: 'Vref 1 V', c: '#A78BFA', right: true }], legend: [['Vin: 2 V peak sine', '#FBBF24']] },
      { h: 180, yr: [-17, 27], yticks: [-14, 0, 14], yfmt: (v) => `${v} V`, series: [{ x: d.t, y: d.vo, c: '#22D3EE', w: 2.6 }], legend: [[`Vout: duty cycle ${(r.duty * 100).toFixed(2)} % (0.5 − asin(0.5)/π = 33.33 %)`, '#22D3EE'], [`edges 10 to 90 %: ${fmt(th.edge, 's')} = 0.8 × 28 V / 0.5 V/µs`, '#94A3B8']] },
    ],
  }));
}
// Figure: a comparator fed the Schmitt trigger's noisy input chatters; zoom on the busiest crossing.
{
  const p = { ...DEFAULTS.cmp, amp: 'tl071', vp: 2, vref: 0, noise: 0.5, f: 1e3 }, s = simulateSwitch(p), r = measureSwitch(s);
  const T = 1e-3, z = s.cross.filter((c) => c.L === 0 && c.t >= T);
  // Group the zero crossings of the last period into clusters (one per input crossing) and take the largest.
  const groups = []; z.forEach((c) => { const g = groups[groups.length - 1]; if (g && c.t - g[g.length - 1].t < 0.1e-3) g.push(c); else groups.push([c]); });
  const big = groups.reduce((a, g) => (g.length > a.length ? g : a), []), a = big[0].t - 50e-6, b = a + 300e-6;
  const idx = [...s.t.keys()].filter((k) => s.t[k] >= a && s.t[k] <= b);
  const x = idx.map((k) => (s.t[k] - a) * 1e6 - 50), pick = (arr) => idx.map((k) => arr[k]);
  log.push(`comparator chatter: ${r.nTrans} transitions in the last period, ${big.length} at the zoomed crossing`);
  save('comparator-circuit-noise-chatter.svg', panels({
    title: `Comparator with noise on the input: ${big.length} output edges at one crossing (simulated)`, xr: [-50, 250], xticks: [-50, 0, 50, 100, 150, 200], xfmt: (v) => `${v} µs`, xlab: 'Time from the first output edge',
    list: [
      { h: 160, yr: [-2.5, 1.5], yticks: [-2, -1, 0, 1], yfmt: (v) => `${v} V`, series: [{ x, y: pick(s.sig), c: '#64748B', w: 1.4, dash: true }, { x, y: pick(s.vin), c: '#FBBF24', w: 1.8 }], refs: [{ y: 0, txt: 'Vref 0 V', c: '#A78BFA', right: true, below: true }], legend: [['Vin: 2 V, 1 kHz sine plus 0.5 V peak noise (dashed: clean sine)', '#FBBF24']] },
      { h: 160, yr: [-17, 25], yticks: [-13.5, 0, 13.5], yfmt: (v) => `${v} V`, series: [{ x, y: pick(s.vo), c: '#22D3EE', w: 2.4 }], legend: [[`TL071 output: ${r.nTrans} transitions per period instead of 2`, '#22D3EE']] },
    ],
  }));
}
// Figure: duty cycle against Vref for a 2 V peak sine and triangle, theory curves and simulated LM741 points.
{
  const vp = 2, xs = Array.from({ length: 201 }, (_, k) => -vp + (2 * vp * k) / 200);
  const sineTh = xs.map((v) => (0.5 - Math.asin(Math.max(-1, Math.min(1, v / vp))) / Math.PI) * 100), triTh = xs.map((v) => (0.5 - v / (2 * vp)) * 100);
  const refs = [-1.5, -1, -0.5, 0, 0.5, 1, 1.5];
  const simPts = (wave) => refs.map((vref) => { const p = { ...DEFAULTS.cmp, wave, vref }; return [vref, measureSwitch(simulateSwitch(p)).duty * 100]; });
  const sp = simPts('sine'), tp = simPts('tri');
  log.push(`comparator duty vs Vref: sine ${sp.map(([v, d]) => `${v}:${d.toFixed(3)}`).join(' ')}; tri ${tp.map(([v, d]) => `${v}:${d.toFixed(3)}`).join(' ')}`);
  const at1 = sp.find(([v]) => v === 1)[1];
  save('comparator-circuit-duty-vs-vref.svg', panels({
    title: 'Comparator duty cycle against Vref, 2 V peak input (LM741 simulated points)', xr: [-2, 2], xticks: [-2, -1, 0, 1, 2], xfmt: (v) => `${v} V`, xlab: 'Reference voltage Vref',
    list: [
      { h: 300, yr: [0, 100], yticks: [0, 25, 50, 75, 100], yfmt: (v) => `${v} %`,
        series: [{ x: xs, y: sineTh, c: '#22D3EE', w: 2.4 }, { x: xs, y: triTh, c: '#FBBF24', w: 2, dash: true }],
        marks: [...sp.map(([v, d]) => [v, d, '', '#F472B6']), ...tp.map(([v, d]) => [v, d, '', '#F472B6']), [1, at1, `Vref 1 V: ${at1.toFixed(2)} %`, '#E2E8F0', 10, -12]],
        legend: [['sine: duty = 0.5 − asin(Vref/Vp)/π', '#22D3EE'], ['triangle: duty = 0.5 − Vref/(2·Vp)', '#FBBF24'], ['pink dots: simulated, 1 kHz', '#F472B6']], legRight: true },
    ],
  }));
}

// ================= Schmitt trigger =================
// Figure: inverting Schmitt trigger, R1 from + to Vref, R2 from the output to +.
{
  let b = '';
  const ax = 300, ay = 150, m = model(DEFAULTS.sch);
  b += amp(ax, ay) + term(60, ay - 25) + wire(`M64 ${ay - 25}H${ax}`) + t(46, ay - 20, 'Vin', { a: 'end', w: 600, c: AMBER });
  b += wire(`M${ax} ${ay + 25}H180V${ay + 55}`) + dot(250, ay + 25) + resV(180, ay + 85) + wire(`M180 ${ay + 115}V${ay + 130}`) + bat(180, ay + 137) + wire(`M180 ${ay + 142}V${ay + 152}`) + gnd(180, ay + 152);
  b += t(160, ay + 90, 'R1 10 kΩ', { a: 'end', w: 600 }) + t(156, ay + 141, 'Vref 0 V', { a: 'end', sz: 13, c: VIOLET });
  b += wire(`M${ax + 100} ${ay}H${ax + 190}`) + dot(ax + 150, ay) + term(ax + 194, ay) + t(ax + 194, ay - 16, 'Vout', { a: 'middle', w: 600, c: BLUE });
  b += wire(`M${ax + 150} ${ay}V${ay + 100}H${ax + 80}`) + resH(ax + 50, ay + 100) + wire(`M${ax + 20} ${ay + 100}H250V${ay + 25}`);
  b += t(ax + 50, ay + 132, 'R2 100 kΩ (positive feedback)', { a: 'middle', w: 600 });
  b += t(330, 345, `VUT, VLT = Vref·R2/(R1+R2) ± Vsat·R1/(R1+R2) = ±${fmt(m.VUT, 'V')}`, { a: 'middle', w: 700, c: RED, sz: 15 });
  b += t(330, 368, `TL071 at ±15 V: Vsat = ${fmt(m.vsat, 'V')}, hysteresis ΔV = ${fmt(m.dV, 'V')}`, { a: 'middle', sz: 13, c: GREY });
  save('schmitt-trigger-circuit.svg', svg(660, 380, b));
}
// Figure: noisy input, both thresholds and a clean output (the lab default).
{
  const p = { ...DEFAULTS.sch }, s = simulateSwitch(p), r = measureSwitch(s), m = s.m, d = ms(s, 2);
  const up = s.leave.filter((e) => e.from > 0).map((e) => e.v), dn = s.leave.filter((e) => e.from < 0).map((e) => e.v);
  log.push(`schmitt waveforms: VUT ${m.VUT}, VLT ${m.VLT}, measured ${up}, ${dn}, transitions ${r.nTrans}`);
  save('schmitt-trigger-noisy-input.svg', panels({
    title: 'Schmitt trigger, TL071: the same noisy sine, a clean output (simulated)', xr: [0, 2], xticks: [0, 0.5, 1, 1.5, 2], xfmt: (x) => `${x} ms`, xlab: 'Time: two periods of a 1 kHz input',
    list: [
      { h: 170, yr: [-3.5, 3.5], yticks: [-3, -2, -1, 0, 1, 2, 3], yfmt: (v) => `${v} V`, series: [{ x: d.t, y: d.vin, c: '#FBBF24', w: 1.6 }], refs: [{ y: m.VUT, txt: `VUT ${fmt(m.VUT, 'V')}`, c: '#34D399', right: true }, { y: m.VLT, txt: `VLT ${fmt(m.VLT, 'V')}`, c: '#34D399', right: true, below: true }], legend: [['Vin: 2 V peak sine plus 0.5 V peak noise', '#FBBF24']] },
      { h: 160, yr: [-17, 25], yticks: [-13.5, 0, 13.5], yfmt: (v) => `${v} V`, series: [{ x: d.t, y: d.vo, c: '#22D3EE', w: 2.6 }], legend: [[`Vout: ${r.nTrans} clean transitions per period (ΔV ${fmt(m.dV, 'V')} is above the 1 V noise peak to peak)`, '#22D3EE']] },
    ],
  }));
}
// Figure: hysteresis loop Vo against Vin with direction arrows, thresholds marked and the simulated path.
{
  const p = { ...DEFAULTS.sch, noise: 0, f: 100 }, s = simulateSwitch(p), m = s.m, vs = m.vsat, xm = 3;
  const tr = switchTransfer(p, xm, 600, m);
  const W = 720, L = 74, R = 700, y0 = 46, h = 300, H = y0 + h + 64;
  const X = (v) => L + ((v + xm) / (2 * xm)) * (R - L), Y = (v) => y0 + ((17 - v) / 34) * h;
  let g = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/><text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">Hysteresis loop of the inverting Schmitt trigger (TL071, R1 10 kΩ, R2 100 kΩ)</text>`;
  g += `<rect x="${L}" y="${y0}" width="${R - L}" height="${h}" fill="none" stroke="#1E293B"/><g stroke="#1E293B">${[-3, -2, -1, 0, 1, 2, 3].map((v) => `<path d="M${X(v)} ${y0}V${y0 + h}"/>`).join('')}${[-13.5, 0, 13.5].map((v) => `<path d="M${L} ${Y(v)}H${R}"/>`).join('')}</g>`;
  g += `<g ${M} font-size="11" fill="#94A3B8">${[-3, -2, -1, 0, 1, 2, 3].map((v) => `<text x="${X(v)}" y="${y0 + h + 17}" text-anchor="middle">${neg(v)} V</text>`).join('')}${[-13.5, 0, 13.5].map((v) => `<text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${neg(v)} V</text>`).join('')}</g>`;
  // Simulated path of one period at 100 Hz (it lies on the loop).
  { const n = s.vo.length, from = n - 1 - s.N; let d = ''; for (let k = from; k < n; k += 4) d += `${k === from ? 'M' : 'L'}${X(s.vin[k]).toFixed(1)} ${Y(s.vo[k]).toFixed(1)}`; g += `<path d="${d}" fill="none" stroke="#FBBF24" stroke-width="5" opacity="0.35"/>`; }
  const lo = vs, hi = -vs, c = '#22D3EE';
  g += `<path d="M${X(-xm)} ${Y(lo)}H${X(m.VUT)}V${Y(hi)}H${X(xm)}" fill="none" stroke="${c}" stroke-width="2.6"/><path d="M${X(xm)} ${Y(hi)}H${X(m.VLT)}V${Y(lo)}H${X(-xm)}" fill="none" stroke="${c}" stroke-width="2.6"/>`;
  const ah = (x, y, ang) => { const hh = 11; return `<path d="M${x} ${y}L${x - hh * Math.cos(ang - 0.4)} ${y - hh * Math.sin(ang - 0.4)}L${x - hh * Math.cos(ang + 0.4)} ${y - hh * Math.sin(ang + 0.4)}Z" fill="#FDE68A"/>`; };
  g += ah(X(-1.8), Y(lo), 0) + ah(X(1.8), Y(hi), Math.PI) + ah(X(m.VUT), Y(0) + 12, Math.PI / 2) + ah(X(m.VLT), Y(0) - 12, -Math.PI / 2);
  [[m.VUT, `VUT ${fmt(m.VUT, 'V')}`, 1], [m.VLT, `VLT ${fmt(m.VLT, 'V')}`, -1]].forEach(([v, txt, sd]) => { g += `<path d="M${X(v)} ${y0}V${y0 + h}" stroke="#34D399" stroke-width="1.4" stroke-dasharray="7 5"/><text x="${X(v) + 8 * sd}" y="${Y(0) + (sd > 0 ? -40 : 52)}" text-anchor="${sd > 0 ? 'start' : 'end'}" ${M} font-size="12" fill="#34D399">${txt}</text>`; });
  g += `<path d="M${X(m.VLT)} ${Y(0) - 70}H${X(m.VUT)}" stroke="#34D399" stroke-width="1.4"/>` + ah(X(m.VLT), Y(0) - 70, Math.PI).replace('#FDE68A', '#34D399') + ah(X(m.VUT), Y(0) - 70, 0).replace('#FDE68A', '#34D399');
  g += `<text x="${X(0)}" y="${Y(0) - 78}" text-anchor="middle" ${M} font-size="12" fill="#34D399">ΔV ${fmt(m.dV, 'V')}</text>`;
  g += `<text x="${X(-2.9)}" y="${Y(lo) + 22}" ${F} font-size="12" fill="#E2E8F0">Vin rising: Vout stays</text><text x="${X(-2.9)}" y="${Y(lo) + 38}" ${F} font-size="12" fill="#E2E8F0">at +Vsat until VUT</text>`;
  g += `<text x="${X(2.9)}" y="${Y(hi) - 28}" text-anchor="end" ${F} font-size="12" fill="#E2E8F0">Vin falling: Vout stays</text><text x="${X(2.9)}" y="${Y(hi) - 12}" text-anchor="end" ${F} font-size="12" fill="#E2E8F0">at −Vsat until VLT</text>`;
  g += `<text x="${X(2.9)}" y="${Y(lo) + 22}" text-anchor="end" ${F} font-size="12" fill="#FBBF24">wide amber: simulated path, 100 Hz sine</text>`;
  g += `<text x="${(L + R) / 2 - 40}" y="${H - 16}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">Input voltage Vin</text>${brand(W, H, { dark: true })}</svg>`;
  log.push(`schmitt loop: VUT ${m.VUT}, VLT ${m.VLT}, dV ${m.dV}`);
  save('schmitt-trigger-hysteresis-loop.svg', g);
}
// Figure: non-inverting Schmitt trigger, Vin through R1 to +, R2 from the output to +, Vref on the − input.
{
  let b = '';
  const ax = 300, ay = 170, p = { ...DEFAULTS.sch, inv: false }, m = model(p);
  b += amp(ax, ay, '+') + term(60, ay - 25) + wire(`M64 ${ay - 25}H120`) + resH(150, ay - 25) + wire(`M180 ${ay - 25}H${ax}`) + dot(250, ay - 25);
  b += t(46, ay - 20, 'Vin', { a: 'end', w: 600, c: AMBER }) + t(150, ay - 45, 'R1 10 kΩ', { a: 'middle', w: 600 });
  b += wire(`M${ax + 150} ${ay}V${ay - 110}H${ax + 80}`) + resH(ax + 50, ay - 110) + wire(`M${ax + 20} ${ay - 110}H250V${ay - 25}`);
  b += t(ax + 50, ay - 132, 'R2 100 kΩ (positive feedback)', { a: 'middle', w: 600 });
  b += wire(`M${ax} ${ay + 25}H220V${ay + 55}`) + bat(220, ay + 62) + wire(`M220 ${ay + 67}V${ay + 82}`) + gnd(220, ay + 82);
  b += t(196, ay + 66, 'Vref 0 V', { a: 'end', sz: 13, c: VIOLET });
  b += wire(`M${ax + 100} ${ay}H${ax + 190}`) + dot(ax + 150, ay) + term(ax + 194, ay) + t(ax + 194, ay - 16, 'Vout', { a: 'middle', w: 600, c: BLUE });
  b += t(330, ay + 140, `VUT, VLT = Vref·(1 + R1/R2) ± Vsat·R1/R2 = ±${fmt(m.VUT, 'V')}`, { a: 'middle', w: 700, c: RED, sz: 15 });
  b += t(330, ay + 163, `TL071 at ±15 V: Vsat = ${fmt(m.vsat, 'V')}, ΔV = ${fmt(m.dV, 'V')}. Vin above VUT sends Vout to +Vsat`, { a: 'middle', sz: 13, c: GREY });
  log.push(`schmitt non-inverting: VUT ${m.VUT}, VLT ${m.VLT}, dV ${m.dV}`);
  save('schmitt-trigger-non-inverting.svg', svg(660, ay + 180, b));
}

// ================= Op amp integrator =================
// Figure: inverting integrator with R, C and Rf across C.
{
  let b = '';
  const ax = 330, ay = 190;
  b += amp(ax, ay) + term(56, ay - 25) + wire(`M60 ${ay - 25}H120`) + resH(150, ay - 25) + wire(`M180 ${ay - 25}H${ax}`) + dot(260, ay - 25) + t(42, ay - 20, 'Vin', { a: 'end', w: 600, c: AMBER });
  b += t(150, ay - 45, 'R 10 kΩ', { a: 'middle', w: 600 });
  b += wire(`M${ax} ${ay + 25}H${ax - 30}V${ay + 60}`) + gnd(ax - 30, ay + 60);
  b += wire(`M260 ${ay - 25}V${ay - 150}H${ax + 25}`) + resH(ax + 55, ay - 150) + wire(`M${ax + 85} ${ay - 150}H${ax + 150}V${ay}`);
  b += wire(`M260 ${ay - 90}H${ax + 50}`) + capH(ax + 55, ay - 90) + wire(`M${ax + 60} ${ay - 90}H${ax + 150}`) + dot(260, ay - 90) + dot(ax + 150, ay - 90);
  b += t(ax + 55, ay - 168, 'Rf 1 MΩ (sets the DC gain)', { a: 'middle', w: 600 }) + t(ax + 55, ay - 114, 'C 10 nF', { a: 'middle', w: 600 });
  b += wire(`M${ax + 100} ${ay}H${ax + 200}`) + dot(ax + 150, ay) + term(ax + 204, ay) + t(ax + 204, ay - 16, 'Vout', { a: 'middle', w: 600, c: BLUE });
  b += t(300, ay + 2, 'virtual ground', { sz: 11, c: GREY, a: 'end' });
  b += t(330, 300, 'Vout = −(1/RC)·∫Vin dt   (Rf·C much longer than the period)', { a: 'middle', w: 700, c: RED, sz: 15 });
  b += t(330, 322, `fL = 1/(2π·Rf·C) = ${fmt(1 / (2 * Math.PI * 1e6 * 10e-9), 'Hz')},  unity gain at 1/(2π·R·C) = ${fmt(1 / (2 * Math.PI * 10e3 * 10e-9), 'Hz')}`, { a: 'middle', sz: 13, c: GREY });
  save('op-amp-integrator-circuit.svg', svg(660, 335, b));
}
// Figure: square in, triangle out (lab default: TL071, R 10 kΩ, C 10 nF, Rf 1 MΩ, 1 V, 1 kHz).
{
  const p = { ...DEFAULTS.int }, s = simulateInt(p), r = measureInt(s), q = intSquareTb(p), d = ms(s, 2);
  log.push(`integrator square: pp sim ${r.pp}, theory ${q.pp}, approx ${p.vp / p.f / (2 * p.R * p.C)}, slope ${q.slope}`);
  save('op-amp-integrator-square-triangle.svg', panels({
    title: 'Integrator, TL071, R 10 kΩ, C 10 nF, Rf 1 MΩ: square in, triangle out (simulated)', xr: [0, 2], xticks: [0, 0.5, 1, 1.5, 2], xfmt: (x) => `${x} ms`, xlab: 'Time: two periods of a 1 kHz square wave',
    list: [
      { h: 120, yr: [-1.5, 2.2], yticks: [-1, 0, 1], yfmt: (v) => `${v} V`, series: [{ x: d.t, y: d.vin, c: '#FBBF24' }], legend: [['Vin: ±1 V square', '#FBBF24']], legRight: true },
      { h: 200, yr: [-3.5, 5.5], yticks: [-3, -2, -1, 0, 1, 2, 3], yfmt: (v) => `${v} V`, series: [{ x: d.t, y: d.vo, c: '#22D3EE', w: 2.6 }], legend: [[`Vout: triangle ${fmt(r.pp, 'V')} peak to peak`, '#22D3EE'], [`2(Rf/R)·Vp·tanh(T/4RfC) = ${fmt(q.pp, 'V')} ≈ Vp·T/(2RC) = 5 V`, '#94A3B8']], legRight: true },
    ],
  }));
}
// Figure: sine gain and phase (Bode) of the same integrator, with the textbook formula and simulated points.
{
  const p = { ...DEFAULTS.int, vp: 0.1 }, m = model(p), lo = -1, hi = 5, fs = Array.from({ length: 281 }, (_, k) => 10 ** (lo + ((hi - lo) * k) / 280));
  const Xf = (f) => (Math.log10(f) - lo) / (hi - lo);
  const pts = [1, 15.9155, 159.155, 1591.55, 15915.5].map((f) => { const r = measureInt(simulateInt({ ...p, wave: 'sine', f })); return { f, g: 20 * Math.log10(r.gain), ph: r.ph }; });
  log.push(`integrator bode: ${pts.map((x) => `${x.f} Hz ${x.g.toFixed(3)} dB ${x.ph.toFixed(2)} deg`).join('; ')}, fL ${m.fL}, fu ${m.fu}`);
  const gL = 20 * Math.log10(intGain(m, m.fL).mag);
  save('op-amp-integrator-bode.svg', panels({
    title: 'Integrator gain and phase: R 10 kΩ, C 10 nF, Rf 1 MΩ (simulated points)', xr: [0.1, 1e5], X: Xf, xticks: [0.1, 1, 10, 100, 1e3, 1e4, 1e5], xfmt: (f) => fmt(f, 'Hz'), xlab: 'Frequency (log scale)',
    list: [
      { h: 200, yr: [-40, 60], yticks: [-40, -20, 0, 20, 40, 60], yfmt: (v) => `${v} dB`, series: [{ x: fs, y: fs.map((f) => 20 * Math.log10(intGainTb(p, f).mag)), c: '#CBD5E1', w: 1.4, dash: true }, { x: fs, y: fs.map((f) => 20 * Math.log10(intGain(m, f).mag)), c: '#22D3EE' }],
        marks: [...pts.map((x) => [x.f, x.g, '', '#FBBF24']), [m.fL, gL, `fL ${fmt(m.fL, 'Hz')}: 40 dB − 3 dB`, '#34D399', 10, -10], [m.fu, 0, `unity gain ${fmt(m.fu, 'Hz')}`, '#34D399', 10, -10]],
        legend: [['gain (Rf/R)/√(1 + (2πf·Rf·C)²): 40 dB flat, then −20 dB per decade', '#22D3EE'], ['amber dots: simulated sine waves', '#FBBF24']], legRight: true },
      { h: 120, yr: [90, 180], yticks: [90, 135, 180], yfmt: (v) => `${v}°`, series: [{ x: fs, y: fs.map((f) => intGain(m, f).ph), c: '#A78BFA' }], marks: pts.map((x) => [x.f, x.ph, '', '#FBBF24']), legend: [['phase of Vout against Vin: 180° − atan(2πf·Rf·C), 90° above fL', '#A78BFA']], legRight: true },
    ],
  }));
}
// Figure: offset drift with the input grounded, Vos 5 mV: no Rf ramps to the rail, Rf holds a small DC error.
{
  const base = { ...DEFAULTS.int, wave: 'dc', vp: 0, f: 5, vos: 5e-3 };
  const run = (Rf) => { const s = simulateInt({ ...base, Rf }), t0 = s.t[s.n0], x = [], y = []; for (let k = 0; k < s.t.length; k += 4) { x.push(s.t[k] - t0); y.push(s.vo[k]); } return { s, x, y, m: s.m }; };
  const a = run(0), b = run(10e6), c = run(1e6), vs = a.m.vsat, tTb = (vs * base.R * base.C) / base.vos;
  const yEnd = (r) => r.y[r.y.length - 1];
  log.push(`integrator drift: no Rf tSat theory ${tTb}, sim ${a.s.tSat}; Rf 10M end ${yEnd(b)} (dc ${b.m.dcTb}); Rf 1M end ${yEnd(c)} (dc ${c.m.dcTb})`);
  save('op-amp-integrator-offset-drift.svg', panels({
    title: 'Integrator with the input grounded and Vos = 5 mV: TL071, R 10 kΩ, C 10 nF (simulated)', xr: [-0.04, 0.36], xticks: [0, 0.1, 0.2, 0.3], xfmt: (x) => `${Math.round(x * 1e3)} ms`, xlab: 'Time after the reset switch opens',
    list: [
      { h: 260, yr: [-2, 22], yticks: [0, 5, 10, 13.5], yfmt: (v) => `${v} V`, series: [{ x: a.x, y: a.y, c: '#F87171', w: 2.6 }, { x: b.x, y: b.y, c: '#FBBF24', w: 2.4 }, { x: c.x, y: c.y, c: '#22D3EE', w: 2.6 }],
        refs: [{ y: vs, txt: `+Vsat ${fmt(vs, 'V')}`, c: '#94A3B8', right: true, below: true }],
        marks: [[a.s.tSat, vs, `no Rf: rail after ${fmt(a.s.tSat, 's')}`, '#F87171', -10, -10, 'end']],
        legend: [[`no Rf: ramps at Vos/(RC) = 50 V/s, Vsat·RC/Vos = ${fmt(tTb, 's')}`, '#F87171'], [`Rf 10 MΩ: settles at Vos(1 + Rf/R) = ${fmt(b.m.dcTb, 'V')}`, '#FBBF24'], [`Rf 1 MΩ: settles at ${fmt(c.m.dcTb, 'V')}`, '#22D3EE']] },
    ],
  }));
}
log.forEach((l) => console.log(l));
console.log('\nFigures (viewBox):'); sizes.forEach((l) => console.log('  ' + l));
