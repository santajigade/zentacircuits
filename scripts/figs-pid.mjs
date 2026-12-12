// Figures and tables for the PID controller article. Every curve and number comes from the control lab engine
// (src/sim/control.js). Run: node scripts/figs-pid.mjs
import { writeFileSync } from 'node:fs';
import * as C from '../src/sim/control.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const n2 = (v, d = 2) => v.toFixed(d).replace(/^-/, '−');

// Dark chart in the house style, time axis 0..T, value axis [mn, mx] in %.
function chart({ title, series, T, yr, xlab, ylab = '%', h = 300, marks = [], xticks, yticks, legLeft = false, legY = 18 }) {
  const W = 720, L = 70, R = 700, H = h + 90, y0 = 46, ph = h, [mn, mx] = yr;
  const X = (x) => L + (x / T) * (R - L), Y = (v) => y0 + ph - ((Math.max(mn - (mx - mn), Math.min(mx + (mx - mn), v)) - mn) / (mx - mn)) * ph;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><defs><clipPath id="plot"><rect x="${L}" y="${y0 - 2}" width="${R - L}" height="${ph + 4}"/></clipPath></defs><rect width="${W}" height="${H}" fill="#0E1828"/><text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  s += `<g stroke="#1E293B">${xticks.map((x) => `<path d="M${X(x)} ${y0}V${y0 + ph}"/>`).join('')}${yticks.map((v) => `<path d="M${L} ${Y(v)}H${R}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${xticks.map((x) => `<text x="${X(x)}" y="${y0 + ph + 16}" text-anchor="middle">${x} s</text>`).join('')}${yticks.map((v) => `<text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${String(v).replace('-', '−')} ${ylab}</text>`).join('')}</g>`;
  marks.forEach((m) => { s += `<path d="M${L} ${Y(m.y)}H${R}" stroke="${m.c ?? '#64748B'}" stroke-dasharray="4 4"/><text x="${m.right ? R - 6 : L + 6}" y="${Y(m.y) - 6}" ${M} font-size="11" fill="${m.tc ?? '#CBD5E1'}" text-anchor="${m.right ? 'end' : 'start'}">${m.t}</text>`; });
  series.forEach((sr) => { let d = ''; sr.t.forEach((x, i) => (d += `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(sr.y[i]).toFixed(1)}`)); s += `<path d="${d}" fill="none" stroke="${sr.c}" stroke-width="${sr.w ?? 2.4}" clip-path="url(#plot)"${sr.dash ? ' stroke-dasharray="6 5"' : ''}/>`; });
  s += `<g ${F} font-size="12">${series.filter((sr) => sr.name).map((sr, i) => `<text x="${legLeft ? L + 10 : R - 8}" y="${y0 + legY + i * 17}" text-anchor="${legLeft ? 'start' : 'end'}" fill="${sr.c}">${sr.name}</text>`).join('')}</g>`;
  s += `<text x="${W / 2}" y="${H - 14}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${xlab}</text>${brand(W, H, { dark: true })}</svg>`;
  return s;
}
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };
const thin = (rec, k, step = 4) => ({ t: rec.t.filter((_, i) => i % step === 0), y: rec[k].filter((_, i) => i % step === 0) });

// The test process: K = 1, τ1 = 10 s, three lags of 1 s, setpoint step 10 % at t = 0.
const B = { ...C.DEFAULTS, plant: 'lag', K: 1, tau1: 10, tau2: 1, R: 10, N: 10, dist: false, dmeas: false };
const met = (o) => C.metrics({ ...B, ...o });
const row = (lab, o) => { const m = met(o); return m.stable ? `${lab}: final ${n2(m.yf)} %, offset ${n2(m.ess)} %, overshoot ${n2(m.os, 1)} %, rise ${n2(m.rise, 1)} s, peak ${Number.isFinite(m.tp) ? n2(m.tp, 1) + ' s' : 'none'}, settle ${n2(m.settle, 1)} s, u peak ${n2(m.upk, 1)} %` : `${lab}: unstable`; };

// Figure 1: P only, Kp 1, 2, 5, 10.
{
  const cols = ['#A78BFA', '#22D3EE', '#FBBF24', '#F472B6'], ks = [1, 2, 5, 10];
  const series = ks.map((Kp, i) => { const r = C.simulate({ ...B, mode: 'p', Kp }, { N: 2000, T: 60 }).rec; const m = met({ mode: 'p', Kp }); return { ...thin(r, 'y'), c: cols[i], name: `Kp = ${Kp}: settles at ${n2(m.yf)} %, offset ${n2(m.ess)} %` }; });
  series.unshift({ t: [0, 60], y: [10, 10], c: '#94A3B8', dash: true, w: 1.6, name: '' });
  save('pid-controller-p-only-offset.svg', chart({ title: 'P only control of the lag process: more gain, less offset, more ringing', series, T: 60, yr: [0, 20], yticks: [0, 5, 10, 15, 20], xticks: [0, 10, 20, 30, 40, 50, 60], xlab: 'time after a 10 % setpoint step (dashed)', h: 300 }));
  ks.concat([0.5, 12]).forEach((Kp) => console.log(row(`P Kp ${Kp}`, { mode: 'p', Kp })));
}
// Figure 2: P, PI, PD and PID with the same Kp.
{
  const set = [['P', { mode: 'p', Kp: 2 }, '#A78BFA'], ['PI', { mode: 'pi', Kp: 2, Ki: 0.2 }, '#22D3EE'], ['PD', { mode: 'pd', Kp: 2, Kd: 2 }, '#FBBF24'], ['PID', { mode: 'pid', Kp: 2, Ki: 0.2, Kd: 2 }, '#F472B6']];
  const series = set.map(([lab, o, c]) => { const m = met(o); return { ...thin(C.simulate({ ...B, ...o }, { N: 2000, T: 60 }).rec, 'y'), c, name: `${lab}: overshoot ${n2(m.os, 1)} %, settles in ${n2(m.settle, 1)} s` }; });
  series.unshift({ t: [0, 60], y: [10, 10], c: '#94A3B8', dash: true, w: 1.6, name: '' });
  save('pid-controller-four-modes.svg', chart({ title: 'Same process, same Kp = 2: what I and D add (Ki = 0.2 /s, Kd = 2 s)', series, T: 60, yr: [0, 15], yticks: [0, 5, 10, 15], xticks: [0, 10, 20, 30, 40, 50, 60], xlab: 'time after a 10 % setpoint step (dashed)', h: 300, legY: 225 }));
  set.forEach(([lab, o]) => console.log(row(lab, o)));
  console.log('--- one gain at a time from PID 2 / 0.2 / 2');
  [['base', {}], ['Kp 1', { Kp: 1 }], ['Kp 3', { Kp: 3 }], ['Ki 0.1', { Ki: 0.1 }], ['Ki 0.5', { Ki: 0.5 }], ['Kd 0.5', { Kd: 0.5 }], ['Kd 5', { Kd: 5 }], ['Kd 10', { Kd: 10 }]].forEach(([lab, o]) => console.log(row(lab, { mode: 'pid', Kp: 2, Ki: 0.2, Kd: 2, ...o })));
}
// Figure 3: Ziegler-Nichols classic PID against the "no overshoot" row on the same process.
{
  const zn = C.zieglerNichols(B), Ku = zn.Ku, Tu = zn.Pu;
  console.log('Ku', Ku, 'Pu', Tu, 'ZN PID', zn.pid);
  const set = [['Classic Ziegler-Nichols PID', { mode: 'pid', Kp: zn.pid.Kp, Ki: zn.pid.Ki, Kd: zn.pid.Kd }, '#F472B6'], ['"No overshoot" row', { mode: 'pid', Kp: 0.2 * Ku, Ki: 0.4 * Ku / Tu, Kd: 0.0667 * Ku * Tu }, '#22D3EE'], ['Hand tuned PID 2 / 0.2 / 2', { mode: 'pid', Kp: 2, Ki: 0.2, Kd: 2 }, '#FBBF24']];
  const series = set.map(([lab, o, c]) => { const m = met(o); return { ...thin(C.simulate({ ...B, ...o }, { N: 2000, T: 60 }).rec, 'y'), c, name: `${lab}: ${n2(m.os, 1)} % overshoot, ${n2(m.settle, 1)} s` }; });
  series.unshift({ t: [0, 60], y: [10, 10], c: '#94A3B8', dash: true, w: 1.6, name: '' });
  save('pid-controller-ziegler-nichols.svg', chart({ title: `Ziegler-Nichols on the lag process (Ku = ${n2(Ku)}, Pu = ${n2(Tu)} s)`, series, T: 60, yr: [0, 20], yticks: [0, 5, 10, 15, 20], xticks: [0, 10, 20, 30, 40, 50, 60], xlab: 'time after a 10 % setpoint step (dashed)', h: 300 }));
  set.forEach(([lab, o]) => console.log(row(lab, o)));
  console.log(row('ZN PID D on measurement', { ...set[0][1], dmeas: true }));
  console.log(row('ZN PI', { mode: 'pi', Kp: zn.pi.Kp, Ki: zn.pi.Ki }));
  console.log(row('ZN P', { mode: 'p', Kp: zn.p.Kp }));
}
// Figure 4: derivative kick in the controller output, D on error against D on the measurement.
{
  const o = { mode: 'pid', Kp: 2, Ki: 0.2, Kd: 2 };
  const a = C.simulate({ ...B, ...o }, { N: 6000, T: 30 }).rec, b = C.simulate({ ...B, ...o, dmeas: true }, { N: 6000, T: 30 }).rec;
  const ma = met(o), mb = met({ ...o, dmeas: true });
  const series = [{ ...thin(a, 'u', 3), c: '#FBBF24', name: `D on error: u jumps to ${n2(a.u[0], 0)} % at t = 0 (clipped)` }, { ...thin(b, 'u', 3), c: '#22D3EE', name: `D on measurement: u starts at ${n2(b.u[0], 0)} %` }];
  save('pid-controller-derivative-kick.svg', chart({ title: 'Controller output after a 10 % setpoint step (PID 2 / 0.2 / 2, N = 10)', series, T: 30, yr: [0, 60], yticks: [0, 10, 20, 30, 40, 50, 60], xticks: [0, 5, 10, 15, 20, 25, 30], xlab: 'time after the setpoint step', h: 280, marks: [{ y: 10, t: 'steady output R / K = 10 %', right: true }] }));
  console.log(row('kick on error', o)); console.log(row('kick on measurement', { ...o, dmeas: true }));
  console.log('u at 0+', a.u[0], b.u[0], 'max u after 1 s', Math.max(...a.u.slice(200)), Math.max(...b.u.slice(200)));
}
// Load disturbance: a 20 % load step with P and PI.
{
  for (const [lab, o] of [['P 2', { mode: 'p', Kp: 2 }], ['PI 2/0.2', { mode: 'pi', Kp: 2, Ki: 0.2 }], ['PID 2/0.2/2', { mode: 'pid', Kp: 2, Ki: 0.2, Kd: 2 }]]) {
    const d = C.distMetrics({ ...B, ...o, dist: true, dsize: 20 }); const r = C.simulate({ ...B, ...o, dist: true, dsize: 20 }).rec;
    const after = r.y.slice(1000), pk = Math.max(...after);
    console.log(`load 20 % ${lab}: final ${n2(d.yf)} (theory ${n2(d.yfTheory)}), peak after load ${n2(pk)}`);
  }
}
