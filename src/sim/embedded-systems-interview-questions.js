// Embedded systems interview questions (/tools/embedded-systems-interview-questions/).
// The formulas the model answers quote, so every number on the page is computed here: bit masks, struct
// layout, UART baud error, timer and PWM register values, I2C pull-up limits, CAN bit timing, ADC steps,
// RTOS schedulability and battery life. Plain JS, no DOM. Search, filter and hash state live in qalist.js.

// ---------- Bits and bytes (what the C macros in the answers do) ----------
const mask = (bits) => (bits >= 32 ? 0xffffffff : (1 << bits) - 1) >>> 0;
export const setBit = (reg, n, bits = 8) => ((reg | (1 << n)) & mask(bits)) >>> 0;
export const clearBit = (reg, n, bits = 8) => ((reg & ~(1 << n)) & mask(bits)) >>> 0;
export const toggleBit = (reg, n, bits = 8) => ((reg ^ (1 << n)) & mask(bits)) >>> 0;
export const testBit = (reg, n) => (reg >>> n) & 1;
// Write a field: clear the bits under the mask, then OR in the new value shifted into place.
export const writeField = (reg, pos, width, val, bits = 32) => (((reg & ~(mask(width) << pos)) | ((val & mask(width)) << pos)) & mask(bits)) >>> 0;
export const isPow2 = (x) => x > 0 && (x & (x - 1)) === 0;
// Kernighan's loop: each pass clears the lowest set bit.
export function popcount(x) { let c = 0, v = x >>> 0; while (v) { v &= v - 1; c++; } return c; }
export const hex = (v, digits = 2) => '0x' + (v >>> 0).toString(16).toUpperCase().padStart(digits, '0');
export const bin = (v, bits = 8) => (v >>> 0).toString(2).padStart(bits, '0').replace(/(.{4})(?=.)/g, '$1 ');

// Bytes of a value as they sit in memory, lowest address first.
export function memBytes(value, nBytes = 4, little = true) {
  const b = [];
  for (let i = 0; i < nBytes; i++) b.push(Number((BigInt(value) >> BigInt(8 * i)) & 0xffn));
  return little ? b : b.reverse();
}

// C struct layout with natural alignment: each member starts at a multiple of its alignment and the
// total size is rounded up to the largest alignment, so arrays of the struct stay aligned.
export function structLayout(fields) {
  let off = 0, maxAlign = 1;
  const out = [];
  for (const f of fields) {
    const al = f.align ?? f.size;
    off = Math.ceil(off / al) * al;
    out.push({ name: f.name, offset: off, size: f.size });
    off += f.size;
    maxAlign = Math.max(maxAlign, al);
  }
  const size = Math.ceil(off / maxAlign) * maxAlign;
  const used = fields.reduce((s, f) => s + f.size, 0);
  return { fields: out, size, padding: size - used };
}

// Ring buffer with a power of two size: the mask replaces the modulo.
export const ringNext = (i, size) => (i + 1) & (size - 1);

// ---------- Clocks, timers, PWM ----------
// AVR style UART: UBRR = fosc / (16 × baud) − 1 (normal) or fosc / (8 × baud) − 1 (double speed, U2X).
export function avrBaud(fosc, baud, u2x = false) {
  const div = u2x ? 8 : 16;
  const exact = fosc / (div * baud) - 1;
  const ubrr = Math.round(exact);
  const actual = fosc / (div * (ubrr + 1));
  return { exact, ubrr, actual, errPct: (actual / baud - 1) * 100 };
}
// Bytes per second on a UART: 8N1 sends a start bit, 8 data bits and a stop bit, so 10 bits per byte.
export const uartBytesPerSec = (baud, bitsPerFrame = 10) => baud / bitsPerFrame;

// Timer PWM (STM32 style): f_pwm = f_clk / ((PSC + 1) × (ARR + 1)). Pick the number of steps you want
// per period (ARR + 1), then the prescaler that gives that tick rate.
export function timerPwm(fclk, fpwm, steps) {
  const psc = Math.round(fclk / (fpwm * steps)) - 1;
  const arr = steps - 1;
  return { psc, arr, f: pwmFreq(fclk, psc, arr), tick: fclk / (psc + 1) };
}
export const pwmFreq = (fclk, psc, arr) => fclk / ((psc + 1) * (arr + 1));
export const ccrFor = (duty, arr) => Math.round(duty * (arr + 1)); // duty 0 to 1
export const ccrForPulse = (pulseS, tickHz) => Math.round(pulseS * tickHz);
// Input capture: the period is the tick count between two rising edges.
export const captureFreq = (tickHz, ticks) => tickHz / ticks;
// A watchdog that counts down from `reload` at f / prescaler.
export const wdtTimeout = (prescaler, reload, f) => (prescaler * reload) / f;
// Debounce by sampling: a press is accepted after n equal samples taken every `period` seconds.
export const debounceTime = (period, n) => period * n;
// Shift register debouncer, as in the C snippet: history = (history << 1) | raw, pressed when the low
// n bits are all 1 (8 bit history). Returns the sample index at which the press is first accepted, or −1.
export function debounceRun(samples, n = 4) {
  let h = 0;
  const want = mask(n);
  for (let i = 0; i < samples.length; i++) {
    h = ((h << 1) | (samples[i] ? 1 : 0)) & 0xff;
    if ((h & want) === want) return i;
  }
  return -1;
}
export const cyclesToNs = (cycles, f) => (cycles / f) * 1e9;
export const pllOut = (fin, mul, div = 1) => (fin * mul) / div;

// ---------- Buses ----------
// I2C pull-up range (NXP UM10204, TI SLVA689): Rp(min) = (VDD − VOL) / IOL, Rp(max) = tr / (0.8473 × Cb).
// 0.8473 = ln(0.7 / 0.3): the time an RC edge takes to rise from 0.3 VDD to 0.7 VDD.
export const I2C_MODES = {
  standard: { name: 'Standard mode', f: 100e3, tr: 1000e-9, cbMax: 400e-12 },
  fast: { name: 'Fast mode', f: 400e3, tr: 300e-9, cbMax: 400e-12 },
  fastPlus: { name: 'Fast mode Plus', f: 1e6, tr: 120e-9, cbMax: 550e-12 },
};
export const RC_30_70 = Math.log(0.7 / 0.3);
export function i2cPullup({ vdd, cb, mode = 'fast', vol = 0.4, iol = 3e-3 }) {
  const tr = I2C_MODES[mode].tr;
  return { min: (vdd - vol) / iol, max: tr / (RC_30_70 * cb), tr };
}
// The rise time a given pull-up and bus capacitance give (0.3 VDD to 0.7 VDD).
export const i2cRise = (rp, cb) => RC_30_70 * rp * cb;
// 7 bit address to the first byte on the bus: address in bits 7 to 1, R/W in bit 0 (1 = read).
export const i2cAddrByte = (addr7, read) => ((addr7 << 1) | (read ? 1 : 0)) & 0xff;
// SPI modes: CPOL is the idle clock level, CPHA = 0 samples on the first (leading) edge.
export function spiMode(mode) {
  const cpol = (mode >> 1) & 1, cpha = mode & 1;
  const leading = cpol ? 'falling' : 'rising', trailing = cpol ? 'rising' : 'falling';
  return { mode, cpol, cpha, idle: cpol ? 'high' : 'low', sample: cpha ? trailing : leading, shift: cpha ? leading : trailing };
}
// CAN bit timing: one bit = sync (1 tq) + TSEG1 + TSEG2 time quanta; tq = BRP / f_clk.
export function canBit({ fclk, brp, tseg1, tseg2 }) {
  const tq = brp / fclk, nTq = 1 + tseg1 + tseg2;
  return { tq, nTq, bitrate: 1 / (tq * nTq), samplePct: ((1 + tseg1) / nTq) * 100 };
}
// Arbitration: every node sends its ID MSB first; a dominant 0 overwrites a recessive 1, so the lowest ID wins.
export function canArbitrate(ids, bits = 11) {
  let alive = [...ids];
  for (let b = bits - 1; b >= 0 && alive.length > 1; b--) {
    const bus = alive.some((id) => !((id >> b) & 1)) ? 0 : 1; // wired AND
    alive = alive.filter((id) => ((id >> b) & 1) === bus);
  }
  return alive[0];
}
export const parallel = (...r) => 1 / r.reduce((s, x) => s + 1 / x, 0);

// ---------- Converters and power ----------
export const adcLsb = (vref, bits) => vref / 2 ** bits;
export const adcVolts = (code, vref, bits) => (code * vref) / 2 ** bits;
export const adcCode = (v, vref, bits) => Math.min(2 ** bits - 1, Math.floor((v / vref) * 2 ** bits));
// Each extra bit of resolution by oversampling and decimation needs 4 times the samples.
export const oversamples = (extraBits) => 4 ** extraBits;
// Average current of a device that wakes for tOn every period, sleeping the rest.
export const avgCurrent = (iOn, tOn, period, iSleep) => (iOn * tOn + iSleep * (period - tOn)) / period;
export const batteryHours = (mAh, avg_mA) => mAh / avg_mA;
// PWM used as a DAC through an RC filter.
export const rcCutoff = (r, c) => 1 / (2 * Math.PI * r * c);

// ---------- RTOS ----------
export const utilisation = (tasks) => tasks.reduce((s, t) => s + t.c / t.t, 0);
// Liu and Layland bound for rate monotonic scheduling: n tasks always meet deadlines if U ≤ n(2^(1/n) − 1).
export const rmBound = (n) => n * (2 ** (1 / n) - 1);
// Exact check by response time analysis: R = C + Σ ceil(R / Tj) Cj over higher priority tasks.
export function responseTimes(tasks) {
  const sorted = [...tasks].sort((a, b) => a.t - b.t);
  return sorted.map((task, i) => {
    let r = task.c, prev = -1;
    while (r !== prev && r <= task.t) { prev = r; r = task.c + sorted.slice(0, i).reduce((s, h) => s + Math.ceil(prev / h.t) * h.c, 0); }
    return { ...task, r, ok: r <= task.t };
  });
}

// ---------- Cortex-M memory map ----------
// Bit-band alias (Cortex-M3 and M4): alias = alias base + byte offset × 32 + bit × 4.
export function bitband(addr, bit) {
  const sram = addr >= 0x20000000 && addr < 0x20100000, per = addr >= 0x40000000 && addr < 0x40100000;
  if (!sram && !per) return null;
  const base = sram ? 0x20000000 : 0x40000000, alias = sram ? 0x22000000 : 0x42000000;
  return (alias + (addr - base) * 32 + bit * 4) >>> 0;
}

// Short number text: 4 significant figures, no trailing zeros, typographic minus.
export const num = (v, sig = 4) => {
  if (!Number.isFinite(v)) throw new Error(`num: not a finite number (${v})`);
  return String(Number(v.toPrecision(sig))).replace(/^-/, '−');
};
