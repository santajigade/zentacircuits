// Control systems MCQ engine: the formulas that check every numeric question, plus the quiz helpers
// (seeded shuffle, question sets, scoring). Plain JS, no DOM, shared by the page and scripts/test-sims.mjs.

// ---------- Second order systems: wn² / (s² + 2ζwn s + wn²) ----------
export function fromCharPoly(a1, a0) {
  // s² + a1 s + a0  →  natural frequency and damping ratio
  if (!(a0 > 0) || !(a1 >= 0)) throw new Error('need a0 above 0 and a1 not below 0');
  const wn = Math.sqrt(a0);
  return { wn, zeta: a1 / (2 * wn) };
}

export function secondOrder(zeta, wn) {
  if (!(wn > 0) || !(zeta >= 0)) throw new Error('need wn above 0 and zeta not below 0');
  const under = zeta < 1;
  const wd = under ? wn * Math.sqrt(1 - zeta * zeta) : 0;
  return {
    zeta, wn, wd,
    kind: zeta === 0 ? 'undamped' : zeta < 1 ? 'underdamped' : zeta === 1 ? 'critically damped' : 'overdamped',
    mp: under ? Math.exp((-zeta * Math.PI) / Math.sqrt(1 - zeta * zeta)) : 0, // fraction, not percent
    tp: under ? Math.PI / wd : Infinity,
    tr: under ? (Math.PI - Math.acos(zeta)) / wd : NaN, // 0 to 100 % rise time
    ts2: zeta > 0 ? 4 / (zeta * wn) : Infinity, // 2 % band, the usual 4 time constant estimate
    ts5: zeta > 0 ? 3 / (zeta * wn) : Infinity, // 5 % band
    mr: zeta > 0 && zeta < Math.SQRT1_2 ? 1 / (2 * zeta * Math.sqrt(1 - zeta * zeta)) : 1, // resonant peak
    wr: zeta < Math.SQRT1_2 ? wn * Math.sqrt(1 - 2 * zeta * zeta) : 0,
  };
}

// Damping ratio that gives a stated peak overshoot (fraction, 0 to 1).
export function zetaFromOvershoot(mp) {
  if (!(mp > 0 && mp < 1)) throw new Error('overshoot must be between 0 and 1');
  const L = Math.log(mp);
  return -L / Math.sqrt(Math.PI * Math.PI + L * L);
}

// Unit step response of the standard second order system, analytic in every damping case.
export function step2(zeta, wn, t) {
  if (t <= 0) return 0;
  if (zeta < 1) {
    const s = Math.sqrt(1 - zeta * zeta), wd = wn * s;
    return 1 - Math.exp(-zeta * wn * t) * (Math.cos(wd * t) + (zeta / s) * Math.sin(wd * t));
  }
  if (zeta === 1) return 1 - Math.exp(-wn * t) * (1 + wn * t);
  const r = Math.sqrt(zeta * zeta - 1), p1 = wn * (zeta - r), p2 = wn * (zeta + r);
  return 1 - (p2 * Math.exp(-p1 * t) - p1 * Math.exp(-p2 * t)) / (p2 - p1);
}

// First order 1/(Ts + 1): fraction of the final value reached at time t, and the exact settling time.
export const step1 = (T, t) => (t <= 0 ? 0 : 1 - Math.exp(-t / T));
export const settle1 = (T, band = 0.02) => -T * Math.log(band);

// ---------- Polynomials (coefficients highest power first) ----------
export const polyMul = (a, b) => { const r = new Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => (r[i + j] += x * y))); return r; };
export const polyAdd = (a, b) => { const n = Math.max(a.length, b.length), A = [...Array(n - a.length).fill(0), ...a], B = [...Array(n - b.length).fill(0), ...b]; return A.map((x, i) => x + B[i]); };
export const polyVal = (p, x) => p.reduce((acc, c) => acc * x + c, 0);

// Complex value of a polynomial at s = jw. Returns [re, im].
export function polyAtJw(p, w) {
  let re = 0, im = 0;
  for (const c of p) { const nr = re * 0 - im * w, ni = re * w + im * 0; re = nr + c; im = ni; }
  return [re, im];
}

// All roots by Durand Kerner. Returns [re, im] pairs.
export function polyRoots(p) {
  let i0 = 0; while (i0 < p.length - 1 && p[i0] === 0) i0++;
  const a = p.slice(i0).map((c) => c / p[i0]), n = a.length - 1;
  if (n < 1) return [];
  let z = Array.from({ length: n }, (_, k) => [Math.cos((2 * Math.PI * k) / n + 0.4) * 1.3, Math.sin((2 * Math.PI * k) / n + 0.4) * 1.3]);
  const mul = (x, y) => [x[0] * y[0] - x[1] * y[1], x[0] * y[1] + x[1] * y[0]];
  const div = (x, y) => { const d = y[0] * y[0] + y[1] * y[1]; return [(x[0] * y[0] + x[1] * y[1]) / d, (x[1] * y[0] - x[0] * y[1]) / d]; };
  const val = (x) => a.reduce((acc, c) => { const m = mul(acc, x); return [m[0] + c, m[1]]; }, [0, 0]);
  for (let it = 0; it < 2000; it++) {
    let move = 0;
    z = z.map((zi, i) => {
      let den = [1, 0];
      z.forEach((zj, j) => { if (j !== i) den = mul(den, [zi[0] - zj[0], zi[1] - zj[1]]); });
      if (den[0] === 0 && den[1] === 0) den = [1e-12, 0];
      const d = div(val(zi), den);
      move = Math.max(move, Math.hypot(d[0], d[1]));
      return [zi[0] - d[0], zi[1] - d[1]];
    });
    if (move < 1e-14) break;
  }
  return z;
}

// ---------- Routh Hurwitz ----------
// Builds the Routh array. A zero first element is replaced by a small ε; a row of zeros is replaced by the
// derivative of the auxiliary polynomial. Returns the rows, the first column and the number of sign changes
// (= roots in the right half plane when no row of zeros occurred).
export function routh(coeffs, eps = 1e-9) {
  if (!coeffs.length || coeffs[0] === 0) throw new Error('leading coefficient must not be zero');
  const n = coeffs.length - 1, w = Math.floor(n / 2) + 1;
  const row = (start) => { const r = []; for (let i = start; i < coeffs.length; i += 2) r.push(coeffs[i]); while (r.length < w) r.push(0); return r; };
  const rows = [row(0), row(1)];
  let zeroRow = false, epsUsed = false;
  for (let k = 2; k <= n; k++) {
    const a = rows[k - 2];
    let b = rows[k - 1];
    if (b.every((x) => Math.abs(x) < 1e-12)) {
      // auxiliary polynomial from row a, of order n - k + 2, even powers only
      zeroRow = true;
      const ord = n - k + 2;
      b = a.map((c, i) => c * (ord - 2 * i)).map((x) => (Math.abs(x) < 1e-15 ? 0 : x));
      rows[k - 1] = b;
    }
    if (Math.abs(b[0]) < 1e-12) { b = [eps, ...b.slice(1)]; rows[k - 1] = b; epsUsed = true; }
    const r = [];
    for (let i = 0; i < w; i++) r.push(((b[0] * (a[i + 1] ?? 0)) - (a[0] * (b[i + 1] ?? 0))) / b[0]);
    rows.push(r);
  }
  if (n >= 1 && Math.abs(rows[n][0]) < 1e-12) { rows[n][0] = eps; epsUsed = true; }
  const first = rows.map((r) => r[0]);
  let changes = 0;
  for (let i = 1; i < first.length; i++) if (Math.sign(first[i]) !== Math.sign(first[i - 1])) changes++;
  return { rows, first, changes, zeroRow, epsUsed, stable: changes === 0 && !zeroRow && !epsUsed && first.every((x) => x > 0) };
}

// Roots in the right half plane counted from the actual roots, to cross check routh().
export const rhpCount = (p, tol = 1e-7) => polyRoots(p).filter((r) => r[0] > tol).length;

// ---------- Unity feedback error constants ----------
// G = num/den. Type = poles at the origin. Kp, Kv, Ka and the steady state errors for unit step, ramp, parabola (1/s³).
export function errorConstants(num, den) {
  let d = [...den], type = 0;
  while (d.length > 1 && Math.abs(d[d.length - 1]) < 1e-15) { d.pop(); type++; }
  const k0 = num[num.length - 1] / d[d.length - 1]; // num(0) / reduced den(0)
  const K = (m) => (type > m ? Infinity : type === m ? k0 : 0);
  const Kp = K(0), Kv = K(1), Ka = K(2);
  return { type, Kp, Kv, Ka, essStep: 1 / (1 + Kp), essRamp: 1 / Kv, essParabola: 1 / Ka };
}

// ---------- Frequency response ----------
export function freq(num, den, w) {
  const [nr, ni] = polyAtJw(num, w), [dr, di] = polyAtJw(den, w);
  const mag = Math.hypot(nr, ni) / Math.hypot(dr, di);
  // unwrapped phase in degrees: sum of factor angles, using roots so the angle is continuous
  return { mag, db: 20 * Math.log10(mag), phase: phaseDeg(num, den, w) };
}
function phaseDeg(num, den, w) {
  const ang = (p) => {
    let i0 = 0; while (i0 < p.length - 1 && p[i0] === 0) i0++;
    const lead = p[i0];
    let a = lead < 0 ? 180 : 0;
    for (const [re, im] of polyRoots(p.slice(i0))) a += (Math.atan2(w - im, -re) * 180) / Math.PI;
    return a;
  };
  return ang(num) - ang(den);
}
// Gain crossover, phase crossover and both margins found by bisection on a log grid.
export function margins(num, den, wlo = 1e-3, whi = 1e3) {
  const grid = (f) => {
    const N = 4000; let prev = null;
    for (let i = 0; i <= N; i++) {
      const w = wlo * Math.pow(whi / wlo, i / N), v = f(w);
      if (prev && Math.sign(v) !== Math.sign(prev.v)) {
        let a = prev.w, b = w, fa = prev.v;
        for (let k = 0; k < 100; k++) { const m = Math.sqrt(a * b), fm = f(m); if (Math.sign(fm) === Math.sign(fa)) { a = m; fa = fm; } else b = m; }
        return Math.sqrt(a * b);
      }
      prev = { w, v };
    }
    return NaN;
  };
  const wgc = grid((w) => freq(num, den, w).mag - 1);
  const wpc = grid((w) => freq(num, den, w).phase + 180);
  const pm = Number.isFinite(wgc) ? 180 + freq(num, den, wgc).phase : Infinity;
  const gm = Number.isFinite(wpc) ? 1 / freq(num, den, wpc).mag : Infinity;
  return { wgc, wpc, pm, gm, gmDb: 20 * Math.log10(gm) };
}

// ---------- Root locus helpers ----------
export function asymptotes(poles, zeros = []) {
  const n = poles.length - zeros.length;
  const sum = (a) => a.reduce((s, x) => s + x, 0);
  return { count: n, centroid: n > 0 ? (sum(poles) - sum(zeros)) / n : NaN, angles: Array.from({ length: Math.max(n, 0) }, (_, k) => ((2 * k + 1) * 180) / n) };
}
// Breakaway points on the real axis for K = -den(s)/num(s): roots of num·den' − den·num' that lie on the locus.
export function breakaway(num, den) {
  const der = (p) => p.slice(0, -1).map((c, i) => c * (p.length - 1 - i));
  const eq = polyAdd(polyMul(num, der(den)), polyMul(polyMul([-1], den), der(num)));
  return polyRoots(eq).filter((r) => Math.abs(r[1]) < 1e-6).map((r) => r[0]).filter((s) => -polyVal(den, s) / polyVal(num, s) > 0).sort((a, b) => b - a);
}

// ---------- 2 by 2 state space ----------
export function eig2(A) {
  const tr = A[0][0] + A[1][1], det = A[0][0] * A[1][1] - A[0][1] * A[1][0], d = tr * tr - 4 * det;
  return d >= 0 ? [[(tr + Math.sqrt(d)) / 2, 0], [(tr - Math.sqrt(d)) / 2, 0]] : [[tr / 2, Math.sqrt(-d) / 2], [tr / 2, -Math.sqrt(-d) / 2]];
}

// ---------- Mason's gain formula for one forward path touching every loop ----------
export const masonSinglePath = (P, loops) => P / (1 - loops.reduce((s, l) => s + l, 0));
export const closedLoop = (G, H = 1) => G / (1 + G * H);

// ---------- Numeric questions: each calc key maps to a function of its args ----------
export const CALC = {
  zeta: (a1, a0) => fromCharPoly(a1, a0).zeta,
  wn: (a1, a0) => fromCharPoly(a1, a0).wn,
  overshootPct: (z) => 100 * secondOrder(z, 1).mp,
  peakTime: (z, wn) => secondOrder(z, wn).tp,
  riseTime: (z, wn) => secondOrder(z, wn).tr,
  settle2: (z, wn) => secondOrder(z, wn).ts2,
  resonantPeak: (z) => secondOrder(z, 1).mr,
  zetaFromOvershoot: (pct) => zetaFromOvershoot(pct / 100),
  settle1: (T) => 4 * T,
  essStep: (num, den) => errorConstants(num, den).essStep,
  essRamp: (num, den) => errorConstants(num, den).essRamp,
  essParabola: (num, den) => errorConstants(num, den).essParabola,
  rhp: (p) => routh(p).changes,
  kmax: (p3, p2, p1) => p2 * p1 / p3, // s³·p3 + s²·p2 + s·p1 + K: marginal K from the Routh s¹ row
  wosc: (p3, p1) => Math.sqrt(p1 / p3),
  centroid: (poles, zeros) => asymptotes(poles, zeros).centroid,
  asymptotes: (poles, zeros) => asymptotes(poles, zeros).count,
  breakaway: (num, den) => breakaway(num, den)[0],
  gmDb: (num, den) => margins(num, den).gmDb,
  pm: (num, den) => margins(num, den).pm,
  corner: (T) => 1 / T,
  dcGain: (k, a) => k / (1 + a),
  eigs: (A) => eig2(A).map((r) => r[0]).sort((a, b) => a - b),
};
export const calc = (spec) => CALC[spec[0]](...spec.slice(1));

// ---------- Quiz helpers (shared by every MCQ page) ----------
export { rng, shuffle, shuffleOptions, buildSet, score } from './quiz.js';

// ---------- Step response figure (SVG string, light theme) for a quiz question or the worked example ----------
export function stepPlotSvg(zeta, wn, { w = 560, h = 240, tmax, labels = true } = {}) {
  const P = secondOrder(zeta, wn);
  const T = tmax ?? (zeta > 0 ? Math.min(Math.max(1.5 * P.ts2, 2.5 * (Number.isFinite(P.tp) ? P.tp : 0)), 60 / wn) : 30 / wn);
  const L = 40, R = w - 14, top = 14, bot = h - 40, ymax = 1 + Math.max(P.mp, 0.05) + 0.18;
  const X = (t) => L + (t / T) * (R - L), Y = (v) => bot - (v / ymax) * (bot - top);
  let d = '';
  for (let i = 0; i <= 400; i++) { const t = (i / 400) * T; d += `${i ? 'L' : 'M'}${X(t).toFixed(1)} ${Y(step2(zeta, wn, t)).toFixed(1)}`; }
  const F = 'font-family="Open Sans, Arial, sans-serif"', M = 'font-family="IBM Plex Mono, monospace"';
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * T);
  const fmt = (v) => String(Number(v.toPrecision(3)));
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Unit step response for damping ratio ${zeta} and natural frequency ${wn} rad/s"><rect width="${w}" height="${h}" fill="#fff"/>`;
  s += `<g stroke="#E2E8F0">${ticks.map((t) => `<path d="M${X(t).toFixed(1)} ${top}V${bot}"/>`).join('')}<path d="M${L} ${Y(0).toFixed(1)}H${R}"/></g>`;
  s += `<path d="M${L} ${Y(1).toFixed(1)}H${R}" stroke="#94A3B8" stroke-dasharray="5 4"/>`;
  s += `<path d="${d}" fill="none" stroke="#BE123C" stroke-width="2.4"/>`;
  if (labels && zeta > 0 && P.ts2 < T) s += `<path d="M${X(P.ts2).toFixed(1)} ${top}V${bot}" stroke="#047857" stroke-dasharray="4 3"/><text x="${(X(P.ts2) + 5).toFixed(1)}" y="${(Y(0.3)).toFixed(1)}" ${M} font-size="12" fill="#047857">ts = ${fmt(P.ts2)} s</text>`;
  if (labels && zeta > 0 && zeta < 1 && P.tp < T) {
    const px = X(P.tp), py = Y(1 + P.mp);
    s += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4" fill="#2563EB"/><text x="${(px + 8).toFixed(1)}" y="${(py - 3).toFixed(1)}" ${M} font-size="12" fill="#1D4ED8">peak ${(100 * P.mp).toFixed(1)} % at tp = ${fmt(P.tp)} s</text>`;
  }
  s += `<g ${M} font-size="11" fill="#64748B">${ticks.map((t) => `<text x="${X(t).toFixed(1)}" y="${bot + 15}" text-anchor="middle">${fmt(t)}</text>`).join('')}<text x="${L - 6}" y="${(Y(1) + 4).toFixed(1)}" text-anchor="end">1</text><text x="${L - 6}" y="${(Y(0) + 4).toFixed(1)}" text-anchor="end">0</text></g>`;
  s += `<text x="${(L + R) / 2}" y="${h - 6}" text-anchor="middle" ${F} font-size="12" fill="#475569">time in seconds, ζ = ${zeta}, ωn = ${wn} rad/s</text></svg>`;
  return s;
}
