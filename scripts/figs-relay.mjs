// Figures and numbers for the relay article. Run: node scripts/figs-relay.mjs
// Relay: Omron G2R 12 VDC coil (catalog K013-E2-12A-X): 275 Ω, 43.6 mA, inductance 1.15 H armature open and 2.29 H
// armature closed (reference values), must operate 70 %, must release 15 %. Driver: onsemi P2N2222A (VCEO 40 V,
// VBE(sat) 1.2 V max and VCE(sat) 0.3 V max at IC = 150 mA, IB = 15 mA). Diode: Vishay 1N4148 (VF 1 V at 10 mA).
// Zeners: Vishay 1N4742A to 1N4749A (12, 15, 18, 24 V). Waveforms come from the relay coil mode of src/sim/rlc.js.
import { writeFileSync } from 'node:fs';
import * as RLC from '../src/sim/rlc.js';
import { fmtSI } from '../src/sim/format.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const INK = '#0F172A', RED = '#BE123C', GREY = '#475569';
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };
const fx = (v, d = 3) => v.toFixed(d);

// ---------- worked example numbers ----------
const V = 12, R = 275, Loff = 1.15, Lon = 2.29, pull = 0.7, rel = 0.15, Vf = 1, Vz = 15, VCEO = 40, Vgpio = 3.3, VBE = 1.2;
const If = V / R, Ip = (pull * V) / R, Ir = (rel * V) / R, tauOff = Loff / R, tauOn = Lon / R;
const tp = -tauOff * Math.log(1 - Ip / If);
const trel = (Vc, tau = tauOn) => tau * Math.log((If + Vc / R) / (Ir + Vc / R));
const IB = If / 10, RBmax = (Vgpio - VBE) / IB, RB = 470, IBact = (Vgpio - VBE) / RB;
console.log('WE: coil current', fx(If * 1e3, 3), 'mA; IB (gain 10)', fx(IB * 1e3, 3), 'mA; RB max', fx(RBmax, 1), 'Ω; with 470 Ω IB', fx(IBact * 1e3, 3), 'mA');
console.log('WE: Ip', fx(Ip * 1e3, 3), 'mA, Ir', fx(Ir * 1e3, 3), 'mA, tau open', fx(tauOff * 1e3, 3), 'ms, tau closed', fx(tauOn * 1e3, 3), 'ms');
console.log('WE: pull-in', fx(tp * 1e3, 3), 'ms; release diode', fx(trel(Vf) * 1e3, 3), 'ms; release diode+15 V Zener', fx(trel(Vf + Vz) * 1e3, 3), 'ms; no clamp (40 V)', fx(trel(VCEO - V) * 1e3, 3), 'ms');
console.log('WE: peaks', V + Vf, V + Vf + Vz, VCEO, 'V; stored energy closed', fx(0.5 * Lon * If * If * 1e3, 4), 'mJ; coil power', fx(V * V / R * 1e3, 1), 'mW');
console.log('WE: with diode, release at 1.15 H', fx(trel(Vf, tauOff) * 1e3, 3), 'ms');

// Lab default (what the reader sees first): engine values.
const P0 = { circ: 'relay', ...RLC.RELAY_DEFAULTS };
for (const clamp of ['diode', 'dz', 'none']) { const a = RLC.relayAccuracy({ ...P0, clamp }); console.log('lab', clamp, a.rows.map((r) => `${r.name}: ${fmtSI(r.sim, r.unit)}`).join('; ')); }
console.log('lab 2.29 H', ['diode', 'dz', 'none'].map((c) => fmtSI(RLC.relayTheory({ ...P0, Lc: 2.29, clamp: c }).trel, 's')).join(', '));
console.log('lab 12 V coil at 8 V:', RLC.relayTheory({ ...P0, V: 8 }).pulled, ' at 8.5 V:', fmtSI(RLC.relayTheory({ ...P0, V: 8.5 }).tp, 's'), ' at 9 V:', fmtSI(RLC.relayTheory({ ...P0, V: 9 }).tp, 's'));

// ---------- helpers ----------
const svg = (w, h, body) => { const H = h + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const W_ = (d, c = INK, w = 2.5, dash = '') => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
const t = (x, y, s, { c = INK, a = 'start', sz = 14, w = 400 } = {}) => `<text x="${x}" y="${y}" ${F} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="${INK}"/>`;
const resH = (x, y, w = 60) => `<rect x="${x - w / 2}" y="${y - 10}" width="${w}" height="20" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5"/>`;
const gnd = (x, y) => W_(`M${x} ${y - 12}V${y}M${x - 16} ${y}H${x + 16}M${x - 10} ${y + 6}H${x + 10}M${x - 4} ${y + 12}H${x + 4}`);
const circ = (x, y) => `<circle cx="${x}" cy="${y}" r="5" fill="#fff" stroke="${INK}" stroke-width="2"/>`;

function chart({ title, xr, yr, xt, yt, xl, yl, series = [], marks = [], xlab, ylab, h = 300, leg = [] }) {
  const W = 720, L = 78, Rr = 696, y0 = 48, H = h + 116;
  const X = (v) => L + ((v - xr[0]) / (xr[1] - xr[0])) * (Rr - L), Y = (v) => y0 + h - ((v - yr[0]) / (yr[1] - yr[0])) * h;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><defs><clipPath id="plot"><rect x="${L}" y="${y0 - 2}" width="${Rr - L}" height="${h + 4}"/></clipPath></defs><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="28" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  s += `<g stroke="#1E293B">${xt.map((v) => `<path d="M${X(v)} ${y0}V${y0 + h}"/>`).join('')}${yt.map((v) => `<path d="M${L} ${Y(v)}H${Rr}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${xt.map((v) => `<text x="${X(v)}" y="${y0 + h + 17}" text-anchor="middle">${xl(v)}</text>`).join('')}${yt.map((v) => `<text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${yl(v)}</text>`).join('')}</g>`;
  marks.forEach((m) => {
    if (m.x !== undefined) s += `<path d="M${X(m.x)} ${y0}V${y0 + h}" stroke="${m.c ?? '#64748B'}" stroke-dasharray="4 4"/><text x="${X(m.x) + (m.left ? -5 : 5)}" y="${y0 + (m.ty ?? 14)}" ${M} font-size="11" fill="${m.c ?? '#CBD5E1'}" text-anchor="${m.left ? 'end' : 'start'}">${m.t}</text>`;
    else s += `<path d="M${L} ${Y(m.y)}H${Rr}" stroke="${m.c ?? '#64748B'}" stroke-dasharray="4 4"/><text x="${m.tx ? X(m.tx) : L + 6}" y="${Y(m.y) + (m.below ? 15 : -6)}" ${M} font-size="11" fill="${m.c ?? '#CBD5E1'}" text-anchor="${m.right ? 'end' : 'start'}">${m.t}</text>`;
  });
  series.forEach((sr) => { let d = ''; sr.x.forEach((x, i) => (d += `${i ? 'L' : 'M'}${X(x).toFixed(2)} ${Y(sr.y[i]).toFixed(2)}`)); s += `<path d="${d}" fill="none" stroke="${sr.c}" stroke-width="${sr.w ?? 2.4}" clip-path="url(#plot)"${sr.dash ? ` stroke-dasharray="${sr.dash}"` : ''}/>`; });
  leg.forEach((g, i) => { s += `<text x="${g.x ?? Rr - 10}" y="${(g.y ?? y0 + 20) + i * 18}" text-anchor="${g.a ?? 'end'}" ${F} font-size="12" fill="${g.c}">${g.t}</text>`; });
  s += `<text x="${(L + Rr) / 2}" y="${y0 + h + 40}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${xlab}</text>`;
  s += `<text transform="translate(16 ${y0 + h / 2}) rotate(-90)" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${ylab}</text>`;
  return s + brand(W, H, { dark: true }) + '</svg>';
}

// ---------- Figure 1: driver circuit ----------
{
  let b = '';
  // supply rail and ground rail
  b += W_('M300 50H520') + t(300, 40, '+12 V', { c: RED, w: 600 }) + W_('M220 400H420') + gnd(330, 412) + dot(330, 400);
  // GPIO and base resistor
  b += circ(60, 250) + t(60, 232, 'GPIO', { a: 'middle', w: 600, sz: 13 }) + t(60, 280, '3.3 V MCU', { a: 'middle', sz: 12, c: GREY });
  b += W_('M65 250H130M190 250H250') + resH(160, 250) + t(160, 232, 'RB 470 Ω', { a: 'middle', sz: 12, w: 600 });
  // NPN
  b += W_('M250 225V275', INK, 3.5) + W_('M250 237L290 215V180M250 263L290 285V400') + `<path d="M290 285l-13 -2l6 -9z" fill="${INK}"/>` + t(302, 262, 'Q1 P2N2222A', { sz: 12, w: 600 }) + t(302, 278, 'VCEO 40 V', { sz: 12, c: GREY }) + dot(290, 400);
  b += W_('M220 250V300M220 340V400') + `<rect x="211" y="300" width="18" height="40" rx="3" fill="#FFF1F2" stroke="${INK}" stroke-width="2"/>` + dot(220, 250) + dot(220, 400);
  b += t(202, 318, 'pull-down', { a: 'end', sz: 11, c: GREY }) + t(202, 332, '(optional)', { a: 'end', sz: 11, c: GREY });
  // coil
  b += W_('M290 180H360V160M360 80V50') + dot(360, 50);
  b += `<rect x="340" y="80" width="40" height="80" rx="3" fill="#F8FAFC" stroke="${INK}" stroke-width="2.5"/>` + W_('M340 160L380 80', INK, 1.5);
  b += t(330, 110, 'K1 coil', { a: 'end', sz: 12, w: 600 }) + t(330, 126, '275 Ω', { a: 'end', sz: 12, c: GREY }) + t(330, 142, '1.15 to 2.29 H', { a: 'end', sz: 12, c: GREY });
  // flyback diode (cathode to +12 V) with optional Zener in series
  b += W_('M360 180H460V158M460 80V50') + dot(360, 180) + dot(460, 50);
  b += `<path d="M448 158h24l-12 -18z" fill="#fff" stroke="${INK}" stroke-width="2"/>` + W_('M448 140H472') + W_('M460 140V122');
  b += `<rect x="436" y="80" width="48" height="44" rx="4" fill="#FFFBEB" stroke="#D97706" stroke-dasharray="4 3"/>` + `<path d="M450 92h20l-10 16z" fill="#fff" stroke="#B45309" stroke-width="2"/>` + W_('M448 108H472M448 108l-4 -5M472 108l4 5', '#B45309', 2) + W_('M460 80V92', '#B45309', 2);
  b += t(494, 150, 'D1 1N4148', { sz: 12, w: 600 }) + t(494, 166, 'flyback diode', { sz: 12, c: GREY });
  b += t(494, 98, 'D2 1N4744A, 15 V', { sz: 12, w: 600, c: '#B45309' }) + t(494, 114, 'optional: fast release', { sz: 12, c: '#B45309' });
  b += t(372, 200, 'switch node: 0 V on,', { sz: 12, c: RED }) + t(372, 216, 'V + Vc at turn off', { sz: 12, c: RED });
  // contacts
  b += `<rect x="560" y="200" width="200" height="190" rx="8" fill="#F8FAFC" stroke="#94A3B8" stroke-dasharray="5 4"/>` + t(660, 222, 'K1 contacts (SPDT),', { a: 'middle', sz: 12, c: GREY, w: 600 }) + t(660, 238, 'moved by the armature', { a: 'middle', sz: 12, c: GREY });
  b += circ(620, 320) + t(608, 324, 'COM', { a: 'end', sz: 12, w: 600 }) + circ(720, 270) + t(732, 274, 'NC', { sz: 12, w: 600 }) + circ(720, 320) + t(732, 324, 'NO', { sz: 12, w: 600 });
  b += W_('M624 317L712 274') + t(660, 372, 'drawn with the coil off', { a: 'middle', sz: 11, c: GREY });
  save('relay-driver-circuit.svg', svg(780, 430, b));
}

// ---------- Figures 2 and 3: lab engine waveforms, lab defaults (G2R 12 V, 1.15 H), three clamps ----------
const runs = [['diode', '#22D3EE', 'Flyback diode, Vc 1 V'], ['dz', '#FBBF24', 'Diode + 15 V Zener, Vc 16 V'], ['none', '#F87171', 'No clamp, 40 V breakdown, Vc 28 V']].map(([clamp, c, name]) => {
  const r = RLC.relayResponse({ ...P0, clamp }), th = r.th; return { clamp, c, name, r: r.rec, th };
});
{
  const th = runs[0].th, Ton = th.Ton * 1e3;
  const series = runs.map((q) => ({ x: q.r.t.map((v) => v * 1e3), y: q.r.i.map((v) => v * 1e3), c: q.c, w: q.clamp === 'diode' ? 3 : 2.2 }));
  save('relay-coil-current.svg', chart({
    title: 'G2R 12 V coil current: switch on at 0, off at ' + Ton + ' ms (lab engine, L = 1.15 H)', xr: [0, 80], yr: [0, 50], xt: [0, 10, 20, 30, 40, 50, 60, 70, 80], yt: [0, 10, 20, 30, 40, 50],
    xl: (v) => `${v} ms`, yl: (v) => `${v} mA`, series, xlab: 'time', ylab: 'coil current',
    marks: [{ y: th.Ip * 1e3, t: `pull-in Ip = ${fx(th.Ip * 1e3, 2)} mA`, c: '#34D399', tx: 20 }, { y: th.Ir * 1e3, t: `drop-out Ir = ${fx(th.Ir * 1e3, 2)} mA`, c: '#F472B6', tx: 20 },
      { x: th.tp * 1e3, t: `pull-in ${fx(th.tp * 1e3, 2)} ms`, c: '#34D399', ty: 150 }, { x: Ton, t: 'switch off', c: '#94A3B8', ty: 14 }],
    leg: runs.map((q) => ({ t: `${q.name}: release ${fx(q.th.trel * 1e3, 2)} ms`, c: q.c, x: 120, y: 246, a: 'start' })),
  }));
}
{
  const Ton = runs[0].th.Ton;
  const series = runs.map((q) => { const x = [], y = []; q.r.t.forEach((v, k) => { const tt = (v - Ton) * 1e3; if (tt >= -2 && tt <= 14) { x.push(tt); y.push(q.r.vsw[k]); } }); return { x, y, c: q.c, w: 2.6 }; });
  save('relay-switch-voltage.svg', chart({
    title: 'Voltage across the transistor at turn off, same coil and clamps (lab engine)', xr: [-2, 14], yr: [0, 50], xt: [-2, 0, 2, 4, 6, 8, 10, 12, 14], yt: [0, 10, 20, 30, 40, 50],
    xl: (v) => `${String(v).replace('-', '−')} ms`, yl: (v) => `${v} V`, series, xlab: 'time after the switch opens', ylab: 'switch voltage VCE',
    marks: [{ y: 40, t: 'P2N2222A VCEO = 40 V', c: '#F87171', tx: 4.5, below: false }, { y: 12, t: 'supply 12 V', c: '#94A3B8', tx: 4, below: true }],
    leg: runs.map((q) => ({ t: `${q.name}: peak ${fx(q.th.Vpk, 0)} V for ${fx(q.th.t0 * 1e3, 2)} ms`, c: q.c, x: 690, y: 150 })),
  }));
}

// ---------- Figure 4: release time against clamp, armature closed (2.29 H), steady coil current ----------
{
  const rows = [
    { n: '1N4148 diode only', Vc: Vf, c: '#22D3EE' },
    { n: '+ 1N4742A 12 V Zener', Vc: Vf + 12, c: '#FBBF24' },
    { n: '+ 1N4744A 15 V Zener', Vc: Vf + 15, c: '#FBBF24' },
    { n: '+ 1N4746A 18 V Zener', Vc: Vf + 18, c: '#FBBF24' },
    { n: '+ 1N4749A 24 V Zener', Vc: Vf + 24, c: '#FB923C' },
    { n: 'No clamp, 40 V breakdown', Vc: VCEO - V, c: '#F87171' },
  ].map((r) => ({ ...r, tr: trel(r.Vc), pk: V + r.Vc }));
  rows.forEach((r) => console.log('fig4', r.n, 'Vc', r.Vc, 'release', fx(r.tr * 1e3, 3), 'ms, peak', r.pk, 'V'));
  const W = 720, H = 400, L = 230, Rr = 560, top = 58, bh = 28, gap = 16, Tm = 14;
  const X = (v) => L + (v / Tm) * (Rr - L);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/><text x="${W / 2}" y="28" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">Release time and switch peak, G2R 12 V coil (2.29 H, armature closed)</text>`;
  const yEnd = top + rows.length * (bh + gap) - gap;
  s += `<g stroke="#1E293B">${[0, 2, 4, 6, 8, 10, 12, 14].map((v) => `<path d="M${X(v)} ${top - 6}V${yEnd + 6}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${[0, 2, 4, 6, 8, 10, 12, 14].map((v) => `<text x="${X(v)}" y="${yEnd + 22}" text-anchor="middle">${v} ms</text>`).join('')}</g>`;
  s += `<text x="${Rr + 100}" y="${top - 14}" text-anchor="middle" ${F} font-size="12" fill="#94A3B8">peak VCE</text>`;
  rows.forEach((r, k) => {
    const y = top + k * (bh + gap);
    s += `<text x="${L - 10}" y="${y + bh / 2 + 4}" text-anchor="end" ${F} font-size="12.5" fill="#E2E8F0">${r.n}</text>`;
    s += `<rect x="${L}" y="${y}" width="${X(r.tr * 1e3) - L}" height="${bh}" rx="3" fill="${r.c}" opacity="0.85"/>`;
    s += `<text x="${X(r.tr * 1e3) + 8}" y="${y + bh / 2 + 4}" ${M} font-size="12" fill="#E2E8F0">${fx(r.tr * 1e3, 2)} ms</text>`;
    s += `<text x="${Rr + 100}" y="${y + bh / 2 + 4}" text-anchor="middle" ${M} font-size="12" fill="${r.pk >= VCEO ? '#F87171' : '#E2E8F0'}">${r.pk} V</text>`;
  });
  s += `<text x="${W / 2}" y="${H - 34}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">release = τ ln((I0 + Vc/R) / (Ir + Vc/R)), τ = 8.33 ms, I0 = 43.6 mA, Ir = 6.55 mA</text>${brand(W, H, { dark: true })}</svg>`;
  save('relay-release-vs-clamp.svg', s);
}
