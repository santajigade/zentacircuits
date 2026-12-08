// Figures for the pulse width modulation article. Every waveform is computed here: ideal PWM trains, a triangle
// carrier compared with a control voltage, and the exact RC response to PWM (piecewise exponentials, no stepping).
// Run: node scripts/figs-pwm.mjs
import { writeFileSync } from 'node:fs';
import { fmtSI } from '../src/sim/format.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const fmt = (v, u) => fmtSI(v, u).replace(/(\.\d*?)0+ /, '$1 ').replace(/\. /, ' ').replace(/^-/, '−');
const INK = '#0F172A', RED = '#BE123C', GREY = '#475569';
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };
const tx = (x, y, s, { c = '#94A3B8', a = 'start', sz = 11, f = M, w = 400 } = {}) => `<text x="${x}" y="${y}" ${f} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const path = (pts, X, Y) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join('');
// Ideal PWM edges: 0 to Vh, period T, duty D, over n periods.
const pwm = (Vh, T, D, n) => { const p = []; for (let k = 0; k < n; k++) { const t0 = k * T, t1 = t0 + D * T; p.push([t0, 0], [t0, Vh], [t1, Vh], [t1, 0]); } p.push([n * T, 0]); return p; };
const darkOpen = (W, H, title) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/>${tx(W / 2, 26, title, { c: '#FFFFFF', a: 'middle', sz: 15, f: F })}`;
const grid = (L, R, top, h, nx) => `<g stroke="#1E293B">${Array.from({ length: nx + 1 }, (_, i) => `<path d="M${L + (i * (R - L)) / nx} ${top}V${top + h}"/>`).join('')}<path d="M${L} ${top}H${R}M${L} ${top + h}H${R}M${L} ${top + h / 2}H${R}"/></g>`;

// ===== Figure 1: the same 5 V, 1 kHz PWM at three duty cycles, with the average drawn dashed =====
{
  const W = 720, L = 70, R = 700, Vh = 5, T = 1e-3, n = 4, ph = 92, gap = 34, y0 = 50;
  const duties = [0.2, 0.5, 0.8], H = y0 + duties.length * (ph + gap) + 40;
  let s = darkOpen(W, H, 'The same 5 V, 1 kHz pulse train at three duty cycles');
  duties.forEach((D, i) => {
    const top = y0 + i * (ph + gap), X = (t) => L + (t / (n * T)) * (R - L), Y = (v) => top + ph - (v / 5.6) * ph;
    const avg = D * Vh, rms = Math.sqrt(D) * Vh;
    s += grid(L, R, top, ph, n) + `<path d="${path(pwm(Vh, T, D, n), X, Y)}" fill="none" stroke="#A78BFA" stroke-width="2.4"/>`;
    s += `<path d="M${L} ${Y(avg)}H${R}" stroke="#F472B6" stroke-width="2" stroke-dasharray="7 5"/>`;
    s += tx(6, Y(Vh) + 4, '5 V') + tx(6, Y(0) + 4, '0 V');
    s += tx(L + 4, top - 6, `D = ${D}: on for ${fmt(D * T, 's')} of every ${fmt(T, 's')}`, { c: '#E2E8F0', sz: 12, f: F });
    s += tx(R, top - 6, `average ${fmt(avg, 'V')}, RMS ${fmt(rms, 'V')}`, { c: '#F472B6', sz: 12, f: F, a: 'end' });
  });
  s += tx(W / 2 - 60, H - 14, 'time, 0 to 4 ms (1 ms per division)', { a: 'middle' }) + brand(W, H, { dark: true }) + '</svg>';
  save('pulse-width-modulation-duty-cycles.svg', s);
}

// ===== Figure 2: a comparator turns a control voltage and a triangle carrier into PWM =====
{
  const W = 720, L = 70, R = 700, n = 10, T = 1e-4, tEnd = n * T, y0 = 50, h1 = 150, gap = 40, h2 = 70, H = y0 + h1 + gap + h2 + 46;
  const X = (t) => L + (t / tEnd) * (R - L);
  const tri = (t) => { const u = (t / T) % 1; return u < 0.5 ? 10 * u : 10 * (1 - u); }; // 0 to 5 V triangle at 10 kHz
  const ctl = (t) => 2.5 + 2 * Math.sin((2 * Math.PI * t) / tEnd); // slow control voltage, one cycle over the window
  const Y1 = (v) => y0 + h1 - (v / 5) * h1, Y2 = (v) => y0 + h1 + gap + h2 - (v / 5.5) * h2;
  const N = 4000, ts = Array.from({ length: N + 1 }, (_, i) => (i * tEnd) / N);
  // Comparator output: high while the control voltage is above the carrier. Edges found by bisection for clean steps.
  const hi = (t) => ctl(t) > tri(t);
  const edges = [[0, hi(0) ? 5 : 0]];
  for (let i = 1; i <= N; i++) {
    if (hi(ts[i]) !== hi(ts[i - 1])) {
      let a = ts[i - 1], b = ts[i];
      for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (hi(m) === hi(a)) a = m; else b = m; }
      edges.push([b, hi(a) ? 5 : 0], [b, hi(a) ? 0 : 5]);
    }
  }
  edges.push([tEnd, hi(tEnd) ? 5 : 0]);
  // Duty of each carrier period, for the label check.
  const duty = (k) => { let c = 0; const m = 2000; for (let j = 0; j < m; j++) if (hi(k * T + ((j + 0.5) * T) / m)) c++; return c / m; };
  const dMax = Math.max(...Array.from({ length: n }, (_, k) => duty(k))), dMin = Math.min(...Array.from({ length: n }, (_, k) => duty(k)));
  let s = darkOpen(W, H, 'Comparator PWM: control voltage against a 10 kHz triangle carrier');
  s += grid(L, R, y0, h1, n) + grid(L, R, y0 + h1 + gap, h2, n);
  s += `<path d="${path(ts.map((t) => [t, tri(t)]), X, Y1)}" fill="none" stroke="#22D3EE" stroke-width="2"/>`;
  s += `<path d="${path(ts.map((t) => [t, ctl(t)]), X, Y1)}" fill="none" stroke="#FBBF24" stroke-width="2.6"/>`;
  s += `<path d="${path(edges, X, Y2)}" fill="none" stroke="#A78BFA" stroke-width="2.4"/>`;
  s += tx(6, Y1(5) + 4, '5 V') + tx(6, Y1(0) + 4, '0 V') + tx(6, Y2(5) + 4, '5 V') + tx(6, Y2(0) + 4, '0 V');
  s += tx(L + 4, y0 + h1 + 16, 'cyan: triangle carrier 0 to 5 V', { c: '#22D3EE', sz: 12, f: F }) + tx(R - 4, y0 + h1 + 16, 'amber: control voltage 0.5 to 4.5 V', { c: '#FBBF24', sz: 12, f: F, a: 'end' });
  s += tx(L + 4, y0 + h1 + gap - 6, `comparator output: high while control is above carrier, duty ${(dMin * 100).toFixed(0)} % to ${(dMax * 100).toFixed(0)} %`, { c: '#A78BFA', sz: 12, f: F });
  s += tx(W / 2 - 60, H - 14, 'time, 0 to 1 ms (one carrier period per division)', { a: 'middle' }) + brand(W, H, { dark: true }) + '</svg>';
  save('pulse-width-modulation-comparator.svg', s);
}

// ===== Figure 3: Arduino pin 9 PWM (490.2 Hz, analogWrite 128) through two RC filters, exact solution =====
const f9 = 16e6 / 64 / 510, T9 = 1 / f9, D9 = 128 / 255, Vh9 = 5;
function rcPwm(tau, tEnd) {
  // Exact: within each on or off interval v(t) = vf + (v0 − vf)e^(−t/τ). Sample 8 points per interval.
  const pts = [[0, 0]]; let v = 0, t = 0;
  while (t < tEnd - 1e-12) {
    for (const [dt, vf] of [[D9 * T9, Vh9], [(1 - D9) * T9, 0]]) {
      for (let j = 1; j <= 8; j++) { const u = (dt * j) / 8; pts.push([t + u, vf + (v - vf) * Math.exp(-u / tau)]); }
      v = vf + (v - vf) * Math.exp(-dt / tau); t += dt;
    }
  }
  return pts;
}
{
  const W = 720, L = 70, R = 700, y0 = 50, ph = 300, tEnd = 0.8, H = y0 + ph + 64;
  const X = (t) => L + (t / tEnd) * (R - L), Y = (v) => y0 + ph - (v / 5) * ph;
  const fast = rcPwm(10e3 * 1e-6, tEnd), slow = rcPwm(10e3 * 15e-6, tEnd), avg = D9 * Vh9;
  // Steady state peak to peak ripple from the exact formula, checked against the last simulated period.
  const ripple = (tau) => (Vh9 * (1 - Math.exp(-(D9 * T9) / tau)) * (1 - Math.exp(-((1 - D9) * T9) / tau))) / (1 - Math.exp(-T9 / tau));
  const lastP = (pts) => { const seg = pts.filter(([t]) => t > tEnd - 2 * T9); return Math.max(...seg.map((p) => p[1])) - Math.min(...seg.map((p) => p[1])); };
  const rF = ripple(0.01), rS = ripple(0.15);
  if (Math.abs(lastP(fast) - rF) / rF > 0.01) throw new Error('fast ripple check failed ' + lastP(fast));
  let s = darkOpen(W, H, 'Arduino pin 9 PWM (490.2 Hz, D = 0.502) through two RC low pass filters');
  s += grid(L, R, y0, ph, 8) + `<g stroke="#1E293B"><path d="M${L} ${Y(1.25)}H${R}M${L} ${Y(3.75)}H${R}"/></g>`;
  s += `<rect x="${L}" y="${Y(5)}" width="${R - L}" height="${Y(0) - Y(5)}" fill="#A78BFA" opacity="0.10"/>`;
  s += `<path d="M${L} ${Y(avg)}H${R}" stroke="#94A3B8" stroke-dasharray="6 5"/>`;
  s += `<path d="${path(fast, X, Y)}" fill="none" stroke="#22D3EE" stroke-width="1.4"/>`;
  s += `<path d="${path(slow, X, Y)}" fill="none" stroke="#F472B6" stroke-width="2.4"/>`;
  s += tx(6, Y(5) + 4, '5 V') + tx(6, Y(2.5) + 4, '2.5 V') + tx(6, Y(0) + 4, '0 V');
  s += tx(L + 8, Y(5) + 18, 'shaded: the raw PWM swings 0 to 5 V, 490 times a second', { c: '#C4B5FD', sz: 12, f: F });
  s += tx(R - 8, Y(avg) - 54, `10 kΩ, 1 µF (τ = 10 ms): fast, ${fmt(rF, 'V')} ripple`, { c: '#22D3EE', sz: 12, f: F, a: 'end' });
  s += tx(R - 8, Y(avg) + 52, `10 kΩ, 15 µF (τ = 150 ms): ${fmt(rS, 'V')} ripple, slower`, { c: '#F472B6', sz: 12, f: F, a: 'end' });
  s += tx(R - 8, Y(avg) + 26, `dashed: average ${fmt(avg, 'V')}`, { c: '#CBD5E1', a: 'end' });
  s += tx(W / 2 - 60, H - 14, 'time, 0 to 800 ms (100 ms per division)', { a: 'middle' }) + brand(W, H, { dark: true }) + '</svg>';
  save('pulse-width-modulation-rc-filter.svg', s);
  console.log('ripple 1uF', rF, '15uF', rS, 'avg', avg, 'f9', f9);
}

// ===== Figure 4: the PWM DAC circuit with the values from the worked example =====
{
  const w = 640, h = 272, H = h + 26;
  const t = (x, y, s, { c = INK, a = 'start', sz = 14, wt = 400 } = {}) => `<text x="${x}" y="${y}" ${F} font-size="${sz}" font-weight="${wt}" fill="${c}" text-anchor="${a}">${s}</text>`;
  const wire = (d) => `<path d="${d}" stroke="${INK}" stroke-width="2.5" fill="none"/>`;
  let b = `<rect x="30" y="70" width="110" height="110" rx="8" fill="#EFF6FF" stroke="${INK}" stroke-width="2.5"/>` + t(85, 120, 'Arduino', { a: 'middle', sz: 13, wt: 600 }) + t(85, 140, 'Uno', { a: 'middle', sz: 13, wt: 600 }) + t(148, 118, 'pin 9', { sz: 12, c: GREY });
  // small PWM symbol above the pin wire
  b += `<path d="M160 76h8v-16h10v16h12v-16h10v16h8" fill="none" stroke="#7C3AED" stroke-width="2"/>` + t(184, 50, '490.2 Hz, 0 to 5 V', { a: 'middle', sz: 12, c: '#7C3AED' });
  b += wire('M140 100H230M310 100H400V120H420M370 100V150M370 162V215M140 160H160V215H560') + `<circle cx="370" cy="100" r="4" fill="${INK}"/>`;
  b += `<rect x="230" y="89" width="80" height="22" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>` + t(270, 80, 'R 10 kΩ', { a: 'middle', sz: 13 });
  b += `<path d="M350 150H390M350 162H390" stroke="${INK}" stroke-width="3"/>` + t(330, 160, 'C 15 µF', { sz: 13, a: 'end' });
  // op amp follower
  b += `<path d="M420 60V140L490 100Z" fill="#fff" stroke="${INK}" stroke-width="2.5"/>` + t(426, 85, '−', { sz: 14 }) + t(426, 125, '+', { sz: 14 });
  b += wire('M490 100H560M520 100V40H405V80H420') + `<circle cx="520" cy="100" r="4" fill="${INK}"/>` + `<circle cx="560" cy="100" r="5" fill="#fff" stroke="${INK}" stroke-width="2"/>`;
  b += t(566, 96, 'Vout', { sz: 13, wt: 600 }) + t(566, 114, '2.51 V DC', { sz: 13, c: RED }) + t(566, 132, '17.0 mV p-p', { sz: 12, c: RED });
  b += `<circle cx="560" cy="215" r="5" fill="#fff" stroke="${INK}" stroke-width="2"/>` + t(148, 152, 'GND', { sz: 12, c: GREY });
  b += t(320, 246, 'analogWrite(9, 128): D = 128/255 = 0.502, τ = RC = 150 ms, fc = 1.061 Hz', { a: 'middle', sz: 12, c: GREY }) + t(320, 264, 'The follower stops the load from discharging C', { a: 'middle', sz: 12, c: GREY });
  const svgS = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${b}${brand(w, H)}</svg>`;
  save('pulse-width-modulation-rc-dac.svg', svgS);
}
