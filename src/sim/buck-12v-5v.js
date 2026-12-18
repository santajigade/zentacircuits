// 12 V to 5 V, 2 A buck converter: the engine behind the design walkthrough /designs/12v-to-5v-converter/ and its lab.
// Plain JS, no DOM, shared with scripts/test-sims.mjs, the figure script, the design file generator and the sheet page.
//
// Parts and every datasheet number come from the documents named on the design page (read on 18 Dec 2026):
//   U1  TI TPS563200 (ti.com/lit/gpn/TPS563200, SLVSCB0E), alternate TI TPS54320 (ti.com/lit/gpn/TPS54320, SLVS982C)
//   L1  Coilcraft XAL4030-472ME (coilcraft.com XAL40xx datasheet, doc 806-1)
//   C   Murata GRM31CR61C226ME15 (22 µF, 16 V, X5R) at the output, GRM31CR71E106KA12 (10 µF, 25 V, X7R) at the input
//   Formulas from TI SLVA477C (Basic Calculation of a Buck Converter's Power Stage).
//
// OUR ASSUMPTIONS (not datasheet values; printed on the page and in the lab note):
//   - ESR: 10 mΩ per output capacitor. The Murata sheet we used gives no ESR.
//   - DC bias: in the worst case an output capacitor keeps only 50 % of its capacitance at 5 V. The Murata sheet we used
//     gives no DC bias curve. On top of that the worst case takes the −20 % tolerance and the −15 % temperature change.
//   - IC heat: 2 × the conduction loss from the 25 °C RDS(on). The factor 2 covers the rise of RDS(on) with temperature,
//     switching and gate drive losses, for which we have no datasheet numbers.
//   - Inductor DCR: the 25 °C maximum at every temperature (no temperature coefficient in the data we used).
//   - Switching: fixed 650 kHz and a fixed duty cycle that gives the set output (the regulation loop is not modelled;
//     the datasheet calls the frequency quasi fixed). Both switches run every cycle (continuous conduction).

export const IC = {
  part: 'TPS563200', mfr: 'Texas Instruments', pkg: 'SOT-23-THN (DDC), 6 pin',
  vinMin: 4.5, vinMax: 17, vinAbs: 19, iout: 3, voutMin: 0.76, voutMax: 7, fs: 650e3,
  vfbMin: 0.758, vfbTyp: 0.765, vfbMax: 0.772, rhs: 0.068, rls: 0.039,
  ilimMin: 3.5, ilimTyp: 4.2, ilimMax: 5.3, tsd: 155, tsdHys: 35, rthJA: 87.9, iq: 190e-6, ishdn: 3e-6,
  ssMin: 0.7e-3, ssTyp: 1e-3, ssMax: 1.3e-3, tonMin: 150e-9, toffMinTyp: 260e-9, toffMinMax: 310e-9,
  taMin: -40, taMax: 85, lMin: 3.3e-6, lMax: 4.7e-6, coutMin: 20e-6, coutMax: 68e-6, uvloOn: [3.45, 3.75, 4.05],
};
export const IC_ALT = {
  part: 'TPS54320', mfr: 'Texas Instruments', pkg: 'VQFN-14, 3.5 × 3.5 mm', vinMin: 4.5, vinMax: 17, iout: 3, fs: 480e3, rt: 100e3,
  vrefMin: 0.792, vrefTyp: 0.8, vrefMax: 0.808, rhs: 0.057, rls: 0.050, ilimHsMin: 4.2, rthJA: 42.8, tsd: 175, tonMinTyp: 97e-9, tonMinMax: 135e-9,
};
export const INDUCTORS = [
  { part: 'XAL4030-472ME', L: 4.7e-6, dcrTyp: 0.0401, dcrMax: 0.0441, isat: 4.6, irms20: 3.9, irms40: 5.1 },
  { part: 'XAL4030-682ME', L: 6.8e-6, dcrTyp: 0.0674, dcrMax: 0.0741, isat: 3.6, irms20: 3.0, irms40: 3.9 },
  { part: 'XAL4040-822ME', L: 8.2e-6, dcrTyp: 0.0608, dcrMax: 0.0669, isat: 4.0, irms20: 2.4, irms40: 3.4 },
  { part: 'XAL4040-103ME', L: 10e-6, dcrTyp: 0.084, dcrMax: 0.0924, isat: 3.0, irms20: 2.2, irms40: 3.1 },
];
export const L1 = { ...INDUCTORS[0], mfr: 'Coilcraft', tol: 0.2, partMaxC: 125, body: '4.0 × 4.0 mm, 3.1 mm max height' };
export const COUT = { part: 'GRM31CR61C226ME15', mfr: 'Murata', C: 22e-6, tol: 0.2, tc: 0.15, v: 16, dielectric: 'X5R', pkg: '1206 (3.2 × 1.6 mm)' };
export const CIN = { part: 'GRM31CR71E106KA12', mfr: 'Murata', C: 10e-6, tol: 0.1, tc: 0.15, v: 25, dielectric: 'X7R', pkg: '1206 (3.2 × 1.6 mm)' };
export const RFB = { r2: 54.9e3, r3: 10.0e3, tol: 0.01 };
export const ASSUME = { esrPerCap: 0.010, dcBias: 0.5, lossMargin: 2 };
export const SPEC = { vinMin: 9, vinMax: 16, vNom: 5, tol: 0.04, iout: 2, rippleMax: 0.05, taMin: -40, taMax: 85, vReleaseMax: 5.25, tjMax: 135 };
export const N_COUT = 3, N_CIN = 2;

/** Output set point from the feedback divider: VOUT = VFB (1 + R2 / R3). */
export const voutSet = (vfb = IC.vfbTyp, ratio = RFB.r2 / RFB.r3) => vfb * (1 + ratio);
export const RATIO = { min: (RFB.r2 * (1 - RFB.tol)) / (RFB.r3 * (1 + RFB.tol)), typ: RFB.r2 / RFB.r3, max: (RFB.r2 * (1 + RFB.tol)) / (RFB.r3 * (1 - RFB.tol)) };
/** Output capacitance of n capacitors: typical (nominal) or worst case (tolerance, temperature change if away from 25 °C, DC bias). */
export function cEff(n, worst = false, ta = 25) {
  if (!worst) return n * COUT.C;
  return n * COUT.C * (1 - COUT.tol) * (ta === 25 ? 1 : 1 - COUT.tc) * ASSUME.dcBias;
}
export const esrBank = (n) => ASSUME.esrPerCap / n;

/** Duty cycle that makes the average switch node minus the DCR drop equal VOUT (the loop's job, solved exactly). */
export function duty(p) {
  return (p.vo + p.io * (p.rls + p.dcr)) / (p.vin - p.io * p.rhs + p.io * p.rls);
}
/** Closed form operating point (SLVA477 with the resistive drops). p: { vin, vo, io, L, C, esr, dcr, rhs, rls, fs } */
export function closed(p) {
  const D = duty(p), dIL = (p.vin - p.vo - p.io * (p.rhs + p.dcr)) * D / (p.L * p.fs);
  const irms2 = p.io * p.io + dIL * dIL / 12;
  const pHs = irms2 * p.rhs * D, pLs = irms2 * p.rls * (1 - D), pDcr = irms2 * p.dcr;
  const rippleC = dIL / (8 * p.fs * p.C), rippleEsr = p.esr * dIL;
  return {
    D, dIL, ipk: p.io + dIL / 2, ival: p.io - dIL / 2, irms: Math.sqrt(irms2), pHs, pLs, pDcr, pCond: pHs + pLs,
    rippleBound: rippleC + rippleEsr, rippleC, rippleEsr, rippleTri: triRipple(dIL, D, p.fs, p.C, p.esr),
    ton: D / p.fs, toff: (1 - D) / p.fs,
  };
}

/** Exact peak to peak of vC + ESR·iC when a triangle current of peak to peak dI (zero average) flows into C + ESR. */
export function triRipple(dI, D, fs, C, esr) {
  const T = 1 / fs, t1 = D * T, t2 = T - t1, m1 = dI / t1, m2 = -dI / t2;
  // Phase 1: iC = −dI/2 + m1 t, vC = (−dI/2 t + m1 t²/2) / C. Phase 2 starts at iC = dI/2.
  const v1 = (t) => (-dI / 2 * t + m1 * t * t / 2) / C + esr * (-dI / 2 + m1 * t);
  const vEnd1 = (-dI / 2 * t1 + m1 * t1 * t1 / 2) / C;
  const v2 = (t) => vEnd1 + (dI / 2 * t + m2 * t * t / 2) / C + esr * (dI / 2 + m2 * t);
  const cand = [v1(0), v1(t1), v2(0), v2(t2)];
  // Vertices: derivative (−dI/2 + m1 t)/C + esr m1 = 0 and (dI/2 + m2 t)/C + esr m2 = 0.
  const tv1 = (dI / 2 - esr * m1 * C) / m1, tv2 = (-dI / 2 - esr * m2 * C) / m2;
  if (tv1 > 0 && tv1 < t1) cand.push(v1(tv1));
  if (tv2 > 0 && tv2 < t2) cand.push(v2(tv2));
  return Math.max(...cand) - Math.min(...cand);
}

/** IC junction temperature: ambient + (margin × conduction loss) × RθJA. */
export const tj = (pCond, ta, rth = IC.rthJA) => ta + ASSUME.lossMargin * pCond * rth;

// ---------- exact switching simulation (piecewise linear state space, matrix exponential) ----------
// State x = [iL, vC]. vout = k (vC + ESR iL), k = R / (R + ESR), R = VOUT / IOUT (resistive load).
// On:  L diL/dt = VIN − iL (RHS + DCR + k ESR) − k vC.   Off: the same with RLS and no VIN.   C dvC/dt = iL (1 − k ESR / R) − k vC / R.
function phaseA(p, rsw) {
  const R = p.vo / p.io, k = R / (R + p.esr);
  return { A: [[-(rsw + p.dcr + k * p.esr) / p.L, -k / p.L], [(1 - k * p.esr / R) / p.C, -k / (R * p.C)]], k, R };
}
/** e^(At) for a 2 × 2 matrix, closed form (Cayley Hamilton). */
export function expm2(A, t) {
  const s = (A[0][0] + A[1][1]) / 2, det = A[0][0] * A[1][1] - A[0][1] * A[1][0], disc = s * s - det;
  const M = [[A[0][0] - s, A[0][1]], [A[1][0], A[1][1] - s]];
  let c, f;
  if (disc > 1e-12 * s * s) { const q = Math.sqrt(disc); c = Math.cosh(q * t); f = Math.sinh(q * t) / q; }
  else if (disc < -1e-12 * s * s) { const w = Math.sqrt(-disc); c = Math.cos(w * t); f = Math.sin(w * t) / w; }
  else { c = 1; f = t; }
  const e = Math.exp(s * t);
  return [[e * (c + f * M[0][0]), e * f * M[0][1]], [e * f * M[1][0], e * (c + f * M[1][1])]];
}
const mv2 = (A, x) => [A[0][0] * x[0] + A[0][1] * x[1], A[1][0] * x[0] + A[1][1] * x[1]];
const mm2 = (A, B) => [[A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]], [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]]];
const inv2 = (A) => { const d = A[0][0] * A[1][1] - A[0][1] * A[1][0]; return [[A[1][1] / d, -A[0][1] / d], [-A[1][0] / d, A[0][0] / d]]; };
/** Exact step of length h: x(h) = Φ x0 + A⁻¹ (Φ − I) b. */
function stepper(A, b, h) {
  const P = expm2(A, h), Ai = inv2(A), g = mv2(Ai, [mv2(P, b)[0] - b[0], mv2(P, b)[1] - b[1]]);
  return { P, g, go: (x) => { const y = mv2(P, x); return [y[0] + g[0], y[1] + g[1]]; } };
}

/** Periodic steady state, solved exactly (x0 = (I − M)⁻¹ g), then sampled at n points per period over `periods` periods. */
export function simulate(p, n = 400, periods = 2) {
  const T = 1 / p.fs, D = duty(p), ton = D * T, toff = T - ton;
  const on = phaseA(p, p.rhs), off = phaseA(p, p.rls), bOn = [p.vin / p.L, 0], bOff = [0, 0];
  const sOn = stepper(on.A, bOn, ton), sOff = stepper(off.A, bOff, toff);
  const M = mm2(sOff.P, sOn.P), gv = mv2(sOff.P, sOn.g); gv[0] += sOff.g[0]; gv[1] += sOff.g[1];
  const IM = [[1 - M[0][0], -M[0][1]], [-M[1][0], 1 - M[1][1]]], x0 = mv2(inv2(IM), gv);
  // Samples: the on phase in nOn equal steps and the off phase in nOff, so both switching instants are samples.
  const nOn = Math.max(8, Math.round(n * D)), nOff = Math.max(8, n - nOn);
  const hOn = stepper(on.A, bOn, ton / nOn), hOff = stepper(off.A, bOff, toff / nOff);
  const t = [], iL = [], vo = [], vsw = [];
  let x = x0, tt = 0;
  const push = (x, phaseOn) => { t.push(tt); iL.push(x[0]); vo.push(on.k * (x[1] + p.esr * x[0])); vsw.push(phaseOn ? p.vin - x[0] * p.rhs : -x[0] * p.rls); };
  for (let k = 0; k < periods; k++) {
    for (let j = 0; j < nOn; j++) { push(x, true); x = hOn.go(x); tt += ton / nOn; }
    for (let j = 0; j < nOff; j++) { push(x, false); x = hOff.go(x); tt += toff / nOff; }
  }
  push(x, true);
  // Per period measurements from the last period, with trapezoid averages (on and off parts weighted by their step).
  const a = t.length - 1 - (nOn + nOff), seg = (k) => (k - a < nOn ? ton / nOn : toff / nOff);
  let sV = 0, sI2 = 0, sI2on = 0, sI2off = 0, imax = -Infinity, imin = Infinity, vmax = -Infinity, vmin = Infinity;
  for (let k = a; k < t.length - 1; k++) {
    const h = seg(k), i2 = (iL[k] ** 2 + iL[k + 1] ** 2) / 2;
    sV += h * (vo[k] + vo[k + 1]) / 2; sI2 += h * i2;
    if (k - a < nOn) sI2on += h * i2; else sI2off += h * i2;
  }
  for (let k = a; k < t.length; k++) { imax = Math.max(imax, iL[k]); imin = Math.min(imin, iL[k]); vmax = Math.max(vmax, vo[k]); vmin = Math.min(vmin, vo[k]); }
  // Self check: one more exact period from the end state returns to the start state (periodic steady state).
  const back = sOff.go(sOn.go(x0)), periodicErr = Math.abs(back[0] - x0[0]) + Math.abs(back[1] - x0[1]);
  return {
    t, iL, vo, vsw, D, T, nOn, nOff, x0, periodicErr,
    voAvg: sV / T, dIL: imax - imin, ipk: imax, ival: imin, ripple: vmax - vmin, irms: Math.sqrt(sI2 / T),
    pHs: (sI2on / T) * p.rhs, pLs: (sI2off / T) * p.rls, pDcr: (sI2 / T) * p.dcr,
  };
}

// ---------- the design point and the lab parameters ----------
/** Full operating point for a lab or corner setting.
 *  q: { vin, io, ind (index in INDUCTORS), n (output caps), ta, corner: 'typ' | 'worst' | 'high' | 'low',
 *       lf (L factor, optional), vfb, ratio (optional overrides) } */
export function params(q) {
  const ind = INDUCTORS[q.ind ?? 0], worst = q.corner && q.corner !== 'typ';
  const lf = q.lf ?? (worst ? 1 - L1.tol : 1);
  const vfb = q.vfb ?? (q.corner === 'high' ? IC.vfbMax : q.corner === 'low' || q.corner === 'worst' ? IC.vfbMin : IC.vfbTyp);
  const ratio = q.ratio ?? (q.corner === 'high' ? RATIO.max : q.corner === 'low' || q.corner === 'worst' ? RATIO.min : RATIO.typ);
  const n = q.n ?? N_COUT;
  return {
    vin: q.vin, io: q.io, vo: voutSet(vfb, ratio), L: ind.L * lf, C: q.cOverride ?? cEff(n, worst, q.ta ?? 25), esr: esrBank(n),
    dcr: worst ? ind.dcrMax : ind.dcrTyp, rhs: IC.rhs, rls: IC.rls, fs: IC.fs, ind, n, ta: q.ta ?? 25, vfb, ratio, lf, worst,
  };
}
/** Everything the lab shows for one setting: closed form, exact simulation, heat and the checks against the limits. */
export function operate(q) {
  const p = params(q), c = closed(p), s = simulate(p);
  const pic = ASSUME.lossMargin * c.pCond, tJ = tj(c.pCond, p.ta);
  const pout = p.vo * p.io, eff = pout / (pout + pic + c.pDcr);
  const release = p.vo + c.rippleBound / 2 + overshoot(p.io, p.L, p.vo, p.C);
  const checks = {
    ripple: c.rippleBound < SPEC.rippleMax, isat: c.ipk < p.ind.isat, ilim: c.ival < IC.ilimMin,
    ton: c.ton > IC.tonMin, toff: c.toff > IC.toffMinMax, tj: tJ < SPEC.tjMax, irms: c.irms < p.ind.irms20,
    lRange: p.ind.L <= IC.lMax + 1e-12 && p.ind.L >= IC.lMin - 1e-12, cRange: p.n * COUT.C <= IC.coutMax + 1e-12 && p.n * COUT.C >= IC.coutMin - 1e-12,
    vin: p.vin >= SPEC.vinMin && p.vin <= SPEC.vinMax, release: release < SPEC.vReleaseMax,
  };
  return { p, c, s, pic, tj: tJ, pout, eff, release, checks };
}

/** Load release overshoot, SLVA477: COUT = ΔIOUT² L / (2 VOUT VOS), solved for VOS. */
export const overshoot = (dI, L, vo, C) => dI * dI * L / (2 * vo * C);

/** Worst case corner sweep at 2 A: VIN 9, 12, 16 V × L −20 %, 0, +20 % × VFB min, typ, max × divider ratio min, typ, max
 *  × ambient −40, 25, 85 °C. Capacitance is the worst case value at that ambient; DCR is the maximum. */
export function corners(io = SPEC.iout, n = N_COUT) {
  const out = [];
  for (const vin of [9, 12, 16]) for (const lf of [0.8, 1, 1.2]) for (const vfb of [IC.vfbMin, IC.vfbTyp, IC.vfbMax]) for (const ratio of [RATIO.min, RATIO.typ, RATIO.max]) for (const ta of [-40, 25, 85]) {
    const p = params({ vin, io, ind: 0, n, ta, corner: 'worst', lf, vfb, ratio }), c = closed(p);
    out.push({ vin, lf, vfb, ratio, ta, vo: p.vo, ripple: c.rippleBound, vHi: p.vo + c.rippleBound / 2, vLo: p.vo - c.rippleBound / 2, ipk: c.ipk, ival: c.ival, dIL: c.dIL,
      ton: c.ton, toff: c.toff, irms: c.irms, tj: tj(c.pCond, ta), pCond: c.pCond, release: p.vo + c.rippleBound / 2 + overshoot(io, p.L, p.vo, p.C) });
  }
  return out;
}

/** Linear regulator against the buck at the same 5 V, 2 A: heat in the regulator. */
export function linearVsBuck(vin, io = SPEC.iout) {
  const pLin = (vin - SPEC.vNom) * io;
  const p = params({ vin, io, ind: 0, n: N_COUT, ta: 25, corner: 'typ' }), c = closed(p);
  return { vin, pLin, effLin: SPEC.vNom / vin, pBuck: ASSUME.lossMargin * c.pCond + c.pDcr, pCond: c.pCond, pDcr: c.pDcr };
}

/** Inductor choice at 16 V, 2 A with L −20 % (the most ripple): ripple, peak, ripple ratio. 3.3 µH has no part, so no DCR. */
export function inductorTable() {
  return [3.3e-6, 4.7e-6, 6.8e-6].map((L) => {
    const part = INDUCTORS.find((x) => Math.abs(x.L - L) < 1e-9);
    const p = { vin: 16, vo: SPEC.vNom, io: SPEC.iout, L: L * (1 - L1.tol), C: cEff(N_COUT), esr: esrBank(N_COUT), dcr: 0, rhs: IC.rhs, rls: IC.rls, fs: IC.fs };
    const c = closed(p), p12 = { ...p, vin: 12, L }, c12 = closed(p12);
    return { L, part, dIL: c.dIL, ipk: c.ipk, ratio: c.dIL / SPEC.iout, ratio12: c12.dIL / SPEC.iout, inRange: L >= IC.lMin - 1e-12 && L <= IC.lMax + 1e-12, isatOk: part ? c.ipk < part.isat : null };
  });
}

/** Output capacitor count: worst case ripple at 16 V and the highest output after a full 2 A load release. */
export function capTable() {
  return [2, 3, 4].map((n) => {
    const p = params({ vin: 16, io: SPEC.iout, ind: 0, n, ta: 85, corner: 'high', lf: 0.8 }), c = closed(p);
    const pL = params({ vin: 16, io: SPEC.iout, ind: 0, n, ta: 85, corner: 'high', lf: 1.2 }), cL = closed(pL);
    const os = overshoot(SPEC.iout, pL.L, pL.vo, pL.C);
    return { n, cNom: n * COUT.C, cWorst: p.C, ripple: c.rippleBound, os, release: pL.vo + cL.rippleBound / 2 + os, inRange: n * COUT.C <= IC.coutMax + 1e-12 };
  });
}

/** IC choice at 12 V, 2 A, 85 °C: conduction loss (25 °C RDS(on)) × our margin and the junction temperature. */
export function icTable() {
  return [IC, IC_ALT].map((ic) => {
    const L = ic === IC ? L1.L : L1.L; // same inductor for the comparison
    const p = { vin: 12, vo: SPEC.vNom, io: SPEC.iout, L, C: cEff(N_COUT), esr: esrBank(N_COUT), dcr: L1.dcrMax, rhs: ic.rhs, rls: ic.rls, fs: ic.fs };
    const c = closed(p), tJ = 85 + ASSUME.lossMargin * c.pCond * ic.rthJA;
    return { part: ic.part, pkg: ic.pkg, pCond: c.pCond, tj: tJ, rth: ic.rthJA, fs: ic.fs, ton16: closed({ ...p, vin: 16 }).ton };
  });
}

/** Curves for the lab and the figures against input voltage (7 to 17 V) for a lab setting. */
export function vsInput(q, n = 50) {
  const V = [], ripple = [], ipk = [], ival = [], tjs = [];
  for (let k = 0; k <= n; k++) { const vin = 7 + (10 * k) / n, p = params({ ...q, vin }), c = closed(p); V.push(vin); ripple.push(c.rippleBound); ipk.push(c.ipk); ival.push(c.ival); tjs.push(tj(c.pCond, p.ta)); }
  return { V, ripple, ipk, ival, tj: tjs };
}
/** Losses against load current (0.2 to 3 A) for a lab setting. */
export function vsLoad(q, n = 40) {
  const I = [], hs = [], ls = [], margin = [], dcr = [], tjs = [], eff = [];
  for (let k = 0; k <= n; k++) {
    const io = 0.2 + (2.8 * k) / n, p = params({ ...q, io }), c = closed(p);
    I.push(io); hs.push(c.pHs); ls.push(c.pLs); margin.push((ASSUME.lossMargin - 1) * c.pCond); dcr.push(c.pDcr); tjs.push(tj(c.pCond, p.ta));
    eff.push(p.vo * io / (p.vo * io + ASSUME.lossMargin * c.pCond + c.pDcr));
  }
  return { I, hs, ls, margin, dcr, tj: tjs, eff };
}

/** Theory vs simulated rows for the lab: the closed forms against the exact switching simulation. */
export function theoryRows(o) {
  const { p, c, s } = o, rows = [];
  const add = (name, theory, sim, unit, tol) => rows.push({ name, theory, sim, unit, err: Math.abs(sim - theory) / Math.max(Math.abs(theory), 1e-12) * 100, pass: Math.abs(sim - theory) <= tol * Math.abs(theory) });
  add('Average output, VFB (1 + R2/R3)', p.vo, s.voAvg, 'V', 1e-3);
  add('Ripple current ΔIL, (VIN − VOUT − I·R) D / (L fs)', c.dIL, s.dIL, 'A', 0.01);
  add('Peak inductor current, IOUT + ΔIL / 2', c.ipk, s.ipk, 'A', 0.01);
  add('Inductor RMS, √(IOUT² + ΔIL² / 12)', c.irms, s.irms, 'A', 0.005);
  add('Output ripple, triangle into C + ESR', c.rippleTri, s.ripple, 'V', 0.03);
  add('Conduction loss, IRMS² (RHS D + RLS (1 − D))', c.pCond, s.pHs + s.pLs, 'W', 0.01);
  return rows;
}

/** Everything the design page prints, computed once. */
export function design() {
  const cs = corners();
  const max = (k) => cs.reduce((a, b) => (b[k] > a[k] ? b : a)), min = (k) => cs.reduce((a, b) => (b[k] < a[k] ? b : a));
  const wHi = max('vHi'), wLo = min('vLo'), wRip = max('ripple'), wPk = max('ipk'), wTon = min('ton'), wToff = min('toff'), wTj = max('tj'), wRms = max('irms'), wRel = max('release');
  // Output current available before the valley limit acts: ILIM(min) + ΔIL/2 with the smallest ripple (9 V, L +20 %).
  const minRip = min('dIL'), iAvail = IC.ilimMin + minRip.dIL / 2;
  const typ = operate({ vin: 12, io: SPEC.iout, ind: 0, n: N_COUT, ta: 25, corner: 'typ' });
  const lin = [9, 12, 16].map((v) => linearVsBuck(v));
  const inds = inductorTable(), caps = capTable(), ics = icTable();
  const vDc = { min: voutSet(IC.vfbMin, RATIO.min), typ: voutSet(), max: voutSet(IC.vfbMax, RATIO.max) };
  const lo = SPEC.vNom * (1 - SPEC.tol), hi = SPEC.vNom * (1 + SPEC.tol);
  const results = [
    { req: 'Lowest output, DC set point minus half the ripple', target: `over ${lo.toFixed(2)} V`, value: wLo.vLo, unit: 'V', pass: wLo.vLo > lo },
    { req: 'Highest output, DC set point plus half the ripple', target: `under ${hi.toFixed(2)} V`, value: wHi.vHi, unit: 'V', pass: wHi.vHi < hi },
    { req: 'Output ripple, worst of 243 corners', target: 'under 50 mV', value: wRip.ripple, unit: 'V', pass: wRip.ripple < SPEC.rippleMax },
    { req: 'Highest output after a 2 A load release', target: 'under 5.25 V', value: wRel.release, unit: 'V', pass: wRel.release < SPEC.vReleaseMax },
    { req: 'Peak inductor current at 2 A', target: `under Isat ${L1.isat} A`, value: wPk.ipk, unit: 'A', pass: wPk.ipk < L1.isat },
    { req: 'Output current before the valley current limit', target: 'over 2 A', value: iAvail, unit: 'A', pass: iAvail > SPEC.iout },
    { req: 'Shortest on time (16 V in)', target: 'over 150 ns', value: wTon.ton, unit: 's', pass: wTon.ton > IC.tonMin },
    { req: 'Shortest off time (9 V in)', target: 'over 310 ns', value: wToff.toff, unit: 's', pass: wToff.toff > IC.toffMinMax },
    { req: 'Inductor RMS current', target: `under ${L1.irms20} A (20 °C rise)`, value: wRms.irms, unit: 'A', pass: wRms.irms < L1.irms20 },
    { req: 'IC junction at 85 °C ambient, with our 2 × loss margin', target: 'under 135 °C', value: wTj.tj, unit: '°C', pass: wTj.tj < SPEC.tjMax },
    { req: 'Inductor value (TPS563200 table, 5 V out)', target: '3.3 to 4.7 µH', value: L1.L, unit: 'H', pass: L1.L >= IC.lMin && L1.L <= IC.lMax },
    { req: 'Output capacitance, nominal (TPS563200 table)', target: '20 to 68 µF', value: N_COUT * COUT.C, unit: 'F', pass: N_COUT * COUT.C >= IC.coutMin && N_COUT * COUT.C <= IC.coutMax },
    { req: 'Highest input against the IC rating', target: 'within 17 V', value: SPEC.vinMax, unit: 'V', pass: SPEC.vinMax <= IC.vinMax },
  ];
  return { cs, wHi, wLo, wRip, wPk, wTon, wToff, wTj, wRms, wRel, minRip, iAvail, typ, lin, inds, caps, ics, vDc, results,
    inductorTemp: SPEC.taMax + 20, cinRms: SPEC.iout * 0.5 };
}

/** Bill of materials rows (also written to the CSV download). */
export function bom() {
  return [
    { ref: 'U1', qty: 1, value: '4.5 to 17 V, 3 A synchronous buck, 650 kHz', part: IC.part, mfr: IC.mfr, pkg: IC.pkg, alt: `${IC_ALT.part} (${IC_ALT.pkg}, needs RT and a new L and C calculation)`, notes: 'Keep the input capacitors, U1 and the output capacitors close together; short SW node.' },
    { ref: 'L1', qty: 1, value: '4.7 µH ±20 %, 44.1 mΩ max, Isat 4.6 A', part: L1.part, mfr: L1.mfr, pkg: '4.0 × 4.0 × 3.1 mm', alt: 'Any shielded 4.7 µH with Isat over 4.6 A and Irms over 3.9 A (the 6.8 µH XAL4030-682ME is outside the TPS563200 range)', notes: 'AEC-Q200, shielded.' },
    { ref: 'C1, C2', qty: N_CIN, value: '10 µF, 25 V, X7R', part: CIN.part, mfr: CIN.mfr, pkg: '1206', alt: 'Any 10 µF 25 V X7R 1206', notes: 'Input. The datasheet asks for over 10 µF of ceramic, so two parts.' },
    { ref: 'C3, C4, C5', qty: N_COUT, value: '22 µF, 16 V, X5R', part: COUT.part, mfr: COUT.mfr, pkg: '1206', alt: 'Any 22 µF 16 V X5R or X7R 1206', notes: 'Output, 66 µF nominal (TPS563200 range 20 to 68 µF).' },
    { ref: 'C6', qty: 1, value: '0.1 µF', part: 'Ceramic X7R', mfr: 'Any', pkg: '0603', alt: '0402', notes: 'Boot capacitor from VBST to SW.' },
    { ref: 'R2', qty: 1, value: '54.9 kΩ, 1 %', part: 'Thick film', mfr: 'Any', pkg: '0603', alt: '0402', notes: 'Feedback, top: VOUT to VFB.' },
    { ref: 'R3', qty: 1, value: '10.0 kΩ, 1 %', part: 'Thick film', mfr: 'Any', pkg: '0603', alt: '0402', notes: 'Feedback, bottom: VFB to GND.' },
  ];
}
