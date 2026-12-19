// Power switch lab engine. Plain JS, shared by the browser lab (src/components/sims/PowerSwitchSim.astro) and
// scripts/test-sims.mjs. Built as a set of modes so later labs can add devices and circuits (IGBT vs MOSFET,
// controlled rectifiers) next to the SCR modes here:
//   dc  DC latching: a DC supply, a load R (and optional series L with a freewheel diode), one gate pulse, then the
//       supply steps down at 10 ms. Shows the anode current latching above IL and dropping out below IH.
//   ac  AC phase control: a half wave SCR into a resistor from 120 V 60 Hz or 230 V 50 Hz mains, fired at angle α.
//   rect  Single phase controlled rectifier with ideal SCRs: half wave (optional freewheel diode) or full bridge into
//         an R-L load. Closed forms from B. W. Williams, Power Electronics, chapter 14.
//   igbt  IGBT against MOSFET losses in one hard switched, clamped inductive leg (Infineon IKWH40N65EH7 against
//         IPW65R045C7), from datasheet points.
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
  { id: 'rect', name: 'Controlled rectifier' },
  { id: 'igbt', name: 'IGBT vs MOSFET' },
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
export const RRS = [10, 22, 47, 100, 220, 470];
export const LRS = [0, 10e-3, 22e-3, 47e-3, 100e-3, 220e-3, 470e-3, 1];
export const TOPOS = { half: 'Half wave', full: 'Full bridge' };
export const VBUSS = [100, 200, 300, 400, 450];
export const ILOADS = [2, 5, 10, 15, 20, 25, 30, 40];
export const FSWS = [1e3, 2e3, 5e3, 10e3, 20e3, 50e3, 100e3, 200e3];
export const DEFAULTS = {
  mode: 'dc', Vs: 12, R: 220, L: 0, keep: 0.3, Vgg: 5, Rg: 360, tw: 100e-6, src: '230', alpha: 60, Rac: 100, ideal: false,
  topo: 'half', Rr: 22, Lr: 100e-3, fwd: false, Vbus: 400, Iload: 20, fsw: 20e3, duty: 0.5, Tj: 125,
};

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

// ---------- Controlled rectifier (ideal SCRs and diode) ----------
// Numerics. The load obeys ωL di/dθ = vo − R·i with θ = ωt. In each state the load voltage vo is the source v, −v
// (second bridge pair) or 0 (freewheel diode, or every device off). Each grid step of 0.05° uses the exact solution
// of that equation for a load voltage that is linear across the step (first order hold), so it is stable for any L/R;
// the remaining error comes from the curvature of the sine inside a step and is of order h². Extinction (the current
// reaching zero) is located inside its step by bisection on the same step solution. Over the last cycle the integrals
// of i and i² use the same step solution exactly; those of the load voltage are trapezoid sums. The periodic steady state is found by shooting: the start current at α is
// iterated with secant steps on F(i0) − i0, F being one simulated cycle, and the residual is reported.
const ZERO_REL = 1e-9; // current below 1e-9 of Vm/R counts as zero when deciding continuous conduction

function rectSetup(p0) {
  const p = { ...DEFAULTS, ...p0, mode: 'rect' }, S = sourceOf(p), R = p.Rr, L = Math.max(0, p.Lr);
  const X = S.w * L, Z = Math.hypot(R, X), phi = Math.atan2(X, R), tau = X / R; // tau: L/R in radians of the mains
  const al = Math.min(180, Math.max(0, p.alpha)) * D2R, full = p.topo === 'full', fwd = !full && !!p.fwd;
  return { p, S, Vm: S.Vm, R, L, X, Z, phi, tau, al, full, fwd, fires: al < Math.PI - 1e-12 };
}

/** One mains cycle from the firing angle α to α + 2π with start current i0. rec: keep samples and integrals. */
function cycleRect(c, i0, N, rec) {
  const { Vm, R, tau, al, full, fwd, fires } = c, h = (2 * Math.PI) / N, L0 = c.L === 0;
  const nodes = [];
  for (let k = 0; k <= N; k++) nodes.push(al + k * h);
  [Math.PI, 2 * Math.PI, 3 * Math.PI].forEach((x) => { if (x > al + 1e-12 && x < al + 2 * Math.PI - 1e-12) nodes.push(x); });
  if (full) nodes.push(al + Math.PI);
  nodes.sort((a, b) => a - b);
  const vs = (th) => Vm * Math.sin(th), vo = (th, st) => (st === 1 ? vs(th) : st === 2 ? -vs(th) : 0);
  const E = L0 ? 0 : Math.exp(-h / tau);
  // Exact step for vo linear across the step (first order hold).
  const step = (i, va, vb, dh) => { if (L0) return vb / R; const e = dh === h ? E : Math.exp(-dh / tau), sl = (vb - va) / dh; return i * e + (vb - tau * sl - (va - tau * sl) * e) / R; };
  let st = fires ? 1 : 0, i = fires ? (L0 ? vs(al) / R : Math.max(0, i0)) : 0;
  if (!fires && fwd && i0 > 0 && !L0) { st = 3; i = i0; }
  // Exact integrals of i and i² across a step of the same solution: i(s) = a + b·s + c·e^(−s/τ).
  const stepInt = (i0, va, vb, dh) => {
    const e = Math.exp(-dh / tau), sl = (vb - va) / dh, a0 = (va - tau * sl) / R, b0 = sl / R, c = i0 - a0;
    const I1 = a0 * dh + (b0 * dh * dh) / 2 + c * tau * (1 - e);
    const Iab = a0 * tau * (1 - e) + b0 * (tau * tau * (1 - e) - tau * dh * e);
    const I2 = a0 * a0 * dh + a0 * b0 * dh * dh + (b0 * b0 * dh ** 3) / 3 + 2 * c * Iab + ((c * c * tau) / 2) * (1 - e * e);
    return [I1, I2];
  };
  const out = rec ? { th: [], vo: [], i: [], st: [] } : null;
  const acc = { v: 0, v2: 0, i: 0, i2: 0, s1: 0, s1q: 0, s2: 0, s2q: 0, d: 0, d2: 0, t1: 0, t2: 0, imax: -Infinity, imin: Infinity, beta: NaN, ext: 0 };
  const push = (th, s, cur) => { if (rec) { out.th.push(th); out.vo.push(vo(th, s)); out.i.push(cur); out.st.push(s); } };
  const seg = (a, b, s, ia, ib, ex) => {
    if (!rec || b <= a) return;
    const va = vo(a, s), vb = vo(b, s), w = (b - a) / 2;
    const q1 = ex ? ex[0] : w * (ia + ib), q = ex ? ex[1] : w * (ia * ia + ib * ib);
    acc.v += w * (va + vb); acc.v2 += w * (va * va + vb * vb); acc.i += q1; acc.i2 += q;
    if (s === 1) { acc.s1 += q1; acc.s1q += q; acc.t1 += b - a; } else if (s === 2) { acc.s2 += q1; acc.s2q += q; acc.t2 += b - a; } else if (s === 3) { acc.d += q1; acc.d2 += q; }
    acc.imax = Math.max(acc.imax, ia, ib); acc.imin = Math.min(acc.imin, ia, ib);
  };
  push(al, st, i);
  for (let k = 0; k < nodes.length - 1; k++) {
    const a = nodes[k], b = nodes[k + 1];
    if (b - a < 1e-13) continue;
    // State changes at the nodes: second pair firing, freewheel take over at the source zero, natural turn off (L = 0).
    if (full && fires && Math.abs(a - (al + Math.PI)) < 1e-12) { if (st !== 2) { push(a, st, i); st = 2; if (L0) i = vo(a, 2) / R; push(a, st, i); } }
    const mid = (a + b) / 2;
    if ((st === 1 || st === 2) && vo(mid, st) < 0) {
      // Source reversed under this device. With L = 0 the current is already zero here; with a freewheel diode the
      // diode takes the current; otherwise the inductor keeps the device on until the current reaches zero.
      if (L0) { push(a, st, i); st = 0; i = 0; push(a, st, i); } else if (fwd) { push(a, st, i); st = 3; push(a, st, i); }
    }
    if (st === 0) { seg(a, b, 0, 0, 0); i = 0; push(b, st, i); continue; }
    if (st === 3) { const ib = i * Math.exp(-(b - a) / tau); seg(a, b, 3, i, ib, rec ? stepInt(i, 0, 0, b - a) : null); i = ib; push(b, st, i); continue; }
    const va = vo(a, st), vb = vo(b, st), ib = step(i, va, vb, b - a);
    if (!L0 && ib < 0) {
      // Extinction inside the step: bisection on the exact step solution.
      let lo = 0, hi = b - a; const f = (x) => step(i, va, va + ((vb - va) * x) / (b - a), x);
      for (let it = 0; it < 70; it++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; }
      const te = a + (lo + hi) / 2;
      seg(a, te, st, i, 0, rec ? stepInt(i, va, va + ((vb - va) * (te - a)) / (b - a), te - a) : null); acc.ext++; if (Number.isNaN(acc.beta)) acc.beta = te;
      push(te, st, 0); st = 0; i = 0; push(te, st, 0); seg(te, b, 0, 0, 0); push(b, st, 0);
      continue;
    }
    const inew = L0 ? Math.max(0, ib) : ib;
    seg(a, b, st, i, inew, rec && !L0 ? stepInt(i, va, vb, b - a) : null); i = inew; push(b, st, i);
  }
  return { iEnd: i, out, acc };
}

/** Periodic steady state by shooting with secant steps. Returns the start current at α and the residual. */
function steadyRect(c, N) {
  const sc = c.Vm / c.R, F = (x) => cycleRect(c, x, N, false).iEnd;
  if (!c.fires && !c.fwd) return { i0: 0, resid: 0, cycles: 1 };
  let x0 = 0, g0 = F(0) - x0, cycles = 1;
  if (Math.abs(g0) <= 1e-15 * sc) return { i0: 0, resid: Math.abs(g0) / sc, cycles };
  let x1 = x0 + g0, g1 = F(x1) - x1; cycles++;
  for (let k = 0; k < 40 && Math.abs(g1) > 1e-13 * sc; k++) {
    const d = g1 - g0, x2 = Math.abs(d) > 0 ? Math.max(0, x1 - (g1 * (x1 - x0)) / d) : x1 + g1;
    x0 = x1; g0 = g1; x1 = x2; g1 = F(x1) - x1; cycles++;
  }
  // Fallback: plain cycle by cycle iteration if the secant steps did not settle.
  for (let k = 0; k < 400 && Math.abs(g1) > 1e-9 * sc; k++) { x1 = x1 + g1; g1 = F(x1) - x1; cycles++; }
  return { i0: x1, resid: Math.abs(g1) / sc, cycles };
}

/** Extinction angle β: the first zero after α of sin(θ − φ) − sin(α − φ)·e^(−(θ − α)/tan φ). Scans from π (the current
 *  cannot reach zero while the source is positive) in 0.5° steps, then bisects. */
export function extinctionAngle(al, phi) {
  if (phi <= 0) return Math.PI;
  const tp = Math.tan(phi), g = (t) => Math.sin(t - phi) - Math.sin(al - phi) * Math.exp(-(t - al) / tp);
  let a = Math.max(al, Math.PI), ga = g(a);
  if (ga <= 0) return a;
  const dt = 0.5 * D2R;
  for (let b = a + dt; b <= al + 2 * Math.PI + 1e-12; b += dt) {
    const gb = g(b);
    if (gb <= 0) { let lo = a, hi = b; for (let k = 0; k < 80; k++) { const m = (lo + hi) / 2; if (g(m) > 0) lo = m; else hi = m; } return (lo + hi) / 2; }
    a = b;
  }
  return al + 2 * Math.PI;
}

/** Closed forms for the single phase controlled rectifier with ideal devices (Williams, chapter 14). */
export function theoryRect(p0) {
  const c = rectSetup(p0), { Vm, R, L, phi, al, full, fwd, fires } = c, P2 = 2 * Math.PI;
  const out = { Vm, phi, Z: c.Z, vavg: 0, vrms: NaN, beta: NaN, cont: false, cond: 0, form: '', i0: 0 };
  if (!fires) { out.vrms = 0; out.form = 'none'; out.beta = NaN; out.iavg = 0; return out; }
  if (L === 0) {
    if (full) { out.vavg = (Vm / Math.PI) * (1 + Math.cos(al)); out.vrms = Vm * Math.sqrt(Math.max(0, (Math.PI - al) / P2 + Math.sin(2 * al) / (4 * Math.PI))); out.form = 'Vm(1 + cos α)/π'; }
    else { out.vavg = (Vm / P2) * (1 + Math.cos(al)); out.vrms = Vm * Math.sqrt(Math.max(0, (Math.PI - al) / (4 * Math.PI) + Math.sin(2 * al) / (8 * Math.PI))); out.form = 'Vm(1 + cos α)/2π'; }
    out.cond = (Math.PI - al) / D2R; out.beta = 180;
  } else if (!full && fwd) {
    out.vavg = (Vm / P2) * (1 + Math.cos(al)); out.form = 'Vm(1 + cos α)/2π, freewheel diode';
    // Current at firing in steady state: the freewheel decay from π to 2π + α of the current reached at π.
    const t = Math.tan(phi), A = (Vm / c.Z) * (Math.sin(phi) - Math.sin(al - phi) * Math.exp(-(Math.PI - al) / t));
    out.i0 = (A * Math.exp(-(Math.PI + al) / t)) / (1 - Math.exp(-P2 / t));
    out.cont = out.i0 > ZERO_REL * (Vm / R); out.cond = (Math.PI - al) / D2R;
  } else if (full && al <= phi) {
    out.vavg = ((2 * Vm) / Math.PI) * Math.cos(al); out.cont = true; out.cond = 180; out.form = '2Vm cos α/π, continuous';
  } else {
    const b = extinctionAngle(al, phi);
    out.beta = b / D2R; out.cond = (b - al) / D2R;
    out.vavg = ((full ? Vm / Math.PI : Vm / P2)) * (Math.cos(al) - Math.cos(b)); out.form = full ? 'Vm(cos α − cos β)/π' : 'Vm(cos α − cos β)/2π';
  }
  out.iavg = out.vavg / R;
  return out;
}

/** Lab analysis for the controlled rectifier: steady state cycle, measurements, theory rows, scope samples. */
export function analyseRect(p0, N = 7200) {
  const c = rectSetup(p0), { p, S, Vm, R, L, full, fwd } = c, ss = steadyRect(c, N), run = cycleRect(c, ss.i0, N, true), a = run.acc, P2 = 2 * Math.PI;
  const zero = ZERO_REL * (Vm / R), imin = Number.isFinite(a.imin) ? a.imin : 0, imax = Number.isFinite(a.imax) ? a.imax : 0;
  const meas = {
    vavg: a.v / P2, vrms: Math.sqrt(Math.max(0, a.v2 / P2)), iavg: a.i / P2, irms: Math.sqrt(Math.max(0, a.i2 / P2)), imax, imin, ripple: imax - imin,
    beta: Number.isNaN(a.beta) ? NaN : a.beta / D2R, cont: c.fires && L > 0 && imin > zero, ext: a.ext,
    scrAvg: a.s1 / P2, scrRms: Math.sqrt(Math.max(0, a.s1q / P2)), scr2Avg: a.s2 / P2, dAvg: a.d / P2, dRms: Math.sqrt(Math.max(0, a.d2 / P2)),
    cond: a.t1 / D2R, resid: ss.resid, cycles: ss.cycles, i0: ss.i0,
  };
  meas.p = R * meas.irms * meas.irms;
  const th = theoryRect(p), rows = [];
  const row = (name, theory, s, unit, ref, tol = 0.01) => { const err = (Math.abs(s - theory) / Math.max(1e-12, ref)) * 100; rows.push({ name, theory, sim: s, unit, err, pass: err <= tol }); };
  const sc = full ? (2 * Vm) / Math.PI : Vm / Math.PI;
  row(`Average load voltage ${th.form || 'Vo'}`, th.vavg, meas.vavg, 'V', sc);
  row('Average load current Vo/R', th.iavg, meas.iavg, 'A', sc / R);
  if (L === 0) row(full ? 'RMS load voltage Vm·√((π − α)/2π + sin 2α/4π)' : 'RMS load voltage Vm·√((π − α)/4π + sin 2α/8π)', th.vrms, meas.vrms, 'V', Vm / 2);
  if (L > 0 && c.fires) {
    const md = (b) => (b ? 'continuous' : 'discontinuous');
    rows.push({ name: full ? 'Conduction mode: continuous when α ≤ φ' : fwd ? 'Conduction mode: diode carries the current' : 'Conduction mode: half wave R-L', theory: md(th.cont), sim: md(meas.cont), unit: 'flag', err: th.cont === meas.cont ? 0 : 100, pass: th.cont === meas.cont });
    if (!th.cont && !fwd) row('Extinction angle β from sin(β − φ) = sin(α − φ)e^(−(β − α)/tan φ)', th.beta, meas.beta, '°', 180);
  }
  // Scope samples, rotated so the angle runs from 0 to 2π.
  const o = run.out, n = o.th.length; let k0 = o.th.findIndex((t) => t >= P2 - 1e-12); if (k0 < 0) k0 = n;
  const idx = [...Array(n - k0).keys()].map((j) => j + k0).concat([...Array(k0).keys()]);
  const sim = { th: idx.map((j) => (o.th[j] >= P2 - 1e-12 ? o.th[j] - P2 : o.th[j])), vo: idx.map((j) => o.vo[j]), i: idx.map((j) => o.i[j]), st: idx.map((j) => o.st[j]), T: 1 / S.f };
  sim.v = sim.th.map((t) => Vm * Math.sin(t));
  return { p, c, S, sim, meas, th, rows };
}

/** Firing angle sweep: simulated and closed form average voltage and SCR conduction angle. */
export function sweepRect(p0, n = 61, N = 1800) {
  const xs = [], vavg = [], tavg = [], cond = [], tcond = [], iavg = [];
  for (let k = 0; k < n; k++) {
    const al = (180 * k) / (n - 1), a = analyseRect({ ...p0, alpha: al }, N);
    xs.push(al); vavg.push(a.meas.vavg); tavg.push(a.th.vavg); cond.push(a.meas.cond); tcond.push(a.th.cond); iavg.push(a.meas.iavg);
  }
  return { xs, vavg, tavg, cond, tcond, iavg };
}

// ---------- IGBT against MOSFET in a hard switched leg ----------
// Datasheet points (read 19 Dec 2026). IGBT Infineon IKWH40N65EH7: VCE(sat) at 40 A, VGE 15 V: 1.4 V at 25 °C, 1.6 V
// at 175 °C; at 400 V, 40 A, RG 12.5 Ω: Eon 0.97 mJ, Eoff 0.42 mJ at 25 °C, 1.52 mJ and 0.69 mJ at 175 °C; Rth(j-c)
// 0.71 K/W. MOSFET Infineon IPW65R045C7: RDS(on) 40 mΩ typ at 25 °C, 96 mΩ at 150 °C; at 400 V, 24.9 A, RG 3.3 Ω:
// tr 14 ns, tf 7 ns; Eoss 11.7 µJ at 400 V; ID 29 A at TC 100 °C; RthJC 0.55 K/W.
// Model (our approximation): IGBT conduction VCE(sat)(Tj)·D·I with the 40 A point, VCE(sat) and Ets linear in Tj
// between 25 and 175 °C, energies scaled by (I/40 A)(V/400 V). MOSFET RDS(on)(Tj) = 40 mΩ·2.4^((Tj − 25)/125),
// conduction RDS(on)·D·I², switching ½·V·I·(tr + tf) + Eoss·V/400 V per period.
export const IGBT = { part: 'IKWH40N65EH7', Vce25: 1.4, Vce175: 1.6, Vce25max: 1.65, Eon25: 0.97e-3, Eoff25: 0.42e-3, Eon175: 1.52e-3, Eoff175: 0.69e-3, Ets25: 1.39e-3, Ets175: 2.19e-3, Iref: 40, Vref: 400, Tjmax: 175, RthJC: 0.71 };
export const MOSFET = { part: 'IPW65R045C7', Rds25: 0.04, Rds25max: 0.045, Rds150: 0.096, tr: 14e-9, tf: 7e-9, Eoss: 11.7e-6, Vref: 400, ID25: 46, ID100: 29, Tjmax: 150, RthJC: 0.55 };
const lin175 = (T) => (T - 25) / 150;
export const vceSat = (Tj) => IGBT.Vce25 + (IGBT.Vce175 - IGBT.Vce25) * lin175(Tj);
export const rdsOn = (Tj) => MOSFET.Rds25 * (MOSFET.Rds150 / MOSFET.Rds25) ** ((Tj - 25) / 125);
// Ets is linear in Tj between the datasheet totals (1.39 mJ and 2.19 mJ). The datasheet's own Eon + Eoff at 175 °C
// add to 2.21 mJ, not 2.19 mJ, so Ets is split into turn on and turn off by the interpolated Eon : Eoff ratio.
const etsRef = (Tj) => IGBT.Ets25 + (IGBT.Ets175 - IGBT.Ets25) * lin175(Tj);
const onShare = (Tj) => { const on = IGBT.Eon25 + (IGBT.Eon175 - IGBT.Eon25) * lin175(Tj), off = IGBT.Eoff25 + (IGBT.Eoff175 - IGBT.Eoff25) * lin175(Tj); return on / (on + off); };
const eonRef = (Tj) => etsRef(Tj) * onShare(Tj);
const eoffRef = (Tj) => etsRef(Tj) * (1 - onShare(Tj));
/** Ets(Tj) scaled to this current and voltage. */
export const igbtEts = (Tj, I, V) => etsRef(Tj) * (I / IGBT.Iref) * (V / IGBT.Vref);
export const mosEsw = (I, V) => 0.5 * V * I * (MOSFET.tr + MOSFET.tf) + MOSFET.Eoss * (V / MOSFET.Vref);

/** Closed form losses and the crossover frequency. */
export function theoryIGBT(p0) {
  const p = { ...DEFAULTS, ...p0, mode: 'igbt' }, V = p.Vbus, I = p.Iload, D = p.duty, f = p.fsw;
  const vce = vceSat(p.Tj), rds = rdsOn(p.Tj);
  const ig = { cond: vce * D * I, E: igbtEts(p.Tj, I, V), Eon: eonRef(p.Tj) * (I / IGBT.Iref) * (V / IGBT.Vref), Eoff: eoffRef(p.Tj) * (I / IGBT.Iref) * (V / IGBT.Vref), vce };
  const mo = { cond: rds * D * I * I, E: mosEsw(I, V), Eon: 0.5 * V * I * MOSFET.tr + MOSFET.Eoss * (V / MOSFET.Vref), Eoff: 0.5 * V * I * MOSFET.tf, rds };
  [ig, mo].forEach((d, k) => { d.sw = d.E * f; d.tot = d.cond + d.sw; d.dT = d.tot * (k ? MOSFET.RthJC : IGBT.RthJC); });
  const num = ig.cond - mo.cond, den = mo.E - ig.E, fx = den !== 0 ? num / den : NaN;
  const fstar = Number.isFinite(fx) && fx > 0 ? fx : NaN;
  // Below f* the device with the lower conduction loss wins; with no crossover one device is lower at every frequency.
  const lowBelow = Number.isFinite(fstar) ? (ig.cond < mo.cond ? 'igbt' : 'mos') : ig.tot <= mo.tot ? 'igbt' : 'mos';
  const iCross = vce / rds; // conduction break even: VCE(sat)·I = RDS(on)·I²
  const pout = D * V * I;
  return { p, igbt: ig, mos: mo, fstar, lowBelow, iCross, pout };
}

/** Piecewise linear switching period for one device: segments [t0, t1, v0, v1, i0, i1, kind], kind c = conduction,
 *  s = switching, o = off. Edge lengths: IGBT t = 2E/(V·I) for each edge (fixed by the datasheet energies), MOSFET tr
 *  and tf. Each edge spends half its time on the current ramp at full voltage and half on the voltage ramp at full
 *  current, so it integrates to ½·V·I·t. The MOSFET's Coss discharge is a constant extra channel current during the
 *  turn on voltage fall, sized so it adds Eoss·V/400 V. */
export function waveform(p0, dev, f = undefined) {
  const p = { ...DEFAULTS, ...p0 }, V = p.Vbus, I = p.Iload, T = 1 / (f ?? p.fsw), DT = p.duty * T;
  let ton, toff, von, ic = 0;
  if (dev === 'igbt') { ton = (2 * eonRef(p.Tj)) / (IGBT.Vref * IGBT.Iref); toff = (2 * eoffRef(p.Tj)) / (IGBT.Vref * IGBT.Iref); von = vceSat(p.Tj); }
  else { ton = MOSFET.tr; toff = MOSFET.tf; von = rdsOn(p.Tj) * I; ic = (4 * MOSFET.Eoss) / (MOSFET.Vref * MOSFET.tr); }
  const a = ton / 2, b = toff / 2, t1 = ton + DT;
  return { T, ton, toff, von, ic, DT, segs: [
    [0, a, V, V, 0, I, 's'], [a, ton, V, 0, I + ic, I + ic, 's'], [ton, t1, von, von, I, I, 'c'],
    [t1, t1 + b, 0, V, I, I, 's'], [t1 + b, t1 + toff, V, V, I, 0, 's'], [t1 + toff, T, V, V, 0, 0, 'o'],
  ] };
}

/** Numerical integral of v·i over one period: composite Simpson on a grid that is dense on every edge (each segment
 *  gets its own 32 subintervals, so a 7 ns edge is resolved to 0.1 ns). Returns energies split by kind. */
export function integrateWave(w) {
  const E = { c: 0, s: 0, o: 0 };
  for (const [t0, t1, v0, v1, i0, i1, kind] of w.segs) {
    const h = t1 - t0; if (!(h > 0)) continue;
    const n = 32, dh = h / n, pw = (x) => { const u = (x - t0) / h; return (v0 + (v1 - v0) * u) * (i0 + (i1 - i0) * u); };
    let s = pw(t0) + pw(t1); for (let k = 1; k < n; k++) s += (k % 2 ? 4 : 2) * pw(t0 + k * dh);
    E[kind] += (s * dh) / 3;
  }
  return E;
}

const simLoss = (p, dev, f) => { const w = waveform(p, dev, f), E = integrateWave(w), fr = 1 / w.T; return { cond: E.c * fr, sw: E.s * fr, off: E.o * fr, tot: (E.c + E.s + E.o) * fr }; };

/** Lab analysis for the IGBT against MOSFET mode. */
export function analyseIGBT(p0) {
  const p = { ...DEFAULTS, ...p0, mode: 'igbt' }, th = theoryIGBT(p);
  const sim = { igbt: simLoss(p, 'igbt'), mos: simLoss(p, 'mos') };
  sim.igbt.dT = sim.igbt.tot * IGBT.RthJC; sim.mos.dT = sim.mos.tot * MOSFET.RthJC;
  // Crossover by bisection on the integrated totals, on a log frequency scale from 1 mHz to 1 GHz.
  const d = (f) => simLoss(p, 'igbt', f).tot - simLoss(p, 'mos', f).tot;
  let lo = -3, hi = 9, dlo = d(10 ** lo), dhi = d(10 ** hi), fstar = NaN;
  if (Math.sign(dlo) !== Math.sign(dhi) && dlo !== 0) {
    for (let k = 0; k < 100; k++) { const m = (lo + hi) / 2, dm = d(10 ** m); if (Math.sign(dm) === Math.sign(dlo)) { lo = m; dlo = dm; } else hi = m; }
    fstar = 10 ** ((lo + hi) / 2);
  }
  sim.fstar = fstar;
  const rows = [];
  const row = (name, theory, s, unit, ref = Math.abs(theory), tol = 0.001) => { const err = (Math.abs(s - theory) / Math.max(1e-15, ref)) * 100; rows.push({ name, theory, sim: s, unit, err, pass: err <= tol }); };
  const ref = Math.max(th.igbt.tot, th.mos.tot);
  row('IGBT conduction VCE(sat)·D·I', th.igbt.cond, sim.igbt.cond, 'W', ref);
  row('IGBT switching Ets·(I/40 A)(V/400 V)·fsw', th.igbt.sw, sim.igbt.sw, 'W', ref);
  row('IGBT total loss', th.igbt.tot, sim.igbt.tot, 'W', ref);
  row('MOSFET conduction RDS(on)·D·I²', th.mos.cond, sim.mos.cond, 'W', ref);
  row('MOSFET switching (½VI(tr + tf) + Eoss)·fsw', th.mos.sw, sim.mos.sw, 'W', ref);
  row('MOSFET total loss', th.mos.tot, sim.mos.tot, 'W', ref);
  const has = (x) => (Number.isFinite(x) ? 'yes' : 'no');
  if (Number.isFinite(th.fstar) && Number.isFinite(fstar)) row('Crossover f* = ΔPcond/ΔEsw', th.fstar, fstar, 'Hz', th.fstar, 0.001);
  else rows.push({ name: 'Crossover frequency exists', theory: has(th.fstar), sim: has(fstar), unit: 'flag', err: has(th.fstar) === has(fstar) ? 0 : 100, pass: has(th.fstar) === has(fstar) });
  return { p, th, sim, rows, wI: waveform(p, 'igbt'), wM: waveform(p, 'mos') };
}

/** Value of a piecewise linear waveform at time t: v, i and p. */
export function waveAt(w, t) {
  for (const [t0, t1, v0, v1, i0, i1] of w.segs) if (t >= t0 && t <= t1 && t1 > t0) { const u = (t - t0) / (t1 - t0), v = v0 + (v1 - v0) * u, i = i0 + (i1 - i0) * u; return { v, i, p: v * i }; }
  return { v: w.segs[0][2], i: 0, p: 0 };
}

/** Sweeps for the IGBT sweep tab: total loss against fsw (log, 1 to 200 kHz) and against load current (0 to 40 A). */
export function sweepIGBT(p0, n = 49) {
  const p = { ...DEFAULTS, ...p0, mode: 'igbt' }, f = [], ti = [], tm = [], si = [], sm = [], cur = [], ci = [], cm = [], csi = [], csm = [];
  for (let k = 0; k < n; k++) {
    const fx = 10 ** (3 + (Math.log10(200) * k) / (n - 1)), t = theoryIGBT({ ...p, fsw: fx });
    f.push(fx); ti.push(t.igbt.tot); tm.push(t.mos.tot); si.push(simLoss(p, 'igbt', fx).tot); sm.push(simLoss(p, 'mos', fx).tot);
  }
  for (let k = 0; k <= 40; k++) {
    const I = k, q = { ...p, Iload: I }, t = theoryIGBT(q);
    cur.push(I); ci.push(t.igbt.tot); cm.push(t.mos.tot); csi.push(simLoss(q, 'igbt').tot); csm.push(simLoss(q, 'mos').tot);
  }
  return { f, ti, tm, si, sm, cur, ci, cm, csi, csm };
}

/** Mode dispatcher, so new modes plug in without changing the lab component's flow. */
export const ANALYSE = { dc: analyseDC, ac: analyseAC, rect: analyseRect, igbt: analyseIGBT };
export const analyse = (p) => (ANALYSE[p.mode] ?? analyseDC)(p);
