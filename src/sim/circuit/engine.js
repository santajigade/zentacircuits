// ZentaCircuits circuit simulator engine (modified nodal analysis).
// Linear parts, ideal switches and nonlinear semiconductors (Newton Raphson with SPICE style limiting). DC operating point, transient (trapezoidal with backward Euler
// start up after every discontinuity) and AC small signal analysis. Plain JS, shared by the browser and the tests.
// Sign conventions follow SPICE so results can be compared with ngspice directly:
//   V source current is positive when it flows into the + terminal (so a battery delivering power has negative current),
//   I source current flows from n[0] through the source to n[1].

import { diodeSetup, diodeIV, diodeLimit, bjtSetup, bjtIV, mosSetup, mosIV, pnjlim, fetlim, limvds, opampSetup, softplus, sigmoid, VT, LIBRARY } from './models.js';
export { LIBRARY };
export const GMIN = 1e-12; // conductance to ground for nodes with no DC path (for example between series capacitors), so they still solve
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


// ---------- nonlinear parts ----------
const SOFT_GC = 1e-2; // S, op amp internal clamp strength
function stampI(S, k, I0, terms) {
  if (k < 0) return;
  let rhs = I0;
  for (const [p, n, g, u0] of terms) { if (p >= 0) S.A[k][p] += g; if (n >= 0) S.A[k][n] -= g; rhs -= g * u0; }
  if (!S.ac) S.b[k] -= rhs;
}
const Vx = (x, i) => (i < 0 ? 0 : x[i]);

/** Raw control voltages of a nonlinear part (no limiting). */
function ctrlOf(e, x) {
  const V = (i) => Vx(x, i);
  switch (e.type) {
    case 'D': return V(e.ix[0]) - V(e.ix[1]);
    case 'Q': { const s = e.q.type; return { vbe: s * (V(e.ix[1]) - V(e.ix[2])), vbc: s * (V(e.ix[1]) - V(e.ix[0])) }; }
    case 'M': { const s = e.f.type; return { vgs: s * (V(e.ix[1]) - V(e.ix[2])), vds: s * (V(e.ix[0]) - V(e.ix[2])) }; }
    case 'GT': return V(e.ix[0]) - V(e.ix[1]);
    case 'GCL': return V(e.ix[0]);
    case 'ECL': return V(e.cx[0]);
  }
}

/** Stamp the linearised part at guess x (with Newton limiting). Returns true if limiting changed a voltage. */
function loadNL(e, x, init, S) {
  const V = (i) => Vx(x, i);
  switch (e.type) {
    case 'D': {
      const [a, c] = e.ix;
      let vd = V(a) - V(c), lim = false;
      if (init || e.old === undefined) vd = e.d.vcrit;
      else [vd, lim] = diodeLimit(e.d, vd, e.old);
      e.old = vd;
      const [i, g] = diodeIV(e.d, vd);
      stampI(S, a, i, [[a, c, g, vd]]); stampI(S, c, -i, [[a, c, -g, vd]]);
      return lim;
    }
    case 'Q': {
      const [c, b, ee] = e.ix, q = e.q, s = q.type;
      let vbe = s * (V(b) - V(ee)), vbc = s * (V(b) - V(c)), lim = false;
      if (init || !e.old) { vbe = q.vcrit; vbc = 0; }
      else { let l1, l2; [vbe, l1] = pnjlim(vbe, e.old.vbe, VT, q.vcrit); [vbc, l2] = pnjlim(vbc, e.old.vbc, VT, q.vcrit); lim = l1 || l2; }
      e.old = { vbe, vbc };
      const r = bjtIV(q, vbe, vbc), u1 = s * vbe, u2 = s * vbc, Ic = s * r.cc, Ib = s * r.cb;
      stampI(S, c, Ic, [[b, ee, r.dcc_dvbe, u1], [b, c, r.dcc_dvbc, u2]]);
      stampI(S, b, Ib, [[b, ee, r.dcb_dvbe, u1], [b, c, r.dcb_dvbc, u2]]);
      stampI(S, ee, -(Ic + Ib), [[b, ee, -(r.dcc_dvbe + r.dcb_dvbe), u1], [b, c, -(r.dcc_dvbc + r.dcb_dvbc), u2]]);
      return lim;
    }
    case 'M': {
      const [d, gg, src] = e.ix, f = e.f, s = f.type;
      let vgs = s * (V(gg) - V(src)), vds = s * (V(d) - V(src)), lim = false;
      if (init || !e.old) { vgs = f.vto; vds = 0; }
      else {
        const o = e.old, rg = vgs, rd = vds;
        let vgd = vgs - vds;
        if (o.vds >= 0) { vgs = fetlim(vgs, o.vgs, f.vto); vds = vgs - vgd; vds = limvds(vds, o.vds); }
        else { vgd = fetlim(vgd, o.vgs - o.vds, f.vto); vds = vgs - vgd; vds = -limvds(-vds, -o.vds); vgs = vgd + vds; }
        if (vds < 0) { const r = pnjlim(-vds, -o.vds, VT, f.vcritB); vgs += -r[0] - vds; vds = -r[0]; } // body diode, as ngspice limits vbd
        lim = Math.abs(vgs - rg) > 1e-9 || Math.abs(vds - rd) > 1e-9;
      }
      e.old = { vgs, vds };
      const r = mosIV(f, vgs, vds), Id = s * r.id, u1 = s * vgs, u2 = s * vds;
      stampI(S, d, Id, [[gg, src, r.did_dvgs, u1], [d, src, r.did_dvds, u2]]);
      stampI(S, src, -Id, [[gg, src, -r.did_dvgs, u1], [d, src, -r.did_dvds, u2]]);
      return lim;
    }
    case 'GT': {
      const [p, n, y] = e.ix, o = e.o, vd = V(p) - V(n), th = Math.tanh((o.gm * vd) / o.imax);
      stampI(S, y, -o.imax * th, [[p, n, -o.gm * (1 - th * th), vd]]);
      return false;
    }
    case 'GCL': {
      const [y] = e.ix, o = e.o, v = V(y), hi = o.vhi + 0.1, lo = o.vlo - 0.1;
      stampI(S, y, SOFT_GC * (softplus(v - hi) - softplus(lo - v)), [[y, -1, SOFT_GC * (sigmoid(v - hi) + sigmoid(lo - v)), v]]);
      return false;
    }
    case 'ECL': {
      const [o2] = e.ix, k = e.br, y = e.cx[0], o = e.o, v = V(y);
      const f = v - softplus(v - o.vhi) + softplus(o.vlo - v), fp = 1 - sigmoid(v - o.vhi) - sigmoid(o.vlo - v);
      if (o2 >= 0) { S.A[o2][k] += 1; S.A[k][o2] += 1; }
      if (y >= 0) S.A[k][y] -= fp;
      if (!S.ac) S.b[k] = f - fp * v;
      return false;
    }
  }
  return false;
}

/** Current leaving each connected node into a nonlinear part, from its own equations at x. */
function nlCurrents(e, x) {
  const c = ctrlOf(e, x);
  switch (e.type) {
    case 'D': { const [i] = diodeIV(e.d, c); return [[e.ix[0], i], [e.ix[1], -i]]; }
    case 'Q': { const s = e.q.type, r = bjtIV(e.q, c.vbe, c.vbc), Ic = s * r.cc, Ib = s * r.cb; return [[e.ix[0], Ic], [e.ix[1], Ib], [e.ix[2], -(Ic + Ib)]]; }
    case 'M': { const s = e.f.type, Id = s * mosIV(e.f, c.vgs, c.vds).id; return [[e.ix[0], Id], [e.ix[1], 0], [e.ix[2], -Id]]; }
    case 'GT': return [[e.ix[2], -e.o.imax * Math.tanh((e.o.gm * c) / e.o.imax)]];
    case 'GCL': { const o = e.o; return [[e.ix[0], SOFT_GC * (softplus(c - o.vhi - 0.1) - softplus(o.vlo - 0.1 - c))]]; }
  }
  return [];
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
      } else if (p.type === 'D') {
        if (!p.n || p.n.length !== 2) throw new CircuitError(`${p.id} needs two connections`, [p.id]);
        const d = diodeSetup(p.model || {});
        let a = p.n[0];
        if (d.rs > 0) { a = `${p.id}#a`; prims.push({ type: 'R', id: `${p.id}#rs`, n: [p.n[0], a], value: d.rs, owner: p.id }); }
        prims.push({ type: 'D', id: p.id, n: [a, p.n[1]], d, owner: p.id, nl: true });
      } else if (p.type === 'Q') {
        if (!p.n || p.n.length !== 3) throw new CircuitError(`${p.id} needs three connections (collector, base, emitter)`, [p.id]);
        const q = bjtSetup({ ...(p.model || {}), type: p.kind || p.model?.type || 'npn' });
        const pin = (name, r, k) => { if (r > 0) { const m = `${p.id}#${k}`; prims.push({ type: 'R', id: `${p.id}#r${k}`, n: [name, m], value: r, owner: p.id }); return m; } return name; };
        const qn = [pin(p.n[0], q.rc, 'c'), pin(p.n[1], q.rb, 'b'), pin(p.n[2], q.re, 'e')];
        prims.push({ type: 'Q', id: p.id, n: qn, q, owner: p.id, nl: true });
        // ngspice substrate leakage: GMIN from the substrate (ground) to the collector (NPN, vertical) or base (PNP, lateral).
        prims.push({ type: 'R', id: `${p.id}#sub`, n: [q.type === 1 ? qn[0] : qn[1], '0'], value: 1 / GMIN, owner: p.id });
      } else if (p.type === 'M') {
        if (!p.n || p.n.length !== 3) throw new CircuitError(`${p.id} needs three connections (drain, gate, source)`, [p.id]);
        prims.push({ type: 'M', id: p.id, n: p.n.slice(), f: mosSetup({ ...(p.model || {}), type: p.kind || p.model?.type || 'nmos' }), owner: p.id, nl: true });
      } else if (p.type === 'OA') {
        if (!p.n || p.n.length !== 3) throw new CircuitError(`${p.id} needs three connections (+ input, - input, output)`, [p.id]);
        const o = opampSetup(p.model || { ideal: true });
        if (o.ideal) prims.push({ type: 'E', id: p.id, n: [p.n[2], '0'], ctrl: [p.n[0], p.n[1]], gain: o.gain, owner: p.id });
        else {
          const y = `${p.id}#y`, o2 = `${p.id}#o`;
          prims.push({ type: 'GT', id: `${p.id}#gt`, n: [p.n[0], p.n[1], y], o, owner: p.id, nl: true });
          prims.push({ type: 'R', id: `${p.id}#r`, n: [y, '0'], value: o.r, owner: p.id });
          prims.push({ type: 'C', id: `${p.id}#c`, n: [y, '0'], value: o.c, owner: p.id });
          prims.push({ type: 'GCL', id: `${p.id}#cl`, n: [y], o, owner: p.id, nl: true });
          prims.push({ type: 'ECL', id: p.id, n: [o2, '0'], ctrl: [y], o, owner: p.id, nl: true });
          prims.push({ type: 'R', id: `${p.id}#ro`, n: [o2, p.n[2]], value: o.ro, owner: p.id });
        }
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
    for (const e of prims) { if (e.n) e.ix = e.n.map(node); if (e.ctrl) e.cx = e.ctrl.map(node); }
    const N = nodeIx.size;
    let k = N;
    for (const e of prims) if (['V', 'L', 'AM', 'E', 'ECL'].includes(e.type)) e.br = k++;
    // Carry capacitor and inductor state across recompiles (switch flips, value edits).
    if (this.last) for (const e of prims) { const o = this.last.get(e.id); if (o && o.type === e.type) { e.v = o.v; e.i = o.i; e.acc = o.acc; } }
    this.last = new Map(prims.map((e) => [e.id, e]));
    const byId = new Map(prims.map((e) => [e.id, e]));
    for (const e of prims) if (e.type === 'K') {
      const a = byId.get(e.l1), b = byId.get(e.l2);
      if (!a || !b || a.type !== 'L' || b.type !== 'L') throw new CircuitError(`${e.id} must couple two inductors`, [e.id]);
      if (!(e.k > 0 && e.k <= 1)) throw new CircuitError(`${e.id}: coupling must be between 0 and 1`, [e.id]);
      e.M = e.k * Math.sqrt(a.value * b.value); e.a = a; e.b = b;
      (a.mut ||= []).push({ other: b, M: e.M }); (b.mut ||= []).push({ other: a, M: e.M });
    }
    // Nodes with no DC path to ground through conducting parts get a GMIN shunt; other nodes are left exact, as in ngspice.
    const par = Array.from({ length: N + 1 }, (_, i) => i), fp = (q) => (par[q] === q ? q : (par[q] = fp(par[q])));
    const DC = ['R', 'V', 'L', 'AM', 'E', 'ECL', 'D', 'Q', 'M'];
    for (const e of prims) if (DC.includes(e.type)) for (let i = 1; i < e.ix.length; i++) par[fp(e.ix[0] < 0 ? N : e.ix[0])] = fp(e.ix[i] < 0 ? N : e.ix[i]);
    const shunt = Array.from({ length: N }, (_, i) => (fp(i) === fp(N) ? 0 : GMIN));
    this.compiled = { prims, nodeIx, N, size: k, byId, nl: prims.filter((e) => e.nl), shunt };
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
    for (const e of prims) {
      if (e.ix) for (let i = 1; i < e.ix.length; i++) join(e.ix[0], e.ix[i]);
      if (e.cx) for (const c of e.cx) join(e.ix[0], c);
    }
    const loose = prims.filter((e) => e.ix && e.ix.some((x) => find(x < 0 ? G : x) !== find(G)));
    if (loose.length) throw new CircuitError(`${[...new Set(loose.map((e) => e.owner))].join(', ')} ${loose.length > 1 ? 'are' : 'is'} not connected to ground. Add a ground symbol to that part of the circuit.`, [...new Set(loose.map((e) => e.owner))]);
    // 2. Loops made only of voltage sources, closed switches and ammeters short each other out.
    const p2 = Array.from({ length: N + 1 }, (_, i) => i);
    const f2 = (x) => (p2[x] === x ? x : (p2[x] = f2(p2[x])));
    for (const e of prims) {
      if (!['V', 'AM', 'E', 'ECL'].includes(e.type)) continue;
      const a = f2(e.ix[0] < 0 ? G : e.ix[0]), b = f2(e.ix[1] < 0 ? G : e.ix[1]);
      if (a === b) {
        if (e.ix[0] === e.ix[1]) throw new CircuitError(`${e.owner} is shorted: both of its ends are on the same wire.`, [e.owner]);
        throw new CircuitError(`${e.owner} closes a loop of voltage sources or ammeters with no resistance in it. That is a short circuit.`, [e.owner]);
      }
      p2[a] = b;
    }
  }

  // ---------- assembly ----------
  assemble(mode, t, h, method, { scale = 1, gshunt = 0 } = {}) {
    const { prims, N, size } = this.compiled;
    const A = Array.from({ length: size }, () => new Float64Array(size)), b = new Float64Array(size);
    const g = (i, j, v) => { if (i >= 0 && j >= 0) A[i][j] += v; };
    const cond = (a, c, gv) => { g(a, a, gv); g(c, c, gv); g(a, c, -gv); g(c, a, -gv); };
    const inj = (a, c, iv) => { if (a >= 0) b[a] -= iv; if (c >= 0) b[c] += iv; }; // current iv flowing a to c inside the part
    const { shunt } = this.compiled;
    for (let i = 0; i < N; i++) A[i][i] += shunt[i] + gshunt;
    for (const e of prims) {
      const [a, c] = e.ix || [];
      switch (e.type) {
        case 'R': cond(a, c, 1 / e.value); break;
        case 'I': inj(a, c, scale * waveValue(e.wave, t)); break;
        case 'E': { const k = e.br; g(a, k, 1); g(k, a, 1); g(k, e.cx[0], -e.gain); g(k, e.cx[1], e.gain); break; }
        case 'V': case 'AM': {
          const k = e.br;
          g(a, k, 1); g(c, k, -1);
          g(k, a, 1); g(k, c, -1);
          b[k] = e.type === 'V' ? scale * waveValue(e.wave, t) : 0;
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

  solve(mode, t, h, method, opts = {}) {
    const { size, nl } = this.compiled;
    if (nl.length) return this.newton(mode, t, h, method, opts);
    const { A, b } = this.assemble(mode, t, h, method, opts);
    try { return luSolve(A, b, size); }
    catch (err) {
      if (err.message !== 'singular') throw err;
      throw new CircuitError(mode === 'dc'
        ? 'The circuit has no unique DC solution. Check for inductors in a loop with voltage sources, or current sources with no path for their current.'
        : 'The circuit could not be solved at this step. Check for loops of voltage sources and inductors.');
    }
  }

  /** Newton Raphson: linearise every nonlinear part at the current guess, solve, repeat until nothing moves. */
  newton(mode, t, h, method, opts = {}) {
    const { size, nl, N } = this.compiled;
    const maxIt = opts.maxIt ?? (mode === 'tran' ? 60 : 200);
    let x = this.x && this.x.length === size ? Float64Array.from(this.x) : new Float64Array(size);
    let init = !!opts.init;
    for (const e of nl) e.old = init ? undefined : e.acc;
    let pending = false; // the last step looked converged; confirm that the next load needs no limiting
    for (let it = 0; it < maxIt; it++) {
      const { A, b } = this.assemble(mode, t, h, method, opts);
      let bmax = 0;
      for (let i = 0; i < size; i++) bmax = Math.max(bmax, Math.abs(b[i])); // linear parts only: sources and history terms
      let limited = false;
      const S = { A, b, ac: false };
      for (const e of nl) limited = loadNL(e, x, init, S) || limited;
      // SPICE order: a solution is accepted only when loading it needed no limiting (so no device voltage was wild).
      if (pending && !limited) return x;
      let xn;
      try { xn = luSolve(A, b, size); }
      catch (err) { if (err.message !== 'singular') throw err; throw new CircuitError('The circuit could not be solved. Check for loops of voltage sources, or parts with nothing connected to one side.'); }
      let conv = !init && it > 0 && !limited;
      // Convergence is judged on what the parts see: the current of every nonlinear part and every branch current
      // (reltol 1e-6, abstol 1 pA), as SPICE's device tests do. Node voltages are not tested on their own: a floating
      // section whose common voltage is only set by tiny leakage can jitter at rounding level without any part seeing it.
      const inoise = 1e3 * 2.22e-16 * bmax; // rounding noise floor: largest current in the equations times 1000 epsilons
      if (conv) {
        const near = (a, b, abs) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= 1e-6 * Math.max(Math.abs(a), Math.abs(b)) + abs + inoise;
        for (const e of nl) {
          if (e.type === 'ECL') { if (!near(ctrlOf(e, x), ctrlOf(e, xn), 1e-6)) { conv = false; break; } continue; }
          const a = nlCurrents(e, x), b = nlCurrents(e, xn);
          for (let j = 0; j < a.length; j++) if (!near(a[j][1], b[j][1], 1e-12)) { conv = false; break; }
          if (!conv) break;
        }
        if (conv) for (let i = N; i < size; i++) if (!near(x[i], xn[i], 1e-12 + 1e-9 * Math.abs(xn[i]))) { conv = false; break; }
      }
      x = xn; init = false; pending = conv;
    }
    const err = new CircuitError(mode === 'tran' ? 'The simulation did not converge at this step.' : 'The circuit did not settle to a DC solution.');
    err.convergence = true;
    throw err;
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
      } else if (e.nl) e.acc = ctrlOf(e, x);
    }
  }

  // ---------- analyses ----------
  /** DC operating point. Capacitors open, inductors short. */
  op(t = 0) {
    const c = this.compile();
    this.x = null;
    let x;
    if (!c.nl.length) x = this.solve('dc', t, 0, 'be');
    else {
      try { x = this.newton('dc', t, 0, 'be', { init: true }); }
      catch (e1) {
        if (!e1.convergence) throw e1;
        x = this.gminStep(t) || this.sourceStep(t);
        if (!x) throw new CircuitError('The circuit did not settle to a DC solution. Check part values and connections (for example a transistor with no base resistor).');
      }
    }
    this.accept(x, 'dc');
    this.t = t;
    return this.snapshot();
  }

  // Convergence aids, as in SPICE: a conductance from every node to ground that is reduced step by step,
  // then sources ramped up from zero. Each stage starts from the previous answer.
  gminStep(t) {
    this.x = null;
    let first = true;
    try {
      for (let g = 1e-2; g >= 1e-13; g /= 10) {
        const x = this.newton('dc', t, 0, 'be', { gshunt: g > 1e-12 ? g : 0, init: first });
        this.accept(x, 'dc'); first = false;
      }
      return this.newton('dc', t, 0, 'be');
    } catch (e) { if (e.convergence) return null; throw e; }
  }
  sourceStep(t) {
    this.x = null;
    let s = 0, ds = 0.1, first = true;
    try {
      while (s < 1) {
        const next = Math.min(1, s + ds);
        try {
          const x = this.newton('dc', t, 0, 'be', { scale: next, init: first });
          this.accept(x, 'dc'); s = next; first = false; ds = Math.min(ds * 2, 0.5);
        } catch (e) { if (!e.convergence) throw e; ds /= 4; if (ds < 1e-6) return null; }
      }
      return this.x;
    } catch (e) { if (e.convergence) return null; throw e; }
  }

  /** DC sweep: set a source to each value in turn and solve, starting from the previous answer. */
  dcSweep(id, values, probes) {
    const p = this.byId.get(id), keep = p.wave;
    const out = { x: Float64Array.from(values), data: {} };
    for (const q of probes) out.data[q] = new Float64Array(values.length);
    values.forEach((v, j) => {
      p.wave = v; this.compiled = null; this.compile();
      if (j === 0) this.op();
      else {
        let x;
        try { x = this.solve('dc', 0, 0, 'be'); } catch (e) { if (!e.convergence) throw e; this.op(); x = this.x; }
        this.accept(x, 'dc');
      }
      for (const q of probes) out.data[q][j] = this.probe(q);
    });
    p.wave = keep; this.compiled = null;
    return out;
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
    return { t: this.t, restart: this.restart, x: this.x, st: this.compiled.prims.map((e) => [e.v, e.i, e.acc]) };
  }
  restoreState(S) {
    this.t = S.t; this.restart = S.restart; this.x = S.x;
    this.compiled.prims.forEach((e, j) => { e.v = S.st[j][0]; e.i = S.st[j][1]; e.acc = S.st[j][2]; });
  }

  /**
   * Advance by dt with automatic step size: each trial step is compared with two half steps and shrunk until the
   * difference is inside the tolerance (the same idea SPICE uses to control its local truncation error).
   * Steps never cross a waveform corner, and integration restarts on each corner.
   */
  advance(dt, { reltol = 1e-5, vabstol = 1e-6, iabstol = 1e-9, hmin = 1e-14 } = {}) {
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
      let a;
      const states = () => this.compiled.prims.filter((e) => e.type === 'C' || e.type === 'L').map((e) => (e.type === 'C' ? e.v : e.i));
      try {
        this.step(h); a = states();
        this.restoreState(S);
        this.step(h / 2); this.step(h / 2);
      } catch (e) {
        this.fuseHold = false;
        if (!e.convergence || h < hmin * 4) throw e;
        this.restoreState(S); h /= 8; this.kick(); continue;
      }
      // Local truncation error from the energy storing states only (capacitor voltages, inductor currents), as SPICE does.
      const b = states(), kinds = this.compiled.prims.filter((e) => e.type === 'C' || e.type === 'L').map((e) => e.type);
      let err = 0;
      for (let i = 0; i < b.length; i++) err = Math.max(err, Math.abs(a[i] - b[i]) / 3 / ((kinds[i] === 'C' ? vabstol : iabstol) + reltol * Math.abs(b[i])));
      this.fuseHold = false;
      if (err > 1 && h > hmin * 4) { this.restoreState(S); h /= 2; continue; }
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
    const { prims, N, size, nl } = this.compile();
    let xop = null;
    if (nl.length || prims.some((e) => e.type === 'E')) { this.op(); xop = Float64Array.from(this.x); }
    const out = { f: Float64Array.from(freqs), data: {} };
    for (const p of probes) out.data[p] = { re: new Float64Array(freqs.length), im: new Float64Array(freqs.length) };
    freqs.forEach((f, fi) => {
      const w = 2 * Math.PI * f;
      const Ar = Array.from({ length: size }, () => new Float64Array(size)), Ai = Array.from({ length: size }, () => new Float64Array(size));
      const br = new Float64Array(size), bi = new Float64Array(size);
      const g = (i, j, re, im = 0) => { if (i >= 0 && j >= 0) { Ar[i][j] += re; Ai[i][j] += im; } };
      const y = (a, c, re, im) => { g(a, a, re, im); g(c, c, re, im); g(a, c, -re, -im); g(c, a, -re, -im); };
      for (let i = 0; i < N; i++) Ar[i][i] += this.compiled.shunt[i];
      for (const e of prims) {
        const [a, c] = e.ix || [];
        switch (e.type) {
          case 'R': y(a, c, 1 / e.value, 0); break;
          case 'C': y(a, c, 0, w * e.value); break;
          case 'I': { const m = e.ac || 0; if (a >= 0) br[a] -= m; if (c >= 0) br[c] += m; break; }
          case 'E': { const k = e.br; g(a, k, 1); g(k, a, 1); g(k, e.cx[0], -e.gain); g(k, e.cx[1], e.gain); break; }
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
      if (xop) for (const e of nl) { e.old = e.acc; loadNL(e, xop, false, { A: Ar, b: null, ac: true }); }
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
    if (p.type === 'D') { const e = c.byId.get(id); return nlCurrents(e, x)[0][1]; }
    if (p.type === 'Q') return nlCurrents(c.byId.get(id), x)[0][1];
    if (p.type === 'M') return nlCurrents(c.byId.get(id), x)[0][1];
    if (p.type === 'OA') { const e = c.byId.get(id); if (e.type === 'E') return -x[e.br]; const r = c.byId.get(`${id}#ro`); return (V(r.ix[0]) - V(r.ix[1])) / r.value; }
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
    const q = spec.match(/^(ib|ie|ic)\(([^()]+)\)$/i);
    if (q) { const e = this.compiled.byId.get(q[2]); const I = nlCurrents(e, this.x); return q[1] === 'ic' ? I[0][1] : q[1] === 'ib' ? I[1][1] : I[2][1]; }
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
    for (let n = 0; n < nodeIx.size; n++) add(n, this.compiled.shunt[n] * V(n));
    for (const e of prims) {
      if (!e.ix) continue;
      if (e.nl && e.type !== 'ECL') { for (const [n, i] of nlCurrents(e, x)) add(n, i); continue; }
      const [a, c] = e.ix;
      let i;
      if (e.type === 'R') i = (V(a) - V(c)) / e.value;
      else if (e.type === 'C') i = e.i ?? 0;
      else if (e.type === 'I') i = waveValue(e.wave, this.t || 0);
      else i = x[e.br];
      add(a, i); add(c, -i);
    }
    let worst = 0;
    for (let n = 0; n < sum.length; n++) worst = Math.max(worst, Math.abs(sum[n]) / Math.max(mag[n], 1e-6));
    return worst; // relative to the largest current at that node (at least 1 µA, so nanoamp leakage nodes are judged in absolute terms)
  }

  /**
   * Current flowing from each outside node into each part, keyed `${partId}|${node}` (internal '#' nodes skipped).
   * Used to animate current along the wires. A part whose return path is implicit (op amp output) shows it at ground.
   */
  pinCurrents() {
    const { prims, nodeIx } = this.compiled, x = this.x, V = (i) => (i < 0 ? 0 : x[i]);
    const names = ['0', ...nodeIx.keys()], nameOf = (i) => (i < 0 ? '0' : names[i + 1]);
    const out = new Map();
    const add = (e, n, i) => { const nm = nameOf(n); if (nm.includes('#')) return; const k = `${(e.owner || e.id).split('#')[0]}|${nm}`; out.set(k, (out.get(k) || 0) + i); };
    for (const e of prims) {
      if (!e.ix) continue;
      if (e.nl && e.type !== 'ECL') { for (const [n, i] of nlCurrents(e, x)) add(e, n, i); continue; }
      const [a, c] = e.ix;
      let i;
      if (e.type === 'R') i = (V(a) - V(c)) / e.value;
      else if (e.type === 'C') i = e.i ?? 0;
      else if (e.type === 'I') i = waveValue(e.wave, this.t || 0);
      else i = x[e.br];
      add(e, a, i); add(e, c, -i);
    }
    return out;
  }

  /** Tellegen check: total power absorbed by all parts should be zero. Returns |sum| / sum of |p| (floor 1 µW). */
  powerBalance() {
    const { prims } = this.compiled, x = this.x, V = (i) => (i < 0 ? 0 : x[i]);
    let s = 0, tot = 0;
    for (const e of prims) {
      if (!e.ix) continue;
      if (e.nl && e.type !== 'ECL') { for (const [n, i] of nlCurrents(e, x)) { const p = V(n) * i; s += p; tot += Math.abs(p); } continue; }
      const v = V(e.ix[0]) - V(e.ix[1]);
      let i;
      if (e.type === 'R') i = v / e.value;
      else if (e.type === 'C') i = e.i ?? 0;
      else if (e.type === 'I') i = waveValue(e.wave, this.t || 0);
      else i = x[e.br];
      s += v * i; tot += Math.abs(v * i);
    }
    for (let n = 0; n < this.compiled.N; n++) { const p = this.compiled.shunt[n] * x[n] * x[n]; s += p; tot += p; }
    return Math.abs(s) / Math.max(tot, 1e-6); // relative to the total power, at least 1 µW
  }
}
