// Op amp lab, switching and integrating circuits: comparator, Schmitt trigger and inverting integrator.
// Plain JS, shared by the browser lab (src/components/sims/OpAmpWaveSim.astro), the figure script
// scripts/figs-opamp-wave.mjs and scripts/test-sims.mjs. The op amp parts (AMPS) are the same as src/sim/opamp.js.
//
// Comparator and Schmitt trigger: the single pole op amp, open loop or with positive feedback.
//   τ dVo/dt = A0·(v+ − v−) − Vo,   τ = A0/(2π·GBW),   |dVo/dt| ≤ SR,   |Vo| ≤ Vsat = Vcc − headroom
//   comparator, non-inverting   v+ = vin, v− = Vref           inverting   v+ = Vref, v− = vin
//   Schmitt, inverting          v− = vin, v+ = Vref·R2/(R1+R2) + Vo·R1/(R1+R2)   (R2 from the output, R1 to Vref)
//   Schmitt, non-inverting      v− = Vref, v+ = vin·R2/(R1+R2) + Vo·R1/(R1+R2)   (vin through R1, R2 from the output)
// With k = R1/(R1+R2) the loop is dVo/dt = α·Vo + β(t), α = (A0·k − 1)/τ. The comparator has k = 0 (α < 0, stable);
// the Schmitt trigger has α > 0: the output runs away from the threshold, which is the regeneration that makes it snap.
// Each step uses the exact solution of this linear equation for an input that is linear across the step,
// written with expm1 so it holds for any α·h, then the change is limited to SR·h and the output to ±Vsat. The growth
// is physical and always ends on the slew and rail limits, so the result stays bounded for every setting.
// Steps where the output sits on a rail and the input keeps it there are held exactly; near a switching edge each
// grid step is cut into substeps short enough to resolve the edge (1/150 of the 10 to 90 % time).
// Input noise is deterministic: uniform random values (seeded hash) at 200 points per period, joined by straight
// lines, so its peak never exceeds the amplitude you set and every run gives the same trace.
//
// Integrator: R from the input to v−, C in parallel with Rf from v− to the output, v+ at Vos (input offset voltage).
// The op amp has finite gain A0, slew rate SR and rails (GBW is not modelled here: it only matters near GBW, far above
// an integrator's working range). With vC = v− − Vo (the capacitor voltage):
//   C·dvC/dt = (vin − v−)/R − vC/Rf
//   output following:  Vo = A0·(Vos − vC)/(1 + A0), so v− = (vC + A0·Vos)/(1 + A0)
//   output on a rail or slewing: Vo is set by the limit, v− = vC + Vo, and the capacitor keeps charging (wind up).
// While following, Vo(s)/Vin(s) = −(Rf/R)/(1 + (1 + Rf/R)/A0 + s·Rf·C·(1 + 1/A0)/(1 + …)), the textbook
// −(Rf/R)/(1 + s·Rf·C) with the finite A0 correction. Every step is the exact exponential solution of a linear
// first order equation with a negative rate, so it is stable for any R, C, Rf and step size.
import { AMPS, step125 } from './opamp.js';
export { AMPS, step125 };

const TWO_PI = 2 * Math.PI;
export const MODES = { cmp: 'Comparator', sch: 'Schmitt trigger', int: 'Integrator' };
export const WAVES = { sine: 'Sine', tri: 'Triangle', square: 'Square', dc: 'DC step' };
export const MODE_WAVES = { cmp: ['sine', 'tri'], sch: ['sine', 'tri'], int: ['square', 'sine', 'dc'] };
export const VPS = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10];
export const FS = [10, 20, 50, 100, 200, 500, 1e3, 2e3, 5e3, 10e3, 20e3, 50e3, 100e3];
export const VREFS = [-5, -2, -1, -0.5, -0.2, -0.1, 0, 0.1, 0.2, 0.5, 1, 2, 5];
export const NOISES = [0, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1];
export const R1S = [1e3, 2.2e3, 4.7e3, 10e3, 22e3, 47e3, 100e3];
export const R2S = [1e3, 2.2e3, 4.7e3, 10e3, 22e3, 47e3, 100e3, 220e3, 470e3, 1e6];
export const RS = [1e3, 2.2e3, 4.7e3, 10e3, 22e3, 47e3, 100e3, 220e3, 470e3, 1e6];
export const CS = [1e-9, 2.2e-9, 4.7e-9, 10e-9, 22e-9, 47e-9, 100e-9, 220e-9, 470e-9, 1e-6];
export const RFS = [10e3, 100e3, 1e6, 10e6, 0]; // 0 means no Rf (open)
export const VOSS = [0, 1e-3, 5e-3];
export const NS = 200; // noise points per period
const BASE = { amp: 'tl071', vcc: 15, vp: 2, f: 1e3, vref: 0, noise: 0, inv: false, R1: 10e3, R2: 100e3, R: 10e3, C: 10e-9, Rf: 1e6, vos: 0 };
export const DEFAULTS = {
  cmp: { ...BASE, mode: 'cmp', amp: '741', wave: 'sine', inv: false, vp: 2, vref: 1, noise: 0 },
  sch: { ...BASE, mode: 'sch', wave: 'sine', inv: true, vp: 2, vref: 0, noise: 0.5 },
  int: { ...BASE, mode: 'int', wave: 'square', vp: 1, f: 1e3 },
};

const clampV = (x, vs) => (x > vs ? vs : x < -vs ? -vs : x);

// Exact solution of y' = a·y + b0 + g·t over a step h: y(h) = y0·e^z + h·b0·φ1(z) + h²·g·φ2(z), z = a·h.
// φ1 and φ2 are evaluated without cancellation, so the formula is accurate for tiny, large, negative and positive z.
function phi1(z) { return Math.abs(z) < 1e-5 ? 1 + z / 2 + (z * z) / 6 : Math.expm1(z) / z; }
function phi2(z) { return Math.abs(z) < 1e-3 ? 0.5 + z / 6 + (z * z) / 24 + (z * z * z) / 120 : (Math.expm1(z) - z) / (z * z); }
export function expStep(y0, a, b0, g, h) {
  const z = Math.min(600, a * h);
  return y0 * Math.exp(z) + h * b0 * phi1(z) + h * h * g * phi2(z);
}

// Deterministic noise: a 32 bit integer hash mapped to −1 … 1.
function hashU(k) {
  let x = (k + 0x2545f491) | 0;
  x ^= x >>> 16; x = Math.imul(x, 0x7feb352d); x ^= x >>> 15; x = Math.imul(x, 0x846ca68b); x ^= x >>> 16;
  return ((x >>> 0) / 4294967295) * 2 - 1;
}
// ph is time in periods (t·f).
export function noiseAt(p, ph) {
  if (!p.noise) return 0;
  const z = ph * NS, k = Math.floor(z), fr = z - k;
  return p.noise * (hashU(k) * (1 - fr) + hashU(k + 1) * fr);
}
export function signalAt(p, ph) {
  const fr = ph - Math.floor(ph);
  if (p.wave === 'tri') return p.vp * (fr < 0.25 ? 4 * fr : fr < 0.75 ? 2 - 4 * fr : 4 * fr - 4);
  if (p.wave === 'square') return fr < 0.5 ? p.vp : -p.vp;
  return p.vp * Math.sin(TWO_PI * ph);
}
const inputAt = (p, ph) => signalAt(p, ph) + noiseAt(p, ph);

// Every constant of the circuit for parameters p.
export function model(p) {
  const a = AMPS[p.amp] || AMPS.tl071, mode = MODES[p.mode] ? p.mode : 'cmp';
  const vsat = Math.max(0.5, p.vcc - a.head), tau = a.A0 / (TWO_PI * a.gbw);
  const m = { mode, a, A0: a.A0, gbw: a.gbw, sr: a.sr, vsat, tau, inv: !!p.inv, k: 0, gin: 1 };
  if (mode === 'cmp') {
    m.VUT = m.VLT = p.vref; m.center = p.vref; m.dV = 0;
  } else if (mode === 'sch') {
    const k = p.R1 / (p.R1 + p.R2);
    m.k = k;
    if (p.inv) { m.center = p.vref * (p.R2 / (p.R1 + p.R2)); m.half = vsat * k; m.gin = 1; }
    else { m.center = p.vref * (1 + p.R1 / p.R2); m.half = (vsat * p.R1) / p.R2; m.gin = 1 - k; }
    m.VUT = m.center + m.half; m.VLT = m.center - m.half; m.dV = m.VUT - m.VLT;
  } else {
    const g = 1 / p.R, gf = p.Rf ? 1 / p.Rf : 0, A0 = a.A0, C = p.C;
    // Following the input: Vo' = ax·Vo + bx·vin + dx.
    m.g = g; m.gf = gf; m.hasRf = !!p.Rf;
    m.ax = -(gf + g / (1 + A0)) / C; m.bx = -(A0 / (1 + A0)) * (g / C); m.dx = (A0 / (1 + A0)) ** 2 * p.vos * (g / C) - (A0 / (1 + A0)) * m.ax * p.vos;
    m.G = -m.bx / m.ax; // DC gain with finite A0, negative (about −A0 with no Rf)
    m.Xdc = -m.dx / m.ax; // DC output from Vos
    m.tauI = -1 / m.ax;
    m.Gtb = p.Rf ? p.Rf / p.R : Infinity; // textbook DC gain Rf/R
    m.fL = p.Rf ? 1 / (TWO_PI * p.Rf * C) : 0;
    m.fu = 1 / (TWO_PI * p.R * C);
    m.RC = p.R * C; m.RfC = p.Rf ? p.Rf * C : Infinity;
    m.dcTb = p.Rf ? p.vos * (1 + p.Rf / p.R) : p.vos ? Infinity : 0;
  }
  return m;
}

// ---------- comparator and Schmitt trigger ----------

// Steepest input slope (signal plus noise), V/s.
function maxSlope(p) {
  const s = p.wave === 'tri' ? 4 * p.f * p.vp : TWO_PI * p.f * p.vp;
  return s + 2 * (p.noise || 0) * NS * p.f;
}
// Time after the output leaves a rail until it has moved by delta, when the differential input ramps at slope s
// (V/s): the gain bandwidth product sets dVo/dt = 2π·GBW·s·t until that reaches the slew rate, then dVo/dt = SR.
export function edgeTime(delta, s, gbw, sr) {
  const t1 = sr / (TWO_PI * gbw * s), d1 = (sr * t1) / 2;
  return delta <= d1 ? Math.sqrt(delta / (Math.PI * gbw * s)) : delta / sr + t1 / 2;
}

// Level of the output a switching circuit settles at before the input starts (and keeps, if it never reaches a threshold).
function startRail(p, m) {
  const v0 = inputAt(p, 0);
  if (m.mode === 'cmp') { const c = p.inv ? p.vref - v0 : v0 - p.vref; return c > 0 ? m.vsat : -m.vsat; }
  if (v0 > m.VUT) return p.inv ? -m.vsat : m.vsat;
  if (v0 < m.VLT) return p.inv ? m.vsat : -m.vsat;
  return m.vsat;
}

// Time simulation of the comparator or Schmitt trigger. Returns the last `show` periods (default 2) and the events
// found in them: level crossings of Vo at −0.8·Vsat, 0 and +0.8·Vsat (10, 50 and 90 % of the swing) and every
// instant the output leaves a rail, with the input voltage at that instant.
export function simulateSwitch(p, opts = {}) {
  const m = model(p), N = opts.N ?? 2000, show = opts.show ?? 2, warm = opts.warm ?? 2, P = show + warm;
  const T = 1 / p.f, H = T / N, vs = m.vsat, A0 = m.A0, tau = m.tau, SR = m.sr;
  const gx = m.k, alpha = (A0 * gx - 1) / tau, k = m.k, vref = p.vref, inv = !!p.inv, cmp = m.mode === 'cmp';
  const cOf = cmp ? (inv ? (v) => vref - v : (v) => v - vref) : inv ? (v) => (1 - k) * vref - v : (v) => (1 - k) * v - vref;
  const vin = (ph) => inputAt(p, ph);
  const w = (x, v) => A0 * (gx * x + cOf(v)) - x; // τ·dVo/dt at output x and input v
  // Substep length: 1/150 of the fastest possible 10 to 90 % edge, and short enough for the regeneration rate.
  const smax = maxSlope(p) * m.gin;
  const ttr = cmp ? edgeTime(1.8 * vs, smax, m.gbw, SR) - edgeTime(0.2 * vs, smax, m.gbw, SR) : (1.6 * vs) / SR;
  // The Schmitt trigger has no edge time formula to check and its thresholds are interpolated exactly, so it needs fewer.
  const hT = cmp ? ttr / 150 : Math.min(ttr / 40, 4 / alpha), M = Math.max(1, Math.min(cmp ? 4000 : 1500, Math.ceil(H / hT)));
  const keep = show * N, t = new Float64Array(keep + 1), vi = new Float64Array(keep + 1), sg = new Float64Array(keep + 1), vo = new Float64Array(keep + 1);
  const cross = [], leave = [], lev = [-0.8 * vs, 0, 0.8 * vs];
  let x = startRail(p, m), clipped = false, substeps = 0, pend = null;
  const n0 = warm * N;
  for (let n = 0; n <= P * N; n++) {
    if (n >= n0) { const j = n - n0, ph = n / N; t[j] = j * H; sg[j] = signalAt(p, ph); vi[j] = sg[j] + noiseAt(p, ph); vo[j] = x; }
    if (n === P * N) break;
    const ph0 = n / N, ph1 = (n + 1) / N;
    if (x === vs || x === -vs) {
      const a = w(x, vin(ph0)), b = w(x, vin((ph0 + ph1) / 2)), c = w(x, vin(ph1));
      if (x > 0 ? a >= 0 && b >= 0 && c >= 0 : a <= 0 && b <= 0 && c <= 0) { pend = null; continue; } // held on the rail
    }
    const h = H / M;
    let vA = vin(ph0);
    for (let j = 0; j < M; j++) {
      const phB = (n + (j + 1) / M) / N, vB = vin(phB);
      const b0 = (A0 * cOf(vA)) / tau, g = (A0 * (cOf(vB) - cOf(vA))) / tau / h;
      let x1 = expStep(x, alpha, b0, g, h), d = x1 - x;
      const lim = SR * h;
      if (d > lim) d = lim; else if (d < -lim) d = -lim;
      x1 = x + d;
      if (x1 > vs) x1 = vs; else if (x1 < -vs) x1 = -vs;
      substeps++;
      const tA = (n - n0 + j / M) * H;
      if (x === vs || x === -vs) {
        // The output may leave the rail only once dVo/dt points inwards: note where w crosses zero (exact for a
        // linear input), and keep it until the output really moves off the rail, which can be a few substeps later.
        const wa = w(x, vA), wb = w(x, vB), hold = (v) => (x > 0 ? v >= 0 : v <= 0);
        if (hold(wa) && !hold(wb)) { const fr = wa / (wa - wb); pend = { t: tA + fr * h, v: vA + (vB - vA) * fr, from: x > 0 ? 1 : -1 }; }
        else if (hold(wb) && x1 === x) pend = null;
        if (x1 !== x) {
          if (n >= n0) leave.push(pend || { t: tA, v: vA, from: x > 0 ? 1 : -1 });
          pend = null;
        }
      }
      if (n >= n0) {
        if (x1 !== x) for (const L of lev) if ((x < L && x1 >= L) || (x > L && x1 <= L)) cross.push({ t: tA + (h * (L - x)) / (x1 - x), L, dir: x1 > x ? 1 : -1 });
        if (Math.abs(x1) === vs) clipped = true;
      }
      x = x1; vA = vB;
    }
  }
  return { m, t, vin: vi, sig: sg, vo, N, T, H, M, show, cross, leave, substeps, clipped };
}

// Theory of a switching circuit at parameters p: thresholds, duty cycle, switching instants, edge times and
// which formulas apply. Times are within one period, measured from the start of a period (sine and triangle start at 0, rising).
export function switchTheory(p, m = model(p)) {
  const vs = m.vsat, T = 1 / p.f, an = p.noise || 0, vp = p.vp, w = TWO_PI * p.f;
  const th = { vs, T, VUT: m.VUT, VLT: m.VLT, dV: m.dV };
  // Input crossing times (rising through a level, falling through a level) for the clean signal.
  const tUp = (L) => (p.wave === 'tri' ? (((L / (4 * vp)) % 1) + 1) % 1 : ((((Math.asin(L / vp) / TWO_PI) % 1) + 1) % 1)) * T;
  const tDn = (L) => (p.wave === 'tri' ? 0.5 - L / (4 * vp) : (Math.PI - Math.asin(L / vp)) / TWO_PI) * T;
  const slopeAt = (L) => (p.wave === 'tri' ? 4 * p.f * vp : w * vp * Math.sqrt(Math.max(0, 1 - (L / vp) ** 2)));
  if (m.mode === 'cmp') {
    const r = p.vref / vp;
    th.crosses = Math.abs(p.vref) < vp * (1 - 1e-9) - an; // the input certainly crosses Vref twice per period
    th.never = Math.abs(p.vref) > vp + an; // the input never reaches Vref
    th.touch = !th.crosses && !th.never;
    th.stay = th.never ? ((p.inv ? p.vref > 0 : p.vref < 0) ? vs : -vs) : null;
    if (th.crosses) {
      const above = p.wave === 'tri' ? 0.5 - r / 2 : 0.5 - Math.asin(r) / Math.PI; // fraction of the period with vin above Vref
      th.duty = p.inv ? 1 - above : above;
      const s = slopeAt(p.vref) * m.gin;
      th.slope = s;
      th.lead = vs / (m.A0 * s); // the output leaves the rail this long before the input crosses Vref
      th.t10 = edgeTime(0.2 * vs, s, m.gbw, m.sr); th.t50 = edgeTime(vs, s, m.gbw, m.sr); th.t90 = edgeTime(1.8 * vs, s, m.gbw, m.sr); th.tFull = edgeTime(2 * vs, s, m.gbw, m.sr);
      th.edge = th.t90 - th.t10; th.delay = th.t50 - th.lead;
      th.slewLimited = 0.2 * vs >= (m.sr * m.sr) / (4 * Math.PI * m.gbw * s); // the 10 % point is reached at the slew rate
      const tr = tUp(p.vref), tf = tDn(p.vref);
      th.tHigh = (((p.inv ? tf : tr) + th.delay) % T + T) % T; th.tLow = (((p.inv ? tr : tf) + th.delay) % T + T) % T;
      th.tInHigh = p.inv ? tf : tr; th.tInLow = p.inv ? tr : tf;
      // The output reaches the opposite rail well before the next switching instant.
      th.reach = Math.min(th.duty, 1 - th.duty) * T > 1.5 * (th.tFull + th.lead);
      // Edge formulas need an edge short against the time the input slope stays constant, and against the op amp pole.
      const tanT = p.wave === 'tri' ? 0 : Math.abs(r) / Math.sqrt(1 - r * r);
      const corner = p.wave === 'tri' ? Math.min(vp - p.vref, vp + p.vref) / s : Infinity; // time to the triangle's corner
      // A slew limited edge is a straight line at SR whatever the input does, as long as the differential input stays
      // above SR/(2π·GBW) from the 10 % point to the 90 % point. Check that on the real waveform, for both edges.
      const vdSR = m.sr / (TWO_PI * m.gbw), th0 = Math.asin(Math.max(-1, Math.min(1, r)));
      const vdAt = (rise, x) => {
        if (p.wave === 'tri') { const c = rise ? (vp - p.vref) / s : (vp + p.vref) / s; return x <= c ? s * x : s * (2 * c - x); }
        return rise ? vp * (Math.sin(th0 + w * x) - Math.sin(th0)) : vp * (Math.sin(th0) - Math.sin(th0 - w * x));
      };
      const x10 = th.t10 - th.lead, x90 = th.t90 - th.lead;
      th.slewOK = th.slewLimited && [true, false].every((rise) => vdAt(rise, x10) >= 1.1 * vdSR && vdAt(rise, x90) >= 1.1 * vdSR);
      // Otherwise the formula assumes a constant input slope through the edge and a short edge against the open loop pole τ.
      const q = w * th.t90 * (1 + tanT), lead = th.t90 / m.tau;
      th.edgeOK = an === 0 && th.reach && (th.slewOK || (q <= 0.03 && lead <= 0.01 && th.t90 < 0.5 * corner));
      th.timeOK = an === 0 && th.reach && (th.slewOK || (q <= 0.2 && lead <= 0.02 && th.t90 < 0.5 * corner));
      th.transitions = an === 0 && th.reach ? 2 : null;
    }
    return th;
  }
  // Schmitt trigger.
  const hi = vp - an, lo = -vp + an; // the input surely reaches these
  const rUT = vp + an < m.VUT ? 'no' : hi > m.VUT ? 'yes' : 'maybe', rLT = -vp - an > m.VLT ? 'no' : lo < m.VLT ? 'yes' : 'maybe';
  th.reachUT = rUT; th.reachLT = rLT;
  th.both = rUT === 'yes' && rLT === 'yes';
  // Rail to rail time against the period: a slow output may never complete a switch at all.
  const slowOut = (2 * vs) / m.sr > 0.1 * T;
  th.slowOut = slowOut;
  if (rUT !== 'maybe' && rLT !== 'maybe' && !th.both && (!slowOut || (rUT === 'no' && rLT === 'no'))) {
    // At most one threshold is ever crossed: after the first crossing (if any) the output stays at one rail.
    const start = startRail(p, m);
    th.stay = rUT === 'yes' ? (p.inv ? -vs : vs) : rLT === 'yes' ? (p.inv ? vs : -vs) : start;
  }
  if (th.both) {
    // Times the clean input crosses VUT going up and VLT going down, and the shortest gap between switchings.
    const tu = tUp(m.VUT), tl = tDn(m.VLT);
    let gap = (((tl - tu) % T) + T) % T; gap = Math.min(gap, T - gap);
    const tRail = (2 * vs) / m.sr;
    th.reach = an === 0 ? gap > 1.5 * tRail + 2e-3 * T : gap > 1.5 * tRail + 0.05 * T;
    // Clean switching with noise: the hysteresis is wider than the noise peak to peak, and the input moves less than
    // half the hysteresis while the output swings from rail to rail.
    th.clean = th.reach && 2 * an < m.dV && maxSlope(p) * tRail < m.dV / 2;
    th.transitions = th.clean ? 2 : null;
    th.tUT = tu; th.tLT = tl;
  }
  return th;
}

// Measurements on the shown window of a switching simulation.
export function measureSwitch(s) {
  const { vo, N, T, cross } = s, from = vo.length - 1 - N;
  let hi = -Infinity, lo = Infinity;
  for (let k = from; k <= from + N; k++) { if (vo[k] > hi) hi = vo[k]; if (vo[k] < lo) lo = vo[k]; }
  const t0 = s.t[from], t1 = t0 + T;
  const z = cross.filter((c) => c.L === 0 && c.t >= t0 && c.t < t1);
  // Time with Vo above 0 in the last period, from the exact zero crossings.
  let high = 0, state = vo[from] > 0, last = t0;
  for (const c of z) { if (state) high += c.t - last; state = c.dir > 0; last = c.t; }
  if (state) high += t1 - last;
  const zAll = cross.filter((c) => c.L === 0);
  const ups = z.filter((c) => c.dir > 0).map((c) => c.t - t0), dns = z.filter((c) => c.dir < 0).map((c) => c.t - t0);
  // 10 to 90 % edges: pair each 10 % crossing with the next 90 % crossing in the same direction, no other crossing between.
  const edges = [];
  const lv = cross.filter((c) => c.L !== 0);
  for (let i = 0; i + 1 < lv.length; i++) {
    const a = lv[i], b = lv[i + 1];
    if (a.dir === b.dir && a.L === -b.L && a.L * a.dir < 0) edges.push({ dir: a.dir, dt: b.t - a.t, t: a.t });
  }
  return { hi, lo, duty: high / T, nTrans: z.length, nTransAll: zAll.length / s.show, ups, dns, edges, from };
}

// ---------- integrator ----------

// Exact transfer function of the integrator while the output follows: Vo/Vin at frequency f (re, im, magnitude, phase in degrees).
export function intGain(m, f) {
  const wv = TWO_PI * f, den = m.ax * m.ax + wv * wv; // bx/(jω − ax) = bx·(−ax − jω)/(ax² + ω²)
  const re = (-m.bx * m.ax) / den, im = (-m.bx * wv) / den;
  return { re, im, mag: Math.hypot(re, im), ph: (Math.atan2(im, re) * 180) / Math.PI };
}
// Textbook gain and phase: −(Rf/R)/(1 + jω·Rf·C), or −1/(jω·R·C) with no Rf. Phase of Vo against Vin, 90° to 180°.
export function intGainTb(p, f) {
  const wv = TWO_PI * f;
  if (!p.Rf) return { mag: 1 / (wv * p.R * p.C), ph: 90 };
  const x = wv * p.Rf * p.C;
  return { mag: p.Rf / p.R / Math.sqrt(1 + x * x), ph: 180 - (Math.atan(x) * 180) / Math.PI };
}
// Textbook square wave response: triangle peak to peak and the ramp slope at the start of each half period.
export function intSquareTb(p) {
  const T = 1 / p.f;
  if (!p.Rf) return { pp: (p.vp * T) / (2 * p.R * p.C), slope: p.vp / (p.R * p.C) };
  const th = Math.tanh(T / (4 * p.Rf * p.C));
  return { pp: 2 * (p.Rf / p.R) * p.vp * th, slope: (p.vp / (p.R * p.C)) * (1 + th) };
}

const xTarget = (m, p, vC) => (m.A0 * (p.vos - vC)) / (1 + m.A0);

// One step of the integrator. State {vC, x}; vinA and vinB are the input at the start and end (linear between).
function intStep(st, m, p, h, vinA, vinB) {
  const vs = m.vsat, lim = m.sr * h, gC = m.g / p.C, A0 = m.A0;
  const xt0 = xTarget(m, p, st.vC);
  if (Math.abs(xt0) <= vs && Math.abs(xt0 - st.x) <= lim) {
    // Following: vC' = aL·vC + (vin − A0·Vos/(1 + A0))·g/C, exact.
    const aL = -(m.g / (1 + A0) + m.gf) / p.C;
    st.vC = expStep(st.vC, aL, (vinA - (A0 * p.vos) / (1 + A0)) * gC, ((vinB - vinA) / h) * gC, h);
    const xu = xTarget(m, p, st.vC), xt1 = clampV(xu, vs);
    st.xu = xu; // unclamped, for interpolating the instant the output reaches a rail
    let d = xt1 - st.x;
    if (d > lim) { d = lim; st.slewed = true; } else if (d < -lim) { d = -lim; st.slewed = true; }
    st.x += d;
    if (Math.abs(st.x) >= vs) st.clipped = true;
  } else {
    // On a rail or slewing: Vo moves toward its target at up to SR (straight line), the capacitor charges
    // through R and Rf with v− = vC + Vo: vC' = −(g + gf)/C·vC + (vin − Vo)·g/C, exact.
    let d = clampV(xt0, vs) - st.x;
    if (d > lim) { d = lim; st.slewed = true; } else if (d < -lim) { d = -lim; st.slewed = true; }
    const aS = -(m.g + m.gf) / p.C, xe = st.x + d;
    st.vC = expStep(st.vC, aS, (vinA - st.x) * gC, ((vinB - vinA - d) / h) * gC, h);
    st.x = xe; st.xu = xe;
    if (Math.abs(st.x) >= vs) st.clipped = true;
  }
}

// Time simulation of the integrator. Sine and square: the last `show` periods in steady state. DC step: a window of
// 2/f; the reset switch across C opens and the input steps to Vp at 10 % of the window.
export function simulateInt(p, opts = {}) {
  const m = model(p), vs = m.vsat, A0 = m.A0;
  const st = { vC: 0, x: 0, clipped: false, slewed: false };
  if (p.wave === 'dc') {
    const W = 2 / p.f, NW = opts.N ?? 4000, H = W / NW, n0 = NW / 10;
    const t = new Float64Array(NW + 1), vi = new Float64Array(NW + 1), vo = new Float64Array(NW + 1);
    st.vC = 0; st.x = clampV(xTarget(m, p, 0), vs);
    let tSat = null;
    for (let n = 0; n <= NW; n++) {
      t[n] = n * H; vi[n] = n >= n0 ? p.vp : 0; vo[n] = st.x;
      if (n === NW) break;
      if (n >= n0) {
        const x0 = st.x; intStep(st, m, p, H, p.vp, p.vp);
        if (tSat === null && Math.abs(st.x) >= vs && Math.abs(x0) < vs) tSat = t[n] + H * Math.min(1, (vs - Math.abs(x0)) / Math.max(1e-30, Math.abs(st.xu - x0))) - t[n0];
      }
    }
    return { m, t, vin: vi, sig: vi, vo, N: NW, H, n0, T: W, tSat, clipped: st.clipped, slewed: st.slewed };
  }
  const T = 1 / p.f, N = opts.N ?? 2000, H = T / N, show = opts.show ?? 2;
  // Start on the steady state of the linear circuit, so slow circuits need no long run; then a few warm up periods.
  let x0;
  if (p.wave === 'square') x0 = m.Xdc - m.G * p.vp * Math.tanh(T / (4 * m.tauI)); // top of the triangle (G is negative)
  else x0 = m.Xdc + p.vp * intGain(m, p.f).im;
  if (Math.abs(x0) <= vs) { st.x = x0; st.vC = p.vos - (x0 * (1 + A0)) / A0; }
  else { st.x = Math.sign(x0) * vs; st.vC = -st.x; }
  const tauS = p.C / (m.g + m.gf), lin = Math.abs(x0) <= vs * 0.999;
  const warm = opts.warm ?? (lin ? 1 : Math.max(1, Math.min(30, Math.ceil((5 * tauS) / T))));
  const total = (warm + show) * N, keep = show * N, start = total - keep;
  const t = new Float64Array(keep + 1), vi = new Float64Array(keep + 1), vo = new Float64Array(keep + 1);
  let clipped = false, slewed = false;
  for (let n = 0; n <= total; n++) {
    const ph = n / N;
    if (n >= start) {
      const j = n - start; t[j] = j * H; vo[j] = st.x;
      vi[j] = p.wave === 'square' ? signalAt(p, n === total ? ph - 0.5 / N : ph + 0.5 / N) : signalAt(p, ph);
      if (n > start) { clipped ||= st.clipped; slewed ||= st.slewed; }
    }
    if (n === total) break;
    st.clipped = false; st.slewed = false;
    if (p.wave === 'square') { const v = signalAt(p, ph + 0.5 / N); intStep(st, m, p, H, v, v); }
    else intStep(st, m, p, H, signalAt(p, ph), signalAt(p, (n + 1) / N));
  }
  return { m, t, vin: vi, sig: vi, vo, N, H, T, show, clipped, slewed };
}

// Fundamental of one period by a discrete Fourier sum: amplitude and phase (degrees) relative to sin(ωt).
function fundamental(y, N, from) {
  let a = 0, b = 0;
  for (let k = 0; k < N; k++) { const th = (TWO_PI * k) / N; a += y[from + k] * Math.sin(th); b += y[from + k] * Math.cos(th); }
  a *= 2 / N; b *= 2 / N;
  return { amp: Math.hypot(a, b), ph: (Math.atan2(b, a) * 180) / Math.PI };
}
export function measureInt(s) {
  const { vo, N } = s, from = vo.length - 1 - N;
  let hi = -Infinity, lo = Infinity, mean = 0;
  for (let k = from; k < from + N; k++) { hi = Math.max(hi, vo[k]); lo = Math.min(lo, vo[k]); mean += vo[k] / N; }
  const fo = fundamental(vo, N, from), fi = fundamental(s.vin, N, from);
  let ph = fo.ph - fi.ph; ph = ((ph % 360) + 360) % 360;
  return { hi, lo, pp: hi - lo, mean, amp: fo.amp, gain: fo.amp / Math.max(1e-300, fi.amp), ph, slope0: (vo[from + 1] - vo[from]) / s.H, from };
}
// Gain at frequency f found by simulation of a small sine (output near 1 V peak, no offset).
export function intSimGain(p, f) {
  // Output small enough to stay linear: at most 1 V, a fifth of Vsat, and a fifth of the slew rate limited amplitude.
  const m = model({ ...p, vos: 0 }), g = intGain(m, f).mag, out = Math.min(1, 0.2 * m.vsat, (0.2 * m.sr) / (TWO_PI * f));
  const vp = Math.min(10, out / Math.max(g, 1e-12));
  const s = simulateInt({ ...p, vos: 0, wave: 'sine', f, vp }), r = measureInt(s);
  return { gain: r.gain, ph: r.ph, vp };
}
// Offset drift with no Rf: the input is held at 0 V, the reset switch opens at t = 0 and Vos ramps the output.
export function intDrift(p) {
  const m = model(p), vs = m.vsat;
  if (!p.vos || p.Rf) return null;
  const tTb = (vs * p.R * p.C) / p.vos, W = 1.25 * tTb, NW = 4000, H = W / NW;
  const st = { vC: 0, x: clampV(xTarget(m, p, 0), vs), clipped: false, slewed: false };
  const x0 = st.x;
  let tSat = null, xq = null;
  for (let n = 0; n < NW; n++) {
    const xa = st.x; intStep(st, m, p, H, 0, 0);
    if (n === NW / 100 - 1) xq = st.x;
    if (tSat === null && st.x >= vs && xa < vs) tSat = n * H + H * Math.min(1, (vs - xa) / Math.max(1e-30, st.xu - xa));
  }
  // Exact time for the following circuit (finite A0 makes the ramp a very slow exponential towards A0·Vos).
  const tEx = Math.log((vs - m.Xdc) / (x0 - m.Xdc)) / m.ax, rEx = m.ax * x0 + m.dx;
  return { rateTb: p.vos / (p.R * p.C), rate: (xq - x0) / (W / 100), tTb, tSat, tEx, rEx };
}

// The operating state of the integrator, from theory.
export function intState(p, m = model(p)) {
  const vs = m.vsat, T = 1 / p.f;
  const st = { vs };
  st.dc = m.hasRf ? m.dcTb : p.vos ? Infinity : 0;
  if (p.wave === 'sine') {
    const g = intGainTb(p, p.f); st.g = g; st.A = g.mag * p.vp; st.top = st.A + Math.abs(st.dc);
    st.need = TWO_PI * p.f * st.A; st.clip = st.top > vs; st.slew = st.need > m.sr;
  } else if (p.wave === 'square') {
    const q = intSquareTb(p); st.pp = q.pp; st.slope0 = q.slope;
    const amp = m.hasRf ? Math.max(q.pp / 2, 0) : q.pp / 2;
    st.top = amp + Math.abs(st.dc); st.clip = st.top > vs; st.need = q.slope; st.slew = q.slope > m.sr;
  } else {
    const W = 2 / p.f, after = 0.9 * W;
    // Just after the switch opens the output sits at Vos, so the Rf current cancels: slope −(Vp − Vos)/(R·C).
    st.slope0 = (p.vp - p.vos) / (p.R * p.C);
    st.x0 = p.vos;
    st.final = m.hasRf ? -(p.Rf / p.R) * p.vp + p.vos * (1 + p.Rf / p.R) : -Math.sign(p.vp - p.vos) * Infinity;
    const L = -vs;
    if (m.hasRf) st.tSat = st.final < L ? -m.RfC * Math.log((st.final - L) / (st.final - st.x0)) : null;
    else st.tSat = (vs + st.x0) / st.slope0;
    st.after = after; st.slew = st.slope0 > m.sr;
    st.clip = st.tSat !== null && st.tSat < after;
  }
  return st;
}

// ---------- theory vs simulated ----------

// Why a textbook formula does not apply: [what the theory column says, what the simulated column says].
export const NOTES = {
  nocross: ['input never reaches Vref', 'output stays on one rail'],
  touch: ['input only just reaches Vref', 'switching not certain'],
  noreach: ['output cannot reach the rail', 'the next switching comes first'],
  noise: ['noise on the input', 'no single formula'],
  slowedge: ['edge too slow for the formula', 'input slope changes during it'],
  noedge: ['no edge in the window', 'nothing to measure'],
  chatter: ['2 without noise', 'chatter, expected with noise'],
  chatter2: ['2 if ΔV is above noise p-p', 'noise or a slow edge can chatter'],
  noreachS: ['output cannot reach the rail', 'thresholds too close in time'],
  once: ['crossed once, then never', 'output stays on one rail'],
  below: ['input never reaches it', 'output stays on one rail'],
  maybe: ['input only just reaches it', 'switching not certain'],
  clip: ['output clips', 'needs a linear output'],
  slew: ['output slews', 'needs a linear output'],
  A0: ['finite A0 moves the result', 'formula assumes A0 is infinite'],
  shortRfC: ['Rf·C short against the period', 'works as an amplifier here'],
  window: ['outside the time window', 'lower f to see it'],
  lossy: ['Rf/R too small', 'gain never well above 1'],
  fast: ['too fast for the time base', 'raise f to zoom in'],
};

// Theory vs simulated rows. Each row: { name, unit, theory, sim, err, kind, tol, pass } where kind is 'rel' (err in
// percent), 'abs' (err in the row unit), 'pt' (percentage points) or 'per' (percent of the period);
// or { name, note, sim?, unit? } when the textbook formula does not apply at this setting.
export function accuracy(p) {
  return p.mode === 'int' ? accuracyInt(p) : accuracySwitch(p);
}

function accuracySwitch(p) {
  const s = simulateSwitch(p), m = s.m, r = measureSwitch(s), th = switchTheory(p, m), rows = [], vs = m.vsat, T = 1 / p.f;
  const rel = (name, unit, theory, sim, tol) => { const err = (Math.abs(sim - theory) / Math.max(Math.abs(theory), 1e-30)) * 100; rows.push({ name, unit, theory, sim, err, kind: 'rel', tol, pass: err <= tol }); };
  const abs = (name, unit, theory, sim, tolA, tolR = 0) => { const err = Math.abs(sim - theory); rows.push({ name, unit, theory, sim, err, kind: 'abs', tol: tolA + tolR * Math.abs(theory), pass: err <= tolA + tolR * Math.abs(theory) }); };
  const note = (name, n, extra = {}) => rows.push({ name, note: n, ...extra });
  const circ = (a, b) => { let d = (((b - a) % T) + T) % T; if (d > T / 2) d -= T; return d; };
  const timeRow = (name, theory, list) => {
    if (!list.length) return note(name, 'noedge');
    const sim = list[list.length - 1], err = (Math.abs(circ(theory, sim)) / T) * 100, tol = 0.1 + ((0.02 * th.delay) / T) * 100;
    rows.push({ name, unit: 's', theory, sim: theory + circ(theory, sim), err, kind: 'per', tol, pass: err <= tol });
  };
  if (m.mode === 'cmp') {
    if (th.never) {
      abs('Output stays at', 'V', th.stay, th.stay > 0 ? r.lo : r.hi, 1e-6 * vs);
      note('Duty cycle', 'nocross'); note('Output transitions per period', 'nocross', { sim: r.nTrans, unit: '' });
    } else if (th.touch) {
      note('Output high level +Vsat', 'touch'); note('Duty cycle', 'touch'); note('Output transitions per period', 'touch', { sim: r.nTrans, unit: '' });
    } else {
      if (th.reach) { rel('Output high level +Vsat', 'V', vs, r.hi, 0.1); rel('Output low level −Vsat', 'V', -vs, r.lo, 0.1); }
      else { note('Output high level +Vsat', 'noreach'); note('Output low level −Vsat', 'noreach'); }
      if (p.noise) note('Duty cycle', 'noise');
      else if (th.reach) abs('Duty cycle', '%', th.duty * 100, r.duty * 100, 0.1);
      else note('Duty cycle', 'noreach');
      if (th.timeOK) { timeRow('Output switches high at', th.tHigh, r.ups); timeRow('Output switches low at', th.tLow, r.dns); }
      else { note('Output switches high at', p.noise ? 'noise' : !th.reach ? 'noreach' : 'slowedge'); }
      const e = r.edges.filter((x) => x.dir > 0);
      if (th.edgeOK && e.length) rel(th.slewLimited ? 'Edge time 10 to 90 %, 0.8·2Vsat/SR' : 'Edge time 10 to 90 %, GBW limited', 's', th.edge, e[e.length - 1].dt, 1);
      else note('Edge time 10 to 90 %', p.noise ? 'noise' : !th.reach ? 'noreach' : 'slowedge');
      if (th.transitions) abs('Output transitions per period', '', 2, r.nTrans, 0);
      else note('Output transitions per period', p.noise ? 'chatter' : 'noreach', { sim: r.nTrans, unit: '' });
    }
  } else {
    const fromHigh = s.leave.filter((e) => e.from > 0), fromLow = s.leave.filter((e) => e.from < 0);
    // Inverting: the output leaves +Vsat when vin rises through VUT. Non-inverting: it leaves −Vsat there.
    const atUT = p.inv ? fromHigh : fromLow, atLT = p.inv ? fromLow : fromHigh;
    const mean = (l) => l.reduce((a, e) => a + e.v, 0) / l.length;
    const tA = 1e-3, tR = 2e-3;
    if (th.both && th.reach) {
      if (atUT.length) abs('Upper threshold VUT', 'V', m.VUT, mean(atUT), tA, tR); else note('Upper threshold VUT', 'noedge');
      if (atLT.length) abs('Lower threshold VLT', 'V', m.VLT, mean(atLT), tA, tR); else note('Lower threshold VLT', 'noedge');
      if (atUT.length && atLT.length) abs('Hysteresis width ΔV', 'V', m.dV, mean(atUT) - mean(atLT), 2 * tA, tR);
      rel('Output high level +Vsat', 'V', vs, r.hi, 0.1); rel('Output low level −Vsat', 'V', -vs, r.lo, 0.1);
      if (th.transitions) abs('Output transitions per period', '', 2, r.nTrans, 0);
      else note('Output transitions per period', 'chatter2', { sim: r.nTrans, unit: '' });
    } else if (th.both) {
      note('Upper threshold VUT', 'noreachS'); note('Lower threshold VLT', 'noreachS'); note('Output transitions per period', 'noreachS', { sim: r.nTrans, unit: '' });
    } else if (th.stay !== undefined) {
      note('Upper threshold VUT', th.reachUT === 'yes' ? 'once' : 'below'); note('Lower threshold VLT', th.reachLT === 'yes' ? 'once' : 'below');
      abs('Output stays at', 'V', th.stay, th.stay > 0 ? r.lo : r.hi, 1e-6 * vs);
    } else {
      note('Upper threshold VUT', 'maybe'); note('Lower threshold VLT', 'maybe'); note('Output transitions per period', 'maybe', { sim: r.nTrans, unit: '' });
    }
  }
  return { rows, sim: s, meas: r, th, m };
}

function accuracyInt(p) {
  const s = simulateInt(p), m = s.m, st = intState(p, m), rows = [], vs = m.vsat;
  const rel = (name, unit, theory, sim, tol) => { const err = (Math.abs(sim - theory) / Math.max(Math.abs(theory), 1e-30)) * 100; rows.push({ name, unit, theory, sim, err, kind: 'rel', tol, pass: err <= tol }); };
  const absr = (name, unit, theory, sim, tolA, tolR) => { const err = Math.abs(sim - theory), tol = tolA + tolR * Math.abs(theory); rows.push({ name, unit, theory, sim, err, kind: 'abs', tol, pass: err <= tol }); };
  const degr = (name, theory, sim, tol) => { let d = sim - theory; d = ((d + 540) % 360) - 180; rows.push({ name, unit: '°', theory, sim: theory + d, err: Math.abs(d), kind: 'deg', tol, pass: Math.abs(d) <= tol }); };
  const note = (name, n, extra = {}) => rows.push({ name, note: n, ...extra });
  const devA0 = (tb, ex) => Math.abs(ex / tb - 1); // how far the finite A0 moves the textbook value
  const near = (x, lim) => Math.abs(x / lim - 1) < 0.01;
  let r = null;
  if (p.wave !== 'dc') r = measureInt(s);
  if (p.wave === 'sine') {
    const ex = intGain(m, p.f), lin = !st.clip && !st.slew && !near(st.top, vs) && !near(st.need, m.sr);
    if (lin && devA0(st.g.mag, ex.mag) < 1e-3) {
      rel('Gain |Vo/Vin| at f', '', st.g.mag, r.gain, 0.3);
      degr('Phase of Vo against Vin', st.g.ph, r.ph, 0.2);
    } else note('Gain |Vo/Vin| at f', !lin ? (st.clip ? 'clip' : 'slew') : 'A0');
  } else if (p.wave === 'square') {
    const lin = !st.clip && !st.slew && !near(st.top, vs) && !near(st.need, m.sr);
    const G = Math.abs(m.G), ppEx = 2 * G * p.vp * Math.tanh(1 / p.f / (4 * m.tauI));
    if (lin && devA0(st.pp, ppEx) < 1e-3) rel('Triangle peak to peak', 'V', st.pp, r.pp, 0.3);
    else note('Triangle peak to peak', !lin ? (st.clip ? 'clip' : 'slew') : 'A0');
    const slopeEx = (G * p.vp * (1 + Math.tanh(1 / p.f / (4 * m.tauI)))) / m.tauI;
    if (lin && m.RfC >= 0.5 / p.f && devA0(st.slope0, slopeEx) < 1e-3) rel('Ramp slope at a half period start', 'V/s', st.slope0, Math.abs(r.slope0), 0.3);
    else note('Ramp slope at a half period start', !lin ? (st.clip ? 'clip' : 'slew') : m.RfC < 0.5 / p.f ? 'shortRfC' : 'A0');
  } else {
    // DC step from reset.
    const k0 = s.n0, sl = Math.abs((s.vo[k0 + 1] - s.vo[k0]) / s.H), slEx = Math.abs((m.bx * p.vp + m.ax * s.vo[k0] + m.dx));
    // Resolvable: the ramp lasts at least 50 time steps before it reaches the rail.
    const res = (vs - Math.abs(st.x0)) / st.slope0 >= 50 * s.H;
    if (!st.slew && res && m.RfC >= s.T && devA0(st.slope0, slEx) < 1e-3) rel('Ramp slope after the step', 'V/s', st.slope0, sl, 0.3);
    else note('Ramp slope after the step', st.slew ? 'slew' : !res ? 'fast' : m.RfC < s.T ? 'shortRfC' : 'A0');
    if (st.tSat !== null && st.tSat < st.after * 0.98 && !st.slew && st.tSat >= 20 * s.H && m.RfC >= 20 * s.H) {
      const fEx = m.G * p.vp + m.Xdc, ok = !m.hasRf || (devA0(st.final, fEx) < 1e-3 && Math.abs(st.final) > 1.1 * vs);
      if (s.tSat !== null && ok) rel(m.hasRf ? 'Time to reach −Vsat, Rf·C·ln(…)' : 'Time to reach −Vsat, Vsat·R·C/Vin', 's', st.tSat, s.tSat, 0.5);
      else note('Time to reach −Vsat', s.tSat === null ? 'noedge' : 'A0');
    } else if (m.hasRf && st.tSat === null && Math.abs(st.final) < vs && 7 * m.RfC < st.after && !st.slew) {
      absr('Final output −(Rf/R)·Vin', 'V', st.final, s.vo[s.vo.length - 1], 1e-3, 3e-3);
    } else note('Time to reach −Vsat', st.slew ? 'slew' : st.tSat !== null && st.tSat < st.after ? 'fast' : 'window');
  }
  if (p.wave !== 'dc' && p.vos && m.hasRf) {
    const ok = !st.clip && !st.slew && !near(st.top, vs);
    if (ok && devA0(m.dcTb, m.Xdc) < 2e-3) absr('Output DC level Vos·(1 + Rf/R)', 'V', m.dcTb, r.mean, 1e-4, 3e-3);
    else note('Output DC level Vos·(1 + Rf/R)', !ok ? 'clip' : 'A0');
  }
  if (p.vos && !m.hasRf) {
    const d = intDrift(p);
    if (!(d.rate > 0) || d.tSat === null) note('Drift rate Vos/(R·C)', 'slew');
    else {
      if (devA0(d.rateTb, d.rEx) < 1e-3) rel('Drift rate Vos/(R·C), from reset', 'V/s', d.rateTb, d.rate, 0.5);
      else note('Drift rate Vos/(R·C), from reset', 'A0');
      if (devA0(d.tTb, d.tEx) < 2.5e-3) rel('Time to saturate Vsat·R·C/Vos', 's', d.tTb, d.tSat, 0.5);
      else note('Time to saturate Vsat·R·C/Vos', 'A0', { sim: d.tSat, unit: 's' });
    }
  }
  // Corner frequencies, measured with small sine waves.
  if (m.hasRf) {
    const gm = intSimGain(p, m.fL), G0 = p.Rf / p.R, fLs = m.fL / Math.sqrt(Math.max(1e-12, (G0 / gm.gain) ** 2 - 1));
    const ex = intGain(m, m.fL).mag, tb = G0 / Math.SQRT2;
    if (devA0(tb, ex) < 5e-4) rel('Lower corner fL = 1/(2π·Rf·C)', 'Hz', m.fL, fLs, 0.5);
    else note('Lower corner fL = 1/(2π·Rf·C)', 'A0');
  }
  {
    const G0 = m.hasRf ? p.Rf / p.R : Infinity;
    if (G0 < 30) note('Unity gain frequency 1/(2π·R·C)', 'lossy');
    else {
      const gm = intSimGain(p, m.fu), ex = intGain(m, m.fu).mag, tb = intGainTb(p, m.fu).mag;
      if (devA0(1, ex) < 1e-3 && devA0(1, tb) < 1e-3) rel('Unity gain frequency 1/(2π·R·C)', 'Hz', m.fu, m.fu * gm.gain, 0.5);
      else note('Unity gain frequency 1/(2π·R·C)', 'A0');
    }
  }
  return { rows, sim: s, meas: r, st, m };
}

// ---------- transfer curves ----------

// Static (very slow input) transfer of a switching circuit: for the comparator one curve; for the Schmitt trigger
// the two branches of the hysteresis loop. Each branch is { x, y, dir } with dir +1 for a rising input.
export function switchTransfer(p, xmax, n = 400, m = model(p)) {
  const vs = m.vsat, xs = Array.from({ length: n + 1 }, (_, k) => -xmax + (2 * xmax * k) / n);
  if (m.mode === 'cmp') {
    const y = xs.map((v) => clampV(m.A0 * (p.inv ? p.vref - v : v - p.vref), vs));
    return { m, branches: [{ x: xs, y, dir: 0 }] };
  }
  // Rising input: the output starts at the "low input" rail and flips at VUT. Falling: flips at VLT.
  const lowRail = p.inv ? vs : -vs;
  return { m, branches: [{ x: xs, y: xs.map((v) => (v < m.VUT ? lowRail : -lowRail)), dir: 1 }, { x: xs, y: xs.map((v) => (v > m.VLT ? -lowRail : lowRail)), dir: -1 }] };
}
