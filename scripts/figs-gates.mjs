// Figures for the NOT gate, XNOR gate and De Morgan's law articles (run: node scripts/figs-gates.mjs).
// Truth tables, timing diagrams and the CMOS transfer curve come from the simulator engine src/sim/logic.js.
import { writeFileSync } from 'node:fs';
import { GATES, truthTable, timing, cmosInverter, NAND_NETS } from '../src/sim/logic.js';
const out = 'public/images/figures/', F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"', K = '#0F172A', RED = '#BE123C', GR = '#475569';
const svg = (w, h, bg = '#fff') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 2}" height="${h * 2}"><rect width="${w}" height="${h}" fill="${bg}"/>`;
const T = (x, y, s, c = K, sz = 14, a = 'middle', f = F) => `<text x="${x}" y="${y}" ${f} font-size="${sz}" fill="${c}" text-anchor="${a}">${s}</text>`;
const L = (d, w = 2.5, c = K) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="3.5" fill="${K}"/>`;
const bub = (x, y) => `<circle cx="${x}" cy="${y}" r="5" fill="#fff" stroke="${K}" stroke-width="2.5"/>`;
// Gate body centred on (x, y), body width 70, height h. Output at x + 70 (+10 with an output bubble).
const sym = (s, bubble, x, y, h, fill = '#FFF1F2') => {
  const t = h / 2; let d;
  if (s === 'and') d = `M${x} ${y - t}H${x + 70 - t}A${t} ${t} 0 0 1 ${x + 70 - t} ${y + t}H${x}Z`;
  else if (s === 'buf') d = `M${x} ${y - t}L${x + 70} ${y}L${x} ${y + t}Z`;
  else d = `M${x} ${y - t}Q${x + 45} ${y - t} ${x + 70} ${y}Q${x + 45} ${y + t} ${x} ${y + t}Q${x + 14} ${y} ${x} ${y - t}Z`;
  let o = `<path d="${d}" fill="${fill}" stroke="${K}" stroke-width="2.5"/>`;
  if (s === 'xor') o += `<path d="M${x - 10} ${y - t}Q${x + 4} ${y} ${x - 10} ${y + t}" fill="none" stroke="${K}" stroke-width="2.5"/>`;
  if (bubble) o += bub(x + 75, y);
  return o;
};
const table = (type, x0, y0, n, names = ['A', 'B', 'C']) => {
  const tt = truthTable(type, n), cols = [...names.slice(0, n), 'Y']; let o = '';
  cols.forEach((c, i) => (o += T(x0 + 20 + i * 40, y0, c, GR, 13, 'middle', M)));
  o += L(`M${x0} ${y0 + 7}H${x0 + cols.length * 40}`, 1, '#CBD5E1');
  tt.forEach((r, j) => [...r.x, r.y].forEach((v, i) => (o += T(x0 + 20 + i * 40, y0 + 26 + j * 20, v, i === cols.length - 1 && v ? RED : K, 13, 'middle', M))));
  return o;
};
const pinout = (file, ic, sub, pins, note) => {
  let p = svg(560, 360);
  p += `<rect x="150" y="40" width="260" height="280" rx="10" fill="#1E293B"/><path d="M265 40a15 15 0 0 0 30 0" fill="#fff"/>` + T(280, 190, ic, '#fff', 22) + T(280, 214, sub, '#CBD5E1', 12);
  const col = (n) => (n === 'GND' ? '#2563EB' : n === 'VCC' || /Y$/.test(n) ? RED : K);
  pins.slice(0, 7).forEach((n, i) => { const y = 70 + i * 38; p += `<rect x="128" y="${y - 7}" width="22" height="14" fill="#94A3B8"/>` + T(120, y + 5, n, col(n), 14, 'end') + T(168, y + 5, i + 1, '#94A3B8', 12, 'middle', M); });
  pins.slice(7).forEach((n, i) => { const y = 70 + (6 - i) * 38; p += `<rect x="410" y="${y - 7}" width="22" height="14" fill="#94A3B8"/>` + T(440, y + 5, n, col(n), 14, 'start') + T(392, y + 5, i + 8, '#94A3B8', 12, 'middle', M); });
  p += T(280, 345, note, GR, 12);
  writeFileSync(out + file, p + '</svg>');
};
function timingSvg(r, title, file, rows, labels) {
  const W = 720, rh = 46, H = 70 + rows.length * rh + 30, L0 = 70, R = 700, n = r.t.length, Tt = r.t[n - 1];
  let s = svg(W, H, '#0E1828') + T(W / 2, 28, title, '#fff', 15);
  const states = Math.round(Tt / r.hold);
  s += `<g stroke="#1E293B">${Array.from({ length: states + 1 }, (_, k) => `<path d="M${L0 + (k * r.hold / Tt) * (R - L0)} 50V${50 + rows.length * rh}"/>`).join('')}</g>`;
  rows.forEach((k, ri) => {
    const y0 = 50 + ri * rh, yh = y0 + 10, yl = y0 + rh - 10, d = r.sig[k], col = k === r.out ? '#FBBF24' : ri < r.ins.length ? '#A78BFA' : '#22D3EE';
    let p = `M${L0} ${d[0] ? yh : yl}`, prev = d[0];
    for (let i = 1; i < n; i++) if (d[i] !== prev) { const x = (L0 + (i / (n - 1)) * (R - L0)).toFixed(1); p += `H${x}V${d[i] ? yh : yl}`; prev = d[i]; }
    s += `<path d="${p}H${R}" fill="none" stroke="${col}" stroke-width="2.4"/>` + T(14, (yh + yl) / 2 + 5, labels[ri], col, 13, 'start', M);
  });
  s += T(W / 2, H - 12, `each grid step = ${(r.hold * 1e9).toFixed(0)} ns`, '#94A3B8', 11, 'middle', M);
  writeFileSync(out + file, s + '</svg>');
}
// MOSFET with channel at x, gate on side g (-1 left, 1 right).
const fet = (x, y, p, lab, g = -1) => L(`M${x} ${y - 28}V${y - 14}H${x + g * 20}V${y + 14}H${x}V${y + 28}`) + L(`M${x + g * 26} ${y - 16}V${y + 16}`, 3)
  + (p ? bub(x + g * 32, y).replace('r="5"', 'r="6"') + L(`M${x + g * 38} ${y}H${x + g * 70}`) : L(`M${x + g * 26} ${y}H${x + g * 70}`))
  + T(x - g * 12, y + 5, lab, GR, 13, g < 0 ? 'start' : 'end');
const gnd = (x, y) => L(`M${x - 34} ${y}H${x + 34}M${x - 22} ${y + 10}H${x + 22}M${x - 10} ${y + 20}H${x + 10}`);

// ---------- NOT gate ----------
{
  // 1. Symbol, truth table and double inversion (small inverters drawn explicitly).
  const inv = (x, y) => `<path d="M${x} ${y - 18}L${x + 46} ${y}L${x} ${y + 18}Z" fill="#FFF1F2" stroke="${K}" stroke-width="2.5"/>` + bub(x + 51, y);
  let s = svg(720, 300);
  const gx = 90, gy = 100;
  s += L(`M${gx - 50} ${gy}H${gx}M${gx + 80} ${gy}H${gx + 120}`) + sym('buf', true, gx, gy, 64) + T(gx - 58, gy + 5, 'A', K, 15, 'end') + T(gx + 128, gy + 5, 'Y', RED, 15, 'start');
  s += T(gx + 40, gy + 68, 'Y = A′', '#334155', 15, 'middle', M) + T(gx + 40, gy + 98, 'The bubble means', GR, 12) + T(gx + 40, gy + 116, 'the output is inverted', GR, 12);
  s += T(350, 40, 'Truth table', RED, 14) + table('NOT', 310, 64, 1);
  const dx = 450, dy = 100;
  s += T(585, 40, 'Two inverters in series', RED, 14);
  s += L(`M${dx} ${dy}H${dx + 20}M${dx + 76} ${dy}H${dx + 110}M${dx + 166} ${dy}H${dx + 200}`) + inv(dx + 20, dy) + inv(dx + 110, dy);
  s += T(dx - 6, dy + 5, 'A', K, 14, 'end') + T(dx + 93, dy - 12, 'A′', GR, 13) + T(dx + 206, dy + 5, 'A', RED, 14, 'start');
  s += T(585, dy + 68, '(A′)′ = A', '#334155', 15, 'middle', M) + T(585, dy + 98, 'An even number of inversions', GR, 12) + T(585, dy + 116, 'gives back the input', GR, 12);
  s += T(360, 285, 'NOT gate (inverter): one input, one output, and the output is always the opposite of the input.', GR, 12);
  writeFileSync(out + 'not-gate-symbol-truth-table.svg', s + '</svg>');
}
{
  // 2. CMOS inverter
  let s = svg(560, 360);
  s += L('M200 50H320') + T(260, 40, 'VDD', RED, 14) + L('M260 50V82') + fet(260, 110, true, 'P1 (PMOS)', -1) + L('M260 138V202') + fet(260, 230, false, 'N1 (NMOS)', -1) + L('M260 258V290') + gnd(260, 290);
  s += L('M60 170H190M190 110V230') + dot(190, 170) + T(50, 175, 'A', K, 16, 'end') + dot(260, 170) + L('M260 170H400') + T(412, 175, 'Y', RED, 16, 'start');
  s += T(470, 96, 'A = 0', RED, 13) + T(470, 114, 'P1 on, N1 off', GR, 12) + T(470, 132, 'Y = VDD (1)', GR, 12);
  s += T(470, 216, 'A = 1', RED, 13) + T(470, 234, 'P1 off, N1 on', GR, 12) + T(470, 252, 'Y = 0 V (0)', GR, 12);
  s += T(280, 345, 'CMOS inverter: one PMOS pulls Y up, one NMOS pulls Y down. Only one is on at a time.', GR, 12);
  writeFileSync(out + 'cmos-not-gate-circuit.svg', s + '</svg>');
}
{
  // 3. Voltage transfer curve from the engine
  const a = cmosInverter({ vdd: 5, vtn: 0.7, vtp: -0.7, kn: 1e-4, kp: 1e-4 }), b = cmosInverter({ vdd: 5, vtn: 0.7, vtp: -0.7, kn: 3e-4, kp: 1e-4 });
  const W = 720, H = 430, x0 = 80, x1 = 690, y0 = 50, y1 = 380, X = (v) => x0 + (v / 5) * (x1 - x0), Y = (v) => y1 - (v / 5) * (y1 - y0);
  let s = svg(W, H, '#0E1828') + T(W / 2, 28, 'CMOS inverter transfer curve, VDD = 5 V, Vtn = 0.7 V, Vtp = −0.7 V', '#fff', 15);
  s += `<g stroke="#1E293B">${[0, 1, 2, 3, 4, 5].map((v) => `<path d="M${X(v)} ${y0}V${y1}M${x0} ${Y(v)}H${x1}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${[0, 1, 2, 3, 4, 5].map((v) => `<text x="${X(v)}" y="${y1 + 16}" text-anchor="middle">${v}</text><text x="${x0 - 8}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join('')}</g>`;
  s += `<path d="M${X(0)} ${Y(0)}L${X(5)} ${Y(5)}" stroke="#64748B" stroke-dasharray="4 4"/>` + T(X(4.6), Y(4.6) + 18, 'Vout = Vin', '#94A3B8', 11, 'middle', M);
  const curve = (r, c) => `<path d="${Array.from(r.vin, (v, i) => `${i ? 'L' : 'M'}${X(v).toFixed(1)} ${Y(r.vout[i]).toFixed(1)}`).join('')}" fill="none" stroke="${c}" stroke-width="2.6"/>`;
  s += curve(b, '#22D3EE') + curve(a, '#FBBF24');
  const mk = (v, lab, c, dy, side = 1) => `<path d="M${X(v)} ${y0}V${y1}" stroke="${c}" stroke-dasharray="3 5"/>` + T(X(v) + side * 5, y0 + dy, lab, c, 11, side > 0 ? 'start' : 'end', M);
  s += mk(a.vil, `VIL ${a.vil.toFixed(2)} V`, '#FBBF24', 318, -1) + mk(a.vm, `VM ${a.vm.toFixed(2)} V`, '#FBBF24', 14) + mk(a.vih, `VIH ${a.vih.toFixed(2)} V`, '#FBBF24', 30) + mk(b.vm, `VM ${b.vm.toFixed(2)} V`, '#22D3EE', 200, -1);
  s += `<g ${F} font-size="12"><text x="${X(3.05)}" y="${y0 + 200}" fill="#FBBF24">kn = kp: symmetric, VM = VDD / 2</text><text x="${X(3.05)}" y="${y0 + 218}" fill="#22D3EE">kn = 3 kp: stronger NMOS, lower VM</text></g>`;
  s += T(W / 2, H - 12, 'input voltage Vin (V), output voltage Vout (V) on the vertical axis', '#94A3B8', 11, 'middle', M);
  writeFileSync(out + 'not-gate-transfer-curve.svg', s + '</svg>');
  console.log('VTC', a.vm, a.vil, a.vih, b.vm);
}
pinout('7404-not-gate-ic-pinout.svg', '7404', 'hex inverter', ['1A', '1Y', '2A', '2Y', '3A', '3Y', 'GND', '4Y', '4A', '5Y', '5A', '6Y', '6A', 'VCC'], 'Six inverters in one 14 pin package. Same pinout for 74HC04, 74HCT04, 74LS04 and 74HC14.');

// ---------- XNOR gate ----------
{
  let s = svg(720, 330);
  const gx = 80, gy = 110;
  s += L(`M${gx - 40} ${gy - 16}H${gx + 6}M${gx - 40} ${gy + 16}H${gx + 6}M${gx + 80} ${gy}H${gx + 116}`) + sym('xor', true, gx, gy, 64);
  s += T(gx - 50, gy - 11, 'A', K, 15, 'end') + T(gx - 50, gy + 21, 'B', K, 15, 'end') + T(gx + 124, gy + 5, 'Y', RED, 15, 'start');
  s += T(gx + 40, gy + 72, 'Y = (A ⊕ B)′ = A ⊙ B', '#334155', 14, 'middle', M) + T(gx + 40, gy + 102, 'Output is 1 when the', GR, 12) + T(gx + 40, gy + 120, 'inputs are equal', GR, 12);
  s += T(360, 40, '2 input', RED, 14) + table('XNOR', 300, 64, 2) + T(560, 40, '3 input (even parity)', RED, 14) + table('XNOR', 480, 64, 3);
  writeFileSync(out + 'xnor-gate-symbol-truth-table.svg', s + '</svg>');
  const tx = timing({ mode: 'gate', type: 'XNOR', n: 2, tpd: 9e-9, hold: 36e-9 });
  timingSvg(tx, '2 input XNOR (74HC7266, tpd about 9 ns): Y is 1 when A and B are equal', 'xnor-gate-timing-diagram.svg', [...tx.ins, tx.out], ['A', 'B', 'Y']);
  console.log('XNOR timing delay', tx.maxDelay);
}
pinout('xnor-gate-ic-pinout.svg', '74HC7266', 'quad 2 input XNOR', ['1A', '1B', '1Y', '2Y', '2A', '2B', 'GND', '3A', '3B', '3Y', '4Y', '4A', '4B', 'VCC'], 'CD74HC7266 pinout. It differs from the 7486 XOR, so an XOR chip is not a drop in swap.');
{
  // 2 bit equality comparator: two XNOR gates feeding an AND gate
  let s = svg(640, 320);
  const g1 = [200, 90], g2 = [200, 210], ga = [400, 150];
  s += L(`M60 74H206M60 106H206`) + L(`M60 194H206M60 226H206`);
  s += sym('xor', true, g1[0], g1[1], 56) + sym('xor', true, g2[0], g2[1], 56);
  s += T(52, 79, 'A1', K, 14, 'end') + T(52, 111, 'B1', K, 14, 'end') + T(52, 199, 'A0', K, 14, 'end') + T(52, 231, 'B0', K, 14, 'end');
  s += L(`M280 90H330V136H400M280 210H330V164H400`) + sym('and', false, ga[0], ga[1], 56) + L('M470 150H530') + T(540, 155, 'E', RED, 16, 'start');
  s += T(305, 80, 'E1', GR, 12) + T(305, 230, 'E0', GR, 12);
  s += T(320, 280, 'E = (A1 ⊙ B1) · (A0 ⊙ B0)', '#334155', 14, 'middle', M) + T(320, 304, 'E is 1 only when A1 = B1 and A0 = B0. Each extra bit adds one XNOR gate and one AND input.', GR, 12);
  writeFileSync(out + 'xnor-gate-equality-comparator.svg', s + '</svg>');
}

// ---------- De Morgan's law ----------
{
  // 1. Gate equivalences
  let s = svg(720, 330);
  const row = (y, left, right, lt, rt, caption) => {
    let o = '';
    // left gate: output bubble
    const lx = 90;
    o += L(`M${lx - 40} ${y - 16}H${lx + (left === 'or' ? 6 : 0)}M${lx - 40} ${y + 16}H${lx + (left === 'or' ? 6 : 0)}M${lx + 80} ${y}H${lx + 116}`) + sym(left, true, lx, y, 64);
    o += T(lx - 48, y - 11, 'A', K, 14, 'end') + T(lx - 48, y + 21, 'B', K, 14, 'end') + T(lx + 122, y + 5, 'Y', RED, 14, 'start') + T(lx + 40, y + 58, `Y = ${lt}`, '#334155', 16);
    o += T(330, y + 8, '=', K, 30);
    // right gate: input bubbles
    const rx = 480, ix = right === 'or' ? rx + 1 : rx - 5;
    o += L(`M${rx - 80} ${y - 16}H${ix - 5}M${rx - 80} ${y + 16}H${ix - 5}M${rx + 70} ${y}H${rx + 110}`) + sym(right, false, rx, y, 64) + bub(ix, y - 16) + bub(ix, y + 16);
    o += T(rx - 88, y - 11, 'A', K, 14, 'end') + T(rx - 88, y + 21, 'B', K, 14, 'end') + T(rx + 116, y + 5, 'Y', RED, 14, 'start') + T(rx + 30, y + 58, `Y = ${rt}`, '#334155', 16);
    o += T(30, y - 44, caption, RED, 14, 'start');
    return o;
  };
  s += row(90, 'and', 'or', '(A · B)′', 'A′ + B′', 'Law 1: a NAND gate is an OR gate with inverted inputs');
  s += row(250, 'or', 'and', '(A + B)′', 'A′ · B′', 'Law 2: a NOR gate is an AND gate with inverted inputs');
  writeFileSync(out + 'de-morgans-law-gate-equivalents.svg', s + '</svg>');
}
{
  // 2. Truth table proof, every value computed
  const rows = [0, 1, 2, 3].map((k) => { const A = k >> 1, B = k & 1, nA = 1 - A, nB = 1 - B; return [A, B, 1 - (A & B), nA | nB, 1 - (A | B), nA & nB]; });
  rows.forEach((r) => { if (r[2] !== r[3] || r[4] !== r[5]) throw new Error('De Morgan check failed'); });
  const heads = ['A', 'B', '(A·B)′', 'A′+B′', '(A+B)′', 'A′·B′'], cw = [60, 60, 100, 100, 100, 100], W = 720, H = 260;
  let s = svg(W, H), x = 100;
  const xs = cw.map((w) => { const c = x + w / 2; x += w; return c; });
  s += `<rect x="${xs[2] - 50}" y="44" width="200" height="${4 * 30 + 38}" rx="8" fill="#FFF1F2"/><rect x="${xs[4] - 50}" y="44" width="200" height="${4 * 30 + 38}" rx="8" fill="#ECFDF5"/>`;
  heads.forEach((h, i) => (s += T(xs[i], 68, h, i < 2 ? GR : K, 14, 'middle', M)));
  s += L(`M100 78H${x}`, 1, '#CBD5E1');
  rows.forEach((r, j) => r.forEach((v, i) => (s += T(xs[i], 104 + j * 30, v, i < 2 ? K : i < 4 ? RED : '#15803D', 15, 'middle', M))));
  s += T(xs[2] + 50, 34, 'Law 1: columns match', RED, 13) + T(xs[4] + 50, 34, 'Law 2: columns match', '#15803D', 13);
  s += T(W / 2, 238, 'Both pairs of columns agree on all four rows, so each law holds for every input.', GR, 12);
  writeFileSync(out + 'de-morgans-law-truth-table-proof.svg', s + '</svg>');
}
{
  // 3. Bubble pushing: AND-OR becomes NAND-NAND
  let s = svg(720, 400);
  const block = (y, nand, title) => {
    let o = T(30, y - 70, title, RED, 14, 'start');
    const a1 = [150, y - 40], a2 = [150, y + 40], o1 = [380, y];
    o += L(`M60 ${y - 56}H150M60 ${y - 24}H150M60 ${y + 24}H150M60 ${y + 56}H150`);
    o += T(52, y - 51, 'A', K, 14, 'end') + T(52, y - 19, 'B', K, 14, 'end') + T(52, y + 29, 'C', K, 14, 'end') + T(52, y + 61, 'D', K, 14, 'end');
    o += sym('and', nand, a1[0], a1[1], 50) + sym('and', nand, a2[0], a2[1], 50);
    const e = nand ? 230 : 220;
    o += L(`M${e} ${y - 40}H300V${y - 14}H${nand ? 375 : 386}M${e} ${y + 40}H300V${y + 14}H${nand ? 375 : 386}`);
    if (nand) o += sym('and', true, o1[0], o1[1], 56) + L(`M460 ${y}H520`);
    else o += sym('or', false, o1[0], o1[1], 56) + L(`M450 ${y}H520`);
    o += T(530, y + 5, 'Y', RED, 15, 'start');
    return o;
  };
  s += block(110, false, 'AND-OR form: Y = A·B + C·D');
  s += block(290, true, 'Same circuit with NAND only: Y = ((A·B)′ · (C·D)′)′');
  s += L('M600 120V270', 2, GR) + `<path d="M592 258L600 274L608 258Z" fill="${GR}"/>` + T(612, 186, 'add two', GR, 12, 'start') + T(612, 202, 'bubbles on', GR, 12, 'start') + T(612, 218, 'each wire', GR, 12, 'start');
  s += T(360, 388, 'Two bubbles on one wire cancel. The OR with inverted inputs is a NAND by De Morgan.', GR, 12);
  writeFileSync(out + 'de-morgans-law-bubble-pushing.svg', s + '</svg>');
}
{
  const t = timing({ mode: 'nand', type: 'OR', tpd: 9e-9, hold: 36e-9 });
  timingSvg(t, 'OR from three NAND gates (74HC00, tpd 9 ns): g1 = A′, g2 = B′, Y = (A′·B′)′', 'de-morgans-law-nand-or-timing.svg', [...t.ins, ...t.nodes], ['A', 'B', 'g1', 'g2', 'Y']);
  console.log('NAND OR delay', t.maxDelay, NAND_NETS.OR.gates.length);
}
console.log('ok');
