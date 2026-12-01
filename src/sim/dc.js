// DC resistor network engine: Ohm's law, voltage divider, series, parallel and mixed circuits.
// Shared by the browser simulator and the Node build tests.
// Solves any network of resistors and ideal voltage sources by modified nodal analysis (MNA) with
// Gaussian elimination and partial pivoting: an exact direct solve, no iteration, stable for any values.

export const DEFAULTS = { mode: 'ohm', topo: 'series', V: 12, R1: 1000, R2: 2200, R3: 3300, RL: 10000, load: false, meter: false, rating: 0.25 };
export const METER_R = 10e6; // input resistance of a typical digital multimeter on DC volts

/** E12 values from 10 Ω to 1 MΩ. */
export const E12 = (() => {
  const base = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82], out = [];
  for (let d = 0; d < 5; d++) for (const b of base) out.push(Number((b * 10 ** d).toPrecision(3)));
  out.push(1e6);
  return out;
})();

const par = (...rs) => 1 / rs.reduce((a, r) => a + 1 / r, 0);

/** Netlist for the chosen circuit. Node 0 is ground. */
export function netlist(p) {
  const els = [{ type: 'V', name: 'V', a: 1, b: 0, V: p.V }];
  const R = (name, a, b, val) => els.push({ type: 'R', name, a, b, R: val });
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
  const els = netlist(p), s = solveNet(els), el = s.el, I = el.V.i;
  const res = { ...s, I, Req: p.V / I, Psrc: p.V * I, names: els.filter((e) => e.type === 'R' && e.name !== 'RM').map((e) => e.name) };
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
  const row = (name, th, sim, unit, tol = 1e-6) => {
    const err = th ? (Math.abs(sim - th) / Math.abs(th)) * 100 : Math.abs(sim) * 100;
    rows.push({ name, theory: th, sim, unit, tol, err, pass: Number.isFinite(sim) && err <= tol });
  };
  const sumP = s.names.reduce((a, k) => a + e[k].p, 0) + (e.RM ? e.RM.p : 0);
  if (p.mode === 'ohm') {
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
  if (p.mode === 'ohm') return [{ unit: 'A', keys: ['I'] }, { unit: 'W', keys: ['P1'] }];
  if (p.mode === 'divider') return [{ unit: 'V', keys: ['vout', 'v1'] }, { unit: 'A', keys: ['I', ...(p.load ? ['iL'] : [])] }];
  return [{ unit: 'V', keys: ['v1', 'v2', 'v3'] }, { unit: 'A', keys: ['I', 'i1', 'i2', 'i3'] }];
}

export const SWEEP_RANGE = { V: [0, 30], R1: [10, 1e6], R2: [10, 1e6], R3: [10, 1e6], RL: [10, 1e6] };

/** Values of every plotted quantity at one parameter set. */
export function point(p) {
  const s = solve(p), e = s.el, q = { I: s.I };
  for (const k of ['R1', 'R2', 'R3']) if (e[k]) { q['v' + k[1]] = e[k].v; q['i' + k[1]] = e[k].i; q['P' + k[1]] = e[k].p; }
  if (p.mode === 'divider') { q.vout = s.vout; if (e.RL) q.iL = e.RL.i; }
  return q;
}

/** Sweep one parameter over its fixed range (linear for V, logarithmic for resistors). */
export function sweep(p, key, n = 241) {
  const [lo, hi] = SWEEP_RANGE[key], xs = [], data = {};
  for (let k = 0; k < n; k++) {
    const x = key === 'V' ? lo + ((hi - lo) * k) / (n - 1) : lo * (hi / lo) ** (k / (n - 1));
    xs.push(x);
    const q = point({ ...p, [key]: x });
    for (const kk in q) (data[kk] ||= []).push(q[kk]);
  }
  return { xs, data, log: key !== 'V' };
}
