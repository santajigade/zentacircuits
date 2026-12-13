// Modulation lab engine: double sideband full carrier AM, its spectrum, power, and a diode envelope detector.
// Shared by the browser simulator (src/components/sims/ModulationSim.astro) and the Node build tests.
//
// Transmitter: s(t) = Ac · max(0, 1 + m cos(2π fm t)) · cos(2π fc t). For m ≤ 1 this is the textbook AM wave.
// For m above 1 the envelope cannot go below zero (a real modulated amplifier cuts off), so the carrier is
// switched off for part of each message cycle and extra sidebands (splatter) appear, as on a real transmitter.
// Detector: diode with a fixed forward drop Vd and 50 Ω of source plus diode resistance, charging C, with R across C.
// Each sample step uses the exact exponential solution of the linear circuit for the diode state at the start of the
// step, so it is stable for any R and C.

export const FCS = [5e3, 10e3, 20e3, 50e3, 100e3];
export const FMS = [100, 200, 500, 1000];
export const ACS = [0.5, 1, 2, 5, 10];
export const RS = [1e3, 2.2e3, 4.7e3, 10e3, 22e3, 47e3, 100e3];
export const CS = [1e-9, 2.2e-9, 4.7e-9, 10e-9, 22e-9, 47e-9, 100e-9, 220e-9];
export const VDS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7];
export const M_MAX = 1.5;
export const RSRC = 50; // source plus diode on resistance, Ω
export const SPC = 64; // samples per carrier cycle
export const DEFAULTS = { fc: 50e3, fm: 500, Ac: 2, m: 0.5, R: 22e3, C: 10e-9, vd: 0.2 };

export const NOTES = {
  over: ['m above 1', 'overmodulated'],
  diag: ['RC too long', 'diagonal clipping'],
  ripple: ['RC too short', 'carrier ripple'],
  slow: ['C too big for the source', 'C charges too slowly'],
  trough: ['envelope dips near Vd', 'diode stops in troughs'],
  zero: ['m = 0', 'no audio'],
  close: ['fc below 20·fm', 'fc too close to fm'],
};

const TAU = 2 * Math.PI;
export const envelope = (Ac, m, th) => Ac * Math.max(0, 1 + m * Math.cos(th));

/** Goertzel style single bin amplitude: 2/N · |Σ x[n] e^(−j2π k n / N)| over x[from .. from + N). */
export function binAmp(x, from, N, k) {
  const w = (TAU * k) / N, c = 2 * Math.cos(w);
  let s1 = 0, s2 = 0;
  for (let n = 0; n < N; n++) { const s0 = x[from + n] + c * s1 - s2; s2 = s1; s1 = s0; }
  const re = s1 - s2 * Math.cos(w), im = s2 * Math.sin(w);
  return ((k === 0 ? 1 : 2) * Math.hypot(re, im)) / N;
}

/** Diagonal clipping limit of an envelope detector: RC ≤ √(1 − m²) / (ωm · m). */
export const rcMax = (m, fm) => (m <= 0 ? Infinity : m >= 1 ? 0 : Math.sqrt(1 - m * m) / (TAU * fm * m));

/** Envelope averages for the power curve: a0 = mean of max(0, 1 + m cos θ), e2 = mean of its square. */
export function envStats(m, n = 4000) {
  let a0 = 0, e2 = 0;
  for (let i = 0; i < n; i++) { const e = Math.max(0, 1 + m * Math.cos((TAU * (i + 0.5)) / n)); a0 += e; e2 += e * e; }
  return { a0: a0 / n, e2: e2 / n };
}

export function simulate(p) {
  const { fc, fm, Ac, m, R, C, vd } = { ...DEFAULTS, ...p };
  const fs = SPC * fc, h = 1 / fs, Nper = Math.round(fs / fm), warm = 2, rec = 2, total = (warm + rec) * Nper;
  const RC = R * C, aOff = Math.exp(-h / RC);
  const a = 1 / (RSRC * C) + 1 / RC, aOn = Math.exp(-a * h), gain = 1 / (RSRC * C) / a;
  const N = rec * Nper;
  const t = new Float64Array(N), s = new Float64Array(N), env = new Float64Array(N), vo = new Float64Array(N);
  let v = Math.max(0, Ac * (1 + Math.min(m, M_MAX)) - vd);
  for (let n = 0; n < total; n++) {
    const tn = n * h, e = envelope(Ac, m, TAU * fm * tn), x = e * Math.cos(TAU * fc * tn);
    const k = n - warm * Nper;
    if (k >= 0) { t[k] = k * h; s[k] = x; env[k] = e; vo[k] = v; }
    // Use the input at the middle of the step to decide the diode state and drive the exact update.
    const xm = envelope(Ac, m, TAU * fm * (tn + h / 2)) * Math.cos(TAU * fc * (tn + h / 2));
    if (xm - vd > v) { const vinf = (xm - vd) * gain; v = vinf + (v - vinf) * aOn; }
    else v *= aOff;
  }
  return { t, s, env, vo, h, Nper, N, fs };
}

/** Spectrum of the AM wave around the carrier: bins at fc + j·fm for j = −span .. span, over the last message period. */
export function spectrum(sim, p, span = 10) {
  const { fc, fm } = { ...DEFAULTS, ...p }, kc = Math.round(fc / fm), out = [];
  for (let j = -span; j <= span; j++) { const k = kc + j; if (k < 0) continue; out.push({ f: k * fm, j, amp: binAmp(sim.s, sim.N - sim.Nper, sim.Nper, k) }); }
  return out;
}

export function analyse(p) {
  const q = { ...DEFAULTS, ...p }, { fc, fm, Ac, m, R, C, vd } = q;
  const sim = simulate(q), spec = spectrum(sim, q), N = sim.Nper, from = sim.N - N;
  const amp = (j) => (spec.find((b) => b.j === j) || { amp: 0 }).amp;
  const Acar = amp(0), Ausb = amp(1), Alsb = amp(-1);
  let P = 0; for (let n = from; n < sim.N; n++) P += sim.s[n] * sim.s[n]; P /= N;
  // Peaks of the carrier land exactly on samples (SPC samples per cycle, cos = 1 at multiples of SPC).
  let vmax = 0, vmin = Infinity;
  // Half cycle peaks: the message trough falls on a negative carrier peak when fc/fm is odd.
  for (let n = from; n < sim.N; n += SPC / 2) { const a = Math.abs(sim.s[n]); vmax = Math.max(vmax, a); vmin = Math.min(vmin, a); }
  const mMeas = vmax + vmin > 0 ? (vmax - vmin) / (vmax + vmin) : 0;
  const thr = 1e-3 * Ac, inBand = spec.filter((b) => b.amp > thr && b.j !== 0);
  const bw = inBand.length ? Math.max(...inBand.map((b) => b.f)) - Math.min(...inBand.map((b) => b.f)) : 0;
  const Pc = (Acar * Acar) / 2, eta = P > 0 ? Math.max(0, (P - Pc) / P) : 0;
  // Detector output: audio fundamental, harmonics, DC and carrier ripple.
  const d1 = binAmp(sim.vo, from, N, 1), dDC = binAmp(sim.vo, from, N, 0);
  let hs = 0; for (let k = 2; k <= 5; k++) hs += binAmp(sim.vo, from, N, k) ** 2;
  const thd = d1 > 1e-9 ? Math.sqrt(hs) / d1 : 0;
  let ripple = 0;
  for (let c = from; c + SPC <= sim.N; c += SPC) { let lo = Infinity, hi = -Infinity; for (let n = c; n < c + SPC; n++) { lo = Math.min(lo, sim.vo[n]); hi = Math.max(hi, sim.vo[n]); } ripple = Math.max(ripple, hi - lo); }
  const RC = R * C, lim = rcMax(m, fm);
  const meas = { Acar, Ausb, Alsb, P, Pc, eta, vmax, vmin, mMeas, bw, d1, dDC, thd, ripple, RC, rcLim: lim };
  return { p: q, sim, spec, meas, rows: rows(q, meas) };
}

/** Which detector condition, if any, puts the recovered audio outside the simple m·Ac formula. */
export function detectorNote(p) {
  const { fc, fm, Ac, m, R, C, vd } = { ...DEFAULTS, ...p }, RC = R * C;
  if (m > 1) return 'over';
  if (m <= 0) return 'zero';
  if (fc < 20 * fm) return 'close';
  if (RC > 0.5 * rcMax(m, fm)) return 'diag';
  if (RC * fc < 10) return 'ripple';
  if (RSRC * C * fc > 0.05) return 'slow';
  if (Ac * (1 - m) < 3 * vd) return 'trough';
  return null;
}

function rows(p, r) {
  const { fm, Ac, m } = p, out = [];
  const row = (name, theory, sim, unit, tol, kind = 'rel') => {
    const err = kind === 'abs' ? Math.abs(sim - theory) : theory ? (Math.abs(sim - theory) / Math.abs(theory)) * 100 : Math.abs(sim - theory) <= 1e-9 * Math.max(1, Ac) ? 0 : 100;
    out.push({ name, theory, sim, unit, tol, err, kind, pass: err <= tol });
  };
  const over = m > 1;
  if (over) {
    out.push({ name: 'Carrier amplitude Ac', note: 'over', sim: r.Acar, unit: 'V' });
    out.push({ name: 'Each sideband m·Ac/2', note: 'over', sim: r.Ausb, unit: 'V' });
    out.push({ name: 'Index (Vmax − Vmin)/(Vmax + Vmin)', note: 'over', sim: r.mMeas * 100, unit: '%' });
    out.push({ name: 'Total power Pc(1 + m²/2), 1 Ω', note: 'over', sim: r.P, unit: 'W' });
    out.push({ name: 'Efficiency m²/(2 + m²)', note: 'over', sim: r.eta * 100, unit: '%' });
    out.push({ name: 'Bandwidth 2·fm', note: 'over', sim: r.bw, unit: 'Hz' });
  } else {
    row('Carrier amplitude Ac', Ac, r.Acar, 'V', 0.05);
    row('Upper sideband m·Ac/2', (m * Ac) / 2, r.Ausb, 'V', 0.05);
    row('Lower sideband m·Ac/2', (m * Ac) / 2, r.Alsb, 'V', 0.05);
    row('Index (Vmax − Vmin)/(Vmax + Vmin)', m * 100, r.mMeas * 100, '%', 0.05, 'abs');
    row('Total power Pc(1 + m²/2), 1 Ω', ((Ac * Ac) / 2) * (1 + (m * m) / 2), r.P, 'W', 0.05);
    row('Efficiency m²/(2 + m²)', ((m * m) / (2 + m * m)) * 100, r.eta * 100, '%', 0.05, 'abs');
    row('Bandwidth 2·fm', m > 0 ? 2 * fm : 0, r.bw, 'Hz', 0.01);
  }
  const note = detectorNote(p);
  if (note) out.push({ name: 'Detector audio amplitude m·Ac', note, sim: r.d1, unit: 'V' });
  else row('Detector audio amplitude m·Ac', m * Ac, r.d1, 'V', 10);
  return out;
}

/** Power against m from 0 to M_MAX, from the envelope: Pt/Pc and efficiency in %. */
export function powerCurve(n = 151) {
  const m = [], pt = [], eta = [];
  for (let i = 0; i < n; i++) { const x = (M_MAX * i) / (n - 1), st = envStats(x, 2000); m.push(x); pt.push(st.e2); eta.push((1 - (st.a0 * st.a0) / st.e2) * 100); }
  return { m, pt, eta };
}
