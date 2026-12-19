// Numeric tests: every simulator must match textbook equations before the site builds.
import { accuracy, DEFAULTS } from '../src/sim/buck.js';
const cases = [
  { name: 'Worked example 24 V to 12 V, 47 µH, 100 µF, 6 Ω', p: { ...DEFAULTS } },
  { name: '12 V to 3.3 V, 10 µH, 47 µF, 1.65 Ω, 500 kHz', p: { ...DEFAULTS, vin: 12, d: 0.275, fs: 500e3, L: 10e-6, C: 47e-6, R: 1.65 } },
  { name: '48 V, D 0.25, 100 µH, 220 µF, 4 Ω, 50 kHz', p: { ...DEFAULTS, vin: 48, d: 0.25, fs: 50e3, L: 100e-6, C: 220e-6, R: 4 } },
  { name: 'DCM: 24 V, D 0.3, 10 µH, 100 µF, 50 Ω', p: { ...DEFAULTS, d: 0.3, L: 10e-6, R: 50 } },
  { name: 'Boost 12 V to 24 V, 47 µH, 100 µF, 24 Ω, 100 kHz', p: { ...DEFAULTS, topo: 'boost', vin: 12, d: 0.5, R: 24 } },
  { name: 'Boost 5 V to 12 V, 22 µH, 220 µF, 12 Ω, 300 kHz', p: { ...DEFAULTS, topo: 'boost', vin: 5, d: 7 / 12, L: 22e-6, C: 220e-6, R: 12, fs: 300e3 } },
  { name: 'Boost DCM: 12 V, D 0.4, 4.7 µH, 100 µF, 200 Ω', p: { ...DEFAULTS, topo: 'boost', vin: 12, d: 0.4, L: 4.7e-6, R: 200 } },
  // Inverting buck-boost: Vout = -D/(1-D) Vin in CCM, D/sqrt(K) in DCM.
  { name: 'Buck-boost 12 V to -12 V, 47 µH, 100 µF, 12 Ω', p: { ...DEFAULTS, topo: 'buckboost', vin: 12, d: 0.5, R: 12 } },
  { name: 'Buck-boost 12 V to -5 V (step down), D 5/17, 22 µH, 220 µF, 5 Ω, 200 kHz', p: { ...DEFAULTS, topo: 'buckboost', vin: 12, d: 5 / 17, L: 22e-6, C: 220e-6, R: 5, fs: 200e3 } },
  { name: 'Small: buck-boost 3.3 V, D 0.2, 10 µH, 47 µF, 2 Ω, 1 MHz', p: { ...DEFAULTS, topo: 'buckboost', vin: 3.3, d: 0.2, L: 10e-6, C: 47e-6, R: 2, fs: 1e6 } },
  { name: 'Large: buck-boost 48 V, D 0.8, 1 mH, 2.2 mF, 100 Ω, 20 kHz', p: { ...DEFAULTS, topo: 'buckboost', vin: 48, d: 0.8, L: 1e-3, C: 2.2e-3, R: 100, fs: 20e3 } },
  { name: 'Buck-boost DCM: 12 V, D 0.3, 4.7 µH, 100 µF, 100 Ω', p: { ...DEFAULTS, topo: 'buckboost', vin: 12, d: 0.3, L: 4.7e-6, R: 100 } },
  { name: 'Buck-boost synchronous at light load (forced CCM)', p: { ...DEFAULTS, topo: 'buckboost', vin: 12, d: 0.4, L: 10e-6, R: 200, sync: true } },
  // Flyback: Vout = n D/(1-D) Vin with n = Ns/Np; magnetizing current referred to the primary.
  { name: 'Flyback 48 V to 12 V, n 0.25, D 0.5, 220 µH, 100 µF, 6 Ω', p: { ...DEFAULTS, topo: 'flyback', vin: 48, d: 0.5, n: 0.25, L: 220e-6, C: 100e-6, R: 6 } },
  { name: 'Flyback offline 325 V, n 0.1, D 0.27, 1 mH, 470 µF, 12 Ω, 65 kHz (DCM)', p: { ...DEFAULTS, topo: 'flyback', vin: 325, d: 12 / 44.5, n: 0.1, L: 1e-3, C: 470e-6, R: 12, fs: 65e3 } },
  { name: 'Small: flyback 12 V, n 1, D 0.2, 47 µH, 47 µF, 10 Ω, 500 kHz', p: { ...DEFAULTS, topo: 'flyback', vin: 12, d: 0.2, n: 1, L: 47e-6, C: 47e-6, R: 10, fs: 500e3 } },
  { name: 'Large: flyback 24 V, n 2, D 0.75, 1 mH, 2.2 mF, 500 Ω (144 V out)', p: { ...DEFAULTS, topo: 'flyback', vin: 24, d: 0.75, n: 2, L: 1e-3, C: 2.2e-3, R: 500, fs: 50e3 } },
  { name: 'Flyback DCM: 48 V, n 0.25, D 0.3, 22 µH, 100 µF, 20 Ω', p: { ...DEFAULTS, topo: 'flyback', vin: 48, d: 0.3, n: 0.25, L: 22e-6, R: 20 } },
];
import * as rect from '../src/sim/rectifier.js';
const R0 = rect.DEFAULTS;
const rcases = [
  { name: 'Half wave, resistive load', p: { ...R0, topo: 'half', C: 0 } },
  { name: 'Centre tap, resistive load', p: { ...R0, topo: 'ct', C: 0 } },
  { name: 'Bridge, resistive load', p: { ...R0, topo: 'bridge', C: 0 } },
  { name: 'Half wave, 4700 µF, 1 kΩ', p: { ...R0, topo: 'half', C: 4700e-6, R: 1000 } },
  { name: 'Half wave, 470 µF, 100 Ω (PIV with ripple)', p: { ...R0, topo: 'half', C: 470e-6, R: 100 } },
  { name: 'Half wave, 47 µF, 100 Ω (heavy ripple)', p: { ...R0, topo: 'half', C: 47e-6, R: 100 } },
  { name: 'Centre tap, 2200 µF, 200 Ω', p: { ...R0, topo: 'ct', C: 2200e-6, R: 200 } },
  { name: 'Bridge, 1000 µF, 100 Ω', p: { ...R0, topo: 'bridge', C: 1000e-6, R: 100 } },
  { name: 'Bridge with 9.1 V Zener regulator', p: { ...R0, C: 470e-6, zen: true, rser: 100, R: 220 } },
];
let fail = 0;
// DC-DC lab corner sweep (buck-boost and flyback modes): every slider at both ends. Outputs finite, efficiency in (0, 1],
// the output magnitude never above the ideal lossless value and the switch voltage bounded by Vin plus the reflected output.
{
  const { steadyState: steady, theory } = await import('../src/sim/buck.js');
  let bad = 0, n = 0;
  for (const topo of ['buckboost', 'flyback']) for (const vin of topo === 'flyback' ? [12, 400] : [3, 48]) for (const d of [0.05, topo === 'flyback' ? 0.8 : 0.85]) for (const fs of [10e3, 2e6])
    for (const L of topo === 'flyback' ? [10e-6, 10e-3] : [1e-6, 1e-3]) for (const C of topo === 'flyback' ? [22e-6, 2.2e-3] : [10e-6, 2.2e-3]) for (const R of [0.5, 500])
      for (const nr of topo === 'flyback' ? [0.05, 2] : [1]) for (const real of [false, true]) for (const sync of [false, true]) {
        const p = { ...DEFAULTS, topo, vin, d, fs, L, C, R, n: nr, sync, ...(real ? { rds: 0.2, vf: 1, dcr: 0.2, esr: 0.2 } : { rds: 0, vf: 0, dcr: 0, esr: 0 }) };
        const s = steady(p); n++;
        // Bounds: with a diode the output can never exceed the lossless CCM or DCM value (plus its ripple); the switch sees
        // at most Vin plus the reflected output peak and diode drop (a synchronous stage can pull the output both ways, so twice that).
        const th = Math.abs(theory({ ...p, rds: 0, vf: 0, dcr: 0, esr: 0 }).vo), vpk = Math.max(...s.rec.vo.map(Math.abs));
        const vals = [s.voAvg, s.dIL, s.iLpk, s.ripple, s.eff, s.vdsPk, s.loss.total, ...s.rec.vo, ...s.rec.iL, ...s.rec.vsw];
        const ok = vals.every(Number.isFinite) && s.eff > 0 && s.eff <= 1.0001
          && (sync || (Math.abs(s.voAvg) <= th * 1.05 + s.ripple && (topo !== 'buckboost' || s.voAvg <= 1e-9)))
          && s.vdsPk <= vin + (sync ? 2 : 1) * (vpk + (real ? 1 + 0.2 * Math.abs(s.iLpk) / nr : 0)) / nr + Math.abs(s.iLpk) * (real ? 0.2 : 0) + 1e-6;
        if (!ok) { bad++; console.log(`FAIL  DC-DC corner ${JSON.stringify(p)} vo ${s.voAvg} eff ${s.eff} vds ${s.vdsPk}`); }
      }
  console.log(`${bad ? 'FAIL' : 'PASS'}  DC-DC lab corner sweep (buck-boost, flyback): ${n} combinations, ${bad} bad`); fail += bad;
}
for (const c of rcases) {
  for (const r of rect.accuracy(c.p).rows) {
    console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${c.name}  ${r.name}: theory ${r.theory.toPrecision(5)} ${r.unit}, sim ${r.sim.toPrecision(5)} ${r.unit}, error ${r.err.toFixed(3)}% (limit ${r.tol}%)`);
    if (!r.pass) fail++;
  }
}
// Voltage multipliers (rectifier lab, Doubler and Full wave doubler modes): ideal diode theory at typical, small and large values.
{
  const mcases = [
    { name: 'Half wave doubler, 12 V, 1000 µF, 10 kΩ', p: { ...R0, topo: 'cw', stages: 1, C: 1e-3, R: 10000 } },
    { name: 'Half wave doubler, 12 V, 100 µF, 10 kΩ', p: { ...R0, topo: 'cw', stages: 1, C: 100e-6, R: 10000 } },
    { name: 'Small: doubler, 1 V, 10 µF, 10 kΩ, 400 Hz', p: { ...R0, topo: 'cw', stages: 1, vrms: 1, f: 400, C: 10e-6, R: 10000 } },
    { name: 'Large: doubler, 50 V, 10 mF, 10 Ω, 400 Hz', p: { ...R0, topo: 'cw', stages: 1, vrms: 50, f: 400, C: 10e-3, R: 10 } },
    { name: 'Quadrupler (2 stages), 12 V, 1000 µF, 10 kΩ', p: { ...R0, topo: 'cw', stages: 2, C: 1e-3, R: 10000 } },
    { name: 'Six times (3 stages), 12 V, 1000 µF, 10 kΩ', p: { ...R0, topo: 'cw', stages: 3, C: 1e-3, R: 10000 } },
    { name: 'Large: 8 times (4 stages), 50 V, 10 mF, 10 kΩ, 400 Hz', p: { ...R0, topo: 'cw', stages: 4, vrms: 50, f: 400, C: 10e-3, R: 10000 } },
    { name: 'Full wave doubler, 12 V, 1000 µF, 10 kΩ', p: { ...R0, topo: 'fwd', C: 1e-3, R: 10000 } },
    { name: 'Full wave doubler, 12 V, 470 µF, 1 kΩ', p: { ...R0, topo: 'fwd', C: 470e-6, R: 1000 } },
    { name: 'Small: full wave doubler, 1 V, 10 µF, 10 kΩ, 400 Hz', p: { ...R0, topo: 'fwd', vrms: 1, f: 400, C: 10e-6, R: 10000 } },
    { name: 'Large: full wave doubler, 50 V, 10 mF, 10 Ω, 400 Hz', p: { ...R0, topo: 'fwd', vrms: 50, f: 400, C: 10e-3, R: 10 } },
  ];
  for (const c of mcases) {
    const a = rect.accuracy(c.p);
    for (const r of a.rows) {
      const ok = r.pass && !r.note;
      console.log(`${ok ? 'PASS' : 'FAIL'}  ${c.name}  ${r.name}: theory ${r.theory.toPrecision(5)} ${r.unit}, sim ${r.sim.toPrecision(5)} ${r.unit}, error ${r.err.toFixed(3)}% (limit ${r.tol}%)`);
      if (!ok) fail++;
    }
  }
  // The Newton shooting must land on the same steady state as simply running the circuit for a long time.
  for (const c of [{ topo: 'cw', stages: 1 }, { topo: 'cw', stages: 2 }, { topo: 'fwd' }]) {
    const p = { ...R0, ...c, C: 100e-6, R: 2200 }, s = rect.steadyState(p), net = rect.multNet(p);
    let x = net.caps.map(() => 0);
    for (let k = 0; k < 600; k++) x = rect.multRun(p, net, x, 1).vc;
    const b = rect.multMeasure(p, rect.multRun(p, net, x, 2, true).rec), err = (Math.abs(b.vdc - s.vdc) / b.vdc) * 100, ok = err < 0.01;
    console.log(`${ok ? 'PASS' : 'FAIL'}  Multiplier ${c.topo} ${c.stages ?? ''} real diodes: shooting V dc ${s.vdc.toFixed(5)} V, 600 cycle run ${b.vdc.toFixed(5)} V, error ${err.toFixed(5)}%`);
    if (!ok) fail++;
  }
}
// Energy balance with real parts: source power = load + diodes + winding resistance (the capacitor stores no net energy over a cycle).
for (const c of [{ topo: 'bridge', C: 1e-3, R: 100 }, { topo: 'half', C: 470e-6, R: 47 }, { topo: 'ct', C: 0, R: 10 }, { topo: 'bridge', vrms: 6, vf: 0.35, C: 4.7e-3, R: 5 }]) {
  const p = { ...R0, ...c }, s = rect.steadyState(p), r = s.rec, n = Math.floor((r.t.length - 1) / 2), lo = r.t.length - 1 - n;
  let ps = 0, pr = 0;
  for (let i = lo + 1; i < r.t.length; i++) { const e = p.topo === 'half' ? r.vs[i] : Math.abs(r.vs[i]); ps += e * r.id[i]; pr += p.rs * r.id[i] ** 2; }
  ps /= n; pr /= n;
  const err = (Math.abs(ps - (s.pLoad + s.pDiode + pr)) / ps) * 100, ok = err < 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  Energy balance ${JSON.stringify(c)}: source ${ps.toFixed(4)} W, load ${s.pLoad.toFixed(4)} + diodes ${s.pDiode.toFixed(4)} + winding ${pr.toFixed(4)} W, error ${err.toFixed(3)}%`);
  if (!ok) fail++;
}
// Rectifier lab corner sweep: every circuit, every slider at both ends. Every value must stay finite and physically
// bounded, the steady state must be periodic, and every theory row must pass or be marked outside its formula range.
{
  let n = 0, bad = 0;
  const check = (p) => {
    n++;
    const Vm = p.vrms * Math.SQRT2, mult = rect.isMult(p), top = mult ? Vm * rect.multNet(p).mult : Vm;
    const a = rect.accuracy(p), s = rect.steadyState(p), su = rect.startup(p);
    let ok = a.rows.every((r) => r.pass || r.note);
    const keys = ['vs', 'vo', 'id', 'vz', 'iz', 'vr', 'pd'];
    for (const rec of [a.s.rec, s.rec, su.rec]) for (const k of keys) if (!rec[k].every(Number.isFinite)) ok = false;
    for (const rec of [s.rec, su.rec]) {
      if (!rec.vo.every((v) => Math.abs(v) <= top * (1 + 1e-6))) ok = false; // never more than the ideal no-load output
      if (!rec.vr.every((v) => v <= 2 * Vm * (1 + 1e-6))) ok = false; // no diode ever blocks more than 2Vm
      if (!rec.id.every((v) => v >= 0)) ok = false;
      if (mult && !rec.vcMax.every((v) => v <= 2 * Vm * (1 + 1e-6))) ok = false; // no capacitor holds more than 2Vm
    }
    for (const k of ['vdc', 'vrms', 'ripple', 'idAvg', 'idRms', 'idPk', 'piv', 'pLoad', 'pDiode']) if (!Number.isFinite(s[k])) ok = false;
    if (mult && (a.s.residual > 1e-5 * (1 + top) || s.residual > 1e-5 * (1 + top))) ok = false; // periodic to within 10 ppm of full scale per cycle
    if (mult && Math.abs(a.rows[0].err) > 0.5) ok = false; // charge balance: every diode carries the load current on average
    if (!ok) { bad++; console.log(`FAIL  Rectifier corner ${JSON.stringify(p)}`); }
  };
  for (const topo of ['half', 'ct', 'bridge', 'cw', 'fwd']) for (const stages of topo === 'cw' ? [1, 4] : [1]) for (const vrms of [1, 50]) for (const f of [50, 400]) for (const C of [rect.isMult({ topo }) ? 10e-6 : 0, 10e-3]) for (const R of [10, 10000]) for (const vf of [0, 1.2]) for (const rd of [0, 0.5]) for (const rs of [0, 5])
    check({ ...R0, topo, stages, vrms, f, C, R, vf, rd, rs });
  for (const topo of ['half', 'ct', 'bridge']) for (const vrms of [1, 50]) for (const C of [0, 10e-3]) for (const R of [10, 10000]) for (const vz of [3.3, 24]) for (const rz of [0.5, 50]) for (const rser of [10, 1000])
    check({ ...R0, topo, vrms, C, R, zen: true, vz, rz, rser });
  console.log(`${bad ? 'FAIL' : 'PASS'}  Rectifier lab corner sweep (rectifiers, Zener, multipliers): ${n} combinations, ${bad} bad`); fail += bad;
}
import * as rlc from '../src/sim/rlc.js';
const L0 = rlc.DEFAULTS;
const lcases = [
  { name: 'RC 1 kΩ, 1 µF', p: { ...L0, circ: 'rc', R: 1000, C: 1e-6 } },
  { name: 'RC low pass, 1 kHz sine', p: { ...L0, circ: 'rc', R: 1000, C: 1e-6, src: 'sine' } },
  { name: 'RL 100 Ω, 10 mH', p: { ...L0, circ: 'rl', R: 100, L: 10e-3 } },
  { name: 'RL high pass, sine, inductor voltage', p: { ...L0, circ: 'rl', R: 1000, L: 1e-3, src: 'sine', fsrc: 100000, out: 'vL' } },
  { name: 'RLC Q = 10', p: { ...L0, R: 10 } },
  { name: 'RLC Q = 1', p: { ...L0, R: 100 } },
  { name: 'RLC critically damped', p: { ...L0, R: 200 } },
  { name: 'RLC overdamped', p: { ...L0, R: 500 } },
  { name: 'RLC at resonance, sine, current', p: { ...L0, R: 10, src: 'sine', fsrc: 1591.549, out: 'i' } },
  { name: 'RLC, sine, inductor voltage', p: { ...L0, R: 50, src: 'sine', fsrc: 2000, out: 'vL' } },
  { name: 'RC high pass, sine at fc, V R', p: { ...L0, circ: 'rc', R: 1000, C: 100e-9, src: 'sine', fsrc: 1591.549, out: 'vR' } },
  { name: 'RC low pass, sine 5 kHz, V C', p: { ...L0, circ: 'rc', R: 1000, C: 100e-9, src: 'sine', fsrc: 5000, out: 'vC' } },
  { name: 'RL high pass, sine, V L', p: { ...L0, circ: 'rl', R: 100, L: 10e-3, src: 'sine', fsrc: 500, out: 'vL' } },
  { name: 'RLC band pass, sine at f0, V R', p: { ...L0, R: 20, src: 'sine', fsrc: 1591.549, out: 'vR' } },
  { name: 'RLC band pass Q = 1, sine 5 kHz, V R', p: { ...L0, R: 100, src: 'sine', fsrc: 5000, out: 'vR' } },
  { name: 'Stiff: RLC R = 1 MΩ, sine at 1.59 kHz, V R', p: { ...L0, R: 1e6, src: 'sine', fsrc: 1591.549, out: 'vR' } },
  { name: 'Stiff: RC τ = 1 ns, sine 10 Hz', p: { ...L0, circ: 'rc', R: 1, C: 1e-9, src: 'sine', fsrc: 10, out: 'vR' } },
  { name: 'Stiff: RL τ = 1 ps, sine 100 kHz', p: { ...L0, circ: 'rl', R: 1e6, L: 1e-6, src: 'sine', fsrc: 100000, out: 'vL' } },
];
for (const c of lcases) {
  for (const r of rlc.accuracy(c.p).rows) {
    console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${c.name}  ${r.name}: theory ${r.theory.toPrecision(6)} ${r.unit}, sim ${r.sim.toPrecision(6)} ${r.unit}, error ${r.err.toFixed(4)}% (limit ${r.tol}%)`);
    if (!r.pass) fail++;
  }
}
// Every corner of the RLC lab's sliders, every circuit and source: the time response must stay finite and bounded.
{
  const Rs = [1, 1e6], Ls = [1e-6, 1], Cs = [1e-9, 1e-3], fs = [10, 100000];
  let n = 0, bad = 0;
  for (const circ of ['rc', 'rl', 'rlc']) for (const src of ['step', 'square', 'sine']) for (const R of Rs) for (const L of Ls) for (const C of Cs) for (const fsrc of fs) for (const rest of [false, true]) {
    const p = { ...L0, circ, src, R, L, C, fsrc, rest }, rec = rlc.timeResponse(p).rec; n++;
    // A passive RLC circuit can at most double a step (overshoot below 100%) and Q times a sine at resonance.
    const lim = 2.01 * p.V * Math.max(1, rlc.params(p).Q || 1) + 1e-9;
    const ok = ['vs', 'vC', 'vR', 'vL', 'i'].every((k) => rec[k].every((v) => Number.isFinite(v) && (k === 'i' || Math.abs(v) <= lim)));
    if (!ok) { bad++; console.log(`FAIL  RLC corner ${circ} ${src} R=${R} L=${L} C=${C} f=${fsrc} rest=${rest}: non finite or out of range value`); }
  }
  console.log(`${bad ? 'FAIL' : 'PASS'}  RLC lab corner sweep: ${n} combinations, ${bad} bad`); fail += bad;
}
// Relay coil mode of the RLC lab: theory rows at typical, small and large coils for every clamp, the whole waveform
// against the closed form written out here independently, then a corner sweep over every relay slider extreme.
{
  const RD = { ...L0, circ: 'relay', ...rlc.RELAY_DEFAULTS };
  const rcases = [
    { name: 'Omron G2R 12 V coil (275 Ω, 1.15 H)', p: { ...RD } },
    { name: 'Omron G2R 12 V coil, armature closed L (2.29 H)', p: { ...RD, Lc: 2.29 } },
    { name: 'Omron G5LE 5 V coil (63 Ω) at 5 V, 75 % / 10 %', p: { ...RD, V: 5, Vnom: 5, Rc: 63, Lc: 0.2, pull: 75, rel: 10 } },
    { name: 'Small: 3 V coil, 22.5 Ω, 10 mH', p: { ...RD, V: 3, Vnom: 3, Rc: 22.5, Lc: 0.01 } },
    { name: 'Large: 24 V coil 5.76 kΩ, 8.55 H driven at 20 V', p: { ...RD, V: 20, Vnom: 24, Rc: 5760, Lc: 8.55, pull: 50, rel: 5 } },
    { name: 'Overdriven: 5 V coil at 9 V', p: { ...RD, V: 9, Vnom: 5, Rc: 63, Lc: 0.2 } },
    { name: 'Under driven: 12 V coil at 5 V (never pulls in)', p: { ...RD, V: 5 } },
  ];
  let bad = 0, n = 0;
  for (const c of rcases) for (const clamp of Object.keys(rlc.CLAMPS)) {
    const p = { ...c.p, clamp }, a = rlc.accuracy(p);
    for (const r of a.rows) {
      n++; if (!r.pass) { bad++; console.log(`FAIL  Relay ${c.name} (${clamp}) ${r.name}: theory ${r.theory} sim ${r.sim}`); }
    }
    // Independent closed form at every sample: on i = (V/R)(1 − e^(−t/τ)); off i = (I0 + Vc/R) e^(−(t − Ton)/τ) − Vc/R, floored at 0.
    const { rec } = rlc.relayResponse(p), tau = p.Lc / p.Rc, Vc = clamp === 'diode' ? p.Vf : clamp === 'dz' ? p.Vf + p.Vz : p.Vbr - p.V, Ton = rec.t[rec.t.length - 1] / 2;
    const I0 = (p.V / p.Rc) * (1 - Math.exp(-Ton / tau));
    const exact = (t) => (t <= Ton ? (p.V / p.Rc) * (1 - Math.exp(-t / tau)) : Math.max(0, (I0 + Vc / p.Rc) * Math.exp(-(t - Ton) / tau) - Vc / p.Rc));
    const worst = Math.max(...rec.t.map((t, k) => Math.abs(rec.i[k] - exact(t))));
    n++; if (worst > 1e-9 * (p.V / p.Rc)) { bad++; console.log(`FAIL  Relay ${c.name} (${clamp}): waveform off the closed form by ${worst} A`); }
    // Pulled in exactly when the final current exceeds the pull-in current.
    n++; if (a.th.pulled !== (p.V > (p.pull / 100) * p.Vnom * 1.0001)) { bad++; console.log(`FAIL  Relay ${c.name} (${clamp}): pull-in flag ${a.th.pulled}`); }
    // Energy balance: clamp energy plus coil resistance loss during the decay equals ½ L I0².
    let er = 0; const tt = rec.t, ii = rec.i;
    for (let k = 1; k < tt.length; k++) if (tt[k - 1] >= Ton) er += 0.5 * p.Rc * (ii[k] ** 2 + ii[k - 1] ** 2) * (tt[k] - tt[k - 1]);
    n++; if (Math.abs(er + a.th.Eclamp - 0.5 * p.Lc * I0 * I0) > 0.01 * 0.5 * p.Lc * I0 * I0) { bad++; console.log(`FAIL  Relay ${c.name} (${clamp}): energy balance ${er} + ${a.th.Eclamp} vs ${0.5 * p.Lc * I0 * I0}`); }
  }
  // A faster clamp always releases sooner: none (40 V switch) faster than diode + Zener 15 V, faster than a diode.
  { const t = (clamp) => rlc.relayTheory({ ...RD, clamp }).trel; n++; if (!(t('none') < t('dz') && t('dz') < t('diode'))) { bad++; console.log('FAIL  Relay release order of clamps'); } }
  console.log(`${bad ? 'FAIL' : 'PASS'}  Relay coil mode: ${rcases.length} coils x 3 clamps, ${n} checks (theory rows, closed form waveform, energy balance)`); fail += bad;
  // Corner sweep over every relay slider extreme: finite values, current between 0 and V/R, switch voltage between 0 and V + Vc.
  const L = rlc.RELAY_LISTS, G = rlc.RELAY_RANGES, ends = (l) => [l[0], l[l.length - 1]];
  let m = 0, cb = 0;
  for (const clamp of Object.keys(rlc.CLAMPS)) for (const V of G.V) for (const Vnom of ends(L.Vnom)) for (const Rc of ends(L.Rc)) for (const Lc of ends(L.Lc))
    for (const pull of G.pull) for (const rel of G.rel) for (const Vf of G.Vf) for (const Vz of G.Vz) for (const Vbr of G.Vbr) {
      const p = { ...RD, clamp, V, Vnom, Rc, Lc, pull, rel, Vf, Vz, Vbr }; m++;
      const a = rlc.accuracy(p), { rec } = rlc.relayResponse(p), Vc = rlc.relayClampV(p), If = V / Rc;
      const ok = rec.i.every((x) => Number.isFinite(x) && x >= 0 && x <= If * (1 + 1e-12)) && rec.vsw.every((x) => Number.isFinite(x) && x >= 0 && x <= V + Vc + 1e-9)
        && a.rows.every((r) => r.pass) && [a.th.Eclamp, a.th.t0, a.th.Vpk].every(Number.isFinite) && a.th.Eclamp <= a.th.Estored * (1 + 1e-9);
      if (!ok) { cb++; if (cb < 10) console.log(`FAIL  Relay corner ${JSON.stringify(p)}: ${a.rows.filter((r) => !r.pass).map((r) => `${r.name} ${r.theory} vs ${r.sim}`).join('; ')}`); }
    }
  console.log(`${cb ? 'FAIL' : 'PASS'}  Relay coil corner sweep: ${m} combinations, ${cb} bad`); fail += cb;
}
import * as dc from '../src/sim/dc.js';
{
  const D0 = dc.DEFAULTS;
  const dcases = [
    { name: 'Ohm 12 V, 1 kΩ', p: { ...D0, mode: 'ohm' } },
    { name: 'Ohm small: 1 V, 1 MΩ (1 µA)', p: { ...D0, mode: 'ohm', V: 1, R1: 1e6 } },
    { name: 'Ohm large: 30 V, 10 Ω (3 A, 90 W)', p: { ...D0, mode: 'ohm', V: 30, R1: 10 } },
    { name: 'Divider 12 V, 5.6 kΩ / 3.9 kΩ', p: { ...D0, mode: 'divider', R1: 5600, R2: 3900 } },
    { name: 'Divider 5 V to 3.3 V, 1.8 kΩ / 3.3 kΩ', p: { ...D0, mode: 'divider', V: 5, R1: 1800, R2: 3300 } },
    { name: 'Divider loaded, 100 kΩ / 100 kΩ, 10 kΩ load', p: { ...D0, mode: 'divider', R1: 1e5, R2: 1e5, load: true, RL: 1e4 } },
    { name: 'Divider with 10 MΩ meter, 1 MΩ / 1 MΩ', p: { ...D0, mode: 'divider', R1: 1e6, R2: 1e6, meter: true } },
    { name: 'Divider extreme ratio 1 MΩ / 10 Ω, loaded', p: { ...D0, mode: 'divider', V: 30, R1: 1e6, R2: 10, load: true, RL: 10, meter: true } },
    { name: 'Series 1 k + 2.2 k + 3.3 k', p: { ...D0, mode: 'series', topo: 'series' } },
    { name: 'Series 10 Ω + 1 MΩ + 10 Ω', p: { ...D0, mode: 'series', topo: 'series', R1: 10, R2: 1e6, R3: 10 } },
    { name: 'Parallel 1 k ‖ 2.2 k ‖ 3.3 k', p: { ...D0, mode: 'series', topo: 'parallel' } },
    { name: 'Parallel 10 Ω ‖ 1 MΩ ‖ 1 MΩ', p: { ...D0, mode: 'series', topo: 'parallel', R1: 10, R2: 1e6, R3: 1e6, V: 30 } },
    { name: 'Mixed 1 k + 2.2 k ‖ 3.3 k', p: { ...D0, mode: 'series', topo: 'mixed' } },
    { name: 'Mixed 1 MΩ + 10 Ω ‖ 1 MΩ', p: { ...D0, mode: 'series', topo: 'mixed', R1: 1e6, R2: 10, R3: 1e6, V: 1 } },
  ];
  for (const c of dcases) for (const r of dc.accuracy(c.p).rows) {
    console.log(`${r.pass ? 'PASS' : 'FAIL'}  DC ${c.name}  ${r.name}: theory ${r.theory.toPrecision(6)} ${r.unit}, sim ${r.sim.toPrecision(6)} ${r.unit}, error ${r.err.toExponential(2)}% (limit ${r.tol}%)`);
    if (!r.pass) fail++;
  }
  // Corner sweep: every mode and topology, every slider at both ends, load and meter on and off.
  // Each case must pass every theory row, keep every voltage between 0 and V, satisfy KCL at every node and
  // KVL around the source, balance power, and give finite sweep curves.
  let n = 0, bad = 0;
  const ends = { V: [1, 30], R: [10, 1e6] };
  const configs = [{ mode: 'ohm' }, { mode: 'divider' }, { mode: 'series', topo: 'series' }, { mode: 'series', topo: 'parallel' }, { mode: 'series', topo: 'mixed' }];
  for (const cfg of configs) for (const V of ends.V) for (const R1 of ends.R) for (const R2 of ends.R) for (const R3 of ends.R) for (const RL of ends.R) for (const load of [false, true]) for (const meter of [false, true]) {
    if (cfg.mode !== 'divider' && (load || meter || RL !== 10)) continue;
    const p = { ...D0, ...cfg, V, R1, R2, R3, RL, load, meter }; n++;
    const a = dc.accuracy(p), s = a.s, els = dc.netlist(p);
    let ok = a.rows.every((r) => r.pass);
    ok &&= s.v.every((v) => Number.isFinite(v) && v >= -1e-12 && v <= V * (1 + 1e-12));
    // KCL: the currents leaving every node sum to zero.
    const nodes = Math.max(...els.flatMap((e) => [e.a, e.b]));
    for (let k = 1; k <= nodes; k++) {
      let sum = 0;
      for (const e of els) { const i = s.el[e.name].i * (e.type === 'V' ? -1 : 1); if (e.a === k) sum += i; if (e.b === k) sum -= i; }
      if (Math.abs(sum) > 1e-9 * Math.max(1e-6, s.I)) ok = false;
    }
    const pr = Object.values(s.el).reduce((t, x) => t + x.p, 0) - s.el.V.p;
    if (Math.abs(pr - s.Psrc) > 1e-9 * s.Psrc) ok = false;
    for (const key of ['V', 'R1', 'R2', 'R3', 'RL']) { const sw = dc.sweep(p, key, 25); if (!Object.values(sw.data).every((arr) => arr.every(Number.isFinite))) ok = false; }
    if (!ok) { bad++; console.log(`FAIL  DC corner ${JSON.stringify(cfg)} V=${V} R1=${R1} R2=${R2} R3=${R3} RL=${RL} load=${load} meter=${meter}`); }
  }
  console.log(`${bad ? 'FAIL' : 'PASS'}  DC lab corner sweep: ${n} combinations, ${bad} bad`); fail += bad;
}
{
  // Two source network (Kirchhoff, superposition) and Thevenin / Norton load network.
  const D0 = dc.DEFAULTS, N = { ...D0, mode: 'network' }, T = { ...D0, mode: 'thevenin' };
  const cases = [
    { name: 'Network 10 V / 5 V, 1 k, 2.2 k, 4.7 k', p: { ...N, V: 10, V2: 5, R1: 1000, R2: 2200, R3: 4700 } },
    { name: 'Network V1 only (V2 shorted)', p: { ...N, V: 10, V2: 5, R1: 1000, R2: 2200, R3: 4700, view: 'v1' } },
    { name: 'Network V2 only (V1 shorted)', p: { ...N, V: 10, V2: 5, R1: 1000, R2: 2200, R3: 4700, view: 'v2' } },
    { name: 'Network opposing sources 12 V / −9 V', p: { ...N, V: 12, V2: -9, R1: 470, R2: 1000, R3: 2200 } },
    { name: 'Network small: 1 V / 0.5 V, 1 MΩ each', p: { ...N, V: 1, V2: 0.5, R1: 1e6, R2: 1e6, R3: 1e6 } },
    { name: 'Network large: 30 V / 30 V, 10 Ω each', p: { ...N, V: 30, V2: 30, R1: 10, R2: 10, R3: 10 } },
    { name: 'Network exact cancel: VA = 0 (3 V, 1.5 k / −2 V, 1 k)', p: { ...N, V: 3, V2: -2, R1: 1500, R2: 1000, R3: 3300 } },
    { name: 'Thevenin 12 V, 1 k, 2.2 k, 470 Ω, 1 k load', p: { ...T, V: 12, R1: 1000, R2: 2200, R3: 470, RL: 1000 } },
    { name: 'Thevenin small: 1 V, 1 MΩ network, 10 Ω load', p: { ...T, V: 1, R1: 1e6, R2: 1e6, R3: 1e6, RL: 10 } },
    { name: 'Thevenin large: 30 V, 10 Ω network, 1 MΩ load', p: { ...T, V: 30, R1: 10, R2: 10, R3: 10, RL: 1e6 } },
  ];
  for (const c of cases) for (const r of dc.accuracy(c.p).rows) {
    console.log(`${r.pass ? 'PASS' : 'FAIL'}  DC ${c.name}  ${r.name}: theory ${r.theory.toPrecision(6)} ${r.unit}, sim ${r.sim.toPrecision(6)} ${r.unit}, error ${r.err.toExponential(2)}% (limit ${r.tol}%)`);
    if (!r.pass) fail++;
  }
  // Maximum power transfer: with RL equal to Rth the load gets exactly Vth² / 4Rth, and any other RL gets less.
  {
    const p = { ...T, V: 12, R1: 1000, R2: 2200, R3: 470 }, t = dc.theory(p), pm = dc.solve({ ...p, RL: t.rth }).el.RL.p;
    const err = (Math.abs(pm - t.Pmax) / t.Pmax) * 100, lower = [0.5, 0.9, 1.1, 2].every((k) => dc.solve({ ...p, RL: t.rth * k }).el.RL.p < pm);
    const ok = err < 1e-6 && lower;
    console.log(`${ok ? 'PASS' : 'FAIL'}  DC maximum power transfer: Pmax theory ${t.Pmax.toPrecision(6)} W, sim ${pm.toPrecision(6)} W, error ${err.toExponential(2)}%, less power at 0.5, 0.9, 1.1 and 2 × Rth: ${lower}`);
    if (!ok) fail++;
  }
  // Corner sweep: every slider at its ends (V2 at both ends and zero), every source view and equivalent view.
  let n = 0, bad = 0;
  for (const V of [1, 30]) for (const V2 of [-30, 0, 30]) for (const R1 of [10, 1e6]) for (const R2 of [10, 1e6]) for (const R3 of [10, 1e6]) for (const view of ['both', 'v1', 'v2']) {
    const p = { ...N, V, V2, R1, R2, R3, view }; n++;
    const a = dc.accuracy(p), s = a.s, els = dc.netlist(p);
    let ok = a.rows.every((r) => r.pass);
    const vmin = Math.min(0, V, V2), vmax = Math.max(0, V, V2), tol = 1e-12 * 30;
    ok &&= s.v.every((v) => Number.isFinite(v) && v >= vmin - tol && v <= vmax + tol);
    for (let k = 1; k <= 3; k++) {
      let sum = 0;
      for (const e of els) { const i = s.el[e.name].i * (e.type === 'V' ? -1 : 1); if (e.a === k) sum += i; if (e.b === k) sum -= i; }
      if (Math.abs(sum) > 1e-12 * 60 / 10) ok = false;
    }
    const pR = s.el.R1.p + s.el.R2.p + s.el.R3.p;
    if (Math.abs(pR - s.Psrc) > 1e-9 * Math.max(pR, 1e-12) || pR < 0) ok = false;
    // Superposition holds for voltages and currents in every corner.
    if (view === 'both') {
      const sum = s.only1.v[2] + s.only2.v[2];
      if (Math.abs(sum - s.vA) > 1e-12 * 60) ok = false;
    }
    for (const key of ['V', 'V2', 'R1', 'R2', 'R3']) { const sw = dc.sweep(p, key, 25); if (!Object.values(sw.data).every((arr) => arr.every(Number.isFinite))) ok = false; }
    if (!ok) { bad++; console.log(`FAIL  DC network corner V=${V} V2=${V2} R1=${R1} R2=${R2} R3=${R3} view=${view}`); }
  }
  for (const V of [1, 30]) for (const R1 of [10, 1e6]) for (const R2 of [10, 1e6]) for (const R3 of [10, 1e6]) for (const RL of [10, 1e6]) for (const eq of ['orig', 'thev', 'norton']) {
    const p = { ...T, V, R1, R2, R3, RL, eq }; n++;
    const a = dc.accuracy(p), s = a.s, t = a.t;
    let ok = a.rows.every((r) => r.pass);
    ok &&= s.v.every((v) => Number.isFinite(v) && v >= -1e-12 && v <= V * (1 + 1e-12));
    ok &&= s.vL <= t.vth * (1 + 1e-12) && s.el.RL.p <= t.Pmax * (1 + 1e-9) && s.isc > 0 && s.rth > 0;
    for (const key of ['V', 'R1', 'R2', 'R3', 'RL']) { const sw = dc.sweep(p, key, 25); if (!Object.values(sw.data).every((arr) => arr.every(Number.isFinite))) ok = false; }
    if (!ok) { bad++; console.log(`FAIL  DC thevenin corner V=${V} R1=${R1} R2=${R2} R3=${R3} RL=${RL} eq=${eq}`); }
  }
  console.log(`${bad ? 'FAIL' : 'PASS'}  DC network and Thevenin corner sweep: ${n} combinations, ${bad} bad`); fail += bad;
}
import * as logic from '../src/sim/logic.js';
for (const g of Object.keys(logic.GATES)) for (const n of logic.GATES[g].n) for (const fam of ['74HC', 'CD4000B']) {
  for (const r of logic.accuracy({ type: g, n, tpd: logic.FAMILIES[fam].tpd }).rows) {
    console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${g} ${n} input, ${fam}  ${r.name}: theory ${r.theory}, sim ${r.sim}`);
    if (!r.pass) fail++;
  }
}
for (const g of Object.keys(logic.NAND_NETS)) for (const r of logic.accuracy({ mode: 'nand', type: g, tpd: 8e-9 }).rows) {
  console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${g} from NAND  ${r.name}: theory ${r.theory}, sim ${r.sim}`);
  if (!r.pass) fail++;
}
// Logic lab adder mode (added 13 Dec 2026): half adder, half adder from five NAND gates and full adder.
// Every row against plain arithmetic, gate counts, path delays equal to depth × tpd for every family (typical, small
// 74LVC and large CD4000B delays), and a corner sweep over every family, skew and input start state: traces stay 0 or 1
// and every output settles to the arithmetic answer inside each hold window.
{
  let bad = 0, n = 0;
  for (const type of Object.keys(logic.ADDER_NETS)) for (const fam of Object.keys(logic.FAMILIES)) {
    for (const r of logic.adderAccuracy({ type, tpd: logic.FAMILIES[fam].tpd }).rows) { n++; if (!r.pass) { bad++; console.log(`FAIL  adder ${type} ${fam}  ${r.name}: theory ${r.theory}, sim ${r.sim}`); } }
    for (const skew of [0, 0.5, 1, 2]) {
      const tpd = logic.FAMILIES[fam].tpd, r = logic.adderTiming({ type, tpd, skew: skew * tpd }), net = logic.ADDER_NETS[type];
      const h = r.t[1] - r.t[0];
      for (const k of Object.keys(r.sig)) for (const v of r.sig[k]) if (v !== 0 && v !== 1) { bad++; break; }
      // Sample each output just before the end of every hold window (after the skew) and compare with arithmetic.
      const states = Math.round((r.t[r.t.length - 1]) / r.hold);
      for (let s = 1; s < states; s++) {
        const idx = Math.round(((s + 1) * r.hold - 0.05 * tpd) / h); if (idx >= r.t.length) break;
        const x = r.ins.map((k) => r.sig[k][Math.max(0, Math.min(r.t.length - 1, idx))]), ref = logic.addRef(x);
        n++; if (skew === 0 && (r.sig[net.outs.S][idx] !== ref.S || r.sig[net.outs.C][idx] !== ref.C)) { bad++; console.log(`FAIL  adder ${type} ${fam} state ${s}: S ${r.sig[net.outs.S][idx]} C ${r.sig[net.outs.C][idx]} expected ${ref.S}${ref.C}`); }
      }
      if (!(r.S.maxDelay > 0 && r.C.maxDelay > 0 && Number.isFinite(r.glitches))) bad++;
    }
  }
  console.log(`${bad ? 'FAIL' : 'PASS'}  logic lab adders (HA, HA from NAND, FA): 5 families, 4 skews, truth tables against arithmetic, depth × tpd delays, ${n} checks`); fail += bad;
}
// Logic lab mux mode (added 14 Dec 2026): 2 to 1, 2 to 1 with the consensus term, 4 to 1. Every input row against the
// gate free reference Y = I[select], gate counts, select to Y delay = 3 × tpd, hazard glitch counts (1, 0 and 2 per
// cycle with all data at 1) and widths (1 × tpd) for every family; corner sweep over every family, every data pattern
// and every skew step of the slider (0 to 2 tpd): traces stay 0 or 1, Y settles to I[select] before each window ends,
// and with no skew the hazard free mux never glitches.
{
  let bad = 0, n = 0;
  for (const type of Object.keys(logic.MUX_NETS)) for (const fam of Object.keys(logic.FAMILIES)) {
    const tpd = logic.FAMILIES[fam].tpd, net = logic.MUX_NETS[type], nd = net.data.length;
    for (const r of logic.muxAccuracy({ type, tpd }).rows) { n++; if (!r.pass) { bad++; console.log(`FAIL  mux ${type} ${fam}  ${r.name}: theory ${r.theory}, sim ${r.sim}`); } }
    for (let dk = 0; dk < 1 << nd; dk++) for (let sk = 0; sk <= 20; sk += 5) {
      const data = Array.from({ length: nd }, (_, i) => (dk >> i) & 1), skew = (sk / 10) * tpd;
      const r = logic.muxTiming({ type, data, tpd, skew }), h = r.t[1] - r.t[0];
      for (const k of Object.keys(r.sig)) for (const v of r.sig[k]) if (v !== 0 && v !== 1) { bad++; break; }
      const states = Math.round(r.t[r.t.length - 1] / r.hold);
      for (let s = 0; s < states; s++) {
        const idx = Math.round(((s + 1) * r.hold - 0.05 * tpd) / h); if (idx >= r.t.length) break;
        const x = r.ins.map((k) => r.sig[k][idx]);
        n++; if (r.sig.Y[idx] !== logic.muxRef(net, x)) { bad++; console.log(`FAIL  mux ${type} ${fam} data ${data.join('')} skew ${sk / 10} state ${s}`); }
      }
      n++; if (type === 'M2H' && sk === 0 && r.glitches) { bad++; console.log(`FAIL  mux M2H glitched with data ${data.join('')}`); }
      n++; if (!(Number.isFinite(r.maxDelay) && r.maxDelay <= r.depth * tpd + 1e-15 && Number.isFinite(r.glitches))) { bad++; console.log(`FAIL  mux ${type} delay ${r.maxDelay}`); }
    }
  }
  console.log(`${bad ? 'FAIL' : 'PASS'}  logic lab multiplexers (2 to 1, hazard free 2 to 1, 4 to 1): 5 families, every data pattern, 5 skews, ${n} checks`); fail += bad;
}
// Sequential logic lab (src/sim/seq.js): every latch and flip flop simulated gate by gate.
// Typical, small and large settings, a corner sweep over every slider's extremes with random patterns, and an
// independent check of Q at the end of each clock period against a hand written zero delay model.
import * as seq from '../src/sim/seq.js';
{
  let bad = 0, n = 0;
  const say = (ok, msg) => { n++; if (!ok) { bad++; console.log(`FAIL  sequential ${msg}`); } };
  const CELL = Object.keys(seq.MODES).filter((k) => seq.MODES[k].group !== 'reg'); // registers and counters are tested in the next block
  // Independent model: state at the end of each period, valid when inputs change before the capture point with margin.
  const expectEnd = (mode, pat, q0) => {
    let q = q0; const out = [];
    for (let k = 0; k < seq.STEPS; k++) {
      const b = (x) => +pat[x][k];
      if (mode === 'srnor') q = b('S') && !b('R') ? 1 : b('R') && !b('S') ? 0 : b('S') && b('R') ? 'F' : q === 'F' ? 'X' : q;
      else if (mode === 'srnand') q = !b('Sn') && b('Rn') ? 1 : !b('Rn') && b('Sn') ? 0 : !b('Sn') && !b('Rn') ? 'F' : q === 'F' ? 'X' : q;
      else if (mode === 'gsr') q = b('S') && b('R') ? 'X' : b('S') ? 1 : b('R') ? 0 : q;
      else if (mode === 'dlatch' || mode === 'dff') q = b('D');
      else if (q === 'X') q = 'X';
      else if (mode === 'tff') q = b('T') ? 1 - q : q;
      else if (mode === 'jkff') q = b('J') && b('K') ? 1 - q : b('J') ? 1 : b('K') ? 0 : q;
      else q = b('S') && b('R') ? 'X' : b('S') ? 1 : b('R') ? 0 : q;
      out.push(q);
    }
    return out;
  };
  // 1. Typical (period 24, inputs at 20 %), small (period 16, no mismatch) and large (period 64, 50 % mismatch) settings.
  for (const mode of CELL) for (const [period, m] of [[24, 0.1], [16, 0], [64, 0.5]]) for (const q0 of [0, 1]) {
    const { r, a } = seq.run({ mode, period, phase: 0.2, m, q0 });
    const rows = seq.accuracy(r, a, 8e-9);
    say(rows.every((x) => x.pass), `${mode} T=${period} m=${m} q0=${q0}: theory rows ${rows.map((x) => `${x.name} ${x.theory}/${x.sim}`).join('; ')}`);
    say(a.checked >= 4 && a.ok === a.checked, `${mode} T=${period}: ${a.ok} of ${a.checked} samples match`);
    // Clock or input to Q delays equal the gate path counts exactly: 2 tpd rising and (3 + m) tpd falling for the flip flops.
    if (seq.MODES[mode].group === 'ff') for (const d of a.delays) say(Math.abs(d.sim - (d.dir ? 2 : 3 + m)) < 1e-9, `${mode} clock to Q ${d.sim} tpd`);
    // End of period values against the independent model (inputs change at 20 %, so before the capture edge).
    const exp = expectEnd(mode, r.pat, q0);
    exp.forEach((e, k) => { if (e === 'X') return; const s = (k + 1) * r.P - 1, q = r.sig.Q[s], qb = r.sig.Qb[s];
      if (e === 'F') say(q === qb, `${mode} period ${k + 1}: forced state Q = Q̄`); else say(q === e && qb === 1 - e, `${mode} period ${k + 1}: Q ${q}, expected ${e}`); });
  }
  // 2. Corner sweep: every slider at its ends and middle, both power up states, default, all 0, all 1 and random patterns.
  let combos = 0, seed = 7;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (const mode of CELL) for (const period of [16, 40, 64]) for (const phase of [0.05, 0.5, 0.95]) for (const m of [0, 0.25, 0.5]) for (const q0 of [0, 1]) for (let pk = 0; pk < 5; pk++) {
    const ins = seq.MODES[mode].ins;
    const pat = pk === 0 ? undefined : Object.fromEntries(ins.map((k) => [k, pk === 1 ? '00000000' : pk === 2 ? '11111111' : Array.from({ length: 8 }, () => (rnd() < 0.5 ? '0' : '1')).join('')]));
    const { r, a } = seq.run({ mode, pat, period, phase, m, q0 });
    combos++;
    const rows = seq.accuracy(r, a, 1e-8);
    const finite = rows.every((x) => x.none || (Number.isFinite(x.theory) && Number.isFinite(x.sim)));
    const binary = r.rows.every((k) => r.sig[k].every((v) => v === 0 || v === 1));
    if (!(rows.every((x) => x.pass) && finite && binary)) { bad++; console.log(`FAIL  sequential corner ${mode} T=${period} ph=${phase} m=${m} q0=${q0} pat=${JSON.stringify(r.pat)}: ${rows.filter((x) => !x.pass).map((x) => `${x.name} ${x.theory}/${x.sim}`).join('; ')}`); }
    // A race (S and R released together) only oscillates when the two gates are exactly matched.
    if (m > 0 && a.osc) { bad++; console.log(`FAIL  sequential corner ${mode} m=${m}: oscillation with mismatched gates`); }
  }
  // 3. The textbook race: release S = R = 1 together. Equal gates oscillate; a 10 % slower Q̄ gate lets Q win and settle at 1.
  { const pat = { S: '01100000', R: '01100000' };
    say(seq.run({ mode: 'srnor', pat, m: 0 }).a.osc === 1, 'equal gates race and oscillate');
    const { r } = seq.run({ mode: 'srnor', pat, m: 0.1 }); say(r.sig.Q[r.N] === 1 && r.sig.Qb[r.N] === 0, 'faster Q gate wins the race'); }
  // 4. Setup violation: inputs changing at 50 % land on the rising edge and are flagged, never silently checked.
  say(seq.run({ mode: 'dff', phase: 0.5 }).a.violations.length > 0 && seq.run({ mode: 'dff', phase: 0.2 }).a.violations.length === 0, 'D flip flop setup violation flagged at 50 %');
  // 5. Excitation tables agree with the characteristic equations.
  const next = { srff: (q, S, R) => (S ? 1 : R ? 0 : q), dff: (q, D) => D, jkff: (q, J, Kk) => (J && Kk ? 1 - q : J ? 1 : Kk ? 0 : q), tff: (q, T) => (T ? 1 - q : q) };
  for (const [mode, t] of Object.entries(seq.EXCITE)) for (const row of t.rows) {
    const [q, qn, ...ins] = row, opts = ins.map((x) => (x === 'x' ? [0, 1] : [x]));
    const combosIn = opts.reduce((acc, o) => acc.flatMap((c) => o.map((v) => [...c, v])), [[]]);
    say(combosIn.every((c) => !(mode === 'srff' && c[0] && c[1]) && next[mode](q, ...c) === qn), `excitation ${mode} row ${row.join(' ')}`);
  }
  // 6. Share link round trip and bad values.
  const st = { mode: 'jkff', pat: { J: '10101010', K: '01010101' }, period: 40, phase: 0.35, m: 0.2, q0: 1, fam: '74LS' };
  const back = seq.parseHash(seq.makeHash(st), { mode: 'dff', pat: { ...seq.DEFAULTS.dff }, period: 24, phase: 0.2, m: 0.1, q0: 0, fam: '74HC' });
  say(JSON.stringify(back) === JSON.stringify(st), 'hash round trip');
  const junk = seq.parseHash('mode=zz&T=9999&ph=-3&m=NaN&D=12', { mode: 'dff', pat: { ...seq.DEFAULTS.dff }, period: 24, phase: 0.2, m: 0.1, q0: 0, fam: '74HC' });
  say(junk.mode === 'dff' && junk.period === 64 && junk.phase === 0.05 && junk.m === 0.1 && junk.pat.D === seq.DEFAULTS.dff.D, 'bad hash values clamped or ignored');
  console.log(`${bad ? 'FAIL' : 'PASS'}  sequential logic lab: ${CELL.length} modes at typical, small and large settings, ${combos} corner combinations, race, setup violation, excitation tables, ${n} checks`);
  fail += bad;
}
// Sequential logic lab, registers and counters (shift SISO/SIPO, PISO, ripple and synchronous counters): four master
// slave D flip flops gate by gate. Checked against an independent zero delay model written here, the ripple and
// synchronous clock to Q path counts, and a corner sweep over every slider with random patterns.
{
  let bad = 0, n = 0;
  const say = (ok, msg) => { n++; if (!ok) { bad++; console.log(`FAIL  registers ${msg}`); } };
  const REG = ['shift', 'piso', 'ripple', 'sync'];
  // Independent model of the register value after each of the 8 rising edges (inputs change well before the edge).
  const model = (mode, pat, q0) => { let v = q0 ? 15 : 0; const out = [];
    for (let k = 0; k < seq.STEPS; k++) { const b = (x) => +pat[x][k];
      if (mode === 'shift') v = ((v * 2) % 16) + b('Din');
      else if (mode === 'piso') v = b('SH') ? (v * 2) % 16 : b('P0') + 2 * b('P1') + 4 * b('P2') + 8 * b('P3');
      else v = (v + b('EN')) % 16;
      out.push(v); }
    return out; };
  // 1. Typical, small and large settings: every sample matches, end of period values match the model, theory rows pass.
  for (const mode of REG) for (const [period, m] of [[24, 0.1], [32, 0], [64, 0.5]]) for (const q0 of [0, 1]) {
    const { r, a } = seq.run({ mode, period, phase: 0.1, m, q0 });
    const rows = seq.accuracy(r, a, 8e-9);
    say(rows.every((x) => x.pass && !x.none), `${mode} T=${period} m=${m} q0=${q0}: ${rows.map((x) => `${x.name} ${x.theory}/${x.sim}`).join('; ')}`);
    say(a.violations.length === 0 && a.checked === 9 && a.ok === 9, `${mode} T=${period}: ${a.ok} of ${a.checked} samples, ${a.violations.length} violations`);
    model(mode, r.pat, q0).forEach((e, k) => { const s = (k + 1) * r.P + r.P / 2 - 1; if (s <= r.N) say(seq.regValue(r, s) === e, `${mode} after edge ${k + 1}: ${seq.regValue(r, s)}, expected ${e}`); });
    // Synchronous designs: every bit moves 2 tpd (rising) or 3 + m tpd (falling) after the clock.
    if (mode !== 'ripple') for (const d of a.delays) say(Math.abs(d.first - (d.thFirst)) < 1e-9 && [2, 3 + m].some((x) => Math.abs(d.last - x) < 1e-9), `${mode} clock to Q ${d.first}/${d.last}`);
  }
  // 2. Ripple counter: 15 to 0 ripples through all four stages, settling after 3(2 + m) + 3 + m gate delays,
  //    while the synchronous counter settles after 3 + m on the same edge.
  for (const m of [0, 0.1, 0.5]) {
    const rip = seq.run({ mode: 'ripple', q0: 1, m }).a.delays.find((d) => d.n === 4), syn = seq.run({ mode: 'sync', q0: 1, m }).a.delays.find((d) => d.n === 4);
    say(rip && Math.abs(rip.last - (3 * (2 + m) + 3 + m)) < 1e-9, `ripple 15 to 0 settle ${rip && rip.last} tpd at m=${m}`);
    say(syn && Math.abs(syn.last - (3 + m)) < 1e-9, `sync 15 to 0 settle ${syn && syn.last} tpd at m=${m}`);
  }
  // 3. Counting: a counter with EN = 1 counts 0..15 and wraps; EN = 0 holds.
  { const { r } = seq.run({ mode: 'sync', pat: { EN: '11110000' }, q0: 0 }); say(seq.regValue(r, r.N) === 4, 'sync counter holds with EN = 0'); }
  { const { r } = seq.run({ mode: 'ripple', pat: { EN: '10101010' }, q0: 1 }); say(seq.regValue(r, r.N) === 3, `ripple counter counts only enabled edges (${seq.regValue(r, r.N)})`); }
  // 4. Shift register: a pattern entered serially appears on the parallel outputs after 4 edges and leaves Q3 in order.
  { const { r } = seq.run({ mode: 'shift', pat: { Din: '10110000' }, q0: 0 }); const at = (k) => seq.regValue(r, (k + 1) * r.P + r.P / 2 - 1);
    say(at(3) === 0b1011, `after 4 edges Q3..Q0 = ${at(3).toString(2)}, expected 1011 (first bit in Q3)`);
    const serial = [3, 4, 5, 6].map((k) => r.sig.Q3[(k + 1) * r.P + r.P / 2 - 1]).join(''); say(serial === '1011', `serial out ${serial}, expected 1011 (first bit in, first out)`); }
  // 5. PISO: load 1101 then shift it out of Q3 MSB first.
  { const { r } = seq.run({ mode: 'piso', pat: { SH: '01110000', P0: '11111111', P1: '00000000', P2: '11111111', P3: '11111111' } });
    const out = [0, 1, 2, 3].map((k) => r.sig.Q3[(k + 1) * r.P + r.P / 2 - 1]).join(''); say(out === '1101', `PISO serial out ${out}, expected 1101`); }
  // 6. Theory helper by hand: ripple 7 to 8 (three falls then a rise) and 0 to 1.
  say(seq.regTheory('ripple', 7, 8, 0.2).last === 3 * 2.2 + 2 && seq.regTheory('ripple', 0, 1, 0.2).last === 2 && seq.regTheory('sync', 7, 8, 0.2).last === 3.2 && seq.regTheory('sync', 3, 3, 0) === null, 'regTheory hand values');
  // 7. Corner sweep: every slider at its ends and middle, both power up states, default, all 0, all 1 and random patterns.
  let combos = 0, seed = 11;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (const mode of REG) for (const period of [16, 40, 64]) for (const phase of [0.05, 0.5, 0.95]) for (const m of [0, 0.25, 0.5]) for (const q0 of [0, 1]) for (let pk = 0; pk < 5; pk++) {
    const ins = seq.MODES[mode].ins;
    const pat = pk === 0 ? undefined : Object.fromEntries(ins.map((k) => [k, pk === 1 ? '00000000' : pk === 2 ? '11111111' : Array.from({ length: 8 }, () => (rnd() < 0.5 ? '0' : '1')).join('')]));
    const { r, a } = seq.run({ mode, pat, period, phase, m, q0 });
    combos++;
    const rows = seq.accuracy(r, a, 1e-8);
    const finite = rows.every((x) => x.none || (Number.isFinite(x.theory) && Number.isFinite(x.sim)));
    const binary = r.rows.every((k) => r.sig[k].every((v) => v === 0 || v === 1));
    if (!(rows.every((x) => x.pass) && finite && binary)) { bad++; console.log(`FAIL  registers corner ${mode} T=${period} ph=${phase} m=${m} q0=${q0} pat=${JSON.stringify(r.pat)}: ${rows.filter((x) => !x.pass).map((x) => `${x.name} ${x.theory}/${x.sim}`).join('; ')} checked ${a.checked}`); }
  }
  // 8. Share link round trip for a register mode.
  const st = { mode: 'piso', pat: { SH: '01010101', P0: '10000000', P1: '01000000', P2: '00100000', P3: '00010000' }, period: 32, phase: 0.1, m: 0.3, q0: 1, fam: 'CD4000B' };
  const back = seq.parseHash(seq.makeHash(st), { mode: 'dff', pat: { ...seq.DEFAULTS.dff }, period: 24, phase: 0.2, m: 0.1, q0: 0, fam: '74HC' });
  say(JSON.stringify(back) === JSON.stringify(st), 'register hash round trip');
  console.log(`${bad ? 'FAIL' : 'PASS'}  registers and counters: 4 modes at typical, small and large settings, ripple vs synchronous settle, ${combos} corner combinations, ${n} checks`);
  fail += bad;
}

// CMOS inverter transfer curve: switching threshold and unity gain points against the square law formulas.
for (const c of [{ vdd: 5, vtn: 0.7, vtp: -0.7, kn: 1e-4, kp: 1e-4 }, { vdd: 3.3, vtn: 0.5, vtp: -0.5, kn: 1e-4, kp: 1e-4 }, { vdd: 5, vtn: 0.7, vtp: -0.9, kn: 3e-4, kp: 1e-4 }]) {
  const r = logic.cmosInverter(c), checks = [['VM', r.vmTheory, r.vm]];
  if (c.kn === c.kp && c.vtn === -c.vtp) checks.push(['VIL', (3 * c.vdd + 2 * c.vtn) / 8, r.vil], ['VIH', (5 * c.vdd - 2 * c.vtn) / 8, r.vih]);
  for (const [nm, th, sim] of checks) {
    const err = (Math.abs(sim - th) / th) * 100, ok = err < 0.01;
    console.log(`${ok ? 'PASS' : 'FAIL'}  CMOS inverter ${c.vdd} V, kn/kp ${c.kn / c.kp}  ${nm}: theory ${th.toFixed(4)} V, sim ${sim.toFixed(4)} V`);
    if (!ok) fail++;
  }
}
for (const topo of ['half', 'ct', 'bridge']) {
  const p = { ...R0, topo, C: 0 }, s = rect.steadyState(p), e = rect.exactNoCap(p);
  const err = (Math.abs(s.vdc - e.vdc) / e.vdc) * 100, ok = err < 0.1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  Real diodes ${topo}: exact V dc ${e.vdc.toFixed(4)} V, sim ${s.vdc.toFixed(4)} V, error ${err.toFixed(4)}%`);
  if (!ok) fail++;
}
for (const c of cases) {
  const { rows, ccm } = accuracy(c.p);
  for (const r of rows) {
    const line = `${r.pass ? 'PASS' : 'FAIL'}  ${c.name} [${ccm ? 'CCM' : 'DCM'}]  ${r.name}: theory ${r.theory.toPrecision(5)} ${r.unit}, sim ${r.sim.toPrecision(5)} ${r.unit}, error ${r.err.toFixed(3)}% (limit ${r.tol}%)`;
    console.log(line);
    if (!r.pass) fail++;
  }
}
// Internship report format (/tools/internship-report-format/): dates and durations, validation, the page budget
// (always adds up, clamps bad targets), filled front pages, hash round trips on random input, CRC-32 check value, ZIP
// round trip, and filling the real DOCX template with awkward characters.
{
  const IR = await import('../src/sim/internship-report-format.js');
  const { readFileSync: irRead } = await import('node:fs');
  let bad = 0, n = 0;
  const is = (c, msg) => { n++; if (!c) { bad++; console.error(`  FAIL internship report format: ${msg}`); } };
  // Dates.
  is(IR.dayNumber('2028-02-29') !== null && IR.dayNumber('2026-02-29') === null && IR.dayNumber('2026-02-30') === null && IR.dayNumber('2026-13-01') === null, 'leap years and impossible dates');
  is(IR.dayNumber('1999-12-31') === null && IR.dayNumber('2101-01-01') === null && IR.dayNumber('abc') === null && IR.dayNumber('') === null && IR.dayNumber('2026-6-1') === null, 'out of range and malformed dates');
  const d1 = IR.duration('2026-06-01', '2026-07-12'), d2 = IR.duration('2026-06-01', '2026-06-01'), d3 = IR.duration('2026-01-05', '2026-06-26');
  is(d1.days === 42 && d1.weeks === 6 && d1.text === '6 weeks', '1 June to 12 July is 42 days, 6 weeks');
  is(d2.days === 1 && d2.text === '1 day' && d3.days === 173 && d3.text === '24 weeks and 5 days', 'one day and a semester internship');
  is(IR.duration('2026-07-12', '2026-06-01') === null && IR.duration('2026-02-30', '2026-03-10') === null && IR.duration('', '') === null, 'end before start and invalid dates give no duration');
  is(IR.duration('2028-02-28', '2028-03-01').days === 3 && IR.duration('2026-12-25', '2027-01-07').days === 14, 'durations across a leap day and a year end');
  is(IR.academicYear('2026-06-01') === '2026-27' && IR.academicYear('2026-05-18') === '2025-26' && IR.academicYear('2026-01-05') === '2025-26' && IR.academicYear('2099-07-01') === '2099-00' && IR.academicYear('x') === '', 'academic years');
  is(IR.fmtDate('2026-06-01') === '1 June 2026' && IR.fmtDate('2026-12-31') === '31 December 2026' && IR.fmtDate('2026-02-30') === '', 'date formatting');
  // Validation and cleaning.
  const v0 = IR.validate({});
  is(!v0.ok && v0.missing.length === IR.FIELDS.length && !v0.errors.length, 'empty form: every field missing, no errors');
  const pcb = IR.parseHash('#ex=pcb');
  is(IR.validate(pcb).ok && !IR.validate(pcb).warnings.length, 'PCB example is complete and valid');
  is(IR.validate({ ...pcb, e: '2026-05-01' }).errors.some((x) => /before the start/.test(x)), 'end before start is an error');
  is(IR.validate({ ...pcb, s: '2026-02-30' }).errors.some((x) => /start date is not a real date/.test(x)), 'impossible start date is an error');
  is(IR.validate({ ...pcb, e: '2026-06-05' }).warnings.length === 1 && IR.validate({ ...pcb, e: '2027-12-31' }).warnings.some((x) => /more than a year/.test(x)), 'very short and very long internships warn');
  const long = IR.normalize({ n: 'A'.repeat(500), t: 'x\u0000y\n\tz  ' + 'w'.repeat(300) });
  is(long.n.length === 60 && long.t.startsWith('x y z w') && long.t.length <= 140, 'long names are cut and control characters removed');
  is(IR.normalize({ s: '1 June', p: 'abc', ck: -3 }).s === '' && IR.normalize({ p: 'abc' }).p === IR.DEFAULT_PAGES && IR.normalize({ ck: -3 }).ck === 0, 'bad date text, page target and checklist value');
  // Page budget: front + chapters + back always equals the (clamped) target.
  for (let t = IR.MIN_PAGES; t <= IR.MAX_PAGES; t++) for (const w of [0, 1, 4, 6, 26, 60]) {
    const b = IR.budget(t, w), sum = b.frontPages + b.bodyPages + b.backPages;
    if (sum !== t || b.body.some((c) => c.pages < 1 || c.words < 0) || b.bodyPages < 10 || b.warnings.length) is(false, `budget ${t} pages, ${w} weeks adds up (${sum})`);
    else n++;
  }
  const bp = IR.budget(40, 6);
  is(bp.frontPages === 8 && bp.bodyPages === 28 && bp.backPages === 4 && bp.body.map((c) => c.pages).join() === '3,3,13,7,2' && bp.body[2].words === 2750, '40 page PCB budget: 8 + 28 + 4, Chapter 3 13 pages, 2750 words');
  is(IR.budget(70, 24).body[2].pages === 24 && IR.budget(70, 24).back.find((x) => x.id === 'log').pages === 6 && IR.budget(30, 4).body[2].pages === 9, 'semester and firmware budgets');
  for (const [t, want] of [[0, 40], [-5, 40], [NaN, 40], ['abc', 40], [10, 20], [1e6, 150], [Infinity, 40]]) {
    const b = IR.budget(t, 6);
    is(b.total === want && b.warnings.length === 1 && b.frontPages + b.bodyPages + b.backPages === want, `bad target ${t} clamps to ${want}`);
  }
  is(IR.budget(20, 60).bodyPages === 10 && IR.budget(150, 6).body.every((c, i, a) => i === 2 || c.pages < a[2].pages), 'smallest report keeps 10 chapter pages, Chapter 3 is always the largest');
  // Front pages.
  const blankTxt = IR.frontText(IR.blank()), pcbTxt = IR.frontText(pcb);
  is(IR.FIELDS.every((f) => blankTxt.includes(f.ph)) && blankTxt.includes('[DURATION]') && blankTxt.includes('[ACADEMIC YEAR]'), 'empty form shows every placeholder');
  is(!/\[[A-Z ]+\]/.test(pcbTxt) && !/undefined|NaN|null|\[object/.test(pcbTxt), 'filled PCB front pages have no placeholders left');
  is(pcbTxt.includes('from 1 June 2026 to 12 July 2026, a period of 6 weeks') && pcbTxt.includes('Academic year 2026-27') && pcbTxt.includes('Roll No. 21EC045'), 'certificate wording with dates and duration');
  is(IR.frontPages(pcb).length === 4 && IR.frontPages(pcb).every((p) => p.lines.length > 3), 'four front pages');
  // Hash round trips on random input, including characters that need escaping.
  const pool = 'abcXYZ 019&=#%+?/\\"\'<>[]éअ€ .,-:;';
  let seed = 7;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const rstr = (k) => Array.from({ length: Math.floor(rnd() * k) }, () => pool[Math.floor(rnd() * pool.length)]).join('');
  let rt = 0;
  for (let i = 0; i < 300; i++) {
    const raw = { p: Math.floor(rnd() * 400) - 50, ck: Math.floor(rnd() * 5000) };
    for (const f of IR.FIELDS) raw[f.k] = f.date ? (rnd() < 0.8 ? `20${String(Math.floor(rnd() * 100)).padStart(2, '0')}-0${1 + Math.floor(rnd() * 9)}-1${Math.floor(rnd() * 10)}` : rstr(12)) : rstr(f.max + 30);
    const want = IR.normalize(raw), got = IR.parseHash('#' + IR.makeHash(raw));
    if (JSON.stringify(want) === JSON.stringify(got)) rt++; else is(false, `hash round trip ${JSON.stringify(raw).slice(0, 80)}`);
  }
  is(rt === 300, `300 random hash round trips`);
  is(IR.makeHash(IR.blank()) === '' && IR.parseHash('').n === '' && IR.parseHash('#ex=nope').n === '', 'empty hash and unknown example');
  is(IR.parseHash('#ex=pcb&p=60').p === 60 && IR.parseHash('#ex=pcb&p=60').n === 'Priya Kulkarni' && IR.parseHash('#ex=fw&n=Ravi').n === 'Ravi', 'hash keys override an example');
  let ck = 0; ck = IR.toggleCheck(ck, 0); ck = IR.toggleCheck(ck, 11); ck = IR.toggleCheck(ck, 0);
  is(ck === 2048 && IR.isChecked(ck, 11) && !IR.isChecked(ck, 0) && IR.parseHash('#' + IR.makeHash({ ck })).ck === 2048 && IR.parseHash('#ck=zzzzzz').ck < 4096, 'checklist bits and hash');
  // ZIP and DOCX.
  is(IR.crc32(new TextEncoder().encode('123456789')) === 0xcbf43926 && IR.crc32(new Uint8Array(0)) === 0, 'CRC-32 check value of "123456789" is CBF43926');
  const ents = [{ name: 'a.txt', data: new TextEncoder().encode('hello') }, { name: '[Content_Types].xml', data: new TextEncoder().encode('<x/>') }, { name: 'e', data: new Uint8Array(0) }];
  const back = await IR.readZip(IR.writeZip(ents));
  is(back[0].name === '[Content_Types].xml' && back.length === 3 && new TextDecoder().decode(back.find((e) => e.name === 'a.txt').data) === 'hello' && back.find((e) => e.name === 'e').data.length === 0, 'ZIP write and read round trip');
  let threw = false; try { await IR.readZip(new Uint8Array([1, 2, 3])); } catch { threw = true; }
  is(threw, 'reading a file that is not a ZIP throws');
  const tpl = new Uint8Array(irRead('public/downloads/internship-report-format.docx'));
  const parts = await IR.readZip(tpl), doc = new TextDecoder().decode(parts.find((e) => e.name === 'word/document.xml').data);
  is(IR.FIELDS.every((f) => doc.includes(f.ph)) && doc.includes('[DURATION]') && doc.includes('[ACADEMIC YEAR]'), 'template holds every placeholder, each inside one run');
  is((doc.match(/<w:sectPr/g) || []).length === 3 && /w:fmt="lowerRoman"/.test(doc) && /w:fmt="decimal"/.test(doc) && /TOC \\h \\o/.test(doc), 'template has cover, roman and arabic sections and a TOC field');
  is(!parts.some((e) => e.name.endsWith('/')) && parts.some((e) => e.name === '[Content_Types].xml'), 'template has no folder entries');
  is(IR.SECTIONS.filter((s) => s.part === 'body').every((c) => doc.includes(`Chapter ${c.n}: ${c.title}`)) && doc.includes('Appendix A: Weekly log'), 'template has every chapter and the weekly log');
  const odd = { ...pcb, n: 'Priya <K> & "Co" [X]', co: 'A&B Labs' };
  const { bytes, replaced } = await IR.fillDocx(tpl, odd);
  const fdoc = new TextDecoder().decode((await IR.readZip(bytes)).find((e) => e.name === 'word/document.xml').data);
  const left = [...new Set(fdoc.match(/\[[A-Z ]+\]/g) || [])];
  is(replaced > 40 && left.sort().join() === '[PLACEHOLDER],[X]', `filled template keeps no field placeholder (left: ${left.join(' ')})`);
  is(fdoc.includes('Priya &lt;K&gt; &amp; &quot;Co&quot; [X]') && fdoc.includes('A&amp;B Labs') && !fdoc.includes('<K>'), 'filled values are XML escaped');
  const empty = await IR.fillDocx(tpl, IR.blank());
  is(empty.replaced === 0 && IR.fileName(pcb) === '21ec045-internship-report.docx' && IR.fileName({ r: '../x y' }) === 'x-y-internship-report.docx' && IR.fileName({}) === 'internship-report.docx', 'empty form changes nothing, safe file names');
  // Page, component and tools.ts.
  const page = irRead('src/tool-pages/internship-report-format.astro', 'utf8'), comp = irRead('src/components/tools/InternshipReportTool.astro', 'utf8'), eng = irRead('src/sim/internship-report-format.js', 'utf8');
  const tries = [...page.matchAll(/data-try href="#([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
  is(tries.length >= 3 && tries.every((h) => IR.validate(IR.parseHash('#' + h)).ok), `${tries.length} Try it links load complete examples`);
  is(![page, comp, eng].some((s) => /[–—]|[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(s)), 'no en or em dash or emoji');
  const tl = irRead('src/data/tools.ts', 'utf8').split('\n'), row = tl.findIndex((l) => l.includes("slug: 'internship-report-format', name: 'Internship"));
  is(row >= 0 && tl[row + 1].includes(`all ${IR.SECTIONS.length} sections`), 'tool blurb states the real section count');
  console.log(`${bad ? 'FAIL' : 'PASS'}  internship report format: dates, budget for every target from ${IR.MIN_PAGES} to ${IR.MAX_PAGES} pages, ${rt} hash round trips, CRC-32, ZIP and DOCX fill, ${n} checks`);
  if (bad) fail++;
}
// CMOS inverter lab (src/sim/cmos.js, /vlsi/cmos-inverter/): the sampled curve against the square law region equations
// at typical, small and large settings, the matched case against the closed forms VIL = (3VDD + 2VT)/8 and
// VIH = (5VDD − 2VT)/8, and a corner sweep over every slider extreme.
{
  const cm = await import('../src/sim/cmos.js');
  let bad = 0;
  const cases = [
    { name: 'typical 5 V, VT 0.7 V, Wp/Wn 2', s: { vdd: 5, vtn: 0.7, vtp: 0.7, wr: 2 } },
    { name: 'typical 5 V, equal widths', s: { vdd: 5, vtn: 0.7, vtp: 0.7, wr: 1 } },
    { name: 'small 1.8 V, VT 0.4 V, Wp/Wn 3', s: { vdd: 1.8, vtn: 0.4, vtp: 0.4, wr: 3 } },
    { name: 'large 15 V, VTn 0.5, |VTp| 0.8, Wp/Wn 6', s: { vdd: 15, vtn: 0.5, vtp: 0.8, wr: 6 } },
  ];
  for (const c of cases) for (const r of cm.accuracy(c.s).rows) {
    console.log(`${r.pass ? 'PASS' : 'FAIL'}  CMOS lab ${c.name}  ${r.name}: theory ${r.theory.toPrecision(5)} ${r.unit}, sim ${r.sim.toPrecision(5)} ${r.unit}, error ${r.err.toFixed(4)}% (limit ${r.tol}%)`);
    if (!r.pass) bad++;
  }
  for (const vdd of [2.5, 5, 10]) {
    const t = cm.theory({ vdd, vtn: 0.6, vtp: 0.6, wr: 2 }), e1 = Math.abs(t.vil - (3 * vdd + 1.2) / 8), e2 = Math.abs(t.vih - (5 * vdd - 1.2) / 8), e3 = Math.abs(t.vm - vdd / 2);
    const ok = e1 < 1e-9 && e2 < 1e-9 && e3 < 1e-12; if (!ok) bad++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  CMOS lab matched ${vdd} V: VIL ${t.vil.toFixed(6)}, VIH ${t.vih.toFixed(6)}, VM ${t.vm.toFixed(6)} against the closed forms`);
  }
  const sr = cm.symmetricRatio({ vdd: 5, vtn: 0.7, vtp: 0.7 }); if (Math.abs(sr - 2) > 1e-9) bad++;
  let n = 0, nb = 0;
  for (const vdd of [cm.VDDS[0], cm.VDDS.at(-1)]) for (const vtn of [cm.VTS[0], cm.VTS.at(-1)]) for (const vtp of [cm.VTS[0], cm.VTS.at(-1)]) for (const wr of [cm.WRATIOS[0], cm.WRATIOS.at(-1)]) for (const x of [0, 0.5, 1]) {
    n++; const s = { vdd, vtn, vtp, wr }, sim = cm.simulate(s, 801), acc = cm.accuracy(s, cm.simulate(s)), pt = cm.point(s, x);
    let mono = true; for (let i = 1; i < sim.vo.length; i++) if (sim.vo[i] > sim.vo[i - 1] + 1e-9) mono = false;
    const bounded = [...sim.vo].every((v) => v >= -1e-9 && v <= vdd + 1e-9) && [...sim.id].every((v) => Number.isFinite(v) && v >= 0);
    const ok = mono && bounded && acc.rows.every((r) => r.pass) && Number.isFinite(pt.vout) && Number.isFinite(pt.id) && Number.isFinite(pt.gain) && Math.abs(sim.voh - vdd) < 1e-6 && Math.abs(sim.vol) < 1e-6;
    if (!ok) { nb++; console.log(`  bad corner ${JSON.stringify(s)} x ${x}`); }
  }
  console.log(`${nb ? 'FAIL' : 'PASS'}  CMOS lab corner sweep: ${n} combinations, ${nb} bad; Wp/Wn for VM = VDD/2 at matched thresholds ${sr.toFixed(6)}`);
  fail += bad + nb;
}
// Arduino UNO pinout (/tools/arduino-uno-pinout/): the port and DIP mapping typed again from the SJSU ME 106 handout,
// the PWM, interrupt, SPI and I2C pins from the official UNO R3 pinout, analogRead() values from the Arduino reference
// (0 to 5 V onto 0 to 1023, 4.9 mV per step), random round trips and edge cases.
{
  const U = await import('../src/sim/arduino-uno-pinout.js');
  const { readFileSync: unoRead } = await import('node:fs');
  let bad = 0, n = 0; const is = (c, m) => { n++; if (!c) { bad++; console.log('  FAIL ' + m); } };
  const SJSU = { D0: ['PD0', 2], D1: ['PD1', 3], D2: ['PD2', 4], D3: ['PD3', 5], D4: ['PD4', 6], D5: ['PD5', 11], D6: ['PD6', 12], D7: ['PD7', 13], D8: ['PB0', 14], D9: ['PB1', 15], D10: ['PB2', 16], D11: ['PB3', 17], D12: ['PB4', 18], D13: ['PB5', 19], A0: ['PC0', 23], A1: ['PC1', 24], A2: ['PC2', 25], A3: ['PC3', 26], A4: ['PC4', 27], A5: ['PC5', 28] };
  for (const [k, [port, dip]] of Object.entries(SJSU)) { const x = U.io(k); is(x && x.port === port && x.dip === dip, `${k} maps to ${port}, DIP ${dip}`); }
  is(U.IOS.length === 20 && U.ALL_PINS.length === 32, 'UNO R3: 20 I/O pins, 32 header pins (18 digital, 8 power, 6 analog)');
  is(U.HEADERS.digital.length === 18 && U.HEADERS.power.length === 8 && U.HEADERS.analog.length === 6, 'header lengths 18, 8, 6');
  is(new Set(U.ALL_PINS.map((p) => p.id)).size === 32, 'every header pin id is unique');
  const names = (f) => U.filterIos(f).join(',');
  is(names('pwm') === 'D3,D5,D6,D9,D10,D11', 'PWM pins 3, 5, 6, 9, 10, 11');
  is(names('int') === 'D2,D3' && names('uart') === 'D0,D1' && names('i2c') === 'A4,A5' && names('spi') === 'D10,D11,D12,D13', 'interrupts, UART, I2C and SPI pins');
  is(names('analog') === 'A0,A1,A2,A3,A4,A5' && U.IOS.filter((x) => x.adc !== undefined).every((x) => x.num === 14 + x.adc), 'A0 to A5 are ADC0 to ADC5 and digital 14 to 19');
  // Timer outputs and PCINT numbers from the ATmega328P pin configuration.
  const oc = { D6: 'OC0A', D5: 'OC0B', D9: 'OC1A', D10: 'OC1B', D11: 'OC2A', D3: 'OC2B' };
  for (const [k, v] of Object.entries(oc)) is(U.io(k).pwm === v, `${k} is ${v}`);
  is(U.IOS.every((x) => (x.port[1] === 'B' ? x.pcint === +x.port[2] : x.port[1] === 'C' ? x.pcint === 8 + +x.port[2] : x.pcint === 16 + +x.port[2])), 'PCINT numbers follow PB0 to 7, PC0 to 5, PD0 to 7');
  is(U.ICSP.length === 6 && U.ICSP[0].name.startsWith('CIPO') && U.ICSP[3].name.startsWith('COPI'), 'ICSP pin 1 CIPO, pin 4 COPI');
  is(U.HEADERS.power.map((p) => p.name).join(',') === 'NC,IOREF,RESET,3.3V,5V,GND,GND,VIN', 'power header order');
  // analogRead: 0 V gives 0, 5 V gives 1023, 2.5 V gives 512, one step 4.883 mV (4.9 mV on the Arduino page).
  is(U.reading(0) === 0 && U.reading(5) === 1023 && U.reading(2.5) === 512 && Math.abs(U.LSB * 1000 - 4.8828125) < 1e-9, 'analogRead 0, 5 and 2.5 V, LSB 4.883 mV');
  is(U.reading(-1) === 0 && U.reading(7) === 1023 && U.reading(NaN) === null && U.volts(1024) === null && U.volts(-1) === null && U.volts(1.5) === null, 'analogRead edge cases');
  let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let k = 0; k < 2000; k++) { const v = rnd() * 4.999, c = U.reading(v), b = U.volts(c); if (!(b && v >= b.lo - 1e-12 && v < b.hi + 1e-12)) { is(false, `round trip ${v} V`); break; } }
  for (let c = 0; c <= 1023; c++) if (U.reading(U.volts(c).mid) !== c) { is(false, `code ${c} round trip`); break; }
  n += 2;
  const led = U.pinCurrent(5, 2, 220); is(Math.abs(led.i - 3 / 220) < 1e-12 && led.ok, 'LED 5 V, 2 V, 220 Ω gives 13.64 mA, inside 20 mA');
  is(!U.pinCurrent(5, 2, 100).ok && U.pinCurrent(5, 2, 100).verdict.startsWith('Above 20') && U.pinCurrent(5, 0, 100).verdict.startsWith('Above the 40') && U.pinCurrent(5, 6, 100) === null && U.pinCurrent(5, 2, 0) === null, 'current check limits and invalid input');
  // Picker: best pins have no second job; the USB serial pins never come first.
  is(U.pick('pwm').pins[0].name === 'D3' && U.pick('analog').pins[0].name === 'A0' && U.pick('analog').pins.at(-1).name.match(/A[45]/) && U.pick('output').pins.every((p) => p.name !== 'D0' && p.name !== 'D1'), 'picker order');
  is(U.pick('nope') === null && U.NEEDS.every((x) => U.pick(x.id).pins.length > 0), 'picker covers every need');
  for (const st of [{ pin: 'D9', f: 'pwm', need: '', v: null }, { pin: 'A0', f: '', need: 'analog', v: 2.5 }, { pin: 'P4', f: '', need: '', v: 0 }, { pin: 'SDA', f: 'i2c', need: '', v: 5 }]) is(JSON.stringify(U.parseHash(U.makeHash(st))) === JSON.stringify(st), `hash round trip ${JSON.stringify(st)}`);
  is(JSON.stringify(U.parseHash('#pin=ZZ&f=bogus&need=x&v=abc')) === JSON.stringify({ pin: '', f: '', need: '', v: null }) && U.parseHash('#v=9').v === 5, 'bad hash values are dropped or clamped');
  is(U.pinInfo(U.pinById('SDA')).title === 'SDA (A4)' && U.pinInfo(U.pinById('P4')).rating === 'power' && U.pinInfo(null) === null, 'function cards');
  const page = unoRead('src/tool-pages/arduino-uno-pinout.astro', 'utf8'), comp = unoRead('src/components/tools/ArduinoUnoPinoutTool.astro', 'utf8');
  const dash = /[–—]|\p{Extended_Pictographic}/u;
  is(!dash.test(page) && !dash.test(comp) && !/[–—]/.test(unoRead('src/sim/arduino-uno-pinout.js', 'utf8')), 'page, component and engine have no en or em dash or emoji');
  is(comp.includes('data-print') && comp.includes('ZentaCircuits.com · Free to print and share') && page.includes('/downloads/arduino-uno-pinout.pdf'), 'printable block, footer and PDF link');
  is(U.svg().includes('ATmega328P') && !/NaN|undefined/.test(U.svg()), 'board drawing renders');
  console.log(`${bad ? 'FAIL' : 'PASS'}  Arduino UNO pinout: ${n} checks (SJSU mapping, official pin jobs, analogRead values, 2000 random round trips, hash, edge cases)`);
  fail += bad;
}
// Raspberry Pi pinout (/tools/raspberry-pi-pinout/): the 40 pin table typed again from the official Raspberry Pi
// documentation (gpio-on-raspberry-pi.adoc, "Pin names, types, and typical functions"), checked pin by pin; SPI0 and
// SPI1 from the SPI pin and GPIO mappings; primary UART on GPIO 14 and 15 from Configure UARTs; divider and LED checks
// against hand values, random round trips, hash and edge cases.
{
  const R = await import('../src/sim/raspberry-pi-pinout.js');
  const { readFileSync: rpiRead } = await import('node:fs');
  let bad = 0, n = 0; const is = (c, m) => { n++; if (!c) { bad++; console.log('  FAIL ' + m); } };
  // Official table: pin -> name. 3V3, 5V, GND or GPn.
  const OFFICIAL = ['3V3', '5V', 'GP2', '5V', 'GP3', 'GND', 'GP4', 'GP14', 'GND', 'GP15', 'GP17', 'GP18', 'GP27', 'GND', 'GP22', 'GP23', '3V3', 'GP24', 'GP10', 'GND',
    'GP9', 'GP25', 'GP11', 'GP8', 'GND', 'GP7', 'GP0', 'GP1', 'GP5', 'GND', 'GP6', 'GP12', 'GP13', 'GND', 'GP19', 'GP16', 'GP26', 'GP20', 'GND', 'GP21'];
  is(R.PINS.length === 40, '40 pins');
  OFFICIAL.forEach((name, i) => { const p = R.byPhys(i + 1); is(p && p.name === name && p.phys === i + 1, `pin ${i + 1} is ${name}`); });
  OFFICIAL.forEach((name, i) => { if (name.startsWith('GP')) { const g = +name.slice(2); is(R.physOf(g) === i + 1 && R.gpioOf(i + 1) === g, `GPIO ${g} round trip to pin ${i + 1}`); } });
  const ofType = (t) => R.PINS.filter((p) => p.type === t).map((p) => p.phys).join(',');
  is(ofType('3v3') === '1,17' && ofType('5v') === '2,4', 'power: 3V3 on 1 and 17, 5V on 2 and 4');
  is(ofType('gnd') === '6,9,14,20,25,30,34,39', 'ground on 6, 9, 14, 20, 25, 30, 34, 39 (8 pins)');
  is(ofType('id') === '27,28' && R.byPhys(27).gpio === 0 && R.byPhys(28).gpio === 1, 'ID EEPROM GPIO 0 and 1 on pins 27 and 28');
  const gp = R.PINS.filter((p) => p.type === 'gpio').map((p) => p.gpio).sort((a, b) => a - b);
  is(gp.length === 26 && gp.every((g, i) => g === i + 2), '26 GPIO pins, GPIO 2 to 27');
  is(new Set(R.PINS.filter((p) => p.gpio !== null).map((p) => p.gpio)).size === 28, 'every GPIO number 0 to 27 appears once');
  // Functions: [group, signal, GPIO, physical pin] from the official table and the SPI pin mappings.
  const FNS = [['i2c', 'SDA', 2, 3], ['i2c', 'SCL', 3, 5], ['uart', 'TXD', 14, 8], ['uart', 'RXD', 15, 10], ['pwm', 'PWM0', 12, 32], ['pwm', 'PWM1', 13, 33],
    ['gpclk', 'GPCLK0', 4, 7], ['id', 'ID_SD', 0, 27], ['id', 'ID_SC', 1, 28],
    ['spi0', 'MOSI', 10, 19], ['spi0', 'MISO', 9, 21], ['spi0', 'SCLK', 11, 23], ['spi0', 'CE0', 8, 24], ['spi0', 'CE1', 7, 26],
    ['spi1', 'MOSI', 20, 38], ['spi1', 'MISO', 19, 35], ['spi1', 'SCLK', 21, 40], ['spi1', 'CE0', 18, 12], ['spi1', 'CE1', 17, 11], ['spi1', 'CE2', 16, 36],
    ['pcm', 'PCM_CLK', 18, 12], ['pcm', 'PCM_FS', 19, 35], ['pcm', 'PCM_DIN', 20, 38], ['pcm', 'PCM_DOUT', 21, 40]];
  for (const [grp, sig, g, ph] of FNS) { const p = R.byPhys(ph); is(p.gpio === g && p.fns.some((f) => f.grp === grp && f.sig === sig), `${grp} ${sig} is GPIO ${g} on pin ${ph}`); }
  is(R.PINS.reduce((s, p) => s + p.fns.length, 0) === FNS.length, 'no function beyond the official list');
  const plain = R.PINS.filter((p) => p.type === 'gpio' && !p.fns.length).map((p) => p.phys).join(',');
  is(plain === '13,15,16,18,22,29,31,37' && R.PINS.filter((p) => p.type === 'gpio' && !p.fns.length).every((p) => p.fn === ''), 'plain GPIO pins have no typical function in the table');
  is(R.byPhys(3).fn.includes('1.8 kΩ') && R.byPhys(5).fn.includes('1.8 kΩ') && R.PULLUP_I2C === 1800, 'I2C pull-ups 1.8 kΩ');
  const fl = (f) => R.filterPins(f).join(',');
  is(fl('pwm') === '32,33' && fl('uart') === '8,10' && fl('i2c') === '3,5' && fl('spi0') === '19,21,23,24,26' && fl('spi') === '11,12,19,21,23,24,26,35,36,38,40', 'filters PWM, UART, I2C, SPI');
  is(fl('power') === '1,2,4,17' && fl('gnd').split(',').length === 8 && fl('id') === '27,28' && fl('plain') === plain && R.filterPins('nope').length === 0, 'filters power, ground, ID, plain');
  is(R.byPhys(0) === null && R.byPhys(41) === null && R.byGpio(28) === null && R.byGpio('') === null && R.physOf(99) === null, 'out of range pins');
  // Search.
  const f = (q) => R.find(q).join(',');
  is(f('pin 11') === '11' && f('GPIO17') === '11' && f('gp 17') === '11' && f('bcm 2') === '3' && f('17') === '17,11' && f('3') === '3,5' && f('40') === '40', 'search by pin and GPIO number');
  is(f('SDA') === '3' && f('txd') === '8' && f('CE0') === '12,24' && f('spi1') === '11,12,35,36,38,40' && f('ground').split(',').length === 8 && f('3v3') === '1,17' && f('5V') === '2,4', 'search by signal and power');
  is(f('') === '' && f('zz') === '' && f('pin 0') === '' && f('gpio 30') === '' && f('x') === '', 'search misses');
  // Electrical limits from the official voltage specification tables.
  is(R.LOGIC_V === 3.3 && R.I_PIN === 0.016 && R.I_TOTAL === 0.05, '3.3 V logic, 16 mA per pin, 50 mA total');
  const fam = Object.fromEntries(R.FAMILIES.map((x) => [x.id, x]));
  is(fam.bcm2837.vil === 0.9 && fam.bcm2837.vih === 1.6 && fam.bcm2837.voh === 3.0 && fam.bcm2711.vil === 0.8 && fam.bcm2711.vih === 2.0 && fam.bcm2711.voh === 2.6 && fam.rp1.vih === 2.0 && fam.rp1.voh === 2.9, 'VIL, VIH, VOH per family');
  // Divider: 5 V, 1.8 kΩ over 3.3 kΩ gives 3.2353 V; 1 kΩ over 3.3 kΩ gives 3.8372 V.
  const d1 = R.divider(5, 1800, 3300), d2 = R.divider(5, 1000, 3300), d3 = R.divider(3.3, 10000, 12000, 'bcm2711');
  is(Math.abs(d1.vout - 5 * 3300 / 5100) < 1e-12 && d1.ok && Math.abs(d1.i - 5 / 5100) < 1e-15, 'divider 1.8 k over 3.3 k is safe and high');
  is(Math.abs(d2.vout - 5 * 3300 / 4300) < 1e-12 && !d2.safe && d2.verdict.startsWith('Too high'), 'divider 1 k over 3.3 k is too high');
  is(d3.safe && !d3.high && R.divider(3.3, 10000, 12000, 'bcm2837').high && Math.abs(d3.vout - 1.8) < 1e-12, 'a 1.8 V level fails VIH 2.0 V (Pi 4) but passes 1.6 V (Pi 3)');
  is(R.divider(5, 0, 1000).vout === 5 && !R.divider(5, 0, 1000).safe && R.divider(0, 1, 1) === null && R.divider(5, 1, 0) === null && R.divider(5, 1, 1, 'x') === null && R.divider(NaN, 1, 1) === null, 'divider edge cases');
  let seed = 11; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let k = 0; k < 2000; k++) { const vin = 1 + rnd() * 23, vt = 0.1 + rnd() * (vin - 0.2), r2 = 100 + rnd() * 1e5, r1 = R.r1For(vin, vt, r2), d = R.divider(vin, r1, r2); if (!(d && Math.abs(d.vout - vt) < 1e-9 * vin)) { is(false, `r1For round trip ${vin} ${vt}`); break; } }
  n++;
  is(R.r1For(5, 5, 1000) === null && R.r1For(5, 0, 1000) === null && Math.abs(R.r1For(5, 3.3, 3300) - 1700) < 1e-9, 'r1For edge cases and 5 V to 3.3 V');
  // LED: (3.3 − 2) / 330 = 3.939 mA.
  const l = R.ledCurrent(2, 330); is(Math.abs(l.i - 1.3 / 330) < 1e-15 && l.ok, 'LED 2 V, 330 Ω gives 3.939 mA');
  is(!R.ledCurrent(1.8, 68).ok && R.ledCurrent(1.8, 68).verdict.startsWith('Above the 16') && !R.ledCurrent(2, 330, 13).ok && R.ledCurrent(2, 330, 12).ok, 'LED per pin and total limits');
  is(R.ledCurrent(3.3, 100) === null && R.ledCurrent(2, 0) === null && R.ledCurrent(2, 100, 0) === null && R.ledCurrent(2, 100, 1.5) === null, 'LED edge cases');
  // Cards and hash.
  is(R.PINS.every((p) => { const c = R.pinInfo(p); return c && c.rows.length >= 2 && c.rows.every(([a, b]) => a && b && !/undefined|NaN/.test(b)); }), 'every pin has a card with no empty rows');
  is(R.pinInfo(R.byPhys(2)).warn.includes('not 5 V tolerant') && R.pinInfo(R.byPhys(11)).title === 'GPIO 17' && R.pinInfo(null) === null, 'cards: 5 V warning, GPIO 17 title');
  for (const st of [{ pin: 11, f: 'spi', lbl: 'phys', fam: 'bcm2711', vin: null, r1: null, r2: null }, { pin: 10, f: '', lbl: 'both', fam: 'bcm2837', vin: 5, r1: 1800, r2: 3300 }, { pin: 0, f: 'gnd', lbl: 'bcm', fam: 'rp1', vin: 0, r1: 0, r2: 1 }])
    is(JSON.stringify(R.parseHash(R.makeHash(st))) === JSON.stringify(st), `hash round trip ${JSON.stringify(st)}`);
  const bh = R.parseHash('#pin=99&f=bogus&lbl=x&fam=y&vin=abc&r1=-5&r2=0');
  is(bh.pin === 0 && bh.f === '' && bh.lbl === 'both' && bh.fam === 'bcm2711' && bh.vin === null && bh.r1 === 0 && bh.r2 === 1, 'bad hash values are dropped or clamped');
  const page = rpiRead('src/tool-pages/raspberry-pi-pinout.astro', 'utf8'), comp = rpiRead('src/components/tools/RaspberryPiPinoutTool.astro', 'utf8');
  const dash = /[–—]|\p{Extended_Pictographic}/u;
  is(!dash.test(page) && !dash.test(comp) && !/[–—]/.test(rpiRead('src/sim/raspberry-pi-pinout.js', 'utf8')), 'page, component and engine have no en or em dash or emoji');
  is(comp.includes('data-print') && comp.includes('ZentaCircuits.com · Free to print and share') && comp.includes('not 5 V tolerant') && page.includes('/downloads/raspberry-pi-pinout.pdf'), 'printable block, footer, 3.3 V warning and PDF link');
  is(R.svg().includes('GPIO 17') && (R.svg().match(/<circle|<rect x="\d+(\.\d+)?" y="\d+(\.\d+)?" width="14"/g) || []).length >= 40 && !/NaN|undefined/.test(R.svg()), 'header drawing renders all pins');
  console.log(`${bad ? 'FAIL' : 'PASS'}  Raspberry Pi pinout: ${n} checks (official 40 pin table pin by pin, SPI0 and SPI1 maps, limits, divider and LED, 2000 random round trips, hash, edge cases)`);
  fail += bad;
}
// Breadboard diagram (/tools/breadboard-diagram/): hole counts typed again from the BusBoard datasheets (BB830: 830
// tie points, 630 point IC area, four 50 point rails; BB400: 400 tie points, 300 point IC area, 100 rail points, 60
// vertical columns), Wikipedia's five clip strips either side of the notch with columns a to e and f to j, rails split
// into groups of 25 on some boards, the LED resistor from the Vishay TLDR5400 forward voltage, layout checks and edge cases.
{
  const B = await import('../src/sim/breadboard-diagram.js');
  const { readFileSync: bbRead } = await import('node:fs');
  let bad = 0, n = 0; const is = (c, m) => { n++; if (!c) { bad++; console.log('  FAIL ' + m); } };
  const DS = { full: { total: 830, ic: 630, rail: 200, perRail: 50 }, half: { total: 400, ic: 300, rail: 100, perRail: 25 } };
  for (const [b, d] of Object.entries(DS)) {
    const c = B.counts(b), all = B.holes(b);
    is(c.total === d.total && all.length === d.total && new Set(all).size === d.total, `${b}: ${d.total} holes, all unique`);
    is(c.term === d.ic && c.rail === d.rail && c.rail === 4 * d.perRail, `${b}: ${d.ic} point IC area and ${d.rail} rail points in four rails of ${d.perRail}`);
    const nets = B.nets(b); let cover = 0;
    for (const [k, v] of nets) { cover += v.length; if (k.startsWith('r') ? v.length !== 5 : v.length !== d.perRail) is(false, `${b} net ${k} has ${v.length} holes`); }
    is(cover === d.total && [...nets.keys()].filter((k) => k.startsWith('r')).length === 2 * c.rows, `${b}: every hole in exactly one net, two strips per row`);
    is(all.every((h) => B.parseHole(b, h) && B.netOf(b, h) !== null), `${b}: every hole parses`);
    is(B.railPositions(b).every((p) => p >= 1 && p <= c.rows) && B.railPositions(b).length === d.perRail, `${b}: rail holes line up inside the rows`);
  }
  is(B.rowsOf('full') === 63 && B.rowsOf('half') === 30, 'IC area / 10 holes per row: 63 and 30 rows');
  is(B.counts('half').strips === 60, 'BB400 has 60 vertical five hole columns in the circuit area');
  // Connectivity: a to e of one row share a strip; the notch splits e from f; neighbouring rows are separate.
  is(B.connected('full', 'a1', 'e1') && B.connected('full', 'f63', 'j63') && B.connected('half', 'c17', 'd17'), 'a to e and f to j joined within a row');
  is(!B.connected('full', 'e1', 'f1') && !B.connected('full', 'a1', 'a2') && !B.connected('half', 'j30', 'f29'), 'notch and row boundaries isolate');
  is(B.connected('full', 'tp2', 'tp60') && !B.connected('full', 'tp2', 'tn2') && !B.connected('full', 'tp2', 'bp2'), 'rails run the full length and stay separate');
  is(!B.connected('full', 'tp2', 'tp60', true) && B.connected('full', 'tp2', 'tp30', true) && B.connected('full', 'tp32', 'tp60', true), 'split rails: two groups of 25');
  is(B.counts('full', true).railNets === 8 && [...B.nets('full', true).entries()].filter(([k]) => !k.startsWith('r')).every(([, v]) => v.length === 25), 'split board has 8 rail nets of 25');
  is(B.counts('half', true).railNets === 4 && B.parseHash('#b=half&split=1').split === false, 'split option only on the full board');
  // Edge cases: holes off the board, gaps between rail groups, junk input.
  is(B.parseHole('full', 'a64') === null && B.parseHole('half', 'a31') === null && B.parseHole('full', 'k5') === null && B.parseHole('full', 'a0') === null, 'rows outside the board rejected');
  is(B.parseHole('full', 'tp7') === null && B.parseHole('full', 'tp1') === null && B.parseHole('half', 'tp6') === null && B.parseHole('full', 'TP8')?.id === 'tp8', 'rail gaps rejected, case ignored');
  is(B.netOf('full', '') === null && B.netOf('nope', 'a1') === null && !B.connected('full', 'a1', 'zz') && B.holeInfo('full', 'q9') === null && B.holes('x').length === 0, 'junk input');
  is(B.holeInfo('full', 'c12').count === 5 && B.holeInfo('full', 'c12').netName === 'Row 12, a to e' && B.holeInfo('full', 'tn10').count === 50 && B.holeInfo('full', 'tn10', true).netName === 'Top − rail, left half', 'hole cards');
  // LED resistor: (5 − 1.8) / 20 mA = 160 Ω, next E12 value up 180 Ω, 17.78 mA typical, 15.56 mA at VF max.
  const L = B.ledResistor();
  is(Math.abs(L.exact - 160) < 1e-9 && L.r === 180 && Math.abs(L.iTyp - 3.2 / 180) < 1e-12 && Math.abs(L.iLow - 2.8 / 180) < 1e-12, 'LED resistor 160 Ω exact, 180 Ω E12');
  is(L.bands.join(',') === 'brown,grey,brown,gold' && Math.abs(L.p - (3.2 / 180) ** 2 * 180) < 1e-12 && L.iTyp < B.LED.iMax, 'colour bands, power and current inside the 50 mA rating');
  is(B.nextE12(160) === 180 && B.nextE12(180) === 180 && B.nextE12(0) === null && B.ledResistor(1.5) === null && B.ledResistor(5, 1.8, 0) === null, 'E12 pick and invalid LED inputs');
  // Layout checker: the LED loop lights, the one row mistake shorts the LED, the DIP keeps 8 pins apart.
  for (const b of ['full', 'half']) {
    const ok = B.analyse(b, B.overlayParts('led')), sh = B.analyse(b, B.overlayParts('short')), ic = B.analyse(b, B.overlayParts('dip'));
    is(ok.ok && ok.loop.lit && Math.abs(ok.loop.iLed - L.iTyp) < 1e-12 && ok.nets.length === 5, `${b}: LED layout closes the loop at ${L.iTyp}`);
    is(!sh.ok && !sh.loop.lit && sh.loop.iLed === 0 && Math.abs(sh.loop.iR - 5 / 180) < 1e-12 && sh.issues.length === 1, `${b}: LED with both legs in one row is shorted`);
    is(ic.ok && ic.parts[0].ok && ic.nets.length === 8, `${b}: 8 pin DIP across the notch, 8 separate strips`);
  }
  const wrong = B.analyse('half', [{ id: 'X', kind: 'wire', legs: ['a1', 'a40'] }]);
  is(!wrong.ok && wrong.issues[0].includes('a40'), 'part off the board is reported');
  const open = B.analyse('full', B.overlayParts('led').filter((p) => p.id !== 'W2'));
  is(!open.ok && !open.loop.lit && open.loop.iLed === 0, 'missing ground jumper leaves the loop open');
  // Random connectivity: holes share a net exactly when they share a row and a side, or a rail.
  let seed = 11; const rnd = (k) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % k; };
  for (const b of ['full', 'half']) {
    const all = B.holes(b); let wrongPairs = 0;
    for (let k = 0; k < 3000; k++) {
      const x = B.parseHole(b, all[rnd(all.length)]), y = B.parseHole(b, all[rnd(all.length)]);
      const want = x.kind === 'term' && y.kind === 'term' ? x.row === y.row && (B.COLS.indexOf(x.col) < 5) === (B.COLS.indexOf(y.col) < 5) : x.kind === 'rail' && y.kind === 'rail' && x.rail === y.rail;
      if (B.connected(b, x.id, y.id) !== want) wrongPairs++;
    }
    is(wrongPairs === 0, `${b}: 3000 random hole pairs agree with the strip rule`);
  }
  for (const st of [{ b: 'full', split: false, h: '', ex: '' }, { b: 'half', split: false, h: 'c7', ex: 'led' }, { b: 'full', split: true, h: 'tp32', ex: 'dip' }, { b: 'full', split: false, h: 'bn60', ex: 'short' }]) is(JSON.stringify(B.parseHash(B.makeHash(st))) === JSON.stringify(st), `hash round trip ${JSON.stringify(st)}`);
  is(JSON.stringify(B.parseHash('#b=huge&h=z9&ex=nope&split=2')) === JSON.stringify({ b: 'full', split: false, h: '', ex: '' }) && B.parseHash('#b=half&h=a45').h === '', 'bad hash values are dropped');
  const sv = B.svg('full', { parts: B.overlayParts('led'), hl: B.netHoles('full', 'a5'), sel: 'a5', hit: true }), sh = B.svg('half', { strips: true });
  is(!/NaN|undefined|Infinity/.test(sv + sh) && (sv.match(/data-h=/g) || []).length === 830 && B.svg('nope') === '', 'drawings render with one hit target per hole');
  const page = bbRead('src/tool-pages/breadboard-diagram.astro', 'utf8'), comp = bbRead('src/components/tools/BreadboardDiagramTool.astro', 'utf8');
  const dash = /[–—]|\p{Extended_Pictographic}/u;
  is(!dash.test(page) && !dash.test(comp) && !/[–—]/.test(bbRead('src/sim/breadboard-diagram.js', 'utf8')), 'page, component and engine have no en or em dash or emoji');
  is(comp.includes('data-print') && comp.includes('ZentaCircuits.com · Free to print and share') && page.includes('/downloads/breadboard-diagram.pdf'), 'printable block, footer and PDF link');
  console.log(`${bad ? 'FAIL' : 'PASS'}  Breadboard diagram: ${n} checks (830 and 400 hole counts, strips and rails, split rails, LED resistor, layout checker, 6000 random pairs, hash, edge cases)`);
  fail += bad;
}
// Modulation lab (src/sim/am.js, /communication/amplitude-modulation/): AM wave against the textbook formulas
// recomputed here (carrier Ac, sidebands m·Ac/2, Pt = Pc(1 + m²/2), efficiency m²/(2 + m²), bandwidth 2fm, index from
// Vmax and Vmin), the envelope detector against m·Ac inside its formula range, overmodulation splatter, the power
// curve, and a corner sweep over every slider's extremes with every output finite and physically bounded.
import * as AM from '../src/sim/am.js';
{
  let bad = 0, n = 0, rowsChecked = 0, notes = 0;
  const chk = (ok, msg) => { n++; if (!ok) { bad++; console.log(`FAIL  modulation lab: ${msg}`); } };
  const cases = [
    { name: 'typical 50 kHz carrier, 500 Hz tone, m 0.5', p: { ...AM.DEFAULTS } },
    { name: 'small 5 kHz carrier, 100 Hz tone, 0.5 V, m 0.05', p: { fc: 5e3, fm: 100, Ac: 0.5, m: 0.05, R: 100e3, C: 22e-9, vd: 0 } },
    { name: 'large 100 kHz carrier, 1 kHz tone, 10 V, m 1', p: { fc: 100e3, fm: 1000, Ac: 10, m: 1, R: 10e3, C: 10e-9, vd: 0.7 } },
    { name: 'broadcast like 20 kHz carrier, 200 Hz tone, m 0.8', p: { fc: 20e3, fm: 200, Ac: 2, m: 0.8, R: 47e3, C: 10e-9, vd: 0.2 } },
  ];
  for (const c of cases) {
    const r = AM.analyse(c.p), q = r.p, M = r.meas;
    // Independent textbook values.
    const Pc = q.Ac ** 2 / 2, Pt = Pc * (1 + q.m ** 2 / 2), eta = (q.m ** 2 / (2 + q.m ** 2)) * 100;
    chk(Math.abs(M.Acar - q.Ac) / q.Ac < 1e-6, `${c.name}: carrier ${M.Acar} vs ${q.Ac}`);
    chk(Math.abs(M.Ausb - (q.m * q.Ac) / 2) < 1e-6 * q.Ac && Math.abs(M.Alsb - (q.m * q.Ac) / 2) < 1e-6 * q.Ac, `${c.name}: sidebands ${M.Ausb}, ${M.Alsb}`);
    chk(Math.abs(M.P - Pt) / Pt < 1e-6, `${c.name}: power ${M.P} vs ${Pt}`);
    chk(Math.abs(M.eta * 100 - eta) < 1e-4, `${c.name}: efficiency ${M.eta * 100} vs ${eta}`);
    chk(M.bw === (q.m > 0 ? 2 * q.fm : 0), `${c.name}: bandwidth ${M.bw}`);
    chk(Math.abs(M.mMeas - q.m) < 1e-6, `${c.name}: index from Vmax and Vmin ${M.mMeas}`);
    for (const row of r.rows) { if (row.note) { notes++; continue; } rowsChecked++; chk(row.pass, `${c.name}: ${row.name} theory ${row.theory} sim ${row.sim}`); }
    console.log(`PASS  modulation lab ${c.name}: carrier ${M.Acar.toPrecision(6)} V, sideband ${M.Ausb.toPrecision(6)} V, Pt ${M.P.toPrecision(6)} W (theory ${Pt.toPrecision(6)}), detector ${M.d1.toPrecision(4)} V`.replace(/^PASS/, bad ? 'FAIL' : 'PASS'));
  }
  // Detector inside its range: the recovered tone is within 10 % of m·Ac, the textbook peak detector result.
  const det = AM.analyse({ fc: 100e3, fm: 500, Ac: 5, m: 0.6, R: 22e3, C: 4.7e-9, vd: 0.3 });
  chk(!AM.detectorNote(det.p) && Math.abs(det.meas.d1 - 3) / 3 < 0.1 && det.meas.thd < 0.05, `detector 100 kHz, m 0.6: ${det.meas.d1} V, THD ${det.meas.thd}`);
  // Diagonal clipping: RC well above √(1 − m²)/(ωm m) distorts the tone; same circuit with a short RC does not.
  const lim = AM.rcMax(0.8, 1000);
  chk(Math.abs(lim - Math.sqrt(1 - 0.64) / (2 * Math.PI * 1000 * 0.8)) < 1e-15, 'rcMax formula');
  const clip = AM.analyse({ fc: 100e3, fm: 1000, Ac: 5, m: 0.8, R: 100e3, C: 47e-9, vd: 0 }), ok = AM.analyse({ fc: 100e3, fm: 1000, Ac: 5, m: 0.8, R: 10e3, C: 4.7e-9, vd: 0 });
  chk(AM.detectorNote(clip.p) === 'diag' && clip.meas.thd > 5 * ok.meas.thd && clip.meas.d1 < 0.8 * ok.meas.d1, `diagonal clipping THD ${clip.meas.thd} vs ${ok.meas.thd}`);
  // Overmodulation: extra sidebands at fc ± 2fm appear only above m = 1.
  const sb2 = (m) => AM.analyse({ ...AM.DEFAULTS, m }).spec.filter((b) => Math.abs(b.j) === 2).reduce((a, b) => a + b.amp, 0);
  chk(sb2(0.9) < 1e-9 && sb2(1.5) > 0.05 * AM.DEFAULTS.Ac, `splatter at fc ± 2fm: m 0.9 ${sb2(0.9)}, m 1.5 ${sb2(1.5)}`);
  // Power curve from the envelope: 1 + m²/2 and m²/(2 + m²) up to m = 1.
  const pc = AM.powerCurve(151);
  for (let i = 0; i < pc.m.length; i++) if (pc.m[i] <= 1) { chk(Math.abs(pc.pt[i] - (1 + pc.m[i] ** 2 / 2)) < 1e-6, `power curve m ${pc.m[i]}`); chk(Math.abs(pc.eta[i] - (pc.m[i] ** 2 / (2 + pc.m[i] ** 2)) * 100) < 1e-4, `efficiency curve m ${pc.m[i]}`); }
  // Corner sweep: every slider at both ends (and m through 1).
  let combos = 0;
  const ends = (a) => [a[0], a[a.length - 1]];
  for (const fc of ends(AM.FCS)) for (const fm of ends(AM.FMS)) for (const Ac of ends(AM.ACS)) for (const m of [0, 0.5, 1, AM.M_MAX]) for (const R of ends(AM.RS)) for (const C of ends(AM.CS)) for (const vd of ends(AM.VDS)) {
    const r = AM.analyse({ fc, fm, Ac, m, R, C, vd }), M = r.meas; combos++;
    const peak = Ac * (1 + m);
    const finite = [M.Acar, M.Ausb, M.P, M.eta, M.mMeas, M.bw, M.d1, M.dDC, M.thd, M.ripple].every(Number.isFinite) && r.sim.vo.every(Number.isFinite);
    let vlo = Infinity, vhi = -Infinity; for (const v of r.sim.vo) { vlo = Math.min(vlo, v); vhi = Math.max(vhi, v); }
    chk(finite, `corner ${JSON.stringify(r.p)}: non finite output`);
    chk(vlo >= -1e-12 && vhi <= peak + 1e-9 && M.P <= (peak * peak) / 2 + 1e-9 && M.eta >= 0 && M.eta < 1 && M.mMeas <= 1 + 1e-12, `corner ${JSON.stringify(r.p)}: out of bounds vo ${vlo}..${vhi}, P ${M.P}, eta ${M.eta}`);
    for (const row of r.rows) { if (row.note) { notes++; continue; } rowsChecked++; chk(row.pass, `corner ${JSON.stringify(r.p)}: ${row.name} theory ${row.theory} sim ${row.sim} err ${row.err}`); }
  }
  // Random settings inside the lists: every theory row passes or is marked outside its range.
  let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  for (let i = 0; i < 300; i++) {
    const r = AM.analyse({ fc: pick(AM.FCS), fm: pick(AM.FMS), Ac: pick(AM.ACS), m: Math.round(rnd() * 30) * 0.05, R: pick(AM.RS), C: pick(AM.CS), vd: pick(AM.VDS) });
    for (const row of r.rows) { if (row.note) { notes++; continue; } rowsChecked++; chk(row.pass, `random ${JSON.stringify(r.p)}: ${row.name} theory ${row.theory} sim ${row.sim} err ${row.err}`); }
  }
  console.log(`${bad ? 'FAIL' : 'PASS'}  modulation lab: 4 cases at typical, small and large values, detector and diagonal clipping, splatter, power curve, ${combos} corner combinations, 300 random settings, ${rowsChecked} theory rows, ${notes} rows outside formula range, ${n} checks`);
  fail += bad;
}
// Standard resistor values (/tools/standard-resistor-values/): the six IEC 60063 lists against an independent copy typed
// from the eseries Python package (github.com/rob-smallshire/eseries, eseries.py, _E and _TOLERANCE), the formula
// round(10^(i/n)) with exactly the documented exceptions (eight E24 values, 9.20 in E192), nesting, the nearest value
// finder across decades, two resistor matches, colour bands, input parsing, random round trips, hash and edge cases.
import * as SRV from '../src/sim/standard-resistor-values.js';
{
  let n = 0, bad = 0;
  const ck = (ok, msg) => { n++; if (!ok) { bad++; console.log('FAIL  standard resistor values: ' + msg); } };
  const REF = { E6: [10, 15, 22, 33, 47, 68], E12: [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82], E24: [10, 11, 12, 13, 15, 16, 18, 20, 22, 24, 27, 30, 33, 36, 39, 43, 47, 51, 56, 62, 68, 75, 82, 91], E48: [100, 105, 110, 115, 121, 127, 133, 140, 147, 154, 162, 169, 178, 187, 196, 205, 215, 226, 237, 249, 261, 274, 287, 301, 316, 332, 348, 365, 383, 402, 422, 442, 464, 487, 511, 536, 562, 590, 619, 649, 681, 715, 750, 787, 825, 866, 909, 953], E96: [100, 102, 105, 107, 110, 113, 115, 118, 121, 124, 127, 130, 133, 137, 140, 143, 147, 150, 154, 158, 162, 165, 169, 174, 178, 182, 187, 191, 196, 200, 205, 210, 215, 221, 226, 232, 237, 243, 249, 255, 261, 267, 274, 280, 287, 294, 301, 309, 316, 324, 332, 340, 348, 357, 365, 374, 383, 392, 402, 412, 422, 432, 442, 453, 464, 475, 487, 499, 511, 523, 536, 549, 562, 576, 590, 604, 619, 634, 649, 665, 681, 698, 715, 732, 750, 768, 787, 806, 825, 845, 866, 887, 909, 931, 953, 976], E192: [100, 101, 102, 104, 105, 106, 107, 109, 110, 111, 113, 114, 115, 117, 118, 120, 121, 123, 124, 126, 127, 129, 130, 132, 133, 135, 137, 138, 140, 142, 143, 145, 147, 149, 150, 152, 154, 156, 158, 160, 162, 164, 165, 167, 169, 172, 174, 176, 178, 180, 182, 184, 187, 189, 191, 193, 196, 198, 200, 203, 205, 208, 210, 213, 215, 218, 221, 223, 226, 229, 232, 234, 237, 240, 243, 246, 249, 252, 255, 258, 261, 264, 267, 271, 274, 277, 280, 284, 287, 291, 294, 298, 301, 305, 309, 312, 316, 320, 324, 328, 332, 336, 340, 344, 348, 352, 357, 361, 365, 370, 374, 379, 383, 388, 392, 397, 402, 407, 412, 417, 422, 427, 432, 437, 442, 448, 453, 459, 464, 470, 475, 481, 487, 493, 499, 505, 511, 517, 523, 530, 536, 542, 549, 556, 562, 569, 576, 583, 590, 597, 604, 612, 619, 626, 634, 642, 649, 657, 665, 673, 681, 690, 698, 706, 715, 723, 732, 741, 750, 759, 768, 777, 787, 796, 806, 816, 825, 835, 845, 856, 866, 876, 887, 898, 909, 920, 931, 942, 953, 965, 976, 988] };
  const TOL = { E6: 20, E12: 10, E24: 5, E48: 2, E96: 1, E192: 0.5 };
  for (const s of SRV.NAMES) {
    ck(JSON.stringify(SRV.SERIES[s].list) === JSON.stringify(REF[s]), `${s} list differs from the eseries copy`);
    ck(SRV.SERIES[s].list.length === SRV.SERIES[s].n, `${s} has ${SRV.SERIES[s].list.length} values`);
    ck(SRV.SERIES[s].tol === TOL[s], `${s} tolerance`);
    ck(SRV.SERIES[s].list.every((v, i, a) => i === 0 || v > a[i - 1]), `${s} not increasing`);
  }
  const exc = (s) => SRV.exceptions(s).map((x) => x.official).join(',');
  ck(exc('E24') === '27,30,33,36,39,43,47,82', `E24 exceptions ${exc('E24')}`);
  ck(exc('E48') === '' && exc('E96') === '', 'E48 and E96 follow the formula');
  ck(exc('E192') === '920', `E192 exceptions ${exc('E192')}`);
  // Nesting: E6 in E12 in E24; E48 in E96 in E192.
  const sub = (a, b) => SRV.SERIES[a].list.every((v) => SRV.SERIES[b].list.includes(v));
  ck(sub('E6', 'E12') && sub('E12', 'E24') && sub('E48', 'E96') && sub('E96', 'E192'), 'nesting');
  ck(!SRV.SERIES.E96.list.includes(470) && SRV.SERIES.E96.list.includes(464) && SRV.SERIES.E96.list.includes(475), 'E24 4.7 is not in E96');
  // Nearest value: hand cases.
  const near = (s, r) => SRV.nearest(s, r);
  ck(near('E12', 9500).best === 10000 && near('E12', 9500).below === 8200, 'E12 9.5k');
  ck(near('E12', 666.7).best === 680 && near('E12', 666.7).below === 560, 'E12 666.7');
  ck(near('E24', 4700).exact && near('E24', 4700).err === 0, 'E24 exact 4.7k');
  ck(near('E12', 26363.6).best === 27000 && near('E96', 26363.6).best === 26100 && near('E96', 26363.6).above === 26700, 'divider R1');
  ck(near('E192', 26363.6).best === 26400, 'E192 26.4k');
  ck(near('E24', 0.95).best === 0.91 && near('E24', 0.95).above === 1, 'below 1 ohm across a decade');
  ck(near('E96', 9.9e6).above === 10e6, 'across the top of a decade');
  ck(near('E6', 0) === null && near('E6', -5) === null && near('E6', NaN) === null && near('E99', 10) === null, 'invalid input');
  // Random: every exact value comes back exact; the nearest is never further than either neighbour; below <= r <= above.
  let rnd = 0;
  for (let k = 0; k < 3000; k++) {
    const s = SRV.NAMES[k % 6], r = 10 ** (Math.random() * 8 - 1), x = near(s, r);
    ck(x.below <= r * (1 + 1e-9) && x.above >= r * (1 - 1e-9), `bracket ${s} ${r}`);
    ck(Math.abs(x.err) <= Math.min(Math.abs(x.errBelow), Math.abs(x.errAbove)) + 1e-9, `nearest ${s} ${r}`);
    const m = SRV.mant(s)[k % SRV.SERIES[s].n] * 10 ** ((k % 7) - 1), y = near(s, Number(m.toPrecision(6)));
    ck(y.exact && Math.abs(y.best - m) < m * 1e-9, `exact ${s} ${m}`);
    // The largest step in any series keeps the worst error under half the step ratio.
    const steps = SRV.mant(s).map((v, i, a) => (i + 1 < a.length ? a[i + 1] : 10 * a[0]) / v);
    ck(Math.abs(x.err) <= (Math.max(...steps) - 1) * 50 + 1e-9, `error bound ${s}`);
    rnd++;
  }
  // Two resistor match never worse than the single nearest part.
  for (const [s, r] of [['E24', 26363.6], ['E12', 26363.6], ['E6', 1234], ['E96', 777]]) {
    const p = SRV.pair(s, r), one = Math.abs(near(s, r).err);
    ck(Math.abs(p.series.err) <= one + 1e-9 && Math.abs(p.parallel.err) <= one + 1e-9, `pair ${s} ${r}`);
    ck(Math.abs(p.series.a + p.series.b - p.series.v) < 1e-6 && Math.abs(1 / (1 / p.parallel.a + 1 / p.parallel.b) - p.parallel.v) < 1e-6, `pair sums ${s}`);
  }
  ck(SRV.pair('E24', 26363.6).series.a === 2400 && SRV.pair('E24', 26363.6).series.b === 24000, 'E24 pair 2.4k + 24k');
  // Bands and codes.
  ck(SRV.bands(4700, 'E24').join() === 'yellow,violet,red,gold', 'bands 4.7k E24');
  ck(SRV.bands(26700, 'E96').join() === 'red,blue,violet,red,brown', 'bands 26.7k E96');
  ck(SRV.bands(4.7, 'E12').join() === 'yellow,violet,gold,silver', 'bands 4.7 ohm');
  ck(SRV.bands(0.47, 'E12').join() === 'yellow,violet,silver,silver', 'bands 0.47 ohm');
  ck(SRV.rkm(4700) === '4K7' && SRV.rkm(470) === '470R' && SRV.rkm(4.7) === '4R7' && SRV.rkm(1e6) === '1M' && SRV.rkm(26100) === '26K1', 'RKM');
  ck(SRV.ohms(26100) === '26.1 kΩ' && SRV.ohms(1e6) === '1 MΩ' && SRV.ohms(0.47) === '0.47 Ω', 'ohms format');
  const P = [['4k7', 4700], ['4.7k', 4700], ['470R', 470], ['1M', 1e6], ['1M5', 1.5e6], ['2,200', 2200], ['1.5 kΩ', 1500], ['10 ohm', 10], ['4R7', 4.7], ['0.47', 0.47], ['1e3', 1000]];
  for (const [t, v] of P) ck(Math.abs(SRV.parseOhms(t) - v) < 1e-9, `parse ${t}`);
  for (const t of ['', 'abc', 'k', '4.7.1k', '--3', null, undefined]) ck(Number.isNaN(SRV.parseOhms(t)), `parse rejects ${t}`);
  // Hash round trips and bad hashes.
  for (let k = 0; k < 500; k++) { const st = { s: SRV.NAMES[k % 6], r: Number((10 ** (Math.random() * 7)).toPrecision(6)) }; const b = SRV.parseHash('#' + SRV.makeHash(st)); ck(b.s === st.s && Math.abs(b.r - st.r) < st.r * 1e-9, 'hash round trip'); }
  ck(JSON.stringify(SRV.parseHash('#s=E7&r=abc')) === JSON.stringify({ s: 'E24', r: 4700 }) && SRV.parseHash('').r === 4700, 'bad hash');
  console.log(`${bad ? 'FAIL' : 'PASS'}  standard resistor values: ${n} checks (six lists against the eseries copy, formula exceptions, nesting, nearest values, ${rnd} random targets, pairs, bands, parsing, hash, edge cases)`);
  fail += bad;
}

// RTD Pt100 table (/tools/rtd-pt100-table/): the Callendar-Van Dusen equation with the IEC 60751 coefficients (A and B
// as in the Adafruit MAX31865 driver, RTD_A 3.9083e-3 and RTD_B -5.775e-7), checked against published IEC 60751 table
// points to 0.01 Ω, an independent recomputation of every 1 °C row, the exact inverse, slope, Pt1000 scaling, class A
// and B tolerances, hash round trips and edge cases.
import * as RTD from '../src/sim/rtd-pt100-table.js';
{
  let n = 0, bad = 0;
  const ck = (ok, msg) => { n++; if (!ok) { bad++; console.log('FAIL  RTD Pt100 table: ' + msg); } };
  const PUB = [[-200, 18.52], [-100, 60.26], [-50, 80.31], [-40, 84.27], [0, 100.0], [25, 109.73], [50, 119.4], [100, 138.51], [150, 157.33], [200, 175.86], [300, 212.05], [400, 247.09], [500, 280.98], [600, 313.71], [700, 345.28], [800, 375.7], [850, 390.48]];
  for (const [t, r] of PUB) ck(RTD.resistance(t).toFixed(2) === r.toFixed(2), `Pt100 at ${t} °C: ${RTD.resistance(t).toFixed(3)} vs ${r}`);
  ck(RTD.A === 3.9083e-3 && RTD.B === -5.775e-7 && RTD.C === -4.183e-12, 'coefficients');
  ck(Math.abs(RTD.alpha() - 0.00385) < 1e-5 && RTD.alpha().toFixed(5) === '0.00385', `alpha ${RTD.alpha()}`);
  // Independent recomputation, every degree, both sensors, and continuity at 0 °C.
  let rows = 0;
  for (let t = -200; t <= 850; t++) {
    const x = 1 + 3.9083e-3 * t - 5.775e-7 * t * t + (t < 0 ? -4.183e-12 * (t - 100) * t * t * t : 0);
    ck(Math.abs(RTD.resistance(t) - 100 * x) < 1e-9 && Math.abs(RTD.resistance(t, 1000) - 1000 * x) < 1e-8, `row ${t}`);
    ck(Math.abs(RTD.temperature(RTD.resistance(t)) - t) < 1e-7 && Math.abs(RTD.temperature(RTD.resistance(t, 1000), 1000) - t) < 1e-7, `inverse ${t}`);
    const sl = (RTD.resistance(t + 1e-4) - RTD.resistance(t - 1e-4)) / 2e-4;
    ck(Math.abs(RTD.slope(t) - sl) < 1e-5 && RTD.slope(t) > 0, `slope ${t}`);
    if (t > -200) ck(RTD.resistance(t) > RTD.resistance(t - 1), `increasing ${t}`);
    rows++;
  }
  ck(Math.abs(RTD.resistance(-1e-9) - RTD.resistance(1e-9)) < 1e-9, 'continuous at 0 °C');
  ck(RTD.table().length === 1051 && RTD.decadeRows().length === 106 && RTD.decadeRows().at(-1).cells.filter((c) => c !== null).length === 1, 'table sizes');
  // Random resistances anywhere in range invert and round trip.
  for (let k = 0; k < 2000; k++) { const r = 18.52 + Math.random() * (390.48 - 18.52), t = RTD.temperature(r); ck(Math.abs(RTD.resistance(t) - r) < 1e-9 && t >= -200.01 && t <= 850.01, `random r ${r}`); }
  ck(RTD.temperature(110).toFixed(2) === '25.68' && RTD.temperature(101).toFixed(2) === '2.56', 'worked examples');
  ck(Math.abs(RTD.tolA(100) - 0.35) < 1e-12 && Math.abs(RTD.tolB(100) - 0.8) < 1e-12 && Math.abs(RTD.tolB(-200) - 1.3) < 1e-12, 'class A and B');
  ck(Number.isNaN(RTD.resistance(NaN)) && Number.isNaN(RTD.temperature(0)) && Number.isNaN(RTD.temperature(-5)) && Number.isNaN(RTD.temperature(Infinity)), 'invalid input');
  for (let k = 0; k < 300; k++) {
    const s = k % 2 ? 'pt1000' : 'pt100', t = Math.round(Math.random() * 1050 - 200), st = k % 3 ? { s, mode: 't', t } : { s, mode: 'r', r: RTD.resistance(t, RTD.SENSORS[s].r0) };
    const b = RTD.parseHash('#' + RTD.makeHash(st));
    ck(b.s === s && Math.abs(b.t - t) < 1e-5, `hash ${JSON.stringify(st)}`);
  }
  const d = RTD.parseHash('#s=pt50&t=9999');
  ck(d.s === 'pt100' && d.t === 850 && RTD.parseHash('').t === 100, 'bad hash');
  console.log(`${bad ? 'FAIL' : 'PASS'}  RTD Pt100 table: ${n} checks (${PUB.length} published points, ${rows} rows recomputed with inverse and slope, Pt1000, 2000 random inversions, classes, hash, edge cases)`);
  fail += bad;
}
// Thermocouple table (/tools/thermocouple-table/): NIST ITS-90 reference functions for types K, J, T, E, N, R, S and B,
// checked against published NIST table points (fetched 14 Dec 2026 from https://its90.nist.gov/downloadFiles/type_<x>.tab.txt,
// each printed to 0.001 mV), the NIST inverse polynomials inside their stated error bands (allcoeff.tab.txt), the exact
// inverse, round trips, continuity at the range joins, cold junction compensation, range edges, hash and invalid input.
import * as TC from '../src/sim/thermocouple-table.js';
{
  let n = 0, bad = 0;
  const ck = (ok, msg) => { n++; if (!ok) { bad++; console.log('FAIL  thermocouple table: ' + msg); } };
  const NIST = {
    K: [[-200, -5.891], [-100, -3.554], [0, 0], [25, 1.0], [100, 4.096], [300, 12.209], [500, 20.644], [800, 33.275], [1000, 41.276], [1200, 48.838], [1372, 54.886]],
    J: [[-210, -8.095], [-100, -4.633], [0, 0], [25, 1.277], [100, 5.269], [400, 21.848], [760, 42.919], [1000, 57.953], [1200, 69.553]],
    T: [[-270, -6.258], [-200, -5.603], [-100, -3.379], [0, 0], [25, 0.992], [100, 4.279], [200, 9.288], [300, 14.862], [400, 20.872]],
    E: [[-270, -9.835], [-200, -8.825], [-100, -5.237], [0, 0], [25, 1.495], [100, 6.319], [500, 37.005], [800, 61.017], [1000, 76.373]],
    N: [[-270, -4.345], [-200, -3.99], [-100, -2.407], [0, 0], [25, 0.659], [100, 2.774], [600, 20.613], [1000, 36.256], [1300, 47.513]],
    R: [[-50, -0.226], [0, 0], [25, 0.141], [100, 0.647], [500, 4.471], [1000, 10.506], [1100, 11.85], [1500, 17.451], [1700, 20.222], [1768, 21.101]],
    S: [[-50, -0.236], [0, 0], [25, 0.143], [100, 0.646], [500, 4.233], [1000, 9.587], [1100, 10.757], [1500, 15.582], [1700, 17.947], [1768, 18.693]],
    B: [[0, 0], [25, -0.002], [50, 0.002], [100, 0.033], [250, 0.291], [500, 1.242], [700, 2.431], [1000, 4.834], [1500, 10.099], [1820, 13.82]],
  };
  let pts = 0;
  for (const k of TC.ORDER) for (const [t, e] of NIST[k]) { pts++; ck(TC.fix(TC.emf(k, t), 3) === e.toFixed(3), `${k} at ${t} °C: ${TC.emf(k, t)} vs NIST ${e}`); }
  // NIST inverse polynomials: within the stated error band. The bands are printed to 0.01 °C (0.001 °C or finer for the
  // R and S high ranges), so allow half of that last digit: the type J range below 0 °C peaks at +0.033 °C against a
  // printed +0.03, and type N above 600 °C at +0.021 against +0.02. Their mV range ends match the reference function.
  let inv = 0, worst = 0;
  for (const k of TC.ORDER) for (const s of TC.TYPES[k].inv) {
    const slack = s.err.every((x) => Math.abs(x * 100 - Math.round(x * 100)) < 1e-9) ? 0.005 : 0.0005;
    ck(Math.abs(TC.emf(k, s.tlo) - s.elo) < 0.0011 && Math.abs(TC.emf(k, s.thi) - s.ehi) < 0.0011, `${k} inverse range ends ${s.tlo} to ${s.thi}`);
    for (let j = 0; j <= 400; j++) {
      const t = s.tlo + ((s.thi - s.tlo) * j) / 400, e = TC.emf(k, t), r = TC.nistInverse(k, e); inv++;
      const p = s.d.reduceRight((a, c) => a * e + c, 0); // this segment's polynomial, even where segments overlap
      worst = Math.max(worst, (p - t - s.err[1]) / slack, (s.err[0] - (p - t)) / slack);
      ck(p - t >= s.err[0] - slack && p - t <= s.err[1] + slack, `${k} NIST inverse at ${t.toFixed(2)} °C off by ${(p - t).toFixed(4)}`);
      if (e >= s.elo && e <= s.ehi) ck(r && Math.abs(r.t - t) < 0.06, `${k} nistInverse at ${t.toFixed(2)} °C`);
    }
  }
  // Every 1 °C row: exact inverse round trip, increasing EMF over the invertible range, Seebeck coefficient positive there.
  let rows = 0;
  for (const k of TC.ORDER) {
    const tab = TC.table(k), T = TC.TYPES[k];
    ck(tab[0].t === T.tmin && tab.at(-1).t === Math.floor(T.tmax) && tab.length === Math.floor(T.tmax) - T.tmin + 1, `${k} table size`);
    ck(TC.decadeRows(k).flatMap((r) => r.cells).filter((c) => c !== null).length === tab.length, `${k} decade rows`);
    for (const { t, e, s } of tab) {
      rows++;
      ck(Number.isFinite(e) && Number.isFinite(s), `${k} finite at ${t}`);
      if (t >= TC.invMin(k)) { ck(Math.abs(TC.temperature(k, e) - t) < 1e-6, `${k} round trip ${t}`); ck(s > 0, `${k} Seebeck positive ${t}`); }
      if (t > TC.invMin(k)) ck(e > TC.emf(k, t - 1), `${k} increasing at ${t}`);
    }
    for (const s of T.ref.slice(1)) ck(Math.abs(TC.emf(k, s.lo - 1e-9) - TC.emf(k, s.lo + 1e-9)) < 1e-6, `${k} continuous at ${s.lo}`);
  }
  // Random EMFs anywhere in range invert and round trip.
  for (let j = 0; j < 4000; j++) { const k = TC.ORDER[j % 8], [lo, hi] = TC.emfRange(k), e = lo + Math.random() * (hi - lo), t = TC.temperature(k, e); ck(Math.abs(TC.emf(k, t) - e) < 1e-9, `${k} random ${e}`); }
  // Cold junction compensation: meter mV plus E(Tcj) gives the hot junction; °C to meter mV is the reverse.
  for (let j = 0; j < 2000; j++) {
    const k = TC.ORDER[j % 8], T = TC.TYPES[k], th = Math.max(TC.invMin(k), T.tmin) + Math.random() * (T.tmax - TC.invMin(k)), cj = Math.random() * 50;
    const m = TC.toMeter(k, th, cj), b = TC.fromMeter(k, m.mv, cj);
    ck(m.ok && b.ok && Math.abs(b.t - th) < 1e-7 && Math.abs(b.total - TC.emf(k, th)) < 1e-12, `${k} CJC round trip ${th} with ${cj}`);
  }
  const w = TC.fromMeter('K', 10, 25);
  ck(TC.fix(w.ecj, 3) === '1.000' && TC.fix(w.total, 3) === '11.000' && w.t.toFixed(1) === '270.7' && w.raw.toFixed(1) === '246.2', `worked example K ${w.t} ${w.raw}`);
  ck(TC.fix(TC.toMeter('J', 400, 30).mv, 3) === '20.311', `worked example J ${TC.toMeter('J', 400, 30).mv}`);
  // Range edges and invalid input.
  for (const k of TC.ORDER) {
    const T = TC.TYPES[k];
    ck(Number.isFinite(TC.emf(k, T.tmin)) && Number.isFinite(TC.emf(k, T.tmax)) && Number.isNaN(TC.emf(k, T.tmin - 0.01)) && Number.isNaN(TC.emf(k, T.tmax + 0.01)), `${k} temperature edges`);
    const [lo, hi] = TC.emfRange(k);
    ck(Math.abs(TC.temperature(k, lo) - TC.invMin(k)) < 1e-8 && Math.abs(TC.temperature(k, hi) - T.tmax) < 1e-8 && Number.isNaN(TC.temperature(k, lo - 0.001)) && Number.isNaN(TC.temperature(k, hi + 0.001)), `${k} mV edges`);
    ck(TC.nistInverse(k, hi + 0.01) === null && !TC.fromMeter(k, hi, 25).ok === (TC.emf(k, 25) > 0), `${k} out of range flags`);
  }
  ck(TC.invMin('B') === 250 && Number.isNaN(TC.temperature('B', 0.1)), 'type B below 250 °C is not inverted');
  ck([NaN, Infinity, -Infinity, undefined, 'x'].every((v) => Number.isNaN(TC.emf('K', v)) && Number.isNaN(TC.temperature('K', v))) && Number.isNaN(TC.emf('Q', 100)) && Number.isNaN(TC.temperature('Q', 1)) && TC.nistInverse('Q', 1) === null, 'invalid input');
  ck(TC.fix(-0.0004, 3) === '0.000' && TC.fix(NaN) === '', 'formatting');
  // Hash round trips and bad hashes.
  for (let j = 0; j < 400; j++) {
    const k = TC.ORDER[j % 8], T = TC.TYPES[k], cj = Math.round(Math.random() * 40), t = Math.round(TC.invMin(k) + 1 + Math.random() * (T.tmax - TC.invMin(k) - 2));
    const st = j % 2 ? { tc: k, m: 't', t, cj } : { tc: k, m: 'v', mv: Number(TC.toMeter(k, t, cj).mv.toFixed(4)), cj };
    const b = TC.parseHash('#' + TC.makeHash(st));
    ck(b.tc === k && b.m === st.m && b.cj === cj && (st.m === 't' ? b.t === t : Math.abs(b.mv - st.mv) < 1e-9), `hash ${JSON.stringify(st)}`);
  }
  const d = TC.parseHash('#tc=Z&m=t&t=99999&cj=abc');
  ck(d.tc === 'K' && d.t === 1372 && d.cj === 25 && TC.parseHash('').tc === 'K' && TC.parseHash('').m === 'v' && TC.fix(TC.parseHash('').mv, 3) === '3.096', `bad hash ${JSON.stringify(d)}`);
  console.log(`${bad ? 'FAIL' : 'PASS'}  thermocouple table: ${n} checks (${pts} NIST table points, ${inv} NIST inverse points in their error bands, ${rows} rows with round trip, continuity, 4000 random inversions, 2000 CJC round trips, edges, invalid input, hash)`);
  fail += bad;
}
// Bill of materials template (/tools/bill-of-materials-template/): designator parsing vectors, order quantity and cost
// totals worked out by hand, warnings, CSV out and back in (RFC 4180 quoting), share hash round trips and edge cases.
import * as BOM from '../src/sim/bill-of-materials-template.js';
{
  let n = 0, bad = 0;
  const ck = (ok, msg) => { n++; if (!ok) { bad++; console.log('FAIL  BOM template: ' + msg); } };
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // Designator vectors: input, expected list, expected error count.
  const V = [
    ['R1', ['R1'], 0], ['R1, R2, R5', ['R1', 'R2', 'R5'], 0], ['R1-R4', ['R1', 'R2', 'R3', 'R4'], 0], ['r1-4', ['R1', 'R2', 'R3', 'R4'], 0],
    ['C3 - C5; c7', ['C3', 'C4', 'C5', 'C7'], 0], ['U1,U2', ['U1', 'U2'], 0], ['  ', [], 0], ['', [], 0], [null, [], 0],
    ['R4-R1', [], 1], ['R1-C4', [], 1], ['R', [], 1], ['12', [], 1], ['R1-', [], 1], ['-R1', [], 1], ['R1-R2-R3', [], 1],
    ['LED1, SW2', ['LED1', 'SW2'], 0], ['R1–R3', ['R1', 'R2', 'R3'], 0], ['R5-R5', ['R5'], 0], ['R1-R501', [], 1], ['R1-R500', null, 0],
  ];
  for (const [t, want, ne] of V) {
    const p = BOM.parseRefs(t);
    ck((want === null ? p.refs.length === 500 : eq(p.refs, want)) && p.errors.length === ne, `parseRefs(${JSON.stringify(t)}) gave ${JSON.stringify(p)}`);
  }
  ck(BOM.compactRefs(['R4', 'R1', 'R2', 'R3', 'R7', 'C2', 'R10', 'R9']) === 'C2, R1-R4, R7, R9, R10', 'compactRefs natural order and runs');
  ck(eq(BOM.parseRefs(BOM.compactRefs(BOM.parseRefs('R1-R40, C1-C3, U7').refs)).refs, BOM.sortRefs(BOM.parseRefs('R1-R40, C1-C3, U7').refs)), 'compact then parse round trip');
  // Order quantity rule: roundup(qty × build × (1 + spare / 100)), immune to 110.00000000000001.
  for (const [q, b, s, w] of [[1, 100, 10, 110], [2, 100, 10, 220], [2, 100, 5, 210], [1, 100, 0, 100], [3, 7, 10, 24], [1, 1, 10, 2], [4, 25, 2.5, 103], [1, 1000, 1, 1010], [0, 100, 10, 0], [1, 0, 10, 0], [1, 10, 100, 20]])
    ck(BOM.orderQty(q, b, s) === w, `orderQty(${q}, ${b}, ${s}) = ${BOM.orderQty(q, b, s)}, want ${w}`);
  // Flasher at 100 boards, worked by hand: 40 + 55 + 2.2 + 2.2 + 4.4 + 13.2 + 3.3 + 6.6 + 12.6 + 10 = 149.5.
  const ex = BOM.computeBOM(BOM.exampleRows('flasher'), 100);
  ck(ex.warn.length === 0, `flasher has no warnings (${JSON.stringify(ex.warn)})`);
  ck(Math.abs(ex.total - 149.5) < 1e-9 && Math.abs(ex.perBoard - 1.495) < 1e-12 && Math.abs(ex.bare - 1.46) < 1e-12, `flasher totals ${ex.total}, ${ex.perBoard}, ${ex.bare}`);
  ck(ex.lines === 10 && ex.placements === 13 && ex.parts === 1390, `flasher counts ${ex.lines} lines, ${ex.placements} placements, ${ex.parts} parts`);
  ck(eq(ex.rows.map((o) => o.order), [100, 100, 110, 110, 220, 110, 110, 220, 210, 100]), 'flasher order quantities');
  const e1 = BOM.computeBOM(BOM.exampleRows('flasher'), 1);
  ck(eq(e1.rows.map((o) => o.order), [1, 1, 2, 2, 3, 2, 2, 3, 3, 1]) && Math.abs(e1.total - (0.4 + 0.55 + 0.04 + 0.04 + 0.06 + 0.24 + 0.06 + 0.09 + 0.18 + 0.1)) < 1e-12, `one board rounds every spare up (${e1.total})`);
  // Every example MPN on the flasher is filled and every designator is unique.
  const all = ex.rows.flatMap((o) => o.refs);
  ck(new Set(all).size === all.length && all.length === 13, 'flasher designators unique, 13 in all');
  // The check example raises exactly the four planted mistakes.
  const kinds = BOM.computeBOM(BOM.exampleRows('check'), 100).warn.map((w) => `${w.row}:${w.kind}`);
  ck(eq(kinds, ['4:dup', '4:mismatch', '5:mismatch', '8:range', '9:mpn']), `check example warnings ${kinds}`);
  // Warnings on single rows.
  const w = (row, b = 10) => BOM.computeBOM([{ refs: '', qty: null, value: '', desc: '', mfr: '', mpn: 'X1', pkg: '', unit: 1, spare: 0, ...row }], b);
  ck(w({ refs: 'R1, R1' }).warn.some((x) => x.kind === 'dup'), 'duplicate inside one line');
  ck(w({ refs: 'R1-R3' }).rows[0].qty === 3 && w({ refs: 'R1-R3' }).rows[0].auto, 'blank qty takes the designator count');
  ck(w({ refs: 'R1', qty: 0 }).warn.some((x) => x.kind === 'qty') && w({ refs: 'R1', qty: 0 }).total === 0, 'zero quantity warns and orders nothing');
  ck(w({ refs: 'R1', qty: 1.5 }).warn.some((x) => x.kind === 'qty'), 'fractional quantity warns');
  ck(w({ refs: 'R1', qty: 'abc' }).warn.some((x) => x.kind === 'qty'), 'text quantity warns');
  ck(w({ refs: 'R1', qty: 1, unit: null }).warn.some((x) => x.kind === 'cost'), 'missing unit cost warns');
  ck(w({ refs: 'R1', qty: 1, unit: -1 }).warn.some((x) => x.kind === 'cost'), 'negative unit cost warns');
  ck(w({ refs: 'R1', qty: 1, spare: 150 }).warn.some((x) => x.kind === 'spare'), 'spare over 100 % warns');
  ck(w({ refs: 'R1', qty: 1, mpn: ' ' }).warn.some((x) => x.kind === 'mpn'), 'blank MPN warns');
  ck(w({ refs: 'R1', qty: 1 }, 0).warn.some((x) => x.kind === 'build') && w({ refs: 'R1', qty: 1 }, 2.5).warn.some((x) => x.kind === 'build') && w({ refs: 'R1', qty: 1 }, 'x').total === 0, 'bad build quantity warns');
  const empty = BOM.computeBOM(BOM.exampleRows('blank'), 1);
  ck(empty.warn.length === 0 && empty.lines === 0 && empty.total === 0 && empty.perBoard === 0, 'blank BOM: no lines, no warnings, zero cost');
  ck(BOM.computeBOM([], 5).total === 0, 'no rows at all');
  ck(BOM.num('1,5') === 1.5 && BOM.num(' 2 ') === 2 && BOM.num('') === null && Number.isNaN(BOM.num('2x')) && BOM.num('−3') === -3, 'number reader');
  // CSV out and back in, for the examples and for random rows with commas, quotes and line breaks.
  const back = (rows, b) => { const r = BOM.fromCSV(BOM.toCSV(rows, b)); return { r, ok: r.build === b && eq(r.rows, rows.filter((x, i) => !BOM.computeBOM(rows, b).rows[i].blank)) }; };
  for (const k of ['flasher', 'check']) ck(back(BOM.exampleRows(k), 100).ok, `CSV round trip ${k}`);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const tr = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v])); // import trims cells
  const bits = ['R', 'C', 'U', '"', ',', ' ', 'x', '\n', 'Ω', 'µ', '1', '0805', 'a, "b"', ''];
  let trips = 0;
  for (let j = 0; j < 400; j++) {
    const rows = Array.from({ length: 1 + (j % 6) }, (_, i) => ({ refs: `R${i * 10 + 1}-R${i * 10 + 1 + (j % 4)}`, qty: (j % 4) + 1, value: pick(bits) + pick(bits), desc: pick(bits) + pick(bits) + pick(bits), mfr: pick(bits), mpn: 'P' + j + pick(bits), pkg: pick(bits), unit: Math.round(Math.random() * 1e4) / 1e3, spare: Math.round(Math.random() * 20) })).map(tr);
    const b = 1 + Math.floor(Math.random() * 5000);
    const t = back(rows, b); trips++;
    if (!t.ok) { ck(false, `CSV round trip ${JSON.stringify(rows)}`); break; }
    const c1 = BOM.computeBOM(rows, b), c2 = BOM.computeBOM(t.r.rows, t.r.build);
    if (Math.abs(c1.total - c2.total) > 1e-9) { ck(false, 'CSV round trip totals'); break; }
  }
  ck(trips === 400, 'random CSV round trips');
  ck(eq(BOM.parseCSV('a,"b,c","d""e"\r\n"f\ng",h\n'), [['a', 'b,c', 'd"e'], ['f\ng', 'h']]), 'RFC 4180 parse');
  const foreign = BOM.fromCSV('Designator,Quantity,Comment,Footprint,Manufacturer Part Number\n"R1,R2",2,10k,0805,CRCW080510K0FKEA\n');
  ck(foreign.rows.length === 1 && foreign.rows[0].refs === 'R1,R2' && foreign.rows[0].qty === 2 && foreign.rows[0].pkg === '0805' && foreign.rows[0].mpn === 'CRCW080510K0FKEA', `CSV with other header names ${JSON.stringify(foreign)}`);
  ck(BOM.fromCSV('').errors.length === 1 && BOM.fromCSV('foo,bar\n1,2').errors.length === 1, 'empty or unknown CSV gives an error');
  // Share hash.
  for (let j = 0; j < 200; j++) {
    const rows = BOM.exampleRows(pick(['flasher', 'check'])).map((x) => ({ ...x, desc: x.desc + pick(bits), unit: Math.round(Math.random() * 1e5) / 1e4 }));
    const b = 1 + Math.floor(Math.random() * 9999), h = BOM.parseHash('#' + BOM.makeHash({ rows, build: b }));
    if (!(eq(h.rows, rows) && h.build === b && h.ex === null)) { ck(false, `hash round trip ${j}`); break; }
  }
  ck(true, 'hash round trips');
  ck(BOM.parseHash('#ex=check&b=250').ex === 'check' && BOM.parseHash('#ex=check&b=250').build === 250, 'example hash');
  const d = BOM.parseHash('#ex=nope&b=-3'), g = BOM.parseHash('#d=%%%&b=2');
  ck(d.ex === 'flasher' && d.build === 100 && g.ex === 'flasher' && g.build === 2 && BOM.parseHash('').ex === 'flasher', 'bad hash falls back to the flasher');
  console.log(`${bad ? 'FAIL' : 'PASS'}  BOM template: ${n} checks (${V.length} designator vectors, order quantity rule, flasher totals 149.50 and 1.495 per board, warnings, ${trips} random CSV round trips, RFC 4180, other CSV headers, 200 hash round trips, edge cases)`);
  fail += bad;
}
if (fail) { console.error(`\nSimulator tests failed: ${fail}`); process.exit(1); }
console.log('\nSimulator tests: all passed.');

// Shared number formatter used by every simulator readout.
{
  const { fmtSI } = await import('../src/sim/format.js');
  const cases = [[0.99999e-3, 'A', '1.000 mA'], [999.96, 'Hz', '1.000 kHz'], [1591.549, 'Hz', '1.592 kHz'], [0.0471, 'F', '47.10 mF'], [-12.3456, 'V', '-12.35 V'], [2.2e-9, 'F', '2.200 nF'], [0, 'V', '0.000 V'], [NaN, 'V', 'n/a'], [4.7e-13, 'F', '0.470 pF']];
  let bad = 0;
  for (const [v, u, want] of cases) { const got = fmtSI(v, u); if (got !== want) { bad++; console.log(`FAIL  fmtSI(${v}, ${u}) = "${got}", expected "${want}"`); } }
  console.log(`${bad ? 'FAIL' : 'PASS'}  number formatter: ${cases.length} cases`);
  if (bad) { console.error('Simulator tests failed.'); process.exit(1); }
}

// Boolean engine behind the free tools (truth table generator, Boolean algebra calculator, K map calculator).
{
  const B = await import('../src/sim/boolean.js');
  let bad = 0;
  const check = (ok, msg) => { if (!ok) { bad++; console.log(`FAIL  ${msg}`); } };
  // Parser: each expression against a JS reference over every input combination.
  const ref = [
    ["AB + C'", (a, b, c) => (a & b) | (1 - c)],
    ['A·(B+C)', (a, b, c) => a & (b | c)],
    ['~(A+B) + C', (a, b, c) => (1 - (a | b)) | c],
    ['A xor B xor C', (a, b, c) => a ^ b ^ c],
    ["(A+B)'(C+A)", (a, b, c) => (1 - (a | b)) & (c | a)],
    ['A NAND B NAND C', (a, b, c) => 1 - ((1 - (a & b)) & c)],
    ['a and not b or c', (a, b, c) => (a & (1 - b)) | c],
    ["A''B", (a, b) => a & b],
    ['!A && B || C', (a, b, c) => ((1 - a) & b) | c],
    ['A ⊕ B·C', (a, b, c) => a ^ (b & c)],
    ['A + B ⊕ C', (a, b, c) => a | (b ^ c)],
    ['A XNOR B', (a, b) => 1 - (a ^ b)],
    ['A NOR B + C', (a, b, c) => (1 - (a | b)) | c],
    ['1 + 0A', () => 1],
  ];
  for (const [e, f] of ref) {
    const ast = B.parse(e), vs = [...B.varsOf(ast)].sort();
    for (let k = 0; k < 1 << vs.length; k++) {
      const bits = B.bitsOf(k, vs.length), env = {}; vs.forEach((v, i) => (env[v] = bits[i]));
      if (B.evalAst(ast, env) !== f(...bits)) { check(false, `parse "${e}" row ${k}`); break; }
      if (B.evalAst(B.parse(B.show(ast)), env) !== f(...bits)) { check(false, `print and reparse "${e}" -> "${B.show(ast)}"`); break; }
    }
  }
  for (const e of ['', 'A +', '(A + B', 'A + B)', 'A ? B', '+A']) { let threw = false; try { B.parse(e); } catch (x) { threw = x instanceof B.BoolError; } check(threw, `parse error expected for "${e}"`); }
  check(B.truthTable(['A·B + C']).outputs[0].minterms.join() === '1,3,5,6,7', 'truth table minterms of AB + C');
  check(B.truthTable(['A(B+C)'], { showSteps: true }).cols.map((c) => c.label).join('|') === 'B + C', 'step columns');
  check(B.parseList('0, 2-4,9', 16).join() === '0,2,3,4,9', 'minterm list with ranges');

  // Textbook results (fewest terms, then fewest literals).
  const book = [
    [4, [4, 8, 10, 11, 12, 15], [9, 14], 'AB′ + AC + BC′D′', 7],
    [4, [0, 1, 2, 5, 6, 7, 8, 9, 10, 14], [], null, 7],
    [3, [0, 1, 2, 5, 6, 7], [], null, 6],
    [4, [0, 2, 5, 7, 8, 10, 13, 15], [], 'BD + B′D′', 4],
    [3, [1, 2, 4, 7], [], null, 12],
    [2, [0, 1, 2, 3], [], '1', 0],
    [3, [], [], '0', 0],
  ];
  for (const [n, on, dc, want, lits] of book) {
    const r = B.minimise(n, on, dc);
    if (want) check(r.sop.text === want, `SOP of Σm(${on}) d(${dc}): got ${r.sop.text}, expected ${want}`);
    check(r.sop.literals === lits, `literal count of Σm(${on}): got ${r.sop.literals}, expected ${lits}`);
  }

  // Random functions: SOP, POS, NAND only and NOR only forms must reproduce the function (don't cares free).
  let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  let nf = 0;
  for (let n = 2; n <= 6; n++) for (let trial = 0; trial < 120; trial++) {
    const N = 1 << n, on = [], dc = [];
    for (let k = 0; k < N; k++) { const r = rnd(); if (r < 0.4) on.push(k); else if (r < 0.5) dc.push(k); }
    const r = B.minimise(n, on, dc), vars = r.vars;
    const forms = [r.sop.ascii, r.pos.ascii, B.nandForm(r.sop.terms, vars), B.norForm(r.pos.terms, vars)];
    for (const f of forms) {
      const tt = B.truthTable([f], { vars });
      const ok = on.every((k) => tt.outputs[0].values[k] === 1) && r.zeros.every((k) => tt.outputs[0].values[k] === 0);
      if (!ok) { check(false, `n=${n} Σm(${on}) d(${dc}) form ${f}`); break; }
    }
    nf++;
  }
  // Minimality: every 3 variable function, with and without don't cares, against an exhaustive search over prime implicant subsets.
  let nm = 0;
  for (let f = 0; f < 256; f++) for (const dmask of [0, 0b10000001, 0b00100100]) {
    const on = [], dc = [];
    for (let k = 0; k < 8; k++) { if (dmask >> k & 1) dc.push(k); else if (f >> k & 1) on.push(k); }
    const r = B.minimise(3, on, dc), P = r.sop.primes;
    let best = Infinity;
    for (let s = 0; s < 1 << P.length; s++) {
      const pick = P.filter((_, i) => s >> i & 1);
      if (!on.every((x) => pick.some((p) => p.cov.includes(x)))) continue;
      best = Math.min(best, pick.length * 1000 + pick.reduce((a, p) => a + B.literalsOf(p, 3), 0));
    }
    const got = r.sop.terms.length * 1000 + r.sop.literals;
    if (!on.length) best = 0;
    if (got !== best) { check(false, `not minimal: Σm(${on}) d(${dc}) got ${r.sop.text}`); }
    nm++;
  }
  // K map rectangles cover exactly the cells of each implicant, including wrap around and 5 variable maps.
  let nk = 0;
  for (let n = 2; n <= 5; n++) {
    const L = B.kmapLayout(n), on = []; for (let k = 0; k < 1 << n; k++) if (rnd() < 0.5) on.push(k);
    for (const p of B.primeImplicants(n, on).primes) {
      const cells = new Set();
      for (const R of B.groupRects(p, L)) for (let r = R.r0; r <= R.r1; r++) for (let c = R.c0; c <= R.c1; c++) cells.add(L.cell(R.map, r, c));
      check([...cells].sort((a, b) => a - b).join() === p.cov.join(), `K map rectangles n=${n} term ${B.dashes(p, n)}`);
      nk++;
    }
  }
  const eq = B.equivalent("(A+B)'", "A'B'"), ne = B.equivalent('A+B', 'A^B');
  check(eq.equal && !ne.equal && ne.diff.join() === '3', "De Morgan equivalence and counterexample");
  console.log(`${bad ? 'FAIL' : 'PASS'}  Boolean engine: ${ref.length} parser cases, ${nf} random functions, ${nm} minimality checks, ${nk} K map groups`);
  if (bad) { console.error('Boolean engine tests failed.'); process.exit(1); }
}
// Electronics formula sheet (/tools/electronics-formulas/): standard values, worked examples, round trips, edge cases.
import * as EF from '../src/sim/electronics-formulas.js';
import { readFileSync as efRead } from 'node:fs';
{
  let bad = 0, n = 0;
  const near = (a, b, tol, msg) => { n++; const ok = Number.isFinite(a) && Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)); if (!ok) { bad++; console.error(`  FAIL ${msg}: got ${a}, want ${b}`); } };
  const is = (c, msg) => { n++; if (!c) { bad++; console.error(`  FAIL ${msg}`); } };
  // Standard values from textbooks.
  near(EF.ohmV(2e-3, 4.7e3), 9.4, 1e-12, 'Ohm 2 mA through 4.7 kΩ');
  near(EF.parallel(1e3, 1e3), 500, 1e-12, 'two 1 kΩ in parallel');
  near(EF.parallel(10e3, 10e3, 10e3), 10e3 / 3, 1e-12, 'three 10 kΩ in parallel');
  near(EF.xc(50, 100e-6), 31.830988618, 1e-9, 'XC of 100 µF at 50 Hz');
  near(EF.xl(1e3, 10e-3), 62.831853072, 1e-9, 'XL of 10 mH at 1 kHz');
  near(EF.f0(10e-3, 100e-9), 5032.921210449, 1e-9, 'f0 of 10 mH and 100 nF');
  near(EF.fc(1e3, 159.155e-9), 1000.0, 1e-5, 'fc 1 kΩ, 159.155 nF is 1 kHz');
  near(EF.rcCharge(1, 1, 1), 0.6321205588, 1e-9, '63.2 % at one time constant');
  near(EF.rcCharge(1, 5, 1), 0.9932620530, 1e-9, '99.3 % at five time constants');
  near(EF.db(Math.SQRT1_2), -3.0103, 1e-4, '0.707 is −3 dB');
  near(EF.rms(325.27), 230.0, 1e-3, '325 V peak is 230 V rms');
  near(EF.hwDC(10), 3.18309886, 1e-8, 'half wave Vdc = Vm/π');
  near(EF.fwDC(10), 6.36619772, 1e-8, 'full wave Vdc = 2Vm/π');
  near(EF.VT300, 0.025852, 1e-4, 'thermal voltage at 300 K');
  near(EF.alphaOf(99), 0.99, 1e-12, 'alpha for beta 99');
  near(EF.ledR(5, 2, 20e-3), 150, 1e-12, 'LED resistor 5 V, 2 V, 20 mA');
  near(EF.zenerRs(12, 5.1, 5e-3, 20e-3), 276, 1e-12, 'Zener series resistor');
  near(EF.nonInvGain(9e3, 1e3), 10, 1e-12, 'non inverting gain 10');
  near(EF.invGain(47e3, 4.7e3), -10, 1e-12, 'inverting gain −10');
  near(EF.summing(10e3, [[1, 10e3], [2, 10e3]]), -3, 1e-12, 'summing 1 V and 2 V');
  near(EF.ne555(1e3, 10e3, 10e-9).f, 6857.142857, 1e-8, '555 astable 1 kΩ, 10 kΩ, 10 nF');
  near(EF.adcLsb(5, 10), 4.8828125e-3, 1e-12, '10 bit ADC with 5 V reference');
  near(EF.boostVout(12, 0.5), 24, 1e-12, 'boost D = 0.5 doubles');
  near(EF.buckBoostVout(12, 0.5), -12, 1e-12, 'buck boost D = 0.5 inverts');
  near(EF.lm317(240, 720, 0), 5, 1e-12, 'LM317 240 Ω and 720 Ω give 5 V');
  // Worked examples on the page.
  const ex = EF.examples();
  near(ex.div.Vout, 3.836734694, 1e-9, 'example divider Vout');
  near(ex.div.I, 0.816326531e-3, 1e-9, 'example divider current');
  near(ex.div.P1, 6.663890046e-3, 1e-9, 'example R1 power');
  near(ex.rc.fc, 1591.549431, 1e-9, 'example RC cutoff');
  near(ex.rc.v1, 3.160602794, 1e-9, 'example RC at one τ');
  near(ex.bk.Dideal, 0.416666667, 1e-9, 'example buck D ideal');
  near(ex.bk.Deta, 0.462962963, 1e-9, 'example buck D with η');
  near(ex.bk.ripple, 0.583333333, 1e-9, 'example buck ripple');
  // Random round trips.
  let seed = 4242; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let k = 0; k < 400; k++) {
    const R1 = 10 ** (1 + 5 * rnd()), R2 = 10 ** (1 + 5 * rnd()), Vin = 1 + 47 * rnd();
    const Vout = EF.divider(Vin, R1, R2);
    near(EF.dividerR1(Vin, Vout, R2), R1, 1e-9, 'divider inverse');
    near(EF.currentDivider(1, R1, R2) + EF.currentDivider(1, R2, R1), 1, 1e-12, 'current divider sums to total');
    near(EF.parallel(R1, R2), (R1 * R2) / (R1 + R2), 1e-12, 'product over sum');
    is(EF.parallel(R1, R2) < Math.min(R1, R2) && EF.series(R1, R2) > Math.max(R1, R2), 'parallel below smallest, series above largest');
    const L = 10 ** (-6 + 4 * rnd()), C = 10 ** (-12 + 8 * rnd()), f = EF.f0(L, C);
    near(EF.xl(f, L), EF.xc(f, C), 1e-9, 'XL = XC at f0');
    near(EF.zSeries(R1, EF.xl(f, L), EF.xc(f, C)), R1, 1e-6, 'Z = R at resonance');
    const beta = 20 + 500 * rnd();
    near(EF.betaOf(EF.alphaOf(beta)), beta, 1e-9, 'alpha beta round trip');
    const D = 0.05 + 0.9 * rnd();
    near(EF.boostD(Vin, EF.boostVout(Vin, D)), D, 1e-9, 'boost duty round trip');
    near(EF.buckD(Vin, D * Vin), D, 1e-12, 'buck duty round trip');
  }
  // Edge cases: zero, negative and invalid input give NaN or Infinity, never a wrong finite number.
  is(Number.isNaN(EF.parallel(0, 1e3)) && Number.isNaN(EF.parallel(-1, 1e3)), 'parallel with zero or negative is invalid');
  is(EF.xc(0, 1e-6) === Infinity, 'XC at DC is infinite');
  is(Number.isNaN(EF.dividerR1(5, 6, 1e3)) && Number.isNaN(EF.dividerR1(5, 0, 1e3)), 'divider inverse out of range');
  is(Number.isNaN(EF.ledR(3, 3.2, 0.02)) && Number.isNaN(EF.zenerRs(4, 5.1, 5e-3, 1e-3)), 'supply below forward or Zener voltage');
  is(EF.boostVout(12, 1) === Infinity && EF.db(0) === -Infinity, 'boost at D = 1 and dB of zero');
  is(Number.isNaN(EF.f0(0, 1e-6)) && Number.isNaN(EF.fc(1e3, 0)), 'zero L or C');
  // Data: every formula has a unique id, KaTeX source, a search hit and only known calculator paths.
  const zc = new Set(efRead('docs/zentacalculator-urls.txt', 'utf8').split(/\s+/));
  const ids = new Set();
  for (const u of EF.UNITS) for (const f of u.formulas) {
    is(!ids.has(f.id), `duplicate id ${f.id}`); ids.add(f.id);
    is(f.tex && f.name && f.where, `formula ${f.id} complete`);
    is(!/[–—]/.test(f.name + f.where + (f.tags || '')), `formula ${f.id} has no dash`);
    if (f.calc) is(zc.has(EF.calcUrl(f)), `calculator URL for ${f.id} is in docs/zentacalculator-urls.txt`);
    is(EF.search(f.name).some((h) => h.id === f.id), `search finds ${f.id}`);
  }
  is(EF.search('zzqx').length === 0 && EF.search('').length === EF.count(), 'empty and nonsense search');
  const h = EF.parseHash('#' + EF.makeHash({ unit: 'ac', q: 'cut off', f: 'fc' }));
  is(h.unit === 'ac' && h.q === 'cut off' && h.f === 'fc' && EF.parseHash('#u=bogus').unit === 'all', 'hash round trip');
  const cc = EF.chargeCurve(101);
  is(cc.length === 101 && cc.every(([, v], i) => v >= 0 && v < 1 && (i === 0 || v > cc[i - 1][1])), 'charge curve monotonic and bounded');
  console.log(`${bad ? 'FAIL' : 'PASS'}  electronics-formulas: ${EF.count()} formulas in ${EF.UNITS.length} units, ${n} checks (standard values, worked examples, 400 random round trips, edge cases)`);
  if (bad) { console.error('Electronics formulas tests failed.'); process.exit(1); }
}

// Control systems MCQ: textbook values, every numeric answer key recomputed, Routh against true roots,
// shuffle round trips and edge cases.
import * as CS from '../src/sim/control-systems-mcq.js';
import { QUESTIONS as CSQ, UNITS as CSU } from '../src/data/practice/control-systems-mcq.ts';
{
  let bad = 0;
  const check = (ok, msg) => { if (!ok) { bad++; console.error('  control-systems-mcq: ' + msg); } };
  const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
  // Textbook values (Nise, Ogata): ζ = 0.5 gives 16.3 % overshoot; 10 % overshoot needs ζ = 0.591.
  const p = CS.secondOrder(0.6, 5);
  check(near(p.mp, 0.0947802248) && near(p.tp, Math.PI / 4) && near(p.ts2, 4 / 3) && near(p.wd, 4), 'second order 0.6, 5 rad/s');
  check(near(CS.zetaFromOvershoot(CS.secondOrder(0.37, 3).mp), 0.37), 'overshoot to zeta round trip');
  check(near(CS.step2(0.6, 5, p.tp), 1 + p.mp, 1e-9), 'analytic step peak equals 1 + Mp');
  for (const z of [0, 0.2, 0.7, 1, 1.5, 4]) for (const t of [0.01, 0.5, 3, 40]) { const y = CS.step2(z, 2, t); check(Number.isFinite(y) && y >= -1e-12 && y <= 2 + 1e-12, `step2 bounded z=${z} t=${t}`); }
  check(near(CS.step2(1, 2, 1), CS.step2(1 + 1e-7, 2, 1), 1e-5), 'critical and overdamped branches agree');
  check(near(CS.step1(2, 2), 1 - Math.exp(-1)) && near(CS.settle1(1), Math.log(50)), 'first order');
  // Error constants
  const e1 = CS.errorConstants([10], [1, 2, 0]); check(e1.type === 1 && near(e1.Kv, 5) && e1.essStep === 0 && near(e1.essRamp, 0.2) && e1.essParabola === Infinity, 'type 1 constants');
  const e0 = CS.errorConstants([20], [1, 5, 4]); check(e0.type === 0 && near(e0.essStep, 1 / 6) && e0.essRamp === Infinity, 'type 0 constants');
  // Routh against the actual roots: known cases plus random polynomials built from chosen roots.
  const known = [[[1, 2, 3, 10], 2], [[1, 3, 0, 5, 2], 2], [[1, 6, 11, 6], 0], [[1, 1, 2, 8], 2], [[1, 2, 3, 4, 5], 2], [[1, -1], 1], [[2, 5, 3], 0]];
  for (const [poly, n] of known) check(CS.routh(poly).changes === n && CS.rhpCount(poly) === n, `Routh ${poly} expects ${n}`);
  check(CS.routh([1, 6, 11, 6]).stable && !CS.routh([1, 2, 3, 10]).stable, 'stable flag');
  const zr = CS.routh([1, 0, 1]); check(zr.zeroRow && zr.changes === 0 && !zr.stable, 'row of zeros (s² + 1)');
  check(CS.routh([1, 3, 2, 6]).zeroRow, 'K = 6 gives a row of zeros');
  let seedR = 7; const rr = () => ((seedR = (seedR * 16807) % 2147483647) / 2147483647);
  let nr = 0;
  for (let k = 0; k < 300; k++) {
    let poly = [1], rhp = 0;
    const deg = 2 + Math.floor(rr() * 4);
    while (poly.length - 1 < deg) {
      const re = (rr() < 0.5 ? -1 : 1) * (0.2 + 3 * rr());
      if (deg - (poly.length - 1) >= 2 && rr() < 0.5) { const im = 0.3 + 3 * rr(); poly = CS.polyMul(poly, [1, -2 * re, re * re + im * im]); if (re > 0) rhp += 2; }
      else { poly = CS.polyMul(poly, [1, -re]); if (re > 0) rhp++; }
    }
    check(CS.routh(poly).changes === rhp && CS.rhpCount(poly) === rhp, `random Routh ${poly.map((c) => c.toFixed(2))} expects ${rhp}`);
    nr++;
  }
  // Margins: K/(s(s+1)(s+2)) has wpc = √2 and GM = 6/K.
  for (const K of [0.5, 2, 5]) { const m = CS.margins([K], [1, 3, 2, 0]); check(near(m.wpc, Math.SQRT2, 1e-6) && near(m.gm, 6 / K, 1e-6), `gain margin K=${K}`); }
  check(near(CS.breakaway([1], [1, 6, 8, 0])[0], -2 + 2 / Math.sqrt(3), 1e-6), 'breakaway s(s+2)(s+4)');
  check(near(CS.asymptotes([0, -2, -4]).centroid, -2) && CS.asymptotes([0, -2, -4]).angles.join() === '60,180,300', 'asymptotes');
  // Every question: 4 distinct options, a valid key, known unit, no dashes; numeric keys recomputed.
  const ids = new Set(); let nn = 0;
  const nums = (s) => (s.replace(/−/g, '-').match(/-?\d+(\.\d+)?/g) || []).map(Number);
  const same = (v, txt) => { const d = (txt.split('.')[1] || '').length; return Number(Number(v).toFixed(d)) === Number(txt); };
  for (const q of CSQ) {
    check(!ids.has(q.id), `duplicate id ${q.id}`); ids.add(q.id);
    check(q.o.length === 4 && new Set(q.o).size === 4 && q.a >= 0 && q.a < 4 && q.e.length > 40, `question ${q.id} shape`);
    check(CSU.some((u) => u.id === q.u), `question ${q.id} unit`);
    check(!/[–—]/.test(q.q + q.o.join('') + q.e), `question ${q.id} has a dash`);
    if (!q.calc) continue;
    const v = CS.calc(q.calc), shown = q.o[q.a].replace(/−/g, '-').match(/-?\d+(\.\d+)?/g) || [];
    const ok = Array.isArray(v) ? [...nums(q.o[q.a])].sort((a, b) => a - b).join() === v.map((x) => Number(x.toFixed(6))).join() : shown.some((t) => same(v, t));
    check(ok, `question ${q.id}: engine gives ${v}, key says "${q.o[q.a]}"`);
    if (!Array.isArray(v)) q.o.forEach((o, i) => { if (i !== q.a && /^\s*[−-]?[\d.]+\s*\S{0,6}\s*$/.test(o)) check(Math.abs(v - Number(o.replace(/−/g, '-').match(/-?\d+(\.\d+)?/)[0])) > 0.005 * Math.max(1, Math.abs(v)),`question ${q.id}: distractor "${o}" also matches`); });
    nn++;
  }
  check(CSQ.length >= 30, 'at least 30 questions');
  // Shuffle round trips: same options, the key follows the right text, sets are deterministic.
  let ns = 0;
  for (const seed of [1, 2, 99, 4096, 123456789]) {
    const set = CS.buildSet(CSQ, { seed });
    check(set.length === CSQ.length && new Set(set.map((q) => q.id)).size === CSQ.length, `set seed ${seed} is a permutation`);
    for (const q of set) { const o = CSQ.find((x) => x.id === q.id); check(q.o[q.a] === o.o[o.a] && [...q.o].sort().join('|') === [...o.o].sort().join('|'), `options round trip ${q.id}`); ns++; }
    check(JSON.stringify(CS.buildSet(CSQ, { seed })) === JSON.stringify(set), `seed ${seed} deterministic`);
  }
  const pos = [0, 0, 0, 0]; CS.buildSet(CSQ).forEach((q) => pos[q.a]++); check(pos.every((c) => c >= 6), `default order spreads keys: ${pos}`);
  const ut = CS.buildSet(CSQ, { unit: 'routh', n: 3, seed: 5 }); check(ut.length === 3 && ut.every((q) => q.u === 'routh'), 'unit filter and count');
  check(CS.buildSet(CSQ, { ids: [14, 27] }).map((q) => q.id).join() === '14,27', 'ids subset');
  check(CS.buildSet(CSQ, { unit: 'none' }).length === 0 && CS.score([], []).pct === 0, 'empty set');
  const sset = CS.buildSet(CSQ, { n: 4 }), sc = CS.score(sset, [sset[0].a, (sset[1].a + 1) % 4, null, sset[3].a]);
  check(sc.right === 2 && sc.answered === 3 && sc.wrong.join() === '1' && sc.pct === 50, 'scoring');
  let threw = 0; for (const f of [() => CS.secondOrder(0.5, 0), () => CS.zetaFromOvershoot(1.2), () => CS.routh([0, 1]), () => CS.fromCharPoly(1, -4)]) { try { f(); } catch { threw++; } }
  check(threw === 4, 'invalid inputs throw');
  const svgs = CS.stepPlotSvg(0.5, 10) + CS.stepPlotSvg(1, 2) + CS.stepPlotSvg(0, 3) + CS.stepPlotSvg(2, 0.5);
  check(/^<svg/.test(svgs) && !/NaN|Infinity|undefined/.test(svgs), 'step plot SVG has no bad numbers');
  console.log(`${bad ? 'FAIL' : 'PASS'}  control-systems-mcq: ${CSQ.length} questions, ${nn} numeric keys recomputed, ${known.length + nr} Routh cases against true roots, ${ns} shuffle round trips`);
  if (bad) { console.error('Control systems MCQ tests failed.'); process.exit(1); }
}

// Diode I-V lab (src/sim/diode.js): exact Lambert W solution, small signal resistance, decade slope, photodiode Isc and Voc,
// datasheet values at typical, small and large currents, temperature coefficients, and a corner sweep over every control.
import * as DI from '../src/sim/diode.js';
{
  let bad = 0, n = 0, rowsChecked = 0;
  const check = (ok, msg) => { n++; if (!ok) { bad++; console.error('  FAIL diode lab: ' + msg); } };
  const B = DI.DEFAULTS, within = (x, lo, hi) => Number.isFinite(x) && x >= lo && x <= hi;
  const rowsPass = (p, tag) => { const a = DI.accuracy(p); a.rows.forEach((r) => { rowsChecked++; check(r.pass, `${tag} ${r.name}: theory ${r.theory}, sim ${r.sim}, error ${r.err}%`); }); return a; };
  // Datasheet anchors (typical values at 25 °C).
  check(within(DI.vf({ ...B, dev: 'si' }, 10e-3), 0.6, 1.0), '1N4148 VF at 10 mA within datasheet 1.0 V max');
  check(within(DI.vf({ ...B, dev: 'rect' }, 1), 0.8, 1.1), '1N4007 VF at 1 A within datasheet 1.1 V max');
  check(within(DI.vf({ ...B, dev: 'schottky' }, 1), 0.3, 0.6), '1N5819 VF at 1 A within datasheet 0.6 V max');
  const zt = DI.model({ ...B, dev: 'zener' });
  check(Math.abs(DI.vAt(zt, -49e-3) + 5.1) < 0.005, '1N4733A VZ 5.1 V at IZT 49 mA');
  check(Math.abs(DI.rdTheory(zt, DI.vAt(zt, -49e-3) + 49e-3 * zt.Rs) - 7) < 0.1, '1N4733A ZZT 7 Ω at IZT');
  for (const [k, c] of Object.entries(DI.LEDS)) check(Math.abs(DI.vf({ ...B, dev: 'led', led: k }, 20e-3) - c.vNom) < 1e-9, `${c.name} LED VF ${c.vNom} V at 20 mA`);
  const pd = DI.operate({ ...B, dev: 'pd', vs: -5, R: 10e3, ee: 1e-3 });
  check(Math.abs(pd.isc - 47e-6) < 0.1e-6 && Math.abs(pd.voc - 0.35) < 1e-3, 'BPW34 Isc 47 µA and Voc 350 mV at 1 mW/cm²');
  check(Math.abs(pd.vr + 0.47) < 1e-3, 'BPW34 photoconductive output 470 mV across 10 kΩ');
  check(Math.abs(pd.resp - 0.6267) < 1e-3, 'BPW34 responsivity 0.627 A/W from 47 µA on 7.5 mm²');
  // Temperature coefficients at the fitted current: silicon near −1.7 mV/°C, LED −2 mV/°C, photodiode Voc −2.6 mV/°C.
  const tc = (p, i) => (DI.vf({ ...p, T: 26 }, i) - DI.vf({ ...p, T: 24 }, i)) / 2;
  check(within(tc({ ...B, dev: 'si' }, 10e-3), -2.2e-3, -1.4e-3), 'silicon dVF/dT');
  check(Math.abs(tc({ ...B, dev: 'led' }, 20e-3) + 2e-3) < 1e-4, 'LED dVF/dT −2 mV/°C');
  check(Math.abs((DI.operate({ ...B, dev: 'pd', T: 26 }).voc - DI.operate({ ...B, dev: 'pd', T: 24 }).voc) / 2 + 2.6e-3) < 1e-4, 'photodiode dVoc/dT −2.6 mV/°C');
  check(Math.abs(DI.model({ ...B, T: 25 }).vt - 0.025693) < 1e-5, 'thermal voltage 25.69 mV at 25 °C');
  check(Math.abs(DI.wexp(Math.log(Math.E)) - 1) < 1e-14 && Math.abs(DI.wexp(800) + Math.log(DI.wexp(800)) - 800) < 1e-9, 'Lambert W reference values');
  // Typical, small and large settings for every device.
  const devs = [['si'], ['rect'], ['schottky'], ['zener'], ...Object.keys(DI.LEDS).map((k) => ['led', k]), ['pd']];
  const cases = [{ vs: 5, R: 1000 }, { vs: 0.3, R: 100e3 }, { vs: 15, R: 10 }, { vs: -5, R: 1000 }, { vs: -15, R: 10 }, { vs: 0, R: 1000 }];
  for (const [dev, led] of devs) for (const c of cases) rowsPass({ ...B, dev, led: led ?? 'red', ...c }, `${dev}${led ? ' ' + led : ''} Vs ${c.vs} V R ${c.R} Ω`);
  // Corner sweep over every control's extremes: outputs finite and physically bounded, theory rows pass.
  const Rs = [10, 100e3], Vs = [-15, -0.1, 0, 0.1, 15], Ts = [-40, 25, 125], Ee = [0, 1e-3, 20e-3];
  let corners = 0;
  for (const [dev, led] of devs) for (const R of Rs) for (const vs of Vs) for (const T of Ts) for (const ee of dev === 'pd' ? Ee : [0]) {
    const p = { ...B, dev, led: led ?? 'red', R, vs, T, ee }, a = rowsPass(p, `corner ${JSON.stringify(p)}`), q = a.q; corners++;
    const iph = q.m.iph;
    check([q.i, q.vd, q.vj, q.pd, q.pr, q.rd].every((x) => Number.isFinite(x) || x === Infinity), `finite outputs ${JSON.stringify(p)}`);
    check(Math.abs(q.i) <= Math.abs(vs) / R + iph * 1.0001 + 1e-15, `current bounded by Vs/R + Iph ${JSON.stringify(p)}`);
    if (iph === 0) check(q.i * vs >= 0 && q.vd * vs >= -1e-18, `passive diode: current and voltage follow the source sign ${JSON.stringify(p)}`);
    check(Math.abs(q.i * R + q.vd - vs) <= 1e-9 * Math.max(1, Math.abs(vs)), `KVL holds ${JSON.stringify(p)}`);
    const ax = DI.axes(p, q);
    check([ax.vF, ax.vR, ax.iF, ax.iR].every((x) => Number.isFinite(x) && x > 0), `plot axes finite ${JSON.stringify(p)}`);
  }
  // Random settings: Lambert W closed form against the bisection solver, curve monotonic.
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let nr = 0;
  for (let k = 0; k < 400; k++) {
    const [dev, led] = devs[Math.floor(rnd() * devs.length)];
    const p = { ...B, dev, led: led ?? 'red', vs: -15 + 30 * rnd(), R: Math.pow(10, 1 + 4 * rnd()), T: -40 + 165 * rnd(), ee: 20e-3 * rnd() };
    rowsPass(p, `random ${JSON.stringify(p)}`); nr++;
  }
  const curve = DI.ivCurve(DI.model({ ...B, dev: 'zener' }), -16, 1, 400);
  check(curve.i.every((x, i) => i === 0 || x >= curve.i[i - 1]), 'Zener I-V curve is monotonic from −16 V to 1 V');
  const tr = DI.transfer({ ...B, dev: 'zener', R: 470 });
  check(Math.min(...tr.vd) > -5.3 && Math.min(...tr.vd) < -4.6, 'Zener clamps the reverse diode voltage below its 5.1 V rating at −15 V through 470 Ω');
  console.log(`${bad ? 'FAIL' : 'PASS'}  diode I-V lab: ${devs.length} devices, ${corners} corner settings, ${nr} random settings, ${rowsChecked} theory rows, ${n} checks`);
  if (bad) { console.error('Diode lab tests failed.'); process.exit(1); }
}

// Op amp lab (src/sim/opamp.js): finite gain and bandwidth formulas checked against independent textbook forms,
// slew rate and clipping, datasheet anchors, and a corner sweep over every control with every theory row passing.
import * as OA from '../src/sim/opamp.js';
{
  let bad = 0, n = 0, rowsChecked = 0, notes = 0;
  const check = (ok, msg) => { n++; if (!ok) { bad++; console.error('  FAIL op amp lab: ' + msg); } };
  const B = OA.DEFAULTS, rel = (a, b) => Math.abs(a - b) / Math.abs(b);
  const rowsPass = (p, tag) => {
    const a = OA.accuracy(p);
    a.rows.forEach((r) => { if (r.note) { notes++; return; } rowsChecked++; check(r.pass && Number.isFinite(r.sim), `${tag} ${r.name}: theory ${r.theory}, sim ${r.sim}, error ${r.err}`); });
    for (const v of a.sim.vo) if (!(Number.isFinite(v) && Math.abs(v) <= a.m.vsat + 1e-9)) { check(false, `${tag} output out of bounds ${v}`); break; }
    check(a.meas.slope <= a.m.sr * (1 + 1e-9), `${tag} output slope ${a.meas.slope} above slew rate`);
    return a;
  };
  // Textbook finite gain forms: inverting −(Rf/R1)/(1 + (1 + Rf/R1)/A0), non-inverting (1 + Rf/R1)/(1 + (1 + Rf/R1)/A0),
  // bandwidth GBW/(noise gain) for large A0 (MT-033). Typical, small and large gains on all three parts.
  for (const amp of ['741', 'tl071', 'ideal']) {
    const A0 = OA.AMPS[amp].A0, gbw = OA.AMPS[amp].gbw;
    for (const [R1, Rf] of [[10e3, 100e3], [100e3, 1e3], [1e3, 1e6]]) {
      const k = Rf / R1, ng = 1 + k;
      const mi = OA.model({ ...B, amp, cfg: 'inv', R1, Rf }), mn = OA.model({ ...B, amp, cfg: 'non', R1, Rf });
      check(rel(mi.G0, -k / (1 + ng / A0)) < 1e-12, `${amp} inverting gain ${R1}/${Rf}`);
      check(rel(mn.G0, ng / (1 + ng / A0)) < 1e-12, `${amp} non-inverting gain ${R1}/${Rf}`);
      check(rel(mi.fc, gbw / ng) < 1.01 * ng / A0 + 1e-12 && rel(mi.fc, mn.fc) < 1e-12, `${amp} bandwidth is GBW over noise gain ${R1}/${Rf}`);
      check(rel(mi.G0, mi.gIdeal) < 1.0001 * ng / A0, `${amp} gain error below noise gain over A0`);
    }
    const mb = OA.model({ ...B, amp, cfg: 'buf' });
    check(rel(mb.G0, A0 / (1 + A0)) < 1e-12 && rel(mb.fc, gbw * (1 + 1 / A0)) < 1e-12, `${amp} follower gain and bandwidth`);
  }
  // Datasheet anchors: LM741 swing ±14 V at ±15 V, TL071 ±13.5 V, 741 gain −10 stage bandwidth near 90.9 kHz.
  check(OA.model({ ...B, amp: '741' }).vsat === 14 && OA.model({ ...B, amp: 'tl071' }).vsat === 13.5, 'output swing at ±15 V');
  check(Math.abs(OA.model(B).fc - 90914) < 1, '741 inverting gain 10 bandwidth 90.91 kHz');
  // Gain falls 3 dB at fc: simulate at fc directly.
  { const m = OA.model(B), a = OA.measure(OA.simulate({ ...B, f: m.fc, vin: 0.01 })); check(Math.abs(a.gain / Math.abs(m.G0) - Math.SQRT1_2) < 2e-4, 'gain at fc is 0.7071 of the DC gain'); }
  // Full power bandwidth SR/(2π Vpk): 741 follower with 5 V peak gives 15.92 kHz. Below it linear, above it slews.
  { const p = { ...B, cfg: 'buf', vin: 5 }; const fpb = 0.5e6 / (2 * Math.PI * 5);
    check(Math.abs(fpb - 15915.5) < 0.1, 'full power bandwidth 15.92 kHz');
    check(!OA.state({ ...p, f: 10e3 }).slew && OA.state({ ...p, f: 20e3 }).slew, 'slews above the full power bandwidth only');
    const a = OA.accuracy({ ...p, f: 50e3 }); check(Math.abs(a.meas.slope / 0.5e6 - 1) < 1e-9, 'slewing output slope equals 0.5 V/µs');
    const tri = (0.5e6 / 50e3) / 4; check(Math.abs(a.meas.peak - tri) / tri < 0.02, `slew limited triangle peak SR·T/4 = ${tri} V`); }
  // Clipping: inverting gain 10 with 2 V in clips at ±14 V on a 741 at ±15 V and at ±3.5 V at ±5 V.
  check(Math.abs(OA.accuracy({ ...B, vin: 2 }).meas.peak - 14) < 1e-12 && Math.abs(OA.accuracy({ ...B, vin: 2, vcc: 5 }).meas.peak - 4) < 1e-12, 'clips at Vcc minus headroom');
  // Square wave: rise time ln(9)·τ when not slewing, 0.8·ΔV/SR when slewing.
  rowsPass({ ...B, wave: 'square', amp: 'ideal', cfg: 'non', R1: 1e3, Rf: 1e6, vin: 0.01, f: 10e3 }, 'square exponential');
  rowsPass({ ...B, wave: 'square', vin: 1, f: 100 }, 'square slewing');
  // Typical, small and large settings on every mode and part.
  const typical = [B, { ...B, cfg: 'non' }, { ...B, cfg: 'buf' }, { ...B, amp: 'tl071', f: 20e3 }, { ...B, amp: 'ideal', f: 1e6 }, { ...B, vin: 0.01, f: 10 }, { ...B, cfg: 'non', R1: 1e3, Rf: 1e6, vin: 0.01, f: 100 }, { ...B, wave: 'square' }, { ...B, cfg: 'buf', wave: 'square', amp: 'tl071', f: 10e3 }];
  typical.forEach((p, i) => rowsPass(p, `case ${i}`));
  // Corner sweep: every control at both extremes, every part, mode and waveform.
  let corners = 0;
  const ends = (l) => [l[0], l[l.length - 1]];
  for (const cfg of ['inv', 'non', 'buf']) for (const amp of ['741', 'tl071', 'ideal']) for (const wave of ['sine', 'square'])
    for (const R1 of ends(OA.R1S)) for (const Rf of ends(OA.RFS)) for (const vin of ends(OA.VINS)) for (const f of ends(OA.FS)) for (const vcc of [5, 18]) {
      if (cfg === 'buf' && (R1 !== OA.R1S[0] || Rf !== OA.RFS[0])) continue;
      corners++; rowsPass({ ...B, cfg, amp, wave, R1, Rf, vin, f, vcc }, `corner ${cfg} ${amp} ${wave} R1 ${R1} Rf ${Rf} vin ${vin} f ${f} vcc ${vcc}`);
    }
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (l) => l[Math.floor(rnd() * l.length)];
  for (let k = 0; k < 300; k++) rowsPass({ ...B, cfg: pick(['inv', 'non', 'buf']), amp: pick(['741', 'tl071', 'ideal']), wave: pick(['sine', 'square']), R1: pick(OA.R1S), Rf: pick(OA.RFS), vin: pick(OA.VINS), f: pick(OA.FS), vcc: 5 + 0.5 * Math.floor(rnd() * 27) }, `random ${k}`);
  // Summing and difference stages (added 6 Dec 2026). Independent textbook forms with finite A0 (noise gain NG):
  //   summing     Vo = −(Rf/R1·V1 + Rf/R2·V2)/(1 + NG/A0),  NG = 1 + Rf/R1 + Rf/R2,  fc ≈ GBW/NG
  //   difference  Vo = (Rf/R1)·(V2·(1 + ε)(R1 + Rf)/(R1 + Rf(1 + ε)) − V1)/(1 + NG/A0), NG = 1 + Rf/R1,
  //               common mode gain (R4 − Rf)/(R1 + R4) with R4 = Rf(1 + ε), and exactly zero when ε = 0.
  for (const amp of ['741', 'tl071', 'ideal']) {
    const A0 = OA.AMPS[amp].A0, gbw = OA.AMPS[amp].gbw;
    for (const [R1, R2, Rf] of [[10e3, 10e3, 10e3], [10e3, 22e3, 100e3], [100e3, 1e3, 1e3], [1e3, 100e3, 1e6]]) {
      const ng = 1 + Rf / R1 + Rf / R2, m = OA.model({ ...B, amp, cfg: 'sum', R1, R2, Rf, v2: 1 });
      check(rel(m.G0, -(Rf / R1) / (1 + ng / A0)) < 1e-12 && rel(m.Gdc, -(Rf / R2) / (1 + ng / A0)) < 1e-12, `${amp} summing gains ${R1}/${R2}/${Rf}`);
      check(rel(m.fc, gbw / ng) < 1.01 * ng / A0 + 1e-12 && rel(m.U, -(Rf / R2) / (1 + ng / A0)) < 1e-12, `${amp} summing bandwidth GBW/NG and DC level ${R1}/${R2}/${Rf}`);
    }
    for (const [R1, Rf] of [[10e3, 10e3], [10e3, 100e3], [100e3, 1e3], [1e3, 1e6]]) for (const eps of OA.MISS) {
      const ng = 1 + Rf / R1, R4 = Rf * (1 + eps), md = OA.model({ ...B, amp, cfg: 'diff', R1, Rf, mis: eps, v2: 1 }), mc = OA.model({ ...B, amp, cfg: 'diff', R1, Rf, mis: eps, cm: true });
      check(rel(md.G0, -(Rf / R1) / (1 + ng / A0)) < 1e-12, `${amp} difference V1 gain ${R1}/${Rf}/${eps}`);
      check(rel(md.Gdc, (Rf / R1) * ((1 + eps) * (R1 + Rf)) / (R1 + R4) / (1 + ng / A0)) < 1e-12, `${amp} difference V2 gain ${R1}/${Rf}/${eps}`);
      if (eps === 0) check(mc.G0 === 0 && mc.gIdeal === 0, `${amp} matched difference amp rejects common mode exactly`);
      else check(rel(mc.gIdeal, (R4 - Rf) / (R1 + R4)) < 1e-9 && rel(mc.G0, mc.gIdeal / (1 + ng / A0)) < 1e-9, `${amp} common mode gain ${R1}/${Rf}/${eps}`);
      check(rel(md.fc, gbw / ng) < 1.01 * ng / A0 + 1e-12, `${amp} difference bandwidth ${R1}/${Rf}`);
    }
  }
  // Worked numbers: 1 % mismatch on a unity difference stage gives a common mode gain of 0.004975 (CMRR 201, 46.07 dB).
  { const m = OA.model({ ...B, amp: 'ideal', cfg: 'diff', R1: 10e3, Rf: 10e3, mis: 0.01, cm: true }); check(Math.abs(m.gIdeal - 100 / 20100) < 1e-12 && Math.abs(20 * Math.log10(1 / m.gIdeal) - 46.07) < 0.01, 'unity difference amp with 1 % mismatch: CMRR 46.07 dB'); }
  // Simulated DC shift: summing 10k/10k/10k with V2 = 1 V sits at −1 V, difference 10k/100k with V2 = 0.5 V at +5 V.
  { const a = OA.accuracy({ ...B, amp: 'ideal', cfg: 'sum', R1: 10e3, R2: 10e3, Rf: 10e3, v2: 1, vin: 0.5 }); check(Math.abs(a.meas.mean + 1) < 1e-5 && Math.abs(a.meas.gain - 1) < 1e-5, `summing output sits at −1 V with unity gain (${a.meas.mean})`); }
  { const a = OA.accuracy({ ...B, amp: 'ideal', cfg: 'diff', R1: 10e3, Rf: 100e3, v2: 0.5, vin: 0.2 }); check(Math.abs(a.meas.mean - 5) < 1e-4 && Math.abs(a.meas.gain - 10) < 1e-4, `difference output sits at +5 V with gain 10 (${a.meas.mean})`); }
  { const a = OA.accuracy({ ...B, cfg: 'diff', R1: 10e3, Rf: 10e3, cm: true, vin: 5, v2: 0 }); check(a.meas.peak < 1e-9, 'matched difference amp: 5 V common mode sine gives no output'); }
  // Typical cases and a corner sweep over every control of the two input stages.
  [{ ...B, cfg: 'sum', v2: 1 }, { ...B, cfg: 'sum', R2: 47e3, v2: -2, wave: 'square' }, { ...B, cfg: 'diff', Rf: 10e3, v2: 2 }, { ...B, cfg: 'diff', cm: true, mis: 0.01, vin: 5 }, { ...B, cfg: 'diff', amp: 'tl071', wave: 'square', v2: -1, f: 10e3 }].forEach((p, i) => rowsPass(p, `two input case ${i}`));
  let corners2 = 0;
  for (const amp of ['741', 'tl071', 'ideal']) for (const wave of ['sine', 'square']) for (const R1 of ends(OA.R1S)) for (const Rf of ends(OA.RFS)) for (const vin of ends(OA.VINS)) for (const f of ends(OA.FS)) for (const v2 of [-5, 0, 5]) {
    const vcc = (corners2 % 2) ? 5 : 18;
    for (const R2 of ends(OA.R1S)) { corners2++; rowsPass({ ...B, cfg: 'sum', amp, wave, R1, R2, Rf, vin, f, v2, vcc }, `corner sum ${amp} ${wave} R1 ${R1} R2 ${R2} Rf ${Rf} vin ${vin} f ${f} v2 ${v2} vcc ${vcc}`); }
    for (const [mis, cm] of [[0, false], [0, true], [0.05, true]]) { corners2++; rowsPass({ ...B, cfg: 'diff', amp, wave, R1, Rf, vin, f, v2, mis, cm, vcc }, `corner diff ${amp} ${wave} R1 ${R1} Rf ${Rf} vin ${vin} f ${f} v2 ${v2} mis ${mis} cm ${cm} vcc ${vcc}`); }
  }
  for (let k = 0; k < 300; k++) rowsPass({ ...B, cfg: pick(['sum', 'diff']), amp: pick(['741', 'tl071', 'ideal']), wave: pick(['sine', 'square']), R1: pick(OA.R1S), R2: pick(OA.R1S), Rf: pick(OA.RFS), vin: pick(OA.VINS), f: pick(OA.FS), v2: pick(OA.V2S), mis: pick(OA.MISS), cm: rnd() < 0.3, vcc: 5 + 0.5 * Math.floor(rnd() * 27) }, `random two input ${k}`);
  console.log(`${bad ? 'FAIL' : 'PASS'}  op amp lab: 5 configurations, 3 op amps, ${corners + corners2} corner settings, 600 random settings, ${rowsChecked} theory rows, ${notes} rows outside formula range, ${n} checks`);
  if (bad) { console.error('Op amp lab tests failed.'); process.exit(1); }
}

// Op amp lab, switching and integrating modes (src/sim/opamp-wave.js, added 7 Dec 2026): comparator, Schmitt trigger
// and integrator. Formulas are recomputed here independently, then every mode runs at typical, small and large values
// and over a corner sweep of every slider's extremes with every theory row passing or marked outside its range.
import * as OW from '../src/sim/opamp-wave.js';
{
  let bad = 0, n = 0, rowsChecked = 0, notes = 0, corners = 0;
  const check = (ok, msg) => { n++; if (!ok) { bad++; console.error('  FAIL op amp lab (switching, integrator): ' + msg); } };
  const D = OW.DEFAULTS, rel = (a, b) => Math.abs(a - b) / Math.abs(b);
  const rowsPass = (p, tag) => {
    const a = OW.accuracy(p), vs = a.m.vsat, s = a.sim;
    a.rows.forEach((r) => {
      if (r.note) { notes++; check(!!OW.NOTES[r.note], `${tag} ${r.name}: unknown note ${r.note}`); if (r.sim !== undefined) check(Number.isFinite(r.sim), `${tag} ${r.name}: note value ${r.sim}`); return; }
      rowsChecked++; check(r.pass && Number.isFinite(r.sim) && Number.isFinite(r.theory), `${tag} ${r.name}: theory ${r.theory}, sim ${r.sim}, error ${r.err} (tolerance ${r.tol})`);
    });
    let steep = 0;
    for (let k = 0; k < s.vo.length; k++) {
      const v = s.vo[k];
      if (!(Number.isFinite(v) && Math.abs(v) <= vs + 1e-9 && Number.isFinite(s.vin[k]))) { check(false, `${tag} output out of bounds ${v}`); break; }
      if (k) steep = Math.max(steep, Math.abs(v - s.vo[k - 1]) / (s.t[k] - s.t[k - 1]));
    }
    check(steep <= a.m.sr * (1 + 1e-9), `${tag} output slope ${steep} above the slew rate`);
    return a;
  };
  const amps = ['741', 'tl071', 'ideal'], ends = (l) => [l[0], l[l.length - 1]];
  const vsat = (amp, vcc = 15) => vcc - OW.AMPS[amp].head;

  // 1. Schmitt thresholds, recomputed from the circuit (node equation at v+ with Vo at ±Vsat and v+ = v−).
  for (const amp of amps) for (const [R1, R2] of [[10e3, 100e3], [1e3, 1e6], [100e3, 1e3], [4.7e3, 22e3]]) for (const vref of [0, 1, -2]) {
    const V = vsat(amp);
    // Inverting: v+ = (Vref/R1 + Vo/R2)/(1/R1 + 1/R2); switching when vin = v+.
    const ui = (vref / R1 + V / R2) / (1 / R1 + 1 / R2), li = (vref / R1 - V / R2) / (1 / R1 + 1 / R2);
    // Non-inverting: v+ = (vin/R1 + Vo/R2)/(1/R1 + 1/R2) = Vref solved for vin.
    const un = R1 * (vref * (1 / R1 + 1 / R2) + V / R2), ln = R1 * (vref * (1 / R1 + 1 / R2) - V / R2);
    const mi = OW.model({ ...D.sch, amp, R1, R2, vref, inv: true }), mn = OW.model({ ...D.sch, amp, R1, R2, vref, inv: false });
    // Note: the R1 to Vref, R2 to output naming follows the lab: R1 sets the feedback fraction k = R1/(R1 + R2).
    check(Math.abs(mi.VUT - (vref * R2 + V * R1) / (R1 + R2)) < 1e-12 && Math.abs(mi.VLT - (vref * R2 - V * R1) / (R1 + R2)) < 1e-12, `${amp} inverting thresholds ${R1}/${R2}/${vref}`);
    check(Math.abs(mn.VUT - (vref * (1 + R1 / R2) + (V * R1) / R2)) < 1e-9 && Math.abs(mn.VLT - (vref * (1 + R1 / R2) - (V * R1) / R2)) < 1e-9, `${amp} non-inverting thresholds ${R1}/${R2}/${vref}`);
    check(Math.abs(mn.VUT - un) < 1e-9 && Math.abs(mn.VLT - ln) < 1e-9 && Math.abs(mi.dV - 2 * V * R1 / (R1 + R2)) < 1e-12 && Math.abs(mn.dV - 2 * V * R1 / R2) < 1e-9, `${amp} threshold node equations and hysteresis ${R1}/${R2}/${vref}`);
    void ui; void li;
  }
  // Worked numbers: TL071 at ±15 V (Vsat 13.5 V), R1 = 10 kΩ, R2 = 100 kΩ: inverting ±1.227 V (ΔV 2.455 V), non-inverting ±1.35 V.
  { const m = OW.model(D.sch); check(Math.abs(m.VUT - 1.2272727) < 1e-6 && Math.abs(m.dV - 2.4545454) < 1e-6, 'default Schmitt thresholds ±1.227 V'); }
  // 2. Simulated thresholds: the input when the output leaves a rail, at 100 Hz, every op amp, both circuits, with and without noise.
  for (const amp of amps) for (const inv of [true, false]) for (const noise of [0, 0.2]) for (const vref of [0, 0.5]) {
    const p = { ...D.sch, amp, inv, noise, vref, f: 100, vp: 3 }, s = OW.simulateSwitch(p), m = s.m;
    const up = s.leave.filter((e) => (inv ? e.from > 0 : e.from < 0)), dn = s.leave.filter((e) => (inv ? e.from < 0 : e.from > 0));
    check(up.length >= 2 && dn.length >= 2, `${amp} ${inv} ${noise} switches both ways`);
    up.forEach((e) => check(Math.abs(e.v - m.VUT) < 1e-3 + 2e-3 * Math.abs(m.VUT), `${amp} inv ${inv} noise ${noise} Vref ${vref}: leaves the rail at ${e.v}, VUT ${m.VUT}`));
    dn.forEach((e) => check(Math.abs(e.v - m.VLT) < 1e-3 + 2e-3 * Math.abs(m.VLT), `${amp} inv ${inv} noise ${noise} Vref ${vref}: leaves the rail at ${e.v}, VLT ${m.VLT}`));
  }
  // 3. Comparator duty cycle against 0.5 − asin(Vref/Vp)/π (sine) and 0.5 − Vref/(2Vp) (triangle), and the inverse for the inverting input.
  for (const amp of amps) for (const wave of ['sine', 'tri']) for (const [vp, vref] of [[2, 1], [5, -2], [1, 0], [10, 5], [0.5, 0.2]]) for (const inv of [false, true]) {
    const p = { ...D.cmp, amp, wave, vp, vref, inv, f: 100 }, r = OW.measureSwitch(OW.simulateSwitch(p));
    const above = wave === 'sine' ? 0.5 - Math.asin(vref / vp) / Math.PI : 0.5 - vref / (2 * vp), want = inv ? 1 - above : above;
    check(Math.abs(r.duty - want) < 1e-3, `${amp} ${wave} ${inv ? 'inverting' : 'non-inverting'} duty ${r.duty} against ${want} (Vp ${vp}, Vref ${vref})`);
  }
  check(Math.abs(OW.switchTheory(D.cmp).duty - 1 / 3) < 1e-12, 'Vp 2 V, Vref 1 V: duty exactly one third');
  // 4. Edges: an LM741 is slew limited, so its 10 to 90 % edge is 0.8 × 2Vsat/SR = 44.8 µs at ±15 V.
  { const a = OW.accuracy(D.cmp), e = a.meas.edges; check(e.length >= 2 && e.every((x) => Math.abs(x.dt - 0.8 * 28 / 0.5e6) < 1e-9), `741 comparator edges 44.8 µs (${e.map((x) => x.dt)})`); }
  // GBW limited edge: Vo rises as π·GBW·s·t², so 10 to 90 % takes (√(1.8 Vsat) − √(0.2 Vsat))/√(π·GBW·s).
  { const p = { ...D.cmp, amp: 'ideal', vp: 1, vref: 0, f: 100 }, s = 2 * Math.PI * 100, V = 15, want = (Math.sqrt(1.8 * V) - Math.sqrt(0.2 * V)) / Math.sqrt(Math.PI * 1e9 * s);
    const e = OW.measureSwitch(OW.simulateSwitch(p)).edges; check(e.length && e.every((x) => rel(x.dt, want) < 5e-3), `near ideal comparator GBW limited edge ${want} s`); }
  // 5. Noise: the comparator chatters, the Schmitt trigger with ΔV above the noise peak to peak switches exactly twice per period.
  for (const amp of ['tl071', 'ideal']) for (const wave of ['sine', 'tri']) for (const noise of [0.2, 0.5, 1]) {
    const base = { amp, wave, vp: 3, f: 100, noise, vref: 0 };
    const c = OW.measureSwitch(OW.simulateSwitch({ ...D.cmp, ...base, vp: 1 })), s = OW.simulateSwitch({ ...D.sch, ...base, R1: 10e3, R2: 100e3 }), r = OW.measureSwitch(s);
    check(c.nTransAll > 2, `${amp} ${wave} comparator with ${noise} V noise chatters (${c.nTransAll} transitions per period)`);
    check(2 * noise < s.m.dV && r.nTransAll === 2 && r.nTrans === 2, `${amp} ${wave} Schmitt (ΔV ${s.m.dV}) with ${noise} V noise switches cleanly (${r.nTransAll} per period)`);
  }
  // Without noise the comparator switches exactly twice per period.
  check(OW.measureSwitch(OW.simulateSwitch({ ...D.cmp, f: 100 })).nTransAll === 2, 'clean comparator: 2 transitions per period');
  // 6. Amplitude below the thresholds: the Schmitt output never leaves its rail.
  { const p = { ...D.sch, vp: 1, noise: 0 }, s = OW.simulateSwitch(p); check(s.vo.every((v) => v === s.m.vsat) && OW.switchTheory(p).stay === s.m.vsat, 'Schmitt with 1 V peak and ±1.227 V thresholds stays at +Vsat'); }
  // 7. Integrator: square in, triangle out. Peak to peak 2(Rf/R)·Vp·tanh(T/(4·Rf·C)), which tends to Vp·T/(2RC) for Rf·C much longer than T.
  for (const [R, C, Rf, vp, f] of [[10e3, 10e-9, 1e6, 1, 1e3], [100e3, 100e-9, 10e6, 2, 100], [1e3, 1e-6, 10e3, 0.5, 50], [10e3, 10e-9, 0, 1, 1e3]]) {
    const p = { ...D.int, amp: 'ideal', R, C, Rf, vp, f }, r = OW.measureInt(OW.simulateInt(p)), T = 1 / f;
    const want = Rf ? 2 * (Rf / R) * vp * Math.tanh(T / (4 * Rf * C)) : (vp * T) / (2 * R * C);
    check(rel(r.pp, want) < 1e-3, `integrator triangle ${R}/${C}/${Rf}: ${r.pp} V against ${want} V`);
    if (Rf && Rf * C > 20 * T) check(rel(r.pp, (vp * T) / (2 * R * C)) < 0.01, `integrator triangle near Vp·T/(2RC) when Rf·C is long (${R}/${C}/${Rf})`);
    check(Math.abs(r.mean) < 1e-6 * vp, `integrator triangle centred on 0 V (${r.mean})`);
  }
  check(Math.abs(OW.intSquareTb(D.int).pp - 4.99896) < 1e-4, 'default integrator triangle 4.999 V peak to peak');
  // Sine: gain (Rf/R)/√(1 + (2πf·Rf·C)²), phase 180° − atan(2πf·Rf·C) (output leads by 90° for an ideal integrator).
  for (const [R, C, Rf, f] of [[10e3, 10e-9, 1e6, 1e3], [10e3, 10e-9, 1e6, 15.9155], [1e3, 1e-6, 100e3, 10], [100e3, 1e-9, 0, 2e3]]) {
    const p = { ...D.int, amp: 'ideal', wave: 'sine', R, C, Rf, f, vp: 0.1 }, r = OW.measureInt(OW.simulateInt(p)), x = 2 * Math.PI * f * Rf * C;
    const g = Rf ? (Rf / R) / Math.sqrt(1 + x * x) : 1 / (2 * Math.PI * f * R * C), ph = Rf ? 180 - (Math.atan(x) * 180) / Math.PI : 90;
    check(rel(r.gain, g) < 1e-3 && Math.abs(r.ph - ph) < 0.1, `integrator sine ${R}/${C}/${Rf} at ${f} Hz: gain ${r.gain} (${g}), phase ${r.ph} (${ph})`);
  }
  // Offset: Vos·(1 + Rf/R) at the output with Rf; with no Rf a ramp of Vos/(RC) that ends at the rail.
  { const p = { ...D.int, amp: 'ideal', vos: 5e-3 }, r = OW.measureInt(OW.simulateInt(p)); check(Math.abs(r.mean - 5e-3 * 101) < 1e-4, `Vos 5 mV with Rf/R = 100 shifts the output by 0.505 V (${r.mean})`); }
  { const d = OW.intDrift({ ...D.int, amp: 'ideal', Rf: 0, vos: 1e-3 }); check(rel(d.rate, 1e-3 / 1e-4) < 1e-3 && rel(d.tSat, 15 * 1e-4 / 1e-3) < 2e-3, `no Rf: 1 mV drifts at 10 V/s and saturates after 1.5 s (${d.rate}, ${d.tSat})`); }
  // With no Rf the offset winds the output into the rail: the triangle is clipped flat at +Vsat (with Rf it is centred).
  { const s = OW.simulateInt({ ...D.int, Rf: 0, vos: 5e-3 }), r = OW.measureInt(s); check(r.hi === s.m.vsat && r.mean > 0.5 * s.m.vsat, `no Rf with 5 mV offset: output pinned to +Vsat (mean ${r.mean})`); }
  // DC step from reset: ramp −Vp/(RC) and the rail after Vsat·RC/Vp with no Rf.
  { const p = { ...D.int, amp: 'ideal', wave: 'dc', Rf: 0, vp: 1, f: 20 }, s = OW.simulateInt(p); check(rel(s.tSat, 15 * 1e-4) < 2e-3, `DC step 1 V, RC 100 µs: rail after 1.5 ms (${s.tSat})`); }
  // Corner frequencies: fL = 1/(2π·Rf·C) = 15.92 Hz and unity gain 1/(2π·R·C) = 1.592 kHz for the defaults.
  { const m = OW.model(D.int); check(Math.abs(m.fL - 15.9155) < 1e-3 && Math.abs(m.fu - 1591.55) < 0.01, 'default corner frequencies'); }
  // 8. Typical, small and large settings on every mode.
  const typical = [
    D.cmp, D.sch, D.int,
    { ...D.cmp, amp: 'tl071', wave: 'tri', vp: 0.1, vref: 0.05 }, { ...D.cmp, amp: 'ideal', inv: true, vp: 10, vref: -5, f: 10 }, { ...D.cmp, f: 100e3 }, { ...D.cmp, noise: 0.5, vref: 0 },
    { ...D.sch, inv: false, noise: 0 }, { ...D.sch, R1: 1e3, R2: 1e6, noise: 0.01, vp: 0.1 }, { ...D.sch, R1: 100e3, R2: 100e3, vp: 10 }, { ...D.sch, amp: '741', f: 20e3, noise: 0 }, { ...D.sch, vref: 2, inv: false, R1: 22e3, R2: 47e3, vp: 5 },
    { ...D.int, wave: 'sine' }, { ...D.int, wave: 'dc' }, { ...D.int, vos: 5e-3 }, { ...D.int, Rf: 0, vos: 1e-3 }, { ...D.int, R: 1e3, C: 1e-9, f: 100e3, vp: 0.05 }, { ...D.int, R: 1e6, C: 1e-6, Rf: 10e6, f: 10, vp: 10 },
  ];
  typical.forEach((p, i) => rowsPass(p, `case ${i} ${p.mode}`));
  // 9. Corner sweep: every slider and option of each mode at both extremes.
  for (const amp of amps) for (const wave of ['sine', 'tri']) for (const inv of [false, true]) for (const vp of ends(OW.VPS)) for (const f of ends(OW.FS)) for (const vref of [...ends(OW.VREFS), 0]) for (const noise of ends(OW.NOISES)) {
    const vcc = corners % 2 ? 5 : 18; corners++;
    rowsPass({ ...D.cmp, amp, wave, inv, vp, f, vref, noise, vcc }, `corner cmp ${amp} ${wave} inv ${inv} vp ${vp} f ${f} vref ${vref} noise ${noise} vcc ${vcc}`);
  }
  for (const amp of amps) for (const wave of ['sine', 'tri']) for (const inv of [false, true]) for (const vp of ends(OW.VPS)) for (const f of ends(OW.FS)) for (const vref of ends(OW.VREFS)) for (const noise of ends(OW.NOISES)) for (const R1 of ends(OW.R1S)) for (const R2 of ends(OW.R2S)) {
    const vcc = corners % 2 ? 5 : 18; corners++;
    rowsPass({ ...D.sch, amp, wave, inv, vp, f, vref, noise, R1, R2, vcc }, `corner sch ${amp} ${wave} inv ${inv} vp ${vp} f ${f} vref ${vref} noise ${noise} R1 ${R1} R2 ${R2} vcc ${vcc}`);
  }
  for (const amp of amps) for (const wave of ['square', 'sine', 'dc']) for (const vp of ends(OW.VPS)) for (const f of ends(OW.FS)) for (const R of ends(OW.RS)) for (const C of ends(OW.CS)) for (const Rf of [...ends(OW.RFS), 1e6]) for (const vos of OW.VOSS) {
    const vcc = corners % 2 ? 5 : 18; corners++;
    rowsPass({ ...D.int, amp, wave, vp, f, R, C, Rf, vos, vcc }, `corner int ${amp} ${wave} vp ${vp} f ${f} R ${R} C ${C} Rf ${Rf} vos ${vos} vcc ${vcc}`);
  }
  // 10. Random settings from the slider lists.
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (l) => l[Math.floor(rnd() * l.length)];
  for (let k = 0; k < 300; k++) {
    const mode = pick(['cmp', 'sch', 'int']), vcc = 5 + 0.5 * Math.floor(rnd() * 27);
    const p = { ...D[mode], amp: pick(amps), vcc, vp: pick(OW.VPS), f: pick(OW.FS), vref: pick(OW.VREFS), noise: pick(OW.NOISES), inv: rnd() < 0.5, R1: pick(OW.R1S), R2: pick(OW.R2S), R: pick(OW.RS), C: pick(OW.CS), Rf: pick(OW.RFS), vos: pick(OW.VOSS), wave: pick(OW.MODE_WAVES[mode]) };
    rowsPass(p, `random ${k} ${JSON.stringify(p)}`);
  }
  console.log(`${bad ? 'FAIL' : 'PASS'}  op amp lab, comparator, Schmitt trigger and integrator: 3 modes, 3 op amps, ${corners} corner settings, 300 random settings, ${rowsChecked} theory rows, ${notes} rows outside formula range, ${n} checks`);
  if (bad) { console.error('Op amp lab (switching, integrator) tests failed.'); process.exit(1); }
}

// Electronic symbols chart (/tools/electronic-symbols/): unique ids, well formed SVG for every drawing, search and hash.
import * as ES from '../src/sim/electronic-symbols.js';
{
  let bad = 0, n = 0, drawings = 0;
  const is = (c, msg) => { n++; if (!c) { bad++; console.error(`  FAIL electronic symbols: ${msg}`); } };
  // Balanced tags: every opening tag closes in order; self closing tags stand alone.
  const balanced = (s) => {
    const stack = [];
    for (const m of s.matchAll(/<(\/?)([a-zA-Z]+)\b[^>]*?(\/?)>/g)) {
      if (m[3]) continue;
      if (!m[1]) stack.push(m[2]); else if (stack.pop() !== m[2]) return false;
    }
    return stack.length === 0;
  };
  const ids = new Set(), units = new Set(ES.UNITS.map((u) => u.id));
  is(units.size === ES.UNITS.length, 'unit ids are unique');
  for (const s of ES.SYMBOLS) {
    is(!ids.has(s.id), `duplicate id ${s.id}`); ids.add(s.id);
    is(/^[a-z0-9]+$/.test(s.id), `${s.id}: id is lower case letters and digits`);
    is(units.has(s.unit), `${s.id}: unit ${s.unit} exists`);
    is(s.name && s.desc && s.alias && s.desc.length >= 30, `${s.id}: name, description and search words present`);
    is(!/[–—]/.test(s.name + s.desc + s.alias), `${s.id}: no en or em dash`);
    is(Number.isFinite(s.w) && Number.isFinite(s.h) && s.w > 0 && s.h > 0, `${s.id}: viewBox size`);
    is(typeof s.iec === 'string' && s.iec.length > 10 && (s.ansi === 'same' || (typeof s.ansi === 'string' && s.ansi !== s.iec)), `${s.id}: IEC drawing, and an ANSI drawing that differs or 'same'`);
    for (const std of ES.differs(s) ? ['iec', 'ansi'] : ['iec']) {
      const svg = ES.svg(s, std), file = ES.svgFile(s, std); drawings++;
      is(svg.startsWith('<svg ') && svg.endsWith('</svg>') && svg.includes(`viewBox="0 0 ${s.w} ${s.h}"`), `${s.id} ${std}: svg wrapper and viewBox`);
      is(balanced(svg) && balanced(file.replace(/<\?xml[^>]*\?>/, '')), `${s.id} ${std}: balanced tags`);
      is(!/NaN|undefined|null|Infinity|\[object/.test(svg + file), `${s.id} ${std}: no NaN, undefined or null in the drawing`);
      is(/<(path|circle|rect|ellipse)\b/.test(svg), `${s.id} ${std}: draws something`);
      // Every coordinate pair in the path data parses as a finite number.
      const coords = [...svg.matchAll(/ d="([^"]*)"/g)].flatMap((m) => m[1].split(/[A-Za-z\s,]+/).filter(Boolean));
      is(coords.length > 0 && coords.every((v) => Number.isFinite(+v)), `${s.id} ${std}: path numbers parse`);
      is(file.includes(`width="${s.w * 2}"`) && !file.includes('currentColor') && file.includes('<title>'), `${s.id} ${std}: download file has a size, a dark stroke and a title`);
      is(!/&(?!(amp|lt|gt);)/.test(svg), `${s.id} ${std}: ampersands escaped`);
      is(/^[a-z0-9-]+\.svg$/.test(ES.fileName(s, std)), `${s.id} ${std}: file name`);
    }
    is(ES.search(s.name).includes(s.id), `search by name finds ${s.id}`);
  }
  // Drawings that are easy to get wrong.
  for (const id of ['nand', 'nor', 'xnor', 'not']) for (const std of ['iec', 'ansi']) is(ES.svg(ES.byId(id), std).includes('<circle'), `${id} ${std} has an output bubble`);
  for (const id of ['and', 'or', 'xor', 'buffer']) for (const std of ['iec', 'ansi']) is(!ES.svg(ES.byId(id), std).includes('<circle'), `${id} ${std} has no bubble`);
  is(ES.byId('resistor').iec.includes('<rect') && !ES.byId('resistor').ansi.includes('<rect'), 'IEC resistor is a rectangle, ANSI a zigzag');
  is(ES.byId('ecap').iec.includes('>+<') && ES.byId('ecap').ansi.includes('>+<'), 'polarised capacitor marked + in both styles');
  // Search.
  const has = (q, id) => ES.search(q).includes(id);
  is(has('resistor', 'resistor') && has('RESISTOR', 'resistor') && has('Resistor', 'resistor'), 'search resistor, case insensitive');
  is(has('npn', 'npn') && has('npn', 'phototransistor') && !has('npn', 'pnp'), 'search npn');
  is(has('ground', 'earth') && has('ground', 'chassis') && has('ground', 'sgnd'), 'search ground');
  is(has('led', 'led') && !has('led', 'diode') && ES.search('led').length <= 3, 'search led matches word starts only');
  is(has('bc547', 'npn') && has('7400', 'nand') && has('mosfet', 'nmos'), 'search part numbers and families');
  is(ES.search('').length === ES.count() && ES.search('   ').length === ES.count(), 'empty query returns every symbol');
  is(ES.search('zzqxw').length === 0 && ES.search('resistor zzqxw').length === 0, 'nonsense returns nothing');
  const logic = ES.search('', 'logic');
  is(logic.length > 0 && logic.every((id) => ES.byId(id).unit === 'logic') && logic.length === ES.SYMBOLS.filter((s) => s.unit === 'logic').length, 'unit filter');
  is(ES.search('resistor', 'logic').length === 0, 'search inside a unit');
  // Hash state.
  const h = ES.parseHash('#' + ES.makeHash({ q: 'zener diode', unit: 'diodes', std: 'ansi', s: 'zener' }));
  is(h.q === 'zener diode' && h.unit === 'diodes' && h.std === 'ansi' && h.s === 'zener', 'hash round trip');
  const d = ES.parseHash('#unit=bogus&std=x&s=nothing');
  is(d.unit === 'all' && d.std === 'both' && d.s === '' && ES.parseHash('#u=logic').unit === 'logic' && ES.makeHash({}) === '', 'hash defaults and bad values');
  console.log(`${bad ? 'FAIL' : 'PASS'}  electronic symbols: ${ES.count()} symbols in ${ES.UNITS.length} units, ${ES.SYMBOLS.filter(ES.differs).length} with separate IEC and ANSI drawings, ${drawings} drawings, ${n} checks`);
  if (bad) { console.error('Electronic symbols tests failed.'); process.exit(1); }
}

// Final year projects for ECE (src/sim/final-year-projects-for-ece.js): 25 projects with every field filled,
// well formed block diagrams whose arrows join real blocks without crossing others, filters, search, hash state,
// CSV escaping and the formulas the page and the project notes quote.
import * as FY from '../src/sim/final-year-projects-for-ece.js';
import { PROJECTS as FYP, LEVELS as FYL, DOMAINS as FYD } from '../src/data/practice/final-year-projects-for-ece.ts';
{
  let bad = 0, n = 0, svgs = 0, arrowsChecked = 0;
  const check = (ok, msg) => { n++; if (!ok) { bad++; console.error('  final year projects: ' + msg); } };
  const filled = (s) => typeof s === 'string' && s.trim().length > 0;
  const DASH_EMOJI = /[–—]|[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  check(FYP.length === 25, `25 projects (found ${FYP.length})`);
  check(new Set(FYP.map((p) => p.id)).size === FYP.length, 'project ids are unique');
  for (const p of FYP) {
    const tag = p.id;
    check(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.id), `${tag}: id is lowercase with hyphens`);
    check(filled(p.title) && filled(p.summary) && p.summary.length >= 60 && p.summary.length <= 170, `${tag}: title and summary filled, summary 60 to 170 characters`);
    check(FYL.some((l) => l.id === p.level) && FYD.some((d) => d.id === p.domain), `${tag}: known level and domain`);
    check(Array.isArray(p.parts) && p.parts.length >= 3 && p.parts.every((x) => filled(x.n) && filled(x.why) && Number.isInteger(x.q) && x.q >= 1), `${tag}: 3 or more parts, each with name, quantity and purpose`);
    check(new Set(p.parts.map((x) => x.n)).size === p.parts.length, `${tag}: no repeated part`);
    check(p.steps.length >= 3 && p.steps.length <= 5 && p.steps.every(filled), `${tag}: 3 to 5 steps`);
    check(p.skills.length >= 3 && p.skills.every(filled) && p.extend.length >= 2 && p.extend.every(filled), `${tag}: skills and extension ideas`);
    check(p.cost ? p.cost.length === 2 && p.cost.every(Number.isFinite) && p.cost[0] > 0 && p.cost[1] > p.cost[0] && !p.costNote : filled(p.costNote), `${tag}: a cost range or a cost note`);
    check(p.note === undefined || filled(p.note), `${tag}: note is filled when present`);
    const text = JSON.stringify(p);
    check(!DASH_EMOJI.test(text), `${tag}: no en or em dash or emoji`);
    check(!/undefined|NaN|\[object Object\]/.test(text), `${tag}: no bad values in the data`);
    // Blocks: unique ids, inside the 4 by 2 grid, no two on the same cell, every block on at least one arrow.
    const ids = p.blocks.map((b) => b.id);
    check(new Set(ids).size === ids.length && p.blocks.length >= 3, `${tag}: 3 or more blocks with unique ids`);
    const cells = new Set();
    for (const b of p.blocks) {
      const h = b.h || 1;
      check(filled(b.t) && filled(b.s) && Object.keys(FY.COLORS).includes(b.k), `${tag}/${b.id}: block text and kind`);
      check(Number.isInteger(b.c) && Number.isInteger(b.r) && b.c >= 0 && b.c <= 3 && b.r >= 0 && b.r + h <= 2, `${tag}/${b.id}: inside the 4 by 2 grid`);
      for (let k = 0; k < h; k++) { const key = `${b.c},${b.r + k}`; check(!cells.has(key), `${tag}/${b.id}: cell ${key} used twice`); cells.add(key); }
      check(FY.textWidth(b.t, FY.TITLE_PX, true) <= FY.GEOM.tall.W - 14 && FY.textWidth(b.s, FY.SUB_PX) <= FY.GEOM.tall.W - 14, `${tag}/${b.id}: "${b.t}" and "${b.s}" fit inside the box`);
      check(p.links.some((l) => l.a === b.id || l.b === b.id), `${tag}/${b.id}: block has an arrow`);
    }
    const pairs = new Set();
    for (const l of p.links) {
      check(ids.includes(l.a) && ids.includes(l.b) && l.a !== l.b, `${tag}: arrow ${l.a} to ${l.b} joins two existing blocks`);
      const key = [l.a, l.b].sort().join('|'); check(!pairs.has(key), `${tag}: two arrows between ${key}`); pairs.add(key);
      check(l.l === undefined || (filled(l.l) && l.l.length <= 6), `${tag}: arrow label "${l.l}" is short`);
    }
    // Geometry and SVG in both orientations.
    for (const mode of ['wide', 'tall']) {
      let G;
      try { G = FY.layout(p, mode); } catch (e) { check(false, `${tag} ${mode}: ${e.message}`); continue; }
      const box = Object.fromEntries(G.boxes.map((b) => [b.id, b]));
      const onEdge = ([x, y], B) => (Math.abs(x - B.x) < 0.01 || Math.abs(x - B.x - B.w) < 0.01) && y >= B.y - 0.01 && y <= B.y + B.h + 0.01
        || (Math.abs(y - B.y) < 0.01 || Math.abs(y - B.y - B.h) < 0.01) && x >= B.x - 0.01 && x <= B.x + B.w + 0.01;
      const segs = [];
      for (const A of G.arrows) {
        arrowsChecked++;
        const P = A.pts, first = P[0], last = P[P.length - 1];
        check(onEdge(first, box[A.a]) && onEdge(last, box[A.b]), `${tag} ${mode}: arrow ${A.a} to ${A.b} starts and ends on its blocks`);
        check(P.flat().every(Number.isFinite), `${tag} ${mode}: arrow ${A.a} to ${A.b} has finite points`);
        for (let i = 0; i < P.length - 1; i++) {
          const [[x1, y1], [x2, y2]] = [P[i], P[i + 1]];
          check(x1 === x2 || y1 === y2, `${tag} ${mode}: arrow ${A.a} to ${A.b} runs only across or down`);
          check(Math.hypot(x2 - x1, y2 - y1) >= 10, `${tag} ${mode}: arrow ${A.a} to ${A.b} segment long enough to see`);
          for (const B of G.boxes) if (B.id !== A.a && B.id !== A.b) {
            const inside = Math.max(x1, x2) > B.x && Math.min(x1, x2) < B.x + B.w && Math.max(y1, y2) > B.y && Math.min(y1, y2) < B.y + B.h;
            check(!inside, `${tag} ${mode}: arrow ${A.a} to ${A.b} crosses block ${B.id}`);
          }
          segs.push({ a: A, x1: Math.min(x1, x2), x2: Math.max(x1, x2), y1: Math.min(y1, y2), y2: Math.max(y1, y2) });
        }
        if (A.label) {
          const w = FY.textWidth(A.label.text, FY.LABEL_PX, true);
          if (A.label.anchor === 'middle') check(w <= Math.abs(P[1][0] - P[0][0]) - 4, `${tag} ${mode}: label "${A.label.text}" fits its gap`);
          else check(G.boxes.every((B) => !(A.label.x + w > B.x && A.label.x < B.x + B.w && A.label.y > B.y && A.label.y - 10 < B.y + B.h)), `${tag} ${mode}: label "${A.label.text}" clear of blocks`);
        }
      }
      for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
        const s = segs[i], t = segs[j]; if (s.a === t.a) continue;
        const overlap = (s.y1 === s.y2 && t.y1 === t.y2 && s.y1 === t.y1 && Math.min(s.x2, t.x2) - Math.max(s.x1, t.x1) > 1)
          || (s.x1 === s.x2 && t.x1 === t.x2 && s.x1 === t.x1 && Math.min(s.y2, t.y2) - Math.max(s.y1, t.y1) > 1);
        check(!overlap, `${tag} ${mode}: arrows ${s.a.a} to ${s.a.b} and ${t.a.a} to ${t.a.b} overlap`);
      }
      const svg = FY.diagramSvg(p, mode); svgs++;
      check(svg.startsWith('<svg') && svg.endsWith('</svg>'), `${tag} ${mode}: svg wrapper`);
      check(!/NaN|undefined|Infinity|null|\[object/.test(svg), `${tag} ${mode}: no bad values in the SVG`);
      // Well formed: tags balance, attributes quoted, text has no raw < > or bare &.
      const stack = []; let okTags = true;
      for (const m of svg.matchAll(/<(\/?)([a-zA-Z]+)((?:\s+[a-zA-Z:-]+="[^"<>]*")*)\s*(\/?)>/g)) {
        if (m[1]) { if (stack.pop() !== m[2]) okTags = false; } else if (!m[4]) stack.push(m[2]);
      }
      const stripped = svg.replace(/<(\/?)([a-zA-Z]+)((?:\s+[a-zA-Z:-]+="[^"<>]*")*)\s*(\/?)>/g, '');
      check(okTags && stack.length === 0 && !/[<>]/.test(stripped) && !/&(?!amp;|lt;|gt;|quot;)/.test(stripped), `${tag} ${mode}: SVG is well formed`);
      check((svg.match(/<rect /g) || []).length === p.blocks.length && (svg.match(/<path /g) || []).length === p.links.length, `${tag} ${mode}: one rect per block and one path per arrow`);
      check(Number(svg.match(/viewBox="0 0 ([\d.]+)/)[1]) <= (mode === 'wide' ? 720 : 340), `${tag} ${mode}: diagram width fits its slot`);
    }
  }
  check(FY.diagramSvg(FYP.find((p) => p.id === 'solar-mppt-charger')).includes('P&amp;O'), 'ampersand escaped in SVG text');
  // Filters and counts.
  const cnt = (s) => FY.filterProjects(FYP, s, FYD).length;
  const want = { beginner: 9, intermediate: 12, advanced: 4 };
  for (const [d, k] of Object.entries(want)) check(cnt({ d }) === k, `${d} count ${cnt({ d })}, expected ${k}`);
  const wantDom = { iot: 3, power: 3, comm: 3, dsp: 3, analog: 3, digital: 3, sensors: 4, robotics: 3 };
  for (const [domain, k] of Object.entries(wantDom)) check(cnt({ domain }) === k, `${domain} count ${cnt({ domain })}, expected ${k}`);
  check(FYD.every((d) => d.id in wantDom) && FYD.length === 8, 'eight domains, all counted');
  check(cnt({}) === 25 && cnt({ d: 'all', domain: 'all', q: '' }) === 25 && cnt({ q: '   ' }) === 25, 'empty filters and blank search show all 25');
  check(cnt({ d: 'beginner', domain: 'iot' }) === 2 && cnt({ d: 'advanced', domain: 'robotics' }) === 1 && cnt({ d: 'advanced', domain: 'analog' }) === 0, 'combined filters');
  check(cnt({ q: 'zzqx nonsense' }) === 0 && cnt({ q: '<zzq>' }) === 0 && cnt({ q: '%%%' }) === 25, 'nonsense search finds nothing; symbols only search is blank');
  check(cnt({ q: 'esp32' }) === 11 && cnt({ q: 'ESP32' }) === 11, `search esp32 finds 11 (found ${cnt({ q: 'esp32' })})`);
  check(cnt({ q: 'mq6' }) === 1 && cnt({ q: 'MQ-6' }) === 1 && cnt({ q: 'lm317' }) === 1 && cnt({ q: 'pid robot' }) === 2, 'search by part number, hyphen free form and two words');
  check(cnt({ q: 'lora', domain: 'comm' }) === 1 && cnt({ q: 'lora', domain: 'power' }) === 0, 'search combines with the domain filter');
  check(cnt({ q: '100 µH' }) === 3, `search with a µ sign finds the three projects with a 100 µH part (found ${cnt({ q: '100 µH' })})`);
  const c0 = FY.counts(FYP, { d: 'beginner', domain: 'all', q: '' }, FYL, FYD);
  check(c0.levels.all === 25 && c0.levels.beginner === 9 && c0.domains.all === 9 && c0.domains.sensors === 3, 'chip counts follow the other filter');
  // Hash state.
  const opts = { levels: FYL, domains: FYD, ids: FYP.map((p) => p.id) };
  const st = { d: 'advanced', domain: 'power', q: 'solar panel', p: 'solar-mppt-charger' };
  check(JSON.stringify(FY.parseHash('#' + FY.buildHash(st), opts)) === JSON.stringify(st), 'hash round trip');
  check(FY.buildHash({ d: 'all', domain: 'all', q: '', p: '' }) === '', 'default state gives an empty hash');
  check(FY.buildHash({ d: 'beginner', domain: 'iot' }) === 'd=beginner&domain=iot', 'hash format matches the Try it links');
  const junk = FY.parseHash('#d=expert&domain=space&p=nope&q=' + 'x'.repeat(200), opts);
  check(junk.d === 'all' && junk.domain === 'all' && junk.p === '' && junk.q.length === 80, 'unknown hash values fall back to defaults');
  check(JSON.stringify(FY.parseHash('', opts)) === JSON.stringify({ d: 'all', domain: 'all', q: '', p: '' }), 'empty hash');
  // CSV export with escaping.
  check(FY.csvCell('a,b') === '"a,b"' && FY.csvCell('say "hi"') === '"say ""hi"""' && FY.csvCell('two\nlines') === '"two\nlines"' && FY.csvCell('plain') === 'plain', 'CSV escapes commas, quotes and new lines');
  check(FY.csvCell('=1+1') === "'=1+1" && FY.csvCell('-5') === "'-5" && FY.csvCell(null) === '' && FY.csvCell(0) === '0', 'CSV guards formula cells and blank values');
  const parseCSV = (s) => { const rows = []; let row = [], cell = '', q = false; for (let i = 0; i < s.length; i++) { const ch = s[i]; if (q) { if (ch === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; } else if (ch === '"') q = true; else if (ch === ',') { row.push(cell); cell = ''; } else if (ch === '\r') {} else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else cell += ch; } return rows; };
  const csv = FY.toCSV(FYP, { levels: FYL, domains: FYD, base: 'https://zentacircuits.com/tools/final-year-projects-for-ece/' });
  const rows = parseCSV(csv);
  check(rows.length === 26 && rows.every((r) => r.length === 7), `CSV has a header and 25 rows of 7 cells (${rows.length})`);
  check(rows.slice(1).every((r, i) => r[0] === FYP[i].title && r[3] === FYP[i].summary && r[6].endsWith('#p=' + FYP[i].id)), 'CSV cells read back exactly, quotes and commas included');
  check(FYP.some((p) => p.summary.includes('"')) && FYP.some((p) => p.summary.includes(',')), 'test data really has quotes and commas');
  const fcsv = parseCSV(FY.toCSV(FY.filterProjects(FYP, { d: 'beginner' }, FYD), { levels: FYL, domains: FYD }));
  check(fcsv.length === 10 && fcsv.slice(1).every((r) => r[1] === 'Beginner'), 'CSV of a filtered list');
  check(parseCSV(FY.toCSV([], {})).length === 1, 'CSV of an empty list is just the header');
  // Numbers quoted on the page and in the project notes.
  const near = (a, b, tol) => Math.abs(a - b) <= tol;
  const B = FY.benchSupply();
  check(near(B.vpk, 23.456, 0.001) && near(B.vr, 4.545, 0.001) && near(B.vmin, 18.910, 0.001) && near(B.vavg, 21.183, 0.001), 'bench supply: peak, ripple, valley, average');
  check(near(B.voutIdeal, 27.292, 0.001) && near(B.voutPot, 27.542, 0.001) && B.voutMin === 1.25 && near(B.pdiss, 16.183, 0.001), 'bench supply: LM317 range and heat');
  check(near(B.vregMaxLight, 20.46, 0.01) && near(B.vregMaxLoad, 15.91, 0.01), 'bench supply: about 20 V at light load, as the summary says');
  check(near(FY.lcFreq(5e-6, 0.33e-6) / 1e3, 124, 0.5), 'ZVS tank 5 µH with 0.33 µF is about 124 kHz');
  check(near(FY.quarterWave(866e6) * 100, 8.7, 0.05), 'quarter wave at 866 MHz is about 8.7 cm');
  check(FY.fftBinHz(10000, 128) === 78.125 && FY.xr2206Freq(10e3, 10e-9) === 10000 && FY.cd4060Out(32768) === 2 && near(FY.usPerCm(), 58.3, 0.05), 'FFT bin, XR2206, CD4060 and HC-SR04 figures');
  check(near(0.35 * 0.35 * 1, 0.1225, 1e-9), '1 Ω sense resistor at 350 mA dissipates well under its 1 W rating');
  console.log(`${bad ? 'FAIL' : 'PASS'}  final year projects: ${FYP.length} projects, ${svgs} block diagrams, ${arrowsChecked} arrows routed, filters, search, hash and CSV, ${n} checks`);
  if (bad) { console.error('Final year projects tests failed.'); process.exit(1); }
}

// Resistor colour code chart (/tools/resistor-color-code-chart/): IEC 60062 colour table, textbook band vectors,
// every E24 value from 1 Ω to 10 MΩ round tripped through 4, 5 and 6 band codes, E series lists, parsing, search,
// hash state, formatting and invalid inputs.
import * as RC from '../src/sim/resistor-color-code-chart.js';
{
  let bad = 0, n = 0;
  const is = (c, msg) => { n++; if (!c) { bad++; console.error(`  FAIL resistor colour code chart: ${msg}`); } };
  const val = (b) => RC.decode(b)?.ohms;
  const eq = (a, b) => a === b || (Number.isFinite(a) && Math.abs(a - b) <= Math.abs(b) * 1e-12);
  // IEC 60062:2016 Table 1.
  const T = { black: [0, 0, null, 250], brown: [1, 1, 1, 100], red: [2, 2, 2, 50], orange: [3, 3, 0.05, 15], yellow: [4, 4, 0.02, 25], green: [5, 5, 0.5, 20],
    blue: [6, 6, 0.25, 10], violet: [7, 7, 0.1, 5], grey: [8, 8, 0.01, 1], white: [9, 9, null, null], gold: [null, -1, 5, null], silver: [null, -2, 10, null], pink: [null, -3, null, null] };
  is(RC.COLORS.length === 13, '13 colours');
  for (const [id, [d, e, t, tc]] of Object.entries(T)) { const c = RC.color(id); is(c && c.digit === d && c.exp === e && c.tol === t && c.tc === tc, `${id} row matches IEC 60062`); }
  is(RC.NONE_TOL === 20 && RC.color('gray').id === 'grey' && RC.color('PURPLE').id === 'violet', 'no band is ±20%, gray and purple aliases');
  // Known vectors.
  const v = (b, ohms, tol, tc = null) => { const d = RC.decode(b); is(d && eq(d.ohms, ohms) && d.tol === tol && d.tc === tc, `${b.join(' ')} = ${ohms} Ω ±${tol}%${tc ? ' ' + tc + ' ppm/K' : ''} (got ${JSON.stringify(d)})`); };
  v(['yellow', 'violet', 'red', 'gold'], 4700, 5);
  v(['brown', 'black', 'black', 'red', 'brown'], 10000, 1);
  v(['brown', 'black', 'black'], 10, 20);
  v(['green', 'blue', 'gold', 'gold'], 5.6, 5);
  v(['yellow', 'violet', 'silver', 'gold'], 0.47, 5);
  v(['red', 'red', 'orange', 'silver'], 22000, 10);
  v(['brown', 'green', 'red', 'gold'], 1500, 5);
  v(['red', 'violet', 'black', 'orange', 'brown'], 270000, 1);
  v(['brown', 'black', 'black', 'red', 'brown', 'red'], 10000, 1, 50);
  v(['yellow', 'violet', 'black', 'brown', 'brown', 'brown'], 4700, 1, 100);
  v(['red', 'yellow', 'white', 'brown', 'brown', 'red'], 2490, 1, 50);
  v(['orange', 'orange', 'black', 'black', 'violet', 'black'], 330, 0.1, 250);
  v(['yellow', 'violet', 'pink', 'gold'], 0.047, 5);
  is(val(['black']) === 0 && RC.decode(['black']).zero, 'single black band is 0 Ω');
  is(RC.explain(['yellow', 'violet', 'red', 'gold'])?.math === '47 × 100 = 4.7 kΩ' && RC.explain(['yellow', 'violet', 'red', 'gold']).range === '4.465 kΩ to 4.935 kΩ', 'explain 4.7 kΩ');
  is(RC.explain(['green', 'blue', 'gold', 'gold'])?.math === '56 × 0.1 = 5.6 Ω' && RC.explain(['brown', 'black', 'black', 'red', 'brown']).range === '9.9 kΩ to 10.1 kΩ', 'explain gold multiplier and 10 kΩ range');
  is(RC.fmtOhm(RC.drift(4700, 50, 25)) === '5.875 Ω', '4.7 kΩ at 50 ppm/K drifts 5.875 Ω over 25 K');
  // Encoding known values.
  const b = (ohms, nb, tol, tc) => RC.encode(ohms, nb, tol, tc)?.bands.join(' ');
  is(b(4700, 4) === 'yellow violet red gold' && b(4700, 5) === 'yellow violet black brown brown' && b(4700, 6, 1, 50) === 'yellow violet black brown brown red', '4.7 kΩ in 4, 5, 6 bands');
  is(b(5.6, 4) === 'green blue gold gold' && b(0.47, 4) === 'yellow violet silver gold' && b(1, 4) === 'brown black gold gold' && b(1e6, 4) === 'brown black green gold', '5.6 Ω, 0.47 Ω, 1 Ω, 1 MΩ');
  is(b(10000, 5) === 'brown black black red brown' && b(100, 4, 10) === 'brown black brown silver' && b(0, 4) === 'black', '10 kΩ 5 band, 100 Ω silver, 0 Ω');
  // E series against the published IEC 60063 lists.
  is(RC.SERIES.E6.list.join() === '1,1.5,2.2,3.3,4.7,6.8', 'E6 list');
  is(RC.SERIES.E12.list.join() === '1,1.2,1.5,1.8,2.2,2.7,3.3,3.9,4.7,5.6,6.8,8.2', 'E12 list');
  is(RC.SERIES.E24.list.join() === '1,1.1,1.2,1.3,1.5,1.6,1.8,2,2.2,2.4,2.7,3,3.3,3.6,3.9,4.3,4.7,5.1,5.6,6.2,6.8,7.5,8.2,9.1', 'E24 list with the historical values');
  is(RC.SERIES.E96.list.length === 96 && RC.SERIES.E96.list.every((x, i) => x === Number((10 ** (i / 96)).toFixed(2))), 'E96 list equals 10^(i/96) rounded to 3 figures');
  is(RC.SERIES.E6.tol === 20 && RC.SERIES.E12.tol === 10 && RC.SERIES.E24.tol === 5 && RC.SERIES.E96.tol === 1, 'series tolerances');
  // Round trips: every E24 value from 1 Ω to 10 MΩ, and every E96 value from 1 Ω to 10 MΩ in 5 and 6 bands.
  const e24 = RC.seriesValues('E24', 1, 1e7), e96 = RC.seriesValues('E96', 1, 1e7);
  is(e24.length === 24 * 7 + 1 && e24[0] === 1 && e24[e24.length - 1] === 1e7, `E24 1 Ω to 10 MΩ has 169 values (got ${e24.length})`);
  let trips = 0;
  for (const x of e24) for (const [nb, tol] of [[4, 5], [4, 10], [5, 1], [6, 0.1]]) {
    const e = RC.encode(x, nb, tol, 50); trips++;
    const d = e && RC.decode(e.bands);
    is(d && d.ohms === x && d.tol === tol && (nb !== 6 || d.tc === 50) && e.bands.length === nb, `E24 ${x} Ω round trip ${nb} band`);
    is(d && !/e|NaN|undefined/.test(RC.fmtOhm(d.ohms)) && !/\d{4} /.test(RC.fmtOhm(d.ohms)), `E24 ${x} Ω formats cleanly as ${d && RC.fmtOhm(d.ohms)}`);
  }
  for (const x of e96) for (const nb of [5, 6]) { const e = RC.encode(x, nb, 1, 25); trips++; is(e && RC.decode(e.bands).ohms === x, `E96 ${x} Ω round trip ${nb} band`); }
  for (const x of e96) is((RC.encode(x, 4) === null) === (Number(x.toPrecision(2)) !== x), `E96 ${x} Ω: a 4 band code exists only when 2 digits are enough`);
  // Formatting.
  const f = { 4700: '4.7 kΩ', 100: '100 Ω', 1e6: '1 MΩ', 1000: '1 kΩ', 5.6: '5.6 Ω', 0.47: '0.47 Ω', 0: '0 Ω', 2490: '2.49 kΩ', 820000: '820 kΩ', 1e7: '10 MΩ', 4465: '4.465 kΩ' };
  for (const [k, s] of Object.entries(f)) is(RC.fmtOhm(Number(k)) === s, `fmtOhm ${k} = ${s} (got ${RC.fmtOhm(Number(k))})`);
  is(RC.multText(-2) === '×0.01' && RC.multText(-1) === '×0.1' && RC.multText(3) === '×1k' && RC.multText(9) === '×1G' && RC.multText(5) === '×100k', 'multiplier text');
  // Invalid inputs return null, never NaN.
  for (const bad4 of [[], ['red'], ['red', 'red'], ['gold', 'violet', 'red', 'gold'], ['black', 'violet', 'red', 'gold'], ['yellow', 'violet', 'red', 'white'], ['yellow', 'violet', 'red', 'black'],
    ['yellow', 'violet', 'red', 'gold', 'gold', 'gold', 'gold'], ['yellow', 'violet', 'black', 'brown', 'brown', 'gold'], ['blurple', 'red', 'red', 'gold'], 'red', null, ['yellow', 'violet', 'none', 'gold']])
    is(RC.decode(bad4) === null && RC.explain(bad4) === null, `decode rejects ${JSON.stringify(bad4)}`);
  for (const args of [[-1, 4], [NaN, 4], [Infinity, 4], ['4700', 4], [4700, 3], [4700, 7], [4710, 4], [4701, 5], [4700, 4, 3], [4700, 6, 1, 7], [1e12, 4], [0.0001, 4]])
    is(RC.encode(...args) === null, `encode rejects ${JSON.stringify(args)}`);
  is(RC.fmtOhm(NaN) === '' && RC.fmtOhm(-1) === '', 'fmtOhm of bad input is empty');
  // Parsing, chart, search and hash.
  const pv = { '4.7k': 4700, '4k7': 4700, '4.7 kΩ': 4700, '4.7 kohm': 4700, '470': 470, '2R2': 2.2, '0R47': 0.47, '1M': 1e6, '1meg': 1e6, '1M5': 1.5e6, '10 Ω': 10 };
  for (const [s, x] of Object.entries(pv)) is(RC.parseValue(s) === x, `parse ${s}`);
  for (const s of ['', 'abc', '4.7x', '-5', '1.2.3', null]) is(RC.parseValue(s) === null, `parse rejects ${s}`);
  const cards = RC.chartValues();
  is(cards.length === 73 && cards[0].label === '1 Ω' && cards[72].label === '1 MΩ', 'chart has E12 from 1 Ω to 1 MΩ');
  is(cards.every((c) => RC.decode(c.b4).ohms === c.ohms && RC.decode(c.b5).ohms === c.ohms && c.b4.length === 4 && c.b5.length === 5 && c.b4[3] === 'gold' && c.b5[4] === 'brown'), 'every chart card decodes back to its value');
  is(new Set(cards.map((c) => c.label)).size === 73 && cards.every((c) => !/NaN|undefined|e[+-]/.test(c.label)), 'chart labels unique and clean');
  is(RC.search('4k7').join() === '4700' && RC.search('4.7 kΩ').join() === '4700' && RC.search('').length === 73, 'search by value');
  is(RC.search('yellow violet').length === 6 && RC.search('yellow violet red').join() === '4700', 'search by colours in order');
  is(RC.search('zzz').length === 0 && RC.search('4700000').length === 0, 'search misses');
  const h = RC.parseHash('#' + RC.makeHash({ q: '4k7', show: '5', v: '4700' }));
  is(h.q === '4k7' && h.show === '5' && h.v === '4700', 'hash round trip');
  is(RC.parseHash('#show=x&v=abc').show === 'both' && RC.parseHash('#v=4701').v === '' && RC.parseHash('#v=5.6').v === '5.6' && RC.makeHash({ show: 'both' }) === '', 'hash defaults and bad values');
  // Drawings: balanced, finite numbers, right band order and count.
  for (const c of cards) for (const bs of [c.b4, c.b5]) {
    const s = RC.svg(bs);
    is(s.startsWith('<svg ') && s.endsWith('</svg>') && !/NaN|undefined|null/.test(s), `svg for ${c.label}`);
    const fills = [...s.matchAll(/<rect x="[^"]+" y="[^"]+" width="[^"]+" height="[^"]+" fill="(#[0-9a-f]{6})"/g)].map((m) => m[1]);
    is(fills.join() === bs.map((id) => RC.color(id).hex).join(), `svg bands in order for ${c.label}`);
  }
  is((RC.svg(['red', 'yellow', 'white', 'brown', 'brown', 'red'], { numbered: true, title: 'x' }).match(/<circle/g) || []).length === 6, 'numbered 6 band drawing');
  is(RC.bandMeanings(['yellow', 'violet', 'red', 'gold']).map((m) => m.val).join() === '4,7,×100,±5%', 'band meanings 4 band');
  is(RC.bandMeanings(['red', 'yellow', 'white', 'brown', 'brown', 'red']).map((m) => m.role + ' ' + m.val).join() === '1st digit 2,2nd digit 4,3rd digit 9,Multiplier ×10,Tolerance ±1%,Tempco 50 ppm/K', 'band meanings 6 band');
  is(RC.inSeries(4700, 'E12') && !RC.inSeries(4300, 'E12') && RC.inSeries(4300, 'E24') && RC.inSeries(2490, 'E96') && !RC.inSeries(0, 'E6'), 'inSeries');
  console.log(`${bad ? 'FAIL' : 'PASS'}  resistor colour code chart: 13 IEC 60062 colours, ${e24.length} E24 and ${e96.length} E96 values, ${trips} round trips, ${cards.length} chart values, ${n} checks`);
  if (bad) { console.error('Resistor colour code chart tests failed.'); process.exit(1); }
}

// Basic electronics interview questions (src/sim/qalist.js and src/sim/basic-electronics-interview-questions.js):
// unique ids, every question in a unit, answers of real length, no dashes or duplicates, every quoted number
// recomputed independently, well formed circuit sketches, search, unit filter, hash round trips and bad hashes.
import * as QL from '../src/sim/qalist.js';
import * as BE from '../src/sim/basic-electronics-interview-questions.js';
import { QUESTIONS as BEQ, UNITS as BEU, V as BEV } from '../src/data/practice/basic-electronics-interview-questions.ts';
{
  let bad = 0, n = 0;
  const check = (ok, msg) => { n++; if (!ok) { bad++; console.error('  basic electronics interview questions: ' + msg); } };
  const DASH_EMOJI = /[–—]|[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  const text = (q) => QL.answerText(q);
  check(BEQ.length >= 45 && BEQ.length <= 55, `45 to 55 questions (found ${BEQ.length})`);
  check(new Set(BEQ.map((q) => q.id)).size === BEQ.length, 'question ids are unique');
  check(new Set(BEU.map((u) => u.id)).size === BEU.length && BEU.length === 6, 'six units with unique ids');
  for (const u of BEU) check(BEQ.filter((q) => q.u === u.id).length >= 6, `unit ${u.id} has 6 or more questions`);
  check(new Set(BEQ.map((q) => QL.norm(q.q))).size === BEQ.length, 'no duplicate questions');
  for (const q of BEQ) {
    const t = q.id;
    check(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(q.id), `${t}: id is lowercase with hyphens`);
    check(BEU.some((u) => u.id === q.u), `${t}: has a known unit`);
    check(typeof q.q === 'string' && q.q.length >= 10 && /[?.]$/.test(q.q), `${t}: question is a full sentence`);
    check(Array.isArray(q.a) && q.a.length >= 2 && q.a.every((b) => (typeof b === 'string' ? b.trim().length >= 10 : typeof b.m === 'string' && b.m.trim().length >= 3)), `${t}: answer blocks are filled`);
    const words = text(q).split(/\s+/).filter(Boolean).length;
    check(words >= 35 && words <= 170, `${t}: answer of real length (${words} words)`);
    check(!DASH_EMOJI.test(JSON.stringify(q)), `${t}: no en or em dash or emoji`);
    check(!/undefined|NaN|Infinity|\[object Object\]/.test(JSON.stringify(q)), `${t}: no bad values`);
    check(!/(^|[\s(=])-\d/.test(text(q)), `${t}: negative numbers use the minus sign`);
    check(q.fig === undefined || q.fig in BE.FIGS, `${t}: figure exists`);
    check(q.tags === undefined || q.tags.every((x) => typeof x === 'string' && x.trim()), `${t}: tags filled`);
  }
  check(BEQ.filter((q) => q.fig).length >= 5, 'five or more answers carry a circuit sketch');
  // Every number quoted, recomputed with independent formulas.
  const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
  const has = (id, s) => { const q = BEQ.find((x) => x.id === id); check(q && text(q).includes(s), `${id}: answer quotes "${s}"`); };
  check(near(BEV.ohmI, 0.012) && near(BEV.ser, 3200) && near(BEV.par, 2200 / 3.2) && near(BEV.p12, 0.144), 'Ohm, series, parallel, power');
  has('ohms-law', '12 mA'); has('series-parallel', '3.2 kΩ'); has('series-parallel', '687.5 Ω'); has('resistor-power', '0.144 W');
  check(near(BEV.div, 12 * 4700 / 14700) && near(BEV.rLoaded, 47000 / 14.7) && near(BEV.divLoaded, 12 * (47000 / 14.7) / (10000 + 47000 / 14.7)), 'divider, loaded and unloaded');
  has('voltage-divider', '3.837 V'); has('voltage-divider', '3197 Ω'); has('voltage-divider', '2.907 V');
  check(near(BEV.xc50, 1 / (100 * Math.PI * 1e-6)) && near(BEV.xc1k, 1 / (2000 * Math.PI * 1e-6)), 'capacitive reactance');
  has('capacitor-dc-ac', '3183 Ω'); has('capacitor-dc-ac', '159.2 Ω');
  check(near(BEV.tau, 1) && near(BEV.ch1, 0.6321205588) && near(BEV.ch5, 0.9932620530), 'time constant and charge fractions');
  has('rc-time-constant', '= 1 s'); has('rc-time-constant', '63.2 %'); has('rc-time-constant', '99.3 %'); has('rc-time-constant', '36.8 %');
  check(near(Math.exp(-1), 0.3679, 1e-3), 'discharge to 36.8 % after one tau');
  check(near(BEV.xl1k, 20 * Math.PI) && near(BEV.f0, 1 / (2 * Math.PI * Math.sqrt(1e-9))), 'inductive reactance and resonance');
  has('inductor-behaviour', '62.83 Ω'); has('resonance', '5.033 kHz');
  check(near(BEV.vpk230, 230 * Math.sqrt(2)), 'mains peak'); has('rms-value', '325.3 V'); has('rms-value', '650.5 V');
  check(near(BEV.cSer, 5e-6) && near(BEV.cPar, 20e-6), 'capacitors in series and parallel'); has('capacitors-combine', '20 µF'); has('capacitors-combine', '5 µF');
  check(near(BEV.ripple, 0.5 / 0.22) && near(BEV.effH, 0.405284735) && near(BEV.effF, 0.810569469), 'ripple and rectifier efficiency');
  has('ripple-filter', '2.273 V'); has('half-vs-full-wave', '40.5 %'); has('half-vs-full-wave', '81.1 %'); has('half-vs-full-wave', '0.318 Vm'); has('half-vs-full-wave', '0.637 Vm');
  check(near(BEV.zR, 276) && near(BEV.zI270, 6.9 / 270) && near(BEV.zP0, 6.9 / 270 * 5.1) && BEV.zI270 - 0.02 >= 0.005, 'Zener resistor; 270 Ω keeps at least 5 mA in the Zener at full load');
  has('zener-regulator', '276 Ω'); has('zener-regulator', '25.56 mA'); has('zener-regulator', '130 mW');
  check(near(BEV.ledR, 300) && near(BEV.ledI330, 3 / 330) && near(BEV.ledP, 9 / 330) && BEV.ledP < 0.25 / 2, 'LED resistor, current and power');
  has('led-resistor', '300 Ω'); has('led-resistor', '9.09 mA'); has('led-resistor', '27.3 mW');
  check(near(BEV.vfShift, 0.1), 'diode drop shift over 50 °C'); has('diode-drop', '0.1 V'); has('bridge-vs-centre-tap', '1.4 V');
  check(near(BEV.beta, 100) && near(BEV.alpha, 100 / 101), 'beta and alpha'); has('beta-alpha', '0.9901');
  check(near(BEV.bias.vb, 12 * 10 / 57) && near(BEV.bias.ie, (12 * 10 / 57 - 0.7) / 1000) && near(BEV.biasIdiv, 12 / 57000), 'divider bias');
  has('voltage-divider-bias', '2.105 V'); has('voltage-divider-bias', '1.405 mA'); has('voltage-divider-bias', '0.2105 mA'); has('voltage-divider-bias', 'about 15 times');
  check(near(BEV.rb, 860) && near(BEV.ib820, 4.3 / 820) && BEV.ib820 > 5e-3, 'base resistor; 820 Ω gives at least 5 mA');
  has('transistor-switch', '860 Ω'); has('transistor-switch', '5.24 mA');
  check(near(BEV.pMos, 0.2) && near(BEV.pBjt, 0.6), 'MOSFET and BJT conduction loss'); has('mosfet-vs-bjt', '0.2 W'); has('mosfet-vs-bjt', '0.6 W');
  check(BEV.inv === -10 && near(BEV.invOut, -2) && near(BEV.nonInv, 5.7), 'op amp gains'); has('inverting-gain', '−10'); has('inverting-gain', '−2 V'); has('non-inverting-gain', '5.7');
  check(near(BEV.srF, 0.5e6 / (20 * Math.PI)) && near(BEV.gbw, 1e5) && near(BEV.cmrr, 100), 'slew rate, GBW, CMRR');
  has('slew-rate', '7.96 kHz'); has('gain-bandwidth', '100 kHz'); has('cmrr', '100 dB');
  check(BEV.bin45 === '101101' && BEV.oct45 === '55' && BEV.hex45 === '2D' && parseInt('101101', 2) === 45 && 2 * 16 + 13 === 45, 'decimal 45 conversions');
  check(BEV.tc5 === '11111011' && ((~5 + 1) & 0xff) === 0b11111011 && BE.twosComplement(-128) === '10000000' && BE.twosComplement(127) === '01111111' && BE.twosComplement(0) === '00000000', "two's complement");
  has('number-systems', '101101'); has('twos-complement', '11111011');
  check(near(BEV.scopeT, 2e-3) && near(BEV.scopeF, 500) && near(BEV.shunt, 0.047), 'scope reading and shunt current');
  has('oscilloscope-basics', '500 Hz'); has('measure-current-shunt', '47 mA');
  check(BE.num(-10) === '−10' && BE.num(687.5) === '687.5' && BE.num(3183.0988) === '3183' && BE.num(0.0001234, 3) === '0.000123', 'number formatter');
  let threw = false; try { BE.num(NaN); } catch { threw = true; } check(threw, 'number formatter refuses NaN');
  // Circuit sketches: well formed SVG, white background, house colours, nothing bad inside.
  let figs = 0;
  for (const [k, f] of Object.entries(BE.FIGS)) {
    const svg = f(); figs++;
    check(svg.startsWith('<svg') && svg.endsWith('</svg>') && /<title>[^<]{20,}<\/title>/.test(svg), `${k}: svg wrapper and title`);
    check(svg.includes('<rect width=') && svg.includes('fill="#fff"') && svg.includes('stroke="#0F172A"') && svg.includes('fill="#BE123C"'), `${k}: white background, ink strokes, red labels`);
    check(!/NaN|undefined|Infinity|null|\[object/.test(svg) && !DASH_EMOJI.test(svg), `${k}: no bad values in the SVG`);
    const stack = []; let okTags = true;
    for (const m of svg.matchAll(/<(\/?)([a-zA-Z]+)((?:\s+[a-zA-Z0-9:-]+="[^"<>]*")*)\s*(\/?)>/g)) {
      if (m[1]) { if (stack.pop() !== m[2]) okTags = false; } else if (!m[4]) stack.push(m[2]);
    }
    const stripped = svg.replace(/<(\/?)([a-zA-Z]+)((?:\s+[a-zA-Z0-9:-]+="[^"<>]*")*)\s*(\/?)>/g, '');
    check(okTags && stack.length === 0 && !/[<>]/.test(stripped) && !/&(?!amp;|lt;|gt;|quot;)/.test(stripped), `${k}: SVG is well formed`);
    const [w, h] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/).slice(1).map(Number);
    const xs = [...svg.matchAll(/\s(?:x|x1|x2|cx)="([\d.-]+)"/g)].map((m) => +m[1]);
    const ys = [...svg.matchAll(/\s(?:y|y1|y2|cy)="([\d.-]+)"/g)].map((m) => +m[1]);
    check(xs.length > 5 && xs.every((x) => x >= 0 && x <= w) && ys.every((y) => y >= 0 && y <= h), `${k}: every point inside the viewBox`);
    check(w <= 360, `${k}: sketch narrow enough for a phone`);
  }
  check(BE.figSvg('nope') === '', 'unknown figure gives an empty string');
  // Search and unit filter.
  const cnt = (s) => QL.filterQA(BEQ, s, BEU).length;
  check(cnt({}) === BEQ.length && cnt({ u: 'all', q: '' }) === BEQ.length && cnt({ q: '   ' }) === BEQ.length && cnt({ q: '%%%' }) === BEQ.length, 'empty filters, blank and symbol only search show everything');
  for (const u of BEU) check(cnt({ u: u.id }) === BEQ.filter((q) => q.u === u.id).length, `unit filter ${u.id}`);
  check(BEU.reduce((s, u) => s + cnt({ u: u.id }), 0) === BEQ.length, 'units cover every question once');
  check(cnt({ q: 'zzqx nonsense' }) === 0 && cnt({ q: '<zzq>' }) === 0, 'nonsense search finds nothing');
  const ids = (s) => QL.filterQA(BEQ, s, BEU).map((q) => q.id);
  check(ids({ q: 'zener' }).includes('zener-regulator') && ids({ q: 'ZENER' }).length === ids({ q: 'zener' }).length, 'search is case blind');
  check(ids({ q: 'slew' }).includes('slew-rate') && ids({ q: 'slew rate' }).includes('slew-rate'), 'search by one and two words');
  check(ids({ q: 'bias' }).includes('voltage-divider-bias'), 'search matches the start of a word');
  check(!ids({ q: 'ias' }).includes('voltage-divider-bias'), 'search does not match inside a word');
  check(ids({ q: '100 uF' }).includes('rc-time-constant') && ids({ q: '100 µF' }).includes('rc-time-constant'), 'u and µ search alike');
  check(ids({ q: 'kirchhoff' }).includes('kcl-kvl'), 'search reads tags');
  check(cnt({ q: 'zener', u: 'diodes' }) >= 1 && cnt({ q: 'zener', u: 'digital' }) === 0, 'search combines with the unit filter');
  check(cnt({ q: 'capacitor' }) >= 5, `search capacitor finds several answers (${cnt({ q: 'capacitor' })})`);
  const c0 = QL.counts(BEQ, { q: 'zener' }, BEU);
  check(c0.all === cnt({ q: 'zener' }) && BEU.reduce((s, u) => s + c0[u.id], 0) === c0.all, 'chip counts follow the search');
  // Hash state.
  const opts = { units: BEU, ids: BEQ.map((q) => q.id) };
  for (const st of [{ u: 'opamps', q: 'slew rate', id: 'slew-rate' }, { u: 'all', q: '', id: '' }, { u: 'bench', q: 'a&b=c #x', id: '' }, { u: 'all', q: 'µF Ω', id: 'rc-time-constant' }]) {
    check(JSON.stringify(QL.parseHash('#' + QL.buildHash(st), opts)) === JSON.stringify(st), `hash round trip ${JSON.stringify(st)}`);
  }
  for (const q of BEQ) check(QL.parseHash(QL.buildHash({ id: q.id }), opts).id === q.id, `hash round trip for ${q.id}`);
  check(QL.buildHash({}) === '' && QL.buildHash({ u: 'all', q: '  ', id: '' }) === '', 'default state gives an empty hash');
  check(QL.buildHash({ u: 'bench' }) === 'u=bench' && QL.buildHash({ id: 'zener-regulator' }) === 'id=zener-regulator' && QL.buildHash({ q: 'capacitor' }) === 'q=capacitor', 'hash format matches the Try it links');
  const junk = QL.parseHash('#u=space&id=nope&q=' + 'x'.repeat(200), opts);
  check(junk.u === 'all' && junk.id === '' && junk.q.length === QL.MAXQ, 'unknown hash values fall back to defaults');
  for (const h of ['', '#', '#%', '#%E0%A4%A', '#u=', '#id=', '#u=__proto__&id=constructor', '#q=%00%01x', '#&&&', null, undefined, 42]) {
    let r; try { r = QL.parseHash(h, opts); } catch (e) { r = null; }
    check(r && r.u === 'all' && r.id === '' && typeof r.q === 'string' && !/[\u0000-\u001f]/.test(r.q), `bad hash ${String(h)} is handled`);
  }
  const res = QL.resolve(BEQ, { u: 'digital', q: 'zener', id: 'slew-rate' }, BEU);
  check(res.u === 'all' && res.q === '' && res.id === 'slew-rate', 'a shared question link clears filters that would hide it');
  const keep = QL.resolve(BEQ, { u: 'opamps', q: 'slew', id: 'slew-rate' }, BEU);
  check(keep.u === 'opamps' && keep.q === 'slew', 'filters that show the question are kept');
  // Page, guide and tool registry.
  const page = efRead('src/tool-pages/basic-electronics-interview-questions.astro', 'utf8');
  const tries = [...page.matchAll(/data-try href="#([^"]+)"/g)];
  check(tries.length >= 3, 'three or more Try it links');
  for (const m of tries) {
    const st = QL.parseHash(m[1], opts), raw = new URLSearchParams(m[1]);
    check((!raw.get('u') || st.u === raw.get('u')) && (!raw.get('id') || st.id === raw.get('id')) && cnt(st) > 0, `Try it link #${m[1]} opens something`);
  }
  check(!DASH_EMOJI.test(page), 'page has no en or em dash or emoji');
  const tools = efRead('src/data/tools.ts', 'utf8').split('\n');
  const row = tools.findIndex((l) => l.includes("slug: 'basic-electronics-interview-questions', name: 'Basic"));
  check(row >= 0 && tools[row + 1].includes(`'${BEQ.length} questions`), 'tool blurb states the real question count');
  console.log(`${bad ? 'FAIL' : 'PASS'}  basic electronics interview questions: ${BEQ.length} questions in ${BEU.length} units, ${figs} circuit sketches, numbers recomputed, search, filter and hash, ${n} checks`);
  if (bad) { console.error('Basic electronics interview questions tests failed.'); process.exit(1); }
}

// Logic gate IC numbers (/tools/logic-gate-ic-numbers/): every pin map checked against the datasheet pin functions
// tables (typed in here independently of the engine), the gate type of every part, power on 14 and ground on 7, all 14
// pins used once, the pin diagrams (wires start on the right pin, end on the right gate, never cross or touch), truth
// tables, expressions, search, filters and hash.
import * as LG from '../src/sim/logic-gate-ic-numbers.js';
{
  let bad = 0, n = 0;
  const is = (c, msg) => { n++; if (!c) { bad++; console.error(`  FAIL logic gate IC numbers: ${msg}`); } };
  // Pin 1 to 14 names from the datasheets: TI SN74LS00, SN74HC02, SN74HC04, SN7407/SN7417, SN74HC08, SN74HC10, SN74HC11,
  // SN74HC14, SN74HC20, SN74HC27, SN74HC32, SN74HC86, SN74HC266, CD4069UB, CD4070B/CD4077B, CD4093B; Nexperia HEF4001B,
  // HEF4011B, HEF4071B, HEF4081B, HEF4073B; onsemi MC14023B and MC14025B (same layout as the 4073).
  const HEX74 = '1A 1Y 2A 2Y 3A 3Y GND 4Y 4A 5Y 5A 6Y 6A VCC', Q74 = '1A 1B 1Y 2A 2B 2Y GND 3Y 3A 3B 4Y 4A 4B VCC';
  const T74 = '1A 1B 2A 2B 2C 2Y GND 3Y 3A 3B 3C 1Y 1C VCC', Q40 = '1A 1B 1Y 2Y 2A 2B VSS 3A 3B 3Y 4Y 4A 4B VDD';
  const T40 = '2A 2B 1A 1B 1C 1Y VSS 2C 2Y 3Y 3A 3B 3C VDD';
  const DS = {
    7400: ['nand', '1A 1B 1Y 2A 2B 2Y GND 3Y 3B 3A 4Y 4B 4A VCC'], 7402: ['nor', '1Y 1A 1B 2Y 2A 2B GND 3A 3B 3Y 4A 4B 4Y VCC'],
    7404: ['not', HEX74], 7407: ['buf', HEX74], 7408: ['and', Q74], 7410: ['nand', T74], 7411: ['and', T74], 7414: ['not', HEX74], 7417: ['buf', HEX74],
    7420: ['nand', '1A 1B NC 1C 1D 1Y GND 2Y 2A 2B NC 2C 2D VCC'], 7427: ['nor', T74], 7432: ['or', Q74], 7486: ['xor', Q74],
    74266: ['xnor', '1A 1B 1Y 2Y 2A 2B GND 3A 3B 3Y 4Y 4A 4B VCC'],
    4001: ['nor', Q40], 4011: ['nand', Q40], 4023: ['nand', T40], 4025: ['nor', T40], 4069: ['not', '1A 1Y 2A 2Y 3A 3Y VSS 4Y 4A 5Y 5A 6Y 6A VDD'],
    4070: ['xor', Q40], 4071: ['or', Q40], 4073: ['and', T40], 4077: ['xnor', Q40], 4081: ['and', Q40], 4093: ['nand', Q40],
  };
  is(LG.ICS.length === Object.keys(DS).length && LG.ICS.every((c) => DS[c.id]), `every IC has a datasheet table (${LG.ICS.length} ICs)`);
  for (const ic of LG.ICS) {
    const [gate, table] = DS[ic.id], want = table.split(' '), got = LG.pinNames(ic).slice(1);
    is(ic.gate === gate, `${ic.id} is a ${gate} part`);
    is(got.join(' ') === table, `${ic.id} pin map matches the datasheet (got ${got.join(' ')})`);
    is(ic.vcc === 14 && ic.gnd === 7 && want[13] === (ic.fam === '74' ? 'VCC' : 'VDD') && want[6] === (ic.fam === '74' ? 'GND' : 'VSS'), `${ic.id} power 14, ground 7`);
    const used = [...ic.units.flatMap((u) => [...u.in, u.out]), ic.vcc, ic.gnd, ...ic.nc];
    is(used.length === 14 && new Set(used).size === 14 && used.every((p) => Number.isInteger(p) && p >= 1 && p <= 14), `${ic.id} uses every pin 1 to 14 exactly once`);
    // Each output is driven by the inputs with the same gate number in the datasheet table.
    ic.units.forEach((u, k) => {
      const tag = String(k + 1);
      is(want[u.out - 1] === tag + 'Y' && u.in.every((p, j) => want[p - 1] === tag + 'ABCD'[j]) && want.filter((x) => x.startsWith(tag) && x !== tag + 'Y').length === u.in.length,
        `${ic.id} gate ${tag}: output pin ${u.out} driven by pins ${u.in.join(', ')}`);
    });
    is(ic.units.every((u) => u.in.length === ic.n), `${ic.id} has ${ic.n} inputs per gate`);
    const row = LG.rowOfIc(ic.id);
    is(row && row.gate === ic.gate && row.n === ic.n && !!row.schmitt === !!ic.schmitt && (ic.fam === '74' ? row.ttl : row.cmos).includes(ic.id), `${ic.id} sits in the right table row and column`);
    is(ic.src && /^https:\/\/(www\.ti\.com|assets\.nexperia\.com|www\.onsemi\.com)\//.test(ic.src.url), `${ic.id} cites a manufacturer datasheet`);
  }
  // Facts students look for.
  const outs = (id) => LG.icById(id).units.map((u) => u.out).sort((a, b) => a - b).join();
  is(outs('7402') === '1,4,10,13' && outs('7400') === '3,6,8,11' && outs('4011') === '3,4,10,11' && outs('4001') === '3,4,10,11' && outs('74266') === '3,4,10,11', 'output pins of 7400, 7402, 4011, 4001, 74266');
  is(LG.icById('7420').nc.join() === '3,11' && LG.icById('7407').oc === 'collector' && LG.icById('74266').oc === 'drain' && !LG.icById('4077').oc, 'NC pins and open collector or drain parts');
  is(LG.twin('7400') === '4011' && LG.twin('4011') === '7400' && LG.twin('7414') === '' && LG.twin('4093') === '' && LG.twin('74266') === '4077', 'twins across families');
  is(LG.ROWS.length === 14 && new Set(LG.ROWS.map((r) => r.id)).size === 14 && LG.ROWS.every((r) => r.ttl.length + r.cmos.length > 0), '14 table rows, each with a part');
  is(LG.ROWS.every((r) => [...r.ttl, ...r.cmos].every((id) => LG.icById(id).units.length === LG.perPackage(r))), 'gates per package agree across a row');
  // Truth tables.
  const tt = (g, k) => LG.truthTable(g, k).rows.map((r) => r[r.length - 1]).join('');
  is(tt('not', 1) === '10' && tt('buf', 1) === '01' && tt('and', 2) === '0001' && tt('or', 2) === '0111' && tt('nand', 2) === '1110' && tt('nor', 2) === '1000' && tt('xor', 2) === '0110' && tt('xnor', 2) === '1001', '2 input truth tables');
  is(tt('nand', 3) === '11111110' && tt('and', 3) === '00000001' && tt('nor', 3) === '10000000' && tt('nand', 4) === '1'.repeat(15) + '0', '3 and 4 input truth tables');
  is(LG.truthTable('and', 2).heads.join() === 'A,B,Y' && LG.truthTable('zzz', 2) === null && LG.truthTable('and', 0) === null && LG.truthTable('and', 5) === null, 'truth table heads and bad input');
  // Expressions: inverted forms use a separate bar over each letter.
  is(LG.tex('nor', 2) === 'Y = \\overline{A + B} = \\overline{A} \\cdot \\overline{B}' && LG.tex('nand', 2) === 'Y = \\overline{A \\cdot B} = \\overline{A} + \\overline{B}', 'De Morgan forms of NOR and NAND');
  is(LG.tex('nand', 3).includes('\\overline{A \\cdot B \\cdot C}') && LG.tex('xnor').includes('\\overline{A} \\cdot \\overline{B}'), '3 input NAND and XNOR expressions');
  for (const r of LG.ROWS) is(LG.tex(r.gate, r.n).startsWith('Y = ') && !/undefined|NaN|null/.test(LG.tex(r.gate, r.n) + LG.plain(r.gate, r.n)), `${r.id} expression is clean`);
  // Search, filters and hash.
  const S = (q, f, g) => LG.search(q, f, g);
  is(S('74LS00').ic === '7400' && S('SN74HC02N').ic === '7402' && S('cd4011be').ic === '4011' && S('HEF4001B').ic === '4001' && S('74hc266').ic === '74266' && S('CD4069UBE').ic === '4069', 'part numbers with prefixes and suffixes');
  is(S('nand').rows.join() === 'nand2,nand3,nand4,nand-st' && S('schmitt').rows.join() === 'not-st,nand-st' && S('open collector').rows.join() === 'buf-oc,xnor', 'search by words');
  is(S('').rows.length === 14 && S('', '4000').rows.length === 11 && S('', '74').rows.length === 13 && S('', 'all', 'xor').rows.join() === 'xor', 'family and gate filters');
  is(S('740').rows.length === 5 && S('zzz').rows.length === 0 && S('7400', '4000').rows.length === 0 && S('7400', '4000').ic === '', 'number prefixes and misses');
  is(LG.icsFor(['nand2'], 'all').join() === '7400,4011' && LG.icsFor(['nand2'], '4000').join() === '4011' && LG.icsFor(LG.ROWS.map((r) => r.id)).length === LG.ICS.length, 'ICs for rows');
  const h = LG.parseHash('#' + LG.makeHash({ q: 'nand', fam: '4000', g: 'nand', ic: '4011' }));
  is(h.q === 'nand' && h.fam === '4000' && h.g === 'nand' && h.ic === '4011', 'hash round trip');
  is(LG.makeHash({}) === '' && LG.parseHash('#fam=x&g=y&ic=9999').fam === 'all' && LG.parseHash('#g=y').g === 'all' && LG.parseHash('#ic=9999').ic === '', 'hash defaults and bad values');
  // Pin diagrams.
  const segs = (pts) => pts.slice(1).map((p, i) => [pts[i], p]);
  const dSeg = ([a, b], [c, d]) => {
    // Distance between two axis aligned segments (0 when they cross or touch).
    const [x0, x1] = [Math.min(a[0], b[0]), Math.max(a[0], b[0])], [y0, y1] = [Math.min(a[1], b[1]), Math.max(a[1], b[1])];
    const [u0, u1] = [Math.min(c[0], d[0]), Math.max(c[0], d[0])], [v0, v1] = [Math.min(c[1], d[1]), Math.max(c[1], d[1])];
    return Math.hypot(Math.max(0, u0 - x1, x0 - u1), Math.max(0, v0 - y1, y0 - v1));
  };
  let wires = 0, pairs = 0;
  for (const ic of LG.ICS) {
    const lay = LG.layout(ic), s = LG.svg(ic);
    is(s.startsWith('<svg ') && s.endsWith('</svg>') && !/NaN|undefined|null|Infinity|\[object/.test(s), `${ic.id} svg is clean`);
    is((s.match(/<rect /g) || []).length === 15 && (s.match(/<title>/g) || []).length === 1, `${ic.id} svg has a body and 14 pins`);
    for (let p = 1; p <= 14; p++) is(s.includes(`font-weight="700" text-anchor="middle" fill="#0f172a">${p}</text>`), `${ic.id} pin number ${p} drawn`);
    is(lay.length === ic.units.length, `${ic.id} draws every gate`);
    const nets = [];
    lay.forEach((g, k) => {
      const u = ic.units[k];
      is(g.inputs.map((w) => w.pin).join() === u.in.join() && g.output.pin === u.out, `${ic.id} gate ${k + 1} wired to its own pins`);
      for (const w of [...g.inputs, g.output]) {
        wires++;
        const first = w === g.output ? w.pts[w.pts.length - 1] : w.pts[0];
        is(first[0] === LG.pinX(w.pin) && first[1] === (LG.pinSide(w.pin) === 'T' ? LG.GEO.yT : LG.GEO.yB), `${ic.id} pin ${w.pin} wire starts on pin ${w.pin}`);
        is(segs(w.pts).every(([a, b]) => (a[0] === b[0]) !== (a[1] === b[1])), `${ic.id} pin ${w.pin} wire is made of straight horizontal and vertical runs`);
        is(w.pts.flat().every(Number.isFinite) && w.pts.every(([x, y]) => x > LG.GEO.bx && x < LG.GEO.bx + LG.GEO.bw && y >= LG.GEO.yT && y <= LG.GEO.yB), `${ic.id} pin ${w.pin} wire stays inside the body`);
        nets.push({ g, w, isOut: w === g.output });
      }
      // Inputs end on the back of the gate, the output leaves from the front.
      const backX = g.inputs.map((w) => w.pts[w.pts.length - 1][0]);
      is(backX.every((x) => Math.abs(x - g.gb) <= 18.5) && g.output.pts[0][0] === g.gf && Math.abs(g.gf - g.gb) === g.size.w, `${ic.id} gate ${k + 1} inputs meet its back and the output its front`);
      const ys = g.inputs.map((w) => w.pts[w.pts.length - 1][1]);
      is(new Set(ys).size === ys.length && ys.every((y) => y > g.yc - g.h / 2 && y < g.yc + g.h / 2), `${ic.id} gate ${k + 1} input terminals are separate and on the gate`);
    });
    // No two wires of different nets cross or come closer than 5 px; no wire runs through another gate.
    for (let i = 0; i < nets.length; i++) for (let j = i + 1; j < nets.length; j++) {
      pairs++;
      let dmin = Infinity;
      for (const a of segs(nets[i].w.pts)) for (const b of segs(nets[j].w.pts)) dmin = Math.min(dmin, dSeg(a, b));
      is(dmin >= 5, `${ic.id} wires of pins ${nets[i].w.pin} and ${nets[j].w.pin} keep apart (${dmin.toFixed(1)} px)`);
    }
    for (const { g: own, w, isOut } of nets) for (const g of lay) {
      const box = { x0: g.x0 + 1, x1: g.x1 - 1, y0: g.yc - g.h / 2 + 1, y1: g.yc + g.h / 2 - 1 };
      const ss = segs(w.pts).filter((_, i, arr) => g !== own || (isOut ? i > 0 : i < arr.length - 1));
      is(!ss.some((sg) => LG.segHits(sg, box)), `${ic.id} wire of pin ${w.pin} does not run through gate ${g.unit}`);
    }
    for (let a = 0; a < lay.length; a++) for (let b = a + 1; b < lay.length; b++) {
      const A = lay[a], B = lay[b];
      is(A.x1 + 4 < B.x0 || B.x1 + 4 < A.x0 || Math.abs(A.yc - B.yc) > (A.h + B.h) / 2 + 4, `${ic.id} gates ${A.unit} and ${B.unit} do not overlap`);
    }
    const lb = LG.labelBox(ic);
    if (lb) is(!nets.some(({ w }) => segs(w.pts).some((sg) => LG.segHits(sg, lb))) && !lay.some((g) => LG.segHits([[g.x0, g.yc - g.h / 2], [g.x1, g.yc + g.h / 2]], lb)), `${ic.id} chip label clear of wires`);
  }
  console.log(`${bad ? 'FAIL' : 'PASS'}  logic gate IC numbers: ${LG.ICS.length} ICs checked pin by pin against datasheets, ${LG.ROWS.length} table rows, ${wires} wires and ${pairs} wire pairs routed without crossings, truth tables, search and hash, ${n} checks`);
  if (bad) { console.error('Logic gate IC numbers tests failed.'); process.exit(1); }
}
// Digital electronics viva questions (src/sim/digital-electronics-viva-questions.js with src/sim/qalist.js):
// 60 or more questions in six units, none repeated from the basic electronics page, every quoted number
// recomputed here without the engine, the K map and counter results checked by brute force, the logic
// sketches well formed, and the page's Try it links opening real questions.
import * as DV from '../src/sim/digital-electronics-viva-questions.js';
import { QUESTIONS as DVQ, UNITS as DVU, V as DVV } from '../src/data/practice/digital-electronics-viva-questions.ts';
{
  let bad = 0, n = 0;
  const check = (ok, msg) => { n++; if (!ok) { bad++; console.error('  digital electronics viva questions: ' + msg); } };
  const DASH_EMOJI = /[–—]|[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  const text = (q) => QL.answerText(q);
  check(DVQ.length >= 60, `60 or more questions (found ${DVQ.length})`);
  check(new Set(DVQ.map((q) => q.id)).size === DVQ.length, 'question ids are unique');
  check(DVU.length === 6 && new Set(DVU.map((u) => u.id)).size === 6, 'six units with unique ids');
  for (const u of DVU) check(DVQ.filter((q) => q.u === u.id).length >= 8, `unit ${u.id} has 8 or more questions`);
  check(new Set(DVQ.map((q) => QL.norm(q.q))).size === DVQ.length, 'no duplicate questions');
  // Nothing repeated from the basic electronics interview page: no shared id, no same question text.
  const beIds = new Set(BEQ.map((q) => q.id)), beQ = new Set(BEQ.map((q) => QL.norm(q.q)));
  for (const q of DVQ) check(!beIds.has(q.id) && !beQ.has(QL.norm(q.q)), `${q.id}: not repeated from the basic electronics page`);
  for (const q of DVQ) {
    const t = q.id, js = JSON.stringify(q);
    check(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(q.id), `${t}: id is lowercase with hyphens`);
    check(DVU.some((u) => u.id === q.u), `${t}: has a known unit`);
    check(typeof q.q === 'string' && q.q.length >= 10 && /[?.]$/.test(q.q), `${t}: question is a full sentence`);
    check(Array.isArray(q.a) && q.a.length >= 2 && q.a.every((b) => (typeof b === 'string' ? b.trim().length >= 10 : typeof b.m === 'string' && b.m.trim().length >= 3)), `${t}: answer blocks are filled`);
    const words = text(q).split(/\s+/).filter(Boolean).length;
    check(words >= 35 && words <= 170, `${t}: answer of real length (${words} words)`);
    check(!DASH_EMOJI.test(js), `${t}: no en or em dash or emoji`);
    check(!/undefined|NaN|Infinity|\[object Object\]|null/.test(js), `${t}: no bad values`);
    check(!/(^|[\s(=])-\d/.test(text(q)), `${t}: negative numbers use the minus sign`);
    check(!/̅|\\overline/.test(js), `${t}: complements written with a prime, no combining overline`);
    check(q.fig === undefined || q.fig in DV.FIGS, `${t}: figure exists`);
    check(q.tags === undefined || q.tags.every((x) => typeof x === 'string' && x.trim()), `${t}: tags filled`);
  }
  check(DVQ.filter((q) => q.fig).length >= 4, 'four or more answers carry a logic sketch');
  const has = (id, s) => { const q = DVQ.find((x) => x.id === id); check(q && text(q).includes(s), `${id}: answer quotes "${s}"`); };
  const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
  // Codes, worked by hand here.
  check(13.25 === 8 + 4 + 1 + 0.25 && DVV.frac.text === '1101.01', '13.25 in binary'); has('decimal-fraction-binary', '1101.01');
  check(DVV.hex3af === 3 * 256 + 10 * 16 + 15 && DVV.hex3af === 943 && DVV.bin3af === '11 1010 1111' && parseInt('1110101111', 2) === 943, 'hex 3AF');
  has('hex-to-decimal', '= 943'); has('hex-to-decimal', '11 1010 1111');
  check(DVV.b6 === 'B6' && 0b10110110 === 0xb6, 'binary 1011 0110 is B6'); has('why-hex-octal', 'B6');
  check(DVV.bcd59 === '0101 1001' && DVV.bin59 === '111011' && 32 + 16 + 8 + 2 + 1 === 59, 'BCD and binary of 59'); has('bcd-vs-binary', '0101 1001'); has('bcd-vs-binary', '111011');
  check(DVV.bcdAdd.rawBin === '1111' && DVV.bcdAdd.corrected === '00010101' && 15 + 6 === 0b10101 && DVV.bcdAdd.bcd === '0001 0101', 'BCD 7 + 8 with the add 6 correction');
  has('bcd-addition', '0001 0101'); has('bcd-addition', '1111');
  check(DVV.x3of5 === '1000' && DVV.x3of4 === '0111' && (0b1000 ^ 0b1111) === 0b0111 && DVV.x3of59 === '1000 1100', 'excess-3 and self complementing');
  for (let d = 0; d <= 9; d++) check((parseInt(DV.excess3(d), 2) ^ 15) === parseInt(DV.excess3(9 - d), 2), `excess-3 of ${d} inverted is excess-3 of ${9 - d}`);
  has('excess-3-code', '1000'); has('excess-3-code', '0111');
  const grayHand = ['0000', '0001', '0011', '0010', '0110', '0111', '0101', '0100', '1100', '1101', '1111', '1110', '1010', '1011', '1001', '1000'];
  check(grayHand.every((gc, i) => DV.toBase(DV.binToGray(i), 2, 4) === gc && DV.grayToBin(parseInt(gc, 2)) === i && DV.grayToBinBits(gc) === DV.toBase(i, 2, 4)), 'Gray code table for 0 to 15 both ways');
  for (let i = 0; i < 1024; i++) { const a = DV.binToGray(i), b = DV.binToGray(i + 1), x = a ^ b; check(x && !(x & (x - 1)) && DV.grayToBin(a) === i, `Gray step ${i}`); }
  check(DVV.gray13 === '1011' && DVV.grayBack === '1011' && DVV.grayBackDec === 11, 'Gray 13 and Gray 1110'); has('gray-code', '1101 (binary) → 1011 (Gray)'); has('gray-to-binary', 'binary 1011 = 11');
  check(DVV.sm6 === '10000110' && DVV.oc6 === '11111001' && DVV.tc6 === '11111010' && ((256 - 6) & 255).toString(2) === '11111010' && (~6 & 255).toString(2) === '11111001', '−6 in three forms');
  has('signed-forms', '10000110'); has('signed-forms', '11111001'); has('signed-forms', '11111010'); has('signed-forms', '00000000 and 11111111');
  for (let v = -128; v <= 127; v++) check(DV.fromTwos(DV.twosComp(v, 8)) === v && (v >= 0 || parseInt(DV.twosComp(v, 8), 2) === 256 + v), `2's complement round trip ${v}`);
  check(DVV.ovf.result === '10010110' && DVV.ovf.value === -106 && DVV.ovf.overflow && 150 - 256 === -106, 'overflow 100 + 50');
  check(!DV.addSigned(100, -50).overflow && DV.addSigned(-100, -50).overflow && !DV.addSigned(60, 60).overflow && DV.addSigned(64, 64).overflow, 'overflow rule');
  has('twos-overflow', '−128 to +127'); has('twos-overflow', '10010110'); has('twos-overflow', '−106');
  check(DVV.par.ones === 4 && DVV.par.even === 0 && DVV.par.odd === 1, 'parity of 1011001'); has('parity-bit', 'even parity bit is 0'); has('parity-bit', 'odd parity bit is 1');
  check(DVV.asciiA === 65 && DVV.asciiABin === '1000001' && DVV.asciia === 97, 'ASCII A and a'); has('ascii-code', '65 = 1000001'); has('ascii-code', '97');
  // Boolean algebra: identities by truth table, K maps by brute force over every input.
  const B2 = [[0, 0], [0, 1], [1, 0], [1, 1]];
  check(B2.every(([a]) => DV.nand(a, a) === +!a && DV.nand(a, 1) === +!a), 'NAND as NOT both ways');
  check(B2.every(([a, b]) => { const x = DV.nand(a, b); return DV.nand(DV.nand(a, x), DV.nand(b, x)) === (a ^ b); }), 'XOR from four NAND gates');
  check(B2.every(([a, b]) => DV.nor(DV.nor(a, a), DV.nor(b, b)) === (a & b)), 'AND from three NOR gates');
  check(B2.every(([a, b]) => +!(a && b) === +(!a || !b) && +!(a || b) === +(!a && !b)), "De Morgan's theorems");
  check(B2.every(([a, b]) => +!!(a || (a && b)) === a && +!!(a || (!a && b)) === +!!(a || b)), 'absorption laws');
  check(DVV.m5 === 'AB′C' && DVV.M5 === '(A′ + B + C′)' && DVV.fn2 === 16, 'minterm, maxterm, 16 functions');
  has('minterm-maxterm', 'm5 = AB′C'); has('minterm-maxterm', 'M5 = (A′ + B + C′)'); has('boolean-functions-count', '= 16');
  const kOK = (ones, dcs, f) => { for (let k = 0; k < 16; k++) { const [A, B, C, D] = [8, 4, 2, 1].map((m) => +!!(k & m)); if (dcs.includes(k)) continue; if (+!!f(A, B, C, D) !== +ones.includes(k)) return false; } return true; };
  check(DVV.corners === 'B′D′' && kOK([0, 2, 8, 10], [], (A, B, C, D) => !B && !D), 'corner quad');
  check(DVV.kDc.sop === 'A′B′ + CD' && kOK([1, 3, 7, 11, 15], [0, 2, 5], (A, B, C, D) => (!A && !B) || (C && D)), "K map with don't cares, SOP");
  check(DVV.kDc.pos === 'D(A′ + C)' && kOK([1, 3, 7, 11, 15], [0, 2, 5], (A, B, C, D) => D && (!A || C)), "K map with don't cares, POS");
  has('kmap-grouping', 'B′D′'); has('dont-care', 'A′B′ + CD');
  check(JSON.stringify(DVV.par3) === '[1,2,4,7]' && JSON.stringify(DVV.sum3) === '[1,2,4,7]' && JSON.stringify(DVV.carry3) === '[3,5,6,7]', 'full adder minterms');
  for (let k = 0; k < 8; k++) { const a = k >> 2, b = (k >> 1) & 1, c = k & 1, fa = DV.fullAdder(a, b, c); check(fa.s + 2 * fa.c === a + b + c, `full adder ${a}${b}${c}`); }
  check(B2.every(([a, b]) => { const h = DV.halfAdder(a, b), s = DV.halfSub(a, b); return h.s + 2 * h.c === a + b && a - b === s.d - 2 * s.b; }), 'half adder and half subtractor');
  has('full-adder', 'Σm(1, 2, 4, 7)'); has('full-adder', 'Σm(3, 5, 6, 7)'); has('decoder-full-adder', 'Cout = OR of 3, 5, 6, 7'); has('decoder-full-adder', 'S = OR of 1, 2, 4, 7'); has('mux-logic-function', 'Σm(1, 2, 4, 7)');
  check(DVV.sel8 === 3 && DVV.sel16 === 4 && DVV.prio === '11' && DV.priorityEncode([1, 0, 0, 0]) === '00' && DV.priorityEncode([0, 0, 0, 0]) === null, 'select lines and priority encoder');
  has('multiplexer', 'needs 4'); has('priority-encoder', 'output is 11');
  check(DVV.rcaDelay === 8 && DVV.rca16 === 32, 'ripple carry delay'); has('ripple-carry-delay', '4 bits: 8 gate delays'); has('ripple-carry-delay', '16 bits: 32 gate delays');
  for (const q of DVQ) for (const b of q.a) if (typeof b !== 'string') check(b.m.length <= 30, `${q.id}: formula line fits a phone (${b.m})`);
  // 2's complement subtraction, the worked tab.
  check(DVV.sub.a === '00011001' && DVV.sub.b === '00100101' && DVV.sub.inv === '11011010' && DVV.sub.negB === '11011011', '25 and 37, inverted and negated');
  check(DVV.sub.result === ((25 + 256 - 37) & 255).toString(2).padStart(8, '0') && DVV.sub.result === '11110100' && DVV.sub.carry === 0 && DVV.sub.value === -12 && DVV.sub.magnitude === '00001100', '25 − 37 = −12');
  check(DVV.subPos.carry === 1 && DVV.subPos.result === '00001100' && DVV.subPos.value === 12, '37 − 25 = +12 with the carry dropped');
  for (let i = 0; i < 500; i++) { const a = Math.floor(Math.random() * 128), b = Math.floor(Math.random() * 128); check(DV.twosSub(a, b).value === a - b, `random subtraction ${a} − ${b}`); }
  // Sequential and counters.
  for (const q of [0, 1]) for (const [j, k] of B2) { const next = DV.jkNext(j, k, q), ex = DV.jkExcite(q, next); check((ex[0] === 'X' || +ex[0] === j) && (ex[1] === 'X' || +ex[1] === k), `JK excitation agrees with the characteristic table, Q=${q} J=${j} K=${k}`); }
  check([0, 1].every((t) => [0, 1].every((q) => DV.tNext(t, q) === DV.jkNext(t, t, q))), 'T flip flop is a JK with J = K = T');
  check(near(DVV.fmax, 50e6), 'fmax 50 MHz'); has('setup-hold-time', '50 MHz');
  check(DVV.ffMod6 === 3 && DVV.ffMod10 === 4 && DVV.ffMod100 === 7 && 2 ** 7 >= 100 && 2 ** 6 < 100, 'flip flops per modulus');
  check(DVV.reset10.bin === '1010' && DVV.reset10.qs.join() === 'Q3,Q1' && DVV.reset6.qs.join() === 'Q2,Q1', 'reset gates for mod 10 and mod 6');
  has('mod-n-counter', 'Q3 and Q1'); has('mod-n-counter', 'mod 100 needs 7');
  check(near(DVV.ripF, 25e6) && DVV.decade === 100, 'ripple fmax and decade output'); has('ripple-vs-synchronous', '25 MHz'); has('decade-counter', '100 Hz');
  check(DVV.ring4.join() === '1000,0100,0010,0001' && DVV.johnson3.join() === '000,100,110,111,011,001' && DV.johnsonSeq(4).length === 8 && new Set(DV.johnsonSeq(5)).size === 10, 'ring and Johnson sequences');
  for (const seq of [DV.johnsonSeq(4), DVV.johnson3]) for (let i = 0; i < seq.length; i++) { const a = parseInt(seq[i], 2), b = parseInt(seq[(i + 1) % seq.length], 2), x = a ^ b; check(x && !(x & (x - 1)), `Johnson step changes one bit (${seq[i]})`); }
  has('johnson-counter', '000, 100, 110, 111, 011, 001'); has('ring-counter', '1000 → 0100 → 0010 → 0001');
  check(DVV.siso4.load === 4 && DVV.siso4.all === 7, 'SISO clocks'); has('shift-register-types', '7 clocks');
  check(DVV.shl.from === '0011' && DVV.shl.to === '0110' && (3 << 1) === 6, 'shift left'); has('shift-multiply', '0011 (3) → 0110 (6)');
  // Mod 6 counter: the equations must count 0 to 5 and recover from 6 and 7, checked by stepping each flip flop here.
  const ins = DVV.sync6.ins;
  check(DVV.sync6.n === 3 && ins[0].j === 'Q1Q0' && ins[0].k === 'Q0' && ins[1].j === 'Q2′Q0' && ins[1].k === 'Q0' && ins[2].j === '1' && ins[2].k === '1', 'mod 6 JK equations');
  const step6 = (s) => { const q = [0, 1, 2].map((b) => (s >> b) & 1); const J2 = q[1] & q[0], K2 = q[0], J1 = +!q[2] & q[0], K1 = q[0]; return (DV.jkNext(J2, K2, q[2]) << 2) | (DV.jkNext(J1, K1, q[1]) << 1) | DV.jkNext(1, 1, q[0]); };
  let s6 = 0; const seen = []; for (let i = 0; i < 12; i++) { seen.push(s6); s6 = step6(s6); }
  check(seen.join() === '0,1,2,3,4,5,0,1,2,3,4,5', 'mod 6 counter counts 0 to 5');
  check(step6(6) === 7 && step6(7) === 0 && DVV.sync6run.join() === '110,111,000', 'unused states 6 and 7 return to 0');
  check(DV.runSync(6, ins).seq.slice(0, 7).join() === '0,1,2,3,4,5,0', 'engine counter run agrees');
  for (const mod of [3, 5, 7, 9, 10, 12]) { const c = DV.syncCounter(mod), r = DV.runSync(mod, c.ins, 0, 2 * mod).seq; check(r.every((v, i) => v === i % mod), `synchronous mod ${mod} counter counts`); }
  has('counter-lockout', '110 → 111 → 000'); has('synchronous-counter-design', 'J2 = Q1Q0'); has('synchronous-counter-design', 'J1 = Q2′Q0');
  // Logic families (TI SN74LS00 and SN7400 data sheet values).
  check(near(DVV.nmC.high, 0.7) && near(DVV.nmC.low, 0.3) && near(DVV.nmTI.high, 0.5), 'noise margins');
  has('noise-margin', '= 0.7 V'); has('noise-margin', '= 0.3 V'); has('noise-margin', 'gives 0.5 V');
  check(DVV.fanLS === 20 && DVV.fanStd === 10 && near(DVV.lsLow, 20) && near(DVV.lsHigh, 20) && near(16 / 1.6, 10) && near(0.4e-3 / 40e-6, 10), 'fan out');
  has('fan-out', '= 20'); has('fan-out', 'has 10');
  check(near(DVV.tpd, 9.5e-9) && near(DVV.pdp, 20e-12), 'propagation delay and speed power product'); has('propagation-delay', '9.5 ns'); has('power-delay-product', '20 pJ');
  // Memory and converters.
  check(DVV.addr2k === 11 && DVV.bits2k === 16384 && DVV.chips === 4 && DVV.addr64k === 16, 'memory sizes'); has('memory-address-lines', '11 address lines'); has('memory-address-lines', '16384 bits'); has('memory-address-lines', 'so 4 chips');
  check(near(DVV.lsb8, 5 / 256) && near(DVV.pct8, 100 / 255) && near(DVV.half8, 2.5) && near(DVV.r2r, 6.25), 'DAC numbers');
  has('dac-resolution', '19.53 mV'); has('dac-resolution', '0.392 %'); has('dac-resolution', '2.5 V'); has('r2r-dac', '6.25 V');
  check(DVV.adc === 163 && DVV.adcBin === '10100011' && 163 / 256 * 5 <= 3.2 && 164 / 256 * 5 > 3.2, 'ADC code for 3.2 V');
  has('adc-output-code', '163.8 → 163'); has('adc-output-code', '10100011'); has('adc-output-code', '3.184 V'); has('adc-output-code', '3.203 V');
  check(DVV.flash8 === 255 && DVV.flash3 === 7 && DVV.sar8 === 8, 'ADC comparators and clocks'); has('adc-types', '255 for 8 bits');
  // Logic sketches.
  let figs = 0;
  for (const [k, f] of Object.entries(DV.FIGS)) {
    const svg = f(); figs++;
    check(svg.startsWith('<svg') && svg.endsWith('</svg>') && /<title>[^<]{20,}<\/title>/.test(svg), `${k}: svg wrapper and title`);
    check(svg.includes('fill="#fff"') && svg.includes('stroke="#0F172A"') && svg.includes('fill="#BE123C"'), `${k}: white background, ink strokes, red labels`);
    check(!/NaN|undefined|Infinity|null|\[object/.test(svg) && !DASH_EMOJI.test(svg), `${k}: no bad values in the SVG`);
    const stack = []; let okTags = true;
    for (const m of svg.matchAll(/<(\/?)([a-zA-Z]+)((?:\s+[a-zA-Z0-9:-]+="[^"<>]*")*)\s*(\/?)>/g)) { if (m[1]) { if (stack.pop() !== m[2]) okTags = false; } else if (!m[4]) stack.push(m[2]); }
    const stripped = svg.replace(/<(\/?)([a-zA-Z]+)((?:\s+[a-zA-Z0-9:-]+="[^"<>]*")*)\s*(\/?)>/g, '');
    check(okTags && stack.length === 0 && !/[<>]/.test(stripped) && !/&(?!amp;|lt;|gt;|quot;)/.test(stripped), `${k}: SVG is well formed`);
    const [w, h] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/).slice(1).map(Number);
    const xs = [...svg.matchAll(/\s(?:x|x1|x2|cx)="([\d.-]+)"/g)].map((m) => +m[1]), ys = [...svg.matchAll(/\s(?:y|y1|y2|cy)="([\d.-]+)"/g)].map((m) => +m[1]);
    const pts = [...svg.matchAll(/points="([^"]+)"/g)].flatMap((m) => m[1].trim().split(/\s+/).map((p) => p.split(',').map(Number)));
    check(xs.length > 3 && xs.every((x) => x >= 0 && x <= w) && ys.every((y) => y >= 0 && y <= h) && pts.every(([x, y]) => x >= 0 && x <= w && y >= 0 && y <= h), `${k}: every point inside the viewBox`);
    check(w <= 360, `${k}: sketch narrow enough for a phone`);
  }
  check(DV.figSvg('nope') === '', 'unknown figure gives an empty string');
  // Search, filter and hash through the shared QAList engine.
  const cnt = (st) => QL.filterQA(DVQ, st, DVU).length, ids = (st) => QL.filterQA(DVQ, st, DVU).map((q) => q.id);
  check(cnt({}) === DVQ.length && DVU.reduce((t, u) => t + cnt({ u: u.id }), 0) === DVQ.length, 'units cover every question once');
  check(ids({ q: 'gray' }).includes('gray-code') && ids({ q: 'GRAY' }).length === ids({ q: 'gray' }).length && ids({ q: 'gray' }).length >= 3, 'search gray');
  check(ids({ q: 'k map' }).includes('kmap-grouping') && ids({ q: '74ls' }).includes('noise-margin') && ids({ q: 'johnson' }).includes('johnson-counter'), 'search by keyword and tag');
  check(cnt({ q: 'zzqx nonsense' }) === 0 && cnt({ q: 'flip flop', u: 'families' }) < cnt({ q: 'flip flop' }), 'search with unit filter');
  const opts = { units: DVU, ids: DVQ.map((q) => q.id) };
  for (const q of DVQ) check(QL.parseHash(QL.buildHash({ id: q.id }), opts).id === q.id, `hash round trip for ${q.id}`);
  const page = efRead('src/tool-pages/digital-electronics-viva-questions.astro', 'utf8');
  const tries = [...page.matchAll(/data-try href="#([^"]+)"/g)];
  check(tries.length >= 4, 'four or more Try it links');
  for (const m of tries) { const st = QL.parseHash(m[1], opts), raw = new URLSearchParams(m[1]); check((!raw.get('u') || st.u === raw.get('u')) && (!raw.get('id') || st.id === raw.get('id')) && cnt(st) > 0, `Try it link #${m[1]} opens something`); }
  check(!DASH_EMOJI.test(page), 'page has no en or em dash or emoji');
  const tl = efRead('src/data/tools.ts', 'utf8').split('\n'), row = tl.findIndex((l) => l.includes("slug: 'digital-electronics-viva-questions', name: 'Digital"));
  check(row >= 0 && tl[row + 1].includes(`'${DVQ.length} viva questions`), 'tool blurb states the real question count');
  console.log(`${bad ? 'FAIL' : 'PASS'}  digital electronics viva questions: ${DVQ.length} questions in ${DVU.length} units, ${figs} logic sketches, numbers recomputed, K maps and counters brute forced, ${n} checks`);
  if (bad) { console.error('Digital electronics viva questions tests failed.'); process.exit(1); }
}
// Embedded systems interview questions (src/sim/embedded-systems-interview-questions.js with src/sim/qalist.js):
// 40 or more questions in six units, none repeated from the basic electronics or digital viva pages, every
// quoted number recomputed here without the engine (bit masks, struct layout, baud error, timer values, I2C
// pull-ups, CAN timing, ADC, RTOS bounds, battery life), the C snippets' logic run in JS, code blocks
// searchable, and the page's Try it links opening real questions.
import * as EMB from '../src/sim/embedded-systems-interview-questions.js';
import { QUESTIONS as EMQ, UNITS as EMU, V as EMV } from '../src/data/practice/embedded-systems-interview-questions.ts';
{
  let bad = 0, n = 0;
  const check = (ok, msg) => { n++; if (!ok) { bad++; fail++; console.error('  embedded systems interview questions: ' + msg); } };
  const DASH_EMOJI = /[–—]|[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  const text = (q) => QL.answerText(q);
  const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
  const H = (v, d = 2) => '0x' + v.toString(16).toUpperCase().padStart(d, '0');
  check(EMQ.length >= 40, `40 or more questions (found ${EMQ.length})`);
  check(new Set(EMQ.map((q) => q.id)).size === EMQ.length, 'question ids are unique');
  check(EMU.length === 6 && new Set(EMU.map((u) => u.id)).size === 6, 'six units with unique ids');
  for (const u of EMU) check(EMQ.filter((q) => q.u === u.id).length >= 6, `unit ${u.id} has 6 or more questions`);
  check(new Set(EMQ.map((q) => QL.norm(q.q))).size === EMQ.length, 'no duplicate questions');
  const other = [...BEQ, ...DVQ], oIds = new Set(other.map((q) => q.id)), oQ = new Set(other.map((q) => QL.norm(q.q)));
  for (const q of EMQ) check(!oIds.has(q.id) && !oQ.has(QL.norm(q.q)), `${q.id}: not repeated from the basic electronics or digital viva pages`);
  let codes = 0;
  for (const q of EMQ) {
    const t = q.id, js = JSON.stringify(q);
    check(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(q.id), `${t}: id is lowercase with hyphens`);
    check(EMU.some((u) => u.id === q.u), `${t}: has a known unit`);
    check(typeof q.q === 'string' && q.q.length >= 10 && /[?.]$/.test(q.q), `${t}: question is a full sentence`);
    check(Array.isArray(q.a) && q.a.length >= 2 && q.a.every((b) => (typeof b === 'string' ? b.trim().length >= 10 : typeof b.m === 'string' ? b.m.trim().length >= 3 : typeof b.code === 'string' && b.code.trim().length >= 10 && Object.keys(b).length === 1)), `${t}: answer blocks are filled`);
    const words = text(q).split(/\s+/).filter(Boolean).length;
    check(words >= 35 && words <= 170, `${t}: answer of real length (${words} words)`);
    check(!DASH_EMOJI.test(js), `${t}: no en or em dash or emoji`);
    check(!/\bundefined\b(?! behaviour)|NaN|Infinity|\[object Object\]|\bnull\b/.test(js), `${t}: no bad values`);
    check(!/(^|[\s(=])-\d/.test(q.a.filter((b) => typeof b === 'string' || b.m).map((b) => (typeof b === 'string' ? b : b.m)).join(' ')), `${t}: negative numbers use the minus sign`);
    check(q.tags === undefined || q.tags.every((x) => typeof x === 'string' && x.trim()), `${t}: tags filled`);
    for (const b of q.a) {
      if (typeof b !== 'string' && b.m) check(b.m.length <= 32, `${t}: formula line fits a phone (${b.m})`);
      if (typeof b !== 'string' && b.code) {
        codes++;
        const lines = b.code.split('\n');
        check(lines.every((l) => l.length <= 52 && !/\t|\s$/.test(l)), `${t}: code lines short, no tabs or trailing spaces`);
        const open = (s, a, z) => [...s].filter((ch) => ch === a).length === [...s].filter((ch) => ch === z).length;
        const noCmt = b.code.replace(/\/\*[\s\S]*?\*\//g, '');
        check(open(noCmt, '(', ')') && open(noCmt, '{', '}') && open(noCmt, '[', ']') && (b.code.match(/\/\*/g) || []).length === (b.code.match(/\*\//g) || []).length, `${t}: brackets and comments balanced in code`);
        check(!/[–—“”‘’]/.test(b.code), `${t}: code uses plain ASCII quotes and minus`);
      }
    }
  }
  check(codes >= 12, `12 or more code snippets (found ${codes})`);
  const has = (id, s) => { const q = EMQ.find((x) => x.id === id); check(q && text(q).includes(s), `${id}: answer quotes "${s}"`); };
  // Embedded C, with the snippet logic run in JS.
  const BIT = (k) => (1 << k) >>> 0, SET = (r, k) => (r | BIT(k)) & 255, CLR = (r, k) => (r & ~BIT(k)) & 255, TGL = (r, k) => (r ^ BIT(k)) & 255, TST = (r, k) => (r >> k) & 1;
  check(0x5a === 0b01011010 && EMV.regBin === '0101 1010', '0x5A in binary');
  check(EMV.set0 === H(SET(0x5a, 0)) && EMV.set0 === '0x5B' && EMV.clr3 === H(CLR(0x5a, 3)) && EMV.clr3 === '0x52' && EMV.tgl7 === H(TGL(0x5a, 7)) && EMV.tgl7 === '0xDA' && EMV.tst4 === TST(0x5a, 4) && EMV.tst4 === 1, 'set, clear, toggle, test on 0x5A');
  has('bit-set-clear-toggle', 'SET bit 0 → 0x5B'); has('bit-set-clear-toggle', 'CLR bit 3 → 0x52'); has('bit-set-clear-toggle', 'TGL bit 7 → 0xDA'); has('bit-set-clear-toggle', 'TST bit 4 → 1');
  for (let i = 0; i < 300; i++) { const r = Math.floor(Math.random() * 256), k = Math.floor(Math.random() * 8); check(EMB.setBit(r, k) === SET(r, k) && EMB.clearBit(r, k) === CLR(r, k) && EMB.toggleBit(r, k) === TGL(r, k) && EMB.testBit(r, k) === TST(r, k) && EMB.toggleBit(EMB.toggleBit(r, k), k) === r, `bit ops random ${r} bit ${k}`); }
  const fld = ((0x12345678 & ~(0xf << 8)) | (0xa << 8)) >>> 0;
  check(EMV.field === '0x12345A78' && fld === 0x12345a78, 'field write 0xA into bits 11 to 8'); has('register-field-write', '0x12345A78');
  for (let i = 0; i < 200; i++) { const r = Math.floor(Math.random() * 2 ** 32) >>> 0, v = Math.floor(Math.random() * 16), pos = Math.floor(Math.random() * 29); const w = EMB.writeField(r, pos, 4, v, 32); check(((w >>> pos) & 15) === v && ((w ^ r) & ~(15 << pos)) >>> 0 === 0, `field write keeps other bits (${r}, ${pos})`); }
  const pow2 = (x) => x !== 0 && (x & (x - 1)) === 0, ones = (x) => { let c = 0; while (x) { x &= x - 1; c++; } return c; };
  check(EMV.pow2.a === true && EMV.pow2.b === false && pow2(64) && !pow2(96) && !pow2(0) && EMV.pop === 8 && ones(0xf0f0) === 8, 'power of two and set bits');
  for (let x = 1; x < 5000; x++) check(EMB.isPow2(x) === Number.isInteger(Math.log2(x)) && EMB.popcount(x) === x.toString(2).split('').filter((ch) => ch === '1').length, `pow2 and popcount ${x}`);
  has('power-of-two-check', 'is_pow2(64) is true'); has('power-of-two-check', 'is_pow2(96) is false'); has('power-of-two-check', 'returns 8');
  const dv = new DataView(new ArrayBuffer(4)); dv.setUint32(0, 0x12345678, true);
  check(EMV.le === [0, 1, 2, 3].map((i) => H(dv.getUint8(i))).join(' ') && EMV.le === '0x78 0x56 0x34 0x12' && EMV.be === '0x12 0x34 0x56 0x78', 'endian byte order');
  has('endianness-check', 'LE: 0x78 0x56 0x34 0x12'); has('endianness-check', '(*p == 0x78)');
  // struct { char; int; char; }: char at 0, int aligned to 4, char at 8, size rounded to 12. Reordered: 4 + 1 + 1 = 6, rounded to 8.
  check(EMV.sBad.size === 12 && EMV.sBad.padding === 6 && EMV.sBad.fields.map((f) => f.offset).join() === '0,4,8' && EMV.sGood.size === 8 && EMV.sGood.padding === 2, 'struct padding');
  check(EMB.structLayout([{ size: 8 }, { size: 1 }]).size === 16 && EMB.structLayout([{ size: 2 }, { size: 1 }]).size === 4 && EMB.structLayout([{ size: 1 }, { size: 1 }, { size: 1 }]).size === 3, 'struct layout edge cases');
  has('struct-padding', 'sizeof(struct a) = 12'); has('struct-padding', 'sizeof(struct b) = 8'); has('struct-padding', '6 bytes of padding');
  // Architecture.
  check(EMV.bitband === H(0x22000000 + 0x300 * 32 + 2 * 4, 8) && EMV.bitband === '0x22006008' && EMB.bitband(0x40000000, 0) === 0x42000000 && EMB.bitband(0x08000000, 1) === null, 'bit-band alias');
  has('bit-banding', '0x22006008'); check(EMV.pll === 72e6, 'PLL 8 MHz × 9'); has('pll-wait-states', '= 72 MHz');
  // Interrupts and timers.
  check(near(EMV.lat72, 12 / 72e6 * 1e9) && EMB.num(EMV.lat72) === '166.7' && EMB.num(EMV.lat48m0) === '333.3', 'interrupt latency in ns'); has('interrupt-entry', '166.7 ns'); has('interrupt-entry', '333.3 ns');
  check(EMV.ring63 === 0 && EMB.ringNext(10, 64) === 11 && (63 + 1) % 64 === 0, 'ring buffer wrap'); has('isr-rules', 'back to 0');
  let hist = 0, at = -1; [1, 0, 1, 1, 1, 1, 1].forEach((s, i) => { hist = ((hist << 1) | s) & 255; if (at < 0 && (hist & 15) === 15) at = i; });
  check(near(EMV.deb, 0.02) && EMV.debAt === at && at === 5 && EMB.debounceRun([1, 0, 1, 0, 1, 0]) === -1, 'debounce'); has('switch-debounce', '= 20 ms'); has('switch-debounce', 'accepted at sample 6');
  const pf = (psc, arr) => 72e6 / ((psc + 1) * (arr + 1));
  check(EMV.pwm1k.psc === 71 && EMV.pwm1k.arr === 999 && pf(71, 999) === 1000 && EMV.ccr25 === 250, '1 kHz PWM at 25 %');
  check(EMV.pwm20k.psc === 0 && EMV.pwm20k.arr === 3599 && pf(0, 3599) === 20000, '20 kHz PWM');
  check(EMV.servo.psc === 71 && EMV.servo.arr === 19999 && pf(71, 19999) === 50 && EMV.servoMid === 1500 && EMV.servoMin === 1000 && EMV.servoMax === 2000, 'servo 50 Hz');
  has('timer-pwm-values', 'PSC = 71, ARR = 999'); has('timer-pwm-values', 'CCR = 0.25 × 1000 = 250'); has('timer-pwm-values', 'PSC = 0 and ARR = 3599'); has('servo-pwm', 'PSC = 71, and ARR = 19999'); has('servo-pwm', 'CCR = 1500');
  check(EMV.cap === 400 && EMV.wdt === 1 && 32 * 1000 / 32000 === 1, 'input capture and watchdog'); has('input-capture', '= 400 Hz'); has('watchdog-timer', '= 1 s');
  // Buses.
  check(EMV.bps === 11520 && EMB.num(EMV.byteTime, 3) === '86.8', 'UART throughput'); has('uart-frame', '11520 bytes/s'); has('uart-frame', '86.8 µs');
  const u = (f, b, d) => { const r = Math.round(f / (d * b) - 1); return { r, e: (f / (d * (r + 1)) / b - 1) * 100 }; };
  check(EMV.b16.ubrr === 8 && EMV.b16.ubrr === u(16e6, 115200, 16).r && near(EMV.b16.errPct, u(16e6, 115200, 16).e) && EMB.num(EMV.b16.errPct, 3) === '−3.55', '16 MHz 115200 error −3.55 %');
  check(EMV.b16x.ubrr === 16 && EMB.num(EMV.b16x.errPct, 3) === '2.12' && EMV.b9600.ubrr === 103 && EMB.num(EMV.b9600.errPct, 2) === '0.16' && EMV.bXtal.ubrr === 7 && Math.abs(EMV.bXtal.errPct) < 1e-9, 'U2X, 9600 and 14.7456 MHz (match the Microchip tables: −3.5 %, 2.1 %, 0.2 %, 0.0 %)');
  has('uart-baud-error', '= 7.68'); has('uart-baud-error', 'UBRR = 8 → 111111 baud'); check(Math.round(EMV.b16.actual) === Math.round(16e6 / (16 * 9)), 'actual baud 111111'); has('uart-baud-error', 'error = −3.55 %'); has('uart-baud-error', 'UBRR 16 with 2.12 %'); has('uart-baud-error', '0.16 %');
  const modes = ['idle low, rising', 'idle low, falling', 'idle high, falling', 'idle high, rising'];
  check(EMV.spi.every((s, i) => `idle ${s.idle}, ${s.sample}` === modes[i] && s.cpol === i >> 1 && s.cpha === (i & 1)), 'SPI mode table');
  for (let i = 0; i < 4; i++) has('spi-modes', `Mode ${i}: ${modes[i]} edge`);
  check(EMV.addrW === '0xD0' && EMV.addrR === '0xD1' && (0x68 << 1) === 0xd0, 'I2C address byte'); has('i2c-addressing', '0x68 write → 0xD0'); has('i2c-addressing', '0x68 read → 0xD1');
  const k = Math.log(7 / 3);
  check(near(k, 0.8473, 1e-4) && near(EMV.i2cFast.min, 2.9 / 3e-3) && near(EMV.i2cFast.max, 300e-9 / (k * 200e-12)) && EMB.num(EMV.i2cFast.min) === '966.7' && EMB.num(EMV.i2cFast.max) === '1770' && EMB.num(EMV.i2cStd.max) === '5901', 'I2C pull-up range (TI SLVA689 example: 966.7 Ω to 1.77 kΩ)');
  check(EMB.num(EMV.rise47 * 1e9, 3) === '796' && EMV.rise47 > 300e-9 && EMV.rise47 < 1000e-9 && 1500 > EMV.i2cFast.min && 1500 < EMV.i2cFast.max, '4.7 kΩ rise time and 1.5 kΩ fits');
  has('i2c-pullup', '966.7 Ω to 1770 Ω'); has('i2c-pullup', '5901 Ω'); has('i2c-pullup', '796 ns');
  check(EMV.canWin === 0x64 && EMB.canArbitrate([0x7ff, 0x000]) === 0 && EMB.canArbitrate([0x100, 0x0ff]) === 0x0ff, 'CAN arbitration lowest ID wins');
  for (let i = 0; i < 200; i++) { const ids = [...new Set(Array.from({ length: 4 }, () => Math.floor(Math.random() * 2048)))]; check(EMB.canArbitrate(ids) === Math.min(...ids), `CAN arbitration random ${ids}`); }
  check(EMV.canTerm === 60 && EMV.can.nTq === 16 && near(EMV.can.tq, 125e-9) && near(EMV.can.bitrate, 500e3) && EMV.can.samplePct === 87.5 && 1 / (16 * 125e-9) === 500e3, 'CAN timing');
  has('can-arbitration', '→ 0x064'); has('can-arbitration', '60 Ω'); has('can-bit-timing', '125 ns'); has('can-bit-timing', '500 kbit/s'); has('can-bit-timing', '87.5 %');
  // RTOS: utilisation, Liu and Layland bound and response times worked by hand.
  check(near(EMV.u3, 0.6) && near(EMV.rm3, 3 * (Math.cbrt(2) - 1)) && EMB.num(EMV.rm3) === '0.7798' && EMV.rt3.join() === '1,3,7', 'rate monotonic');
  let r3 = 3; for (let i = 0; i < 10; i++) r3 = 3 + Math.ceil(r3 / 4) * 1 + Math.ceil(r3 / 10) * 2;
  check(r3 === 7 && EMB.responseTimes([{ c: 2, t: 4 }, { c: 3, t: 6 }]).some((t) => !t.ok), 'response time analysis by hand, and an overloaded set fails');
  has('rate-monotonic', 'U = 1/4 + 2/10 + 3/20 = 0.6'); has('rate-monotonic', '= 0.7798'); has('rate-monotonic', '0.693'); has('rate-monotonic', '1, 3, 7 ms');
  // Hardware and power.
  check(EMB.num(EMV.lsb12 * 1e3) === '0.8057' && near(EMV.bat, 2600 * 3.3 / 4096 * 2) && EMB.num(EMV.bat) === '4.189', 'ADC LSB and battery reading');
  check(Math.abs(2600 * 3.3 / 4095 - 2600 * 3.3 / 4096) < 3.3 / 4096, '4095 against 4096 differs by less than one LSB');
  has('adc-battery-reading', '0.8057 mV'); has('adc-battery-reading', '4.189 V');
  check(EMV.os2 === 16 && EMV.os4 === 256 && (16 * 4095) >> 2 === 16380 && (16 * 4095) >> 2 < 2 ** 14, 'oversampling 16 samples gives 14 bits'); has('adc-oversampling', '= 16 samples'); has('adc-oversampling', '= 256 samples');
  check(EMB.num(EMV.rcFc) === '15.92' && 20e3 / EMV.rcFc > 1000, 'RC filter cutoff'); has('pwm-as-dac', '15.92 Hz');
  check(near(EMV.avgI, 0.519) && EMB.num(EMV.days) === '160.6' && EMB.num(EMV.awake, 3) === '8.33', 'battery life'); has('battery-life', '= 0.519 mA'); has('battery-life', '160.6 days'); has('battery-life', '8.33 days');
  // Edge cases of the engine.
  check(EMB.adcCode(3.3, 3.3, 12) === 4095 && EMB.adcCode(0, 3.3, 12) === 0 && EMB.adcCode(1.65, 3.3, 12) === 2048, 'ADC code clamps at full scale');
  check(EMB.hex(0) === '0x00' && EMB.bin(0x5a) === '0101 1010' && EMB.memBytes(0x1234, 2, true).join() === '52,18', 'formatting helpers');
  let threw = false; try { EMB.num(NaN); } catch { threw = true; } check(threw, 'num refuses NaN');
  // Search reaches into code, unit filter and hash through the shared QAList engine.
  const cnt = (st) => QL.filterQA(EMQ, st, EMU).length, ids = (st) => QL.filterQA(EMQ, st, EMU).map((q) => q.id);
  check(cnt({}) === EMQ.length && EMU.reduce((t, x) => t + cnt({ u: x.id }), 0) === EMQ.length, 'units cover every question once');
  check(ids({ q: 'volatile' }).includes('volatile-keyword') && ids({ q: 'VOLATILE' }).length === ids({ q: 'volatile' }).length, 'search volatile');
  check(ids({ q: 'xQueueSendFromISR' }).includes('queue-from-isr') && ids({ q: 'portMAX_DELAY' }).includes('deadlock') && ids({ q: 'cpha' }).includes('spi-modes'), 'search finds words inside code snippets');
  check(cnt({ q: 'zzqx nonsense' }) === 0 && cnt({ q: 'priority', u: 'rtos' }) < cnt({ q: 'priority' }), 'search with unit filter');
  const opts = { units: EMU, ids: EMQ.map((q) => q.id) };
  for (const q of EMQ) check(QL.parseHash(QL.buildHash({ id: q.id }), opts).id === q.id, `hash round trip for ${q.id}`);
  const page = efRead('src/tool-pages/embedded-systems-interview-questions.astro', 'utf8');
  const tries = [...page.matchAll(/data-try href="#([^"]+)"/g)];
  check(tries.length >= 4, 'four or more Try it links');
  for (const m of tries) { const st = QL.parseHash(m[1], opts), raw = new URLSearchParams(m[1]); check((!raw.get('u') || st.u === raw.get('u')) && (!raw.get('id') || st.id === raw.get('id')) && cnt(st) > 0, `Try it link #${m[1]} opens something`); }
  check(!DASH_EMOJI.test(page), 'page has no en or em dash or emoji');
  check(EMB.hex(EMB.toggleBit(0x3c, 1)) === '0x3E' && (0x3c ^ 2) === 0x3e, 'quick check 0x3C toggle bit 1');
  const qal = efRead('src/components/tools/QAList.astro', 'utf8');
  check(/class="qa-code"/.test(qal) && /\.qa-code \{[^}]*overflow-x: auto/.test(qal), 'QAList renders code blocks in a scrolling pre');
  const tl = efRead('src/data/tools.ts', 'utf8').split('\n'), row = tl.findIndex((l) => l.includes("slug: 'embedded-systems-interview-questions', name: 'Embedded"));
  check(row >= 0 && tl[row + 1].includes(`'${EMQ.length} interview questions`), 'tool blurb states the real question count');
  console.log(`${bad ? 'FAIL' : 'PASS'}  embedded systems interview questions: ${EMQ.length} questions in ${EMU.length} units, ${codes} code snippets, numbers recomputed, bit ops, CAN arbitration and pow2 brute forced, search into code, ${n} checks`);
  if (bad) { console.error('Embedded systems interview questions tests failed.'); process.exit(1); }
}

// Electronic components list (/tools/electronic-components-list/): every item has every field, unique ids, a real symbol,
// search, filters, hash state, CSV export, and the helpers behind the page's worked examples.
import * as CL from '../src/sim/electronic-components-list.js';
{
  let bad = 0, n = 0;
  const is = (c, msg) => { n++; if (!c) { bad++; console.error(`  FAIL electronic components list: ${msg}`); } };
  const FIELDS = ['id', 'name', 'cat', 'kind', 'sym', 'unit', 'pins', 'polar', 'fn', 'values', 'parts', 'spot', 'test', 'uses', 'alias'];
  const ids = new Set();
  is(new Set(CL.CATS.map((c) => c.id)).size === CL.CATS.length && new Set(CL.KINDS.map((k) => k.id)).size === CL.KINDS.length, 'category and kind ids unique');
  for (const c of CL.ITEMS) {
    for (const f of FIELDS) is(c[f] !== undefined && c[f] !== null && String(c[f]).trim().length > 0, `${c.id}: field ${f} filled`);
    is(!ids.has(c.id), `duplicate id ${c.id}`); ids.add(c.id);
    is(/^[a-z0-9]+$/.test(c.id), `${c.id}: id format`);
    is(!!CL.catOf(c.cat) && !!CL.kindOf(c.kind), `${c.id}: category and kind exist`);
    is(!!CL.symbolOf(c), `${c.id}: symbol ${c.sym} exists in the symbols chart`);
    const s = CL.svg(c, c.name);
    is(s.startsWith('<svg ') && s.endsWith('</svg>') && /<(path|circle|rect|ellipse)\b/.test(s) && !/NaN|undefined|\[object/.test(s), `${c.id}: symbol drawing`);
    const text = FIELDS.map((f) => c[f]).join(' ');
    is(!/[–—]/.test(text) && !/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(text), `${c.id}: no en or em dash or emoji`);
    is(c.fn.length >= 25 && c.test.length >= 25 && c.values.length >= 10, `${c.id}: function, values and test are full sentences`);
    is(CL.search(c.name).includes(c.id), `search by name finds ${c.id}`);
  }
  is(CL.ITEMS.length >= 35, 'at least 35 components');
  for (const cat of CL.CATS) is(CL.inCat(cat.id).length >= 4, `category ${cat.id} has at least 4 items`);
  // Facts that are easy to get wrong, against the datasheets and IEC 60063.
  const v = (id) => CL.byId(id).values;
  is(/1N4007: 1000 V, 1 A/.test(v('diode')), '1N4007 1000 V 1 A (Vishay)');
  is(/BC547: 45 V, 100 mA, 625 mW/.test(v('npn')), 'BC547 45 V 100 mA 625 mW (onsemi)');
  is(/IRFZ44N: 55 V, 49 A/.test(v('nmos')) && /2N7000: 60 V, 200 mA/.test(v('nmos')), 'MOSFET ratings');
  is(/1N5819: 40 V, 1 A/.test(v('schottky')) && /NE555: 4\.5 to 16 V/.test(v('timer')) && /LM358: dual, 3 to 32 V/.test(v('opamp')), 'Schottky, 555 and LM358 ratings');
  is(/LM317: adjustable 1\.25 to 37 V, 1\.5 A/.test(v('regulator')), 'LM317 range');
  is(/100 nF \(code 104\)/.test(v('capacitor')), 'ceramic 104 is 100 nF');
  for (const x of ['220', '1 kΩ', '4.7 kΩ', '10 kΩ']) is(v('resistor').includes(x), `resistor common value ${x}`);
  for (const r of [220, 1000, 4700, 10000]) is(CL.nearestE(r, 'E12').nearest === r, `${r} Ω is an E12 value`);
  // Search and filters.
  const has = (q, id, cat, kind) => CL.search(q, cat, kind).includes(id);
  is(has('bc547', 'npn') && has('BC547', 'npn') && !has('bc547', 'pnp'), 'search part number, case insensitive');
  is(has('7805', 'regulator') && has('pc817', 'opto') && has('mosfet', 'nmos') && has('mosfet', 'pmos'), 'search part numbers and families');
  is(CL.search('relay').length === 1 && has('relay', 'relay'), 'search relay finds only the relay');
  is(has('sensor', 'ldr') && has('sensor', 'thermocouple'), 'search by job');
  is(CL.search('').length === CL.count() && CL.search('   ').length === CL.count(), 'empty query returns all');
  is(CL.search('zzqxw').length === 0 && CL.search('diode zzqxw').length === 0, 'nonsense returns nothing');
  const semi = CL.search('', 'semi');
  is(semi.length === CL.inCat('semi').length && semi.every((id) => CL.byId(id).cat === 'semi'), 'category filter');
  const em = CL.search('', 'all', 'em');
  is(em.length > 0 && em.every((id) => CL.byId(id).kind === 'em'), 'kind filter');
  is(CL.search('resistor', 'ic').length === 0 && CL.search('', 'power', 'passive').length === 0, 'filters combine');
  // Hash state.
  const h = CL.parseHash('#' + CL.makeHash({ q: 'bc547', cat: 'semi', kind: 'active', c: 'npn' }));
  is(h.q === 'bc547' && h.cat === 'semi' && h.kind === 'active' && h.c === 'npn', 'hash round trip');
  const d = CL.parseHash('#cat=bogus&kind=x&c=nothing');
  is(d.cat === 'all' && d.kind === 'all' && d.c === '' && d.q === '' && CL.makeHash({}) === '' && CL.parseHash('').cat === 'all', 'hash defaults and bad values');
  // CSV export: header plus one line per item, quoted fields round trip.
  const csv = CL.toCSV(), lines = csv.trim().split('\r\n');
  is(lines.length === CL.count() + 1 && lines[0].startsWith('Component,Category,Kind'), 'CSV header and row count');
  is(CL.toCSV(['npn']).includes('"A small base current controls a much larger collector current, so it can switch or amplify."') && CL.toCSV(['bogus']).trim().split('\r\n').length === 1, 'CSV quoting and unknown ids');
  // Worked example helpers.
  is(CL.capCode('104') === 100000 && CL.fmtCap(CL.capCode('104')) === '100 nF', '104 is 100 nF');
  is(CL.fmtCap(CL.capCode('472')) === '4.7 nF' && CL.fmtCap(CL.capCode('105')) === '1 µF' && CL.fmtCap(CL.capCode('220')) === '22 pF', '472, 105 and 220 codes');
  is(CL.capCode('229') === 2.2 && CL.capCode('108') === 0.1 && CL.capCode('22') === 22, 'multiplier 8 and 9, plain pF');
  is(CL.capCode('107') === null && CL.capCode('abc') === null && CL.capCode('1044') === null && CL.capCode('') === null, 'bad codes return null');
  is(CL.fmtCap(0) === '' && CL.fmtCap(NaN) === '' && CL.fmtCap(-5) === '', 'fmtCap edge cases');
  is(CL.ledResistor(5, 2, 0.015) === 200, 'LED resistor (5 − 2) / 15 mA = 200 Ω');
  const e = CL.nearestE(200, 'E12');
  is(e.below === 180 && e.above === 220, '200 Ω sits between E12 180 Ω and 220 Ω');
  is(Math.abs(CL.ledCurrent(5, 2, 220) - 0.0136364) < 1e-6 && Math.abs(CL.ledCurrent(5, 2, 180) - 0.0166667) < 1e-6, 'LED currents for 220 Ω and 180 Ω');
  is(CL.nearestE(1, 'E12').nearest === 1 && CL.nearestE(9.5, 'E12').above === 10 && CL.nearestE(0.95, 'E12').below === 0.82 && CL.nearestE(4.8e6, 'E24').below === 4.7e6, 'nearestE across decades');
  is(CL.nearestE(0) === null && CL.nearestE(-1) === null && CL.nearestE(Infinity) === null && CL.nearestE(100, 'E7') === null, 'nearestE bad input');
  const npn = CL.bjtReadings('npn'), pnp = CL.bjtReadings('pnp'), on = (t) => t.filter((r) => r.read !== 'OL').map((r) => r.red + r.black).join();
  is(npn.length === 6 && on(npn) === 'BE,BC' && on(pnp) === 'EB,CB', 'BJT diode mode readings');
  console.log(`${bad ? 'FAIL' : 'PASS'}  electronic components list: ${CL.count()} components in ${CL.CATS.length} categories, every field filled, symbols drawn, search, filters, hash, CSV and worked example helpers, ${n} checks`);
  if (bad) { console.error('Electronic components list tests failed.'); process.exit(1); }
}
// IC pin diagram (/tools/ic-pin-diagram/): every pin map checked against the datasheet pin functions tables (typed in
// here independently of the engine), pin counts against the package, pins 1 to N named once each, supply and ground pins
// present, datasheet sources, the spot checks students look for, the worked examples, the drawings, search and hash.
import * as ICP from '../src/sim/ic-pin-diagram.js';
import { readFileSync as icpRead } from 'node:fs';
{
  let bad = 0, n = 0;
  const is = (c, msg) => { n++; if (!c) { bad++; console.error(`  FAIL IC pin diagram: ${msg}`); } };
  const M = '−';
  // Pin 1 to N from TI NE555, NA556, LM741, LM358, LM324, TL072, LM111/LM311, LM339, LM7800, LM317, LM386, ULN2003A, L293,
  // SN74HC595, MAX232, LM35; onsemi MC7900; Nexperia HEF4017B; Vishay and onsemi 4N35.
  const DS = {
    ne555: 'GND TRIG OUT RESET CONT THRES DISCH VCC',
    ne556: '1DISCH 1THRES 1CONT 1RESET 1OUT 1TRIG GND 2TRIG 2OUT 2RESET 2CONT 2THRES 2DISCH VCC',
    lm741: `OFFSET_N1 IN${M} IN+ V${M} OFFSET_N2 OUTPUT V+ NC`,
    lm358: `OUT1 IN1${M} IN1+ V${M} IN2+ IN2${M} OUT2 V+`,
    lm324: `1OUT 1IN${M} 1IN+ VCC+ 2IN+ 2IN${M} 2OUT 3OUT 3IN${M} 3IN+ VCC${M} 4IN+ 4IN${M} 4OUT`,
    tl072: `1OUT 1IN${M} 1IN+ VCC${M} 2IN+ 2IN${M} 2OUT VCC+`,
    lm311: `EMIT_OUT IN+ IN${M} VCC${M} BALANCE BAL/STRB COL_OUT VCC+`,
    lm339: `OUT1 OUT2 VCC IN2${M} IN2+ IN1${M} IN1+ IN3${M} IN3+ IN4${M} IN4+ GND OUT4 OUT3`,
    lm7805: 'INPUT GND OUTPUT', mc7905: 'GND INPUT OUTPUT', lm317: 'ADJUST OUTPUT INPUT',
    lm386: `GAIN ${M}INPUT +INPUT GND VOUT VS BYPASS GAIN`,
    uln2003: '1B 2B 3B 4B 5B 6B 7B E COM 7C 6C 5C 4C 3C 2C 1C',
    l293d: '1,2EN 1A 1Y GND GND 2Y 2A VCC2 3,4EN 3A 3Y GND GND 4Y 4A VCC1',
    cd4017: 'Q5 Q1 Q0 Q2 Q6 Q7 Q3 VSS Q8 Q4 Q9 Q5-9 CP1 CP0 MR VDD',
    hc595: "QB QC QD QE QF QG QH GND QH' SRCLR SRCLK RCLK OE SER QA VCC",
    max232: `C1+ VS+ C1${M} C2+ C2${M} VS${M} T2OUT R2IN R2OUT T2IN T1IN R1OUT R1IN T1OUT GND VCC`,
    '4n35': 'A K NC E C B', lm35: '+VS VOUT GND',
  };
  const PK = { 'DIP-6': 6, 'DIP-8': 8, 'DIP-14': 14, 'DIP-16': 16, 'TO-220': 3, 'TO-92': 3 };
  const escS = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  is(ICP.ICS.length === Object.keys(DS).length && ICP.ICS.every((c) => DS[c.id]), `every IC has a datasheet table (${ICP.ICS.length} ICs)`);
  is(ICP.ICS.length >= 15 && ICP.ICS.length <= 20 && new Set(ICP.ICS.map((c) => c.id)).size === ICP.ICS.length, '15 to 20 distinct ICs');
  for (const ic of ICP.ICS) {
    const want = DS[ic.id].split(' ').map((s) => s.replace(/_/g, ' ')), got = ic.pins.map((p) => p.name);
    is(ic.n === PK[ic.pkg] && ic.pins.length === PK[ic.pkg] && ICP.PACKAGES[ic.pkg].pins === ic.n, `${ic.id} has ${PK[ic.pkg]} pins for ${ic.pkg}`);
    is(got.join('|') === want.join('|'), `${ic.id} pin map matches the datasheet (got ${got.join(' ')})`);
    is(ic.pins.every((p) => p.name && p.desc && p.desc.length > 2 && ICP.TYPES[p.type]), `${ic.id} every pin named, typed and described`);
    const nums = ic.pins.map((_, i) => i + 1);
    is(nums.length === ic.n && new Set(nums).size === ic.n && nums[0] === 1 && nums[ic.n - 1] === ic.n, `${ic.id} pins 1 to ${ic.n} each once`);
    is(ic.id === '4n35' ? ICP.pinsOfType(ic, 'pwr').length + ICP.pinsOfType(ic, 'gnd').length === 0 : (ICP.pinsOfType(ic, 'gnd').length >= 1 || ic.id === 'lm317') && ICP.pinsOfType(ic, 'pwr').length >= 1, `${ic.id} has its supply and ground pins (the 4N35 has none, the LM317 no ground pin)`);
    is(ic.src && /^https:\/\/(www\.ti\.com|www\.onsemi\.com|assets\.nexperia\.com|www\.vishay\.com)\//.test(ic.src.url) && ic.src.by && ic.src.part, `${ic.id} cites a manufacturer datasheet`);
    is(ic.specs.length >= 2 && ic.specs.every(([a, b]) => a && b && !/undefined|NaN/.test(a + b)), `${ic.id} has key ratings`);
    is(ICP.catOf(ic.cat) && ic.title && ic.name && ic.range, `${ic.id} category and title`);
    if (ICP.PACKAGES[ic.pkg].kind === 'to220') is(['GND', 'INPUT', 'OUTPUT'].includes(ic.tab) && ic.pins.some((p) => p.name === ic.tab), `${ic.id} names its tab`);
    for (const t of ['pwr', 'gnd']) for (const p of ICP.pinsOfType(ic, t)) is(/V|GND|COM|^E$|INPUT/.test(ic.pins[p - 1].name), `${ic.id} pin ${p} is a real ${t} pin`);
    // Drawing.
    const s = ICP.svg(ic);
    is(s.startsWith('<svg ') && s.endsWith('</svg>') && !/NaN|undefined|null|Infinity|\[object/.test(s) && (s.match(/<title>/g) || []).length === 1, `${ic.id} svg is clean`);
    for (let p = 1; p <= ic.n; p++) is(new RegExp(`font-weight="700" text-anchor="(middle|start|end)" fill="#0f172a">${p}</text>`).test(s), `${ic.id} pin number ${p} drawn`);
    is(ic.pins.every((p) => s.includes(`>${escS(p.name)}</text>`)), `${ic.id} every pin name drawn`);
    const [, W, H] = s.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number);
    const xs = [...s.matchAll(/<text x="([\d.]+)" y="([\d.]+)"/g)].map((m) => [+m[1], +m[2]]);
    is(xs.length > ic.n && xs.every(([x, y]) => x > 20 && x < W - 20 && y > 10 && y < H), `${ic.id} labels inside the drawing`);
    if (ICP.PACKAGES[ic.pkg].kind === 'dip') {
      const p1 = ICP.dipPinPos(ic, 1), pn = ICP.dipPinPos(ic, ic.n), ph = ICP.dipPinPos(ic, ic.n / 2), ph1 = ICP.dipPinPos(ic, ic.n / 2 + 1);
      is(p1.left && p1.y === pn.y && !pn.left && ph.y === ph1.y && ph.left && !ph1.left, `${ic.id} DIP counts down the left and back up the right`);
    }
  }
  // Spot checks.
  const pin = (id, k) => ICP.pinName(ICP.icById(id), k);
  is(pin('ne555', 8) === 'VCC' && pin('ne555', 1) === 'GND' && pin('ne555', 3) === 'OUT' && pin('ne555', 2) === 'TRIG' && pin('ne555', 6) === 'THRES' && pin('ne555', 7) === 'DISCH', 'NE555 pins 1, 2, 3, 6, 7, 8');
  is(pin('lm358', 8) === 'V+' && pin('lm358', 4) === `V${M}` && pin('lm358', 1) === 'OUT1', 'LM358 pin 8 V+, pin 4 V− (ground)');
  is(pin('lm7805', 1) === 'INPUT' && pin('lm7805', 2) === 'GND' && pin('lm7805', 3) === 'OUTPUT' && ICP.icById('lm7805').tab === 'GND', '7805 pin 1 IN, 2 GND, 3 OUT, tab GND');
  is(pin('mc7905', 1) === 'GND' && pin('mc7905', 2) === 'INPUT' && ICP.icById('mc7905').tab === 'INPUT', '7905 pin 1 GND, 2 IN, tab IN');
  is(pin('lm317', 1) === 'ADJUST' && pin('lm317', 2) === 'OUTPUT' && pin('lm317', 3) === 'INPUT' && ICP.icById('lm317').tab === 'OUTPUT', 'LM317 ADJ OUT IN, tab OUT');
  is(pin('l293d', 8) === 'VCC2' && pin('l293d', 16) === 'VCC1' && [4, 5, 12, 13].every((k) => pin('l293d', k) === 'GND'), 'L293D pin 8 VCC2, pin 16 VCC1, four grounds');
  is(pin('lm741', 7) === 'V+' && pin('lm741', 4) === `V${M}` && pin('lm741', 6) === 'OUTPUT' && pin('lm741', 8) === 'NC', 'LM741 pins 4, 6, 7, 8');
  is(pin('lm324', 4) === 'VCC+' && pin('lm324', 11) === `VCC${M}`, 'LM324 supply on 4, ground on 11');
  is(pin('cd4017', 3) === 'Q0' && pin('cd4017', 14) === 'CP0' && pin('cd4017', 15) === 'MR' && pin('cd4017', 16) === 'VDD' && pin('cd4017', 8) === 'VSS', 'CD4017 Q0 on 3, clock 14, reset 15');
  is(pin('hc595', 14) === 'SER' && pin('hc595', 11) === 'SRCLK' && pin('hc595', 12) === 'RCLK' && pin('hc595', 15) === 'QA' && pin('hc595', 9) === "QH'", '74HC595 data, clocks and QA');
  is(pin('uln2003', 1) === '1B' && pin('uln2003', 16) === '1C' && pin('uln2003', 8) === 'E' && pin('uln2003', 9) === 'COM', 'ULN2003A pin 1 drives pin 16');
  is(pin('lm35', 1) === '+VS' && pin('lm35', 2) === 'VOUT' && pin('lm35', 3) === 'GND', 'LM35 +VS, VOUT, GND');
  is(pin('4n35', 1) === 'A' && pin('4n35', 2) === 'K' && pin('4n35', 5) === 'C' && pin('4n35', 4) === 'E' && pin('4n35', 6) === 'B', '4N35 LED on 1 and 2, transistor on 4, 5, 6');
  is(pin('ne555', 0) === '' && pin('ne555', 9) === '' && ICP.icById('zzz') === null && ICP.icById('NE555').id === 'ne555', 'pin and IC lookups outside the range');
  // Worked examples: 555 astable with RA 1 kΩ, RB 10 kΩ, C 10 µF, and LM317 with 240 Ω and 720 Ω.
  const a = ICP.astable555(1e3, 10e3, 10e-6);
  is(Math.abs(a.f - 6.857) < 0.001 && Math.abs(a.duty - 0.5238) < 0.0001 && Math.abs(a.tH - 0.07623) < 1e-6 && Math.abs(a.tL - 0.0693) < 1e-6, '555 astable 6.857 Hz, 52.38 % duty');
  is(Math.abs(1 / a.T - a.f) / a.f < 0.01, 'period from the two times agrees with 1.44 / ((RA + 2RB) C) within 1 %');
  is(ICP.astable555(0, 1, 1) === null && ICP.astable555(1, 1, -1) === null && ICP.astable555(NaN, 1, 1) === null, 'astable refuses bad values');
  is(ICP.lm317Vout(240, 720) === 5 && Math.abs(ICP.lm317Vout(240, 0) - 1.25) < 1e-12 && ICP.lm317Vout(0, 100) === null, 'LM317 5.000 V from 240 Ω and 720 Ω');
  is(Math.abs(ICP.lm35Vout(25) - 0.25) < 1e-12 && ICP.lm35Vout(0) === 0, 'LM35 250 mV at 25 °C');
  // Search, filters and hash.
  const S = (q, c) => ICP.search(q, c);
  is(S('NE555P').ic === 'ne555' && S('LM358N').ic === 'lm358' && S('lm35').ic === 'lm35' && S('LM35DZ').ic === 'lm35' && S('SN74HC595N').ic === 'hc595' && S('cd4017be').ic === 'cd4017', 'part numbers with prefixes and suffixes');
  is(S('L7805CV').ic === 'lm7805' && S('uA741CN').ic === 'lm741' && S('ULN2003AN').ic === 'uln2003' && S('LM 317').ic === 'lm317' && S('TL072CP').ic === 'tl072', 'more part number forms');
  is(S('op amp').ids.join() === 'lm741,lm358,lm324,tl072' && S('op amp').ic === '' && S('regulator').ids.length === 3 && S('motor').ids.join() === 'l293d', 'search by words');
  is(S('').ids.length === ICP.ICS.length && S('', 'reg').ids.join() === 'lm7805,mc7905,lm317' && S('555', 'opamp').ids.length === 0 && S('zzz').ids.length === 0 && S('   ').ids.length === ICP.ICS.length, 'filters, misses and blank search');
  is(ICP.CATS.reduce((t, c) => t + S('', c.id).ids.length, 0) === ICP.ICS.length, 'categories cover every IC once');
  const h = ICP.parseHash('#' + ICP.makeHash({ q: 'timer', cat: 'timer', ic: 'ne556' }));
  is(h.q === 'timer' && h.cat === 'timer' && h.ic === 'ne556' && ICP.makeHash({}) === '', 'hash round trip');
  is(ICP.parseHash('#cat=x&ic=zz').cat === 'all' && ICP.parseHash('#ic=zz').ic === '' && ICP.parseHash('#ic=NE555').ic === 'ne555' && ICP.parseHash('#q=' + 'x'.repeat(60)).q.length === 40, 'hash defaults and bad values');
  for (const ic of ICP.ICS) is(ICP.parseHash('#' + ICP.makeHash({ ic: ic.id })).ic === ic.id, `hash round trip for ${ic.id}`);
  // The page.
  const page = icpRead('src/tool-pages/ic-pin-diagram.astro', 'utf8');
  const tries = [...page.matchAll(/data-try href="#([^"]+)"/g)];
  is(tries.length >= 3, 'three or more Try it links');
  for (const m of tries) { const st = ICP.parseHash(m[1]); is(S(st.q, st.cat).ids.length > 0 && (!new URLSearchParams(m[1]).get('ic') || st.ic), `Try it link #${m[1]} opens something`); }
  is(!/[–—]|[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(page) && !/[–—]/.test(icpRead('src/sim/ic-pin-diagram.js', 'utf8')), 'page and engine have no en or em dash or emoji');
  is(page.includes('6.857 Hz') && page.includes('52.38') && page.includes('5.000 V'), 'page states the worked example answers');
  console.log(`${bad ? 'FAIL' : 'PASS'}  IC pin diagram: ${ICP.ICS.length} ICs checked pin by pin against datasheets, packages, supply pins, spot checks, 555 and LM317 examples, drawings, search and hash, ${n} checks`);
  if (bad) { console.error('IC pin diagram tests failed.'); process.exit(1); }
}
// Transistor pinout (/tools/transistor-pinout/): every pin order checked against the datasheet pin assignments (typed in
// here again from the onsemi, Infineon and International Rectifier sheets), three pins with E, B, C or G, D, S
// exactly once, a datasheet URL on every part, the meter walkthrough for each type, the unknown part solver on every
// part's own readings and on bad input, swap checks, search, hash round trips and the page's worked examples.
import * as TP from '../src/sim/transistor-pinout.js';
import { readFileSync as tpRead } from 'node:fs';
{
  let bad = 0, n = 0;
  const is = (c, msg) => { n++; if (!c) { bad++; console.error(`  FAIL transistor pinout: ${msg}`); } };
  // Pin 1, 2, 3 (TO-3: pin 1, pin 2, case) from each datasheet.
  const DS = {
    bc547: 'CBE', bc557: 'CBE', '2n3904': 'EBC', '2n3906': 'EBC', pn2222a: 'EBC', p2n2222a: 'CBE', mmbt3904: 'BEC',
    tip120: 'BCE', tip122: 'BCE', tip31c: 'BCE', bd139: 'ECB', bd140: 'ECB',
    '2n7000': 'SGD', bs170: 'DGS', '2n7002e': 'GSD', irfz44n: 'GDS', irlz44n: 'GDS', irf540n: 'GDS',
  };
  const TYPE = { bc547: 'npn', bc557: 'pnp', '2n3904': 'npn', '2n3906': 'pnp', pn2222a: 'npn', p2n2222a: 'npn', mmbt3904: 'npn', tip120: 'darl', tip122: 'darl', tip31c: 'npn', bd139: 'npn', bd140: 'pnp', '2n7000': 'nmos', bs170: 'nmos', '2n7002e': 'nmos', irfz44n: 'nmos', irlz44n: 'nmos', irf540n: 'nmos' };
  const HOSTS = /^https:\/\/(www\.onsemi\.com|www\.infineon\.com|www\.mouser\.com|coefs\.charlotte\.edu)\//;
  is(TP.PARTS.length === Object.keys(DS).length && TP.PARTS.every((p) => DS[p.id]), `every part has a datasheet order (${TP.PARTS.length} parts)`);
  is(new Set(TP.PARTS.map((p) => p.id)).size === TP.PARTS.length && new Set(TP.PARTS.map((p) => p.name)).size === TP.PARTS.length, 'ids and names unique');
  for (const p of TP.PARTS) {
    is(p.pins.length === 3, `${p.id} has 3 pins`);
    const want = TP.isFet(p) ? ['D', 'G', 'S'] : ['B', 'C', 'E'];
    is([...p.pins].sort().join('') === want.join(''), `${p.id} has ${want.join(', ')} exactly once (got ${p.pins.join('')})`);
    is(TP.order(p) === DS[p.id], `${p.id} order matches the datasheet (got ${TP.order(p)})`);
    is(p.type === TYPE[p.id] && TP.typeOf(p.type), `${p.id} type`);
    is(p.src && HOSTS.test(p.src.url) && /\.pdf$/i.test(p.src.url) && p.src.by && p.src.part, `${p.id} cites a datasheet PDF`);
    is(TP.PACKAGES[p.pkg] && p.specs.length >= 3 && p.specs.every(([a, b]) => a && b && !/undefined|NaN/.test(a + b)) && p.note && p.note.length > 20, `${p.id} package, ratings and note`);
    is(!/[–—]/.test(JSON.stringify(p)), `${p.id} has no en or em dash`);
    for (const r of p.pins) is(TP.pinOf(p, r) !== '', `${p.id} lookup of ${r}`);
    // Walkthrough: every probe position exists on this part, at least 6 steps, and the expected texts are known.
    const w = TP.walkthrough(p);
    is(w.length >= 6 && w.every((s) => TP.EXPECT[s.expect] && s.why && TP.probePin(p, s.red) !== '' && TP.probePin(p, s.black) !== '' && s.red !== s.black), `${p.id} walkthrough is complete`);
    // Drawing.
    const s = TP.svg(p), s2 = TP.svg(p, { hl: p.pins[1], red: w[0].red, black: w[0].black });
    is(s.startsWith('<svg ') && s.endsWith('</svg>') && !/NaN|undefined|null|Infinity|\[object/.test(s + s2) && (s.match(/<title>/g) || []).length === 1, `${p.id} svg is clean`);
    is(p.pins.every((r) => s.includes(`>${r}</text>`) && s.includes(`>${TP.ROLES[r].name}`)), `${p.id} every role drawn`);
    is((s2.match(/r="11" fill="(#dc2626|#0f172a)" stroke="#fff"/g) || []).length === 2, `${p.id} both probes drawn`);
    const xs = [...s.matchAll(/<text x="([\d.]+)" y="([\d.]+)"/g)].map((m) => [+m[1], +m[2]]);
    is(xs.length >= 6 && xs.every(([x, y]) => x > 10 && x < TP.W - 10 && y > 8 && y < TP.H - 4), `${p.id} labels inside the drawing`);
    // The solver names this part's pins from its own healthy readings.
    if (p.type !== 'darl') {
      const r = TP.identify(TP.readingsFor(p));
      is(r.ok && r.type === p.type && r.order === TP.order(p) && r.matches.includes(p.id), `${p.id} solver round trip (got ${r.order})`);
      // Same readings, legs numbered from the other side.
      const rev = {}; for (const [k, v] of Object.entries(TP.readingsFor(p))) rev[k.split('').map((d) => 4 - d).join('')] = v;
      is(TP.identify(rev).order === [...TP.order(p)].reverse().join(''), `${p.id} solver with the part turned round`);
    }
  }
  // Datasheet spot checks students look for.
  const pin = (id, r) => TP.pinOf(TP.partById(id), r);
  is(pin('bc547', 'C') === '1' && pin('2n3904', 'E') === '1' && pin('bc547', 'B') === '2' && pin('2n3904', 'B') === '2', 'BC547 collector first, 2N3904 emitter first, base in the middle on both');
  is(pin('2n7000', 'S') === '1' && pin('bs170', 'D') === '1' && pin('2n7000', 'G') === '2' && pin('bs170', 'G') === '2', '2N7000 S G D, BS170 D G S');
  is(TP.order(TP.partById('pn2222a')) === 'EBC' && TP.order(TP.partById('p2n2222a')) === 'CBE' && TP.partById('2n2222a') === null && TP.partById('2n3055') === null, 'two plastic 2222s; no metal can parts');
  is(!TP.PARTS.some((p) => /rs-online/.test(p.src.url)) && TP.PKG_IDS.join() === 'TO-92,TO-126,TO-220,SOT-23', 'only TO-92, TO-126, TO-220 and SOT-23 packages, no distributor mirror');
  is(TP.partById('tip120').tab === 'C' && TP.partById('irf540n').tab === 'D' && TP.partById('tip31c').tab === null && TP.partById('irfz44n').tab === null, 'tabs only where the datasheet names them');
  is(TP.partById('mmbt3904').mark === '1AM' && TP.partById('2n7002e').mark === '703', 'SOT-23 marking codes');
  is(TP.partById('zz') === null && TP.partById('BC547').id === 'bc547' && TP.pinOf(TP.partById('bc547'), 'G') === '' && TP.probePin(TP.partById('tip120'), 'tab') === 'tab', 'lookups outside the part');
  // Walkthrough content by type.
  const w = (id) => TP.walkthrough(TP.partById(id));
  is(w('bc547').filter((s) => s.expect.startsWith('drop')).map((s) => s.red + s.black).join() === 'BE,BC' && w('bc547').filter((s) => s.expect === 'OL').length === 4, 'NPN: two pairs conduct with red on the base');
  is(w('bc557').filter((s) => s.expect.startsWith('drop')).map((s) => s.red + s.black).join() === 'EB,CB', 'PNP: two pairs conduct with black on the base');
  is(w('2n7000').find((s) => s.expect === 'drop').red === 'S' && w('2n7000').some((s) => s.expect === 'act') && w('2n7000').at(-1).expect === 'OL', 'MOSFET: body diode source to drain, gate charge, discharge');
  is(w('tip120').at(-1).red === 'tab' && w('irf540n').at(-1).black === 'D' && !w('tip31c').some((s) => s.red === 'tab'), 'tab continuity steps');
  // Solver: the worked example and bad input.
  const ex = TP.identify({ '21': 0.655, '23': 0.621 });
  is(ex.ok && ex.type === 'npn' && ex.order === 'EBC' && ex.matches.join() === '2n3904,pn2222a' && !ex.tie, 'worked example: pin 2 base, pin 1 emitter, EBC like the 2N3904');
  is(TP.identify({ '12': 0.6, '32': 0.58 }).type === 'pnp' && TP.identify({ '12': 0.6, '32': 0.58 }).order === 'EBC', 'PNP with the base on pin 2, higher reading on pin 1');
  is(TP.identify({ '13': 0.5 }).type === 'nmos' && TP.identify({ '13': 0.5 }).order === 'SGD' && TP.identify({ '13': 0.5 }).matches.join() === '2n7000', 'single diode is a MOSFET: 2N7000 order');
  is(TP.identify({ '21': 0.6, '23': 0.6 }).tie === true, 'equal readings flagged');
  is(!TP.identify({}).ok && !TP.identify({ '12': 0.6, '21': 0.6, '13': 0.6 }).ok && !TP.identify({ '12': 0.6, '31': 0.6 }).ok && !TP.identify({ '12': 12 }).ok, 'none, three, unrelated pairs and silly values refused');
  is(!TP.identify({ '12': 'abc', '13': -1, '21': NaN }).ok && TP.identify({ '12': '', '21': '0.6', '23': '0.55' }).ok, 'text, negative and NaN read as OL');
  let rnd = 0;
  for (let k = 0; k < 600; k++) {
    const pool = TP.PARTS.filter((x) => x.type !== 'darl'), p = pool[k % pool.length], hi = 0.5 + Math.random() * 0.3, lo = hi - 0.005 - Math.random() * 0.1;
    const r = TP.identify(TP.readingsFor(p, hi, lo));
    is(r.ok && r.order === TP.order(p), `random readings ${p.id}`); rnd++;
  }
  // Swap checks.
  const s1 = TP.swap('bc547', '2n3904');
  is(!s1.ok && s1.swapped === 2 && s1.turn && s1.holes.map((h) => h.wants + h.gets).join() === 'CE,BB,EC', 'BC547 board, 2N3904 part: C and E swap, turning it round fixes it');
  is(TP.swap('bs170', '2n7000').turn && TP.swap('bs170', '2n7000').swapped === 2, 'BS170 board, 2N7000 part');
  is(TP.swap('2n3904', 'pn2222a').ok && /drops straight in/.test(TP.swap('2n3904', 'pn2222a').verdict), 'same order drops in');
  is(!TP.swap('bc547', 'bc557').ok && /opposite supply polarity/.test(TP.swap('bc547', 'bc557').verdict), 'NPN and PNP do not swap');
  is(!TP.swap('bc547', 'bs170').ok && /MOSFET/.test(TP.swap('bc547', 'bs170').verdict) && !TP.swap('bc547', 'tip31c').ok && /packages/.test(TP.swap('bc547', 'tip31c').verdict), 'family and package mismatches');
  is(TP.swap('zz', 'bc547') === null && !TP.swap('mmbt3904', 'mmbt3904').turn, 'swap edge cases');
  // Search and hash.
  const S = (q, t, k) => TP.search(q, t, k);
  is(S('BC547B').part === 'bc547' && S('2N3904BU').part === '2n3904' && S('IRF540NPBF').part === 'irf540n' && S('1AM').part === 'mmbt3904' && S('703').part === '2n7002e' && S('PN2222ABU').part === 'pn2222a' && S('P2N2222AG').part === 'p2n2222a', 'part numbers with suffixes and SMD codes');
  is(S('mosfet').ids.length === 6 && S('', 'pnp').ids.join() === 'bc557,2n3906,bd140' && S('', 'all', 'TO-220').ids.length === 6 && S('zzz').ids.length === 0 && S('   ').ids.length === TP.PARTS.length, 'words, filters, misses, blank');
  is(TP.TYPES.reduce((t, x) => t + S('', x.id).ids.length, 0) === TP.PARTS.length && TP.PKG_IDS.reduce((t, k) => t + S('', 'all', k).ids.length, 0) === TP.PARTS.length, 'types and packages cover every part once');
  for (let k = 0; k < 300; k++) {
    const p = TP.PARTS[k % TP.PARTS.length], o = TP.PARTS[(k * 7 + 3) % TP.PARTS.length];
    const st = { q: k % 3 ? '' : p.name, type: k % 2 ? p.type : 'all', pkg: k % 5 ? 'all' : p.pkg, p: p.id, cmp: o.id === p.id ? '' : o.id, s: k % TP.walkthrough(p).length, m: k % 4 ? {} : { 21: 0.655, 23: 0.621 } };
    const b = TP.parseHash('#' + TP.makeHash(st));
    is(JSON.stringify(b) === JSON.stringify(st), `hash round trip ${JSON.stringify(st)} got ${JSON.stringify(b)}`);
  }
  const d = TP.parseHash('#p=zz&t=x&k=TO-99&s=99&cmp=bc547&m=12:abc,99:0.6,21:9');
  is(d.p === '' && d.type === 'all' && d.pkg === 'all' && d.s === 0 && d.cmp === '' && Object.keys(d.m).length === 0 && TP.makeHash({}) === '', 'bad hash');
  is(TP.parseHash('#k=to92').pkg === 'TO-92' && TP.parseHash('#k=sot23').pkg === 'SOT-23' && TP.parseHash('#p=BC547&cmp=bc547').cmp === '' && TP.parseHash('#q=' + 'x'.repeat(80)).q.length === 40, 'hash forms');
  // The page.
  const page = tpRead('src/tool-pages/transistor-pinout.astro', 'utf8');
  const tries = [...page.matchAll(/data-try href="#([^"]+)"/g)];
  is(tries.length >= 3, 'three or more Try it links');
  for (const m of tries) { const st = TP.parseHash(m[1]), u = new URLSearchParams(m[1]); is((!u.get('p') || st.p) && (!u.get('cmp') || st.cmp) && (!u.get('m') || Object.keys(st.m).length) && (!u.get('k') || st.pkg !== 'all') && (!u.get('s') || st.s), `Try it link #${m[1]} opens something`); }
  is(!/[–—]|[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(page) && !/[–—]/.test(tpRead('src/sim/transistor-pinout.js', 'utf8')) && !/[–—]/.test(tpRead('src/components/tools/TransistorPinoutTool.astro', 'utf8')), 'page, component and engine have no en or em dash or emoji');
  is(page.includes("'21': 0.655, '23': 0.621") && page.includes('#m=21:0.655,23:0.621'), 'page worked example uses the engine with the stated readings');
  console.log(`${bad ? 'FAIL' : 'PASS'}  transistor pinout: ${TP.PARTS.length} parts checked against datasheet pin orders, E/B/C or G/D/S once each, datasheet URLs, walkthroughs, drawings, solver (${rnd} random readings), swaps, search and hash, ${n} checks`);
  if (bad) { console.error('Transistor pinout tests failed.'); process.exit(1); }
}
// 8051 pin diagram (/tools/8051-pin-diagram/): all 40 pins against the AT89S52 datasheet 40-lead PDIP drawing and pin
// description (doc 1919D, typed in here independently of the engine), ports, alternate functions, active low bars,
// the clock helpers at typical, small and large crystals, Timer 2 reloads, bad inputs, drawings, search, hash and page.
import * as P51 from '../src/sim/8051-pin-diagram.js';
import { fmtSI as fmt51 } from '../src/sim/format.js';
import { readFileSync as p51Read } from 'node:fs';
{
  let bad = 0, n = 0;
  const is = (c, msg) => { n++; if (!c) { bad++; console.error(`  FAIL 8051 pin diagram: ${msg}`); } };
  // Pin 1 to 40 as printed on the datasheet PDIP drawing: name, then alternate signal ('-' for none).
  const DS = ('P1.0 T2|P1.1 T2EX|P1.2 -|P1.3 -|P1.4 -|P1.5 MOSI|P1.6 MISO|P1.7 SCK|RST -|P3.0 RXD|P3.1 TXD|P3.2 INT0|P3.3 INT1|P3.4 T0|'
    + 'P3.5 T1|P3.6 WR|P3.7 RD|XTAL2 -|XTAL1 -|GND -|P2.0 A8|P2.1 A9|P2.2 A10|P2.3 A11|P2.4 A12|P2.5 A13|P2.6 A14|P2.7 A15|PSEN -|'
    + 'ALE/PROG -|EA/VPP -|P0.7 AD7|P0.6 AD6|P0.5 AD5|P0.4 AD4|P0.3 AD3|P0.2 AD2|P0.1 AD1|P0.0 AD0|VCC -').split('|').map((s) => s.split(' '));
  is(DS.length === 40 && P51.PINS.length === 40 && P51.N === 40, '40 pins');
  is(new Set(P51.PINS.map((p) => p.name)).size === 40 && P51.PINS.every((p, i) => p.n === i + 1), '40 unique names, numbered 1 to 40');
  DS.forEach(([name, alt], i) => {
    const p = P51.PINS[i];
    is(p.name === name, `pin ${i + 1} is ${name} (got ${p.name})`);
    is(alt === '-' ? p.alt.length === 0 : p.alt.length === 1 && p.alt[0].sig === alt, `pin ${i + 1} alternate ${alt}`);
    is(p.desc && p.desc.length > 10 && P51.TYPES[p.type] && P51.groupOf(p.group), `pin ${i + 1} described, typed, grouped`);
  });
  is(P51.pin(40).name === 'VCC' && P51.pin(40).type === 'pwr' && P51.pin(20).name === 'GND' && P51.pin(20).type === 'gnd', 'VCC 40, GND 20');
  is(P51.pinsOfType('pwr').join() === '40' && P51.pinsOfType('gnd').join() === '20' && P51.pinsOfType('clk').join() === '18,19', 'supply, ground and crystal pins');
  is(P51.pinOfSignal('RST') === 9 && P51.pinOfSignal('ale') === 30 && P51.pinOfSignal('PROG') === 30 && P51.pinOfSignal('EA') === 31 && P51.pinOfSignal('VPP') === 31 && P51.pinOfSignal('PSEN') === 29, 'control pins 9, 29, 30, 31');
  is(P51.pinOfSignal('XTAL1') === 19 && P51.pinOfSignal('XTAL2') === 18 && P51.pinOfSignal('TXD') === 11 && P51.pinOfSignal('RXD') === 10 && P51.pinOfSignal('INT1') === 13 && P51.pinOfSignal('WR') === 16 && P51.pinOfSignal('RD') === 17, 'signal lookups');
  is(P51.pinOfSignal('') === 0 && P51.pinOfSignal('ZZZ') === 0 && P51.pin(0) === null && P51.pin(41) === null && P51.pin('x') === null, 'lookups outside the range');
  // Ports: 8 pins each, the right pin ranges, bits in order.
  const R = { p0: [32, 39], p1: [1, 8], p2: [21, 28], p3: [10, 17] };
  for (const [g, [lo, hi]] of Object.entries(R)) {
    const ps = P51.pinsOfGroup(g);
    is(ps.length === 8 && Math.min(...ps) === lo && Math.max(...ps) === hi && P51.PORTS[g], `${g} has 8 pins, ${lo} to ${hi}`);
    for (let b = 0; b < 8; b++) is(P51.pin(P51.portPin(+g[1], b)).name === `P${g[1]}.${b}` && P51.pin(P51.portPin(+g[1], b)).bit === b, `P${g[1]}.${b} found`);
  }
  is(P51.pinsOfGroup('ctl').join() === '9,18,19,20,29,30,31,40', 'power and control pins');
  is(P51.portPin(0, 0) === 39 && P51.portPin(0, 7) === 32 && P51.portPin(3, 2) === 12 && P51.portPin(4, 0) === 0 && P51.portPin(1, 8) === 0, 'Port 0 counts up the right side from pin 39');
  is(/open drain/i.test(P51.PORTS.p0.kind) && /pull ups/i.test(P51.PORTS.p0.notes.join(' ')) && P51.PORTS.p1.pullup === 'Internal', 'Port 0 open drain, others internal pull ups');
  // AT89S52 only functions and active low bars.
  is(P51.PINS.flatMap((p) => p.alt.filter((a) => a.only).map((a) => a.sig)).join() === 'T2,T2EX,MOSI,MISO,SCK', 'only Timer 2 and ISP lines are AT89S52 only');
  is(P51.PINS.flatMap((p) => p.alt.filter((a) => a.bar).map((a) => a.sig)).join() === 'INT0,INT1,WR,RD', 'INT0, INT1, WR, RD active low');
  is(P51.pin(29).bars.join() === 'PSEN' && P51.pin(30).bars.join() === 'PROG' && P51.pin(31).bars.join() === 'EA' && P51.pin(9).bars.length === 0, 'PSEN, PROG, EA overbars; RST active high');
  is(/two machine cycles/.test(P51.pin(9).desc) && /1\/6/.test(P51.pin(30).desc) && /VCC/.test(P51.pin(31).desc), 'reset, ALE and EA facts');
  is(P51.FACTS.capCrystal === '30 pF ± 10 pF' && P51.FACTS.capResonator === '40 pF ± 10 pF' && P51.FACTS.fmax.s52 === 33e6 && P51.FACTS.fmax.c51 === 24e6, 'oscillator capacitors and frequency limits');
  // Clock helpers: typical (11.0592 MHz, 12 MHz), small (1 kHz) and large (33 MHz, 100 MHz) crystals.
  const c = P51.clock(11.0592e6);
  is(fmt51(c.tcy, 's') === '1.085 µs' && fmt51(c.ale, 'Hz') === '1.843 MHz' && fmt51(c.reset, 's') === '2.170 µs' && fmt51(c.wdt, 's') === '17.78 ms', 'worked example: 1.085 µs, 1.843 MHz, 2.170 µs, 17.78 ms');
  is(Math.abs(c.timer - 921600) < 1e-6 && Math.abs(c.countMax - 460800) < 1e-6 && c.okS52 && c.okC51, '11.0592 MHz timer rates and limits');
  const c12 = P51.clock(12e6);
  is(Math.abs(c12.tcy - 1e-6) < 1e-18 && Math.abs(c12.reset - 2e-6) < 1e-18 && Math.abs(c12.ale - 2e6) < 1e-6 && Math.abs(c12.wdt - 16383e-6) < 1e-12 && Math.abs(c12.wdtOut - 98 / 12e6) < 1e-15, '12 MHz: 1 µs cycle, 2 µs reset, 16.383 ms watchdog');
  const cs = P51.clock(1e3), cl = P51.clock(33e6), cx = P51.clock(100e6);
  is(Math.abs(cs.tcy - 0.012) < 1e-12 && Math.abs(cl.tcy - 12 / 33e6) < 1e-18 && cl.okS52 && !cl.okC51 && !cx.okS52, 'small and large crystals, 33 MHz in spec for the AT89S52 only');
  for (const f of [1, 1e3, 1e6, 11.0592e6, 33e6, 1e9]) { const k = P51.clock(f); is(k && Object.values(k).every((v) => typeof v === 'boolean' || (Number.isFinite(v) && v > 0)) && Math.abs(k.tcy * k.fosc - 12) < 1e-9 && Math.abs(k.reset / k.tcy - 2) < 1e-12, `clock(${f}) finite and consistent`); }
  is([0, -1, NaN, Infinity, '', 'abc', 2e9, null].every((v) => P51.clock(v) === null), 'clock refuses bad input');
  // Timer 2 reload: exact at 11.0592 MHz, 0.16 % at 12 MHz; random round trips; out of range and bad input.
  const r = P51.t2Reload(11.0592e6, 9600), r12 = P51.t2Reload(12e6, 9600);
  is(r.value === 65500 && r.hex === 'FFDC' && r.high === 0xff && r.low === 0xdc && r.error === 0 && r.actual === 9600, '11.0592 MHz, 9600 baud: FFDCH exact');
  is(r12.value === 65497 && r12.hex === 'FFD9' && Math.abs(r12.error - 0.16026) < 1e-4 && fmt51(r12.actual, 'Bd') === '9.615 kBd', '12 MHz, 9600 baud: FFD9H, +0.16 %');
  let seed = 51; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let k = 0; k < 200; k++) {
    const f = 1e6 + rnd() * 32e6, rc = Math.floor(rnd() * 65000), baud = f / (32 * (65536 - rc)), t = P51.t2Reload(f, baud);
    if (!(t && t.value === rc && Math.abs(t.error) < 1e-9)) { is(false, `T2 round trip f=${f} rc=${rc}`); break; }
  }
  is(P51.t2Reload(1e3, 9600) === null && P51.t2Reload(0, 9600) === null && P51.t2Reload(12e6, 0) === null && P51.t2Reload(12e6, NaN) === null && P51.t2Reload(12e6, 1) === null, 'Timer 2 reload out of range and bad input');
  is(Math.abs(P51.rcTau(8200, 10e-6) - 0.082) < 1e-12 && fmt51(P51.rcTau(8200, 10e-6), 's') === '82.00 ms' && P51.rcTau(0, 1) === null && P51.rcTau(1, -1) === null, 'reset RC 8.2 kΩ × 10 µF = 82 ms');
  // Drawings.
  for (const s of [P51.svg(), P51.svg({ hl: 12, ids: true }), P51.circuitSvg(), P51.circuitSvg({ fMHz: 12 })]) {
    is(s.startsWith('<svg ') && s.endsWith('</svg>') && !/NaN|undefined|null|Infinity|\[object/.test(s) && (s.match(/<title>/g) || []).length === 1, 'svg is clean');
    const [, W, H] = s.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number);
    is([...s.matchAll(/<text x="([\d.]+)" y="([\d.]+)"/g)].every((m) => +m[1] > 10 && +m[1] < W - 10 && +m[2] > 10 && +m[2] < H), 'labels inside the drawing');
  }
  const dip = P51.svg({ ids: true });
  for (let k = 1; k <= 40; k++) is(dip.includes(`fill="#0f172a">${k}</text>`) && dip.includes(`data-pin="${k}"`), `pin number ${k} drawn and clickable`);
  is((dip.match(/text-decoration="overline"/g) || []).length === 7, 'seven overbars drawn (INT0, INT1, WR, RD, PSEN, PROG, EA)');
  const p1 = P51.dipPinPos(1), p40 = P51.dipPinPos(40), p20 = P51.dipPinPos(20), p21 = P51.dipPinPos(21);
  is(p1.left && !p40.left && p1.y === p40.y && p20.y === p21.y && p20.left && !p21.left, 'DIP counts down the left and back up the right');
  is(P51.svg({ hl: 12 }).includes('#fef3c7') && !P51.svg().includes('#fef3c7'), 'highlight only when asked');
  is(P51.circuitSvg().includes('11.0592 MHz') && P51.circuitSvg().includes('30 pF') && P51.circuitSvg({ fMHz: 12 }).includes('>12 MHz'), 'circuit drawing shows the crystal and capacitors');
  // Search, filters and hash.
  const S = (q, g) => P51.search(q, g);
  is(S('31').pin === 31 && S('P3.2').pin === 12 && S('3.2').pin === 12 && S('ale').pin === 30 && S('TXD').pin === 11 && S('ad0').pin === 39 && S('a15').pin === 28, 'number, port bit and signal searches');
  is(S('').pins.length === 40 && S('', 'p0').pins.join() === '32,33,34,35,36,37,38,39' && S('', 'ctl').pins.length === 8 && S('zzz').pins.length === 0 && S('41').pins.length === 0, 'filters, misses');
  is(S('serial').pins.join() === '10,11' && S('interrupt').pins.join() === '12,13' && S('timer 2').pins.join() === '1,2' && S('TXD', 'p0').pins.length === 0, 'word searches and group filter');
  is(['p0', 'p1', 'p2', 'p3', 'ctl'].reduce((t, g) => t + S('', g).pins.length, 0) === 40, 'groups cover every pin once');
  const h = P51.parseHash('#' + P51.makeHash({ q: 'timer', grp: 'p3', pin: 14, f: 12 }));
  is(h.q === 'timer' && h.grp === 'p3' && h.pin === 14 && h.f === 12 && P51.makeHash({}) === '', 'hash round trip');
  is(P51.parseHash('#grp=x&pin=99&f=-3').grp === 'all' && P51.parseHash('#pin=99').pin === 0 && P51.parseHash('#f=-3').f === 11.0592 && P51.parseHash('#f=abc').f === 11.0592 && P51.parseHash('#q=' + 'x'.repeat(60)).q.length === 30, 'hash defaults and bad values');
  for (let k = 1; k <= 40; k++) is(P51.parseHash('#' + P51.makeHash({ pin: k })).pin === k, `hash round trip pin ${k}`);
  // The page and component.
  const page = p51Read('src/tool-pages/8051-pin-diagram.astro', 'utf8'), comp = p51Read('src/components/tools/I8051PinTool.astro', 'utf8');
  const tries = [...page.matchAll(/data-try href="#([^"]+)"/g)];
  is(tries.length >= 3, 'three or more Try it links');
  for (const m of tries) { const st = P51.parseHash(m[1]); is(S(st.q, st.grp).pins.length > 0 && (!new URLSearchParams(m[1]).get('pin') || st.pin), `Try it link #${m[1]} opens something`); }
  is(page.includes('clock(11.0592e6)') && page.includes('t2Reload(11.0592e6, 9600)') && page.includes('clock(12e6)') && page.includes('rcTau(8200, 10e-6)'), 'worked examples read from the engine');
  const txt = [page, comp, p51Read('src/sim/8051-pin-diagram.js', 'utf8')].join('');
  is(!/[–—]|[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(txt), 'page, component and engine have no en or em dash or emoji');
  is(comp.includes('data-print') && comp.includes('Free to print and share') && comp.includes('/downloads/8051-pin-diagram.pdf'), 'printable chart, footer and PDF link');
  console.log(`${bad ? 'FAIL' : 'PASS'}  8051 pin diagram: 40 pins checked against the AT89S52 datasheet, 4 ports of 8, alternate functions, active low bars, clock at 1 kHz to 1 GHz, Timer 2 reloads and round trips, drawings, search and hash, ${n} checks`);
  if (bad) { console.error('8051 pin diagram tests failed.'); process.exit(1); }
}
// ESP32 pinout (/tools/esp32-pinout/): both DevKitC V4 headers checked against the Espressif user guide tables (typed in
// here independently of the engine), the ESP-IDF GPIO summary (ADC, RTC, input only, flash), the strapping set, touch
// channels, the safety ratings, the pin picker rules, the ADC divider example, hash state, the drawing and the page.
import * as ESP from '../src/sim/esp32-pinout.js';
import { readFileSync as espRead } from 'node:fs';
{
  let bad = 0, n = 0;
  const is = (c, msg) => { n++; if (!c) { bad++; console.error(`  FAIL ESP32 pinout: ${msg}`); } };
  // ESP32-DevKitC V4 user guide, Header Block J2 and J3: name|type|function, pin 1 first.
  const J2 = ['3V3|P|3.3 V power supply', 'EN|I|CHIP_PU, Reset', 'VP|I|GPIO36, ADC1_CH0, S_VP', 'VN|I|GPIO39, ADC1_CH3, S_VN', 'IO34|I|GPIO34, ADC1_CH6, VDET_1',
    'IO35|I|GPIO35, ADC1_CH7, VDET_2', 'IO32|I/O|GPIO32, ADC1_CH4, TOUCH_CH9, XTAL_32K_P', 'IO33|I/O|GPIO33, ADC1_CH5, TOUCH_CH8, XTAL_32K_N', 'IO25|I/O|GPIO25, ADC2_CH8, DAC_1',
    'IO26|I/O|GPIO26, ADC2_CH9, DAC_2', 'IO27|I/O|GPIO27, ADC2_CH7, TOUCH_CH7', 'IO14|I/O|GPIO14, ADC2_CH6, TOUCH_CH6, MTMS', 'IO12|I/O|GPIO12, ADC2_CH5, TOUCH_CH5, MTDI',
    'GND|G|Ground', 'IO13|I/O|GPIO13, ADC2_CH4, TOUCH_CH4, MTCK', 'D2|I/O|GPIO9, D2', 'D3|I/O|GPIO10, D3', 'CMD|I/O|GPIO11, CMD', '5V|P|5 V power supply'];
  const J3 = ['GND|G|Ground', 'IO23|I/O|GPIO23', 'IO22|I/O|GPIO22', 'TX|I/O|GPIO1, U0TXD', 'RX|I/O|GPIO3, U0RXD', 'IO21|I/O|GPIO21', 'GND|G|Ground', 'IO19|I/O|GPIO19',
    'IO18|I/O|GPIO18', 'IO5|I/O|GPIO5', 'IO17|I/O|GPIO17', 'IO16|I/O|GPIO16', 'IO4|I/O|GPIO4, ADC2_CH0, TOUCH_CH0', 'IO0|I/O|GPIO0, ADC2_CH1, TOUCH_CH1, Boot',
    'IO2|I/O|GPIO2, ADC2_CH2, TOUCH_CH2', 'IO15|I/O|GPIO15, ADC2_CH3, TOUCH_CH3, MTDO', 'D1|I/O|GPIO8, D1', 'D0|I/O|GPIO7, D0', 'CLK|I/O|GPIO6, CLK'];
  const row = (p) => `${p.name}|${p.type}|${p.fn}`;
  is(ESP.HEADERS.J2.length === 19 && ESP.HEADERS.J3.length === 19 && ESP.ALL_PINS.length === 38, '19 pins on each header');
  ESP.HEADERS.J2.forEach((p, i) => is(row(p) === J2[i] && p.no === i + 1 && p.hdr === 'J2', `J2 pin ${i + 1} is ${J2[i]} (got ${row(p)})`));
  ESP.HEADERS.J3.forEach((p, i) => is(row(p) === J3[i] && p.no === i + 1 && p.hdr === 'J3', `J3 pin ${i + 1} is ${J3[i]} (got ${row(p)})`));
  const gs = ESP.GPIOS.map((x) => x.gpio);
  is(gs.length === 32 && new Set(gs).size === 32 && !gs.includes(20) && !gs.includes(24) && !gs.includes(37) && !gs.includes(38), '32 distinct GPIOs reach the headers, no GPIO20, 24, 37 or 38');
  is(ESP.ALL_PINS.filter((p) => p.type === 'G').length === 3 && ESP.ALL_PINS.filter((p) => p.type === 'P').length === 2, 'three GND and two power pins');
  // ESP-IDF GPIO summary table: ADC and RTC numbers.
  const ADC = { 0: 'ADC2_CH1', 2: 'ADC2_CH2', 4: 'ADC2_CH0', 12: 'ADC2_CH5', 13: 'ADC2_CH4', 14: 'ADC2_CH6', 15: 'ADC2_CH3', 25: 'ADC2_CH8', 26: 'ADC2_CH9', 27: 'ADC2_CH7', 32: 'ADC1_CH4', 33: 'ADC1_CH5', 34: 'ADC1_CH6', 35: 'ADC1_CH7', 36: 'ADC1_CH0', 39: 'ADC1_CH3' };
  const RTC = { 0: 11, 2: 12, 4: 10, 12: 15, 13: 14, 14: 16, 15: 13, 25: 6, 26: 7, 27: 17, 32: 9, 33: 8, 34: 4, 35: 5, 36: 0, 39: 3 };
  for (const x of ESP.GPIOS) {
    is(x.adc === (ADC[x.gpio] || ''), `GPIO${x.gpio} ADC ${ADC[x.gpio] || 'none'}`);
    is(x.rtc === (RTC[x.gpio] !== undefined ? `RTC_GPIO${RTC[x.gpio]}` : ''), `GPIO${x.gpio} RTC number`);
    is(!x.adc || ESP.ALL_PINS.find((p) => p.gpio === x.gpio).fn.includes(x.adc), `GPIO${x.gpio} ADC agrees with the board guide`);
    is(!x.touch || ESP.ALL_PINS.find((p) => p.gpio === x.gpio).fn.includes(x.touch), `GPIO${x.gpio} touch agrees with the board guide`);
    is(x.why && x.why.length > 10 && ESP.RATINGS[x.rating] && x.rating !== 'power', `GPIO${x.gpio} rated with a reason`);
  }
  const set = (f) => ESP.GPIOS.filter(f).map((x) => x.gpio).join();
  is(set((x) => x.adcUnit === 1) === '32,33,34,35,36,39' && set((x) => x.adcUnit === 2) === '0,2,4,12,13,14,15,25,26,27', 'ADC1 on GPIO32 to 39, ADC2 on its 10 pins');
  is(set((x) => x.inputOnly) === '34,35,36,39' && ESP.GPIOS.filter((x) => x.inputOnly).every((x) => !x.output && x.rating === 'input'), 'GPIO34 to 39 input only');
  is(set((x) => x.strap) === '0,2,5,12,15' && Object.keys(ESP.STRAPS).join() === '0,2,5,12,15', 'strapping pins 0, 2, 5, 12, 15');
  is(ESP.STRAPS[0].pull === 'weak pull-up' && ESP.STRAPS[15].pull === 'weak pull-up' && [2, 5, 12].every((g) => ESP.STRAPS[g].pull === 'weak pull-down'), 'strapping pulls at reset');
  is(set((x) => x.flash) === '6,7,8,9,10,11' && ESP.GPIOS.filter((x) => x.flash).every((x) => x.rating === 'avoid'), 'GPIO6 to 11 flash, rated do not use');
  is(set((x) => x.touch) === '0,2,4,12,13,14,15,27,32,33' && ESP.gpio(4).touch === 'TOUCH_CH0' && ESP.gpio(32).touch === 'TOUCH_CH9' && ESP.gpio(33).touch === 'TOUCH_CH8', 'touch channels');
  is(set((x) => x.dac) === '25,26' && ESP.gpio(25).dac === 'DAC_1' && ESP.gpio(26).dac === 'DAC_2', 'DAC on GPIO25 and 26');
  is(ESP.gpio(1).uart0 === 'U0TXD' && ESP.gpio(3).uart0 === 'U0RXD', 'UART0 on GPIO1 and 3');
  is(set((x) => x.rating === 'safe') === '4,13,14,16,17,18,19,21,22,23,25,26,27,32,33' && set((x) => x.rating === 'caution') === '0,1,2,3,5,12,15', 'safe and caution sets');
  is(ESP.ALL_PINS.every((p) => (p.gpio === null) === ['P', 'G'].includes(p.type) || p.name === 'EN') && ESP.ALL_PINS.filter((p) => p.gpio === null).every((p) => ESP.pinRating(p) === 'power'), 'non GPIO pins rated power');
  // Filters.
  for (const f of ESP.FILTERS) { const g = ESP.filterGpios(f.id); is(g.length > 0 && ESP.filterPins(f.id).length === g.length, `filter ${f.id} lights ${g.length} pins`); }
  is(ESP.filterGpios('zzz').length === 0 && ESP.filterPins('').length === 0, 'unknown filter lights nothing');
  // Picker rules.
  for (const need of ESP.NEEDS) for (const wifi of [true, false]) {
    const r = ESP.pick(need.id, { wifi });
    is(r && r.pins.length > 0 && r.tip, `${need.id} (Wi-Fi ${wifi}) gives pins and a tip`);
    for (const p of r.pins) {
      const x = ESP.gpio(p.gpio);
      is(!x.flash && !x.uart0 && x.rating !== 'avoid', `${need.id} never offers flash or UART0 pin GPIO${p.gpio}`);
      if (['output', 'i2c', 'dac'].includes(need.id)) is(!x.inputOnly && x.rating === 'safe', `${need.id} never offers input only or unsafe GPIO${p.gpio}`);
      if (need.id === 'analog') is(x.adc && (!wifi || x.adcUnit === 1) && !x.strap, `analog (Wi-Fi ${wifi}) GPIO${p.gpio} is ADC1, or ADC2 only with Wi-Fi off`);
      if (need.id === 'touch') is(x.touch && !x.strap, `touch GPIO${p.gpio}`);
      if (need.id === 'wake') is(x.rtc && !x.strap, `wake GPIO${p.gpio} is RTC`);
      is(p.note && !/undefined|NaN/.test(p.note) && p.hdr === x.hdr && p.no === x.no, `${need.id} GPIO${p.gpio} note and header position`);
    }
  }
  is(ESP.pick('analog', { wifi: true }).pins.map((p) => p.gpio).join() === '32,33,34,35,36,39' && ESP.pick('analog', { wifi: false }).pins.length === 12, 'analog picks with and without Wi-Fi');
  is(ESP.pick('output').pins[0].gpio === 18 && ESP.pick('dac').pins.map((p) => p.gpio).join() === '25,26' && ESP.pick('touch').pins.map((p) => p.gpio).join() === '4,13,14,27,32,33', 'output, DAC and touch picks');
  is(ESP.pick('zzz') === null && ESP.pick('') === null, 'unknown need');
  // ADC helpers and the worked example: 5 V through 15 kΩ over 10 kΩ gives 2.000 V, 200 µA, 12 dB.
  const ex = ESP.divider(5, 15e3, 10e3);
  is(Math.abs(ex.vout - 2) < 1e-12 && Math.abs(ex.current - 2e-4) < 1e-15 && ex.atten.db === 12 && ex.atten.lo === 150 && ex.atten.hi === 2450, 'divider example 2.000 V at 12 dB');
  is(Math.abs(0.15 / ex.ratio - 0.375) < 1e-12, 'lowest measurable sensor voltage 375 mV');
  is(ESP.ATTEN.map((a) => `${a.db}:${a.lo}-${a.hi}`).join() === '0:100-950,2.5:100-1250,6:150-1750,12:150-2450' && ESP.ADC_MAX_RAW === 4095, 'attenuation ranges from ESP-IDF');
  is(ESP.bestAtten(950).db === 0 && ESP.bestAtten(951).db === 2.5 && ESP.bestAtten(1750).db === 6 && ESP.bestAtten(2450).db === 12 && ESP.bestAtten(2451) === null, 'best attenuation at the range edges');
  is(ESP.bestAtten(0) === null && ESP.bestAtten(-5) === null && ESP.bestAtten(NaN) === null && ESP.bestAtten(Infinity) === null, 'best attenuation refuses bad values');
  is(ESP.divider(5, 0, 1) === null && ESP.divider(0, 1, 1) === null && ESP.divider(NaN, 1, 1) === null && ESP.divider(5, 1, Infinity) === null, 'divider refuses bad values');
  is(ESP.divider(12, 47e3, 10e3).atten.db === 12 && ESP.divider(3.3, 1e3, 1e3).atten.db === 6 && ESP.divider(30, 1, 1).atten === null, 'divider picks a range or none');
  // Function cards.
  for (const p of ESP.ALL_PINS) { const c = ESP.pinInfo(p); is(c && c.title && c.why && c.rows.length >= 2 && c.rows.every(([k, v]) => k && v && !/undefined|NaN|\[object/.test(k + v)), `${p.id} card`); }
  is(ESP.pinInfo(null) === null && ESP.pinInfo(ESP.pinById('j3-14')).rows.some(([k]) => k === 'At reset'), 'card for a missing pin and a strapping pin');
  // Hash.
  const H = (s) => ESP.parseHash('#' + ESP.makeHash(s));
  is(H({ gpio: 32, need: 'analog', wifi: false }).gpio === 32 && H({ gpio: 32, need: 'analog', wifi: false }).wifi === false && H({ f: 'touch' }).f === 'touch' && ESP.makeHash({}) === '', 'hash round trip');
  is(H({ pin: 'J2-1' }).pin === 'J2-1' && H({ pin: 'J2-7' }).pin === '' && H({ gpio: 0 }).gpio === 0 && ESP.selectedPin(H({ gpio: 0 })).id === 'J3-14', 'hash for power pins and GPIO0');
  is(ESP.parseHash('#gpio=20').gpio === null && ESP.parseHash('#gpio=abc').gpio === null && ESP.parseHash('#f=x&need=y').f === '' && ESP.parseHash('#need=y').need === '' && ESP.parseHash('').wifi === true, 'hash refuses bad values');
  for (const x of ESP.GPIOS) is(ESP.selectedPin(ESP.parseHash('#' + ESP.makeHash({ gpio: x.gpio }))).gpio === x.gpio, `hash round trip GPIO${x.gpio}`);
  // Drawing.
  const s = ESP.svg();
  is(s.startsWith('<svg ') && s.endsWith('</svg>') && !/NaN|undefined|null|Infinity|\[object/.test(s) && (s.match(/<title>/g) || []).length === 1, 'board svg is clean');
  is(ESP.ALL_PINS.every((p) => s.includes(`>${p.name}`)) && (s.match(/<circle /g) || []).length === 38 + Object.keys(ESP.RATINGS).length, 'every pin drawn once with the key');
  const [, W, Ht] = s.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number);
  is([...s.matchAll(/<text x="([\d.]+)" y="([\d.]+)"/g)].every((m) => +m[1] > 10 && +m[1] < W - 10 && +m[2] > 10 && +m[2] < Ht), 'labels inside the drawing');
  // The page.
  const page = espRead('src/tool-pages/esp32-pinout.astro', 'utf8'), comp = espRead('src/components/tools/ESP32PinoutTool.astro', 'utf8');
  const tries = [...page.matchAll(/data-try href="#([^"]+)"/g)];
  is(tries.length >= 3, 'three or more Try it links');
  for (const m of tries) { const st = ESP.parseHash(m[1]), q = new URLSearchParams(m[1]); is((!q.get('gpio') || st.gpio !== null) && (!q.get('f') || st.f) && (!q.get('need') || st.need), `Try it link #${m[1]} opens something`); }
  is(ESP.parseHash('#need=analog&gpio=32').gpio === ESP.pick('analog').pins[0].gpio, 'Try it analog link opens the picker answer');
  const dash = /[–—]|[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  is(!dash.test(page) && !dash.test(comp) && !/[–—]/.test(espRead('src/sim/esp32-pinout.js', 'utf8')), 'page, component and engine have no en or em dash or emoji');
  is(comp.includes('data-print') && comp.includes('ZentaCircuits.com · Free to print and share') && page.includes('/downloads/esp32-pinout.pdf'), 'printable block, footer and PDF link');
  console.log(`${bad ? 'FAIL' : 'PASS'}  ESP32 pinout: J2 and J3 checked pin by pin against the DevKitC V4 guide, ADC1 and ADC2, RTC, touch, strapping, input only and flash pins, ratings, picker rules, divider example, hash and drawing, ${n} checks`);
  if (bad) { console.error('ESP32 pinout tests failed.'); process.exit(1); }
}

// Circuit simulator engine: every reference case against ngspice (scripts/circuit-ref.json), plus analytic checks.
{
  const { Circuit, CircuitError } = await import('../src/sim/circuit/engine.js');
  const { CASES } = await import('./circuit-cases.mjs');
  const { readFileSync } = await import('node:fs');
  const REF = JSON.parse(readFileSync(new URL('./circuit-ref.json', import.meta.url), 'utf8'));
  const TOL = 0.5; // percent of the signal's peak
  let bad = 0, n = 0;
  const fail = (m) => { bad++; console.log(`FAIL  ${m}`); };
  const interp = (t, ys, x) => { let lo = 0, hi = t.length - 1; if (x <= t[0]) return ys[0]; if (x >= t[hi]) return ys[hi]; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (t[m] <= x) lo = m; else hi = m; } const f = (x - t[lo]) / (t[hi] - t[lo]); return ys[lo] + f * (ys[hi] - ys[lo]); };
  for (const c of CASES) {
    const ref = REF.cases[c.name];
    if (!ref) { fail(`${c.name}: no ngspice reference, run node scripts/circuit-ref.mjs`); continue; }
    const ck = new Circuit(structuredClone(c.parts));
    let worst = 0, worstP = '';
    if (c.a.type === 'op') {
      ck.op();
      for (const p of c.probes) { const a = ck.probe(p), b = ref.data[p][0]; const e = (100 * Math.abs(a - b)) / Math.max(Math.abs(b), 1e-9); if (e > worst) { worst = e; worstP = `${p} ${a.toPrecision(6)} vs ${b.toPrecision(6)}`; } }
      if (ck.kclError() > 1e-6 || ck.powerBalance() > 1e-6) fail(`${c.name}: KCL ${ck.kclError()} or power balance ${ck.powerBalance()} off`);
    } else if (c.a.type === 'dc') {
      const vals = ref.x.length > 1 ? ref.x : [c.a.start];
      const r = ck.dcSweep(c.a.src, vals, c.probes);
      for (const p of c.probes) {
        const ys = ref.data[p], peak = Math.max(...ys.map(Math.abs), 1e-12);
        ys.forEach((y, j) => { const e = (100 * Math.abs(r.data[p][j] - y)) / peak; if (e > worst) { worst = e; worstP = `${p} at ${vals[j]}`; } });
      }
    } else if (c.a.type === 'tran') {
      const r = ck.tran({ ...c.a, probes: c.probes });
      // Skip the exact instants of waveform corners, where a current genuinely jumps and has two valid values.
      const { waveCorners } = await import('../src/sim/circuit/engine.js');
      const corners = c.parts.flatMap((p) => (p.wave ? waveCorners(p.wave, c.a.tstop) : [])).concat(c.a.uic ? [0] : []);
      for (const p of c.probes) {
        const ys = ref.data[p], peak = Math.max(...ys.map(Math.abs), 1e-12);
        ref.x.forEach((t, j) => {
          if (corners.some((k) => Math.abs(t - k) < 1.5 * c.a.h)) return;
          const e = (100 * Math.abs(interp(r.t, r.data[p], t) - ys[j])) / peak;
          if (e > worst) { worst = e; worstP = `${p} at ${t.toExponential(3)} s`; }
        });
      }
      if (ck.kclError() > 1e-6 || ck.powerBalance() > 1e-6) fail(`${c.name}: KCL ${ck.kclError()} or power balance ${ck.powerBalance()} off at the end`);
    } else {
      const r = ck.ac(ref.x, c.probes);
      for (const p of c.probes) {
        const R = ref.data[p], mags = R.re.map((v, j) => Math.hypot(v, R.im[j]));
        r.f.forEach((f, j) => {
          const e = (100 * Math.hypot(r.data[p].re[j] - R.re[j], r.data[p].im[j] - R.im[j])) / Math.max(mags[j], 1e-3 * Math.max(...mags));
          if (e > worst) { worst = e; worstP = `${p} at ${f.toPrecision(4)} Hz`; }
        });
      }
    }
    n++;
    if (worst > (c.tol ?? TOL)) fail(`${c.name}: ${worst.toFixed(4)}% from ngspice (${worstP})`);
    else console.log(`PASS  Circuit vs ngspice: ${c.name}  max error ${worst.toFixed(4)}%`);
  }
  // Analytic checks: switch events, fuse, waveform corners, error messages.
  const near = (a, b, tol, m) => { n++; if (Math.abs(a - b) > tol * Math.max(Math.abs(b), 1e-12)) fail(`${m}: got ${a}, expected ${b}`); };
  {
    const ck = new Circuit([{ type: 'V', id: 'V1', n: ['in', '0'], wave: 5 }, { type: 'SW', id: 'S1', n: ['in', 'x'], closed: true }, { type: 'R', id: 'R1', n: ['x', 'out'], value: 1000 },
      { type: 'C', id: 'C1', n: ['out', '0'], value: 1e-6 }, { type: 'R', id: 'R2', n: ['out', '0'], value: 1000 }]);
    const r = ck.tran({ tstop: 4e-3, h: 1e-6, probes: ['v(out)'], events: [{ t: 1e-3, apply: (k) => k.set('S1', { closed: false }) }] });
    near(r.data['v(out)'][1000], 2.5, 1e-6, 'Switch: steady state before opening');
    near(r.data['v(out)'][2000], 2.5 * Math.exp(-1), 1e-3, 'Switch: discharge one time constant after opening');
    near(r.data['v(out)'][4000], 2.5 * Math.exp(-3), 2e-3, 'Switch: discharge three time constants after opening');
  }
  {
    const ck = new Circuit([{ type: 'V', id: 'V1', n: ['a', '0'], wave: 12 }, { type: 'FUSE', id: 'F1', n: ['a', 'b'], value: 0.01, rating: 0.5 }, { type: 'R', id: 'R1', n: ['b', '0'], value: 10 }]);
    ck.start(); ck.step(1e-6);
    n++; if (!ck.byId.get('F1').blown || Math.abs(ck.current('R1')) > 1e-9) fail('Fuse rated 0.5 A should blow at 1.2 A');
  }
  {
    const ck = new Circuit([{ type: 'V', id: 'V1', n: ['a', '0'], wave: 12 }, { type: 'FUSE', id: 'F1', n: ['a', 'b'], value: 0.01, rating: 2 }, { type: 'R', id: 'R1', n: ['b', '0'], value: 10 }]);
    ck.start(); ck.step(1e-6);
    n++; if (ck.byId.get('F1').blown) fail('Fuse rated 2 A must not blow at 1.2 A');
  }
  const mustFail = [
    ['Two voltage sources in parallel', [{ type: 'V', id: 'V1', n: ['a', '0'], wave: 1 }, { type: 'V', id: 'V2', n: ['a', '0'], wave: 2 }], /short circuit/],
    ['Part with no ground', [{ type: 'V', id: 'V1', n: ['a', '0'], wave: 1 }, { type: 'R', id: 'R1', n: ['a', '0'], value: 1 }, { type: 'R', id: 'R2', n: ['x', 'y'], value: 1 }], /not connected to ground/],
    ['Shorted source', [{ type: 'V', id: 'V1', n: ['a', 'a'], wave: 1 }, { type: 'R', id: 'R1', n: ['a', '0'], value: 1 }], /shorted/],
    ['Inductor across a voltage source at DC', [{ type: 'V', id: 'V1', n: ['a', '0'], wave: 1 }, { type: 'L', id: 'L1', n: ['a', '0'], value: 1e-3 }], /no unique DC solution/],
    ['Zero resistance', [{ type: 'V', id: 'V1', n: ['a', '0'], wave: 1 }, { type: 'R', id: 'R1', n: ['a', '0'], value: 0 }], /above zero/],
  ];
  for (const [name, parts, re] of mustFail) {
    n++;
    try { new Circuit(parts).op(); fail(`${name}: should give an error`); }
    catch (e) { if (!(e instanceof CircuitError) || !re.test(e.message)) fail(`${name}: wrong error "${e.message}"`); }
  }
  // Floating transformer secondary feeding a bridge (ngspice gives up on this one at tight tolerances): it must finish,
  // with the output peak near 12 V minus two diode drops and the ripple of a 470 ohm load on 220 uF.
  {
    const { LIBRARY: L } = await import('../src/sim/circuit/models.js');
    const d = L.diode['1N4007'];
    const ck = new Circuit([{ type: 'V', id: 'V1', n: ['a', 'b'], wave: { kind: 'sine', offset: 0, amp: 12, freq: 50, phase: 0 } }, { type: 'R', id: 'Rg', n: ['b', '0'], value: 1e6 },
      { type: 'D', id: 'D1', n: ['a', 'p'], model: d }, { type: 'D', id: 'D2', n: ['b', 'p'], model: d }, { type: 'D', id: 'D3', n: ['m', 'a'], model: d }, { type: 'D', id: 'D4', n: ['m', 'b'], model: d },
      { type: 'C', id: 'C1', n: ['p', 'm'], value: 220e-6 }, { type: 'R', id: 'RL', n: ['p', 'm'], value: 470 }]);
    const t0 = Date.now(), r = ck.tran({ tstop: 0.1, h: 1e-5, uic: true, probes: ['v(p,m)'] }), y = r.data['v(p,m)'].slice(8000);
    const peak = Math.max(...y), low = Math.min(...y);
    n++; if (Date.now() - t0 > 20000 || peak < 10.0 || peak > 11.0 || peak - low < 0.6 || peak - low > 1.3) fail(`Floating bridge: peak ${peak.toFixed(3)} V, ripple ${(peak - low).toFixed(3)} V, ${Date.now() - t0} ms`);
  }
  // Datasheet level checks of the part library (independent of ngspice).
  {
    const { LIBRARY: L } = await import('../src/sim/circuit/models.js');
    for (const [colour, vf] of [['Red', 2.0], ['Yellow', 2.1], ['Green', 2.2], ['Blue', 3.1], ['White', 3.2]]) {
      const ck = new Circuit([{ type: 'I', id: 'I1', n: ['0', 'a'], wave: 0.02 }, { type: 'D', id: 'D1', n: ['a', '0'], model: L.led[colour] }]);
      ck.op(); near(ck.nodeV('a'), vf, 0.005, `${colour} LED forward voltage at 20 mA`);
    }
    { const ck = new Circuit([{ type: 'I', id: 'I1', n: ['0', 'k'], wave: 0.001 }, { type: 'D', id: 'Z1', n: ['0', 'k'], model: L.zener['1N4733A 5.1 V'] }]); ck.op(); near(ck.nodeV('k'), 5.1, 0.01, 'Zener 5.1 V at its 1 mA test current'); }
    // 741: slew rate 0.5 V/us on a follower, gain bandwidth 1 MHz (gain 101 falls 3 dB near 9.9 kHz)
    {
      const ck = new Circuit([{ type: 'V', id: 'V1', n: ['in', '0'], wave: { kind: 'pulse', v1: 0, v2: 5, delay: 1e-6, rise: 1e-9, fall: 1e-9, width: 1, period: 0 } }, { type: 'OA', id: 'U1', n: ['in', 'out', 'out'], model: L.opamp['741'] }]);
      const r = ck.tran({ tstop: 12e-6, h: 1e-8, probes: ['v(out)'] }), y = r.data['v(out)'];
      const at = (v) => r.t[y.findIndex((q) => q >= v)];
      near((3.5 - 1.5) / (at(3.5) - at(1.5)), 0.5e6, 0.02, '741 slew rate (V/s)');
    }
    {
      const ck = new Circuit([{ type: 'V', id: 'V1', n: ['in', '0'], wave: 0, ac: 1 }, { type: 'R', id: 'R1', n: ['m', '0'], value: 100 }, { type: 'R', id: 'R2', n: ['m', 'out'], value: 10000 }, { type: 'OA', id: 'U1', n: ['in', 'm', 'out'], model: L.opamp['741'] }]);
      const fs = Array.from({ length: 400 }, (_, i) => 1000 * 10 ** (i / 200)), a = ck.ac(fs, ['v(out)']), g = fs.map((_, i) => Math.hypot(a.data['v(out)'].re[i], a.data['v(out)'].im[i]));
      near(fs[g.findIndex((q) => q < g[0] / Math.SQRT2)], 1e6 / 101, 0.03, '741 closed loop bandwidth at gain 101 (Hz)');
    }
    // KCL and power balance at every step of a rectifier run (nonlinear)
    {
      const ck = new Circuit([{ type: 'V', id: 'V1', n: ['a', '0'], wave: { kind: 'sine', offset: 0, amp: 12, freq: 50, phase: 0 } }, { type: 'D', id: 'D1', n: ['a', 'o'], model: L.diode['1N4007'] }, { type: 'C', id: 'C1', n: ['o', '0'], value: 470e-6 }, { type: 'R', id: 'RL', n: ['o', '0'], value: 1000 }]);
      ck.start({ uic: true });
      let wk = 0, wp = 0;
      for (let j = 0; j < 2000; j++) { ck.advance(2e-5); wk = Math.max(wk, ck.kclError()); wp = Math.max(wp, ck.powerBalance()); }
      n++; if (wk > 1e-5 || wp > 1e-5) fail(`Rectifier run: KCL ${wk} or power balance ${wp} off`);
    }
  }
  // Two closed switches in parallel are fine (no singular matrix).
  { n++; const ck = new Circuit([{ type: 'V', id: 'V1', n: ['a', '0'], wave: 3 }, { type: 'SW', id: 'S1', n: ['a', 'b'], closed: true }, { type: 'SW', id: 'S2', n: ['a', 'b'], closed: true }, { type: 'R', id: 'R1', n: ['b', '0'], value: 100 }]); ck.op(); if (Math.abs(ck.nodeV('b') - 3) > 1e-6) fail('Parallel closed switches'); }
  // Every step of a long run keeps KCL and the power balance.
  {
    const ck = new Circuit(structuredClone(CASES.find((c) => c.name === 'Transformer step down, resistive load').parts));
    ck.start({ uic: true });
    let worstK = 0, worstP = 0;
    for (let j = 0; j < 4000; j++) { ck.step(5e-6); worstK = Math.max(worstK, ck.kclError()); worstP = Math.max(worstP, ck.powerBalance()); }
    n++; if (worstK > 1e-6 || worstP > 1e-6) fail(`KCL ${worstK} or power balance ${worstP} drifted during a run`);
  }
  console.log(`${bad ? 'FAIL' : 'PASS'}  Circuit simulator engine: ${CASES.length} ngspice cases and ${n - CASES.length} analytic checks`);
  if (bad) { console.error('Circuit engine tests failed.'); process.exit(1); }
}

// Circuit editor: netlist extraction from the schematic (wires, T junctions, crossings, ground, rotation) and examples.
{
  const S = await import('../src/sim/circuit/schematic.js');
  const { Circuit } = await import('../src/sim/circuit/engine.js');
  let bad = 0, n = 0;
  const ok = (c, m) => { n++; if (!c) { bad++; console.log(`FAIL  Editor: ${m}`); } };
  const R = (id, x, y, rot = 0) => ({ ...S.newPart('R', x, y), id, rot });
  // rotation: a resistor at (5,5) turned 90 degrees has pins at (5,3) and (5,7)
  ok(JSON.stringify(S.pinPoints(R('R1', 5, 5, 1))) === '[[5,3],[5,7]]', 'rotated pins');
  ok(JSON.stringify(S.pinPoints({ ...S.newPart('NPN', 0, 0), flip: true })) === '[[-1,-2],[2,0],[-1,2]]', 'flipped transistor pins');
  // T junction: a wire ending in the middle of another wire joins it; crossing wires do not
  {
    const nl = S.netlist({ parts: [R('R1', 0, 0), R('R2', 10, 0), { ...S.newPart('GND', 4, 6), id: 'G1' }],
      wires: [[2, 0, 8, 0], [4, 0, 4, 6], [6, -3, 6, 3]] });
    ok(nl.pinNodes.R1[1] === nl.pinNodes.R2[0] && nl.pinNodes.R1[1] === '0', 'T junction joins and ground names the node 0');
    ok(!nl.junctions.some(([x, y]) => x === 6 && y === 0), 'crossing wire is not a junction');
  }
  {
    const nl = S.netlist({ parts: [R('R1', 0, 0), R('R2', 0, 4)], wires: [[2, -3, 2, 7]] });
    ok(nl.pinNodes.R1[1] === nl.pinNodes.R2[1], 'pins lying on a wire join it');
    ok(nl.pinNodes.R1[0] !== nl.pinNodes.R2[0] && nl.dangling.length === 2, 'unconnected pins are reported');
  }
  // every example converts, has no loose pins and solves
  for (const [name, ex] of Object.entries(S.EXAMPLES)) {
    const nl = S.netlist(ex);
    ok(!nl.dangling.length, `${name}: no loose pins`);
    try { new Circuit(nl.parts).op(); ok(true, ''); } catch (e) { ok(false, `${name}: ${e.message}`); }
  }
  { const nl = S.netlist(S.EXAMPLES['LED with a resistor']), c = new Circuit(nl.parts); c.op(); ok(Math.abs(c.current('D1') - (9 - 2.0) / 330) < 0.001, 'LED example current near 21 mA'); }
  // every catalogue part can be placed and converted
  for (const type of Object.keys(S.CATALOGUE)) { const p = S.newPart(type, 0, 0); ok(typeof S.CATALOGUE[type].draw(p) === 'string' && S.netlist({ parts: [p], wires: [] }).parts.length >= 0, `${type} places`); }
  // Current dots: wire currents must balance at every point (Kirchhoff) in DC and in time, and match the part currents.
  const flowCheck = (name, doc, c, nl) => {
    const fl = S.wireFlows(doc, nl, c.pinCurrents()), bal = new Map(), add = (k, v) => bal.set(k, (bal.get(k) || 0) + v);
    for (const e of fl) { add(S.key(...e.a), -e.i); add(S.key(...e.b), e.i); }
    const pc = c.pinCurrents(), roots = new Set(doc.parts.filter((p) => p.type === 'GND').map((p) => S.key(...S.pinPoints(p)[0])));
    doc.parts.forEach((p) => { if (p.type === 'GND') return; const ns = nl.pinNodes[p.id]; S.pinPoints(p).forEach((q, j) => add(S.key(...q), -(pc.get(`${p.id}|${ns[j]}`) || 0) / ns.filter((m) => m === ns[j]).length)); });
    const big = Math.max(1e-6, ...fl.map((e) => Math.abs(e.i)));
    let worst = 0; for (const [k, v] of bal) if (!roots.has(k)) worst = Math.max(worst, Math.abs(v));
    ok(worst < 1e-9 * big + 1e-12, `${name}: wire currents balance (worst ${worst.toExponential(2)} A)`);
    return fl;
  };
  for (const [name, doc] of Object.entries(S.EXAMPLES)) {
    const nl = S.netlist(doc), c = new Circuit(nl.parts); c.op(); flowCheck(`${name} DC`, doc, c, nl);
    if (S.isDynamic(doc)) { const c2 = new Circuit(S.netlist(doc).parts); c2.start({ uic: true }); for (let k = 0; k < 7; k++) { c2.advance(S.autoTimeDiv(doc) / 3); flowCheck(`${name} t${k}`, doc, c2, nl); } }
  }
  { const doc = S.EXAMPLES['LED with a resistor'], nl = S.netlist(doc), c = new Circuit(nl.parts); c.op();
    const fl = S.wireFlows(doc, nl, c.pinCurrents()), led = c.current('D1');
    ok(fl.filter((e) => Math.abs(e.i) > 1e-6).every((e) => Math.abs(Math.abs(e.i) - led) < 1e-9), 'LED loop: every wire carries the LED current');
    ok(fl.find((e) => S.key(...e.a) === '0,2').i > 0, 'LED loop: current leaves the battery + terminal'); }
  // scope helpers
  ok(S.autoTimeDiv(S.EXAMPLES['Half wave rectifier']) === 0.01 && S.autoTimeDiv(S.EXAMPLES['RC charging']) === 0.5, 'scope time base suits 50 Hz and a 1 s time constant');
  ok(S.autoProbes(S.EXAMPLES['RC charging']).B.id === 'C1', 'scope channel B defaults to the capacitor');
  console.log(`${bad ? 'FAIL' : 'PASS'}  Circuit editor: ${n} netlist, example and current flow checks`);
  if (bad) process.exit(1);
}

// Control lab (PID): exact closed forms at typical, small and large values, then a corner sweep over every slider.
{
  const C = await import('../src/sim/control.js');
  const D = C.DEFAULTS;
  let bad = 0, n = 0;
  const ok = (c, m) => { n++; if (!c) { bad++; console.log(`FAIL  Control: ${m}`); } };
  const close = (a, b, tol) => Math.abs(a - b) <= tol * Math.max(1e-12, Math.abs(b));
  // First order plant, P control: y(t) = yf (1 − e^(−t/τcl)), τcl = τ / (1 + Kp K), at every sample of the run.
  for (const [Kp, K, tau1, R] of [[2, 1, 10, 10], [0.1, 0.5, 0.5, 1], [50, 5, 50, 50]]) {
    const p = { ...D, plant: 'first', mode: 'p', Kp, K, tau1, R }, s = C.simulate(p), KL = Kp * K, tc = tau1 / (1 + KL), yf = (R * KL) / (1 + KL);
    const worst = Math.max(...s.rec.t.map((t, i) => Math.abs(s.rec.y[i] - yf * (1 - Math.exp(-t / tc)))));
    ok(worst < 1e-9 * R, `first order P (Kp ${Kp}, K ${K}, τ ${tau1}): waveform off by ${worst}`);
    const m = C.metrics(p);
    ok(close(m.t63, tc, 1e-6) && close(m.rise, tc * Math.log(9), 1e-6) && close(m.yf, yf, 1e-9), `first order P (Kp ${Kp}): τcl, rise time or final value`);
  }
  // Second order plant, P control: standard second order loop, exact waveform, overshoot and peak time.
  for (const [Kp, K, tau1, tau2] of [[10, 1, 10, 1], [0.5, 1, 1, 1], [50, 5, 50, 0.1], [3, 2, 0.5, 0.2]]) {
    const p = { ...D, plant: 'second', mode: 'p', Kp, K, tau1, tau2 }, KL = Kp * K;
    const wn = Math.sqrt((1 + KL) / (tau1 * tau2)), z = (tau1 + tau2) / (2 * Math.sqrt(tau1 * tau2 * (1 + KL))), yf = (p.R * KL) / (1 + KL);
    const s = C.simulate(p), m = C.metrics(p);
    if (z < 1) {
      const wd = wn * Math.sqrt(1 - z * z), yt = (t) => yf * (1 - Math.exp(-z * wn * t) * (Math.cos(wd * t) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * t)));
      const worst = Math.max(...s.rec.t.map((t, i) => Math.abs(s.rec.y[i] - yt(t))));
      ok(worst < 1e-9 * p.R, `second order P (Kp ${Kp}): waveform off by ${worst}`);
      const os = 100 * Math.exp((-z * Math.PI) / Math.sqrt(1 - z * z)), tp = Math.PI / wd;
      ok(Math.abs(m.os - os) < 1e-6 && close(m.tp, tp, 1e-6), `second order P (Kp ${Kp}, ζ ${z.toFixed(3)}): overshoot ${m.os} vs ${os}, peak time ${m.tp} vs ${tp}`);
    } else ok(m.os < 1e-6, `second order P (Kp ${Kp}, ζ ${z.toFixed(3)}): no overshoot when ζ ≥ 1`);
  }
  // Integral action: zero steady state error and integrator final value R / (K Ki), with and without a load step.
  for (const [plant, mode, Kp, Ki, Kd, K] of [['first', 'pi', 1, 0.2, 0, 1], ['second', 'pi', 0.5, 0.05, 0, 2], ['lag', 'pid', 2, 0.2, 5, 1], ['first', 'pi', 0.1, 0.005, 0, 0.5], ['lag', 'pid', 1, 0.05, 2, 5]]) {
    const p = { ...D, plant, mode, Kp, Ki, Kd, K }, m = C.metrics(p);
    ok(m.stable && Math.abs(m.ess) < 1e-6 * p.R && close(m.xiF, p.R / (K * Ki), 1e-6), `${plant} ${mode}: e_ss ${m.ess}, integrator ${m.xiF} vs ${p.R / (K * Ki)}`);
    const d = C.distMetrics({ ...p, dist: true, dsize: 20 });
    ok(close(d.yf, p.R, 1e-6), `${plant} ${mode}: output returns to R after a load step (${d.yf})`);
  }
  // Without integral action a load step leaves an offset: y = (Kp K R + K d) / (1 + Kp K).
  { const p = { ...D, plant: 'second', mode: 'pd', Kp: 3, Kd: 1, K: 2, dist: true, dsize: -20 }, d = C.distMetrics(p); ok(close(d.yf, (6 * 10 + 2 * -20) / 7, 1e-6), `PD load step offset ${d.yf}`); }
  // Derivative kick: u(0+) = Kp R (1 + N) on the error, Kp R on the measurement.
  { const p = { ...D, mode: 'pid' }, a = C.simulate(p).rec.u[0], b = C.simulate({ ...p, dmeas: true }).rec.u[0]; ok(close(a, p.Kp * p.R * 11, 1e-12) && close(b, p.Kp * p.R, 1e-12), `derivative kick ${a}, on measurement ${b}`); }
  // Ultimate gain of the lag plant: Routh flips exactly at Ku, and at Ku the loop oscillates with period Pu.
  for (const [K, tau1, tau2] of [[1, 10, 1], [5, 0.5, 0.1], [0.5, 50, 5]]) {
    const p = { ...D, plant: 'lag', mode: 'p', K, tau1, tau2 }, u = C.ultimate(p);
    ok(C.analyse({ ...p, Kp: u.Ku * 0.999 }).stable && !C.analyse({ ...p, Kp: u.Ku * 1.001 }).stable, `lag plant K ${K}: Routh boundary at Ku ${u.Ku}`);
    const s = C.simulate({ ...p, Kp: u.Ku }, { N: 40000, T: 20 * u.Pu }), y = s.rec.y, yf = (u.Ku * K * p.R) / (1 + u.Ku * K), up = [];
    for (let i = 20000; i < y.length - 1; i++) if (y[i] < yf && y[i + 1] >= yf) up.push(s.rec.t[i] + (s.rec.t[i + 1] - s.rec.t[i]) * (yf - y[i]) / (y[i + 1] - y[i]));
    const per = (up[up.length - 1] - up[0]) / (up.length - 1);
    ok(close(per, u.Pu, 1e-4), `lag plant K ${K}: oscillation period ${per} vs Pu ${u.Pu}`);
  }
  // Corner sweep: every slider at both ends in every mode and plant. Outputs finite and bounded, stability flag
  // consistent with the pole real parts, every theory row passes.
  const ends = (l) => [l[0], l[l.length - 1]];
  let corners = 0;
  for (const plant of Object.keys(C.PLANTS)) for (const mode of Object.keys(C.MODES)) for (const Kp of ends(C.KPS)) for (const Ki of ends(C.KIS)) for (const Kd of ends(C.KDS))
    for (const K of ends(C.KS)) for (const tau1 of ends(C.TAU1S)) for (const tau2 of ends(C.TAU2S)) for (const [dist, dmeas, R, dsize] of [[false, false, 1, 0], [true, true, 50, -50], [true, false, 50, 50]]) {
      const p = { ...D, plant, mode, Kp, Ki, Kd, K, tau1, tau2, dist, dmeas, R, dsize }; corners++;
      const a = C.accuracy(p), s = C.simulate(p), an = a.m.an, lim = 1e6 * 50;
      const finite = ['y', 'u', 'e'].every((k) => s.rec[k].every((v) => Number.isFinite(v) && Math.abs(v) < 2 * lim));
      const rhp = an.poles.some((q) => q[0] > 0);
      const fl = a.rows.filter((r) => !r.pass).map((r) => `${r.name} ${r.theory} vs ${r.sim}`);
      const mOk = !an.stable || [a.m.rise, a.m.settle, a.m.os, a.m.upk, a.m.yf].every(Number.isFinite);
      if (!finite || rhp === an.stable || fl.length || !mOk || (an.stable && s.diverged)) { bad++; if (bad < 10) console.log(`FAIL  Control corner ${JSON.stringify(p)}: finite ${finite}, stable ${an.stable}, ${fl.join('; ')}`); }
    }
  n += corners;
  console.log(`${bad ? 'FAIL' : 'PASS'}  Control lab: ${n - corners} closed form checks and ${corners} slider corners (P, PI, PD, PID on three plants)`);
  if (bad) process.exit(1);
}

// DC lab, GPIO mode: datasheet driver model, LED source and sink wiring, pull-up and pull-down inputs, pin limits.
{
  const G = await import('../src/sim/dc.js'), D = await import('../src/sim/diode.js');
  let n = 0, bad = 0;
  const ok = (c, msg) => { n++; if (!c) bad++; console.log(`${c ? 'PASS' : 'FAIL'}  DC GPIO ${msg}`); };
  const rel = (a, b) => Math.abs(a - b) / Math.max(Math.abs(b), 1e-30);
  const P = (x) => ({ ...G.GPIO_DEFAULTS, ...x });
  // Driver resistances straight from the datasheet levels.
  const avr = G.gpioChip(P({ chip: 'avr' })), rp4 = G.gpioChip(P({ chip: 'rp4' })), rp12 = G.gpioChip(P({ chip: 'rp12' }));
  ok(rel(avr.rh, 40) < 1e-12 && rel(avr.rl, 45) < 1e-12, 'ATmega328P RH 40 Ω, RL 45 Ω from VOH 4.2 V and VOL 0.9 V at 20 mA');
  ok(rel(rp4.rh, 170) < 1e-12 && rel(rp4.rl, 125) < 1e-12, 'RP2040 4 mA: RH 170 Ω, RL 125 Ω');
  ok(rel(rp12.rh, 0.68 / 0.012) < 1e-12 && rel(rp12.rl, 0.5 / 0.012) < 1e-12, 'RP2040 12 mA: RH 56.67 Ω, RL 41.67 Ω');
  // Accuracy cases: typical, small and large values. Every theory row must pass.
  const cases = [
    ['typical: ATmega328P, red LED, 220 Ω, sourcing', P({})],
    ['typical: ATmega328P, red LED, 330 Ω, sinking', P({ sub: 'sink', lvl: 'low', Rs: 330 })],
    ['small: RP2040 4 mA, blue LED, 10 kΩ', P({ chip: 'rp4', led: 'blue', Rs: 1e4 })],
    ['large: ATmega328P, red LED, 10 Ω (over 40 mA)', P({ Rs: 10 })],
    ['LED off: source wiring, pin LOW', P({ lvl: 'low' })],
    ['pull-up 10 kΩ, switch open', P({ sub: 'pullup' })],
    ['pull-up 10 kΩ, switch closed', P({ sub: 'pullup', closed: true })],
    ['pull-up 10 MΩ on RP2040 (weak)', P({ sub: 'pullup', chip: 'rp4', Rp: 1e7 })],
    ['pull-down 1 kΩ, switch closed', P({ sub: 'pulldown', Rp: 1000, closed: true })],
    ['mistake: output HIGH shorted by the switch', P({ sub: 'pullup', closed: true, clash: true })],
  ];
  for (const [name, p] of cases) for (const r of G.accuracy(p).rows) {
    console.log(`${r.pass ? 'PASS' : 'FAIL'}  DC GPIO ${name}  ${r.name}: theory ${r.theory.toPrecision(6)} ${r.unit}, sim ${r.sim.toPrecision(6)} ${r.unit}, error ${r.err.toExponential(2)}%`);
    n++; if (!r.pass) bad++;
  }
  // Independent checks written out here, not taken from the engine's theory().
  { const s = G.solve(P({ sub: 'pullup', closed: true })); ok(s.vPin === 0 && rel(s.iRp, 5 / 1e4) < 1e-12 && s.level === 'LOW', 'pull-up closed: Vpin 0, I = VDD / Rp = 500 µA, reads LOW'); }
  { const s = G.solve(P({ sub: 'pullup' })); ok(rel(s.vPin, 5 * 5.5e6 / (5.5e6 + 1e4)) < 1e-12 && s.level === 'HIGH', 'pull-up open: Vpin = VDD × Rleak / (Rleak + Rp), reads HIGH'); }
  { const s = G.solve(P({ sub: 'pullup', chip: 'rp4', Rp: 2.2e6 })); ok(s.level === 'NOT VALID' && s.vPin > 0.8 && s.vPin < 2, `RP2040, 2.2 MΩ pull-up with 1 µA worst leakage sits between VIL and VIH (${s.vPin.toFixed(3)} V)`); }
  { const s = G.solve(P({ sub: 'pullup', closed: true, clash: true })); ok(rel(s.iPin, 5 / 40) < 1e-9 && s.over, 'output HIGH into a closed switch: 125 mA, flagged over 40 mA'); }
  { // LED current by a separate bisection on the KVL residual.
    const m = D.model({ dev: 'led', led: 'red' }), rt = 40 + 220;
    let lo = 0, hi = 5 / rt; const f = (i) => 5 - i * rt - (m.a * Math.log1p(i / m.Is) + i * m.Rs);
    for (let k = 0; k < 200; k++) { const mid = (lo + hi) / 2; if (f(mid) > 0) lo = mid; else hi = mid; }
    const s = G.solve(P({})); ok(rel(s.iLed, lo) < 1e-9 && Math.abs(s.resid) < 1e-9, `red LED 220 Ω from ATmega328P: ${(s.iLed * 1e3).toFixed(3)} mA by two bisections, KVL residual ${s.resid.toExponential(1)} V`);
    ok(G.gpioTheory(P({})).est > s.iLed, 'the (VDD − Vf) / Rs estimate overstates the current (driver resistance ignored)');
  }
  // Corner sweep: every gpio control at its extremes. Outputs finite, currents bounded by VDD / R, KVL holds.
  let nc = 0, bc = 0;
  for (const chip of Object.keys(G.GPIO_CHIPS)) for (const led of G.GPIO_LEDS) for (const sub of ['src', 'sink', 'pullup', 'pulldown']) for (const lvl of ['high', 'low'])
    for (const closed of [false, true]) for (const clash of [false, true]) for (const Rs of [G.E12_RS[0], G.E12_RS.at(-1)]) for (const Rp of [G.E12_RP[0], G.E12_RP.at(-1)]) for (const rating of [0.125, 1]) {
      const p = P({ chip, led, sub, lvl, closed, clash, Rs, Rp, rating }); nc++;
      const a = G.accuracy(p), s = a.s, c = s.chip, V = c.vdd;
      let good = a.rows.every((r) => r.pass) && [s.vPin, s.iPin, s.iLed, s.iRp, s.pR].every(Number.isFinite) && s.vPin >= -1e-12 && s.vPin <= V * (1 + 1e-12);
      if (G.GPIO_OUT.includes(sub)) good &&= s.iLed >= 0 && s.iLed <= V / (s.rdrv + Rs) && Math.abs(s.resid) <= 1e-9 * V;
      else {
        const rmin = Math.min(Rp, clash ? (sub === 'pullup' ? c.rh : c.rl) : Infinity);
        good &&= s.iRp <= V / Rp * (1 + 1e-12) && s.iPin <= V / rmin * (1 + 1e-9) + V / c.rleak;
        // KCL at the pin node of the MNA solution.
        const e = s.el, inPin = (sub === 'pullup' ? 1 : -1) * (e.Rp.i - e.LK.i + (e.DRV ? e.DRV.i : 0) + (e.SW ? e.SW.i : 0));
        good &&= Math.abs(inPin) <= 1e-9 * V / Math.min(Rp, rmin);
      }
      for (const key of ['Rs', 'Rp']) { const sw = G.sweep(p, key, 25); if (!Object.values(sw.data).every((arr) => arr.every(Number.isFinite))) good = false; }
      if (!good) { bc++; console.log(`FAIL  DC GPIO corner ${JSON.stringify(p)}`); }
    }
  console.log(`${bc ? 'FAIL' : 'PASS'}  DC GPIO corner sweep: ${nc} combinations, ${bc} bad`);
  console.log(`${bad ? 'FAIL' : 'PASS'}  DC GPIO: ${n} checks, ${bad} bad`);
  if (bad || bc) { console.error('DC GPIO tests failed.'); process.exit(1); }
}

// Transistor lab (src/sim/transistor.js): MOSFET and BJT output curves with a load line, the MOSFET switch and the
// common emitter amplifier. Formula checks, independent hand solutions, accuracy rows at typical, small and large
// values, and a corner sweep over every slider of every mode.
import * as TR from '../src/sim/transistor.js';
{
  let n = 0, bad = 0;
  const ok = (c, msg) => { n++; if (!c) bad++; console.log(`${c ? 'PASS' : 'FAIL'}  Transistor ${msg}`); };
  const rel = (a, b) => Math.abs(a - b) / Math.max(Math.abs(b), 1e-300);
  const P = (x) => ({ ...TR.DEFAULTS, ...x });
  ok(Math.abs(TR.VT - 0.0258520) < 1e-7, `VT = kT/q at 300 K = ${(TR.VT * 1e3).toFixed(4)} mV from the exact SI constants`);

  // MOSFET square law, written out independently.
  const mm = { vth: 2, k: 0.2, lam: 0.02 };
  for (const [vgs, vds] of [[2.8, 6], [5, 10], [3, 0.4], [10, 0.05], [2.05, 0.01]]) {
    const vov = vgs - 2, sat = vds >= vov;
    const want = sat ? 0.1 * vov * vov * (1 + 0.02 * vds) : 0.2 * (vov * vds - vds * vds / 2) * (1 + 0.02 * vds);
    ok(rel(TR.mosfet(mm, vgs, vds).id, want) < 1e-12, `MOSFET ${sat ? 'saturation' : 'triode'} Id at Vgs ${vgs} V, Vds ${vds} V = ${want.toPrecision(6)} A`);
  }
  ok(TR.mosfet(mm, 1.99, 10).id === 0 && TR.mosfet(mm, 2, 10).id === 0, 'MOSFET cutoff: Id = 0 for Vgs ≤ Vth');
  for (const vgs of [2.1, 2.8, 6, 12]) {
    const vov = vgs - 2, e = 1e-9 * vov, a = TR.mosfet(mm, vgs, vov - e), b = TR.mosfet(mm, vgs, vov + e);
    ok(rel(a.id, b.id) < 1e-7 && rel(a.gds, b.gds) < 1e-4 && rel(a.gm, b.gm) < 1e-7, `MOSFET Id, gm and gds continuous at the triode/saturation edge Vds = ${vov.toFixed(2)} V`);
  }
  // MOSFET Q points: KVL exactly, and the closed forms (linear, quadratic, cubic) against the root finder.
  for (const [name, x] of [['typical saturation', {}], ['small: k 0.01, RD 10 kΩ', { kn: 0.01, rd: 1e4, vgs: 3 }], ['triode switch: Vgs 10 V', { vgs: 10 }],
    ['triode, λ = 0 (quadratic)', { vgs: 5, lam: 0 }], ['large: k 2, RD 1 Ω, VDD 30 V', { kn: 2, rd: 1, vdd: 30, vgs: 4 }], ['triode, λ 0.1, RD 10 kΩ', { vgs: 6, lam: 0.1, rd: 1e4 }], ['cutoff', { vgs: 1.5 }]]) {
    const p = P(x), q = TR.mosQ(p), th = TR.mosQTheory(p);
    ok(Math.abs(p.vdd - q.id * p.rd - q.vds) <= 1e-9 * p.vdd && rel(q.id + 1e-30, th.id + 1e-30) < 1e-7 && q.region === th.region, `MOSFET Q ${name}: ${q.region}, Vds ${q.vds.toPrecision(6)} V, Id ${q.id.toPrecision(6)} A matches the closed form, KVL exact`);
  }

  // BJT: active region Ic = βF·Ib·(1 + Vce/VA), saturation Vce small, Vce(sat) by Ebers-Moll.
  const bm = TR.bjtModel(P({}));
  for (const [ib, vce] of [[1e-6, 5], [40e-6, 5.66], [200e-6, 20], [10e-6, 1]]) {
    const ic = TR.icForIb(bm, ib, vce), want = 150 * ib * (1 + vce / 100);
    ok(rel(ic, want) < 1e-6, `BJT active: Ib ${ib * 1e6} µA, Vce ${vce} V gives Ic ${(ic * 1e3).toFixed(5)} mA = βF·Ib·(1 + Vce/VA)`);
  }
  for (const [ib, rcb] of [[200e-6, 10e3], [100e-6, 47e3]]) {
    const q = TR.bjtQ(P({ ib, rcb })), x = q.ic / q.ib, F = q.F;
    const vsat = TR.VT * Math.log((150 * (1 + F + x)) / (F * 150 - x));
    ok(q.region === 'saturation' && q.vce > 0.02 && q.vce < 0.2 && rel(q.vce, vsat) < 1e-6, `BJT saturation: Ib ${ib * 1e6} µA, RC ${rcb / 1e3} kΩ, Vce(sat) ${(q.vce * 1e3).toFixed(2)} mV (forced β ${x.toFixed(1)}) by the Ebers-Moll formula`);
  }
  { const c = TR.bjtCurve(P({}), 40e-6, 1, 400), i90 = 0.9 * TR.icForIb(bm, 40e-6, 1), v = c.v.find((_, k) => c.i[k] >= i90);
    ok(v > 0.1 && v < 0.3, `BJT output curve knee: Ic reaches 90 % of its active value at Vce ${(v * 1e3).toFixed(0)} mV`); }
  { const q = TR.bjtQ(P({})); ok(Math.abs(12 - q.ic * 1000 - q.vce) < 1e-9, `BJT Q point on the load line: Vce ${q.vce.toFixed(5)} V, Ic ${(q.ic * 1e3).toFixed(5)} mA, KVL exact`); }

  // Switch: gate RC without Miller, steady states, exact turn-on delay, gate charge.
  { const p = P({ mode: 'switch', miller: false, rg: 470, cgs: 2.2e-9, fsw: 5e3 }), s = TR.switchSim(p), r = s.meas, tau = 470 * 2.2e-9;
    ok(rel(r.gRise, Math.log(9) * tau) < 1e-3 && rel(r.gRise, 2.2 * tau) < 2e-3, `switch gate 10-90 % rise ${(r.gRise * 1e6).toFixed(4)} µs = ln 9·Rg·Cgs = 2.197·Rg·Cgs (about 2.2·Rg·C)`);
    ok(rel(r.vdOn, TR.mosQ(p, p.vdrv).vds) < 1e-6 && rel(r.vdOff, p.vdd) < 1e-9, `switch steady states: on Vds ${(r.vdOn * 1e3).toFixed(3)} mV equals the DC load line, off Vds = VDD`);
    ok(rel(r.tTh, tau * Math.log(5 / 3)) < 2e-3, `switch delay to Vth without Miller = Rg·Cgs·ln(Vdrive/(Vdrive − Vth)) (${(r.tTh * 1e9).toFixed(2)} ns)`); }
  { const p = P({ mode: 'switch' }), s = TR.switchSim(p), r = s.meas;
    ok(r.switches && r.tr > 0 && r.tf > 0 && r.tdOn > 0 && r.tdOff > 0, `switch default: td(on) ${(r.tdOn * 1e9).toFixed(1)} ns, tr ${(r.tr * 1e9).toFixed(1)} ns, td(off) ${(r.tdOff * 1e9).toFixed(1)} ns, tf ${(r.tf * 1e9).toFixed(1)} ns`);
    ok(rel(r.tTh, TR.switchDelayTheory(p)) < 2e-3, 'switch delay to Vth with Miller matches the exact two capacitor RC solution');
    ok(r.pAvg > r.pCond && r.pSw > 0 && rel(r.pAvg * s.T, r.eOn + r.eOff + r.pCond * s.T) < 0.02, `switch losses: average ${(r.pAvg * 1e3).toFixed(2)} mW = conduction ${(r.pCond * 1e3).toFixed(2)} mW + switching ${(r.pSw * 1e3).toFixed(2)} mW`); }

  // Common emitter amplifier: bias against an independent hand solution of the same model (fixed point on F inside
  // a bisection on IC), gain at small amplitude, clipping at large amplitude.
  const handCE = (p) => {
    const Is = TR.BJT_IS, br = TR.BJT_BR, vt = (1.380649e-23 * 300) / 1.602176634e-19, vth = (p.vcc * p.r2) / (p.r1 + p.r2), rth = (p.r1 * p.r2) / (p.r1 + p.r2);
    const st = (ic) => { let F = 1, ib = 0, ie = 0, vce = 0, vbe = 0; for (let k = 0; k < 60; k++) { const icc = (ic - Is / br) / F - Is; vbe = vt * Math.log1p(icc / Is); ib = icc / p.bf - Is / br; ie = ic + ib; vce = p.vcc - ic * p.rc - ie * p.re; F = 1 + vce / p.va; } return { ib, ie, vce, vbe, r: vth - ib * rth - vbe - ie * p.re }; };
    let lo = 1e-9, hi = p.vcc / (p.rc + p.re); for (let k = 0; k < 200; k++) { const mid = 0.5 * (lo + hi); if (st(mid).r > 0) lo = mid; else hi = mid; }
    return { ic: 0.5 * (lo + hi), ...st(0.5 * (lo + hi)) };
  };
  for (const [name, x] of [['textbook 12 V, 47k/10k, 2.2k, 470 Ω', {}], ['small: 5 V, 100k/22k, 4.7k, 1k, β 50', { vcc: 5, r1: 100e3, r2: 22e3, rc: 4.7e3, re: 1e3, bf: 50 }], ['large: 24 V, 22k/4.7k, 1k, 220 Ω, β 300, VA 20', { vcc: 24, r1: 22e3, r2: 4.7e3, rc: 1e3, re: 220, bf: 300, va: 20 }]]) {
    const p = P({ mode: 'ce', ...x }), dc = TR.ceDC(p), h = handCE(p);
    ok(rel(dc.ic, h.ic) < 1e-7 && Math.abs(dc.vce - h.vce) < 1e-6 && Math.abs(dc.vbe - h.vbe) < 1e-7, `CE bias ${name}: IC ${(dc.ic * 1e3).toFixed(5)} mA, VCE ${dc.vce.toFixed(5)} V, VBE ${dc.vbe.toFixed(5)} V match the hand solution`);
  }
  for (const byp of [true, false]) {
    const p = P({ mode: 'ce', byp, vin: 1e-4 }), a = TR.ceAmp(p), simple = -((2200 * 1e4) / 12200) / (TR.VT / a.dc.ic + (byp ? 0 : 470));
    ok(rel(a.gain, a.hp.av) < 0.005 && rel(a.slope, a.hp.av) < 1e-5, `CE ${byp ? 'bypassed' : 'unbypassed'} at 0.1 mV: measured gain ${a.gain.toFixed(3)}, hybrid-π ${a.hp.av.toFixed(3)} (within 0.5 %)`);
    ok(rel(a.gain, simple) < 0.06, `CE ${byp ? 'bypassed' : 'unbypassed'}: textbook −(RC‖RL)/(re + RE) = ${simple.toFixed(3)} within 6 % of the measured gain (ro and α ignored)`);
  }
  { const a = TR.ceAmp(P({ mode: 'ce', vin: 0.1 })); ok(a.flags.sat && a.flags.cut && a.thd > 0.2, `CE bypassed at 100 mV: clips at saturation and cutoff, THD ${(a.thd * 100).toFixed(1)} %`); }
  { const a = TR.ceAmp(P({ mode: 'ce', byp: false, vin: 2 })); ok(a.flags.sat && a.thd > 0.05, `CE unbypassed at 2 V: clips at saturation, THD ${(a.thd * 100).toFixed(1)} %`); }
  { const a = TR.ceAmp(P({ mode: 'ce', byp: false, vin: 0.01 })); ok(!a.flags.sat && !a.flags.cut && a.thd < 0.01, `CE unbypassed at 10 mV: no clipping, THD ${(a.thd * 100).toFixed(3)} %`); }
  { const a = TR.ceAmp(P({ mode: 'ce' })); ok(Math.abs(a.cut - a.dc.ic * (2200 * 1e4) / 12200) < 1e-6 && a.swing > 4 && a.swing < 5, `CE max symmetric swing ${a.swing.toFixed(3)} V peak (cutoff level ${a.cut.toFixed(3)} V, saturation edge ${a.satOut.toFixed(3)} V)`); }

  // Common source amplifier: bias against the λ = 0 quadratic written out by hand, gain against the textbook
  // −gm·(RD‖RL) and −gm·(RD‖RL)/(1 + gm·RS), clipping at large inputs.
  for (const [name, x] of [['textbook 12 V, 1M/470k, 4.7k, 1k', {}], ['small: k 0.01, Vth 1 V, 5 V, 1M/470k, 1k, 100 Ω', { kn: 0.01, vth: 1, vdd: 5, g1: 1e6, g2: 470e3, rdc: 1e3, rs: 100 }], ['large: k 2, 30 V, 2.2M/470k, 1k, 1k', { kn: 2, vdd: 30, g1: 2.2e6, g2: 470e3, rdc: 1e3, rs: 1e3 }]]) {
    const p = P({ mode: 'cs', lam: 0, ...x }), dc = TR.csDC(p), vg = (p.vdd * p.g2) / (p.g1 + p.g2), c = vg - p.vth, a = p.kn / 2;
    // a·RS²·Id² − (2·a·c·RS + 1)·Id + a·c² = 0, smaller root by the plain quadratic formula
    const B = 2 * a * c * p.rs + 1, idH = (B - Math.sqrt(B * B - 4 * a * p.rs * p.rs * a * c * c)) / (2 * a * p.rs * p.rs);
    ok(rel(dc.id, idH) < 1e-6 && Math.abs(dc.vs - idH * p.rs) < 1e-6 && dc.region === 'saturation', `CS bias ${name}: Id ${(dc.id * 1e3).toFixed(5)} mA, VS ${dc.vs.toFixed(5)} V, VD ${dc.vd.toFixed(5)} V match the quadratic (λ = 0)`);
  }
  for (const bys of [true, false]) {
    const p = P({ mode: 'cs', bys, lam: 0, vin: 1e-4 }), a = TR.csAmp(p), gm = p.kn * a.dc.vov, RDL = (4700 * 1e4) / 14700, want = bys ? -gm * RDL : (-gm * RDL) / (1 + gm * 1000);
    ok(rel(a.gain, want) < 1e-3 && rel(a.slope, want) < 1e-6, `CS ${bys ? 'bypassed' : 'unbypassed'}, λ = 0: gain ${a.gain.toFixed(4)} = textbook ${want.toFixed(4)}`);
  }
  { const a = TR.csAmp(P({ mode: 'cs', vin: 0.1 })); ok(a.flags.sat && a.flags.cut && a.thd > 0.1, `CS bypassed at 100 mV: clips into triode and cutoff, THD ${(a.thd * 100).toFixed(1)} %`); }
  { const a = TR.csAmp(P({ mode: 'cs', vin: 1e-3, lam: 0 })); ok(rel(a.harm[1].mag / a.harm[0].mag, 1e-3 / (4 * a.dc.vov)) < 0.02, `CS (λ = 0) square law second harmonic ${(100 * a.harm[1].mag / a.harm[0].mag).toFixed(3)} % ≈ vin/(4·Vov) = ${(100 * 1e-3 / (4 * a.dc.vov)).toFixed(3)} %`); }
  { const a = TR.csAmp(P({ mode: 'cs', bys: false, vin: 0.01 })); ok(!a.flags.sat && !a.flags.cut && a.thd < 1e-3, `CS unbypassed at 10 mV: THD ${(a.thd * 100).toFixed(4)} %`); }

  // Power amplifier: class B and AB efficiency against π·V̂o/(4·VCC), the class A limits, crossover dead band, power balance.
  const PA = (x) => P({ mode: 'pa', ...x });
  { const p = PA({ cls: 'A', drv: 0.5 }), a = TR.paAmp(p), r = a.r; ok(rel(r.ps, 2 * 12 * 1) < 0.005, `class A supply power ${r.ps.toFixed(4)} W ≈ 2·VCC·I = 24 W (independent of the signal)`);
    ok(rel(r.eff, (r.v1 * r.v1) / (4 * 1 * 8 * 12)) < 0.01 && r.condN === 360, `class A efficiency ${(100 * r.eff).toFixed(3)} % = V̂o²/(4·I·RL·VCC), conducts 360°`); }
  { const p = PA({ cls: 'A', ia: 2, rlp: 8, drv: 1 }), r = TR.paAmp(p).r; ok(r.eff < 0.3 && r.vmin > -12, `class A full drive, I·RL above VCC: efficiency ${(100 * r.eff).toFixed(1)} % stays near the 25 % limit`); }
  { const p = PA({ cls: 'B', drv: 0.05 }), r = TR.paAmp(p).r; ok(r.v1 < 0.01 && r.vmax < 0.05, `class B, 0.6 V peak input: inside the dead band, output peak ${(r.vmax * 1e3).toFixed(2)} mV`); }
  { const p = PA({ cls: 'B', drv: 0.5 }), r = TR.paAmp(p).r; ok(r.thd > 0.03 && r.condN < 180 && r.condP < 180 && Math.abs(r.condN - r.condP) < 3, `class B crossover: THD ${(100 * r.thd).toFixed(2)} %, each transistor conducts ${r.condN.toFixed(1)}° (under 180°)`); }
  { const p = PA({ cls: 'AB', drv: 0.5 }), r = TR.paAmp(p).r; ok(r.thd < 0.01 && r.condN > 180 && r.condN < 360, `class AB at IQ 20 mA: THD ${(100 * r.thd).toFixed(3)} %, conduction ${r.condN.toFixed(1)}°`); }
  { const p = PA({ cls: 'AB', drv: 1, rlp: 100, iq: 1e-3 }), r = TR.paAmp(p).r; ok(r.eff > 0.7 && r.eff < Math.PI / 4, `class AB near full swing: efficiency ${(100 * r.eff).toFixed(2)} %, below π/4 = 78.54 %`); }
  for (const cls of TR.PA_CLASSES) { const q = TR.paAmp(PA({ cls })).q; ok(Math.abs(q.vo) < 1e-9, `class ${cls}: output sits at 0 V with no signal`); }
  { const p = PA({ cls: 'B' }), b = TR.paBias(p), s = TR.paSweep(p, b, 40, 64), mx = Math.max(...s.pq), th = (2 * 144) / (Math.PI ** 2 * 8);
    ok(mx < th && mx > 0.9 * th, `class B peak transistor loss ${mx.toFixed(3)} W, just under the ideal 2·VCC²/(π²·RL) = ${th.toFixed(3)} W (the VBE drops take the rest)`); }

  // Theory vs simulated rows of every mode at typical, small and large values.
  const cases = [
    ['MOSFET default', {}], ['MOSFET triode', { vgs: 6 }], ['MOSFET small k, λ 0', { kn: 0.01, lam: 0, vgs: 4, rd: 1e4 }], ['MOSFET large k, 30 V, 1 Ω', { kn: 2, vdd: 30, rd: 1, vgs: 3 }], ['MOSFET cutoff', { vgs: 1 }],
    ['BJT default', { mode: 'bjt' }], ['BJT small Ib 1 µA', { mode: 'bjt', ib: 1e-6 }], ['BJT saturated', { mode: 'bjt', ib: 200e-6, rcb: 10e3 }], ['BJT no base current', { mode: 'bjt', ib: 0 }], ['BJT large: β 500, VA 10, 30 V', { mode: 'bjt', bf: 500, va: 10, vcc: 30, rcb: 100, ib: 150e-6 }],
    ['switch default', { mode: 'switch' }], ['switch no Miller', { mode: 'switch', miller: false }], ['switch 1 MHz, 10 Ω gate', { mode: 'switch', fsw: 1e6, rg: 10, cgs: 100e-12 }], ['switch large: 15 V drive, 1 nF Cgd, 30 V', { mode: 'switch', vdrv: 15, cgd: 1e-9, vdd: 30, fsw: 1e3 }], ['switch drive below Vth', { mode: 'switch', vdrv: 1 }],
    ['CS default (bypassed)', { mode: 'cs' }], ['CS unbypassed', { mode: 'cs', bys: false }], ['CS small 0.1 mV', { mode: 'cs', vin: 1e-4 }], ['CS large 0.5 V', { mode: 'cs', vin: 0.5 }], ['CS triode bias (R1 10 kΩ)', { mode: 'cs', g1: 10e3 }], ['CS cutoff (R2 10 kΩ)', { mode: 'cs', g2: 10e3 }],
    ['PA class A', { mode: 'pa', cls: 'A' }], ['PA class B', { mode: 'pa', cls: 'B' }], ['PA class AB', { mode: 'pa', cls: 'AB' }], ['PA class AB small 2 %', { mode: 'pa', cls: 'AB', drv: 0.02 }], ['PA class B full drive 4 Ω', { mode: 'pa', cls: 'B', drv: 1, rlp: 4 }], ['PA class A, sink limit', { mode: 'pa', cls: 'A', ia: 5 }],
    ['CE default (bypassed)', { mode: 'ce' }], ['CE unbypassed', { mode: 'ce', byp: false }], ['CE small 0.1 mV', { mode: 'ce', vin: 1e-4 }], ['CE large 0.5 V (clipping)', { mode: 'ce', vin: 0.5 }], ['CE saturated bias (R1 2.2 kΩ)', { mode: 'ce', r1: 2.2e3 }],
  ];
  for (const [name, x] of cases) for (const r of TR.accuracy(P(x)).rows) {
    n++; if (!r.pass) bad++;
    console.log(`${r.pass ? 'PASS' : 'FAIL'}  Transistor ${name}  ${r.name}: ${r.note ? `outside the formula range (${r.note})` : `theory ${r.theory.toPrecision(6)} ${r.unit}, sim ${r.sim.toPrecision(6)} ${r.unit}, error ${r.err.toExponential(2)}% (limit ${r.tol}%)`}`);
  }

  // Corner sweep: every slider of every mode at both ends, every checkbox both ways. Every theory row must pass and
  // every output must stay finite and physically bounded.
  const ends = (k) => (k === 'cls' ? TR.PA_CLASSES : typeof TR.DEFAULTS[k] === 'boolean' ? [false, true] : TR.LISTS[k] ? [TR.LISTS[k][0], TR.LISTS[k].at(-1)] : TR.RANGES[k].slice(0, 2));
  const SETS = { mosfet: ['vgs', 'vth', 'kn', 'lam', 'vdd', 'rd'], bjt: ['ib', 'bf', 'va', 'vcc', 'rcb'], switch: ['vdrv', 'fsw', 'rg', 'cgs', 'miller', 'cgd', 'vdd', 'rd', 'vth', 'kn', 'lam'], ce: ['vcc', 'r1', 'r2', 'rc', 're', 'byp', 'rl', 'vin', 'bf', 'va'],
    cs: ['vdd', 'g1', 'g2', 'rdc', 'rs', 'bys', 'rl', 'vin', 'vth', 'kn', 'lam'], pa: ['vcc', 'rlp', 'drv', 'ia', 'iq', 'bf', 'va'] };
  const fin = (...a) => a.flat().every(Number.isFinite);
  for (const mode of TR.MODES) {
    const keys = SETS[mode]; let nc = 0, bc = 0;
    for (let b = 0; b < (mode === 'pa' ? 3 : 1) << keys.length; b++) {
      const p = P({ mode }); keys.forEach((k, i) => (p[k] = ends(k)[(b >> i) & 1])); nc++;
      if (mode === 'pa') p.cls = TR.PA_CLASSES[b >> keys.length];
      const a = TR.accuracy(p); let good = a.rows.every((r) => r.pass);
      if (mode === 'mosfet') {
        const q = a.q, ax = TR.mosAxes(p), c = TR.mosCurve(p, p.vgs, ax.vmax, 40), t = TR.mosTransfer(p, 10, 40);
        good &&= fin(q.vds, q.id, q.pw, c.i, t.dev, t.circ, t.vds) && q.vds >= 0 && q.vds <= p.vdd && q.id >= 0 && q.id <= (p.vdd / p.rd) * (1 + 1e-9) && q.pw >= 0 && q.pw <= (p.vdd * p.vdd) / (4 * p.rd) * (1 + 1e-9);
      } else if (mode === 'bjt') {
        const q = a.q, ax = TR.bjtAxes(p), c = TR.bjtCurve(p, p.ib, ax.vmax, 40), g = TR.bjtGummel(p, q.vce, 0.3, 0.9, 20), s = TR.bjtSweep(p, 200e-6, 20);
        good &&= fin(q.vce, q.ic, q.vbe, c.i, g.ic, g.ib, s.vce, s.ic) && q.vce >= 0 && q.vce <= p.vcc && q.ic >= 0 && q.ic <= (p.vcc / p.rcb) * (1 + 1e-9) && q.vbe < 1 && q.ic <= p.bf * p.ib * (1 + p.vcc / p.va) + 1e-9;
      } else if (mode === 'switch') {
        const s = a.s, r = s.rec, U = p.vdrv, kd = s.Cgd / (s.Cgd + TR.CDS), m = s.meas, tolV = 5e-4 * (p.vdd + U); // numerical overshoot below 0.05 % of the span
        const idMax = (p.kn / 2) * Math.max(0, U - p.vth) ** 2 * (1 + p.lam * (p.vdd + kd * U)) * (1 + 1e-9);
        good &&= fin(r.vg, r.vd, r.id, r.p, m.pAvg, m.qg) && r.vg.every((v) => v >= -tolV && v <= U + tolV) && r.vd.every((v) => v >= -kd * U - tolV && v <= p.vdd + kd * U + tolV)
          && r.id.every((v) => v <= idMax + 1e-15) && r.p.every((v) => v >= 0) && m.pAvg >= 0 && m.pAvg <= idMax * (p.vdd + kd * U) + 1e-12;
      } else if (mode === 'cs') {
        const A = a.a, dc = A.dc, t = TR.csTransfer(p, dc, TR.csRange(p, A), 30), lo = (p.bys ? dc.vs : 0) - 1e-6;
        good &&= fin(dc.vg, dc.vs, dc.vd, dc.id, A.vout, A.id, A.gain, A.thd, A.swing, t.y) && dc.vd <= p.vdd + 1e-9 && dc.vs >= -1e-12 && dc.vds >= -1e-9 && dc.id >= -1e-15
          && A.w.every((s) => s.vd >= Math.min(lo, s.vs - 1e-6) && s.vd <= p.vdd + 1e-9) && t.y.every((v) => dc.vd + v <= p.vdd + 1e-9) && A.swing >= 0 && A.swing <= p.vdd;
      } else if (mode === 'pa') {
        const A = a.a, r = A.r, b2 = A.b, s = TR.paSweep(p, b2, 8, 32), t = TR.paTransfer(p, b2, p.vcc, 20), V = p.vcc;
        good &&= fin(r.vo, r.pl, r.ps, r.pq, r.psk, r.eff, r.thd, s.pl, s.ps, s.pq, s.eff, t.y) && r.vo.every((v) => Math.abs(v) <= V + 1e-6)
          && r.eff >= 0 && r.eff <= 1 && s.eff.every((e) => e >= 0 && e <= 1) && r.pl <= r.ps + r.pdrv + 1e-9 && s.pl.every((x, k) => x <= s.ps[k] + s.pdrv[k] + 1e-9) && r.pn >= -1e-9 && r.pp >= -1e-9 && r.ps >= -1e-9;
      } else {
        const A = a.a, dc = A.dc, t = TR.ceTransfer(p, dc, TR.ceRange(p, A), 30), lo = p.byp ? dc.ve - 0.05 : -0.05, hiC = dc.vc + A.cut + 1e-9;
        good &&= fin(dc.vb, dc.ve, dc.vc, dc.ic, A.vout, A.ic, A.gain, A.thd, A.swing, t.y) && dc.vc <= p.vcc && dc.ve >= 0 && dc.vce >= -1e-9
          // The collector stays between the emitter and the cutoff level, except that a base driven above that level
          // (unbypassed stage, huge input) lifts it through the forward biased collector junction.
          && A.w.every((s) => s.vc >= lo && s.vc <= Math.max(hiC, s.vb) && s.vce >= -0.05) && t.y.every((v, k) => dc.vc + v <= Math.max(hiC, dc.vb + t.x[k]) && dc.vc + v >= lo) && A.swing >= 0 && A.swing <= p.vcc;
      }
      if (!good) { bc++; console.log(`FAIL  Transistor ${mode} corner ${JSON.stringify(Object.fromEntries(keys.map((k) => [k, p[k]])))}`); }
    }
    console.log(`${bc ? 'FAIL' : 'PASS'}  Transistor ${mode} corner sweep: ${nc} combinations, ${bc} bad`); n++; if (bc) bad++;
  }
  console.log(`${bad ? 'FAIL' : 'PASS'}  Transistor lab: ${n} checks, ${bad} bad`);
  if (bad) { console.error('Transistor lab tests failed.'); process.exit(1); }
}
// AWG wire gauge chart (/tools/awg-wire-gauge-chart/): the AWG geometric progression d(n) = 0.127 mm × 92^((36 − n)/39),
// IACS copper 0.017241 Ω·mm²/m and EC-H19 aluminium 0.028264 Ω·mm²/m at 20 °C (NBS Handbooks 100 and 109, fetched
// 15 Dec 2026). Checked against the published table on https://en.wikipedia.org/wiki/American_wire_gauge (fetched
// 15 Dec 2026; diameter in inches and mm, area in kcmil and mm², copper Ω/km and Ω/1000 ft), each to the printed digits.
// Also the definitions (36 AWG = 0.0050 in, 0000 = 0.4600 in), the 6 and 3 gauge rules, round trips, edges, hash.
import * as AWG from '../src/sim/awg-wire-gauge-chart.js';
{
  let n = 0, bad = 0;
  const ck = (ok, msg) => { n++; if (!ok) { bad++; console.log('FAIL  AWG chart: ' + msg); } };
  // Value printed with k digits after the point (or k significant figures when given as 's'): |calc − printed| ≤ half a unit.
  const near = (calc, printed) => { const s = String(printed), dp = s.includes('.') ? s.split('.')[1].length : 0; return Math.abs(calc - printed) <= 0.5 * 10 ** -dp * (1 + 1e-9); };
  // [gauge, d in, d mm, kcmil, mm², Ω/km, Ω/1000 ft] as printed on the Wikipedia table
  const WIKI = [
    ['0000', '0.4600', '11.684', '212', '107', '0.1608', '0.04901'],
    ['0', '0.3249', '8.251', '106', '53.5', '0.3224', '0.09827'],
    ['4', '0.2043', '5.189', '41.7', '21.2', '0.8152', '0.2485'],
    ['10', '0.1019', '2.588', '10.4', '5.26', '3.277', '0.9989'],
    ['12', '0.0808', '2.053', '6.53', '3.31', '5.211', '1.588'],
    ['14', '0.0641', '1.628', '4.11', '2.08', '8.286', '2.525'],
    ['18', '0.0403', '1.024', '1.62', '0.823', '20.95', '6.385'],
    ['22', '0.0253', '0.644', '0.642', '0.326', '52.96', '16.14'],
    ['24', '0.0201', '0.511', '0.404', '0.205', '84.22', '25.67'],
    ['30', '0.0100', '0.255', '0.101', '0.0509', '338.6', '103.2'],
    ['36', '0.00500', '0.127', '0.0250', '0.0127', '1361', '414.8'],
    ['40', '0.00314', '0.0799', '0.00989', '0.00501', '3441', '1049'],
  ];
  for (const [g, din, dmm, kc, mm2, km, kft] of WIKI) {
    const r = AWG.row(AWG.parseGauge(g));
    ck(near(r.din, din), `${g} AWG d = ${r.din} in, published ${din}`);
    ck(near(r.dmm, dmm), `${g} AWG d = ${r.dmm} mm, published ${dmm}`);
    ck(near(r.kcmil, kc), `${g} AWG = ${r.kcmil} kcmil, published ${kc}`);
    ck(near(r.mm2, mm2), `${g} AWG = ${r.mm2} mm², published ${mm2}`);
    // The page states 100 % IACS as 58.0 MS/m, i.e. 1/58 Ω·mm²/m. NBS gives 0.017241 Ω·mm²/m, 0.0024 % lower, so scale
    // to the page's own basis before comparing to the printed digits (and confirm the two bases differ by under 0.003 %).
    const nearR = (c, p) => near(c * (1 / 58) / AWG.RHO.cu, p) && Math.abs((1 / 58) / AWG.RHO.cu - 1) < 3e-5;
    ck(nearR(r.cuKm, km), `${g} AWG copper ${r.cuKm} Ω/km, published ${km}`);
    ck(nearR(r.cuKft, kft), `${g} AWG copper ${r.cuKft} Ω/1000 ft, published ${kft}`);
  }
  // Definitions and rules
  ck(AWG.diameterMm(36) === 0.127 && Math.abs(AWG.diameterIn(36) - 0.005) < 1e-15, '36 AWG is exactly 0.127 mm, 0.0050 in');
  ck(Math.abs(AWG.diameterIn(-3) - 0.46) < 1e-12 && Math.abs(AWG.diameterMm(-3) - 11.684) < 1e-10, '0000 AWG is 0.4600 in = 11.684 mm');
  ck(Math.abs(AWG.STEP - 1.1229322) < 5e-8, `step ratio ${AWG.STEP}, NBS Handbook 100 gives 1.122 932 2`);
  for (const g of AWG.GAUGES) {
    const d = AWG.diameterMm(g);
    if (g + 6 <= AWG.NMAX) ck(Math.abs(d / AWG.diameterMm(g + 6) - 2) < 0.006, `6 gauges about halve the diameter at ${g}`);
    if (g + 3 <= AWG.NMAX) ck(Math.abs(AWG.areaMm2(g) / AWG.areaMm2(g + 3) - 2) < 0.006 && Math.abs(AWG.ohmPerKm(g + 3) / AWG.ohmPerKm(g) - 2) < 0.006, `3 gauges about halve the area and double R at ${g}`);
    if (g + 1 <= AWG.NMAX) ck(Math.abs(d / AWG.diameterMm(g + 1) - AWG.STEP) < 1e-12, `neighbour ratio at ${g}`);
    ck(Math.abs(AWG.diameterIn(g) * 25.4 - d) < 1e-12, `inch and mm agree at ${g}`);
    ck(Math.abs(AWG.circularMils(g) / 1973.525 - AWG.areaMm2(g) * 1e6 / 1973525.2) < 1e-3 * AWG.areaMm2(g) * 1e3, `cmil and mm² agree at ${g}`);
    ck(Math.abs(AWG.ohmPerKm(g, 'al') / AWG.ohmPerKm(g, 'cu') - 0.028264 / 0.017241) < 1e-12, `aluminium over copper ratio at ${g}`);
    ck(Math.abs(AWG.kgPerKm(g) - AWG.areaMm2(g) * 8.89) < 1e-12, `copper mass at ${g}`);
    // round trips through the inverse
    ck(Math.abs(AWG.gaugeFromDiameter(d) - g) < 1e-9 && Math.abs(AWG.gaugeFromArea(AWG.areaMm2(g)) - g) < 1e-9, `inverse round trip at ${g}`);
    for (const [k, v] of [['mm', d], ['in', AWG.diameterIn(g)], ['mm2', AWG.areaMm2(g)], ['kcmil', AWG.kcmil(g)]]) { const r = AWG.nearest(k, v); ck(r && r.n === g && r.atLeast === g && Math.abs(r.diff) < 1e-9, `nearest(${k}) round trip at ${g}`); }
    ck(AWG.parseGauge(AWG.label(g)) === g && (g > 0 || AWG.parseGauge(AWG.altLabel(g)) === g), `label round trip at ${g}`);
    const h = AWG.parseHash('#' + AWG.makeHash({ n: g, u: 'in', m: 'al' })); ck(h.n === g && h.u === 'in' && h.m === 'al', `hash round trip at ${g}`);
  }
  // Random diameters: the nearest gauge really is the closest by area, and atLeast is never thinner
  let s = 12345; const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let i = 0; i < 3000; i++) {
    const dmm = 0.08 * Math.exp(rnd() * Math.log(11.68 / 0.08)), a = Math.PI / 4 * dmm * dmm, r = AWG.nearest('mm', dmm);
    const best = AWG.GAUGES.reduce((b, g) => (Math.abs(Math.log(AWG.areaMm2(g) / a)) < Math.abs(Math.log(AWG.areaMm2(b) / a)) ? g : b), AWG.NMIN);
    ck(r.n === best, `nearest for ${dmm} mm gave ${r.n}, best ${best}`);
    ck(r.atLeast === null || AWG.areaMm2(r.atLeast) >= a * (1 - 1e-12), `atLeast thinner than ${dmm} mm`);
    const back = AWG.nearest('mm2', a); ck(Math.abs(back.g - r.g) < 1e-9, `area and diameter agree for ${dmm} mm`);
  }
  // Edges and invalid input
  ck(AWG.nearest('mm', 0) === null && AWG.nearest('mm', -1) === null && AWG.nearest('mm', NaN) === null && AWG.nearest('cubits', 1) === null, 'bad finder input gives null');
  { const r = AWG.nearest('mm', 20); ck(r.n === -3 && !r.inRange && r.atLeast === null, 'thicker than 0000 clamps to 0000, no size at least as big'); }
  { const r = AWG.nearest('mm', 0.01); ck(r.n === 40 && !r.inRange && r.atLeast === 40, 'thinner than 40 clamps to 40'); }
  ck([41, -4, 'x', '', '00000', '5/0', '1.5'].every((t) => Number.isNaN(AWG.parseGauge(t))) && AWG.parseGauge(' 4/0 ') === -3 && AWG.parseGauge('12 AWG') === 12, 'parseGauge rejects bad text');
  { const r = AWG.nearest('mm2', 2.5); ck(r.n === 13 && r.atLeast === 13 && Math.abs(r.g - 13.2) < 0.05, `2.5 mm² sits near 13 AWG (g ${r.g})`); }
  const d = AWG.parseHash('#awg=99&u=ft&m=gold'); ck(d.n === 12 && d.u === 'mm' && d.m === 'cu' && d.find === null, 'bad hash falls back to 12 AWG, mm, copper');
  const f = AWG.parseHash('#find=mm2&v=2.5'); ck(f.find === 'mm2' && f.v === 2.5 && f.n === 13, 'find hash');
  ck(AWG.parseHash('#find=mm&v=-2').find === null, 'negative find value ignored');
  ck(AWG.chart().length === 44 && AWG.chart().every((r) => Object.values(r).every((v) => typeof v === 'string' || Number.isFinite(v))), 'chart: 44 finite rows');
  console.log(`${bad ? 'FAIL' : 'PASS'}  AWG chart: ${n} checks (${WIKI.length} published rows × 6 columns (resistance on the page's 58.0 MS/m basis), definitions, 6 and 3 gauge rules, inverse and finder round trips for 44 gauges, 3000 random diameters, edges, hash)`);
  if (bad) { console.error('AWG chart tests failed.'); process.exit(1); }
}
// SMD package sizes (/tools/smd-package-sizes/): chip resistor sizes 01005 to 2512 typed from Vishay CRCW-SR e3
// (document 20116, rev. 14-Oct-2026, https://www.vishay.com/docs/20116/crcw-sre3.pdf) and Yageo RC_L V.11
// (https://www.mouser.com/datasheet/2/447/PYu_RC_Group_51_RoHS_L_11-1984063.pdf), both fetched 16 Dec 2026. Every row
// against an independent copy of the printed values, code arithmetic (imperial in 0.01 in, metric in 0.1 mm), lookups
// both ways, the finder against a brute force search (3000 random loads), edges, invalid input, hash, dashes and emoji.
import * as SMD from '../src/sim/smd-package-sizes.js';
import { readFileSync as smdRead } from 'node:fs';
{
  let n = 0, bad = 0;
  const ck = (ok, msg) => { n++; if (!ok) { bad++; console.log('FAIL  SMD package sizes: ' + msg); } };
  // [imperial, metric, P70 W, Umax V, L, W, H, T1, T2 as "n,+p,-m", mass mg, film °C]
  const V = [
    ['01005', 'RR0402M', 0.031, 15, '0.40,0.02,0.02', '0.20,0.02,0.02', '0.13,0.02,0.02', '0.10,0.03,0.03', '0.10,0.03,0.03', 0.038, 125],
    ['0201', 'RR0603M', 0.05, 25, '0.60,0.03,0.03', '0.30,0.03,0.03', '0.23,0.03,0.03', '0.15,0.05,0.05', '0.10,0.05,0.05', 0.17, 125],
    ['0402', 'RR1005M', 0.063, 50, '1.00,0.10,0.05', '0.50,0.05,0.05', '0.32,0.05,0.05', '0.25,0.10,0.10', '0.20,0.10,0.10', 0.52, 155],
    ['0603', 'RR1608M', 0.1, 75, '1.60,0.10,0.10', '0.80,0.10,0.10', '0.45,0.10,0.10', '0.30,0.20,0.10', '0.30,0.20,0.20', 2, 155],
    ['0805', 'RR2012M', 0.125, 150, '2.00,0.10,0.10', '1.25,0.15,0.15', '0.50,0.10,0.10', '0.40,0.20,0.20', '0.40,0.20,0.20', 4.5, 155],
    ['1206', 'RR3216M', 0.25, 200, '3.10,0.10,0.10', '1.55,0.10,0.10', '0.55,0.10,0.10', '0.40,0.20,0.20', '0.50,0.30,0.30', 9, 155],
    ['1210', 'RR3225M', 0.5, 200, '3.10,0.10,0.10', '2.55,0.10,0.10', '0.60,0.10,0.10', '0.40,0.20,0.20', '0.50,0.30,0.30', 15, 155],
    ['2010', 'RR3246M', 0.75, 200, '5.00,0.15,0.15', '2.50,0.15,0.15', '0.60,0.10,0.10', '0.50,0.25,0.25', '0.60,0.30,0.30', 23, 155],
    ['2512', 'RR6332M', 1.0, 200, '6.30,0.20,0.20', '3.20,0.20,0.20', '0.60,0.10,0.10', '0.50,0.25,0.25', '0.60,0.30,0.30', 38, 155],
  ];
  const tq = (x, s) => { const [a, p, m] = s.split(',').map(Number); return x && x.n === a && x.p === p && x.m === m; };
  ck(SMD.VISHAY.length === V.length, 'Vishay has 9 sizes');
  for (const [imp, met, P, U, L, W, H, T1, T2, mg, film] of V) {
    const r = SMD.VISHAY.find((x) => x.imp === imp);
    ck(!!r, `Vishay ${imp} present`); if (!r) continue;
    ck(r.met === met && r.P === P && r.U === U && r.mg === mg && r.film === film, `Vishay ${imp} code, P70, Umax, mass, film`);
    ck(tq(r.L, L) && tq(r.W, W) && tq(r.H, H) && tq(r.T1, T1) && tq(r.T2, T2), `Vishay ${imp} L W H T1 T2`);
    ck(SMD.rating(imp, 'vishay').P === P && SMD.rating(imp, 'vishay').U === U, `rating(${imp}, vishay)`);
  }
  // [size, part, P, high power P, Umax, overload, L, W, H]
  const Y = [
    ['01005', 'RC0100', 1 / 32, null, 15, 30, '0.40,0.02,0.02', '0.20,0.02,0.02', '0.13,0.02,0.02'],
    ['0201', 'RC0201', 1 / 20, null, 25, 50, '0.60,0.03,0.03', '0.30,0.03,0.03', '0.23,0.03,0.03'],
    ['0402', 'RC0402', 1 / 16, 1 / 8, 50, 100, '1.00,0.05,0.05', '0.50,0.05,0.05', '0.35,0.05,0.05'],
    ['0603', 'RC0603', 1 / 10, 1 / 5, 75, 150, '1.60,0.10,0.10', '0.80,0.10,0.10', '0.45,0.10,0.10'],
    ['0805', 'RC0805', 1 / 8, 1 / 4, 150, 300, '2.00,0.10,0.10', '1.25,0.10,0.10', '0.50,0.10,0.10'],
    ['1206', 'RC1206', 1 / 4, 1 / 2, 200, 400, '3.10,0.10,0.10', '1.60,0.10,0.10', '0.55,0.10,0.10'],
    ['1210', 'RC1210', 1 / 2, null, 200, 500, '3.10,0.10,0.10', '2.60,0.15,0.15', '0.55,0.10,0.10'],
    ['1218', 'RC1218', 1, null, 200, 500, '3.10,0.10,0.10', '4.60,0.10,0.10', '0.55,0.10,0.10'],
    ['2010', 'RC2010', 3 / 4, null, 200, 500, '5.00,0.10,0.10', '2.50,0.15,0.15', '0.55,0.10,0.10'],
    ['2512', 'RC2512', 1, 2, 200, 500, '6.35,0.10,0.10', '3.10,0.15,0.15', '0.55,0.10,0.10'],
  ];
  ck(SMD.YAGEO.length === Y.length, 'Yageo has 10 sizes');
  for (const [imp, part, P, hp, U, ov, L, W, H] of Y) {
    const r = SMD.YAGEO.find((x) => x.imp === imp);
    ck(!!r, `Yageo ${imp} present`); if (!r) continue;
    ck(r.part === part && Math.abs(SMD.frac(r.P) - P) < 1e-15 && (hp === null ? r.hp === null : Math.abs(SMD.frac(r.hp) - hp) < 1e-15) && r.U === U && r.ov === ov, `Yageo ${imp} part, power, Umax, overload`);
    ck(tq(r.L, L) && tq(r.W, W) && tq(r.H, H), `Yageo ${imp} L W H`);
  }
  ck(SMD.YAGEO.find((x) => x.imp === '2512').hpOv === 400, 'Yageo 2512 2 W part overload 400 V');
  ck(SMD.SIZES.length === 10 && SMD.SIZES.every((s, i) => i === 0 || s.area >= SMD.SIZES[i - 1].area), 'union of 10 sizes sorted by body area');
  // Power never falls as the body grows (for each maker), so "smallest body" and "lowest rating" agree.
  for (const mk of ['vishay', 'yageo']) { const ps = SMD.SIZES.map((s) => SMD.rating(s.imp, mk)).filter(Boolean).map((r) => r.P); ck(ps.every((p, i) => i === 0 || p >= ps[i - 1]), `${mk} power rises with size`); }
  // Code arithmetic: imperial digits = L, W in hundredths of an inch (01005 read as 0.010 × 0.005 in); metric digits = L, W in 0.1 mm.
  for (const r of [...SMD.VISHAY, ...SMD.YAGEO]) {
    const d = SMD.codeDigits(r.imp), f = SMD.codeFromDims(r.L.n, r.W.n);
    ck(Math.abs(d[0] - f.impL) <= 1 && Math.abs(d[1] - f.impW) <= 1, `${r.imp}: ${r.L.n} × ${r.W.n} mm is ${f.impL.toFixed(2)} × ${f.impW.toFixed(2)} hundredths of an inch`);
  }
  ck(Math.abs(SMD.mmToIn(1.6) * 100 - 6.299) < 0.001 && Math.abs(SMD.inToMm(0.06) - 1.524) < 1e-12, '0603: 1.60 mm = 0.063 in, 0.06 in = 1.524 mm');
  for (const r of SMD.VISHAY) {
    if (r.imp === '2010') { ck(!SMD.codeMatchesDims(r), '2010: printed RR3246M does not match 5.00 × 2.50 mm (flagged on the page)'); continue; }
    ck(SMD.codeMatchesDims(r), `${r.met} matches ${r.L.n} × ${r.W.n} mm to 0.1 mm`);
  }
  ck(SMD.codeDigits('RR1608M')[0] === 16 && SMD.codeDigits('0603')[1] === 3 && SMD.codeDigits('01005')[1] === 0.5 && SMD.codeDigits('abc') === null, 'codeDigits');
  // Lookups both ways and round trips
  for (const r of SMD.VISHAY) {
    ck(SMD.imperialToMetric(r.imp) === r.met && SMD.metricToImperial(r.met) === r.imp, `${r.imp} <-> ${r.met}`);
    ck(SMD.metricToImperial(SMD.imperialToMetric(r.imp)) === r.imp, `${r.imp} round trip`);
    ck(SMD.byMetric(r.met.slice(2, 6))?.imp === r.imp && SMD.byMetric(r.met.toLowerCase())?.imp === r.imp && SMD.byMetric(r.met.slice(2))?.imp === r.imp, `${r.met} accepted as digits, lower case, with M`);
  }
  ck(SMD.imperialToMetric('1218') === '' && SMD.byImperial('1218')?.y?.part === 'RC1218', '1218 is Yageo only, no metric code in the sources');
  // The 0603 trap: imperial 0603 and metric 0603 are different parts.
  const tr = SMD.readings('0603');
  ck(tr.imperial.imp === '0603' && tr.metric.imp === '0201' && tr.imperial.L.n === 1.6 && tr.metric.L.n === 0.6, 'imperial 0603 is 1.6 mm long, metric 0603 is imperial 0201');
  ck(SMD.readings('0402').metric.imp === '01005' && SMD.readings('1005').imperial === null, '0402 metric is 01005; 1005 is not imperial');
  for (const bad0 of ['', null, undefined, '9999', 'RR9999M', '06O3', '06 03x', 'x']) ck(SMD.byImperial(bad0) === null && SMD.byMetric(bad0) === null, `invalid code ${JSON.stringify(bad0)}`);
  ck(SMD.byImperial(' 0603 ')?.imp === '0603', 'imperial code trimmed');
  // Load and fit helper
  const near = (a, b, e = 1e-12) => Math.abs(a - b) <= e * Math.max(1, Math.abs(b));
  let ld = SMD.load({ R: 1000, V: 12 });
  ck(near(ld.P, 0.144) && near(ld.I, 0.012), '12 V across 1 kΩ: 0.144 W, 12 mA');
  ld = SMD.load({ R: 10, I: 0.1 }); ck(near(ld.P, 0.1) && near(ld.V, 1), '100 mA in 10 Ω: 0.1 W, 1 V');
  ld = SMD.load({ R: 100, P: 0.25 }); ck(near(ld.V, 5) && near(ld.I, 0.05), '0.25 W in 100 Ω: 5 V, 50 mA');
  ck(SMD.fits('0603', 'vishay', SMD.load({ R: 10, I: 0.1 })).ok, '0.1 W in a 0.1 W part fits (float edge)');
  ck(SMD.fits('1206', 'vishay', SMD.load({ R: 100, V: 5 })).ok, '5 V on 100 Ω 1206: at sqrt(P R) exactly, fits');
  ck(!SMD.fits('1206', 'vishay', SMD.load({ R: 100, V: 5.01 })).ok, '5.01 V on 100 Ω 1206 fails');
  const f1 = SMD.fits('0603', 'vishay', SMD.load({ R: 1e6, V: 100 }));
  ck(f1.powerOk && !f1.voltOk && f1.vlim === 75, '100 V on 1 MΩ 0603: power fine, voltage over the 75 V limit');
  ck(near(SMD.vLimit(0.25, 200, 1000), Math.sqrt(250)) && SMD.vLimit(0.1, 75, 1e6) === 75, 'vLimit is the lesser of sqrt(P R) and Umax');
  // Worked examples on the page
  ck(SMD.smallest('vishay', { R: 1000, V: 12 }).imp === '1206' && SMD.smallest('yageo', { R: 1000, V: 12 }).imp === '1206', '12 V on 1 kΩ needs 1206');
  ck(SMD.smallest('vishay', { R: 1e6, V: 100 }).imp === '0805', '100 V on 1 MΩ needs 0805 (voltage, not power)');
  ck(SMD.smallest('vishay', { R: 10, I: 0.1 }).imp === '0603', '100 mA in 10 Ω: 0603');
  ck(SMD.smallest('yageo', { R: 1000, P: 0.8 }).imp === '1218', 'Yageo 0.8 W: 1218 (1 W) before 2512');
  ck(SMD.smallest('vishay', { R: 1000, P: 1.5 }).none === true && SMD.smallest('yageo', { R: 1000, P: 1.5 }).none === true, 'over 1 W: none');
  ck(SMD.smallest('vishay', { R: 1e9, V: 250 }).none === true, '250 V: above every Umax');
  ck(SMD.smallest('vishay', { R: 1000, V: 0 }).imp === '01005', 'zero load: smallest size');
  // Random finder check against brute force: the returned size fits, and no smaller size of that maker fits.
  let seed = 20261216;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let k = 0; k < 3000; k++) {
    const R = 10 ** (rnd() * 8 - 1), mk = rnd() < 0.5 ? 'vishay' : 'yageo', mode = Math.floor(rnd() * 3);
    const q = mode === 0 ? { R, V: rnd() * 260 } : mode === 1 ? { R, I: rnd() * 0.4 } : { R, P: rnd() * 1.2 };
    const res = SMD.smallest(mk, q), L = SMD.load(q);
    const ok = (imp) => { const r = SMD.rating(imp, mk); return r && L.P <= r.P * (1 + 1e-9) && L.V <= Math.min(Math.sqrt(r.P * R), r.U) * (1 + 1e-9); };
    const brute = SMD.SIZES.find((s) => ok(s.imp));
    if (!brute) { if (!res.none) ck(false, `random ${k}: expected none`); continue; }
    if (res.none || res.imp !== brute.imp) ck(false, `random ${k}: ${mk} ${JSON.stringify(q)} gave ${res.imp}, brute force ${brute.imp}`);
    else n++;
  }
  // Invalid inputs
  for (const q of [{}, { R: 0, V: 1 }, { R: -5, V: 1 }, { R: NaN, V: 1 }, { R: 100 }, { R: 100, V: -1 }, { R: 100, I: NaN }, { R: Infinity, V: 1 }]) ck(SMD.load(q) === null && SMD.smallest('vishay', q) === null, `invalid load ${JSON.stringify(q)}`);
  ck(SMD.rating('0603', 'acme') === null && SMD.rating('9999', 'vishay') === null && SMD.rating('1218', 'vishay') === null, 'rating of unknown size or maker');
  ck(SMD.fits('0603', 'vishay', null) === null, 'fits with no load');
  // Formatting
  ck(SMD.tol(SMD.byImperial('0402').v.L) === '1.00 +0.10/−0.05' && SMD.tol(SMD.byImperial('0603').v.L) === '1.60 ± 0.10', 'tolerance text');
  ck(SMD.tolIn(SMD.byImperial('0603').v.L) === '0.0630 ± 0.0039', 'tolerance in inches');
  ck(SMD.ohms(1000) === '1 kΩ' && SMD.ohms(4.7e6) === '4.7 MΩ' && SMD.ohms(47) === '47 Ω', 'ohms text');
  // Hash
  const states = [{ s: '0603', c: '', u: 'mm', m: 'v', R: 0, x: 0, find: false }, { s: '1206', c: '0402', u: 'in', m: 'v', R: 1000, x: 12, find: true }, { s: '01005', c: '2512', u: 'mm', m: 'i', R: 10, x: 0.1, find: true }, { s: '1218', c: '', u: 'mm', m: 'p', R: 4700, x: 0.5, find: true }];
  for (const st of states) ck(JSON.stringify(SMD.parseHash('#' + SMD.makeHash(st))) === JSON.stringify(st), `hash round trip ${SMD.makeHash(st)}`);
  const d0 = SMD.parseHash('#s=9999&c=0603&u=ft&m=z&R=-1&x=abc');
  ck(d0.s === '0603' && d0.c === '' && d0.u === 'mm' && d0.m === 'v' && !d0.find, 'bad hash falls back to defaults, compare equal to size dropped');
  ck(SMD.parseHash('').s === '0603' && SMD.parseHash('#s=0805&R=100').find === false, 'empty hash and half filled finder');
  // No en or em dash, no emoji in the page, component and engine
  for (const f of ['src/tool-pages/smd-package-sizes.astro', 'src/components/tools/SmdPackageTool.astro', 'src/sim/smd-package-sizes.js']) {
    const s = smdRead(new URL('../' + f, import.meta.url), 'utf8');
    ck(!/[–—]/.test(s), `${f}: no en or em dash`);
    ck(!/\p{Extended_Pictographic}/u.test(s), `${f}: no emoji`);
  }
  console.log(`${bad ? 'FAIL' : 'PASS'}  SMD package sizes: ${n} checks (9 Vishay and 10 Yageo rows × every column, code arithmetic, lookups both ways, 3000 random finder loads against brute force, edges, invalid input, hash, no dashes or emoji)`);
  if (bad) { console.error('SMD package sizes tests failed.'); process.exit(1); }
}
// Mini project report format (/tools/mini-project-report-format/): semesters and academic years, rupee formatting,
// team size validation (2 to 5 members), the page budget for each kind of project (always adds up, clamps bad
// targets), filled front pages, hash round trips on random input with member, part and test lists, and filling the
// real DOCX template, including dropping unused member, part and test rows.
{
  const MP = await import('../src/sim/mini-project-report-format.js');
  const { readFileSync: mpRead } = await import('node:fs');
  let bad = 0, n = 0;
  const is = (c, msg) => { n++; if (!c) { bad++; console.error(`  FAIL mini project report format: ${msg}`); } };
  // Semester, year of study, academic year.
  is(MP.semRoman(1) === 'I' && MP.semRoman(5) === 'V' && MP.semRoman(8) === 'VIII' && MP.semRoman(0) === '' && MP.semRoman(9) === '' && MP.semRoman(2.5) === '', 'semester in Roman numerals');
  is(MP.yearOfStudy(1) === 'First year' && MP.yearOfStudy(4) === 'Second year' && MP.yearOfStudy(5) === 'Third year' && MP.yearOfStudy(8) === 'Final year' && MP.yearOfStudy(0) === '', 'year of study from the semester');
  is(MP.academicYear(2026) === '2026-27' && MP.academicYear(2099) === '2099-00' && MP.academicYear(1999) === '' && MP.academicYear('x') === '' && MP.academicYear(2026.5) === '', 'academic years');
  // Rupees with Indian grouping.
  is(MP.inr(0) === '₹0' && MP.inr(999) === '₹999' && MP.inr(1000) === '₹1,000' && MP.inr(123456.5) === '₹1,23,456.50' && MP.inr(12345678.05) === '₹1,23,45,678.05' && MP.inr(NaN) === '', 'Indian digit grouping');
  // Examples, totals and validation.
  const cnt = MP.parseHash('#ex=counter'), soil = MP.parseHash('#ex=soil'), log = MP.parseHash('#ex=logger');
  is([cnt, soil, log].every((s) => MP.validate(s).ok && !MP.validate(s).errors.length), 'all three examples are complete and valid');
  is(cnt.m.length === 3 && soil.m.length === 4 && log.m.length === 5 && cnt.k === 'hw' && soil.k === 'mix' && log.k === 'sw', 'team sizes 3, 4, 5 and the three project kinds');
  is(MP.total(cnt.b) === 292 && MP.total(soil.b) === 1280 && MP.total(log.b) === 887, 'components totals: 292, 1280 and 887 rupees');
  is(MP.validate(cnt).warnings.length === 0 && MP.validate({ ...cnt, x: [{ t: 'a', e: 'b', m: 'c', r: '' }] }).warnings.some((w) => /pass or fail/.test(w)), 'unmarked test warns');
  const v0 = MP.validate({});
  is(!v0.ok && !v0.errors.length && v0.missing.length === MP.FIELDS.length + 3, 'empty form: fields, semester, year and team missing, no errors');
  const one = MP.validate({ ...cnt, m: [{ n: 'Solo', r: 'R1' }] });
  is(!one.ok && one.errors.some((e) => /at least 2/.test(e)), 'one member is an error');
  const two = MP.validate({ ...cnt, m: [{ n: 'A', r: '1' }, { n: 'B', r: '2' }] });
  is(two.ok, 'two members is fine');
  const six = MP.normalize({ m: Array.from({ length: 7 }, (_, i) => ({ n: `M${i}`, r: `R${i}` })) });
  is(six.m.length === 5 && six.m[4].n === 'M4', 'more than 5 members are cut to 5');
  is(MP.validate({ ...cnt, m: [{ n: 'A', r: 'X1' }, { n: 'B', r: 'x1' }] }).errors.some((e) => /share a roll/.test(e)), 'duplicate roll numbers are an error');
  is(MP.validate({ ...cnt, m: [{ n: 'A', r: '1' }, { n: '', r: '2' }, { n: 'C', r: '3' }] }).errors.some((e) => /no name/.test(e)), 'roll number without a name is an error');
  is(MP.validate({ ...cnt, m: [{ n: 'A', r: '' }, { n: 'B', r: '2' }] }).warnings.some((w) => /no roll/.test(w)), 'missing roll number warns');
  is(MP.normalize({ m: [{ n: '', r: '' }, { n: 'A', r: '' }, null] }).m.length === 1, 'empty member rows are dropped');
  const nb = MP.normalize({ b: [{ p: 'R', q: -4, c: -1 }, { p: '', q: 3, c: 5 }, { p: 'C', q: '2.6', c: '10.456' }, { p: 'D', q: 1e9, c: 2e6 }] }).b;
  is(nb.length === 3 && nb[0].q === 1 && nb[0].c === 0 && nb[1].q === 3 && nb[1].c === 10.46 && nb[2].q === 1 && nb[2].c === 0, 'bad quantities and prices are cleaned');
  is(MP.validate({ ...cnt, b: [{ p: 'X', q: 2, c: 0 }] }).warnings.some((w) => /zero price/.test(w)), 'all zero prices warn');
  is(MP.normalize({ b: Array.from({ length: 12 }, (_, i) => ({ p: `P${i}`, q: 1, c: 1 })), x: Array.from({ length: 9 }, (_, i) => ({ t: `T${i}` })) }).b.length === MP.MAX_BOM
    && MP.normalize({ x: Array.from({ length: 9 }, (_, i) => ({ t: `T${i}` })) }).x.length === MP.MAX_TESTS, 'parts cut to 8, tests to 6');
  const long = MP.normalize({ t: 'x\u0000y\n\tz~w  ' + 'q'.repeat(300), m: [{ n: 'N'.repeat(99), r: 'r~1' }] });
  is(long.t.startsWith('x y z w') && long.t.length <= 140 && long.m[0].n.length === 60 && long.m[0].r === 'r 1', 'control characters and separators removed, long text cut');
  is(MP.normalize({ k: 'bogus', p: 'abc', sem: 9, y: 1990, ck: -3 }).k === 'mix' && MP.normalize({ p: 'abc' }).p === MP.DEFAULT_PAGES && MP.normalize({ sem: 9 }).sem === 0 && MP.normalize({ y: 1990 }).y === 0 && MP.normalize({ ck: -3 }).ck === 0, 'bad kind, pages, semester, year and checklist');
  // Page budget: front + chapters + back always equals the (clamped) target, for every kind.
  for (let t = MP.MIN_PAGES; t <= MP.MAX_PAGES; t++) for (const k of ['hw', 'mix', 'sw']) {
    const b = MP.budget(t, k), sum = b.frontPages + b.bodyPages + b.backPages;
    const ch = b.body.map((c) => c.pages);
    if (sum !== t || ch.some((p) => p < 1) || b.bodyPages < 11 || b.warnings.length || b.body.some((c) => c.words < 0)) is(false, `budget ${t} pages ${k} adds up (${sum})`);
    else n++;
    if (t >= 40 && k === 'hw' && !(ch[2] >= ch[3])) is(false, `hardware projects give design at least as much as implementation at ${t}`);
    if (t >= 40 && k === 'sw' && !(ch[3] >= ch[2])) is(false, `software projects give implementation at least as much as design at ${t}`);
  }
  const bc = MP.budget(30, 'hw'), bs = MP.budget(40, 'mix'), bl = MP.budget(50, 'sw');
  is(bc.frontPages === 7 && bc.bodyPages === 21 && bc.backPages === 2 && bc.body.map((c) => c.pages).join() === '2,2,6,5,4,2' && bc.body[2].words === 1200, '30 page counter: 7 + 21 + 2, Chapter 3 6 pages, 1200 words');
  is(bs.body.map((c) => c.pages).join() === '3,4,8,7,6,2' && bs.back.map((x) => x.id).join() === 'refs,code,data', '40 page Arduino project with a code appendix');
  is(bl.frontPages === 8 && bl.back.find((x) => x.id === 'code').pages === 2 && bl.body[3].pages === 11, '50 page ESP32 project: 2 contents pages, 2 code pages, Chapter 4 11 pages');
  is(!bc.back.some((x) => x.id === 'code') && MP.budget(25, 'mix').back.every((x) => x.id !== 'data'), 'no code appendix for hardware, no datasheet appendix under 30 pages');
  for (const [t, want] of [[0, 35], [-5, 35], [NaN, 35], ['abc', 35], [10, 20], [1e6, 80], [Infinity, 35]]) {
    const b = MP.budget(t, 'mix');
    is(b.total === want && b.warnings.length === 1 && b.frontPages + b.bodyPages + b.backPages === want, `bad target ${t} clamps to ${want}`);
  }
  is(MP.budget(35, 'nope').kind === 'mix', 'unknown kind falls back to hardware and code');
  is(MP.CHAPTERS.every((c) => ['hw', 'mix', 'sw'].every((k) => typeof c.pct[k] === 'number')) && ['hw', 'mix', 'sw'].every((k) => MP.CHAPTERS.reduce((a, c) => a + c.pct[k], 0) === 100), 'chapter shares add to 100% for each kind');
  // Front pages.
  const blankTxt = MP.frontText(MP.blank()), cntTxt = MP.frontText(cnt);
  is(MP.FIELDS.every((f) => blankTxt.includes(f.ph)) && Object.values(MP.DERIVED).filter((p) => p !== '[TOTAL COST]').every((p) => blankTxt.includes(p)) && blankTxt.includes('[MEMBER 2 ROLL]'), 'empty form shows every placeholder');
  is(!/\[[A-Z0-9 ]+\]/.test(cntTxt) && !/undefined|NaN|null|\[object/.test(cntTxt), 'filled counter front pages have no placeholders left');
  is(cntTxt.includes('bonafide work of Aditya Joshi (T2301), Meera Shinde (T2317) and Kunal Patil (T2324)') && cntTxt.includes('semester V (Third year)') && cntTxt.includes('Academic year 2026-27'), 'certificate wording with the team, semester and year');
  is(MP.teamNames([{ n: 'A', r: '' }, { n: 'B', r: '2' }]) === 'A and B (2)' && MP.teamNames([{ n: 'A', r: '1' }]) === 'A (1)' && MP.teamNames([]) === '', 'team name lists');
  is(MP.frontPages(log).length === 3 && MP.teamLines(log).length === 5 && MP.teamLines(MP.blank()).length === 2, 'three front pages, five members, two placeholder lines when empty');
  // Hash round trips on random input, including the list separator and characters that need escaping.
  const pool = 'abcXYZ 019&=#%+?/\\"\'<>[]~|éअ€ .,-:;';
  let seed = 11;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const rstr = (k) => Array.from({ length: Math.floor(rnd() * k) }, () => pool[Math.floor(rnd() * pool.length)]).join('');
  let rt = 0;
  for (let i = 0; i < 400; i++) {
    const raw = { p: Math.floor(rnd() * 200) - 20, ck: Math.floor(rnd() * 20000), k: ['hw', 'mix', 'sw', 'x'][Math.floor(rnd() * 4)], sem: Math.floor(rnd() * 11) - 1, y: 1995 + Math.floor(rnd() * 110) };
    for (const f of MP.FIELDS) raw[f.k] = rstr(f.max + 20);
    raw.m = Array.from({ length: Math.floor(rnd() * 8) }, () => ({ n: rnd() < 0.2 ? '' : rstr(70), r: rnd() < 0.2 ? '' : rstr(30) }));
    raw.b = Array.from({ length: Math.floor(rnd() * 11) }, () => ({ p: rstr(70), q: Math.floor(rnd() * 12000) - 5, c: Math.round(rnd() * 2e6) / 100 - 50 }));
    raw.x = Array.from({ length: Math.floor(rnd() * 9) }, () => ({ t: rstr(70), e: rstr(50), m: rstr(50), r: ['p', 'f', '', 'z'][Math.floor(rnd() * 4)] }));
    const want = MP.normalize(raw), got = MP.parseHash('#' + MP.makeHash(raw));
    if (JSON.stringify(want) === JSON.stringify(got)) rt++; else is(false, `hash round trip ${JSON.stringify(raw).slice(0, 80)}`);
  }
  is(rt === 400, '400 random hash round trips');
  is([cnt, soil, log].every((s) => JSON.stringify(MP.parseHash('#' + MP.makeHash(s))) === JSON.stringify(s)), 'examples round trip through the hash');
  is(MP.makeHash(MP.blank()) === '' && MP.parseHash('').t === '' && MP.parseHash('#ex=nope').m.length === 0, 'empty hash and unknown example');
  is(MP.parseHash('#ex=counter&p=45').p === 45 && MP.parseHash('#ex=counter&p=45').m.length === 3 && MP.parseHash('#ex=soil&m1=Ravi&r1=9').m.length === 1 && MP.parseHash('#ex=soil&m1=Ravi&r1=9').m[0].n === 'Ravi', 'hash keys override an example, a member key replaces the team');
  let ck = 0; ck = MP.toggleCheck(ck, 0); ck = MP.toggleCheck(ck, 12); ck = MP.toggleCheck(ck, 0);
  is(ck === 4096 && MP.isChecked(ck, 12) && !MP.isChecked(ck, 0) && MP.parseHash('#' + MP.makeHash({ ck })).ck === 4096 && MP.parseHash('#ck=zzzzzz').ck < 8192, 'checklist bits and hash');
  // DOCX template and filling.
  const tpl = new Uint8Array(mpRead('public/downloads/mini-project-report-format.docx'));
  const parts = await MP.readZip(tpl), doc = new TextDecoder().decode(parts.find((e) => e.name === 'word/document.xml').data);
  const allPh = Object.keys(MP.values(MP.blank()));
  is(allPh.length > 60 && allPh.every((p) => doc.includes(p)), 'template holds every placeholder, each inside one run');
  is((doc.match(/<w:sectPr/g) || []).length === 3 && /w:fmt="lowerRoman"/.test(doc) && /w:fmt="decimal"/.test(doc) && /TOC \\h \\o/.test(doc), 'template has cover, roman and arabic sections and a TOC field');
  is(/w:left="1701"/.test(doc) && /w:right="1417"/.test(doc), 'template margins: left 3 cm, right 2.5 cm');
  is(!parts.some((e) => e.name.endsWith('/')) && parts.some((e) => e.name === '[Content_Types].xml'), 'template has no folder entries');
  is(MP.CHAPTERS.every((c) => doc.includes(`Chapter ${c.n}: ${c.title}`)) && doc.includes('Table 4.1 Components and cost') && doc.includes('Table 5.1 Test results'), 'template has every chapter, the components table and the test table');
  const rows = (x) => (x.match(/<w:tr[ >]/g) || []).length, paras = (x) => (x.match(/<w:p[ >]/g) || []).length;
  const odd = { ...cnt, t: 'Counter <IR> & "555" [X]', m: [{ n: 'A&B', r: '1' }, { n: 'C', r: '2' }] };
  const { bytes, replaced, dropped } = await MP.fillDocx(tpl, odd);
  const fparts = await MP.readZip(bytes), fdoc = new TextDecoder().decode(fparts.find((e) => e.name === 'word/document.xml').data);
  const left = allPh.filter((p) => fdoc.includes(p));
  is(replaced > 40 && left.length === 0, `filled template keeps no field placeholder (left: ${left.join(' ')})`);
  // 3 members dropped from the cover and the declaration (6), no parts dropped (8 used), 2 test rows dropped.
  is(dropped === 3 * 2 + 0 + 2 && rows(doc) - rows(fdoc) === 3 + 2 && paras(doc) - paras(fdoc) === 3 + 3 * 3 + 2 * 5, `unused rows dropped (${dropped})`);
  is(fdoc.includes('Counter &lt;IR&gt; &amp; &quot;555&quot; [X]') && fdoc.includes('A&amp;B') && !fdoc.includes('<IR>') && fdoc.includes('₹292') && fdoc.includes('2 missed in 20'), 'filled values are XML escaped, total and tests written');
  is(/<w:document[\s\S]*<\/w:document>\s*$/.test(fdoc) && (fdoc.match(/<w:tbl>/g) || []).length === (fdoc.match(/<\/w:tbl>/g) || []).length && (fdoc.match(/<w:tr[ >]/g) || []).length === (fdoc.match(/<\/w:tr>/g) || []).length, 'filled XML stays balanced');
  const empty = await MP.fillDocx(tpl, MP.blank());
  is(empty.replaced === 0 && empty.dropped === 0, 'empty form changes nothing');
  const d = MP.dropRows('<w:tbl><w:tr><w:trPr/><w:tc><w:p><w:r><w:t>[A]</w:t></w:r></w:p></w:tc></w:tr></w:tbl><w:p><w:pPr/><w:r><w:t>[A]</w:t></w:r></w:p><w:p/>', '[A]');
  is(d.n === 2 && d.xml === '<w:tbl></w:tbl><w:p/>', 'dropRows removes the table row or the paragraph, not w:trPr or w:pPr');
  is(MP.fileName(cnt) === 't2301-mini-project-report.docx' && MP.fileName({ m: [{ n: 'A', r: '../x y' }] }) === 'x-y-mini-project-report.docx' && MP.fileName({}) === 'mini-project-report.docx', 'safe file names');
  // Page, component, engine, generator and tools.ts.
  const page = mpRead('src/tool-pages/mini-project-report-format.astro', 'utf8'), comp = mpRead('src/components/tools/MiniProjectReportTool.astro', 'utf8');
  const eng = mpRead('src/sim/mini-project-report-format.js', 'utf8'), gen = mpRead('scripts/make-mini-project-docx.mjs', 'utf8');
  const tries = [...page.matchAll(/data-try href="#([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
  is(tries.length >= 3 && tries.every((h) => MP.validate(MP.parseHash('#' + h)).ok), `${tries.length} Try it links load complete examples`);
  is(![page, comp, eng, gen].some((s) => /[–—]|[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(s)), 'no en or em dash or emoji');
  const tl = mpRead('src/data/tools.ts', 'utf8');
  is(/slug: 'mini-project-report-format', name: 'Mini Project Report Format'[^\n]*live: '2026-12-16T00:00:00\+05:30', fmt: 'DOCX'/.test(tl), 'registered in tools.ts as a live DOCX download');
  console.log(`${bad ? 'FAIL' : 'PASS'}  mini project report format: budget for every target from ${MP.MIN_PAGES} to ${MP.MAX_PAGES} pages and 3 project kinds, team of ${MP.MIN_TEAM} to ${MP.MAX_TEAM}, ${rt} hash round trips, DOCX fill with row dropping, ${n} checks`);
  if (bad) { console.error('Mini project report format tests failed.'); process.exit(1); }
}

// Inverter lab (src/sim/inverter.js): H bridge square, modified sine and sine PWM into R-L (and LC filter), and the BLDC
// six step drive. Accuracy cases at typical, small and large values against the Fourier series, phasor impedances and
// the DC motor equations, then corner sweeps over every slider extreme.
import * as INV from '../src/sim/inverter.js';
{
  let bad = 0, n = 0;
  const ok = (c, msg) => { n++; if (!c) { bad++; console.log(`FAIL  inverter: ${msg}`); } };
  const close = (a, b, tol, msg) => ok(Math.abs(a - b) <= tol * Math.max(Math.abs(b), 1e-12), `${msg}: ${a} vs ${b}`);
  // Power out of the bridge over one cycle: v is held over each step, the inductor current taken as the step mean.
  const pBridge = (a) => { const s = a.sim, N = s.v.length; let e = 0; const res = !a.p.filter && !a.p.L; for (let k = 0; k < N; k++) e += res ? s.v[k] * s.iLf[k] : (s.v[k] * (s.iLf[k] + s.iLf[(k + 1) % N])) / 2; return e / N; };
  const sRef = (a) => { const s = a.sim; return Math.sqrt(s.iLf.reduce((x, y) => x + y * y, 0) / s.iLf.length) * a.meas.vrms; };
  // Square wave: V1 = 4Vdc/π, V3 = V1/3, rms Vdc, THD = sqrt(π²/8 − 1) = 48.34 %, I1 from |R + jωL|.
  for (const [Vdc, f, R, L] of [[48, 50, 10, 20e-3], [12, 25, 1, 1e-3], [400, 400, 100, 100e-3]]) {
    const a = INV.analyse({ mode: 'square', Vdc, f, R, L });
    close(a.hv[1], (4 * Vdc) / Math.PI, 2e-4, `square V1 at ${Vdc} V`); close(a.hv[3], (4 * Vdc) / (3 * Math.PI), 2e-3, 'square V3');
    close(a.meas.vrms, Vdc, 1e-9, 'square rms'); close(a.meas.thdV, Math.sqrt((Math.PI ** 2) / 8 - 1), 1e-3, 'square THD 48.34 %');
    close(a.hi[1], (4 * Vdc) / Math.PI / Math.hypot(R, 2 * Math.PI * f * L), 1e-3, `square I1 at R ${R}, L ${L}`);
    close(pBridge(a), a.meas.pLoad, 5e-3, 'square: bridge power equals load I²R');
    ok(a.rows.every((r) => r.note || r.pass), 'square rows pass');
  }
  // R-L current, closed form: the settled square wave current peaks at (Vdc/R)·tanh(RT/4L).
  { const Vdc = 48, R = 10, L = 20e-3, f = 50, a = INV.analyse({ mode: 'square', Vdc, R, L, f }); close(a.meas.ipk, (Vdc / R) * Math.tanh((R / (4 * L * f))), 2e-3, 'square R-L peak current tanh formula'); }
  // Modified sine: Vn = (4Vdc/nπ) sin(nδ/2); δ = 120° removes the 3rd harmonic; rms Vdc·sqrt(δ/180).
  for (const [Vdc, delta] of [[48, 120], [12, 30], [400, 170], [100, 90]]) {
    const a = INV.analyse({ mode: 'quasi', Vdc, delta, R: 10, L: 20e-3 });
    for (const k of [1, 3, 5, 7]) close(a.hv[k] + 1e-9 * Vdc, Math.abs(((4 * Vdc) / (k * Math.PI)) * Math.sin((k * delta * Math.PI) / 360)) + 1e-9 * Vdc, 3e-3, `quasi V${k} at δ ${delta}`);
    close(a.meas.vrms, Vdc * Math.sqrt(delta / 180), 1e-9, `quasi rms at δ ${delta}`);
    close(pBridge(a), a.meas.pLoad, 5e-3, 'quasi: bridge power equals load I²R');
    ok(a.rows.every((r) => r.note || r.pass), `quasi rows pass at δ ${delta}`);
  }
  ok(INV.analyse({ mode: 'quasi', delta: 120 }).hv[3] < 1e-3 * 48, 'δ 120° leaves no 3rd harmonic');
  { const b = INV.bestDelta(); ok(b.d > 125 && b.d < 140 && b.thd > 0.28 && b.thd < 0.3, `lowest quasi square THD near 130° (${b.d}°, ${(b.thd * 100).toFixed(2)} %)`); }
  // Sine PWM: V1 = ma·Vdc for ma up to 1 (mf 7 or more), bipolar rms = Vdc, unipolar cancels the harmonics at mf.
  for (const [ma, mf, sch, Vdc] of [[0.8, 21, 'bipolar', 48], [0.3, 9, 'bipolar', 12], [1, 81, 'bipolar', 400], [0.8, 21, 'unipolar', 48], [0.5, 61, 'unipolar', 325]]) {
    const a = INV.analyse({ mode: 'spwm', ma, mf, scheme: sch, Vdc, R: 10, L: 20e-3 });
    close(a.hv[1], ma * Vdc, 1e-2, `spwm ${sch} V1 at ma ${ma}, mf ${mf}`);
    if (sch === 'bipolar') close(a.meas.vrms, Vdc, 1e-9, 'bipolar rms = Vdc'); else ok(a.hv[mf] < 0.01 * Vdc && a.hv[2 * mf - 1] > 0.05 * Vdc * ma, `unipolar: no line at mf, first lines near 2mf (${a.hv[mf]}, ${a.hv[2 * mf - 1]})`);
    close(pBridge(a), a.meas.pLoad, 1e-2, 'spwm: bridge power equals load I²R');
    ok(a.rows.every((r) => r.note || r.pass), `spwm ${sch} rows pass at ma ${ma}`);
  }
  ok(INV.analyse({ mode: 'spwm', ma: 1.5 }).hv[1] > 48 && INV.analyse({ mode: 'spwm', ma: 1.5 }).hv[1] < (4 * 48) / Math.PI, 'over modulation: V1 between Vdc and 4Vdc/π');
  // LC filter: the output fundamental follows the phasor divider; harmonics above the corner shrink.
  { const p = { ...INV.DEFAULTS, mode: 'spwm', ma: 0.8, mf: 81, filter: true, Lf: 2e-3, Cf: 20e-6, R: 10, L: 0 }, a = INV.analyse(p), g = INV.gains(p, 1);
    close(a.ho[1], a.hv[1] * g.gv, 2e-3, 'filter output fundamental'); ok(a.meas.thdO < 0.1 * a.meas.thdV, `filter cuts the THD (${a.meas.thdO} vs ${a.meas.thdV})`); }
  // Corner sweep: every slider at both ends in every mode, filter on and off.
  let cn = 0, cb = 0;
  for (const mode of ['square', 'quasi', 'spwm']) for (const Vdc of [12, 400]) for (const f of [25, 400]) for (const R of [1, 100]) for (const L of [0, 100e-3]) for (const flt of [[false, 2e-3, 20e-6], [true, 0.5e-3, 2e-6], [true, 10e-3, 100e-6]])
    for (const ex of mode === 'quasi' ? [{ delta: 10 }, { delta: 180 }] : mode === 'spwm' ? [{ ma: 0.1, mf: 3, scheme: 'bipolar' }, { ma: 1.5, mf: 81, scheme: 'unipolar' }, { ma: 1, mf: 81, scheme: 'bipolar' }, { ma: 0.1, mf: 7, scheme: 'unipolar' }] : [{}]) {
      const p = { mode, Vdc, f, R, L, filter: flt[0], Lf: flt[1], Cf: flt[2], ...ex }, a = INV.analyse(p); cn++;
      const vals = [...a.sim.v, ...a.sim.io, ...a.sim.vo, ...a.hv, ...a.hi, a.meas.thdV, a.meas.thdI, a.meas.thdO];
      const good = vals.every(Number.isFinite) && a.meas.vrms <= Vdc * (1 + 1e-9) && a.rows.every((r) => r.note || r.pass) && Math.abs(pBridge(a) - a.meas.pLoad) <= 0.002 * Math.max(a.meas.pLoad, sRef(a));
      if (!good) { cb++; if (cb < 8) console.log(`FAIL  inverter corner ${JSON.stringify(p)} ${a.rows.filter((r) => !r.note && !r.pass).map((r) => r.name).join(', ')} P ${pBridge(a)} vs ${a.meas.pLoad}`); }
    }
  bad += cb; n += cn;
  console.log(`${bad ? 'FAIL' : 'PASS'}  inverter lab (square, modified sine, SPWM, LC filter): ${n} checks, corner sweep ${cn} combinations, ${cb} bad`); if (bad) process.exit(1);
}
{
  let bad = 0, n = 0;
  const ok = (c, msg) => { n++; if (!c) { bad++; console.log(`FAIL  BLDC: ${msg}`); } };
  // Hall table: six distinct codes, each sector drives the phase whose back EMF is flat positive high and the flat negative one low.
  ok(new Set(INV.HALL_TABLE.map((h) => h.hall)).size === 6 && !INV.HALL_TABLE.some((h) => h.hall === '000' || h.hall === '111'), 'six valid Hall codes');
  ok(INV.HALL_TABLE.every((h) => { const mid = h.from + 30, i = 'ABC'.indexOf(h.high), j = 'ABC'.indexOf(h.low); return INV.trap(mid - 120 * i) === 1 && INV.trap(mid - 120 * j) === -1; }), 'each Hall sector drives the flat top phases');
  // Accuracy: typical, small and large motors with L/R short next to a sector: speed from the DC motor formula,
  // torque constant 2ke, Hall frequency p·ω/2π and the power balance.
  for (const q of [{}, { Vdc: 12, duty: 0.5, ke: 0.01, R: 0.5, L: 0.05e-3, TL: 0.02 }, { Vdc: 48, duty: 1, ke: 0.05, R: 2, L: 0.1e-3, TL: 0.2 }, { Vdc: 24, duty: 0.8, ke: 0.02, R: 0.5, L: 0.05e-3, TL: 0 }]) {
    const a = INV.bldcAnalyse(q, { start: true, curve: true });
    ok(a.ratio >= 4 && a.rows.length === 4 && a.rows.every((r) => !r.note && r.pass), `rows pass for ${JSON.stringify(q)}: ${a.rows.map((r) => `${r.name} ${r.err?.toFixed(3)}`).join('; ')}`);
    ok(Math.abs(a.win.run.avg.te / a.win.run.avg.iph - 2 * a.q.ke) < 0.03 * 2 * a.q.ke, 'kt = 2ke');
    const last = a.start.w[a.start.w.length - 1];
    ok(a.start.w.every(Number.isFinite) && last > 0.9 * a.win.ws && last < 1.1 * a.win.ws, `start up settles near the steady speed (${last} vs ${a.win.ws})`);
    ok(a.curve.every((p, i) => i === 0 || p.T <= a.curve[i - 1].T + 1e-9), 'speed torque curve falls with load');
  }
  // Stall: load above the stall torque keeps the rotor still with current D·Vdc / 2R.
  { const a = INV.bldcAnalyse({ TL: 0.5, duty: 0.3 }, { start: false, curve: false }); ok(a.win.stalled && a.rows[0].pass, 'stall current D·Vdc / 2R'); }
  // Advance shifts the commutation earlier by the set angle.
  { const s0 = INV.halls(100, 0).join(''), s1 = INV.halls(70, 30).join(''); ok(s0 === s1, 'advance of 30° moves every Hall edge 30° earlier'); }
  // Corner sweep over every slider extreme.
  let cn = 0, cb = 0;
  for (const Vdc of [12, 48]) for (const duty of [0.1, 1]) for (const ke of [0.005, 0.05]) for (const R of [0.1, 2]) for (const L of [0.05e-3, 2e-3]) for (const TL of [0, 0.5]) for (const adv of [0, 30]) {
    const q = { Vdc, duty, ke, R, L, TL, adv }, a = INV.bldcAnalyse(q, { start: true, curve: false }); cn++;
    const r = a.win.run, vals = [...r.ia, ...r.ib, ...r.ic, ...r.w, ...a.start.w, ...a.start.ia];
    const good = vals.every(Number.isFinite) && a.rows.every((x) => x.note || x.pass) && Math.max(...a.start.ia.map(Math.abs)) <= (1.0001 * Vdc) / (2 * R) && Math.max(...a.start.w) <= 1.6 ** 6 * Vdc / (2 * ke);
    if (!good) { cb++; if (cb < 8) console.log(`FAIL  BLDC corner ${JSON.stringify(q)} ${a.rows.filter((x) => !x.note && !x.pass).map((x) => `${x.name} ${x.err}`).join(', ')}`); }
  }
  bad += cb; n += cn;
  console.log(`${bad ? 'FAIL' : 'PASS'}  BLDC six step drive: ${n} checks, corner sweep ${cn} combinations, ${cb} bad`); if (bad) process.exit(1);
}

// Temperature sensor lab (src/sim/tempsensor.js): NTC Beta model in a divider, Pt100 and Pt1000 RTD to IEC 60751 on a
// constant current (2 and 4 wire), LM35 style 10 mV/°C output, ideal ADC and self heating. Typical, small and large
// values, then a corner sweep over every control's extremes.
{
  const TS = await import('../src/sim/tempsensor.js');
  let bad = 0, n = 0;
  const is = (ok, msg) => { n++; if (!ok) { bad++; console.error(`  FAIL temperature sensor: ${msg}`); } };
  const near = (a, b, rel = 1e-9) => Math.abs(a - b) <= rel * Math.max(1, Math.abs(b));
  // NTC: R25 at 25 °C, and the B25/85 definition B = ln(R25/R85) / (1/298.15 − 1/358.15).
  for (const [R25, Bv] of [[10000, 3977], [1000, 3000], [100000, 4600]]) {
    is(near(TS.ntcR(25, R25, Bv), R25), `NTC R(25 °C) = R25 for ${R25} Ω`);
    const B = Math.log(R25 / TS.ntcR(85, R25, Bv)) / (1 / 298.15 - 1 / 358.15);
    is(near(B, Bv, 1e-12), `B25/85 recovered from R25 and R85 (${B})`);
    for (const t of [-50, 0, 37, 150]) is(near(TS.ntcT(TS.ntcR(t, R25, Bv), R25, Bv), t, 1e-9), `NTC inverse round trip at ${t} °C`);
  }
  // Vishay NTCLE201E3 / NTCLE300E3 10 kΩ table (B25/85 = 3977 K): the Beta model is exact at 25 and 85 °C and drifts between.
  for (const [t, r, tol] of [[0, 32560, 0.05], [25, 10000, 1e-9], [50, 3606, 0.015], [85, 1070, 0.001], [100, 677.3, 0.015]]) is(Math.abs(TS.ntcR(t, 10000, 3977) / r - 1) <= tol, `Beta model within ${tol * 100} % of the Vishay table at ${t} °C`);
  is(Math.abs(TS.ntcT(32560, 10000, 3977) - 0.759) < 0.001 && Math.abs(TS.ntcT(3606, 10000, 3977) - 50 + 0.314) < 0.001, 'Beta reading of the Vishay table: +0.759 °C at 0 °C, −0.314 °C at 50 °C');
  // Divider: with Rfix = R25 the output at 25 °C is Vs/2, and Vout falls as T rises (NTC on the low side).
  { const a = TS.analyse({ mode: 'ntc', T: 25, Vs: 3.3, R25: 10000, Rf: 10000 }); is(near(a.v, 1.65), `NTC divider at 25 °C gives Vs/2 (${a.v})`); is(a.s < 0, 'NTC slope is negative'); }
  { const a = TS.analyse({ mode: 'ntc', T: 25, Vs: 5, R25: 10000, Rf: 10000, Bv: 3977 }); is(near(a.s, (-5 * 10000 * 3977 * 10000) / (298.15 ** 2 * 20000 ** 2), 1e-9), `NTC slope at the matched point = −Vs·B/(4T²) (${a.s})`); }
  // RTD: IEC 60751 points 100.00 Ω at 0 °C and 138.51 Ω at 100 °C (Pt100), 1385.1 Ω for Pt1000.
  is(Math.abs(TS.sensorR({ mode: 'rtd', r0: 100 }, 0) - 100) < 1e-9, 'Pt100 is 100 Ω at 0 °C');
  is(Math.abs(TS.sensorR({ mode: 'rtd', r0: 100 }, 100) - 138.51) < 0.005, 'Pt100 is 138.51 Ω at 100 °C');
  is(Math.abs(TS.sensorR({ mode: 'rtd', r0: 1000 }, 100) - 1385.1) < 0.05, 'Pt1000 is 1385.1 Ω at 100 °C');
  { const a = TS.analyse({ mode: 'rtd', T: 100, r0: 100, I: 0.001, wire: 4, Rl: 10, bits: 16, Vref: 2.5 }); is(near(a.v, 0.001 * TS.sensorR({ mode: 'rtd', r0: 100 }, 100)), '4 wire: V = I × R, leads ignored'); is(Math.abs(a.tRaw - 100) < 1e-9, '4 wire reading has no lead error'); }
  { const a = TS.analyse({ mode: 'rtd', T: 0, r0: 100, I: 0.001, wire: 2, Rl: 0.5 }); is(Math.abs(a.tRaw - 1 / 0.39083) < 0.01, `2 wire Pt100 with 2 × 0.5 Ω leads reads about 2.56 °C high (${a.tRaw})`); }
  { const a = TS.analyse({ mode: 'rtd', T: 0, r0: 1000, I: 0.0001, wire: 2, Rl: 0.5 }); is(Math.abs(a.tRaw - 1 / 3.9083) < 0.001, `the same leads on a Pt1000 cost ten times less (${a.tRaw})`); }
  // LM35: 10 mV/°C, 0 V below 0 °C in the single supply circuit.
  for (const [t, v] of [[25, 0.25], [150, 1.5], [1, 0.01], [-20, 0]]) is(near(TS.analyse({ mode: 'lm35', T: t }).v, v), `LM35 at ${t} °C gives ${v} V`);
  // ADC: floor(V/Vref × 2^n), reading at the centre of the code.
  { const q = TS.adc(1.65, 10, 3.3); is(q.code === 512 && near(q.lsb, 3.3 / 1024) && !q.sat, 'ADC 10 bit, 3.3 V: 1.65 V is code 512'); }
  { const q = TS.adc(5, 12, 4.096); is(q.code === 4095 && q.sat, 'ADC clamps at full scale'); }
  { const a = TS.analyse({ mode: 'lm35', T: 25, bits: 10, Vref: 1.1 }); is(Math.abs(a.tAdc - 25) <= 0.5 * 1.1 / 1024 / 0.01 + 1e-12, `LM35 on a 1.1 V reference reads within half a step (${a.tAdc})`); }
  // Self heating: Ts = T + P(Ts)/δ.
  { const p = { mode: 'rtd', T: 25, r0: 100, I: 0.001, sh: true, d: 0.0015 }, ts = TS.sensorT(p, 25); is(near(ts - 25, (1e-6 * TS.sensorR(p, ts)) / 0.0015, 1e-9) && ts - 25 > 0.07 && ts - 25 < 0.075, `Pt100 at 1 mA and 1.5 mW/K heats by ${(ts - 25).toFixed(4)} °C`); }
  { const p = { mode: 'ntc', T: 25, Vs: 3.3, R25: 10000, Rf: 10000, Bv: 3977, sh: true, d: 0.0015 }, ts = TS.sensorT(p, 25); is(near(ts - 25, TS.power(p, ts) / 0.0015, 1e-9) && ts - 25 < 3.3 ** 2 / 40000 / 0.0015, `NTC self heating stays below Vs²/(4 Rfix δ) (${(ts - 25).toFixed(4)} °C)`); }
  // Corner sweep: every theory row passes or is marked outside the formula range, and every output stays finite.
  const ends = (l) => [l[0], l[l.length - 1]];
  let corners = 0;
  for (const mode of ['ntc', 'rtd', 'lm35']) for (const T of [-50, -1, 0, 1, 25, 150]) for (const Vs of ends(TS.VSS)) for (const R25 of ends(TS.R25S)) for (const Bv of [TS.BMIN, TS.BMAX]) for (const Rf of ends(TS.RFS))
    for (const r0 of [100, 1000]) for (const wire of [2, 4]) for (const I of ends(TS.IEXS)) for (const Rl of ends(TS.RLEADS)) for (const bits of ends(TS.BITS)) for (const Vref of ends(TS.VREFS)) for (const sh of [false, true]) for (const d of ends(TS.DELTAS)) {
      if (mode !== 'ntc' && (Vs !== TS.VSS[0] || R25 !== TS.R25S[0] || Bv !== TS.BMIN || Rf !== TS.RFS[0])) continue;
      if (mode !== 'rtd' && (r0 !== 100 || wire !== 2 || I !== TS.IEXS[0] || Rl !== 0)) continue;
      const a = TS.analyse({ mode, T, Vs, R25, Bv, Rf, r0, wire, I, Rl, bits, Vref, sh, d }); corners++;
      const fin = [a.ts, a.v, a.s, a.P].every(Number.isFinite) && a.sw.v.every(Number.isFinite) && a.sw.s.every(Number.isFinite);
      const lim = a.ts >= T && a.ts - T < 100 && a.v >= 0 && (mode !== 'ntc' || a.v < Vs) && a.a.code >= 0 && a.a.code < 2 ** bits;
      const fails = a.rows.filter((r) => !r.note && !r.pass);
      if (!fin || !lim || fails.length) is(false, `corner ${JSON.stringify({ mode, T, Vs, R25, Bv, Rf, r0, wire, I, Rl, bits, Vref, sh, d })}: ${fails.map((r) => r.name).join(', ') || 'out of bounds'}`);
    }
  console.log(`${bad ? 'FAIL' : 'PASS'}  temperature sensor lab: NTC, RTD and LM35 against IEC 60751 points and the B25/85 definition, ADC and self heating, ${corners} corners, ${n} checks`);
  if (bad) { console.error('Temperature sensor lab tests failed.'); process.exit(1); }
}

// Boolean algebra cheat sheet (/tools/boolean-algebra-cheat-sheet/): every law and its example proved over every row of
// its truth table, every second form checked to be the dual of the first, the dual maker against hand worked duals, the
// TeX printer (separate overline bars with a dot, brackets kept), deliberately false identities rejected, both worked
// simplifications step by step against the Quine McCluskey result, the identity checker, hash round trips, dashes.
{
  const BC = await import('../src/sim/boolean-algebra-cheat-sheet.js');
  const { readFileSync: bcRead } = await import('node:fs');
  let bad = 0, n = 0;
  const is = (ok, msg) => { n++; if (!ok) { bad++; console.error('  FAIL ' + msg); } };
  for (const l of BC.LAWS) {
    l.forms.forEach((f, i) => { const p = BC.prove(f[0], f[1]); is(p.ok && p.rows.length === 1 << p.vars.length, `${l.id} form ${i + 1} holds in all ${p.rows.length} rows`); });
    is(BC.prove(l.ex[0], l.ex[1]).ok, `${l.id} example holds`);
    if (l.forms.length === 2) for (const side of [0, 1]) is(BC.prove(BC.dual(BC.parse(l.forms[0][side])), BC.parse(l.forms[1][side])).ok, `${l.id} second form is the dual of the first (side ${side})`);
    is(BC.GROUPS.some((g) => g.id === l.group) && l.tip.length > 10, `${l.id} has a group and a tip`);
  }
  is(BC.count() === 35 && BC.LAWS.length === 18, `18 laws and 35 identities (${BC.LAWS.length}, ${BC.count()})`);
  // Hand worked duals and TeX.
  const sh = (e) => BC.show(BC.dual(BC.parse(e)));
  is(sh("A + B'C") === "A·(B′ + C)" && sh('A·1 + 0') === '(A + 0)·1' && sh('A ^ B') === 'A XNOR B', `dual maker (${sh("A + B'C")}, ${sh('A·1 + 0')}, ${sh('A ^ B')})`);
  is(BC.texOf("(A+B)'") === '\\overline{A + B}' && BC.texOf("A'B'") === '\\overline{A} \\cdot \\overline{B}' && BC.texOf('A(B+C)') === 'A \\cdot (B + C)' && BC.texOf('A+(B+C)') === 'A + (B + C)', 'TeX: one bar per group, separate bars split by a dot, brackets kept');
  const allTex = BC.LAWS.flatMap((l) => [0, 1, 2].filter((i) => i < 2 ? l.forms[i] : true).map((i) => BC.lawTex(l, i)));
  is(allTex.every((t) => !/\}\\overline/.test(t) && !/\}\s*\\overline/.test(t)), 'no two overline bars touch anywhere on the sheet');
  // False identities must fail, with the right count of bad rows.
  const f1 = BC.prove("(AB)'", "A'B'"), f2 = BC.prove('A + BC', '(A + B)C'), f3 = BC.prove('A + B', 'A ^ B');
  is(!f1.ok && f1.bad === 2 && !f2.ok && f2.bad === 2 && !f3.ok && f3.bad === 1, `false identities rejected (${f1.bad}, ${f2.bad}, ${f3.bad} bad rows)`);
  // Random identities: an expression always equals itself after a double dual and after De Morgan on its complement.
  const VARS = 'ABCD', rnd = (d) => { const r = Math.random(); if (d <= 0 || r < 0.25) return VARS[Math.floor(Math.random() * 4)]; if (r < 0.4) return `(${rnd(d - 1)})'`; return `(${rnd(d - 1)}${['+', '·', '^'][Math.floor(Math.random() * 3)]}${rnd(d - 1)})`; };
  let rt = 0;
  for (let k = 0; k < 400; k++) { const e = rnd(4), a = BC.parse(e); if (BC.prove(a, BC.dual(BC.dual(a))).ok && BC.prove(a, BC.parse(BC.show(a))).ok) rt++; }
  is(rt === 400, `400 random expressions survive a double dual and a print and parse round trip (${rt})`);
  // Worked examples.
  const e1 = BC.checkExample(BC.EXAMPLE), e2 = BC.checkExample(BC.EXAMPLE2);
  is(e1.ok && e1.minterms.join() === '1,3,5' && e1.minimal.text === 'A′C + B′C' && e1.startLits === 9 && e1.endLits === 4, `example 1: every step true, Σm(${e1.minterms}) gives ${e1.minimal.text}`);
  is(e2.ok && e2.minimal.text === 'B′' && e2.startLits === 4 && e2.endLits === 1, `example 2: every step true, gives ${e2.minimal.text}`);
  is(BC.prove(BC.EXAMPLE.start, e1.minimal.text).ok && BC.EXAMPLE.steps.every((s) => BC.lawById(s.law)), 'examples end on the minimal form and name real laws');
  // Checker and its edges.
  const c = BC.check("A + A'B = A + B");
  is(c.proof.ok && c.dual.proof.ok && c.dual.lhs === 'A·(A′ + B)' && c.dual.rhs === 'A·B', `checker proves the identity and its dual (${c.dual.lhs} = ${c.dual.rhs})`);
  const thr = (s) => { try { BC.check(s); return false; } catch { return true; } };
  is(thr('') && thr('A + B') && thr('A = B = C') && thr('A + = B') && thr('ABCDEFG = A') && !thr('1 = 1'), 'checker refuses a missing or extra = sign, bad syntax and over 6 variables');
  is(!BC.check('A = B').proof.ok && BC.check('0 = 0').proof.rows.length === 1, 'constants and a false one line identity');
  // Search and hash.
  is(BC.search('morgan').length === 2 && BC.search('', 'xor').length === 4 && BC.search('zzz').length === 0 && BC.search('').length === 18, 'search and group filter');
  const hs = [{ law: 'consensus', q: '', g: 'all', chk: '' }, { law: '', q: 'abs', g: 'reduce', chk: "A + A'B = A + B" }];
  is(hs.every((s) => JSON.stringify(BC.parseHash('#' + BC.makeHash(s))) === JSON.stringify(s)) && BC.parseHash('#law=nope&g=zz').law === '' && BC.parseHash('#law=nope&g=zz').g === 'all', 'hash round trips and bad values');
  const page = bcRead('src/tool-pages/boolean-algebra-cheat-sheet.astro', 'utf8'), comp = bcRead('src/components/tools/BooleanCheatSheetTool.astro', 'utf8'), eng = bcRead('src/sim/boolean-algebra-cheat-sheet.js', 'utf8');
  const tries = [...page.matchAll(/data-try href="#([^"]+)"/g)].map((m) => BC.parseHash('#' + m[1]));
  is(tries.length === 3 && tries.filter((t) => t.chk).every((t) => BC.check(t.chk).proof.ok) && tries.some((t) => t.law === 'consensus'), 'Try it links load true identities and a law');
  is(![page, comp, eng].some((s) => /[–—]|[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(s)), 'no en or em dash or emoji');
  console.log(`${bad ? 'FAIL' : 'PASS'}  boolean algebra cheat sheet: ${BC.LAWS.length} laws and ${BC.count()} identities proved by full truth tables, duals checked, 400 random round trips, 2 worked simplifications, ${n} checks`);
  if (bad) { console.error('Boolean algebra cheat sheet tests failed.'); process.exit(1); }
}

// Op amp cheat sheet (/tools/op-amp-cheat-sheet/): SI input parsing, every resistive gain against a nodal solve of the
// circuit with a finite gain op amp (A = 1e9 for the ideal result, the part's AOL for the real one), the summing,
// difference and 3 op amp in-amp outputs against superposition, the integrator, differentiator, first order and
// Sallen Key filters against a direct nodal solve in complex numbers (and |H| = 1/√2 at fc, |H| = Q at f0), the Schmitt
// thresholds against a simulated sweep with hysteresis, bandwidth and slew rate limits, a corner sweep, hash, dashes.
{
  const OA = await import('../src/sim/op-amp-cheat-sheet.js');
  const { readFileSync: oaRead } = await import('node:fs');
  let bad = 0, n = 0;
  const is = (ok, msg) => { n++; if (!ok) { bad++; console.error('  FAIL ' + msg); } };
  const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
  // Parsing.
  const P = [['10k', 1e4], ['4.7k', 4700], ['2k2', 2200], ['4n7', 4.7e-9], ['100n', 1e-7], ['1M', 1e6], ['2.2u', 2.2e-6], ['2.2µ', 2.2e-6], ['10 kΩ', 1e4], ['1e3', 1000], ['-0.5', -0.5], ['3.3V', 3.3], ['47p', 4.7e-11]];
  is(P.every(([s, v]) => near(OA.parseSI(s), v, 1e-12)) && ['', 'abc', '1..2', 'k', '10x'].every((s) => Number.isNaN(OA.parseSI(s))), 'SI parsing of 13 forms and 5 bad inputs');
  // Op amp model: Vout = A (V+ − V−), solved exactly for the linear circuits.
  const inv = (Rin, Rf, A) => { const b = Rin / (Rin + Rf); return -A * (Rf / (Rin + Rf)) / (1 + A * b); };
  const non = (Rg, Rf, A) => A / (1 + A * Rg / (Rg + Rf));
  const rr = () => 10 ** (2 + 4 * Math.random());
  let gn = 0;
  for (let k = 0; k < 500; k++) {
    const R1 = rr(), R2 = rr(), A = 10 ** (3 + 4 * Math.random()), part = { gbw: 1e6, A0: A, sr: 0.5e6, vos: 1e-3 };
    const ri = OA.analyse('inverting', { Rin: R1, Rf: R2, vin: 0.1 }, part), rn = OA.analyse('noninv', { Rg: R1, Rf: R2, vin: 0.1 }, part);
    const gi = OA.idealGain('inverting', { Rin: R1, Rf: R2 }), gnn = OA.idealGain('noninv', { Rg: R1, Rf: R2 });
    const ok = near(gi, inv(R1, R2, 1e15), 1e-9) && near(gnn, non(R1, R2, 1e15), 1e-9)
      && near(gi / (1 + ri.ng / A), inv(R1, R2, A), 1e-12) && near(gnn / (1 + rn.ng / A), non(R1, R2, A), 1e-12)
      && near(ri.fcl, (1e6 / A) * (1 + A / ri.ng), 1e-12);
    if (ok) gn++;
  }
  is(gn === 500, `500 random inverting and non inverting stages: ideal and finite AOL gain match a nodal solve (${gn})`);
  // Summing, difference, in-amp against superposition with an ideal op amp.
  const s = OA.analyse('summing', { R1: 10e3, R2: 20e3, Rf: 40e3, v1: 1, v2: -0.5 });
  is(s.rows.find((r) => r[0] === 'Output')[1] === '−3.000 V' && near(s.ng, 1 + 40e3 / (10e3 * 20e3 / 30e3)), `summing output −4·1 − 2·(−0.5) = −3 V, NG 7 (${s.rows.find((r) => r[0] === 'Output')[1]})`);
  // Difference amp: V+ = V2·R2/(R1+R2), Vout = V+(1 + R2/R1) − V1·R2/R1.
  let dOk = 0;
  for (let k = 0; k < 200; k++) { const R1 = rr(), R2 = rr(), v1 = Math.random() * 2 - 1, v2 = Math.random() * 2 - 1; const vp = v2 * R2 / (R1 + R2), ref = vp * (1 + R2 / R1) - v1 * R2 / R1; if (near(OA.idealGain('difference', { R1, R2 }) * (v2 - v1), ref, 1e-9)) dOk++; }
  is(dOk === 200, `200 random difference amplifiers match superposition (${dOk})`);
  // In-amp: first stage outputs V1 − (R1/Rg)(V2 − V1) and V2 + (R1/Rg)(V2 − V1), then a difference stage R3/R2.
  let iOk = 0;
  for (let k = 0; k < 200; k++) { const p = { R1: rr(), Rg: rr(), R2: rr(), R3: rr() }, v1 = Math.random(), v2 = Math.random(); const i = (v2 - v1) / p.Rg, o1 = v1 - i * p.R1, o2 = v2 + i * p.R1; if (near(OA.idealGain('inamp', p) * (v2 - v1), (p.R3 / p.R2) * (o2 - o1), 1e-9)) iOk++; }
  const ia = OA.analyse('inamp', { R1: 25e3, Rg: 1e3, R2: 10e3, R3: 10e3, vd: 0.01 });
  is(iOk === 200 && OA.idealGain('inamp', { R1: 25e3, Rg: 1e3, R2: 10e3, R3: 10e3 }) === 51, `200 random in-amps match the two stage solve, gain 51 with 25k and 1k (${iOk})`);
  // Cascade of two poles: |H| = 1/√2 at the returned frequency.
  let cOk = 0;
  for (let k = 0; k < 200; k++) { const f1 = 10 ** (2 + 5 * Math.random()), f2 = 10 ** (2 + 5 * Math.random()), f = OA.cascadeF3(f1, f2), h = 1 / Math.sqrt((1 + (f / f1) ** 2) * (1 + (f / f2) ** 2)); if (near(h, Math.SQRT1_2, 1e-9) && f < Math.min(f1, f2)) cOk++; }
  is(cOk === 200 && near(OA.cascadeF3(1e3, 1e3), 1e3 * Math.sqrt(Math.SQRT2 - 1), 1e-12) && ia.rows.some((r) => r[0].startsWith('Bandwidth')), `two pole cascade bandwidth (${cOk}, equal poles give 0.6436 f)`);
  // Reactive circuits against a direct complex nodal solve with an ideal op amp.
  const C = (re, im = 0) => ({ re, im }), add = (a, b) => C(a.re + b.re, a.im + b.im), sub = (a, b) => C(a.re - b.re, a.im - b.im), mul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re), dv = (a, b) => { const m = b.re * b.re + b.im * b.im; return C((a.re * b.re + a.im * b.im) / m, (a.im * b.re - a.re * b.im) / m); };
  const zc = (Cv, w) => dv(C(1), C(0, w * Cv)), parZ = (a, b) => dv(mul(a, b), add(a, b));
  const ref = {
    integrator: (p, w) => dv(mul(C(-1), parZ(C(p.Rf), zc(p.C, w))), C(p.R)),
    differentiator: (p, w) => dv(C(-p.R), zc(p.C, w)),
    lpf: (p, w) => mul(dv(zc(p.C, w), add(C(p.R), zc(p.C, w))), C(1 + p.Rf / p.Rg)),
    // Sallen Key: node X between R1 and R2, node P at the plus input, Vo = Vp. Solve two nodal equations for Vp.
    sallenkey: (p, w) => { const y1 = C(1 / p.R1), y2 = C(1 / p.R2), yc1 = C(0, w * p.C1), yc2 = C(0, w * p.C2);
      // KCL at P: (Vx − Vp) y2 = Vp yc2  =>  Vx = Vp (y2 + yc2) / y2.  KCL at X: (1 − Vx) y1 = (Vx − Vp) yc1 + (Vx − Vp) y2.
      const k = dv(add(y2, yc2), y2); // Vx = k Vp
      // y1 − k Vp y1 = (k − 1) Vp (yc1 + y2)  =>  Vp = y1 / (k y1 + (k − 1)(yc1 + y2))
      return dv(y1, add(mul(k, y1), mul(sub(k, C(1)), add(yc1, y2)))); },
  };
  let xOk = 0, xN = 0;
  for (const id of Object.keys(ref)) for (let k = 0; k < 150; k++) {
    const p = { R: rr(), C: 10 ** (-11 + 5 * Math.random()), Rf: rr(), Rg: rr(), R1: rr(), R2: rr(), C1: 10 ** (-11 + 5 * Math.random()), C2: 10 ** (-11 + 5 * Math.random()) }, f = 10 ** (1 + 5 * Math.random()), w = 2 * Math.PI * f;
    const [a, b] = OA.H(id, p, f), r = ref[id](p, w); xN++;
    if (near(a, r.re, 1e-8) && near(b, r.im, 1e-8)) xOk++;
  }
  is(xOk === xN, `integrator, differentiator, first order and Sallen Key against a complex nodal solve (${xOk}/${xN})`);
  const lp = { R: 10e3, C: 10e-9, Rg: 10e3, Rf: 10e3 }, fcl = 1 / (2 * Math.PI * 10e3 * 10e-9);
  const hl = OA.H('lpf', lp, fcl), sk = { R1: 10e3, R2: 10e3, C1: 20e-9, C2: 10e-9 }, f0 = 1 / (2 * Math.PI * Math.sqrt(10e3 * 10e3 * 20e-9 * 10e-9)), hs0 = OA.H('sallenkey', sk, f0);
  is(near(Math.hypot(...hl), 2 * Math.SQRT1_2, 1e-12) && near(Math.hypot(...hs0), Math.SQRT1_2, 1e-12), 'first order gain is A0/√2 at fc; equal R, C1 = 2 C2 Sallen Key has |H| = Q = 0.7071 at f0');
  const skr = OA.analyse('sallenkey', { ...sk, f: 1e3 });
  is(skr.rows.find((r) => r[0] === 'Q')[1] === '0.7071' && skr.rows.find((r) => r[0] === 'f0')[1] === '1.125 kHz', 'Sallen Key readouts');
  // Integrator unity gain frequency and the DC limit.
  const ig = OA.analyse('integrator', { R: 10e3, C: 10e-9, Rf: 1e6, f: 1e3 });
  is(ig.rows.find((r) => r[0] === 'Unity gain frequency')[1] === '1.592 kHz' && ig.rows.find((r) => r[0] === 'DC gain limit')[1] === '−100' && near(ig.osNg, 101), 'integrator fu, DC limit and offset gain');
  // Schmitt: sweep Vin up then down with a ±Vsat output and positive feedback, read where it flips.
  const sch = { R1: 100e3, R2: 10e3, vsat: 13 }, b = sch.R2 / (sch.R1 + sch.R2);
  let out = sch.vsat, up = NaN, dn = NaN;
  for (let v = -5; v <= 5; v += 1e-4) { const vp = out * b; if (out > 0 && v > vp) { out = -sch.vsat; up = v; } }
  for (let v = 5; v >= -5; v -= 1e-4) { const vp = out * b; if (out < 0 && v < vp) { out = sch.vsat; dn = v; } }
  const sr = OA.analyse('schmitt', sch);
  is(near(up, 13 * b, 2e-4) && near(dn, -13 * b, 2e-4) && sr.rows[0][1] === '1.182 V' && sr.rows[2][1] === '2.364 V' && sr.rows.some((r) => r[0] === 'Output switching time' && r[1] === '52.00 µs'), `Schmitt thresholds from a swept simulation (${up.toFixed(4)}, ${dn.toFixed(4)} V)`);
  // The page's worked numbers.
  const w741 = { ...OA.PARTS['741'], vos: OA.VOS_DEFAULT }, w071 = { ...OA.PARTS.tl071, vos: OA.VOS_DEFAULT };
  const g = (r, k) => r.rows.find((x) => x[0].startsWith(k))[1];
  const a1 = OA.analyse('noninv', OA.defaults('noninv'), w741), a3 = OA.analyse('inverting', OA.defaults('inverting'), w071);
  is(g(a1, 'Ideal gain') === '10' && g(a1, 'Closed loop') === '100.0 kHz' && g(a1, 'Full power') === '79.58 kHz' && g(a3, 'Closed loop') === '272.7 kHz' && g(a3, 'Full power') === '2.069 MHz', `worked examples (${g(a1, 'Closed loop')}, ${g(a1, 'Full power')}, ${g(a3, 'Closed loop')}, ${g(a3, 'Full power')})`);
  is(near(OA.PARTS['741'].gbw, 1e6) && near(OA.PARTS['741'].sr, 0.5e6) && near(OA.PARTS.tl071.gbw, 3e6) && near(OA.PARTS.tl071.sr, 13e6), 'part presets match the op amp lab (TI LM741 and TL071)');
  // Corner sweep: every configuration at the extremes of every value gives finite, well formatted rows.
  let cn = 0, cbad = 0;
  for (const c of OA.CONFIGS) for (const lo of [true, false]) for (const k of c.params.map((x) => x.k)) {
    const p = OA.defaults(c.id); const q = c.params.find((x) => x.k === k);
    p[k] = q.unit === 'V' ? (lo ? -10 : 10) : q.unit === 'Hz' ? (lo ? 0.1 : 1e7) : (lo ? (q.unit === 'F' ? 1e-12 : 1) : (q.unit === 'F' ? 1e-3 : 1e8));
    const r = OA.analyse(c.id, p); cn++;
    if (!r.rows.every(([x, y]) => typeof y === 'string' && y && !/NaN|undefined|Infinity|n\/a/.test(y)) || !r.steps.every((st) => st.t && st.tex && !/NaN|undefined|Infinity/.test(st.tex))) { cbad++; console.error('   corner', c.id, k, lo, JSON.stringify(r.rows)); }
  }
  is(cbad === 0, `corner sweep: ${cn} extreme settings over ${OA.CONFIGS.length} configurations give clean numbers`);
  const thr = (f) => { try { f(); return false; } catch { return true; } };
  is(thr(() => OA.analyse('inverting', { Rin: 0, Rf: 1e3, vin: 1 })) && thr(() => OA.analyse('noninv', { Rg: NaN, Rf: 1e3, vin: 1 })) && thr(() => OA.analyse('lpf', { R: 1, C: 1e-9, Rg: 1, Rf: 1, f: 0 })) && thr(() => OA.analyse('nope', {})), 'zero, missing and unknown inputs are refused');
  // Hash and schematics.
  const h = OA.parseHash('#c=sallenkey&R1=4k7&part=tl071');
  is(h.c === 'sallenkey' && h.vals.R1 === '4k7' && h.vals.C2 === '10n' && h.part === 'tl071' && OA.parseHash('#c=zz').c === 'inverting' && OA.parseHash('').vals.vin === '0.1', 'hash parse, defaults and bad config');
  is(JSON.stringify(OA.parseHash('#' + OA.makeHash(h))) === JSON.stringify(h), 'hash round trip');
  is(OA.CONFIGS.every((c) => { const sv = OA.schematic(c.id); return sv.startsWith('<svg') && sv.endsWith('</svg>') && (sv.match(/<path/g) || []).length >= 3 && !/NaN|undefined/.test(sv); }), 'every configuration has a clean schematic');
  const page = oaRead('src/tool-pages/op-amp-cheat-sheet.astro', 'utf8'), comp = oaRead('src/components/tools/OpAmpCheatSheetTool.astro', 'utf8'), eng = oaRead('src/sim/op-amp-cheat-sheet.js', 'utf8');
  const tries = [...page.matchAll(/data-try href="#([^"]+)"/g)].map((m) => OA.parseHash('#' + m[1].replace(/&amp;/g, '&')));
  is(tries.length === 3 && tries.every((t) => Object.values(t.vals).every((v) => Number.isFinite(OA.parseSI(v)))), 'Try it links load valid designs');
  const zc2 = oaRead('docs/zentacalculator-urls.txt', 'utf8');
  is([...page.matchAll(/https:\/\/zentacalculator\.com\/[^"]+/g)].every((m) => zc2.includes(m[0])) && OA.CONFIGS.filter((c) => c.calc).every((c) => zc2.includes('https://zentacalculator.com/' + c.calc)), 'zentacalculator links are on the allowed list');
  is(![page, comp, eng].some((s2) => /[–—]|[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(s2)), 'no en or em dash or emoji');
  console.log(`${bad ? 'FAIL' : 'PASS'}  op amp cheat sheet: ${OA.CONFIGS.length} configurations, gains against nodal solves (500 random), filters against complex solves (${xN}), Schmitt sweep, ${cn} corner settings, ${n} checks`);
  if (bad) { console.error('Op amp cheat sheet tests failed.'); process.exit(1); }
}

// Reverse polarity lab and design (src/sim/reverse-polarity.js, /designs/reverse-polarity-protection/): datasheet points,
// the RDS(on) model, closed form junction temperature against the iterated solution, the gate turn on delay against the
// time stepped run, blocking when reversed, the design's spec vs result rows, and a corner sweep over every lab control.
{
  const RP = await import('../src/sim/reverse-polarity.js');
  let bad = 0, n = 0;
  const is = (ok, msg) => { n++; if (!ok) { bad++; console.error(`  FAIL reverse polarity: ${msg}`); } };
  const near = (a, b, rel = 1e-9) => Math.abs(a - b) <= rel * Math.max(1e-12, Math.abs(b));
  // Datasheet points of the RDS(on) model.
  is(near(RP.rds25(10, false), 7.5e-3) && near(RP.rds25(10, true), 9.4e-3) && near(RP.rds25(4.5, false), 13e-3) && near(RP.rds25(4.5, true), 16e-3), 'RDS(on) equals the datasheet at -10 V and -4.5 V');
  is(near(RP.rds25(16, true), 9.4e-3) && RP.rds25(2.4, true) === Infinity && RP.rds25(1.9, false) === Infinity, 'no credit above 10 V; off below Vth');
  is(near(RP.kT(25), 1) && near(RP.kT(125), 14.7 / 9.4) && near(RP.kT(175), 17.8 / 9.4), 'temperature factor passes through the datasheet 125 and 175 °C points');
  let mono = true; for (let v = 2.6; v < 12; v += 0.1) mono = mono && RP.rds25(v + 0.1, true) <= RP.rds25(v, true) + 1e-15; is(mono, 'RDS(on) never rises with more gate drive');
  // Typical, small and large values: drop = I × RDS × k(TJ), TJ closed form, diode drop at 3 A and 25 °C equals the datasheet maximum.
  for (const [vin, il, ta, worst] of [[12, 3, 25, false], [9, 3, 85, true], [16, 0.1, -40, false], [12, 5, 85, true], [35, 2, 25, false], [6, 1, 25, true]]) {
    const p = { mode: 'pmos', vin, il, ta, r1: 10000, worst }, s = RP.steady(p), tj = RP.tjTheory(p);
    const vgs = RP.gateDrive(vin, worst ? RP.D1.vzMin : RP.D1.vzNom);
    is(near(s.tj, tj, 1e-9), `P-MOSFET TJ closed form ${tj} vs iterated ${s.tj} (${vin} V, ${il} A, ${ta} °C)`);
    is(near(s.drop, il * RP.rds25(vgs, worst) * RP.kT(tj), 1e-9), `P-MOSFET drop at ${vin} V, ${il} A`);
  }
  for (const m of ['rect', 'schottky']) {
    const d = RP.DIODES[m];
    is(near(RP.diodeDrop(d, 3, 25), d.vf3), `${d.part} drop at 3 A, 25 °C equals the datasheet ${d.vf3} V`);
    for (const [il, ta] of [[3, 25], [0.1, -40], [5, 85]]) { const p = { mode: m, vin: 12, il, ta }, s = RP.steady(p); is(near(s.tj, RP.tjTheory(p), 1e-9), `${d.part} TJ closed form at ${il} A, ${ta} °C`); }
    is(near(RP.diodeLeak(d, 25), d.ir25) && near(RP.diodeLeak(d, d.tHot), d.irHot), `${d.part} leakage passes through both datasheet points`);
  }
  // Blocking: reversed battery gives no load current with any protection, and a large current with none.
  for (const m of ['rect', 'schottky', 'pmos']) { const s = RP.steady({ mode: m, vin: -16, il: 3, ta: 85, r1: 10000 }); is(s.vout === 0 && Math.abs(s.iin) < 0.03 && s.state === 'Blocked', `${m} blocks −16 V`); }
  { const s = RP.steady({ mode: 'none', vin: -16, il: 3, ta: 25 }); is(near(s.iin, -(16 - 0.7) / 0.1) && s.vout === -0.7, 'no protection: reverse current through the assumed path'); }
  // Gate turn on: the time stepped run against R1·C·ln(V/(V − Vth)).
  for (const r1 of RP.R1_LIST) for (const vin of [4, 12, 35]) {
    const p = { mode: 'pmos', vin, il: 3, ta: 25, r1, worst: false }, sim = RP.timeSim(p), target = Math.min(vin, RP.D1.vzNom);
    is(near(sim.ton, r1 * RP.C_GATE * Math.log(target / (target - RP.Q1.vthTyp)), 1e-9), `turn on delay R1 ${r1}, ${vin} V`);
    is(sim.T >= sim.t0 + 10 * sim.tau && near(sim.vout[sim.N], vin - sim.ss.drop, 1e-3), `time run settles to the steady state (R1 ${r1}, ${vin} V)`);
  }
  // The design: every spec vs result row passes, the worst corner is the max of all corners, the chosen R1 keeps D1 cool.
  const D = RP.design();
  is(D.results.length >= 6 && D.results.every((r) => r.pass), `design spec vs result rows all pass (${D.results.filter((r) => !r.pass).map((r) => r.req).join(', ')})`);
  is(D.corners.length === 36 && D.worst.drop === Math.max(...D.corners.map((c) => c.drop)) && D.worst.drop < 0.1, `worst corner ${D.worst.drop}`);
  is(D.r1c.pz35 < RP.D1.ptot && D.r1s.find((r) => r.r1 === 1000).pz35 > RP.D1.ptot, 'R1 1 kΩ overloads the Zener at 35 V, 10 kΩ does not');
  is(!D.opts.find((o) => o.mode === 'rect').ok && !D.opts.find((o) => o.mode === 'schottky').ok && D.opts.find((o) => o.mode === 'pmos').ok, 'only the P-MOSFET meets the spec at 3 A, 85 °C');
  // Corner sweep over every lab control: all outputs finite and bounded, every theory row passes.
  let cn = 0;
  for (const mode of RP.MODES) for (const vin of [-16, -1, 0, 1, 3, 9, 16, 35]) for (const il of [0.1, 3, 5]) for (const ta of [-40, 85]) for (const r1 of [1000, 100000]) for (const worst of [false, true]) {
    cn++;
    const p = { mode, vin, il, ta, r1, worst }, s = RP.steady(p), sim = RP.timeSim(p), rows = RP.theoryRows(p, sim);
    const vals = [s.drop, s.vout, s.iin, s.P, s.tj, ...sim.vout, ...sim.iin, ...sim.vsg];
    const ok = vals.every(Number.isFinite) && s.tj >= ta - 1e-9 && s.tj < 400 && s.drop >= 0 && Math.abs(s.vout) <= Math.abs(vin) + 1e-9 && rows.every((r) => r.note || r.pass);
    if (!ok) is(false, `corner ${JSON.stringify(p)}: ${rows.filter((r) => !r.note && !r.pass).map((r) => r.name).join(', ') || 'out of bounds'}`);
    const c = RP.dropVsCurrent(p, 10), v = RP.dropVsInput(p, 10);
    if (![...c.typ, ...c.max, ...v.typ, ...v.max].every(Number.isFinite)) is(false, `curves not finite at ${JSON.stringify(p)}`);
  }
  console.log(`${bad ? 'FAIL' : 'PASS'}  reverse polarity: RDS(on) model on the datasheet points, TJ closed form, gate delay, blocking, design rows, ${cn} corners, ${n} checks`);
  if (bad) { console.error('Reverse polarity tests failed.'); process.exit(1); }
}

// Power switch lab (src/sim/powerswitch.js), SCR modes: DC latching against the closed forms and an independent
// backward Euler reference, AC phase control against the textbook formulas (ideal SCR), the closed forms with the
// TN1205H drop and IH turn off, brute force quadrature, the full wave formula halved, and a corner sweep over every
// lab control in both modes.
{
  const PS = await import('../src/sim/powerswitch.js');
  let bad = 0, n = 0;
  const is = (ok, msg) => { n++; if (!ok) { bad++; console.error(`  FAIL power switch: ${msg}`); } };
  const near = (a, b, rel = 1e-9, abs = 1e-12) => Math.abs(a - b) <= Math.max(abs, rel * Math.abs(b));
  const D = PS.TN1205H;
  is(D.IL === 0.04 && D.IH === 0.02 && D.IGT === 0.005 && D.VGT === 1.3 && D.Vt0 === 0.8 && D.Rd === 0.03, 'device constants equal the TN1205H datasheet limits');
  // DC: typical, small and large values. Every theory row of the lab passes, and the latch and hold decisions match.
  for (const q of [{}, { Vs: 5, R: 2200 }, { Vs: 48, R: 10, keep: 0.05 }, { L: 10e-3 }, { L: 100e-3, tw: 5e-3 }, { L: 50e-3, R: 47, keep: 0.1 }, { Vs: 6, R: 100 }, { Vgg: 3.3, Rg: 470 }, { keep: 0.5 }]) {
    const a = PS.analyseDC(q), th = a.th, ev = a.sim.ev;
    is(a.rows.every((r) => r.pass), `DC rows pass at ${JSON.stringify(q)}: ${a.rows.filter((r) => !r.pass).map((r) => r.name).join(', ')}`);
    is(th.latched === ev.latched && th.holds === !!ev.onEnd, `DC latch and hold decisions at ${JSON.stringify(q)}`);
    if (th.latched) is(near(ev.i1, th.i1, 1e-9), `DC on-state current before the step at ${JSON.stringify(q)}`);
  }
  // Hand values: 12 V, 220 Ω: Ion = 11.2 / 220.03 = 50.90 mA, latches; 30 % supply leaves 12.73 mA, below IH, drops out.
  { const t = PS.theoryDC({}); is(near(t.Ion, 11.2 / 220.03) && t.latched && !t.holds && near(t.I2, (3.6 - 0.8) / 220.03), 'DC default by hand'); }
  // Shortest latching pulse: at tw = twMin the current at the gate end equals IL.
  for (const L of [1e-3, 10e-3, 100e-3]) { const t = PS.theoryDC({ L }); is(near(PS.theoryDC({ L, tw: t.twMin }).iGE, D.IL, 1e-9), `DC twMin gives IL at L = ${L}`); }
  // Independent check of the exact stepping: backward Euler with a 0.2 µs step, current at the gate end and dropout time.
  for (const q of [{ L: 10e-3 }, { L: 100e-3, tw: 2e-3 }, { L: 20e-3, R: 47, keep: 0.1 }]) {
    const p = { ...PS.DEFAULTS, ...q }, Rt = p.R + D.Rd, h = 0.2e-6; let i = 0, t = PS.TG; const tE = PS.TG + p.tw;
    while (t < tE - h / 2) { i = (i + (h / p.L) * (p.Vs - D.Vt0)) / (1 + (h * Rt) / p.L); t += h; }
    const a = PS.analyseDC(q); is(near(a.sim.ev.iGateEnd, i, 2e-3), `DC gate end current vs backward Euler at ${JSON.stringify(q)} (${a.sim.ev.iGateEnd} vs ${i})`);
    if (a.th.latched && !a.th.holds) {
      while (t < PS.TDROP - h / 2) { i = (i + (h / p.L) * (p.Vs - D.Vt0)) / (1 + (h * Rt) / p.L); t += h; }
      while (i >= D.IH) { i = (i + (h / p.L) * (p.keep * p.Vs - D.Vt0)) / (1 + (h * Rt) / p.L); t += h; }
      is(Math.abs(a.sim.ev.tOff - t) < 2 * h + 2e-3 * (t - PS.TDROP), `DC dropout time vs backward Euler at ${JSON.stringify(q)} (${a.sim.ev.tOff} vs ${t})`);
    }
  }
  // AC: the half wave closed forms against brute force quadrature and against the full wave formula halved.
  const quad = (f, a, b, m = 200000) => { let s = 0; const h = (b - a) / m; for (let k = 0; k < m; k++) s += f(a + (k + 0.5) * h); return s * h; };
  for (const src of ['120', '230']) for (const alpha of [0, 1, 30, 60, 90, 135, 179, 180]) {
    const Vm = PS.sourceOf({ src }).Vm, al = (alpha * Math.PI) / 180, t = PS.theoryAC({ src, alpha, ideal: true });
    is(near(t.vavg, quad((x) => Vm * Math.sin(x), al, Math.PI) / (2 * Math.PI), 1e-6, 1e-9), `ideal average by quadrature, ${src} V, α ${alpha}`);
    is(near(t.vrms, Math.sqrt(quad((x) => (Vm * Math.sin(x)) ** 2, al, Math.PI) / (2 * Math.PI)), 1e-6, 1e-9), `ideal RMS by quadrature, ${src} V, α ${alpha}`);
    const fwAvg = (Vm / Math.PI) * (1 + Math.cos(al)), fwRms = (Vm / Math.SQRT2) * Math.sqrt(Math.max(0, (Math.PI - al) / Math.PI + Math.sin(2 * al) / (2 * Math.PI)));
    is(near(t.vavg, fwAvg / 2, 1e-12, 1e-12) && near(t.vrms, fwRms / Math.SQRT2, 1e-9, 1e-9), `half wave equals the full wave formulas halved (power), ${src} V, α ${alpha}`);
    is(near(t.vavg, t.ideal.vavg, 1e-12, 1e-12) && near(t.vrms, t.ideal.vrms, 1e-9, 1e-9), `ideal closed form equals the textbook form, ${src} V, α ${alpha}`);
    for (const Rac of [10, 100, 4700]) {
      const r = PS.theoryAC({ src, alpha, Rac }), Rt = Rac + D.Rd, cur = (x) => (Vm * Math.sin(x) - D.Vt0) / Rt, a1 = (r.t1 * Math.PI) / 180, a2 = (r.t2 * Math.PI) / 180;
      is(near(r.vavg, (Rac * quad(cur, a1, a2, 50000)) / (2 * Math.PI), 1e-6, 1e-9) && near(r.vrms, Rac * Math.sqrt(quad((x) => cur(x) ** 2, a1, a2, 50000) / (2 * Math.PI)), 1e-6, 1e-9), `TN1205H closed forms by quadrature, ${src} V, α ${alpha}, R ${Rac}`);
      const a = PS.analyseAC({ src, alpha, Rac });
      is(a.rows.every((x) => x.pass), `AC rows pass at ${src} V, α ${alpha}, R ${Rac}: ${a.rows.filter((x) => !x.pass).map((x) => x.name).join(', ')}`);
    }
  }
  // Hand values: 230 V, α 60°, ideal: Vavg = 325.27 × 1.5 / 2π = 77.65 V; 120 V, α 90°: Vm/2π = 27.01 V, Vrms Vm/(2√2) = 60 V.
  is(near(PS.theoryAC({ alpha: 60, ideal: true }).vavg, (230 * Math.SQRT2 * 1.5) / (2 * Math.PI)), '230 V, α 60° ideal average by hand');
  { const t = PS.theoryAC({ src: '120', alpha: 90, ideal: true }); is(near(t.vavg, (120 * Math.SQRT2) / (2 * Math.PI)) && near(t.vrms, 60), '120 V, α 90° ideal by hand'); }
  // Natural commutation: with the TN1205H the current stops where it falls to IH, just before the voltage zero.
  { const a = PS.analyseAC({ alpha: 60, Rac: 100 }); is(a.meas.off < 180 && near(a.meas.off, 180 - (Math.asin((0.8 + 0.02 * 100.03) / (230 * Math.SQRT2)) * 180) / Math.PI, 1e-9), 'TN1205H turns off at IH before 180°'); }
  // A weak gate fires nothing; a short pulse at α = 0 into a high resistance fails to latch.
  is(PS.analyseAC({ Vgg: 3.3, Rg: 2200 }).meas.vrms === 0, 'gate below IGT: no output');
  { const a = PS.analyseAC({ alpha: 0, Rac: 4700, tw: 100e-6 }); is(!a.c.latched && a.meas.cond < 3, 'α 0, 4.7 kΩ, 100 µs pulse: not latched'); }
  // Corner sweep over every control in both modes: outputs finite and bounded, every theory row passes.
  let cn = 0;
  for (const Vs of [5, 48]) for (const R of [10, 2200]) for (const L of [0, 100e-3]) for (const keep of [0, 1]) for (const Vgg of [3.3, 12]) for (const Rg of [100, 2200]) for (const tw of [5e-6, 5e-3]) {
    cn++; const q = { Vs, R, L, keep, Vgg, Rg, tw }, a = PS.analyseDC(q), o = a.sim.out;
    const ok = [...o.ia, ...o.il, ...o.vak, ...o.ig].every(Number.isFinite) && o.ia.every((x) => x >= 0 && x <= Vs / R + 1e-12) && o.vak.every((x) => x <= Vs + 1e-9) && a.rows.every((r) => r.pass);
    if (!ok) is(false, `DC corner ${JSON.stringify(q)}: ${a.rows.filter((r) => !r.pass).map((r) => r.name).join(', ') || 'out of bounds'}`);
    const sw = PS.sweepDC(q); if (![...sw.ige, ...sw.igeT, ...sw.iend, ...sw.iendT].every(Number.isFinite)) is(false, `DC sweep not finite at ${JSON.stringify(q)}`);
  }
  for (const src of ['120', '230']) for (const alpha of [0, 180, 90]) for (const Rac of [10, 4700]) for (const ideal of [false, true]) for (const Vgg of [3.3, 12]) for (const Rg of [100, 2200]) for (const tw of [5e-6, 5e-3]) {
    cn++; const q = { src, alpha, Rac, ideal, Vgg, Rg, tw }, a = PS.analyseAC(q), m = a.meas, Vm = a.S.Vm;
    const ok = Object.values(m).every(Number.isFinite) && [...a.sim.v, ...a.sim.vr, ...a.sim.vak, ...a.sim.i].every(Number.isFinite) && m.vavg >= 0 && m.vavg <= Vm / Math.PI + 1e-9 && m.vrms <= Vm / 2 + 1e-9 && m.cond >= 0 && m.cond <= 180 + 1e-9 && m.ipk <= Vm / Rac + 1e-12 && a.rows.every((r) => r.pass);
    if (!ok) is(false, `AC corner ${JSON.stringify(q)}: ${a.rows.filter((r) => !r.pass).map((r) => r.name).join(', ') || 'out of bounds'}`);
  }
  { const s = PS.sweepAC({ src: '120' }); is([...s.vavg, ...s.vrms, ...s.tavg, ...s.trms].every(Number.isFinite) && s.vavg.every((v, k) => near(v, s.tavg[k], 1e-6, 1e-6)), 'AC sweep matches the closed form at every angle'); }
  console.log(`${bad ? 'FAIL' : 'PASS'}  power switch (SCR): DC latching vs closed form and backward Euler, AC phase control vs textbook, quadrature and full wave formulas, ${cn} corners, ${n} checks`);
  if (bad) { console.error('Power switch tests failed.'); process.exit(1); }
}

// Power switch lab (src/sim/powerswitch.js), controlled rectifier and IGBT vs MOSFET modes. Rectifier: every case
// (half wave R, R-L, R-L with freewheel diode, full bridge R, R-L continuous and discontinuous) at small, typical and
// large R and L against the Williams chapter 14 closed forms written out again here, an independent backward Euler
// run, the analytic periodic current of the continuous bridge, and a corner sweep. IGBT: datasheet points, closed
// forms written out again, exact per segment integrals of the waveforms, the crossover, and a corner sweep.
{
  const PS = await import('../src/sim/powerswitch.js');
  let bad = 0, n = 0, cn = 0;
  const is = (ok, msg) => { n++; if (!ok) { bad++; console.error(`  FAIL power switch (rect, igbt): ${msg}`); } };
  const near = (a, b, rel = 1e-9, abs = 1e-12) => Math.abs(a - b) <= Math.max(abs, rel * Math.abs(b));
  const R2D = 180 / Math.PI;
  // Closed forms, written independently of the engine.
  const ref = (q) => {
    const src = q.src ?? '230', Vrms = src === '120' ? 120 : 230, f = src === '120' ? 60 : 50, Vm = Vrms * Math.SQRT2, w = 2 * Math.PI * f;
    const R = q.Rr, L = q.Lr, al = (q.alpha * Math.PI) / 180, phi = Math.atan((w * L) / R), full = q.topo === 'full', fwd = !full && q.fwd;
    if (q.alpha >= 180) return { Vm, vo: 0, beta: NaN, cont: false };
    if (L === 0 || fwd) return { Vm, phi, vo: ((full ? 1 : 0.5) * Vm * (1 + Math.cos(al))) / Math.PI, beta: L === 0 ? Math.PI : NaN, cont: L > 0, vrms: Vm * Math.sqrt((Math.PI - al) / ((full ? 2 : 4) * Math.PI) + Math.sin(2 * al) / ((full ? 4 : 8) * Math.PI)) };
    if (full && al <= phi) return { Vm, phi, vo: ((2 * Vm) / Math.PI) * Math.cos(al), beta: NaN, cont: true };
    // β: march the current formula in 0.01° steps from α + 0.01°, then bisect the sign change.
    const t = Math.tan(phi), i = (th) => Math.sin(th - phi) - Math.sin(al - phi) * Math.exp(-(th - al) / t);
    let a = al + 1e-4, b = a; while (i(b + 1e-4) > 0) b += 1e-4; a = b; b += 1e-4;
    for (let k = 0; k < 60; k++) { const m = (a + b) / 2; if (i(m) > 0) a = m; else b = m; }
    const beta = (a + b) / 2;
    return { Vm, phi, vo: ((full ? 1 : 0.5) * Vm * (Math.cos(al) - Math.cos(beta))) / Math.PI, beta, cont: false };
  };
  // Every case at small, typical and large R and L, both mains.
  for (const src of ['120', '230']) for (const topo of ['half', 'full']) for (const fwd of topo === 'half' ? [false, true] : [false]) for (const Rr of [10, 22, 470]) for (const Lr of [0, 10e-3, 100e-3, 1]) for (const alpha of [0, 30, 60, 90, 150, 179]) {
    const q = { src, topo, fwd, Rr, Lr, alpha }, a = PS.analyseRect(q), r = ref(q), m = a.meas, tag = JSON.stringify(q);
    is(a.rows.every((x) => x.pass), `rect rows pass at ${tag}: ${a.rows.filter((x) => !x.pass).map((x) => x.name).join(', ')}`);
    is(near(m.vavg, r.vo, 1e-5, 1e-6 * r.Vm), `rect average voltage vs closed form at ${tag} (${m.vavg} vs ${r.vo})`);
    is(near(m.iavg, r.vo / Rr, 1e-5, 1e-6 * r.Vm / Rr), `rect average current Vo/R at ${tag}`);
    if (Lr > 0 && !Number.isNaN(r.beta)) is(near(m.beta, r.beta * R2D, 1e-6), `rect extinction angle at ${tag} (${m.beta} vs ${r.beta * R2D})`);
    if (Lr > 0 && !(topo === 'half' && fwd)) is(m.cont === r.cont, `rect conduction mode at ${tag}`);
    if (Lr === 0) is(near(m.vrms, r.vrms, 1e-5, 1e-6 * r.Vm), `rect RMS voltage at ${tag}`);
    is(m.resid < 1e-6, `rect periodic steady state at ${tag} (residual ${m.resid})`);
  }
  // Hand values: 230 V, R only, α 60°: half wave 325.27 × 1.5/2π = 77.65 V, full bridge twice that.
  { const Vm = 230 * Math.SQRT2; is(near(PS.analyseRect({ topo: 'half', Lr: 0, alpha: 60 }).meas.vavg, (Vm * 1.5) / (2 * Math.PI), 1e-6) && near((Vm * 1.5) / (2 * Math.PI), 77.65, 1e-4), '230 V half wave R, α 60°: 77.65 V');
    is(near(PS.analyseRect({ topo: 'full', Lr: 0, alpha: 60 }).meas.vavg, (Vm * 1.5) / Math.PI, 1e-6), '230 V full bridge R, α 60°: 155.3 V'); }
  // Continuous full bridge: Vo = 2Vm cos α/π, and the start current equals the analytic periodic value
  // I0 = −(Vm/Z) sin(α − φ)(1 + e^(−π/tan φ))/(1 − e^(−π/tan φ)).
  for (const [src, Rr, Lr, alpha] of [['230', 10, 1, 30], ['120', 22, 0.47, 45], ['230', 22, 0.1, 0]]) {
    const a = PS.analyseRect({ src, topo: 'full', Rr, Lr, alpha }), c = a.c, al = (alpha * Math.PI) / 180, E = Math.exp(-Math.PI / Math.tan(c.phi));
    const I0 = (-(c.Vm / c.Z) * Math.sin(al - c.phi) * (1 + E)) / (1 - E);
    is(a.meas.cont && near(a.meas.vavg, ((2 * c.Vm) / Math.PI) * Math.cos(al), 1e-5), `continuous bridge 2Vm cos α/π at ${src} V, ${Rr} Ω, ${Lr} H, α ${alpha}`);
    is(near(a.meas.i0, I0, 1e-6), `continuous bridge periodic current at α (${a.meas.i0} vs ${I0})`);
  }
  // Independent backward Euler run (0.002° steps) of the half wave R-L from zero current over one cycle.
  for (const [Rr, Lr, alpha] of [[22, 0.1, 60], [10, 1, 30], [470, 0.47, 90]]) {
    const Vm = 230 * Math.SQRT2, w = 100 * Math.PI, h = (0.002 * Math.PI) / 180, X = w * Lr, al = (alpha * Math.PI) / 180;
    let i = 0, sv = 0, on = true, th = al;
    while (th < al + 2 * Math.PI - h / 2) { th += h; if (on) { i = (i + (h / X) * Vm * Math.sin(th)) / (1 + (h * Rr) / X); if (i <= 0) { i = 0; on = false; } } sv += on ? Vm * Math.sin(th) * h : 0; }
    const a = PS.analyseRect({ topo: 'half', Rr, Lr, alpha });
    is(near(a.meas.vavg, sv / (2 * Math.PI), 2e-4, 1e-3), `half wave R-L vs backward Euler at ${Rr} Ω, ${Lr} H, α ${alpha} (${a.meas.vavg} vs ${sv / (2 * Math.PI)})`);
  }
  // Freewheel diode: the load voltage never goes negative and the average equals the R load value.
  { const a = PS.analyseRect({ topo: 'half', fwd: true, Rr: 10, Lr: 1, alpha: 45 }); is(Math.min(...a.sim.vo) >= -1e-9 && a.meas.dAvg > 0, 'freewheel diode clamps the load voltage at zero'); }
  // Corner sweep over every rectifier control: extremes plus midpoints.
  for (const src of ['120', '230']) for (const topo of ['half', 'full']) for (const fwd of [false, true]) for (const Rr of [10, 47, 470]) for (const Lr of [0, 0.1, 1]) for (const alpha of [0, 45, 90, 135, 180]) {
    cn++; const q = { src, topo, fwd, Rr, Lr, alpha }, a = PS.analyseRect(q), m = a.meas, Vm = a.c.Vm, s = a.sim;
    const ok = [m.vavg, m.vrms, m.iavg, m.irms, m.p, m.ripple, m.scrAvg, m.scrRms, m.dAvg, m.cond].every(Number.isFinite) && [...s.vo, ...s.i, ...s.v, ...s.th].every(Number.isFinite)
      && m.vavg >= -1e-9 && Math.abs(m.vavg) <= (2 * Vm) / Math.PI + 1e-9 && m.vrms <= Vm / Math.SQRT2 + 1e-9 && m.iavg >= -1e-12 && Math.min(...s.i) >= -1e-12 && Math.max(...s.i) <= Vm / Rr + 1e-9
      && m.cond >= 0 && m.cond <= 360 + 1e-9 && m.resid < 1e-6 && a.rows.every((r) => r.pass);
    if (!ok) is(false, `rect corner ${JSON.stringify(q)}: ${a.rows.filter((r) => !r.pass).map((r) => r.name).join(', ') || 'out of bounds'}`);
  }
  for (const topo of ['half', 'full']) { const s = PS.sweepRect({ topo, Rr: 10, Lr: 1 }); is([...s.vavg, ...s.tavg, ...s.cond, ...s.tcond].every(Number.isFinite) && s.vavg.every((v, k) => near(v, s.tavg[k], 1e-4, 1e-3)), `rect sweep matches the closed form, ${topo}`); }

  // IGBT vs MOSFET: datasheet points reproduced.
  is(near(PS.igbtEts(25, 40, 400), 1.39e-3) && near(PS.igbtEts(175, 40, 400), 2.19e-3), 'IGBT Ets at 40 A, 400 V: 1.39 mJ at 25 °C, 2.19 mJ at 175 °C');
  is(near(PS.vceSat(25), 1.4) && near(PS.vceSat(175), 1.6), 'IGBT VCE(sat) at 40 A: 1.4 V at 25 °C, 1.6 V at 175 °C');
  is(near(PS.rdsOn(25), 0.04) && near(PS.rdsOn(150), 0.096), 'MOSFET RDS(on): 40 mΩ at 25 °C, 96 mΩ at 150 °C');
  is(near(PS.mosEsw(24.9, 400), 0.5 * 400 * 24.9 * 21e-9 + 11.7e-6), 'MOSFET switching energy at the datasheet point');
  // Exact integral of a product of two linear ramps over each segment.
  const segInt = (w) => { const E = { c: 0, s: 0, o: 0 }; for (const [t0, t1, v0, v1, i0, i1, k] of w.segs) E[k] += (t1 - t0) * (v0 * i0 / 3 + v0 * i1 / 6 + v1 * i0 / 6 + v1 * i1 / 3); return E; };
  for (const Vbus of [100, 300, 450]) for (const Iload of [2, 15, 40]) for (const fsw of [1e3, 20e3, 200e3]) for (const duty of [0.1, 0.5, 0.9]) for (const Tj of [25, 90, 150]) {
    cn++; const q = { Vbus, Iload, fsw, duty, Tj }, a = PS.analyseIGBT(q), t = a.th, s = a.sim, tag = JSON.stringify(q);
    // Closed forms written out again.
    const lin = (Tj - 25) / 150, vce = 1.4 + 0.2 * lin, ets = (1.39e-3 + 0.8e-3 * lin) * (Iload / 40) * (Vbus / 400), rds = 0.04 * 2.4 ** ((Tj - 25) / 125);
    const pI = vce * duty * Iload + ets * fsw, pM = rds * duty * Iload ** 2 + (0.5 * Vbus * Iload * 21e-9 + 11.7e-6 * (Vbus / 400)) * fsw;
    const ok1 = near(t.igbt.tot, pI, 1e-12) && near(t.mos.tot, pM, 1e-12);
    const eI = segInt(a.wI), eM = segInt(a.wM);
    const ok2 = near(s.igbt.cond, eI.c * fsw, 1e-9) && near(s.igbt.sw, eI.s * fsw, 1e-9) && near(s.mos.cond, eM.c * fsw, 1e-9) && near(s.mos.sw, eM.s * fsw, 1e-9) && eI.o === 0 && eM.o === 0;
    const fits = a.wI.segs.every((g) => g[1] >= g[0] - 1e-18) && a.wM.segs.every((g) => g[1] >= g[0] - 1e-18);
    const fin = [t.igbt.cond, t.igbt.sw, t.mos.cond, t.mos.sw, s.igbt.tot, s.mos.tot, s.igbt.dT, s.mos.dT, t.iCross].every((x) => Number.isFinite(x) && x >= 0);
    const fx = Number.isFinite(t.fstar) ? near(t.igbt.cond + t.igbt.E * t.fstar, t.mos.cond + t.mos.E * t.fstar, 1e-9) : true;
    if (!(ok1 && ok2 && fits && fin && fx && a.rows.every((r) => r.pass))) is(false, `IGBT corner ${tag}: closed ${ok1}, integral ${ok2}, fits ${fits}, finite ${fin}, crossover ${fx}, rows ${a.rows.filter((r) => !r.pass).map((r) => r.name).join(', ')}`);
  }
  // Hand values at 400 V, 20 A, D 0.5, Tj 125 °C: IGBT 15.33 W conduction, 0.9683 mJ per period; MOSFET 16.12 W,
  // 95.7 µJ; f* = (15.333 − 16.116)/(95.7 µJ − 968.3 µJ) = 897 Hz.
  { const a = PS.analyseIGBT({ Vbus: 400, Iload: 20, duty: 0.5, Tj: 125, fsw: 20e3 }), t = a.th;
    const fs = (1.4 + 0.2 * (100 / 150)) * 10 - 0.04 * 2.4 ** 0.8 * 0.5 * 400, fd = 0.5 * 400 * 20 * 21e-9 + 11.7e-6 - (1.39e-3 + 0.8e-3 * (100 / 150)) * 0.5;
    is(near(t.fstar, fs / fd, 1e-12) && near(a.sim.fstar, t.fstar, 1e-6) && t.lowBelow === 'igbt', `crossover by hand ${t.fstar} Hz`); }
  { const s = PS.sweepIGBT({}); is([...s.si, ...s.sm, ...s.ti, ...s.tm, ...s.csi, ...s.csm].every(Number.isFinite) && s.si.every((v, k) => near(v, s.ti[k], 1e-9)) && s.csm.every((v, k) => near(v, s.cm[k], 1e-9, 1e-12)), 'IGBT sweeps match the closed form'); }
  console.log(`${bad ? 'FAIL' : 'PASS'}  power switch (controlled rectifier, IGBT vs MOSFET): Williams closed forms, backward Euler, periodic current, datasheet points, waveform integrals, crossover, ${cn} corners, ${n} checks`);
  if (bad) { console.error('Power switch (rect, igbt) tests failed.'); process.exit(1); }
}

// DC-DC lab, battery charging mode (src/sim/charger.js, BuckSim topo="charger"): LTC4054 Li-ion CC-CV and UC3906 lead acid
// three stage rules on a simple teaching battery model. Typical, small and large values against the datasheet rules and the
// quadrature of the taper stages, the SLUA115 6 V 2.5 Ah example, the float voltage temperature compensation, and a corner
// sweep over every lab control at both ends: every value finite and bounded, the stages in datasheet order, every row passing.
{
  const C = await import('../src/sim/charger.js');
  let bad = 0, n = 0;
  const is = (ok, msg) => { n++; if (!ok) { bad++; console.error(`  FAIL battery charging: ${msg}`); } };
  const near = (a, b, rel = 1e-9) => Math.abs(a - b) <= rel * Math.max(1e-12, Math.abs(b));
  const D = C.DEFAULTS;
  // Datasheet rules.
  is(near(C.settings({ ...D, rprog: 10000 }).ichg, 0.1) && near(C.settings({ ...D, rprog: 2000 }).ichg, 0.5) && near(C.settings({ ...D, rprog: 1250 }).ichg, 0.8), 'ICHG = 1000 × 1 V / RPROG: 10 kΩ 100 mA, 2 kΩ 500 mA, 1.25 kΩ 800 mA');
  { const S = C.settings({ ...D, chem: 'pb' }); is(near(S.voc, 7.5) && near(S.vf, 7) && near(S.v12, 7.125) && near(S.ibulk, 0.5) && near(S.ioct, 0.05) && near(S.vfb, 6.3), 'SLUA115 6 V 2.5 Ah example: Voc 7.5, VF 7.0, 7.125 V transition, 500 mA, 50 mA, 6.3 V'); }
  is(near(C.floatAt(2.23, 6, 30), 13.38 - 0.117, 1e-9) && Math.abs(C.floatAt(13.4 / 6, 6, 20) - 13.517) < 1e-3, 'float 13.4 V at 25 °C gives 13.28 V at 30 °C and 13.52 V at 20 °C (Wikipedia example)');
  is(near(C.settings({ ...D, chem: 'pb', temp: 50 }).vf, 3 * (7 / 3 - 0.0039 * 25)) && near(C.settings({ ...D, chem: 'pb', temp: 50, comp: false }).vf, 7), 'compensation −3.9 mV/°C per cell, none when switched off');
  // Model sanity: OCV rises with charge, the lead acid current tapers to zero as the cell fills.
  let mono = true; for (let s = 0; s < 1; s += 0.01) mono = mono && C.ocvLi(s + 0.01) > C.ocvLi(s); is(mono && C.ocvLi(0) < 2.9 && near(C.ocvLi(1), 4.2, 1e-6), 'Li-ion OCV rises from below 2.9 V to 4.2 V');
  { const p = { ...D, chem: 'pb' }; is(C.iAtV(p, 7.5, 0.999999) < C.iAtV(p, 7.5, 0.99) && C.iAtV(p, 7.5, 0.99) < C.iAtV(p, 7.5, 0.9), 'lead acid current at Voc falls as the cell fills'); }
  // Bulk returns 70 to 90 % of capacity at C/5 and less than 80 % above C/5 (SLUA115), from empty.
  { const f = (rate) => { const p = { ...D, chem: 'pb', rate }, S = C.settings(p); return C.sAtV(p, S.ibulk, S.v12); };
    is(f(5) >= 0.7 && f(5) <= 0.9 && f(4) < 0.8 && f(3) < 0.8, `bulk returns ${(f(5) * 100).toFixed(1)} % at C/5, ${(f(3) * 100).toFixed(1)} % at C/3`); }
  // Typical, small and large values: every theory row (including the taper stage quadrature) passes.
  const cases = [
    ['Li-ion typical: 750 mAh, RPROG 1.65 kΩ, from empty', { ...D }],
    ['Li-ion small: 100 mAh, RPROG 10 kΩ, from 50 %', { ...D, capLi: 0.1, rprog: 10000, s0: 0.5 }],
    ['Li-ion large: 3 Ah, RPROG 1.25 kΩ (800 mA), aged cell 3 ×', { ...D, capLi: 3, rprog: 1250, rk: 3 }],
    ['Li-ion with a 0.1 C load after termination (recharge at 4.05 V)', { ...D, load: 0.1 }],
    ['Lead acid typical: SLUA115 6 V 2.5 Ah at C/5', { ...D, chem: 'pb' }],
    ['Lead acid small: 2 V 1.2 Ah at C/20, 40 °C', { ...D, chem: 'pb', cells: 1, capPb: 1.2, rate: 20, temp: 40 }],
    ['Lead acid large: 48 V 100 Ah at C/3, 0 °C, uncompensated', { ...D, chem: 'pb', cells: 24, capPb: 100, rate: 3, temp: 0, comp: false }],
    ['Lead acid 12 V 7 Ah at C/10, AGM float 2.27 V, 35 °C', { ...D, chem: 'pb', cells: 6, capPb: 7, rate: 10, vf: 2.27, temp: 35 }],
  ];
  for (const [name, p] of cases) {
    const r = C.simulate(p), a = C.accuracy(p, r);
    for (const row of a.rows) { console.log(`${row.pass ? 'PASS' : 'FAIL'}  Charger ${name}  ${row.name}: theory ${row.theory.toPrecision(6)} ${row.unit}, sim ${row.sim.toPrecision(6)} ${row.unit}, error ${row.err.toFixed(4)}% (limit ${row.tol}%)`); if (!row.pass) bad++; n++; }
  }
  is(C.simulate({ ...D, load: 0.1 }).ev.recharges >= 1, 'a 0.1 C load after termination triggers a recharge cycle');
  // Temperature: without compensation the cold battery leaves over-charge less full, the hot one more full.
  { const sd = (temp, comp) => C.simulate({ ...D, chem: 'pb', temp, comp }).pre.ev.sDone;
    is(sd(0, false) < sd(25, true) && sd(50, false) > sd(25, true) && near(sd(0, true), sd(25, true), 1e-6) && near(sd(50, true), sd(25, true), 1e-6), 'uncompensated: cold undercharges, hot overcharges; compensated: the same at every temperature'); }
  // Corner sweep over every control at both ends.
  const order = { li: ['trickle', 'cc', 'cv', 'done'], pb: ['bulk', 'oc', 'float'] };
  let cn = 0, cb = 0;
  const corner = (p) => {
    cn++;
    const r = C.simulate(p), a = C.accuracy(p, r), S = r.S, rec = r.rec, li = p.chem === 'li';
    const vals = [...rec.v, ...rec.i, ...rec.soc, r.qIn, r.qOut, r.sEnd, r.pre.ev.tDone];
    let ok = vals.every(Number.isFinite) && rec.soc.every((s) => s >= 0 && s < 1) && rec.v.every((v) => v > 0);
    ok = ok && (li ? rec.v.every((v, i) => rec.st[i] === 3 || v <= S.vcv + 1e-9) && rec.i.every((i) => i <= S.ichg + 1e-12 && i >= -S.iload - 1e-12)
      : rec.v.every((v) => v <= S.voc + 1e-9) && rec.i.every((i) => i >= 0 && i <= S.ibulk + 1e-12));
    // Stages follow the datasheet order in the first charge cycle (a stage may be skipped, never revisited).
    const seq = r.pre.log.map((x) => order[p.chem].indexOf(x.stage));
    ok = ok && seq.every((k, i) => k >= 0 && (i === 0 || k > seq[i - 1])) && r.hours <= 200;
    ok = ok && a.rows.every((row) => row.pass);
    if (!ok) { cb++; if (cb < 8) console.log(`FAIL  Charger corner ${JSON.stringify(p)}: ${a.rows.filter((x) => !x.pass).map((x) => `${x.name} ${x.theory} vs ${x.sim}`).join('; ') || 'out of bounds or stage order'}`); }
  };
  const ends = (list) => [list[0], list[list.length - 1]];
  for (const s0 of [0, 0.9]) for (const rk of [0.5, 4]) {
    for (const capLi of ends(C.LI_CAP_LIST)) for (const rprog of ends(C.RPROG_LIST)) for (const load of ends(C.LOAD_LIST)) corner({ ...D, chem: 'li', s0, rk, capLi, rprog, load });
    for (const capPb of ends(C.PB_CAP_LIST)) for (const cells of ends(C.CELLS_LIST)) for (const rate of ends(C.RATE_LIST)) for (const voc of [2.4, 2.7]) for (const vf of [2.18, 2.4]) for (const temp of [0, 50]) for (const comp of [false, true])
      corner({ ...D, chem: 'pb', s0, rk, capPb, cells, rate, voc, vf, temp, comp });
  }
  bad += cb;
  console.log(`${bad ? 'FAIL' : 'PASS'}  battery charging mode: datasheet rules, SLUA115 example, float compensation, ${cases.length} value cases, ${cn} corners (${cb} bad), ${n} checks`);
  if (bad) { console.error('Battery charging tests failed.'); process.exit(1); }
}

// 12 V to 5 V buck design and lab (src/sim/buck-12v-5v.js, /designs/12v-to-5v-converter/): datasheet points, the duty
// cycle and closed forms against the exact switching simulation and an independent fine RK4 run, the matrix exponential
// against its series, the design's spec vs result rows, and a corner sweep over every lab control.
{
  const B = await import('../src/sim/buck-12v-5v.js');
  let bad = 0, n = 0;
  const is = (ok, msg) => { n++; if (!ok) { bad++; console.error(`  FAIL 12 V to 5 V buck: ${msg}`); } };
  const near = (a, b, rel = 1e-9) => Math.abs(a - b) <= rel * Math.max(1e-12, Math.abs(b));
  // Datasheet points.
  is(B.IC.vfbMin === 0.758 && B.IC.vfbTyp === 0.765 && B.IC.vfbMax === 0.772 && B.IC.rhs === 0.068 && B.IC.rls === 0.039 && B.IC.fs === 650e3, 'TPS563200 VFB, RDS(on) and fsw');
  is(B.IC.ilimMin === 3.5 && B.IC.tonMin === 150e-9 && B.IC.toffMinMax === 310e-9 && B.IC.rthJA === 87.9 && B.IC.lMin === 3.3e-6 && B.IC.lMax === 4.7e-6 && B.IC.coutMin === 20e-6 && B.IC.coutMax === 68e-6, 'TPS563200 limits and the 5 V L and C range');
  is(B.L1.part === 'XAL4030-472ME' && B.L1.isat === 4.6 && B.L1.dcrMax === 0.0441 && B.L1.irms20 === 3.9, 'XAL4030-472ME datasheet values');
  is(near(B.voutSet(), 0.765 * (1 + 54.9 / 10)) && near(B.voutSet(), 4.96485, 1e-12), 'VOUT = 0.765 (1 + 54.9 k / 10 k) = 4.965 V');
  is(near(B.RATIO.max, 54.9 * 1.01 / (10 * 0.99)) && near(B.RATIO.min, 54.9 * 0.99 / (10 * 1.01)), 'divider ratio with 1 % resistors');
  is(near(B.cEff(3), 66e-6) && near(B.cEff(3, true, 85), 66e-6 * 0.8 * 0.85 * 0.5) && near(B.cEff(3, true, 25), 66e-6 * 0.8 * 0.5), 'worst case capacitance: tolerance, temperature, assumed DC bias');
  // Duty: the average switch node minus the DCR drop equals VOUT.
  for (const vin of [7, 9, 12, 16, 17]) for (const io of [0.2, 2, 3]) {
    const p = B.params({ vin, io, ind: 0, n: 3, ta: 25, corner: 'worst' }), D = B.duty(p);
    is(near(D * (vin - io * p.rhs) - (1 - D) * io * p.rls - io * p.dcr, p.vo, 1e-12), `duty balance at ${vin} V, ${io} A`);
  }
  // Ripple closed forms: triangle into C alone gives ΔI/(8 f C); into ESR alone gives ESR ΔI; the sum is an upper bound.
  is(near(B.triRipple(1, 0.4, 650e3, 22e-6, 0), 1 / (8 * 650e3 * 22e-6), 1e-12), 'triangle into C: ΔI / (8 f C)');
  is(near(B.triRipple(1, 0.4, 650e3, 1, 0.01), 0.01, 1e-5), 'triangle into ESR: ESR ΔI');
  for (const D of [0.1, 0.4, 0.7]) for (const esr of [0.001, 0.005, 0.02]) { const t = B.triRipple(1, D, 650e3, 22e-6, esr); is(t <= 1 / (8 * 650e3 * 22e-6) + esr + 1e-15 && t >= Math.max(1 / (8 * 650e3 * 22e-6), esr) - 1e-15, `triangle ripple between its parts and their sum (D ${D}, ESR ${esr})`); }
  // Matrix exponential against its series.
  for (const A of [[[-1e4, -2e5], [1.5e4, -400]], [[-3e3, 1e3], [2e3, -5e3]], [[-10, -1e6], [1e6, -10]], [[-2e4, 0], [0, -2e4]]]) for (const t of [1e-7, 1e-6]) {
    let S = [[1, 0], [0, 1]], term = [[1, 0], [0, 1]];
    for (let k = 1; k < 60; k++) { term = [[(term[0][0] * A[0][0] + term[0][1] * A[1][0]) * t / k, (term[0][0] * A[0][1] + term[0][1] * A[1][1]) * t / k], [(term[1][0] * A[0][0] + term[1][1] * A[1][0]) * t / k, (term[1][0] * A[0][1] + term[1][1] * A[1][1]) * t / k]]; S = [[S[0][0] + term[0][0], S[0][1] + term[0][1]], [S[1][0] + term[1][0], S[1][1] + term[1][1]]]; }
    const E = B.expm2(A, t); is([0, 1].every((i) => [0, 1].every((j) => Math.abs(E[i][j] - S[i][j]) <= 1e-9 * (1 + Math.abs(S[i][j])))), `expm2 against the series (${JSON.stringify(A)}, ${t})`);
  }
  // The exact switching simulation against an independent fine RK4 run of the same circuit (typical, small, large).
  const rk = (p, periods = 3000, N = 4000) => {
    const R = p.vo / p.io, T = 1 / p.fs, D = B.duty(p), h = T / N; let iL = p.io, vC = p.vo, imax = -1e9, imin = 1e9, vmax = -1e9, vmin = 1e9, sv = 0;
    const f = (on, i, v) => { const vo = (v + p.esr * i) * R / (R + p.esr); return [((on ? p.vin - i * p.rhs : -i * p.rls) - i * p.dcr - vo) / p.L, (i - vo / R) / p.C, vo]; };
    for (let k = 0; k < periods; k++) for (let j = 0; j < N; j++) {
      const on = j < Math.round(D * N), a = f(on, iL, vC), b = f(on, iL + h / 2 * a[0], vC + h / 2 * a[1]), c = f(on, iL + h / 2 * b[0], vC + h / 2 * b[1]), e = f(on, iL + h * c[0], vC + h * c[1]);
      iL += h / 6 * (a[0] + 2 * b[0] + 2 * c[0] + e[0]); vC += h / 6 * (a[1] + 2 * b[1] + 2 * c[1] + e[1]);
      if (k === periods - 1) { const vo = f(on, iL, vC)[2]; imax = Math.max(imax, iL); imin = Math.min(imin, iL); vmax = Math.max(vmax, vo); vmin = Math.min(vmin, vo); sv += vo / N; }
    }
    return { dIL: imax - imin, ripple: vmax - vmin, vo: sv };
  };
  for (const q of [{ vin: 12, io: 2, ind: 0, n: 3, corner: 'typ' }, { vin: 16, io: 0.2, ind: 0, n: 1, corner: 'worst', ta: 85 }, { vin: 7, io: 3, ind: 3, n: 4, corner: 'worst', ta: -40 }]) {
    const p = B.params(q), s = B.simulate(p, 4000), r = rk(p, 1500, 4000);
    // The RK4 run rounds the switching instant to its grid, so compare to 0.2 % (the exact run lands on it).
    is(near(s.dIL, r.dIL, 3e-3) && near(s.voAvg, r.vo, 1e-3) && near(s.ripple, r.ripple, 0.02), `exact simulation vs fine RK4 at ${JSON.stringify(q)}: ΔIL ${s.dIL} / ${r.dIL}, Vout ${s.voAvg} / ${r.vo}, ripple ${s.ripple} / ${r.ripple}`);
  }
  // The design: all spec vs result rows pass; corners; the decisions come out as the page says.
  const D = B.design();
  is(D.results.length >= 10 && D.results.every((r) => r.pass), `design spec vs result rows all pass (${D.results.filter((r) => !r.pass).map((r) => r.req).join(', ')})`);
  is(D.cs.length === 243 && D.wRip.ripple === Math.max(...D.cs.map((c) => c.ripple)) && D.wHi.vHi === Math.max(...D.cs.map((c) => c.vHi)), 'worst corners are the maxima of all 243');
  is(D.wRip.vin === 16 && D.wRip.lf === 0.8 && D.wToff.vin === 9 && D.wTon.vin === 16, 'worst ripple at 16 V and L −20 %, shortest off time at 9 V, shortest on time at 16 V');
  is(near(D.lin[2].pLin, 22) && near(D.lin[0].pLin, 8) && D.lin.every((l) => l.pBuck < 1), 'linear regulator 22 W at 16 V, 8 W at 9 V; buck under 1 W');
  is(D.caps[0].release >= 5.25 && D.caps[1].release < 5.25 && !D.caps[2].inRange && D.caps[1].inRange, 'two capacitors miss the load release limit, three pass, four exceed 68 µF');
  is(!D.inds[2].inRange && D.inds[1].inRange && D.inds[0].ipk > D.inds[1].ipk && D.inds[1].isatOk, '6.8 µH outside the range, 3.3 µH more ripple, 4.7 µH under Isat');
  // Every corner of the design: sim ripple never above the SLVA477 bound, and the theory rows pass.
  let cn = 0;
  for (const vin of [7, 9, 12, 16, 17]) for (const io of [0.2, 1, 2, 3]) for (const ind of [0, 1, 2, 3]) for (const nC of [1, 2, 3, 4]) for (const ta of [-40, 25, 85]) for (const corner of ['typ', 'worst']) {
    cn++;
    const o = B.operate({ vin, io, ind, n: nC, ta, corner }), rows = B.theoryRows(o);
    const vals = [o.c.dIL, o.c.ipk, o.c.rippleBound, o.tj, o.eff, o.s.voAvg, o.s.ripple, ...o.s.iL, ...o.s.vo];
    const ok = vals.every(Number.isFinite) && o.s.periodicErr < 1e-9 * (1 + io) && o.s.ripple <= o.c.rippleBound * 1.001 && o.eff > 0 && o.eff < 1 && o.tj >= ta && o.c.D > 0 && o.c.D < 1 && rows.every((r) => r.pass);
    if (!ok) is(false, `corner ${JSON.stringify({ vin, io, ind, nC, ta, corner })}: ${rows.filter((r) => !r.pass).map((r) => `${r.name} ${r.theory} vs ${r.sim}`).join(', ') || 'out of bounds'}`);
    if (vin === 12 && io === 2) { const a = B.vsInput({ io, ind, n: nC, ta, corner }, 10), l = B.vsLoad({ vin, ind, n: nC, ta, corner }, 10); if (![...a.ripple, ...a.ipk, ...a.tj, ...l.hs, ...l.eff].every(Number.isFinite)) is(false, `curves not finite ${JSON.stringify({ ind, nC, ta, corner })}`); }
  }
  console.log(`${bad ? 'FAIL' : 'PASS'}  12 V to 5 V buck: datasheet points, duty balance, ripple closed forms, expm2 vs series, exact sim vs fine RK4, design rows, ${cn} lab corners, ${n} checks`);
  if (bad) { console.error('12 V to 5 V buck tests failed.'); process.exit(1); }
}

// K map template (src/sim/k-map-template.js): Gray code against the published 2 and 3 bit sequences, g = b XOR (b >> 1)
// round trips, every minterm exactly once per map, every pair of touching cells one bit apart (wrap around included),
// label terms, the URL hash, the calculator link and the worked examples on the page.
import * as KT from '../src/sim/k-map-template.js';
import { minimise as ktMin, kmapLayout as ktLayout } from '../src/sim/boolean.js';
{
  let bad = 0, n = 0;
  const is = (ok, msg) => { n++; if (!ok) { bad++; console.error('  k-map-template: ' + msg); } };
  // Gray code: the sequences printed on the Wikipedia Gray code page.
  is(KT.graySeq(2).map((g) => KT.bin(g, 2)).join(' ') === '00 01 11 10', '2 bit Gray sequence');
  is(KT.graySeq(3).map((g) => KT.bin(g, 3)).join(' ') === '000 001 011 010 110 111 101 100', '3 bit Gray sequence');
  for (let b = 0; b < 1 << 12; b++) {
    if (KT.grayInv(KT.gray(b)) !== b) is(false, `Gray round trip ${b}`);
    const d = KT.gray(b) ^ KT.gray((b + 1) % (1 << 12)); if (d & (d - 1)) is(false, `Gray neighbours ${b} differ in more than one bit`);
  }
  is(KT.gray(6) === 5 && KT.grayInv(5) === 6, 'g(110) = 101');
  // Layouts: every minterm 0 to 2^n − 1 exactly once; the cell number is built from the variable bits; touching cells differ in one bit.
  let pairs = 0;
  for (const nv of KT.SIZES) {
    const L = KT.layout(nv), seen = new Map();
    is(L.maps * L.rows.length * L.cols.length === 1 << nv, `${nv} variables: ${1 << nv} cells`);
    L.grid.forEach((m, mp) => m.forEach((row, r) => row.forEach((k, c) => {
      seen.set(k, (seen.get(k) || 0) + 1);
      const bits = KT.bin(k, nv), want = KT.bin(mp, L.mapBits) + KT.bin(L.rows[r], L.rb) + KT.bin(L.cols[c], L.cb);
      if (bits !== want) is(false, `${nv} vars: cell (${mp},${r},${c}) is ${k} = ${bits}, labels say ${want}`);
      const loc = KT.locate(k, nv);
      if (loc.map !== mp || loc.row !== r || loc.col !== c) is(false, `${nv} vars: locate(${k})`);
      for (const nb of KT.neighbours(nv, mp, r, c)) { const x = k ^ nb; pairs++; if (!x || (x & (x - 1))) is(false, `${nv} vars: ${k} and ${nb} touch but differ in more than one bit`); }
    })));
    is(seen.size === 1 << nv && [...seen.values()].every((v) => v === 1) && [...seen.keys()].every((k) => k >= 0 && k < 1 << nv), `${nv} variables: each minterm once`);
    // Neighbour count: every cell has n neighbours that differ in one bit (2 variable maps: the wrap neighbour is the same cell).
    for (let k = 0; k < 1 << nv; k++) { const l = KT.locate(k, nv), nb = KT.neighbours(nv, l.map, l.row, l.col); if (nb.length !== nv) is(false, `${nv} vars: cell ${k} has ${nb.length} neighbours`); }
  }
  // The layout matches the K map calculator's (src/sim/boolean.js kmapLayout), so a filled map opens the same way there.
  for (const nv of KT.SIZES) { const A = KT.layout(nv), B = ktLayout(nv); for (let mp = 0; mp < A.maps; mp++) for (let r = 0; r < A.rows.length; r++) for (let c = 0; c < A.cols.length; c++) if (A.cell(mp, r, c) !== B.cell(mp, r, c)) is(false, `${nv} vars: layout differs from the calculator at (${mp},${r},${c})`); }
  // Axis variables and label terms, with one bar per complemented letter.
  const ax = KT.axisVars(5, 'VWXYZ'); is(ax.map.join('') === 'V' && ax.row.join('') === 'WX' && ax.col.join('') === 'YZ', 'five variable axes');
  is(KT.termText(0b01, ['A', 'B']) === 'A′B' && KT.termText(0b01, ['A', 'B'], 'pos') === '(A + B′)' && KT.termText(1, ['C']) === 'C', 'label terms');
  is((KT.termHtml(0, ['C', 'D']).match(/kt-ov/g) || []).length === 2, 'two separate bars for C′D′');
  // Worked examples on the page.
  const m13 = KT.locate(13, 4); is(m13.rowCode === '11' && m13.colCode === '01' && m13.row === 2 && m13.col === 1, 'minterm 13 at row 11, column 01');
  const m22 = KT.locate(22, 5); is(m22.map === 1 && m22.rowCode === '01' && m22.colCode === '10' && m22.row === 1 && m22.col === 3, 'minterm 22 on the A = 1 map');
  const l6 = KT.locate(6, 4); is(KT.layout(4).cell(0, l6.row + 1, l6.col) === 14, 'cell below 6 is 14');
  is(KT.jkOnes().join() === '2,3,4,6' && ktMin(3, KT.jkOnes(), [], ['Q', 'J', 'K']).sop.terms.length === 2, 'JK map Σm(2, 3, 4, 6)');
  const jk = ktMin(3, KT.jkOnes(), [], ['Q', 'J', 'K']).sop.text; is(jk.split(' + ').sort().join() === ['JQ′', 'K′Q'].sort().join() || jk.split(' + ').sort().join() === ['Q′J', 'QK′'].sort().join(), `JK result ${jk}`);
  // Hash round trips and the calculator link (its hash keys: n, m, d, k, v).
  const st = KT.parseHash('#n=3&v=qjk&m=2,3,4,6&z=0,1&d=5&k=pos&g=0&i=0&t=1&per=6');
  is(st.n === 3 && st.vars.slice(0, 3) === 'QJK' && st.ones.join() === '2,3,4,6' && st.zeros.join() === '0,1' && st.dcs.join() === '5' && st.kind === 'pos' && !st.gray && !st.nums && st.terms && st.per === 6, 'hash parse');
  is(JSON.stringify(KT.parseHash('#' + KT.makeHash(st))) === JSON.stringify(st), 'hash round trip');
  is(KT.calcLink(st) === '/tools/k-map-calculator/#n=3&m=2,3,4,6&d=5&k=pos&v=QJK', `calculator link ${KT.calcLink(st)}`);
  const junk = KT.parseHash('#n=9&v=AA&m=1,99,x&per=5'); is(junk.n === 0 && junk.vars === 'ABCDE' && junk.ones.join() === '1' && junk.per === 4, 'bad hash falls back');
  is(KT.makeHash(KT.parseHash('')) === '', 'default hash is empty');
  is(KT.parseHash('').vars === 'ABCDE' && KT.parseHash('#n=4&v=WXYZ').vars === 'WXYZA' && !/kt-cv">DV/.test(KT.pageHtml(5, KT.parseHash(''))), 'names fill up to five letters (pack prints A to E)');
  // Practice cycle blank, 1, 0, X, blank.
  let c = { ones: [], zeros: [], dcs: [] }; const seq = [];
  for (let i = 0; i < 4; i++) { c = KT.cycle(c, 7); seq.push(KT.valueOf(c, 7) || '-'); }
  is(seq.join('') === '10X-', `cell cycle ${seq.join('')}`);
  // Printed pages: the right number of maps and cells, no bad values.
  for (const nv of KT.SIZES) for (const per of KT.PER_PAGE) for (const kind of ['sop', 'pos']) {
    const h = KT.pageHtml(nv, { ...KT.DEFAULTS, per, kind, terms: true });
    const maps = (h.match(/class="kts-one"/g) || []).length, cells = (h.match(/class="kt-cell/g) || []).length;
    if (maps !== KT.mapsOnPage(nv, per) || cells !== maps * (1 << nv) || /undefined|NaN/.test(h)) is(false, `page ${nv} vars, ${per} per page, ${kind}`);
  }
  let threw = 0; for (const f of [() => KT.layout(6), () => KT.locate(16, 4), () => KT.locate(-1, 3)]) { try { f(); } catch { threw++; } }
  is(threw === 3, 'invalid sizes and cells throw');
  console.log(`${bad ? 'FAIL' : 'PASS'}  k-map-template: Gray sequences, 4096 Gray round trips, 2 to 5 variable layouts with every minterm once, ${pairs} touching pairs one bit apart, hash and calculator link, ${n} checks`);
  if (bad) { console.error('K map template tests failed.'); process.exit(1); }
}

// Digital electronics MCQ: every computed key recomputed, every expression key checked against its function (and every
// distractor checked to differ), engine textbook values, shuffle round trips and edge cases.
import * as DM from '../src/sim/digital-electronics-mcq.js';
import { QUESTIONS as DMQ, UNITS as DMU } from '../src/data/practice/digital-electronics-mcq.ts';
{
  let bad = 0;
  const check = (ok, msg) => { if (!ok) { bad++; console.error('  digital-electronics-mcq: ' + msg); } };
  // Engine values from the facts pages: two's complement ranges, BCD digits, select lines, counter moduli.
  check(DM.range(8).join() === '-128,127' && DM.range(4).join() === '-8,7', 'two\'s complement ranges (8 bit, 4 bit)');
  check(DM.bcd(0) === '0000' && DM.bcd(9) === '1001' && DM.bcd(6) === '0110' && DM.bcd(91) === '1001 0001', 'BCD digits and packed 91');
  for (let v = -128; v <= 127; v++) { const t = DM.twos(v, 8); if (DM.twosValue(t) !== v || (v !== -128 && v !== 0 && DM.negate(t) !== DM.twos(-v, 8))) check(false, `two's complement ${v}`); }
  check([9, 16].every((k) => DM.selectLines(k) === 4) && [17, 32].every((k) => DM.selectLines(k) === 5) && DM.selectLines(8) === 3, 'select lines 9 to 16 need 4, 17 to 32 need 5');
  check(DM.johnsonStates(4) === 8 && DM.ringStates(4) === 4 && DM.maxModulus(4) === 16, 'counter moduli');
  check(DM.binOfGray(DM.grayOf('1011', 4), 4) === '1011', 'Gray round trip');
  for (const [k, ins, out] of [['XOR', [0, 1], 1], ['XOR', [1, 1], 0], ['NAND', [1, 1], 0], ['NOR', [0, 0], 1], ['XNOR', [1, 0], 0]]) check(DM.gate(k, ins) === out, `${k} ${ins}`);
  check(DM.next.JK(0, 1, 1) === 1 && DM.next.JK(1, 1, 1) === 0 && DM.next.T(1, 0) === 1 && DM.next.D(0, 1) === 1, 'flip flop next states');
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let ci = 0; ci < 2; ci++) { const r = DM.fullAdder(a, b, ci); check(2 * r.c + r.s === a + b + ci, `full adder ${a}${b}${ci}`); }
  check(DM.onesOfGate('XOR').join() === '01,10', 'XOR is 1 only when the inputs differ');
  // Every question: shape, unit, no dashes, no repeat; keys recomputed.
  const ids = new Set(), texts = new Set(); let nn = 0, nf = 0;
  const norm = (s) => String(s).replace(/−/g, '-').replace(/\s+/g, '').toLowerCase();
  const nums = (s) => (s.replace(/−/g, '-').match(/-?\d+(\.\d+)?/g) || []).map(Number);
  for (const q of DMQ) {
    check(!ids.has(q.id) && !texts.has(q.q), `duplicate question ${q.id}`); ids.add(q.id); texts.add(q.q);
    check(q.o.length === 4 && new Set(q.o).size === 4 && q.a >= 0 && q.a < 4 && q.e.length > 40, `question ${q.id} shape`);
    check(DMU.some((u) => u.id === q.u), `question ${q.id} unit`);
    check(!/[–—]/.test(q.q + q.o.join('') + q.e), `question ${q.id} has a dash`);
    if (q.calc) {
      const v = DM.calc(q.calc), key = q.o[q.a];
      let ok;
      if (Array.isArray(v)) ok = nums(key).join() === v.join();
      else if (typeof v === 'number') ok = nums(key).includes(v);
      else ok = norm(key) === norm(v) || (q.fn && DM.mintermsOf(key, q.fn.v.split('')).join() === DM.mintermsOf(v, q.fn.v.split('')).join());
      check(ok, `question ${q.id}: engine gives ${JSON.stringify(v)}, key says "${key}"`);
      // No distractor may also match the computed value.
      q.o.forEach((o, i) => { if (i === q.a) return; const hit = Array.isArray(v) ? nums(o).join() === v.join() : typeof v === 'number' ? /^\D{0,4}[−-]?\d+$/.test(o.trim()) && nums(o)[0] === v : norm(o) === norm(v); check(!hit, `question ${q.id}: distractor "${o}" also matches`); });
      nn++;
    }
    if (q.fn) {
      const vars = q.fn.v.split(''), target = (q.fn.m || DM.mintermsOf(q.fn.e, vars)).join();
      q.o.forEach((o, i) => { const same = DM.mintermsOf(o, vars).join() === target; check(i === q.a ? same : !same, `question ${q.id}: option "${o}" ${i === q.a ? 'is not' : 'is also'} equal to the function`); });
      nf++;
    }
  }
  check(DMQ.length >= 30 && DMU.every((u) => DMQ.filter((q) => q.u === u.id).length >= 5), 'at least 30 questions, 5 or more per unit');
  // No question copied from another live practice page.
  const { readFileSync, readdirSync } = await import('node:fs');
  const other = readdirSync('src/data/practice').filter((f) => f !== 'digital-electronics-mcq.ts').map((f) => readFileSync('src/data/practice/' + f, 'utf8')).join('\n').toLowerCase();
  for (const q of DMQ) check(!other.includes(q.q.toLowerCase()), `question ${q.id} also appears on another practice page`);
  // Shuffle round trips.
  let ns = 0;
  for (const seed of [1, 3, 77, 9001]) {
    const set = DM.buildSet(DMQ, { seed });
    check(set.length === DMQ.length && new Set(set.map((q) => q.id)).size === DMQ.length, `set seed ${seed} is a permutation`);
    for (const q of set) { const o = DMQ.find((x) => x.id === q.id); check(q.o[q.a] === o.o[o.a] && [...q.o].sort().join('|') === [...o.o].sort().join('|'), `options round trip ${q.id}`); ns++; }
  }
  const pos = [0, 0, 0, 0]; DM.buildSet(DMQ).forEach((q) => pos[q.a]++); check(pos.every((c) => c >= 5), `default order spreads keys: ${pos}`);
  check(DM.buildSet(DMQ, { unit: 'kmap' }).every((q) => q.u === 'kmap') && DM.buildSet(DMQ, { unit: 'none' }).length === 0, 'unit filter');
  let threw = 0; for (const f of [() => DM.twos(128, 8), () => DM.twos(-129, 8), () => DM.fromBase('12', 2), () => DM.next.SR(0, 1, 1), () => DM.calc(['wrapCol', 5, 3])]) { try { f(); } catch { threw++; } }
  check(threw === 5, 'invalid inputs throw');
  console.log(`${bad ? 'FAIL' : 'PASS'}  digital-electronics-mcq: ${DMQ.length} questions, ${nn} computed keys and ${nf} expression keys checked, 256 two's complement round trips, ${ns} shuffle round trips`);
  if (bad) { console.error('Digital electronics MCQ tests failed.'); process.exit(1); }
}

// How It Works: DC motor engine (src/sim/dcmotor.js), fitted to the Mabuchi FK-280PM-12300 datasheet at 12 V.
// Datasheet points, the closed form steady state against the time stepped model, and a corner sweep over both sliders.
{
  const M = await import('../src/sim/dcmotor.js');
  let bad = 0;
  const check = (ok, msg) => { if (!ok) { bad++; console.error('  dcmotor: ' + msg); } };
  const near = (a, b, tol) => Math.abs(a - b) <= tol;
  const D = M.DATA;
  // Datasheet rows at 12 V
  const s0 = M.steady(12, 0); check(near(s0.n, D.n0, 1) && near(s0.i, D.i0, 1e-6), `no load ${s0.n} r/min ${s0.i} A`);
  const s1 = M.steady(12, D.tMax); check(near(s1.n, D.nMax, 15) && near(s1.i, D.iMax, 0.01) && near(s1.pout, D.pMax, 0.02), `max efficiency point ${s1.n} ${s1.i} ${s1.pout}`);
  check(near(M.stallTorque(12), D.ts, 1e-9), 'stall torque at 12 V');
  const st = M.steady(12, D.ts + 1); check(st.stalled && st.n === 0 && near(st.i, D.is, 1e-9) && st.pout === 0, 'stall current at 12 V');
  const me = M.maxEff(12); check(near(me.t, D.tMax, 0.1) && me.eff > 0.6 && me.eff < 0.66, `best efficiency ${me.t} ${me.eff}`);
  // Speed against voltage: n0 = (V − I0 R)/ke, a straight line
  for (const v of [3, 6, 9, 15]) check(near(M.noLoadSpeed(v), ((v - D.i0 * M.R) / (12 - D.i0 * M.R)) * D.n0, 1e-6), `no load speed at ${v} V`);
  // Time stepping settles to the closed form steady state for typical, small and large settings
  for (const [v, tl] of [[12, 3.4], [2, 0.5], [15, 30], [15, 0], [6, 10], [1, 0]]) {
    let n = 0; for (let k = 0; k < 2000; k++) n = M.stepSpeed(n, v, tl, 1 / 60);
    const s = M.steady(v, tl); check(near(n, s.n, 0.5), `steps settle at ${v} V ${tl} mN·m: ${n} vs ${s.n}`);
    const L = M.live(v, tl, n); check(near(L.i, s.i, 1e-3) && (s.stalled || near(L.t, tl, 1e-3)), `live at steady ${v} V ${tl}`);
  }
  // Start up current equals V/R, then falls
  check(near(M.live(12, 3.4, 0).i, 12 / M.R, 1e-9), 'start current V/R');
  // Corner sweep: every voltage and load step, all values finite, power balance and efficiency bounds
  let nc = 0;
  for (let v = 0; v <= M.V_MAX + 1e-9; v += 0.5) for (let t = 0; t <= M.T_MAX + 1e-9; t += 0.1) {
    const s = M.steady(v, t); nc++;
    for (const k of ['n', 'i', 'e', 'pin', 'pout', 'cu', 'eff']) check(Number.isFinite(s[k]) && s[k] >= 0, `finite ${k} at ${v} V ${t}`);
    check(s.eff <= 1 && s.pout <= s.pin + 1e-9 && s.cu <= s.pin + 1e-9, `power bounds at ${v} V ${t}`);
    check(s.n <= M.noLoadSpeed(v) + 1e-6 && s.n <= M.AX.nMax && s.i <= M.AX.iMax, `axes at ${v} V ${t}`);
    // Input = output + copper loss + other losses (friction and iron, from the fitted constants); the rest is never negative
    check(s.pin - s.pout - s.cu >= -1e-9, `losses not negative at ${v} V ${t}`);
    if (!s.stalled && v > 0) check(near(v * s.i, s.cu + s.e * s.i, 1e-9), `electrical balance V·I = I²R + E·I at ${v} V ${t}`);
  }
  console.log(`${bad ? 'FAIL' : 'PASS'}  dcmotor: datasheet rows, 6 settling cases, ${nc} corner points`);
  if (bad) { console.error('DC motor tests failed.'); process.exit(1); }
}

// How It Works: ultrasonic sensor engine (src/sim/ultrasonic.js), HC-SR04 datasheet (Elecfreaks) and TI SLAA907.
// Datasheet and application note points, typical, small and large distances, and a corner sweep over both sliders.
{
  const M = await import('../src/sim/ultrasonic.js');
  let bad = 0;
  const check = (ok, msg) => { if (!ok) { bad++; console.error('  ultrasonic: ' + msg); } };
  const near = (a, b, tol) => Math.abs(a - b) <= tol;
  // TI SLAA907: 343 m/s in dry air at 20 °C, v ≈ 331 + 0.6 T
  check(near(M.sound(20), 343, 1e-9) && near(M.sound(0), 331, 1e-9), 'speed of sound at 20 and 0 °C');
  // TI SLAA941 worked example: 343 m/s and a 30 ms round trip give 5.145 m
  check(near((343 * 0.030) / 2, 5.145, 1e-9), 'SLAA941 round trip example');
  // HC-SR04: eight cycles at 40 kHz last 200 µs; 58 µs per cm means 344.8 m/s
  check(near(M.burst(), 200e-6, 1e-12), 'burst length');
  check(near(M.V58, 344.8276, 1e-3) && near(M.T58, 23.046, 1e-3), `µs / 58 speed ${M.V58} and temperature ${M.T58}`);
  check(near(M.wavelength(20) * 1000, 8.575, 1e-9), 'wavelength at 20 °C');
  // Typical, small and large distances at 20 °C
  const m100 = M.measure(100, 20); check(m100.status === 'ok' && near(m100.us, 5830.9, 0.1) && near(m100.r58, 100.53, 0.01) && near(m100.rComp, 100, 1e-9), `1 m: ${m100.us} µs ${m100.r58} cm`);
  const m2 = M.measure(2, 20); check(m2.status === 'ok' && near(m2.us, 116.6, 0.1), `2 cm: ${m2.status} ${m2.us}`);
  check(M.measure(1.9, 20).status === 'close', 'below 2 cm is too close');
  const m400 = M.measure(400, 20); check(m400.status === 'ok' && near(m400.level, 1, 1e-12) && m400.us < 60000, '4 m is in range and inside the 60 ms cycle');
  check(M.measure(401, 20).status === 'far' && M.measure(401, 20).echo === 0, 'beyond 4 m no echo');
  // Temperature: the µs / 58 rule reads long in cold air and short in hot air; corrected reading is exact
  check(M.measure(50, 0).r58 > 50 && M.measure(50, 40).r58 < 50 && near(M.measure(50, 0).errPct58, 4.18, 0.01), 'temperature error of the µs / 58 rule');
  // Corner sweep: every distance and temperature step, finite and physically bounded
  let nc = 0;
  for (let d = M.D_MIN; d <= M.D_MAX + 1e-9; d += 1) for (let t = M.T_MIN; t <= M.T_MAX + 1e-9; t += 1) {
    const s = M.measure(d, t); nc++;
    for (const k of ['v', 'tof', 'us', 'level', 'r58', 'r340', 'rComp', 'errPct58', 'lambda', 'beam', 'echo']) check(Number.isFinite(s[k]), `finite ${k} at ${d} cm ${t} °C`);
    check(s.v > 300 && s.v < 370 && s.tof > 0 && s.level > 0, `bounds at ${d} cm ${t} °C`);
    check(near(s.rComp, d, 1e-9), `corrected reading equals distance at ${d} cm ${t} °C`);
    check(near((s.tof * s.v * 100) / 2, d, 1e-9), `round trip balance at ${d} cm ${t} °C`);
    check(s.status !== 'ok' || (s.echo === s.tof && s.tof < M.DATA.cycle), `echo inside the cycle at ${d} cm ${t} °C`);
    check(M.chartSpan(s.tof) >= Math.min(s.tof, 0.025), `chart span at ${d} cm ${t} °C`);
    check(Math.sign(s.err58) === Math.sign(M.T58 - t) || Math.abs(s.err58) < 1e-9, `error sign at ${d} cm ${t} °C`);
  }
  console.log(`${bad ? 'FAIL' : 'PASS'}  ultrasonic: datasheet and app note points, typical and edge distances, ${nc} corner points`);
  if (bad) { console.error('Ultrasonic sensor tests failed.'); process.exit(1); }
}

// VLSI interview questions (src/sim/vlsi-interview-questions.js with src/sim/qalist.js):
// 42 or more questions in six units, none repeated from the basic electronics, digital viva or embedded pages,
// every answer filled, ids unique, units valid, every quoted number recomputed here without the engine
// (setup and hold slack, fmax, skew, α C V² f, voltage scaling, floorplan sites, quadratic cost, IR drop,
// JESD78 supply stress), and the page's Try it links opening real questions.
import * as VLE from '../src/sim/vlsi-interview-questions.js';
import { QUESTIONS as VLQ, UNITS as VLU, V as VLV } from '../src/data/practice/vlsi-interview-questions.ts';
{
  let bad = 0, n = 0;
  const check = (ok, msg) => { n++; if (!ok) { bad++; fail++; console.error('  vlsi interview questions: ' + msg); } };
  const DASH_EMOJI = /[–—]|[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  const text = (q) => QL.answerText(q);
  const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1e-30, Math.abs(b));
  const f4 = (v) => String(Number(v.toPrecision(4))).replace(/^-/, '−');
  check(VLQ.length >= 42, `42 or more questions (found ${VLQ.length})`);
  check(new Set(VLQ.map((q) => q.id)).size === VLQ.length, 'question ids are unique');
  check(VLU.length === 6 && new Set(VLU.map((u) => u.id)).size === 6 && VLU.every((u) => u.name.trim()), 'six units with unique ids and names');
  for (const u of VLU) check(VLQ.filter((q) => q.u === u.id).length >= 6, `unit ${u.id} has 6 or more questions`);
  check(new Set(VLQ.map((q) => QL.norm(q.q))).size === VLQ.length, 'no duplicate questions');
  const other = [...BEQ, ...DVQ, ...EMQ], oIds = new Set(other.map((q) => q.id)), oQ = new Set(other.map((q) => QL.norm(q.q)));
  for (const q of VLQ) check(!oIds.has(q.id) && !oQ.has(QL.norm(q.q)), `${q.id}: not repeated from another practice page`);
  for (const q of VLQ) {
    const t = q.id, js = JSON.stringify(q);
    check(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(q.id), `${t}: id is lowercase with hyphens`);
    check(VLU.some((u) => u.id === q.u), `${t}: has a known unit`);
    check(typeof q.q === 'string' && q.q.length >= 10 && /[?.]$/.test(q.q), `${t}: question is a full sentence`);
    check(Array.isArray(q.a) && q.a.length >= 2 && q.a.every((b) => (typeof b === 'string' ? b.trim().length >= 10 : typeof b.m === 'string' && b.m.trim().length >= 3)), `${t}: has a filled answer`);
    const words = text(q).split(/\s+/).filter(Boolean).length;
    check(words >= 30 && words <= 170, `${t}: answer of real length (${words} words)`);
    check(!DASH_EMOJI.test(js), `${t}: no en or em dash or emoji`);
    check(!/\bundefined\b|NaN|Infinity|\[object Object\]|\bnull\b/.test(js), `${t}: no bad values`);
    check(!/[<>]/.test(text(q)), `${t}: no angle brackets in the answer`);
    check(!/(^|[\s(=])-\d/.test(text(q)), `${t}: negative numbers use the minus sign`);
    for (const b of q.a) if (typeof b !== 'string') check(b.m.length <= 32, `${t}: formula line fits a phone (${b.m})`);
  }
  const has = (id, s) => { const q = VLQ.find((x) => x.id === id); check(q && text(q).includes(s), `${id}: answer quotes "${s}"`); };
  // Timing (UBC ELEX 2117): tSU(avail) = T − tCO − tPD, slack = avail − tSU, fmax at zero slack.
  const avail = 2 - 0.3 - 1.4, slack = avail - 0.1, tmin = 0.3 + 1.4 + 0.1;
  check(near(VLV.avail * 1e9, avail) && near(VLV.slack * 1e9, slack) && f4(slack) === '0.2' && near(VLV.tmin * 1e9, 1.8), 'setup slack 0.2 ns');
  check(near(VLV.fmax, 1 / 1.8e-9) && f4(1000 / 1.8) === '555.6', 'fmax 555.6 MHz');
  check(Math.abs(VLE.setupSlack({ T: VLV.tmin, tco: 0.3e-9, tpd: 1.4e-9, tsu: 0.1e-9 })) < 1e-21, 'slack is zero at the minimum period');
  check(f4(2 - 0.3 - 1.7 - 0.1) === '−0.1' && near(VLV.slackSlow * 1e9, -0.1, 1e-6) && f4(1000 / 2.1) === '476.2' && near(VLV.fmaxSlow, 1 / 2.1e-9) && near(1 / 2e-9, 500e6), 'negative slack example');
  has('setup-slack', 'tSU(avail) = 0.3 ns'); has('setup-slack', 'slack = 0.2 ns'); has('max-clock-frequency', 'fmax = 555.6 MHz'); has('max-clock-frequency', '1.8 ns');
  has('negative-slack-fix', '−0.1 ns'); has('negative-slack-fix', '476.2 MHz'); has('negative-slack-fix', '500 MHz');
  check(near(VLV.holdSlack * 1e9, 0.2 + 0.05 - 0.1) && f4(0.15) === '0.15' && VLE.holdSlack({ tcoMin: 0, tpdMin: 0, th: 0.1 }) < 0, 'hold slack 0.15 ns'); has('hold-check', '0.15 ns');
  check(near(VLV.skew * 1e9, 0.15) && VLE.skew([5]) === 0, 'skew 0.15 ns'); has('clock-skew', '= 0.15 ns');
  // Power (UMBC CMPE 413): P = α C VDD² f, Q = C VDD.
  const pData = 0.1 * 1.5e-9 * 0.81 * 800e6, pClk = 1 * 150e-12 * 0.81 * 800e6;
  check(near(VLV.pData, pData) && f4(pData * 1e3) === '97.2' && near(VLV.pClk, pClk) && f4(pClk * 1e3) === '97.2', 'dynamic power 97.2 mW for logic and clock');
  check(near(VLV.pWorst, 5 * pData) && f4(VLV.pWorst * 1e3) === '486', 'worst case data activity 486 mW');
  check(near(VLV.qClk, 135e-12) && near(VLV.qClk * 0.9 * 800e6, pClk), 'charge per cycle times VDD times f is the clock power');
  const r = (0.8 / 0.9) ** 2;
  check(near(VLV.ratio, r) && f4(r) === '0.7901' && f4(pData * r * 1e3) === '76.8' && near(VLV.pLow, pData * r) && Number((1 - r) * 100).toPrecision(2) === '21', 'voltage scaling 0.9 V to 0.8 V');
  check(near(VLV.pTotal, 20e-3 + pData) && f4(VLV.pTotal * 1e3) === '117.2', 'total power');
  check(near(VLV.quiz, 0.064) && near(VLV.quizRef, 0.1), 'quick check 100 mW at 1.0 V gives 64 mW at 0.8 V');
  has('dynamic-power-calculation', 'P = 97.2 mW'); has('clock-power', 'P(clock) = 97.2 mW'); has('voltage-scaling', '= 0.7901'); has('voltage-scaling', '76.8 mW'); has('voltage-scaling', 'about 21 %');
  has('activity-factor', 'α is 1'); has('activity-factor', 'at most 0.5'); has('activity-factor', 'about 0.1'); has('activity-factor', '486 mW'); has('total-power-static', '117.2 mW');
  // Physical design (Cornell ECE 6745): sites, automatic core size, quadratic cost, IR drop.
  check(VLV.grid.rows === 50 && VLV.grid.perRow === 1000 && VLV.grid.sites === 50000 && VLE.siteGrid({ width: 1, height: 1.9, rowHeight: 2, siteWidth: 0.2 }).rows === 0, 'site grid');
  has('floorplan-sites', 'rows = 100 / 2 = 50'); has('floorplan-sites', 'sites per row = 1000'); has('floorplan-sites', 'total = 50000 sites');
  check(near(VLV.core.area, 12000 / 0.7) && Number(VLV.core.area.toPrecision(3)) === 17100 && Number(Math.sqrt(12000 / 0.7).toPrecision(3)) === 131 && near(VLE.autoCore({ cellArea: 100, density: 1, aspect: 4 }).height, 20), 'automatic core size');
  has('fixed-auto-floorplan', '17100 µm²'); has('fixed-auto-floorplan', '131 µm');
  check(VLV.quadStart === 4 ** 2 + 3 ** 2 && VLV.quadAt.join() === '2,1.5' && VLV.quadEnd === 2 * (2 ** 2 + 1.5 ** 2) && VLV.quadEnd === 12.5, 'quadratic placement cost');
  for (let i = 0; i < 200; i++) { const pins = [[Math.random() * 10, Math.random() * 10], [Math.random() * 10, Math.random() * 10], [Math.random() * 10, Math.random() * 10]]; const b = VLE.quadBest(pins), c = VLE.quadCost(pins.map((p) => [b, p])); const d = [b[0] + (Math.random() - 0.5), b[1] + (Math.random() - 0.5)]; check(c <= VLE.quadCost(pins.map((p) => [d, p])) + 1e-12, `quadratic cost is lowest at the mean (${i})`); }
  has('global-detailed-placement', 'cost = 16 + 9 = 25'); has('global-detailed-placement', 'at (2, 1.5): cost = 12.5');
  check(near(VLV.veff, 0.855) && near(VLV.dropPct, 5), 'IR drop 45 mV on 0.9 V'); has('ir-drop', '0.855 V'); has('ir-drop', '5 % loss');
  // Latch-up (TI SCAA124, JESD78): supply pins stressed at 1.5 × VMAX.
  check(near(VLV.lu36, 5.4) && f4(1.5 * 1.98) === '2.97' && VLE.LATCHUP.ioPulse === 0.1 && VLE.LATCHUP.pulseMin === 2e-3 && VLE.LATCHUP.pulseMax === 10e-3, 'JESD78 stress levels');
  has('latchup-test', 'VMAX 3.6 V: 5.4 V pulse'); has('latchup-test', 'VMAX 1.98 V: 2.97 V pulse'); has('latchup-test', '100 mA'); has('latchup-test', '2 ms to 10 ms');
  let threw = false; try { VLE.num(NaN); } catch { threw = true; } check(threw, 'num refuses NaN');
  // Search, unit filter and hash through the shared QAList engine.
  const cnt = (st) => QL.filterQA(VLQ, st, VLU).length, ids = (st) => QL.filterQA(VLQ, st, VLU).map((q) => q.id);
  check(cnt({}) === VLQ.length && VLU.reduce((t, x) => t + cnt({ u: x.id }), 0) === VLQ.length, 'units cover every question once');
  check(ids({ q: 'latch-up' }).includes('what-is-latchup') && ids({ q: 'slack' }).includes('setup-slack') && ids({ q: 'DME' }).includes('clock-tree-synthesis'), 'search finds key words');
  check(cnt({ q: 'zzqx nonsense' }) === 0, 'search with no match');
  const opts = { units: VLU, ids: VLQ.map((q) => q.id) };
  for (const q of VLQ) check(QL.parseHash(QL.buildHash({ id: q.id }), opts).id === q.id, `hash round trip for ${q.id}`);
  const page = efRead('src/tool-pages/vlsi-interview-questions.astro', 'utf8');
  const tries = [...page.matchAll(/data-try href="#([^"]+)"/g)];
  check(tries.length >= 4, 'four or more Try it links');
  for (const m of tries) { const st = QL.parseHash(m[1], opts), raw = new URLSearchParams(m[1]); check((!raw.get('u') || st.u === raw.get('u')) && (!raw.get('id') || st.id === raw.get('id')) && cnt(st) > 0, `Try it link #${m[1]} opens something`); }
  check(!DASH_EMOJI.test(page), 'page has no en or em dash or emoji');
  const tl = efRead('src/data/tools.ts', 'utf8').split('\n'), row = tl.findIndex((l) => l.includes("slug: 'vlsi-interview-questions', name: 'VLSI"));
  check(row >= 0 && tl[row + 1].includes(`'${VLQ.length} interview questions`), 'tool blurb states the real question count');
  console.log(`${bad ? 'FAIL' : 'PASS'}  vlsi interview questions: ${VLQ.length} questions in ${VLU.length} units, numbers recomputed (slack, fmax, α C V² f, sites, quadratic cost, IR drop, 1.5 × VMAX), ${n} checks`);
  if (bad) { console.error('VLSI interview questions tests failed.'); process.exit(1); }
}
