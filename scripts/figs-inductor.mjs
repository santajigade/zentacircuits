// Figures and numbers for the inductor article. Run: node scripts/figs-inductor.mjs
// Figure 1 plots datasheet points (Coilcraft XFL4020, document 745). Figures 2 and 3 come from the RL lab engine
// (src/sim/rlc.js). Figure 4 plots saturation flux density from TDK's N87 datasheet and Wikipedia's Magnetic core page.
import { writeFileSync } from 'node:fs';
import * as RLC from '../src/sim/rlc.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };
const fx = (v, d = 2) => v.toFixed(d);

// Dark chart in the house style: x axis [0, X1], y axis [0, Y1].
function chart({ title, series, X1, Y1, xticks, yticks, xu, yu, xlab, h = 300, marks = [], legX, legY = 18, points = false }) {
  const W = 720, L = 78, R = 700, H = h + 90, y0 = 46, ph = h;
  const X = (x) => L + (x / X1) * (R - L), Y = (v) => y0 + ph - (v / Y1) * ph;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><defs><clipPath id="plot"><rect x="${L}" y="${y0 - 2}" width="${R - L}" height="${ph + 4}"/></clipPath></defs><rect width="${W}" height="${H}" fill="#0E1828"/><text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  s += `<g stroke="#1E293B">${xticks.map((x) => `<path d="M${X(x)} ${y0}V${y0 + ph}"/>`).join('')}${yticks.map((v) => `<path d="M${L} ${Y(v)}H${R}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${xticks.map((x) => `<text x="${X(x)}" y="${y0 + ph + 16}" text-anchor="middle">${x} ${xu}</text>`).join('')}${yticks.map((v) => `<text x="${L - 10}" y="${Y(v) + 4}" text-anchor="end">${v} ${yu}</text>`).join('')}</g>`;
  marks.forEach((m) => { s += `<path d="M${L} ${Y(m.y)}H${R}" stroke="${m.c ?? '#64748B'}" stroke-dasharray="4 4"/><text x="${m.right ? R - 6 : L + 6}" y="${Y(m.y) + (m.below ? 16 : -6)}" ${M} font-size="11" fill="${m.tc ?? '#CBD5E1'}" text-anchor="${m.right ? 'end' : 'start'}">${m.t}</text>`; });
  series.forEach((sr) => {
    let d = ''; sr.x.forEach((x, i) => (d += `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(sr.y[i]).toFixed(1)}`));
    s += `<path d="${d}" fill="none" stroke="${sr.c}" stroke-width="${sr.w ?? 2.4}" clip-path="url(#plot)"${sr.dash ? ' stroke-dasharray="6 5"' : ''}/>`;
    if (points) s += sr.x.map((x, i) => `<circle cx="${X(x).toFixed(1)}" cy="${Y(sr.y[i]).toFixed(1)}" r="4.5" fill="#0E1828" stroke="${sr.c}" stroke-width="2.4"/>`).join('');
  });
  const lx = legX ?? R - 8;
  s += `<g ${F} font-size="12">${series.filter((sr) => sr.name).map((sr, i) => `<text x="${lx}" y="${y0 + legY + i * 17}" text-anchor="${legX ? 'start' : 'end'}" fill="${sr.c}">${sr.name}</text>`).join('')}</g>`;
  s += `<text x="${W / 2}" y="${H - 14}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${xlab}</text>${brand(W, H, { dark: true })}</svg>`;
  return s;
}

// Figure 1: inductance against DC current, datasheet points only (0 A, then the 10, 20 and 30 % drop currents).
const XFL = [
  { pn: 'XFL4020-102', L: 1.0, isat: [4.5, 5.1, 5.4], irms: [8.0, 11.0], dcr: 10.80, srf: 64, c: '#22D3EE' },
  { pn: 'XFL4020-222', L: 2.2, isat: [3.1, 3.5, 3.7], irms: [6.0, 8.0], dcr: 21.35, srf: 38, c: '#FBBF24' },
  { pn: 'XFL4020-472', L: 4.7, isat: [2.0, 2.5, 2.7], irms: [3.6, 5.0], dcr: 52.20, srf: 26, c: '#F472B6' },
];
{
  const series = XFL.map((p) => ({ x: [0, ...p.isat], y: [p.L, 0.9 * p.L, 0.8 * p.L, 0.7 * p.L], c: p.c, name: `${p.pn} (${p.L} µH): −10 % at ${p.isat[0]} A, −30 % at ${p.isat[2]} A` }));
  save('inductor-l-vs-dc-current.svg', chart({ title: 'Inductance against DC current, Coilcraft XFL4020 datasheet points', series, X1: 6, Y1: 5, xticks: [0, 1, 2, 3, 4, 5, 6], yticks: [0, 1, 2, 3, 4, 5], xu: 'A', yu: 'µH', xlab: 'DC current (0 A and the 10, 20, 30 % drop points, joined by lines)', points: true, legY: 16 }));
  XFL.forEach((p) => console.log(p.pn, 'L at Isat points', [0.9, 0.8, 0.7].map((k) => fx(k * p.L, 2)).join(', '), 'µH', 'Irms20/Isat10', fx(p.irms[0] / p.isat[0], 2)));
}

// Figures 2 and 3: current rise and stored energy, 10 V step into 4.7 Ω and each inductor (lab engine).
// A 100 kHz square wave from rest gives a 5 µs high half period on one time base for all three inductors.
const V = 10, Rl = 4.7;
const runs = XFL.map((p) => {
  const q = { ...RLC.DEFAULTS, circ: 'rl', src: 'square', rest: true, fsrc: 100e3, V, R: Rl, L: p.L * 1e-6 };
  const r = RLC.timeResponse(q).rec, x = [], i = [];
  r.t.forEach((t, k) => { if (t <= 5e-6 && k % 4 === 0) { x.push(t * 1e6); i.push(r.i[k]); } });
  const tau = RLC.params(q).tau, acc = RLC.accuracy({ ...q, src: 'step' });
  const at = (tt) => { const k = r.t.findIndex((t) => t >= tt); return r.i[k]; };
  return { p, x, i, tau, acc, at, final: V / Rl };
});
{
  const series = runs.map((r) => ({ x: r.x, y: r.i, c: r.p.c, name: `${r.p.L} µH: τ = L/R = ${fx(r.tau * 1e6, 3)} µs` }));
  save('inductor-current-rise.svg', chart({ title: 'Current rise after a 10 V step into 4.7 Ω (RL lab engine)', series, X1: 5, Y1: 2.5, xticks: [0, 1, 2, 3, 4, 5], yticks: [0, 0.5, 1, 1.5, 2, 2.5], xu: 'µs', yu: 'A', xlab: 'time after the step', legY: 150, marks: [{ y: 2.0, t: 'XFL4020-472 loses 10 % of L at 2.0 A', c: '#F472B6', tc: '#F9A8D4', right: true, below: true }] }));
  runs.forEach((r) => console.log(`${r.p.L} µH tau ${fx(r.tau * 1e9, 1)} ns, i(1 µs) ${fx(r.at(1e-6), 3)} A, i(5 µs) ${fx(r.at(4.999e-6), 4)} A, final ${fx(r.final, 4)} A, E_final ${fx(0.5 * r.p.L * r.final ** 2, 3)} µJ, theory rows`, r.acc.rows.map((w) => `${w.name}: ${w.theory} vs ${w.sim} (${w.pass})`).join('; ')));
  // When does the 4.7 µH current pass 2.0 A (the 10 % drop current)?
  const r = runs[2], t2 = -r.tau * Math.log(1 - 2.0 / r.final);
  console.log('4.7 µH reaches 2.0 A at', fx(t2 * 1e6, 3), 'µs (exact); engine', r.x[r.i.findIndex((v) => v >= 2.0)]);
}
{
  const series = runs.map((r) => ({ x: r.x, y: r.i.map((v) => 0.5 * r.p.L * v * v), c: r.p.c, name: `${r.p.L} µH: ½LI² = ${fx(0.5 * r.p.L * r.final ** 2, 2)} µJ at ${fx(r.final, 3)} A` }));
  save('inductor-stored-energy.svg', chart({ title: 'Energy in the magnetic field, E = ½ L i², same 10 V step into 4.7 Ω', series, X1: 5, Y1: 12, xticks: [0, 1, 2, 3, 4, 5], yticks: [0, 2, 4, 6, 8, 10, 12], xu: 'µs', yu: 'µJ', xlab: 'time after the step (current from the RL lab engine)', legX: 88, legY: 18 }));
}

// Figure 4: saturation flux density by core material (TDK N87 datasheet; Wikipedia, Magnetic core).
{
  const W = 720, H = 330, L = 230, R = 680, top = 56, bh = 30, gap = 18, Tmax = 2.5;
  const X = (v) => L + (v / Tmax) * (R - L);
  const rows = [
    { n: 'Air core', a: null, t: 'no saturation', c: '#94A3B8' },
    { n: 'Ferrite N87, 100 °C', a: 0.39, b: 0.39, t: '0.39 T', c: '#F472B6' },
    { n: 'Ferrite N87, 25 °C', a: 0.49, b: 0.49, t: '0.49 T', c: '#F472B6' },
    { n: 'Powdered iron', a: 1.0, b: 1.5, t: '1 to 1.5 T', c: '#FBBF24' },
    { n: 'Iron (room temperature)', a: 2.16, b: 2.16, t: 'up to 2.16 T', c: '#22D3EE' },
  ];
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/><text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">Saturation flux density by core material</text>`;
  const yEnd = top + rows.length * (bh + gap) - gap;
  s += `<g stroke="#1E293B">${[0, 0.5, 1, 1.5, 2, 2.5].map((v) => `<path d="M${X(v)} ${top - 6}V${yEnd + 6}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${[0, 0.5, 1, 1.5, 2, 2.5].map((v) => `<text x="${X(v)}" y="${yEnd + 22}" text-anchor="middle">${v} T</text>`).join('')}</g>`;
  rows.forEach((r, k) => {
    const y = top + k * (bh + gap);
    s += `<text x="${L - 10}" y="${y + bh / 2 + 4}" text-anchor="end" ${F} font-size="12.5" fill="#E2E8F0">${r.n}</text>`;
    if (r.a === null) { s += `<text x="${L + 8}" y="${y + bh / 2 + 4}" ${F} font-size="12" fill="${r.c}">${r.t}: inductance stays fixed at any current</text>`; return; }
    s += `<rect x="${L}" y="${y}" width="${X(r.a) - L}" height="${bh}" rx="3" fill="${r.c}" opacity="0.85"/>`;
    if (r.b > r.a) s += `<rect x="${X(r.a)}" y="${y}" width="${X(r.b) - X(r.a)}" height="${bh}" rx="3" fill="${r.c}" opacity="0.4"/>`;
    s += `<text x="${X(r.b) + 8}" y="${y + bh / 2 + 4}" ${F} font-size="12" fill="#E2E8F0">${r.t}</text>`;
  });
  s += `<text x="${W / 2}" y="${H - 14}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">flux density B at which the core saturates</text>${brand(W, H, { dark: true })}</svg>`;
  save('inductor-core-saturation.svg', s);
}

// Worked example: XFL4020-222 in a converter, 2 A load, 0.6 A peak to peak ripple.
{
  const L = 2.2e-6, Io = 2, dI = 0.6, dcr = 21.35e-3, ipk = Io + dI / 2, need = 1.3 * ipk;
  console.log('WE: Ipk', ipk, 'Isat needed (1.3 margin)', fx(need, 3), 'E at peak µJ', fx(0.5 * L * ipk ** 2 * 1e6, 3), 'DCR loss at 2 A mW', fx(Io ** 2 * dcr * 1e3, 2), 'E at 3.1 A µJ', fx(0.5 * L * 3.1 ** 2 * 1e6, 3));
}
