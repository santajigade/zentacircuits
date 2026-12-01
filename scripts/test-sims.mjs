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
