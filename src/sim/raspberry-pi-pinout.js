// Raspberry Pi pinout (/tools/raspberry-pi-pinout/): the 40 pin GPIO header of every current Raspberry Pi SBC, Zero
// and keyboard computer (B+ and later), with physical pin numbers, logical GPIO (BCM) numbers, pin types and the typical
// functions from the official Raspberry Pi documentation ("40-pin GPIO header", raspberry-pi.html#gpio, read from its
// source file documentation/asciidoc/computers/raspberry-pi/gpio-on-raspberry-pi.adoc in github.com/raspberrypi/
// documentation, master branch, 12 Dec 2026). SPI0 and SPI1 pin maps come from the SPI section of the same docs
// (spi-bus-on-raspberry-pi.adoc), the primary UART pins and UART by model from the "Configure UARTs" section
// (configuration/interfaces.adoc). pinout.xyz was used only as a cross-check of the 40 pin map. Adds function filters,
// BCM or physical labels, a pin search, a 5 V divider check and an LED current check, URL hash state and the printable
// header drawing. Plain JS, no DOM, shared with the page, the PDF and scripts/test-sims.mjs.

export const SOURCES = {
  gpio: { name: 'Raspberry Pi documentation, 40-pin GPIO header', url: 'https://www.raspberrypi.com/documentation/computers/raspberry-pi.html#gpio' },
  spi: { name: 'Raspberry Pi documentation, SPI pin and GPIO mappings', url: 'https://www.raspberrypi.com/documentation/computers/raspberry-pi.html#spi-overview' },
  uart: { name: 'Raspberry Pi documentation, Configure UARTs', url: 'https://www.raspberrypi.com/documentation/computers/configuration.html#uarts' },
  src: { name: 'Raspberry Pi documentation source on GitHub', url: 'https://github.com/raspberrypi/documentation/blob/master/documentation/asciidoc/computers/raspberry-pi/gpio-on-raspberry-pi.adoc' },
};

// ---------- The 40 pins ----------
// [physical pin, name on the official table, type, typical function from the official table]. Type: 3v3, 5v, gnd,
// gpio, id (the ID EEPROM pins GP0 and GP1). The function text is the official "Typical function" column, shortened.
const ROWS = [
  [1, '3V3', '3v3', 'Power output to attached peripherals at 3.3 V'],
  [2, '5V', '5v', '5 V power output to peripherals, or 5 V input to power the Raspberry Pi (for example through a PoE+ HAT)'],
  [3, 'GP2', 'gpio', 'I2C SDA (Serial Data Line), with a 1.8 kΩ on-board pull-up to 3.3 V'],
  [4, '5V', '5v', '5 V power output to peripherals, or 5 V input to power the Raspberry Pi (for example through a PoE+ HAT)'],
  [5, 'GP3', 'gpio', 'I2C SCL (Serial Clock Line), with a 1.8 kΩ on-board pull-up to 3.3 V'],
  [6, 'GND', 'gnd', 'Ground'],
  [7, 'GP4', 'gpio', 'GPCLK0, clock output'],
  [8, 'GP14', 'gpio', 'UART TXD, sends serial data to a connected device'],
  [9, 'GND', 'gnd', 'Ground'],
  [10, 'GP15', 'gpio', 'UART RXD, receives serial data from a connected device'],
  [11, 'GP17', 'gpio', 'SPI chip enable CE1'],
  [12, 'GP18', 'gpio', 'PCM clock or SPI chip enable CE0'],
  [13, 'GP27', 'gpio', ''],
  [14, 'GND', 'gnd', 'Ground'],
  [15, 'GP22', 'gpio', ''],
  [16, 'GP23', 'gpio', ''],
  [17, '3V3', '3v3', 'Power output to attached peripherals at 3.3 V'],
  [18, 'GP24', 'gpio', ''],
  [19, 'GP10', 'gpio', 'SPI MOSI, sends data from the Raspberry Pi to an SPI device'],
  [20, 'GND', 'gnd', 'Ground'],
  [21, 'GP9', 'gpio', 'SPI MISO, receives data from an SPI device'],
  [22, 'GP25', 'gpio', ''],
  [23, 'GP11', 'gpio', 'SPI SCLK, the clock for SPI'],
  [24, 'GP8', 'gpio', 'SPI chip enable CE0'],
  [25, 'GND', 'gnd', 'Ground'],
  [26, 'GP7', 'gpio', 'SPI chip enable CE1'],
  [27, 'GP0', 'id', 'I2C ID_SD, used to identify a HAT'],
  [28, 'GP1', 'id', 'I2C ID_SC, used to identify a HAT'],
  [29, 'GP5', 'gpio', ''],
  [30, 'GND', 'gnd', 'Ground'],
  [31, 'GP6', 'gpio', ''],
  [32, 'GP12', 'gpio', 'PWM0 output'],
  [33, 'GP13', 'gpio', 'PWM1 output'],
  [34, 'GND', 'gnd', 'Ground'],
  [35, 'GP19', 'gpio', 'PCM frame sync (PCM_FS) or SPI MISO'],
  [36, 'GP16', 'gpio', 'SPI chip enable CE2'],
  [37, 'GP26', 'gpio', ''],
  [38, 'GP20', 'gpio', 'PCM_DIN, audio data in'],
  [39, 'GND', 'gnd', 'Ground'],
  [40, 'GP21', 'gpio', 'PCM_DOUT, audio data out'],
];

// ---------- Bus and function assignments ----------
// [group id, signal, GPIO]. I2C, UART, PWM, PCM, GPCLK and ID EEPROM from the 40-pin header table; SPI0 and SPI1 from
// the SPI pin and GPIO mappings (SPI0 on GPIO 7 to 11, SPI1 on GPIO 16 to 21).
const FN = [
  ['i2c', 'SDA', 2], ['i2c', 'SCL', 3],
  ['spi0', 'MOSI', 10], ['spi0', 'MISO', 9], ['spi0', 'SCLK', 11], ['spi0', 'CE0', 8], ['spi0', 'CE1', 7],
  ['spi1', 'MOSI', 20], ['spi1', 'MISO', 19], ['spi1', 'SCLK', 21], ['spi1', 'CE0', 18], ['spi1', 'CE1', 17], ['spi1', 'CE2', 16],
  ['uart', 'TXD', 14], ['uart', 'RXD', 15],
  ['pwm', 'PWM0', 12], ['pwm', 'PWM1', 13],
  ['pcm', 'PCM_CLK', 18], ['pcm', 'PCM_FS', 19], ['pcm', 'PCM_DIN', 20], ['pcm', 'PCM_DOUT', 21],
  ['gpclk', 'GPCLK0', 4],
  ['id', 'ID_SD', 0], ['id', 'ID_SC', 1],
];
export const GROUPS = {
  i2c: { name: 'I2C', long: 'I2C bus' },
  spi0: { name: 'SPI0', long: 'SPI0 bus' },
  spi1: { name: 'SPI1', long: 'SPI1 bus' },
  uart: { name: 'UART', long: 'Primary UART' },
  pwm: { name: 'PWM', long: 'Hardware PWM' },
  pcm: { name: 'PCM', long: 'PCM audio' },
  gpclk: { name: 'GPCLK', long: 'Clock output' },
  id: { name: 'ID EEPROM', long: 'HAT ID EEPROM (I2C)' },
};
const fnOf = (g) => FN.filter((f) => f[2] === g).map(([grp, sig]) => ({ grp, sig, label: ['pwm', 'pcm', 'gpclk', 'id'].includes(grp) ? sig : `${GROUPS[grp].name} ${sig}` }));

export const PINS = ROWS.map(([phys, name, type, fn]) => {
  const gpio = name.startsWith('GP') ? Number(name.slice(2)) : null;
  return { phys, name, type, fn, gpio, fns: gpio === null ? [] : fnOf(gpio), side: phys % 2 ? 'odd' : 'even', row: Math.ceil(phys / 2) };
});
export const byPhys = (n) => PINS.find((p) => p.phys === Number(n)) || null;
export const byGpio = (g) => (g === null || g === undefined || g === '' ? null : PINS.find((p) => p.gpio === Number(g)) || null);
export const physOf = (g) => byGpio(g)?.phys ?? null;
export const gpioOf = (n) => byPhys(n)?.gpio ?? null;

// ---------- Kinds (colour key) ----------
// The colour of a pin follows its first job: power, ground, ID EEPROM, then the bus it carries, else plain GPIO.
export const KINDS = {
  v3: { name: '3.3 V power', color: '#d97706' },
  v5: { name: '5 V power', color: '#dc2626' },
  gnd: { name: 'Ground', color: '#334155' },
  i2c: { name: 'I2C', color: '#2563eb' },
  spi: { name: 'SPI', color: '#7c3aed' },
  uart: { name: 'UART', color: '#db2777' },
  pwm: { name: 'PWM', color: '#0891b2' },
  pcm: { name: 'PCM or clock', color: '#65a30d' },
  id: { name: 'ID EEPROM', color: '#92400e' },
  gpio: { name: 'Plain GPIO', color: '#059669' },
};
export function kindOf(p) {
  if (p.type === '3v3') return 'v3';
  if (p.type === '5v') return 'v5';
  if (p.type === 'gnd') return 'gnd';
  if (p.type === 'id') return 'id';
  const g = p.fns.map((f) => f.grp);
  if (g.includes('i2c')) return 'i2c';
  if (g.includes('uart')) return 'uart';
  if (g.includes('pwm')) return 'pwm';
  if (g.includes('spi0') || g.includes('spi1')) return 'spi';
  if (g.includes('pcm') || g.includes('gpclk')) return 'pcm';
  return 'gpio';
}

// ---------- Filters (highlight by function) ----------
export const FILTERS = [
  { id: 'i2c', name: 'I2C', test: (p) => p.fns.some((f) => f.grp === 'i2c') },
  { id: 'spi', name: 'SPI0 and SPI1', test: (p) => p.fns.some((f) => f.grp === 'spi0' || f.grp === 'spi1') },
  { id: 'spi0', name: 'SPI0 only', test: (p) => p.fns.some((f) => f.grp === 'spi0') },
  { id: 'uart', name: 'UART', test: (p) => p.fns.some((f) => f.grp === 'uart') },
  { id: 'pwm', name: 'PWM', test: (p) => p.fns.some((f) => f.grp === 'pwm') },
  { id: 'pcm', name: 'PCM audio', test: (p) => p.fns.some((f) => f.grp === 'pcm') },
  { id: 'power', name: 'Power', test: (p) => p.type === '3v3' || p.type === '5v' },
  { id: 'gnd', name: 'Ground', test: (p) => p.type === 'gnd' },
  { id: 'id', name: 'ID EEPROM', test: (p) => p.type === 'id' },
  { id: 'plain', name: 'Plain GPIO', test: (p) => p.type === 'gpio' && p.fns.length === 0 },
];
export const filterById = (id) => FILTERS.find((f) => f.id === id) || null;
export const filterPins = (id) => { const f = filterById(id); return f ? PINS.filter(f.test).map((p) => p.phys) : []; };

// ---------- Pin card ----------
export function pinInfo(p) {
  if (!p) return null;
  const where = `Physical pin ${p.phys}, ${p.side === 'odd' ? 'inner' : 'outer'} row, row ${p.row} of 20`;
  const rows = [['Physical pin', String(p.phys)]];
  if (p.gpio !== null) rows.push(['GPIO (BCM) number', `GPIO ${p.gpio}, the number you use in code`]);
  rows.push(['Type', { '3v3': 'Power, 3.3 V', '5v': 'Power, 5 V', gnd: 'Ground, 0 V', gpio: 'GPIO, 3.3 V logic', id: 'ID EEPROM, 3.3 V logic' }[p.type]]);
  if (p.fn && p.type !== 'gnd') rows.push(['Typical function', p.fn]);
  p.fns.forEach((f) => rows.push([GROUPS[f.grp].long, f.sig]));
  let warn = '';
  if (p.type === '5v') warn = 'This pin is 5 V. Never wire it to a GPIO pin: the GPIO pins are 3.3 V and are not 5 V tolerant.';
  else if (p.type === 'id') warn = 'Reserved for HAT boards. Leave it free unless you are building a HAT.';
  else if (p.type === 'gpio') warn = p.gpio === 2 || p.gpio === 3 ? 'Has a fixed 1.8 kΩ pull-up to 3.3 V, so it reads high when nothing drives it.' : 'Input high is 3.3 V, never 5 V. Up to 16 mA from one pin, 50 mA from all GPIO pins together.';
  else if (p.type === '3v3') warn = 'For low current peripherals such as sensors.';
  return { title: p.gpio !== null ? `GPIO ${p.gpio}` : p.name, sub: p.gpio !== null ? `Pin ${p.phys} · ${p.name}` : `Pin ${p.phys}`, where, kind: kindOf(p), rows, warn };
}

// ---------- Search: "11", "pin 11", "gpio17", "GP17", "bcm 17", "SDA", "CE0", "ground" ----------
export function find(q) {
  const s = String(q || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!s) return [];
  let m;
  if ((m = s.match(/^(?:pin|physical|phys|p)\s*#?\s*(\d{1,2})$/))) return byPhys(m[1]) ? [byPhys(m[1]).phys] : [];
  if ((m = s.match(/^(?:gpio|gp|bcm|io)\s*#?\s*(\d{1,2})$/))) return byGpio(m[1]) ? [byGpio(m[1]).phys] : [];
  if (/^\d{1,2}$/.test(s)) { const n = Number(s); return [byPhys(n), byGpio(n)].filter(Boolean).map((p) => p.phys).filter((v, i, a) => a.indexOf(v) === i); }
  if (/^(gnd|ground|0 ?v)$/.test(s)) return filterPins('gnd');
  if (/^(3v3|3\.3 ?v?)$/.test(s)) return PINS.filter((p) => p.type === '3v3').map((p) => p.phys);
  if (/^(5v|5 ?v)$/.test(s)) return PINS.filter((p) => p.type === '5v').map((p) => p.phys);
  const t = s.replace(/[^a-z0-9]/g, '');
  if (t.length < 2) return [];
  return PINS.filter((p) => p.fns.some((f) => f.sig.toLowerCase().replace(/[^a-z0-9]/g, '') === t || GROUPS[f.grp].name.toLowerCase().replace(/[^a-z0-9]/g, '') === t)).map((p) => p.phys);
}

// ---------- Electrical limits (official docs) ----------
export const LOGIC_V = 3.3;
export const I_PIN = 0.016, I_TOTAL = 0.05; // 16 mA from one GPIO pin, 50 mA from all GPIO pins combined
export const PULLUP_I2C = 1800; // fixed 1.8 kΩ on GP2 and GP3
// GPIO voltage specifications by SoC family: VIL max, VIH min, VOH min, VOL max, pull-up and pull-down range in kΩ.
export const FAMILIES = [
  { id: 'bcm2837', name: 'Pi Zero, 1, 2, 3 (BCM2835, BCM2836, BCM2837, RP3A0)', short: 'Pi 3 and older', vil: 0.9, vih: 1.6, voh: 3.0, vol: 0.14, pull: '50 to 65 kΩ', drive: '8 mA default, 16 mA maximum' },
  { id: 'bcm2711', name: 'Pi 4 and 400 (BCM2711)', short: 'Pi 4 and 400', vil: 0.8, vih: 2.0, voh: 2.6, vol: 0.4, pull: '33 to 73 kΩ', drive: '4 mA default, 8 mA maximum' },
  { id: 'rp1', name: 'Pi 5, 500 and 500+ (RP1)', short: 'Pi 5, 500, 500+', vil: 0.8, vih: 2.0, voh: 2.9, vol: 0.4, pull: '37 to 86 kΩ up, 35 to 98 kΩ down', drive: '2, 4, 8 or 12 mA settings' },
];
export const familyById = (id) => FAMILIES.find((f) => f.id === id) || null;

// Primary UART on GPIO 14 and 15, by model (Configure UARTs).
export const UART_MODELS = [
  ['Pi Zero, Pi 1 and 2', 'UART0 (PL011)', 'UART1 (mini UART)'],
  ['Pi Zero W and Zero 2 W', 'UART1 (mini UART)', 'UART0, Bluetooth'],
  ['Pi 3 and 4', 'UART1 (mini UART)', 'UART0, Bluetooth'],
  ['Pi 5', 'UART10 on the 3 pin debug header', 'Dedicated UART'],
];

// ---------- 5 V signal into a GPIO: resistor divider check ----------
// Vout = Vin × R2 / (R1 + R2). Safe when Vout stays at or below 3.3 V, and read as high when Vout is at least VIH.
export function divider(vin, r1, r2, fam = 'bcm2711') {
  const f = familyById(fam);
  if (![vin, r1, r2].every(Number.isFinite) || vin <= 0 || r1 < 0 || r2 <= 0 || !f) return null;
  const vout = (vin * r2) / (r1 + r2), i = vin / (r1 + r2);
  const safe = vout <= LOGIC_V + 1e-12, high = vout >= f.vih;
  const verdict = !safe ? `Too high: above 3.3 V, this can damage the GPIO pin` : high ? `Safe, and reads as high on the ${f.short} (needs ${f.vih} V or more)` : `Safe, but below the ${f.vih} V input high level of the ${f.short}, so it may not read as high`;
  return { vout, i, safe, high, ok: safe && high, verdict, vih: f.vih };
}
// R1 for a target output with a given R2: R1 = R2 × (Vin / Vout − 1).
export function r1For(vin, vout, r2) {
  if (![vin, vout, r2].every(Number.isFinite) || vout <= 0 || vout >= vin || r2 <= 0) return null;
  return r2 * (vin / vout - 1);
}

// ---------- LED from a GPIO pin ----------
export function ledCurrent(vf, r, n = 1) {
  if (![vf, r, n].every(Number.isFinite) || r <= 0 || vf < 0 || vf >= LOGIC_V || n < 1 || !Number.isInteger(n)) return null;
  const i = (LOGIC_V - vf) / r, total = i * n;
  const verdict = i > I_PIN ? 'Above the 16 mA a single GPIO pin can supply' : total > I_TOTAL ? `Each pin is fine, but ${n} LEDs together pass the 50 mA total` : 'Within the 16 mA per pin and 50 mA total limits';
  return { i, total, ok: i <= I_PIN && total <= I_TOTAL, verdict };
}

// ---------- Hash state ----------
const FILTER_IDS = FILTERS.map((f) => f.id), LABELS = ['bcm', 'phys', 'both'];
const num = (v, lo, hi) => (v !== null && v !== '' && Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : null);
export function parseHash(h = '') {
  const q = new URLSearchParams(String(h).replace(/^#/, ''));
  const p = byPhys(q.get('pin')), f = q.get('f') || '', lbl = q.get('lbl') || '', fam = q.get('fam') || '';
  return {
    pin: p ? p.phys : 0, f: FILTER_IDS.includes(f) ? f : '', lbl: LABELS.includes(lbl) ? lbl : 'both', fam: familyById(fam) ? fam : 'bcm2711',
    vin: num(q.get('vin'), 0, 24), r1: num(q.get('r1'), 0, 1e7), r2: num(q.get('r2'), 1, 1e7),
  };
}
export function makeHash({ pin = 0, f = '', lbl = 'both', fam = 'bcm2711', vin = null, r1 = null, r2 = null } = {}) {
  const q = new URLSearchParams();
  if (byPhys(pin)) q.set('pin', String(byPhys(pin).phys));
  if (FILTER_IDS.includes(f)) q.set('f', f);
  if (LABELS.includes(lbl) && lbl !== 'both') q.set('lbl', lbl);
  if (familyById(fam) && fam !== 'bcm2711') q.set('fam', fam);
  if (vin !== null && Number.isFinite(vin)) q.set('vin', String(vin));
  if (r1 !== null && Number.isFinite(r1)) q.set('r1', String(r1));
  if (r2 !== null && Number.isFinite(r2)) q.set('r2', String(r2));
  return q.toString();
}

// ---------- Header drawing (printable) ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const FONT = 'Arial, Helvetica, sans-serif';
const tag = (p) => (p.gpio !== null ? `GPIO ${p.gpio}` : p.name);
const fnTag = (p) => p.fns.map((f) => f.label).join(', ');
export function svg() {
  const W = 700, rowH = 22, top = 46, H = top + 20 * rowH + 62, cx = W / 2, hx = cx - 26, hw = 52;
  let s = `<text x="${cx}" y="18" font-family="${FONT}" font-size="12" font-weight="700" text-anchor="middle" fill="#0f172a">Odd pins on the left (inner row), even pins on the right (board edge row). Pin 1 is the square.</text>`;
  s += `<rect x="${hx}" y="${top - 8}" width="${hw}" height="${20 * rowH + 16}" rx="4" fill="#111827"/>`;
  PINS.forEach((p) => {
    const y = top + (p.row - 1) * rowH + rowH / 2 - 3, odd = p.side === 'odd', x = odd ? cx - 12 : cx + 12, k = KINDS[kindOf(p)];
    s += p.phys === 1 ? `<rect x="${x - 7}" y="${y - 7}" width="14" height="14" fill="${k.color}" stroke="#f8fafc" stroke-width="1.2"/>` : `<circle cx="${x}" cy="${y}" r="7" fill="${k.color}" stroke="#f8fafc" stroke-width="1.2"/>`;
    s += `<text x="${x}" y="${y + 3.5}" font-family="${FONT}" font-size="8" font-weight="700" text-anchor="middle" fill="#fff">${p.phys}</text>`;
    const a = odd ? 'end' : 'start', tx = odd ? hx - 8 : hx + hw + 8, ft = fnTag(p);
    const main = `<tspan font-weight="700" fill="#0f172a">${esc(tag(p))}</tspan>`, extra = ft ? `<tspan fill="#475569">${esc(ft)}</tspan>` : '';
    s += `<text x="${tx}" y="${y + 4}" font-family="${FONT}" font-size="11.5" text-anchor="${a}">${odd ? `${extra}${extra ? ' ' : ''}${main}` : `${main}${extra ? ' ' : ''}${extra}`}</text>`;
  });
  const keys = Object.values(KINDS);
  keys.forEach((k, i) => { const col = i % 5, kx = 26 + col * 134, ky = H - 38 + Math.floor(i / 5) * 20; s += `<circle cx="${kx}" cy="${ky - 4}" r="6" fill="${k.color}"/><text x="${kx + 10}" y="${ky}" font-family="${FONT}" font-size="11.5" fill="#0f172a">${esc(k.name)}</text>`; });
  const label = 'Raspberry Pi 40 pin GPIO header: physical pins 1 to 40 in two rows, each labelled with its GPIO number and bus function and coloured by type';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title>${s}</svg>`;
}
