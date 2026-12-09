// Reference circuits for the circuit simulator engine. Each case runs in our engine (scripts/test-sims.mjs)
// and in ngspice (scripts/circuit-ref.mjs writes scripts/circuit-ref.json). Tolerance is the largest error
// relative to the signal's peak, in percent.
import { LIBRARY as L } from '../src/sim/circuit/models.js';
import { opampSetup } from '../src/sim/circuit/models.js';
const sine = (amp, freq, offset = 0, phase = 0) => ({ kind: 'sine', offset, amp, freq, phase });
const pulse = (v1, v2, delay, rise, fall, width, period) => ({ kind: 'pulse', v1, v2, delay, rise, fall, width, period });

export const CASES = [
  // ---------- DC operating point ----------
  { name: 'Voltage divider', a: { type: 'op' }, probes: ['v(out)', 'i(V1)'],
    parts: [{ type: 'V', id: 'V1', n: ['in', '0'], wave: 12 }, { type: 'R', id: 'R1', n: ['in', 'out'], value: 4700 }, { type: 'R', id: 'R2', n: ['out', '0'], value: 2200 }] },
  { name: 'Wheatstone bridge', a: { type: 'op' }, probes: ['v(a,b)', 'i(V1)'],
    parts: [{ type: 'V', id: 'V1', n: ['top', '0'], wave: 10 }, { type: 'R', id: 'R1', n: ['top', 'a'], value: 1000 }, { type: 'R', id: 'R2', n: ['a', '0'], value: 1200 },
      { type: 'R', id: 'R3', n: ['top', 'b'], value: 1500 }, { type: 'R', id: 'R4', n: ['b', '0'], value: 1000 }, { type: 'R', id: 'R5', n: ['a', 'b'], value: 820 }] },
  { name: 'Two sources, superposition', a: { type: 'op' }, probes: ['v(m)', 'i(V1)', 'i(V2)'],
    parts: [{ type: 'V', id: 'V1', n: ['a', '0'], wave: 9 }, { type: 'V', id: 'V2', n: ['b', '0'], wave: 5 }, { type: 'R', id: 'R1', n: ['a', 'm'], value: 330 },
      { type: 'R', id: 'R2', n: ['b', 'm'], value: 470 }, { type: 'R', id: 'R3', n: ['m', '0'], value: 1000 }] },
  { name: 'Current source into resistor network', a: { type: 'op' }, probes: ['v(x)', 'v(y)'],
    parts: [{ type: 'I', id: 'I1', n: ['0', 'x'], wave: 0.002 }, { type: 'R', id: 'R1', n: ['x', 'y'], value: 1000 }, { type: 'R', id: 'R2', n: ['y', '0'], value: 2200 }, { type: 'R', id: 'R3', n: ['x', '0'], value: 3300 }] },
  { name: 'Battery with internal resistance', a: { type: 'op' }, probes: ['v(p)', 'i(B1)'],
    parts: [{ type: 'BAT', id: 'B1', n: ['p', '0'], value: 9, r: 1.5 }, { type: 'R', id: 'RL', n: ['p', '0'], value: 22 }] },
  { name: 'Potentiometer at 30 percent', a: { type: 'op' }, probes: ['v(w)'],
    parts: [{ type: 'V', id: 'V1', n: ['a', '0'], wave: 5 }, { type: 'POT', id: 'P1', n: ['a', 'w', '0'], value: 10000, pos: 0.3 }, { type: 'R', id: 'RL', n: ['w', '0'], value: 4700 }] },
  { name: 'R 2R ladder, 4 bits', a: { type: 'op' }, probes: ['v(n3)'],
    parts: [{ type: 'V', id: 'V1', n: ['b3', '0'], wave: 5 }, { type: 'V', id: 'V2', n: ['b2', '0'], wave: 0 }, { type: 'V', id: 'V3', n: ['b1', '0'], wave: 5 }, { type: 'V', id: 'V4', n: ['b0', '0'], wave: 5 },
      { type: 'R', id: 'R0', n: ['n0', '0'], value: 2000 }, { type: 'R', id: 'Rb0', n: ['b0', 'n0'], value: 2000 }, { type: 'R', id: 'R1', n: ['n0', 'n1'], value: 1000 }, { type: 'R', id: 'Rb1', n: ['b1', 'n1'], value: 2000 },
      { type: 'R', id: 'R2', n: ['n1', 'n2'], value: 1000 }, { type: 'R', id: 'Rb2', n: ['b2', 'n2'], value: 2000 }, { type: 'R', id: 'R3', n: ['n2', 'n3'], value: 1000 }, { type: 'R', id: 'Rb3', n: ['b3', 'n3'], value: 2000 }] },
  { name: 'Ammeter in series and closed switch', a: { type: 'op' }, probes: ['i(A1)', 'v(c)'],
    parts: [{ type: 'V', id: 'V1', n: ['a', '0'], wave: 6 }, { type: 'SW', id: 'S1', n: ['a', 'b'], closed: true }, { type: 'AM', id: 'A1', n: ['b', 'c'] }, { type: 'R', id: 'R1', n: ['c', '0'], value: 120 }, { type: 'LAMP', id: 'LP1', n: ['c', '0'], value: 60 }] },
  { name: 'DC with inductor and capacitor', a: { type: 'op' }, probes: ['v(m)', 'i(L1)'],
    parts: [{ type: 'V', id: 'V1', n: ['a', '0'], wave: 10 }, { type: 'L', id: 'L1', n: ['a', 'm'], value: 0.01 }, { type: 'R', id: 'R1', n: ['m', '0'], value: 50 }, { type: 'C', id: 'C1', n: ['m', '0'], value: 1e-6 }] },

  // ---------- transient ----------
  { name: 'RC charging', a: { type: 'tran', tstop: 5e-3, h: 1e-6, uic: true }, probes: ['v(out)', 'i(V1)'],
    parts: [{ type: 'V', id: 'V1', n: ['in', '0'], wave: 5 }, { type: 'R', id: 'R1', n: ['in', 'out'], value: 1000 }, { type: 'C', id: 'C1', n: ['out', '0'], value: 1e-6 }] },
  { name: 'RC discharge from 9 V', a: { type: 'tran', tstop: 0.5, h: 1e-4, uic: true }, probes: ['v(a)'],
    parts: [{ type: 'C', id: 'C1', n: ['a', '0'], value: 100e-6, ic: 9 }, { type: 'R', id: 'R1', n: ['a', '0'], value: 1000 }] },
  { name: 'RL rise', a: { type: 'tran', tstop: 5e-3, h: 1e-6, uic: true }, probes: ['i(V1)', 'v(a)'],
    parts: [{ type: 'V', id: 'V1', n: ['in', '0'], wave: 10 }, { type: 'R', id: 'R1', n: ['in', 'a'], value: 100 }, { type: 'L', id: 'L1', n: ['a', '0'], value: 0.1 }] },
  { name: 'Series RLC underdamped step', a: { type: 'tran', tstop: 2e-3, h: 2e-7, uic: true }, probes: ['v(c)', 'i(V1)'],
    parts: [{ type: 'V', id: 'V1', n: ['in', '0'], wave: 1 }, { type: 'R', id: 'R1', n: ['in', 'a'], value: 10 }, { type: 'L', id: 'L1', n: ['a', 'c'], value: 10e-3 }, { type: 'C', id: 'C1', n: ['c', '0'], value: 1e-6 }] },
  { name: 'Series RLC critically damped', a: { type: 'tran', tstop: 2e-3, h: 2e-7, uic: true }, probes: ['v(c)'],
    parts: [{ type: 'V', id: 'V1', n: ['in', '0'], wave: 1 }, { type: 'R', id: 'R1', n: ['in', 'a'], value: 200 }, { type: 'L', id: 'L1', n: ['a', 'c'], value: 10e-3 }, { type: 'C', id: 'C1', n: ['c', '0'], value: 1e-6 }] },
  { name: 'Series RLC overdamped', a: { type: 'tran', tstop: 5e-3, h: 5e-7, uic: true }, probes: ['v(c)'],
    parts: [{ type: 'V', id: 'V1', n: ['in', '0'], wave: 1 }, { type: 'R', id: 'R1', n: ['in', 'a'], value: 1000 }, { type: 'L', id: 'L1', n: ['a', 'c'], value: 10e-3 }, { type: 'C', id: 'C1', n: ['c', '0'], value: 1e-6 }] },
  { name: 'Parallel RLC tank with current step', a: { type: 'tran', tstop: 2e-3, h: 2e-7, uic: true }, probes: ['v(t)'],
    parts: [{ type: 'I', id: 'I1', n: ['0', 't'], wave: 0.01 }, { type: 'R', id: 'R1', n: ['t', '0'], value: 2000 }, { type: 'L', id: 'L1', n: ['t', '0'], value: 10e-3 }, { type: 'C', id: 'C1', n: ['t', '0'], value: 1e-6 }] },
  { name: 'LC oscillation', a: { type: 'tran', tstop: 1e-3, h: 1e-7, uic: true }, probes: ['v(a)'],
    parts: [{ type: 'C', id: 'C1', n: ['a', '0'], value: 1e-6, ic: 5 }, { type: 'L', id: 'L1', n: ['a', '0'], value: 1e-3 }, { type: 'R', id: 'Rd', n: ['a', '0'], value: 1e6 }] },
  { name: 'Square wave into RC', a: { type: 'tran', tstop: 4e-3, h: 1e-6, uic: true }, probes: ['v(out)'],
    parts: [{ type: 'V', id: 'V1', n: ['in', '0'], wave: pulse(0, 5, 0, 1e-5, 1e-5, 0.99e-3, 2e-3) }, { type: 'R', id: 'R1', n: ['in', 'out'], value: 1000 }, { type: 'C', id: 'C1', n: ['out', '0'], value: 0.22e-6 }] },
  { name: 'Sine into RC low pass', a: { type: 'tran', tstop: 5e-3, h: 1e-6, uic: true }, probes: ['v(out)'],
    parts: [{ type: 'V', id: 'V1', n: ['in', '0'], wave: sine(2, 1000) }, { type: 'R', id: 'R1', n: ['in', 'out'], value: 1000 }, { type: 'C', id: 'C1', n: ['out', '0'], value: 0.15e-6 }] },
  { name: 'Sine into RL with offset and phase', a: { type: 'tran', tstop: 4e-3, h: 1e-6, uic: true }, probes: ['i(V1)'],
    parts: [{ type: 'V', id: 'V1', n: ['in', '0'], wave: sine(3, 500, 1, 30) }, { type: 'R', id: 'R1', n: ['in', 'a'], value: 47 }, { type: 'L', id: 'L1', n: ['a', '0'], value: 0.02 }] },
  { name: 'Transformer step down, resistive load', a: { type: 'tran', tstop: 40e-3, h: 5e-6, uic: true }, probes: ['v(s)', 'i(V1)'],
    parts: [{ type: 'V', id: 'V1', n: ['p', '0'], wave: sine(10, 50) }, { type: 'R', id: 'Rp', n: ['p', 'pa'], value: 0.5 }, { type: 'L', id: 'L1', n: ['pa', '0'], value: 1 }, { type: 'L', id: 'L2', n: ['s', '0'], value: 0.01 },
      { type: 'K', id: 'K1', l1: 'L1', l2: 'L2', k: 0.999 }, { type: 'R', id: 'RL', n: ['s', '0'], value: 100 }] },
  { name: 'Loosely coupled coils with pulse', a: { type: 'tran', tstop: 1e-3, h: 2e-7, uic: true }, probes: ['v(s)'],
    parts: [{ type: 'V', id: 'V1', n: ['p', '0'], wave: pulse(0, 5, 1e-5, 1e-5, 1e-5, 2e-4, 0) }, { type: 'R', id: 'R1', n: ['p', 'pa'], value: 10 }, { type: 'L', id: 'L1', n: ['pa', '0'], value: 1e-3 },
      { type: 'L', id: 'L2', n: ['s', '0'], value: 4e-3 }, { type: 'K', id: 'K1', l1: 'L1', l2: 'L2', k: 0.5 }, { type: 'R', id: 'RL', n: ['s', '0'], value: 1000 }] },
  { name: 'Two stage RC with initial charge', a: { type: 'tran', tstop: 20e-3, h: 5e-6, uic: true }, probes: ['v(a)', 'v(b)'],
    parts: [{ type: 'C', id: 'C1', n: ['a', '0'], value: 10e-6, ic: 12 }, { type: 'R', id: 'R1', n: ['a', 'b'], value: 470 }, { type: 'C', id: 'C2', n: ['b', '0'], value: 4.7e-6 }, { type: 'R', id: 'R2', n: ['b', '0'], value: 2200 }] },
  { name: 'Current source charging a capacitor', a: { type: 'tran', tstop: 1e-3, h: 1e-6, uic: true }, probes: ['v(a)'],
    parts: [{ type: 'I', id: 'I1', n: ['0', 'a'], wave: 1e-3 }, { type: 'C', id: 'C1', n: ['a', '0'], value: 1e-6 }, { type: 'R', id: 'Rl', n: ['a', '0'], value: 1e5 }] },
  { name: 'Inductor current with initial value', a: { type: 'tran', tstop: 1e-3, h: 1e-6, uic: true }, probes: ['i(L1)'],
    parts: [{ type: 'L', id: 'L1', n: ['a', '0'], value: 10e-3, ic: 0.2 }, { type: 'R', id: 'R1', n: ['a', '0'], value: 22 }] },
  { name: 'Transient from DC operating point', a: { type: 'tran', tstop: 6e-3, h: 1e-6, uic: false }, probes: ['v(out)'],
    parts: [{ type: 'V', id: 'V1', n: ['in', '0'], wave: pulse(2, 6, 1e-3, 1e-5, 1e-5, 2e-3, 0) }, { type: 'R', id: 'R1', n: ['in', 'out'], value: 1000 }, { type: 'C', id: 'C1', n: ['out', '0'], value: 0.47e-6 }, { type: 'R', id: 'R2', n: ['out', '0'], value: 3300 }] },

  // ---------- AC small signal ----------
  { name: 'AC RC low pass', a: { type: 'ac', fstart: 10, fstop: 1e6, ppd: 10 }, probes: ['v(out)'],
    parts: [{ type: 'V', id: 'V1', n: ['in', '0'], wave: 0, ac: 1 }, { type: 'R', id: 'R1', n: ['in', 'out'], value: 1000 }, { type: 'C', id: 'C1', n: ['out', '0'], value: 0.1e-6 }] },
  { name: 'AC CR high pass', a: { type: 'ac', fstart: 10, fstop: 1e6, ppd: 10 }, probes: ['v(out)'],
    parts: [{ type: 'V', id: 'V1', n: ['in', '0'], wave: 0, ac: 1 }, { type: 'C', id: 'C1', n: ['in', 'out'], value: 0.1e-6 }, { type: 'R', id: 'R1', n: ['out', '0'], value: 1000 }] },
  { name: 'AC series RLC band pass', a: { type: 'ac', fstart: 100, fstop: 1e5, ppd: 20 }, probes: ['v(out)', 'i(V1)'],
    parts: [{ type: 'V', id: 'V1', n: ['in', '0'], wave: 0, ac: 1 }, { type: 'L', id: 'L1', n: ['in', 'a'], value: 10e-3 }, { type: 'C', id: 'C1', n: ['a', 'out'], value: 1e-6 }, { type: 'R', id: 'R1', n: ['out', '0'], value: 20 }] },
  { name: 'AC parallel tank', a: { type: 'ac', fstart: 100, fstop: 1e5, ppd: 20 }, probes: ['v(t)'],
    parts: [{ type: 'V', id: 'V1', n: ['in', '0'], wave: 0, ac: 1 }, { type: 'R', id: 'R1', n: ['in', 't'], value: 1000 }, { type: 'L', id: 'L1', n: ['t', '0'], value: 1e-3 }, { type: 'C', id: 'C1', n: ['t', '0'], value: 1e-6 }] },
  { name: 'AC twin T notch', a: { type: 'ac', fstart: 10, fstop: 1e5, ppd: 20 }, probes: ['v(out)'],
    parts: [{ type: 'V', id: 'V1', n: ['in', '0'], wave: 0, ac: 1 }, { type: 'R', id: 'R1', n: ['in', 'm'], value: 10000 }, { type: 'R', id: 'R2', n: ['m', 'out'], value: 10000 }, { type: 'C', id: 'C3', n: ['m', '0'], value: 31.8e-9 },
      { type: 'C', id: 'C1', n: ['in', 'k'], value: 15.9e-9 }, { type: 'C', id: 'C2', n: ['k', 'out'], value: 15.9e-9 }, { type: 'R', id: 'R3', n: ['k', '0'], value: 5000 }, { type: 'R', id: 'RL', n: ['out', '0'], value: 1e6 }] },
  { name: 'AC transformer with load', a: { type: 'ac', fstart: 10, fstop: 1e5, ppd: 10 }, probes: ['v(s)'],
    parts: [{ type: 'V', id: 'V1', n: ['p', '0'], wave: 0, ac: 1 }, { type: 'R', id: 'Rs', n: ['p', 'pa'], value: 50 }, { type: 'L', id: 'L1', n: ['pa', '0'], value: 0.1 }, { type: 'L', id: 'L2', n: ['s', '0'], value: 0.4 },
      { type: 'K', id: 'K1', l1: 'L1', l2: 'L2', k: 0.95 }, { type: 'R', id: 'RL', n: ['s', '0'], value: 2000 }] },
  { name: 'AC current source into RLC', a: { type: 'ac', fstart: 100, fstop: 1e5, ppd: 10 }, probes: ['v(x)'],
    parts: [{ type: 'I', id: 'I1', n: ['0', 'x'], wave: 0, ac: 0.001 }, { type: 'R', id: 'R1', n: ['x', '0'], value: 1000 }, { type: 'C', id: 'C1', n: ['x', 'y'], value: 1e-7 }, { type: 'L', id: 'L1', n: ['y', '0'], value: 0.05 }] },
];

// ---------- semiconductors and op amps ----------
const D = (id, a, k, model) => ({ type: 'D', id, n: [a, k], model });
const Qn = (id, c, b, e, model) => ({ type: 'Q', id, n: [c, b, e], kind: 'npn', model });
const Qp = (id, c, b, e, model) => ({ type: 'Q', id, n: [c, b, e], kind: 'pnp', model });
const Mn = (id, d, g, s, model) => ({ type: 'M', id, n: [d, g, s], kind: 'nmos', model });
const Mp = (id, d, g, s, model) => ({ type: 'M', id, n: [d, g, s], kind: 'pmos', model });
const OA = (id, p, n, o, model) => ({ type: 'OA', id, n: [p, n, o], model });
const V = (id, a, b, wave, ac) => ({ type: 'V', id, n: [a, b], wave, ...(ac ? { ac } : {}) });
const R = (id, a, b, value) => ({ type: 'R', id, n: [a, b], value });
const C = (id, a, b, value, ic) => ({ type: 'C', id, n: [a, b], value, ...(ic !== undefined ? { ic } : {}) });
const Ls = (id, a, b, value) => ({ type: 'L', id, n: [a, b], value });
const I = (id, a, b, wave) => ({ type: 'I', id, n: [a, b], wave });
const AM = (id, a, b) => ({ type: 'AM', id, n: [a, b] });
CASES.push(
  // DC operating points
  { name: 'Red LED with 330 ohm from 5 V', a: { type: 'op' }, probes: ['v(k)', 'i(V1)'], parts: [V('V1', 'a', '0', 5), R('R1', 'a', 'k', 330), D('D1', 'k', '0', L.led.Red)] },
  { name: 'Blue LED with 220 ohm from 9 V', a: { type: 'op' }, probes: ['v(k)', 'i(V1)'], parts: [V('V1', 'a', '0', 9), R('R1', 'a', 'k', 220), D('D1', 'k', '0', L.led.Blue)] },
  { name: 'Zener 5.1 V regulator with load', a: { type: 'op' }, probes: ['v(k)', 'i(V1)'], parts: [V('V1', 'a', '0', 12), R('R1', 'a', 'k', 330), D('Z1', '0', 'k', L.zener['1N4733A 5.1 V']), R('RL', 'k', '0', 1000)] },
  { name: 'Schottky and silicon diode in series', a: { type: 'op' }, probes: ['v(m)', 'v(k)'], parts: [V('V1', 'a', '0', 3), R('R1', 'a', 'm', 47), D('D1', 'm', 'k', L.schottky['1N5819']), D('D2', 'k', '0', L.diode['1N4148'])] },
  { name: 'NPN divider bias 2N2222A', a: { type: 'op' }, probes: ['v(c)', 'v(b)', 'v(e)', 'i(VCC)'],
    parts: [V('VCC', 'vcc', '0', 12), R('RC', 'vcc', 'c', 2200), R('RB1', 'vcc', 'b', 47000), R('RB2', 'b', '0', 10000), R('RE', 'e', '0', 470), Qn('Q1', 'c', 'b', 'e', L.npn['2N2222A'])] },
  { name: 'NPN saturated switch BC547B', a: { type: 'op' }, probes: ['v(c)', 'v(b)'],
    parts: [V('VCC', 'vcc', '0', 12), R('RC', 'vcc', 'c', 1000), V('VIN', 'in', '0', 5), R('RB', 'in', 'b', 4700), Qn('Q1', 'c', 'b', '0', L.npn.BC547B)] },
  { name: 'PNP high side 2N3906', a: { type: 'op' }, probes: ['v(c)', 'v(b)'],
    parts: [V('VCC', 'vcc', '0', 9), R('RB', 'b', '0', 47000), R('RL', 'c', '0', 1000), Qp('Q1', 'c', 'b', 'vcc', L.pnp['2N3906'])] },
  { name: 'Darlington pair 2N3904', a: { type: 'op' }, probes: ['v(c)', 'v(e2)'],
    parts: [V('VCC', 'vcc', '0', 15), R('RC', 'vcc', 'c', 470), R('RB', 'vcc', 'b', 1e6), Qn('Q1', 'c', 'b', 'e1', L.npn['2N3904']), Qn('Q2', 'c', 'e1', 'e2', L.npn['2N3904']), R('RE', 'e2', '0', 220)] },
  { name: 'NMOS switch 2N7000 linear region', a: { type: 'op' }, probes: ['v(d)', 'i(VDD)'], parts: [V('VDD', 'vdd', '0', 12), R('RD', 'vdd', 'd', 100), V('VG', 'g', '0', 5), Mn('M1', 'd', 'g', '0', L.nmos['2N7000'])] },
  { name: 'NMOS saturation 2N7000', a: { type: 'op' }, probes: ['v(d)'], parts: [V('VDD', 'vdd', '0', 12), R('RD', 'vdd', 'd', 1000), V('VG', 'g', '0', 2.4), Mn('M1', 'd', 'g', '0', L.nmos['2N7000'])] },
  { name: 'PMOS high side BS250', a: { type: 'op' }, probes: ['v(d)'], parts: [V('VDD', 'vdd', '0', 12), V('VG', 'g', '0', 6), Mp('M1', 'd', 'g', 'vdd', L.pmos.BS250), R('RL', 'd', '0', 220)] },
  { name: 'NMOS body diode conducting', a: { type: 'op' }, probes: ['v(d)', 'i(V1)'], parts: [V('V1', 's', '0', 2), R('R1', 'd', '0', 100), Mn('M1', 'd', 'g', 's', L.nmos.IRF540N), R('RG', 'g', 's', 10000)] },
  { name: 'Ideal op amp inverting gain 4.7', a: { type: 'op' }, probes: ['v(out)', 'v(m)'], parts: [V('V1', 'in', '0', 1.2), R('R1', 'in', 'm', 10000), R('R2', 'm', 'out', 47000), OA('U1', '0', 'm', 'out', L.opamp.Ideal)] },
  { name: '741 non inverting gain 11', a: { type: 'op' }, probes: ['v(out)'], parts: [V('V1', 'in', '0', 0.8), R('R1', 'm', '0', 1000), R('R2', 'm', 'out', 10000), OA('U1', 'in', 'm', 'out', L.opamp['741'])] },
  { name: '741 driven into the rail', a: { type: 'op' }, probes: ['v(out)', 'v(m)'], parts: [V('V1', 'in', '0', 2), R('R1', 'in', 'm', 1000), R('R2', 'm', 'out', 10000), OA('U1', '0', 'm', 'out', L.opamp['741'])] },

  // DC sweeps
  { name: 'Sweep: 1N4148 forward curve', a: { type: 'dc', src: 'V1', start: 0, stop: 1.5, step: 0.01 }, probes: ['i(V1)', 'v(k)'], parts: [V('V1', 'a', '0', 0), R('R1', 'a', 'k', 10), D('D1', 'k', '0', L.diode['1N4148'])] },
  { name: 'Sweep: Zener 5.1 V reverse curve', a: { type: 'dc', src: 'V1', start: 0, stop: 10, step: 0.05 }, probes: ['i(V1)', 'v(k)'], parts: [V('V1', 'a', '0', 0), R('R1', 'a', 'k', 100), D('Z1', '0', 'k', L.zener['1N4733A 5.1 V'])] },
  { name: 'Sweep: 2N2222A output curve at 20 uA base', a: { type: 'dc', src: 'VCE', start: 0, stop: 10, step: 0.05 }, probes: ['i(VCE)'], parts: [V('VCE', 'c', '0', 0), I('IB', '0', 'b', 20e-6), Qn('Q1', 'c', 'b', '0', L.npn['2N2222A'])] },
  { name: 'Sweep: 2N3906 output curve at 50 uA base', a: { type: 'dc', src: 'VEC', start: 0, stop: 10, step: 0.05 }, probes: ['i(VEC)'], parts: [V('VEC', '0', 'c', 0), I('IB', 'b', '0', 50e-6), Qp('Q1', 'c', 'b', '0', L.pnp['2N3906'])] },
  { name: 'Sweep: 2N7000 transfer curve', a: { type: 'dc', src: 'VG', start: 0, stop: 6, step: 0.02 }, probes: ['i(VDD)'], parts: [V('VDD', 'd', '0', 10), V('VG', 'g', '0', 0), Mn('M1', 'd', 'g', '0', L.nmos['2N7000'])] },
  { name: 'Sweep: 2N7000 output curve at 3.5 V gate', a: { type: 'dc', src: 'VDD', start: 0, stop: 10, step: 0.05 }, probes: ['i(VDD)'], parts: [V('VDD', 'd', '0', 0), V('VG', 'g', '0', 3.5), Mn('M1', 'd', 'g', '0', L.nmos['2N7000'])] },
  { name: 'Sweep: 741 inverting amp into both rails', a: { type: 'dc', src: 'V1', start: -3, stop: 3, step: 0.02 }, probes: ['v(out)'], parts: [V('V1', 'in', '0', 0), R('R1', 'in', 'm', 1000), R('R2', 'm', 'out', 10000), OA('U1', '0', 'm', 'out', L.opamp['741'])] },
  { name: 'Sweep: LM358 single supply follower', a: { type: 'dc', src: 'V1', start: -1, stop: 6, step: 0.02 }, probes: ['v(out)'], parts: [V('V1', 'in', '0', 0), OA('U1', 'in', 'out', 'out', L.opamp.LM358), R('RL', 'out', '0', 10000)] },

  // transient
  { name: 'Half wave rectifier with smoothing capacitor', a: { type: 'tran', tstop: 60e-3, h: 10e-6, uic: true }, probes: ['v(out)', 'i(V1)'],
    parts: [V('V1', 'a', '0', sine(12, 50)), D('D1', 'a', 'out', L.diode['1N4007']), C('C1', 'out', '0', 470e-6), R('RL', 'out', '0', 1000)] },
  { name: 'Bridge rectifier', a: { type: 'tran', tstop: 40e-3, h: 10e-6, uic: true }, probes: ['v(p)', 'i(V1)'],
    parts: [V('V1', 'a', 'b', sine(12, 50)), R('Ra', 'a', '0', 1e5), R('Rb', 'b', '0', 1e5), D('D1', 'a', 'p', L.diode['1N4007']), D('D2', 'b', 'p', L.diode['1N4007']), D('D3', '0', 'a', L.diode['1N4007']), D('D4', '0', 'b', L.diode['1N4007']),
      C('C1', 'p', '0', 220e-6), R('RL', 'p', '0', 470)] },
  { name: 'Zener clipper on a sine', a: { type: 'tran', tstop: 20e-3, h: 10e-6, uic: true }, probes: ['v(k)'],
    parts: [V('V1', 'a', '0', sine(10, 100)), R('R1', 'a', 'k', 1000), D('Z1', '0', 'k', L.zener['1N4733A 5.1 V'])] },
  { name: 'Common emitter amplifier 2N2222A', a: { type: 'tran', tstop: 3e-3, h: 1e-6, uic: false }, probes: ['v(out)', 'v(c)'],
    parts: [V('VCC', 'vcc', '0', 12), V('VS', 's', '0', sine(0.02, 1000)), C('C1', 's', 'b', 10e-6), R('RB1', 'vcc', 'b', 47000), R('RB2', 'b', '0', 10000),
      R('RC', 'vcc', 'c', 2200), R('RE', 'e', '0', 470), C('CE', 'e', '0', 100e-6), Qn('Q1', 'c', 'b', 'e', L.npn['2N2222A']), C('C2', 'c', 'out', 10e-6), R('RL', 'out', '0', 10000)] },
  { name: 'MOSFET switch with inductive load and flyback diode', spice: 'reltol=1e-5 abstol=1e-13 vntol=1e-9', a: { type: 'tran', tstop: 2e-3, h: 1e-6, uic: true }, probes: ['v(d)', 'i(AL)'],
    parts: [V('VDD', 'vdd', '0', 12), AM('AL', 'vdd', 'x'), Ls('L1', 'x', 'y', 10e-3), R('RL', 'y', 'd', 10), D('DF', 'd', 'vdd', L.diode['1N4007']),
      V('VG', 'g', '0', pulse(0, 10, 1e-4, 1e-6, 1e-6, 8e-4, 0)), Mn('M1', 'd', 'g', '0', L.nmos.IRF540N)] },
  { name: 'BJT driving an LED from a pulse', a: { type: 'tran', tstop: 2e-3, h: 1e-6, uic: true }, probes: ['v(c)', 'i(AL)'],
    parts: [V('VCC', 'vcc', '0', 9), R('RL', 'vcc', 'a', 330), D('D1', 'a', 'al', L.led.Green), AM('AL', 'al', 'c'), V('VIN', 'in', '0', pulse(0, 5, 2e-4, 1e-5, 1e-5, 8e-4, 0)), R('RB', 'in', 'b', 10000), Qn('Q1', 'c', 'b', '0', L.npn['2N3904'])] },
  { name: '741 follower slewing on a 5 V step', a: { type: 'tran', tstop: 40e-6, h: 2e-8, uic: false }, probes: ['v(out)'],
    parts: [V('V1', 'in', '0', pulse(0, 5, 5e-6, 1e-8, 1e-8, 1, 0)), OA('U1', 'in', 'out', 'out', L.opamp['741']), R('RL', 'out', '0', 10000)] },
  { name: 'TL081 inverting amp on a 5 kHz sine', a: { type: 'tran', tstop: 1e-3, h: 1e-7, uic: false }, probes: ['v(out)'],
    parts: [V('V1', 'in', '0', sine(0.5, 5000)), R('R1', 'in', 'm', 10000), R('R2', 'm', 'out', 100000), OA('U1', '0', 'm', 'out', L.opamp.TL081)] },
  { name: '741 integrator on a square wave', a: { type: 'tran', tstop: 4e-3, h: 1e-6, uic: true }, probes: ['v(out)'],
    parts: [V('V1', 'in', '0', pulse(-1, 1, 0, 1e-6, 1e-6, 0.999e-3, 2e-3)), R('R1', 'in', 'm', 10000), C('C1', 'm', 'out', 0.1e-6, 0), R('Rf', 'm', 'out', 1e6), OA('U1', '0', 'm', 'out', L.opamp['741'])] },

  // AC small signal around the operating point
  { name: 'AC common emitter amplifier gain', a: { type: 'ac', fstart: 1, fstop: 1e6, ppd: 10 }, probes: ['v(out)'],
    parts: [V('VCC', 'vcc', '0', 12), V('VS', 's', '0', 0, 1), C('C1', 's', 'b', 10e-6), R('RB1', 'vcc', 'b', 47000), R('RB2', 'b', '0', 10000),
      R('RC', 'vcc', 'c', 2200), R('RE', 'e', '0', 470), C('CE', 'e', '0', 100e-6), Qn('Q1', 'c', 'b', 'e', L.npn['2N2222A']), C('C2', 'c', 'out', 10e-6), R('RL', 'out', '0', 10000)] },
  { name: 'AC 741 non inverting gain 101', a: { type: 'ac', fstart: 1, fstop: 1e7, ppd: 10 }, probes: ['v(out)'],
    parts: [V('V1', 'in', '0', 0, 1), R('R1', 'm', '0', 100), R('R2', 'm', 'out', 10000), OA('U1', 'in', 'm', 'out', L.opamp['741'])] },
  { name: 'AC common source amplifier', a: { type: 'ac', fstart: 10, fstop: 1e6, ppd: 10 }, probes: ['v(d)'],
    parts: [V('VDD', 'vdd', '0', 12), R('RD', 'vdd', 'd', 1000), V('VG', 'gb', '0', 2.4), V('VS', 'g', 'gb', 0, 1), Mn('M1', 'd', 'g', '0', L.nmos['2N7000'])] },
);

// ---------- SPICE translation for the reference generator ----------
const spiceWave = (w) => {
  if (typeof w === 'number') return `DC ${w}`;
  if (w.kind === 'sine') return `SIN(${w.offset} ${w.amp} ${w.freq} ${w.delay || 0} 0 ${w.phase || 0})`;
  if (w.kind === 'pulse') return `PULSE(${w.v1} ${w.v2} ${w.delay} ${w.rise} ${w.fall} ${w.width} ${w.period || 1e9})`;
  return `DC ${w.value}`;
};
export const spiceName = (p) => {
  const pre = { R: 'R', LAMP: 'R', V: 'V', I: 'I', C: 'C', L: 'L', K: 'K', AM: 'V', BAT: 'V', SW: 'R', D: 'D', Q: 'Q', M: 'M', OA: 'X' }[p.type];
  return (pre + '_' + p.id).toLowerCase();
};
export function toSpice(c) {
  const L = [`* ${c.name}`];
  const n = (x) => (x === 'gnd' ? '0' : x);
  for (const p of c.parts) {
    const nm = spiceName(p);
    switch (p.type) {
      case 'R': case 'LAMP': L.push(`${nm} ${n(p.n[0])} ${n(p.n[1])} ${p.value}`); break;
      case 'V': case 'I': L.push(`${nm} ${n(p.n[0])} ${n(p.n[1])} ${spiceWave(p.wave)}${p.ac ? ` AC ${p.ac}` : ''}`); break;
      case 'C': L.push(`${nm} ${n(p.n[0])} ${n(p.n[1])} ${p.value}${p.ic !== undefined ? ` IC=${p.ic}` : ''}`); break;
      case 'L': L.push(`${nm} ${n(p.n[0])} ${n(p.n[1])} ${p.value}${p.ic !== undefined ? ` IC=${p.ic}` : ''}`); break;
      case 'K': L.push(`${nm} l_${p.l1.toLowerCase()} l_${p.l2.toLowerCase()} ${p.k}`); break;
      case 'AM': L.push(`${nm} ${n(p.n[0])} ${n(p.n[1])} DC 0`); break;
      case 'SW': L.push(`${nm} ${n(p.n[0])} ${n(p.n[1])} ${p.closed ? 1e-6 : 1e12}`); break;
      case 'BAT': L.push(`${nm} ${p.id}_int ${n(p.n[1])} DC ${p.value}`, `r_${p.id.toLowerCase()}_int ${n(p.n[0])} ${p.id}_int ${p.r}`); break;
      case 'D': { const m = p.model; L.push(`${nm} ${n(p.n[0])} ${n(p.n[1])} dm_${p.id}`, `.model dm_${p.id} D(${Object.entries(m).filter(([k]) => ['IS', 'N', 'RS', 'BV', 'IBV', 'NBV'].includes(k)).map(([k, v]) => `${k}=${v}`).join(' ')})`); break; }
      case 'Q': { const m = p.model; L.push(`${nm} ${n(p.n[0])} ${n(p.n[1])} ${n(p.n[2])} qm_${p.id}`, `.model qm_${p.id} ${p.kind === 'pnp' ? 'PNP' : 'NPN'}(${Object.entries(m).map(([k, v]) => `${k}=${v}`).join(' ')})`); break; }
      case 'M': { const m = p.model; L.push(`${nm} ${n(p.n[0])} ${n(p.n[1])} ${n(p.n[2])} ${n(p.n[2])} mm_${p.id} L=100u W=100u`, `.model mm_${p.id} ${p.kind === 'pmos' ? 'PMOS' : 'NMOS'}(LEVEL=1 ${Object.entries(m).map(([k, v]) => `${k}=${v}`).join(' ')})`); break; }
      case 'OA': {
        const o = opampSetup(p.model), [ip, im, out] = p.n.map(n), id = p.id.toLowerCase();
        if (o.ideal) { L.push(`e_${id} ${out} 0 ${ip} ${im} ${o.gain}`); break; }
        const K = 20, sp = (x) => `((${x})>0 ? (${x})+ln(1+exp(-${K}*(${x})))/${K} : ln(1+exp(${K}*(${x})))/${K})`, y = `${id}_y`, o2 = `${id}_o`;
        L.push(`b_${id}_gt 0 ${y} I=${o.imax}*tanh(${o.gm}*(v(${ip})-v(${im}))/${o.imax})`, `r_${id}_r ${y} 0 ${o.r}`, `c_${id}_c ${y} 0 ${o.c}`,
          `b_${id}_cl ${y} 0 I=0.01*(${sp(`v(${y})-${o.vhi + 0.1}`)}-${sp(`${o.vlo - 0.1}-v(${y})`)})`,
          `b_${id}_e ${o2} 0 V=v(${y})-${sp(`v(${y})-${o.vhi}`)}+${sp(`${o.vlo}-v(${y})`)}`, `r_${id}_ro ${o2} ${out} ${o.ro}`);
        break;
      }
      case 'POT': { const pos = p.pos; L.push(`r_${p.id.toLowerCase()}_aw ${n(p.n[0])} ${n(p.n[1])} ${Math.max(p.value * pos, 1e-3)}`, `r_${p.id.toLowerCase()}_wb ${n(p.n[1])} ${n(p.n[2])} ${Math.max(p.value * (1 - pos), 1e-3)}`); break; }
    }
  }
  return L;
}
export const spiceProbe = (c, pr) => {
  const m = pr.match(/^([vi])\(([^,()]+)(?:,([^()]+))?\)$/i);
  if (m[1] === 'v') return m[3] ? `v(${m[2]},${m[3]})` : `v(${m[2]})`;
  const p = c.parts.find((x) => x.id === m[2]);
  if (p.type === 'L') return `i(${spiceName(p)})`;
  return `i(${spiceName(p)})`;
};

// ---------- random networks (fixed seed, so the same circuits every run) ----------
function randomCases() {
  let s = 20261209;
  const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const E = [1, 1.5, 2.2, 3.3, 4.7, 6.8];
  const val = (lo, hi) => pick(E) * 10 ** Math.floor(lo + rnd() * (hi - lo));
  const out = [];
  for (let k = 0; k < 16; k++) {
    const kind = k < 4 ? 'op' : k < 10 ? 'tran' : 'ac';
    const nodes = Array.from({ length: 4 + Math.floor(rnd() * 4) }, (_, i) => `n${i + 1}`);
    const parts = [];
    let id = 0;
    const add = (p) => parts.push({ ...p, id: `${p.type}${++id}` });
    nodes.forEach((n, i) => add({ type: 'R', n: [n, i ? pick(nodes.slice(0, i).concat(['0'])) : '0'], value: val(1, 5) })); // tree to ground
    const extra = 3 + Math.floor(rnd() * 5);
    for (let j = 0; j < extra; j++) {
      const a = pick(nodes), b = pick(nodes.concat(['0']).filter((x) => x !== a));
      const t = kind === 'op' ? pick(['R', 'R', 'I']) : pick(['R', 'C', 'L', 'C']);
      if (t === 'R') add({ type: 'R', n: [a, b], value: val(1, 5) });
      if (t === 'I') add({ type: 'I', n: [a, b], wave: Number((rnd() * 0.02 - 0.01).toFixed(4)) });
      if (t === 'C') add({ type: 'C', n: [a, b], value: val(-9, -6) });
      if (t === 'L') add({ type: 'R', n: [a, `m${j}`], value: val(1, 3) }), add({ type: 'L', n: [`m${j}`, b], value: val(-4, -1) });
    }
    const src = pick(nodes);
    if (kind === 'op') add({ type: 'V', n: [src, '0'], wave: Number((1 + rnd() * 20).toFixed(2)) });
    if (kind === 'tran') add({ type: 'V', n: [src, '0'], wave: rnd() < 0.5 ? { kind: 'sine', offset: 0, amp: 5, freq: 1000, phase: 0 } : { kind: 'pulse', v1: 0, v2: 5, delay: 1e-4, rise: 2e-5, fall: 2e-5, width: 5e-4, period: 1e-3 } });
    if (kind === 'ac') add({ type: 'V', n: [src, '0'], wave: 0, ac: 1 });
    const probes = nodes.slice(0, 3).map((n) => `v(${n})`).concat(['i(V' + id + ')']);
    const a = kind === 'op' ? { type: 'op' } : kind === 'tran' ? { type: 'tran', tstop: 3e-3, h: 5e-7, uic: true } : { type: 'ac', fstart: 10, fstop: 1e6, ppd: 10 };
    out.push({ name: `Random network ${k + 1} (${kind})`, a, probes, parts });
  }
  return out;
}
CASES.push(...randomCases());

// Random diode networks (diodes are monotonic, so each has exactly one solution): DC and transient.
(function randomDiodeCases() {
  let s = 99173;
  const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const models = [L.diode['1N4148'], L.diode['1N4007'], L.led.Red, L.led.Blue, L.zener['1N4733A 5.1 V'], L.schottky['1N5819']];
  for (let k = 0; k < 10; k++) {
    const tran = k >= 4, nodes = Array.from({ length: 4 + Math.floor(rnd() * 3) }, (_, i) => `d${i + 1}`), parts = [];
    let id = 0;
    const add = (p) => parts.push({ ...p, id: `${p.type}${++id}` });
    nodes.forEach((n, i) => add({ type: 'R', n: [n, i ? pick(nodes.slice(0, i).concat(['0'])) : '0'], value: pick([100, 220, 470, 1000, 2200, 4700]) }));
    for (let j = 0; j < 4 + Math.floor(rnd() * 3); j++) {
      const a = pick(nodes), b = pick(nodes.concat(['0']).filter((x) => x !== a));
      add({ type: 'D', n: rnd() < 0.5 ? [a, b] : [b, a], model: pick(models) });
      if (tran && rnd() < 0.5) add({ type: 'C', n: [pick(nodes), '0'], value: pick([1e-7, 1e-6, 1e-5]) });
    }
    add({ type: 'V', n: [nodes[0], '0'], wave: tran ? { kind: 'sine', offset: 0, amp: 9, freq: 500, phase: 0 } : Number((2 + rnd() * 10).toFixed(2)) });
    CASES.push({ name: `Random diode network ${k + 1} (${tran ? 'tran' : 'op'})`, a: tran ? { type: 'tran', tstop: 4e-3, h: 2e-6, uic: true } : { type: 'op' },
      probes: nodes.slice(0, 3).map((n) => `v(${n})`).concat([`i(V${id})`]), parts });
  }
})();
