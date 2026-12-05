// Electronic symbols chart: every schematic symbol on /tools/electronic-symbols/ is drawn here as SVG in code,
// in the IEC 60617 style and, where the American style differs, in the ANSI/IEEE 315 style.
// Plain JS, no DOM, shared with the page, the printable chart and scripts/test-sims.mjs.

// ---------- Drawing helpers ----------
const r2 = (n) => Math.round(n * 100) / 100;
const FONT = 'Arial, Helvetica, sans-serif';
const P = (d, extra = '') => `<path d="${d}"${extra ? ' ' + extra : ''}/>`;
const fill = (d) => `<path d="${d}" fill="currentColor" stroke="none"/>`;
const C = (cx, cy, r, extra = '') => `<circle cx="${cx}" cy="${cy}" r="${r}"${extra ? ' ' + extra : ''}/>`;
const dot = (cx, cy, r = 3.5) => C(cx, cy, r, 'fill="currentColor" stroke="none"');
const R = (x, y, w, h, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}"${extra ? ' ' + extra : ''}/>`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const T = (x, y, s, size = 12, anchor = 'middle', weight = '') =>
  `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}"${weight ? ` font-weight="${weight}"` : ''} text-anchor="${anchor}" fill="currentColor" stroke="none">${esc(s)}</text>`;
const DASH = 'stroke-dasharray="5 4"';
const THICK = 'stroke-width="4"';

// Filled arrow head with its tip at (x, y), pointing along angle a (radians, screen coordinates).
function head(x, y, a, L = 8, w = 3.6) {
  const ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
  const bx = x - L * ux, by = y - L * uy;
  return fill(`M${r2(x)} ${r2(y)}L${r2(bx + w * nx)} ${r2(by + w * ny)}L${r2(bx - w * nx)} ${r2(by - w * ny)}Z`);
}
// Line from (x1, y1) to (x2, y2) with a filled head at the second point.
function arrow(x1, y1, x2, y2, L = 8, w = 3.6) {
  const a = Math.atan2(y2 - y1, x2 - x1), ex = x2 - Math.cos(a) * L * 0.7, ey = y2 - Math.sin(a) * L * 0.7;
  return P(`M${r2(x1)} ${r2(y1)}L${r2(ex)} ${r2(ey)}`) + head(x2, y2, a, L, w);
}
// Line ending in a short bar across it (the "preset" or trimmer mark).
function tee(x1, y1, x2, y2, half = 5) {
  const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a) * half, ny = Math.cos(a) * half;
  return P(`M${x1} ${y1}L${x2} ${y2}M${r2(x2 + nx)} ${r2(y2 + ny)}L${r2(x2 - nx)} ${r2(y2 - ny)}`);
}
// Half circle windings: horizontal humps above the line, or vertical humps bulging right (or left).
const humps = (x0, y, n = 4, r = 6) => `M${x0} ${y}` + `a${r} ${r} 0 0 1 ${2 * r} 0`.repeat(n);
const vhumps = (x, y0, n = 4, r = 6, right = true) => `M${x} ${y0}` + `a${r} ${r} 0 0 ${right ? 1 : 0} 0 ${2 * r}`.repeat(n);
// ANSI zigzag resistor body from x0 to x1 on line y.
function zig(x0, x1, y, amp = 9, n = 6) {
  const s = (x1 - x0) / n;
  let d = `M${x0} ${y}l${r2(s / 2)} ${-amp}`;
  for (let i = 1; i < n; i++) d += `l${r2(s)} ${i % 2 ? 2 * amp : -2 * amp}`;
  return d + `l${r2(s / 2)} ${n % 2 ? amp : -amp}`;
}
const leads = (a = 35, b = 85, y = 30, w = 120) => P(`M5 ${y}H${a}M${b} ${y}H${w - 5}`);
// Two terminal parts on a 120 by 60 grid with leads on y = 30.
const IEC_R = R(35, 22, 50, 16) + leads();
const resIEC = (extra) => IEC_R + extra;
const resANSI = (extra) => P('M5 30H35') + P(zig(35, 85, 30)) + P('M85 30H115') + extra;
const plates = (x1 = 56, x2 = 64) => P(`M5 30H${x1}M${x1} 14V46M${x2} 14V46M${x2} 30H115`);

// Diodes on a 120 by 60 grid: anode on the left, cathode bar at x = 70.
const TRI = P('M50 18L50 42L70 30Z');
const DLEADS = P('M5 30H50M70 30H115');
const diodeBody = (bar = P('M70 18V42')) => DLEADS + TRI + bar;

// BJT on an 80 by 80 grid: base on the left, collector up, emitter down.
const BJT = (arrowOut, base = true, circle = true) => {
  let s = (circle ? C(44, 40, 24) : '') + P('M34 26V54M34 33L52 21V4M34 47L52 59V76');
  if (base) s += P('M4 40H34');
  // Emitter runs from (34, 47) to (52, 59).
  s += arrowOut ? head(48.5, 56.67, Math.atan2(12, 18)) : head(37.5, 49.33, Math.atan2(-12, -18));
  return s;
};
const pinsBJT = (base = true) => (base ? T(12, 35, 'B', 10) : '') + T(62, 12, 'C', 10) + T(62, 76, 'E', 10);
// MOSFET on an 80 by 80 grid: gate on the left, drain up, source down, body tied to source.
const MOS = (nch, enh) => {
  const ch = enh ? P('M34 24V32M34 36V44M34 48V56') : P('M34 24V56');
  const arr = nch ? head(35, 40, Math.PI) : head(50, 40, 0);
  return C(42, 40, 24) + P('M4 40H25M25 27V53') + ch + P('M34 28H52V4M34 52H52V76M34 40H52V52') + arr;
};
const pinsFET = T(12, 35, 'G', 10) + T(62, 12, 'D', 10) + T(62, 76, 'S', 10);
const JFET = (nch) => C(42, 40, 24) + P('M36 22V58M36 28H52V4M36 52H52V76') + (nch ? P('M4 40H28') + head(36, 40, 0) : P('M4 40H36') + head(24, 40, Math.PI)) + pinsFET;

// Switch helpers (IEC: plain lines; ANSI: open terminal circles).
const spstANSI = (y = 30) => P(`M5 ${y}H37M83 ${y}H115`) + C(40, y, 3) + C(80, y, 3) + P(`M42 ${y - 2}L80 ${y - 14}`);
const spdtIEC = (y = 30) => P(`M5 ${y}H40L80 ${y - 15}M80 ${y - 15}H115M80 ${y + 15}H115`);
const spdtANSI = (y = 30) => P(`M5 ${y}H37`) + C(40, y, 3) + C(80, y - 15, 3) + C(80, y + 15, 3) + P(`M83 ${y - 15}H115M83 ${y + 15}H115M42 ${y - 2}L78 ${y - 14}`);

// Logic gates on a 120 by 70 grid: inputs at y = 25 and 45, output at y = 35.
const IN2 = (x = 40) => P(`M4 25H${x}M4 45H${x}`);
const IN1 = P('M4 35H40');
const bub = (x) => C(x + 4, 35, 4);
const AND = P('M40 12H62A23 23 0 0 1 62 58H40Z');
const OR_BODY = 'M36 12Q52 35 36 58Q70 58 90 35Q70 12 36 12Z';
const OR = P(OR_BODY);
const ORX = 42.49; // x of the OR back curve at y = 25 and y = 45
const NOTB = P('M40 14L40 56L76 35Z');
const box = (txt, neg, ins = 2) => R(40, 10, 40, 50) + (ins === 2 ? IN2() : IN1) + T(60, 30, txt, 14, 'middle', '600') + (neg ? bub(80) + P('M88 35H116') : P('M80 35H116'));
const hyst = (x, y, s = 1) => P(`M${x} ${y + 5 * s}H${x + 12 * s}V${y - 5 * s}M${x + 6 * s} ${y + 5 * s}V${y - 5 * s}H${x + 18 * s}`, 'stroke-width="1.6"');
const qbar = (x, y) => T(x, y, 'Q', 11, 'end') + P(`M${x - 8} ${y - 10}H${x}`, 'stroke-width="1.2"');

// Meters: circle with a letter.
const meter = (s, size = 16) => C(60, 30, 18) + P('M5 30H42M78 30H115') + T(60, 30 + size * 0.36, s, size, 'middle', '600');

// ---------- Units and symbols ----------
export const UNITS = [
  { id: 'wires', name: 'Wires and connections', blurb: 'How conductors join, cross and end.' },
  { id: 'sources', name: 'Sources', blurb: 'Cells, batteries, voltage and current sources and supply rails.' },
  { id: 'ground', name: 'Ground and protection', blurb: 'Earth, chassis and signal grounds, and the fuse.' },
  { id: 'passive', name: 'Passive components', blurb: 'Resistors, capacitors, inductors, transformers and the crystal.' },
  { id: 'diodes', name: 'Diodes', blurb: 'Rectifier, Zener, LED, photodiode and other diode types.' },
  { id: 'transistors', name: 'Transistors and thyristors', blurb: 'BJTs, JFETs, MOSFETs, the IGBT, SCR, DIAC and TRIAC.' },
  { id: 'switches', name: 'Switches and relays', blurb: 'Switch contacts, push buttons, relays and the circuit breaker.' },
  { id: 'logic', name: 'Logic gates and flip flops', blurb: 'Distinctive ANSI shapes beside IEC rectangular symbols.' },
  { id: 'measure', name: 'Meters and sensors', blurb: 'Instruments drawn as a circle with a letter, and the thermocouple.' },
  { id: 'misc', name: 'Output and other parts', blurb: 'Lamps, speakers, motors, antennas, op amps and ICs.' },
];

// Each symbol: id, name, unit, w and h (viewBox size), iec (SVG body in IEC 60617 style), ansi (body, or 'same'
// when both standards draw it alike), alias (extra search words), desc (what it is and how to read it).
export const SYMBOLS = [
  // Wires and connections
  { id: 'wire', name: 'Wire', unit: 'wires', w: 120, h: 60, iec: P('M5 30H115'), ansi: 'same', alias: 'conductor line track connection',
    desc: 'A conductor joining two points. Every point along one wire is at the same voltage.' },
  { id: 'junction', name: 'Connected wires (junction)', unit: 'wires', w: 120, h: 60, iec: P('M5 30H115M60 5V55') + dot(60, 30, 4.5), ansi: 'same', alias: 'node dot joined connection',
    desc: 'The filled dot means the crossing wires are joined. Many drawings avoid four way joins and use two T joins instead.' },
  { id: 'crossing', name: 'Wires crossing (not connected)', unit: 'wires', w: 120, h: 60, iec: P('M5 30H115M60 5V55'), ansi: P('M5 30H52a8 8 0 0 1 16 0H115M60 5V55'), alias: 'crossover hop jumper no connection',
    desc: 'Two wires that cross without a dot are not joined. Older American drawings show a small hop so nobody can misread it.' },
  { id: 'terminal', name: 'Terminal', unit: 'wires', w: 120, h: 60, iec: P('M5 30H51') + C(56, 30, 5), ansi: 'same', alias: 'connection point test point pin',
    desc: 'A point where an outside wire or probe connects, such as a screw terminal or test point.' },
  { id: 'bus', name: 'Three conductors (bus)', unit: 'wires', w: 120, h: 60, iec: P('M5 30H115M52 42L68 18') + T(76, 18, '3', 13), ansi: 'same', alias: 'bus multiple conductors cable wires',
    desc: 'One line that stands for several wires. The number beside the slash gives how many.' },
  { id: 'screened', name: 'Screened (shielded) wire', unit: 'wires', w: 120, h: 60, iec: P('M5 30H115') + `<ellipse cx="60" cy="30" rx="28" ry="11" ${DASH}/>`, ansi: 'same', alias: 'shielded screened cable coax',
    desc: 'A wire inside a conductive screen that keeps out noise. The screen is usually grounded at one end.' },

  // Sources
  { id: 'cell', name: 'Cell', unit: 'sources', w: 120, h: 60, iec: P('M5 30H56M56 14V46M64 30H115') + P('M64 22V38', THICK) + T(48, 16, '+', 14), ansi: 'same', alias: 'battery single cell dc',
    desc: 'One electrochemical cell. The long thin plate is the positive terminal and the short thick plate is negative.' },
  { id: 'battery', name: 'Battery', unit: 'sources', w: 120, h: 60, iec: P('M5 30H44M44 14V46M50 30H62M62 14V46M68 30H115') + P('M50 22V38M68 22V38', THICK) + T(36, 16, '+', 14), ansi: 'same', alias: 'cells dc supply',
    desc: 'Two or more cells in series. The long plate at the end is positive. Some drawings add a dashed line to show more cells.' },
  { id: 'vsource', name: 'DC voltage source', unit: 'sources', w: 120, h: 60, iec: C(60, 30, 18) + P('M5 30H115'), ansi: C(60, 30, 18) + P('M5 30H42M78 30H115') + T(51, 35, '+', 15) + T(69, 35, '−', 15), alias: 'ideal voltage source dc supply',
    desc: 'An ideal source that keeps a fixed voltage across its terminals. IEC draws a line through the circle along the wire; ANSI marks + and − inside.' },
  { id: 'isource', name: 'Current source', unit: 'sources', w: 120, h: 60, iec: C(60, 30, 18) + P('M5 30H42M78 30H115M60 12V48'), ansi: C(60, 30, 18) + P('M5 30H42M78 30H115') + arrow(49, 30, 73, 30), alias: 'ideal current source constant current',
    desc: 'An ideal source that pushes a fixed current whatever the load. IEC puts a line across the circle; ANSI uses an arrow in the current direction.' },
  { id: 'acsource', name: 'AC voltage source', unit: 'sources', w: 120, h: 60, iec: C(60, 30, 18) + P('M5 30H42M78 30H115') + P('M49 30C52 21 57 21 60 30S68 39 71 30'), ansi: 'same', alias: 'alternating sine generator mains',
    desc: 'A source whose voltage follows a sine wave, such as the mains or a signal generator.' },
  { id: 'pulse', name: 'Pulse (square wave) source', unit: 'sources', w: 120, h: 60, iec: C(60, 30, 18) + P('M5 30H42M78 30H115') + P('M49 36H54V24H62V36H67V24H71'), ansi: 'same', alias: 'square wave clock generator',
    desc: 'A source that switches between two levels, such as a clock or function generator on square wave.' },
  { id: 'depv', name: 'Dependent voltage source', unit: 'sources', w: 120, h: 60, iec: P('M60 10L80 30L60 50L40 30Z') + P('M5 30H40M80 30H115') + T(52, 35, '+', 13) + T(68, 35, '−', 13), ansi: 'same', alias: 'controlled source vcvs ccvs diamond',
    desc: 'A diamond means the source is controlled by another voltage or current in the circuit. Used in transistor and op amp models.' },
  { id: 'depi', name: 'Dependent current source', unit: 'sources', w: 120, h: 60, iec: P('M60 10L80 30L60 50L40 30Z') + P('M5 30H40M80 30H115') + arrow(48, 30, 73, 30), ansi: 'same', alias: 'controlled source vccs cccs diamond',
    desc: 'A current source whose value depends on another quantity, like the current source in a BJT small signal model.' },
  { id: 'solar', name: 'Solar cell', unit: 'sources', w: 120, h: 60, iec: P('M5 40H56M56 26V54M64 40H115') + P('M64 32V48', THICK) + arrow(28, 4, 46, 22) + arrow(42, 4, 60, 22) + T(48, 54, '+', 13, 'end'), ansi: 'same', alias: 'photovoltaic pv cell light',
    desc: 'A cell that makes a voltage from light. The two arrows show light coming in.' },
  { id: 'rail', name: 'Supply rail (VCC)', unit: 'sources', w: 80, h: 60, iec: P('M40 56V22M26 22H54') + T(40, 15, '+VCC', 12), ansi: 'same', alias: 'vcc vdd positive supply power rail',
    desc: 'A connection to the positive supply. Every point with the same label is joined, so the wire need not be drawn.' },

  // Ground and protection
  { id: 'earth', name: 'Earth ground', unit: 'ground', w: 80, h: 60, iec: P('M40 4V30M22 30H58M28 38H52M34 46H46'), ansi: 'same', alias: 'ground gnd earth',
    desc: 'A connection to the earth itself, through the mains earth pin or a ground rod.' },
  { id: 'chassis', name: 'Chassis ground', unit: 'ground', w: 80, h: 60, iec: P('M40 4V30M22 30H58M24 30L16 42M40 30L32 42M56 30L48 42'), ansi: 'same', alias: 'frame chassis ground metal case',
    desc: 'A connection to the metal case or frame of the equipment, which may or may not be tied to earth.' },
  { id: 'sgnd', name: 'Signal ground', unit: 'ground', w: 80, h: 60, iec: P('M40 4V30M22 30H58L40 48Z'), ansi: 'same', alias: 'common reference ground 0v',
    desc: 'The 0 V reference for signals, common on US schematics. IEC drawings often use the earth symbol for this.' },
  { id: 'pe', name: 'Protective earth', unit: 'ground', w: 80, h: 60, iec: C(40, 34, 19) + P('M40 4V28M28 28H52M32 35H48M36 42H44'), ansi: 'same', alias: 'pe safety earth ground',
    desc: 'The safety earth that metal parts connect to so a fault blows the fuse instead of making the case live.' },
  { id: 'fuse', name: 'Fuse', unit: 'ground', w: 120, h: 60, iec: R(38, 23, 44, 14) + P('M5 30H115'), ansi: P('M5 30H40C48 12 56 12 60 30C64 48 72 48 80 30H115'), alias: 'protection overcurrent',
    desc: 'A thin link that melts and opens the circuit when the current is too high. IEC draws a box with a line through it; ANSI uses an S curve.' },

  // Passive components
  { id: 'resistor', name: 'Resistor', unit: 'passive', w: 120, h: 60, iec: IEC_R, ansi: resANSI(''), alias: 'fixed resistor ohm',
    desc: 'Limits current. IEC draws a rectangle; ANSI and most US drawings use a zigzag. Both mean the same part.' },
  { id: 'varres', name: 'Variable resistor (rheostat)', unit: 'passive', w: 120, h: 60, iec: resIEC(arrow(40, 50, 82, 10)), ansi: resANSI(arrow(40, 50, 82, 10)), alias: 'rheostat adjustable resistor',
    desc: 'A resistor you can adjust. The arrow drawn across the body means variable.' },
  { id: 'pot', name: 'Potentiometer', unit: 'passive', w: 120, h: 60, iec: resIEC(arrow(60, 4, 60, 21)), ansi: resANSI(arrow(60, 4, 60, 20)), alias: 'pot wiper three terminal volume variable resistor',
    desc: 'A resistor with a third terminal, the wiper, that slides along the track. Used as a volume or level control.' },
  { id: 'preset', name: 'Preset (trimmer) resistor', unit: 'passive', w: 120, h: 60, iec: resIEC(tee(42, 48, 78, 12)), ansi: resANSI(tee(42, 48, 78, 12)), alias: 'trimpot trimmer preset',
    desc: 'An adjustable resistor set once with a screwdriver. The short bar at the end of the line means preset, not user control.' },
  { id: 'ntc', name: 'Thermistor (NTC)', unit: 'passive', w: 120, h: 60, iec: resIEC(P('M30 50H40L80 10') + T(98, 54, '−t°', 12)), ansi: resANSI(P('M30 50H40L80 10') + T(98, 54, '−t°', 12)), alias: 'thermistor temperature sensor ntc ptc resistor',
    desc: 'A resistor whose value changes with temperature. The −t° mark means it falls as it gets hotter (NTC); +t° marks a PTC.' },
  { id: 'ldr', name: 'Light dependent resistor (LDR)', unit: 'passive', w: 120, h: 60, iec: resIEC(arrow(30, 2, 44, 16) + arrow(44, 2, 58, 16)), ansi: resANSI(arrow(30, 2, 44, 15) + arrow(44, 2, 58, 15)), alias: 'ldr photoresistor photocell light sensor',
    desc: 'A resistor whose value drops as more light falls on it. The arrows show light coming in.' },
  { id: 'varistor', name: 'Varistor (VDR)', unit: 'passive', w: 120, h: 60, iec: resIEC(P('M30 50H40L80 10') + T(96, 54, 'U', 12)), ansi: resANSI(P('M30 50H40L80 10') + T(96, 54, 'V', 12)), alias: 'mov vdr surge protection resistor',
    desc: 'A resistor that conducts hard above a set voltage, used to clamp mains surges. IEC writes U for voltage; US drawings write V.' },
  { id: 'capacitor', name: 'Capacitor', unit: 'passive', w: 120, h: 60, iec: plates(), ansi: 'same', alias: 'cap ceramic non polarised',
    desc: 'Two plates separated by an insulator. It stores charge and blocks DC. This plain form has no polarity.' },
  { id: 'ecap', name: 'Polarised (electrolytic) capacitor', unit: 'passive', w: 120, h: 60, iec: plates() + T(48, 16, '+', 14), ansi: P('M5 30H56M56 14V46M65 30H115M70 14Q60 30 70 46') + T(48, 16, '+', 14), alias: 'electrolytic polarized capacitor tantalum',
    desc: 'A capacitor that must be fitted the right way round. The + plate goes to the higher voltage. ANSI draws the negative plate curved.' },
  { id: 'varcap', name: 'Variable capacitor', unit: 'passive', w: 120, h: 60, iec: plates() + arrow(40, 52, 80, 8), ansi: 'same', alias: 'tuning capacitor gang',
    desc: 'A capacitor you can adjust, such as the tuning capacitor in a radio.' },
  { id: 'trimcap', name: 'Trimmer capacitor', unit: 'passive', w: 120, h: 60, iec: plates() + tee(40, 52, 78, 10), ansi: 'same', alias: 'trimmer preset capacitor',
    desc: 'A small capacitor set once with a screwdriver during testing.' },
  { id: 'inductor', name: 'Inductor', unit: 'passive', w: 120, h: 60, iec: P('M5 30H36' + humps(36, 30) + 'H115'),
    ansi: P('M5 30H34C34 15 50 15 50 30C50 38 45 38 45 30C45 15 61 15 61 30C61 38 56 38 56 30C56 15 72 15 72 30C72 38 67 38 67 30C67 15 83 15 83 30H115'), alias: 'coil choke inductance',
    desc: 'A coil of wire that stores energy in a magnetic field. IEC draws half circles; many US drawings show it as loops.' },
  { id: 'ironl', name: 'Iron core inductor', unit: 'passive', w: 120, h: 60, iec: P('M5 36H36' + humps(36, 36) + 'H115') + P('M34 22H86M34 16H86'), ansi: 'same', alias: 'choke laminated core',
    desc: 'An inductor wound on an iron core. The two solid lines show the core, which raises the inductance.' },
  { id: 'ferritel', name: 'Ferrite core inductor', unit: 'passive', w: 120, h: 60, iec: P('M5 36H36' + humps(36, 36) + 'H115') + P('M34 22H86M34 16H86', DASH), ansi: 'same', alias: 'ferrite choke smps',
    desc: 'An inductor on a ferrite core. Dashed core lines mean ferrite or powdered iron.' },
  { id: 'varl', name: 'Variable inductor', unit: 'passive', w: 120, h: 60, iec: P('M5 36H36' + humps(36, 36) + 'H115') + arrow(40, 52, 82, 8), ansi: 'same', alias: 'adjustable inductor tuning coil slug',
    desc: 'An inductor you can adjust, usually by moving a ferrite slug in or out of the coil.' },
  { id: 'xfmr', name: 'Transformer (air core)', unit: 'passive', w: 100, h: 100, iec: P('M4 26H36' + vhumps(36, 26) + 'H4M96 26H64' + vhumps(64, 26, 4, 6, false) + 'H96'), ansi: 'same', alias: 'rf transformer coupled coils',
    desc: 'Two coils that share a magnetic field. With no core lines it is an air core, used at radio frequencies.' },
  { id: 'xfmrfe', name: 'Transformer (iron core)', unit: 'passive', w: 100, h: 100, iec: P('M4 26H36' + vhumps(36, 26) + 'H4M96 26H64' + vhumps(64, 26, 4, 6, false) + 'H96') + P('M47 20V80M53 20V80'), ansi: 'same', alias: 'mains step down power transformer',
    desc: 'A mains transformer. The two lines between the windings show the laminated iron core.' },
  { id: 'xfmrct', name: 'Centre tapped transformer', unit: 'passive', w: 100, h: 100, iec: P('M4 26H36' + vhumps(36, 26) + 'H4M96 26H64' + vhumps(64, 26, 4, 6, false) + 'H96M64 50H96') + P('M47 20V80M53 20V80'), ansi: 'same', alias: 'center tap full wave rectifier',
    desc: 'The secondary has a tap at its middle, used in the centre tap full wave rectifier.' },
  { id: 'crystal', name: 'Quartz crystal', unit: 'passive', w: 120, h: 60, iec: P('M5 30H46M46 16V44M74 16V44M74 30H115') + R(53, 14, 14, 32), ansi: 'same', alias: 'xtal oscillator resonator',
    desc: 'A quartz crystal between two electrodes. It sets a very stable frequency in oscillators and clocks.' },

  // Diodes
  { id: 'diode', name: 'Diode', unit: 'diodes', w: 120, h: 60, iec: diodeBody(), ansi: 'same', alias: 'rectifier pn junction 1n4007 1n4148',
    desc: 'Current flows in the direction of the arrow, from anode (triangle side) to cathode (bar). The bar matches the band on the part.' },
  { id: 'led', name: 'LED', unit: 'diodes', w: 120, h: 60, iec: diodeBody() + arrow(60, 16, 72, 4) + arrow(70, 20, 82, 8), ansi: 'same', alias: 'light emitting diode',
    desc: 'A diode that gives out light. The arrows point away from it because light leaves the part.' },
  { id: 'photodiode', name: 'Photodiode', unit: 'diodes', w: 120, h: 60, iec: diodeBody() + arrow(74, 4, 63, 15) + arrow(84, 8, 73, 19), ansi: 'same', alias: 'light sensor photo diode',
    desc: 'A diode that makes a current from light. The arrows point in because light enters the part.' },
  { id: 'zener', name: 'Zener diode', unit: 'diodes', w: 120, h: 60, iec: diodeBody(P('M64 14L70 18V42L76 46')), ansi: 'same', alias: 'voltage regulator reference breakdown',
    desc: 'A diode made to conduct in reverse at a set voltage. The bent ends of the bar, like a Z, mark it.' },
  { id: 'schottky', name: 'Schottky diode', unit: 'diodes', w: 120, h: 60, iec: diodeBody(P('M64 23V18H70V42H76V37')), ansi: 'same', alias: 'schottky barrier low drop 1n5819',
    desc: 'A fast diode with a low forward drop. The bar has hooks at both ends that form an S.' },
  { id: 'varactor', name: 'Varactor (varicap) diode', unit: 'diodes', w: 120, h: 60, iec: P('M5 30H50M76 30H115') + TRI + P('M70 18V42M76 18V42'), ansi: 'same', alias: 'varicap tuning diode capacitance',
    desc: 'A diode used as a voltage controlled capacitor. The extra plate after the bar marks the capacitance.' },
  { id: 'tunnel', name: 'Tunnel diode', unit: 'diodes', w: 120, h: 60, iec: diodeBody(P('M64 18H70V42H64')), ansi: 'same', alias: 'esaki negative resistance',
    desc: 'A heavily doped diode with a negative resistance region. Its bar has both ends bent back toward the anode.' },
  { id: 'tvs', name: 'TVS diode (bidirectional)', unit: 'diodes', w: 120, h: 60, iec: P('M5 30H40M80 30H115M40 18L40 42L60 30ZM80 18L80 42L60 30Z') + P('M54 14L60 18V42L66 46'), ansi: 'same', alias: 'transient voltage suppressor esd protection',
    desc: 'Two Zener junctions back to back. It clamps surges of either polarity, so it protects AC or data lines.' },
  { id: 'bridge', name: 'Bridge rectifier', unit: 'diodes', w: 140, h: 140, iec: 'BRIDGE', ansi: 'same', alias: 'full wave bridge four diodes db107',
    desc: 'Four diodes in a ring. AC goes in at the two ~ corners; DC comes out with + at the corner where two cathodes meet.' },

  // Transistors and thyristors
  { id: 'npn', name: 'NPN transistor', unit: 'transistors', w: 80, h: 80, iec: BJT(true) + pinsBJT(), ansi: 'same', alias: 'bjt bipolar bc547 2n2222',
    desc: 'The emitter arrow points out (Not Pointing iN). A small base current controls a large collector current.' },
  { id: 'pnp', name: 'PNP transistor', unit: 'transistors', w: 80, h: 80, iec: BJT(false) + pinsBJT(), ansi: 'same', alias: 'bjt bipolar bc557 2n2907',
    desc: 'The emitter arrow points in toward the base (Pointing iN Proudly). It is often drawn with the emitter at the top.' },
  { id: 'phototransistor', name: 'Phototransistor (NPN)', unit: 'transistors', w: 80, h: 80, iec: BJT(true, false) + arrow(2, 18, 18, 32) + arrow(2, 32, 18, 46) + pinsBJT(false), ansi: 'same', alias: 'light sensor optical npn',
    desc: 'An NPN transistor switched by light instead of base current. Many have no base pin at all.' },
  { id: 'njfet', name: 'N-channel JFET', unit: 'transistors', w: 80, h: 80, iec: JFET(true), ansi: 'same', alias: 'jfet field effect bf245',
    desc: 'A junction FET. The gate arrow points in to the channel for N type. The gate voltage pinches the channel to reduce current.' },
  { id: 'pjfet', name: 'P-channel JFET', unit: 'transistors', w: 80, h: 80, iec: JFET(false), ansi: 'same', alias: 'jfet field effect',
    desc: 'The P type JFET. Its gate arrow points out, away from the channel.' },
  { id: 'nmos', name: 'N-channel MOSFET (enhancement)', unit: 'transistors', w: 80, h: 80, iec: MOS(true, true) + pinsFET, ansi: 'same', alias: 'mosfet nmos irf540 2n7000 fet',
    desc: 'The broken channel line means it is off until the gate is driven. The body arrow points in for N channel.' },
  { id: 'pmos', name: 'P-channel MOSFET (enhancement)', unit: 'transistors', w: 80, h: 80, iec: MOS(false, true) + pinsFET, ansi: 'same', alias: 'mosfet pmos irf9540 fet',
    desc: 'The P channel version. Its body arrow points out, and it turns on when the gate is pulled below the source.' },
  { id: 'nmosd', name: 'N-channel MOSFET (depletion)', unit: 'transistors', w: 80, h: 80, iec: MOS(true, false) + pinsFET, ansi: 'same', alias: 'mosfet depletion mode normally on',
    desc: 'A solid channel line means the channel exists with zero gate voltage, so the part is on until the gate turns it off.' },
  { id: 'igbt', name: 'IGBT (N-channel)', unit: 'transistors', w: 80, h: 80, iec: C(42, 40, 24) + P('M4 40H25M25 27V53M34 26V54M34 33L52 21V4M34 47L52 59V76') + head(48.5, 56.67, Math.atan2(12, 18)) + T(12, 35, 'G', 10) + T(62, 12, 'C', 10) + T(62, 76, 'E', 10), ansi: 'same', alias: 'insulated gate bipolar transistor inverter',
    desc: 'An insulated gate like a MOSFET with a collector and emitter like a BJT. Used in inverters and motor drives.' },
  { id: 'scr', name: 'SCR (thyristor)', unit: 'transistors', w: 120, h: 64, iec: diodeBody() + P('M70 40L84 54') + T(90, 60, 'G', 10), ansi: 'same', alias: 'thyristor silicon controlled rectifier',
    desc: 'A diode that only starts to conduct after a pulse on the gate. It then stays on until the current falls near zero.' },
  { id: 'diac', name: 'DIAC', unit: 'transistors', w: 120, h: 60, iec: P('M5 30H48M72 30H115M48 12V48M72 12V48M48 14L48 30L72 22ZM72 30L72 46L48 38Z'), ansi: 'same', alias: 'trigger diode db3',
    desc: 'Two diodes in opposite directions with no gate. It conducts either way once the voltage passes about 30 V, and is used to fire a TRIAC.' },
  { id: 'triac', name: 'TRIAC', unit: 'transistors', w: 120, h: 64, iec: P('M5 30H48M72 30H115M48 12V48M72 12V48M48 14L48 30L72 22ZM72 30L72 46L48 38Z') + P('M72 44L86 58') + T(92, 62, 'G', 10), ansi: 'same', alias: 'ac switch bt136 dimmer',
    desc: 'Two thyristors back to back with one gate, so it switches AC both ways. Used in dimmers and fan regulators.' },

  // Switches and relays
  { id: 'spst', name: 'Switch (SPST)', unit: 'switches', w: 120, h: 60, iec: P('M5 30H40L78 16M80 30H115'), ansi: spstANSI(), alias: 'on off toggle single pole single throw make contact',
    desc: 'A single pole, single throw switch: one circuit, on or off. Drawn open. ANSI drawings show the contacts as small circles.' },
  { id: 'spdt', name: 'Switch (SPDT)', unit: 'switches', w: 120, h: 60, iec: spdtIEC(), ansi: spdtANSI(), alias: 'changeover single pole double throw',
    desc: 'A single pole, double throw switch: the common terminal connects to one of two outputs.' },
  { id: 'dpst', name: 'Switch (DPST)', unit: 'switches', w: 120, h: 80, iec: P('M5 20H40L78 6M80 20H115M5 60H40L78 46M80 60H115') + P('M59 13V53', DASH), ansi: spstANSI(20) + spstANSI(60) + P('M61 14V54', DASH), alias: 'double pole single throw mains switch',
    desc: 'Two switches worked together, shown by the dashed link. Used to break both live and neutral.' },
  { id: 'dpdt', name: 'Switch (DPDT)', unit: 'switches', w: 120, h: 110, iec: spdtIEC(25) + spdtIEC(80) + P('M60 18V73', DASH), ansi: spdtANSI(25) + spdtANSI(80) + P('M60 19V74', DASH), alias: 'double pole double throw changeover reversing',
    desc: 'Two changeover switches worked together. A common use is reversing a DC motor.' },
  { id: 'pbno', name: 'Push button (normally open)', unit: 'switches', w: 120, h: 60, iec: P('M5 46H40L78 32M80 46H115') + P('M59 39V12', DASH) + P('M51 16V10H67V16'), ansi: P('M5 46H37M83 46H115') + C(40, 46, 3) + C(80, 46, 3) + P('M38 34H82M60 34V10M52 10H68'), alias: 'push to make momentary button tactile',
    desc: 'Closes only while you press it. IEC shows a contact with a push actuator; ANSI shows a bar that bridges two contacts from above.' },
  { id: 'pbnc', name: 'Push button (normally closed)', unit: 'switches', w: 120, h: 60, iec: P('M5 46H40L84 30M115 46H78V28') + P('M62 38V12', DASH) + P('M54 16V10H70V16'), ansi: P('M5 40H37M83 40H115') + C(40, 40, 3) + C(80, 40, 3) + P('M38 44H82M60 44V10M52 10H68'), alias: 'push to break stop button',
    desc: 'Opens while you press it, as in a stop button. In ANSI the bar sits under the contacts, already touching them.' },
  { id: 'reed', name: 'Reed switch', unit: 'switches', w: 120, h: 60, iec: `<ellipse cx="60" cy="30" rx="30" ry="12"/>` + P('M5 30H44L72 24M78 30H115'), ansi: 'same', alias: 'magnetic switch reed',
    desc: 'Two contacts sealed in a glass tube that close when a magnet comes near.' },
  { id: 'coil', name: 'Relay coil', unit: 'switches', w: 120, h: 60, iec: R(44, 16, 32, 28) + P('M5 30H44M76 30H115'), ansi: C(60, 30, 15) + P('M5 30H45M75 30H115') + T(60, 34, 'CR', 11, 'middle', '600'), alias: 'relay coil solenoid contactor',
    desc: 'The coil that pulls the relay contacts. IEC draws a rectangle; US ladder diagrams use a circle with a tag such as CR1.' },
  { id: 'nocontact', name: 'Relay contact (normally open)', unit: 'switches', w: 120, h: 60, iec: P('M5 30H40L78 16M80 30H115'), ansi: P('M5 30H54M54 16V44M66 16V44M66 30H115'), alias: 'make contact no relay ladder',
    desc: 'Open while the coil is off and closed when it is energised. Ladder diagrams draw it as two short parallel lines.' },
  { id: 'nccontact', name: 'Relay contact (normally closed)', unit: 'switches', w: 120, h: 60, iec: P('M5 36H40L84 20M115 36H78V18'), ansi: P('M5 30H54M54 16V44M66 16V44M66 30H115M46 48L74 12'), alias: 'break contact nc relay ladder',
    desc: 'Closed while the coil is off and opened when it is energised. Ladder diagrams add a slash across the contact.' },
  { id: 'relay', name: 'Relay (SPDT)', unit: 'switches', w: 160, h: 80, iec: R(10, 24, 24, 32) + P('M22 24V6M22 56V74') + P('M80 48H92L132 24M132 24H156M132 56H156') + P('M34 36H110', DASH), ansi: 'same', alias: 'relay changeover coil contacts',
    desc: 'A coil and a changeover contact joined by a dashed link. Shown with the coil off, so the common rests on the normally closed contact.' },
  { id: 'breaker', name: 'Circuit breaker', unit: 'switches', w: 120, h: 60, iec: P('M5 36H40L78 20M80 36H115M75 31L85 41M85 31L75 41'), ansi: P('M5 40H37M83 40H115') + C(40, 40, 3) + C(80, 40, 3) + P('M40 34Q60 10 80 34'), alias: 'mcb breaker overcurrent trip',
    desc: 'A switch that trips open on overcurrent and can be reset. IEC puts a cross on the contact; ANSI draws an arc over two contacts.' },

  // Logic gates and flip flops
  { id: 'buffer', name: 'Buffer', unit: 'logic', w: 120, h: 70, iec: box('1', false, 1), ansi: NOTB + IN1 + P('M76 35H116'), alias: 'driver non inverting gate',
    desc: 'Output equals input. Used to drive a heavier load or to clean up a signal.' },
  { id: 'not', name: 'NOT gate (inverter)', unit: 'logic', w: 120, h: 70, iec: box('1', true, 1), ansi: NOTB + bub(76) + IN1 + P('M84 35H116'), alias: 'inverter 7404 complement',
    desc: 'The output is the opposite of the input. The small circle (bubble) means inversion in both styles.' },
  { id: 'and', name: 'AND gate', unit: 'logic', w: 120, h: 70, iec: box('&', false), ansi: AND + IN2() + P('M85 35H116'), alias: '7408 and logic',
    desc: 'Output is 1 only when all inputs are 1. ANSI uses the D shape; IEC uses a box marked &.' },
  { id: 'nand', name: 'NAND gate', unit: 'logic', w: 120, h: 70, iec: box('&', true), ansi: AND + IN2() + bub(85) + P('M93 35H116'), alias: '7400 universal gate',
    desc: 'An AND gate with an inverted output: 0 only when all inputs are 1. Any logic can be built from NAND gates.' },
  { id: 'or', name: 'OR gate', unit: 'logic', w: 120, h: 70, iec: box('≥1', false), ansi: OR + IN2(ORX) + P('M90 35H116'), alias: '7432 or logic',
    desc: 'Output is 1 when at least one input is 1, which is why IEC writes ≥1 in the box.' },
  { id: 'nor', name: 'NOR gate', unit: 'logic', w: 120, h: 70, iec: box('≥1', true), ansi: OR + IN2(ORX) + bub(90) + P('M98 35H116'), alias: '7402 universal gate',
    desc: 'An OR gate with an inverted output: 1 only when every input is 0.' },
  { id: 'xor', name: 'XOR gate', unit: 'logic', w: 120, h: 70, iec: box('=1', false), ansi: OR + P('M29 12Q45 35 29 58') + IN2(ORX - 7) + P('M90 35H116'), alias: '7486 exclusive or',
    desc: 'Output is 1 when exactly one input is 1 (=1 in IEC). ANSI adds a second curved line at the input side.' },
  { id: 'xnor', name: 'XNOR gate', unit: 'logic', w: 120, h: 70, iec: box('=1', true), ansi: OR + P('M29 12Q45 35 29 58') + IN2(ORX - 7) + bub(90) + P('M98 35H116'), alias: 'exclusive nor equality comparator',
    desc: 'An XOR with an inverted output: 1 when both inputs are equal.' },
  { id: 'tristate', name: 'Tri-state buffer', unit: 'logic', w: 120, h: 70, iec: R(40, 14, 40, 46) + IN1 + P('M60 2V14M80 35H116') + T(56, 46, '1', 14, 'middle', '600') + P('M66 42H74L70 48Z', 'stroke-width="1.5"') + T(60, 26, 'EN', 9), ansi: NOTB + IN1 + P('M76 35H116M58 4V24.5') + T(66, 10, 'EN', 9, 'start'), alias: 'three state enable bus driver 74125',
    desc: 'A buffer with an enable input. When disabled, the output floats (high impedance) so other devices can drive the bus.' },
  { id: 'schmitt', name: 'Schmitt trigger inverter', unit: 'logic', w: 120, h: 70, iec: box('', true, 1) + hyst(51, 35), ansi: NOTB + bub(76) + IN1 + P('M84 35H116') + hyst(43, 35, 0.75), alias: '74hc14 hysteresis debounce',
    desc: 'An inverter with hysteresis, shown by the small loop mark. It turns slow or noisy edges into clean ones.' },
  { id: 'srlatch', name: 'SR latch', unit: 'logic', w: 130, h: 80, iec: R(40, 8, 50, 64) + P('M4 22H40M4 58H40M90 22H126M90 58H126') + T(47, 26, 'S', 11, 'start') + T(47, 62, 'R', 11, 'start') + T(84, 26, 'Q', 11, 'end') + qbar(84, 62), ansi: 'same', alias: 'set reset flip flop memory',
    desc: 'The simplest memory: S sets Q to 1, R resets it to 0. Q̄ is the opposite of Q.' },
  { id: 'dff', name: 'D flip flop', unit: 'logic', w: 130, h: 80, iec: R(40, 8, 50, 64) + P('M4 22H40M4 58H40M90 22H126M90 58H126M40 52L48 58L40 64') + T(47, 26, 'D', 11, 'start') + T(84, 26, 'Q', 11, 'end') + qbar(84, 62) + T(20, 52, 'CLK', 9), ansi: 'same', alias: 'data flip flop 7474 register',
    desc: 'Copies D to Q on the clock edge, marked by the small triangle on the clock input.' },
  { id: 'jkff', name: 'JK flip flop', unit: 'logic', w: 130, h: 80, iec: R(40, 8, 50, 64) + P('M4 20H40M4 40H40M4 60H40M90 20H126M90 60H126M40 34L48 40L40 46') + T(47, 24, 'J', 11, 'start') + T(47, 64, 'K', 11, 'start') + T(84, 24, 'Q', 11, 'end') + qbar(84, 64) + T(20, 34, 'CLK', 9), ansi: 'same', alias: 'jk flip flop 7476 toggle counter',
    desc: 'J sets, K resets and both high toggles the output on each clock edge. Used in counters.' },

  // Meters and sensors
  { id: 'voltmeter', name: 'Voltmeter', unit: 'measure', w: 120, h: 60, iec: meter('V'), ansi: 'same', alias: 'meter voltage multimeter',
    desc: 'Measures voltage. Connect it in parallel, across the part.' },
  { id: 'ammeter', name: 'Ammeter', unit: 'measure', w: 120, h: 60, iec: meter('A'), ansi: 'same', alias: 'meter current multimeter',
    desc: 'Measures current. Connect it in series, so the current flows through it.' },
  { id: 'ohmmeter', name: 'Ohmmeter', unit: 'measure', w: 120, h: 60, iec: meter('Ω'), ansi: 'same', alias: 'meter resistance multimeter',
    desc: 'Measures resistance. Use it only on a part with the power off.' },
  { id: 'wattmeter', name: 'Wattmeter', unit: 'measure', w: 120, h: 60, iec: meter('W'), ansi: 'same', alias: 'meter power',
    desc: 'Measures power. A real wattmeter has a current coil in series and a voltage coil in parallel.' },
  { id: 'galvanometer', name: 'Galvanometer', unit: 'measure', w: 120, h: 60, iec: C(60, 30, 18) + P('M5 30H42M78 30H115') + arrow(60, 42, 60, 16), ansi: 'same', alias: 'null detector bridge meter',
    desc: 'A very sensitive current meter, used to find the balance point of a bridge.' },
  { id: 'freqmeter', name: 'Frequency meter', unit: 'measure', w: 120, h: 60, iec: meter('Hz', 13), ansi: 'same', alias: 'meter frequency counter',
    desc: 'Measures the frequency of a signal in hertz.' },
  { id: 'energymeter', name: 'Energy meter', unit: 'measure', w: 120, h: 60, iec: R(40, 14, 40, 32) + P('M5 30H40M80 30H115') + T(60, 35, 'Wh', 13, 'middle', '600'), ansi: 'same', alias: 'kwh meter integrating watt hour',
    desc: 'An integrating meter that adds up energy over time, like the kWh meter at your home. Integrating meters are drawn as a box.' },
  { id: 'thermocouple', name: 'Thermocouple', unit: 'measure', w: 100, h: 60, iec: P('M30 4V30L50 54') + P('M70 4V30L50 54', THICK) + T(20, 18, '+', 13) + T(81, 18, '−', 13), ansi: 'same', alias: 'temperature sensor type k junction',
    desc: 'Two different metals joined at the hot end make a small voltage. The thick line marks the negative leg.' },

  // Output and other parts
  { id: 'lamp', name: 'Lamp', unit: 'misc', w: 120, h: 60, iec: C(60, 30, 15) + P('M5 30H45M75 30H115M49.4 19.4L70.6 40.6M70.6 19.4L49.4 40.6'), ansi: C(60, 30, 18) + P('M5 30H42M78 30H115M42 30H51V28M78 30H69V28') + P('M51 28C51 19 59 16 61 21C62 25 57 26 57 22C57 17 69 18 69 28'), alias: 'bulb indicator light filament',
    desc: 'A lamp or indicator bulb. IEC draws a cross in a circle; US drawings often show the filament loop.' },
  { id: 'speaker', name: 'Loudspeaker', unit: 'misc', w: 90, h: 60, iec: R(40, 21, 10, 18) + P('M50 21L66 7V53L50 39Z') + P('M6 25H40M6 35H40'), ansi: 'same', alias: 'speaker audio output',
    desc: 'Turns an electrical signal into sound.' },
  { id: 'mic', name: 'Microphone', unit: 'misc', w: 90, h: 60, iec: C(60, 30, 13) + P('M47 15V45M6 25H47M6 35H47'), ansi: 'same', alias: 'mic audio input',
    desc: 'Turns sound into an electrical signal. The bar beside the circle is the diaphragm.' },
  { id: 'motor', name: 'Motor', unit: 'misc', w: 120, h: 60, iec: meter('M'), ansi: 'same', alias: 'dc motor ac motor',
    desc: 'An electric motor. Letters such as M with a DC or AC mark give the type.' },
  { id: 'generator', name: 'Generator', unit: 'misc', w: 120, h: 60, iec: meter('G'), ansi: 'same', alias: 'alternator dynamo',
    desc: 'A machine that turns mechanical work into electricity.' },
  { id: 'antenna', name: 'Antenna', unit: 'misc', w: 80, h: 60, iec: P('M40 56V6M24 6H56L40 26Z'), ansi: 'same', alias: 'aerial radio rf',
    desc: 'Sends or receives radio waves.' },
  { id: 'opamp', name: 'Op amp', unit: 'misc', w: 120, h: 80, iec: R(30, 8, 56, 64) + P('M4 24H30M4 56H30M86 40H116') + T(38, 29, '−', 14, 'middle', '600') + T(38, 61, '+', 14, 'middle', '600') + T(70, 26, '▷∞', 12), ansi: P('M30 6L30 74L90 40Z') + P('M4 24H30M4 56H30M90 40H116') + T(38, 29, '−', 14, 'middle', '600') + T(38, 61, '+', 14, 'middle', '600'), alias: 'operational amplifier lm741 lm358 comparator',
    desc: 'A high gain amplifier with an inverting (−) and a non inverting (+) input. IEC draws a box marked ▷∞; ANSI uses a triangle.' },
  { id: 'opto', name: 'Optocoupler', unit: 'misc', w: 140, h: 80, iec: R(14, 4, 112, 72, DASH) + P('M4 20H34V30M34 48V60H4M24 30H44L34 48ZM24 48H44') + arrow(50, 34, 64, 34) + arrow(50, 44, 64, 44) + P('M76 26V54M76 34L94 22V12H136M76 46L94 58V68H136') + head(90.4, 55.6, Math.atan2(12, 18)), ansi: 'same', alias: 'opto isolator pc817 4n35',
    desc: 'An LED and a phototransistor in one package. Light carries the signal across, so the two sides stay electrically isolated.' },
  { id: 'ic', name: 'Integrated circuit (IC)', unit: 'misc', w: 140, h: 80, iec: R(40, 8, 60, 64) + P('M24 20H40M24 36H40M24 52H40M24 64H40M100 20H116M100 36H116M100 52H116M100 64H116') + T(70, 45, 'IC', 14, 'middle', '600'), ansi: 'same', alias: 'chip package block',
    desc: 'A general block for a chip. Pins are labelled with their names and numbers from the datasheet.' },
  { id: 'regulator', name: 'Voltage regulator', unit: 'misc', w: 120, h: 70, iec: R(34, 12, 52, 34) + P('M5 26H34M86 26H115M60 46V66') + T(44, 30, 'IN', 9, 'start') + T(77, 30, 'OUT', 9, 'end') + T(60, 42, 'GND', 9), ansi: 'same', alias: '7805 lm317 linear regulator ldo',
    desc: 'A three terminal regulator such as the 7805. It holds the output steady while the input changes.' },
];

// The bridge rectifier, built with rotated diodes so each points the right way.
(() => {
  const nodes = { T: [70, 18], R: [122, 70], B: [70, 122], L: [18, 70] };
  const d = (a, b) => {
    const [x1, y1] = nodes[a], [x2, y2] = nodes[b], mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI, half = Math.hypot(x2 - x1, y2 - y1) / 2;
    return `<g transform="translate(${mx} ${my}) rotate(${r2(ang)})">` + P(`M${r2(-half)} 0H-9M9 0H${r2(half)}`) + P('M-9 -10L-9 10L9 0Z') + P('M9 -10V10') + '</g>';
  };
  const s = SYMBOLS.find((x) => x.id === 'bridge');
  s.iec = d('L', 'T') + d('R', 'T') + d('B', 'L') + d('B', 'R') + P('M70 18V4M70 122V136M18 70H4M122 70H136')
    + dot(70, 18, 3) + dot(70, 122, 3) + dot(18, 70, 3) + dot(122, 70, 3)
    + T(80, 12, '+', 14) + T(80, 136, '−', 14) + T(10, 62, '~', 14) + T(130, 62, '~', 14);
})();

// ---------- Output ----------
export const differs = (s) => s.ansi !== 'same';
export const count = () => SYMBOLS.length;
export const byId = (id) => SYMBOLS.find((s) => s.id === id);
export const unitOf = (id) => UNITS.find((u) => u.id === id);
const OPEN = (w, h, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"${extra} fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">`;
// Inline SVG for the page. std is 'iec' or 'ansi'; a symbol drawn alike in both returns the same drawing.
export function svg(s, std = 'iec', label = '') {
  const body = std === 'ansi' && differs(s) ? s.ansi : s.iec;
  return OPEN(s.w, s.h, label ? ` role="img" aria-label="${esc(label)}"` : ' aria-hidden="true"') + body + '</svg>';
}
// Stand alone SVG file for download: fixed size and a dark stroke instead of currentColor.
export function svgFile(s, std = 'iec') {
  const tag = std === 'ansi' && differs(s) ? 'ANSI' : differs(s) ? 'IEC' : 'IEC and ANSI';
  return '<?xml version="1.0" encoding="UTF-8"?>\n' + svg(s, std).replace(' aria-hidden="true"', ` width="${s.w * 2}" height="${s.h * 2}"`).replace(/currentColor/g, '#0F172A')
    .replace(/(<svg[^>]*>)/, `$1<title>${esc(s.name)} (${tag} style)</title>`) + '\n';
}
export const fileName = (s, std = 'iec') => `${s.id}${differs(s) ? '-' + std : ''}-symbol.svg`;

// ---------- Search ----------
const norm = (x) => String(x).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[’'`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const HAY = new Map(SYMBOLS.map((s) => [s.id, ' ' + norm(`${s.name} ${s.alias} ${unitOf(s.unit).name} ${s.id}`) + ' ']));
// Every query word must start a word in the name, the search words or the unit name. Results keep chart order.
export function search(q = '', unit = 'all') {
  const words = norm(q).split(' ').filter(Boolean);
  return SYMBOLS.filter((s) => (unit === 'all' || s.unit === unit) && words.every((w) => HAY.get(s.id).includes(' ' + w))).map((s) => s.id);
}

// ---------- Hash state: q=<text>&unit=<unit>&std=<both|iec|ansi>&s=<symbol id> ----------
export const STDS = ['both', 'iec', 'ansi'];
export function parseHash(h = '') {
  const p = new URLSearchParams(String(h).replace(/^#/, ''));
  const u = p.get('unit') || p.get('u') || 'all', st = p.get('std') || 'both', s = p.get('s') || '';
  return {
    q: (p.get('q') || '').slice(0, 60),
    unit: u === 'all' || UNITS.some((x) => x.id === u) ? u : 'all',
    std: STDS.includes(st) ? st : 'both',
    s: byId(s) ? s : '',
  };
}
export function makeHash({ q = '', unit = 'all', std = 'both', s = '' } = {}) {
  const p = new URLSearchParams();
  if (q) p.set('q', q);
  if (unit !== 'all') p.set('unit', unit);
  if (std !== 'both') p.set('std', std);
  if (s) p.set('s', s);
  return p.toString();
}
