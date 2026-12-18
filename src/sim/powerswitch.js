// Power switch lab engine. Plain JS, shared by the browser lab (src/components/sims/PowerSwitchSim.astro) and
// scripts/test-sims.mjs. Built as a set of modes so later labs can add devices and circuits (IGBT vs MOSFET,
// controlled rectifiers) next to the SCR modes here:
//   dc  DC latching: a DC supply, a load R (and optional series L with a freewheel diode), one gate pulse, then the
//       supply steps down at 10 ms. Shows the anode current latching above IL and dropping out below IH.
//   ac  AC phase control: a half wave SCR into a resistor from 120 V 60 Hz or 230 V 50 Hz mains, fired at angle α.
//
// Device: ST TN1205H datasheet limits (DS7117 Rev 5), taken as a worst case part: IGT 5 mA, VGT 1.3 V, IL 40 mA,
// IH 20 mA, on-state VT = Vt0 + Rd·I with Vt0 0.80 V and Rd 30 mΩ.
//
// Numerics. DC mode: with the SCR on, the loop is linear, L di/dt = u − Vt0 − (R + Rd) i, and u is constant between
// breakpoints (gate start, gate end, supply step), so each step uses the exact exponential solution and is stable for
// any L/R. Turn off below IH is located inside a step from the same exact solution. With the SCR off the load current
// freewheels through an ideal diode, L di/dt = −R i, also solved exactly. With L = 0 the current is algebraic.
// AC mode: an event driven state machine over one mains cycle. Firing, the latch test at the end of the gate pulse and
// turn off (current below IH, or anode voltage below Vt0 while the gate is held) are located by bisection between
// grid points; averages and RMS values are then integrated numerically (Simpson) over the conduction interval. The
// closed forms in theoryAC() are derived separately and checked against these in scripts/test-sims.mjs.

export const TN1205H = { part: 'TN1205H', IGT: 5e-3, VGT: 1.3, IL: 40e-3, IH: 20e-3, Vt0: 0.8, Rd: 0.03, VDRM: 600, ITRMS: 12, ITAV: 7.6, RthJA: 60, RthJC: 1.3 };
export const IDEAL = { part: 'ideal', IGT: 5e-3, VGT: 1.3, IL: 0, IH: 0, Vt0: 0, Rd: 0, VDRM: 600, ITRMS: 12, ITAV: 7.6, RthJA: 60, RthJC: 1.3 };
export const MODES = [
  { id: 'dc', name: 'DC latching' },
  { id: 'ac', name: 'AC phase control' },
];

// DC mode timing: gate pulse at 1 ms, supply step at 10 ms, 20 ms window, 8000 grid steps plus the event times.
export const TDC = 20e-3, TG = 1e-3, TDROP = 10e-3, NDC = 8000;
export const VSS = [5, 6, 9, 12, 15, 24, 48];
export const RS = [10, 22, 47, 100, 220, 470, 1000, 2200];
export const LS = [0, 1e-3, 2e-3, 5e-3, 10e-3, 20e-3, 50e-3, 100e-3];
export const VGGS = [3.3, 5, 12];
export const RGS = [100, 220, 360, 470, 680, 1000, 2200];
export const TWS = [5e-6, 10e-6, 20e-6, 50e-6, 100e-6, 200e-6, 500e-6, 1e-3, 2e-3, 5e-3];
export const RACS = [10, 22, 47, 100, 220, 470, 1000, 2200, 4700];
export const SOURCES = { '120': { Vrms: 120, f: 60, name: '120 V, 60 Hz' }, '230': { Vrms: 230, f: 50, name: '230 V, 50 Hz' } };
export const DEFAULTS = { mode: 'dc', Vs: 12, R: 220, L: 0, keep: 0.3, Vgg: 5, Rg: 360, tw: 100e-6, src: '230', alpha: 60, Rac: 100, ideal: false };

const D2R = Math.PI / 180;
export const device = (p) => (p.mode === 'ac' && p.ideal ? IDEAL : TN1205H);
/** Gate current from the drive through RG, taking the gate at its worst case VGT (1.3 V). */
export const gateCurrent = (p, d = device(p)) => Math.max(0, (p.Vgg - d.VGT) / p.Rg);
export const gateFires = (p, d = device(p)) => gateCurrent(p, d) >= d.IGT;

// ---------- DC latching ----------
/** Time run of the DC latching circuit. Returns the samples and the measured events. */
export function simulateDC(p0) {
  const p = { ...DEFAULTS, ...p0 }, d = device(p), Rt = p.R + d.Rd, L = Math.max(0, p.L);
  const tau = L / Rt, tauF = L / p.R, fires = gateFires(p, d), ig = gateCurrent(p, d), tE = TG + p.tw;
  const u = (t) => (t < TDROP ? p.Vs : p.keep * p.Vs);
  const nodes = [];
  for (let k = 0; k <= NDC; k++) nodes.push((k * TDC) / NDC);
  [TG, tE, TDROP].forEach((x) => { if (x < TDC) nodes.push(x); });
  nodes.sort((a, b) => a - b);
  const T = nodes.filter((x, k) => k === 0 || x - nodes[k - 1] > 1e-12);
  const out = { t: [], u: [], ig: [], ia: [], il: [], vak: [] };
  const ev = { fired: false, tOn: NaN, iGateEnd: NaN, latched: false, i1: NaN, v1: NaN, tOff: NaN, iEnd: 0 };
  let on = false, i = 0; // i: load current; the SCR carries it while on
  const rec = (t, gate) => { out.t.push(t); out.u.push(u(t)); out.ig.push(gate ? ig : 0); out.ia.push(on ? i : 0); out.il.push(i); out.vak.push(on ? d.Vt0 + d.Rd * i : u(t)); };
  rec(0, false);
  for (let k = 0; k < T.length - 1; k++) {
    const a = T[k], b = T[k + 1], h = b - a, gate = a >= TG && a < tE, ua = u(a);
    // Events at the start of this step: the end of the gate pulse (latch test) and the supply step.
    if (Math.abs(a - tE) < 1e-12 && on) { ev.iGateEnd = i; if (i < d.IL) { on = false; } else ev.latched = true; }
    if (Math.abs(a - TDROP) < 1e-12 && on) { ev.i1 = i; ev.v1 = d.Vt0 + d.Rd * i; }
    if (!on && gate && fires && ua > d.Vt0) { on = true; ev.fired = true; ev.tOn = a; }
    const target = (ua - d.Vt0) / Rt;
    if (on) {
      if (L === 0) {
        i = target;
        if ((!gate && i < d.IH) || i <= 0) { on = false; ev.tOff = Number.isNaN(ev.tOff) ? a : ev.tOff; i = 0; }
        rec(b, b >= TG && b < tE);
        continue;
      }
      const e = Math.exp(-h / tau), ib = target + (i - target) * e;
      const lim = gate ? 0 : d.IH;
      if (ib < lim) {
        // Exact crossing inside the step: target + (i − target) e^(−s/τ) = lim.
        const s = -tau * Math.log((lim - target) / (i - target));
        i = lim; rec(a + s, gate); // last point on, then the drop to zero
        on = false; ev.tOff = a + s; rec(a + s, gate);
        i *= Math.exp(-(h - s) / tauF); // freewheel for the rest of the step
      } else i = ib;
    } else if (L > 0) i *= Math.exp(-h / tauF);
    else i = 0;
    rec(b, b >= TG && b < tE);
  }
  if (!Number.isNaN(ev.tOff) && ev.tOff < TDROP) ev.tOff = NaN; // off before the supply step: not a holding dropout
  ev.iEnd = on ? i : 0; ev.onEnd = on;
  return { p, d, out, ev, ig, fires, tau, tauF, Rt };
}

/** Closed form for the DC run: on-state current, current at the gate end, latch and hold decisions, dropout delay. */
export function theoryDC(p0) {
  const p = { ...DEFAULTS, ...p0 }, d = device(p), Rt = p.R + d.Rd, L = Math.max(0, p.L), tau = L / Rt;
  const fires = gateFires(p, d) && p.Vs > d.Vt0, Ion = (p.Vs - d.Vt0) / Rt;
  const rise = (t) => (L === 0 ? Ion : Ion * (1 - Math.exp(-t / tau)));
  const iGE = fires ? rise(p.tw) : 0, latched = fires && iGE >= d.IL;
  const i1 = latched ? rise(TDROP - TG) : 0, I2 = (p.keep * p.Vs - d.Vt0) / Rt;
  let tOff = NaN, holds = false;
  if (latched) {
    if (I2 >= d.IH) holds = true;
    else { tOff = L === 0 ? 0 : tau * Math.log((i1 - I2) / (d.IH - I2)); if (tOff > TDC - TDROP) { holds = true; tOff = NaN; } }
  }
  const iEnd = holds ? (L === 0 ? I2 : I2 + (i1 - I2) * Math.exp(-(TDC - TDROP) / tau)) : 0;
  // Shortest gate pulse that latches: Ion (1 − e^(−t/τ)) = IL.
  const twMin = !fires || Ion < d.IL ? Infinity : L === 0 ? 0 : -tau * Math.log(1 - d.IL / Ion);
  return { fires, Ion, iGE, latched, i1, v1: d.Vt0 + d.Rd * i1, I2, holds, tOff, iEnd, twMin, tau, ig: gateCurrent(p, d) };
}

/** Lab analysis for the DC mode: run, theory and the theory vs simulated rows. */
export function analyseDC(p0) {
  const p = { ...DEFAULTS, ...p0, mode: 'dc' }, s = simulateDC(p), th = theoryDC(p), ev = s.ev, rows = [];
  const yes = (b) => (b ? 'yes' : 'no');
  const row = (name, theory, sim, unit, ref = Math.abs(theory), tol = 0.1) => { const err = (Math.abs(sim - theory) / Math.max(1e-12, ref)) * 100; rows.push({ name, theory, sim, unit, err, pass: err <= tol }); };
  const flag = (name, t, si) => rows.push({ name, theory: yes(t), sim: yes(si), unit: 'flag', err: t === si ? 0 : 100, pass: t === si });
  flag('Fires: IG = (VGG − VGT)/RG at least IGT', th.fires, ev.fired);
  if (th.fires) {
    row(p.L ? 'Current at gate end Ion(1 − e^(−tw/τ))' : 'Current at gate end (Vs − Vt0)/(R + Rd)', th.iGE, ev.iGateEnd, 'A', Math.max(th.iGE, 1e-6));
    flag('Latches: current at gate end at least IL', th.latched, ev.latched);
  }
  if (th.latched) {
    row('On-state voltage VT = Vt0 + Rd·I', th.v1, ev.v1, 'V');
    flag('Holds: current stays at or above IH', th.holds, !!ev.onEnd);
    if (!th.holds && p.L > 0) row('Dropout delay τ·ln((I1 − I2)/(IH − I2))', th.tOff, ev.tOff - TDROP, 's', Math.max(th.tOff, 1e-6));
    if (th.holds) row('Anode current at 20 ms', th.iEnd, ev.iEnd, 'A', Math.max(th.iEnd, 1e-6));
  }
  return { p, sim: s, th, rows };
}

// ---------- AC phase control ----------
export const sourceOf = (p) => { const s = SOURCES[p.src] ?? SOURCES['230']; return { ...s, Vm: s.Vrms * Math.SQRT2, w: 2 * Math.PI * s.f }; };
const bisect = (f, a, b) => { let fa = f(a); for (let k = 0; k < 80; k++) { const m = (a + b) / 2, fm = f(m); if (Math.sign(fm) === Math.sign(fa) && fm !== 0) { a = m; fa = fm; } else b = m; } return (a + b) / 2; };
const simpson = (f, a, b, n = 2000) => { if (!(b > a)) return 0; const h = (b - a) / n; let s = f(a) + f(b); for (let k = 1; k < n; k++) s += (k % 2 ? 4 : 2) * f(a + k * h); return (s * h) / 3; };

/** One mains cycle (angle 0 to 2π) through the event driven state machine. Returns the conduction interval. */
export function cycleAC(p0) {
  const p = { ...DEFAULTS, ...p0, mode: 'ac' }, d = device(p), S = sourceOf(p), Rt = p.Rac + d.Rd;
  const v = (th) => S.Vm * Math.sin(th), cur = (th) => (v(th) - d.Vt0) / Rt;
  const fires = gateFires(p, d), g0 = p.alpha * D2R, g1 = g0 + S.w * p.tw;
  const nodes = [];
  for (let k = 0; k <= 7200; k++) nodes.push((k * 2 * Math.PI) / 7200);
  nodes.push(g0, Math.min(g1, 2 * Math.PI)); nodes.sort((a, b) => a - b);
  const gateAt = (th) => fires && th >= g0 - 1e-15 && th < g1;
  let on = false, thOn = NaN, thOff = NaN, latched = false, iGE = NaN;
  for (let k = 0; k < nodes.length - 1; k++) {
    const a = nodes[k], b = nodes[k + 1];
    if (b - a < 1e-15) continue;
    if (on && Math.abs(a - g1) < 1e-12) { iGE = cur(a); if (iGE < d.IL) { on = false; thOff = a; } else latched = true; }
    const gate = gateAt(a);
    if (!on && Number.isNaN(thOn) && gate) {
      if (v(a) > d.Vt0) { on = true; thOn = a; }
      else if (v(b) > d.Vt0) { on = true; thOn = bisect((t) => v(t) - d.Vt0, a, b); }
    }
    if (on) {
      if (gate) { if (v(b) <= d.Vt0) { on = false; thOff = bisect((t) => v(t) - d.Vt0, Math.max(a, thOn), b); } }
      else if (cur(b) < d.IH) { on = false; thOff = bisect((t) => cur(t) - d.IH, a, b); }
    }
  }
  if (on) thOff = 2 * Math.PI; // cannot happen with a sine source, kept as a guard
  return { p, d, S, Rt, fires, g0, g1, thOn, thOff, latched, iGE, conducts: !Number.isNaN(thOn) && thOff > thOn };
}

/** Lab analysis for AC phase control: samples for the scope (two cycles), measured values, theory rows. */
export function analyseAC(p0, M = 2400) {
  const c = cycleAC(p0), { p, d, S, Rt } = c, R = p.Rac;
  const cur = (th) => (S.Vm * Math.sin(th) - d.Vt0) / Rt;
  const inC = (th) => c.conducts && th >= c.thOn && th < c.thOff;
  const sim = { th: new Float64Array(M), v: new Float64Array(M), vr: new Float64Array(M), vak: new Float64Array(M), i: new Float64Array(M), gate: new Uint8Array(M), T: 1 / S.f };
  for (let k = 0; k < M; k++) {
    const th = ((k + 0.5) / M) * 2 * Math.PI, vs = S.Vm * Math.sin(th), i = inC(th) ? cur(th) : 0;
    sim.th[k] = th; sim.v[k] = vs; sim.i[k] = i; sim.vr[k] = R * i; sim.vak[k] = i > 0 ? d.Vt0 + d.Rd * i : vs; sim.gate[k] = c.fires && th >= c.g0 && th < c.g1 ? 1 : 0;
  }
  const a = c.conducts ? c.thOn : 0, b = c.conducts ? c.thOff : 0, k2 = 1 / (2 * Math.PI);
  const iav = k2 * simpson(cur, a, b), i2 = k2 * simpson((t) => cur(t) ** 2, a, b);
  const pd = k2 * simpson((t) => (d.Vt0 + d.Rd * cur(t)) * cur(t), a, b);
  const meas = { vavg: R * iav, vrms: R * Math.sqrt(i2), p: R * i2, iav, irms: Math.sqrt(i2), pd, cond: (b - a) / D2R, ipk: c.conducts ? Math.max(cur(Math.min(Math.max(Math.PI / 2, a), b)), cur(a), cur(b)) : 0, on: a / D2R, off: b / D2R };
  const th = theoryAC(p), rows = [], sc = S.Vm / Math.PI;
  const row = (name, theory, s, unit, ref, tol = 0.05) => { const err = (Math.abs(s - theory) / Math.max(1e-12, ref)) * 100; rows.push({ name, theory, sim: s, unit, err, pass: err <= tol }); };
  if (p.ideal) {
    row('Average Vm(1 + cos α)/(2π)', th.vavg, meas.vavg, 'V', sc);
    row('RMS Vm·√((π − α)/(4π) + sin 2α/(8π))', th.vrms, meas.vrms, 'V', S.Vm / 2);
  } else {
    row('Average load voltage (with VT drop, IH turn off)', th.vavg, meas.vavg, 'V', sc);
    row('RMS load voltage (with VT drop, IH turn off)', th.vrms, meas.vrms, 'V', S.Vm / 2);
  }
  row('Load power Vrms²/R', th.p, meas.p, 'W', (S.Vm * S.Vm) / (4 * R));
  row(p.ideal ? 'Conduction angle 180° − α' : 'Conduction angle θoff − θon', th.cond, meas.cond, '°', 180, 0.01);
  if (!p.ideal) row('Conduction loss Vt0·IT(AV) + Rd·IT(RMS)²', th.pd, meas.pd, 'W', Math.max(th.pd, d.Vt0 * (S.Vm / Math.PI / Rt)));
  return { p, c, S, d, sim, meas, th, rows };
}

/** Closed forms for the half wave SCR with a resistor. With θ1 the turn on and θ2 the turn off angle:
 *  mean of (Vm sin θ − Vt0) over the interval: [Vm(cos θ1 − cos θ2) − Vt0(θ2 − θ1)] / 2π, and
 *  ∫(Vm sin θ − Vt0)² dθ = F(θ2) − F(θ1), F(θ) = Vm²(θ/2 − sin 2θ/4) + 2·Vm·Vt0·cos θ + Vt0²·θ.
 *  For an ideal SCR (θ1 = α, θ2 = π) these give Vm(1 + cos α)/(2π) and Vm·√((π − α)/(4π) + sin 2α/(8π)). */
export function theoryAC(p0) {
  const p = { ...DEFAULTS, ...p0, mode: 'ac' }, d = device(p), S = sourceOf(p), Rt = p.Rac + d.Rd, R = p.Rac, Vm = S.Vm;
  const al = p.alpha * D2R, fires = gateFires(p, d), g1 = al + S.w * p.tw;
  const thA = Math.asin(Math.min(1, d.Vt0 / Vm)), thEnd = Math.PI - thA;
  const ideal = { vavg: (Vm * (1 + Math.cos(al))) / (2 * Math.PI), vrms: Vm * Math.sqrt(Math.max(0, (Math.PI - al) / (4 * Math.PI) + Math.sin(2 * al) / (8 * Math.PI))) };
  let t1 = Math.max(al, thA), t2 = t1, latched = false;
  const cur = (t) => (Vm * Math.sin(t) - d.Vt0) / Rt;
  if (fires && t1 < Math.min(g1, thEnd)) {
    if (g1 >= thEnd) t2 = thEnd; // the gate is still on when the anode voltage falls to Vt0
    else if (cur(g1) >= d.IL) { latched = true; t2 = Math.PI - Math.asin(Math.min(1, (d.Vt0 + d.IH * Rt) / Vm)); }
    else t2 = g1; // released before the current reached IL: it stops at the gate end
  }
  const on = fires && t2 > t1;
  if (!on) t1 = t2 = 0;
  const F = (t) => Vm * Vm * (t / 2 - Math.sin(2 * t) / 4) + 2 * Vm * d.Vt0 * Math.cos(t) + d.Vt0 * d.Vt0 * t;
  const iav = on ? (Vm * (Math.cos(t1) - Math.cos(t2)) - d.Vt0 * (t2 - t1)) / (2 * Math.PI * Rt) : 0;
  const i2 = on ? (F(t2) - F(t1)) / (2 * Math.PI * Rt * Rt) : 0;
  return {
    vavg: R * iav, vrms: R * Math.sqrt(Math.max(0, i2)), p: R * Math.max(0, i2), iav, irms: Math.sqrt(Math.max(0, i2)),
    pd: d.Vt0 * iav + d.Rd * Math.max(0, i2), cond: on ? (t2 - t1) / D2R : 0, t1: t1 / D2R, t2: t2 / D2R, latched, fires, ideal, Vm,
  };
}

/** Sweep of firing angle for the AC sweep tab: simulated and closed form average and RMS load voltage. */
export function sweepAC(p0, n = 73) {
  const p = { ...DEFAULTS, ...p0, mode: 'ac' }, xs = [], vavg = [], vrms = [], tavg = [], trms = [], iavg = [], irms = [];
  for (let k = 0; k < n; k++) {
    const al = (180 * k) / (n - 1), a = analyseAC({ ...p, alpha: al }, 16), t = a.th;
    xs.push(al); vavg.push(a.meas.vavg); vrms.push(a.meas.vrms); tavg.push(t.vavg); trms.push(t.vrms); iavg.push(t.ideal.vavg); irms.push(t.ideal.vrms);
  }
  return { xs, vavg, vrms, tavg, trms, iavg, irms };
}

/** Sweeps for the DC sweep tab: current at the gate end against pulse width (1 µs to 5 ms, the gate ends before the step), and the anode current at 20 ms against
 *  the supply left after the step. */
export function sweepDC(p0) {
  const p = { ...DEFAULTS, ...p0, mode: 'dc' }, tw = [], ige = [], igeT = [], keep = [], iend = [], iendT = [];
  for (let k = 0; k <= 24; k++) {
    const t = 10 ** (-6 + ((Math.log10(5e-3) + 6) * k) / 24), s = simulateDC({ ...p, tw: t }), th = theoryDC({ ...p, tw: t });
    tw.push(t); ige.push(s.ev.fired ? s.ev.iGateEnd : 0); igeT.push(th.iGE);
  }
  for (let k = 0; k <= 20; k++) {
    const q = { ...p, keep: k / 20 }, s = simulateDC(q), th = theoryDC(q);
    keep.push(k / 20); iend.push(s.ev.iEnd); iendT.push(th.iEnd);
  }
  return { tw, ige, igeT, keep, iend, iendT };
}

/** Mode dispatcher, so new modes plug in without changing the lab component's flow. */
export const ANALYSE = { dc: analyseDC, ac: analyseAC };
export const analyse = (p) => (ANALYSE[p.mode] ?? analyseDC)(p);
