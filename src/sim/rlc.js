// Series RC and RLC circuit engine: time response (RK4) and frequency response (complex impedance).
// Shared by the browser simulator and the Node build tests.
// State: capacitor voltage vC and loop current i. Source: step, square (0 to V) or sine (amplitude V).

export const DEFAULTS = { circ: 'rlc', out: 'vC', src: 'step', V: 10, fsrc: 1000, R: 100, L: 10e-3, C: 1e-6, rest: false };
const TWO_PI = 2 * Math.PI;

export const isRC = (p) => p.circ === 'rc';
export const isRL = (p) => p.circ === 'rl';
export const firstOrder = (p) => isRC(p) || isRL(p);

/** Characteristic values. */
export function params(p) {
  if (p.circ === 'relay') { const tau = p.Lc / p.Rc; return { tau, fc: 1 / (TWO_PI * tau), slow: tau, type: 'Relay coil' }; }
  if (isRC(p)) { const tau = p.R * p.C; return { tau, fc: 1 / (TWO_PI * tau), slow: tau, type: 'First order' }; }
  if (isRL(p)) { const tau = p.L / p.R; return { tau, fc: 1 / (TWO_PI * tau), slow: tau, type: 'First order' }; }
  const w0 = 1 / Math.sqrt(p.L * p.C), zeta = (p.R / 2) * Math.sqrt(p.C / p.L), Q = (1 / p.R) * Math.sqrt(p.L / p.C);
  const alpha = p.R / (2 * p.L);
  let slow, type, fd = 0;
  if (zeta < 1 - 1e-9) { type = 'Underdamped'; slow = 1 / alpha; fd = (w0 * Math.sqrt(1 - zeta * zeta)) / TWO_PI; }
  else if (zeta > 1 + 1e-9) { type = 'Overdamped'; slow = 1 / (alpha - Math.sqrt(alpha * alpha - w0 * w0)); }
  else { type = 'Critically damped'; slow = 1 / alpha; }
  return { f0: w0 / TWO_PI, w0, zeta, Q, alpha, fd, slow, type, bw: p.R / (TWO_PI * p.L) };
}

const vsrc = (p, t) => {
  if (p.src === 'step') return t >= 0 ? p.V : 0;
  if (p.src === 'sine') return p.V * Math.sin(TWO_PI * p.fsrc * t);
  const ph = (t * p.fsrc) % 1; return ph < 0.5 - 1e-12 ? p.V : 0;
};

function deriv(p, t, vC, i) {
  const vs = vsrc(p, t);
  if (isRC(p)) { const ic = (vs - vC) / p.R; return [ic / p.C, 0, ic]; }
  if (isRL(p)) return [0, (vs - p.R * i) / p.L, i];
  return [i / p.C, (vs - p.R * i - vC) / p.L, i];
}

function outputs(p, t, vC, i) {
  const vs = vsrc(p, t);
  if (isRC(p)) { const ir = (vs - vC) / p.R; return { vs, vC, vR: ir * p.R, vL: 0, i: ir }; }
  if (isRL(p)) return { vs, vC: 0, vR: p.R * i, vL: vs - p.R * i, i };
  return { vs, vC, vR: p.R * i, vL: vs - p.R * i - vC, i };
}

// State space form x' = A x + B u with x = [vC, i]. The RC circuit uses only vC and the RL circuit only i.
function stateSpace(p) {
  if (isRC(p)) { const a = 1 / (p.R * p.C); return { A: [[-a, 0], [0, 0]], B: [a, 0] }; }
  if (isRL(p)) return { A: [[0, 0], [0, -p.R / p.L]], B: [0, 1 / p.L] };
  return { A: [[0, 1 / p.C], [-1 / p.L, -p.R / p.L]], B: [0, 1 / p.L] };
}

/** Matrix exponential by scaling and squaring with a Taylor series. Stable for any stiffness. */
function expm(M) {
  const n = M.length, norm = Math.max(...M.map((r) => r.reduce((a, x) => a + Math.abs(x), 0)));
  const sq = Math.max(0, Math.ceil(Math.log2(norm || 1)) + 1), sc = 2 ** -sq;
  const mul = (X, Y) => X.map((r, i) => Y[0].map((_, j) => r.reduce((a, _x, k) => a + X[i][k] * Y[k][j], 0)));
  const As = M.map((r) => r.map((x) => x * sc));
  let E = As.map((r, i) => r.map((_, j) => (i === j ? 1 : 0))), term = E;
  for (let k = 1; k <= 20; k++) { term = mul(term, As).map((r) => r.map((x) => x / k)); E = E.map((r, i) => r.map((x, j) => x + term[i][j])); }
  for (let k = 0; k < sq; k++) E = mul(E, E);
  return E;
}

/** Exact one step propagator for input u(τ) = u0 + u1 τ over a step h: x+ = F x + G0 u0 + G1 u1. */
function propagator(p, h) {
  const { A, B } = stateSpace(p);
  const M = [[A[0][0], A[0][1], B[0], 0], [A[1][0], A[1][1], B[1], 0], [0, 0, 0, 1], [0, 0, 0, 0]].map((r) => r.map((x) => x * h));
  const E = expm(M);
  return { F: [[E[0][0], E[0][1]], [E[1][0], E[1][1]]], G0: [E[0][2], E[1][2]], G1: [E[0][3] / h, E[1][3] / h] };
}

/**
 * Integrate from state s over [t0, t0 + T] with n steps. Square edges must fall on step boundaries.
 * Uses the exact discrete time solution of the linear circuit (matrix exponential), so it stays accurate and
 * stable for any R, L and C: step and square inputs are exact, a sine is followed with a straight line per step.
 */
function integrate(p, s, t0, T, n, rec) {
  let [vC, i] = s; const h = T / n, { F, G0, G1 } = propagator(p, h), sine = p.src === 'sine';
  if (rec) { const o = outputs(p, t0, vC, i); for (const k in o) rec[k].push(o[k]); rec.t.push(t0); }
  for (let k = 0; k < n; k++) {
    const t = t0 + k * h;
    // Square and step: the source is constant inside a step, read in the middle so an edge is never sampled on its jump.
    const u0 = sine ? vsrc(p, t) : vsrc(p, t + h / 2), u1 = sine ? (vsrc(p, t + h) - u0) / h : 0;
    const a = F[0][0] * vC + F[0][1] * i + G0[0] * u0 + G1[0] * u1 * h;
    const b = F[1][0] * vC + F[1][1] * i + G0[1] * u0 + G1[1] * u1 * h;
    vC = a; i = b;
    if (rec) { const o = outputs(p, t + h, vC, i); if (isRC(p)) o.i = o.vR / p.R; for (const kk in o) rec[kk].push(o[kk]); rec.t.push(t + h); }
  }
  return [vC, i];
}

const blank = () => ({ t: [], vs: [], vC: [], vR: [], vL: [], i: [] });
const N = 4000;

/** Time response. Step: from rest. Square or sine: exact periodic steady state (affine one period map), or from rest. */
export function timeResponse(p) {
  const c = params(p);
  if (p.src === 'step') {
    let W = 5 * c.slow;
    if (!firstOrder(p) && c.fd) W = Math.min(W, 12 / c.fd);
    const rec = blank(); integrate(p, [0, 0], 0, W, N, rec); return { rec, window: W };
  }
  const T = 1 / p.fsrc, n = 2000;
  if (p.rest) {
    const W = Math.min(Math.max(2 * T, 5 * c.slow), 40 * T), periods = Math.max(2, Math.round(W / T));
    const rec = blank(); integrate(p, [0, 0], 0, periods * T, Math.min(periods * n, 40000), rec); return { rec, window: periods * T };
  }
  const P = (s) => integrate(p, s, 0, T, n, null);
  const b = P([0, 0]), a1 = P([1, 0]), a2 = P([0, 1]);
  const A = [[a1[0] - b[0], a2[0] - b[0]], [a1[1] - b[1], a2[1] - b[1]]];
  const m = [[1 - A[0][0], -A[0][1]], [-A[1][0], 1 - A[1][1]]], det = m[0][0] * m[1][1] - m[0][1] * m[1][0];
  const x0 = isRC(p) ? [b[0] / m[0][0], 0] : isRL(p) ? [0, b[1] / m[1][1]] : [(b[0] * m[1][1] - m[0][1] * b[1]) / det, (m[0][0] * b[1] - m[1][0] * b[0]) / det];
  const rec = blank(); integrate(p, x0, 0, 2 * T, 2 * n, rec); return { rec, window: 2 * T };
}

/** Complex transfer function from source to the chosen output at frequency f. */
export function H(p, f, out = p.out) {
  const w = TWO_PI * f;
  if (isRL(p) && out === 'vC') out = 'vR';
  const zr = p.R, zi = (isRC(p) ? 0 : w * p.L) - (isRL(p) ? 0 : 1 / (w * p.C));
  const d = zr * zr + zi * zi, ir = zr / d, ii = -zi / d; // I = 1 / Z
  if (out === 'i') return [ir, ii];
  if (out === 'vR') return [ir * p.R, ii * p.R];
  if (out === 'vL') return [-ii * w * p.L, ir * w * p.L];
  return [ii / (w * p.C), -ir / (w * p.C)]; // vC = I / (jwC)
}
export const mag = (z) => Math.hypot(z[0], z[1]);
export const phase = (z) => (Math.atan2(z[1], z[0]) * 180) / Math.PI;

/** Bode data over 6 decades centred on fc or f0. */
export function sweep(p, n = 600, win = null) {
  // win = [fLo, fHi] keeps the axis fixed so the curve visibly moves when R, L or C change.
  const c = params(p), fc = firstOrder(p) ? c.fc : c.f0, f = [], db = [], ph = [];
  const lo = win ? win[0] : fc / 1e3, hi = win ? win[1] : fc * 1e3;
  for (let k = 0; k < n; k++) {
    const x = lo * (hi / lo) ** (k / (n - 1)), z = H(p, x);
    f.push(x); db.push(20 * Math.log10(Math.max(mag(z), 1e-12)) - (p.out === 'i' ? 20 * Math.log10(1 / p.R) : 0)); ph.push(phase(z));
  }
  return { f, db, ph, unitDb: p.out === 'i' ? 'dB re 1/R' : 'dB' };
}

const bisectLog = (g, lo, hi) => { for (let k = 0; k < 100; k++) { const m = Math.sqrt(lo * hi); g(m) > 0 ? (hi = m) : (lo = m); } return Math.sqrt(lo * hi); };

/** Numeric measurements from simulation and sweep, for the accuracy table. */
export function measure(p) {
  const c = params(p), r = timeResponse({ ...p, src: 'step' }).rec, t = r.t, v = isRL(p) ? r.vR : r.vC, V = p.V;
  const res = {};
  // Time to reach 63.2% of the final value (interpolated).
  const target = V * (1 - Math.exp(-1));
  for (let k = 1; k < t.length; k++) if (v[k] >= target) { res.t63 = t[k - 1] + ((target - v[k - 1]) / (v[k] - v[k - 1])) * (t[k] - t[k - 1]); break; }
  if (firstOrder(p)) {
    const lp = isRL(p) ? 'vR' : 'vC'; // low pass output
    res.fc = bisectLog((f) => mag(H(p, f, lp)) - Math.SQRT1_2 > 0 ? -1 : 1, c.fc / 1e3, c.fc * 1e3);
    res.phaseFc = phase(H(p, c.fc, lp));
    return res;
  }
  // Resonance: peak of |I| (golden section on log f), bandwidth from the two half power points.
  let a = Math.log(c.f0 / 100), b = Math.log(c.f0 * 100); const gr = (Math.sqrt(5) - 1) / 2;
  const I = (x) => mag(H(p, Math.exp(x), 'i'));
  for (let k = 0; k < 200; k++) { const x1 = b - gr * (b - a), x2 = a + gr * (b - a); I(x1) > I(x2) ? (b = x2) : (a = x1); }
  res.f0 = Math.exp((a + b) / 2);
  const Imax = I(Math.log(res.f0)), half = Imax * Math.SQRT1_2;
  const f1 = bisectLog((f) => (mag(H(p, f, 'i')) > half ? 1 : -1), res.f0 / 1e6, res.f0);
  const f2 = bisectLog((f) => (mag(H(p, f, 'i')) > half ? -1 : 1), res.f0, res.f0 * 1e6);
  res.bw = f2 - f1; res.Q = res.f0 / res.bw;
  if (c.fd) {
    // Ringing: peaks of vC refined by a parabola through three samples.
    const pk = [];
    for (let k = 1; k < v.length - 1 && pk.length < 3; k++) if (v[k] > v[k - 1] && v[k] >= v[k + 1]) {
      const d = (v[k - 1] - v[k + 1]) / (2 * (v[k - 1] - 2 * v[k] + v[k + 1])), h = t[1] - t[0];
      pk.push({ t: t[k] + d * h, v: v[k] - 0.25 * (v[k - 1] - v[k + 1]) * d });
    }
    if (pk.length >= 2) res.fd = 1 / (pk[1].t - pk[0].t);
    if (pk.length) res.os = ((pk[0].v - V) / V) * 100;
  }
  return res;
}

export function accuracy(p) {
  if (p.circ === 'relay') return relayAccuracy(p);
  const c = params(p), m = measure(p), rows = [];
  const row = (name, th, sim, unit, tol) => { const err = th ? (Math.abs(sim - th) / Math.abs(th)) * 100 : Math.abs(sim); return { name, theory: th, sim, unit, tol, err, pass: isFinite(sim) && err <= tol }; };
  const sineRow = () => {
    if (p.src !== 'sine' || p.rest) return;
    const r = timeResponse(p).rec, k = p.out === 'i' ? 'i' : isRL(p) && p.out === 'vC' ? 'vR' : p.out, y = r[k];
    rows.push(row(`Output amplitude at ${p.fsrc} Hz`, p.V * mag(H(p, p.fsrc)), Math.max(...y), p.out === 'i' ? 'A' : 'V', 0.05));
  };
  if (firstOrder(p)) {
    rows.push(row('Time constant τ (63.2%)', c.tau, m.t63, 's', 0.1));
    rows.push(row('Cutoff frequency fc', c.fc, m.fc, 'Hz', 0.01));
    // High pass output (V R of an RC, V L of an RL) leads by +45° at fc; low pass lags by 45°.
    const hp = (isRC(p) && p.out === 'vR') || (isRL(p) && p.out === 'vL');
    rows.push(row(hp ? 'Phase at fc (high pass output)' : 'Phase at fc', hp ? 45 : -45, hp ? phase(H(p, c.fc, p.out)) : m.phaseFc, '°', 0.01));
    if (hp) rows.push(row('High pass gain at fc', 20 * Math.log10(Math.SQRT1_2), 20 * Math.log10(mag(H(p, m.fc, p.out))), 'dB', 0.01));
    sineRow();
    return { rows, c, m };
  }
  rows.push(row('Resonant frequency f0', c.f0, m.f0, 'Hz', 0.01));
  rows.push(row('Bandwidth', c.bw, m.bw, 'Hz', 0.1));
  rows.push(row('Quality factor Q', c.Q, m.Q, '', 0.1));
  if (p.out === 'vR') {
    // Band pass output: unity gain at f0 and the same −3 dB bandwidth as the current.
    rows.push(row('Gain V R at f0', 0, 20 * Math.log10(mag(H(p, m.f0, 'vR'))), 'dB', 0.01));
    const g = (f) => mag(H(p, f, 'vR')) - Math.SQRT1_2;
    const f1 = bisectLog((f) => (g(f) > 0 ? 1 : -1), m.f0 / 1e6, m.f0), f2 = bisectLog((f) => (g(f) > 0 ? -1 : 1), m.f0, m.f0 * 1e6);
    rows.push(row('Centre frequency √(f1 × f2)', c.f0, Math.sqrt(f1 * f2), 'Hz', 0.01));
  }
  if (c.fd && m.fd) rows.push(row('Ringing frequency fd', c.fd, m.fd, 'Hz', 0.5));
  if (c.fd && m.os !== undefined && c.zeta < 0.9) rows.push(row('Overshoot', 100 * Math.exp((-Math.PI * c.zeta) / Math.sqrt(1 - c.zeta ** 2)), m.os, '%', 1));
  sineRow();
  return { rows, c, m };
}

// ---------------------------------------------------------------------------------------------------------------
// Relay coil mode: a coil (inductance Lc in series with resistance Rc) switched from a supply V by an ideal
// transistor switch. The switch closes at t = 0 and opens at Ton. At turn off the coil current keeps flowing through
// a clamp that holds the coil at a constant reverse voltage Vc:
//   diode         Vc = Vf             (flyback diode across the coil; the switch sees V + Vf)
//   dz            Vc = Vf + Vz        (diode in series with a Zener across the coil; the switch sees V + Vf + Vz)
//   none          Vc = Vbr − V        (no clamp: the switch avalanches at its breakdown voltage Vbr)
// On:  Lc di/dt = V − Rc i        i = If (1 − e^(−t/τ)),            τ = Lc / Rc, If = V / Rc
// Off: Lc di/dt = −(Rc i + Vc)    i = (I0 + Vc/Rc) e^(−t/τ) − Vc/Rc until i = 0, then i stays 0.
// The armature pulls in when i reaches Ip = (pull % × Vnom) / Rc and drops out when i falls below Ir = (rel % × Vnom) / Rc.
// Each step uses the exact exponential solution, so it is stable for any Rc and Lc; the zero current instant is
// located exactly inside its step.

export const RELAY_DEFAULTS = { V: 12, Vnom: 12, Rc: 275, Lc: 1.15, pull: 70, rel: 15, clamp: 'diode', Vf: 1, Vz: 15, Vbr: 40 };
// Slider ranges shared by the browser lab and the corner sweep in scripts/test-sims.mjs.
// Coil resistances and inductances include the Omron G5LE and G2R datasheet values.
export const RELAY_LISTS = {
  Vnom: [3, 5, 6, 9, 12, 24],
  Rc: [22.5, 47, 63, 68, 90, 200, 275, 360, 1100, 1440, 4170, 5760],
  Lc: [0.01, 0.02, 0.05, 0.1, 0.2, 0.28, 0.5, 1.15, 2.29, 4.27, 8.55],
};
export const RELAY_RANGES = { V: [1, 20], pull: [50, 90], rel: [5, 40], Vf: [0.3, 1.2], Vz: [5, 75], Vbr: [25, 400] };
export const CLAMPS = { diode: 'Flyback diode', dz: 'Diode + Zener', none: 'No clamp' };
export const isRelay = (p) => p.circ === 'relay';

const nice125 = (v) => { const e = 10 ** Math.floor(Math.log10(v)), m = v / e; return (m <= 1 + 1e-9 ? 1 : m <= 2 + 1e-9 ? 2 : m <= 5 + 1e-9 ? 5 : 10) * e; };

/** Coil clamp voltage Vc (reverse voltage across the coil while the current decays). */
export function relayClampV(p, clamp = p.clamp) {
  if (clamp === 'diode') return p.Vf;
  if (clamp === 'dz') return p.Vf + p.Vz;
  return Math.max(p.Vbr - p.V, 1e-3);
}

/** Closed form values for the relay coil (theory column). */
export function relayTheory(p, clamp = p.clamp) {
  const R = p.Rc, tau = p.Lc / R, If = p.V / R, Ip = (p.pull / 100) * p.Vnom / R, Ir = (p.rel / 100) * p.Vnom / R;
  const tpRaw = Ip < If ? -tau * Math.log(1 - Ip / If) : Infinity;
  // On time: a 1, 2, 5 step at least 5 τ, long enough for the pull-in, at most about 20 τ.
  const Ton = Math.min(nice125(Math.max(5 * tau, 1.3 * (Number.isFinite(tpRaw) ? tpRaw : 0))), nice125(20 * tau));
  const pulled = tpRaw < 0.95 * Ton;
  const I0 = If * (1 - Math.exp(-Ton / tau)), Vc = relayClampV(p, clamp), a = Vc / R;
  const t0 = tau * Math.log((I0 + a) / a); // time for the current to reach zero after turn off
  const trel = pulled ? tau * Math.log((I0 + a) / (Ir + a)) : NaN;
  const Eclamp = Vc * (tau * I0 - a * t0), Estored = 0.5 * p.Lc * I0 * I0;
  return { tau, If, Ip, Ir, Ton, window: 2 * Ton, tp: pulled ? tpRaw : NaN, pulled, I0, Vc, t0, trel, Vpk: p.V + Vc, Eclamp, Estored, Eres: Estored - Eclamp };
}

/** Time response: switch on at 0, off at Ton, window 2 Ton. Records switch voltage, coil voltage and coil current. */
export function relayResponse(p, n = 4000) {
  const th = relayTheory(p), R = p.Rc, tau = th.tau, Ton = th.Ton, h = th.window / n, e = Math.exp(-h / tau);
  const a = th.Vc / R, rec = { t: [], vsw: [], vcoil: [], i: [] };
  const push = (t, i, on) => { rec.t.push(t); rec.i.push(i); rec.vsw.push(on ? 0 : i > 0 ? p.V + th.Vc : p.V); rec.vcoil.push(on ? p.V : i > 0 ? -th.Vc : 0); };
  let i = 0; push(0, 0, true);
  for (let k = 1; k <= n / 2; k++) { i = i * e + th.If * (1 - e); push(k * h, i, true); }
  push(Ton, i, false); // the switch opens: same current, the clamp takes over (vertical edge on the scope)
  for (let k = n / 2 + 1; k <= n; k++) {
    const t = k * h;
    if (i > 0) {
      const nx = (i + a) * e - a;
      if (nx <= 0) { const tc = t - h + tau * Math.log((i + a) / a); push(tc, 0, false); i = 0; }
      else i = nx;
    }
    push(t, i, false);
  }
  return { rec, th };
}

const crossing = (t, y, level, from, rising) => {
  for (let k = Math.max(1, from); k < t.length; k++) {
    const a = y[k - 1], b = y[k];
    if (rising ? a < level && b >= level : a > level && b <= level) return t[k - 1] + ((level - a) / (b - a)) * (t[k] - t[k - 1]);
  }
  return NaN;
};

/** Values measured from the simulated waveform (simulated column). */
export function relayMeasure(p, r = relayResponse(p)) {
  const { rec, th } = r, t = rec.t, i = rec.i;
  const kOff = t.findIndex((x, k) => k > 0 && x >= th.Ton - 1e-15 && rec.vsw[k] !== 0);
  const m = { I0: i[kOff], Vpk: Math.max(...rec.vsw) };
  m.tp = th.pulled ? crossing(t, i, th.Ip, 1, true) : NaN;
  m.trel = th.pulled ? crossing(t, i, th.Ir, kOff + 1, false) - th.Ton : NaN;
  const kz = i.findIndex((x, k) => k > kOff && x <= 0);
  m.t0 = kz > 0 ? t[kz] - th.Ton : NaN;
  let q = 0; for (let k = kOff + 1; k < t.length; k++) q += 0.5 * (i[k] + i[k - 1]) * (t[k] - t[k - 1]);
  m.Eclamp = th.Vc * q;
  return m;
}

export function relayAccuracy(p) {
  const th = relayTheory(p), m = relayMeasure(p), rows = [];
  const row = (name, theory, sim, unit, tol) => { const err = theory ? (Math.abs(sim - theory) / Math.abs(theory)) * 100 : Math.abs(sim); return { name, theory, sim, unit, tol, err, pass: Number.isFinite(sim) && err <= tol }; };
  const cl = { diode: 'diode', dz: 'diode + Zener', none: 'no clamp' }[p.clamp];
  rows.push(row('Current at turn off', th.I0, m.I0, 'A', 0.01));
  if (th.pulled) {
    rows.push(row('Pull-in time', th.tp, m.tp, 's', 0.1));
    rows.push(row(`Release, ${cl}`, th.trel, m.trel, 's', 0.1));
  }
  rows.push(row('Decay to zero', th.t0, m.t0, 's', 0.1));
  rows.push(row('Peak switch V', th.Vpk, m.Vpk, 'V', 0.01));
  rows.push(row('Clamp energy', th.Eclamp, m.Eclamp, 'J', 0.5));
  return { rows, th, m };
}
