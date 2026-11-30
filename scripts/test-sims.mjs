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
for (const c of rcases) {
  for (const r of rect.accuracy(c.p).rows) {
    console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${c.name}  ${r.name}: theory ${r.theory.toPrecision(5)} ${r.unit}, sim ${r.sim.toPrecision(5)} ${r.unit}, error ${r.err.toFixed(3)}% (limit ${r.tol}%)`);
    if (!r.pass) fail++;
  }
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
