// Figures for the amplitude modulation article. Every curve and number comes from the modulation lab engine
// (src/sim/am.js). Run: node scripts/figs-am.mjs
import { writeFileSync } from 'node:fs';
import * as AM from '../src/sim/am.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };
const head = (W, H, title) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/><text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
const mn = (v) => String(v).replace('-', '−');

// Panel: AM wave (min/max per column), envelope dashed, detector output. Box x L..R, y y0..y0+ph, values ±ymax.
function wavePanel(r, { L, R, y0, ph, ymax, label, det = true }) {
  const s = r.sim, n = s.N, cols = R - L, X = (k) => L + (k / (n - 1)) * cols, Y = (v) => y0 + ph / 2 - (v / ymax) * (ph / 2);
  let o = `<rect x="${L}" y="${y0}" width="${cols}" height="${ph}" fill="none" stroke="#1E293B"/><path d="M${L} ${Y(0)}H${R}" stroke="#475569"/>`;
  [ymax, ymax / 2, -ymax / 2, -ymax].forEach((v) => { o += `<path d="M${L} ${Y(v)}H${R}" stroke="#1E293B"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" ${M} font-size="11" fill="#94A3B8">${mn(v)} V</text>`; });
  let d = ''; const per = n / cols;
  for (let c = 0; c < cols; c++) { let lo = Infinity, hi = -Infinity; for (let k = Math.floor(c * per); k < Math.min(n, Math.floor((c + 1) * per) + 1); k++) { lo = Math.min(lo, s.s[k]); hi = Math.max(hi, s.s[k]); } d += `M${(L + c + 0.5).toFixed(1)} ${Y(hi).toFixed(1)}V${(Y(lo) + 0.5).toFixed(1)}`; }
  o += `<path d="${d}" stroke="#FBBF24" stroke-width="1" opacity="0.8"/>`;
  const path = (arr, sign = 1) => { let p = ''; for (let k = 0; k < n; k += Math.max(1, Math.floor(n / 600))) p += `${p ? 'L' : 'M'}${X(k).toFixed(1)} ${Y(sign * arr[k]).toFixed(1)}`; return p; };
  o += `<path d="${path(s.env)}" fill="none" stroke="#F472B6" stroke-width="1.8" stroke-dasharray="6 4"/><path d="${path(s.env, -1)}" fill="none" stroke="#F472B6" stroke-width="1.8" stroke-dasharray="6 4"/>`;
  if (det) o += `<path d="${path(s.vo)}" fill="none" stroke="#22D3EE" stroke-width="2.4"/>`;
  o += `<rect x="${L + 3}" y="${y0 + 3}" width="${label.length * 6.6 + 10}" height="18" rx="3" fill="#0E1828" opacity="0.88"/><text x="${L + 8}" y="${y0 + 16}" ${F} font-size="12" fill="#FFFFFF">${label}</text>`;
  return o;
}

const base = { fc: 50e3, fm: 500, Ac: 2, R: 22e3, C: 10e-9, vd: 0.2 };

// Figure 1: m = 0.5 against m = 1.2 in time.
{
  const W = 720, H = 470, a = AM.analyse({ ...base, m: 0.5 }), b = AM.analyse({ ...base, m: 1.2 });
  let s = head(W, H, 'The same 50 kHz carrier and 500 Hz tone at m = 0.5 and m = 1.2');
  s += wavePanel(a, { L: 70, R: 700, y0: 44, ph: 170, ymax: 6, label: `m = 0.5: Vmax ${a.meas.vmax.toFixed(2)} V, Vmin ${a.meas.vmin.toFixed(2)} V, detector tone THD ${(a.meas.thd * 100).toFixed(2)} %` });
  s += wavePanel(b, { L: 70, R: 700, y0: 236, ph: 170, ymax: 6, label: `m = 1.2: the envelope hits zero, detector tone THD ${(b.meas.thd * 100).toFixed(1)} %` });
  s += `<g ${F} font-size="12"><text x="70" y="430" fill="#FBBF24">AM wave</text><text x="150" y="430" fill="#F472B6">envelope</text><text x="225" y="430" fill="#22D3EE">diode detector output (R 22 kΩ, C 10 nF)</text></g>`;
  s += `<text x="${W / 2}" y="${H - 14}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">two cycles of the tone, 4 ms</text>${brand(W, H, { dark: true })}</svg>`;
  save('amplitude-modulation-waveforms.svg', s);
  console.log('fig1', a.meas, b.meas.thd);
}

// Figure 2: spectrum at m = 0.5 and m = 1.2, linear volts, bins fc + j fm.
{
  const W = 720, H = 420, L = 70, R = 700, y0 = 50, ph = 280, vmax = 2.5;
  const a = AM.analyse({ ...base, m: 0.5 }), b = AM.analyse({ ...base, m: 1.2 });
  const span = 6, X = (j) => L + ((j + span + 0.5) / (2 * span + 1)) * (R - L), Y = (v) => y0 + ph - (v / vmax) * ph;
  let s = head(W, H, 'Spectrum around the carrier: m = 0.5 (left bars) and m = 1.2 (right bars)');
  for (let v = 0; v <= vmax + 1e-9; v += 0.5) s += `<path d="M${L} ${Y(v)}H${R}" stroke="#1E293B"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" ${M} font-size="11" fill="#94A3B8">${v.toFixed(1)} V</text>`;
  for (let j = -span; j <= span; j++) {
    const fa = a.spec.find((x) => x.j === j).amp, fb = b.spec.find((x) => x.j === j).amp;
    if (fa > 1e-6) s += `<rect x="${X(j) - 13}" y="${Y(fa)}" width="11" height="${Y(0) - Y(fa)}" fill="${j === 0 ? '#FBBF24' : '#22D3EE'}"/>`;
    if (fb > 1e-6) s += `<rect x="${X(j) + 2}" y="${Y(fb)}" width="11" height="${Y(0) - Y(fb)}" fill="${j === 0 ? '#FDE68A' : Math.abs(j) === 1 ? '#67E8F9' : '#F87171'}" opacity="0.9"/>`;
    s += `<text x="${X(j)}" y="${y0 + ph + 16}" text-anchor="middle" ${M} font-size="10" fill="#94A3B8">${(50 + j * 0.5).toFixed(1)}</text>`;
  }
  const A = (r, j) => r.spec.find((x) => x.j === j).amp;
  s += `<g ${F} font-size="12"><text x="${R - 8}" y="${y0 + 16}" text-anchor="end" fill="#FBBF24">m = 0.5: carrier ${A(a, 0).toFixed(3)} V, sidebands ${A(a, 1).toFixed(3)} V, nothing else</text>`;
  s += `<text x="${R - 8}" y="${y0 + 33}" text-anchor="end" fill="#F87171">m = 1.2: carrier ${A(b, 0).toFixed(3)} V, sidebands ${A(b, 1).toFixed(3)} V, splatter at fc ± 2fm ${A(b, 2).toFixed(3)} V</text></g>`;
  s += `<text x="${W / 2}" y="${H - 34}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">frequency in kHz (fc = 50 kHz, fm = 0.5 kHz)</text>${brand(W, H, { dark: true })}</svg>`;
  save('amplitude-modulation-spectrum.svg', s);
  for (const r of [a, b]) console.log('fig2', r.p.m, r.spec.filter((x) => Math.abs(x.j) <= 4).map((x) => `${x.j}:${x.amp.toFixed(4)}`).join(' '), 'bw', r.meas.bw, 'P', r.meas.P, 'eta', r.meas.eta);
}

// Figure 3: power against m.
{
  const W = 720, H = 400, L = 70, R = 690, y0 = 50, ph = 270, pc = AM.powerCurve(151);
  const X = (m) => L + (m / AM.M_MAX) * (R - L), Yp = (v) => y0 + ph - ((v - 1) / 1) * ph, Ye = (v) => y0 + ph - (v / 50) * ph;
  let s = head(W, H, 'Total power and the share in the sidebands, against the modulation index m');
  for (let k = 0; k <= 5; k++) { const y = y0 + (k * ph) / 5; s += `<path d="M${L} ${y}H${R}" stroke="#1E293B"/>`; }
  [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5].forEach((m) => (s += `<path d="M${X(m)} ${y0}V${y0 + ph}" stroke="#1E293B"/><text x="${X(m)}" y="${y0 + ph + 16}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${m}</text>`));
  [1, 1.2, 1.4, 1.6, 1.8, 2].forEach((v) => (s += `<text x="${L - 6}" y="${Yp(v) + 4}" text-anchor="end" ${M} font-size="11" fill="#FBBF24">${v.toFixed(1)}</text>`));
  [0, 10, 20, 30, 40, 50].forEach((v) => (s += `<text x="${R + 4}" y="${Ye(v) + 4}" ${M} font-size="11" fill="#22D3EE">${v} %</text>`));
  s += `<path d="M${X(1)} ${y0}V${y0 + ph}" stroke="#64748B" stroke-dasharray="4 4"/>`;
  s += `<path d="${pc.m.map((m, i) => `${i ? 'L' : 'M'}${X(m).toFixed(1)} ${Yp(pc.pt[i]).toFixed(1)}`).join('')}" fill="none" stroke="#FBBF24" stroke-width="2.6"/>`;
  s += `<path d="${pc.m.map((m, i) => `${i ? 'L' : 'M'}${X(m).toFixed(1)} ${Ye(pc.eta[i]).toFixed(1)}`).join('')}" fill="none" stroke="#22D3EE" stroke-width="2.6"/>`;
  const i1 = pc.m.findIndex((m) => Math.abs(m - 1) < 1e-9);
  s += `<circle cx="${X(1)}" cy="${Yp(pc.pt[i1])}" r="4.5" fill="#FBBF24"/><circle cx="${X(1)}" cy="${Ye(pc.eta[i1])}" r="4.5" fill="#22D3EE"/>`;
  s += `<g ${F} font-size="12"><text x="${L + 10}" y="${y0 + 18}" fill="#FBBF24">Pt / Pc (left axis): ${pc.pt[i1].toFixed(3)} at m = 1</text><text x="${L + 10}" y="${y0 + 35}" fill="#22D3EE">sideband share of the power (right axis): ${pc.eta[i1].toFixed(2)} % at m = 1</text>`;
  s += `<text x="${X(1) + 6}" y="${y0 + ph - 8}" fill="#94A3B8">above m = 1 the envelope clips</text></g>`;
  s += `<text x="${W / 2}" y="${H - 34}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">modulation index m</text>${brand(W, H, { dark: true })}</svg>`;
  save('amplitude-modulation-power.svg', s);
  console.log('fig3 at m=1', pc.pt[i1], pc.eta[i1], 'at 1.5', pc.pt.at(-1), pc.eta.at(-1));
}

// Figure 4: detector RC: right, too short (ripple) and too long (diagonal clipping).
{
  const W = 720, H = 470, p0 = { fc: 50e3, fm: 500, Ac: 2, m: 0.7, vd: 0.2, R: 22e3 };
  const set = [[1e-9, 'C 1 nF, RC 22 µs: too short, carrier ripple'], [10e-9, 'C 10 nF, RC 220 µs: follows the envelope'], [100e-9, 'C 100 nF, RC 2.2 ms: diagonal clipping']];
  let s = head(W, H, `Envelope detector at m = 0.7, R = 22 kΩ: limit RC ≤ ${(AM.rcMax(0.7, 500) * 1e6).toFixed(0)} µs`);
  const rs = set.map(([C]) => AM.analyse({ ...p0, C }));
  rs.forEach((r, i) => { s += wavePanel(r, { L: 70, R: 700, y0: 44 + i * 132, ph: 116, ymax: 5, label: `${set[i][1]} · tone ${r.meas.d1.toFixed(3)} V, ripple ${r.meas.ripple.toFixed(2)} V p-p, THD ${(r.meas.thd * 100).toFixed(1)} %` }); });
  s += `<text x="70" y="${H - 14}" ${M} font-size="11" fill="#94A3B8">two cycles of a 500 Hz tone on a 50 kHz carrier · cyan: detector output</text>${brand(W, H, { dark: true })}</svg>`;
  save('amplitude-modulation-detector.svg', s);
  rs.forEach((r, i) => console.log('fig4', set[i][0], r.meas.RC, r.meas.d1, r.meas.thd, r.meas.ripple, AM.detectorNote(r.p)));
}
