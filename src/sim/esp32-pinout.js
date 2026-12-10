// ESP32 pinout (/tools/esp32-pinout/): the two 19 pin headers of the ESP32-DevKitC V4 (ESP32-WROOM-32), copied from the
// Espressif board user guide header tables, with each GPIO's ADC channel, touch channel and RTC GPIO number from the
// ESP-IDF GPIO summary table, the strapping pins and their reset pulls from the ESP Hardware Design Guidelines and the
// esptool boot mode page, and the ADC attenuation ranges from the ESP-IDF ADC page. Adds a safe to use rating with a
// reason for every GPIO, capability filters, a "find me a pin" picker, an ADC divider and attenuation helper, URL hash
// state and the printable board drawing. Plain JS, no DOM, shared with the page, the PDF and scripts/test-sims.mjs.

// ---------- Sources (all Espressif) ----------
export const SOURCES = {
  board: { name: 'ESP32-DevKitC V4 user guide', url: 'https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32/esp32-devkitc/user_guide.html' },
  gpio: { name: 'ESP-IDF GPIO and RTC GPIO reference', url: 'https://docs.espressif.com/projects/esp-idf/en/v6.1/esp32/api-reference/peripherals/gpio.html' },
  hw: { name: 'ESP Hardware Design Guidelines for the ESP32', url: 'https://docs.espressif.com/projects/esp-hardware-design-guidelines/en/latest/esp32/esp-hardware-design-guidelines-en-master-esp32.pdf' },
  boot: { name: 'esptool boot mode selection page', url: 'https://docs.espressif.com/projects/esptool/en/latest/esp32/advanced-topics/boot-mode-selection.html' },
  adc: { name: 'ESP-IDF ADC reference for the ESP32', url: 'https://docs.espressif.com/projects/esp-idf/en/v4.4.8/esp32/api-reference/peripherals/adc.html' },
  dac: { name: 'ESP-IDF DAC reference for the ESP32', url: 'https://docs.espressif.com/projects/esp-idf/en/v4.4.8/esp32/api-reference/peripherals/dac.html' },
  i2c: { name: 'ESP-IDF I2C reference for the ESP32', url: 'https://docs.espressif.com/projects/esp-idf/en/v4.4.8/esp32/api-reference/peripherals/i2c.html' },
};

// ---------- Header pins, exactly as the DevKitC V4 user guide lists them ----------
// [name, type, function]. Type: P power, I input, I/O input and output, G ground.
const J2_ROWS = [
  ['3V3', 'P', '3.3 V power supply'],
  ['EN', 'I', 'CHIP_PU, Reset'],
  ['VP', 'I', 'GPIO36, ADC1_CH0, S_VP'],
  ['VN', 'I', 'GPIO39, ADC1_CH3, S_VN'],
  ['IO34', 'I', 'GPIO34, ADC1_CH6, VDET_1'],
  ['IO35', 'I', 'GPIO35, ADC1_CH7, VDET_2'],
  ['IO32', 'I/O', 'GPIO32, ADC1_CH4, TOUCH_CH9, XTAL_32K_P'],
  ['IO33', 'I/O', 'GPIO33, ADC1_CH5, TOUCH_CH8, XTAL_32K_N'],
  ['IO25', 'I/O', 'GPIO25, ADC2_CH8, DAC_1'],
  ['IO26', 'I/O', 'GPIO26, ADC2_CH9, DAC_2'],
  ['IO27', 'I/O', 'GPIO27, ADC2_CH7, TOUCH_CH7'],
  ['IO14', 'I/O', 'GPIO14, ADC2_CH6, TOUCH_CH6, MTMS'],
  ['IO12', 'I/O', 'GPIO12, ADC2_CH5, TOUCH_CH5, MTDI'],
  ['GND', 'G', 'Ground'],
  ['IO13', 'I/O', 'GPIO13, ADC2_CH4, TOUCH_CH4, MTCK'],
  ['D2', 'I/O', 'GPIO9, D2'],
  ['D3', 'I/O', 'GPIO10, D3'],
  ['CMD', 'I/O', 'GPIO11, CMD'],
  ['5V', 'P', '5 V power supply'],
];
const J3_ROWS = [
  ['GND', 'G', 'Ground'],
  ['IO23', 'I/O', 'GPIO23'],
  ['IO22', 'I/O', 'GPIO22'],
  ['TX', 'I/O', 'GPIO1, U0TXD'],
  ['RX', 'I/O', 'GPIO3, U0RXD'],
  ['IO21', 'I/O', 'GPIO21'],
  ['GND', 'G', 'Ground'],
  ['IO19', 'I/O', 'GPIO19'],
  ['IO18', 'I/O', 'GPIO18'],
  ['IO5', 'I/O', 'GPIO5'],
  ['IO17', 'I/O', 'GPIO17'],
  ['IO16', 'I/O', 'GPIO16'],
  ['IO4', 'I/O', 'GPIO4, ADC2_CH0, TOUCH_CH0'],
  ['IO0', 'I/O', 'GPIO0, ADC2_CH1, TOUCH_CH1, Boot'],
  ['IO2', 'I/O', 'GPIO2, ADC2_CH2, TOUCH_CH2'],
  ['IO15', 'I/O', 'GPIO15, ADC2_CH3, TOUCH_CH3, MTDO'],
  ['D1', 'I/O', 'GPIO8, D1'],
  ['D0', 'I/O', 'GPIO7, D0'],
  ['CLK', 'I/O', 'GPIO6, CLK'],
];
const gpioOf = (fn) => { const m = /^GPIO(\d+)\b/.exec(fn); return m ? Number(m[1]) : null; };
const mk = (hdr, rows) => rows.map(([name, type, fn], i) => ({ hdr, no: i + 1, name, type, fn, gpio: gpioOf(fn), id: `${hdr}-${i + 1}` }));
export const HEADERS = { J2: mk('J2', J2_ROWS), J3: mk('J3', J3_ROWS) };
export const ALL_PINS = [...HEADERS.J2, ...HEADERS.J3];
export const TYPE_NAMES = { P: 'Power', I: 'Input', 'I/O': 'Input and output', G: 'Ground' };

// ---------- GPIO capabilities (ESP-IDF GPIO summary table) ----------
// adc, rtc: from the ESP-IDF table. touch: TOUCH_CHn from the board guide (the design guidelines list the same pads).
const ADC = { 0: 'ADC2_CH1', 2: 'ADC2_CH2', 4: 'ADC2_CH0', 12: 'ADC2_CH5', 13: 'ADC2_CH4', 14: 'ADC2_CH6', 15: 'ADC2_CH3', 25: 'ADC2_CH8', 26: 'ADC2_CH9', 27: 'ADC2_CH7',
  32: 'ADC1_CH4', 33: 'ADC1_CH5', 34: 'ADC1_CH6', 35: 'ADC1_CH7', 36: 'ADC1_CH0', 37: 'ADC1_CH1', 38: 'ADC1_CH2', 39: 'ADC1_CH3' };
const RTC = { 0: 11, 2: 12, 4: 10, 12: 15, 13: 14, 14: 16, 15: 13, 25: 6, 26: 7, 27: 17, 32: 9, 33: 8, 34: 4, 35: 5, 36: 0, 37: 1, 38: 2, 39: 3 };
const TOUCH = { 4: 0, 0: 1, 2: 2, 15: 3, 13: 4, 12: 5, 14: 6, 27: 7, 33: 8, 32: 9 };
const DAC = { 25: 'DAC_1', 26: 'DAC_2' };
const JTAG = { 12: 'MTDI', 13: 'MTCK', 14: 'MTMS', 15: 'MTDO' };
// Strapping pins: reset pull from the design guidelines (Table 8), effect from the esptool page and the guidelines.
export const STRAPS = {
  0: { pull: 'weak pull-up', sets: 'Boot mode', effect: 'Low at reset starts the serial bootloader (download mode). High, or left open thanks to the pull-up, runs the program in flash.' },
  2: { pull: 'weak pull-down', sets: 'Boot mode', effect: 'Must be low or left open to enter the serial bootloader. Ignored in a normal boot (GPIO0 high).' },
  5: { pull: 'weak pull-down', sets: 'Strapping pin', effect: 'Read at reset as a strapping pin. Do not hold it at a strong level while the chip resets.' },
  12: { pull: 'weak pull-down', sets: 'Flash voltage (VDD_SDIO)', effect: 'Low (the default) gives 3.3 V flash. High selects 1.8 V, and with the 3.3 V flash of a WROOM-32 that can stop flashing or booting.' },
  15: { pull: 'weak pull-up', sets: 'Boot messages', effect: 'Low at reset silences the boot messages that the ROM bootloader prints. High, the default, prints them.' },
};
export const RATINGS = {
  safe: { name: 'Safe to use', color: '#059669', tint: '#ecfdf5' },
  input: { name: 'Input only', color: '#2563eb', tint: '#eff6ff' },
  caution: { name: 'Use with care', color: '#d97706', tint: '#fffbeb' },
  avoid: { name: 'Do not use', color: '#be123c', tint: '#fff1f2' },
  power: { name: 'Power or control', color: '#475569', tint: '#f1f5f9' },
};

function rate(g) {
  if (g >= 6 && g <= 11) return ['avoid', 'Wired to the SPI flash inside the WROOM-32 module. Using it can break access to the flash.'];
  if (g >= 34) return ['input', 'Input only. No output driver and no internal pull-up or pull-down, so add an external resistor for buttons.'];
  if (STRAPS[g]) return ['caution', `Strapping pin: ${STRAPS[g].effect}`];
  if (g === 1 || g === 3) return ['caution', `UART0 ${g === 1 ? 'TX' : 'RX'}, used for flashing and for the serial monitor. Free it only if you need no serial output.`];
  if (g === 16 || g === 17) return ['safe', 'Free on WROOM-32 boards. Boards with a WROVER module keep it for internal use.'];
  if (JTAG[g]) return ['safe', `Free for general use. It is also the JTAG ${JTAG[g]} line if you debug over JTAG.`];
  return ['safe', 'Free for general use, with no boot role.'];
}

// One record per GPIO that reaches a header.
export const GPIOS = ALL_PINS.filter((p) => p.gpio !== null).map((p) => {
  const g = p.gpio, [rating, why] = rate(g);
  const adc = ADC[g] || '';
  return {
    gpio: g, hdr: p.hdr, no: p.no, label: p.name, fn: p.fn,
    adc, adcUnit: adc ? Number(adc[3]) : 0, rtc: RTC[g] !== undefined ? `RTC_GPIO${RTC[g]}` : '',
    touch: TOUCH[g] !== undefined ? `TOUCH_CH${TOUCH[g]}` : '', dac: DAC[g] || '', jtag: JTAG[g] || '',
    strap: !!STRAPS[g], inputOnly: g >= 34, flash: g >= 6 && g <= 11, uart0: g === 1 ? 'U0TXD' : g === 3 ? 'U0RXD' : '',
    output: g < 34, rating, why,
    extra: g === 36 || g === 39 ? 'Do not use its interrupt with the ADC, or with Wi-Fi and Bluetooth in sleep mode.' : '',
  };
}).sort((a, b) => a.gpio - b.gpio);
export const gpio = (n) => GPIOS.find((x) => x.gpio === Number(n)) || null;
export const pinById = (id) => ALL_PINS.find((p) => p.id === String(id || '').toUpperCase()) || null;
// The rating of any header pin, power pins included.
export const pinRating = (p) => (p.gpio === null ? 'power' : gpio(p.gpio).rating);

// Everything the function card shows for one header pin: [label, value] rows, the rating and the reason.
export function pinInfo(p) {
  if (!p) return null;
  const where = `${p.hdr} pin ${p.no}`;
  if (p.gpio === null) {
    const why = p.type === 'G' ? 'Ground. Join it to the ground of every circuit you connect.' : p.name === 'EN' ? 'Chip enable (CHIP_PU). Pulling it low resets the ESP32; the EN button does the same.' : `Power pin. Feed the board from only one of USB, the 5V pin or the 3V3 pin at a time.`;
    return { title: p.name, where, rating: 'power', why, rows: [['Function', p.fn], ['Type', TYPE_NAMES[p.type]]] };
  }
  const x = gpio(p.gpio), rows = [['Function', p.fn], ['Direction', x.inputOnly ? 'Input only' : 'Input and output']];
  if (x.adc) rows.push(['ADC', `${x.adc}${x.adcUnit === 2 ? ' (not while Wi-Fi runs)' : ''}`]);
  if (x.touch) rows.push(['Touch', x.touch]);
  if (x.dac) rows.push(['DAC', `${x.dac}, 8 bit`]);
  if (x.rtc) rows.push(['RTC', `${x.rtc}, works in deep sleep`]);
  if (x.strap) rows.push(['At reset', `${STRAPS[x.gpio].pull}, sets ${STRAPS[x.gpio].sets.toLowerCase()}`]);
  if (x.jtag) rows.push(['JTAG', x.jtag]);
  if (x.uart0) rows.push(['UART0', x.uart0]);
  if (x.extra) rows.push(['Note', x.extra]);
  return { title: `GPIO${x.gpio}`, where, label: p.name, rating: x.rating, why: x.why, rows };
}

// ---------- Filters ----------
export const FILTERS = [
  { id: 'safe', name: 'Safe GPIO', test: (x) => x.rating === 'safe' },
  { id: 'adc1', name: 'ADC1', test: (x) => x.adcUnit === 1 },
  { id: 'adc2', name: 'ADC2', test: (x) => x.adcUnit === 2 },
  { id: 'touch', name: 'Touch', test: (x) => !!x.touch },
  { id: 'rtc', name: 'RTC GPIO', test: (x) => !!x.rtc },
  { id: 'dac', name: 'DAC', test: (x) => !!x.dac },
  { id: 'strap', name: 'Strapping', test: (x) => x.strap },
  { id: 'input', name: 'Input only', test: (x) => x.inputOnly },
  { id: 'flash', name: 'Flash pins', test: (x) => x.flash },
  { id: 'uart', name: 'UART0', test: (x) => !!x.uart0 },
];
export const filterById = (id) => FILTERS.find((f) => f.id === id) || null;
export const filterGpios = (id) => { const f = filterById(id); return f ? GPIOS.filter(f.test).map((x) => x.gpio) : []; };
// Header pin ids lit up by a filter.
export const filterPins = (id) => { const set = new Set(filterGpios(id)); return ALL_PINS.filter((p) => p.gpio !== null && set.has(p.gpio)).map((p) => p.id); };

// ---------- Pin picker ----------
// Plain pins first: fewer extra functions means fewer clashes later. GPIO16 and 17 go after the other plain pins
// because WROVER boards keep them.
const busy = (x) => [x.adc, x.touch, x.dac, x.rtc, x.jtag].filter(Boolean).length + (x.gpio === 16 || x.gpio === 17 ? 0.5 : 0);
const byPlain = (a, b) => busy(a) - busy(b) || a.gpio - b.gpio;
export const NEEDS = [
  { id: 'analog', name: 'Analog input', wifi: true },
  { id: 'output', name: 'Digital output or PWM', wifi: false },
  { id: 'input', name: 'Button or digital input', wifi: false },
  { id: 'touch', name: 'Touch pad', wifi: false },
  { id: 'i2c', name: 'I2C SDA and SCL', wifi: false },
  { id: 'dac', name: 'Analog output (DAC)', wifi: false },
  { id: 'wake', name: 'Wake from deep sleep', wifi: false },
];
export const needById = (id) => NEEDS.find((n) => n.id === id) || null;
// Returns { need, pins: [{ gpio, label, hdr, no, note }], tip } or null for an unknown need.
export function pick(need, { wifi = true } = {}) {
  const n = needById(need);
  if (!n) return null;
  const ok = GPIOS.filter((x) => !x.flash && !x.uart0);
  let list = [], tip = '';
  if (need === 'analog') {
    // ADC1 always; ADC2 only with Wi-Fi off, and never on a strapping pin.
    const a1 = ok.filter((x) => x.adcUnit === 1).sort((a, b) => (a.inputOnly - b.inputOnly) || a.gpio - b.gpio);
    const a2 = wifi ? [] : ok.filter((x) => x.adcUnit === 2 && x.rating === 'safe').sort(byPlain);
    list = [...a1, ...a2].map((x) => ({ x, note: `${x.adc}${x.extra ? '. ' + x.extra : ''}` }));
    tip = wifi ? 'Wi-Fi is on, so only ADC1 pins are listed. ADC2 cannot read while Wi-Fi is running.' : 'Wi-Fi is off, so ADC2 pins join the list after ADC1.';
  } else if (need === 'output' || need === 'i2c') {
    list = ok.filter((x) => x.output && x.rating === 'safe').sort(byPlain).map((x) => ({ x, note: busy(x) >= 1 ? `also ${[x.adc, x.touch, x.dac].filter(Boolean).join(', ') || x.rtc}` : 'plain GPIO' }));
    tip = need === 'i2c' ? 'Pick any two of these for SDA and SCL in software. Add external pull-ups of 2 to 5 kΩ: the internal ones are tens of kΩ, too weak for I2C.' : 'Any of these can drive an LED, a transistor or a PWM signal from the LEDC peripheral.';
  } else if (need === 'input') {
    const io = ok.filter((x) => x.output && x.rating === 'safe').sort(byPlain).map((x) => ({ x, note: 'internal pull-up available' }));
    const gi = ok.filter((x) => x.inputOnly).sort((a, b) => a.gpio - b.gpio).map((x) => ({ x, note: 'input only, add an external pull-up or pull-down' }));
    list = [...io, ...gi];
    tip = 'GPIO34 to 39 make good button inputs too, but they have no internal pull resistors.';
  } else if (need === 'touch') {
    list = ok.filter((x) => x.touch && !x.strap).sort((a, b) => a.gpio - b.gpio).map((x) => ({ x, note: x.touch }));
    tip = 'GPIO0, 2, 12 and 15 also have touch channels, but they are strapping pins, so they are left out.';
  } else if (need === 'dac') {
    list = ok.filter((x) => x.dac).map((x) => ({ x, note: `${x.dac}, 8 bit` }));
    tip = 'The ESP32 has two 8 bit DAC channels. Code 255 gives the RTC supply voltage.';
  } else if (need === 'wake') {
    list = ok.filter((x) => x.rtc && !x.strap).sort((a, b) => a.gpio - b.gpio).map((x) => ({ x, note: x.rtc }));
    tip = 'RTC GPIO functions stay available in deep sleep, so a wake signal goes to one of these. Strapping pins are left out.';
  }
  return { need: n, wifi: need === 'analog' ? !!wifi : null, pins: list.map(({ x, note }) => ({ gpio: x.gpio, label: x.label, hdr: x.hdr, no: x.no, note })), tip };
}

// ---------- ADC helpers (ESP-IDF ADC page, ESP32) ----------
// Measurable input range for each attenuation, in mV. Raw readings are 12 bit, 0 to 4095.
export const ATTEN = [
  { db: 0, name: 'ADC_ATTEN_DB_0', lo: 100, hi: 950 },
  { db: 2.5, name: 'ADC_ATTEN_DB_2_5', lo: 100, hi: 1250 },
  { db: 6, name: 'ADC_ATTEN_DB_6', lo: 150, hi: 1750 },
  { db: 12, name: 'ADC_ATTEN_DB_12', lo: 150, hi: 2450 },
];
export const ADC_MAX_RAW = 4095;
// The smallest attenuation whose range still reaches vMax (mV). Smaller ranges spread the 4096 codes over fewer mV.
export function bestAtten(vMaxmV) {
  if (!Number.isFinite(vMaxmV) || vMaxmV <= 0) return null;
  return ATTEN.find((a) => vMaxmV <= a.hi) || null;
}
// Unloaded divider: Rtop from the signal to the pin, Rbot from the pin to ground. Volts and ohms.
export function divider(vin, rTop, rBot) {
  if (!(Number.isFinite(vin) && vin > 0 && rTop > 0 && rBot > 0 && Number.isFinite(rTop) && Number.isFinite(rBot))) return null;
  const vout = (vin * rBot) / (rTop + rBot);
  return { vout, ratio: rBot / (rTop + rBot), current: vin / (rTop + rBot), atten: bestAtten(vout * 1000) };
}

// ---------- Hash state ----------
// gpio: a GPIO number on the headers. pin: a power or ground pin id such as J2-1 (GPIO pins go by their number).
const FILTER_IDS = FILTERS.map((f) => f.id);
export function parseHash(h = '') {
  const p = new URLSearchParams(String(h).replace(/^#/, ''));
  const g = p.get('gpio'), f = p.get('f') || '', need = p.get('need') || '', pp = pinById(p.get('pin'));
  const gp = g !== null && /^\d{1,2}$/.test(g) && gpio(g) ? Number(g) : null;
  return { gpio: gp, pin: gp === null && pp && pp.gpio === null ? pp.id : '', f: FILTER_IDS.includes(f) ? f : '', need: needById(need) ? need : '', wifi: p.get('wifi') !== '0' };
}
export function makeHash({ gpio: g = null, pin = '', f = '', need = '', wifi = true } = {}) {
  const p = new URLSearchParams(), pp = pinById(pin);
  if (g !== null && gpio(g)) p.set('gpio', String(g));
  else if (pp && pp.gpio === null) p.set('pin', pp.id);
  if (FILTER_IDS.includes(f)) p.set('f', f);
  if (needById(need)) { p.set('need', need); if (need === 'analog' && !wifi) p.set('wifi', '0'); }
  return p.toString();
}
// The header pin a state points at, or null.
export const selectedPin = (st) => (st.gpio !== null && gpio(st.gpio) ? ALL_PINS.find((p) => p.gpio === st.gpio) : pinById(st.pin));

// ---------- Board drawing (printable) ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const FONT = 'Arial, Helvetica, sans-serif';
export const BOARD = { W: 640, top: 92, pitch: 26, bx: 220, bw: 200 };
export const boardHeight = () => BOARD.top + 18 * BOARD.pitch + 74;
export function pinPos(p) {
  const left = p.hdr === 'J2';
  return { x: left ? BOARD.bx + 16 : BOARD.bx + BOARD.bw - 16, y: BOARD.top + (p.no - 1) * BOARD.pitch, left };
}
const tags = (p) => {
  if (p.gpio === null) return '';
  const x = gpio(p.gpio);
  return [x.adc, x.touch && x.touch.replace('TOUCH_CH', 'T'), x.dac, x.strap ? 'strap' : '', x.inputOnly ? 'in only' : '', x.flash ? 'flash' : '', x.uart0].filter(Boolean).join(' · ');
};
export function svg() {
  const { W, top, pitch, bx, bw } = BOARD, H = boardHeight(), y0 = top - 52, y1 = top + 18 * pitch + 30;
  let s = `<rect x="${bx}" y="${y0}" width="${bw}" height="${y1 - y0}" rx="10" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>`;
  s += `<rect x="${bx + 52}" y="${y0 + 10}" width="${bw - 104}" height="${top - y0 + 4 * pitch}" rx="4" fill="#cbd5e1" stroke="#475569" stroke-width="1.5"/>`;
  s += `<text x="${bx + bw / 2}" y="${y0 + 34}" font-family="${FONT}" font-size="13" font-weight="700" text-anchor="middle" fill="#0f172a">ESP32</text>`;
  s += `<text x="${bx + bw / 2}" y="${y0 + 52}" font-family="${FONT}" font-size="12" text-anchor="middle" fill="#0f172a">WROOM-32</text>`;
  s += `<text x="${bx + bw / 2}" y="${y1 - 14}" font-family="${FONT}" font-size="12" text-anchor="middle" fill="#e2e8f0">DevKitC V4</text>`;
  s += `<text x="${bx + 16}" y="${y0 - 8}" font-family="${FONT}" font-size="13" font-weight="700" text-anchor="middle" fill="#0f172a">J2</text>`;
  s += `<text x="${bx + bw - 16}" y="${y0 - 8}" font-family="${FONT}" font-size="13" font-weight="700" text-anchor="middle" fill="#0f172a">J3</text>`;
  for (const p of ALL_PINS) {
    const { x, y, left } = pinPos(p), r = RATINGS[pinRating(p)];
    s += `<circle cx="${x}" cy="${y}" r="7" fill="${r.color}" stroke="#f8fafc" stroke-width="1.5"/>`;
    s += `<text x="${left ? x + 14 : x - 14}" y="${y + 4}" font-family="${FONT}" font-size="10" text-anchor="${left ? 'start' : 'end'}" fill="#94a3b8">${p.no}</text>`;
    const lx = left ? bx - 8 : bx + bw + 8, a = left ? 'end' : 'start';
    s += `<text x="${lx}" y="${y + 1}" font-family="${FONT}" font-size="13" font-weight="700" text-anchor="${a}" fill="#0f172a">${esc(p.name)}${p.gpio !== null && p.name !== `IO${p.gpio}` ? ` (GPIO${p.gpio})` : ''}</text>`;
    const t = tags(p);
    if (t) s += `<text x="${lx}" y="${y + 12}" font-family="${FONT}" font-size="9.5" text-anchor="${a}" fill="#475569">${esc(t)}</text>`;
  }
  // Colour key under the board.
  const keys = Object.values(RATINGS);
  keys.forEach((k, i) => {
    const kx = 30 + i * 122, ky = H - 22;
    s += `<circle cx="${kx}" cy="${ky - 4}" r="6" fill="${k.color}"/><text x="${kx + 10}" y="${ky}" font-family="${FONT}" font-size="11.5" fill="#0f172a">${esc(k.name)}</text>`;
  });
  const label = 'ESP32-DevKitC V4 pinout, headers J2 and J3, every pin coloured by how safe it is to use';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title>${s}</svg>`;
}
