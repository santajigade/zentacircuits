// Reverse polarity protection: the engine behind the design walkthrough /designs/reverse-polarity-protection/ and its
// lab. Plain JS, no DOM, shared with scripts/test-sims.mjs, the figure script and the design file generator.
//
// Parts and every datasheet number come from the manufacturers' datasheets named in the design page:
//   Q1  Vishay SQD90P04-9m4L, P-channel, -40 V (vishay.com/docs/66743/sqd90p04-9m4l.pdf)
//   D1  Nexperia BZX84-C12, 12 V Zener (assets.nexperia.com/documents/data-sheet/BZX84_SER.pdf)
//   1N5822 Schottky (vishay.com/docs/88526/1n5820.pdf) and 1N5400 rectifier (vishay.com/docs/88516/1n5400.pdf)
// Model assumptions (stated on the page and in the lab note):
//   - RDS(on) between the two datasheet gate drive points (-4.5 V and -10 V) is interpolated linearly; below -4.5 V it
//     follows 1 / (|VGS| - Vth), matched at -4.5 V. Above -10 V the -10 V value is used (no credit for extra drive).
//   - RDS(on) against junction temperature is linear through the datasheet points: x1 at 25 °C, x(14.7/9.4) at 125 °C,
//     x(17.8/9.4) at 175 °C, and extrapolated on the first slope below 25 °C.
//   - Diodes: the datasheet maximum VF at 3 A and 25 °C, a log law with n = 2 for other currents, and -1.9 mV/K
//     (Nexperia's figure for a recovery rectifier) for temperature.
//   - The gate capacitance is taken as Qg / 10 V, so the gate charges through R1 with tau = R1 · Qg / 10 V.
//   - With no protection, the reversed load conducts through its ESD and body diodes: 0.7 V plus an assumed 0.1 Ω of
//     battery, wiring and diode resistance.

export const Q1 = {
  ref: 'Q1', part: 'SQD90P04-9m4L', mfr: 'Vishay', pkg: 'TO-252 (DPAK)', vds: 40, vgsMax: 20,
  rTyp10: 7.5e-3, rMax10: 9.4e-3, rTyp45: 13e-3, rMax45: 16e-3,
  hot125: 14.7 / 9.4, hot175: 17.8 / 9.4, vthMin: 1.5, vthMax: 2.5, vthTyp: 2.0, vsd: 0.95, rthJA: 50, tjMax: 175, qg: 103e-9,
};
export const Q1_ALT = { part: 'DMP4015SK3 (DMP4015SK3Q for vehicles)', mfr: 'Diodes Incorporated', vds: 40, vgsMax: 25, rMax10: 11e-3, rMax45: 15e-3, rthJA: 36, tjMax: 150 };
export const D1 = { ref: 'D1', part: 'BZX84-C12', mfr: 'Nexperia', pkg: 'SOT23', vzMin: 11.4, vzNom: 12, vzMax: 12.7, ptot: 0.25, vf: 0.9, rth: 500 };
export const DIODES = {
  rect: { part: '1N5400', mfr: 'Vishay', vf3: 1.2, rth: 20, tjMax: 150, ir25: 5e-6, irHot: 500e-6, tHot: 150 },
  schottky: { part: '1N5822', mfr: 'Vishay', vf3: 0.525, rth: 40, tjMax: 125, ir25: 2e-3, irHot: 20e-3, tHot: 100 },
};
export const TC_DIODE = -1.9e-3;      // V/K
export const N_VT = 2 * 0.025852;     // n = 2 at 300 K
export const R_PATH = 0.1;            // Ω, assumed reverse path with no protection
export const V_ESD = 0.7;             // V, assumed ESD / body diode drop of the reversed load
export const C_GATE = Q1.qg / 10;     // F, effective gate capacitance from Qg at 10 V
export const SPEC = { vinMin: 9, vinMax: 16, vRev: -16, iLoad: 3, taMin: -40, taMax: 85, dropMax: 0.1, loadDump: 35 };
export const R1_LIST = [1000, 2200, 4700, 10000, 22000, 47000, 100000];
export const R1_CHOSEN = 10000;
export const MODES = ['none', 'rect', 'schottky', 'pmos'];
export const MODE_NAME = { none: 'No protection', rect: '1N5400 diode', schottky: '1N5822 Schottky', pmos: 'P-MOSFET' };
export const DEFAULTS = { mode: 'pmos', vin: 12, il: 3, ta: 25, r1: R1_CHOSEN, worst: false };

/** RDS(on) temperature factor, 1 at 25 °C. */
export function kT(tj) {
  return tj <= 125 ? 1 + (Q1.hot125 - 1) * (tj - 25) / 100 : Q1.hot125 + (Q1.hot175 - Q1.hot125) * (tj - 125) / 50;
}
/** RDS(on) at 25 °C for a gate drive |VGS| (volts, positive). Infinity below the threshold. */
export function rds25(vgs, worst = false) {
  const r10 = worst ? Q1.rMax10 : Q1.rTyp10, r45 = worst ? Q1.rMax45 : Q1.rTyp45, vth = worst ? Q1.vthMax : Q1.vthTyp;
  if (vgs >= 10) return r10;
  if (vgs >= 4.5) return r45 + (r10 - r45) * (vgs - 4.5) / 5.5;
  if (vgs > vth) return r45 * (4.5 - vth) / (vgs - vth);
  return Infinity;
}
export const vthOf = (worst) => (worst ? Q1.vthMax : Q1.vthTyp);
/** Steady gate drive |VGS| with the Zener clamp. */
export const gateDrive = (vin, vz) => (vin > 0 ? Math.min(vin, vz) : 0);
/** Diode forward drop at current i and junction temperature tj. */
export function diodeDrop(d, i, tj) { return Math.max(0.05, d.vf3 + N_VT * Math.log(Math.max(i, 1e-6) / 3) + TC_DIODE * (tj - 25)); }
/** Diode reverse current bound: log interpolation between the two datasheet points (at rated reverse voltage). */
export function diodeLeak(d, ta) { return d.ir25 * Math.pow(d.irHot / d.ir25, Math.max(0, ta - 25) / (d.tHot - 25)); }

/** Steady state of the protection stage. p: { mode, vin, il, ta, r1, worst, vz? } */
export function steady(p) {
  const vz = p.vz ?? (p.worst ? D1.vzMin : D1.vzNom);
  const out = { vin: p.vin, il: p.il, ta: p.ta, mode: p.mode, vz, drop: 0, vout: 0, iin: 0, P: 0, tj: p.ta, vgs: 0, rds: NaN, iz: 0, pz: 0, state: '', leak: 0, iters: 0 };
  if (p.vin <= 0) {
    const v = -p.vin;
    if (p.mode === 'none') {
      out.iin = v > V_ESD ? -(v - V_ESD) / R_PATH : 0;
      out.vout = -Math.min(v, V_ESD);
      out.P = -out.iin * v;
      out.state = v > V_ESD ? 'Reverse current flows' : 'Off';
    } else if (p.mode === 'pmos') {
      out.vgs = 0; // drain (battery side) is negative: the body diode is reverse biased, the load and gate sit near 0 V, so VGS is about 0 and the channel stays off
      out.state = v > 0 ? 'Blocked' : 'Off';
    } else {
      out.leak = v > 0 ? diodeLeak(DIODES[p.mode], p.ta) : 0;
      out.iin = -out.leak;
      out.state = v > 0 ? 'Blocked' : 'Off';
    }
    return out;
  }
  if (p.mode === 'pmos' && p.vin > vz) { out.iz = (p.vin - vz) / p.r1; out.pz = out.iz * vz; }
  if (p.mode === 'none') { out.vout = p.vin; out.iin = p.il; out.state = 'Connected'; return out; }
  let tj = p.ta, drop = 0;
  for (let k = 0; k < 200; k++) {
    if (p.mode === 'pmos') {
      out.vgs = -gateDrive(p.vin, vz);
      const r = rds25(-out.vgs, p.worst);
      drop = Number.isFinite(r) ? p.il * r * kT(tj) : Q1.vsd;
      out.rds = Number.isFinite(r) ? r * kT(tj) : Infinity;
    } else drop = diodeDrop(DIODES[p.mode], p.il, tj);
    const tn = p.ta + p.il * drop * (p.mode === 'pmos' ? Q1.rthJA : DIODES[p.mode].rth);
    out.iters = k + 1;
    if (Math.abs(tn - tj) < 1e-9) { tj = tn; break; }
    tj = tn;
  }
  if (p.vin <= drop) { out.state = 'Input too low'; out.drop = p.vin; out.vout = 0; out.iin = 0; out.tj = p.ta; return out; }
  Object.assign(out, { drop, tj, vout: p.vin - drop, iin: p.il, P: p.il * drop });
  out.state = p.mode === 'pmos' && !Number.isFinite(out.rds) ? 'Body diode only' : 'Conducting';
  return out;
}

/** Closed form junction temperature (used as the theory column). Linear models make tj = ta + a (b + s (tj - 25)). */
export function tjTheory(p) {
  if (p.mode === 'pmos') {
    const vz = p.vz ?? (p.worst ? D1.vzMin : D1.vzNom), r = rds25(gateDrive(p.vin, vz), p.worst);
    if (!Number.isFinite(r)) return NaN;
    const a = p.il * p.il * r * Q1.rthJA, s = (Q1.hot125 - 1) / 100;
    const tj = (p.ta + a * (1 - 25 * s)) / (1 - a * s);
    return tj <= 125 ? tj : NaN;
  }
  if (p.mode === 'none') return p.ta;
  const d = DIODES[p.mode], d0 = d.vf3 + N_VT * Math.log(p.il / 3), a = p.il * d.rth;
  return (p.ta + a * (d0 - 25 * TC_DIODE)) / (1 - a * TC_DIODE);
}

const STEPS = [1, 2, 5];
export function stepUp(x) { const e = Math.floor(Math.log10(x)); for (const k of [e, e + 1]) for (const s of STEPS) if (s * 10 ** k >= x * (1 - 1e-12)) return s * 10 ** k; return 10 ** (e + 1); }

/** Time view: the battery is connected reversed (|vin|), then the right way round. Exact exponential gate charging. */
export function timeSim(p, N = 2000) {
  const V = Math.max(Math.abs(p.vin), 0.5), vz = p.vz ?? (p.worst ? D1.vzMin : D1.vzNom), tau = p.r1 * C_GATE;
  const T = stepUp(p.mode === 'pmos' ? 2 * (1e-3 + 12 * tau) : 2e-3), t0 = T / 2, dt = T / N;
  const ss = steady({ ...p, vin: V }), rev = steady({ ...p, vin: -V });
  const t = new Float64Array(N + 1), vin = new Float64Array(N + 1), vout = new Float64Array(N + 1), iin = new Float64Array(N + 1), vsg = new Float64Array(N + 1);
  const target = Math.min(V, vz), vth = vthOf(p.worst);
  let g = 0, ton = NaN;
  for (let k = 0; k <= N; k++) {
    const tk = k * dt; t[k] = tk;
    if (tk < t0) { vin[k] = -V; vout[k] = rev.vout; iin[k] = rev.iin; vsg[k] = p.mode === 'pmos' ? -rev.vgs : 0; continue; }
    vin[k] = V;
    if (p.mode !== 'pmos') { vout[k] = ss.vout; iin[k] = ss.iin; continue; }
    // When the battery goes on, the body diode lifts the source; Cgs carries the gate with it (VSG = 0), then the gate
    // discharges to ground through R1, so VSG rises toward the battery voltage, clamped by the Zener.
    const gp = g, tp = k > 0 ? t[k - 1] : 0;
    if (k > 0 && tp >= t0) g = target + (g - target) * Math.exp(-dt / tau);
    else g = target + (0 - target) * Math.exp(-(tk - t0) / tau);
    g = Math.min(g, vz);
    vsg[k] = g;
    const r = rds25(g, p.worst);
    const on = Number.isFinite(r) && g > vth;
    // Exact crossing time of Vth inside the step, from the exponential between the two samples.
    if (on && !Number.isFinite(ton)) ton = k > 0 && tp >= t0 && gp < vth ? tp - t0 + tau * Math.log((gp - target) / (vth - target)) : tk - t0;
    const drop = on ? Math.min(Q1.vsd, p.il * r * kT(ss.tj)) : Q1.vsd;
    vout[k] = V > drop ? V - drop : 0; iin[k] = V > drop ? p.il : 0;
  }
  return { t, vin, vout, iin, vsg, N, T, t0, dt, tau, ton, ss, rev, V };
}

/** Theory vs simulated rows for the lab. */
export function theoryRows(p, sim) {
  const rows = [], add = (name, theory, simv, unit, tol, note) => rows.push(note ? { name, sim: simv, unit, note } : { name, theory, sim: simv, unit, err: Math.abs(simv - theory) / Math.max(Math.abs(theory), 1e-12) * 100, pass: Math.abs(simv - theory) <= tol });
  const V = sim.V, last = sim.N;
  if (p.mode === 'none') {
    const th = V > V_ESD ? -(V - V_ESD) / R_PATH : 0;
    add('Reverse current, (|V| − 0.7 V) / 0.1 Ω', th, sim.iin[0], 'A', 1e-9 * Math.max(1, Math.abs(th)));
    add('Load voltage when connected', V, sim.vout[last], 'V', 1e-9);
    return rows;
  }
  if (p.mode === 'pmos') {
    const vth = vthOf(p.worst), target = Math.min(V, sim.ss.vz);
    if (target > vth + 0.05) {
      const th = sim.tau * Math.log(target / (target - vth));
      add('Gate turn on delay, R1·C·ln(V / (V − Vth))', th, sim.ton, 's', 1e-9 * th + 1e-15);
    } else add('Gate turn on delay', 0, NaN, 's', 0, 'gate drive below Vth');
    const tjT = tjTheory({ ...p, vin: V });
    if (sim.ss.state === 'Conducting' && Number.isFinite(tjT)) {
      add('Junction temperature, closed form', tjT, sim.ss.tj, '°C', 1e-6);
      const r = rds25(target, p.worst);
      add('Drop, I × RDS(on) × k(TJ)', p.il * r * kT(tjT), V - sim.vout[last], 'V', 2e-3 * p.il * r * kT(tjT));
    } else add('Drop, I × RDS(on) × k(TJ)', 0, V - sim.vout[last], 'V', 0, sim.ss.state === 'Conducting' ? 'TJ above 125 °C' : 'channel off, body diode only');
    add('Reverse: load current', 0, sim.iin[0], 'A', 1e-12);
    return rows;
  }
  const tjT = tjTheory({ ...p, vin: V });
  if (sim.ss.state === 'Conducting') {
    add('Junction temperature, closed form', tjT, sim.ss.tj, '°C', 1e-6);
    add('Drop, VF(3 A) + n·VT·ln(I/3 A) + TC·(TJ − 25)', diodeDrop(DIODES[p.mode], p.il, tjT), V - sim.vout[last], 'V', 1e-6);
  } else add('Drop', 0, V - sim.vout[last], 'V', 0, 'input below the diode drop');
  add('Reverse leakage bound', -diodeLeak(DIODES[p.mode], p.ta), sim.iin[0], 'A', 1e-15);
  return rows;
}

/** Drop against load current (0.1 to 5 A) at the set input and ambient, typical and worst parts. */
export function dropVsCurrent(p, n = 50) {
  const I = [], typ = [], max = [];
  for (let k = 0; k <= n; k++) { const il = 0.1 + (4.9 * k) / n; I.push(il); typ.push(steady({ ...p, il, vin: Math.max(p.vin, 9), worst: false }).drop); max.push(steady({ ...p, il, vin: Math.max(p.vin, 9), worst: true }).drop); }
  return { I, typ, max };
}
/** Drop against input voltage (3 to 35 V) at the set current and ambient, typical and worst parts. */
export function dropVsInput(p, n = 64) {
  const V = [], typ = [], max = [];
  for (let k = 0; k <= n; k++) { const vin = 3 + (32 * k) / n; V.push(vin); typ.push(steady({ ...p, vin, worst: false }).drop); max.push(steady({ ...p, vin, worst: true }).drop); }
  return { V, typ, max };
}

/** Worst case corner sweep of the chosen design at 3 A: input, ambient, RDS(on) typ/max, Zener min/max. */
export function corners(il = SPEC.iLoad) {
  const out = [];
  for (const vin of [9, 12, 16]) for (const ta of [-40, 25, 85]) for (const worst of [false, true]) for (const vz of [D1.vzMin, D1.vzMax]) {
    const s = steady({ mode: 'pmos', vin, il, ta, r1: R1_CHOSEN, worst, vz });
    out.push({ vin, ta, worst, vz, drop: s.drop, tj: s.tj, P: s.P });
  }
  return out;
}

/** Gate resistor choice: Zener current and power at 16 V and the 35 V load dump, and the turn on delay at 12 V. */
export function r1Table(list = [1000, 4700, 10000, 47000, 100000]) {
  return list.map((r1) => {
    const iz16 = Math.max(0, 16 - D1.vzMin) / r1, iz35 = (SPEC.loadDump - D1.vzMin) / r1, pz35 = iz35 * D1.vzMax;
    const tau = r1 * C_GATE, ton = tau * Math.log(12 / (12 - Q1.vthTyp));
    return { r1, iz16, iz35, pz35, tz35: 85 + pz35 * D1.rth, ton, ok: pz35 < D1.ptot && 85 + pz35 * D1.rth < 150 && ton < 1e-3 };
  });
}

/** Everything the design page prints, computed once. */
export function design() {
  const typ = steady({ mode: 'pmos', vin: 12, il: 3, ta: 25, r1: R1_CHOSEN, worst: false });
  const cs = corners(), worst = cs.reduce((a, b) => (b.drop > a.drop ? b : a));
  const hot = steady({ mode: 'pmos', vin: 9, il: 3, ta: 85, r1: R1_CHOSEN, worst: true, vz: D1.vzMin });
  const rev = steady({ mode: 'pmos', vin: SPEC.vRev, il: 3, ta: 25, r1: R1_CHOSEN });
  const opts = ['rect', 'schottky', 'pmos'].map((mode) => {
    const s = steady({ mode, vin: 12, il: 3, ta: 85, r1: R1_CHOSEN, worst: true, vz: D1.vzNom });
    const tjMax = mode === 'pmos' ? Q1.tjMax : DIODES[mode].tjMax;
    return { mode, drop: s.drop, P: s.P, tj: s.tj, tjMax, ok: s.drop < SPEC.dropMax && s.tj < tjMax };
  });
  const r1s = r1Table(), r1c = r1Table([R1_CHOSEN])[0];
  const vgsDump = D1.vzMax, vgsNoZener = SPEC.loadDump;
  const results = [
    { req: 'Drop at 3 A, 12 V in, 25 °C, typical parts', target: 'under 100 mV', value: typ.drop, unit: 'V', pass: typ.drop < SPEC.dropMax },
    { req: 'Drop at 3 A, worst of 36 corners', target: 'under 100 mV', value: worst.drop, unit: 'V', pass: worst.drop < SPEC.dropMax },
    { req: 'Reverse battery −16 V: load current', target: 'none', value: Math.abs(rev.iin), unit: 'A', pass: rev.iin === 0 && rev.vgs > -Q1.vthMin },
    { req: 'Reverse battery −16 V: Q1 VDS', target: 'within 40 V', value: 16, unit: 'V', pass: 16 < Q1.vds },
    { req: 'Gate voltage at the 35 V load dump', target: 'within ±20 V', value: vgsDump, unit: 'V', pass: vgsDump < Q1.vgsMax },
    { req: 'Zener D1 power at 35 V', target: 'under 250 mW', value: r1c.pz35, unit: 'W', pass: r1c.pz35 < D1.ptot },
    { req: 'Q1 junction at 85 °C ambient, 3 A, worst case', target: 'under 175 °C', value: hot.tj, unit: '°C', pass: hot.tj < Q1.tjMax },
    { req: 'Q1 turns on after the battery is connected', target: 'under 1 ms', value: r1c.ton, unit: 's', pass: r1c.ton < 1e-3 },
  ];
  return { typ, corners: cs, worst, hot, rev, opts, r1s, r1c, vgsDump, vgsNoZener, results };
}

/** Bill of materials rows (also written to the CSV download). */
export function bom() {
  return [
    { ref: 'Q1', qty: 1, value: 'P-MOSFET, -40 V, 9.4 mΩ max', part: Q1.part, mfr: Q1.mfr, pkg: Q1.pkg, alt: 'DMP4015SK3Q (Diodes Incorporated)', notes: 'AEC-Q101. Drain to battery +, source to load +, so the body diode points from battery to load. Copper pad for heat.' },
    { ref: 'D1', qty: 1, value: '12 V Zener', part: D1.part, mfr: D1.mfr, pkg: D1.pkg, alt: 'Any 12 V Zener rated 250 mW or more', notes: 'Cathode to Q1 source (load side), anode to Q1 gate. Use an AEC-Q101 Zener of the same voltage for vehicle builds.' },
    { ref: 'R1', qty: 1, value: '10 kΩ, 1 %, 0.1 W', part: 'Generic thick film', mfr: 'Any', pkg: '0603', alt: '0805', notes: 'Q1 gate to ground.' },
  ];
}
