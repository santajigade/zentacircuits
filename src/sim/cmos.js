// CMOS inverter lab (/vlsi/cmos-inverter/): DC transfer curve, supply (through) current and PMOS sizing sweep of a
// long channel CMOS inverter with the square law MOSFET model and no channel length modulation (lambda = 0).
// The simulated curve comes from solving IDn = IDp at every input voltage by bisection (cmosInverter in logic.js).
// The theory column solves the region equations of the textbook analysis directly: both transistors saturated at VM,
// NMOS saturated and PMOS linear at VIL, NMOS linear and PMOS saturated at VIH, each with slope dVout/dVin = −1.
// Plain JS, no DOM, shared with the page component, the figure scripts and scripts/test-sims.mjs.
import { cmosInverter } from './logic.js';

// Slider lists. VDD steps keep VDD above VTn + |VTp| so the curve is always defined.
export const VDDS = [1.8, 2.5, 3.3, 5, 10, 15];
export const VTS = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8];
export const WRATIOS = [0.5, 1, 1.5, 2, 3, 4, 6, 8];
export const MU_RATIO = 2; // µn ≈ 2 µp (MIT 6.012 lecture 14), so kp/kn = (Wp/Wn) / 2 for equal L
export const KN = 100e-6; // kn = µn Cox Wn/Ln for the NMOS, A/V²
export const DEFAULTS = { vdd: 5, vtn: 0.7, vtp: 0.7, wr: 2, x: 0.4 };

// Parameters from slider values. vtp is entered as a magnitude.
export function params({ vdd = 5, vtn = 0.7, vtp = 0.7, wr = 2 } = {}) {
  const kn = KN, kp = KN * wr / MU_RATIO;
  return { vdd, vtn, vtp: -Math.abs(vtp), kn, kp };
}

export const idn = (p, vgs, vds) => { const ov = vgs - p.vtn; if (ov <= 0) return 0; return vds < ov ? p.kn * (ov * vds - vds * vds / 2) : (p.kn / 2) * ov * ov; };
export const idp = (p, vsg, vsd) => { const ov = vsg + p.vtp; if (ov <= 0) return 0; return vsd < ov ? p.kp * (ov * vsd - vsd * vsd / 2) : (p.kp / 2) * ov * ov; };

// Output voltage for one input voltage (bisection on IDn = IDp, 80 halvings).
export function vout(p, vin) {
  let lo = 0, hi = p.vdd;
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (idn(p, vin, m) - idp(p, p.vdd - vin, p.vdd - m) > 0) hi = m; else lo = m; }
  return (lo + hi) / 2;
}

export function region(p, vin, vo) {
  const ovn = vin - p.vtn, ovp = p.vdd - vin + p.vtp;
  const n = ovn <= 0 ? 'cut off' : vo < ovn ? 'linear' : 'saturation';
  const q = ovp <= 0 ? 'cut off' : p.vdd - vo < ovp ? 'linear' : 'saturation';
  return { n, p: q };
}

// The simulated curve, sampled at N points, with VM, VIL and VIH read off the samples (slope by finite differences).
export function simulate(s, N = 2001) {
  const p = params(s);
  const vin = Float64Array.from({ length: N }, (_, i) => (i / (N - 1)) * p.vdd);
  const vo = vin.map((x) => vout(p, x));
  const id = vin.map((x, i) => idn(p, x, vo[i]));
  // VM: where the sampled curve crosses Vout = Vin (linear interpolation).
  let vm = NaN;
  for (let i = 1; i < N; i++) { const a = vo[i - 1] - vin[i - 1], b = vo[i] - vin[i]; if (a >= 0 && b < 0) { vm = vin[i - 1] + (vin[i] - vin[i - 1]) * a / (a - b); break; } }
  // Unity gain points: slope between neighbouring samples, interpolated to −1 on each side of VM.
  const sl = [], xm = [];
  for (let i = 1; i < N; i++) { sl.push((vo[i] - vo[i - 1]) / (vin[i] - vin[i - 1])); xm.push((vin[i] + vin[i - 1]) / 2); }
  let vil = NaN, vih = NaN;
  for (let i = 1; i < sl.length; i++) {
    if (Number.isNaN(vil) && sl[i - 1] > -1 && sl[i] <= -1) vil = xm[i - 1] + (xm[i] - xm[i - 1]) * (-1 - sl[i - 1]) / (sl[i] - sl[i - 1]);
    if (sl[i - 1] <= -1 && sl[i] > -1) vih = xm[i - 1] + (xm[i] - xm[i - 1]) * (-1 - sl[i - 1]) / (sl[i] - sl[i - 1]);
  }
  let ipk = 0, ipkAt = 0; id.forEach((v, i) => { if (v > ipk) { ipk = v; ipkAt = vin[i]; } });
  const voh = vo[0], vol = vo[N - 1];
  let gmax = 0; sl.forEach((g) => { if (-g > gmax) gmax = -g; });
  return { p, vin, vo, id, vm, vil, vih, voh, vol, nml: vil - vol, nmh: voh - vih, ipk, ipkAt, gmax };
}

const bisect = (f, a, b) => {
  let fa = f(a);
  for (let i = 0; i < 200; i++) { const m = (a + b) / 2, fm = f(m); if ((fm > 0) === (fa > 0)) { a = m; fa = fm; } else b = m; }
  return (a + b) / 2;
};

// Textbook square law results, solved from the region equations (not from the sampled curve).
export function theory(s) {
  const p = params(s), vt = Math.abs(p.vtp), r = Math.sqrt(p.kp / p.kn), kr = p.kn / p.kp;
  const vm = (p.vtn + r * (p.vdd + p.vtp)) / (1 + r);
  const ipk = (p.kn / 2) * (vm - p.vtn) ** 2;
  // VIL: NMOS saturated, PMOS linear, slope −1. With a = VSG − |VTp| and b = VSD, the slope condition gives
  // kn (Vin − VTn) = kp (a − 2b), so b = (a − kR (Vin − VTn)) / 2. Solve the current equation for Vin.
  const fil = (x) => { const a = p.vdd - x - vt, b = (a - kr * (x - p.vtn)) / 2; return (p.kn / 2) * (x - p.vtn) ** 2 - p.kp * (a * b - b * b / 2); };
  const vil = bisect(fil, p.vtn + 1e-9, vm);
  // VIH: NMOS linear, PMOS saturated, slope −1: kn (2 Vout − (Vin − VTn)) = −kp a, so Vout = ((Vin − VTn) − a kp/kn) / 2.
  const fih = (x) => { const a = p.vdd - x - vt, y = ((x - p.vtn) - a / kr) / 2; return p.kn * ((x - p.vtn) * y - y * y / 2) - (p.kp / 2) * a * a; };
  const vih = bisect(fih, vm, p.vdd - vt - 1e-9);
  return { vm, ipk, vil, vih, voh: p.vdd, vol: 0, nml: vil, nmh: p.vdd - vih, r };
}

// Theory vs simulated rows for the page table.
export function accuracy(s, sim = simulate(s)) {
  const t = theory(s), rows = [];
  const add = (name, th, sm, unit, tol) => { const err = Math.abs(sm - th) / Math.max(Math.abs(th), 1e-12) * 100; rows.push({ name, theory: th, sim: sm, unit, err, tol, pass: Number.isFinite(err) && err <= tol }); };
  add('Switching threshold VM', t.vm, sim.vm, 'V', 0.1);
  add('Peak through current at VM', t.ipk, sim.ipk, 'A', 0.5);
  add('VIL (slope −1, input low)', t.vil, sim.vil, 'V', 0.5);
  add('VIH (slope −1, input high)', t.vih, sim.vih, 'V', 0.5);
  add('Noise margin NML = VIL − VOL', t.nml, sim.nml, 'V', 0.5);
  add('Noise margin NMH = VOH − VIH', t.nmh, sim.nmh, 'V', 0.5);
  return { rows, t };
}

// VM against Wp/Wn for the sizing tab (theory formula, every value on a log grid from 0.25 to 16).
export function sizing(s, n = 121) {
  const ws = Float64Array.from({ length: n }, (_, i) => 0.25 * 64 ** (i / (n - 1)));
  const vm = ws.map((w) => theory({ ...s, wr: w }).vm);
  return { ws, vm };
}

// Wp/Wn that puts VM at VDD / 2 (needs VTn = |VTp|; otherwise solved numerically).
export function symmetricRatio(s) {
  const f = (lw) => theory({ ...s, wr: Math.exp(lw) }).vm - s.vdd / 2;
  return Math.exp(bisect(f, Math.log(0.01), Math.log(100)));
}

// Operating point at the input slider position x (0 to 1 of VDD).
export function point(s, x) {
  const p = params(s), vin = x * p.vdd, vo = vout(p, vin), h = Math.max(p.vdd * 1e-6, 1e-7);
  const lo = Math.max(0, vin - h), hi = Math.min(p.vdd, vin + h);
  const gain = (vout(p, hi) - vout(p, lo)) / (hi - lo);
  return { vin, vout: vo, id: idn(p, vin, vo), gain, ...region(p, vin, vo) };
}

// Kept for the older figure and test code that calls the shared engine directly.
export { cmosInverter };
