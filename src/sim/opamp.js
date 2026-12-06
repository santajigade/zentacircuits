// Op amp lab engine: inverting amplifier, non-inverting amplifier, voltage follower, two input inverting summing
// amplifier and difference amplifier, built on a real op amp model.
// Plain JS, shared by the browser lab, the figure scripts and scripts/test-sims.mjs.
//
// Op amp model (the standard single pole voltage feedback model, as in Analog Devices MT-033):
//   open loop gain   A(s) = A0 / (1 + s / wp),  wp = 2π GBW / A0
//   output limits    |dVo/dt| <= SR (slew rate),  |Vo| <= Vsat = Vcc − headroom
// The feedback network gives the voltage at the inverting input as v− = a·vin + b·vo, so the loop is
//   inverting      v+ = 0,    v− = vin·Rf/(R1+Rf) + vo·R1/(R1+Rf)  →  alpha = −Rf/(R1+Rf), beta = R1/(R1+Rf)
//   non-inverting  v+ = vin,  v− = vo·R1/(R1+Rf)                      →  alpha = 1,           beta = R1/(R1+Rf)
//   follower       v+ = vin,  v− = vo                                 →  alpha = 1,           beta = 1
// The two input stages add a DC source V2 (the generator is V1):
//   summing        v+ = 0,    v− = (V1/R1 + V2/R2 + Vo/Rf)/(1/R1 + 1/R2 + 1/Rf)
//   difference     v− = V1·Rf/(R1+Rf) + Vo·R1/(R1+Rf),  v+ = V2·R4/(R1+R4) with R4 = Rf·(1 + mismatch);
//                  with "common mode" on, the generator drives both inputs, so v+ = (V1 + V2)·R4/(R1+R4).
// Writing v+ − v− = c1·V1 + c2·V2 − (a1·V1 + a2·V2) − beta·Vo, the DC output is
//   Vo = A0·[(c1 − a1)·V1 + (c2 − a2)·V2] / (1 + A0·beta), so G0 = A0(c1 − a1)/(1 + A0·beta) and Gdc = A0(c2 − a2)/(1 + A0·beta),
// and the DC part U = Gdc·V2 simply shifts the output.
// and in the linear region the output obeys  τ dVo/dt = G0·vin − Vo, with
//   G0 = alpha·A0 / (1 + A0·beta)          (closed loop DC gain, finite A0)
//   fc = (GBW/A0)·(1 + A0·beta)           (closed loop −3 dB bandwidth),  τ = 1/(2π fc)
// so G(jf) = G0 / (1 + j f/fc) exactly. The time step uses the exact solution of this first order equation for an input
// that is linear across the step (sine) or constant across the step (square), so it is stable for any τ and step size.
// After each step the change is limited to SR·dt and the output to ±Vsat (the state is clamped, so there is no wind up).

export const AMPS = {
  '741': { name: 'LM741', A0: 200e3, gbw: 1e6, sr: 0.5e6, head: 1.0, note: 'TI LM741: AVD 200 V/mV, GBW 1 MHz, SR 0.5 V/µs, ±14 V swing at ±15 V into 10 kΩ' },
  tl071: { name: 'TL071', A0: 200e3, gbw: 3e6, sr: 13e6, head: 1.5, note: 'TI TL071: AVD 200 V/mV, GBW 3 MHz, SR 13 V/µs, ±13.5 V swing at ±15 V into 10 kΩ' },
  ideal: { name: 'Near ideal', A0: 1e7, gbw: 1e9, sr: 1e9, head: 0, note: 'Teaching model: AVD 140 dB, GBW 1 GHz, SR 1000 V/µs, rail to rail output' },
};
export const CFGS = { inv: 'Inverting', non: 'Non-inverting', buf: 'Voltage follower', sum: 'Summing', diff: 'Difference' };
export const R1S = [1e3, 2.2e3, 4.7e3, 10e3, 22e3, 47e3, 100e3];
export const RFS = [1e3, 2.2e3, 4.7e3, 10e3, 22e3, 47e3, 100e3, 220e3, 470e3, 1e6];
export const VINS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10];
export const FS = [10, 20, 50, 100, 200, 500, 1e3, 2e3, 5e3, 10e3, 20e3, 50e3, 100e3, 200e3, 500e3, 1e6];
export const V2S = [-5, -2, -1, -0.5, -0.2, 0, 0.2, 0.5, 1, 2, 5];
export const MISS = [0, 0.001, 0.01, 0.05];
export const DEFAULTS = { cfg: 'inv', amp: '741', wave: 'sine', R1: 10e3, Rf: 100e3, R2: 10e3, v2: 0, mis: 0, cm: false, vin: 0.5, f: 1e3, vcc: 15, ideal: true, rails: true };
const clampV = (x, vs) => Math.max(-vs, Math.min(vs, x));

const TWO_PI = 2 * Math.PI;

// Every constant of the closed loop for parameters p.
export function model(p) {
  const a = AMPS[p.amp] || AMPS['741'], cfg = CFGS[p.cfg] ? p.cfg : 'inv';
  const R1 = p.R1, Rf = p.Rf, R2 = p.R2 ?? DEFAULTS.R2, mis = cfg === 'diff' ? (p.mis ?? 0) : 0, cm = cfg === 'diff' && !!p.cm;
  const R4 = Rf * (1 + mis), k = R4 / (R1 + R4);
  let beta, alpha, alpha2 = 0, gIdeal, gIdeal2 = 0;
  if (cfg === 'sum') {
    const S = 1 / R1 + 1 / R2 + 1 / Rf;
    beta = 1 / Rf / S; alpha = -(1 / R1) / S; alpha2 = -(1 / R2) / S; gIdeal = -Rf / R1; gIdeal2 = -Rf / R2;
  } else if (cfg === 'diff') {
    beta = R1 / (R1 + Rf); alpha = (cm ? k : 0) - Rf / (R1 + Rf); alpha2 = k;
    gIdeal2 = k * (1 + Rf / R1); gIdeal = cm ? gIdeal2 - Rf / R1 : -Rf / R1;
    if (cm && mis === 0) alpha = 0, gIdeal = 0; // matched resistors: the common mode input cancels exactly
  } else {
    beta = cfg === 'buf' ? 1 : R1 / (R1 + Rf);
    alpha = cfg === 'inv' ? -Rf / (R1 + Rf) : 1;
    gIdeal = cfg === 'inv' ? -Rf / R1 : cfg === 'non' ? 1 + Rf / R1 : 1;
  }
  const G0 = (alpha * a.A0) / (1 + a.A0 * beta), Gdc = (alpha2 * a.A0) / (1 + a.A0 * beta);
  const two = cfg === 'sum' || cfg === 'diff', v2 = two ? (p.v2 ?? 0) : 0, U = Gdc * v2, Uideal = gIdeal2 * v2;
  const fp = a.gbw / a.A0, fc = fp * (1 + a.A0 * beta), tau = 1 / (TWO_PI * fc);
  const vsat = Math.max(0.5, p.vcc - a.head);
  return { cfg, amp: p.amp, a, A0: a.A0, gbw: a.gbw, sr: a.sr, vsat, beta, alpha, alpha2, gIdeal, gIdeal2, G0, Gdc, U, Uideal, v2, two, cm, R4, Ad: Rf / R1, fp, fc, tau, noiseGain: 1 / beta, loopGain: a.A0 * beta };
}

// Closed loop gain at frequency f as [re, im], and its magnitude and phase (degrees, as a lag: inverting starts at −180°).
export function gainAt(m, f) {
  const x = f / m.fc, d = 1 + x * x;
  return { re: m.G0 / d, im: (-m.G0 * x) / d, mag: Math.abs(m.G0) / Math.sqrt(d), ph: -Math.atan(x) * 180 / Math.PI + (m.G0 < 0 ? -180 : 0) };
}
export const openLoopAt = (m, f) => m.A0 / Math.sqrt(1 + (f / m.fp) ** 2);

const vinAt = (p, t) => (p.wave === 'square' ? ((t * p.f) % 1 < 0.5 ? p.vin : -p.vin) : p.vin * Math.sin(TWO_PI * p.f * t));

// Time simulation. Returns the last `show` periods (default 2) as arrays, plus the step size and the run length.
export function simulate(p, opts = {}) {
  const m = model(p), T = 1 / p.f, sq = p.wave === 'square', show = opts.show ?? 2;
  let N = sq ? Math.min(40000, Math.max(400, Math.ceil((10 * T) / m.tau))) : 400;
  if (N % 2) N++;
  const P = Math.max(show + 2, Math.min(60, Math.ceil((20 * m.tau) / T) + 2));
  const dt = T / N, e = Math.exp(-dt / m.tau), lim = m.sr * dt, vs = m.vsat;
  // Start close to the periodic steady state so slow loops (τ much longer than a period) do not need long runs.
  const H = T / 2;
  let x;
  if (sq) {
    const L = Math.min(Math.abs(m.G0) * p.vin, vs), ss = L * Math.tanh(H / (2 * m.tau));
    x = clampV(m.U - Math.sign(m.G0) * Math.min(ss, (m.sr * H) / 2, vs), vs);
  } else {
    const g = gainAt(m, p.f), A = g.mag * p.vin;
    if (TWO_PI * p.f * A > m.sr) x = clampV(m.U - Math.sign(m.G0) * Math.min((m.sr * T) / 4, vs), vs);
    else x = clampV(m.U + g.im * p.vin, vs); // Im(G·Vin·e^{jωt}) at t = 0, since vin = Vin·sin(ωt)
  }
  const total = P * N, keep = show * N, start = total - keep;
  const t = new Float64Array(keep + 1), vi = new Float64Array(keep + 1), vo = new Float64Array(keep + 1), id = new Float64Array(keep + 1);
  let clipped = false, slewed = false;
  for (let n = 0; n <= total; n++) {
    const tn = n * dt;
    if (n >= start) {
      const j = n - start;
      t[j] = tn - start * dt; vi[j] = vinAt(p, tn + (sq && n < total ? dt / 2 : 0)); vo[j] = x; id[j] = m.gIdeal * vi[j] + m.Uideal;
      if (sq && n === total) vi[j] = vinAt(p, tn - dt / 2), id[j] = m.gIdeal * vi[j] + m.Uideal;
    }
    if (n === total) break;
    let xn;
    if (sq) {
      const u = m.G0 * vinAt(p, tn + dt / 2) + m.U;
      xn = u + (x - u) * e;
    } else {
      const u0 = m.G0 * vinAt(p, tn) + m.U, u1 = m.G0 * vinAt(p, tn + dt) + m.U, s = (u1 - u0) / dt;
      // exact solution of τ x' = u0 + s t − x over one step
      xn = u1 - s * m.tau + (x - u0 + s * m.tau) * e;
    }
    let d = xn - x;
    if (d > lim) { d = lim; if (n >= start) slewed = true; } else if (d < -lim) { d = -lim; if (n >= start) slewed = true; }
    x += d;
    if (x > vs) { x = vs; if (n >= start) clipped = true; } else if (x < -vs) { x = -vs; if (n >= start) clipped = true; }
  }
  return { m, t, vin: vi, vo, ideal: id, dt, N, P, clipped, slewed };
}

// Fundamental of the last period by a discrete Fourier sum: amplitude and phase (degrees) of y relative to sin(ωt).
function fundamental(y, N, from) {
  let a = 0, b = 0;
  for (let k = 0; k < N; k++) { const th = (TWO_PI * k) / N; a += y[from + k] * Math.sin(th); b += y[from + k] * Math.cos(th); }
  a *= 2 / N; b *= 2 / N;
  return { amp: Math.hypot(a, b), ph: (Math.atan2(b, a) * 180) / Math.PI };
}

// Measurements on the last period of a simulation.
export function measure(sim) {
  const { vo, vin, N, dt } = sim, from = vo.length - 1 - N;
  let peak = 0, slope = 0, mean = 0;
  for (let k = from; k < from + N; k++) { peak = Math.max(peak, Math.abs(vo[k])); mean += vo[k] / N; }
  for (let k = from; k < from + N; k++) slope = Math.max(slope, Math.abs(vo[k + 1] - vo[k]) / dt);
  const fo = fundamental(vo, N, from), fi = fundamental(vin, N, from);
  return { peak, slope, mean, amp: fo.amp, gain: fo.amp / fi.amp, ph: fo.ph - fi.ph, vpp: Math.max(...vo.subarray(from, from + N)) - Math.min(...vo.subarray(from, from + N)) };
}

// Small signal −3 dB bandwidth found by simulation: drive at the theoretical fc with a 1 mV output and solve
// |G(f)| = G0/sqrt(1 + (f/fc)^2) for fc from the measured gain.
export function simBandwidth(p) {
  // The bandwidth depends only on the feedback factor, so measure it on the V1 path with no DC input and no common mode drive.
  const m = model({ ...p, cm: false, v2: 0 }), q = { ...p, cm: false, v2: 0, wave: 'sine', f: m.fc, vin: 1e-3 / Math.abs(m.G0) };
  const s = simulate(q), r = measure(s), ratio = Math.abs(m.G0) / r.gain;
  return { fc: m.fc * Math.sqrt(Math.max(0, ratio * ratio - 1)), gain: r.gain };
}

// Rise time 10 % to 90 % of the step that starts at the falling to rising edge in the last period (square wave).
function riseTime(sim) {
  const { vo, N, dt } = sim, from = vo.length - 1 - N, sgn = Math.sign(sim.m.G0) || 1;
  // In the last period the input is high in the first half. The output step starts at index `from`.
  const y = (k) => sgn * vo[from + k], lo = y(0), hi = y(N / 2 - 1), d = hi - lo;
  if (!(d > 0)) return NaN;
  const cross = (lev) => { for (let k = 0; k < N / 2 - 1; k++) { const a = y(k), b = y(k + 1); if (a < lev && b >= lev) return (k + (lev - a) / (b - a)) * dt; } return NaN; };
  return cross(lo + 0.9 * d) - cross(lo + 0.1 * d);
}

// The operating state, from theory: does the output clip, does it slew, is it linear?
export function state(p, m = model(p)) {
  const U = m.U, vs = m.vsat;
  if (p.wave === 'square') {
    // Output levels U ± |G0|·Vin, each held inside ±Vsat. Each edge starts at one held level and heads for the other unheld level.
    const g = Math.abs(m.G0) * p.vin, hi = U + g, lo = U - g, chi = clampV(hi, vs), clo = clampV(lo, vs);
    const L = clampV(U + m.G0 * p.vin, vs), D = chi - clo, need = Math.max(hi - clo, chi - lo) / m.tau;
    return { L, D, top: Math.abs(U) + g, clip: Math.abs(U) + g > vs, slew: need > m.sr, need };
  }
  const g = gainAt(m, p.f), A = g.mag * p.vin, need = TWO_PI * p.f * A;
  return { A, g, top: Math.abs(U) + A, clip: Math.abs(U) + A > vs, slew: need > m.sr, need };
}

// Theory vs simulated rows. Each row: { name, unit, theory, sim, err (percent, or degrees for phase), pass }
// or { name, note } when the textbook formula does not apply at this setting.
export function accuracy(p) {
  const s = simulate(p), m = s.m, r = measure(s), st = state(p, m), rows = [];
  const rel = (a, b) => (Math.abs(a) < 1e-30 ? Math.abs(b) : Math.abs((b - a) / a)) * 100;
  const add = (name, unit, theory, sim, tol, deg = false) => { const err = deg ? Math.abs(sim - theory) : rel(theory, sim); rows.push({ name, unit, theory, sim, err, deg, pass: err <= tol }); };
  const near = (x, lim) => Math.abs(x / lim - 1) < 2e-3; // too close to a limit for either formula to hold exactly
  if (p.wave !== 'square') {
    const g = st.g, linear = !st.clip && !st.slew && !near(st.top, m.vsat) && !near(st.need, m.sr);
    if (linear) {
      add('Gain |Vo/Vin| at f', '', g.mag, r.gain, 0.2);
      if (m.G0 !== 0) {
        let d = r.ph - g.ph; d = ((d + 540) % 360) - 180;
        add('Phase of Vo against Vin', '°', g.ph, g.ph + d, 0.2, true);
      } else rows.push({ name: 'Phase of Vo against Vin', note: 'zero' });
      if (m.two) add('DC level of Vo', 'V', m.U, r.mean, 0.2);
    } else rows.push({ name: 'Gain |Vo/Vin| at f', note: st.clip ? 'clip' : 'slew' });
    if (!st.slew && !near(st.need, m.sr) && !near(st.top, m.vsat)) add('Peak output Vo', 'V', Math.min(st.top, m.vsat), r.peak, 0.2);
    else rows.push({ name: 'Peak output Vo', note: 'slew' });
    if (st.slew && !st.clip && !near(st.need, m.sr)) add('Steepest output slope', 'V/s', m.sr, r.slope, 0.5);
    else if (!st.clip && !near(st.need, m.sr)) add('Steepest output slope', 'V/s', st.need, r.slope, 0.2);
    else rows.push({ name: 'Steepest output slope', note: 'clip' });
  } else {
    const H = 1 / (2 * p.f), settled = H >= 25 * m.tau + st.D / m.sr;
    if (settled && !near(st.top, m.vsat)) {
      const last = s.vo.length - 1 - s.N + s.N / 2;
      add('Settled output level', 'V', st.L, s.vo[last], 0.2);
    } else rows.push({ name: 'Settled output level', note: 'settle' });
    const tr = riseTime(s), resolvable = Number.isFinite(tr) && tr >= 20 * s.dt;
    const pureExp = !st.slew && !near(st.need, m.sr), pureSlew = st.slew && m.sr * m.tau <= 0.1 * st.D;
    if (settled && resolvable && pureExp && st.clip) rows.push({ name: 'Rise time 10 to 90 %', note: 'clip' });
    else if (settled && resolvable && pureExp) add('Rise time 10 to 90 %', 's', m.tau * Math.log(9), tr, 1);
    else if (settled && resolvable && pureSlew) add('Rise time 10 to 90 %', 's', (0.8 * st.D) / m.sr, tr, 1);
    else rows.push({ name: 'Rise time 10 to 90 %', note: !resolvable ? 'fast' : !settled ? 'settle' : 'mixed' });
    if (settled && resolvable && st.slew && st.need > 1.05 * m.sr) add('Steepest output slope', 'V/s', m.sr, measure(s).slope, 0.5);
    else rows.push({ name: 'Steepest output slope', note: !resolvable ? 'fast' : !settled ? 'settle' : st.slew ? 'mixed' : 'noslew' });
  }
  const bw = simBandwidth(p);
  add('Closed loop bandwidth fc', 'Hz', m.fc, bw.fc, 0.5);
  return { rows, sim: s, meas: r, state: st, m };
}

// DC transfer curve Vo against Vin (steady state of the same model: linear with gain G0, then clipped at ±Vsat).
export function transfer(p, xmax, n = 400) {
  const m = model(p), x = [], y = [];
  for (let k = 0; k <= n; k++) { const v = -xmax + (2 * xmax * k) / n; x.push(v); y.push(clampV(m.G0 * v + m.U, m.vsat)); }
  return { x, y, m };
}

// 1, 2, 5 step at or above x.
export function step125(x) {
  if (!(x > 0)) return 1;
  const e = 10 ** Math.floor(Math.log10(x)), f = x / e;
  return (f <= 1.0000001 ? 1 : f <= 2.0000001 ? 2 : f <= 5.0000001 ? 5 : 10) * e;
}
