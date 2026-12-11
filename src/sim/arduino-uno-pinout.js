// Arduino UNO R3 pinout (/tools/arduino-uno-pinout/): every header pin of the UNO R3 (A000066), mapped to its
// ATmega328P port pin and 28 pin DIP pin, with the alternate functions printed on the official Arduino full pinout
// (PWM, UART, SPI, I2C, external interrupts, ADC channels, timer outputs, PCINT numbers). The port and DIP mapping is
// checked against the San Jose State University ME 106 pin mapping handout and the ATmega328P datasheet summary; the
// board limits come from the Arduino UNO R3 datasheet and full pinout, with Wikipedia's Arduino Uno page for the
// recommended and maximum pin currents. Adds a "find me a pin" picker, capability filters, an analogRead converter and
// a pin current check, URL hash state and the printable board drawing. Plain JS, no DOM, shared with the page, the PDF
// and scripts/test-sims.mjs.

export const SOURCES = {
  datasheet: { name: 'Arduino UNO R3 datasheet (A000066)', url: 'https://docs.arduino.cc/resources/datasheets/A000066-datasheet.pdf' },
  pinout: { name: 'Arduino UNO R3 full pinout (A000066)', url: 'https://docs-content.arduino.cc/resources/pinouts/A000066-full-pinout.pdf' },
  analog: { name: 'Arduino analogRead() reference', url: 'https://www.arduino.cc/reference/en/language/functions/analog-io/analogread/' },
  sjsu: { name: 'San Jose State University ME 106 Arduino ATmega328 pin mapping handout', url: 'https://phones.sjsu.edu/people/burford.furman/docs/me106/handout_Arduino_ATmega328_pin_mapping_and_schematic.pdf' },
  mcu: { name: 'ATmega328P datasheet summary', url: 'https://robotics.ee.uwa.edu.au/nano/doc/ATmega328P-summary.pdf' },
  wiki: { name: 'Wikipedia, Arduino Uno', url: 'https://en.wikipedia.org/wiki/Arduino_Uno' },
};

// ---------- I/O pins ----------
// [arduino name, port pin, DIP pin, PCINT, functions...]. Functions: PWM (with its timer output), RX/TX, INTn, SPI, I2C,
// ADCn, AIN, T0/T1, ICP1, XCK, LED. Timer outputs and PCINT numbers are from the ATmega328P pin configuration.
const IO_ROWS = [
  ['D0', 'PD0', 2, 16, { uart: 'RX' }],
  ['D1', 'PD1', 3, 17, { uart: 'TX' }],
  ['D2', 'PD2', 4, 18, { int: 'INT0' }],
  ['D3', 'PD3', 5, 19, { pwm: 'OC2B', int: 'INT1' }],
  ['D4', 'PD4', 6, 20, { other: 'T0, XCK' }],
  ['D5', 'PD5', 11, 21, { pwm: 'OC0B', other: 'T1' }],
  ['D6', 'PD6', 12, 22, { pwm: 'OC0A', other: 'AIN0' }],
  ['D7', 'PD7', 13, 23, { other: 'AIN1' }],
  ['D8', 'PB0', 14, 0, { other: 'ICP1, CLKO' }],
  ['D9', 'PB1', 15, 1, { pwm: 'OC1A' }],
  ['D10', 'PB2', 16, 2, { pwm: 'OC1B', spi: 'SS' }],
  ['D11', 'PB3', 17, 3, { pwm: 'OC2A', spi: 'COPI (MOSI)' }],
  ['D12', 'PB4', 18, 4, { spi: 'CIPO (MISO)' }],
  ['D13', 'PB5', 19, 5, { spi: 'SCK', led: true }],
  ['A0', 'PC0', 23, 8, { adc: 0, dnum: 14 }],
  ['A1', 'PC1', 24, 9, { adc: 1, dnum: 15 }],
  ['A2', 'PC2', 25, 10, { adc: 2, dnum: 16 }],
  ['A3', 'PC3', 26, 11, { adc: 3, dnum: 17 }],
  ['A4', 'PC4', 27, 12, { adc: 4, dnum: 18, i2c: 'SDA' }],
  ['A5', 'PC5', 28, 13, { adc: 5, dnum: 19, i2c: 'SCL' }],
];
export const IOS = IO_ROWS.map(([name, port, dip, pcint, f]) => ({ name, port, dip, pcint, ...f, num: f.dnum ?? Number(name.slice(1)) }));
export const io = (name) => IOS.find((x) => x.name === String(name || '').toUpperCase()) || null;

// ---------- Headers, in board order ----------
// Digital header (top edge), from the corner by the USB jack: SCL, SDA, AREF, GND, D13 to D8, then D7 to D0.
// Power header (bottom edge): NC, IOREF, RESET, 3.3V, 5V, GND, GND, VIN. Analog header: A0 to A5.
const P = (name, kind, fn) => ({ name, kind, fn });
export const HEADERS = {
  digital: [P('SCL', 'io', 'I2C clock, the same signal as A5'), P('SDA', 'io', 'I2C data, the same signal as A4'), P('AREF', 'ref', 'Reference voltage for the analog inputs'), P('GND', 'gnd', 'Ground'),
    ...['D13', 'D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'D1', 'D0'].map((n) => P(n, 'io', ''))],
  power: [P('NC', 'nc', 'Not connected'), P('IOREF', 'pwr', 'Logic level reference, connected to 5 V on the UNO R3'), P('RESET', 'ctl', 'Pull low to reset the ATmega328P'), P('3.3V', 'pwr', '3.3 V from the on-board regulator, 50 mA maximum'),
    P('5V', 'pwr', 'Regulated 5 V rail'), P('GND', 'gnd', 'Ground'), P('GND', 'gnd', 'Ground'), P('VIN', 'pwr', 'Input voltage, 7 to 12 V recommended')],
  analog: ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'].map((n) => P(n, 'io', '')),
};
export const ICSP = [
  { no: 1, name: 'CIPO (MISO)', port: 'PB4, also D12' }, { no: 2, name: '+5V', port: 'supply' }, { no: 3, name: 'SCK', port: 'PB5, also D13' },
  { no: 4, name: 'COPI (MOSI)', port: 'PB3, also D11' }, { no: 5, name: 'RESET', port: 'PC6' }, { no: 6, name: 'GND', port: 'ground' },
];
// Every header pin with a unique id: the pin name for I/O pins (SDA and SCL included), H or P plus the position for
// the other pins of the digital (H) and power (P) headers.
export const ALL_PINS = Object.entries(HEADERS).flatMap(([h, list]) => list.map((p, i) => ({ ...p, hdr: h, pos: i + 1, id: p.kind === 'io' ? p.name : `${h === 'digital' ? 'H' : 'P'}${i + 1}`, io: p.kind === 'io' ? (p.name === 'SDA' ? 'A4' : p.name === 'SCL' ? 'A5' : p.name) : null })));
export const pinById = (id) => ALL_PINS.find((p) => p.id === String(id || '').toUpperCase()) || null;

// ---------- Ratings ----------
export const RATINGS = {
  free: { name: 'Free I/O', color: '#059669' },
  shared: { name: 'Has a second job', color: '#d97706' },
  serial: { name: 'USB serial', color: '#be123c' },
  power: { name: 'Power or control', color: '#475569' },
};
export function rateIo(x) {
  if (x.uart) return ['serial', `Hardware UART ${x.uart}. Wikipedia notes pins 0 and 1 are wired to the USB to serial chip, the same link that uploads sketches and runs the serial monitor, so keep them free unless you need that UART.`];
  if (x.led) return ['shared', 'Drives the built-in LED, and is SCK for SPI. Free unless your sketch uses SPI, but the LED follows whatever the pin does.'];
  if (x.i2c) return ['shared', `I2C ${x.i2c} for the Wire library, and analog input ADC${x.adc}. Using I2C takes this pin.`];
  if (x.spi) return ['shared', `SPI ${x.spi}${x.pwm ? ' and PWM' : ''}. Free unless your sketch uses SPI (SD cards, many displays).`];
  return ['free', x.adc !== undefined ? `Analog input ADC${x.adc}, and a normal digital pin (D${x.num}) when you need one.` : 'General digital pin with no fixed job on the board.'];
}
export const pinRating = (p) => (p.io ? rateIo(io(p.io))[0] : 'power');

// ---------- Function card ----------
export function pinInfo(p) {
  if (!p) return null;
  const where = `${{ digital: 'Digital', power: 'Power', analog: 'Analog' }[p.hdr]} header, position ${p.pos}`;
  if (!p.io) return { title: p.name, where, rating: 'power', why: p.fn, rows: [['Function', p.fn]] };
  const x = io(p.io), [rating, why] = rateIo(x);
  const rows = [['ATmega328P pin', `${x.port}, DIP pin ${x.dip}`], ['Pin number in code', x.adc !== undefined ? `A${x.adc} (or ${x.num})` : String(x.num)]];
  if (x.pwm) rows.push(['PWM', `analogWrite(), 8 bit, timer output ${x.pwm}`]);
  if (x.adc !== undefined) rows.push(['Analog in', `ADC${x.adc}, 10 bit, 0 to 1023`]);
  if (x.int) rows.push(['Interrupt', `${x.int}, attachInterrupt()`]);
  if (x.uart) rows.push(['UART', x.uart]);
  if (x.spi) rows.push(['SPI', x.spi]);
  if (x.i2c) rows.push(['I2C', x.i2c]);
  if (x.other) rows.push(['Also', x.other]);
  rows.push(['Pin change', `PCINT${x.pcint}`]);
  if (x.led) rows.push(['LED', 'Built-in LED (LED_BUILTIN)']);
  return { title: p.name === 'SDA' || p.name === 'SCL' ? `${p.name} (${x.name})` : x.name, where, rating, why, rows };
}

// ---------- Filters ----------
export const FILTERS = [
  { id: 'pwm', name: 'PWM (~)', test: (x) => !!x.pwm },
  { id: 'analog', name: 'Analog in', test: (x) => x.adc !== undefined },
  { id: 'int', name: 'Interrupt', test: (x) => !!x.int },
  { id: 'spi', name: 'SPI', test: (x) => !!x.spi },
  { id: 'i2c', name: 'I2C', test: (x) => !!x.i2c },
  { id: 'uart', name: 'UART', test: (x) => !!x.uart },
  { id: 'free', name: 'Free I/O', test: (x) => rateIo(x)[0] === 'free' },
];
export const filterById = (id) => FILTERS.find((f) => f.id === id) || null;
export const filterIos = (id) => { const f = filterById(id); return f ? IOS.filter(f.test).map((x) => x.name) : []; };
export const filterPins = (id) => { const set = new Set(filterIos(id)); return ALL_PINS.filter((p) => p.io && set.has(p.io)).map((p) => p.id); };

// ---------- Pin picker ----------
// Pins with no second job first, then the shared ones; the USB serial pins only as a last resort.
const order = { free: 0, shared: 1, serial: 2 };
const byJob = (a, b) => order[rateIo(a)[0]] - order[rateIo(b)[0]] || a.num - b.num;
export const NEEDS = [
  { id: 'pwm', name: 'PWM output (LED dimming, motor speed)' },
  { id: 'analog', name: 'Analog sensor' },
  { id: 'int', name: 'Interrupt input (encoder, pulse)' },
  { id: 'output', name: 'Digital output (relay, LED)' },
  { id: 'i2c', name: 'I2C device' },
  { id: 'spi', name: 'SPI device' },
];
export const needById = (id) => NEEDS.find((n) => n.id === id) || null;
export function pick(need) {
  const n = needById(need);
  if (!n) return null;
  let list = [], tip = '';
  if (need === 'pwm') { list = IOS.filter((x) => x.pwm).sort(byJob); tip = 'analogWrite() gives 8 bit PWM on these six pins. Pins in the same timer pair (D5 and D6, D9 and D10, D3 and D11) share one timer.'; }
  else if (need === 'analog') { list = IOS.filter((x) => x.adc !== undefined).sort(byJob); tip = 'Six 10 bit inputs. A4 and A5 come last because I2C uses them.'; }
  else if (need === 'int') { list = IOS.filter((x) => x.int).sort(byJob); tip = 'Only D2 and D3 have external interrupts. Every other pin has only a pin change interrupt (PCINT).'; }
  else if (need === 'output') { list = IOS.filter((x) => !x.uart && !x.i2c).sort(byJob); tip = 'Keep each pin at 20 mA or less; 40 mA is the damage limit. Drive relays through a transistor.'; }
  else if (need === 'i2c') { list = IOS.filter((x) => x.i2c); tip = 'The Wire library uses A4 (SDA) and A5 (SCL). The SDA and SCL pins by AREF are the same two signals.'; }
  else if (need === 'spi') { list = IOS.filter((x) => x.spi); tip = 'The SPI library uses D11, D12 and D13, which also reach the ICSP header. D10 is the SS pin.'; }
  return { need: n, pins: list.map((x) => ({ name: x.name, port: x.port, note: [x.pwm && `PWM ${x.pwm}`, x.adc !== undefined && `ADC${x.adc}`, x.int, x.spi, x.i2c, x.uart].filter(Boolean).join(', ') || 'plain digital' })), tip };
}

// ---------- analogRead converter (Arduino analogRead reference, 5 V default reference) ----------
export const ADC_BITS = 10, ADC_MAX = 1023, VREF = 5;
export const LSB = VREF / 1024; // 4.883 mV, the page rounds it to 4.9 mV
// Reading for an input voltage: the ATmega328P conversion, Vin × 1024 / Vref, rounded down and capped at 1023.
export function reading(v, vref = VREF) {
  if (!Number.isFinite(v) || !Number.isFinite(vref) || vref <= 0) return null;
  if (v <= 0) return 0;
  return Math.min(ADC_MAX, Math.floor((v * 1024) / vref));
}
// Voltage band that gives one reading: from code × LSB up to the next code.
export function volts(code, vref = VREF) {
  if (!Number.isInteger(code) || code < 0 || code > ADC_MAX || !(vref > 0)) return null;
  const lsb = vref / 1024;
  return { lo: code * lsb, hi: code === ADC_MAX ? vref : (code + 1) * lsb, mid: (code + 0.5) * lsb, lsb };
}

// ---------- Pin current check (20 mA recommended, 40 mA damage limit, per I/O pin) ----------
export const I_REC = 0.02, I_MAX = 0.04, I_3V3 = 0.05;
export function pinCurrent(vSupply, vDrop, r) {
  if (![vSupply, vDrop, r].every(Number.isFinite) || r <= 0 || vSupply <= vDrop) return null;
  const i = (vSupply - vDrop) / r;
  return { i, ok: i <= I_REC, verdict: i <= I_REC ? 'Within the 20 mA recommended limit' : i <= I_MAX ? 'Above 20 mA: works, but outside the recommended rating' : 'Above the 40 mA damage limit' };
}

// ---------- Board limits ----------
export const LIMITS = [
  ['Microcontroller', 'ATmega328P, 28 pin DIP'],
  ['Clock', '16 MHz'],
  ['Operating voltage', '5 V'],
  ['VIN and barrel jack', '7 to 12 V recommended, 6 to 20 V limits'],
  ['USB connector', '5.5 V maximum'],
  ['Digital I/O pins', '14, of which 6 give PWM'],
  ['Analog inputs', '6, 10 bit'],
  ['Current per I/O pin', '20 mA recommended, 40 mA must not be exceeded'],
  ['Current from the 3.3V pin', '50 mA maximum'],
  ['Flash', '32 KB, 0.5 KB used by the bootloader'],
  ['SRAM and EEPROM', '2 KB and 1 KB'],
  ['Internal pull-ups', '20 to 50 kΩ, off by default'],
  ['USB to serial chip', 'ATmega16U2'],
];

// ---------- Hash state ----------
const FILTER_IDS = FILTERS.map((f) => f.id);
export function parseHash(h = '') {
  const q = new URLSearchParams(String(h).replace(/^#/, ''));
  const p = pinById(q.get('pin')), f = q.get('f') || '', need = q.get('need') || '';
  const v = q.get('v'), vn = v !== null && v !== '' && Number.isFinite(Number(v)) ? Math.min(5, Math.max(0, Number(v))) : null;
  return { pin: p ? p.id : '', f: FILTER_IDS.includes(f) ? f : '', need: needById(need) ? need : '', v: vn };
}
export function makeHash({ pin = '', f = '', need = '', v = null } = {}) {
  const q = new URLSearchParams();
  if (pinById(pin)) q.set('pin', pinById(pin).id);
  if (FILTER_IDS.includes(f)) q.set('f', f);
  if (needById(need)) q.set('need', need);
  if (v !== null && Number.isFinite(v)) q.set('v', String(v));
  return q.toString();
}
// Header pin id of an I/O name (the digital or analog header position, not the SDA and SCL duplicates).
export const pinOfIo = (name) => ALL_PINS.find((p) => p.io === name && p.name === name) || null;

// ---------- Board drawing (printable) ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const FONT = 'Arial, Helvetica, sans-serif';
export function svg() {
  const W = 680, H = 470, bx = 60, by = 110, bw = 560, bh = 250, pitch = 25.4;
  let s = `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="14" fill="#0f766e" stroke="#134e4a" stroke-width="2"/>`;
  s += `<rect x="${bx - 22}" y="${by + 26}" width="70" height="52" rx="4" fill="#cbd5e1" stroke="#475569"/><text x="${bx + 13}" y="${by + 56}" font-family="${FONT}" font-size="11" text-anchor="middle" fill="#0f172a">USB</text>`;
  s += `<rect x="${bx - 14}" y="${by + 176}" width="64" height="56" rx="4" fill="#1e293b"/><text x="${bx + 18}" y="${by + 208}" font-family="${FONT}" font-size="10" text-anchor="middle" fill="#e2e8f0">DC jack</text>`;
  s += `<rect x="${bx + 250}" y="${by + 120}" width="250" height="44" rx="3" fill="#1e293b"/><text x="${bx + 375}" y="${by + 146}" font-family="${FONT}" font-size="12" font-weight="700" text-anchor="middle" fill="#e2e8f0">ATmega328P</text>`;
  s += `<text x="${bx + 160}" y="${by + 150}" font-family="${FONT}" font-size="15" font-weight="700" text-anchor="middle" fill="#ecfdf5">UNO R3</text>`;
  s += `<rect x="${bx + 520}" y="${by + 112}" width="26" height="40" rx="3" fill="#1e293b"/><text x="${bx + 533}" y="${by + 170}" font-family="${FONT}" font-size="9" text-anchor="middle" fill="#ecfdf5">ICSP</text>`;
  // Digital header along the top: 10 pins (SCL to D8) then a gap, then 8 pins (D7 to D0).
  const dx = (i) => bx + 150 + i * pitch * 0.86 + (i >= 10 ? 14 : 0);
  HEADERS.digital.forEach((p, i) => {
    const x = dx(i), y = by + 14, pin = ALL_PINS.find((q) => q.hdr === 'digital' && q.pos === i + 1), r = RATINGS[pinRating(pin)];
    s += `<rect x="${x - 9}" y="${y - 9}" width="18" height="18" rx="2" fill="#111827"/><circle cx="${x}" cy="${y}" r="5.5" fill="${r.color}" stroke="#f8fafc" stroke-width="1.2"/>`;
    const x0 = io(pin.io), tag = x0 ? [x0.pwm ? '~' : '', x0.uart || '', x0.int || ''].filter(Boolean).join(' ') : '';
    s += `<text transform="translate(${x + 4} ${by - 6}) rotate(-60)" font-family="${FONT}" font-size="11.5" font-weight="700" fill="#0f172a">${esc(p.name)}${tag ? ` <tspan font-weight="400" fill="#475569">${esc(tag)}</tspan>` : ''}</text>`;
  });
  // Power and analog headers along the bottom.
  const px = (i) => bx + 200 + i * pitch * 0.86, ax = (i) => bx + 410 + i * pitch * 0.86;
  [['power', px], ['analog', ax]].forEach(([h, fx]) => HEADERS[h].forEach((p, i) => {
    const x = fx(i), y = by + bh - 14, pin = ALL_PINS.find((q) => q.hdr === h && q.pos === i + 1), r = RATINGS[pinRating(pin)];
    s += `<rect x="${x - 9}" y="${y - 9}" width="18" height="18" rx="2" fill="#111827"/><circle cx="${x}" cy="${y}" r="5.5" fill="${r.color}" stroke="#f8fafc" stroke-width="1.2"/>`;
    const x0 = io(pin.io), tag = x0 && x0.i2c ? x0.i2c : '';
    s += `<text transform="translate(${x - 4} ${by + bh + 8}) rotate(60)" font-family="${FONT}" font-size="11.5" font-weight="700" fill="#0f172a">${esc(p.name)}${tag ? ` <tspan font-weight="400" fill="#475569">${tag}</tspan>` : ''}</text>`;
  }));
  s += `<text x="${px(0)}" y="${by + bh - 32}" font-family="${FONT}" font-size="10" fill="#ecfdf5">POWER</text><text x="${ax(0)}" y="${by + bh - 32}" font-family="${FONT}" font-size="10" fill="#ecfdf5">ANALOG IN</text><text x="${dx(4)}" y="${by + 40}" font-family="${FONT}" font-size="10" fill="#ecfdf5">DIGITAL (PWM ~)</text>`;
  Object.values(RATINGS).forEach((k, i) => { const kx = 40 + i * 160, ky = H - 14; s += `<circle cx="${kx}" cy="${ky - 4}" r="6" fill="${k.color}"/><text x="${kx + 10}" y="${ky}" font-family="${FONT}" font-size="12" fill="#0f172a">${esc(k.name)}</text>`; });
  const label = 'Arduino UNO R3 pinout: digital header along the top, power and analog headers along the bottom, every pin coloured by its job';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title>${s}</svg>`;
}
