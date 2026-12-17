// Temperature sensor lab engine: an NTC thermistor in a voltage divider, a platinum RTD (Pt100 or Pt1000) driven by a
// constant current with 2 wire or 4 wire connection, and an LM35 style analog output sensor (10 mV/°C), each read by an
// ideal n bit ADC. Shared by the browser lab (src/components/sims/TempSensorSim.astro) and scripts/test-sims.mjs.
//
// Models
//   NTC (Beta model):  R(T) = R25 · exp(B · (1/T − 1/T25)), T in kelvin, T25 = 298.15 K.
//   Divider:           Vout = Vs · R / (R + Rfix), thermistor on the low side (Vout falls as T rises).
//   RTD:               Callendar-Van Dusen to IEC 60751 (A, B, C from src/sim/rtd-pt100-table.js).
//                      V = I · (R + 2 Rlead) for 2 wire, V = I · R for 4 wire (sense leads carry no current).
//   LM35 style:        Vout = 10 mV/°C × T, and 0 V below 0 °C in the single supply circuit.
//   Self heating:      the sensor settles at Ts = T + P(Ts) / δ, with δ the dissipation constant in W/K.
//                      Solved by bisection, which always converges because P is bounded.
//   ADC:               code = floor(V / Vref × 2^n), held in 0 … 2^n − 1. The reading uses the centre of the code.
import { A, B as CB, resistance as cvd, slope as cvdSlope, temperature as cvdInv } from './rtd-pt100-table.js';

export const K0 = 273.15, T25 = 298.15, LM_K = 0.01;
export const TMIN = -50, TMAX = 150;
export const VSS = [1.8, 2.5, 3.3, 5];
export const R25S = [1000, 2200, 4700, 10000, 22000, 47000, 100000];
export const RFS = [1000, 2200, 4700, 10000, 22000, 47000, 100000, 220000];
export const IEXS = [0.0001, 0.0002, 0.0005, 0.001, 0.002, 0.005];
export const RLEADS = [0, 0.1, 0.2, 0.5, 1, 2, 5, 10];
export const BITS = [8, 10, 12, 14, 16];
export const VREFS = [1.1, 2.048, 2.5, 3.3, 4.096, 5];
export const DELTAS = [0.0005, 0.001, 0.0015, 0.002, 0.003, 0.005, 0.0075, 0.01];
export const BMIN = 3000, BMAX = 4600;
export const DEFAULTS = { mode: 'ntc', T: 25, Vs: 3.3, R25: 10000, Bv: 3977, Rf: 10000, r0: 100, wire: 2, I: 0.001, Rl: 0.5, bits: 10, Vref: 3.3, sh: false, d: 0.0015 };

/** NTC resistance at t °C (Beta model). */
export const ntcR = (t, R25, Bv) => R25 * Math.exp(Bv * (1 / (t + K0) - 1 / T25));
/** NTC temperature in °C from resistance (inverse Beta model). */
export const ntcT = (R, R25, Bv) => 1 / (1 / T25 + Math.log(R / R25) / Bv) - K0;

/** Sensor resistance (or null for the LM35) at sensor temperature ts. */
export function sensorR(p, ts) {
  if (p.mode === 'ntc') return ntcR(ts, p.R25, p.Bv);
  if (p.mode === 'rtd') return cvd(ts, p.r0);
  return null;
}
/** Output voltage seen by the ADC when the sensor itself is at ts. */
export function vout(p, ts) {
  if (p.mode === 'ntc') { const R = ntcR(ts, p.R25, p.Bv); return (p.Vs * R) / (R + p.Rf); }
  if (p.mode === 'rtd') return p.I * (cvd(ts, p.r0) + (p.wire === 2 ? 2 * p.Rl : 0));
  return Math.max(0, LM_K * ts);
}
/** Power dissipated in the sensing element at ts (W). The LM35 is not modelled for self heating. */
export function power(p, ts) {
  if (p.mode === 'ntc') { const R = ntcR(ts, p.R25, p.Bv), i = p.Vs / (R + p.Rf); return i * i * R; }
  if (p.mode === 'rtd') return p.I * p.I * cvd(ts, p.r0);
  return 0;
}
/** Sensor temperature for ambient t: Ts = t + P(Ts)/δ, solved by bisection. */
export function sensorT(p, t) {
  if (!p.sh || p.mode === 'lm35') return t;
  const f = (ts) => ts - t - power(p, ts) / p.d;
  let lo = t, hi = t + 1;
  for (let k = 0; k < 60 && f(hi) < 0; k++) hi = t + (hi - t) * 2;
  for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; if (hi - lo < 1e-12) break; }
  return (lo + hi) / 2;
}
/** Analytic slope dVout/dT in V/°C at sensor temperature ts (no self heating). */
export function sens(p, ts) {
  if (p.mode === 'ntc') {
    const R = ntcR(ts, p.R25, p.Bv), dR = (-p.Bv * R) / (ts + K0) ** 2;
    return (p.Vs * p.Rf * dR) / (R + p.Rf) ** 2;
  }
  if (p.mode === 'rtd') return p.I * cvdSlope(ts, p.r0);
  return ts > 0 ? LM_K : 0;
}
/** Ideal ADC: code and the voltage at the centre of that code. */
export function adc(v, bits, Vref) {
  const N = 2 ** bits, code = Math.max(0, Math.min(N - 1, Math.floor((v / Vref) * N)));
  return { code, vq: ((code + 0.5) * Vref) / N, sat: v >= Vref, lsb: Vref / N };
}
/** Temperature the instrument reports from a measured voltage, using the ideal model (no lead or heating correction). */
export function readT(p, v) {
  if (p.mode === 'ntc') { if (v <= 0 || v >= p.Vs) return NaN; return ntcT((p.Rf * v) / (p.Vs - v), p.R25, p.Bv); }
  if (p.mode === 'rtd') return cvdInv(v / p.I, p.r0);
  return v / LM_K;
}

/** Everything the lab shows for one setting. */
export function analyse(p0, n = 401) {
  const p = { ...DEFAULTS, ...p0 };
  const ts = sensorT(p, p.T), v = vout(p, ts), a = adc(v, p.bits, p.Vref);
  const tRaw = readT(p, v), tAdc = readT(p, a.vq), s = sens(p, ts);
  const sw = { t: [], v: [], v0: [], s: [], res: [], err: [] };
  for (let i = 0; i < n; i++) {
    const t = TMIN + ((TMAX - TMIN) * i) / (n - 1), tsi = sensorT(p, t), vi = vout(p, tsi), ai = adc(vi, p.bits, p.Vref), si = sens(p, t);
    const r = readT(p, ai.vq);
    sw.t.push(t); sw.v.push(vi); sw.v0.push(vout(p, t)); sw.s.push(si);
    sw.res.push(Math.abs(si) > 0 ? ai.lsb / Math.abs(si) : Infinity);
    sw.err.push(Number.isFinite(r) && !ai.sat && !(p.mode === 'lm35' && t < 0) ? r - t : NaN);
  }
  const rows = [];
  const row = (name, theory, sim, unit, tol, kind = 'rel') => {
    const err = kind === 'abs' ? Math.abs(sim - theory) : Math.abs(theory) < 1e-15 ? Math.abs(sim) * 100 : (Math.abs(sim - theory) / Math.abs(theory)) * 100;
    rows.push({ name, theory, sim, unit, err, kind, pass: err <= tol });
  };
  const note = (name, sim, unit, why) => rows.push({ name, sim, unit, note: why });
  // 1. Element value or output against the textbook formula, recovered from the circuit solution.
  if (p.mode === 'ntc') {
    const Rsim = (p.Rf * v) / (p.Vs - v);
    row('Thermistor R at the sensor (Beta formula)', ntcR(ts, p.R25, p.Bv), Rsim, 'Ω', 0.01);
  } else if (p.mode === 'rtd') {
    const Rsim = v / p.I - (p.wire === 2 ? 2 * p.Rl : 0);
    row('RTD R at the sensor (Callendar-Van Dusen)', cvd(ts, p.r0), Rsim, 'Ω', 0.01);
  } else if (p.T >= 0) row('Output Vout = 10 mV/°C × T', LM_K * p.T, v, 'V', 0.01);
  else note('Output Vout = 10 mV/°C × T', v, 'V', 'neg');
  // 2. Slope: analytic derivative against a central difference of the circuit model.
  const h = 0.01, sNum = (vout(p, ts + h) - vout(p, ts - h)) / (2 * h);
  if (p.mode === 'lm35' && p.T < 0.5) note('Sensitivity dV/dT', sNum, 'V/°C', 'neg');
  else row('Sensitivity dV/dT', s, sNum, 'V/°C', 0.1);
  // 3. Self heating rise against P/δ, or the lead error of a 2 wire RTD.
  if (p.sh && p.mode !== 'lm35') row('Self heating rise P/δ', power(p, ts) / p.d, ts - p.T, '°C', 0.01);
  if (p.mode === 'rtd') { const d1 = (2 * p.Rl) / cvdSlope(ts, p.r0); row('Lead error 2·Rlead / slope', p.wire === 2 ? (2 * p.Rl) / cvdSlope(ts + d1 / 2, p.r0) : 0, tRaw - ts, '°C', 0.01, 'abs'); }
  // 4. ADC quantisation: the reading stays within half a step of the unquantised reading (plus curvature margin).
  const qT = Math.max(Math.abs(readT(p, v + a.lsb / 2) - tRaw), Math.abs(readT(p, v - a.lsb / 2) - tRaw));
  if (a.sat) note('Quantisation error ≤ ½ LSB', v, 'V', 'sat');
  else if ((p.mode === 'lm35' && p.T < 0) || !Number.isFinite(qT)) note('Quantisation error ≤ ½ LSB', v, 'V', p.mode === 'lm35' ? 'neg' : 'edge');
  else rows.push({ name: 'Quantisation error ≤ ½ LSB', theory: qT, sim: Math.abs(tAdc - tRaw), unit: '°C', err: 0, kind: 'bound', pass: Math.abs(tAdc - tRaw) <= qT * (1 + 1e-9) + 1e-12 });
  return { p, ts, v, a, tRaw, tAdc, s, sw, rows, P: power(p, ts) };
}

export const NOTES = {
  neg: ['0 V in the single supply circuit', 'below 0 °C the output cannot go negative'],
  sat: ['input at or above Vref', 'the ADC is at full scale'],
  edge: ['half a step reaches the supply rail', 'no temperature fits that voltage'],
};
export { A as CVD_A, CB as CVD_B };
