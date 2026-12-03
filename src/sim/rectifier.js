// Rectifier and Zener regulator engine (half wave, centre tap full wave, bridge). Plain JS shared by the browser and Node tests.
// Model: sine source Vm sin(wt) with winding resistance Rs, piecewise linear diodes (Vf knee plus Rd),
// optional reservoir capacitor C, resistive load, optional Zener shunt regulator (series R, Vz, rz) in front of the load.
// Backward Euler integration (stable for stiff diode conduction), 1200 steps per mains cycle, shooting method for steady state.

export const DEFAULTS = { topo: 'bridge', vrms: 12, f: 50, rs: 0.5, vf: 0.7, rd: 0.05, C: 470e-6, R: 100, zen: false, vz: 9.1, rz: 5, rser: 100, pz: 1, stages: 1 };
/** Voltage multiplier circuits: 'cw' half wave Cockcroft-Walton ladder (1 stage = Greinacher / Villard doubler), 'fwd' full wave (Delon) doubler. */
export const MULT = ['cw', 'fwd'];
export const isMult = (p) => MULT.includes(p.topo);
export const IDEAL = { rs: 0, vf: 0, rd: 0 };
const N = 1200;

const vm = (p) => p.vrms * Math.SQRT2;
const nd = (p) => (p.topo === 'bridge' ? 2 : 1); // diodes in the conduction path
const rth = (p) => Math.max(p.rs + nd(p) * p.rd, 1e-3);
const emf = (p, t) => { const v = vm(p) * Math.sin(2 * Math.PI * p.f * t); return p.topo === 'half' ? v : Math.abs(v); };

// Zener stage: node voltage vz for a given input v (piecewise linear, exact).
function zNode(p, v) {
  const off = (v * p.R) / (p.rser + p.R);
  if (off <= p.vz) return off;
  return (v / p.rser + p.vz / p.rz) / (1 / p.rser + 1 / p.rz + 1 / p.R);
}
// Current the load network draws from the rectifier output node.
function g(p, v) { return p.zen ? (v - zNode(p, v)) / p.rser : v / p.R; }
const idOf = (p, e, v) => Math.max(0, (e - nd(p) * p.vf - v) / rth(p));

function bisect(F, lo, hi) { for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; F(m) > 0 ? (hi = m) : (lo = m); } return (lo + hi) / 2; }

// One step: returns the new output node voltage.
function step(p, v, t1, h) {
  const e = emf(p, t1);
  if (!(p.C > 0)) { const top = e - nd(p) * p.vf; return top <= 0 ? 0 : bisect((x) => g(p, x) - (top - x) / rth(p), 0, top); }
  const k = h / p.C;
  return bisect((x) => x - v - k * (idOf(p, e, x) - g(p, x)), -1, Math.max(v, vm(p)) + 1);
}

function sample(p, t, v, r) {
  const s = vm(p) * Math.sin(2 * Math.PI * p.f * t), e = p.topo === 'half' ? s : Math.abs(s);
  const id = p.C > 0 ? idOf(p, e, v) : (v > 0 ? (e - nd(p) * p.vf - v) / rth(p) : 0);
  const vz = p.zen ? zNode(p, v) : v;
  const iz = p.zen && vz >= p.vz ? (vz - p.vz) / p.rz : 0;
  let vr;
  if (p.topo === 'half') vr = v - s;
  else if (p.topo === 'ct') vr = v + Math.abs(s);
  else vr = (Math.abs(s) - id * p.rs + v) / 2;
  const ip = Math.max(0, id);
  r.t.push(t); r.vs.push(s); r.vo.push(v); r.id.push(ip); r.vz.push(vz); r.iz.push(iz); r.vr.push(vr); r.pd.push(nd(p) * ip * (p.vf + p.rd * ip));
}

/** Run n cycles from output voltage v. */
export function runCycles(p, v, n, rec = false) {
  const T = 1 / p.f, h = T / N, r = rec ? { t: [], vs: [], vo: [], id: [], vz: [], iz: [], vr: [], pd: [] } : null;
  if (rec) sample(p, 0, v, r);
  for (let i = 1; i <= n * N; i++) { v = step(p, v, i * h, h); if (rec) sample(p, i * h, v, r); }
  return { v, rec: r };
}

/** Periodic steady state (shooting with secant on the one cycle map). */
export function steadyState(p) {
  if (isMult(p)) return multSteady(p);
  let v0 = 0;
  if (p.C > 0) {
    const F = (x) => runCycles(p, x, 1).v - x;
    let a = Math.max(0, vm(p) - nd(p) * p.vf), fa = F(a), b = a * 0.9, fb = F(b);
    for (let k = 0; k < 30 && Math.abs(fa) > 1e-10 * (1 + a); k++) {
      const c = fb === fa ? a - fa : a - (fa * (a - b)) / (fa - fb);
      b = a; fb = fa; a = Math.max(0, c); fa = F(a);
    }
    v0 = a;
  }
  const { rec } = runCycles(p, v0, 2, true);
  return { rec, ...measure(p, rec) };
}

/** Power-up from a discharged capacitor. */
export function startup(p, cycles = 8) {
  if (isMult(p)) return multStartup(p); const { rec } = runCycles(p, 0, cycles, true); return { rec, inrush: Math.max(...rec.id) }; }

export function measure(p, r) {
  const n = Math.floor((r.t.length - 1) / 2), lo = r.t.length - 1 - n; // last cycle
  let pdS = 0, s = 0, s2 = 0, mn = Infinity, mx = -Infinity, zs = 0, zmn = Infinity, zmx = -Infinity, izs = 0, izmn = Infinity, izmx = -Infinity, ids = 0, ids2 = 0, idp = 0, on = 0, piv = 0, pz = 0, pser = 0;
  for (let i = lo + 1; i < r.t.length; i++) {
    const v = r.vo[i]; s += v; s2 += v * v; mn = Math.min(mn, v); mx = Math.max(mx, v);
    const z = r.vz[i]; zs += z; zmn = Math.min(zmn, z); zmx = Math.max(zmx, z);
    const iz = r.iz[i]; izs += iz; izmn = Math.min(izmn, iz); izmx = Math.max(izmx, iz); pz += iz * z;
    pser += ((v - z) ** 2) / p.rser;
    const id = r.id[i]; ids += id; ids2 += id * id; idp = Math.max(idp, id); if (id > 1e-9) on++;
    piv = Math.max(piv, r.vr[i]); pdS += r.pd[i];
  }
  const vo = p.zen ? zs / n : s / n, vdc = s / n, vrms = Math.sqrt(s2 / n);
  const ac = Math.sqrt(Math.max(0, vrms * vrms - vdc * vdc));
  const pulses = p.topo === 'half' ? 1 : 2;
  return {
    vdc, vrms, ripple: mx - mn, rf: vdc > 0 ? ac / vdc : NaN, eta: vrms > 0 ? (vdc * vdc) / (vrms * vrms) : 0, vpk: mx,
    idAvg: ids / n, idRms: Math.sqrt(ids2 / n), idPk: idp, cond: (on / n) * 360 / pulses, condMs: (on / n) / p.f * 1000 / pulses, piv,
    vz: zs / n, vzRipple: zmx - zmn, iz: izs / n, izMin: izmn, izMax: izmx, pz: pz / n, pser: pser / n, regulated: izmn > 0,
    vout: vo, iLoad: vo / p.R, pLoad: p.zen ? (zs / n) ** 2 / p.R : (s2 / n) / p.R, pDiode: pdS / n,
  };
}

/** Exact average and RMS for a resistive load with no capacitor (piecewise linear diodes). */
export function exactNoCap(p) {
  const Vm = vm(p), V0 = nd(p) * p.vf, k = p.R / (p.R + rth(p)), m = p.topo === 'half' ? 1 : 2;
  if (V0 >= Vm) return { vdc: 0, vrms: 0 };
  const a = Math.asin(V0 / Vm), w = Math.PI - 2 * a;
  const avg = (k * m / (2 * Math.PI)) * (2 * Vm * Math.cos(a) - V0 * w);
  const I = Vm * Vm * (w / 2 + Math.sin(2 * a) / 2) - 4 * Vm * V0 * Math.cos(a) + V0 * V0 * w;
  return { vdc: avg, vrms: k * Math.sqrt((m * I) / (2 * Math.PI)) };
}

/** Theory vs simulation with ideal diodes. */
export function accuracy(p0) {
  if (isMult(p0)) return multAccuracy(p0);
  const p = { ...p0, ...IDEAL }, s = steadyState(p), Vm = vm(p), m = p.topo === 'half' ? 1 : 2;
  const row = (name, theory, sim, unit, tol, note) => { const err = theory ? (Math.abs(sim - theory) / Math.abs(theory)) * 100 : 0; return { name, theory, sim, unit, tol, err, pass: err <= tol, note }; };
  const rows = [];
  if (!(p.C > 0) && !p.zen) {
    rows.push(row('V dc', (m * Vm) / Math.PI, s.vdc, 'V', 0.5));
    rows.push(row('V rms', m === 1 ? Vm / 2 : Vm / Math.SQRT2, s.vrms, 'V', 0.5));
    rows.push(row('Ripple factor', m === 1 ? Math.sqrt(Math.PI ** 2 / 4 - 1) : Math.sqrt(Math.PI ** 2 / 8 - 1), s.rf, '', 0.5));
    rows.push(row('Efficiency', (4 * m) / Math.PI ** 2, s.eta, '', 0.5));
  } else if (p.C > 0) {
    // Textbook approximation: constant load current, capacitor discharges for a full ripple period.
    const Req = p.zen ? s.vdc / Math.max(1e-12, s.idAvg) : p.R;
    const vdc = Vm / (1 + 1 / (2 * Req * m * p.f * p.C)), dv = vdc / (Req * m * p.f * p.C);
    const ok = dv / Vm < 0.1;
    rows.push(row('V dc (approx.)', vdc, s.vdc, 'V', ok ? 2 : 100, ok ? '' : 'large ripple'));
    rows.push(row('Ripple p-p (approx.)', dv, s.ripple, 'V', ok ? 15 : 100, ok ? '' : 'large ripple'));
  }
  // Half wave with a capacitor: the reverse diode sees Vm plus what is left on C half a cycle after the peak,
  // Vm × e^(−1 / (2fRC)) (decay from the peak). It tends to 2Vm only when the ripple is small.
  const ReqP = p.zen ? s.vdc / Math.max(1e-12, s.idAvg) : p.R;
  const pivTh = p.topo === 'bridge' ? Vm : p.topo === 'ct' ? 2 * Vm : p.C > 0 ? Vm * (1 + Math.exp(-1 / (2 * p.f * ReqP * p.C))) : Vm;
  rows.push(row(p.topo === 'half' && p.C > 0 ? 'Peak inverse voltage, Vm(1 + e^(−1/2fRC))' : 'Peak inverse voltage', pivTh, s.piv, 'V', 5));
  if (p.zen && s.regulated) {
    const vin = s.vdc, vz = (vin / p.rser + p.vz / p.rz) / (1 / p.rser + 1 / p.rz + 1 / p.R);
    rows.push(row('Zener output', vz, s.vz, 'V', 0.2));
    rows.push(row('Zener current', (vz - p.vz) / p.rz, s.iz, 'A', 0.5));
    if (p.C > 0 && s.ripple > 1e-6) { const par = 1 / (1 / p.rz + 1 / p.R), gain = par / (p.rser + par); rows.push(row('Ripple after Zener', s.ripple * gain, s.vzRipple, 'V', 1)); }
  }
  return { rows, s };
}

// ===== Voltage multipliers =====
// General nodal solver for diode and capacitor ladders: backward Euler companion models for the capacitors
// (unconditionally stable), piecewise linear diodes (Vf plus Rd when on, 1 nS when off) solved by an active set
// iteration at every step, sine source with series winding resistance as a Norton branch.
// Steady state: Newton shooting on the one cycle map of all capacitor voltages, Jacobian by finite differences.

/** Netlist of a multiplier. Node 0 is ground (the negative output terminal). */
export function multNet(p) {
  if (p.topo === 'fwd') {
    // Delon full wave doubler: winding from node M (between the two capacitors) to node a.
    // D1 a → T charges C1 (T to M) on positive peaks, D2 0 → a charges C2 (M to 0) on negative peaks.
    return { n: 3, N: 1, src: [1, 3], caps: [[2, 3], [3, 0]], diodes: [[1, 2], [0, 1]], out: 2, probe: [2, 3], mult: 2 };
  }
  const N = Math.max(1, Math.min(4, Math.round(p.stages || 1)));
  const P = (k) => 1 + k, Q = (k) => (k === 0 ? 0 : 1 + N + k);
  const caps = [[P(1), 1]], diodes = [];
  for (let k = 1; k < N; k++) caps.push([P(k + 1), P(k)]);
  for (let k = 0; k < N; k++) caps.push([Q(k + 1), Q(k)]);
  for (let k = 1; k <= N; k++) diodes.push([Q(k - 1), P(k)], [P(k), Q(k)]);
  // probe: the clamp node P1 against ground (a clamped sine from 0 to about 2Vm).
  return { n: 1 + 2 * N, N, src: [1, 0], caps, diodes, out: Q(N), probe: [P(1), 0], mult: 2 * N };
}

function solveLin(A, b) {
  const n = b.length;
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
    if (piv !== c) { [A[c], A[piv]] = [A[piv], A[c]]; [b[c], b[piv]] = [b[piv], b[c]]; }
    const d = A[c][c];
    for (let r = c + 1; r < n; r++) { const f = A[r][c] / d; if (!f) continue; for (let k = c; k < n; k++) A[r][k] -= f * A[c][k]; b[r] -= f * b[c]; }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = b[r]; for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k]; x[r] = s / A[r][r]; }
  return x;
}

const GOFF = 1e-9;
/** One backward Euler step. vc: capacitor voltages before the step, on: diode states (updated in place). */
function multStep(net, p, vc, on, e, h) {
  const n = net.n, gs = 1 / Math.max(p.rs, 1e-3), gon = 1 / Math.max(p.rd, 1e-3), gc = p.C / h, gl = 1 / p.R;
  const V = (v, k) => (k ? v[k - 1] : 0);
  let v = null;
  for (let it = 0; it < 60; it++) {
    const A = Array.from({ length: n }, () => new Array(n).fill(0)), b = new Array(n).fill(0);
    const stamp = (i, j, g, cur) => { // conductance g from i to j, plus a current source cur pushed into i (out of j)
      if (i) { A[i - 1][i - 1] += g; b[i - 1] += cur; }
      if (j) { A[j - 1][j - 1] += g; b[j - 1] -= cur; }
      if (i && j) { A[i - 1][j - 1] -= g; A[j - 1][i - 1] -= g; }
    };
    stamp(net.src[0], net.src[1], gs, gs * e);
    net.caps.forEach(([i, j], k) => stamp(i, j, gc, gc * vc[k]));
    stamp(net.out, 0, gl, 0);
    net.diodes.forEach(([a, c], k) => (on[k] ? stamp(a, c, gon, gon * p.vf) : stamp(a, c, GOFF, 0)));
    v = solveLin(A, b);
    // Active set check: an on diode must carry forward current, an off diode must not be forward biased past Vf.
    let worst = -1, wv = 0, changed = 0;
    net.diodes.forEach(([a, c], k) => {
      const vd = V(v, a) - V(v, c), viol = on[k] ? p.vf - vd : vd - p.vf;
      if (viol > 1e-12 * (1 + Math.abs(vd))) { changed++; if (viol > wv) { wv = viol; worst = k; } }
    });
    if (!changed) break;
    if (it < 20) net.diodes.forEach(([a, c], k) => { const vd = V(v, a) - V(v, c); if (on[k] ? vd < p.vf : vd > p.vf) on[k] = !on[k]; });
    else on[worst] = !on[worst]; // one flip at a time if the simultaneous update cycles
  }
  return v;
}

/** Run n cycles from capacitor voltages vc. Returns the final vc and, if rec, the sampled waveforms. */
export function multRun(p, net, vc, n, rec = false) {
  const T = 1 / p.f, h = T / N, Vm = vm(p), w = 2 * Math.PI * p.f, on = net.diodes.map(() => false);
  vc = vc.slice();
  const V = (v, k) => (k ? v[k - 1] : 0);
  const r = rec ? { t: [], vs: [], vo: [], id: [], vz: [], iz: [], vr: [], is: [], idMax: [], vcMax: [], pd: [] } : null;
  const push = (t, e, v) => {
    const gon = 1 / Math.max(p.rd, 1e-3), ids = net.diodes.map(([a, c], k) => (on[k] ? Math.max(0, gon * (V(v, a) - V(v, c) - p.vf)) : 0));
    const vrs = net.diodes.map(([a, c]) => V(v, c) - V(v, a));
    r.t.push(t); r.vs.push(e); r.vo.push(V(v, net.out)); r.id.push(ids[0]); r.idMax.push(Math.max(...ids)); r.pd.push(ids.reduce((a, x) => a + x * (p.vf + p.rd * x), 0));
    r.vz.push(V(v, net.probe[0]) - V(v, net.probe[1])); r.iz.push(0); r.vr.push(Math.max(...vrs));
    r.is.push((e - (V(v, net.src[0]) - V(v, net.src[1]))) / Math.max(p.rs, 1e-3)); r.vcMax.push(Math.max(...vc.map(Math.abs)));
  };
  if (rec) { // node voltages at t = 0: one trial step with the source at zero, state discarded (diodes stay off)
    const v0 = multStep(net, p, vc, on.slice(), 0, h);
    push(0, 0, v0);
  }
  const used = net.diodes.map(() => false);
  for (let i = 1; i <= n * N; i++) {
    const t = i * h, e = Vm * Math.sin(w * t), v = multStep(net, p, vc, on, e, h);
    net.caps.forEach(([a, c], k) => (vc[k] = V(v, a) - V(v, c)));
    on.forEach((o, k) => o && (used[k] = true));
    if (rec) push(t, e, v);
  }
  return { vc, rec: r, alive: used.every(Boolean) };
}

// Starting point for the shooting: the no-load voltages scaled down to the textbook loaded output,
// so that the diodes conduct during the first trial cycle (a guess above the steady state gives a map with no
// diode conduction, where Newton has nothing to work with).
function multGuess(p, net) {
  const top = Math.max(0, vm(p) - p.vf), vnl = top * net.mult;
  let vo = vnl;
  for (let k = 0; k < 30; k++) { const th = multTheory(p, vo / (p.R + net.mult * Math.max(p.rs, 0) + 1e-12)); vo = Math.max(0.2 * vnl, vnl - th.drop - th.ripple / 2); }
  const s = vnl > 0 ? vo / vnl : 0;
  if (p.topo === 'fwd') return [top * s, top * s];
  return net.caps.map((_, k) => (k === 0 ? top : 2 * top) * s);
}

/** Periodic steady state of a multiplier by Newton shooting.
 * In the steady state every diode passes the load current on average, so every diode conducts once per cycle.
 * Points where some diode never conducts are pure discharge, where the one cycle map is singular, so the
 * iteration only accepts trial points where every diode conducts (the guess is lowered until it does). */
export function multSteady(p) {
  const net = multNet(p), m = net.caps.length;
  const run = (y) => { const o = multRun(p, net, y, 1); return { F: o.vc.map((z, i) => z - y[i]), alive: o.alive }; };
  const norm = (a) => Math.max(...a.map(Math.abs));
  // Two candidate starting points: the textbook estimate, and the state a few cycles after switch on
  // (below the steady state, with the right charge profile along the ladder). Take the first one where every diode conducts.
  let x = multGuess(p, net), cur = run(x);
  if (!cur.alive) { x = multRun(p, net, net.caps.map(() => 0), 4 * net.N + 4).vc; cur = run(x); }
  let Fx = cur.F, res = norm(Fx);
  const scale = 1 + vm(p) * net.mult;
  // When a Newton step finds no better point, a burst of plain cycles moves the state on and Newton restarts.
  for (let it = 0, bursts = 0; it < 60 && res > 1e-10 * scale; it++) {
    const J = Array.from({ length: m }, () => new Array(m).fill(0));
    for (let j = 0; j < m; j++) {
      const d = -1e-7 * scale, y = x.slice(); y[j] += d;
      const Fy = run(y).F;
      for (let i = 0; i < m; i++) J[i][j] = (Fy[i] - Fx[i]) / d;
    }
    const dx = solveLin(J, Fx.map((v) => -v));
    let lam = 1, ok = false;
    for (let k = 0; k < 40; k++) {
      const y = x.map((xi, i) => xi + lam * dx[i]), t = run(y), ry = norm(t.F);
      if (t.alive && Number.isFinite(ry) && ry < res) { x = y; Fx = t.F; res = ry; ok = true; break; }
      lam /= 2;
    }
    if (!ok) {
      if (++bursts > 8) break;
      x = multRun(p, net, x, 40).vc; cur = run(x); Fx = cur.F; res = norm(Fx);
    }
  }
  const { rec } = multRun(p, net, x, 2, true);
  return { rec, net, residual: res, ...multMeasure(p, rec) };
}

export function multStartup(p) {
  const net = multNet(p), cycles = 6 + 4 * (p.topo === 'fwd' ? 1 : net.N);
  const { rec } = multRun(p, net, net.caps.map(() => 0), cycles, true);
  return { rec, inrush: Math.max(...rec.idMax) };
}

export function multMeasure(p, r) {
  const n = Math.floor((r.t.length - 1) / 2), lo = r.t.length - 1 - n;
  let pdS = 0, s = 0, s2 = 0, mn = Infinity, mx = -Infinity, ids = 0, ids2 = 0, idp = 0, on = 0, piv = 0, is2 = 0, vcm = 0, pmn = Infinity, pmx = -Infinity;
  for (let i = lo + 1; i < r.t.length; i++) {
    const v = r.vo[i]; s += v; s2 += v * v; mn = Math.min(mn, v); mx = Math.max(mx, v);
    const id = r.id[i]; ids += id; ids2 += id * id; idp = Math.max(idp, r.idMax[i]); if (id > 1e-9) on++;
    piv = Math.max(piv, r.vr[i]); pdS += r.pd[i]; is2 += r.is[i] ** 2; vcm = Math.max(vcm, r.vcMax[i]);
    pmn = Math.min(pmn, r.vz[i]); pmx = Math.max(pmx, r.vz[i]);
  }
  const vdc = s / n, vrms = Math.sqrt(s2 / n), ac = Math.sqrt(Math.max(0, vrms * vrms - vdc * vdc));
  return {
    vdc, vrms, ripple: mx - mn, rf: vdc > 0 ? ac / vdc : NaN, eta: 0, vpk: mx, vmin: mn,
    idAvg: ids / n, idRms: Math.sqrt(ids2 / n), idPk: idp, cond: (on / n) * 360, condMs: (on / n) / p.f * 1000, piv,
    isRms: Math.sqrt(is2 / n), vcMax: vcm, probeMin: pmn, probeMax: pmx, gain: vdc / vm(p),
    vout: vdc, iLoad: vdc / p.R, pLoad: (s2 / n) / p.R, pDiode: pdS / n, regulated: false, vz: vdc, vzRipple: 0, iz: 0, izMin: 0, izMax: 0, pz: 0, pser: 0,
  };
}

/** Textbook formulas for an ideal multiplier with equal capacitors (Kuffel, Zaengl and Kuffel, High Voltage Engineering). */
export function multTheory(p, I) {
  const Vm = vm(p), k = I / (p.f * p.C);
  if (p.topo === 'fwd') return { vnl: 2 * Vm, drop: k / 2, ripple: k, vdc: 2 * Vm - k, piv: 2 * Vm, N: 1 };
  const N = Math.max(1, Math.min(4, Math.round(p.stages || 1)));
  const drop = k * ((2 * N ** 3) / 3 + N ** 2 / 2 - N / 6), ripple = (k * N * (N + 1)) / 2;
  return { vnl: 2 * N * Vm, drop, ripple, vdc: 2 * N * Vm - drop - ripple / 2, piv: 2 * Vm, N };
}

export function multAccuracy(p0) {
  const p = { ...p0, ...IDEAL, zen: false }, s = multSteady(p), th = multTheory(p, s.vdc / p.R);
  const row = (name, theory, sim, unit, tol, note) => { const err = theory ? (Math.abs(sim - theory) / Math.abs(theory)) * 100 : 0; return { name, theory, sim, unit, tol, err, pass: err <= tol, note }; };
  // The formulas assume each capacitor loses only a small part of its charge per cycle.
  const ok = (th.drop + th.ripple) / th.vnl < 0.07;
  const rows = [
    row('Diode avg current = I load', s.vdc / p.R, s.idAvg, 'A', 0.5),
    row('V dc (approx.)', th.vdc, s.vdc, 'V', ok ? 2 : 100, ok ? '' : 'large ripple'),
    row('Ripple p-p (approx.)', th.ripple, s.ripple, 'V', ok ? 15 : 100, ok ? '' : 'large ripple'),
    row('PIV, 2Vm', th.piv, s.piv, 'V', ok ? 5 : 100, ok ? '' : 'large ripple'),
  ];
  return { rows, s, th };
}
