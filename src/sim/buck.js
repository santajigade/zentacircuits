// DC-DC converter time domain engine: p.topo = 'buck' (default), 'boost', 'buckboost' (inverting) or 'flyback'.
// Buck-boost and flyback keep vC as the output magnitude; the buck-boost output is reported negative.
// Flyback: p.n = Ns/Np, L is the magnetizing inductance seen from the primary, iL is the magnetizing current. Plain JS so the browser and the Node test script share it.
// Model: switch (RDS(on)), diode (Vf) or synchronous FET, inductor with DCR, capacitor with ESR, resistive load.
// RK4 integration, 400 steps per switching period. DCM is handled by clamping inductor current at zero.

/** @typedef {{vin:number,d:number,fs:number,L:number,C:number,R:number,esr:number,dcr:number,rds:number,vf:number,sync:boolean,trf:number}} BuckParams */

export const DEFAULTS = { vin: 24, d: 0.5, fs: 100e3, L: 47e-6, C: 100e-6, R: 6, esr: 0, dcr: 0.03, rds: 0.025, vf: 0.45, sync: false, trf: 20e-9 };
export const IDEAL = { esr: 0, dcr: 0, rds: 0, vf: 0, trf: 0 };
// Battery charging mode of the lab (BuckSim topo="charger"): Li-ion CC-CV and lead acid three stage, in its own file.
export * as charger from './charger.js';

const N = 400; // steps per period

// Current delivered to the output node (capacitor plus load): buck = iL, boost = iL only while the diode or top FET conducts.
const isBB = (p) => p.topo === 'buckboost' || p.topo === 'flyback';
const ratio = (p) => (p.topo === 'flyback' ? p.n : 1);
function iNode(p, on, iL) {
  if (isBB(p)) return on ? 0 : (p.sync ? iL : Math.max(iL, 0)) / ratio(p);
  return p.topo === 'boost' ? (on ? 0 : (p.sync ? iL : Math.max(iL, 0))) : iL;
}
function vout(p, iL, vC, on = false) { const i = iNode(p, on, iL); return p.esr > 0 ? (vC + p.esr * i) / (1 + p.esr / p.R) : vC; }

// Switch node voltage for the present state. Returns [vsw, phase] where phase 0 = switch on, 1 = diode/low FET, 2 = DCM idle.
function vsw(p, on, iL, vo) {
  if (isBB(p)) {
    const n = ratio(p), fly = p.topo === 'flyback';
    // Voltage across the winding while the output diode (or synchronous FET) conducts, seen from the primary.
    const refl = p.sync ? (vo + iL / n * p.rds) / n : (vo + p.vf) / n;
    if (fly) { if (on) return [iL * p.rds, 0]; if (p.sync || iL > 0) return [p.vin + refl, 1]; return [p.vin, 2]; }
    if (on) return [p.vin - iL * p.rds, 0];
    if (p.sync || iL > 0) return [-refl, 1];
    return [0, 2];
  }
  if (p.topo === 'boost') {
    if (on) return [iL * p.rds, 0];
    if (p.sync) return [vo + iL * p.rds, 1];
    if (iL > 0) return [vo + p.vf, 1];
    return [p.vin, 2];
  }
  if (on) return [p.vin - iL * p.rds, 0];
  if (p.sync) return [-iL * p.rds, 1];
  if (iL > 0) return [-p.vf, 1];
  return [vo, 2];
}

function deriv(p, on, iL, vC) {
  const vo = vout(p, iL, vC, on);
  const [vs, ph] = vsw(p, on, iL, vo);
  // Inductor voltage: buck = vsw - vout, boost = vin - vsw.
  // Inductor voltage: buck = vsw - vout, boost and flyback = vin - vsw, inverting buck-boost = vsw.
  const vL = p.topo === 'boost' || p.topo === 'flyback' ? p.vin - vs : p.topo === 'buckboost' ? vs : vs - vo;
  let diL = (vL - iL * p.dcr) / p.L;
  if (!on && !p.sync && iL <= 0 && diL < 0) diL = 0;
  return [diL, (iNode(p, on, iL) - vo / p.R) / p.C, ph];
}

// Buck-boost and flyback derivative for a fixed conduction state (no clamping inside the RK4 stages):
// on = switch conducts, idle = DCM dead time (both switches off, no current), otherwise the output diode or FET conducts.
function derivBB(p, o, idle, iL, vC) {
  const n = ratio(p), iN = o || idle ? 0 : iL / n;
  const vo = p.esr > 0 ? (vC + p.esr * iN) / (1 + p.esr / p.R) : vC;
  const vL = o ? p.vin - iL * p.rds : idle ? 0 : -(p.sync ? vo + iN * p.rds : vo + p.vf) / n;
  return [idle ? 0 : (vL - iL * p.dcr) / p.L, (iN - vo / p.R) / p.C];
}
function rk4(p, o, idle, iL, vC, hh) {
  const a = derivBB(p, o, idle, iL, vC);
  const b = derivBB(p, o, idle, iL + hh / 2 * a[0], vC + hh / 2 * a[1]);
  const c = derivBB(p, o, idle, iL + hh / 2 * b[0], vC + hh / 2 * b[1]);
  const e = derivBB(p, o, idle, iL + hh * c[0], vC + hh * c[1]);
  return [iL + hh / 6 * (a[0] + 2 * b[0] + 2 * c[0] + e[0]), vC + hh / 6 * (a[1] + 2 * b[1] + 2 * c[1] + e[1])];
}

// Buck-boost and flyback step with step control: substeps keep RK4 well inside its stability limit for the stiffest
// L/R and LC time constants (the secondary's resistances and capacitor are reflected by 1/n^2 and n^2), and the
// instant the diode current reaches zero is found by interpolation and refined, so short demagnetizing intervals stay exact.
function stepBB(p, o, iL, vC, hh) {
  const n = ratio(p), Rp = p.rds + p.dcr + (p.rds + p.esr) / (n * n);
  const hmax = Math.min(Rp > 0 ? p.L / Rp / 2 : Infinity, Math.sqrt(p.L * p.C) * n / 8);
  const m = Math.min(400, Math.max(1, Math.ceil(hh / hmax))), hs = hh / m;
  const diode = !o && !p.sync;
  for (let k = 0; k < m; k++) {
    const idle = diode && iL <= 0;
    let [i2, v2] = rk4(p, o, idle, idle ? 0 : iL, vC, hs);
    if (diode && !idle && i2 < 0) {
      // Find the zero crossing (secant on the step fraction), then coast in the idle state for the rest of the step.
      let lo = 0, hi = 1, flo = iL, fhi = i2, th = 1;
      for (let it = 0; it < 30; it++) {
        th = lo + (hi - lo) * flo / (flo - fhi);
        const f = rk4(p, o, false, iL, vC, hs * th)[0];
        if (Math.abs(f) < 1e-12 * (1 + Math.abs(iL))) break;
        if (f > 0) { lo = th; flo = f; } else { hi = th; fhi = f; }
      }
      [, v2] = rk4(p, o, false, iL, vC, hs * th);
      [, v2] = rk4(p, o, true, 0, v2, hs * (1 - th));
      i2 = 0;
    }
    iL = i2; vC = v2;
  }
  return [iL, vC];
}

const sgn = (p) => (p.topo === 'buckboost' ? -1 : 1);

/** Run n periods from state s. If rec, returns samples for every step. */
export function runPeriods(p, s, n, rec = false, bucket = 0) {
  const T = 1 / p.fs, h = T / N, ton = p.d * T;
  const out = rec ? { t: [], vsw: [], iL: [], iD: [], vo: [] } : null;
  // With bucket > 0 the recording keeps the min and max of every channel per bucket of steps (an envelope),
  // so long startup runs stay light and still show the switching ripple.
  const K = ['vsw', 'iL', 'iD', 'vo'];
  if (out && bucket) K.forEach((k) => { out[k + 'Min'] = []; out[k + 'Max'] = []; });
  let cnt = 0, mn = {}, mx = {};
  let { iL, vC, t } = s;
  for (let k = 0; k < n; k++) {
    for (let j = 0; j < N; j++) {
      // Exact switching instant: a step that spans the turn-off point is split in two.
      const ts = j * h, te = ts + h, on = te <= ton + 1e-15;
      const parts = !on && ts < ton ? [[ton - ts, true], [te - ton, false]] : [[h, on]];
      for (const [hh, o] of parts) {
        if (isBB(p)) { [iL, vC] = stepBB(p, o, iL, vC, hh); continue; }
        const a = deriv(p, o, iL, vC);
        const b = deriv(p, o, iL + hh / 2 * a[0], vC + hh / 2 * a[1]);
        const c = deriv(p, o, iL + hh / 2 * b[0], vC + hh / 2 * b[1]);
        const e = deriv(p, o, iL + hh * c[0], vC + hh * c[1]);
        iL += hh / 6 * (a[0] + 2 * b[0] + 2 * c[0] + e[0]);
        vC += hh / 6 * (a[1] + 2 * b[1] + 2 * c[1] + e[1]);
        if (!o && !p.sync && iL < 0) iL = 0;
        if (out && !bucket && parts.length === 2 && o) { const vo = vout(p, iL, vC, true); const [vs] = vsw(p, true, iL, vo); out.t.push(t + hh); out.vsw.push(vs); out.iL.push(iL); out.iD.push(0); out.vo.push(sgn(p) * vo); }
      }
      t += h;
      if (out) {
        const vo = vout(p, iL, vC, on);
        const [vs] = vsw(p, on, iL, vo);
        const v = { vsw: vs, iL, iD: isBB(p) ? iNode(p, on, iL) : on ? 0 : (p.sync ? iL : Math.max(iL, 0)), vo: sgn(p) * vo };
        if (!bucket) { out.t.push(t); K.forEach((k) => out[k].push(v[k])); }
        else {
          if (cnt === 0) K.forEach((k) => { mn[k] = Infinity; mx[k] = -Infinity; });
          K.forEach((k) => { if (v[k] < mn[k]) mn[k] = v[k]; if (v[k] > mx[k]) mx[k] = v[k]; });
          if (++cnt === bucket) { cnt = 0; out.t.push(t); K.forEach((k) => { out[k + 'Min'].push(mn[k]); out[k + 'Max'].push(mx[k]); out[k].push((mn[k] + mx[k]) / 2); }); }
        }
      }
    }
  }
  void ton;
  return { s: { iL, vC, t }, rec: out };
}

/** Steady state: start near the ideal operating point, settle, then record two periods. */
export function steadyState(p) {
  const vo0 = Math.abs(theory(p).vo);
  let st = { iL: p.topo === 'boost' ? vo0 * vo0 / (p.R * p.vin) : isBB(p) ? vo0 * vo0 / (p.R * p.vin * p.d) : vo0 / p.R, vC: vo0, t: 0 };
  // Periodic steady state by shooting: solve x = F(x) for the one-period map F with Newton's method
  // (finite-difference Jacobian). Exact and fast; falls back to plain settling if it does not converge.
  st = runPeriods(p, st, 20).s;
  const F = (x) => { const r = runPeriods(p, { iL: x[0], vC: x[1], t: 0 }, 1).s; return [r.iL, r.vC]; };
  let x = [st.iL, st.vC], ok = false;
  for (let it = 0; it < 12; it++) {
    const f = F(x), g = [f[0] - x[0], f[1] - x[1]];
    const sc = [Math.max(1e-6, Math.abs(x[0]) * 1e-6), Math.max(1e-6, Math.abs(x[1]) * 1e-6)];
    if (Math.abs(g[0]) < 1e-9 * (1 + Math.abs(x[0])) && Math.abs(g[1]) < 1e-9 * (1 + Math.abs(x[1]))) { ok = true; break; }
    const J = [0, 1].map((k) => { const y = x.slice(); y[k] += sc[k]; const fy = F(y); return [(fy[0] - y[0] - g[0]) / sc[k], (fy[1] - y[1] - g[1]) / sc[k]]; });
    const a = J[0][0], b = J[1][0], c = J[0][1], d = J[1][1], det = a * d - b * c;
    if (!isFinite(det) || Math.abs(det) < 1e-18) break;
    x = [x[0] - (d * g[0] - b * g[1]) / det, x[1] - (-c * g[0] + a * g[1]) / det];
    if (!p.sync && x[0] < 0) x[0] = 0;
  }
  if (ok) st = { iL: x[0], vC: x[1], t: 0 };
  else st = runPeriods(p, st, Math.min(4000, Math.max(200, Math.ceil(12 * 2 * p.R * p.C * p.fs)))).s;
  const r = runPeriods(p, { ...st, t: 0 }, 2, true).rec;
  return { rec: r, ...measure(p, r) };
}

/** Startup from zero, recorded and decimated to about 2000 points. */
export function startup(p, periods) {
  const n = periods ?? Math.min(3000, Math.max(100, Math.ceil(8 * 2 * p.R * p.C * p.fs)));
  const bucket = Math.max(1, Math.ceil(n * N / 1500));
  const r = runPeriods(p, { iL: 0, vC: 0, t: 0 }, n, true, bucket).rec;
  return { rec: r, periods: n };
}

export function measure(p, r) {
  const n = r.t.length, half = n / 2; // second period only for per-period values
  const iL = r.iL.slice(half), vo = r.vo.slice(half), vs = r.vsw.slice(half);
  const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const voAvg = avg(vo), iLmax = Math.max(...iL), iLmin = Math.min(...iL);
  const on = Math.round(p.d * iL.length);
  const iOut = voAvg / p.R;
  const pOut = avg(vo.map((v) => v * v / p.R));
  const condQ = avg(iL.map((i, k) => (k < on ? i * i * p.rds : 0)));
  const n2 = ratio(p);
  const condLow = avg(iL.map((i, k) => (k >= on ? (p.sync ? (i / n2) ** 2 * p.rds : Math.max(i / n2, 0) * p.vf) : 0)));
  const dcr = avg(iL.map((i) => i * i * p.dcr));
  const iLavg = avg(iL);
  const sw = p.topo === 'boost' ? 0.5 * voAvg * iLavg * p.trf * p.fs
    : isBB(p) ? 0.5 * (p.vin + Math.abs(voAvg) / n2) * iLavg * p.trf * p.fs
    : 0.5 * p.vin * iOut * p.trf * p.fs;
  const loss = condQ + condLow + dcr + sw;
  return {
    voAvg, iOut, dIL: iLmax - iLmin, iLpk: iLmax, iLmin, ripple: Math.max(...vo) - Math.min(...vo),
    iLavg, dcm: !p.sync && iLmin <= 1e-9, vdsPk: Math.max(...vs) - Math.min(...vs),
    loss: { switchCond: condQ, lowSide: condLow, dcr, switching: sw, total: loss }, eff: pOut / (pOut + loss), pOut,
  };
}

/** Textbook values for ideal parts (CCM and DCM). */
export function theory(p) {
  const T = 1 / p.fs, K = 2 * p.L / (p.R * T);
  if (isBB(p)) {
    // Flyback = buck-boost with the load reflected to the primary: R' = R / n^2, V' = V / n.
    const n = ratio(p), Rr = p.R / (n * n), Kr = 2 * p.L / (Rr * T);
    const Lcrit = (1 - p.d) ** 2 * Rr / (2 * p.fs);
    const natural = p.L >= Lcrit, ccm = p.sync || natural;
    const M = ccm ? p.d / (1 - p.d) : p.d / Math.sqrt(Kr);
    const vmag = n * M * p.vin, io = vmag / p.R, iin = vmag * io / p.vin;
    const dIL = p.vin * p.d / (p.L * p.fs), iLavg = iin / p.d;
    return { vo: sgn(p) * vmag, io, iin, iLavg, dIL, iLpk: ccm ? iLavg + dIL / 2 : dIL, Lcrit, ccm, ripple: natural ? io * p.d / (p.fs * p.C) : NaN, vsw: p.vin + vmag / n };
  }
  if (p.topo === 'boost') {
    const Lcrit = p.d * (1 - p.d) ** 2 * p.R / (2 * p.fs);
    const ccm = p.sync || p.L >= Lcrit;
    const M = ccm ? 1 / (1 - p.d) : (1 + Math.sqrt(1 + 4 * p.d * p.d / K)) / 2;
    const vo = M * p.vin, io = vo / p.R, iin = vo * io / p.vin;
    const dIL = p.vin * p.d / (p.L * p.fs);
    return { vo, io, iin, dIL, iLpk: ccm ? iin + dIL / 2 : dIL, Lcrit, ccm, ripple: ccm ? io * p.d / (p.fs * p.C) : NaN };
  }
  const Lcrit = (1 - p.d) * p.R / (2 * p.fs);
  const ccm = p.sync || p.L >= Lcrit;
  const M = ccm ? p.d : 2 / (1 + Math.sqrt(1 + 4 * K / (p.d * p.d)));
  const vo = M * p.vin, io = vo / p.R;
  const dIL = (p.vin - vo) * p.d / (p.L * p.fs);
  const r = { vo, io, dIL, iLpk: ccm ? io + dIL / 2 : dIL, Lcrit, ccm, ripple: ccm ? dIL / (8 * p.fs * p.C) : NaN };
  return r;
}

/** Ideal-parts comparison used by the on page accuracy table and by the build tests. */
export function accuracy(p) {
  const ip = { ...p, ...IDEAL };
  const th = theory(ip), sim = steadyState(ip);
  const row = (name, a, b, unit, tol) => ({ name, theory: a, sim: b, unit, err: Math.abs(b - a) / Math.abs(a) * 100, tol, pass: Math.abs(b - a) / Math.abs(a) * 100 <= tol });
  const fly = ip.topo === 'flyback';
  const rows = [row('Vout', th.vo, sim.voAvg, 'V', 0.5), row(fly ? 'ΔIm' : 'ΔIL', th.dIL, sim.dIL, 'A', 1), row(fly ? 'Im peak' : 'IL peak', th.iLpk, sim.iLpk, 'A', 1)];
  if (ip.topo === 'boost' && th.ccm) rows.push(row('IL average', th.iin, sim.iLavg, 'A', 1));
  if (isBB(ip) && th.ccm) rows.push(row(ip.topo === 'flyback' ? 'Im average' : 'IL average', th.iLavg, sim.iLavg, 'A', 1));
  // Off state switch voltage: Vin plus the reflected output at its ripple peak.
  if (isBB(ip) && th.ccm) rows.push(row(fly ? 'Drain peak' : 'Switch stress', ip.vin + (Math.abs(th.vo) + (Number.isFinite(th.ripple) ? th.ripple / 2 : 0)) / ratio(ip), sim.vdsPk, 'V', 2));
  if (th.ccm && Number.isFinite(th.ripple)) rows.push(row('ΔVout', th.ripple, sim.ripple, 'V', 3));
  return { rows, ccm: th.ccm };
}
