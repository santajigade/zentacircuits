// 8051 pin diagram (/tools/8051-pin-diagram/): the 40 pin PDIP of the 8051 family as drawn in the Atmel (Microchip)
// AT89S52 datasheet, doc 1919D-MICRO-6/08, section 2.1 "40-lead PDIP", with every pin function from its section 4
// "Pin Description", the port alternate function tables, the oscillator note (C1, C2) and the reset facts. Pins that
// only the AT89S52 (8052 family) has are marked `only`, checked against the AT89C51 datasheet (doc 0265F), whose Port 1
// has no alternate functions. Also the clock helpers (12 oscillator periods per machine cycle, ALE at 1/6 of the
// oscillator, reset for two machine cycles, watchdog every 16383 machine cycles, Timer 2 baud rate reload), search,
// URL hash state and the SVG drawings. Plain JS, no DOM, shared with the page and scripts/test-sims.mjs.

export const SRC = {
  s52: { part: 'AT89S52', doc: '1919D', by: 'Microchip (Atmel)', url: 'https://ww1.microchip.com/downloads/en/DeviceDoc/doc1919.pdf', page: 'https://www.microchip.com/en-us/product/AT89S52' },
  c51: { part: 'AT89C51', doc: '0265F', by: 'Atmel' },
};

// ---------- Pin types ----------
export const TYPES = {
  pwr: { name: 'Supply', color: '#be123c' },
  gnd: { name: 'Ground', color: '#0f172a' },
  io: { name: 'Port pin', color: '#2563eb' },
  ctl: { name: 'Control', color: '#d97706' },
  clk: { name: 'Clock (crystal)', color: '#059669' },
};

// ---------- Filter groups ----------
export const GROUPS = [
  { id: 'p0', name: 'Port 0' },
  { id: 'p1', name: 'Port 1' },
  { id: 'p2', name: 'Port 2' },
  { id: 'p3', name: 'Port 3' },
  { id: 'ctl', name: 'Power and control' },
];
export const groupOf = (id) => GROUPS.find((g) => g.id === id) || null;

// ---------- Ports (datasheet section 4.3 to 4.6) ----------
export const PORTS = {
  p0: { name: 'Port 0', kind: 'Open drain, bidirectional', pullup: 'None inside when used as I/O. Internal pull ups only while it acts as the address and data bus',
    alt: 'Low address byte and data bus, AD0 to AD7, multiplexed during external memory access',
    drive: 'Each pin can sink eight TTL inputs',
    notes: ['When 1s are written to it, the pins float and can be used as high impedance inputs.', 'External pull ups are required during program verification.', 'An open drain pin only pulls low, so give it pull up resistors when you use it as a general output.'] },
  p1: { name: 'Port 1', kind: 'Bidirectional, internal pull ups', pullup: 'Internal',
    alt: 'Timer 2 inputs on P1.0 and P1.1, ISP lines on P1.5 to P1.7 (AT89S52)',
    drive: 'Output buffers sink or source four TTL inputs',
    notes: ['Write 1 to a pin before reading it as an input.', 'Receives the low address byte during Flash programming.'] },
  p2: { name: 'Port 2', kind: 'Bidirectional, internal pull ups', pullup: 'Internal',
    alt: 'High address byte A8 to A15 for external memory (MOVX @DPTR and code fetches)',
    drive: 'Output buffers sink or source four TTL inputs',
    notes: ['During MOVX @Ri it outputs the contents of the P2 register.', 'Receives the high address bits during Flash programming.'] },
  p3: { name: 'Port 3', kind: 'Bidirectional, internal pull ups', pullup: 'Internal',
    alt: 'Serial port, external interrupts, timer inputs, external memory read and write strobes',
    drive: 'Output buffers sink or source four TTL inputs',
    notes: ['Every Port 3 pin has a second job, listed in the alternate functions table.', 'Receives some control signals during Flash programming.'] },
};

// ---------- The 40 pins ----------
// name: pin label without the alternate function; bars: parts of the label drawn with an overbar (active low);
// alt: [signal, overbar?, what it does, only] from the alternate functions tables; only = 'AT89S52' when the plain
// 8051 (AT89C51) does not have it.
const S52 = 'AT89S52';
const A = (sig, bar, desc, only = '') => ({ sig, bar, desc, only });
const port = (g, b) => `P${g[1]}.${b}`;
const PINS_RAW = [
  // 1 to 8: Port 1
  ['p1', 'io', 0, [A('T2', false, 'External count input to Timer/Counter 2, clock out', S52)]],
  ['p1', 'io', 1, [A('T2EX', false, 'Timer/Counter 2 capture and reload trigger, direction control', S52)]],
  ['p1', 'io', 2, []], ['p1', 'io', 3, []], ['p1', 'io', 4, []],
  ['p1', 'io', 5, [A('MOSI', false, 'In-System Programming data in', S52)]],
  ['p1', 'io', 6, [A('MISO', false, 'In-System Programming data out', S52)]],
  ['p1', 'io', 7, [A('SCK', false, 'In-System Programming clock', S52)]],
  // 9
  ['ctl', 'ctl', 'RST', [], 'Reset input. A high on this pin for two machine cycles while the oscillator is running resets the device. On the AT89S52 it also drives high for 98 oscillator periods after the watchdog times out'],
  // 10 to 17: Port 3
  ['p3', 'io', 0, [A('RXD', false, 'Serial input port')]],
  ['p3', 'io', 1, [A('TXD', false, 'Serial output port')]],
  ['p3', 'io', 2, [A('INT0', true, 'External interrupt 0')]],
  ['p3', 'io', 3, [A('INT1', true, 'External interrupt 1')]],
  ['p3', 'io', 4, [A('T0', false, 'Timer 0 external input')]],
  ['p3', 'io', 5, [A('T1', false, 'Timer 1 external input')]],
  ['p3', 'io', 6, [A('WR', true, 'External data memory write strobe')]],
  ['p3', 'io', 7, [A('RD', true, 'External data memory read strobe')]],
  // 18 to 20
  ['ctl', 'clk', 'XTAL2', [], 'Output from the inverting oscillator amplifier. Leave it unconnected when an external clock drives XTAL1'],
  ['ctl', 'clk', 'XTAL1', [], 'Input to the inverting oscillator amplifier and to the internal clock circuit'],
  ['ctl', 'gnd', 'GND', [], 'Ground, the 0 V side of the supply'],
  // 21 to 28: Port 2
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((b) => ['p2', 'io', b, [A(`A${8 + b}`, false, `Address bit A${8 + b}, high address byte for external memory`)]]),
  // 29 to 31
  ['ctl', 'ctl', 'PSEN', [], 'Program Store Enable, the read strobe to external program memory. Active twice each machine cycle while code runs from external memory'],
  ['ctl', 'ctl', 'ALE/PROG', [], 'Address Latch Enable, a pulse that latches the low address byte for external memory. Runs at 1/6 of the oscillator frequency. Program pulse input (PROG) during Flash programming'],
  ['ctl', 'ctl', 'EA/VPP', [], 'External Access Enable. Tie to VCC to run the internal program. Tie to GND to fetch all code from external memory (0000H to FFFFH). Takes the 12 V programming voltage (VPP) during Flash programming'],
  // 32 to 39: Port 0, P0.7 first
  ...[7, 6, 5, 4, 3, 2, 1, 0].map((b) => ['p0', 'io', b, [A(`AD${b}`, false, `Address and data bit ${b}, multiplexed bus for external memory`)]]),
  // 40
  ['ctl', 'pwr', 'VCC', [], 'Supply voltage, 4.0 to 5.5 V on the AT89S52'],
];
const BARS = { PSEN: ['PSEN'], 'ALE/PROG': ['PROG'], 'EA/VPP': ['EA'] };
export const PINS = PINS_RAW.map(([group, type, x, alt, desc], i) => {
  const isPort = typeof x === 'number';
  const name = isPort ? port(group, x) : x;
  const P = PORTS[group];
  return {
    n: i + 1, name, group, type, alt, bit: isPort ? x : null, bars: BARS[name] || [],
    desc: isPort ? `${P.name} bit ${x}. ${P.kind}${alt.length ? `. Second job: ${alt.map((a) => a.sig).join(', ')}` : ''}` : desc,
  };
});
export const N = PINS.length;
export const pin = (n) => PINS[Math.round(Number(n)) - 1] || null;
export const pinsOfGroup = (g) => PINS.filter((p) => p.group === g).map((p) => p.n);
export const pinsOfType = (t) => PINS.filter((p) => p.type === t).map((p) => p.n);
// Pin number of a port bit, for example portPin(3, 2) = 12 (P3.2).
export const portPin = (portNo, bit) => { const p = PINS.find((q) => q.name === `P${portNo}.${bit}`); return p ? p.n : 0; };
// Pin number of a signal name (alternate function or control pin), for example 'INT0' -> 12, 'ALE' -> 30.
export function pinOfSignal(sig) {
  const s = String(sig || '').toUpperCase().replace(/\s+/g, '');
  if (!s) return 0;
  const p = PINS.find((q) => q.name === s || q.name.split('/').includes(s) || q.alt.some((a) => a.sig === s));
  return p ? p.n : 0;
}
// Label as on the datasheet drawing: "(INT0) P3.2" on the left side, "P0.0 (AD0)" on the right side.
export const altText = (p) => p.alt.map((a) => a.sig).join(', ');

// ---------- Electrical facts (datasheet sections 14, 4.7, 4.8, 7, 10 and the DC tables) ----------
export const FACTS = {
  vcc: '4.0 to 5.5 V (AT89S52)',
  fmax: { s52: 33e6, c51: 24e6 },
  capCrystal: '30 pF ± 10 pF',
  capResonator: '40 pF ± 10 pF',
  rrst: '50 to 300 kΩ internal reset pull down (AT89S52)',
  iolPin: '10 mA', iolPort0: '26 mA', iolPort: '15 mA', iolTotal: '71 mA',
  clocksPerCycle: 12, aleDiv: 6, resetCycles: 2, wdtCycles: 16383, wdtResetOut: 98,
};

// ---------- Clock helpers ----------
// fosc in Hz. A machine cycle is 12 oscillator periods; ALE runs at fosc/6; RST must stay high two machine cycles;
// timers count at fosc/12; an external count input is recognised at most at fosc/24 (two machine cycles); the
// watchdog must be fed at least every 16383 machine cycles; after a watchdog time out RST is driven high for 98
// oscillator periods. inSpec: within 0 to 33 MHz (AT89S52) and 0 to 24 MHz (AT89C51).
export function clock(fosc) {
  const f = Number(fosc);
  if (!(Number.isFinite(f) && f > 0 && f <= 1e9)) return null;
  const tosc = 1 / f, tcy = 12 * tosc;
  return {
    fosc: f, tosc, tcy, mips: 1 / tcy, ale: f / 6, reset: 2 * tcy, timer: f / 12, countMax: f / 24,
    wdt: 16383 * tcy, wdtOut: 98 * tosc, okS52: f <= FACTS.fmax.s52, okC51: f <= FACTS.fmax.c51,
  };
}
// Timer 2 baud rate generator (AT89S52 datasheet): baud = fosc / (32 × (65536 − RCAP2)).
export function t2Reload(fosc, baud) {
  const f = Number(fosc), b = Number(baud);
  if (!(Number.isFinite(f) && f > 0 && Number.isFinite(b) && b > 0)) return null;
  const div = f / (32 * b), exact = 65536 - div, value = Math.round(exact);
  if (value < 0 || value > 65535) return null;
  const actual = f / (32 * (65536 - value));
  return { exact, value, hex: value.toString(16).toUpperCase().padStart(4, '0'), high: value >> 8, low: value & 255, actual, error: (actual - b) / b * 100 };
}
// Time constant of a reset RC (seconds).
export const rcTau = (R, C) => (R > 0 && C > 0 && Number.isFinite(R * C) ? R * C : null);

// ---------- Search and hash ----------
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9.]+/g, ' ').trim();
const HAY = PINS.map((p) => ' ' + norm(`${p.name} ${p.name.replace('/', ' ')} ${p.alt.map((a) => `${a.sig} ${a.desc}`).join(' ')} ${p.desc} ${groupOf(p.group).name} ${TYPES[p.type].name}`) + ' ');
export function search(q = '', grp = 'all') {
  const raw = String(q || '').trim(), words = norm(raw).split(' ').filter(Boolean);
  const inGrp = (p) => grp === 'all' || p.group === grp;
  if (!words.length) return { pins: PINS.filter(inGrp).map((p) => p.n), pin: 0 };
  // A bare pin number, a port bit (P3.2, 3.2) or a signal name picks that pin.
  let hit = 0;
  if (/^\d{1,2}$/.test(raw) && +raw >= 1 && +raw <= N) hit = +raw;
  const pb = raw.match(/^p?([0-3])\.([0-7])$/i);
  if (pb) hit = portPin(+pb[1], +pb[2]);
  if (!hit) hit = pinOfSignal(raw);
  if (hit) return inGrp(pin(hit)) ? { pins: [hit], pin: hit } : { pins: [], pin: 0 };
  const out = PINS.filter((p, i) => inGrp(p) && words.every((w) => HAY[i].includes(' ' + w)));
  return { pins: out.map((p) => p.n), pin: out.length === 1 ? out[0].n : 0 };
}
const GRP_IDS = ['all', ...GROUPS.map((g) => g.id)];
export function parseHash(h = '') {
  const p = new URLSearchParams(String(h).replace(/^#/, ''));
  const grp = p.get('grp') || 'all', n = Number(p.get('pin')), f = Number(p.get('f'));
  return {
    q: (p.get('q') || '').slice(0, 30), grp: GRP_IDS.includes(grp) ? grp : 'all',
    pin: Number.isInteger(n) && n >= 1 && n <= N ? n : 0,
    f: Number.isFinite(f) && f > 0 && f <= 1000 ? f : 11.0592,
  };
}
export function makeHash({ q = '', grp = 'all', pin: n = 0, f = 11.0592 } = {}) {
  const p = new URLSearchParams();
  if (q) p.set('q', q);
  if (grp !== 'all') p.set('grp', grp);
  if (n) p.set('pin', String(n));
  if (f !== 11.0592) p.set('f', String(f));
  return p.toString();
}

// ---------- Drawings ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const FONT = 'Arial, Helvetica, sans-serif';
const OV = 'text-decoration="overline"';
// A label with overbars on its active low parts, as tspans.
function label(parts) { return parts.map(([t, bar]) => (bar ? `<tspan ${OV}>${esc(t)}</tspan>` : esc(t))).join(''); }
export function labelParts(p, side = 'left') {
  const main = [];
  p.name.split(/(\/)/).forEach((t) => main.push([t, p.bars.includes(t)]));
  if (!p.alt.length) return main;
  const alt = [['(', false]];
  p.alt.forEach((a, i) => { if (i) alt.push([', ', false]); alt.push([a.sig, a.bar]); });
  alt.push([')', false]);
  return side === 'left' ? [...alt, [' ', false], ...main] : [...main, [' ', false], ...alt];
}
// DIP-40 geometry: body x 210 to 350, pins every 26 px from y = 60.
export const DIP = { W: 560, bx: 210, bw: 140, y0: 60, pitch: 26, stub: 20 };
export const dipPinPos = (n) => {
  const left = n <= 20, k = left ? n - 1 : 40 - n;
  return { x: left ? DIP.bx : DIP.bx + DIP.bw, y: DIP.y0 + k * DIP.pitch, left };
};
export const DIP_H = DIP.y0 + 19 * DIP.pitch + 46;
// The full pin diagram as an SVG string. `hl` is a pin number to highlight (0 for none); `ids` adds data-pin hooks.
export function svg({ hl = 0, ids = false } = {}) {
  const { W, bx, bw, y0, pitch, stub } = DIP, H = DIP_H, top = y0 - 28, bot = y0 + 19 * pitch + 28;
  let s = `<rect x="${bx}" y="${top}" width="${bw}" height="${bot - top}" rx="8" fill="#f8fafc" stroke="#0f172a" stroke-width="2"/>`;
  s += `<path d="M${bx + bw / 2 - 15} ${top}A15 15 0 0 0 ${bx + bw / 2 + 15} ${top}" fill="#e2e8f0" stroke="#0f172a" stroke-width="2"/>`;
  s += `<circle cx="${bx + 30}" cy="${top + 14}" r="4.5" fill="#0f172a"/>`;
  for (const p of PINS) {
    const { x, y, left } = dipPinPos(p.n), c = TYPES[p.type].color, sx = left ? x - stub : x, on = p.n === hl;
    s += `<g${ids ? ` data-pin="${p.n}" class="pin8051"` : ''}>`;
    if (on) s += `<rect x="${left ? 14 : bx + bw - 2}" y="${y - 12}" width="${left ? bx - 12 : W - bx - bw - 12}" height="24" rx="6" fill="#fef3c7" stroke="#d97706" stroke-width="1.5"/>`;
    else if (ids) s += `<rect x="${left ? 14 : bx + bw - 2}" y="${y - 12}" width="${left ? bx - 12 : W - bx - bw - 12}" height="24" rx="6" fill="#ffffff" fill-opacity="0"/>`;
    s += `<rect x="${sx}" y="${y - 7}" width="${stub}" height="14" fill="${c}" stroke="#0f172a" stroke-width="1.2"/>`;
    s += `<text x="${left ? x + 8 : x - 8}" y="${y + 5}" font-family="${FONT}" font-size="13" font-weight="700" text-anchor="${left ? 'start' : 'end'}" fill="#0f172a">${p.n}</text>`;
    const strong = p.type === 'pwr' || p.type === 'gnd';
    s += `<text x="${left ? sx - 8 : sx + stub + 8}" y="${y + 5}" font-family="${FONT}" font-size="13.5" text-anchor="${left ? 'end' : 'start'}" fill="${p.type === 'pwr' ? '#be123c' : '#0f172a'}" font-weight="${strong || on ? 700 : 400}">${label(labelParts(p, left ? 'left' : 'right'))}</text>`;
    s += '</g>';
  }
  const cy = (top + bot) / 2;
  s += `<text x="${bx + bw / 2}" y="${cy - 8}" font-family="${FONT}" font-size="18" font-weight="700" text-anchor="middle" fill="#475569">8051</text>`;
  s += `<text x="${bx + bw / 2}" y="${cy + 14}" font-family="${FONT}" font-size="12" text-anchor="middle" fill="#64748b">AT89S52</text>`;
  s += `<text x="${bx + bw / 2}" y="${cy + 30}" font-family="${FONT}" font-size="12" text-anchor="middle" fill="#64748b">40 pin DIP</text>`;
  s += `<text x="${bx + bw / 2}" y="${cy + 46}" font-family="${FONT}" font-size="12" text-anchor="middle" fill="#64748b">top view</text>`;
  const t = '8051 pin diagram, 40 pin DIP, top view, as in the AT89S52 datasheet';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t)}"><title>${esc(t)}</title>${s}</svg>`;
}

// Crystal and reset circuit: crystal with C1 and C2 on XTAL1 (pin 19) and XTAL2 (pin 18), reset capacitor from VCC to
// RST (pin 9) with a pull down resistor to ground. Values passed in so the drawing and the text agree.
export function circuitSvg({ fMHz = 11.0592, cx = '30 pF', cr = '10 µF', rr = '8.2 kΩ' } = {}) {
  const W = 600, H = 330, ink = '#0f172a', red = '#be123c';
  const T = (x, y, t, o = '') => `<text x="${x}" y="${y}" font-family="${FONT}"${/font-size/.test(o) ? '' : ' font-size="13"'}${/fill=/.test(o) ? '' : ` fill="${ink}"`} ${o}>${t}</text>`;
  const L = (d, w = 2) => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${w}"/>`;
  const gnd = (x, y) => L(`M${x - 12} ${y}H${x + 12}M${x - 8} ${y + 5}H${x + 8}M${x - 4} ${y + 10}H${x + 4}`);
  const cap = (x, y) => L(`M${x - 13} ${y}H${x + 13}M${x - 13} ${y + 7}H${x + 13}`, 2.5); // plates across a vertical wire
  const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="3.5" fill="${ink}"/>`;
  let s = '';
  // Chip edge with three pins.
  s += `<rect x="410" y="30" width="170" height="270" rx="8" fill="#f8fafc" stroke="${ink}" stroke-width="2"/>`;
  s += T(495, 290, '8051', 'font-weight="700" text-anchor="middle" fill="#475569"');
  const pinRow = (y, n, name) => `<rect x="390" y="${y - 6}" width="20" height="12" fill="${n === 9 ? '#d97706' : '#059669'}" stroke="${ink}" stroke-width="1.2"/>` + T(420, y + 5, name, 'font-weight="700"') + T(394, y - 10, String(n), 'font-size="11" fill="#475569"');
  s += pinRow(60, 18, 'XTAL2') + pinRow(150, 19, 'XTAL1') + pinRow(250, 9, 'RST');
  // Crystal across the two XTAL wires.
  s += L('M390 60H200M390 150H120') + dot(300, 60) + dot(300, 150) + dot(200, 60) + dot(120, 150);
  s += L('M300 60V92M300 118V150') + L('M286 92H314M286 118H314', 2.5) + `<rect x="291" y="96" width="18" height="18" fill="#fff" stroke="${ink}" stroke-width="2"/>`;
  s += T(320, 110, `${fMHz} MHz`, 'font-weight="700"');
  // C2 from XTAL2 and C1 from XTAL1, both to ground.
  s += L('M200 60V88') + cap(200, 88) + L('M200 95V110') + gnd(200, 110) + T(218, 96, 'C2');
  s += L('M120 150V176') + cap(120, 176) + L('M120 183V198') + gnd(120, 198) + T(138, 184, 'C1');
  s += T(16, 34, `C1 = C2 = ${esc(cx)}`, `font-weight="700" fill="${red}"`) + T(16, 52, 'for a crystal', 'font-size="12" fill="#475569"');
  // Reset: capacitor from VCC to RST, resistor from RST to ground.
  s += T(230, 214, '+VCC', `font-weight="700" fill="${red}" text-anchor="middle"`) + L('M216 220H244M230 220V228');
  s += cap(230, 228) + L('M230 235V250H390') + dot(320, 250);
  s += T(250, 238, esc(cr), 'font-weight="700"');
  s += L('M320 250V262') + `<rect x="312" y="262" width="16" height="30" fill="#fff" stroke="${ink}" stroke-width="2"/>` + L('M320 292V302') + gnd(320, 302);
  s += T(336, 282, esc(rr), 'font-weight="700"');
  s += T(16, 322, 'RST is pulled high at power up, then the resistor lets it fall', 'font-size="12" fill="#475569"');
  const t = 'Crystal and power on reset circuit of the 8051';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t)}"><title>${esc(t)}</title>${s}</svg>`;
}
