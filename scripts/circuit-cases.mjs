// Reference circuits for the circuit simulator engine. Each case runs in our engine (scripts/test-sims.mjs)
// and in ngspice (scripts/circuit-ref.mjs writes scripts/circuit-ref.json). Tolerance is the largest error
// relative to the signal's peak, in percent.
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

// ---------- SPICE translation for the reference generator ----------
const spiceWave = (w) => {
  if (typeof w === 'number') return `DC ${w}`;
  if (w.kind === 'sine') return `SIN(${w.offset} ${w.amp} ${w.freq} ${w.delay || 0} 0 ${w.phase || 0})`;
  if (w.kind === 'pulse') return `PULSE(${w.v1} ${w.v2} ${w.delay} ${w.rise} ${w.fall} ${w.width} ${w.period || 1e9})`;
  return `DC ${w.value}`;
};
export const spiceName = (p) => {
  const pre = { R: 'R', LAMP: 'R', V: 'V', I: 'I', C: 'C', L: 'L', K: 'K', AM: 'V', BAT: 'V', SW: 'R' }[p.type];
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
