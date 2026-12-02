// Figures for the network articles (Kirchhoff's law, superposition theorem, Thevenin's theorem).
// Every number in a label comes from the DC lab engine (src/sim/dc.js). Run: node scripts/figs-network.mjs
import { writeFileSync } from 'node:fs';
import { solve, sweep, theory, DEFAULTS } from '../src/sim/dc.js';
import { fmtSI } from '../src/sim/format.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const fmt = (v, u) => fmtSI(v, u).replace(/(\.\d*?)0+ /, '$1 ').replace(/\. /, ' ').replace(/^-/, '−');
const INK = '#0F172A', RED = '#BE123C', BLUE = '#2563EB', GREY = '#475569', GREEN = '#047857';
// Diagrams get a 26 px strip under the drawing for the logo, so it never sits on a label: the figure is w × (h + 26).
const svg = (w, h, body) => { const H = h + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const wire = (d) => `<path d="${d}" stroke="${INK}" stroke-width="2.5" fill="none"/>`;
const resH = (x, y, w = 72) => `<rect x="${x - w / 2}" y="${y - 11}" width="${w}" height="22" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>`;
const resV = (x, y, h = 72) => `<rect x="${x - 11}" y="${y - h / 2}" width="22" height="${h}" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>`;
const bat = (x, y, r = 24) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="2.5"/><path d="M${x} ${y - r * 0.75}V${y - r * 0.25}M${x - r / 4} ${y - r / 2}H${x + r / 4}M${x - r / 4} ${y + r / 2}H${x + r / 4}" stroke="${INK}" stroke-width="2"/>`;
const isrc = (x, y, r = 22) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="2.5"/><path d="M${x} ${y + r * 0.6}V${y - r * 0.35}" stroke="${INK}" stroke-width="2.5"/><path d="M${x} ${y - r * 0.65}l-6 10h12z" fill="${INK}"/>`;
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="${INK}"/>`;
const term = (x, y) => `<circle cx="${x}" cy="${y}" r="5" fill="#fff" stroke="${INK}" stroke-width="2"/>`;
const t = (x, y, s, { c = INK, a = 'start', sz = 14, w = 400 } = {}) => `<text x="${x}" y="${y}" ${F} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const arrH = (x, y, len, dir = 1, c = BLUE) => { const e = x + dir * len; return `<g stroke="${c}" stroke-width="2" fill="${c}"><path d="M${x} ${y}H${e}"/><path d="M${e} ${y}l${-8 * dir}-5v10z"/></g>`; };
const arrV = (x, y, len, dir = 1, c = BLUE) => { const e = y + dir * len; return `<g stroke="${c}" stroke-width="2" fill="${c}"><path d="M${x} ${y}V${e}"/><path d="M${x} ${e}l-5 ${-8 * dir}h10z"/></g>`; };
// Clockwise loop arrow with a number inside.
const loop = (x, y, n, r = 24) => `<path d="M${x - r} ${y}A${r} ${r} 0 1 1 ${x} ${y + r}" fill="none" stroke="${GREEN}" stroke-width="2"/><path d="M${x} ${y + r}l9 -6v12z" fill="${GREEN}"/>` + t(x, y + 5, String(n), { a: 'middle', c: GREEN, w: 600 });
const box = (x, y, w, h, title, lines, last = RED) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#F8FAFC" stroke="#CBD5E1"/>` + t(x + w / 2, y + 24, title, { a: 'middle', sz: 13, w: 600 }) + lines.map((l, i) => t(x + w / 2, y + 50 + i * 20, l, { a: 'middle', sz: 13, c: i === lines.length - 1 ? last : INK })).join('');
const next = (x, y) => `<path d="M${x} ${y}H${x + 22}" stroke="${GREY}" stroke-width="2"/><path d="M${x + 26} ${y}l-8-5v10z" fill="${GREY}"/>`;

function chart({ title, xs, series, ylab, xlab, logx = false, h = 300, marks = [], yr, legY = 18, xticks = [], legLeft = false, zero = false }) {
  const W = 720, L = 70, R = 700, H = h + 90, y0 = 46, ph = h, [mn, mx] = yr;
  const fx = (x) => (logx ? Math.log10(x) : x), x0 = fx(xs[0]), x1 = fx(xs[xs.length - 1]);
  const X = (x) => L + ((fx(x) - x0) / (x1 - x0)) * (R - L), Y = (v) => y0 + ph - ((Math.max(mn - (mx - mn), Math.min(mx + (mx - mn), v)) - mn) / (mx - mn)) * ph;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><defs><clipPath id="plot"><rect x="${L}" y="${y0 - 2}" width="${R - L}" height="${ph + 4}"/></clipPath></defs><rect width="${W}" height="${H}" fill="#0E1828"/><text x="${W / 2}" y="26" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  s += `<g stroke="#1E293B">${xticks.map((x) => `<path d="M${X(x)} ${y0}V${y0 + ph}"/>`).join('')}${Array.from({ length: 5 }, (_, g) => `<path d="M${L} ${y0 + (g * ph) / 4}H${R}"/>`).join('')}</g>`;
  if (zero) s += `<path d="M${L} ${Y(0)}H${R}" stroke="#64748B"/>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${xticks.map((x) => `<text x="${X(x)}" y="${y0 + ph + 16}" text-anchor="middle">${x === 0 ? '0' : logx ? fmt(x, 'Ω') : fmt(x, 'V')}</text>`).join('')}</g>`;
  marks.forEach((m) => { s += `<path d="${m.x !== undefined ? `M${X(m.x)} ${y0}V${y0 + ph}` : `M${L} ${Y(m.y)}H${R}`}" stroke="#64748B" stroke-dasharray="4 4"/><text x="${m.x !== undefined ? X(m.x) + (m.left ? -5 : 5) : m.right ? R - 6 : L + 6}" y="${m.x !== undefined ? y0 + (m.ty ?? 14) : Y(m.y) - 6}" ${M} font-size="11" fill="#CBD5E1" text-anchor="${m.right || m.left ? 'end' : 'start'}">${m.t}</text>`; });
  series.forEach((sr) => { let d = ''; xs.forEach((x, i) => (d += `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(sr.y[i]).toFixed(1)}`)); s += `<path d="${d}" fill="none" stroke="${sr.c}" stroke-width="${sr.w ?? 2.4}" clip-path="url(#plot)"${sr.dash ? ' stroke-dasharray="6 5"' : ''}/>`; });
  s += `<g ${F} font-size="12">${series.map((sr, i) => `<text x="${legLeft ? L + 10 : R - 8}" y="${y0 + legY + i * 17}" text-anchor="${legLeft ? 'start' : 'end'}" fill="${sr.c}">${sr.name}</text>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8"><text x="6" y="${Y(mx) + 10}">${ylab[0]}</text>${ylab[2] ? `<text x="6" y="${Y(0) + 4}">${ylab[2]}</text>` : ''}<text x="6" y="${Y(mn) + 4}">${ylab[1]}</text></g><text x="${W / 2}" y="${H - 14}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${xlab}</text>${brand(W, H, { dark: true })}</svg>`;
  return s;
}
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };
const N = (o) => ({ ...DEFAULTS, mode: 'network', ...o }), T = (o) => ({ ...DEFAULTS, mode: 'thevenin', ...o });

// ===== Kirchhoff's law =====
{
  const p = N({ V: 10, V2: 5, R1: 1000, R2: 2200, R3: 4700 }), s = solve(p), e = s.el;
  const i1 = e.R1.i, i2 = e.R2.i, i3 = e.R3.i;
  // KCL at node A. I2 is negative (it leaves A towards V2), so it is drawn as an outgoing current.
  save('kirchhoffs-law-kcl-node.svg', svg(560, 260,
    wire('M80 120H460M270 120V230') + dot(270, 120) + t(270, 104, 'node A', { a: 'middle', w: 600 }) +
    arrH(120, 120 - 14, 70, 1) + t(80, 92, `I1 = ${fmt(i1, 'A')} in`, { c: BLUE, sz: 13 }) + t(80, 146, 'from V1 through R1', { c: GREY, sz: 12 }) +
    arrH(330, 120 - 14, 70, 1) + t(460, 92, `${fmt(-i2, 'A')} out`, { c: BLUE, sz: 13, a: 'end' }) + t(460, 146, 'towards V2 (I2 = ' + fmt(i2, 'A') + ')', { c: GREY, sz: 12, a: 'end' }) +
    arrV(290, 150, 50, 1) + t(302, 180, `I3 = ${fmt(i3, 'A')} out, down R3`, { c: BLUE, sz: 13 }) +
    t(280, 30, `In ${fmt(i1, 'A')} = out ${fmt(-i2, 'A')} + ${fmt(i3, 'A')} = ${fmt(-i2 + i3, 'A')}`, { a: 'middle', sz: 15, w: 600 }) +
    t(280, 252, 'Kirchhoff’s current law: the currents entering a node equal the currents leaving it', { a: 'middle', sz: 12, c: GREY })));

  save('kirchhoffs-law-two-loop-circuit.svg', svg(640, 320,
    wire('M110 146V60H179M251 60H389M461 60H530V146M530 194V280H110V194M320 60V134M320 206V280') + bat(110, 170) + bat(530, 170) + resH(215, 60) + resH(425, 60) + resV(320, 170) + dot(320, 60) + dot(320, 280) +
    t(80, 165, 'V1', { a: 'end' }) + t(80, 183, fmt(p.V, 'V'), { a: 'end', c: RED }) + t(562, 165, 'V2') + t(562, 183, fmt(p.V2, 'V'), { c: RED }) +
    t(320, 32, `VA = ${fmt(s.vA, 'V')}`, { a: 'middle', c: RED, w: 600 }) +
    t(215, 92, `R1 ${fmt(p.R1, 'Ω')}`, { a: 'middle', sz: 13 }) + t(215, 109, `${fmt(e.R1.v, 'V')}, ${fmt(i1, 'A')}`, { a: 'middle', sz: 13, c: RED }) + arrH(258, 46, 34, 1) +
    t(425, 92, `R2 ${fmt(p.R2, 'Ω')}`, { a: 'middle', sz: 13 }) + t(425, 109, `${fmt(-e.R2.v, 'V')}, ${fmt(-i2, 'A')}`, { a: 'middle', sz: 13, c: RED }) + arrH(345, 46, 34, 1) +
    t(338, 160, `R3 ${fmt(p.R3, 'Ω')}`, { sz: 13 }) + t(338, 177, `${fmt(e.R3.v, 'V')}, ${fmt(i3, 'A')}`, { sz: 13, c: RED }) + arrV(306, 212, 30, 1) +
    loop(205, 200, 1) + loop(470, 215, 2) +
    t(320, 308, `Loop 1: ${fmt(e.R1.v, 'V')} + ${fmt(e.R3.v, 'V')} = ${fmt(e.R1.v + e.R3.v, 'V')} = V1.   Loop 2: ${fmt(e.R3.v, 'V')} − ${fmt(-e.R2.v, 'V')} = ${fmt(e.R3.v + e.R2.v, 'V')} = V2`, { a: 'middle', sz: 12, c: GREY })));

  const sw = sweep(p, 'V2', 241), xs = sw.xs, ma = (k) => sw.data[k].map((v) => v * 1000);
  // I2 is zero when V2 equals VA with R2 carrying no current: V2 = V1 × R3 / (R1 + R3).
  const v2i2 = (p.V * p.R3) / (p.R1 + p.R3), chk = solve({ ...p, V2: v2i2 }).el.R2.i;
  if (Math.abs(chk) > 1e-12) throw new Error('I2 zero point check failed');
  save('kirchhoffs-law-branch-currents.svg', chart({ title: 'Branch currents as V2 sweeps from −30 V to +30 V (V1 = 10 V)', xs, series: [{ y: ma('i1'), c: '#A78BFA', name: 'I1 into A' }, { y: ma('i2'), c: '#F472B6', name: 'I2 into A' }, { y: ma('i3'), c: '#34D399', name: 'I3 down R3' }], ylab: ['15 mA', '−15 mA', '0'], xlab: 'source V2, −30 V to +30 V', yr: [-15, 15], zero: true, xticks: [-30, -20, -10, 0, 10, 20, 30], marks: [{ x: v2i2, t: `I2 = 0 at V2 = ${fmt(v2i2, 'V')}`, ty: 290 }] }));

  // 4 to 20 mA loop: one series loop, so KVL sets the voltage left for the transmitter.
  const Vs = 24, Rr = 250, Rc = 12, I = 0.02, vr = I * Rr, vc = I * Rc, vt = Vs - vr - 2 * vc;
  save('kirchhoffs-law-4-20ma-loop.svg', svg(600, 310,
    wire('M80 126V60H214M286 60H470V100M470 200V240H396M324 240H286M214 240H80V174') + bat(80, 150) + resH(250, 60) + resH(250, 240) + resH(360, 240) +
    `<rect x="420" y="100" width="100" height="100" rx="8" fill="#EFF6FF" stroke="${INK}" stroke-width="2.5"/>` + t(470, 140, 'Transmitter', { a: 'middle', sz: 13, w: 600 }) + t(470, 160, `gets ${fmt(vt, 'V')}`, { a: 'middle', sz: 13, c: RED }) +
    t(50, 145, '24 V', { a: 'end', c: RED }) + t(50, 163, 'supply', { a: 'end', sz: 12, c: GREY }) +
    t(250, 40, `cable ${fmt(Rc, 'Ω')}: ${fmt(vc, 'V')}`, { a: 'middle', sz: 13 }) + t(250, 274, `cable ${fmt(Rc, 'Ω')}: ${fmt(vc, 'V')}`, { a: 'middle', sz: 13 }) + t(360, 274, `${fmt(Rr, 'Ω')}: ${fmt(vr, 'V')}`, { a: 'middle', sz: 13, c: RED }) + t(360, 216, 'PLC input', { a: 'middle', sz: 12, c: GREY }) +
    arrH(310, 44, 50, 1) + t(370, 48, `I = ${fmt(I, 'A')}`, { c: BLUE, sz: 13 }) +
    t(300, 302, `KVL: 24 V = ${fmt(vc, 'V')} + ${fmt(vt, 'V')} + ${fmt(vr, 'V')} + ${fmt(vc, 'V')}`, { a: 'middle', sz: 13, w: 600 })));
}

// ===== Superposition theorem =====
{
  const p = N({ V: 12, V2: 6, R1: 1000, R2: 2200, R3: 3300 }), s = solve(p);
  const panel = (x0, title, on1, on2, res) => {
    const a = x0 + 30, b = x0 + 220, c = x0 + 125, yT = 70, yB = 200, ym = 135;
    let g = wire(`M${a} ${yT}H${b}M${a} ${yB}H${b}M${c} ${yT}V${yB}M${a} ${yT}V${yB}M${b} ${yT}V${yB}`) + dot(c, yT) + dot(c, yB);
    g += resH((a + c) / 2, yT, 46) + resH((c + b) / 2, yT, 46) + resV(c, ym, 46);
    g += on1 ? bat(a, ym, 17) : t(a + 8, ym + 5, 'short', { sz: 11, c: GREY });
    g += on2 ? bat(b, ym, 17) : t(b - 8, ym + 5, 'short', { sz: 11, c: GREY, a: 'end' });
    g += t((a + c) / 2, yT - 18, 'R1', { a: 'middle', sz: 12 }) + t((c + b) / 2, yT - 18, 'R2', { a: 'middle', sz: 12 }) + t(c + 16, ym + 4, 'R3', { sz: 12 });
    g += t(a, yB + 24, on1 ? `V1 ${fmt(p.V, 'V')}` : 'V1 off', { a: 'middle', sz: 12, c: on1 ? RED : GREY }) + t(b, yB + 24, on2 ? `V2 ${fmt(p.V2, 'V')}` : 'V2 off', { a: 'middle', sz: 12, c: on2 ? RED : GREY });
    g += t(c, 30, title, { a: 'middle', sz: 13, w: 600 }) + t(c, 256, res, { a: 'middle', sz: 14, c: RED, w: 600 });
    return g;
  };
  const va1 = s.only1.v[2], va2 = s.only2.v[2];
  save('superposition-theorem-three-circuits.svg', svg(780, 300,
    panel(0, 'V1 alone (V2 shorted)', true, false, `VA′ = ${fmt(va1, 'V')}`) + t(262, 140, '+', { sz: 28, a: 'middle', c: GREY }) +
    panel(265, 'V2 alone (V1 shorted)', false, true, `VA″ = ${fmt(va2, 'V')}`) + t(527, 140, '=', { sz: 28, a: 'middle', c: GREY }) +
    panel(530, 'Both sources', true, true, `VA = ${fmt(s.vA, 'V')}`) +
    t(390, 288, `R1 = 1 kΩ, R2 = 2.2 kΩ, R3 = 3.3 kΩ.  ${fmt(va1, 'V')} + ${fmt(va2, 'V')} = ${fmt(va1 + va2, 'V')}`, { a: 'middle', sz: 12, c: GREY })));

  const sw = sweep(p, 'V2', 241), xs = sw.xs, a = sweep({ ...p, view: 'v1' }, 'V2', 241), b = sweep({ ...p, view: 'v2' }, 'V2', 241);
  const sum = xs.map((_, i) => a.data.vA[i] + b.data.vA[i]);
  if (sum.some((v, i) => Math.abs(v - sw.data.vA[i]) > 1e-9)) throw new Error('superposition sum check failed');
  save('superposition-theorem-linearity.svg', chart({ title: 'Node voltage VA as V2 sweeps (V1 = 12 V held)', xs, series: [{ y: a.data.vA, c: '#A78BFA', name: `VA′ from V1 alone: ${fmt(va1, 'V')}, flat` }, { y: b.data.vA, c: '#22D3EE', name: 'VA″ from V2 alone: a straight line through zero' }, { y: sw.data.vA, c: '#FBBF24', name: 'VA with both sources = VA′ + VA″', w: 3.2 }, { y: sum, c: '#0E1828', name: '', dash: true, w: 1.4 }], ylab: ['20 V', '−20 V', '0'], xlab: 'source V2, −30 V to +30 V', yr: [-20, 20], legLeft: true, zero: true, xticks: [-30, -20, -10, 0, 10, 20, 30], marks: [{ x: p.V2, t: `V2 = ${fmt(p.V2, 'V')}: VA = ${fmt(s.vA, 'V')}`, ty: 290 }] }));

  const P3 = sw.data.P3.map((v) => v * 1000), P3s = xs.map((_, i) => (a.data.P3[i] + b.data.P3[i]) * 1000);
  const p3 = s.el.R3.p, p3s = s.only1.el.R3.p + s.only2.el.R3.p;
  save('superposition-theorem-power.svg', chart({ title: 'Power in R3: the true value against the wrong superposition sum', xs, series: [{ y: P3, c: '#FBBF24', name: 'True power in R3 (both sources)' }, { y: P3s, c: '#F472B6', name: 'P3′ + P3″ (adding powers: wrong)', dash: true }], ylab: ['80 mW', '0'], xlab: 'source V2, −30 V to +30 V (V1 = 12 V)', yr: [0, 80], legLeft: true, xticks: [-30, -20, -10, 0, 10, 20, 30], marks: [{ x: p.V2, t: `V2 = 6 V: true ${fmt(p3, 'W')}, sum ${fmt(p3s, 'W')}`, ty: 70 }] }));
}

// ===== Thevenin's theorem =====
{
  const p = T({ V: 12, R1: 1000, R2: 2200, R3: 470, RL: 1000 }), s = solve(p), e = s.el;
  const y1 = 70, y2 = 210, ym = 140;
  let g = wire(`M40 ${ym - 24}V${y1}H64M136 ${y1}H190M190 ${y1}H209M271 ${y1}H290M40 ${ym + 24}V${y2}H290M190 ${y1}V${ym - 36}M190 ${ym + 36}V${y2}`) + bat(40, ym) + resH(100, y1, 60) + resV(190, ym) + resH(240, y1, 60) + dot(190, y1) + dot(190, y2) + term(290, y1) + term(290, y2);
  g += t(100, y1 - 18, 'R1 1 kΩ', { a: 'middle', sz: 12 }) + t(240, y1 - 18, 'R3 470 Ω', { a: 'middle', sz: 12 }) + t(172, ym + 4, 'R2 2.2 kΩ', { a: 'end', sz: 12 }) + t(72, ym + 4, '12 V', { sz: 12, c: RED });
  g += t(300, y1 + 4, 'A', { sz: 13, w: 600 }) + t(300, y2 + 4, 'B', { sz: 13, w: 600 }) + t(165, 30, 'The network', { a: 'middle', sz: 13, w: 600 });
  g += t(345, ym + 8, '=', { sz: 28, a: 'middle', c: GREY });
  g += wire(`M390 ${ym - 24}V${y1}H435M495 ${y1}H540M390 ${ym + 24}V${y2}H540`) + bat(390, ym) + resH(465, y1, 60) + term(540, y1) + term(540, y2);
  g += t(465, y1 - 18, `Rth ${fmt(s.rth, 'Ω')}`, { a: 'middle', sz: 12, c: RED }) + t(422, ym + 4, `Vth ${fmt(s.voc, 'V')}`, { sz: 12, c: RED }) + t(465, 30, 'Thevenin equivalent', { a: 'middle', sz: 13, w: 600 });
  g += t(585, ym + 8, '=', { sz: 28, a: 'middle', c: GREY });
  g += wire(`M630 ${y1}H770M630 ${y2}H770M630 ${y1}V${ym - 22}M630 ${ym + 22}V${y2}M710 ${y1}V${ym - 36}M710 ${ym + 36}V${y2}`) + isrc(630, ym) + resV(710, ym) + dot(710, y1) + dot(710, y2) + term(770, y1) + term(770, y2);
  g += t(655, y2 + 26, `IN ${fmt(s.isc, 'A')}`, { a: 'middle', sz: 12, c: RED }) + t(724, ym + 4, `Rth`, { sz: 12, c: RED }) + t(724, ym + 20, fmt(s.rth, 'Ω'), { sz: 12, c: RED }) + t(700, 30, 'Norton equivalent', { a: 'middle', sz: 13, w: 600 });
  g += t(400, 280, `Any load across A and B sees the same thing in all three: 1 kΩ gets ${fmt(s.vL, 'V')} and ${fmt(e.RL.i, 'A')}`, { a: 'middle', sz: 12, c: GREY });
  save('thevenins-theorem-equivalent.svg', svg(800, 300, g));

  const r12 = (p.R1 * p.R2) / (p.R1 + p.R2);
  save('thevenins-theorem-steps.svg', svg(700, 230,
    box(10, 20, 210, 160, 'Step 1: Vth, load removed', ['Open circuit at A and B', 'Vth = 12 V × 2.2 k / 3.2 k', `= ${fmt(s.voc, 'V')}`]) + next(226, 100) +
    box(256, 20, 200, 160, 'Step 2: Rth, source shorted', ['Look back into A and B', `470 Ω + 1 k ‖ 2.2 k`, `= 470 Ω + ${fmt(r12, 'Ω')}`, `= ${fmt(s.rth, 'Ω')}`]) + next(462, 100) +
    box(492, 20, 198, 160, 'Step 3: put the load back', [`IL = Vth / (Rth + RL)`, `= ${fmt(s.voc, 'V')} / ${fmt(s.rth + p.RL, 'Ω')}`, `= ${fmt(e.RL.i, 'A')}`]) +
    t(350, 214, `VL = IL × RL = ${fmt(s.vL, 'V')} for RL = 1 kΩ. A new load only needs step 3 again.`, { a: 'middle', sz: 13, c: GREY })));

  const sw = sweep(p, 'RL', 241), th = theory(p);
  // Check: the peak of the sweep sits at RL = Rth and equals Vth² / 4Rth.
  const ipk = sw.data.PL.indexOf(Math.max(...sw.data.PL));
  if (Math.abs(Math.log10(sw.xs[ipk] / s.rth)) > 0.03 || Math.abs(sw.data.PL[ipk] - th.Pmax) / th.Pmax > 1e-3) throw new Error('max power check failed');
  const PL = sw.data.PL.map((v) => v * 1000);
  save('thevenins-theorem-max-power.svg', chart({ title: 'Load power against load resistance (12 V network, Rth = ' + fmt(s.rth, 'Ω') + ')', xs: sw.xs, logx: true, series: [{ y: PL, c: '#FBBF24', name: `Load power PL, peak ${fmt(th.Pmax, 'W')} at RL = Rth` }], ylab: ['16 mW', '0'], xlab: 'load resistance RL, 10 Ω to 1 MΩ (log scale)', yr: [0, 16], legLeft: true, legY: 20, xticks: [10, 100, 1e3, 1e4, 1e5, 1e6], marks: [{ x: s.rth, t: `RL = Rth = ${fmt(s.rth, 'Ω')}`, ty: 290 }, { y: th.Pmax * 1000, t: `Pmax = Vth² / 4Rth = ${fmt(th.Pmax, 'W')}`, right: true }] }));
}
