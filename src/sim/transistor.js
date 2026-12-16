// Transistor lab engine: N-channel enhancement MOSFET and NPN BJT output curves with a load line, a MOSFET switching
// stage and a common emitter amplifier. Plain JS, no DOM: shared by the browser lab (TransistorSim.astro), the figure
// scripts and scripts/test-sims.mjs.
//
// MOSFET (square law with channel length modulation). k is the full transconductance parameter k = µn·Cox·W/L in A/V²:
//   cutoff      Vgs ≤ Vth:                Id = 0
//   triode      0 ≤ Vds < Vgs − Vth:      Id = k·[(Vgs − Vth)·Vds − Vds²/2]·(1 + λ·Vds)
//   saturation  Vds ≥ Vgs − Vth:          Id = (k/2)·(Vgs − Vth)²·(1 + λ·Vds)
// Both branches give (k/2)·Vov²·(1 + λ·Vov) at the edge Vds = Vov, and their slopes match there too.
//
// NPN BJT (Ebers-Moll transport model with the Early effect, as in the SPICE Gummel-Poon model without high injection):
//   Icc = Is·(e^(Vbe/VT) − 1),  Iec = Is·(e^(Vbc/VT) − 1),  F = 1 + Vce/VA
//   Ic = (Icc − Iec)·F − Iec/βR,  Ib = Icc/βF + Iec/βR,  Ie = Ic + Ib
// In the active region Ic = βF·Ib·(1 + Vce/VA) to within Is. VT = kT/q at 300 K from the exact SI constants.
//
// Every operating point is found with a bracketed root finder (regula falsi with the Illinois fix and a forced
// bisection step every fourth iteration), so it always converges. The switching stage is integrated with a two stage
// SDIRK method (L-stable, second order) and Newton steps that halve the time step if Newton ever fails.

export const K_B = 1.380649e-23; // Boltzmann constant, J/K (exact)
export const Q_E = 1.602176634e-19; // elementary charge, C (exact)
export const T_K = 300; // junction temperature, K
export const VT = (K_B * T_K) / Q_E; // thermal voltage, 25.85 mV

export const BJT_IS = 1e-14; // saturation current Is, A (model parameter)
export const BJT_BR = 1; // reverse current gain βR (model parameter)
export const CDS = 10e-12; // drain to source capacitance of the switching MOSFET, F (fixed model parameter)

export const MODES = ['mosfet', 'bjt', 'switch', 'ce', 'cs', 'pa'];
export const PA_CLASSES = ['A', 'B', 'AB'];

// Slider values. Lists step through standard values; plain ranges are [min, max, step].
export const LISTS = {
  kn: [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2],
  lam: [0, 0.005, 0.01, 0.02, 0.05, 0.1],
  rd: [1, 2.2, 4.7, 10, 22, 47, 100, 220, 470, 1000, 2200, 4700, 10000],
  ib: [0, 1e-6, 2e-6, 5e-6, 10e-6, 20e-6, 30e-6, 40e-6, 50e-6, 60e-6, 80e-6, 100e-6, 150e-6, 200e-6],
  bf: [20, 50, 100, 150, 200, 300, 500],
  va: [10, 20, 50, 100, 200, 500, 1000],
  rcb: [100, 220, 470, 1000, 2200, 4700, 10000, 22000, 47000, 100000],
  vdrv: [0, 1, 2, 2.5, 3, 3.3, 4, 5, 6, 8, 10, 12, 15],
  fsw: [100, 200, 500, 1e3, 2e3, 5e3, 1e4, 2e4, 5e4, 1e5, 2e5, 5e5, 1e6],
  rg: [1, 2.2, 4.7, 10, 22, 47, 100, 220, 470, 1000, 2200, 4700, 10000],
  cgs: [10e-12, 22e-12, 47e-12, 100e-12, 220e-12, 470e-12, 1e-9, 2.2e-9, 4.7e-9, 10e-9],
  cgd: [1e-12, 2.2e-12, 4.7e-12, 10e-12, 22e-12, 47e-12, 100e-12, 220e-12, 470e-12, 1e-9],
  r1: [1e3, 2.2e3, 4.7e3, 10e3, 22e3, 33e3, 47e3, 68e3, 100e3, 220e3, 470e3, 1e6],
  r2: [1e3, 2.2e3, 4.7e3, 10e3, 22e3, 33e3, 47e3, 68e3, 100e3, 220e3, 470e3, 1e6],
  rc: [100, 220, 470, 1e3, 2.2e3, 3.3e3, 4.7e3, 10e3, 22e3, 47e3],
  re: [10, 22, 47, 100, 220, 470, 1e3, 2.2e3, 4.7e3, 10e3],
  rl: [100, 470, 1e3, 2.2e3, 4.7e3, 10e3, 22e3, 47e3, 100e3, 1e6],
  vin: [1e-4, 2e-4, 5e-4, 1e-3, 2e-3, 5e-3, 10e-3, 20e-3, 50e-3, 0.1, 0.2, 0.5, 1, 2],
  fin: [20, 50, 100, 200, 500, 1e3, 2e3, 5e3, 1e4, 2e4],
  // Common source amplifier
  g1: [10e3, 22e3, 47e3, 100e3, 220e3, 470e3, 1e6, 2.2e6, 4.7e6, 10e6],
  g2: [10e3, 22e3, 47e3, 100e3, 220e3, 470e3, 1e6, 2.2e6, 4.7e6, 10e6],
  rdc: [100, 220, 470, 1e3, 2.2e3, 3.3e3, 4.7e3, 10e3, 22e3, 47e3],
  rs: [10, 22, 47, 100, 220, 470, 1e3, 2.2e3, 4.7e3, 10e3],
  // Power amplifier
  rlp: [2, 4, 8, 16, 32, 50, 100],
  drv: [0.02, 0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1],
  ia: [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5],
  iq: [1e-4, 2e-4, 5e-4, 1e-3, 2e-3, 5e-3, 0.01, 0.02, 0.05, 0.1, 0.2],
};
export const RANGES = { vgs: [0, 10, 0.05], vth: [0.5, 4, 0.1], vdd: [1, 30, 0.5], vcc: [1, 30, 0.5] };

// Default settings (SI units: V, A, Ω, F, Hz, A/V², 1/V).
export const DEFAULTS = {
  mode: 'mosfet',
  // MOSFET curves (also used by the switch)
  vgs: 2.8, vth: 2, kn: 0.2, lam: 0.02, vdd: 12, rd: 100, load: true,
  // BJT curves
  ib: 40e-6, bf: 150, va: 100, vcc: 12, rcb: 1000,
  // MOSFET switch
  vdrv: 5, fsw: 20e3, rg: 1000, cgs: 1e-9, miller: true, cgd: 100e-12,
  // Common emitter amplifier
  r1: 47e3, r2: 10e3, rc: 2200, re: 470, byp: true, rl: 10e3, vin: 10e-3, fin: 1e3,
  // Common source amplifier (also uses vdd, rl, vin, fin, vth, kn, lam)
  g1: 1e6, g2: 470e3, rdc: 4.7e3, rs: 1e3, bys: true,
  // Power amplifier (split supply ±VCC; also uses vcc, fin, bf, va)
  cls: 'B', rlp: 8, drv: 0.5, ia: 1, iq: 0.02,
};

const cexp = (x) => Math.exp(Math.min(x, 100)); // never overflows
const par = (a, b) => (a * b) / (a + b);

// Bracketed root of f on [a, b]. Returns the end with the smaller |f| when there is no sign change.
export function root(f, a, b, tol = 1e-13) {
  let lo = a, hi = b, flo = f(lo), fhi = f(hi);
  if (flo === 0) return lo;
  if (fhi === 0) return hi;
  if (Math.sign(flo) === Math.sign(fhi)) return Math.abs(flo) <= Math.abs(fhi) ? lo : hi;
  let side = 0;
  for (let k = 0; k < 400; k++) {
    if (Math.abs(hi - lo) <= tol * (1 + Math.abs(lo) + Math.abs(hi))) break;
    let x = (lo * fhi - hi * flo) / (fhi - flo);
    if (!(x > Math.min(lo, hi) && x < Math.max(lo, hi)) || k % 4 === 3) x = 0.5 * (lo + hi);
    const fx = f(x);
    if (fx === 0) return x;
    if (Math.sign(fx) === Math.sign(flo)) { lo = x; flo = fx; if (side === -1) fhi *= 0.5; side = -1; }
    else { hi = x; fhi = fx; if (side === 1) flo *= 0.5; side = 1; }
  }
  return 0.5 * (lo + hi);
}

// Nice numbers for plot axes: step125 rounds up to 1, 2 or 5 times a power of ten, niceUp to a finer list.
export const step125 = (x) => { if (!(x > 0)) return 1; const e = 10 ** Math.floor(Math.log10(x)), f = x / e; return (f <= 1.000001 ? 1 : f <= 2.000001 ? 2 : f <= 5.000001 ? 5 : 10) * e; };
export const niceUp = (x) => { if (!(x > 0)) return 1; const e = 10 ** Math.floor(Math.log10(x)), f = x / e; const s = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((v) => v >= f - 1e-9); return s * e; };
const niceStep = (x) => { if (!(x > 0)) return 1; const e = 10 ** Math.floor(Math.log10(x)), f = x / e; const s = [1, 2, 2.5, 5, 10].reduce((b, v) => (Math.abs(Math.log(v / f)) < Math.abs(Math.log(b / f)) ? v : b), 1); return s * e; };

// ---------------------------------------------------------------- MOSFET
export const mosModel = (p) => ({ vth: p.vth, k: p.kn, lam: p.lam });

// Drain current and its partial derivatives gm = ∂Id/∂Vgs and gds = ∂Id/∂Vds.
// Channel length modulation uses max(Vds, 0) so a brief negative Vds in the switch acts like a plain channel.
export function mosfet(m, vgs, vds) {
  const vov = vgs - m.vth;
  if (vov <= 0) return { id: 0, gm: 0, gds: 0 };
  const pos = vds > 0, cl = 1 + m.lam * (pos ? vds : 0), dcl = pos ? m.lam : 0;
  if (vds < vov) {
    const a = vov * vds - 0.5 * vds * vds;
    return { id: m.k * a * cl, gm: m.k * vds * cl, gds: m.k * (vov - vds) * cl + m.k * a * dcl };
  }
  const a = 0.5 * vov * vov;
  return { id: m.k * a * cl, gm: m.k * vov * cl, gds: m.k * a * dcl };
}
export const mosRegion = (m, vgs, vds) => (vgs <= m.vth ? 'cutoff' : vds < vgs - m.vth ? 'triode' : 'saturation');

// Q point of the stage VDD, RD, MOSFET with a fixed gate voltage vgs: bisection style root of the load line.
export function mosQ(p, vgs = p.vgs) {
  const m = mosModel(p);
  const vds = root((v) => p.vdd - v - p.rd * mosfet(m, vgs, v).id, 0, p.vdd);
  const d = mosfet(m, vgs, vds), vov = vgs - m.vth;
  return { vgs, vds, id: d.id, gm: d.gm, gds: d.gds, vov, region: mosRegion(m, vgs, vds), pw: vds * d.id, rds: d.id > 0 ? vds / d.id : Infinity };
}

// Real roots of a·x³ + b·x² + c·x + d (Numerical Recipes form), with the small root taken from Vieta's product
// when the shift b/3a is large, so it keeps full precision.
export function cubicRoots(a, b, c, d) {
  if (a === 0) {
    if (b === 0) return c === 0 ? [] : [-d / c];
    const disc = c * c - 4 * b * d; if (disc < 0) return [];
    const q = -0.5 * (c + Math.sign(c || 1) * Math.sqrt(disc));
    return [q / b, d / q];
  }
  const A = b / a, B = c / a, C = d / a;
  const Q = (A * A - 3 * B) / 9, R = (2 * A * A * A - 9 * A * B + 27 * C) / 54;
  if (R * R < Q * Q * Q) {
    const th = Math.acos(R / Math.sqrt(Q * Q * Q)), s = -2 * Math.sqrt(Q);
    const r = [s * Math.cos(th / 3) - A / 3, s * Math.cos((th + 2 * Math.PI) / 3) - A / 3, s * Math.cos((th - 2 * Math.PI) / 3) - A / 3];
    return r.map((x, i) => { const o = r.filter((_, j) => j !== i), pr = o[0] * o[1]; return Math.abs(x) < 0.1 * Math.abs(A / 3) && pr !== 0 ? -C / pr : x; });
  }
  const U = -Math.sign(R || 1) * Math.cbrt(Math.abs(R) + Math.sqrt(R * R - Q * Q * Q)), V = U === 0 ? 0 : Q / U;
  const x = U + V - A / 3, re = -(U + V) / 2 - A / 3, im = (Math.sqrt(3) / 2) * (U - V), pr = re * re + im * im;
  return [Math.abs(x) < 0.1 * Math.abs(A / 3) && pr > 0 ? -C / pr : x];
}

// Closed form Q point (theory): saturation from a linear equation, triode from the cubic (quadratic when λ = 0).
export function mosQTheory(p, vgs = p.vgs) {
  const k = p.kn, lam = p.lam, vov = vgs - p.vth, VDD = p.vdd, RD = p.rd;
  if (vov <= 0) return { region: 'cutoff', id: 0, vds: VDD };
  const A = 0.5 * k * vov * vov, idS = (A * (1 + lam * VDD)) / (1 + lam * RD * A), vdsS = VDD - RD * idS;
  if (vdsS >= vov) return { region: 'saturation', id: idS, vds: vdsS };
  const rk = RD * k;
  let vds;
  if (lam === 0) { const bq = 1 + rk * vov; vds = (2 * VDD) / (bq + Math.sqrt(bq * bq - 2 * rk * VDD)); }
  else {
    const roots = cubicRoots((rk * lam) / 2, -rk * (lam * vov - 0.5), -(1 + rk * vov), VDD), hi = Math.min(vov, VDD);
    vds = roots.filter((x) => x >= -1e-9 * hi && x <= hi * (1 + 1e-9)).sort((a, b) => a - b)[0];
  }
  return { region: 'triode', id: (VDD - vds) / RD, vds };
}

// Output curve family: 5 gate voltages Vth + n·ΔV, chosen so the top curve fills the current axis, plus the reader's Vgs.
export function mosAxes(p) {
  const imax = niceUp(1.2 * (p.vdd / p.rd)), vmax = niceUp(1.05 * p.vdd);
  const dv = niceStep(Math.sqrt((2 * imax) / p.kn) / 5);
  return { imax, vmax, dv, vgsList: [1, 2, 3, 4, 5].map((n) => p.vth + n * dv) };
}
export function mosCurve(p, vgs, vmax, N = 200) {
  const m = mosModel(p), v = [], i = [];
  for (let k = 0; k <= N; k++) { const x = (vmax * k) / N; v.push(x); i.push(mosfet(m, vgs, x).id); }
  return { vgs, v, i };
}
// Transfer curve: Id against Vgs for the device alone at Vds = VDD and in the circuit with RD.
export function mosTransfer(p, vmax = 10, N = 200) {
  const m = mosModel(p), vg = [], dev = [], circ = [], vds = [], pw = [];
  for (let k = 0; k <= N; k++) {
    const x = (vmax * k) / N, q = mosQ(p, x);
    vg.push(x); dev.push(mosfet(m, x, p.vdd).id); circ.push(q.id); vds.push(q.vds); pw.push(q.pw);
  }
  return { vg, dev, circ, vds, pw };
}

// ---------------------------------------------------------------- BJT
export const bjtModel = (p) => ({ Is: BJT_IS, bf: p.bf, br: BJT_BR, va: p.va });

export function bjt(m, vbe, vce) {
  const vbc = vbe - vce;
  const icc = m.Is * (cexp(vbe / VT) - 1), iec = m.Is * (cexp(vbc / VT) - 1);
  const F = 1 + Math.max(vce, 0) / m.va;
  const ic = (icc - iec) * F - iec / m.br, ib = icc / m.bf + iec / m.br;
  return { ic, ib, ie: ic + ib, icc, iec, F };
}
// Base-emitter voltage that gives base current ib at a given Vce (Ib rises with Vbe, so the root is unique).
export const vbeForIb = (m, ib, vce) => root((v) => bjt(m, v, vce).ib - ib, -2, 1.6);
export const icForIb = (m, ib, vce) => bjt(m, vbeForIb(m, ib, vce), vce).ic;
export const bjtRegion = (m, ib, vbe, vce) => (ib <= 0 || vbe < 0.3 ? 'cutoff' : Math.exp(-vce / VT) > 1e-3 ? 'saturation' : 'active');

// Q point of VCC, RC and the transistor driven by a base current source ib.
export function bjtQ(p, ib = p.ib) {
  const m = bjtModel(p);
  const vce = root((v) => p.vcc - v - p.rcb * icForIb(m, ib, v), 0, p.vcc);
  const vbe = vbeForIb(m, ib, vce), d = bjt(m, vbe, vce);
  return { ib, vce, vbe, ic: d.ic, ie: d.ie, F: d.F, beta: ib > 0 ? d.ic / ib : 0, region: bjtRegion(m, ib, vbe, vce), pw: vce * d.ic + vbe * ib };
}
export function bjtAxes(p) {
  const imax = niceUp(1.2 * (p.vcc / p.rcb)), vmax = niceUp(1.05 * p.vcc);
  const dib = step125(imax / (5 * p.bf * (1 + vmax / (2 * p.va))));
  return { imax, vmax, dib, ibList: [1, 2, 3, 4, 5].map((n) => n * dib) };
}
export function bjtCurve(p, ib, vmax, N = 200) {
  const m = bjtModel(p), v = [], i = [];
  for (let k = 0; k <= N; k++) { const x = (vmax * k) / N; v.push(x); i.push(icForIb(m, ib, x)); }
  return { ib, v, i };
}
// Gummel plot: Ic and Ib against Vbe at a fixed Vce.
export function bjtGummel(p, vce, v0 = 0.3, v1 = 0.9, N = 200) {
  const m = bjtModel(p), vb = [], ic = [], ib = [];
  for (let k = 0; k <= N; k++) { const x = v0 + ((v1 - v0) * k) / N, d = bjt(m, x, vce); vb.push(x); ic.push(d.ic); ib.push(d.ib); }
  return { vb, ic, ib };
}
// Base current sweep in the circuit.
export function bjtSweep(p, ibMax, N = 120) {
  const ib = [], vce = [], ic = [], pw = [];
  for (let k = 0; k <= N; k++) { const x = (ibMax * k) / N, q = bjtQ(p, x); ib.push(x); vce.push(q.vce); ic.push(q.ic); pw.push(q.pw); }
  return { ib, vce, ic, pw };
}

// ---------------------------------------------------------------- MOSFET switch
// Square gate drive 0 to Vdrive (50 % duty) through Rg; gate capacitances Cgs and Cgd (Miller), drain capacitance Cds,
// resistive load RD from VDD. States: gate voltage vg and drain voltage vd.
//   (Cgs + Cgd)·vg' − Cgd·vd' = (u − vg)/Rg
//   −Cgd·vg' + (Cgd + Cds)·vd' = (VDD − vd)/RD − Id(vg, vd)
export function switchSim(p) {
  const m = mosModel(p), Rg = p.rg, Cgs = p.cgs, Cgd = p.miller ? p.cgd : 0, Cds = CDS, VDD = p.vdd, RD = p.rd, U = p.vdrv;
  const T = 1 / p.fsw, half = T / 2;
  const c11 = Cgs + Cgd, c12 = -Cgd, c22 = Cgd + Cds;
  const tf = Math.min(Rg * Cgs, RD * c22);
  const hMax = half / 800, hFine = Math.min(tf / 50, hMax), hMin = Math.min(tf * 1e-4, hMax);
  const lim = Math.max(1, 0.5 * (VDD + U));
  // Newton on C·y − a·F(y) = r.
  function solve(a, r1, r2, u, g0, d0) {
    let vg = g0, vd = d0;
    for (let it = 0; it < 80; it++) {
      const d = mosfet(m, vg, vd), f1 = (u - vg) / Rg, f2 = (VDD - vd) / RD - d.id;
      const R1 = c11 * vg + c12 * vd - a * f1 - r1, R2 = c12 * vg + c22 * vd - a * f2 - r2;
      const j11 = c11 + a / Rg, j12 = c12, j21 = c12 + a * d.gm, j22 = c22 + a * (1 / RD + d.gds);
      const det = j11 * j22 - j12 * j21;
      let dg = (R1 * j22 - j12 * R2) / det, dd = (j11 * R2 - j21 * R1) / det;
      const s = Math.max(Math.abs(dg), Math.abs(dd)) / lim; if (s > 1) { dg /= s; dd /= s; }
      vg -= dg; vd -= dd;
      if (!Number.isFinite(vg) || !Number.isFinite(vd)) return null;
      if (Math.abs(dg) <= 1e-12 * (1 + Math.abs(vg)) && Math.abs(dd) <= 1e-12 * (1 + Math.abs(vd))) return [vg, vd];
    }
    return null;
  }
  // Two stage L-stable SDIRK (γ = 1 − 1/√2), second order and stiffly accurate: both stages are implicit, so a
  // stiff drain node never overshoots the way a trapezoid stage can.
  const G = 1 - Math.SQRT1_2, W = (1 - G) / G;
  function sdirk(vg, vd, h, u) {
    const q0g = c11 * vg + c12 * vd, q0d = c12 * vg + c22 * vd;
    const y = solve(G * h, q0g, q0d, u, vg, vd);
    if (!y) return null;
    const q1g = c11 * y[0] + c12 * y[1], q1d = c12 * y[0] + c22 * y[1];
    return solve(G * h, q0g + W * (q1g - q0g), q0d + W * (q1d - q0d), u, y[0], y[1]);
  }
  // One step of size h, split in two (recursively) when Newton fails, when either voltage moves more than 0.2 % of the
  // supply span or when the drain voltage jumps from positive to negative, so fast edges get as many steps as they need.
  const dvMax = 0.002 * (VDD + U + 1), zTol = 1e-6 * Math.max(VDD, 1);
  function adv(vg, vd, h, u, depth = 0) {
    const y = sdirk(vg, vd, h, u);
    if (depth > 30 || (y && Math.abs(y[0] - vg) <= dvMax && Math.abs(y[1] - vd) <= dvMax && !(vd > zTol && y[1] < -zTol))) return y || [vg, vd];
    const a = adv(vg, vd, h / 2, u, depth + 1);
    return adv(a[0], a[1], h / 2, u, depth + 1);
  }
  let rec, vg = 0, vd = VDD, cycles = 0, periodic = false;
  for (let cyc = 0; cyc < 8; cyc++) {
    rec = { t: [], vg: [], vd: [], id: [], ig: [], u: [] };
    const g0 = vg, d0 = vd;
    for (const [t0, u] of [[0, U], [half, 0]]) {
      let t = 0;
      const push = () => { const d = mosfet(m, vg, vd); rec.t.push(t0 + t); rec.vg.push(vg); rec.vd.push(vd); rec.id.push(d.id); rec.ig.push((u - vg) / Rg); rec.u.push(u); };
      push();
      while (t < half * (1 - 1e-12)) {
        // Geometric start after each edge, fine steps for 8 time constants, then steps growing with time.
        let h = t < 8 * tf ? Math.min(hFine, Math.max(hMin, 0.01 * t)) : Math.max(hFine, 0.008 * t);
        h = Math.min(h, hMax, half - t);
        [vg, vd] = adv(vg, vd, h, u);
        t += h; push();
      }
    }
    cycles = cyc + 1;
    if (Math.abs(vg - g0) <= 1e-7 * Math.max(U, 1) && Math.abs(vd - d0) <= 1e-7 * Math.max(VDD, 1)) { periodic = true; break; }
  }
  rec.p = rec.vd.map((v, i) => v * rec.id[i]);
  return { rec, T, half, cycles, periodic, Cgd, Cds, meas: switchMeasure(p, rec, half, Cgd) };
}

// First time after index i0 (up to i1) where arr crosses level, with linear interpolation; NaN when it never does.
function crossing(t, arr, level, i0, i1, rising) {
  for (let i = i0 + 1; i <= i1; i++) {
    const a = arr[i - 1], b = arr[i];
    if (rising ? a < level && b >= level : a > level && b <= level) return t[i - 1] + ((level - a) / (b - a)) * (t[i] - t[i - 1]);
  }
  return NaN;
}
function trapz(t, y, i0, i1) { let s = 0; for (let i = i0 + 1; i <= i1; i++) s += 0.5 * (y[i] + y[i - 1]) * (t[i] - t[i - 1]); return s; }

function switchMeasure(p, rec, half, Cgd) {
  const { t, vg, vd, id, ig } = rec, n = t.length, U = p.vdrv, VDD = p.vdd;
  const iMid = t.findIndex((x, i) => i > 0 && x >= half && rec.u[i] === 0); // first sample of the off half
  const iOnEnd = iMid - 1, iEnd = n - 1;
  const vdOn = vd[iOnEnd], idOn = id[iOnEnd], vdOff = vd[iEnd], vgOnEnd = vg[iOnEnd], vgOffEnd = vg[iEnd];
  const at = (frac, i0, i1) => { const tt = t[i0] + frac * (t[i1] - t[i0]); let k = i0; while (k < i1 && t[k] < tt) k++; return k; };
  const kOn = at(0.8, 0, iOnEnd), kOff = at(0.8, iMid, iEnd);
  const tolG = 1e-5 * Math.max(U, 1), tolD = 1e-6 * Math.max(VDD, 1);
  const settledOn = Math.abs(vgOnEnd - U) <= tolG && Math.abs(vd[iOnEnd] - vd[kOn]) <= tolD;
  const settledOff = Math.abs(vgOffEnd) <= tolG && Math.abs(vd[iEnd] - vd[kOff]) <= tolD;
  const swing = vdOff - vdOn, switches = swing > 0.02 * VDD;
  const lvl = (f) => vdOn + f * swing;
  const tTh = U > p.vth ? crossing(t, vg, p.vth, 0, iOnEnd, true) : NaN;
  const g10 = crossing(t, vg, 0.1 * U, 0, iOnEnd, true), g90 = crossing(t, vg, 0.9 * U, 0, iOnEnd, true);
  const gf90 = crossing(t, vg, 0.9 * U, iMid, iEnd, false);
  const r = { vdOn, idOn, vdOff, settledOn, settledOff, switches, swing, tTh, gRise: g90 - g10, g10 };
  if (switches) {
    const on90 = crossing(t, vd, lvl(0.9), 0, iOnEnd, false), on10 = crossing(t, vd, lvl(0.1), 0, iOnEnd, false);
    const off10 = crossing(t, vd, lvl(0.1), iMid, iEnd, true), off90 = crossing(t, vd, lvl(0.9), iMid, iEnd, true);
    Object.assign(r, { tdOn: on90 - g10, tr: on10 - on90, tdOff: off10 - gf90, tf: off90 - off10, on90, on10, off10, off90 });
  }
  // Settling points of each edge (drain within 1 % of the swing of its final value) for the zoom views and edge energies.
  const settleIdx = (i0, i1, vEnd) => { const band = 0.01 * Math.max(Math.abs(swing), 1e-3 * VDD); let k = i1; while (k > i0 && Math.abs(vd[k] - vEnd) <= band && Math.abs(vg[k] - vg[i1]) <= 0.01 * Math.max(U, 1e-3)) k--; return Math.min(i1, k + 1); };
  const sOn = settleIdx(0, iOnEnd, vdOn), sOff = settleIdx(iMid, iEnd, vdOff);
  r.tOnSettle = t[sOn]; r.tOffSettle = t[sOff] - half;
  const pw = rec.vd.map((v, i) => v * id[i]);
  const T = 2 * half, eTot = trapz(t, pw, 0, iOnEnd) + trapz(t, pw, iMid, iEnd);
  r.eOn = trapz(t, pw, 0, sOn); // energy from the edge to the settling point
  r.eOff = trapz(t, pw, iMid, sOff);
  r.pAvg = eTot / T;
  r.pCond = (vdOn * idOn * (half - t[sOn])) / T;
  r.pSw = Math.max(0, r.pAvg - r.pCond);
  r.qg = trapz(t, ig, 0, iOnEnd);
  r.pDrv = (U * r.qg) / T;
  r.pPeak = Math.max(...pw);
  r.iMid = iMid;
  return r;
}

// Exact turn-on delay to Vth while the MOSFET is still off: the gate and drain then form a linear two capacitor RC
// network, solved with its two time constants (roots of a quadratic). Starts from the settled off state.
export function switchDelayTheory(p) {
  const Rg = p.rg, Cgs = p.cgs, Cgd = p.miller ? p.cgd : 0, Cds = CDS, RD = p.rd, U = p.vdrv, half = 0.5 / p.fsw;
  if (!(U > p.vth)) return NaN;
  const c11 = Cgs + Cgd, c22 = Cgd + Cds, det = c11 * c22 - Cgd * Cgd;
  const a = det, b = c11 / RD + c22 / Rg, c = 1 / (Rg * RD);
  const q = -0.5 * (b + Math.sqrt(Math.max(0, b * b - 4 * a * c))), s1 = q / a, s2 = c / q;
  const E0 = -U, E1 = ((U / Rg) * c22) / det;
  let eg;
  if (Math.abs(s1 - s2) <= 1e-9 * Math.abs(s1)) { const s = 0.5 * (s1 + s2); eg = (t) => (E0 + (E1 - s * E0) * t) * Math.exp(s * t); }
  else { const A1 = (E1 - E0 * s2) / (s1 - s2), A2 = E0 - A1; eg = (t) => A1 * Math.exp(s1 * t) + A2 * Math.exp(s2 * t); }
  const f = (t) => U + eg(t) - p.vth;
  if (f(half) < 0) return NaN;
  return root(f, 0, half, 1e-15);
}

// ---------------------------------------------------------------- Common emitter amplifier
// Voltage divider bias R1 (to VCC) and R2, collector resistor RC, emitter resistor RE with an optional bypass capacitor
// CE, load RL through an output coupling capacitor, and an ideal sine source through an input coupling capacitor.
// The capacitors are large: they keep their DC voltages and are short circuits at the signal frequency.
export function ceDC(p) {
  const m = bjtModel(p), { vcc, r1, r2, rc, re } = p;
  const vth = (vcc * r2) / (r1 + r2), rth = par(r1, r2);
  const vcOf = (vb, ve) => root((vc) => (vcc - vc) / rc - bjt(m, vb - ve, vc - ve).ic, Math.min(-2, ve - 2), Math.max(vcc, vb) + 2);
  const veOf = (vb) => root((ve) => bjt(m, vb - ve, vcOf(vb, ve) - ve).ie - ve / re, Math.min(-1, vb - 1), Math.max(1, vb + 1));
  const vb = root((x) => { const ve = veOf(x); return (vth - x) / rth - bjt(m, x - ve, vcOf(x, ve) - ve).ib; }, -1, vcc + 1);
  const ve = veOf(vb), vc = vcOf(vb, ve), d = bjt(m, vb - ve, vc - ve);
  const vbe = vb - ve, vce = vc - ve;
  return { vth, rth, vb, ve, vc, vbe, vce, ic: d.ic, ib: d.ib, ie: d.ie, F: d.F, re_: d.ic > 0 ? VT / d.ic : Infinity, sat: Math.exp(-vce / VT), m };
}

// Large signal: collector (and emitter, without the bypass capacitor) voltages for a base voltage vb.
export function ceSolve(p, dc, vb) {
  const m = dc.m, { vcc, rc, rl, re } = p, vcq = dc.vc;
  const vcOf = (ve) => root((vc) => (vcc - vc) / rc - (vc - vcq) / rl - bjt(m, vb - ve, vc - ve).ic, Math.min(-2, ve - 2), Math.max(vcc, vb) + 2);
  const ve = p.byp ? dc.ve : root((x) => bjt(m, vb - x, vcOf(x) - x).ie - x / re, Math.min(-1, vb - 1), Math.max(1, vb + 1));
  const vc = vcOf(ve);
  const ic = (vcc - vc) / rc - (vc - vcq) / rl; // collector current from the resistors (KCL)
  return { vb, ve, vc, vout: vc - vcq, ic, vbe: vb - ve, vce: vc - ve };
}

// Hybrid-π small signal gain from base to output, with gm = IC/VT, rπ = VT/IB, ro = (VA + VCE)/IC and the unbypassed
// emitter resistance. Solved exactly as a linear two node circuit.
export function ceHybridPi(p, dc) {
  const gm = dc.ic / VT, rpi = VT / dc.ib, ro = (p.va + dc.vce) / dc.ic, RLp = par(p.rc, p.rl), REu = p.byp ? 0 : p.re;
  let av;
  if (REu === 0) av = -gm * par(RLp, ro);
  else {
    // Node e: (1 − ve)/rπ + gm(1 − ve) + (vc − ve)/ro − ve/REu = 0; node c: gm(1 − ve) + (vc − ve)/ro + vc/RLp = 0
    const a11 = -(1 / rpi + gm + 1 / ro + 1 / REu), a12 = 1 / ro, b1 = -(1 / rpi + gm);
    const a21 = -(gm + 1 / ro), a22 = 1 / ro + 1 / RLp, b2 = -gm;
    const det = a11 * a22 - a12 * a21;
    av = (a11 * b2 - a21 * b1) / det;
  }
  return { gm, rpi, ro, RLp, REu, av, avSimple: -RLp / (VT / dc.ic + REu) };
}

// Everything the CE mode shows: DC bias, one period of the large signal response, the measured gain, clipping.
export function ceAmp(p, N = 160) {
  const dc = ceDC(p), A = p.vin, w = [];
  for (let k = 0; k < N; k++) w.push(ceSolve(p, dc, dc.vb + A * Math.sin((2 * Math.PI * k) / N)));
  const vout = w.map((s) => s.vout), ic = w.map((s) => s.ic), vce = w.map((s) => s.vce), vbe = w.map((s) => s.vbe);
  // Fourier coefficients of the output (harmonics 1 to 9).
  const harm = [];
  for (let h = 1; h <= 9; h++) { let a = 0, b = 0; for (let k = 0; k < N; k++) { const th = (2 * Math.PI * h * k) / N; a += vout[k] * Math.sin(th); b += vout[k] * Math.cos(th); } harm.push({ a: (2 * a) / N, b: (2 * b) / N, mag: (2 * Math.hypot(a, b)) / N }); }
  const f1 = harm[0], gain = f1.mag / A * (f1.a < 0 ? -1 : 1);
  const thd = f1.mag > 0 ? Math.sqrt(harm.slice(1).reduce((s, h) => s + h.mag * h.mag, 0)) / f1.mag : 0;
  const minVce = Math.min(...vce), minIc = Math.min(...ic);
  const x = (Math.max(...vbe) - Math.min(...vbe)) / 2 / VT;
  const hp = ceHybridPi(p, dc);
  // Small signal slope of the full nonlinear circuit at the Q point.
  const dlt = 2e-5, slope = (ceSolve(p, dc, dc.vb + dlt).vout - ceSolve(p, dc, dc.vb - dlt).vout) / (2 * dlt);
  // Clip levels: cutoff (transistor fully off) and the edge of saturation (reverse injection 1 % of forward).
  const cut = ceSolve(p, dc, dc.vb - p.vcc - 2).vout;
  const satAt = (v) => Math.exp(-ceSolve(p, dc, dc.vb + v).vce / VT) - 0.01;
  let satV = NaN, satOut = NaN;
  if (satAt(0) < 0) { let hi = 0.01; while (satAt(hi) < 0 && hi < 4 * p.vcc) hi *= 2; if (satAt(hi) >= 0) { satV = root(satAt, 0, hi); satOut = ceSolve(p, dc, dc.vb + satV).vout; } }
  else { satV = 0; satOut = 0; }
  const swing = Number.isFinite(satOut) ? Math.min(Math.abs(cut), Math.abs(satOut)) : Math.abs(cut);
  const flags = { sat: minVce < VT * Math.log(50), cut: minIc < 0.1 * dc.ic, qsat: dc.sat > 1e-3, qcut: dc.ic < 1e-6 };
  return { dc, hp, w, vout, ic, vce, vbe, harm, gain, thd, x, slope, cut, satV, satOut, swing, flags, N };
}

// DC transfer: output against a slowly changing input around the Q point.
export function ceTransfer(p, dc, range, N = 120) {
  const x = [], y = [];
  for (let k = 0; k <= N; k++) { const v = -range + (2 * range * k) / N; x.push(v); y.push(ceSolve(p, dc, dc.vb + v).vout); }
  return { x, y };
}
export function ceRange(p, a) {
  const av = Math.abs(a.hp.av) || 1;
  return Math.min(niceUp(p.vcc), niceUp(Math.max(1.5 * p.vcc / av, 0.25, 1.2 * p.vin)));
}

// ---------------------------------------------------------------- Common source amplifier
// N-channel enhancement MOSFET with a gate divider R1 (to VDD) and R2, drain resistor RD, source resistor RS with an
// optional bypass capacitor CS, load RL through an output coupling capacitor, and an ideal sine source through an
// input coupling capacitor. The gate draws no current, so the gate sits at VG = VDD·R2/(R1 + R2) plus the signal.
// The MOSFET is symmetric: when the drain falls below the source, the two swap roles (only at extreme settings).
export function mosSym(m, vgs, vds) {
  if (vds >= 0) return mosfet(m, vgs, vds).id;
  return -mosfet(m, vgs - vds, -vds).id;
}
// Drain voltage for given gate and source voltages, with RL to the quiescent drain voltage vdq (rl = Infinity at DC).
function csDrain(p, m, vg, vs, vdq, rl) {
  const gl = Number.isFinite(rl) ? 1 / rl : 0;
  const f = (vd) => (p.vdd - vd) / p.rdc - (vd - vdq) * gl - mosSym(m, vg - vs, vd - vs);
  return root(f, Math.min(vs, vdq, 0) - 1e-9, Math.max(p.vdd, vs) + 1e-9);
}
function csNodes(p, m, vg, vdq, rl, vsFixed) {
  const vs = Number.isFinite(vsFixed) ? vsFixed : root((x) => mosSym(m, vg - x, csDrain(p, m, vg, x, vdq, rl) - x) - x / p.rs, Math.min(0, vg), Math.max(0, vg));
  const vd = csDrain(p, m, vg, vs, vdq, rl);
  return { vg, vs, vd, id: mosSym(m, vg - vs, vd - vs) };
}
export function csDC(p) {
  const m = mosModel(p), vgq = (p.vdd * p.g2) / (p.g1 + p.g2), rg = par(p.g1, p.g2);
  const n = csNodes(p, m, vgq, 0, Infinity, NaN);
  const vgs = n.vg - n.vs, vds = n.vd - n.vs, d = mosfet(m, vgs, Math.max(vds, 0));
  return { m, vgq, rg, vg: n.vg, vs: n.vs, vd: n.vd, id: n.id, vgs, vds, vov: vgs - p.vth, region: mosRegion(m, vgs, vds), gm: d.gm, gds: d.gds };
}
export function csSolve(p, dc, vg) {
  const n = csNodes(p, dc.m, vg, dc.vd, p.rl, p.bys ? dc.vs : NaN);
  const id = (p.vdd - n.vd) / p.rdc - (n.vd - dc.vd) / p.rl; // drain current from the resistors (KCL)
  return { vg, vs: n.vs, vd: n.vd, vout: n.vd - dc.vd, id, vgs: vg - n.vs, vds: n.vd - n.vs };
}
// Small signal model at the Q point: gm = k·Vov·(1 + λVDS), ro = (1/λ + VDS)/Id, no body effect (three terminal MOSFET).
export function csSmall(p, dc) {
  const gm = p.kn * dc.vov * (1 + p.lam * dc.vds), ro = p.lam > 0 ? (1 / p.lam + dc.vds) / dc.id : Infinity;
  const RDL = par(p.rdc, p.rl), RSu = p.bys ? 0 : p.rs;
  const av = Number.isFinite(ro) ? (-gm * ro * RDL) / (ro + RDL + RSu + gm * ro * RSu) : (-gm * RDL) / (1 + gm * RSu);
  return { gm, ro, RDL, RSu, av, avSimple: (-gm * RDL) / (1 + gm * RSu) };
}
export function csAmp(p, N = 160) {
  const dc = csDC(p), A = p.vin, w = [];
  for (let k = 0; k < N; k++) w.push(csSolve(p, dc, dc.vgq + A * Math.sin((2 * Math.PI * k) / N)));
  const vout = w.map((s) => s.vout), id = w.map((s) => s.id), vds = w.map((s) => s.vds), vgs = w.map((s) => s.vgs);
  const harm = [];
  for (let h = 1; h <= 9; h++) { let a = 0, b = 0; for (let k = 0; k < N; k++) { const th = (2 * Math.PI * h * k) / N; a += vout[k] * Math.sin(th); b += vout[k] * Math.cos(th); } harm.push({ a: (2 * a) / N, b: (2 * b) / N, mag: (2 * Math.hypot(a, b)) / N }); }
  const f1 = harm[0], gain = (f1.mag / A) * (f1.a < 0 ? -1 : 1);
  const thd = f1.mag > 0 ? Math.sqrt(harm.slice(1).reduce((s, x) => s + x.mag * x.mag, 0)) / f1.mag : 0;
  const sm = csSmall(p, dc);
  const dlt = 1e-3 * Math.max(dc.vov, 1e-3), slope = (csSolve(p, dc, dc.vgq + dlt).vout - csSolve(p, dc, dc.vgq - dlt).vout) / (2 * dlt);
  const cut = csSolve(p, dc, dc.vgq - p.vdd - 2).vout;
  // Edge of the triode region: VDS = VGS − Vth.
  const triAt = (v) => { const s = csSolve(p, dc, dc.vgq + v); return s.vgs - p.vth - s.vds; };
  let satV = NaN, satOut = NaN;
  if (triAt(0) < 0) { let hi = 0.01; while (triAt(hi) < 0 && hi < 4 * p.vdd) hi *= 2; if (triAt(hi) >= 0) { satV = root(triAt, 0, hi); satOut = csSolve(p, dc, dc.vgq + satV).vout; } }
  else { satV = 0; satOut = 0; }
  const swing = Number.isFinite(satOut) ? Math.min(Math.abs(cut), Math.abs(satOut)) : Math.abs(cut);
  const tri = w.map((s) => s.vgs - p.vth - s.vds);
  const flags = { sat: Math.max(...tri) > 0, cut: Math.min(...id) < 0.1 * dc.id, qsat: dc.region === 'triode', qcut: dc.region === 'cutoff' || dc.id < 1e-9 };
  const x = (Math.max(...vgs) - Math.min(...vgs)) / 2 / Math.max(dc.vov, 1e-12);
  return { dc, sm, w, vout, id, vds, vgs, harm, gain, thd, x, slope, cut, satV, satOut, swing, flags, N };
}
export function csTransfer(p, dc, range, N = 120) {
  const x = [], y = [];
  for (let k = 0; k <= N; k++) { const v = -range + (2 * range * k) / N; x.push(v); y.push(csSolve(p, dc, dc.vgq + v).vout); }
  return { x, y };
}
export function csRange(p, a) {
  const av = Math.abs(a.sm.av) || 1;
  return Math.min(niceUp(p.vdd), niceUp(Math.max((1.5 * p.vdd) / av, 0.25, 1.2 * p.vin)));
}

// ---------------------------------------------------------------- Power amplifier output stages
// Split supply ±VCC, load RL to ground, ideal sine drive. Transistors are the Ebers-Moll model above; the PNP is its
// mirror image with the same βF, VA and Is.
//   Class A:  NPN emitter follower from +VCC with a constant current sink I to −VCC (0.2 V compliance).
//   Class B:  complementary NPN and PNP emitter followers, both bases at the input voltage (no bias).
//   Class AB: the same pair with a bias voltage VBB between the bases, set so each transistor idles at IQ.
// The base of each transistor is driven by the ideal source (plus its bias), so the base current comes from the source.
export const SINK_V = 0.2; // compliance voltage of the class A current sink, V
export const sinkI = (p, vo) => p.ia * Math.min(1, Math.max(0, (vo + p.vcc) / SINK_V));
const vbeForIe = (m, ie, vce) => root((v) => bjt(m, v, vce).ie - ie, -1, 1.6);
export function paBias(p) {
  const m = bjtModel(p);
  if (p.cls === 'A') return { m, vb0: vbeForIe(m, p.ia, p.vcc), vbb: 0 };
  if (p.cls === 'AB') return { m, vb0: 0, vbb: 2 * vbeForIe(m, p.iq, p.vcc) };
  return { m, vb0: 0, vbb: 0 };
}
// Output voltage and every branch current for an input vin (the signal part of the drive).
export function paSolve(p, b, vin) {
  const m = b.m, V = p.vcc, RL = p.rlp;
  if (p.cls === 'A') {
    const vb = b.vb0 + vin;
    const vo = root((x) => bjt(m, vb - x, V - x).ie - x / RL - sinkI(p, x), Math.min(-V, vb) - 2, Math.max(V, vb) + 2);
    const d = bjt(m, vb - vo, V - vo), is = sinkI(p, vo);
    return { vin, vo, vbn: vb, icn: d.ic, ibn: d.ib, ien: d.ie, icp: 0, ibp: 0, iep: 0, isk: is,
      pn: (V - vo) * d.ic + (vb - vo) * d.ib, pp: 0, psk: (vo + V) * is, ps: V * d.ic + V * is, pdrv: vb * d.ib, pl: (vo * vo) / RL };
  }
  const vbn = vin + b.vbb / 2, vbp = vin - b.vbb / 2;
  const f = (x) => bjt(m, vbn - x, V - x).ie - bjt(m, x - vbp, x + V).ie - x / RL;
  const vo = root(f, Math.min(vbp, -V) - 2, Math.max(vbn, V) + 2);
  const n = bjt(m, vbn - vo, V - vo), q = bjt(m, vo - vbp, vo + V);
  // PNP: emitter current q.ie flows in at the emitter (from the output node), out at the collector (to −VCC) and the base.
  return { vin, vo, vbn, vbp, icn: n.ic, ibn: n.ib, ien: n.ie, icp: q.ic, ibp: q.ib, iep: q.ie, isk: 0,
    pn: (V - vo) * n.ic + (vbn - vo) * n.ib, pp: (vo + V) * q.ic + (vo - vbp) * q.ib, psk: 0,
    ps: V * n.ic + V * q.ic, pdrv: vbn * n.ib - vbp * q.ib, pl: (vo * vo) / RL };
}
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
// One period of the stage at drive amplitude vpk: waveforms, average powers, efficiency, distortion, conduction.
export function paRun(p, b, vpk, N = 128) {
  const w = [];
  for (let k = 0; k < N; k++) w.push(paSolve(p, b, vpk * Math.sin((2 * Math.PI * k) / N)));
  const vo = w.map((s) => s.vo);
  let a1 = 0, b1 = 0; const harm = [];
  for (let h = 1; h <= 9; h++) { let a = 0, c = 0; for (let k = 0; k < N; k++) { const th = (2 * Math.PI * h * k) / N; a += vo[k] * Math.sin(th); c += vo[k] * Math.cos(th); } harm.push((2 * Math.hypot(a, c)) / N); if (h === 1) { a1 = (2 * a) / N; b1 = (2 * c) / N; } }
  const v1 = harm[0], thd = v1 > 0 ? Math.sqrt(harm.slice(1).reduce((s, x) => s + x * x, 0)) / v1 : 0;
  const P = { pl: mean(w.map((s) => s.pl)), ps: mean(w.map((s) => s.ps)), pn: mean(w.map((s) => s.pn)), pp: mean(w.map((s) => s.pp)), psk: mean(w.map((s) => s.psk)), pdrv: mean(w.map((s) => s.pdrv)) };
  P.pq = P.pn + P.pp;
  const eff = P.ps > 0 ? P.pl / P.ps : 0;
  // Conduction angle: the part of the period where a transistor carries more than 1 % of its peak collector current
  // or 1 mA, whichever is less (so an idling class AB pair counts as conducting).
  const cond = (arr) => { const pk = Math.max(...arr); if (!(pk > 0)) return 0; const th = Math.min(0.01 * pk, 1e-3); return (360 * arr.filter((x) => x > th).length) / N; };
  const icn = w.map((s) => s.icn), icp = w.map((s) => s.icp);
  return { w, vo, v1, a1, b1, thd, harm, ...P, eff, condN: cond(icn), condP: p.cls === 'A' ? NaN : cond(icp), vmax: Math.max(...vo), vmin: Math.min(...vo), N };
}
export function paAmp(p, N = 128) {
  const b = paBias(p), r = paRun(p, b, p.drv * p.vcc, N), q = paSolve(p, b, 0);
  const dl = 1e-5, slope = (paSolve(p, b, dl).vo - paSolve(p, b, -dl).vo) / (2 * dl);
  return { b, r, q, slope };
}
// Transfer curve: output against a slowly changing input.
export function paTransfer(p, b, range, N = 160) {
  const x = [], y = [];
  for (let k = 0; k <= N; k++) { const v = -range + (2 * range * k) / N; x.push(v); y.push(paSolve(p, b, v).vo); }
  return { x, y };
}
// Powers and efficiency against the drive amplitude, from 0 to VCC.
export function paSweep(p, b, M = 40, N = 64) {
  const amp = [], pl = [], ps = [], pq = [], eff = [], vo = [], pdrv = [];
  for (let k = 0; k <= M; k++) { const a = (p.vcc * k) / M, r = paRun(p, b, a, N); amp.push(a); pl.push(r.pl); ps.push(r.ps); pq.push(r.pq + r.psk); eff.push(r.eff); vo.push(r.v1); pdrv.push(r.pdrv); }
  return { amp, pl, ps, pq, eff, vo, pdrv };
}

// ---------------------------------------------------------------- Theory vs simulated
function rowMaker(rows) {
  return (name, theory, sim, unit, tol, floor, note) => {
    const err = note ? 0 : (Math.abs(sim - theory) / Math.max(Math.abs(theory), floor)) * 100;
    rows.push({ name, theory, sim, unit, tol, err, pass: note ? true : err <= tol, note });
  };
}
const deriv = (f, x, h) => (f(x + h) - f(x - h)) / (2 * h);

export function accuracy(p) {
  const rows = [], row = rowMaker(rows), mode = p.mode || 'mosfet';
  if (mode === 'mosfet') {
    const q = mosQ(p), th = mosQTheory(p), m = mosModel(p), iFloor = 1e-9 * (p.vdd / p.rd);
    row('KVL: VDD = Id·RD + Vds', p.vdd, q.id * p.rd + q.vds, 'V', 0.001, 1e-6);
    const form = th.region === 'saturation' ? 'Id, saturation closed form' : th.region === 'triode' ? (p.lam ? 'Id, triode closed form (cubic)' : 'Id, triode closed form (quadratic)') : 'Id = 0 below Vth (cutoff)';
    row(form, th.id, q.id, 'A', 0.01, iFloor);
    row('Vds = VDD − Id·RD (closed form)', th.vds, q.vds, 'V', 0.01, 1e-6);
    if (q.region === 'cutoff') row('gm = ∂Id/∂Vgs', NaN, NaN, 'S', 0.5, 1, 'cut');
    else {
      const gmT = q.region === 'saturation' ? p.kn * q.vov * (1 + p.lam * q.vds) : p.kn * q.vds * (1 + p.lam * q.vds);
      const h = 1e-5 * Math.max(q.vov, 1e-3);
      const gmS = Math.min(q.vov, Math.abs(q.vov - q.vds)) > 2 * h ? deriv((v) => mosfet(m, v, q.vds).id, p.vgs, h) : NaN;
      if (Number.isFinite(gmS)) row(q.region === 'saturation' ? 'gm = k·(Vgs − Vth)·(1 + λVds)' : 'gm = k·Vds·(1 + λVds) (triode)', gmT, gmS, 'S', 0.1, 1e-12);
      else row('gm = ∂Id/∂Vgs', NaN, NaN, 'S', 0.1, 1, 'edge');
      if (q.region === 'saturation' && p.lam === 0) row('ro = (1/λ + Vds)/Id', NaN, NaN, 'Ω', 0.1, 1, 'lam0');
      else {
        const roT = q.region === 'saturation' ? (1 / p.lam + q.vds) / q.id : 1 / (p.kn * (q.vov - q.vds) * (1 + p.lam * q.vds) + p.kn * p.lam * (q.vov * q.vds - 0.5 * q.vds * q.vds));
        const hd = 1e-5 * Math.max(q.vds, 1e-3);
        const okD = Math.abs(q.vds - q.vov) > 2 * hd && q.vds > 2 * hd;
        if (okD) row(q.region === 'saturation' ? 'ro = (1/λ + Vds)/Id' : 'ro = 1/(∂Id/∂Vds), triode', roT, 1 / deriv((v) => mosfet(m, p.vgs, v).id, q.vds, hd), 'Ω', 0.1, 1e-9);
        else row('ro = 1/(∂Id/∂Vds)', NaN, NaN, 'Ω', 0.1, 1, 'edge');
      }
    }
    return { rows, q, th };
  }
  if (mode === 'bjt') {
    const q = bjtQ(p), m = bjtModel(p), iFloor = 1e-9 * (p.vcc / p.rcb);
    row('KVL: VCC = Ic·RC + Vce', p.vcc, q.ic * p.rcb + q.vce, 'V', 0.001, 1e-6);
    if (q.region === 'active') {
      row('Ic = βF·Ib·(1 + Vce/VA)', p.bf * q.ib * (1 + q.vce / p.va), q.ic, 'A', 0.01, iFloor);
      row('Vbe = VT·ln(βF·Ib/Is + 1)', VT * Math.log1p((p.bf * q.ib) / m.Is), q.vbe, 'V', 0.01, 1e-6);
      const gmS = deriv((v) => bjt(m, v, q.vce).ic, q.vbe, 1e-5);
      row('gm = Ic/VT', q.ic / VT, gmS, 'S', 0.1, 1e-12);
      const hv = 1e-4 * Math.max(q.vce, 0.01), dIc = deriv((v) => icForIb(m, q.ib, v), q.vce, hv);
      row('ro = (VA + Vce)/Ic', (p.va + q.vce) / q.ic, 1 / dIc, 'Ω', 0.1, 1e-9);
    } else if (q.region === 'saturation') {
      const x = q.ic / q.ib, F = q.F;
      if (x < 0.98 * F * p.bf && x > 0) {
        const vsat = VT * Math.log((p.bf * (1 + F * m.br + x)) / (m.br * (F * p.bf - x)));
        row('Vce(sat), Ebers-Moll with forced β = Ic/Ib', vsat, q.vce, 'V', 0.1, 1e-4);
      } else row('Vce(sat), Ebers-Moll', NaN, NaN, 'V', 0.1, 1, 'edge');
      row('Ic = βF·Ib·(1 + Vce/VA)', NaN, NaN, 'A', 0.01, 1, 'satq');
    } else {
      // No base current: only the leakage ICEO of the Ebers-Moll model flows.
      row('Leakage ICEO = Is·[(βF/βR + 1)·(1 + Vce/VA) + 1/βR]', m.Is * ((p.bf / m.br + 1) * (1 + q.vce / p.va) + 1 / m.br), q.ic, 'A', 0.1, 1e-18);
      row('Vbe = VT·ln(βF·Ib/Is + 1)', NaN, NaN, 'V', 0.01, 1, 'cut');
    }
    return { rows, q };
  }
  if (mode === 'switch') {
    const s = switchSim(p), r = s.meas, q = mosQ(p, p.vdrv);
    if (r.settledOn) row('On Vds = load line Q at Vdrive', q.vds, r.vdOn, 'V', 0.05, 1e-3 * p.vdd);
    else row('On Vds = load line Q at Vdrive', NaN, NaN, 'V', 0.05, 1, 'settle');
    if (r.settledOff) row('Off Vds = VDD', p.vdd, r.vdOff, 'V', 0.01, 1e-3);
    else row('Off Vds = VDD', NaN, NaN, 'V', 0.01, 1, 'settle');
    const ok0 = r.settledOff; // the on edge starts from the settled off state
    const tdT = switchDelayTheory(p);
    if (!(p.vdrv > p.vth)) row('Delay to Vth (RC network)', NaN, NaN, 's', 0.5, 1, 'noon');
    else if (!ok0 || !Number.isFinite(tdT) || !Number.isFinite(r.tTh)) row('Delay to Vth (RC network)', NaN, NaN, 's', 0.5, 1, 'settle');
    else row('Delay to Vth (RC network)', tdT, r.tTh, 's', 0.5, 1e-15);
    if (s.Cgd > 0) row('Gate 10-90 % = 2.197·Rg·Cgs', NaN, NaN, 's', 0.5, 1, 'miller');
    else if (!ok0 || !Number.isFinite(r.gRise)) row('Gate 10-90 % = 2.197·Rg·Cgs', NaN, NaN, 's', 0.5, 1, 'settle');
    else row('Gate 10-90 % = 2.197·Rg·Cgs', Math.log(9) * p.rg * p.cgs, r.gRise, 's', 0.5, 1e-15);
    if (r.settledOn && r.settledOff && p.vdrv > 0) {
      const qg = p.cgs * p.vdrv + s.Cgd * (p.vdrv + p.vdd - r.vdOn);
      row('Drive power = Qg·Vdrive·f', qg * p.vdrv * p.fsw, r.pDrv, 'W', 0.5, 1e-15);
    } else row('Drive power = Qg·Vdrive·f', NaN, NaN, 'W', 0.5, 1, p.vdrv > 0 ? 'settle' : 'nodrive');
    return { rows, s, q };
  }
  if (mode === 'cs') {
    const a = csAmp(p), dc = a.dc, sm = a.sm;
    row('KVL: VDD = Id·(RD + RS) + VDS', p.vdd, dc.id * (p.rdc + p.rs) + dc.vds, 'V', 0.001, 1e-6);
    if (dc.region === 'saturation') {
      // Square law bias with RS: Id = a·(c − Id·RS)², a = (k/2)(1 + λVDS), c = VG − Vth; the smaller root, rationalised.
      const aa = 0.5 * p.kn * (1 + p.lam * dc.vds), c = dc.vgq - p.vth, u = 2 * aa * c * p.rs;
      row('Bias: Id = (k/2)(VG − Id·RS − Vth)²(1 + λVDS)', (2 * aa * c * c) / (1 + u + Math.sqrt(1 + 2 * u)), dc.id, 'A', 0.01, 1e-12);
      row('Small signal gain, gm and ro model', sm.av, a.slope, '', 0.1, 1e-6);
      if (a.flags.sat || a.flags.cut) row('Gain at your input (fundamental)', NaN, NaN, '', 3, 1, 'clip');
      else if (a.x > 0.2) row('Gain at your input (fundamental)', NaN, NaN, '', 3, 1, 'large');
      else row('Gain at your input (fundamental)', sm.av, a.gain, '', 3, 1e-6);
    } else {
      const why = dc.region === 'cutoff' ? 'cut' : 'tri';
      row('Bias: Id = (k/2)(VG − Id·RS − Vth)²(1 + λVDS)', NaN, NaN, 'A', 0.01, 1, why);
      row('Small signal gain, gm and ro model', NaN, NaN, '', 0.1, 1, why);
    }
    row('Cutoff clip level = Id·(RD‖RL)', dc.id * par(p.rdc, p.rl), a.cut, 'V', 0.01, 1e-4);
    return { rows, a };
  }
  if (mode === 'pa') {
    const a = paAmp(p), r = a.r, b = a.b, m = b.m, V = p.vcc, RL = p.rlp, w = r.w[r.N / 4], vpk = p.drv * V;
    row('Power balance: PS + Pdrive = PL + losses', r.ps + r.pdrv, r.pl + r.pq + r.psk, 'W', 0.01, 1e-9);
    if (p.cls === 'AB') {
      const F = 1 + V / p.va;
      row('Bias VBB = 2·VT·ln(IQ/(Is·(1 + VCC/VA + 1/βF)) + 1)', 2 * VT * Math.log1p(p.iq / (m.Is * (F + 1 / p.bf))), b.vbb, 'V', 0.01, 1e-6);
    }
    if (p.cls !== 'B') {
      // Gain at rest of the conducting follower(s): every conducting transistor adds IE/VT and IC/(VA + VCE).
      const q = a.q, gn = q.ien / VT + (p.cls === 'AB' ? q.iep / VT : 0), go = q.icn / (p.va + V) + (p.cls === 'AB' ? q.icp / (p.va + V) : 0);
      row(p.cls === 'A' ? 'Gain = (IE/VT)/(IE/VT + IC/(VA + VCE) + 1/RL)' : 'Gain at rest = Σ(IE/VT)/(Σ(IE/VT) + Σ IC/(VA + VCE) + 1/RL)', gn / (gn + go + 1 / RL), a.slope, '', 0.1, 1e-6);
    }
    if (p.cls !== 'A') {
      const F = 1 + (V - w.vo) / p.va, sat = V - w.vo < 0.3 || w.vbn - V > -0.2, tiny = w.ien < 1e-3;
      if (sat) row('Peak: V̂o = V̂in + VBB/2 − VBE(îE)', NaN, NaN, 'V', 0.1, 1, 'sat');
      else if (tiny) row('Peak: V̂o = V̂in + VBB/2 − VBE(îE)', NaN, NaN, 'V', 0.1, 1, 'small');
      else row('Peak: V̂o = V̂in + VBB/2 − VBE(îE)', vpk + b.vbb / 2 - VT * Math.log1p(w.ien / (m.Is * (F + 1 / p.bf))), w.vo, 'V', 0.1, 1e-6);
    } else {
      const lim = p.ia * RL;
      if (lim < V - SINK_V) row('Negative clip level = −I·RL', -lim, paSolve(p, b, -V - 2).vo, 'V', 0.1, 1e-6);
      else row('Negative clip level = −I·RL', NaN, NaN, 'V', 0.1, 1, 'sink');
    }
    // Class A: the NPN collector carries α·I on average and the sink I, so PS = VCC·I·(1 + α); α = 1 gives the
    // textbook V̂o²/(4·I·RL·VCC).
    const alpha = p.cls === 'A' && a.q.ien > 0 ? a.q.icn / a.q.ien : 1;
    const effT = p.cls === 'A' ? (r.v1 * r.v1) / (2 * RL * V * p.ia * (1 + alpha)) : (Math.PI * r.v1) / (4 * V), lim = p.cls === 'A' ? 0.01 : 0.02;
    const name = p.cls === 'A' ? 'Efficiency η = V̂o²/(2·RL·VCC·I·(1 + α))' : 'Efficiency η = π·V̂o/(4·VCC)';
    if (r.thd > lim) row(name, NaN, NaN, '%', 3, 1, 'dist');
    else if (p.cls === 'A' && r.vmin < -V + 2 * SINK_V) row(name, NaN, NaN, '%', 3, 1, 'sink');
    else if (r.pdrv > 0.01 * r.ps) row(name, NaN, NaN, '%', 3, 1, 'drive');
    else if (p.cls === 'AB' && r.v1 / RL < 10 * p.iq) row(name, NaN, NaN, '%', 3, 1, 'idle');
    else row(name, 100 * effT, 100 * r.eff, '%', 3, 1e-6);
    return { rows, a };
  }
  // ce
  const a = ceAmp(p), dc = a.dc, hp = a.hp, m = dc.m;
  if (dc.ic > 1e-9 && dc.ib > 0) {
    const beta = dc.ic / dc.ib, alpha = dc.ic / dc.ie;
    row('Bias: IC = (VTH − VBE)/(RTH/β + RE/α)', (dc.vth - dc.vbe) / (dc.rth / beta + p.re / alpha), dc.ic, 'A', 0.01, 1e-9);
  } else row('Bias: IC = (VTH − VBE)/(RTH/β + RE/α)', NaN, NaN, 'A', 0.01, 1, 'cut');
  row('KVL: VCC = IC·RC + VCE + IE·RE', p.vcc, dc.ic * p.rc + dc.vce + dc.ie * p.re, 'V', 0.001, 1e-6);
  const active = dc.ic > 1e-6 && dc.sat <= 1e-6;
  if (active) {
    row('VBE = VT·ln(IC/(Is·(1 + VCE/VA)) + 1)', VT * Math.log1p(dc.ic / (m.Is * (1 + dc.vce / p.va))), dc.vbe, 'V', 0.01, 1e-6);
    row('Small signal gain, hybrid-π', hp.av, a.slope, '', 0.1, 1e-6);
    if (a.flags.sat || a.flags.cut) row('Gain at your input (fundamental)', NaN, NaN, '', 3, 1, 'clip');
    else if (a.x > 0.4 || Math.exp(-Math.min(...a.vce) / VT) > 1e-3) row('Gain at your input (fundamental)', NaN, NaN, '', 3, 1, 'large');
    else row('Gain at your input (fundamental)', hp.av, a.gain, '', 3, 1e-6);
  } else {
    const why = dc.ic <= 1e-6 ? 'cut' : 'satq';
    row('VBE = VT·ln(IC/(Is·(1 + VCE/VA)) + 1)', NaN, NaN, 'V', 0.01, 1, why);
    row('Small signal gain, hybrid-π', NaN, NaN, '', 0.1, 1, why);
  }
  row('Cutoff clip level = IC·(RC‖RL)', dc.ic * par(p.rc, p.rl), a.cut, 'V', 0.01, 1e-4);
  return { rows, a };
}
