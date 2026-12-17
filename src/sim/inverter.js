// Inverter lab engine: a single phase H bridge (square wave, quasi square or modified sine, and sine PWM, bipolar or
// unipolar) feeding an R-L load, with an optional LC output filter; and a BLDC motor on a three phase bridge with six
// step (120 degree) commutation from three Hall sensors. Plain JS, shared by the browser lab and scripts/test-sims.mjs.
//
// Inverter numerics: the load (and filter) is a linear system x' = A x + B v. The bridge voltage v is held constant over
// each of N = 7200 samples per output cycle (0.05 degree), and each step uses the exact discrete solution
// x[k+1] = Φ x[k] + Γ v[k] (Φ = e^(Ah), Γ = ∫ e^(Aτ) dτ B, from one matrix exponential of an augmented matrix), so it is
// stable for any R, L and C. The periodic steady state is solved directly: x0 = (I − Φ^N)^(−1) · (response to one cycle
// from rest), so the plots show the settled wave with no start up transient.
//
// BLDC numerics: each phase obeys v = R i + L di/dt + e + vn. Over one step the terminal voltages and back EMF are held,
// and the current uses the exact exponential solution (stable for any L/R). The outgoing phase after a commutation
// freewheels through a bridge diode (terminal clamped to 0 V or Vdc) until its current reaches zero, then floats.
// PWM is modelled by its average: the high side switch applies D·Vdc. Speed uses a semi implicit Euler step.

export const N = 7200; // samples per output cycle in the inverter modes
export const NH = 200; // harmonics computed for the spectrum
export const VDCS = [12, 24, 48, 100, 200, 325, 400];
export const FS = [25, 50, 60, 100, 200, 400];
export const RS = [1, 2, 5, 10, 20, 50, 100];
export const LS = [0, 1e-3, 2e-3, 5e-3, 10e-3, 20e-3, 50e-3, 100e-3];
export const MFS = [3, 5, 7, 9, 11, 15, 21, 31, 41, 61, 81];
export const LFS = [0.5e-3, 1e-3, 2e-3, 5e-3, 10e-3];
export const CFS = [2e-6, 5e-6, 10e-6, 20e-6, 50e-6, 100e-6];
export const DEFAULTS = { mode: 'square', Vdc: 48, f: 50, R: 10, L: 20e-3, delta: 120, ma: 0.8, mf: 21, scheme: 'bipolar', filter: false, Lf: 2e-3, Cf: 20e-6 };

// ---------- small dense matrix helpers ----------
const matMul = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, a, k) => s + a * B[k][j], 0)));
const eye = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
/** Matrix exponential by scaling and squaring with an 18 term Taylor series (accurate to round off for ‖A‖ ≤ 0.5). */
export function expm(A) {
  const n = A.length, nrm = Math.max(...A.map((r) => r.reduce((s, x) => s + Math.abs(x), 0)));
  const sq = Math.max(0, Math.ceil(Math.log2(nrm / 0.5)));
  const As = A.map((r) => r.map((x) => x / 2 ** sq));
  let E = eye(n), T = eye(n);
  for (let k = 1; k <= 18; k++) { T = matMul(T, As).map((r) => r.map((x) => x / k)); E = E.map((r, i) => r.map((x, j) => x + T[i][j])); }
  for (let s = 0; s < sq; s++) E = matMul(E, E);
  return E;
}
function solve(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; }
  return x;
}

// ---------- inverter ----------
/** Bridge output voltage at electrical angle th (radians, 0 to 2π) for the chosen modulation. */
export function bridgeV(p, th) {
  const V = p.Vdc, TWO = 2 * Math.PI;
  th = ((th % TWO) + TWO) % TWO;
  if (p.mode === 'square') return th < Math.PI ? V : -V;
  if (p.mode === 'quasi') {
    const h = (p.delta * Math.PI) / 360; // half the pulse width
    if (Math.abs(th - Math.PI / 2) < h) return V;
    if (Math.abs(th - 1.5 * Math.PI) < h) return -V;
    return 0;
  }
  // SPWM, natural sampling. Triangle carrier between −1 and +1, mf carrier cycles per output cycle, peak at th = 0.
  const x = ((th * p.mf) / TWO) % 1, tri = x < 0.5 ? 1 - 4 * x : -3 + 4 * x;
  const m = p.ma * Math.sin(th);
  if (p.scheme === 'unipolar') return ((m > tri ? 1 : 0) - (-m > tri ? 1 : 0)) * V;
  return m > tri ? V : -V;
}

/** State matrices of the load (and filter). States: [i_load] or [i_Lf, v_Cf, i_load]. */
function system(p) {
  const L = Math.max(p.L, 0);
  if (!p.filter) {
    if (L === 0) return null; // pure resistor: the current follows the voltage
    return { A: [[-p.R / L]], B: [1 / L] };
  }
  if (L === 0) return { A: [[0, -1 / p.Lf], [1 / p.Cf, -1 / (p.R * p.Cf)]], B: [1 / p.Lf, 0], res: true };
  return { A: [[0, -1 / p.Lf, 0], [1 / p.Cf, 0, -1 / p.Cf], [0, 1 / L, -p.R / L]], B: [1 / p.Lf, 0, 0] };
}

/** Exact discretisation: Φ = e^(Ah), Γ = ∫0^h e^(Aτ) dτ · B, from the exponential of [[A, B], [0, 0]]·h. */
function discretise(A, B, h) {
  const n = A.length, M = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i < n ? (j < n ? A[i][j] * h : B[i] * h) : 0)));
  const E = expm(M);
  return { Phi: E.slice(0, n).map((r) => r.slice(0, n)), G: E.slice(0, n).map((r) => r[n]) };
}

/** One settled output cycle: time, bridge voltage v, load current io, load (output) voltage vo, and the filter inductor current. */
export function simulate(p) {
  const T = 1 / p.f, h = T / N, v = new Float64Array(N), t = new Float64Array(N), io = new Float64Array(N), vo = new Float64Array(N), iLf = new Float64Array(N);
  for (let k = 0; k < N; k++) { t[k] = k * h; v[k] = bridgeV(p, ((k + 0.5) / N) * 2 * Math.PI); }
  const sys = system(p);
  if (!sys) { for (let k = 0; k < N; k++) { io[k] = v[k] / p.R; vo[k] = v[k]; iLf[k] = io[k]; } return { t, v, io, vo, iLf, h, T }; }
  const { Phi, G } = discretise(sys.A, sys.B, h), n = Phi.length;
  const step = (x, u) => Phi.map((r, i) => r.reduce((s, a, j) => s + a * x[j], 0) + G[i] * u);
  // Response to one cycle from rest, then the periodic start state x0 = (I − Φ^N)^(−1) x_N.
  let x = new Array(n).fill(0);
  for (let k = 0; k < N; k++) x = step(x, v[k]);
  let PN = eye(n), P = Phi, e = N;
  while (e) { if (e & 1) PN = matMul(PN, P); P = matMul(P, P); e >>= 1; }
  x = solve(eye(n).map((r, i) => r.map((a, j) => a - PN[i][j])), x);
  for (let k = 0; k < N; k++) {
    if (n === 1) { io[k] = x[0]; vo[k] = v[k]; iLf[k] = x[0]; }
    else if (sys.res) { iLf[k] = x[0]; vo[k] = x[1]; io[k] = x[1] / p.R; }
    else { iLf[k] = x[0]; vo[k] = x[1]; io[k] = x[2]; }
    x = step(x, v[k]);
  }
  return { t, v, io, vo, iLf, h, T };
}

let TAB = null;
const table = () => { if (!TAB) { TAB = { c: new Float64Array(2 * N), s: new Float64Array(2 * N) }; for (let j = 0; j < 2 * N; j++) { TAB.c[j] = Math.cos((Math.PI * j) / N); TAB.s[j] = Math.sin((Math.PI * j) / N); } } return TAB; };
/** Peak amplitude of harmonics 1 to nh of one sampled cycle (samples taken at the middle of each step). */
export function harmonics(x, nh = NH) {
  const { c, s } = table(), out = new Float64Array(nh + 1);
  for (let n = 1; n <= nh; n++) {
    let a = 0, b = 0;
    for (let k = 0, j = n % (2 * N), dj = (2 * n) % (2 * N); k < N; k++) { a += x[k] * c[j]; b += x[k] * s[j]; j += dj; if (j >= 2 * N) j -= 2 * N; }
    out[n] = (2 / N) * Math.hypot(a, b);
  }
  return out;
}
const rms = (x) => Math.sqrt(x.reduce((s, y) => s + y * y, 0) / x.length);
const mean = (x) => x.reduce((s, y) => s + y, 0) / x.length;
/** THD from the total RMS: sqrt(Vrms² − V1rms²) / V1rms, which counts every harmonic, not only the first 200. */
export const thdOf = (x, h1) => (h1 > 1e-12 ? Math.sqrt(Math.max(0, rms(x) ** 2 - (h1 * h1) / 2)) / (h1 * Math.SQRT1_2) : 0);

/** Theory: peak of harmonic n of the bridge voltage (square, quasi square and SPWM fundamental). */
export function vnTheory(p, n) {
  if (n % 2 === 0) return 0;
  if (p.mode === 'square') return (4 * p.Vdc) / (n * Math.PI);
  if (p.mode === 'quasi') return Math.abs(((4 * p.Vdc) / (n * Math.PI)) * Math.sin((n * p.delta * Math.PI) / 360));
  return n === 1 ? p.ma * p.Vdc : NaN;
}
/** Theory: RMS of the bridge voltage. */
export const vrmsTheory = (p) => (p.mode === 'quasi' ? p.Vdc * Math.sqrt(p.delta / 180) : p.mode === 'square' || p.scheme === 'bipolar' ? p.Vdc : NaN);
/** Phasor gain from bridge voltage to load current and to output voltage at harmonic n. */
export function gains(p, n) {
  const w = 2 * Math.PI * p.f * n, zl = { re: p.R, im: w * p.L };
  if (!p.filter) { const m = Math.hypot(zl.re, zl.im); return { gi: 1 / m, gv: 1 }; }
  // Zp = ZL ‖ (1 / jωC); Vo / V = Zp / (Zp + jωLf); Io = Vo / ZL.
  const yc = { re: 0, im: w * p.Cf }, yl = { re: zl.re / (zl.re ** 2 + zl.im ** 2), im: -zl.im / (zl.re ** 2 + zl.im ** 2) };
  const y = { re: yc.re + yl.re, im: yc.im + yl.im }, ym = y.re ** 2 + y.im ** 2, zp = { re: y.re / ym, im: -y.im / ym };
  const den = { re: zp.re, im: zp.im + w * p.Lf }, gv = Math.hypot(zp.re, zp.im) / Math.hypot(den.re, den.im);
  return { gv, gi: gv / Math.hypot(zl.re, zl.im) };
}

/** Full analysis for the lab: settled cycle, spectra, measurements and the theory vs simulated rows. */
export function analyse(p0) {
  const p = { ...DEFAULTS, ...p0 };
  const sim = simulate(p), hv = harmonics(sim.v), hi = harmonics(sim.io), ho = harmonics(sim.vo);
  const meas = {
    v1: hv[1], vrms: rms(sim.v), thdV: thdOf(sim.v, hv[1]), i1: hi[1], irms: rms(sim.io), ipk: Math.max(...sim.io.map(Math.abs)),
    thdI: thdOf(sim.io, hi[1]), vo1: ho[1], vorms: rms(sim.vo), thdO: thdOf(sim.vo, ho[1]),
    pLoad: rms(sim.io) ** 2 * p.R, idc: mean(sim.v.map((x, k) => (x * sim.iLf[k]) / p.Vdc)),
  };
  meas.pf = meas.pLoad / Math.max(1e-12, meas.vrms * rms(sim.iLf));
  const rows = [], row = (name, theory, s, unit, kind = 'rel', tol = 1) => {
    const err = kind === 'abs' ? (Math.abs(s - theory) / Math.max(1e-12, p.Vdc)) * 100 : (Math.abs(s - theory) / Math.max(1e-12, Math.abs(theory))) * 100;
    rows.push({ name, theory, sim: s, unit, err, kind, pass: err <= tol });
  };
  const lin = p.mode !== 'spwm' || (p.ma <= 1 && p.mf >= 7);
  const v1t = vnTheory(p, 1), g1 = gains(p, 1);
  if (lin) {
    row(p.mode === 'spwm' ? 'Fundamental V1 = ma·Vdc' : p.mode === 'square' ? 'Fundamental V1 = 4Vdc/π' : 'Fundamental V1 = (4Vdc/π) sin(δ/2)', v1t, hv[1], 'V');
    row(p.filter ? 'Output fundamental (LC filter phasor)' : 'Load current I1 = V1 / |R + jωL|', p.filter ? v1t * g1.gv : v1t * g1.gi, p.filter ? ho[1] : hi[1], p.filter ? 'V' : 'A');
    if (p.filter) row('Load current I1 (phasor)', v1t * g1.gi, hi[1], 'A');
  } else rows.push({ name: 'Fundamental V1 = ma·Vdc', note: p.ma > 1 ? 'over' : 'lowmf', sim: hv[1], unit: 'V' });
  const vr = vrmsTheory(p);
  if (Number.isFinite(vr)) {
    row('Bridge RMS voltage', vr, meas.vrms, 'V');
    if (lin && v1t > 0.01 * p.Vdc) row('Voltage THD (from RMS and V1)', Math.sqrt(Math.max(0, (vr * vr) / ((v1t * v1t) / 2) - 1)) * 100, meas.thdV * 100, '%', 'rel', 1);
  }
  if (p.mode !== 'spwm') row('3rd harmonic V3', vnTheory(p, 3), hv[3], 'V', 'abs', 0.5);
  else if (p.scheme === 'unipolar' && p.ma <= 1) row(`Harmonic at mf = ${p.mf} (cancels in unipolar)`, 0, hv[p.mf] ?? 0, 'V', 'abs', 1);
  return { p, sim, hv, hi, ho, meas, rows };
}

/** Sweep for the third tab: fundamental and THD against pulse width δ (square, quasi) or against ma (SPWM). */
export function sweep(p0, n = 61) {
  const p = { ...DEFAULTS, ...p0 }, xs = [], v1 = [], thd = [], v1t = [], thdt = [];
  for (let i = 0; i < n; i++) {
    const q = p.mode === 'spwm' ? { ...p, ma: (1.5 * i) / (n - 1) } : { ...p, mode: 'quasi', delta: (180 * i) / (n - 1) };
    const v = new Float64Array(N);
    for (let k = 0; k < N; k++) v[k] = bridgeV(q, ((k + 0.5) / N) * 2 * Math.PI);
    const h = harmonics(v, 1);
    xs.push(p.mode === 'spwm' ? q.ma : q.delta); v1.push(h[1] / p.Vdc); thd.push(thdOf(v, h[1]) * 100);
    const t1 = q.mode === 'spwm' ? (q.ma <= 1 ? q.ma * p.Vdc : NaN) : vnTheory(q, 1), vr = vrmsTheory(q);
    v1t.push(t1 / p.Vdc); thdt.push(Number.isFinite(t1) && Number.isFinite(vr) && t1 > 1e-9 ? Math.sqrt(Math.max(0, (vr * vr) / ((t1 * t1) / 2) - 1)) * 100 : NaN);
  }
  return { xs, v1, thd, v1t, thdt };
}

/** Quasi square pulse width with the lowest voltage THD, found by a fine search of the closed form. */
export function bestDelta() {
  let best = { d: 0, thd: Infinity };
  for (let d = 1000; d <= 18000; d++) { const q = { mode: 'quasi', Vdc: 1, delta: d / 100 }; const t = Math.sqrt(q.delta / 180 / ((vnTheory(q, 1) ** 2) / 2) - 1); if (t < best.thd) best = { d: d / 100, thd: t }; }
  return best;
}

// ---------- BLDC motor, six step ----------
export const BL = { p: 4, J: 2e-5, B: 1e-5 }; // pole pairs, rotor inertia kg·m², viscous friction N·m·s/rad
export const BVDCS = [12, 24, 36, 48];
export const KES = [0.005, 0.01, 0.02, 0.03, 0.05];
export const BRS = [0.1, 0.2, 0.5, 1, 2];
export const BLS = [0.05e-3, 0.1e-3, 0.2e-3, 0.5e-3, 1e-3, 2e-3];
export const TLS = [0, 0.02, 0.05, 0.1, 0.2, 0.3, 0.5];
export const BDEF = { Vdc: 24, duty: 0.8, ke: 0.02, R: 0.5, L: 0.05e-3, TL: 0.05, adv: 0 };

const D2R = Math.PI / 180;
/** Normalised trapezoidal back EMF of phase A against electrical angle (degrees): flat +1 from 30 to 150, flat −1 from 210 to 330. */
export function trap(deg) {
  const a = ((deg % 360) + 360) % 360;
  if (a < 30) return a / 30;
  if (a < 150) return 1;
  if (a < 210) return 1 - (a - 150) / 30;
  if (a < 330) return -1;
  return -1 + (a - 330) / 30;
}
/** Hall sensor states for electrical angle (degrees) plus the timing advance: each is high for 180 degrees, 120 apart, and every edge falls where a phase back EMF enters or leaves its flat top. */
export function halls(deg, adv = 0) {
  const a = ((deg + adv - 30) % 360 + 360) % 360; // sensors sit 30 degrees after the back EMF zero crossings
  return [a < 180 ? 1 : 0, ((a - 120 + 360) % 360) < 180 ? 1 : 0, ((a - 240 + 360) % 360) < 180 ? 1 : 0];
}
// Hall code (Ha Hb Hc) to the phases switched high and low. Sector k runs from 30 + 60k degrees (no advance).
const SECT = [[0, 1], [0, 2], [1, 2], [1, 0], [2, 0], [2, 1]]; // [high phase, low phase]
const CODE = {}; // filled from the hall states at the middle of each sector
for (let k = 0; k < 6; k++) CODE[halls(60 + 60 * k).join('')] = k;
export const sectorOf = (h) => CODE[h.join('')];
export const HALL_TABLE = [0, 1, 2, 3, 4, 5].map((k) => ({ hall: halls(60 + 60 * k).join(''), high: 'ABC'[SECT[k][0]], low: 'ABC'[SECT[k][1]], from: 30 + 60 * k }));

/** Average model steady state from the DC motor equations: two phases in series (2R), line back EMF 2·ke·ω. */
export function bldcTheory(q0) {
  const q = { ...BDEF, ...q0 }, V = q.duty * q.Vdc, kt = 2 * q.ke;
  const stall = (kt * V) / (2 * q.R), w0 = (V * kt) / (2 * q.R) / (kt * kt / (2 * q.R) + BL.B);
  const w = Math.max(0, ((kt * V) / (2 * q.R) - q.TL) / ((kt * kt) / (2 * q.R) + BL.B));
  return { V, kt, stall, w0, w, I: q.TL > stall ? V / (2 * q.R) : (q.TL + BL.B * w) / kt, fe: (BL.p * w) / (2 * Math.PI) };
}

/** Time simulation of the BLDC drive. opts: t (longest duration), w0, th0, i0 (start state), rec (record every k
 *  steps), edges (if set: accumulate and record only between the first Hall edge and edge 1 + edges, so the averages
 *  cover whole sectors, then stop), h (step). */
export function bldcRun(q0, opts = {}) {
  const q = { ...BDEF, ...q0 }, th = bldcTheory(q), Vh = q.duty * q.Vdc;
  // Step from the expected electrical period (at least 2400 steps per cycle), clamped.
  // With the speed held, the step is a fixed share of one electrical cycle at any speed (the exact exponential current
  // step stays exact for any h); a free running rotor uses steps of at most 20 µs.
  const wRef = opts.fixW ? Math.max(opts.w0, 1e-9) : Math.max(th.w0, 1), hc = (2 * Math.PI) / (BL.p * wRef) / (opts.spc ?? 2400);
  const h = opts.h ?? Math.max(0.1e-6, opts.fixW ? hc : Math.min(20e-6, hc));
  const nSteps = Math.ceil((opts.t ?? 0.05) / h), rec = opts.rec ?? Math.max(1, Math.floor(nSteps / 3000));
  const ed = Math.exp((-h * q.R) / q.L);
  let i = opts.i0 ? [...opts.i0] : [0, 0, 0], w = opts.w0 ?? 0, thm = opts.th0 ?? 0, prevSect = -1, nEdge = 0, on = !opts.edges, t0 = 0;
  const out = { t: [], ia: [], ib: [], ic: [], ea: [], eb: [], ec: [], va: [], w: [], te: [], ha: [], hb: [], hc: [], sect: [], h, rec };
  const acc = { n: 0, w: 0, te: 0, pin: 0, pcu: 0, pm: 0, iab: 0, pabs: 0 }, edgesAt = [];
  for (let s = 0; s < nSteps; s++) {
    const deg = (BL.p * thm) / D2R, sect = Math.floor(((((deg + q.adv - 30) % 360) + 360) % 360) / 60) % 6, hi = SECT[sect][0], lo = SECT[sect][1];
    if (sect !== prevSect) {
      if (prevSect >= 0) { nEdge++; edgesAt.push(s * h); if (opts.edges) { if (nEdge === 1) { on = true; t0 = s * h; } else if (nEdge === 1 + opts.edges) break; } }
      prevSect = sect;
    }
    const shape = [trap(deg), trap(deg - 120), trap(deg - 240)], e = shape.map((x) => q.ke * w * x);
    // Terminal voltages: driven phases fixed; the third phase freewheels through a diode while its current is not zero.
    const fl = 3 - hi - lo, vt = [0, 0, 0]; vt[hi] = Vh; vt[lo] = 0;
    const conducting = Math.abs(i[fl]) > 1e-9;
    if (conducting) vt[fl] = i[fl] > 0 ? 0 : q.Vdc;
    let ni;
    const three = () => { // all three phases carry current: terminals known, the neutral from the sum of currents
      const vn = (vt[0] + vt[1] + vt[2] - (e[0] + e[1] + e[2])) / 3;
      return i.map((x, k) => x * ed + ((1 - ed) * (vt[k] - e[k] - vn)) / q.R);
    };
    if (conducting) {
      ni = three();
      if (Math.sign(ni[fl]) !== Math.sign(i[fl])) { // the freewheel ends inside this step: the phase opens, its current is zero
        ni[fl] = 0; const ihl = (ni[hi] - ni[lo]) / 2; ni[hi] = ihl; ni[lo] = -ihl;
      }
    } else {
      const vf = (vt[hi] + vt[lo]) / 2 + e[fl] - (e[hi] + e[lo]) / 2; // open terminal: neutral plus its own back EMF
      if (vf > q.Vdc || vf < 0) { // the open phase pushes its terminal past a rail: that diode conducts
        vt[fl] = vf > q.Vdc ? q.Vdc : 0; ni = three();
        if ((vf > q.Vdc && ni[fl] > 0) || (vf < 0 && ni[fl] < 0)) { ni[fl] = 0; const ihl = (ni[hi] - ni[lo]) / 2; ni[hi] = ihl; ni[lo] = -ihl; }
      } else {
        const ip = (i[hi] - i[lo]) / 2, drive = vt[hi] - vt[lo] - (e[hi] - e[lo]);
        const n2 = ip * ed + ((1 - ed) * drive) / (2 * q.R); // two phases in series: 2R and 2L, the same L/R
        ni = [0, 0, 0]; ni[hi] = n2; ni[lo] = -n2;
        vt[fl] = vf;
      }
    }
    const im = [(i[0] + ni[0]) / 2, (i[1] + ni[1]) / 2, (i[2] + ni[2]) / 2]; // step mean currents for the power sums
    const i2 = (i[0] ** 2 + ni[0] ** 2 + i[1] ** 2 + ni[1] ** 2 + i[2] ** 2 + ni[2] ** 2) / 2;
    i = ni;
    const te = q.ke * (shape[0] * i[0] + shape[1] * i[1] + shape[2] * i[2]), tem = q.ke * (shape[0] * im[0] + shape[1] * im[1] + shape[2] * im[2]);
    // Load torque opposes motion; with the rotor at rest it holds it there unless the motor torque exceeds it.
    if (!opts.fixW) {
      let wn = (w * BL.J + h * (te - (w > 0 ? q.TL : Math.min(q.TL, Math.max(0, te))))) / (BL.J + h * BL.B);
      if (wn < 0) wn = 0;
      w = wn;
    }
    thm += w * h;
    if (on) {
      acc.n++; acc.w += w; acc.te += te;
      acc.pin += vt[0] * im[0] + vt[1] * im[1] + vt[2] * im[2]; acc.pabs += Math.abs(vt[0] * im[0]) + Math.abs(vt[1] * im[1]) + Math.abs(vt[2] * im[2]); acc.pcu += q.R * i2; acc.pm += tem * w;
      acc.iab += (Math.abs(i[0]) + Math.abs(i[1]) + Math.abs(i[2])) / 2;
      if (acc.n % rec === 1 || rec === 1) {
        const hs = halls(deg, q.adv);
        out.t.push((s + 1) * h - t0); out.ia.push(i[0]); out.ib.push(i[1]); out.ic.push(i[2]); out.ea.push(e[0]); out.eb.push(e[1]); out.ec.push(e[2]);
        out.va.push(vt[0]); out.w.push(w); out.te.push(te); out.ha.push(hs[0]); out.hb.push(hs[1]); out.hc.push(hs[2]); out.sect.push(sect);
      }
    }
  }
  const n = Math.max(1, acc.n);
  out.avg = { w: acc.w / n, te: acc.te / n, pin: acc.pin / n, pabs: acc.pabs / n, pcu: acc.pcu / n, pm: acc.pm / n, iph: acc.iab / n, idc: acc.pin / n / Math.max(1e-12, q.Vdc) };
  const span = edgesAt.length > 1 ? edgesAt[edgesAt.length - 1] - edgesAt[0] : 0;
  out.fe = edgesAt.length > 1 ? (edgesAt.length - 1) / 6 / span : 0;
  out.wEnd = w; out.thEnd = thm; out.iEnd = i;
  return out;
}

function bldcStall(q, th) {
  const tau = q.L / q.R, r = bldcRun(q, { fixW: true, w0: 0, t: 12 * tau, h: tau / 100, rec: 1 });
  return { run: r, th, stalled: true, fe: 0, ws: 0 };
}

/** Mean motor torque and phase current with the speed held at w: the currents are run to their periodic state
 *  (several L/R), then averaged over whole electrical cycles, Hall edge to Hall edge. */
export function torqueAt(q0, w, spc = 720, cycles = 1, rec = 1e9) {
  const q = { ...BDEF, ...q0 }, Tc = (2 * Math.PI) / (BL.p * w), tau = q.L / q.R;
  const pre = bldcRun(q, { fixW: true, w0: w, t: Math.max(2 * Tc, 8 * tau), rec: 1e9, spc });
  const r = bldcRun(q, { fixW: true, w0: w, th0: pre.thEnd, i0: pre.iEnd, t: (cycles + 1.5) * Tc, edges: 6 * cycles, rec, spc });
  return { te: r.avg.te, i: r.avg.iph, run: r };
}

/** Steady state at a held speed. The rotor inertia is taken as large enough that the speed ripple within a cycle is
 *  negligible (the usual steady state assumption), so the speed is the w where the mean motor torque equals load plus
 *  friction, found by bisection; the waveforms are the periodic currents at that speed, over whole cycles. */
export function bldcWindow(q0, cycles = 2) {
  const q = { ...BDEF, ...q0 }, th = bldcTheory(q);
  const f = (w) => torqueAt(q, w).te - q.TL - BL.B * w;
  let lo = 1e-3 * Math.max(th.w0, 1), hi = (1.02 * q.Vdc) / (2 * q.ke);
  if (f(lo) <= 0) return bldcStall(q, th);
  for (let k = 0; k < 6 && f(hi) > 0; k++) { lo = hi; hi *= 1.6; } // timing advance can run the motor above Vdc / 2ke
  for (let k = 0; k < 40 && (hi - lo) / hi > 1e-6; k++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; }
  const ws = (lo + hi) / 2, set = torqueAt(q, ws, 2400, cycles, 1), run = set.run;
  const stride = Math.max(1, Math.floor(run.t.length / 3000));
  ['t', 'ia', 'ib', 'ic', 'ea', 'eb', 'ec', 'va', 'w', 'te', 'ha', 'hb', 'hc', 'sect'].forEach((k) => (run[k] = run[k].filter((_, j) => j % stride === 0)));
  return { run, th, stalled: false, fe: run.fe, ws };
}

/** Speed torque curve: mean torque and current at speeds from near zero up to the no load speed, speed held at each. */
export function bldcCurve(q0, n = 13) {
  const q = { ...BDEF, ...q0 }, th = bldcTheory(q), pts = [];
  for (let k = 0; k < n; k++) { const w = Math.max(1e-3, (th.w0 * (k + 0.02)) / (n - 1)); const r = torqueAt(q, w); pts.push({ w, T: r.te - BL.B * w, i: r.i }); }
  return pts;
}

/** Time for one 60 degree electrical sector at mechanical speed w. */
export const sectorTime = (w) => Math.PI / (3 * BL.p * Math.max(w, 1e-9));

/** Lab analysis for the BLDC mode: steady window, start up from rest, speed torque points and theory rows. */
export function bldcAnalyse(q0, what = { start: true, curve: true }) {
  const q = { ...BDEF, ...q0 }, W = bldcWindow(q, 2), th = W.th, a = W.run.avg;
  const rows = [], row = (name, theory, s, unit, tol = 1, ref = Math.abs(theory)) => { const err = (Math.abs(s - theory) / Math.max(1e-9, ref)) * 100; rows.push({ name, theory, sim: s, unit, err, pass: err <= tol }); };
  if (!W.stalled) {
    // The DC motor formula ignores the current rise after each commutation, so it holds only while L/R is short next
    // to one 60 degree sector: sector at least 4 L/R (error then below about 3 %), and no timing advance.
    const ratio = sectorTime(th.w) / (q.L / q.R);
    if (q.adv !== 0) rows.push({ name: 'Mean speed (DC motor formula)', note: 'adv', sim: a.w, unit: 'rad/s' });
    else if (ratio < 4) rows.push({ name: 'Mean speed (DC motor formula)', note: 'lr', sim: a.w, unit: 'rad/s', theory: th.w });
    else row('Mean speed (DC motor formula)', th.w, a.w, 'rad/s', 5, th.w0); // error as a share of the no load speed
    if (ratio >= 4 && q.adv === 0) row('Torque constant: mean torque / mean current = 2ke', 2 * q.ke, a.te / a.iph, 'N·m/A', 3);
    row('Electrical frequency p·ω/2π (Hall edges)', (BL.p * a.w) / (2 * Math.PI), W.fe, 'Hz', 1);
    // Error taken against the power the bridge terminals handle, so a near zero net flow does not inflate it.
    row('Power in = copper loss + shaft power', a.pcu + a.pm, a.pin, 'W', 1, Math.max(a.pabs, 1e-9));
  } else {
    row('Stall current D·Vdc / 2R', th.V / (2 * q.R), Math.max(...W.run.iEnd.map(Math.abs)), 'A', 1);
    rows.push({ name: 'Mean speed (DC motor formula)', note: 'stall', sim: 0, unit: 'rad/s' });
  }
  let start = null, curve = null;
  if (what.start) {
    const tauM = (BL.J * 2 * q.R) / (th.kt * th.kt), dur = Math.min(Math.max(6 * tauM, 20 * q.L / q.R, 5e-3), 0.4);
    start = bldcRun(q, { t: dur, w0: 0, spc: 600 });
  }
  if (what.curve) curve = bldcCurve(q);
  return { q, th, win: W, rows, start, curve, ratio: W.stalled ? Infinity : sectorTime(th.w) / (q.L / q.R) };
}
