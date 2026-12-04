// Diode I-V lab engine: one diode (silicon, rectifier, Schottky, Zener, LED or photodiode) driven by a DC source
// through a series resistor. Plain JS, shared by the browser lab, the figure scripts and scripts/test-sims.mjs.
//
// Model (SPICE style, as in the SPICE diode model):
//   junction current  Ij(Vj) = Is (exp(Vj / nVt) - 1) - Iph + Vj / Rsh - Ibv (exp(-(Vj + BV) / Nbv Vt) - exp(-BV / Nbv Vt))
//   terminal voltage  Vd = Vj + I Rs
//   circuit           Vs = I R + Vd
// Is follows temperature as Is(T) = Is0 (T/T0)^(XTI/n) exp((T/T0 - 1) Eg / (n Vt)).
// Every solve uses bisection on a strictly increasing function, so it always converges, then the result is
// checked in accuracy() against the exact Lambert W solution of the same circuit.

export const K_Q = 8.617333262e-5; // Boltzmann constant over electron charge, V/K
export const T0 = 298.15; // 25 °C
const LN10 = Math.LN10;
const cexp = (x) => Math.exp(Math.min(700, x)); // never overflow to Infinity

// Device presets. Forward parameters for the silicon, rectifier and Schottky diodes are the widely used SPICE models
// of the 1N4148, 1N4007 and 1N5819. The Zener, LED and photodiode presets are fitted to datasheet typical values:
// vNom is the terminal voltage at iNom, tc the temperature coefficient of that voltage (V/°C).
export const DEVICES = {
  si: { name: 'Silicon signal diode', part: '1N4148', Is: 2.52e-9, n: 1.752, Rs: 0.568, Eg: 1.11, xti: 3, BV: 100, Ibv: 100e-6, Nbv: 1, iMax: 0.3, pMax: 0.5, vrMax: 100, vAxis: 1.0 },
  rect: { name: 'Rectifier diode', part: '1N4007', Is: 7.03e-9, n: 1.808, Rs: 0.0342, Eg: 1.11, xti: 3, BV: 1000, Ibv: 0.1e-6, Nbv: 1, iMax: 1, pMax: 3, vrMax: 1000, vAxis: 1.2 },
  schottky: { name: 'Schottky diode', part: '1N5819', Is: 31.7e-6, n: 1.373, Rs: 0.051, Eg: 0.69, xti: 2, BV: 40, Ibv: 1e-3, Nbv: 1, iMax: 1, pMax: 1.25, vrMax: 40, vAxis: 0.8 },
  zener: { name: 'Zener diode 5.1 V', part: '1N4733A', Is: 2.52e-9, n: 1.752, Rs: 1, Eg: 1.11, xti: 3, vz: 5.1, izt: 49e-3, zzt: 7, iMax: 0.178, pMax: 1, vrMax: Infinity, vAxis: 1.0 },
  led: { name: 'LED', part: '5 mm LED', iNom: 20e-3, iMax: 30e-3, pMax: 0.1, vrMax: 5, xti: 3, tc: -2e-3, vAxis: 3.6 },
  pd: { name: 'Photodiode', part: 'BPW34', n: 1, Rs: 10, Rsh: 5e9, vNom: 0.35, iNom: 47e-6, sens: 47e-6 / 1e-3, area: 7.5e-6, tc: -2.6e-3, xti: 3, iMax: 0.05, pMax: 0.215, vrMax: 60, vAxis: 0.6 },
};
// LED colours: typical forward voltage at 20 mA, ideality factor, series resistance and peak wavelength.
export const LEDS = {
  red: { name: 'Red', vNom: 2.0, n: 2.0, Rs: 5, nm: 625, color: '#F43F5E' },
  yellow: { name: 'Yellow', vNom: 2.1, n: 2.0, Rs: 5, nm: 590, color: '#FACC15' },
  green: { name: 'Green', vNom: 3.0, n: 2.6, Rs: 10, nm: 525, color: '#22C55E' },
  blue: { name: 'Blue', vNom: 3.1, n: 2.6, Rs: 10, nm: 470, color: '#3B82F6' },
  white: { name: 'White', vNom: 3.1, n: 2.6, Rs: 10, nm: 0, color: '#F8FAFC' },
};

export const DEFAULTS = { dev: 'si', led: 'red', vs: 5, R: 1000, T: 25, ee: 1e-3, ref: true, load: true };

// Junction model at temperature T (°C): every quantity the equations need.
export function model(p) {
  const d = DEVICES[p.dev] || DEVICES.si, T = (p.T ?? 25) + 273.15, vt = K_Q * T, vt0 = K_Q * T0;
  let { Is, n, Rs, Eg } = d;
  const xti = d.xti ?? 3;
  if (p.dev === 'led') { const c = LEDS[p.led] || LEDS.red; n = c.n; Rs = c.Rs; }
  if (p.dev === 'led' || p.dev === 'pd') {
    // Fit Is so the terminal voltage at iNom is vNom at 25 °C, and an effective Eg so dV/dT at iNom equals tc.
    const vNom = p.dev === 'led' ? (LEDS[p.led] || LEDS.red).vNom : d.vNom;
    // LED: vNom is the forward voltage at iNom. Photodiode: vNom is the open circuit voltage with photocurrent iNom.
    const vj = p.dev === 'pd' ? vNom : vNom - d.iNom * Rs;
    Is = d.iNom / Math.expm1(vj / (n * vt0));
    Eg = vj - xti * vt0 - d.tc * T0;
  }
  const IsT = Is * Math.pow(T / T0, xti / n) * Math.exp((T / T0 - 1) * Eg / (n * vt));
  let BV = d.BV ?? Infinity, Ibv = d.Ibv ?? 0, Nbv = d.Nbv ?? 1;
  if (p.dev === 'zener') { Nbv = (d.zzt - d.Rs) * d.izt / vt0; BV = d.vz - d.izt * d.Rs; Ibv = d.izt; }
  const iph = p.dev === 'pd' ? Math.max(0, p.ee ?? 0) * d.sens : 0;
  return { dev: p.dev, Is: IsT, Is25: Is, n, a: n * vt, vt, Rs, Rsh: d.Rsh ?? Infinity, BV, Ibv, Nbv, nb: Nbv * vt, Eg, iph, T, d };
}

// Junction current and its derivative at junction voltage vj.
export function ij(m, vj) {
  let i = m.Is * Math.expm1(Math.min(700, vj / m.a)) - m.iph;
  if (Number.isFinite(m.Rsh)) i += vj / m.Rsh;
  if (Number.isFinite(m.BV)) i -= m.Ibv * (cexp(-(vj + m.BV) / m.nb) - Math.exp(-m.BV / m.nb));
  return i;
}
export function gj(m, vj) {
  let g = (m.Is / m.a) * cexp(vj / m.a);
  if (Number.isFinite(m.Rsh)) g += 1 / m.Rsh;
  if (Number.isFinite(m.BV)) g += (m.Ibv / m.nb) * cexp(-(vj + m.BV) / m.nb);
  return g;
}
// Parts of the junction current, to tell which region the diode is in.
export function parts(m, vj) {
  return {
    fwd: m.Is * Math.expm1(Math.min(700, vj / m.a)),
    sh: Number.isFinite(m.Rsh) ? vj / m.Rsh : 0,
    bd: Number.isFinite(m.BV) ? -m.Ibv * (cexp(-(vj + m.BV) / m.nb) - Math.exp(-m.BV / m.nb)) : 0,
  };
}

// Bisection on an increasing function f: finds x with f(x) = 0.
function bisect(f) {
  let lo = -1, hi = 1;
  for (let k = 0; f(lo) > 0 && k < 60; k++) lo *= 2;
  for (let k = 0; f(hi) < 0 && k < 60; k++) hi *= 2;
  for (let k = 0; k < 400; k++) {
    const mid = 0.5 * (lo + hi);
    if (mid <= lo || mid >= hi) break;
    if (f(mid) > 0) hi = mid; else lo = mid;
  }
  return 0.5 * (lo + hi);
}

// Operating point of source vs, series resistor R and the diode: junction voltage, current and terminal voltage.
export function solve(m, vs, R) {
  const rt = R + m.Rs;
  const vj = bisect((v) => v + rt * ij(m, v) - vs);
  const i = ij(m, vj);
  return { vj, i, vd: vj + i * m.Rs };
}
// Terminal current at terminal voltage v (the I-V curve itself).
export const iAt = (m, v) => solve(m, v, 0).i;
// Terminal voltage at current i.
export function vAt(m, i) { const vj = bisect((v) => ij(m, v) - i); return vj + i * m.Rs; }

// W(e^a): principal Lambert W of exp(a), safe for very large a.
export function wexp(a) {
  if (a < -18) { const x = Math.exp(a); return x * (1 - x); } // series W(x) = x − x² + 1.5x³, exact to double precision here
  let w;
  if (a < 1) { const x = Math.exp(a); w = x < 0.5 ? x * (1 - x) : Math.log1p(x) * 0.8; }
  else w = a - Math.log(a);
  for (let k = 0; k < 60; k++) { // Halley on f(w) = w + ln w - a
    const f = w + Math.log(w) - a, f1 = 1 + 1 / w, f2 = -1 / (w * w);
    const dw = f / (f1 - (f * f2) / (2 * f1));
    let wn = w - dw;
    if (wn <= 0) wn = w / 10;
    if (Math.abs(wn - w) <= 1e-15 * w) { w = wn; break; }
    w = wn;
  }
  return w;
}

// Exact closed form (Lambert W) operating point, for the region the diode is in. Returns null when neither form applies.
export function lambert(m, vs, R, region) {
  const rt = R + m.Rs;
  if (!(rt > 0)) return null;
  if (region === 'fwd') { // Shockley term plus shunt, breakdown neglected (Jain and Kapoor form)
    const gs = Number.isFinite(m.Rsh) ? 1 / m.Rsh : 0, beta = 1 + gs * rt, C = (-m.Is - m.iph + gs * vs) / beta;
    const a = Math.log((m.Is * rt) / (beta * m.a)) + (vs - C * rt) / m.a;
    const i = C + (m.a / rt) * wexp(a);
    return { i, vd: vs - i * R };
  }
  if (region === 'bd') { // breakdown term plus the constant reverse saturation current, forward exponential neglected
    const K = m.Is - m.Ibv * Math.exp(-m.BV / m.nb), A = -vs - m.BV - K * rt;
    const u = A - m.nb * wexp(Math.log((rt * m.Ibv) / m.nb) + A / m.nb);
    const mag = (-vs - m.BV - u) / rt;
    return { i: -mag, vd: vs + mag * R };
  }
  return null;
}

// Region of the operating point and whether a closed form is exact there (neglected terms under 1e-7 of the current).
export function region(m, vj) {
  const q = parts(m, vj), tot = Math.abs(ij(m, vj)) + m.Is * 1e-6;
  if (Math.abs(q.bd) <= 1e-7 * tot) return 'fwd';
  if (vj < -20 * m.a && Math.abs(q.sh) <= 1e-7 * tot && Math.abs(m.Is * Math.exp(vj / m.a)) <= 1e-7 * tot) return 'bd';
  return null;
}

// Small signal resistance at current i: analytic, and numerically from the solved curve.
export const rdTheory = (m, vj) => m.Rs + 1 / gj(m, vj);
// Numerically: re-solve the curve a little either side of the terminal voltage vd. Returns NaN when the change in
// current is too small for double precision to resolve (deep reverse bias, where rd runs to teraohms and more).
export function rdNumeric(m, vd, i) {
  const dv = 1e-4 * Math.max(m.a, Math.abs(vd)), dI = iAt(m, vd + dv) - iAt(m, vd - dv);
  return Math.abs(dI) >= 1e-9 * (Math.abs(i) + m.Is + m.iph) ? (2 * dv) / dI : NaN;
}

// Everything the lab shows for one setting.
export function operate(p) {
  const m = model(p), d = m.d, q = solve(m, p.vs, p.R);
  const pd = q.vd * q.i, pr = q.i * q.i * p.R;
  const out = { m, ...q, pd, pr, vr: q.i * p.R, rd: rdTheory(m, q.vj), warn: [] };
  if (Math.abs(q.i) > d.iMax) out.warn.push('current');
  if (Math.abs(pd) > d.pMax) out.warn.push('power');
  if (q.vd < -d.vrMax) out.warn.push('reverse');
  if (p.dev === 'led') {
    out.bright = Math.max(0, q.i) / d.iNom; // light output is close to proportional to current
    const vf = vAt(m, d.iNom);
    out.vf20 = vf; out.rFor20 = p.vs > vf ? (p.vs - vf) / d.iNom : NaN;
  }
  if (p.dev === 'pd') {
    out.isc = -iAt(m, 0); out.voc = vAt(m, 0); out.resp = d.sens / (d.area * 1e4); // A/W: sens is per W/cm², area converted to cm²
    out.dark = -iAt({ ...m, iph: 0 }, Math.min(p.vs, 0));
  }
  if (p.dev === 'zener') out.vz = q.vd;
  return out;
}

const step125 = (x) => { const e = Math.pow(10, Math.floor(Math.log10(x))), f = x / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * e; };
export { step125 };

// Plot ranges and curve data for the three views.
export function axes(p, q) {
  const m = q.m, d = m.d, vF = p.dev === 'led' ? (['green', 'blue', 'white'].includes(p.led) ? 3.6 : 2.4) : d.vAxis;
  const iF = step125(Math.max(1.25 * Math.max(q.i, 0), p.dev === 'pd' ? 1e-4 : 1e-3, 0.25 * Math.max(0, p.vs) / p.R));
  let iRmax = Math.max(1.25 * Math.max(-q.i, 0), 1.25 * m.iph, -iAt(m, -15) * 1.25);
  if (Number.isFinite(m.BV) && m.BV < 16) iRmax = Math.max(1.25 * Math.max(-q.i, 0), 1e-2);
  return { vF, vR: 16, iF, iR: step125(Math.max(iRmax, 1e-12)) };
}

export function ivCurve(m, v0, v1, N = 400) {
  const v = [], i = [];
  for (let k = 0; k <= N; k++) { const x = v0 + ((v1 - v0) * k) / N; v.push(x); i.push(iAt(m, x)); }
  return { v, i };
}

export function transfer(p, N = 300) {
  const m = model(p), vs = [], vd = [], id = [];
  for (let k = 0; k <= N; k++) { const x = -15 + (30 * k) / N, q = solve(m, x, p.R); vs.push(x); vd.push(q.vd); id.push(q.i); }
  return { vs, vd, id };
}

// Theory vs simulated: each row compares an exact textbook relation with the simulated result.
export function accuracy(p) {
  const q = operate(p), m = q.m, rows = [];
  const row = (name, theory, sim, unit, tol, floor, note) => {
    const err = note ? 0 : (Math.abs(sim - theory) / Math.max(Math.abs(theory), floor)) * 100;
    rows.push({ name, theory, sim, unit, tol, err, pass: note ? true : err <= tol, note });
  };
  const reg = region(m, q.vj), L = reg ? lambert(m, p.vs, p.R, reg) : null;
  const iFloor = 1e-3 * (m.Is + m.iph) + 1e-15;
  if (L) {
    row(`Current I, Lambert W (${reg === 'bd' ? 'breakdown' : 'Shockley'})`, L.i, q.i, 'A', 0.01, iFloor);
    row('Diode voltage Vd = Vs − I R', L.vd, q.vd, 'V', 0.01, 1e-6);
  } else {
    row('Current I, Lambert W', NaN, q.i, 'A', 0.01, iFloor, 'knee');
  }
  row('KVL: Vs = I R + Vd', p.vs, q.i * p.R + q.vd, 'V', 0.001, 1e-6);
  const rdn = rdNumeric(m, q.vd, q.i);
  row('Small signal rd = dVd / dI', rdTheory(m, q.vj), rdn, 'Ω', 0.5, 1e-9, Number.isFinite(rdn) ? undefined : 'rd');
  const ii = q.i; // the decade test needs a forward current well above Is and no breakdown
  if (p.dev !== 'pd' && ii > 1e4 * m.Is && region(m, q.vj) === 'fwd') {
    row('ΔVd per decade = 2.303 nVt + 9 I Rs', m.a * LN10 + 9 * ii * m.Rs, vAt(m, 10 * ii) - vAt(m, ii), 'V', 0.5, 1e-6);
  } else if (p.dev !== 'pd') row('ΔVd per decade = 2.303 nVt + 9 I Rs', NaN, NaN, 'V', 0.5, 1e-6, 'fwd');
  if (p.dev === 'pd') {
    row('Short circuit Isc ≈ Iph (exact, Lambert W)', -lambert(m, 0, 0, 'fwd').i, q.isc, 'A', 0.01, 1e-12);
    const vocT = m.a * Math.log1p(m.iph / m.Is);
    row('Open circuit Voc = nVt ln(Iph / Is + 1)', vocT, q.voc, 'V', 0.2, 1e-4);
  }
  return { rows, q };
}

// Helper for figures and tests: forward voltage of a preset at a current and temperature.
export const vf = (p, i) => vAt(model(p), i);
