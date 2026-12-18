// Battery charging mode of the DC-DC lab (BuckSim topo="charger"). Plain JS, shared by the browser and scripts/test-sims.mjs.
//
// Two charge controllers, each following its datasheet:
//   Li-ion, LTC4054-4.2 (Analog Devices): trickle at ICHG/10 while BAT is below 2.9 V, constant current ICHG = 1000 × 1 V / RPROG,
//   constant voltage at 4.2 V, terminate when the current falls to ICHG/10, recharge when BAT falls below 4.05 V.
//   Lead acid, UC3906 (TI SLUA115): bulk at a constant current until the voltage reaches 0.95 × Voc, over-charge held at Voc until
//   the current falls to IOCT (C/50), then float at VF. Voc and VF follow the cell temperature at −3.9 mV/°C per cell.
//
// The batteries are a simple teaching model, not datasheet data (the page says so):
//   Li-ion cell   V = OCV(s) + I·R,   OCV(s) = 3.5 + 0.7 s − 0.8 exp(−s/0.04),   R = k × 0.15 Ω·Ah / capacity
//   Lead acid     V = n [E(s) + I·R + b ln(1 + x / (a (1 − s))) − 0.0039 (T − 25)],   E(s) = 1.95 + 0.18 s,
//                 R = k × 0.035 Ω·Ah / capacity per cell, x = I / capacity (C rate per hour), b = 0.06 V, a = 0.01 per hour.
//   s is the state of charge (0 to 1) and k the internal resistance multiplier. The log term is a charge acceptance
//   (polarisation) voltage that climbs as the cell fills, so the current tapers at a fixed voltage. Its −3.9 mV/°C shift is the
//   model's assumption that the cell's full charge voltage moves with temperature at the same rate the compensation corrects.
//
// Integration: the state of charge is the only state. Constant current stages are exact (s rises linearly). Constant voltage
// stages use the implicit trapezoidal rule, solved by bisection each step (the current falls as s rises, so the root is unique
// and the step is unconditionally stable). Every stage change is located inside its step, not at the next sample.

export const LI = { vfloat: 4.2, vtrickle: 2.9, vrecharge: 4.05, vprog: 1.0, kprog: 1000, imax: 0.8, trickleFrac: 0.1, termFrac: 0.1 };
export const PB = { tc: -0.0039, v12: 0.95, ioctC: 50, b: 0.06, a: 0.01, e0: 1.95, e1: 0.18, r0: 0.035 };
export const LIM = { r0: 0.15 };

export const RPROG_LIST = [1250, 1500, 1650, 2000, 2700, 3300, 4700, 6800, 10000];
export const LI_CAP_LIST = [0.1, 0.15, 0.22, 0.33, 0.47, 0.75, 1, 1.5, 2.2, 3];
export const PB_CAP_LIST = [1.2, 2.5, 4.5, 7, 12, 18, 26, 40, 65, 100];
export const RATE_LIST = [20, 10, 8, 5, 4, 3]; // bulk current = capacity / rate (C/20 to C/3, the SLUA115 range)
export const CELLS_LIST = [1, 3, 6, 12, 24];
export const LOAD_LIST = [0, 0.02, 0.05, 0.1, 0.2, 0.5]; // Li-ion load after termination, as a fraction of capacity per hour

export const DEFAULTS = {
  chem: 'li', s0: 0, rk: 1,
  // Li-ion: the datasheet charge cycle figure uses a 750 mAh cell and RPROG 1.65 kΩ (about 600 mA).
  capLi: 0.75, rprog: 1650, load: 0,
  // Lead acid: the SLUA115 example, 6 V 2.5 Ah (3 cells), bulk C/5 = 500 mA, Voc 7.5 V, VF 7.0 V at 25 °C.
  capPb: 2.5, cells: 3, rate: 5, voc: 2.5, vf: 7 / 3, temp: 25, comp: true,
};

const HOUR = 3600;
export const STEP_LIST = [0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 30, 40, 48, 60, 80, 100, 120, 160, 200];

// ---------- battery models ----------
export const ocvLi = (s) => 3.5 + 0.7 * s - 0.8 * Math.exp(-s / 0.04);
export const ePb = (s) => PB.e0 + PB.e1 * s;
export const rLi = (p) => p.rk * LIM.r0 / p.capLi;
export const rPbCell = (p) => p.rk * PB.r0 / p.capPb;
// Cell temperature shift of the lead acid model (volts per cell), and the charger compensation (zero when switched off).
export const shiftPb = (p) => PB.tc * (p.temp - 25);
export const compPb = (p) => (p.comp ? PB.tc * (p.temp - 25) : 0);

// Terminal voltage of the battery for a charging current I (A, negative = discharge) at state of charge s.
export function vBat(p, I, s) {
  if (p.chem === 'li') return ocvLi(s) + I * rLi(p);
  const x = Math.max(I, 0) / p.capPb, sc = Math.min(s, 1 - 1e-12);
  return p.cells * (ePb(s) + I * rPbCell(p) + PB.b * Math.log(1 + x / (PB.a * (1 - sc))) + shiftPb(p));
}

// Charging current (A, at least 0) that a voltage source V drives into the battery at state of charge s.
export function iAtV(p, V, s) {
  if (p.chem === 'li') return Math.max(0, (V - ocvLi(s)) / rLi(p));
  const n = p.cells, c = n * (ePb(s) + shiftPb(p));
  if (c >= V) return 0;
  // Write I = k (e^u − 1) with k = a (1 − s) × capacity. Then g(u) = nRk(e^u − 1) + nbu − (V − c) is convex and rising,
  // and u0 = (V − c)/(nb) has g(u0) ≥ 0, so Newton steps from u0 fall monotonically onto the root.
  const k = PB.a * (1 - Math.min(s, 1 - 1e-12)) * p.capPb, nR = n * rPbCell(p), nb = n * PB.b, d = V - c;
  let u = d / nb;
  for (let it = 0; it < 60; it++) {
    const e = Math.exp(u), g = nR * k * (e - 1) + nb * u - d, du = g / (nR * k * e + nb);
    u -= du;
    if (Math.abs(du) <= 1e-15 * (1 + Math.abs(u))) break;
  }
  return Math.max(0, k * Math.expm1(u));
}

// State of charge at which the terminal voltage at a fixed current I equals V (vBat rises with s). Clamped to [0, 1).
export function sAtV(p, I, V) {
  let lo = 0, hi = 1 - 1e-12;
  if (vBat(p, I, lo) >= V) return 0;
  if (vBat(p, I, hi) <= V) return hi;
  for (let k = 0; k < 100; k++) { const m = (lo + hi) / 2; if (vBat(p, I, m) < V) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

// ---------- charger settings ----------
export function settings(p) {
  if (p.chem === 'li') {
    const ichg = LI.kprog * LI.vprog / p.rprog;
    return { cap: p.capLi, ichg, itr: ichg * LI.trickleFrac, iterm: ichg * LI.termFrac, vcv: LI.vfloat, vtr: LI.vtrickle, vre: LI.vrecharge, iload: p.load * p.capLi };
  }
  const c = compPb(p), n = p.cells, voc = n * (p.voc + c), vf = n * (p.vf + c);
  return { cap: p.capPb, ibulk: p.capPb / p.rate, ioct: p.capPb / PB.ioctC, voc, vf, v12: PB.v12 * voc, vfb: 0.9 * vf };
}

export const STAGES = {
  trickle: { name: 'Trickle', c: '#FBBF24' }, cc: { name: 'Constant current', c: '#22D3EE' }, cv: { name: 'Constant voltage', c: '#A78BFA' },
  done: { name: 'Charged, standby', c: '#64748B' }, bulk: { name: 'Bulk', c: '#22D3EE' }, oc: { name: 'Over-charge', c: '#F472B6' }, float: { name: 'Float', c: '#34D399' },
};

// One step of a voltage regulated stage (limit = current ceiling): implicit trapezoidal rule s' = s + h (I(s) + I(s')) / (2Q).
function trapStep(p, V, limit, s, h, Q) {
  const I = (x) => Math.min(limit, iAtV(p, V, x));
  const i0 = I(s);
  let lo = s, hi = s + h * i0 / Q;
  if (hi <= lo) return { s, i0, i1: i0 };
  for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (m - s - h * (i0 + I(m)) / (2 * Q) < 0) lo = m; else hi = m; if (hi - lo < 1e-15) break; }
  const s1 = (lo + hi) / 2;
  return { s: s1, i0, i1: I(s1) };
}

/**
 * Run the charger for tEnd seconds (or until the charge is complete when untilDone is set).
 * Returns samples (t in s, v, i, soc, stage index) on a uniform grid of nRec points, the stage log and the event values.
 */
export function run(p, tEnd, { nRec = 1200, untilDone = false } = {}) {
  const li = p.chem === 'li', S = settings(p), Q = S.cap * HOUR;
  const hMax = Math.min(20, tEnd / 4000);
  let s = Math.min(Math.max(p.s0, 0), 0.999), t = 0;
  let stage;
  if (li) stage = vBat(p, S.itr, s) < S.vtr ? 'trickle' : vBat(p, S.ichg, s) >= S.vcv ? 'cv' : 'cc';
  else stage = vBat(p, S.ibulk, s) >= S.v12 ? 'oc' : 'bulk';
  const log = [{ stage, t0: 0, s0: s }];
  const ev = { iCC: NaN, iTr: NaN, vMax: -Infinity, iTerm: NaN, vRe: NaN, vBulkEnd: NaN, iOct: NaN, vFloat: NaN, tDone: NaN, sDone: NaN, recharges: 0 };
  const rec = { t: [], v: [], i: [], soc: [], st: [] };
  const names = Object.keys(STAGES);
  const dtRec = tEnd / (nRec - 1);
  let nextRec = 0, qIn = 0, qOut = 0;
  let cur = { i: 0, v: 0 };
  let armed = false;
  const state = () => {
    // Current and voltage for the present stage and s.
    if (stage === 'trickle') return { i: S.itr, v: vBat(p, S.itr, s) };
    if (stage === 'cc') return { i: S.ichg, v: vBat(p, S.ichg, s) };
    if (stage === 'bulk') return { i: S.ibulk, v: vBat(p, S.ibulk, s) };
    if (stage === 'cv') { const i = Math.min(S.ichg, iAtV(p, S.vcv, s)); return { i, v: vBat(p, i, s) }; }
    if (stage === 'oc') { const i = Math.min(S.ibulk, iAtV(p, S.voc, s)); return { i, v: vBat(p, i, s) }; }
    if (stage === 'float') { const i = Math.min(S.ibulk, iAtV(p, S.vf, s)); return { i, v: vBat(p, i, s) }; }
    // Done (Li-ion standby): the load, if any, discharges the cell. If BAT was already below 4.05 V when the charge ended
    // (a heavy load's IR drop, or a cell that terminated early), the LTC4054 would restart and stop again at once, over and
    // over; the lab shows the average of that: the charger carries the load and the cell holds its charge.
    return armed ? { i: -S.iload, v: vBat(p, -S.iload, s) } : { i: 0, v: vBat(p, 0, s) };
  };
  const push = (tt) => { cur = state(); rec.t.push(tt); rec.v.push(cur.v); rec.i.push(cur.i); rec.soc.push(s); rec.st.push(names.indexOf(stage)); };
  const enter = (st) => {
    log[log.length - 1].t1 = t; log[log.length - 1].s1 = s;
    stage = st; log.push({ stage: st, t0: t, s0: s });
    if (st === 'done') armed = S.iload > 0 && vBat(p, -S.iload, s) >= S.vre;
  };
  const track = () => { const c = state(); if (c.v > ev.vMax && stage !== 'done') ev.vMax = c.v; };
  track();
  let guard = 0;
  while (t < tEnd - 1e-9 && guard++ < 2e6) {
    while (!untilDone && nextRec <= t + 1e-9 && rec.t.length < nRec) { push(nextRec); nextRec = rec.t.length * dtRec; }
    const h = Math.min(hMax, tEnd - t, untilDone ? Infinity : Math.max(1e-9, nextRec - t));
    if (stage === 'trickle' || stage === 'cc' || stage === 'bulk') {
      const I = stage === 'trickle' ? S.itr : stage === 'cc' ? S.ichg : S.ibulk;
      const vTh = stage === 'trickle' ? S.vtr : stage === 'cc' ? S.vcv : S.v12;
      if (stage === 'trickle') ev.iTr = I; else if (stage === 'cc') ev.iCC = I;
      const sEnd = s + h * I / Q;
      const sx = vBat(p, I, sEnd) >= vTh ? sAtV(p, I, vTh) : Infinity;
      if (sx <= sEnd) {
        const dt = Math.max(0, (sx - s) * Q / I);
        qIn += I * dt; t += dt; s = Math.max(s, sx);
        if (stage === 'bulk') ev.vBulkEnd = vBat(p, I, s);
        enter(stage === 'trickle' ? (vBat(p, S.ichg, s) >= S.vcv ? 'cv' : 'cc') : stage === 'cc' ? 'cv' : 'oc');
      } else { qIn += I * h; t += h; s = sEnd; }
    } else if (stage === 'cv' || stage === 'oc' || stage === 'float') {
      const V = stage === 'cv' ? S.vcv : stage === 'oc' ? S.voc : S.vf, lim = li ? S.ichg : S.ibulk;
      const iEnd = stage === 'cv' ? S.iterm : stage === 'oc' ? S.ioct : -1;
      // Step control: near full charge the current changes over a sliver of SOC, so each step may move s by at most 5 %
      // of what is left to full (and the trapezoidal rule then resolves the taper however steep it gets).
      const iNow = Math.min(lim, iAtV(p, V, s));
      const hs = iNow > 0 ? Math.min(h, 0.05 * (1 - s) * Q / iNow) : h;
      const r = trapStep(p, V, lim, s, hs, Q);
      if (r.i1 <= iEnd) {
        // The end current is reached inside this step: find the s where I(s) = iEnd, and the time from the trapezoid.
        let lo = s, hi = r.s;
        for (let k = 0; k < 80; k++) { const m = (lo + hi) / 2; if (Math.min(lim, iAtV(p, V, m)) > iEnd) lo = m; else hi = m; }
        const sx = (lo + hi) / 2, dt = r.i0 + iEnd > 0 ? 2 * (sx - s) * Q / (r.i0 + iEnd) : 0;
        qIn += (sx - s) * Q; t += dt; s = sx;
        ev.vMax = Math.max(ev.vMax, vBat(p, Math.min(lim, iAtV(p, V, s)), s));
        if (stage === 'cv') { ev.iTerm = Math.min(lim, iAtV(p, V, s)); ev.tDone = t; ev.sDone = s; enter('done'); }
        else { ev.iOct = Math.min(lim, iAtV(p, V, s)); ev.tDone = t; ev.sDone = s; enter('float'); }
        if (untilDone) break;
      } else { qIn += (r.s - s) * Q; t += hs; s = r.s; }
      if (stage === 'float') ev.vFloat = vBat(p, Math.min(lim, iAtV(p, V, s)), s);
    } else {
      // Li-ion standby: no charge current. A load (if set) discharges the cell; a new cycle starts when BAT falls below
      // 4.05 V. The comparator is armed only if BAT was at or above 4.05 V when the charge ended (otherwise a cell that
      // terminates below 4.05 V would restart and stop again in zero time, forever).
      if (untilDone) break;
      if (!(S.iload > 0) || !armed) { t = Math.min(tEnd, Math.max(nextRec, t + 1e-9)); continue; }
      const sEnd = Math.max(0, s - h * S.iload / Q);
      if (armed && vBat(p, -S.iload, sEnd) < S.vre) {
        const sx = Math.min(s, Math.max(sEnd, sAtV(p, -S.iload, S.vre))), dt = (s - sx) * Q / S.iload;
        qOut += S.iload * dt; t += dt; s = sx;
        ev.vRe = vBat(p, -S.iload, s); ev.recharges++;
        enter(vBat(p, S.ichg, s) >= S.vcv ? 'cv' : 'cc');
      } else { qOut += (s - sEnd) * Q; t += h; s = sEnd; }
    }
    track();
  }
  if (!untilDone) while (rec.t.length < nRec) { push(nextRec); nextRec = rec.t.length * dtRec; }
  log[log.length - 1].t1 = t; log[log.length - 1].s1 = s;
  return { rec, log, ev, S, qIn, qOut, sEnd: s, tEnd: t };
}

/** Charge the battery until the charge cycle ends (or 400 h), then pick a stepped time window that shows the whole cycle. */
export function simulate(p) {
  const S = settings(p), li = p.chem === 'li';
  const pre = run(p, 400 * HOUR, { untilDone: true });
  let need = Number.isFinite(pre.ev.tDone) ? pre.ev.tDone : 400 * HOUR;
  if (li && S.iload > 0 && Number.isFinite(pre.ev.tDone)) {
    // Time for the load to pull BAT down to 4.05 V, then room for the recharge cycle.
    const sx = sAtV(p, -S.iload, S.vre), td = Math.max(0, (pre.ev.sDone - sx) * S.cap * HOUR / S.iload);
    need += td * 1.6;
  }
  const hours = STEP_LIST.find((x) => x * HOUR >= need * 1.15) ?? STEP_LIST[STEP_LIST.length - 1];
  const r = run(p, hours * HOUR);
  return { ...r, hours, pre };
}

// Stepped 1, 2, 5 scale for the current axis.
export function niceCeil(v) {
  if (!(v > 0)) return 1;
  const e = Math.pow(10, Math.floor(Math.log10(v))), m = v / e;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * e;
}

/** Fixed axes: voltage per chemistry and cell count, current from the charger setting, state of charge 0 to 100 %. */
export function axes(p) {
  const S = settings(p);
  if (p.chem === 'li') return { v: [2.5, 4.5], i: [p.load > 0 ? -niceCeil(S.iload * 1.05) : 0, niceCeil(S.ichg * 1.05)] };
  return { v: [p.cells * 1.9, p.cells * 2.7], i: [0, niceCeil(S.ibulk * 1.05)] };
}

/** Time spent in each stage (s), summed over repeated visits. */
export function stageTimes(log) {
  const o = {};
  for (const x of log) o[x.stage] = (o[x.stage] ?? 0) + (x.t1 - x.t0);
  return o;
}

/**
 * Time of a voltage held stage from state of charge sa until the current falls to iEnd, by quadrature of dt = Q ds / I(s)
 * (Simpson's rule on 4000 intervals). Independent of the time stepping, so it checks the integration.
 */
export function taperTime(p, V, lim, sa, iEnd) {
  const Q = settings(p).cap * HOUR, I = (x) => Math.min(lim, iAtV(p, V, x));
  if (I(sa) <= iEnd) return 0;
  let lo = sa, hi = 1 - 1e-12;
  for (let k = 0; k < 100; k++) { const m = (lo + hi) / 2; if (I(m) > iEnd) lo = m; else hi = m; }
  const sb = (lo + hi) / 2, n = 4000, dx = (sb - sa) / n;
  let sum = 0;
  for (let k = 0; k <= n; k++) sum += (k === 0 || k === n ? 1 : k % 2 ? 4 : 2) * Q / I(sa + k * dx);
  return sum * dx / 3;
}

/** Theory vs simulated rows, computed from the datasheet rules and the model, against the time stepped run. */
export function accuracy(p, res = simulate(p)) {
  const S = res.S, ev = res.pre.ev, Q = S.cap * HOUR, rows = [];
  const row = (name, th, sim, unit, tol) => {
    const err = Math.abs(th) > 1e-12 ? Math.abs(sim - th) / Math.abs(th) * 100 : Math.abs(sim - th) * 100;
    rows.push({ name, theory: th, sim, unit, err, tol, pass: Number.isFinite(sim) && err <= tol });
  };
  const times = stageTimes(res.pre.log);
  const s0 = Math.min(Math.max(p.s0, 0), 0.999);
  if (p.chem === 'li') {
    if (Number.isFinite(ev.iCC)) row('ICHG = 1000 × 1 V / RPROG', S.ichg, ev.iCC, 'A', 0.01);
    const sTr = vBat(p, S.itr, s0) < S.vtr ? sAtV(p, S.itr, S.vtr) : s0;
    if (sTr > s0) { row('Trickle current = ICHG / 10', S.itr, ev.iTr, 'A', 0.01); row('Trickle time = charge / ITR', (sTr - s0) * Q / S.itr, times.trickle ?? 0, 's', 0.1); }
    const sCv = sAtV(p, S.ichg, S.vcv);
    if (sCv > sTr) row('CC time = charge needed / ICHG', (sCv - sTr) * Q / S.ichg, times.cc ?? 0, 's', 0.1);
    row('CV voltage', S.vcv, ev.vMax, 'V', 0.01);
    row('CV time = ∫ Q ds / I', taperTime(p, S.vcv, S.ichg, Math.max(sCv, s0), S.iterm), times.cv ?? 0, 's', 0.5);
    // A cell that already takes less than ICHG/10 at 4.2 V terminates at once, so there is no crossing to compare.
    if (Math.min(S.ichg, iAtV(p, S.vcv, Math.max(sCv, s0))) > S.iterm) row('Termination current = ICHG / 10', S.iterm, ev.iTerm, 'A', 0.01);
    const re = res.ev;
    if (re.recharges > 0) row('Recharge threshold', S.vre, re.vRe, 'V', 0.01);
  } else {
    row('Bulk current = C / rate', S.ibulk, S.ibulk, 'A', 0.01);
    const sOc = sAtV(p, S.ibulk, S.v12);
    if (sOc > s0) { row('Bulk to over-charge at 0.95 Voc', S.v12, ev.vBulkEnd, 'V', 0.01); row('Bulk time = charge needed / I', (sOc - s0) * Q / S.ibulk, times.bulk ?? 0, 's', 0.1); }
    row('Over-charge voltage Voc', S.voc, ev.vMax, 'V', 0.01);
    row('Over-charge time = ∫ Q ds / I', taperTime(p, S.voc, S.ibulk, Math.max(sOc, s0), S.ioct), times.oc ?? 0, 's', 0.5);
    if (Math.min(S.ibulk, iAtV(p, S.voc, Math.max(sOc, s0))) > S.ioct) row('IOCT = C / 50', S.ioct, ev.iOct, 'A', 0.01);
    // The charger can only source current: if the battery rests above VF (a low VF on a cold, uncompensated battery),
    // the float stage delivers no current and the terminal shows the battery's own voltage.
    const rest = vBat(p, 0, res.sEnd);
    if (rest < S.vf) row(`Float voltage at ${p.temp} °C`, S.vf, res.ev.vFloat, 'V', 0.01);
    else row('Float current (battery rests above VF)', 0, Math.min(S.ibulk, iAtV(p, S.vf, res.sEnd)), 'A', 0.01);
  }
  // Charge balance: what flowed in minus what the load took equals the change in stored charge.
  row('Charge in = ΔSOC × capacity', (res.sEnd - s0) * S.cap, (res.qIn - res.qOut) / HOUR, 'Ah', 0.1);
  return { rows };
}

/** Temperature compensated float voltage of a pack: n × (VF25 − 3.9 mV/°C × (T − 25)). */
export const floatAt = (vf25, cells, T) => cells * (vf25 + PB.tc * (T - 25));
