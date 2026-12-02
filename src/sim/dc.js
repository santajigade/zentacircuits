// DC resistor network engine: Ohm's law, voltage divider, series, parallel and mixed circuits,
// a two source network (Kirchhoff's laws and superposition) and a Thevenin / Norton load network.
// Shared by the browser simulator and the Node build tests.
// Solves any network of resistors and ideal voltage sources by modified nodal analysis (MNA) with
// Gaussian elimination and partial pivoting: an exact direct solve, no iteration, stable for any values.

export const DEFAULTS = { mode: 'ohm', topo: 'series', V: 12, V2: 6, R1: 1000, R2: 2200, R3: 3300, RL: 10000, load: false, meter: false, rating: 0.25, view: 'both', eq: 'orig' };
export const METER_R = 10e6; // input resistance of a typical digital multimeter on DC volts

/** E12 values from 10 Ω to 1 MΩ. */
export const E12 = (() => {
  const base = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82], out = [];
  for (let d = 0; d < 5; d++) for (const b of base) out.push(Number((b * 10 ** d).toPrecision(3)));
  out.push(1e6);
  return out;
})();

const par = (...rs) => 1 / rs.reduce((a, r) => a + 1 / r, 0);

/** Netlist for the chosen circuit. Node 0 is ground.
 *  network: V1 (node 1) through R1 to node A (2), V2 (node 3) through R2 to node A, R3 from A to ground.
 *    R2 runs from node 3 to node A, so every branch current is positive when it flows into node A (I1, I2)
 *    or down through R3 (I3). view 'v1' or 'v2' keeps one source and replaces the other by a short (0 V).
 *  thevenin: V1 through R1 to node 2, R2 from node 2 to ground, R3 from node 2 to terminal A (3), load RL from A to ground. */
export function netlist(p) {
  const v1 = p.mode === 'network' && p.view === 'v2' ? 0 : p.V;
  const els = [{ type: 'V', name: 'V', a: 1, b: 0, V: v1 }];
  const R = (name, a, b, val) => els.push({ type: 'R', name, a, b, R: val });
  if (p.mode === 'network') {
    els.push({ type: 'V', name: 'V2', a: 3, b: 0, V: p.view === 'v1' ? 0 : p.V2 });
    R('R1', 1, 2, p.R1); R('R2', 3, 2, p.R2); R('R3', 2, 0, p.R3);
    return els;
  }
  if (p.mode === 'thevenin') { R('R1', 1, 2, p.R1); R('R2', 2, 0, p.R2); R('R3', 2, 3, p.R3); R('RL', 3, 0, p.RL); return els; }
  if (p.mode === 'ohm') R('R1', 1, 0, p.R1);
  else if (p.mode === 'divider') {
    R('R1', 1, 2, p.R1); R('R2', 2, 0, p.R2);
    if (p.load) R('RL', 2, 0, p.RL);
    if (p.meter) R('RM', 2, 0, METER_R);
  } else if (p.topo === 'series') { R('R1', 1, 2, p.R1); R('R2', 2, 3, p.R2); R('R3', 3, 0, p.R3); }
  else if (p.topo === 'parallel') { R('R1', 1, 0, p.R1); R('R2', 1, 0, p.R2); R('R3', 1, 0, p.R3); }
  else { R('R1', 1, 2, p.R1); R('R2', 2, 0, p.R2); R('R3', 2, 0, p.R3); }
  return els;
}

/** Modified nodal analysis. Returns node voltages and, for every element, its voltage, current and power. */
export function solveNet(els) {
  const nN = Math.max(...els.flatMap((e) => [e.a, e.b])), vs = els.filter((e) => e.type === 'V'), n = nN + vs.length;
  const A = Array.from({ length: n }, () => new Array(n).fill(0)), z = new Array(n).fill(0);
  const idx = (node) => node - 1;
  for (const e of els) if (e.type === 'R') {
    const g = 1 / e.R, a = idx(e.a), b = idx(e.b);
    if (e.a) A[a][a] += g; if (e.b) A[b][b] += g;
    if (e.a && e.b) { A[a][b] -= g; A[b][a] -= g; }
  }
  vs.forEach((e, k) => {
    const r = nN + k;
    if (e.a) { A[idx(e.a)][r] += 1; A[r][idx(e.a)] += 1; }
    if (e.b) { A[idx(e.b)][r] -= 1; A[r][idx(e.b)] -= 1; }
    z[r] = e.V;
  });
  // Row scaling, then Gaussian elimination with partial pivoting.
  for (let i = 0; i < n; i++) { const s = Math.max(...A[i].map(Math.abs)) || 1; A[i] = A[i].map((x) => x / s); z[i] /= s; }
  for (let c = 0; c < n; c++) {
    let pr = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[pr][c])) pr = r;
    [A[c], A[pr]] = [A[pr], A[c]]; [z[c], z[pr]] = [z[pr], z[c]];
    for (let r = c + 1; r < n; r++) { const f = A[r][c] / A[c][c]; if (!f) continue; for (let k = c; k < n; k++) A[r][k] -= f * A[c][k]; z[r] -= f * z[c]; }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = z[r]; for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k]; x[r] = s / A[r][r]; }
  const v = [0, ...x.slice(0, nN)], out = {};
  for (const e of els) {
    const vd = v[e.a] - v[e.b];
    // Source current is reported as the current it delivers (out of its + terminal).
    const i = e.type === 'R' ? vd / e.R : -x[nN + vs.indexOf(e)];
    out[e.name] = { v: vd, i, p: e.type === 'R' ? vd * i : -vd * i, R: e.R };
  }
  return { v, el: out };
}

/** Solve the chosen circuit and add the quantities the lab shows. */
export function solve(p) {
  const els = netlist(p), s = solveNet(els), el = s.el, I = el.V.i, srcs = els.filter((e) => e.type === 'V');
  // Psrc is the total power the sources deliver (a source that absorbs power counts as negative).
  const res = { ...s, I, Req: p.mode === 'network' ? undefined : p.V / I, Psrc: srcs.reduce((a, e) => a + e.V * el[e.name].i, 0), srcs: srcs.map((e) => e.name), names: els.filter((e) => e.type === 'R' && e.name !== 'RM').map((e) => e.name) };
  if (p.mode === 'network') {
    // Superposition: solve again with one source at a time, the other replaced by a short.
    res.vA = s.v[2];
    res.only1 = solveNet(netlist({ ...p, view: 'v1' }));
    res.only2 = solveNet(netlist({ ...p, view: 'v2' }));
  }
  if (p.mode === 'thevenin') {
    const base = els.filter((e) => e.name !== 'RL');
    res.vL = s.v[3];
    res.voc = solveNet(base).v[3];
    res.isc = -solveNet([...base, { type: 'V', name: 'S', a: 3, b: 0, V: 0 }]).el.S.i;
    // Thevenin resistance by the textbook method: kill the source (short V1), drive the terminals with 1 V, measure the current.
    const killed = base.map((e) => (e.name === 'V' ? { ...e, V: 0 } : e));
    res.rth = 1 / solveNet([...killed, { type: 'V', name: 'T', a: 3, b: 0, V: 1 }]).el.T.i;
    // The equivalent circuit (Vth in series with Rth) driving the same load, solved on its own.
    res.vLeq = solveNet([{ type: 'V', name: 'E', a: 1, b: 0, V: res.voc }, { type: 'R', name: 'RTH', a: 1, b: 2, R: res.voc / res.isc }, { type: 'R', name: 'RL', a: 2, b: 0, R: p.RL }]).v[2];
  }
  if (p.mode === 'divider') {
    res.vout = s.v[2];
    // Thevenin resistance seen from the output: open circuit voltage over short circuit current, both by MNA.
    const base = netlist({ ...p, load: false, meter: false });
    const voc = solveNet(base).v[2], isc = solveNet([...base, { type: 'V', name: 'S', a: 2, b: 0, V: 0 }]).el.S.i;
    res.voc = voc; res.isc = -isc; res.rth = voc / -isc;
  }
  return res;
}

/** Textbook formulas for the same circuit, written out separately from the solver. */
export function theory(p) {
  const t = {};
  if (p.mode === 'network') {
    const V1 = p.view === 'v2' ? 0 : p.V, V2 = p.view === 'v1' ? 0 : p.V2, G = 1 / p.R1 + 1 / p.R2 + 1 / p.R3;
    // Nodal analysis at A, and the two single source answers from the divider formula.
    t.VA = (V1 / p.R1 + V2 / p.R2) / G;
    t.VA1 = (p.V * par(p.R2, p.R3)) / (p.R1 + par(p.R2, p.R3));
    t.VA2 = (p.V2 * par(p.R1, p.R3)) / (p.R2 + par(p.R1, p.R3));
    t.I1 = (V1 - t.VA) / p.R1; t.I2 = (V2 - t.VA) / p.R2; t.I3 = t.VA / p.R3; t.V1 = V1; t.V2 = V2;
    t.Psrc = V1 * t.I1 + V2 * t.I2;
    return t;
  }
  if (p.mode === 'thevenin') {
    t.vth = (p.V * p.R2) / (p.R1 + p.R2); t.rth = p.R3 + par(p.R1, p.R2); t.iN = t.vth / t.rth;
    t.iL = t.vth / (t.rth + p.RL); t.vL = t.iL * p.RL; t.PL = t.iL * t.iL * p.RL; t.Pmax = (t.vth * t.vth) / (4 * t.rth);
    return t;
  }
  if (p.mode === 'ohm') { t.I = p.V / p.R1; t.P = (p.V * p.V) / p.R1; t.Req = p.R1; return t; }
  if (p.mode === 'divider') {
    const bot = par(p.R2, ...(p.load ? [p.RL] : []), ...(p.meter ? [METER_R] : []));
    t.vout = (p.V * bot) / (p.R1 + bot); t.vout0 = (p.V * p.R2) / (p.R1 + p.R2); t.I = p.V / (p.R1 + bot); t.rth = par(p.R1, p.R2); t.Req = p.R1 + bot;
    return t;
  }
  if (p.topo === 'series') { t.Req = p.R1 + p.R2 + p.R3; t.I = p.V / t.Req; t.v = [p.R1, p.R2, p.R3].map((r) => (p.V * r) / t.Req); return t; }
  if (p.topo === 'parallel') { t.Req = par(p.R1, p.R2, p.R3); t.I = p.V / t.Req; t.i = [p.R1, p.R2, p.R3].map((r) => (t.I * t.Req) / r); return t; }
  const r23 = (p.R2 * p.R3) / (p.R2 + p.R3);
  t.Req = p.R1 + r23; t.I = p.V / t.Req; t.v23 = t.I * r23; t.i2 = (t.I * p.R3) / (p.R2 + p.R3); t.i3 = (t.I * p.R2) / (p.R2 + p.R3);
  return t;
}

/** Theory vs simulated rows for the accuracy table and the Node tests. */
export function accuracy(p) {
  const s = solve(p), t = theory(p), e = s.el, rows = [];
  // ref: a magnitude typical of the circuit. When the theory value is near zero (two sources cancelling),
  // the error is taken against ref / 1000 instead, so rounding at the 1e-16 level does not count as a failure.
  const row = (name, th, sim, unit, tol = 1e-6, ref = 0) => {
    const den = Math.max(Math.abs(th), ref * 1e-3);
    const err = den ? (Math.abs(sim - th) / den) * 100 : Math.abs(sim) * 100;
    rows.push({ name, theory: th, sim, unit, tol, err, pass: Number.isFinite(sim) && err <= tol });
  };
  const sumP = s.names.reduce((a, k) => a + e[k].p, 0) + (e.RM ? e.RM.p : 0);
  if (p.mode === 'network') {
    const vs = Math.abs(t.V1) + Math.abs(t.V2), rmin = Math.min(p.R1, p.R2, p.R3), is = vs / rmin, ps = (vs * vs) / rmin;
    row('Node voltage VA (nodal analysis)', t.VA, s.vA, 'V', 1e-6, vs);
    if (p.view === 'v1') row('VA′ = V1 × (R2 ‖ R3) / (R1 + R2 ‖ R3)', t.VA1, s.vA, 'V', 1e-6, vs);
    else if (p.view === 'v2') row('VA″ = V2 × (R1 ‖ R3) / (R2 + R1 ‖ R3)', t.VA2, s.vA, 'V', 1e-6, vs);
    else row('Superposition VA′ + VA″', t.VA1 + t.VA2, s.vA, 'V', 1e-6, vs);
    row('I1 = (V1 − VA) / R1', t.I1, e.R1.i, 'A', 1e-6, is);
    row('KCL at A: I1 + I2 = I3', t.I3, e.R1.i + e.R2.i, 'A', 1e-6, is);
    row('KVL loop 1: VR1 + VR3 = V1', t.V1, e.R1.v + e.R3.v, 'V', 1e-6, vs);
    row('KVL loop 2: VR2 + VR3 = V2', t.V2, e.R2.v + e.R3.v, 'V', 1e-6, vs);
    row('Power balance: sources = resistors', t.Psrc, e.R1.p + e.R2.p + e.R3.p, 'W', 1e-6, ps);
  } else if (p.mode === 'thevenin') {
    row('Vth = V1 × R2 / (R1 + R2)', t.vth, s.voc, 'V');
    row('Rth = R3 + R1 ‖ R2 (V1 shorted)', t.rth, s.rth, 'Ω');
    row('Norton IN = Vth / Rth', t.iN, s.isc, 'A');
    row('IL = Vth / (Rth + RL)', t.iL, e.RL.i, 'A');
    row('Norton IL = IN × Rth / (Rth + RL)', t.iN * t.rth / (t.rth + p.RL), e.RL.i, 'A');
    row('VL of the full circuit', t.vL, s.vL, 'V');
    row('VL from the Vth + Rth equivalent', t.vL, s.vLeq, 'V');
    row('Load power PL = IL² × RL', t.PL, e.RL.p, 'W');
  } else if (p.mode === 'ohm') {
    row('Current I = V / R', t.I, e.R1.i, 'A');
    row('Power P = V² / R', t.P, e.R1.p, 'W');
    row('Power P = I² × R', t.I * t.I * p.R1, e.R1.i * e.R1.i * p.R1, 'W');
    row('Resistance R = V / I', p.R1, e.R1.v / e.R1.i, 'Ω');
  } else if (p.mode === 'divider') {
    const loaded = p.load || p.meter;
    row(loaded ? 'Vout with load, V × Rbot / (R1 + Rbot)' : 'Vout = V × R2 / (R1 + R2)', t.vout, s.vout, 'V');
    row('Divider current V / (R1 + Rbot)', t.I, s.I, 'A');
    row('Thevenin resistance R1 ‖ R2', t.rth, s.rth, 'Ω');
    row('Open circuit Vout', t.vout0, s.voc, 'V');
    if (p.load) row('Load current Vout / RL', t.vout / p.RL, e.RL.i, 'A');
    row('Power balance ΣP = V × I', p.V * t.I, sumP, 'W');
  } else if (p.topo === 'series') {
    row('Req = R1 + R2 + R3', t.Req, s.Req, 'Ω');
    row('Current I = V / Req', t.I, s.I, 'A');
    row('V across R2 = V × R2 / Req', t.v[1], e.R2.v, 'V');
    row('KVL: V1 + V2 + V3 = V', p.V, e.R1.v + e.R2.v + e.R3.v, 'V');
    row('Same current in R1 and R3', t.I, e.R3.i, 'A');
  } else if (p.topo === 'parallel') {
    row('Req = 1 / (1/R1 + 1/R2 + 1/R3)', t.Req, s.Req, 'Ω');
    row('Total current I = V / Req', t.I, s.I, 'A');
    row('I1 = V / R1', t.i[0], e.R1.i, 'A');
    row('I2 = I × Req / R2 (current divider)', t.i[1], e.R2.i, 'A');
    row('KCL: I1 + I2 + I3 = I', s.I, e.R1.i + e.R2.i + e.R3.i, 'A');
  } else {
    row('Req = R1 + R2 ‖ R3', t.Req, s.Req, 'Ω');
    row('Total current I = V / Req', t.I, s.I, 'A');
    row('V across R2 ‖ R3', t.v23, e.R2.v, 'V');
    row('I2 = I × R3 / (R2 + R3)', t.i2, e.R2.i, 'A');
    row('KCL: I2 + I3 = I', t.I, e.R2.i + e.R3.i, 'A');
    row('Power balance ΣP = V × I', p.V * t.I, sumP, 'W');
  }
  return { rows, s, t };
}

/** Quantities plotted against a swept parameter, grouped in bands of one unit. */
export function bandsFor(p) {
  if (p.mode === 'network') return [{ unit: 'V', keys: ['vA'], signed: true }, { unit: 'A', keys: ['i1', 'i2', 'i3'], signed: true }];
  if (p.mode === 'thevenin') return [{ unit: 'V', keys: ['vL'] }, { unit: 'A', keys: ['iL'] }, { unit: 'W', keys: ['PL'] }];
  if (p.mode === 'ohm') return [{ unit: 'A', keys: ['I'] }, { unit: 'W', keys: ['P1'] }];
  if (p.mode === 'divider') return [{ unit: 'V', keys: ['vout', 'v1'] }, { unit: 'A', keys: ['I', ...(p.load ? ['iL'] : [])] }];
  return [{ unit: 'V', keys: ['v1', 'v2', 'v3'] }, { unit: 'A', keys: ['I', 'i1', 'i2', 'i3'] }];
}

export const SWEEP_RANGE = { V: [0, 30], V2: [-30, 30], R1: [10, 1e6], R2: [10, 1e6], R3: [10, 1e6], RL: [10, 1e6] };

/** Values of every plotted quantity at one parameter set. */
export function point(p) {
  const s = solve(p), e = s.el, q = { I: s.I };
  for (const k of ['R1', 'R2', 'R3']) if (e[k]) { q['v' + k[1]] = e[k].v; q['i' + k[1]] = e[k].i; q['P' + k[1]] = e[k].p; }
  if (p.mode === 'divider') { q.vout = s.vout; if (e.RL) q.iL = e.RL.i; }
  if (p.mode === 'network') q.vA = s.vA;
  if (p.mode === 'thevenin') { q.vL = s.vL; q.iL = e.RL.i; q.PL = e.RL.p; }
  return q;
}

/** Sweep one parameter over its fixed range (linear for V and V2, logarithmic for resistors). */
export function sweep(p, key, n = 241) {
  const [lo, hi] = SWEEP_RANGE[key], xs = [], data = {}, lin = key === 'V' || key === 'V2';
  for (let k = 0; k < n; k++) {
    const x = lin ? lo + ((hi - lo) * k) / (n - 1) : lo * (hi / lo) ** (k / (n - 1));
    xs.push(x);
    const q = point({ ...p, [key]: x });
    for (const kk in q) (data[kk] ||= []).push(q[kk]);
  }
  return { xs, data, log: !lin };
}
