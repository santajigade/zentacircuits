// Figures for the GPIO article. Every number in a label comes from the DC lab engine's GPIO mode (src/sim/dc.js).
// Run: node scripts/figs-gpio.mjs
import { writeFileSync } from 'node:fs';
import { solve, sweep, gpioChip, gpioTheory, GPIO_DEFAULTS } from '../src/sim/dc.js';
import { fmtSI } from '../src/sim/format.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const fmt = (v, u) => fmtSI(v, u).replace(/(\.\d*?)0+ /, '$1 ').replace(/\. /, ' ').replace(/^-/, '−');
const INK = '#0F172A', RED = '#BE123C', BLUE = '#2563EB', GREY = '#475569', GREEN = '#047857';
const svg = (w, h, body) => { const H = h + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const wire = (d, c = INK) => `<path d="${d}" stroke="${c}" stroke-width="2.5" fill="none"/>`;
const resH = (x, y, w = 60) => `<rect x="${x - w / 2}" y="${y - 11}" width="${w}" height="22" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>`;
const resV = (x, y, h = 60) => `<rect x="${x - 11}" y="${y - h / 2}" width="22" height="${h}" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>`;
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="${INK}"/>`;
const t = (x, y, s, { c = INK, a = 'start', sz = 14, w = 400 } = {}) => `<text x="${x}" y="${y}" ${F} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const gnd = (x, y) => `<path d="M${x - 14} ${y}H${x + 14}M${x - 9} ${y + 6}H${x + 9}M${x - 4} ${y + 12}H${x + 4}" stroke="${INK}" stroke-width="2.5"/>`;
const vdd = (x, y, lab = 'VDD') => `<path d="M${x - 14} ${y}H${x + 14}" stroke="${INK}" stroke-width="2.5"/>` + t(x, y - 8, lab, { a: 'middle', sz: 13, w: 600 });
// LED pointing down (anode on top), centre x, y.
const ledV = (x, y) => `<path d="M${x - 13} ${y - 10}H${x + 13}L${x} ${y + 10}Z" fill="#FECDD3" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M${x - 13} ${y + 10}H${x + 13}" stroke="${INK}" stroke-width="2.5"/><path d="M${x + 17} ${y - 2}l9 -7M${x + 17} ${y + 7}l9 -7" stroke="${RED}" stroke-width="2"/>`;
// Switch, vertical between y1 and y2 (open).
const swV = (x, y1, y2) => { const a = (y1 + y2) / 2 - 16, b = (y1 + y2) / 2 + 16; return wire(`M${x} ${y1}V${a}M${x} ${b}V${y2}`) + `<circle cx="${x}" cy="${a}" r="3.5" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="${x}" cy="${b}" r="3.5" fill="#fff" stroke="${INK}" stroke-width="2"/><path d="M${x} ${b - 3}L${x + 17} ${a + 2}" stroke="${INK}" stroke-width="2.5"/>`; };
const arrH = (x, y, len, dir = 1, c = BLUE) => { const e = x + dir * len; return `<g stroke="${c}" stroke-width="2" fill="${c}"><path d="M${x} ${y}H${e}"/><path d="M${e} ${y}l${-8 * dir}-5v10z"/></g>`; };
const pin = (x, y) => `<rect x="${x - 6}" y="${y - 6}" width="12" height="12" fill="${INK}"/>`;
const chipBox = (x, y, w, h, lab) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#F8FAFC" stroke="#94A3B8" stroke-dasharray="5 4"/>` + t(x + 10, y + 20, lab, { sz: 12, c: GREY, w: 600 });
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };
const P = (x) => ({ ...GPIO_DEFAULTS, ...x });
const avr = gpioChip(P({ chip: 'avr' }));

// ===== Figure: push-pull output stage and its resistor model =====
{
  // MOSFET drawn as a switch block with its name: the point is which one conducts, not the device physics.
  const fet = (x, y, name, note, on) => `<rect x="${x - 34}" y="${y - 24}" width="68" height="48" rx="6" fill="${on ? '#ECFDF5' : '#F1F5F9'}" stroke="${on ? GREEN : '#94A3B8'}" stroke-width="2.5"/>` + t(x, y + 5, name, { a: 'middle', sz: 13, w: 600, c: on ? GREEN : GREY }) + t(x + 44, y + 5, note, { sz: 12, c: GREY });
  let g = chipBox(20, 20, 270, 250, 'Inside the chip: push-pull output');
  g += vdd(110, 62) + wire('M110 62V84M110 132V160M110 160V188M110 236V252') + gnd(110, 252) + fet(110, 108, 'PMOS', 'on for HIGH', true) + fet(110, 212, 'NMOS', 'on for LOW', false) + dot(110, 160) + wire('M110 160H290') + pin(290, 160) + t(296, 148, 'pin', { sz: 13, w: 600 });
  g += t(345, 166, '≈', { sz: 30, a: 'middle', c: GREY });
  g += chipBox(380, 20, 300, 250, 'Model used in the lab (ATmega328P, 5 V)');
  g += vdd(470, 62) + wire('M470 62V84M470 132V160M470 160V188M470 236V252') + gnd(470, 252) + resV(470, 108, 48) + resV(470, 212, 48) + dot(470, 160) + wire('M470 160H680') + pin(680, 160);
  g += t(488, 104, `RH = ${fmt(avr.rh, 'Ω')}`, { sz: 13, c: RED, w: 600 }) + t(488, 121, '(5 V − 4.2 V) / 20 mA', { sz: 12, c: GREY });
  g += t(488, 208, `RL = ${fmt(avr.rl, 'Ω')}`, { sz: 13, c: RED, w: 600 }) + t(488, 225, '0.9 V / 20 mA', { sz: 12, c: GREY });
  g += t(20, 296, 'Only one half conducts at a time. Each on resistance comes from the datasheet VOH or VOL.', { sz: 12, c: GREY });
  save('gpio-push-pull-stage.svg', svg(700, 280, g));
}

// ===== Figure: LED source and sink wiring =====
{
  const Rs = 270, so = solve(P({ Rs })), si = solve(P({ Rs, sub: 'sink', lvl: 'low' }));
  // Source: pin HIGH pushes current out through Rs and the LED to ground.
  let g = t(170, 26, 'Source: the pin pushes current out', { a: 'middle', sz: 14, w: 600 });
  g += chipBox(20, 46, 100, 200, 'MCU') + pin(120, 140) + t(70, 140, 'HIGH', { a: 'middle', sz: 13, c: GREEN, w: 600 }) + t(70, 158, fmt(so.vPin, 'V'), { a: 'middle', sz: 12, c: RED });
  g += wire('M120 140H170M230 140H290V170M290 210V250') + resH(200, 140) + ledV(290, 190) + gnd(290, 250) + arrH(132, 124, 28, 1);
  g += t(200, 118, `Rs ${fmt(Rs, 'Ω')}`, { a: 'middle', sz: 12 }) + t(305, 160, 'red LED', { sz: 12 }) + t(140, 280, `I = ${fmt(so.iLed, 'A')} out of the pin`, { sz: 13, c: BLUE, w: 600 });
  // Sink: VDD pushes current through the LED and Rs into the pin, which is LOW.
  g += t(530, 26, 'Sink: the pin pulls current in', { a: 'middle', sz: 14, w: 600 });
  g += chipBox(380, 46, 100, 200, 'MCU') + pin(480, 140) + t(430, 140, 'LOW', { a: 'middle', sz: 13, c: BLUE, w: 600 }) + t(430, 158, fmt(si.vPin, 'V'), { a: 'middle', sz: 12, c: RED });
  g += vdd(650, 64, 'VDD 5 V') + wire('M650 64V90M650 130V140H620M560 140H480') + ledV(650, 110) + resH(590, 140) + arrH(536, 124, 28, -1);
  g += t(590, 168, `Rs ${fmt(Rs, 'Ω')}`, { a: 'middle', sz: 12 }) + t(626, 104, 'red LED', { sz: 12, a: 'end' }) + t(500, 280, `I = ${fmt(si.iLed, 'A')} into the pin`, { sz: 13, c: BLUE, w: 600 });
  save('gpio-led-source-sink.svg', svg(720, 290, g));
}

// ===== Figure: pull-up and pull-down inputs with a push button =====
{
  const Rp = 10000, uo = solve(P({ sub: 'pullup', Rp })), uc = solve(P({ sub: 'pullup', Rp, closed: true }));
  const dO = solve(P({ sub: 'pulldown', Rp })), dC = solve(P({ sub: 'pulldown', Rp, closed: true }));
  let g = t(175, 26, 'Pull-up: pressed reads LOW', { a: 'middle', sz: 14, w: 600 });
  g += chipBox(20, 46, 100, 190, 'MCU input') + pin(120, 140) + wire('M120 140H230') + dot(230, 140) + vdd(230, 64) + wire('M230 64V80M230 120V140') + resV(230, 100, 40) + swV(230, 140, 220) + gnd(230, 220);
  g += t(248, 104, `Rp ${fmt(Rp, 'Ω')}`, { sz: 12 }) + t(258, 184, 'button', { sz: 12 });
  g += t(30, 262, `Open: ${fmt(uo.vPin, 'V')}, reads ${uo.level}`, { sz: 13, c: GREEN, w: 600 }) + t(30, 282, `Pressed: ${fmt(uc.vPin, 'V')}, reads ${uc.level}, ${fmt(uc.iRp, 'A')} in Rp`, { sz: 13, c: BLUE, w: 600 });
  g += t(545, 26, 'Pull-down: pressed reads HIGH', { a: 'middle', sz: 14, w: 600 });
  g += chipBox(390, 46, 100, 190, 'MCU input') + pin(490, 140) + wire('M490 140H600') + dot(600, 140) + vdd(600, 64) + swV(600, 64, 140) + resV(600, 180, 40) + wire('M600 160V140M600 200V220') + gnd(600, 220);
  g += t(618, 184, `Rp ${fmt(Rp, 'Ω')}`, { sz: 12 }) + t(628, 104, 'button', { sz: 12 });
  g += t(400, 262, `Open: ${fmt(dO.vPin, 'V')}, reads ${dO.level}`, { sz: 13, c: BLUE, w: 600 }) + t(400, 282, `Pressed: ${fmt(dC.vPin, 'V')}, reads ${dC.level}, ${fmt(dC.iRp, 'A')} in Rp`, { sz: 13, c: GREEN, w: 600 });
  save('gpio-pull-up-pull-down.svg', svg(740, 292, g));
}

// ===== Chart: LED current against the series resistor, three pin drivers =====
{
  const W = 720, L = 70, R = 700, h = 300, H = h + 90, y0 = 46, mx = 60;
  const sA = sweep(P({ chip: 'avr' }), 'Rs', 241), s12 = sweep(P({ chip: 'rp12' }), 'Rs', 241), s4 = sweep(P({ chip: 'rp4' }), 'Rs', 241), xs = sA.xs;
  const est = xs.map((r) => gpioTheory(P({ Rs: r })).est);
  const X = (x) => L + (Math.log10(x / 10) / 3) * (R - L), Y = (v) => y0 + h - (Math.min(v * 1e3, mx * 1.5) / mx) * h;
  const path = (ys) => xs.map((x, i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(ys[i]).toFixed(1)}`).join('');
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><defs><clipPath id="plot"><rect x="${L}" y="${y0 - 2}" width="${R - L}" height="${h + 4}"/></clipPath></defs><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">Red LED current against the series resistor, pin sourcing (lab engine)</text>`;
  const xt = [10, 100, 1000, 10000];
  s += `<g stroke="#1E293B">${xt.map((x) => `<path d="M${X(x)} ${y0}V${y0 + h}"/>`).join('')}${[0, 10, 20, 30, 40, 50, 60].map((v) => `<path d="M${L} ${Y(v / 1e3)}H${R}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${xt.map((x) => `<text x="${X(x)}" y="${y0 + h + 16}" text-anchor="middle">${fmt(x, 'Ω')}</text>`).join('')}${[0, 20, 40, 60].map((v) => `<text x="8" y="${Y(v / 1e3) + 4}">${v} mA</text>`).join('')}</g>`;
  const lim = (v, lab, c) => `<path d="M${L} ${Y(v)}H${R}" stroke="${c}" stroke-dasharray="6 4" stroke-width="1.2"/><text x="${R - 6}" y="${Y(v) - 5}" text-anchor="end" ${M} font-size="11" fill="${c}">${lab}</text>`;
  s += lim(40e-3, 'ATmega328P absolute maximum 40 mA', '#FCA5A5') + lim(12e-3, 'RP2040 12 mA setting', '#FDBA74') + lim(4e-3, 'RP2040 4 mA setting', '#FDE68A');
  s += `<g clip-path="url(#plot)" fill="none"><path d="${path(est)}" stroke="#94A3B8" stroke-width="1.6" stroke-dasharray="5 5"/><path d="${path(sA.data.iLed)}" stroke="#22D3EE" stroke-width="2.6"/><path d="${path(s12.data.iLed)}" stroke="#F472B6" stroke-width="2.4"/><path d="${path(s4.data.iLed)}" stroke="#A78BFA" stroke-width="2.4"/></g>`;
  const at = (sw, r) => sw.data.iLed[sw.xs.findIndex((x) => x >= r)];
  const leg = [['#22D3EE', `ATmega328P at 5 V (RH 40 Ω): ${fmt(solve(P({ Rs: 10 })).iLed, 'A')} at 10 Ω`], ['#F472B6', `RP2040 12 mA (RH ${fmt(gpioChip(P({ chip: 'rp12' })).rh, 'Ω')})`], ['#A78BFA', 'RP2040 4 mA (RH 170 Ω)'], ['#94A3B8', 'Estimate (5 V − 2.0 V) / Rs, driver ignored']];
  s += `<g ${F} font-size="12">${leg.map(([c, n], i) => `<text x="${R - 8}" y="${y0 + 18 + i * 17}" text-anchor="end" fill="${c}">${n}</text>`).join('')}</g>`;
  s += `<text x="${W / 2}" y="${H - 14}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">series resistor Rs, 10 Ω to 10 kΩ (log scale)</text>${brand(W, H, { dark: true })}</svg>`;
  if (!(at(sA, 220) > 0)) throw new Error('sweep check');
  save('gpio-led-current.svg', s);
}
