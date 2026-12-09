// Schematic model for the circuit simulator editor: part catalogue (pins, symbols, properties, engine mapping),
// geometry helpers and netlist extraction (wires, T junctions, ground). Plain JS, shared by the browser and the tests.
import { LIBRARY } from './models.js';

export const GRID = 20; // px per grid unit

const LED_COLOURS = { Red: '#ef4444', Yellow: '#eab308', Green: '#22c55e', Blue: '#3b82f6', White: '#e2e8f0' };
const sel = (list) => ({ kind: 'select', options: list });

// Pins are in grid units for rotation 0. Symbols are SVG markup in px around (0, 0).
export const CATALOGUE = {
  // ---------- sources ----------
  BAT: { name: 'Battery', group: 'Sources', prefix: 'B', pins: [[-2, 0], [2, 0]], pinNames: ['+', '−'],
    props: { v: { label: 'Voltage', unit: 'V', def: 9 }, r: { label: 'Internal resistance', unit: 'Ω', def: 0.1 } },
    draw: () => `<path d="M-40 0H-6M-6-15V15M5-8V8M5 0H40"/>`,
    label: (p, f) => f(p.v, 'V'),
    engine: (p, n) => [{ type: 'BAT', id: p.id, n, value: p.v, r: Math.max(p.r, 1e-6) }] },
  VDC: { name: 'DC voltage source', group: 'Sources', prefix: 'V', pins: [[-2, 0], [2, 0]], pinNames: ['+', '−'],
    props: { v: { label: 'Voltage', unit: 'V', def: 5 } },
    draw: () => `<path d="M-40 0H-16M16 0H40"/><circle r="16"/><path d="M-9-4V4M-13 0H-5M6 0H12"/>`,
    label: (p, f) => f(p.v, 'V'),
    engine: (p, n) => [{ type: 'V', id: p.id, n, wave: p.v }] },
  VAC: { name: 'AC (sine) source', group: 'Sources', prefix: 'V', pins: [[-2, 0], [2, 0]], pinNames: ['+', '−'],
    props: { amp: { label: 'Peak voltage', unit: 'V', def: 10 }, freq: { label: 'Frequency', unit: 'Hz', def: 50 }, offset: { label: 'DC offset', unit: 'V', def: 0 }, phase: { label: 'Phase', unit: '°', def: 0, plain: true } },
    draw: () => `<path d="M-40 0H-16M16 0H40"/><circle r="16"/><path d="M-10 0C-6-10-2-10 0 0S6 10 10 0"/>`,
    label: (p, f) => `${f(p.amp, 'V')} ${f(p.freq, 'Hz')}`,
    engine: (p, n) => [{ type: 'V', id: p.id, n, wave: { kind: 'sine', offset: p.offset, amp: p.amp, freq: p.freq, phase: p.phase }, ac: 1 }] },
  VSQ: { name: 'Square wave source', group: 'Sources', prefix: 'V', pins: [[-2, 0], [2, 0]], pinNames: ['+', '−'],
    props: { lo: { label: 'Low level', unit: 'V', def: 0 }, hi: { label: 'High level', unit: 'V', def: 5 }, freq: { label: 'Frequency', unit: 'Hz', def: 1000 }, duty: { label: 'Duty cycle', unit: '%', def: 50, plain: true } },
    draw: () => `<path d="M-40 0H-16M16 0H40"/><circle r="16"/><path d="M-10 6H-5V-6H2V6H7V-6"/>`,
    label: (p, f) => `${f(p.hi - p.lo, 'V')} ${f(p.freq, 'Hz')}`,
    engine: (p, n) => {
      const per = 1 / p.freq, edge = Math.min(per / 1000, 1e-6), w = Math.max(per * (p.duty / 100) - edge, edge);
      return [{ type: 'V', id: p.id, n, wave: { kind: 'pulse', v1: p.lo, v2: p.hi, delay: 0, rise: edge, fall: edge, width: w, period: per } }];
    } },
  IDC: { name: 'Current source', group: 'Sources', prefix: 'I', pins: [[-2, 0], [2, 0]], pinNames: ['in', 'out'],
    props: { i: { label: 'Current', unit: 'A', def: 0.01 } },
    draw: () => `<path d="M-40 0H-16M16 0H40"/><circle r="16"/><path d="M-9 0H8M3-5L9 0L3 5"/>`,
    label: (p, f) => f(p.i, 'A'),
    engine: (p, n) => [{ type: 'I', id: p.id, n, wave: p.i }] },
  GND: { name: 'Ground', group: 'Sources', prefix: 'G', pins: [[0, 0]], pinNames: ['gnd'], props: {}, noLabel: true,
    draw: () => `<path d="M0 0V12M-13 12H13M-8 17H8M-3 22H3"/>`, label: () => '', engine: () => [] },

  // ---------- passive ----------
  R: { name: 'Resistor', group: 'Passive', prefix: 'R', pins: [[-2, 0], [2, 0]],
    props: { value: { label: 'Resistance', unit: 'Ω', def: 1000 }, rating: { label: 'Power rating', unit: 'W', def: 0.25 } },
    draw: () => `<path d="M-40 0H-24L-21-7L-15 7L-9-7L-3 7L3-7L9 7L15-7L21 7L24 0H40"/>`,
    label: (p, f) => f(p.value, 'Ω'),
    engine: (p, n) => [{ type: 'R', id: p.id, n, value: p.value }] },
  POT: { name: 'Potentiometer', group: 'Passive', prefix: 'P', pins: [[-2, 0], [0, -2], [2, 0]], pinNames: ['a', 'wiper', 'b'],
    props: { value: { label: 'Total resistance', unit: 'Ω', def: 10000 }, pos: { label: 'Wiper position', unit: '%', def: 50, plain: true, slider: [0, 100] } },
    draw: () => `<path d="M-40 0H-24L-21-7L-15 7L-9-7L-3 7L3-7L9 7L15-7L21 7L24 0H40M0-40V-12"/><path d="M-4-17L0-10L4-17Z" class="fill"/>`,
    label: (p, f) => `${f(p.value, 'Ω')} ${Math.round(p.pos)}%`,
    engine: (p, n) => [{ type: 'POT', id: p.id, n: [n[0], n[1], n[2]], value: p.value, pos: p.pos / 100 }] },
  C: { name: 'Capacitor', group: 'Passive', prefix: 'C', pins: [[-2, 0], [2, 0]],
    props: { value: { label: 'Capacitance', unit: 'F', def: 1e-6 }, ic: { label: 'Starting voltage', unit: 'V', def: 0 } },
    draw: () => `<path d="M-40 0H-5M-5-14V14M5-14V14M5 0H40"/>`,
    label: (p, f) => f(p.value, 'F'),
    engine: (p, n) => [{ type: 'C', id: p.id, n, value: p.value, ic: p.ic }] },
  CE: { name: 'Electrolytic capacitor', group: 'Passive', prefix: 'C', pins: [[-2, 0], [2, 0]], pinNames: ['+', '−'],
    props: { value: { label: 'Capacitance', unit: 'F', def: 100e-6 }, ic: { label: 'Starting voltage', unit: 'V', def: 0 }, vmax: { label: 'Voltage rating', unit: 'V', def: 25 } },
    draw: () => `<path d="M-40 0H-5M-5-14V14M8-14Q3 0 8 14M5 0H40"/><text x="-16" y="-16" class="pl">+</text>`,
    label: (p, f) => f(p.value, 'F'),
    engine: (p, n) => [{ type: 'C', id: p.id, n, value: p.value, ic: p.ic }] },
  L: { name: 'Inductor', group: 'Passive', prefix: 'L', pins: [[-2, 0], [2, 0]],
    props: { value: { label: 'Inductance', unit: 'H', def: 10e-3 }, ic: { label: 'Starting current', unit: 'A', def: 0 } },
    draw: () => `<path d="M-40 0H-24A6 6 0 0 1-12 0A6 6 0 0 1 0 0A6 6 0 0 1 12 0A6 6 0 0 1 24 0H40"/>`,
    label: (p, f) => f(p.value, 'H'),
    engine: (p, n) => [{ type: 'L', id: p.id, n, value: p.value, ic: p.ic }] },
  XFMR: { name: 'Transformer', group: 'Passive', prefix: 'T', pins: [[-2, -2], [-2, 2], [2, -2], [2, 2]], pinNames: ['P1', 'P2', 'S1', 'S2'],
    props: { ratio: { label: 'Turns ratio (primary : 1)', unit: '', def: 10, plain: true }, lp: { label: 'Primary inductance', unit: 'H', def: 1 }, k: { label: 'Coupling', unit: '', def: 0.999, plain: true } },
    draw: () => `<path d="M-40-40H-14V-24A6 6 0 0 1-14-12A6 6 0 0 1-14 0A6 6 0 0 1-14 12A6 6 0 0 1-14 24V40H-40M40-40H14V-24A6 6 0 0 0 14-12A6 6 0 0 0 14 0A6 6 0 0 0 14 12A6 6 0 0 0 14 24V40H40M-3-28V28M3-28V28"/>`,
    label: (p) => `${p.ratio}:1`,
    engine: (p, n) => [
      { type: 'L', id: `${p.id}#p`, n: [n[0], n[1]], value: p.lp },
      { type: 'L', id: `${p.id}#s`, n: [n[2], n[3]], value: p.lp / (p.ratio * p.ratio) },
      { type: 'K', id: p.id, l1: `${p.id}#p`, l2: `${p.id}#s`, k: Math.min(Math.max(p.k, 0.01), 1) },
    ] },
  LAMP: { name: 'Lamp', group: 'Passive', prefix: 'LP', pins: [[-2, 0], [2, 0]],
    props: { volts: { label: 'Rated voltage', unit: 'V', def: 6 }, watts: { label: 'Rated power', unit: 'W', def: 1 } },
    draw: () => `<path d="M-40 0H-14M14 0H40"/><circle r="14"/><path d="M-10-10L10 10M-10 10L10-10"/>`,
    label: (p, f) => `${f(p.volts, 'V')} ${f(p.watts, 'W')}`,
    engine: (p, n) => [{ type: 'LAMP', id: p.id, n, value: (p.volts * p.volts) / p.watts }] },
  FUSE: { name: 'Fuse', group: 'Passive', prefix: 'F', pins: [[-2, 0], [2, 0]],
    props: { rating: { label: 'Current rating', unit: 'A', def: 1 } },
    draw: (p) => `<path d="M-40 0H-16M16 0H40"/><rect x="-16" y="-7" width="32" height="14" rx="3"/>${p?.blown ? '<path d="M-16 0H-5M5 0H16" class="hot"/>' : '<path d="M-16 0H16"/>'}`,
    label: (p, f) => f(p.rating, 'A'),
    engine: (p, n) => [{ type: 'FUSE', id: p.id, n, value: 0.01, rating: p.rating, blown: !!p.blown }] },

  // ---------- semiconductors ----------
  D: { name: 'Diode', group: 'Semiconductors', prefix: 'D', pins: [[-2, 0], [2, 0]], pinNames: ['anode', 'cathode'],
    props: { model: { label: 'Part', ...sel(Object.keys(LIBRARY.diode)), def: '1N4148' } },
    draw: () => `<path d="M-40 0H-8M8 0H40M8-10V10"/><path d="M-8-10L8 0L-8 10Z" class="fill"/>`,
    label: (p) => p.model,
    engine: (p, n) => [{ type: 'D', id: p.id, n, model: LIBRARY.diode[p.model] }] },
  LED: { name: 'LED', group: 'Semiconductors', prefix: 'D', pins: [[-2, 0], [2, 0]], pinNames: ['anode', 'cathode'],
    props: { colour: { label: 'Colour', ...sel(Object.keys(LIBRARY.led)), def: 'Red' } },
    draw: (p) => `<path d="M-40 0H-8M8 0H40M8-10V10"/><path d="M-8-10L8 0L-8 10Z" style="fill:${LED_COLOURS[p?.colour || 'Red']};stroke:${LED_COLOURS[p?.colour || 'Red']}"/><path d="M2-13L9-20M7-20H9V-18M8-9L15-16M13-16H15V-14" class="thin"/>`,
    label: (p) => p.colour,
    engine: (p, n) => [{ type: 'D', id: p.id, n, model: LIBRARY.led[p.colour] }] },
  ZEN: { name: 'Zener diode', group: 'Semiconductors', prefix: 'Z', pins: [[-2, 0], [2, 0]], pinNames: ['anode', 'cathode'],
    props: { model: { label: 'Part', ...sel(Object.keys(LIBRARY.zener)), def: '1N4733A 5.1 V' } },
    draw: () => `<path d="M-40 0H-8M8 0H40M12-13L8-10V10L4 13"/><path d="M-8-10L8 0L-8 10Z" class="fill"/>`,
    label: (p) => p.model.split(' ').slice(1).join(' '),
    engine: (p, n) => [{ type: 'D', id: p.id, n, model: LIBRARY.zener[p.model] }] },
  SCH: { name: 'Schottky diode', group: 'Semiconductors', prefix: 'D', pins: [[-2, 0], [2, 0]], pinNames: ['anode', 'cathode'],
    props: { model: { label: 'Part', ...sel(Object.keys(LIBRARY.schottky)), def: '1N5819' } },
    draw: () => `<path d="M-40 0H-8M8 0H40M12-7V-10H8V10H4V7"/><path d="M-8-10L8 0L-8 10Z" class="fill"/>`,
    label: (p) => p.model,
    engine: (p, n) => [{ type: 'D', id: p.id, n, model: LIBRARY.schottky[p.model] }] },
  NPN: { name: 'NPN transistor', group: 'Semiconductors', prefix: 'Q', pins: [[1, -2], [-2, 0], [1, 2]], pinNames: ['C', 'B', 'E'],
    props: { model: { label: 'Part', ...sel(Object.keys(LIBRARY.npn)), def: 'BC547B' } },
    draw: () => `<circle cx="6" r="19"/><path d="M-40 0H-4M-4-13V13M-4-6L20-20V-40M-4 6L20 20V40"/><path d="M20 20L9 18L14 11Z" class="fill"/>`,
    label: (p) => p.model,
    engine: (p, n) => [{ type: 'Q', id: p.id, n, kind: 'npn', model: LIBRARY.npn[p.model] }] },
  PNP: { name: 'PNP transistor', group: 'Semiconductors', prefix: 'Q', pins: [[1, -2], [-2, 0], [1, 2]], pinNames: ['C', 'B', 'E'],
    props: { model: { label: 'Part', ...sel(Object.keys(LIBRARY.pnp)), def: '2N3906' } },
    draw: () => `<circle cx="6" r="19"/><path d="M-40 0H-4M-4-13V13M-4-6L20-20V-40M-4 6L20 20V40"/><path d="M-4 6L7 8L2 15Z" class="fill"/>`,
    label: (p) => p.model,
    engine: (p, n) => [{ type: 'Q', id: p.id, n, kind: 'pnp', model: LIBRARY.pnp[p.model] }] },
  NMOS: { name: 'N channel MOSFET', group: 'Semiconductors', prefix: 'M', pins: [[1, -2], [-2, 0], [1, 2]], pinNames: ['D', 'G', 'S'],
    props: { model: { label: 'Part', ...sel(Object.keys(LIBRARY.nmos)), def: '2N7000' } },
    draw: () => `<path d="M-40 0H-8M-8-14V14M-2-16V-8M-2-4V4M-2 8V16M-2-12H20V-40M-2 12H20V40M-2 0H20V12"/><path d="M-2 0L7-4V4Z" class="fill"/>`,
    label: (p) => p.model,
    engine: (p, n) => [{ type: 'M', id: p.id, n, kind: 'nmos', model: LIBRARY.nmos[p.model] }] },
  PMOS: { name: 'P channel MOSFET', group: 'Semiconductors', prefix: 'M', pins: [[1, -2], [-2, 0], [1, 2]], pinNames: ['D', 'G', 'S'],
    props: { model: { label: 'Part', ...sel(Object.keys(LIBRARY.pmos)), def: 'BS250' } },
    draw: () => `<path d="M-40 0H-8M-8-14V14M-2-16V-8M-2-4V4M-2 8V16M-2-12H20V-40M-2 12H20V40M-2 0H20V12"/><path d="M12 0L3-4V4Z" class="fill"/>`,
    label: (p) => p.model,
    engine: (p, n) => [{ type: 'M', id: p.id, n, kind: 'pmos', model: LIBRARY.pmos[p.model] }] },
  OA: { name: 'Op amp', group: 'Semiconductors', prefix: 'U', pins: [[-3, 1], [-3, -1], [3, 0]], pinNames: ['+', '−', 'out'],
    props: { model: { label: 'Part', ...sel(Object.keys(LIBRARY.opamp)), def: '741' } },
    draw: () => `<path d="M-60-20H-40M-60 20H-40M40 0H60M-40-36L40 0L-40 36Z"/><path d="M-33-20H-25M-33 20H-25M-29 16V24" class="thin"/>`,
    label: (p) => p.model,
    engine: (p, n) => [{ type: 'OA', id: p.id, n, model: LIBRARY.opamp[p.model] }] },

  // ---------- switches and meters ----------
  SW: { name: 'Switch', group: 'Switches and meters', prefix: 'S', pins: [[-2, 0], [2, 0]],
    props: { closed: { label: 'Closed', kind: 'bool', def: false } }, clickable: true,
    draw: (p) => `<path d="M-40 0H-14M14 0H40"/><circle cx="-12" r="2.5" class="fill"/><circle cx="12" r="2.5" class="fill"/><path d="${p?.closed ? 'M-12 0L12 0' : 'M-12 0L11-13'}"/>`,
    label: (p) => (p.closed ? 'closed' : 'open'),
    engine: (p, n) => [{ type: 'SW', id: p.id, n, closed: !!p.closed }] },
  SPDT: { name: 'Two way switch', group: 'Switches and meters', prefix: 'S', pins: [[-2, 0], [2, -1], [2, 1]], pinNames: ['common', 'up', 'down'],
    props: { up: { label: 'Up position', kind: 'bool', def: true } }, clickable: true,
    draw: (p) => `<path d="M-40 0H-14M14-20H40M14 20H40"/><circle cx="-12" r="2.5" class="fill"/><circle cx="12" cy="-20" r="2.5" class="fill"/><circle cx="12" cy="20" r="2.5" class="fill"/><path d="${p?.up === false ? 'M-12 0L11 18' : 'M-12 0L11-18'}"/>`,
    label: (p) => (p.up ? 'up' : 'down'),
    engine: (p, n) => [{ type: 'SW', id: `${p.id}#u`, n: [n[0], n[1]], closed: !!p.up }, { type: 'SW', id: `${p.id}#d`, n: [n[0], n[2]], closed: !p.up }] },
  PB: { name: 'Push button', group: 'Switches and meters', prefix: 'S', pins: [[-2, 0], [2, 0]],
    props: {}, clickable: true, momentary: true,
    draw: (p) => `<path d="M-40 0H-14M14 0H40"/><circle cx="-12" r="2.5" class="fill"/><circle cx="12" r="2.5" class="fill"/><path d="${p?.pressed ? 'M-14-3H14M0-3V-14' : 'M-14-11H14M0-11V-20'}"/>`,
    label: (p) => (p.pressed ? 'pressed' : 'press'),
    engine: (p, n) => [{ type: 'SW', id: p.id, n, closed: !!p.pressed }] },
  VM: { name: 'Voltmeter', group: 'Switches and meters', prefix: 'VM', pins: [[-2, 0], [2, 0]], pinNames: ['+', '−'], meter: 'V',
    props: {}, draw: () => `<path d="M-40 0H-16M16 0H40"/><circle r="16" class="meter"/><path d="M-6-7L0 7L6-7" class="thin"/>`,
    label: () => '', engine: (p, n) => [{ type: 'R', id: p.id, n, value: 10e6 }] },
  AM: { name: 'Ammeter', group: 'Switches and meters', prefix: 'AM', pins: [[-2, 0], [2, 0]], pinNames: ['in', 'out'], meter: 'A',
    props: {}, draw: () => `<path d="M-40 0H-16M16 0H40"/><circle r="16" class="meter"/><path d="M-6 7L0-7L6 7M-3.5 2H3.5" class="thin"/>`,
    label: () => '', engine: (p, n) => [{ type: 'AM', id: p.id, n }] },
};

export const GROUP_ORDER = ['Sources', 'Passive', 'Semiconductors', 'Switches and meters'];

// ---------- geometry ----------
export const rotate = ([x, y], r) => { for (let i = 0; i < (r & 3); i++) [x, y] = [-y, x]; return [x, y]; };
/** Absolute pin positions (grid units) of a placed part. */
export function pinPoints(p) {
  const def = CATALOGUE[p.type];
  return def.pins.map(([x, y]) => { let q = [p.flip ? -x : x, y]; q = rotate(q, p.rot || 0); return [p.x + q[0], p.y + q[1]]; });
}
export const key = (x, y) => `${x},${y}`;

/** A new part with default properties and the next free id for its prefix. */
export function newPart(type, x, y, existing = []) {
  const def = CATALOGUE[type];
  const used = new Set(existing.map((p) => p.id));
  let k = 1;
  while (used.has(`${def.prefix}${k}`)) k++;
  const p = { id: `${def.prefix}${k}`, type, x, y, rot: 0 };
  for (const [name, pr] of Object.entries(def.props)) p[name] = pr.def;
  return p;
}

// ---------- netlist ----------
function onSegment([x, y], [x1, y1, x2, y2]) {
  if (x1 === x2) return x === x1 && y > Math.min(y1, y2) && y < Math.max(y1, y2);
  if (y1 === y2) return y === y1 && x > Math.min(x1, x2) && x < Math.max(x1, x2);
  return false;
}

/**
 * Turn a schematic { parts, wires } into engine parts.
 * Wires are [x1, y1, x2, y2] in grid units (horizontal or vertical). Points that touch (wire ends, pins, a wire end or pin
 * lying on another wire) are one node. Wires that only cross are not joined. Any node touching a ground symbol is '0'.
 * Returns { parts, pinNodes: { id: [node...] }, nodePoints: { node: [[x, y]...] }, junctions: [[x, y]...], dangling: [{ id, pin }] }.
 */
export function netlist({ parts, wires }) {
  const parent = new Map();
  const find = (a) => { while (parent.get(a) !== a) { parent.set(a, parent.get(parent.get(a))); a = parent.get(a); } return a; };
  const add = (a) => { if (!parent.has(a)) parent.set(a, a); return a; };
  const join = (a, b) => { const ra = find(add(a)), rb = find(add(b)); if (ra !== rb) parent.set(ra, rb); };
  const degree = new Map(), inc = (k) => degree.set(k, (degree.get(k) || 0) + 1);
  const pins = parts.map((p) => pinPoints(p));
  const points = [];
  pins.forEach((ps) => ps.forEach((q) => { add(key(...q)); inc(key(...q)); points.push(q); }));
  for (const w of wires) {
    const a = [w[0], w[1]], b = [w[2], w[3]];
    join(key(...a), key(...b)); inc(key(...a)); inc(key(...b)); points.push(a, b);
  }
  // T junctions: a wire end or a pin lying inside another wire joins it.
  for (const w of wires) for (const q of points) if (onSegment(q, w)) { join(key(...q), key(w[0], w[1])); inc(key(...q)); inc(key(...q)); }
  const groundRoots = new Set();
  parts.forEach((p, i) => { if (p.type === 'GND') groundRoots.add(find(key(...pins[i][0]))); });
  const names = new Map();
  let nextNode = 1;
  const nodeOf = (k) => {
    const r = find(add(k));
    if (groundRoots.has(r)) return '0';
    if (!names.has(r)) names.set(r, `n${nextNode++}`);
    return names.get(r);
  };
  const pinNodes = {}, out = [], dangling = [];
  parts.forEach((p, i) => {
    const ns = pins[i].map((q) => nodeOf(key(...q)));
    pinNodes[p.id] = ns;
    pins[i].forEach((q, j) => { if ((degree.get(key(...q)) || 0) < 2 && p.type !== 'GND') dangling.push({ id: p.id, pin: j, at: q }); });
    out.push(...CATALOGUE[p.type].engine(p, ns));
  });
  const nodePoints = {};
  for (const k of parent.keys()) { const n = nodeOf(k); (nodePoints[n] ||= []).push(k.split(',').map(Number)); }
  const junctions = [...degree.entries()].filter(([, d]) => d >= 3).map(([k]) => k.split(',').map(Number));
  return { parts: out, pinNodes, nodePoints, junctions, dangling };
}

/**
 * Current along every wire piece, for the moving dots. Wires are split where another wire or a pin touches them,
 * each net is walked as a tree from a ground pin (or any point), and the current each part pushes into the net at
 * its pins is passed up the tree. Returns [{ a:[x,y], b:[x,y], i }], i > 0 meaning current flows from a to b.
 * pinCur: Map `${partId}|${node}` to the current flowing from that node into the part (Circuit.pinCurrents()).
 */
export function wireFlows({ parts, wires }, nl, pinCur) {
  const pts = [];
  parts.forEach((p) => pinPoints(p).forEach((q) => pts.push(q)));
  wires.forEach((w) => pts.push([w[0], w[1]], [w[2], w[3]]));
  const edges = [];
  for (const w of wires) {
    const on = [[w[0], w[1]], [w[2], w[3]]];
    for (const q of pts) if (onSegment(q, w)) on.push(q);
    const t = (q) => Math.abs(q[0] - w[0]) + Math.abs(q[1] - w[1]);
    const u = [...new Map(on.map((q) => [key(...q), q])).values()].sort((a, b) => t(a) - t(b));
    for (let i = 1; i < u.length; i++) edges.push({ a: u[i - 1], b: u[i], i: 0 });
  }
  // Injection at each point: current leaving parts into the net there, shared among a part's pins on the same node.
  const inj = new Map(), roots = [];
  parts.forEach((p) => {
    const ps = pinPoints(p), ns = nl.pinNodes[p.id] || [];
    if (p.type === 'GND') { roots.push(key(...ps[0])); return; }
    ps.forEach((q, j) => {
      const n = ns[j], same = ns.filter((m) => m === n).length;
      const i = -(pinCur.get(`${p.id}|${n}`) || 0) / same;
      inj.set(key(...q), (inj.get(key(...q)) || 0) + i);
    });
  });
  const adj = new Map(), link = (k, e) => { if (!adj.has(k)) adj.set(k, []); adj.get(k).push(e); };
  edges.forEach((e) => { link(key(...e.a), e); link(key(...e.b), e); });
  const seen = new Set();
  const walk = (r) => {
    // breadth first spanning tree, then pass the injected current from the leaves toward the root
    const order = [r], par = new Map([[r, null]]);
    seen.add(r);
    for (let h = 0; h < order.length; h++) for (const e of adj.get(order[h]) || []) {
      const ka = key(...e.a), kb = key(...e.b), o = ka === order[h] ? kb : ka;
      if (seen.has(o)) continue;
      seen.add(o); par.set(o, e); order.push(o);
    }
    const acc = new Map(order.map((k) => [k, inj.get(k) || 0]));
    for (let h = order.length - 1; h > 0; h--) {
      const k = order[h], e = par.get(k), up = key(...e.a) === k ? key(...e.b) : key(...e.a);
      e.i = key(...e.a) === k ? acc.get(k) : -acc.get(k);
      acc.set(up, acc.get(up) + acc.get(k));
    }
  };
  roots.forEach((r) => { if (!seen.has(r)) walk(r); });
  for (const k of adj.keys()) if (!seen.has(k)) walk(k);
  return edges;
}

/** Default scope channels for a board: the first source's + pin and the most interesting output. */
export function autoProbes({ parts }) {
  const src = parts.find((p) => ['VAC', 'VSQ', 'VDC', 'BAT'].includes(p.type));
  const out = [...parts].reverse().find((p) => p.type === 'VM') || parts.find((p) => ['C', 'CE'].includes(p.type))
    || parts.find((p) => p.type === 'OA') || parts.find((p) => p.type === 'LED') || [...parts].reverse().find((p) => p.type === 'R');
  const pin = (p, j) => ({ kind: 'v', at: pinPoints(p)[j] });
  return {
    A: src ? pin(src, 0) : null,
    B: !out ? null : out.type === 'OA' ? pin(out, 2) : out.type === 'LED' ? { kind: 'i', id: out.id } : { kind: 'vp', id: out.id },
  };
}

/** Does the board change with time (needs a transient run rather than a DC solve)? */
export const isDynamic = ({ parts }) => parts.some((p) => ['VAC', 'VSQ', 'C', 'CE', 'L', 'XFMR'].includes(p.type));

/** A good scope time per division: four cycles of the fastest source, else a few time constants. */
export function autoTimeDiv({ parts }) {
  const nice = (v) => { const e = Math.floor(Math.log10(v)), m = v / 10 ** e; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * 10 ** e; };
  const f = Math.max(0, ...parts.filter((p) => ['VAC', 'VSQ'].includes(p.type)).map((p) => p.freq));
  if (f > 0) return nice(0.4 / f);
  const rs = parts.filter((p) => ['R', 'POT', 'LAMP'].includes(p.type)).map((p) => (p.type === 'LAMP' ? (p.volts * p.volts) / p.watts : p.value));
  const rmin = rs.length ? Math.min(...rs) : 1000, rmax = rs.length ? Math.max(...rs) : 1000;
  let tau = 0;
  for (const p of parts) {
    if (p.type === 'C' || p.type === 'CE') tau = Math.max(tau, p.value * rmin);
    if (p.type === 'L') tau = Math.max(tau, p.value / rmax);
  }
  return nice(tau > 0 ? tau / 2 : 1e-3);
}

// ---------- example circuits ----------
const P = (type, id, x, y, rot = 0, extra = {}) => ({ ...newPart(type, x, y), id, rot, ...extra });
export const EXAMPLES = {
  'LED with a resistor': {
    parts: [P('BAT', 'B1', 0, 4, 1, { v: 9 }), P('R', 'R1', 4, 0, 0, { value: 330 }), P('LED', 'D1', 8, 4, 1, { colour: 'Red' }), P('GND', 'G1', 4, 10)],
    wires: [[0, 2, 0, 0], [0, 0, 2, 0], [6, 0, 8, 0], [8, 0, 8, 2], [8, 6, 8, 8], [8, 8, 0, 8], [0, 8, 0, 6], [4, 8, 4, 10]],
  },
  'Voltage divider': {
    parts: [P('VDC', 'V1', 0, 4, 1, { v: 12 }), P('R', 'R1', 6, 2, 1, { value: 4700 }), P('R', 'R2', 6, 6, 1, { value: 2200 }), P('VM', 'VM1', 10, 6, 1), P('GND', 'G1', 0, 10)],
    wires: [[0, 2, 0, 0], [0, 0, 6, 0], [6, 4, 10, 4], [6, 8, 6, 10], [10, 8, 10, 10], [10, 10, 0, 10], [0, 10, 0, 6]],
  },
  'RC charging': {
    parts: [P('VDC', 'V1', 0, 4, 1, { v: 5 }), P('SW', 'S1', 4, 0), P('R', 'R1', 10, 0, 0, { value: 1000 }), P('C', 'C1', 14, 4, 1, { value: 1e-3 }), P('R', 'R2', 18, 4, 1, { value: 1e6 }), P('GND', 'G1', 0, 10)],
    wires: [[0, 2, 0, 0], [0, 0, 2, 0], [6, 0, 8, 0], [12, 0, 14, 0], [14, 0, 14, 2], [14, 0, 18, 0], [18, 0, 18, 2], [14, 6, 14, 8], [18, 6, 18, 8], [18, 8, 0, 8], [0, 8, 0, 6], [0, 8, 0, 10]],
  },
  'Half wave rectifier': {
    parts: [P('VAC', 'V1', 0, 4, 1, { amp: 12, freq: 50 }), P('D', 'D1', 4, 0, 0, { model: '1N4007' }), P('CE', 'C1', 8, 4, 1, { value: 470e-6 }), P('R', 'R1', 14, 4, 1, { value: 1000 }), P('GND', 'G1', 0, 10)],
    wires: [[0, 2, 0, 0], [0, 0, 2, 0], [6, 0, 8, 0], [8, 0, 8, 2], [8, 0, 14, 0], [14, 0, 14, 2], [8, 6, 8, 8], [14, 6, 14, 8], [14, 8, 0, 8], [0, 8, 0, 6], [0, 8, 0, 10]],
  },
  'Transistor switch with LED': {
    parts: [P('BAT', 'B1', 0, 8, 1, { v: 9 }), P('R', 'R1', 12, 2, 1, { value: 470 }), P('LED', 'D1', 12, 6, 1, { colour: 'Green' }), P('NPN', 'Q1', 11, 12, 0, { model: 'BC547B' }),
      P('SW', 'S1', 5, 4, 1, { closed: false }), P('R', 'R2', 5, 9, 1, { value: 10000 }), P('GND', 'G1', 0, 18)],
    wires: [[0, 6, 0, 0], [0, 0, 12, 0], [5, 0, 5, 2], [5, 6, 5, 7], [5, 11, 5, 12], [5, 12, 9, 12], [12, 8, 12, 10], [12, 14, 12, 16], [12, 16, 0, 16], [0, 16, 0, 10], [0, 16, 0, 18]],
  },
  'Op amp inverting amplifier': {
    parts: [P('VAC', 'V1', 0, 6, 1, { amp: 0.5, freq: 1000 }), P('R', 'R1', 4, 3, 0, { value: 10000 }), P('R', 'R2', 11, 0, 0, { value: 47000 }), P('OA', 'U1', 11, 4, 0, { model: 'TL081' }), P('GND', 'G1', 0, 12)],
    wires: [[0, 4, 0, 3], [0, 3, 2, 3], [6, 3, 8, 3], [8, 3, 8, 0], [8, 0, 9, 0], [13, 0, 16, 0], [16, 0, 16, 4], [14, 4, 16, 4], [8, 5, 8, 10], [0, 8, 0, 12], [0, 10, 8, 10]],
  },
};
