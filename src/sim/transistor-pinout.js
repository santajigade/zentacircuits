// Transistor pinout (/tools/transistor-pinout/): pin orders of 18 transistors students use (small signal BJTs, power
// BJTs and Darlingtons, small and power MOSFETs), each copied from the manufacturer datasheet named in `src`, with the
// key ratings from the same datasheet. Also: the diode test walkthrough for each part (expected meter reading for every
// probe pair), a solver that names the pins of an unknown part from six meter readings, a pin swap check between two
// parts, search, URL hash state and the package drawings (TO-92, TO-126, TO-220, SOT-23) drawn as SVG.
// Plain JS, no DOM, shared with the page, the printable chart and scripts/test-sims.mjs.

// ---------- Pin roles ----------
// Bipolar: emitter, base, collector. MOSFET: source, gate, drain. Colours pair them up (E with S, B with G, C with D).
export const ROLES = {
  E: { name: 'Emitter', color: '#2563eb' },
  B: { name: 'Base', color: '#d97706' },
  C: { name: 'Collector', color: '#be123c' },
  S: { name: 'Source', color: '#2563eb' },
  G: { name: 'Gate', color: '#d97706' },
  D: { name: 'Drain', color: '#be123c' },
};
export const BJT_ROLES = ['E', 'B', 'C'];
export const FET_ROLES = ['G', 'D', 'S'];

// ---------- Types ----------
export const TYPES = [
  { id: 'npn', name: 'NPN' },
  { id: 'pnp', name: 'PNP' },
  { id: 'darl', name: 'NPN Darlington' },
  { id: 'nmos', name: 'N-channel MOSFET' },
];
export const typeOf = (id) => TYPES.find((t) => t.id === id) || null;
export const isFet = (p) => p.type === 'nmos';

// ---------- Packages ----------
// view: how the drawing is seen. Through hole plastic parts: printed or flat face towards you, legs down, pin 1 on
// the left. SOT-23: from the top, marking up.
export const PACKAGES = {
  'TO-92': { kind: 'to92', view: 'Flat face towards you, legs down' },
  'TO-126': { kind: 'to126', view: 'Printed face towards you, legs down' },
  'TO-220': { kind: 'to220', view: 'Printed face towards you, legs down' },
  'SOT-23': { kind: 'sot23', view: 'Top view, marking up' },
};
export const PKG_IDS = Object.keys(PACKAGES);

// ---------- Datasheet sources (each opened on 14 Dec 2026) ----------
const ON = (f, part) => ({ by: 'onsemi', part, url: `https://www.onsemi.com/pdf/datasheet/${f}.pdf` });
const ON2 = (f, part) => ({ by: 'onsemi', part, url: `https://www.onsemi.com/download/data-sheet/pdf/${f}.pdf` });
export const SRC = {
  bc546: ON('bc546-d', 'BC546B, BC547A, B, C, BC548B, C'),
  bc556: ON('bc556b-d', 'BC556B, BC557A, B, C, BC558B'),
  n3903: ON('2n3903-d', '2N3903, 2N3904'),
  n3906: ON('2n3906-d', '2N3906'),
  pn2222a: ON('pn2222a-d', 'PN2222A'),
  p2n2222a: ON('p2n2222a-d', 'P2N2222A'),
  mmbt3904: ON('mmbt3904lt1-d', 'MMBT3904L'),
  tip120: ON('tip120-d', 'TIP120, TIP121, TIP122'),
  tip31: ON('tip31c-d', 'TIP31A, TIP31C'),
  bd139: ON2('bd139-d', 'BD135, BD137, BD139'),
  bd136: ON2('bd136-d', 'BD136, BD138, BD140'),
  n7000: ON2('2n7000-d', '2N7000'),
  bs170: ON2('bs170-d', 'BS170'),
  n7002e: ON('2n7002e-d', '2N7002E'),
  irfz44n: { by: 'Infineon', part: 'AUIRFZ44N', url: 'https://www.mouser.com/datasheet/2/196/Infineon_AUIRFZ44N_DS_v01_02_EN-3160058.pdf' },
  irlz44n: { by: 'Infineon', part: 'IRLZ44NPbF', url: 'https://www.infineon.com/assets/row/public/documents/24/49/infineon-irlz44npbf-datasheet-en.pdf' },
  irf540n: { by: 'International Rectifier (now Infineon)', part: 'IRF540N', url: 'https://coefs.charlotte.edu/rcox3/files/2012/04/irf540n3.pdf' },
};
// Package view and lead order conventions, and the meter method.
export const REFS = {
  to92: { by: 'Wikipedia', part: 'TO-92', url: 'https://en.wikipedia.org/wiki/TO-92' },
  aac: { by: 'All About Circuits', part: 'Meter check of a transistor (BJT)', url: 'https://www.allaboutcircuits.com/textbook/semiconductors/chpt-4/meter-check-transistor-bjt/' },
  aacFet: { by: 'All About Circuits', part: 'Insulated gate FET worksheet', url: 'https://www.allaboutcircuits.com/worksheets/insulated-gate-field-effect-transistors/7/' },
  to220: { by: 'Wikipedia', part: 'TO-220', url: 'https://en.wikipedia.org/wiki/TO-220' },
};

// ---------- The parts ----------
// pins: roles in datasheet pin order (pin 1 first).
// tab: the role the TO-220 tab is joined to, only where the datasheet says so (else null).
const R = (s) => s.split('');
export const PARTS = [
  { id: 'bc547', name: 'BC547', type: 'npn', pkg: 'TO-92', pins: R('CBE'), src: SRC.bc546, aka: 'bc546 bc547a bc547b bc547c bc548 bc548b bc548c c547 general purpose small signal',
    specs: [['VCEO', '45 V'], ['IC', '100 mA'], ['Family', 'BC546 65 V, BC548 30 V']],
    note: 'Collector, base, emitter: the reverse of the 2N3904. The same pin order covers the BC546 and BC548.' },
  { id: 'bc557', name: 'BC557', type: 'pnp', pkg: 'TO-92', pins: R('CBE'), src: SRC.bc556, aka: 'bc556 bc557a bc557b bc557c bc558 c557 pnp complement of bc547',
    specs: [['VCEO', '−45 V'], ['IC', '−100 mA'], ['Pairs with', 'BC547']],
    note: 'Same leg order as its NPN partner, the BC547, so the pair drops into mirror image footprints.' },
  { id: '2n3904', name: '2N3904', type: 'npn', pkg: 'TO-92', pins: R('EBC'), src: SRC.n3903, aka: '2n3903 3904 general purpose switch',
    specs: [['VCEO', '40 V'], ['IC', '200 mA'], ['Datasheet style', 'Style 1']],
    note: 'Emitter, base, collector. The onsemi sheet also lists a Style 2 (base, emitter, collector), so check the style on your sheet.' },
  { id: '2n3906', name: '2N3906', type: 'pnp', pkg: 'TO-92', pins: R('EBC'), src: SRC.n3906, aka: '3906 pnp complement of 2n3904',
    specs: [['VCEO', '−40 V'], ['IC', '−200 mA'], ['Pairs with', '2N3904']],
    note: 'Same EBC order as the 2N3904.' },
  { id: 'pn2222a', name: 'PN2222A', type: 'npn', pkg: 'TO-92', pins: R('EBC'), src: SRC.pn2222a, aka: 'pn2222 2222 plastic',
    specs: [['VCEO', '40 V'], ['IC', '1.0 A absolute max'], ['Order', 'EBC']],
    note: 'Plastic 2222, emitter first (EBC). Do not mix it up with the P2N2222A, which is CBE.' },
  { id: 'p2n2222a', name: 'P2N2222A', type: 'npn', pkg: 'TO-92', pins: R('CBE'), src: SRC.p2n2222a, aka: 'p2n2222 2222 plastic',
    specs: [['VCEO', '40 V'], ['IC', '600 mA'], ['Order', 'CBE']],
    note: 'Another plastic 2222, but collector first (CBE): emitter and collector sit the other way round from the PN2222A.' },
  { id: 'mmbt3904', name: 'MMBT3904', type: 'npn', pkg: 'SOT-23', pins: R('BEC'), src: SRC.mmbt3904, mark: '1AM', aka: 'smd 3904 1am smmbt3904 sot23',
    specs: [['VCEO', '40 V'], ['IC', '200 mA'], ['Marking', '1AM']],
    note: 'The SMD 2N3904. The body says 1AM, not the part number, and the pins are base, emitter, collector.' },
  { id: 'tip120', name: 'TIP120', type: 'darl', pkg: 'TO-220', pins: R('BCE'), tab: 'C', src: SRC.tip120, aka: 'tip121 darlington power motor relay driver',
    specs: [['VCEO', '60 V'], ['IC', '5.0 A'], ['hFE min', '1000']],
    note: 'Darlington with built in base resistors (about 8 k and 120). Pin 4, the tab, is the collector.' },
  { id: 'tip122', name: 'TIP122', type: 'darl', pkg: 'TO-220', pins: R('BCE'), tab: 'C', src: SRC.tip120, aka: 'tip121 darlington power motor relay driver',
    specs: [['VCEO', '100 V'], ['IC', '5.0 A'], ['hFE min', '1000']],
    note: 'Same pins and package as the TIP120, rated for 100 V.' },
  { id: 'tip31c', name: 'TIP31C', type: 'npn', pkg: 'TO-220', pins: R('BCE'), tab: null, src: SRC.tip31, aka: 'tip31 tip31a power',
    specs: [['VCEO', '100 V'], ['IC', '3 A'], ['PD', '40 W at TC 25 °C']],
    note: 'Base, collector, emitter, the usual TO-220 bipolar order.' },
  { id: 'bd139', name: 'BD139', type: 'npn', pkg: 'TO-126', pins: R('ECB'), src: SRC.bd139, aka: 'bd135 bd137 power audio driver',
    specs: [['VCEO', '80 V'], ['IC', '1.5 A'], ['PD', '12.5 W at TC 25 °C']],
    note: 'Emitter, collector, base. Base is on the far right, not in the middle.' },
  { id: 'bd140', name: 'BD140', type: 'pnp', pkg: 'TO-126', pins: R('ECB'), src: SRC.bd136, aka: 'bd136 bd138 pnp complement of bd139',
    specs: [['VCEO', '−80 V'], ['IC', '−1.5 A'], ['Pairs with', 'BD139']],
    note: 'Same ECB order as the BD139.' },
  { id: '2n7000', name: '2N7000', type: 'nmos', pkg: 'TO-92', pins: R('SGD'), src: SRC.n7000, aka: '7000 small mosfet logic level switch',
    specs: [['VDSS', '60 V'], ['ID', '200 mA'], ['VGS(th)', '0.8 to 3.0 V']],
    note: 'Source, gate, drain. The BS170 has the same package with drain and source swapped.' },
  { id: 'bs170', name: 'BS170', type: 'nmos', pkg: 'TO-92', pins: R('DGS'), src: SRC.bs170, aka: '170 small mosfet switch',
    specs: [['VDSS', '60 V'], ['ID', '0.5 A'], ['VGS(th)', '0.8 to 3.0 V']],
    note: 'Drain, gate, source: the mirror of the 2N7000.' },
  { id: '2n7002e', name: '2N7002E', type: 'nmos', pkg: 'SOT-23', pins: R('GSD'), src: SRC.n7002e, mark: '703', aka: '2n7002 7002 smd mosfet 703 sot23',
    specs: [['VDSS', '60 V'], ['ID', '310 mA'], ['Marking', '703']],
    note: 'The SMD cousin of the 2N7000, marked 703. Gate, source, drain.' },
  { id: 'irfz44n', name: 'IRFZ44N', type: 'nmos', pkg: 'TO-220', pins: R('GDS'), tab: null, src: SRC.irfz44n, aka: 'auirfz44n z44n power mosfet',
    specs: [['VDSS', '55 V'], ['ID', '49 A at 25 °C'], ['VGS(th)', '2.0 to 4.0 V']],
    note: 'Gate, drain, source. Pin order and ratings are from the AUIRFZ44N, the automotive grade version. Its threshold can be as high as 4.0 V, close to a 5 V logic level.' },
  { id: 'irlz44n', name: 'IRLZ44N', type: 'nmos', pkg: 'TO-220', pins: R('GDS'), tab: null, src: SRC.irlz44n, aka: 'l44n logic level power mosfet arduino',
    specs: [['VDSS', '55 V'], ['ID', '47 A at 25 °C'], ['VGS(th)', '1.0 to 2.0 V']],
    note: 'Logic level version: same pins as the IRFZ44N, threshold 1.0 to 2.0 V.' },
  { id: 'irf540n', name: 'IRF540N', type: 'nmos', pkg: 'TO-220', pins: R('GDS'), tab: 'D', src: SRC.irf540n, aka: 'irf540 540n power mosfet',
    specs: [['VDSS', '100 V'], ['ID', '33 A'], ['RDS(on)', '44 mΩ']],
    note: 'Gate, drain, source. Pin 4, the tab, is the drain, so an uninsulated heatsink sits at drain voltage.' },
];

export const partById = (id) => PARTS.find((p) => p.id === String(id || '').toLowerCase()) || null;
// Pin order as letters, pin 1 first: "CBE", "EBC", "GDS".
export const order = (p) => p.pins.join('');
export const labelOf = (p, i) => String(i + 1);
export const pinOf = (p, role) => { const i = p.pins.indexOf(role); return i < 0 ? '' : labelOf(p, i); };
export const rolesOf = (p) => (isFet(p) ? FET_ROLES : BJT_ROLES);

// ---------- Search ----------
const squash = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const HAY = new Map(PARTS.map((p) => [p.id, ` ${p.id} ${p.name.toLowerCase()} ${p.aka} ${p.type} ${typeOf(p.type).name.toLowerCase()} ${p.pkg.toLowerCase()} ${squash(p.pkg)} ${order(p).toLowerCase()} ${p.mark ? p.mark.toLowerCase() : ''} `]));
const TOKENS = new Map(PARTS.map((p) => [p.id, HAY.get(p.id).split(' ').filter((t) => /\d/.test(t) && t.length >= 3)]));
// A typed part number with maker letters or suffixes ("BC547B", "2N3904BU", "IRF540NPBF") reaches its part.
function partMatch(sq) {
  if (!/\d/.test(sq) || sq.length < 3) return [];
  const exact = PARTS.filter((p) => p.id === sq || squash(p.name) === sq);
  if (exact.length) return exact;
  const tok = PARTS.filter((p) => TOKENS.get(p.id).includes(sq));
  if (tok.length) return tok;
  let best = 0, hit = [];
  for (const p of PARTS) for (const t of [p.id, ...TOKENS.get(p.id)]) if (sq.startsWith(t) && t.length >= best) { if (t.length > best) hit = []; best = t.length; hit.push(p); }
  return [...new Set(hit)];
}
export function search(q = '', type = 'all', pkg = 'all') {
  const words = String(q || '').toLowerCase().replace(/[^a-z0-9 -]/g, ' ').split(/\s+/).filter(Boolean), sq = squash(q);
  const byPart = partMatch(sq);
  const out = PARTS.filter((p) => (type === 'all' || p.type === type) && (pkg === 'all' || p.pkg === pkg)
    && (!words.length || byPart.includes(p) || words.every((w) => HAY.get(p.id).includes(' ' + w) || HAY.get(p.id).includes(' ' + squash(w)))));
  const pick = byPart.find((p) => out.includes(p));
  return { ids: out.map((p) => p.id), part: pick ? pick.id : out.length === 1 ? out[0].id : '' };
}

// ---------- Diode test walkthrough ----------
// Each step puts the red (+) probe on one pin and the black (COM) probe on another, in diode test mode.
// expect: 'drop' (a junction reading), 'drop-hi' (a junction reading slightly above the other one), 'OL' (open),
// 'low' (near zero: a short or a channel switched on), 'two' (a higher reading through two junctions), 'res' (built in
// resistors give a reading), 'act' (no reading: an action). The emitter-base junction reads slightly higher than the
// collector-base junction (All About Circuits), which is how the emitter is told from the collector.
const step = (red, black, expect, why) => ({ red, black, expect, why });
export function walkthrough(p) {
  const s = [];
  if (p.type === 'npn') {
    s.push(step('B', 'E', 'drop-hi', 'Base to emitter junction, forward biased. Reads a little higher than base to collector.'));
    s.push(step('B', 'C', 'drop', 'Base to collector junction, forward biased.'));
    s.push(step('E', 'B', 'OL', 'Same junction, reversed. No current.'));
    s.push(step('C', 'B', 'OL', 'Same junction, reversed. No current.'));
    s.push(step('C', 'E', 'OL', 'Two junctions back to back. Open both ways.'));
    s.push(step('E', 'C', 'OL', 'Two junctions back to back. Open both ways.'));
  } else if (p.type === 'pnp') {
    s.push(step('E', 'B', 'drop-hi', 'Emitter to base junction, forward biased (black on the base for a PNP). Reads a little higher than collector to base.'));
    s.push(step('C', 'B', 'drop', 'Collector to base junction, forward biased.'));
    s.push(step('B', 'E', 'OL', 'Same junction, reversed. No current.'));
    s.push(step('B', 'C', 'OL', 'Same junction, reversed. No current.'));
    s.push(step('C', 'E', 'OL', 'Two junctions back to back. Open both ways.'));
    s.push(step('E', 'C', 'OL', 'Two junctions back to back. Open both ways.'));
  } else if (p.type === 'darl') {
    s.push(step('B', 'C', 'drop', 'Base to collector of the first transistor: one junction.'));
    s.push(step('B', 'E', 'two', 'Two base to emitter junctions in series, so it reads higher than base to collector, or OL on a meter with a low test voltage.'));
    s.push(step('C', 'B', 'OL', 'Base to collector junction, reversed.'));
    s.push(step('E', 'B', 'res', 'The built in base resistors (about 8 k and 120) conduct this way, so a reading here is normal.'));
    s.push(step('C', 'E', 'OL', 'Collector to emitter, open.'));
    s.push(step('E', 'C', 'OL', 'Open, unless the part has a built in clamp diode. Check the circuit drawing in your datasheet before you call it faulty.'));
  } else {
    s.push(step('S', 'D', 'drop', 'The body diode: its anode is the source, its cathode the drain.'));
    s.push(step('D', 'S', 'OL', 'Body diode reversed, and the channel is off.'));
    s.push(step('G', 'D', 'OL', 'The gate is insulated. Open both ways.'));
    s.push(step('G', 'S', 'OL', 'Still open, but the meter voltage now charges the gate and switches the channel on.'));
    s.push(step('D', 'S', 'low', 'The channel is on, so drain to source now reads low. That proves the MOSFET switches.'));
    s.push(step('G', 'S', 'act', 'Touch the gate to the source with a probe tip to empty the gate charge.'));
    s.push(step('D', 'S', 'OL', 'Open again: the channel is off.'));
  }
  // Tabs: where the datasheet names the pin the tab is joined to, a continuity check finds it.
  if (p.pkg === 'TO-220' && p.tab) s.push(step('tab', p.tab, 'low', `The tab is pin 4, joined to the ${ROLES[p.tab].name.toLowerCase()}, so it reads near zero both ways.`));
  return s;
}
export const EXPECT = {
  drop: 'Diode drop', 'drop-hi': 'Diode drop, a little higher', OL: 'OL (open)', low: 'Near 0', two: 'Higher, or OL', res: 'A reading', act: 'Short G to S',
};
// Pin label of a probe position: a role ("B") gives its pin number, "tab" stays as it is.
export const probePin = (p, where) => (where === 'tab' ? where : pinOf(p, where));

// ---------- Identify an unknown part from meter readings ----------
// r: { '12': volts or null, '13': ..., '21': ..., '23': ..., '31': ..., '32': ... } where '21' means red on pin 2 and
// black on pin 1, and null or a missing key means OL. Returns the type, which pin is which, the order and the parts
// in this chart that match.
export const PAIRS = ['12', '13', '21', '23', '31', '32'];
export function identify(r = {}) {
  const v = (k) => { const x = r[k]; return x === null || x === undefined || x === '' || !Number.isFinite(+x) || +x <= 0 ? null : +x; };
  const on = PAIRS.filter((k) => v(k) !== null);
  const fail = (msg) => ({ ok: false, msg, conducting: on.length });
  if (on.some((k) => v(k) > 3)) return fail('A reading above 3 V is not a junction. Type the diode test reading in volts, or leave the box empty for OL.');
  if (on.length === 0) return fail('No pair conducts. The part is open, the probes are not touching, or it is not a transistor.');
  if (on.length === 1) {
    // One diode only: an N-channel MOSFET body diode (red on source, black on drain), gate open to both.
    const [red, black] = on[0].split('').map(Number), gate = 6 - red - black;
    const pins = []; pins[red - 1] = 'S'; pins[black - 1] = 'D'; pins[gate - 1] = 'G';
    const o = pins.join('');
    return { ok: true, type: 'nmos', pins, order: o, matches: PARTS.filter((p) => p.type === 'nmos' && order(p) === o).map((p) => p.id),
      msg: `One diode only: an N-channel MOSFET body diode. Pin ${red} is the source, pin ${black} the drain, pin ${gate} the gate.` };
  }
  if (on.length > 2) return fail('More than two pairs conduct. Look for a short, a MOSFET whose gate is still charged (short gate to source and test again), or a Darlington with built in resistors.');
  const [a, b] = on.map((k) => k.split('').map(Number));
  if (a[0] === b[0] && a[1] !== b[1]) {
    // NPN: red on the base for both readings. The higher reading is base to emitter.
    const base = a[0], [e, c] = v(on[0]) >= v(on[1]) ? [a[1], b[1]] : [b[1], a[1]];
    const pins = []; pins[base - 1] = 'B'; pins[e - 1] = 'E'; pins[c - 1] = 'C';
    return done('npn', pins, v(on[0]) === v(on[1]));
  }
  if (a[1] === b[1] && a[0] !== b[0]) {
    // PNP: black on the base for both readings.
    const base = a[1], [e, c] = v(on[0]) >= v(on[1]) ? [a[0], b[0]] : [b[0], a[0]];
    const pins = []; pins[base - 1] = 'B'; pins[e - 1] = 'E'; pins[c - 1] = 'C';
    return done('pnp', pins, v(on[0]) === v(on[1]));
  }
  return fail('The two readings do not share a pin, so this is not one transistor. Check the probe positions.');
  function done(type, pins, tie) {
    const o = pins.join('');
    const b = pins.indexOf('B') + 1, e = pins.indexOf('E') + 1, c = pins.indexOf('C') + 1;
    return { ok: true, type, pins, order: o, tie, matches: PARTS.filter((p) => p.type === type && order(p) === o).map((p) => p.id),
      msg: `${type.toUpperCase()}: pin ${b} is the base, pin ${e} the emitter, pin ${c} the collector.${tie ? ' The two readings are equal, so emitter and collector are a guess: check the datasheet.' : ''}` };
  }
}
// The six readings a healthy part gives, keyed like identify() takes them, using the drop values given (volts).
export function readingsFor(p, hi = 0.655, lo = 0.621) {
  const r = Object.fromEntries(PAIRS.map((k) => [k, null]));
  if (p.pins.length !== 3) return r;
  const at = (role) => p.pins.indexOf(role) + 1;
  if (p.type === 'npn') { r[`${at('B')}${at('E')}`] = hi; r[`${at('B')}${at('C')}`] = lo; }
  else if (p.type === 'pnp') { r[`${at('E')}${at('B')}`] = hi; r[`${at('C')}${at('B')}`] = lo; }
  else if (p.type === 'nmos') r[`${at('S')}${at('D')}`] = hi;
  return r;
}

// ---------- Swap check ----------
// Put part b into a board laid out for part a: what lands on each hole?
export function swap(aId, bId) {
  const a = partById(aId), b = partById(bId);
  if (!a || !b) return null;
  const holes = a.pins.map((role, i) => ({ hole: labelOf(a, i), wants: role, gets: b.pins[i] ?? '' }));
  const famA = isFet(a), famB = isFet(b);
  const samePkg = PACKAGES[a.pkg].kind === PACKAGES[b.pkg].kind;
  const sameType = a.type === b.type;
  const wrong = holes.filter((h) => h.wants !== h.gets);
  let verdict;
  if (!samePkg) verdict = `Different packages (${a.pkg} and ${b.pkg}): the legs do not line up, so it needs new holes or wires.`;
  else if (famA !== famB) verdict = `One is a bipolar transistor and the other a MOSFET, so they do not swap even where the legs line up.`;
  else if (!sameType) verdict = `${typeOf(a.type).name} and ${typeOf(b.type).name} need opposite supply polarity, so they do not swap.`;
  else if (!wrong.length) verdict = 'Same pin order: it drops straight in.';
  else {
    const list = wrong.map((h) => `the ${ROLES[h.wants].name.toLowerCase()} hole gets the ${ROLES[h.gets].name.toLowerCase()}`).join(', ');
    const turn = PACKAGES[a.pkg].kind !== 'sot23' && [...b.pins].reverse().join('') === a.pins.join('');
    verdict = `${list[0].toUpperCase()}${list.slice(1)}. ${turn ? 'Turn it round so its face points the other way and every leg lines up again.' : 'Rewire the holes before you power up.'}`;
  }
  const turn = samePkg && famA === famB && sameType && wrong.length > 0 && PACKAGES[a.pkg].kind !== 'sot23' && [...b.pins].reverse().join('') === a.pins.join('');
  return { a: a.id, b: b.id, holes, ok: samePkg && famA === famB && sameType && !wrong.length, swapped: wrong.length, turn, verdict };
}

// ---------- Hash ----------
const TYPE_IDS = ['all', ...TYPES.map((t) => t.id)];
export function parseHash(h = '') {
  const u = new URLSearchParams(String(h).replace(/^#/, ''));
  const type = u.get('t') || 'all', pkg = (u.get('k') || 'all').toUpperCase().replace(/^TO(\d)/, 'TO-$1').replace(/^SOT(\d)/, 'SOT-$1');
  const p = partById(u.get('p')), cmp = partById(u.get('cmp'));
  const st = parseInt(u.get('s') || '0', 10);
  const m = {};
  for (const kv of (u.get('m') || '').split(',')) { const [k, x] = kv.split(':'); if (PAIRS.includes(k) && Number.isFinite(+x) && +x > 0 && +x <= 3) m[k] = +x; }
  return {
    q: (u.get('q') || '').slice(0, 40), type: TYPE_IDS.includes(type) ? type : 'all', pkg: PKG_IDS.includes(pkg) ? pkg : 'all',
    p: p ? p.id : '', cmp: cmp && p && cmp.id !== p.id ? cmp.id : '', s: p && st > 0 && st < walkthrough(p).length ? st : 0, m,
  };
}
export function makeHash({ q = '', type = 'all', pkg = 'all', p = '', cmp = '', s = 0, m = {} } = {}) {
  const u = new URLSearchParams();
  if (q) u.set('q', q);
  if (type !== 'all') u.set('t', type);
  if (pkg !== 'all') u.set('k', pkg);
  if (p) u.set('p', p);
  if (p && cmp) u.set('cmp', cmp);
  if (p && s) u.set('s', String(s));
  const mm = PAIRS.filter((k) => m[k]).map((k) => `${k}:${m[k]}`).join(',');
  if (mm) u.set('m', mm);
  return u.toString();
}

// ---------- Drawings ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const FONT = 'Arial, Helvetica, sans-serif';
const T = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${o.size || 14}" font-weight="${o.w || 400}" text-anchor="${o.a || 'middle'}" fill="${o.fill || '#0f172a'}">${esc(s)}</text>`;
export const W = 340, H = 300;
// A pin label under a leg: number, then a coloured disc with the role letter, then the role name.
function legLabel(p, i, x, y, hl) {
  const role = p.pins[i], c = ROLES[role].color, on = hl && hl === role;
  let s = T(x, y, labelOf(p, i), { w: 700, size: 13, fill: '#475569' });
  s += `<circle cx="${x}" cy="${y + 20}" r="${on ? 15 : 13}" fill="${c}" stroke="${on ? '#0f172a' : '#fff'}" stroke-width="${on ? 3 : 1.5}"/>`;
  s += T(x, y + 25, role, { w: 700, size: 15, fill: '#fff' });
  s += T(x, y + 52, ROLES[role].name, { size: 12, fill: on ? '#0f172a' : '#334155', w: on ? 700 : 400 });
  return s;
}
const leg = (x, y1, y2, role, hl) => `<rect x="${x - 4}" y="${y1}" width="8" height="${y2 - y1}" fill="${hl && hl !== role ? '#cbd5e1' : ROLES[role].color}" stroke="#0f172a" stroke-width="1"/>`;
// Probe markers: red (+) and black (COM) tips at given points.
function probe(x, y, red) {
  const f = red ? '#dc2626' : '#0f172a';
  return `<g><circle cx="${x}" cy="${y}" r="11" fill="${f}" stroke="#fff" stroke-width="2"/>${T(x, y + 4, red ? '+' : 'COM', { size: red ? 14 : 8, w: 700, fill: '#fff' })}</g>`;
}
const LX = [110, 170, 230];
function to92(p, o) {
  let s = `<path d="M115 150V62Q115 32 170 32Q225 32 225 62V150Z" fill="#334155" stroke="#0f172a" stroke-width="2"/>`;
  s += T(170, 82, p.name, { w: 700, size: 15, fill: '#f8fafc' }) + T(170, 102, 'flat face', { size: 11, fill: '#cbd5e1' });
  const pts = [];
  p.pins.forEach((r, i) => { s += leg(LX[i], 150, 200, r, o.hl); pts.push([LX[i], 196]); s += legLabel(p, i, LX[i], 222, o.hl); });
  return { s, pts };
}
function to220(p, o) {
  let s = `<path d="M100 16H240V76H100Z" fill="#cbd5e1" stroke="#0f172a" stroke-width="2"/><circle cx="170" cy="44" r="12" fill="#fff" stroke="#0f172a" stroke-width="2"/>`;
  s += T(170, 12, p.tab ? `Tab = pin 4 = ${ROLES[p.tab].name.toLowerCase()}` : 'Tab not named in this datasheet', { size: 11, fill: '#475569' });
  s += `<rect x="94" y="76" width="152" height="70" rx="3" fill="#334155" stroke="#0f172a" stroke-width="2"/>`;
  s += T(170, 116, p.name, { w: 700, size: 15, fill: '#f8fafc' });
  const pts = [], X = LX;
  p.pins.forEach((r, i) => { s += leg(X[i], 146, 200, r, o.hl); pts.push([X[i], 196]); s += legLabel(p, i, X[i], 222, o.hl); });
  pts.push([128, 30]);
  return { s, pts };
}
function to126(p, o) {
  let s = `<rect x="96" y="30" width="148" height="116" rx="4" fill="#334155" stroke="#0f172a" stroke-width="2"/><circle cx="170" cy="58" r="11" fill="#fff" stroke="#0f172a" stroke-width="2"/>`;
  s += T(170, 104, p.name, { w: 700, size: 15, fill: '#f8fafc' }) + T(170, 124, 'printed face', { size: 11, fill: '#cbd5e1' });
  const pts = [], X = LX;
  p.pins.forEach((r, i) => { s += leg(X[i], 146, 200, r, o.hl); pts.push([X[i], 196]); s += legLabel(p, i, X[i], 222, o.hl); });
  return { s, pts };
}
function sot23(p, o) {
  // Pins 1 and 2 on the bottom edge, pin 3 alone on the top edge; labels beside each pad.
  let s = `<rect x="110" y="88" width="120" height="70" rx="5" fill="#334155" stroke="#0f172a" stroke-width="2"/>`;
  s += T(170, 120, p.mark || p.name, { w: 700, size: 16, fill: '#f8fafc' }) + T(170, 140, 'marking', { size: 11, fill: '#cbd5e1' });
  const pad = (x, y, r) => `<rect x="${x - 9}" y="${y}" width="18" height="26" fill="${o.hl && o.hl !== r ? '#cbd5e1' : ROLES[r].color}" stroke="#0f172a" stroke-width="1"/>`;
  s += pad(140, 158, p.pins[0]) + pad(200, 158, p.pins[1]) + pad(170, 62, p.pins[2]);
  s += legLabel(p, 0, 140, 206, o.hl) + legLabel(p, 1, 200, 206, o.hl);
  // Pin 3 label to the right of its pad.
  const r3 = p.pins[2], on = o.hl === r3;
  s += T(202, 40, '3', { w: 700, size: 13, fill: '#475569', a: 'start' });
  s += `<circle cx="226" cy="35" r="${on ? 15 : 13}" fill="${ROLES[r3].color}" stroke="${on ? '#0f172a' : '#fff'}" stroke-width="${on ? 3 : 1.5}"/>` + T(226, 40, r3, { w: 700, size: 15, fill: '#fff' });
  s += T(248, 40, ROLES[r3].name, { size: 12, a: 'start', fill: on ? '#0f172a' : '#334155', w: on ? 700 : 400 });
  return { s, pts: [[140, 180], [200, 180], [170, 66]] };
}
const DRAW = { to92, to220, to126, sot23 };
// The package drawing as an SVG string. o.hl: a role to highlight. o.red, o.black: where the probes sit (a role or
// 'tab').
export function svg(p, o = {}) {
  const kind = PACKAGES[p.pkg].kind, { s, pts } = DRAW[kind](p, o);
  let probes = '';
  const at = (w) => (w === 'tab' ? pts[3] : pts[p.pins.indexOf(w)]);
  if (o.red && at(o.red)) { const [x, y] = at(o.red); probes += probe(x - 13, y, true); }
  if (o.black && at(o.black)) { const [x, y] = at(o.black); probes += probe(x + 13, y, false); }
  const label = `${p.name} ${typeOf(p.type).name} pinout, ${p.pkg}, ${PACKAGES[p.pkg].view.toLowerCase()}: ${p.pins.map((r, i) => `${labelOf(p, i)} ${ROLES[r].name.toLowerCase()}`).join(', ')}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title><rect width="${W}" height="${H}" fill="#fff"/>${s}${probes}</svg>`;
}
