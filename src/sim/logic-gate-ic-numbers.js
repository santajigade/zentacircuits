// Logic gate IC numbers (/tools/logic-gate-ic-numbers/): the gate to IC table for the 74xx and CD4000 series, the
// pin map of every 14 pin gate IC (taken from the manufacturer datasheets named in `src`), truth tables, Boolean
// expressions, search, URL hash state and the DIP-14 pin diagrams drawn as SVG. Plain JS, no DOM, shared with the page,
// the printable chart and scripts/test-sims.mjs.

// ---------- Gates ----------
// fn takes an array of 0/1 inputs and returns 0 or 1.
const all = (a) => a.every(Boolean), any = (a) => a.some(Boolean), odd = (a) => a.filter(Boolean).length % 2 === 1;
export const GATES = [
  { id: 'not', name: 'NOT', long: 'NOT gate (inverter)', fn: (a) => !a[0], href: '/digital/not-gate-digital-electronics/', alias: 'inverter invert complement hex' },
  { id: 'buf', name: 'Buffer', long: 'Buffer (driver)', fn: (a) => !!a[0], href: '', alias: 'buffer driver non inverting open collector hex' },
  { id: 'and', name: 'AND', long: 'AND gate', fn: all, href: '/digital/and-gate-digital-electronics/', alias: 'and' },
  { id: 'or', name: 'OR', long: 'OR gate', fn: any, href: '/digital/or-gate-digital-electronics/', alias: 'or' },
  { id: 'nand', name: 'NAND', long: 'NAND gate', fn: (a) => !all(a), href: '/digital/nand-gate/', alias: 'nand universal' },
  { id: 'nor', name: 'NOR', long: 'NOR gate', fn: (a) => !any(a), href: '/digital/nor-gate-digital-electronics/', alias: 'nor universal' },
  { id: 'xor', name: 'XOR', long: 'XOR gate (exclusive OR)', fn: odd, href: '/digital/xor-gate/', alias: 'xor exclusive or ex-or exor' },
  { id: 'xnor', name: 'XNOR', long: 'XNOR gate (exclusive NOR)', fn: (a) => !odd(a), href: '/digital/xnor-gate-digital-electronics/', alias: 'xnor exclusive nor ex-nor exnor equality' },
];
export const gateOf = (id) => GATES.find((g) => g.id === id) || null;
const LET = ['A', 'B', 'C', 'D'];

// Boolean expression as LaTeX (KaTeX on the page). Inverted forms put a separate bar over each letter where
// De Morgan's law gives a second form, so the bars never join.
export function tex(gate, n = 2) {
  const v = LET.slice(0, n);
  const dot = v.join(' \\cdot '), sum = v.join(' + '), bars = (j) => v.map((x) => `\\overline{${x}}`).join(j);
  switch (gate) {
    case 'not': return 'Y = \\overline{A}';
    case 'buf': return 'Y = A';
    case 'and': return `Y = ${dot}`;
    case 'or': return `Y = ${sum}`;
    case 'nand': return `Y = \\overline{${dot}} = ${bars(' + ')}`;
    case 'nor': return `Y = \\overline{${sum}} = ${bars(' \\cdot ')}`;
    case 'xor': return 'Y = A \\oplus B = A \\cdot \\overline{B} + \\overline{A} \\cdot B';
    case 'xnor': return 'Y = \\overline{A \\oplus B} = A \\cdot B + \\overline{A} \\cdot \\overline{B}';
    default: return '';
  }
}
// Plain text version for search and alt text: Y = (A·B)' style.
export function plain(gate, n = 2) {
  const v = LET.slice(0, n);
  switch (gate) {
    case 'not': return "Y = A'";
    case 'buf': return 'Y = A';
    case 'and': return `Y = ${v.join('·')}`;
    case 'or': return `Y = ${v.join(' + ')}`;
    case 'nand': return `Y = (${v.join('·')})'`;
    case 'nor': return `Y = (${v.join(' + ')})'`;
    case 'xor': return 'Y = A ⊕ B';
    case 'xnor': return "Y = (A ⊕ B)'";
    default: return '';
  }
}
// Truth table for a gate with n inputs: heads ['A', 'B', 'Y'] and rows of 0/1 numbers.
export function truthTable(gate, n = 2) {
  const g = gateOf(gate);
  if (!g || !(n >= 1 && n <= 4)) return null;
  const rows = [];
  for (let i = 0; i < 2 ** n; i++) {
    const ins = LET.slice(0, n).map((_, j) => (i >> (n - 1 - j)) & 1);
    rows.push([...ins, g.fn(ins) ? 1 : 0]);
  }
  return { heads: [...LET.slice(0, n), 'Y'], rows };
}

// ---------- Families ----------
export const FAMILIES = [
  { id: '74', name: '74xx TTL and 74HC CMOS', short: '74 series', power: 'VCC', ground: 'GND', supply: '74LS: 4.75 to 5.25 V. 74HC: 2 to 6 V.' },
  { id: '4000', name: 'CD4000 CMOS', short: '4000 series', power: 'VDD', ground: 'VSS', supply: 'CD4000B: 3 to 18 V. HEF4000B: 3 to 15 V.' },
];
export const familyOf = (id) => FAMILIES.find((f) => f.id === id) || null;

// ---------- Datasheet sources ----------
const TI = (p) => ({ part: p.toUpperCase(), by: 'Texas Instruments', url: `https://www.ti.com/lit/ds/symlink/${p}.pdf` });
const NX = (p) => ({ part: p, by: 'Nexperia', url: `https://assets.nexperia.com/documents/data-sheet/${p}.pdf` });
const SRC = {
  ls00: TI('sn74ls00'), hc02: TI('sn74hc02'), hc04: TI('sn74hc04'), s07: TI('sn7407'), hc08: TI('sn74hc08'), hc10: TI('sn74hc10'),
  hc11: TI('sn74hc11'), hc14: TI('sn74hc14'), hc20: TI('sn74hc20'), hc27: TI('sn74hc27'), hc32: TI('sn74hc32'), hc86: TI('sn74hc86'),
  hc266: TI('sn74hc266'), cd4069: TI('cd4069ub'), cd4077: { part: 'CD4070B, CD4077B', by: 'Texas Instruments', url: 'https://www.ti.com/lit/ds/symlink/cd4077b.pdf' },
  cd4093: TI('cd4093b-q1'), hef4001: NX('HEF4001B'), hef4011: NX('HEF4011B'), hef4071: NX('HEF4071B'), hef4081: NX('HEF4081B'), hef4073: NX('HEF4073B'),
  mc14001: { part: 'MC14001B series (MC14023B, MC14025B)', by: 'onsemi', url: 'https://www.onsemi.com/pdf/datasheet/mc14001b-d.pdf' },
};

// ---------- Pin maps ----------
// Each unit is [inputs in A, B, C, D order, output], exactly as the datasheet pin functions table gives them.
// Power is pin 14 and ground pin 7 on every part here. nc lists pins with no internal connection.
const U = (...u) => u.map(([inp, out]) => ({ in: inp, out }));
const QUAD_74 = U([[1, 2], 3], [[4, 5], 6], [[9, 10], 8], [[12, 13], 11]);
const QUAD_4000 = U([[1, 2], 3], [[5, 6], 4], [[8, 9], 10], [[12, 13], 11]);
const HEX = U([[1], 2], [[3], 4], [[5], 6], [[9], 8], [[11], 10], [[13], 12]);
const TRIPLE_74 = U([[1, 2, 13], 12], [[3, 4, 5], 6], [[9, 10, 11], 8]);
const TRIPLE_4000 = U([[3, 4, 5], 6], [[1, 2, 8], 9], [[11, 12, 13], 10]);

export const ICS = [
  // 74 series
  { id: '7400', fam: '74', gate: 'nand', n: 2, title: 'Quad 2-input NAND', units: U([[1, 2], 3], [[4, 5], 6], [[10, 9], 8], [[13, 12], 11]), src: SRC.ls00 },
  { id: '7402', fam: '74', gate: 'nor', n: 2, title: 'Quad 2-input NOR', units: U([[2, 3], 1], [[5, 6], 4], [[8, 9], 10], [[11, 12], 13]), src: SRC.hc02,
    note: 'Outputs are on pins 1, 4, 10 and 13, not 3, 6, 8 and 11 as on the 7400.' },
  { id: '7404', fam: '74', gate: 'not', n: 1, title: 'Hex inverter', units: HEX, src: SRC.hc04 },
  { id: '7407', fam: '74', gate: 'buf', n: 1, title: 'Hex buffer, open collector', units: HEX, src: SRC.s07, oc: 'collector',
    note: 'Open collector outputs rated to 30 V. Each output needs a pull up resistor.' },
  { id: '7408', fam: '74', gate: 'and', n: 2, title: 'Quad 2-input AND', units: QUAD_74, src: SRC.hc08 },
  { id: '7410', fam: '74', gate: 'nand', n: 3, title: 'Triple 3-input NAND', units: TRIPLE_74, src: SRC.hc10,
    note: 'Gate 1 uses pins 1, 2 and 13, with its output on pin 12.' },
  { id: '7411', fam: '74', gate: 'and', n: 3, title: 'Triple 3-input AND', units: TRIPLE_74, src: SRC.hc11,
    note: 'Gate 1 uses pins 1, 2 and 13, with its output on pin 12.' },
  { id: '7414', fam: '74', gate: 'not', n: 1, schmitt: true, title: 'Hex Schmitt trigger inverter', units: HEX, src: SRC.hc14,
    note: 'Same pins as the 7404. Hysteresis (about 0.9 V on the 74HC14 at 4.5 V) cleans up slow or noisy edges.' },
  { id: '7417', fam: '74', gate: 'buf', n: 1, title: 'Hex buffer, open collector', units: HEX, src: { ...SRC.s07, part: 'SN7407, SN7417' }, oc: 'collector',
    note: 'Same pins as the 7407, with outputs rated to 15 V. Each output needs a pull up resistor.' },
  { id: '7420', fam: '74', gate: 'nand', n: 4, title: 'Dual 4-input NAND', units: U([[1, 2, 4, 5], 6], [[9, 10, 12, 13], 8]), nc: [3, 11], src: SRC.hc20,
    note: 'Pins 3 and 11 are not connected.' },
  { id: '7427', fam: '74', gate: 'nor', n: 3, title: 'Triple 3-input NOR', units: TRIPLE_74, src: SRC.hc27,
    note: 'Gate 1 uses pins 1, 2 and 13, with its output on pin 12.' },
  { id: '7432', fam: '74', gate: 'or', n: 2, title: 'Quad 2-input OR', units: QUAD_74, src: SRC.hc32 },
  { id: '7486', fam: '74', gate: 'xor', n: 2, title: 'Quad 2-input XOR', units: QUAD_74, src: SRC.hc86 },
  { id: '74266', fam: '74', gate: 'xnor', n: 2, title: 'Quad 2-input XNOR, open drain', units: QUAD_4000, src: SRC.hc266, oc: 'drain',
    note: 'Open drain (74HC266) or open collector (74LS266) outputs: fit a pull up resistor. The pins follow the 4000 layout, not the 7486.' },
  // CD4000 series
  { id: '4001', fam: '4000', gate: 'nor', n: 2, title: 'Quad 2-input NOR', units: QUAD_4000, src: SRC.hef4001 },
  { id: '4011', fam: '4000', gate: 'nand', n: 2, title: 'Quad 2-input NAND', units: QUAD_4000, src: SRC.hef4011 },
  { id: '4023', fam: '4000', gate: 'nand', n: 3, title: 'Triple 3-input NAND', units: TRIPLE_4000, src: SRC.mc14001,
    note: 'Gate 2 uses pins 1, 2 and 8, with its output on pin 9.' },
  { id: '4025', fam: '4000', gate: 'nor', n: 3, title: 'Triple 3-input NOR', units: TRIPLE_4000, src: SRC.mc14001,
    note: 'Gate 2 uses pins 1, 2 and 8, with its output on pin 9.' },
  { id: '4069', fam: '4000', gate: 'not', n: 1, title: 'Hex inverter', units: HEX, src: SRC.cd4069,
    note: 'Unbuffered (UB): one stage per inverter, so it also works as a linear amplifier in crystal oscillators.' },
  { id: '4070', fam: '4000', gate: 'xor', n: 2, title: 'Quad 2-input XOR', units: QUAD_4000, src: SRC.cd4077 },
  { id: '4071', fam: '4000', gate: 'or', n: 2, title: 'Quad 2-input OR', units: QUAD_4000, src: SRC.hef4071 },
  { id: '4073', fam: '4000', gate: 'and', n: 3, title: 'Triple 3-input AND', units: TRIPLE_4000, src: SRC.hef4073,
    note: 'Gate 2 uses pins 1, 2 and 8, with its output on pin 9.' },
  { id: '4077', fam: '4000', gate: 'xnor', n: 2, title: 'Quad 2-input XNOR', units: QUAD_4000, src: SRC.cd4077, note: 'Unlike the 74266, it needs no pull up resistor.' },
  { id: '4081', fam: '4000', gate: 'and', n: 2, title: 'Quad 2-input AND', units: QUAD_4000, src: SRC.hef4081 },
  { id: '4093', fam: '4000', gate: 'nand', n: 2, schmitt: true, title: 'Quad 2-input NAND Schmitt trigger', units: QUAD_4000, src: SRC.cd4093,
    note: 'Same pins as the 4011, with Schmitt trigger inputs (about 0.9 V hysteresis at 5 V). A favourite for RC oscillators.' },
];
for (const ic of ICS) { ic.nc = ic.nc || []; ic.vcc = 14; ic.gnd = 7; ic.pins = 14; }
export const icById = (id) => ICS.find((c) => c.id === String(id)) || null;

// ---------- The table: one row per gate and input count ----------
export const ROWS = [
  { id: 'not', gate: 'not', n: 1, label: 'NOT (inverter)', ttl: ['7404'], cmos: ['4069'] },
  { id: 'not-st', gate: 'not', n: 1, schmitt: true, label: 'NOT, Schmitt trigger', ttl: ['7414'], cmos: [] },
  { id: 'buf-oc', gate: 'buf', n: 1, label: 'Buffer, open collector', ttl: ['7407', '7417'], cmos: [] },
  { id: 'and2', gate: 'and', n: 2, label: 'AND', ttl: ['7408'], cmos: ['4081'] },
  { id: 'and3', gate: 'and', n: 3, label: 'AND, 3 input', ttl: ['7411'], cmos: ['4073'] },
  { id: 'or2', gate: 'or', n: 2, label: 'OR', ttl: ['7432'], cmos: ['4071'] },
  { id: 'nand2', gate: 'nand', n: 2, label: 'NAND', ttl: ['7400'], cmos: ['4011'] },
  { id: 'nand3', gate: 'nand', n: 3, label: 'NAND, 3 input', ttl: ['7410'], cmos: ['4023'] },
  { id: 'nand4', gate: 'nand', n: 4, label: 'NAND, 4 input', ttl: ['7420'], cmos: [] },
  { id: 'nand-st', gate: 'nand', n: 2, schmitt: true, label: 'NAND, Schmitt trigger', ttl: [], cmos: ['4093'] },
  { id: 'nor2', gate: 'nor', n: 2, label: 'NOR', ttl: ['7402'], cmos: ['4001'] },
  { id: 'nor3', gate: 'nor', n: 3, label: 'NOR, 3 input', ttl: ['7427'], cmos: ['4025'] },
  { id: 'xor', gate: 'xor', n: 2, label: 'XOR (exclusive OR)', ttl: ['7486'], cmos: ['4070'] },
  { id: 'xnor', gate: 'xnor', n: 2, label: 'XNOR (exclusive NOR)', ttl: ['74266'], cmos: ['4077'] },
];
export const rowById = (id) => ROWS.find((r) => r.id === id) || null;
export const rowOfIc = (id) => ROWS.find((r) => r.ttl.includes(String(id)) || r.cmos.includes(String(id))) || null;
// Gates per package for a row (both families have the same count wherever both exist).
export const perPackage = (row) => icById([...row.ttl, ...row.cmos][0]).units.length;
// The other family's part for the same gate, if any.
export function twin(id) {
  const r = rowOfIc(id), ic = icById(id);
  if (!r || !ic) return '';
  return (ic.fam === '74' ? r.cmos : r.ttl)[0] || '';
}
// Pin names 1 to 14: 1A, 1B, 1Y, VCC, GND, NC. Index 0 is unused.
export function pinNames(ic) {
  const f = familyOf(ic.fam), names = Array(15).fill('');
  ic.units.forEach((u, k) => {
    u.in.forEach((p, j) => (names[p] = `${k + 1}${LET[j]}`));
    names[u.out] = `${k + 1}Y`;
  });
  names[ic.vcc] = f.power; names[ic.gnd] = f.ground;
  for (const p of ic.nc) names[p] = 'NC';
  return names;
}
// One line about the outputs.
export const outputText = (ic) => (ic.oc === 'collector' ? 'Open collector' : ic.oc === 'drain' ? 'Open drain (HC), open collector (LS)' : 'Push pull');

// ---------- Search, filters and hash ----------
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// Turn a typed part number into the base number: SN74LS00N, 74HC00, 74hct02 give 7400 and 7402; CD4011BE, HEF4011B,
// MC14011B give 4011. Returns '' when the text is not a part number.
export function partNumber(q) {
  const t = String(q || '').toLowerCase().replace(/[\s-]+/g, '');
  let m = t.match(/^(?:sn|dm|m)?74[a-z]{0,4}(\d{2,3})[a-z]{0,4}\d?$/);
  if (m) return '74' + m[1];
  m = t.match(/^(?:cd|hef|mc1|tc|nte)?(4\d{3})(?:u?b[a-z]{0,3}\d?|[a-z]{0,3})$/);
  if (m) return m[1];
  return '';
}
const HAY = new Map(ROWS.map((r) => {
  const g = gateOf(r.gate);
  const ics = [...r.ttl, ...r.cmos].map(icById);
  return [r.id, ' ' + norm(`${r.label} ${g.name} ${g.long} ${g.alias} ${r.n} input ${r.schmitt ? 'schmitt trigger hysteresis' : ''} ${ics.map((c) => `${c.id} ${c.title} ${c.oc ? outputText(c) : ''}`).join(' ')}`) + ' '];
}));
// Rows that match the query, family and gate filters, in table order, plus the one IC the query names (if any).
export function search(q = '', fam = 'all', gate = 'all') {
  const pn = partNumber(q);
  const words = norm(q).split(' ').filter(Boolean);
  const famOk = (r) => fam === 'all' || (fam === '74' ? r.ttl.length : r.cmos.length) > 0;
  const rows = ROWS.filter((r) => famOk(r) && (gate === 'all' || r.gate === gate) && (pn
    ? [...r.ttl, ...r.cmos].includes(pn) && (fam === 'all' || icById(pn).fam === fam)
    : words.every((w) => HAY.get(r.id).includes(' ' + w) || (/^\d+$/.test(w) && [...r.ttl, ...r.cmos].some((id) => id.startsWith(w))))));
  const ic = pn && icById(pn) && rows.length ? pn : '';
  return { rows: rows.map((r) => r.id), ic };
}
// ICs shown for a set of rows and a family filter.
export function icsFor(rowIds, fam = 'all') {
  const out = [];
  for (const id of rowIds) { const r = rowById(id); if (!r) continue; for (const c of [...r.ttl, ...r.cmos]) if (fam === 'all' || icById(c).fam === fam) out.push(c); }
  return out;
}
export const FAMS = ['all', '74', '4000'];
export function parseHash(h = '') {
  const p = new URLSearchParams(String(h).replace(/^#/, ''));
  const fam = p.get('fam') || 'all', g = p.get('g') || 'all', ic = p.get('ic') || '';
  return { q: (p.get('q') || '').slice(0, 40), fam: FAMS.includes(fam) ? fam : 'all', g: g === 'all' || gateOf(g) ? g : 'all', ic: icById(ic) ? ic : '' };
}
export function makeHash({ q = '', fam = 'all', g = 'all', ic = '' } = {}) {
  const p = new URLSearchParams();
  if (q) p.set('q', q);
  if (fam !== 'all') p.set('fam', fam);
  if (g !== 'all') p.set('g', g);
  if (ic) p.set('ic', ic);
  return p.toString();
}

// ---------- DIP-14 pin diagram ----------
// Top view, notch on the left, pin 1 bottom left, pins 1 to 7 along the bottom and 8 to 14 back along the top.
// Every gate symbol sits next to its own pins. Wires run straight from a pin into the body, turn once and enter the
// gate, so no two wires ever cross (scripts/test-sims.mjs checks every segment of every diagram).
export const GEO = { P: 70, X0: 70, W: 560, H: 330, yT: 80, yB: 270, bx: 34, bw: 492 };
const { P, X0, yT, yB } = GEO;
export const pinX = (pin) => (pin <= 7 ? X0 + (pin - 1) * P : X0 + (14 - pin) * P);
export const pinSide = (pin) => (pin <= 7 ? 'B' : 'T');
const edge = (s) => (s === 'T' ? yT : yB);

// Half height and length of a gate symbol with n inputs.
function gateSize(gate, n) {
  const s = n >= 3 ? 10 : 14;
  const h = Math.max(26, (n - 1) * s + 14);
  const L = Math.max(32, h / 2 + 12);
  const xor = gate === 'xor' || gate === 'xnor' ? 6 : 0;
  const bubble = ['not', 'nand', 'nor', 'xnor'].includes(gate) ? 8 : 0;
  return { s, h, L, xor, bubble, w: xor + L + bubble };
}
// Where the back of an OR shaped gate sits at height dy from its centre (the input stubs reach the curve).
const OR_K = 5;
function backOffset(gate, h, dy) {
  if (!['or', 'nor', 'xor', 'xnor'].includes(gate)) return 0;
  const t = (dy + h / 2) / h;
  return 2 * t * (1 - t) * OR_K * 2;
}

// Geometry of every gate and wire in a chip: gates [{ unit, x0, x1, yc, h, dir, inputs: [{ pin, pts }], output: { pin, pts } }].
export function layout(ic) {
  return ic.units.map((u, k) => {
    const ox = pinX(u.out), own = pinSide(u.out);
    const ins = u.in.map((pin) => ({ pin, x: pinX(pin), s: pinSide(pin) }));
    const left = ins.filter((p) => p.x < ox).length;
    const dir = left >= ins.length - left ? 1 : -1;
    const sz = gateSize(ic.gate, ins.length);
    const gf = ox - dir * 10, gb = gf - dir * sz.w;
    const back = ins.filter((p) => dir * (gb - p.x) > 0), wrap = ins.filter((p) => !back.includes(p));
    const n = ins.length;
    const yc = wrap.length ? (yT + yB) / 2 : own === 'T' ? yT + 26 + ((n - 1) * sz.s) / 2 : yB - 26 - ((n - 1) * sz.s) / 2;
    const dist = (p) => Math.abs(p.x - gb);
    const ownS = back.filter((p) => p.s === own).sort((a, b) => dist(a) - dist(b));
    const oppS = back.filter((p) => p.s !== own).sort((a, b) => dist(b) - dist(a));
    // Order of the terminals counted from the output's own edge, then turned to top to bottom.
    let fromOwn = [...ownS, ...oppS];
    if (own === 'B') fromOwn = fromOwn.reverse();
    const top = [...wrap.filter((p) => p.s === 'B'), ...fromOwn, ...wrap.filter((p) => p.s === 'T')];
    const ty = (i) => yc + (i - (n - 1) / 2) * sz.s;
    const inputs = top.map((p, i) => {
      const y = ty(i), end = gb + dir * backOffset(ic.gate, sz.h, y - yc);
      if (!wrap.includes(p)) return { pin: p.pin, pts: [[p.x, edge(p.s)], [p.x, y], [end, y]] };
      const yw = p.s === 'T' ? yc + sz.h / 2 + 10 : yc - sz.h / 2 - 10, xw = gb - dir * 10;
      return { pin: p.pin, pts: [[p.x, edge(p.s)], [p.x, yw], [xw, yw], [xw, y], [end, y]] };
    });
    inputs.sort((a, b) => u.in.indexOf(a.pin) - u.in.indexOf(b.pin));
    return { unit: k + 1, x0: Math.min(gb, gf), x1: Math.max(gb, gf), gb, gf, yc, h: sz.h, dir, size: sz, inputs, output: { pin: u.out, pts: [[gf, yc], [ox, yc], [ox, edge(own)]] } };
  });
}

// Gate symbol facing right with its back at x = 0 and its centre at y = 0.
function symbol(gate, n, schmitt, stroke) {
  const { h, L, xor, bubble } = gateSize(gate, n);
  const a = h / 2, x = xor, st = `fill="#fff" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"`;
  let s = '';
  if (gate === 'not' || gate === 'buf') s += `<path d="M0 ${-a}L${L} 0L0 ${a}Z" ${st}/>`;
  else if (gate === 'and' || gate === 'nand') s += `<path d="M0 ${-a}H${L - a}A${a} ${a} 0 0 1 ${L - a} ${a}H0Z" ${st}/>`;
  else {
    s += `<path d="M${x} ${-a}H${x + L * 0.3}Q${x + L * 0.82} ${-a} ${x + L} 0Q${x + L * 0.82} ${a} ${x + L * 0.3} ${a}H${x}Q${x + OR_K * 2} 0 ${x} ${-a}Z" ${st}/>`;
    if (xor) s += `<path d="M0 ${-a}Q${OR_K * 2} 0 0 ${a}" fill="none" stroke="${stroke}" stroke-width="1.8"/>`;
  }
  if (bubble) s += `<circle cx="${x + L + 4}" cy="0" r="4" fill="#fff" stroke="${stroke}" stroke-width="1.8"/>`;
  if (schmitt) {
    const cx = gate === 'not' ? 7 : 9;
    s += `<path d="M${cx} 4H${cx + 9}V-4M${cx + 4} 4V-4H${cx + 13}" fill="none" stroke="${stroke}" stroke-width="1.3"/>`;
  }
  return s;
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const UNIT_COLORS = ['#2563eb', '#059669', '#7c3aed', '#d97706', '#0891b2', '#db2777'];
const FONT = 'Arial, Helvetica, sans-serif';
// Where the chip label sits: in the middle band, clear of every wire.
export function labelBox(ic) {
  const lay = layout(ic), cy = (yT + yB) / 2;
  const used = (x0, x1) => lay.some((g) => g.yc > cy - 40 && g.yc < cy + 40 && g.x1 > x0 && g.x0 < x1) ||
    lay.some((g) => [...g.inputs, g.output].some((w) => w.pts.some((p, i) => i && segHits([w.pts[i - 1], p], { x0, x1, y0: cy - 14, y1: cy + 14 }))));
  for (const cx of [X0 + 3 * P, X0 + 2.5 * P, X0 + 3.5 * P, X0 + 2 * P, X0 + 4 * P, X0 + 1.5 * P, X0 + 4.5 * P]) {
    const x0 = cx - 46, x1 = cx + 46;
    if (!used(x0, x1)) return { x0, x1, y0: cy - 14, y1: cy + 14, cx, cy };
  }
  return null;
}
// Does a horizontal or vertical segment touch a box?
export function segHits([[ax, ay], [bx, by]], b) {
  const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), y0 = Math.min(ay, by), y1 = Math.max(ay, by);
  return x1 >= b.x0 && x0 <= b.x1 && y1 >= b.y0 && y0 <= b.y1;
}

// The full pin diagram as an SVG string.
export function svg(ic, { title = '' } = {}) {
  const { W, H, bx, bw } = GEO;
  const names = pinNames(ic), lay = layout(ic), fam = familyOf(ic.fam);
  const label = title || `${ic.id} ${ic.title} pin diagram, top view`;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title>`;
  // Body, notch and pin 1 dot.
  s += `<rect x="${bx}" y="${yT}" width="${bw}" height="${yB - yT}" rx="8" fill="#f8fafc" stroke="#0f172a" stroke-width="2"/>`;
  s += `<path d="M${bx} ${(yT + yB) / 2 - 14}A14 14 0 0 1 ${bx} ${(yT + yB) / 2 + 14}" fill="#e2e8f0" stroke="#0f172a" stroke-width="2"/>`;
  s += `<circle cx="${bx + 14}" cy="${yB - 14}" r="5" fill="#0f172a"/>`;
  // Pins with numbers and names.
  for (let p = 1; p <= 14; p++) {
    const x = pinX(p), t = pinSide(p) === 'T', nm = names[p];
    const fill = p === ic.vcc ? '#be123c' : p === ic.gnd ? '#0f172a' : ic.nc.includes(p) ? '#cbd5e1' : '#94a3b8';
    s += `<rect x="${x - 9}" y="${t ? yT - 18 : yB}" width="18" height="18" fill="${fill}" stroke="#0f172a" stroke-width="1.2"/>`;
    s += `<text x="${x}" y="${t ? yT - 25 : yB + 33}" font-family="${FONT}" font-size="14" font-weight="700" text-anchor="middle" fill="#0f172a">${p}</text>`;
    const col = p === ic.vcc ? '#be123c' : ic.nc.includes(p) ? '#64748b' : '#334155';
    s += `<text x="${x}" y="${t ? yT - 42 : yB + 50}" font-family="${FONT}" font-size="13" text-anchor="middle" fill="${col}">${esc(nm)}</text>`;
  }
  // Power and ground marks inside the body, next to their pins.
  s += `<text x="${pinX(ic.vcc) + 14}" y="${yT + 16}" font-family="${FONT}" font-size="11" font-weight="700" fill="#be123c">+${esc(fam.power)}</text>`;
  s += `<text x="${pinX(ic.gnd) - 14}" y="${yB - 8}" font-family="${FONT}" font-size="11" font-weight="700" text-anchor="end" fill="#0f172a">${esc(fam.ground)}</text>`;
  // Wires, then gates on top.
  lay.forEach((g, i) => {
    const c = UNIT_COLORS[i % UNIT_COLORS.length];
    for (const w of [...g.inputs, g.output]) s += `<path d="M${w.pts.map((p) => p.join(' ')).join('L')}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`;
    s += `<g transform="translate(${g.gb} ${g.yc})${g.dir < 0 ? ' scale(-1 1)' : ''}">${symbol(ic.gate, g.inputs.length, ic.schmitt, c)}</g>`;
  });
  const lb = labelBox(ic);
  if (lb) s += `<text x="${lb.cx}" y="${lb.cy + 6}" font-family="${FONT}" font-size="17" font-weight="700" text-anchor="middle" fill="#64748b">${esc(ic.id)}</text>`;
  return s + '</svg>';
}
