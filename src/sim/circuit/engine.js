// ZentaCircuits circuit simulator engine (modified nodal analysis).
// Day 1 scope: linear parts and ideal switches. DC operating point, transient (trapezoidal with backward Euler
// start up after every discontinuity) and AC small signal analysis. Plain JS, shared by the browser and the tests.
// Sign conventions follow SPICE so results can be compared with ngspice directly:
//   V source current is positive when it flows into the + terminal (so a battery delivering power has negative current),
//   I source current flows from n[0] through the source to n[1].

export const GMIN = 1e-12; // conductance from every node to ground, as in SPICE, so floating capacitor nodes still solve
const R_MIN = 1e-6;
export const R_ON = 1e-6, R_OFF = 1e12; // ideal switch closed and open resistance

export class CircuitError extends Error {
  constructor(msg, parts = []) { super(msg); this.parts = parts; }
}

// ---------- waveforms ----------
export function waveValue(w, t) {
  if (w == null) return 0;
  if (typeof w === 'number') return w;
  switch (w.kind) {
    case 'dc': return w.value;
    case 'sine': {
      const td = w.delay || 0;
      const ph = ((w.phase || 0) * Math.PI) / 180;
      if (t < td) return w.offset + w.amp * Math.sin(ph);
      return w.offset + w.amp * Math.sin(2 * Math.PI * w.freq * (t - td) + ph);
    }
    case 'pulse': {
      const { v1, v2 } = w, td = w.delay || 0, tr = w.rise, tf = w.fall, pw = w.width, per = w.period;
      if (t <= td) return v1;
      let tt = t - td;
      if (per > 0) tt = tt % per;
      if (tt < tr) return v1 + ((v2 - v1) * tt) / tr;
      if (tt <= tr + pw) return v2;
      if (tt < tr + pw + tf) return v2 + ((v1 - v2) * (tt - tr - pw)) / tf;
      return v1;
    }
  }
  throw new CircuitError(`Unknown waveform "${w.kind}"`);
}

/** Times where a waveform has a corner, so the stepper can restart its integration there. */
export function waveCorners(w, tstop) {
  if (!w || typeof w === 'number' || w.kind !== 'pulse') return [];
  const out = [], td = w.delay || 0, per = w.period > 0 ? w.period : Infinity;
  for (let k = 0; td + k * per <= tstop && k < 1e6; k++) {
    const b = td + k * per;
    for (const c of [0, w.rise, w.rise + w.width, w.rise + w.width + w.fall]) if (b + c <= tstop) out.push(b + c);
    if (per === Infinity) break;
  }
  return out;
}

/** First corner of a waveform strictly after time t (Infinity if none). */
export function nextCorner(w, t) {
  if (!w || typeof w === 'number' || w.kind !== 'pulse') return Infinity;
  const td = w.delay || 0, cs = [0, w.rise, w.rise + w.width, w.rise + w.width + w.fall];
  if (t < td) return td;
  const per = w.period > 0 ? w.period : Infinity;
  const k = per === Infinity ? 0 : Math.floor((t - td) / per);
  for (let j = k; j <= k + 1; j++) { const b = td + j * (per === Infinity ? 0 : per); for (const c of cs) if (b + c > t + 1e-15) return b + c; if (per === Infinity) break; }
  return Infinity;
}

// ---------- dense linear algebra ----------
function luSolve(A, b, n) {
  // Gaussian elimination with partial pivoting, in place on copies. Returns x or throws on a singular matrix.
  const M = A.map((r) => r.slice()), x = b.slice();
  let scale = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) scale = Math.max(scale, Math.abs(M[i][j]));
  for (let k = 0; k < n; k++) {
    let p = k, best = Math.abs(M[k][k]);
    for (let i = k + 1; i < n; i++) { const v = Math.abs(M[i][k]); if (v > best) { best = v; p = i; } }
    if (!(best > 1e-24 * scale)) { const e = new Error('singular'); e.row = k; throw e; }
    if (p !== k) { [M[p], M[k]] = [M[k], M[p]]; [x[p], x[k]] = [x[k], x[p]]; }
    const piv = M[k][k];
    for (let i = k + 1; i < n; i++) {
      const f = M[i][k] / piv;
      if (!f) continue;
      const Mi = M[i], Mk = M[k];
      for (let j = k; j < n; j++) Mi[j] -= f * Mk[j];
      x[i] -= f * x[k];
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    let s = x[i];
    for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j];
    x[i] = s / M[i][i];
    if (!Number.isFinite(x[i])) throw new Error('singular');
  }
  return x;
}

function luSolveComplex(Ar, Ai, br, bi, n) {
  const R = Ar.map((r) => r.slice()), I = Ai.map((r) => r.slice()), xr = br.slice(), xi = bi.slice();
  for (let k = 0; k < n; k++) {
    let p = k, best = Math.hypot(R[k][k], I[k][k]);
    for (let i = k + 1; i < n; i++) { const v = Math.hypot(R[i][k], I[i][k]); if (v > best) { best = v; p = i; } }
    if (best < 1e-300) throw new Error('singular');
    if (p !== k) { [R[p], R[k]] = [R[k], R[p]]; [I[p], I[k]] = [I[k], I[p]]; [xr[p], xr[k]] = [xr[k], xr[p]]; [xi[p], xi[k]] = [xi[k], xi[p]]; }
    const pr = R[k][k], pi = I[k][k], d = pr * pr + pi * pi;
    for (let i = k + 1; i < n; i++) {
      const ar = R[i][k], ai = I[i][k];
      if (!ar && !ai) continue;
      const fr = (ar * pr + ai * pi) / d, fi = (ai * pr - ar * pi) / d;
      for (let j = k; j < n; j++) { const mr = R[k][j], mi = I[k][j]; R[i][j] -= fr * mr - fi * mi; I[i][j] -= fr * mi + fi * mr; }
      const yr = xr[k], yi = xi[k];
      xr[i] -= fr * yr - fi * yi; xi[i] -= fr * yi + fi * yr;
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    let sr = xr[i], si = xi[i];
    for (let j = i + 1; j < n; j++) { sr -= R[i][j] * xr[j] - I[i][j] * xi[j]; si -= R[i][j] * xi[j] + I[i][j] * xr[j]; }
    const pr = R[i][i], pi = I[i][i], d = pr * pr + pi * pi;
    xr[i] = (sr * pr + si * pi) / d; xi[i] = (si * pr - sr * pi) / d;
  }
  return [xr, xi];
}

// ---------- circuit ----------
const isGround = (n) => n === '0' || n === 'gnd' || n === 'GND';
const TWO = ['R', 'C', 'L', 'V', 'I', 'SW', 'AM', 'BAT', 'LAMP', 'FUSE'];

/**
 * Parts (id is unique, n lists node names, '0' or 'gnd' is ground):
 *   { type:'R', id, n:[a,b], value }             resistor (ohm)
 *   { type:'V', id, n:[p,m], wave, ac? }          voltage source; wave is a number, {kind:'dc'|'sine'|'pulse',...}; ac magnitude for AC analysis
 *   { type:'I', id, n:[from,to], wave, ac? }      current source
 *   { type:'BAT', id, n:[p,m], value, r }         battery with internal resistance
 *   { type:'C', id, n:[a,b], value, ic? }         capacitor (F), initial voltage
 *   { type:'L', id, n:[a,b], value, ic? }         inductor (H), initial current
 *   { type:'K', id, l1, l2, k }                   coupling between two inductors (transformer)
 *   { type:'POT', id, n:[a,w,b], value, pos }     potentiometer, pos 0..1 from a to b
 *   { type:'SW', id, n:[a,b], closed }            ideal switch
 *   { type:'AM', id, n:[a,b] }                    ammeter (ideal, 0 V drop), current a to b
 *   { type:'LAMP', id, n:[a,b], value }           lamp (hot resistance)
 *   { type:'FUSE', id, n:[a,b], value, rating }   fuse: small resistance, opens above its current rating
 */
export class Circuit {
  constructor(parts = []) { this.parts = []; this.byId = new Map(); parts.forEach((p) => this.add(p)); this.compiled = null; }

  add(p) {
    if (!p.id) throw new CircuitError('Every part needs an id');
    if (this.byId.has(p.id)) throw new CircuitError(`Two parts are called ${p.id}`, [p.id]);
    this.parts.push(p); this.byId.set(p.id, p); this.compiled = null;
    return p;
  }

  set(id, patch) { Object.assign(this.byId.get(id), patch); this.compiled = null; }

  // Expand composite parts into primitives and number the unknowns.
  compile() {
    if (this.compiled) return this.compiled;
    const prims = [];
    for (const p of this.parts) {
      if (p.type === 'BAT') {
        const mid = `${p.id}#int`;
        prims.push({ type: 'V', id: p.id, n: [mid, p.n[1]], wave: p.value, owner: p.id });
        prims.push({ type: 'R', id: `${p.id}#r`, n: [p.n[0], mid], value: Math.max(p.r ?? 0.1, R_MIN), owner: p.id, internal: true });
      } else if (p.type === 'POT') {
        const pos = Math.min(1, Math.max(0, p.pos ?? 0.5));
        prims.push({ type: 'R', id: `${p.id}#aw`, n: [p.n[0], p.n[1]], value: Math.max(p.value * pos, 1e-3), owner: p.id });
        prims.push({ type: 'R', id: `${p.id}#wb`, n: [p.n[1], p.n[2]], value: Math.max(p.value * (1 - pos), 1e-3), owner: p.id });
      } else if (p.type === 'LAMP' || p.type === 'FUSE') {
        prims.push({ type: 'R', id: p.id, n: p.n, value: p.type === 'FUSE' && p.blown ? R_OFF : Math.max(p.value, R_MIN), owner: p.id });
      } else if (p.type === 'SW') {
        if (!p.n || p.n.length !== 2) throw new CircuitError(`${p.id} needs two connections`, [p.id]);
        prims.push({ type: 'R', id: p.id, n: p.n, value: p.closed ? R_ON : R_OFF, owner: p.id });
      } else if (p.type === 'K') {
        prims.push({ ...p });
      } else {
        if (TWO.includes(p.type) && (!p.n || p.n.length !== 2)) throw new CircuitError(`${p.id} needs two connections`, [p.id]);
        if (p.type === 'R' && !(p.value > 0)) throw new CircuitError(`${p.id}: resistance must be above zero`, [p.id]);
        if ((p.type === 'C' || p.type === 'L') && !(p.value > 0)) throw new CircuitError(`${p.id}: value must be above zero`, [p.id]);
        prims.push({ ...p, owner: p.id });
      }
    }
    const nodeIx = new Map();
    const node = (name) => { if (isGround(name)) return -1; if (!nodeIx.has(name)) nodeIx.set(name, nodeIx.size); return nodeIx.get(name); };
    for (const e of prims) if (e.n) e.ix = e.n.map(node);
    const N = nodeIx.size;
    let k = N;
    for (const e of prims) if (['V', 'L', 'AM'].includes(e.type)) e.br = k++;
    // Carry capacitor and inductor state across recompiles (switch flips, value edits).
    if (this.last) for (const e of prims) { const o = this.last.get(e.id); if (o && o.type === e.type) { e.v = o.v; e.i = o.i; } }
    this.last = new Map(prims.map((e) => [e.id, e]));
    const byId = new Map(prims.map((e) => [e.id, e]));
    for (const e of prims) if (e.type === 'K') {
      const a = byId.get(e.l1), b = byId.get(e.l2);
      if (!a || !b || a.type !== 'L' || b.type !== 'L') throw new CircuitError(`${e.id} must couple two inductors`, [e.id]);
      if (!(e.k > 0 && e.k <= 1)) throw new CircuitError(`${e.id}: coupling must be between 0 and 1`, [e.id]);
      e.M = e.k * Math.sqrt(a.value * b.value); e.a = a; e.b = b;
      (a.mut ||= []).push({ other: b, M: e.M }); (b.mut ||= []).push({ other: a, M: e.M });
    }
    this.compiled = { prims, nodeIx, N, size: k, byId };
    this.check();
    return this.compiled;
  }

  // Topology checks with plain language messages (before the matrix would go singular).
  check() {
    const { prims, N } = this.compiled;
    // 1. Every node must reach ground through some part.
    const parent = Array.from({ length: N + 1 }, (_, i) => i), G = N;
    const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    const join = (a, b) => { parent[find(a < 0 ? G : a)] = find(b < 0 ? G : b); };
    for (const e of prims) if (e.ix) for (let i = 1; i < e.ix.length; i++) join(e.ix[0], e.ix[i]);
    const loose = prims.filter((e) => e.ix && e.ix.some((x) => find(x < 0 ? G : x) !== find(G)));
    if (loose.length) throw new CircuitError(`${[...new Set(loose.map((e) => e.owner))].join(', ')} ${loose.length > 1 ? 'are' : 'is'} not connected to ground. Add a ground symbol to that part of the circuit.`, [...new Set(loose.map((e) => e.owner))]);
    // 2. Loops made only of voltage sources, closed switches and ammeters short each other out.
    const p2 = Array.from({ length: N + 1 }, (_, i) => i);
    const f2 = (x) => (p2[x] === x ? x : (p2[x] = f2(p2[x])));
    for (const e of prims) {
      if (e.type !== 'V' && e.type !== 'AM') continue;
      const a = f2(e.ix[0] < 0 ? G : e.ix[0]), b = f2(e.ix[1] < 0 ? G : e.ix[1]);
      if (a === b) {
        if (e.ix[0] === e.ix[1]) throw new CircuitError(`${e.owner} is shorted: both of its ends are on the same wire.`, [e.owner]);
        throw new CircuitError(`${e.owner} closes a loop of voltage sources or ammeters with no resistance in it. That is a short circuit.`, [e.owner]);
      }
      p2[a] = b;
    }
  }

  // ---------- assembly ----------
  assemble(mode, t, h, method) {
    const { prims, N, size } = this.compiled;
    const A = Array.from({ length: size }, () => new Float64Array(size)), b = new Float64Array(size);
    const g = (i, j, v) => { if (i >= 0 && j >= 0) A[i][j] += v; };
    const cond = (a, c, gv) => { g(a, a, gv); g(c, c, gv); g(a, c, -gv); g(c, a, -gv); };
    const inj = (a, c, iv) => { if (a >= 0) b[a] -= iv; if (c >= 0) b[c] += iv; }; // current iv flowing a to c inside the part
    for (let i = 0; i < N; i++) A[i][i] += GMIN;
    for (const e of prims) {
      const [a, c] = e.ix || [];
      switch (e.type) {
        case 'R': cond(a, c, 1 / e.value); break;
        case 'I': inj(a, c, waveValue(e.wave, t)); break;
        case 'V': case 'AM': {
          const k = e.br;
          g(a, k, 1); g(c, k, -1);
          g(k, a, 1); g(k, c, -1);
          b[k] = e.type === 'V' ? waveValue(e.wave, t) : 0;
          break;
        }
        case 'C': {
          if (mode === 'dc') break;
          if (mode === 'ic') { const G = 1e9; cond(a, c, G); inj(c, a, G * e.v); e.geq = G; e.ieq = G * e.v; break; }
          const geq = (method === 'be' ? 1 : 2) * e.value / h;
          const ieq = method === 'be' ? geq * e.v : geq * e.v + e.i;
          cond(a, c, geq); inj(c, a, ieq); // history current source pushes ieq from c to a
          e.geq = geq; e.ieq = ieq;
          break;
        }
        case 'L': {
          const k = e.br;
          g(a, k, 1); g(c, k, -1);
          if (mode === 'ic') { A[k][k] = 1; b[k] = e.i; break; }
          g(k, a, 1); g(k, c, -1);
          if (mode === 'dc') break;
          const f = method === 'be' ? 1 / h : 2 / h;
          A[k][k] -= f * e.value;
          let rhs = -f * e.value * e.i;
          for (const m of e.mut || []) { A[k][m.other.br] -= f * m.M; rhs -= f * m.M * m.other.i; }
          if (method !== 'be') rhs -= e.v;
          b[k] = rhs;
          break;
        }
      }
    }
    return { A, b };
  }

  solve(mode, t, h, method) {
    const { size } = this.compiled;
    const { A, b } = this.assemble(mode, t, h, method);
    try { return luSolve(A, b, size); }
    catch (err) {
      if (err.message !== 'singular') throw err;
      throw new CircuitError(mode === 'dc'
        ? 'The circuit has no unique DC solution. Check for inductors in a loop with voltage sources, or current sources with no path for their current.'
        : 'The circuit could not be solved at this step. Check for loops of voltage sources and inductors.');
    }
  }

  // Store the solution and update every part's state.
  accept(x, mode) {
    const { prims } = this.compiled;
    this.x = x;
    const V = (i) => (i < 0 ? 0 : x[i]);
    for (const e of prims) {
      if (e.type === 'C') {
        const v = V(e.ix[0]) - V(e.ix[1]);
        e.i = mode === 'dc' ? 0 : e.geq * v - e.ieq;
        e.v = mode === 'ic' ? e.v : v;
      } else if (e.type === 'L') {
        e.i = x[e.br]; e.v = V(e.ix[0]) - V(e.ix[1]);
      }
    }
  }

  // ---------- analyses ----------
  /** DC operating point. Capacitors open, inductors short. */
  op(t = 0) {
    this.compile();
    const x = this.solve('dc', t, 0, 'be');
    this.accept(x, 'dc');
    this.t = t;
    return this.snapshot();
  }

  /** Start a transient run. uic: start from the parts' initial conditions instead of the DC operating point. */
  start({ uic = false } = {}) {
    const c = this.compile();
    if (uic) {
      for (const e of c.prims) {
        if (e.type === 'C') { e.v = e.ic ?? 0; e.i = 0; }
        if (e.type === 'L') { e.i = e.ic ?? 0; e.v = 0; }
      }
      // Consistent starting point: capacitors held at their initial voltage, inductors carry their initial current.
      const x = this.solve('ic', 0, 0, 'be');
      this.accept(x, 'ic');
    } else this.op(0);
    this.t = 0; this.restart = 2;
    return this;
  }

  /** Mark a discontinuity (switch flipped, value changed): the next two steps use backward Euler, which does not ring. */
  kick() { this.restart = 2; }

  /** Advance one step of size h. */
  step(h) {
    if (!this.compiled) throw new CircuitError('Call start() first');
    const method = this.restart > 0 ? 'be' : 'trap';
    const t = this.t + h;
    const x = this.solve('tran', t, h, method);
    this.accept(x, 'tran');
    this.t = t;
    if (this.restart > 0) this.restart--;
    if (!this.fuseHold && this.blowFuses()) {
      // Re-solve this instant with the fuse open: capacitor voltages and inductor currents carry straight over.
      const y = this.solve('tran', t, 1e-12, 'be');
      this.accept(y, 'tran');
      this.kick();
    }
    return this.x;
  }

  saveState() {
    return { t: this.t, restart: this.restart, x: this.x, st: this.compiled.prims.map((e) => [e.v, e.i]) };
  }
  restoreState(S) {
    this.t = S.t; this.restart = S.restart; this.x = S.x;
    this.compiled.prims.forEach((e, j) => { e.v = S.st[j][0]; e.i = S.st[j][1]; });
  }

  /**
   * Advance by dt with automatic step size: each trial step is compared with two half steps and shrunk until the
   * difference is inside the tolerance (the same idea SPICE uses to control its local truncation error).
   * Steps never cross a waveform corner, and integration restarts on each corner.
   */
  advance(dt, { reltol = 1e-5, vabstol = 1e-6, iabstol = 1e-9, hmin = 1e-15 } = {}) {
    const end = this.t + dt, N = this.compiled.N;
    let h = Math.min(this.hInt || dt, dt);
    let guard = 0;
    while (this.t < end - 1e-15 * Math.max(1, end)) {
      if (++guard > 2e6) throw new CircuitError('The simulation could not keep up. Try a larger time step.');
      let corner = Infinity;
      for (const e of this.compiled.prims) if (e.wave) corner = Math.min(corner, nextCorner(e.wave, this.t));
      const stop = Math.min(end, corner);
      if (stop - this.t < 1e-12 * Math.max(dt, 1e-15)) { this.t = stop; if (stop === corner) this.kick(); continue; }
      h = Math.min(h, stop - this.t);
      const S = this.saveState();
      this.fuseHold = true;
      const a = this.step(h).slice(), SA = this.saveState();
      this.restoreState(S);
      this.step(h / 2); this.step(h / 2);
      const b = this.x;
      let err = 0;
      for (let i = 0; i < b.length; i++) err = Math.max(err, Math.abs(a[i] - b[i]) / 3 / ((i < N ? vabstol : iabstol) + reltol * Math.abs(b[i])));
      this.fuseHold = false;
      if (err > 1 && h > hmin * 4) { this.restoreState(S); h /= 2; continue; }
      void SA;
      if (this.blowFusesAfter(h / 2)) h = Math.min(h, dt / 50);
      if (Math.abs(this.t - corner) < 1e-15 * Math.max(1, corner) + 1e-18) this.kick();
      h = err < 0.05 ? h * 2 : err < 0.3 ? h * 1.25 : h;
    }
    this.hInt = h;
    return this.x;
  }

  blowFusesAfter(h) {
    if (!this.blowFuses()) return false;
    const y = this.solve('tran', this.t, 1e-12, 'be');
    this.accept(y, 'tran'); this.kick();
    return true;
  }

  blowFuses() {
    let any = false;
    for (const p of this.parts) if (p.type === 'FUSE' && !p.blown && p.rating > 0 && Math.abs(this.current(p.id)) > p.rating) { p.blown = true; any = true; }
    if (any) { this.compiled = null; this.compile(); }
    return any;
  }

  /**
   * Transient analysis with a fixed step, restarting integration at waveform corners.
   * probes: list like ['v(out)', 'i(V1)', 'v(a,b)']. Returns { t, data: { probe: Float64Array } }.
   */
  tran({ tstop, h, uic = false, probes = [], events = [], fixed = false }) {
    this.start({ uic });
    const corners = new Set();
    for (const e of this.compiled.prims) if (e.wave) waveCorners(e.wave, tstop).forEach((c) => corners.add(Math.round(c / h)));
    const evs = [...events].sort((a, b) => a.t - b.t);
    const n = Math.round(tstop / h), out = { t: new Float64Array(n + 1), data: {} };
    for (const p of probes) out.data[p] = new Float64Array(n + 1);
    const rec = (j) => { out.t[j] = this.t; for (const p of probes) out.data[p][j] = this.probe(p); };
    rec(0);
    this.hInt = h / 8;
    for (let j = 1; j <= n; j++) {
      while (evs.length && evs[0].t <= this.t + 1e-15) { evs.shift().apply(this); this.compiled = null; this.compile(); this.kick(); this.hInt = h / 8; }
      if (fixed) { if (corners.has(j - 1)) this.kick(); this.step(h); } else this.advance(j * h - this.t);
      rec(j);
    }
    return out;
  }

  /** AC small signal analysis at the given frequencies. Sources use their `ac` magnitude (default 0). */
  ac(freqs, probes) {
    const { prims, N, size } = this.compile();
    const out = { f: Float64Array.from(freqs), data: {} };
    for (const p of probes) out.data[p] = { re: new Float64Array(freqs.length), im: new Float64Array(freqs.length) };
    freqs.forEach((f, fi) => {
      const w = 2 * Math.PI * f;
      const Ar = Array.from({ length: size }, () => new Float64Array(size)), Ai = Array.from({ length: size }, () => new Float64Array(size));
      const br = new Float64Array(size), bi = new Float64Array(size);
      const g = (i, j, re, im = 0) => { if (i >= 0 && j >= 0) { Ar[i][j] += re; Ai[i][j] += im; } };
      const y = (a, c, re, im) => { g(a, a, re, im); g(c, c, re, im); g(a, c, -re, -im); g(c, a, -re, -im); };
      for (let i = 0; i < N; i++) Ar[i][i] += GMIN;
      for (const e of prims) {
        const [a, c] = e.ix || [];
        switch (e.type) {
          case 'R': y(a, c, 1 / e.value, 0); break;
          case 'C': y(a, c, 0, w * e.value); break;
          case 'I': { const m = e.ac || 0; if (a >= 0) br[a] -= m; if (c >= 0) br[c] += m; break; }
          case 'V': case 'AM': {
            const k = e.br; g(a, k, 1); g(c, k, -1);
            g(k, a, 1); g(k, c, -1);
            if (e.type === 'V') br[k] = e.ac || 0;
            break;
          }
          case 'L': {
            const k = e.br; g(a, k, 1); g(c, k, -1); g(k, a, 1); g(k, c, -1);
            Ai[k][k] -= w * e.value;
            for (const m of e.mut || []) Ai[k][m.other.br] -= w * m.M;
            break;
          }
        }
      }
      let xr, xi;
      try { [xr, xi] = luSolveComplex(Ar, Ai, br, bi, size); }
      catch { throw new CircuitError('The circuit has no unique AC solution at ' + f + ' Hz.'); }
      this.x = xr; this._xi = xi;
      for (const p of probes) { const [re, im] = this.probeComplex(p, xr, xi); out.data[p].re[fi] = re; out.data[p].im[fi] = im; }
    });
    return out;
  }

  // ---------- readings ----------
  nodeV(name, x = this.x) { if (isGround(name)) return 0; const i = this.compiled.nodeIx.get(name); if (i === undefined) throw new CircuitError(`No node called ${name}`); return x[i]; }

  /** Current through a part, flowing from its first connection to its second (SPICE sign for sources). */
  current(id) {
    const c = this.compile(), x = this.x, V = (i) => (i < 0 ? 0 : x[i]);
    const p = this.byId.get(id) || c.byId.get(id);
    if (!p) throw new CircuitError(`No part called ${id}`);
    if (p.type === 'BAT') return x[c.byId.get(id).br];
    if (p.type === 'POT') { const r = c.byId.get(`${id}#aw`); return (V(r.ix[0]) - V(r.ix[1])) / r.value; }
    const e = c.byId.get(id);
    switch (e.type) {
      case 'R': return (V(e.ix[0]) - V(e.ix[1])) / e.value;
      case 'C': return e.i ?? 0;
      case 'I': return waveValue(e.wave, this.t || 0);
      default: return x[e.br];
    }
  }

  /** Voltage across a part, first connection minus second. */
  voltage(id) {
    const p = this.byId.get(id), V = (n) => this.nodeV(n);
    return V(p.n[0]) - V(p.n[p.n.length - 1]);
  }

  /** Power absorbed by a part (negative means it delivers power). */
  power(id) {
    const p = this.byId.get(id);
    if (p.type === 'POT') { const c = this.compiled; let s = 0; for (const r of [c.byId.get(`${id}#aw`), c.byId.get(`${id}#wb`)]) { const v = this.nodeV(r.n[0]) - this.nodeV(r.n[1]); s += (v * v) / r.value; } return s; }
    if (p.type === 'BAT') return (this.nodeV(p.n[0]) - this.nodeV(p.n[1])) * this.current(id);
    return this.voltage(id) * this.current(id);
  }

  probe(spec, x = this.x) {
    const m = spec.match(/^([vi])\(([^,()]+)(?:,([^()]+))?\)$/i);
    if (!m) throw new CircuitError(`Probe "${spec}" not understood`);
    if (m[1].toLowerCase() === 'v') return this.nodeV(m[2], x) - (m[3] ? this.nodeV(m[3], x) : 0);
    return this.current(m[2]);
  }

  probeComplex(spec, xr, xi) {
    const m = spec.match(/^([vi])\(([^,()]+)(?:,([^()]+))?\)$/i);
    const nv = (n, x) => (isGround(n) ? 0 : x[this.compiled.nodeIx.get(n)]);
    if (m[1].toLowerCase() === 'v') return [nv(m[2], xr) - (m[3] ? nv(m[3], xr) : 0), nv(m[2], xi) - (m[3] ? nv(m[3], xi) : 0)];
    const e = this.compiled.byId.get(m[2]);
    if (e.br !== undefined) return [xr[e.br], xi[e.br]];
    throw new CircuitError('AC current probes need an ammeter or source');
  }

  snapshot() {
    const out = {};
    for (const [name] of this.compiled.nodeIx) if (!name.includes('#')) out[`v(${name})`] = this.nodeV(name);
    return out;
  }

  // ---------- self checks shown in the UI ----------
  /** Largest Kirchhoff current law error at any node, from each part's own current (independent of the matrix). */
  kclError() {
    const { prims, nodeIx } = this.compiled, x = this.x, V = (i) => (i < 0 ? 0 : x[i]);
    const sum = new Float64Array(nodeIx.size), mag = new Float64Array(nodeIx.size);
    const add = (n, i) => { if (n >= 0) { sum[n] += i; mag[n] = Math.max(mag[n], Math.abs(i)); } };
    for (let n = 0; n < nodeIx.size; n++) add(n, GMIN * V(n));
    for (const e of prims) {
      if (!e.ix) continue;
      const [a, c] = e.ix;
      let i;
      if (e.type === 'R') i = (V(a) - V(c)) / e.value;
      else if (e.type === 'C') i = e.i ?? 0;
      else if (e.type === 'I') i = waveValue(e.wave, this.t || 0);
      else i = x[e.br];
      add(a, i); add(c, -i);
    }
    let worst = 0;
    for (let n = 0; n < sum.length; n++) worst = Math.max(worst, Math.abs(sum[n]) / Math.max(mag[n], 1e-12));
    return worst; // relative to the largest current at that node
  }

  /** Tellegen check: total power absorbed by all parts should be zero. Returns |sum| / sum of |p|. */
  powerBalance() {
    const { prims } = this.compiled, x = this.x, V = (i) => (i < 0 ? 0 : x[i]);
    let s = 0, tot = 0;
    for (const e of prims) {
      if (!e.ix) continue;
      const v = V(e.ix[0]) - V(e.ix[1]);
      let i;
      if (e.type === 'R') i = v / e.value;
      else if (e.type === 'C') i = e.i ?? 0;
      else if (e.type === 'I') i = waveValue(e.wave, this.t || 0);
      else i = x[e.br];
      s += v * i; tot += Math.abs(v * i);
    }
    for (let n = 0; n < this.compiled.N; n++) { const p = GMIN * x[n] * x[n]; s += p; tot += p; }
    return tot > 1e-18 ? Math.abs(s) / tot : 0;
  }
}
