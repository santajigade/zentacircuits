// Logic gate engine: gate functions, truth tables, NAND only networks and a transport delay timing simulator.
// Shared by the browser simulator and the Node build tests.

export const GATES = {
  BUF: { n: [1], f: (x) => x[0], expr: (v) => v[0], sym: 'buf' },
  NOT: { n: [1], f: (x) => 1 - x[0], expr: (v) => `${v[0]}′`, sym: 'buf', bubble: true },
  AND: { n: [2, 3, 4], f: (x) => +x.every(Boolean), expr: (v) => v.join('·'), sym: 'and' },
  NAND: { n: [2, 3, 4], f: (x) => 1 - +x.every(Boolean), expr: (v) => `(${v.join('·')})′`, sym: 'and', bubble: true },
  OR: { n: [2, 3, 4], f: (x) => +x.some(Boolean), expr: (v) => v.join(' + '), sym: 'or' },
  NOR: { n: [2, 3, 4], f: (x) => 1 - +x.some(Boolean), expr: (v) => `(${v.join(' + ')})′`, sym: 'or', bubble: true },
  XOR: { n: [2, 3, 4], f: (x) => x.reduce((a, b) => a ^ b, 0), expr: (v) => v.join(' ⊕ '), sym: 'xor' },
  XNOR: { n: [2, 3, 4], f: (x) => 1 - x.reduce((a, b) => a ^ b, 0), expr: (v) => `(${v.join(' ⊕ ')})′`, sym: 'xor', bubble: true },
};
export const NAMES = ['A', 'B', 'C', 'D'];

// Typical datasheet values (worst case levels, typical delay per gate).
export const FAMILIES = {
  '74HC': { vcc: 5, vih: 3.5, vil: 1.5, voh: 4.4, vol: 0.33, tpd: 8e-9, note: 'CMOS, 2 to 6 V' },
  '74HCT': { vcc: 5, vih: 2.0, vil: 0.8, voh: 4.4, vol: 0.33, tpd: 10e-9, note: 'CMOS with TTL input levels' },
  '74LS': { vcc: 5, vih: 2.0, vil: 0.8, voh: 2.7, vol: 0.5, tpd: 10e-9, note: 'Low power Schottky TTL' },
  '74LVC': { vcc: 3.3, vih: 2.0, vil: 0.8, voh: 2.4, vol: 0.4, tpd: 3e-9, note: 'Low voltage CMOS at 3.3 V' },
  CD4000B: { vcc: 5, vih: 3.5, vil: 1.5, voh: 4.95, vol: 0.05, tpd: 125e-9, note: 'CMOS 4000 series, 3 to 18 V' },
};
export const margins = (f) => ({ nmh: f.voh - f.vih, nml: f.vil - f.vol });

export const evalGate = (type, bits) => GATES[type].f(bits);
export function truthTable(type, n) {
  const rows = [];
  for (let k = 0; k < 1 << n; k++) { const x = Array.from({ length: n }, (_, i) => (k >> (n - 1 - i)) & 1); rows.push({ x, y: evalGate(type, x) }); }
  return rows;
}

// NAND only networks. Each gate: [id, inputA, inputB, column, row]. The last gate is the output.
export const NAND_NETS = {
  NOT: { n: 1, gates: [['g1', 'A', 'A', 0, 0]] },
  AND: { n: 2, gates: [['g1', 'A', 'B', 0, 0], ['g2', 'g1', 'g1', 1, 0]] },
  OR: { n: 2, gates: [['g1', 'A', 'A', 0, -1], ['g2', 'B', 'B', 0, 1], ['g3', 'g1', 'g2', 1, 0]] },
  NOR: { n: 2, gates: [['g1', 'A', 'A', 0, -1], ['g2', 'B', 'B', 0, 1], ['g3', 'g1', 'g2', 1, 0], ['g4', 'g3', 'g3', 2, 0]] },
  XOR: { n: 2, gates: [['g1', 'A', 'B', 0, 0], ['g2', 'A', 'g1', 1, -1], ['g3', 'g1', 'B', 1, 1], ['g4', 'g2', 'g3', 2, 0]] },
  XNOR: { n: 2, gates: [['g1', 'A', 'B', 0, 0], ['g2', 'A', 'g1', 1, -1], ['g3', 'g1', 'B', 1, 1], ['g4', 'g2', 'g3', 2, 0], ['g5', 'g4', 'g4', 3, 0]] },
};
export const MIN_NANDS = { NOT: 1, AND: 2, OR: 3, NOR: 4, XOR: 4, XNOR: 5 };

/** Static evaluation of a network: returns every node value. */
export function evalNet(net, x) {
  const v = {}; NAMES.slice(0, net.n).forEach((k, i) => (v[k] = x[i]));
  for (const [id, a, b] of net.gates) v[id] = 1 - (v[a] & v[b]);
  return v;
}
export function depth(net) {
  const d = { A: 0, B: 0, C: 0, D: 0 };
  for (const [id, a, b] of net.gates) d[id] = 1 + Math.max(d[a], d[b]);
  return d[net.gates[net.gates.length - 1][0]];
}

/**
 * Transport delay timing simulation. Inputs count in binary (A is the most significant bit and toggles slowest).
 * Each state lasts `hold` seconds; inputs after A can be skewed (delayed) by `skew` seconds to model real edges.
 * mode 'gate' simulates one gate of `type` with n inputs; mode 'nand' simulates the network for `type`.
 */
export function timing({ mode = 'gate', type = 'NAND', n = 2, tpd = 10e-9, hold, skew = 0, cycles = 2 }) {
  const net = mode === 'nand' ? NAND_NETS[type] : { n, gates: [['y', ...Array.from({ length: n }, (_, i) => NAMES[i])]] };
  if (mode === 'nand') n = net.n;
  const dep = mode === 'nand' ? depth(net) : 1;
  hold = hold ?? Math.max(4, dep * 2 + 2) * tpd;
  const K = 20, h = tpd / K, states = (1 << n) * cycles, steps = Math.round((states * hold) / h);
  const sig = {}, ins = NAMES.slice(0, n);
  const inAt = (i, t) => { const tt = t - (i > 0 ? skew : 0); if (tt < 0) return 0; const s = Math.floor(tt / hold) % (1 << n); return (s >> (n - 1 - i)) & 1; };
  ins.forEach((k) => (sig[k] = new Uint8Array(steps + 1)));
  net.gates.forEach((g) => (sig[g[0]] = new Uint8Array(steps + 1)));
  // Settle the circuit for the all zero input before t = 0.
  const v0 = mode === 'nand' ? evalNet(net, Array(n).fill(0)) : { y: evalGate(type, Array(n).fill(0)) };
  for (let s = 0; s <= steps; s++) {
    const t = s * h;
    ins.forEach((k, i) => (sig[k][s] = inAt(i, t)));
    for (const g of net.gates) {
      const id = g[0];
      if (s < K) { sig[id][s] = v0[id]; continue; }
      const xs = g.slice(1, mode === 'nand' ? 3 : 1 + n).map((src) => sig[src][s - K]);
      sig[id][s] = mode === 'nand' ? 1 - (xs[0] & xs[1]) : evalGate(type, xs);
    }
  }
  const out = net.gates[net.gates.length - 1][0];
  // Measurements: after every input change, how long until the output reaches its final value, and any glitches.
  let maxDelay = 0, glitches = 0, minDelay = Infinity;
  const target = (s) => { const x = ins.map((k) => sig[k][s]); return mode === 'nand' ? evalNet(net, x)[out] : evalGate(type, x); };
  for (let s = 1; s <= steps; s++) {
    if (!ins.some((k) => sig[k][s] !== sig[k][s - 1])) continue;
    let e = s + 1; while (e <= steps && !ins.some((k) => sig[k][e] !== sig[k][e - 1])) e++;
    const fin = target(s);
    let last = -1, changes = 0;
    for (let j = s; j < e; j++) { if (sig[out][j] !== sig[out][j - 1]) { changes++; last = j; } }
    if (sig[out][e - 1] !== fin) continue; // did not settle inside the window
    if (last >= 0 && sig[out][s - 1] !== fin) { const d = (last - s) * h; maxDelay = Math.max(maxDelay, d); minDelay = Math.min(minDelay, d); }
    // Extra transitions beyond the one needed form glitch pulses (two transitions each).
    glitches += (changes - (sig[out][s - 1] !== fin ? 1 : 0)) / 2;
  }
  return { t: Float64Array.from({ length: steps + 1 }, (_, s) => s * h), sig, ins, out, nodes: net.gates.map((g) => g[0]), depth: dep, hold, maxDelay, minDelay: isFinite(minDelay) ? minDelay : 0, glitches };
}

/** Theory vs simulation checks. */
export function accuracy({ mode = 'gate', type = 'NAND', n = 2, tpd = 10e-9, skew = 0 }) {
  const rows = [];
  const row = (name, th, sim, unit, tol) => { const err = th ? (Math.abs(sim - th) / Math.abs(th)) * 100 : Math.abs(sim - th) * 100; return { name, theory: th, sim, unit, tol, err, pass: err <= tol }; };
  if (mode === 'gate') {
    const tt = truthTable(type, n), r = timing({ mode, type, n, tpd, skew: 0 });
    const h = r.t[1] - r.t[0];
    const ok = tt.filter(({ y }, k) => r.sig[r.out][Math.round(((k + 0.9) * r.hold) / h)] === y).length;
    rows.push(row('Truth table rows correct', tt.length, ok, '', 0));
    rows.push(row('Propagation delay', tpd, r.maxDelay, 's', 0.01));
  } else {
    const net = NAND_NETS[type];
    const tt = truthTable(type, net.n);
    const ok = tt.filter(({ x, y }) => evalNet(net, x)[net.gates[net.gates.length - 1][0]] === y).length;
    rows.push(row(`Matches ${type} truth table`, tt.length, ok, '', 0));
    rows.push(row('NAND gates used', MIN_NANDS[type], net.gates.length, '', 0));
    const r = timing({ mode, type, tpd, skew: 0 });
    rows.push(row('Worst case delay (depth × tpd)', depth(net) * tpd, r.maxDelay, 's', 0.01));
  }
  return { rows };
}

/**
 * CMOS inverter DC transfer curve with the long channel square law model.
 * kn, kp: transconductance parameters (A/V²), vtn > 0, vtp < 0, lambda: channel length modulation (1/V).
 * Returns the curve, the switching threshold VM (Vout = Vin) and the unity gain points VIL and VIH.
 */
export function cmosInverter({ vdd = 5, vtn = 0.7, vtp = -0.7, kn = 1e-4, kp = 1e-4, lambda = 0, points = 501 } = {}) {
  const idn = (vgs, vds) => { const ov = vgs - vtn; if (ov <= 0) return 0; return (vds < ov ? kn * (ov * vds - vds * vds / 2) : (kn / 2) * ov * ov) * (1 + lambda * vds); };
  const idp = (vsg, vsd) => { const ov = vsg + vtp; if (ov <= 0) return 0; return (vsd < ov ? kp * (ov * vsd - vsd * vsd / 2) : (kp / 2) * ov * ov) * (1 + lambda * vsd); };
  const vout = (vin) => {
    let lo = 0, hi = vdd;
    for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (idn(vin, m) - idp(vdd - vin, vdd - m) > 0) hi = m; else lo = m; }
    return (lo + hi) / 2;
  };
  const vin = Float64Array.from({ length: points }, (_, i) => (i / (points - 1)) * vdd), out = vin.map(vout);
  let lo = 0, hi = vdd;
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (vout(m) > m) lo = m; else hi = m; }
  const vm = (lo + hi) / 2;
  // Unity gain points: slope dVout/dVin = −1 on each side of VM.
  const slope = (x) => (vout(x + 1e-5) - vout(x - 1e-5)) / 2e-5;
  const unity = (a, b, rising) => { for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if ((slope(m) > -1) === rising) a = m; else b = m; } return (a + b) / 2; };
  const vil = unity(Math.max(vtn, 0) + 1e-6, vm, true), vih = unity(vm, vdd + vtp - 1e-6, false);
  const r = Math.sqrt(kn / kp), vmTheory = (vdd + vtp + vtn * r) / (1 + r);
  return { vin, vout: out, vm, vmTheory, vil, vih, nml: vil, nmh: vdd - vih };
}

/**
 * Adder networks built from two input gates of mixed types. Each gate: [id, type, inputA, inputB, column, row].
 * outs names the node that drives each output. Inputs: A, B and (full adder) Cin.
 */
export const ADDER_NETS = {
  HA: { name: 'Half adder', n: 2, ins: ['A', 'B'], outs: { S: 'S', C: 'C' },
    gates: [['S', 'XOR', 'A', 'B', 0, -1], ['C', 'AND', 'A', 'B', 0, 1]] },
  HAN: { name: 'Half adder from NAND', n: 2, ins: ['A', 'B'], outs: { S: 'S', C: 'C' },
    gates: [['n1', 'NAND', 'A', 'B', 0, 0], ['n2', 'NAND', 'A', 'n1', 1, -1], ['n3', 'NAND', 'n1', 'B', 1, 1], ['S', 'NAND', 'n2', 'n3', 2, -1], ['C', 'NAND', 'n1', 'n1', 2, 1]] },
  FA: { name: 'Full adder', n: 3, ins: ['A', 'B', 'Cin'], outs: { S: 'S', C: 'Cout' },
    gates: [['x1', 'XOR', 'A', 'B', 0, -1], ['a1', 'AND', 'A', 'B', 0, 1.6], ['S', 'XOR', 'x1', 'Cin', 1, -0.6], ['a2', 'AND', 'x1', 'Cin', 1, 0.8], ['Cout', 'OR', 'a2', 'a1', 2, 1.2]] },
};
const g2 = (type, a, b) => GATES[type].f([a, b]);
/** Arithmetic reference: sum and carry of the input bits, written without any gate. */
export const addRef = (x) => { const t = x.reduce((a, b) => a + b, 0); return { S: t & 1, C: t >> 1 }; };
export function evalAdder(net, x) {
  const v = {}; net.ins.forEach((k, i) => (v[k] = x[i]));
  for (const [id, type, a, b] of net.gates) v[id] = g2(type, v[a], v[b]);
  return v;
}
export function adderDepth(net) {
  const d = Object.fromEntries(net.ins.map((k) => [k, 0]));
  for (const [id, , a, b] of net.gates) d[id] = 1 + Math.max(d[a], d[b]);
  return { S: d[net.outs.S], C: d[net.outs.C] };
}
// Input walk: every combination once, one input changing per step, so each delay belongs to one input edge.
// The 3 input walk includes 001 to 101 (A rises with B = 0 and Cin = 1), which exercises the longest carry path.
export const WALK = { 2: [0, 1, 3, 2], 3: [0, 1, 5, 4, 6, 7, 3, 2] };

/** Transport delay timing for an adder network; returns the traces and the worst delay seen on each output. */
export function adderTiming({ type = 'HA', tpd = 10e-9, hold, skew = 0, cycles = 2 }) {
  const net = ADDER_NETS[type], n = net.n, walk = WALK[n], dep = adderDepth(net);
  hold = hold ?? (Math.max(dep.S, dep.C) * 2 + 2) * tpd;
  const K = 20, h = tpd / K, states = walk.length * cycles, steps = Math.round((states * hold) / h);
  const sig = {};
  const inAt = (i, t) => { const tt = t - (i > 0 ? skew : 0); if (tt < 0) return 0; const s = walk[Math.floor(tt / hold) % walk.length]; return (s >> (n - 1 - i)) & 1; };
  net.ins.forEach((k) => (sig[k] = new Uint8Array(steps + 1)));
  net.gates.forEach((g) => (sig[g[0]] = new Uint8Array(steps + 1)));
  const v0 = evalAdder(net, Array(n).fill(0));
  for (let s = 0; s <= steps; s++) {
    const t = s * h;
    net.ins.forEach((k, i) => (sig[k][s] = inAt(i, t)));
    for (const [id, type2, a, b] of net.gates) sig[id][s] = s < K ? v0[id] : g2(type2, sig[a][s - K], sig[b][s - K]);
  }
  const res = {};
  for (const o of ['S', 'C']) {
    const out = net.outs[o];
    let maxDelay = 0, glitches = 0;
    for (let s = 1; s <= steps; s++) {
      if (!net.ins.some((k) => sig[k][s] !== sig[k][s - 1])) continue;
      let e = s + 1; while (e <= steps && !net.ins.some((k) => sig[k][e] !== sig[k][e - 1])) e++;
      const fin = evalAdder(net, net.ins.map((k) => sig[k][s]))[out];
      let last = -1, changes = 0;
      for (let j = s; j < e; j++) if (sig[out][j] !== sig[out][j - 1]) { changes++; last = j; }
      if (sig[out][e - 1] !== fin) continue;
      if (last >= 0 && sig[out][s - 1] !== fin) maxDelay = Math.max(maxDelay, (last - s) * h);
      glitches += (changes - (sig[out][s - 1] !== fin ? 1 : 0)) / 2;
    }
    res[o] = { maxDelay, glitches };
  }
  return { t: Float64Array.from({ length: steps + 1 }, (_, s) => s * h), sig, ins: net.ins, nodes: net.gates.map((g) => g[0]), outs: net.outs, depth: dep, hold, S: res.S, C: res.C, glitches: res.S.glitches + res.C.glitches };
}

export const ADDER_GATES = { HA: 2, HAN: 5, FA: 5 };
/** Theory vs simulation for the adder networks: truth table against plain arithmetic, gate count and path delays. */
export function adderAccuracy({ type = 'HA', tpd = 10e-9 }) {
  const net = ADDER_NETS[type], n = net.n, rows = [];
  const row = (name, th, sim, unit, tol) => { const err = th ? (Math.abs(sim - th) / Math.abs(th)) * 100 : Math.abs(sim - th) * 100; return { name, theory: th, sim, unit, tol, err, pass: err <= tol }; };
  let okS = 0, okC = 0;
  for (let k = 0; k < 1 << n; k++) { const x = Array.from({ length: n }, (_, i) => (k >> (n - 1 - i)) & 1), v = evalAdder(net, x), r = addRef(x); okS += +(v[net.outs.S] === r.S); okC += +(v[net.outs.C] === r.C); }
  rows.push(row('Sum rows correct', 1 << n, okS, '', 0));
  rows.push(row('Carry rows correct', 1 << n, okC, '', 0));
  rows.push(row('Gates used', ADDER_GATES[type], net.gates.length, '', 0));
  const r = adderTiming({ type, tpd }), d = adderDepth(net);
  rows.push(row(`Sum delay (${d.S} × tpd)`, d.S * tpd, r.S.maxDelay, 's', 0.01));
  rows.push(row(`Carry delay (${d.C} × tpd)`, d.C * tpd, r.C.maxDelay, 's', 0.01));
  return { rows };
}

/**
 * Multiplexer networks with gates of any input count. Each gate: [id, type, [inputs], column, row].
 * sel lists the select inputs (most significant first), data the data inputs I0, I1, ...; Y = data[select code].
 */
export const MUX_NETS = {
  M2: { name: '2 to 1 mux', ins: ['S', 'I0', 'I1'], sel: ['S'], data: ['I0', 'I1'],
    gates: [['nS', 'NOT', ['S'], 0, -1.2], ['a0', 'AND', ['I0', 'nS'], 1, -0.6], ['a1', 'AND', ['I1', 'S'], 1, 0.8], ['Y', 'OR', ['a0', 'a1'], 2, 0.1]] },
  M2H: { name: '2 to 1 mux, hazard free', ins: ['S', 'I0', 'I1'], sel: ['S'], data: ['I0', 'I1'],
    gates: [['nS', 'NOT', ['S'], 0, -1.3], ['a0', 'AND', ['I0', 'nS'], 1, -0.9], ['a1', 'AND', ['I1', 'S'], 1, 0.3], ['a2', 'AND', ['I0', 'I1'], 1, 1.4], ['Y', 'OR', ['a0', 'a1', 'a2'], 2, 0.2]] },
  M4: { name: '4 to 1 mux', ins: ['S1', 'S0', 'I0', 'I1', 'I2', 'I3'], sel: ['S1', 'S0'], data: ['I0', 'I1', 'I2', 'I3'],
    gates: [['nS1', 'NOT', ['S1'], 0, -1.5], ['nS0', 'NOT', ['S0'], 0, -0.5], ['a0', 'AND', ['I0', 'nS1', 'nS0'], 1, -1.5], ['a1', 'AND', ['I1', 'nS1', 'S0'], 1, -0.5], ['a2', 'AND', ['I2', 'S1', 'nS0'], 1, 0.5], ['a3', 'AND', ['I3', 'S1', 'S0'], 1, 1.5], ['Y', 'OR', ['a0', 'a1', 'a2', 'a3'], 2, 0]] },
};
export const MUX_GATES = { M2: 4, M2H: 5, M4: 7 };
/** Hazard glitches per select cycle with every data input at 1 and no skew (static 1 hazards of the plain SOP). */
export const MUX_HAZARDS = { M2: 1, M2H: 0, M4: 2 };
/** Reference behaviour, written without gates: the output copies the data input the select code points at. */
export const muxRef = (net, x) => { const v = {}; net.ins.forEach((k, i) => (v[k] = x[i])); const code = net.sel.reduce((a, k) => a * 2 + v[k], 0); return v[net.data[code]]; };
export function evalMux(net, x) {
  const v = {}; net.ins.forEach((k, i) => (v[k] = x[i]));
  for (const [id, type, src] of net.gates) v[id] = GATES[type].f(src.map((s) => v[s]));
  return v;
}
export function muxDepth(net) {
  const d = Object.fromEntries(net.ins.map((k) => [k, 0]));
  for (const [id, , src] of net.gates) d[id] = 1 + Math.max(...src.map((s) => d[s]));
  return d.Y;
}

/**
 * Transport delay timing for a mux. The data inputs stay at `data` (bits, I0 first); the select lines count
 * 0, 1, 2, ... and wrap back to 0 at the end, so every select change appears once per cycle.
 * skew delays the second select line (S0 of the 4 to 1 mux) by that many seconds.
 */
export function muxTiming({ type = 'M2', data, tpd = 10e-9, hold, skew = 0, cycles = 2 }) {
  const net = MUX_NETS[type], ns = net.sel.length, nd = net.data.length, codes = 1 << ns;
  data = (data ?? Array(nd).fill(1)).slice(0, nd);
  const dep = muxDepth(net);
  hold = hold ?? (dep * 2 + 2) * tpd;
  const K = 20, h = tpd / K, states = codes * cycles + 1, steps = Math.round((states * hold) / h);
  const sig = {};
  const selAt = (i, t) => { const tt = t - (i > 0 ? skew : 0); if (tt < 0) return 0; const c = Math.min(Math.floor(tt / hold), states - 1) % codes; return (c >> (ns - 1 - i)) & 1; };
  net.ins.forEach((k) => (sig[k] = new Uint8Array(steps + 1)));
  net.gates.forEach((g) => (sig[g[0]] = new Uint8Array(steps + 1)));
  const x0 = [...Array(ns).fill(0), ...data], v0 = evalMux(net, x0);
  for (let s = 0; s <= steps; s++) {
    const t = s * h;
    net.sel.forEach((k, i) => (sig[k][s] = selAt(i, t)));
    net.data.forEach((k, i) => (sig[k][s] = data[i]));
    for (const [id, type2, src] of net.gates) sig[id][s] = s < K ? v0[id] : GATES[type2].f(src.map((q) => sig[q][s - K]));
  }
  let maxDelay = 0, glitches = 0, minPulse = Infinity;
  for (let s = 1; s <= steps; s++) {
    if (!net.sel.some((k) => sig[k][s] !== sig[k][s - 1])) continue;
    let e = s + 1; while (e <= steps && !net.sel.some((k) => sig[k][e] !== sig[k][e - 1])) e++;
    const fin = muxRef(net, net.ins.map((k) => sig[k][Math.min(e - 1, steps)]));
    const edges = [];
    for (let j = s; j < e; j++) if (sig.Y[j] !== sig.Y[j - 1]) edges.push(j);
    if (sig.Y[e - 1] !== fin) continue;
    if (edges.length && sig.Y[s - 1] !== fin) maxDelay = Math.max(maxDelay, (edges[edges.length - 1] - s) * h);
    const extra = edges.length - (sig.Y[s - 1] !== fin ? 1 : 0);
    glitches += extra / 2;
    if (extra >= 2) for (let k = 1; k < edges.length; k++) minPulse = Math.min(minPulse, (edges[k] - edges[k - 1]) * h);
  }
  return { t: Float64Array.from({ length: steps + 1 }, (_, s) => s * h), sig, ins: net.ins, nodes: net.gates.map((g) => g[0]), depth: dep, hold, cycles, maxDelay, glitches, minPulse: isFinite(minPulse) ? minPulse : 0 };
}

/** Theory vs simulation for the mux networks. */
export function muxAccuracy({ type = 'M2', tpd = 10e-9 }) {
  const net = MUX_NETS[type], n = net.ins.length, rows = [];
  const row = (name, th, sim, unit, tol) => { const err = th ? (Math.abs(sim - th) / Math.abs(th)) * 100 : Math.abs(sim - th) * 100; return { name, theory: th, sim, unit, tol, err, pass: err <= tol }; };
  let ok = 0;
  for (let k = 0; k < 1 << n; k++) { const x = Array.from({ length: n }, (_, i) => (k >> (n - 1 - i)) & 1); ok += +(evalMux(net, x).Y === muxRef(net, x)); }
  rows.push(row('Output rows correct', 1 << n, ok, '', 0));
  rows.push(row('Gates used', MUX_GATES[type], net.gates.length, '', 0));
  // Only I0 high: every select change that moves to or from code 0 passes through an inverter, an AND and the OR.
  const one = net.data.map((_, i) => +(i === 0)), d = muxDepth(net);
  rows.push(row(`Select to Y delay (${d} × tpd)`, d * tpd, muxTiming({ type, data: one, tpd }).maxDelay, 's', 0.01));
  const all = muxTiming({ type, data: net.data.map(() => 1), tpd });
  rows.push(row('Hazard glitches per cycle, all data 1', MUX_HAZARDS[type], all.glitches / all.cycles, '', 0));
  if (MUX_HAZARDS[type]) rows.push(row('Hazard pulse width (1 × tpd)', tpd, all.minPulse, 's', 0.01));
  return { rows };
}
