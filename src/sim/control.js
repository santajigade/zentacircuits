// Control lab engine: a PID controller closing the loop around a first order, second order or lagging process.
// Plain JS, no DOM, shared by the browser lab (src/components/sims/ControlSim.astro), figure scripts and Node tests.
//
// Plant (process), gain K and time constants in seconds:
//   first   G(s) = K / (τ1 s + 1)
//   second  G(s) = K / ((τ1 s + 1)(τ2 s + 1))
//   lag     G(s) = K / ((τ1 s + 1)(τ2 s + 1)³)   one main lag plus a chain of three small lags (a stand-in for a
//                                                   process with transport delay; it can be driven unstable by P alone)
// Controller, parallel (independent gain) form with a first order filter on the derivative:
//   C(s) = Kp + Ki / s + Kd s / (Tf s + 1),  Tf = Kd / (N Kp)  (N = 10 by default, so the filter acts at N / Td)
//   Modes P, PI, PD and PID switch the I and D terms off (Ki = 0 or Kd = 0). The D term can act on the error
//   (setpoint step gives a "derivative kick") or on the measurement only (−y), which removes the kick.
// Loop: e = r − y, u = controller output, the load disturbance d adds to u at the plant input. r and d are steps.
// Units: setpoint, output and controller output in % of span; time in s; Ki in 1/s; Kd in s.
//
// The closed loop is linear, x' = A x + B [r d]. It is solved exactly with the matrix exponential of the
// augmented matrix [[A, B], [0, 0]] (scaling and squaring with a (6, 6) Padé approximant), so every step is exact
// for step inputs and the method is stable for any gains and time constants. Stability comes from the
// Routh-Hurwitz test on the closed loop characteristic polynomial Dp·Dc + K·Nc; the poles are its roots (Aberth).

export const KPS = [0.1, 0.15, 0.2, 0.3, 0.5, 0.7, 1, 1.5, 2, 3, 5, 7, 10, 15, 20, 30, 50];
export const KIS = [0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10];
export const KDS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20];
export const KS = [0.5, 1, 2, 5];
export const TAU1S = [0.5, 1, 2, 5, 10, 20, 50];
export const TAU2S = [0.1, 0.2, 0.5, 1, 2, 5];
export const PLANTS = { first: 'First order', second: 'Second order', lag: 'Process with lag' };
export const MODES = { p: 'P', pi: 'PI', pd: 'PD', pid: 'PID' };
export const DEFAULTS = { plant: 'lag', mode: 'pid', Kp: 2, Ki: 0.2, Kd: 2, K: 1, tau1: 10, tau2: 1, R: 10, dist: false, dsize: 20, dmeas: false, N: 10 };

export const hasI = (p) => p.mode === 'pi' || p.mode === 'pid';
export const hasD = (p) => p.mode === 'pd' || p.mode === 'pid';
export const lags = (p) => (p.plant === 'first' ? [p.tau1] : p.plant === 'second' ? [p.tau1, p.tau2] : [p.tau1, p.tau2, p.tau2, p.tau2]);
export const Tf = (p) => (hasD(p) ? p.Kd / ((p.N ?? 10) * p.Kp) : 0);

export function step125(x) {
  if (!(x > 0)) return 1;
  const e = 10 ** Math.floor(Math.log10(x)), f = x / e;
  return (f <= 1.0000001 ? 1 : f <= 2.0000001 ? 2 : f <= 5.0000001 ? 5 : 10) * e;
}
// Plot window: stepped 1, 2, 5 from the plant time constants only, so gain changes move the curve, not the axis.
export const windowOf = (p) => step125(3 * lags(p).reduce((a, b) => a + b, 0));

// ---------- polynomials (ascending powers) ----------
const pmul = (a, b) => { const r = new Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => (r[i + j] += x * y))); return r; };
const padd = (a, b) => Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] ?? 0) + (b[i] ?? 0));
const pscale = (a, k) => a.map((x) => x * k);
export function polys(p) {
  const Dp = lags(p).reduce((acc, t) => pmul(acc, [1, t]), [1]);
  const DI = hasI(p) ? [0, 1] : [1], DD = hasD(p) ? [1, Tf(p)] : [1];
  const Dc = pmul(DI, DD);
  let Nc = pscale(Dc, p.Kp);
  if (hasI(p)) Nc = padd(Nc, pscale(DD, p.Ki));
  if (hasD(p)) Nc = padd(Nc, pscale(pmul([0, 1], DI), p.Kd));
  const ch = padd(pmul(Dp, Dc), pscale(Nc, p.K));
  return { Dp, Dc, Nc, ch };
}

// Routh-Hurwitz: number of sign changes in the first column = number of closed loop poles in the right half plane.
export function routh(asc) {
  const c = [...asc].reverse(); // descending
  while (c.length > 1 && c[0] === 0) c.shift();
  const n = c.length - 1;
  if (n < 1) return { rhp: 0, col: c };
  const scale = Math.max(...c.map(Math.abs));
  const eps = 1e-12 * scale;
  let r0 = c.filter((_, i) => i % 2 === 0), r1 = c.filter((_, i) => i % 2 === 1);
  const col = [r0[0]];
  let deg = n;
  while (deg >= 1) {
    if (r1.every((x) => Math.abs(x) <= eps)) {
      // Row of zeros: use the derivative of the auxiliary polynomial built from the row above.
      r1 = r0.map((x, i) => x * (deg - 2 * i)).filter((_, i) => deg - 2 * i > 0);
      if (!r1.length) r1 = [eps];
    }
    if (Math.abs(r1[0]) <= eps) r1[0] = eps * Math.sign(r1[0] || 1);
    col.push(r1[0]);
    const r2 = [];
    for (let i = 0; i < r0.length - 1; i++) r2.push((r1[0] * (r0[i + 1] ?? 0) - r0[0] * (r1[i + 1] ?? 0)) / r1[0]);
    r0 = r1; r1 = r2.length ? r2 : [0]; deg--;
  }
  let rhp = 0;
  for (let i = 1; i < col.length; i++) if (Math.sign(col[i]) !== Math.sign(col[i - 1])) rhp++;
  return { rhp, col };
}

// Polynomial roots by the Aberth method on a rescaled polynomial, polished by Newton steps on the original.
export function roots(asc) {
  let a = [...asc];
  while (a.length > 1 && a[a.length - 1] === 0) a.pop();
  let zeros = 0;
  while (a.length > 1 && a[0] === 0) { a.shift(); zeros++; }
  const n = a.length - 1, out = Array.from({ length: zeros }, () => [0, 0]);
  if (n < 1) return out;
  const c = Math.abs(a[0] / a[n]) ** (1 / n) || 1; // typical root size
  const b = a.map((x, i) => (x * c ** (i - n)) / a[n]); // monic in z = s / c
  const ev = (z) => { let pr = 1, pi = 0, dr = 0, di = 0; for (let i = n - 1; i >= 0; i--) { const ndr = dr * z[0] - di * z[1] + pr, ndi = dr * z[1] + di * z[0] + pi; dr = ndr; di = ndi; const npr = pr * z[0] - pi * z[1] + b[i], npi = pr * z[1] + pi * z[0]; pr = npr; pi = npi; } return [pr, pi, dr, di]; };
  const div = (x, y) => { const d = y[0] * y[0] + y[1] * y[1]; return [(x[0] * y[0] + x[1] * y[1]) / d, (x[1] * y[0] - x[0] * y[1]) / d]; };
  let z = Array.from({ length: n }, (_, k) => { const th = (2 * Math.PI * k) / n + 0.4; return [1.3 * Math.cos(th), 1.3 * Math.sin(th)]; });
  for (let it = 0; it < 500; it++) {
    let moved = 0;
    z = z.map((zk, k) => {
      const [pr, pi, dr, di] = ev(zk);
      if (pr === 0 && pi === 0) return zk;
      const ratio = div([pr, pi], [dr, di]);
      let sr = 0, si = 0;
      z.forEach((zj, j) => { if (j !== k) { const w = div([1, 0], [zk[0] - zj[0], zk[1] - zj[1]]); sr += w[0]; si += w[1]; } });
      const den = [1 - (ratio[0] * sr - ratio[1] * si), -(ratio[0] * si + ratio[1] * sr)];
      const w = div(ratio, den);
      moved = Math.max(moved, Math.hypot(w[0], w[1]) / Math.max(1e-300, Math.hypot(zk[0], zk[1])));
      return [zk[0] - w[0], zk[1] - w[1]];
    });
    if (moved < 1e-15) break;
  }
  return out.concat(z.map((q) => {
    let s = [q[0] * c, q[1] * c];
    for (let k = 0; k < 3; k++) { // Newton on the original polynomial
      let pr = 0, pi = 0, dr = 0, di = 0;
      for (let i = a.length - 1; i >= 0; i--) { const ndr = dr * s[0] - di * s[1] + pr, ndi = dr * s[1] + di * s[0] + pi; dr = ndr; di = ndi; const npr = pr * s[0] - pi * s[1] + a[i], npi = pr * s[1] + pi * s[0]; pr = npr; pi = npi; }
      const d = dr * dr + di * di; if (!d) break;
      const st = [(pr * dr + pi * di) / d, (pi * dr - pr * di) / d];
      if (!(Math.hypot(st[0], st[1]) < 1e-3 * Math.hypot(s[0], s[1]))) break;
      s = [s[0] - st[0], s[1] - st[1]];
    }
    if (Math.abs(s[1]) < 1e-9 * Math.hypot(s[0], s[1])) s[1] = 0;
    return s;
  })).sort((x, y) => y[0] - x[0] || y[1] - x[1]);
}

// ---------- state space ----------
// States: plant lags x0..x(m−1) (y = last), integrator xi, derivative filter xd. Inputs w = [r, d].
export function stateSpace(p) {
  const T = lags(p), m = T.length, I = hasI(p), D = hasD(p), tf = Tf(p);
  const n = m + (I ? 1 : 0) + (D ? 1 : 0), iI = m, iD = m + (I ? 1 : 0);
  const Z = (r, c) => Array.from({ length: r }, () => new Array(c).fill(0));
  // u = Cu x + Du w ; y = x[m−1]
  const Cu = new Array(n).fill(0), Du = [0, 0];
  Cu[m - 1] -= p.Kp; Du[0] += p.Kp;
  if (I) Cu[iI] += p.Ki;
  if (D) { const g = p.Kd / tf; if (p.dmeas) Cu[m - 1] -= g; else { Cu[m - 1] -= g; Du[0] += g; } Cu[iD] -= g; }
  const A = Z(n, n), B = Z(n, 2);
  for (let j = 0; j < n; j++) A[0][j] = (p.K * Cu[j]) / T[0];
  A[0][0] -= 1 / T[0];
  B[0][0] = (p.K * Du[0]) / T[0]; B[0][1] = p.K / T[0];
  for (let i = 1; i < m; i++) { A[i][i - 1] = 1 / T[i]; A[i][i] = -1 / T[i]; }
  if (I) { A[iI][m - 1] = -1; B[iI][0] = 1; }
  if (D) { if (p.dmeas) A[iD][m - 1] = -1 / tf; else { A[iD][m - 1] = -1 / tf; B[iD][0] = 1 / tf; } A[iD][iD] = -1 / tf; }
  return { A, B, Cu, Du, n, m, iI, iD };
}

const matmul = (X, Y) => X.map((row) => Y[0].map((_, j) => row.reduce((s, x, k) => s + x * Y[k][j], 0)));
function solve(Am, Bm) { // Gaussian elimination with partial pivoting, Am X = Bm
  const n = Am.length, a = Am.map((r, i) => [...r, ...Bm[i]]), w = a[0].length;
  for (let c = 0; c < n; c++) {
    let piv = c; for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[piv][c])) piv = r;
    [a[c], a[piv]] = [a[piv], a[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const f = a[r][c] / a[c][c]; if (f) for (let k = c; k < w; k++) a[r][k] -= f * a[c][k]; }
  }
  return a.map((r, i) => r.slice(n).map((x) => x / a[i][i]));
}
export function expm(M) {
  const n = M.length, norm = Math.max(...M.map((r) => r.reduce((s, x) => s + Math.abs(x), 0)));
  const s = norm > 0.5 ? Math.ceil(Math.log2(norm / 0.5)) : 0, k = 2 ** -s;
  const X = M.map((r) => r.map((x) => x * k));
  const c = [1, 1 / 2, 5 / 44, 1 / 66, 1 / 792, 1 / 15840, 1 / 665280];
  const Id = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  let P = Id, Nn = Id.map((r) => [...r]), Dd = Id.map((r) => [...r]);
  for (let q = 1; q <= 6; q++) {
    P = matmul(P, X);
    const sg = q % 2 ? -1 : 1;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { Nn[i][j] += c[q] * P[i][j]; Dd[i][j] += sg * c[q] * P[i][j]; }
  }
  let E = solve(Dd, Nn);
  for (let i = 0; i < s; i++) E = matmul(E, E);
  return E;
}
// Exact zero order hold discretisation: x(t + h) = Φ x(t) + Γ w for inputs held constant over the step.
export function discretise(A, B, h) {
  const n = A.length, mI = B[0].length;
  const M = Array.from({ length: n + mI }, (_, i) => Array.from({ length: n + mI }, (_, j) => (i < n ? (j < n ? A[i][j] : B[i][j - n]) * h : 0)));
  const E = expm(M);
  return { Phi: E.slice(0, n).map((r) => r.slice(0, n)), Gam: E.slice(0, n).map((r) => r.slice(n)) };
}
const stepX = (Phi, Gam, x, w) => Phi.map((r, i) => r.reduce((s, v, j) => s + v * x[j], 0) + Gam[i][0] * w[0] + Gam[i][1] * w[1]);

// ---------- analysis ----------
export function analyse(p) {
  const P = polys(p), rt = routh(P.ch), poles = roots(P.ch);
  const stable = rt.rhp === 0;
  const slow = poles.reduce((mn, q) => Math.min(mn, Math.abs(q[0])), Infinity);
  const dom = poles.filter((q) => q[1] > 0).sort((x, y) => y[0] - x[0])[0];
  const domPair = dom ? { wn: Math.hypot(dom[0], dom[1]), zeta: -dom[0] / Math.hypot(dom[0], dom[1]) } : null;
  // DC gain of the loop for a setpoint step and for a load disturbance (type 0 loop without I action)
  const KL = p.K * p.Kp;
  const yss = (R, d) => (hasI(p) ? R : (KL * R + p.K * d) / (1 + KL));
  return { ...P, rhp: rt.rhp, routhCol: rt.col, poles, stable, slow, domPair, yss };
}

// Ultimate gain Ku and period Pu of the plant under P control (phase crossover of G(jω)); null if none exists.
export function ultimate(p) {
  const T = lags(p);
  if (T.length < 3) return null;
  const ph = (w) => T.reduce((s, t) => s + Math.atan(w * t), 0);
  let lo = 0, hi = 1;
  while (ph(hi) < Math.PI) hi *= 2;
  for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (ph(mid) < Math.PI) lo = mid; else hi = mid; }
  const w = (lo + hi) / 2, mag = T.reduce((s, t) => s / Math.hypot(1, w * t), p.K);
  return { Ku: 1 / mag, Pu: (2 * Math.PI) / w, w };
}
// Ziegler-Nichols closed loop (ultimate gain) rules in parallel form: Ki = Kp / Ti, Kd = Kp Td.
export function zieglerNichols(p) {
  const u = ultimate(p); if (!u) return null;
  const P = { Kp: 0.5 * u.Ku }, PI = { Kp: 0.45 * u.Ku, Ti: u.Pu / 1.2 }, PID = { Kp: 0.6 * u.Ku, Ti: u.Pu / 2, Td: u.Pu / 8 };
  return { ...u, p: P, pi: { ...PI, Ki: PI.Kp / PI.Ti }, pid: { ...PID, Ki: PID.Kp / PID.Ti, Kd: PID.Kp * PID.Td } };
}

const CAP = 1e6;
// Display run: N steps over the window, load disturbance (if on) at half the window. Bounded: stops if it diverges.
export function simulate(p, { N = 2000, T = windowOf(p), td = T / 2, dist = p.dist } = {}) {
  const ss = stateSpace(p), h = T / N, { Phi, Gam } = discretise(ss.A, ss.B, h);
  const kd = Math.round(td / h), lim = CAP * Math.max(1, Math.abs(p.R), Math.abs(p.dsize));
  let x = new Array(ss.n).fill(0);
  const rec = { t: [], r: [], y: [], u: [], e: [], xi: [], d: [] };
  let diverged = false;
  for (let k = 0; k <= N; k++) {
    const w = [p.R, dist && k >= kd ? p.dsize : 0];
    const y = x[ss.m - 1], u = ss.Cu.reduce((s, c, j) => s + c * x[j], 0) + ss.Du[0] * w[0];
    if (!(Math.abs(y) < lim && Math.abs(u) < lim)) { diverged = true; break; }
    rec.t.push(k * h); rec.r.push(p.R); rec.y.push(y); rec.u.push(u); rec.e.push(p.R - y); rec.d.push(w[1]); rec.xi.push(hasI(p) ? x[ss.iI] : 0);
    if (k === N) break;
    x = stepX(Phi, Gam, x, w); // inputs held from t to t + h; the disturbance switches exactly on sample kd
    if (x.some((v) => !(Math.abs(v) < lim))) { diverged = true; break; }
  }
  return { rec, diverged, T, td: kd * h, h };
}

// Step metrics of the setpoint step (no disturbance) from an exact run long enough to settle, with crossing times and
// the peak refined by bisection or golden section using the exact state transition from the nearest sample.
export function metrics(p, { fast = false } = {}) {
  const an = analyse(p), base = { an, stable: an.stable };
  if (!an.stable) return base;
  const ss = stateSpace(p), Tw = windowOf(p), w = [p.R, 0];
  const Th = Math.max(Tw, Math.min(30 / an.slow, 1e5 * Tw));
  const N1 = fast ? 1500 : 4000, N2 = fast ? 1500 : 4000;
  const seg = [[0, Tw, N1]]; if (Th > Tw * 1.0001) seg.push([Tw, Th, N2]);
  const ts = [], ys = [], us = [], xs = [];
  let x = new Array(ss.n).fill(0);
  const out = (x) => [x[ss.m - 1], ss.Cu.reduce((s, c, j) => s + c * x[j], 0) + ss.Du[0] * w[0]];
  seg.forEach(([a, b, n], si) => {
    const h = (b - a) / n, { Phi, Gam } = discretise(ss.A, ss.B, h);
    for (let k = si ? 1 : 0; k <= n; k++) {
      if (k) x = stepX(Phi, Gam, x, w);
      const [y, u] = out(x); ts.push(a + k * h); ys.push(y); us.push(u); xs.push(x);
    }
  });
  const L = ys.length, yf = ys[L - 1], xf = xs[L - 1];
  const at = (i, dt) => { if (dt <= 0) return xs[i]; const { Phi, Gam } = discretise(ss.A, ss.B, dt); return stepX(Phi, Gam, xs[i], w); };
  const yAt = (i, dt) => at(i, dt)[ss.m - 1];
  const cross = (i, f) => { // f(y) changes sign between samples i and i + 1: bisect on time
    const H = ts[i + 1] - ts[i]; if (fast) { const f0 = f(ys[i]), f1 = f(ys[i + 1]); return ts[i] + (H * f0) / (f0 - f1); }
    let lo = 0, hi = H, flo = f(ys[i]);
    for (let k = 0; k < 60; k++) { const mid = (lo + hi) / 2, fm = f(yAt(i, mid)); if (Math.sign(fm) === Math.sign(flo)) { lo = mid; flo = fm; } else hi = mid; }
    return ts[i] + (lo + hi) / 2;
  };
  const first = (lev) => { for (let i = 0; i < L - 1; i++) if ((ys[i] - lev) * (ys[i + 1] - lev) <= 0 && ys[i + 1] !== ys[i]) return cross(i, (y) => y - lev); return NaN; };
  const t10 = first(0.1 * yf), t90 = first(0.9 * yf), t63 = first((1 - Math.exp(-1)) * yf);
  let im = 0; for (let i = 1; i < L; i++) if (ys[i] > ys[im]) im = i;
  let ymax = ys[im], tp = ts[im];
  if (!fast && im > 0 && im < L - 1) { // golden section for the peak between the neighbouring samples
    const g = (Math.sqrt(5) - 1) / 2; let a = 0, b = ts[im + 1] - ts[im - 1];
    let c = b - g * (b - a), d = a + g * (b - a), fc = yAt(im - 1, c), fd = yAt(im - 1, d);
    for (let k = 0; k < 80; k++) { if (fc > fd) { b = d; d = c; fd = fc; c = b - g * (b - a); fc = yAt(im - 1, c); } else { a = c; c = d; fc = fd; d = a + g * (b - a); fd = yAt(im - 1, d); } }
    const tm = (a + b) / 2, ym = yAt(im - 1, tm); if (ym >= ymax) { ymax = ym; tp = ts[im - 1] + tm; }
  }
  const os = yf > 0 ? Math.max(0, ((ymax - yf) / yf) * 100) : 0;
  const band = 0.02 * Math.abs(yf);
  let last = -1; for (let i = 0; i < L; i++) if (Math.abs(ys[i] - yf) > band) last = i;
  const ts2 = last < 0 ? 0 : last >= L - 1 ? NaN : cross(last, (y) => Math.abs(y - yf) - band);
  let upk = 0; for (let i = 0; i <= N1; i++) if (Math.abs(us[i]) > Math.abs(upk)) upk = us[i];
  return { ...base, yf, ess: p.R - yf, xiF: hasI(p) ? xf[ss.iI] : 0, rise: t90 - t10, t10, t90, t63, os, ymax, tp: os > 1e-9 ? tp : NaN, settle: ts2, upk, Th };
}

// Disturbance response: peak deviation and final value after a load step (from the display run plus a long tail).
export function distMetrics(p) {
  const an = analyse(p); if (!an.stable || !p.dist) return null;
  const Tw = windowOf(p), Th = Math.max(Tw, Tw / 2 + Math.min(30 / an.slow, 1e5 * Tw));
  const long = simulate(p, { N: 8000, T: Th, td: Tw / 2 });
  const y = long.rec.y, yf = y[y.length - 1];
  return { yf, yfTheory: an.yss(p.R, p.dsize) };
}

// Theory vs simulated: only rows whose formula is exact for the case shown.
export function accuracy(p) {
  const m = metrics(p), an = m.an, rows = [], notes = [];
  const rel = (th, sim) => (Math.abs(th) > 1e-12 ? (Math.abs(sim - th) / Math.abs(th)) * 100 : Math.abs(sim - th) * 100);
  const add = (name, unit, theory, sim, err, tol, formula) => rows.push({ name, unit, theory, sim, err, pass: err <= tol, formula });
  const nRhp = an.poles.filter((q) => q[0] > 1e-9 * Math.max(1, Math.hypot(q[0], q[1]))).length;
  rows.push({ name: 'Right half plane poles', unit: 'count', theory: an.rhp, sim: nRhp, err: Math.abs(an.rhp - nRhp), pass: an.rhp === nRhp, formula: 'Routh-Hurwitz sign changes against computed poles' });
  if (!an.stable) { notes.push('The loop is unstable, so there is no final value, overshoot or settling time to compare. Lower Kp, Ki or Kd until the right half plane count is zero.'); return { rows, notes, m }; }
  const KL = p.K * p.Kp;
  if (hasI(p)) {
    add('Steady state error', '%', 0, m.ess, Math.abs(m.ess / p.R) * 100, 0.05, 'Integral action: e_ss = 0');
    add('Integrator final value', '%·s', p.R / (p.K * p.Ki), m.xiF, rel(p.R / (p.K * p.Ki), m.xiF), 0.05, 'u = Ki·xi = R / K at rest');
  } else {
    add('Final value', '%', (KL * p.R) / (1 + KL), m.yf, rel((KL * p.R) / (1 + KL), m.yf), 0.05, 'y_ss = R·Kp·K / (1 + Kp·K)');
    add('Steady state error', '%', p.R / (1 + KL), m.ess, rel(p.R / (1 + KL), m.ess), 0.05, 'e_ss = R / (1 + Kp·K)');
  }
  if (p.mode === 'p' && p.plant === 'first') {
    const tc = p.tau1 / (1 + KL);
    add('Closed loop time constant', 's', tc, m.t63, rel(tc, m.t63), 0.05, 'τcl = τ1 / (1 + Kp·K), 63.2 % point');
    add('Rise time 10 to 90 %', 's', tc * Math.log(9), m.rise, rel(tc * Math.log(9), m.rise), 0.05, 'tr = τcl·ln 9');
  } else if (p.mode === 'p' && p.plant === 'second') {
    const wn = Math.sqrt((1 + KL) / (p.tau1 * p.tau2)), z = (p.tau1 + p.tau2) / (2 * Math.sqrt(p.tau1 * p.tau2 * (1 + KL)));
    const osT = z < 1 ? 100 * Math.exp((-z * Math.PI) / Math.sqrt(1 - z * z)) : 0;
    add('Peak overshoot', '%', osT, m.os, Math.abs(osT - m.os), 0.01, 'e^(−ζπ/√(1−ζ²)), percentage points');
    if (osT >= 0.5) {
      const tpT = Math.PI / (wn * Math.sqrt(1 - z * z));
      add('Peak time', 's', tpT, m.tp, rel(tpT, m.tp), 0.05, 'tp = π / (ωn√(1−ζ²))');
      const lo = Math.log(m.os / 100), zs = -lo / Math.sqrt(Math.PI ** 2 + lo * lo);
      add('Damping ratio ζ', '', z, zs, rel(z, zs), 0.05, 'ζ = (τ1 + τ2) / (2√(τ1τ2(1 + Kp·K)))');
      add('Natural frequency ωn', 'rad/s', wn, Math.PI / (m.tp * Math.sqrt(1 - zs * zs)), rel(wn, Math.PI / (m.tp * Math.sqrt(1 - zs * zs))), 0.05, 'ωn = √((1 + Kp·K) / (τ1τ2))');
    } else notes.push('ζ is 0.87 or more here, so the overshoot is too small for a peak time to mean much: only the overshoot row is shown.');
  } else if (p.mode === 'p') notes.push('Overshoot and timing rows appear for P control of the first and second order plants, where the closed loop is a standard first or second order system. With the lag chain the loop is fourth order and has no simple closed form.');
  else notes.push(`With ${MODES[p.mode]} control the controller adds a zero${hasD(p) ? ' and a filter pole' : ''}, so the textbook overshoot and peak time formulas for a standard second order system do not hold. Only the exact final value rows are shown; switch to P to see them.`);
  if (p.dist) {
    const d = distMetrics(p);
    add('Final value after load step', '%', d.yfTheory, d.yf, rel(d.yfTheory, d.yf), 0.05, hasI(p) ? 'Integral action: back to R' : 'y = (Kp·K·R + K·d) / (1 + Kp·K)');
  }
  return { rows, notes, m };
}

// Sweep one gain over a list and report overshoot and settling time at each value (fast metrics).
export function sweepGain(p, key = 'Kp', list = null, n = 48) {
  const src = list ?? (key === 'Kp' ? KPS : key === 'Ki' ? KIS : KDS);
  const lo = Math.log10(src[0]), hi = Math.log10(src[src.length - 1]);
  const xs = Array.from({ length: n }, (_, i) => 10 ** (lo + ((hi - lo) * i) / (n - 1)));
  return xs.map((v) => { const m = metrics({ ...p, [key]: v }, { fast: true }); return { v, stable: m.stable, os: m.stable ? m.os : NaN, settle: m.stable ? m.settle : NaN, ess: m.stable ? m.ess : NaN }; });
}
