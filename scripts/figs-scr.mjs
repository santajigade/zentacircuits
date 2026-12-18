// Figures and numbers for the SCR article (18 Dec 2026). Run: node scripts/figs-scr.mjs
// Device: ST TN1205H datasheet limits (IGT 5 mA, VGT 1.3 V, IL 40 mA, IH 20 mA, Vt0 0.80 V, Rd 30 mΩ, Rth(j-a)
// 60 °C/W in TO-220AB, Tj max 150 °C). Every waveform and number comes from src/sim/powerswitch.js.
import { writeFileSync } from 'node:fs';
import * as PS from '../src/sim/powerswitch.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const INK = '#0F172A', RED = '#BE123C', GREY = '#475569';
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };
const fx = (v, d = 3) => v.toFixed(d);

// ---------- numbers for the article ----------
const D = PS.TN1205H;
{
  const t = PS.theoryDC({}), t470 = PS.theoryDC({ R: 470 });
  console.log('DC 12 V 220 Ω: Ion', fx(t.Ion * 1e3), 'mA, VT', fx(t.v1, 4), 'V, after step', fx(t.I2 * 1e3), 'mA; 470 Ω: Ion', fx(t470.Ion * 1e3), 'mA latched', t470.latched);
  for (const L of [10e-3, 20e-3, 100e-3]) { const q = PS.theoryDC({ L }); console.log(`  L ${L}: tau ${fx(q.tau * 1e6, 2)} µs, twMin ${fx(q.twMin * 1e6, 2)} µs, iGE(100 µs) ${fx(q.iGE * 1e3)} mA, latched ${q.latched}`); }
  console.log('  supply for IH at 220 Ω:', fx(D.Vt0 + D.IH * (220 + D.Rd), 3), 'V; Vs for IL at 220 Ω:', fx(D.Vt0 + D.IL * (220 + D.Rd), 3), 'V');
  console.log('  gate: (5 − 1.3)/360 =', fx(((5 - 1.3) / 360) * 1e3), 'mA; 1 kΩ:', fx(((5 - 1.3) / 1000) * 1e3), 'mA; RG max for 5 mA at 5 V:', fx((5 - 1.3) / 5e-3, 1), 'Ω');
  console.log('  AN4608 RG:', fx((4.5 - 0.4 - 1.4) / (6.8e-3 * 1.05), 2), 'Ω');
}
const WE = { src: '230', alpha: 60, Rac: 47 }, TA = 40;
{
  const a = PS.analyseAC(WE), t = a.th, Vm = a.S.Vm, R = WE.Rac;
  const iavI = t.ideal.vavg / R, irmsI = t.ideal.vrms / R, pdI = D.Vt0 * iavI + D.Rd * irmsI ** 2;
  console.log('WE: Vm', fx(Vm, 2), 'Vavg ideal', fx(t.ideal.vavg, 3), 'Vrms ideal', fx(t.ideal.vrms, 3), 'IT(AV)', fx(iavI, 4), 'IT(RMS)', fx(irmsI, 4));
  console.log('WE: Pd = 0.8 ×', fx(iavI, 4), '+ 0.03 ×', fx(irmsI, 4), '² =', fx(D.Vt0 * iavI, 4), '+', fx(D.Rd * irmsI ** 2, 4), '=', fx(pdI, 4), 'W; Tj', fx(TA + pdI * D.RthJA, 2));
  console.log('WE lab (with drop): Pd', fx(a.meas.pd, 4), 'W, Tj', fx(TA + a.meas.pd * D.RthJA, 2), 'P load', fx(a.meas.p, 2), 'W, Iav', fx(a.meas.iav, 4), 'Irms', fx(a.meas.irms, 4), 'ipk', fx(a.meas.ipk, 3), 'cond', fx(a.meas.cond, 3), 'off', fx(a.meas.off, 3));
  const f = PS.analyseAC({ ...WE, alpha: 0 });
  console.log('WE full (α 0): P', fx(f.meas.p, 2), 'Pd', fx(f.meas.pd, 4), 'Tj', fx(TA + f.meas.pd * D.RthJA, 2), '; Pd max for 150 °C', fx((150 - TA) / D.RthJA, 4));
  for (const src of ['120', '230']) for (const al of [0, 60, 90, 120]) { const b = PS.analyseAC({ src, alpha: al, Rac: 47 }); console.log(`table ${src} V α ${al}: Vavg ${fx(b.meas.vavg, 2)} (ideal ${fx(b.th.ideal.vavg, 2)}), Vrms ${fx(b.meas.vrms, 2)}, P ${fx(b.meas.p, 1)} W, cond ${fx(b.meas.cond, 2)}°, Pd ${fx(b.meas.pd, 3)} W`); }
  const z = PS.analyseAC({ alpha: 0, Rac: 4700, tw: 100e-6 }); console.log('α 0, 4.7 kΩ, 100 µs: cond', fx(z.meas.cond, 3), 'latched', z.c.latched, 'Vrms', fx(z.meas.vrms, 4));
  const z2 = PS.analyseAC({ alpha: 0, Rac: 4700, tw: 1e-3 }); console.log('α 0, 4.7 kΩ, 1 ms: cond', fx(z2.meas.cond, 3), 'latched', z2.c.latched);
}

// ---------- helpers ----------
const svg = (w, h, body) => { const H = h + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const W_ = (d, c = INK, w = 2.5) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linejoin="round"/>`;
const t = (x, y, s, { c = INK, a = 'start', sz = 13, w = 400 } = {}) => `<text x="${x}" y="${y}" ${F} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="${INK}"/>`;
const arrow = (x1, y1, x2, y2, c = INK) => { const a = Math.atan2(y2 - y1, x2 - x1), L = 11, w = 5; const bx = x2 - L * Math.cos(a), by = y2 - L * Math.sin(a); return `<path d="M${x2} ${y2}L${(bx + w * Math.sin(a)).toFixed(1)} ${(by - w * Math.cos(a)).toFixed(1)}L${(bx - w * Math.sin(a)).toFixed(1)} ${(by + w * Math.cos(a)).toFixed(1)}Z" fill="${c}"/>`; };

// ---------- Figure 1: symbol, four layers and the two-transistor model ----------
{
  let b = '';
  // Symbol
  b += W_('M120 40V118M120 166V290') + `<path d="M94 118H146L120 164Z" fill="#FFF1F2" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>` + W_('M94 166H146', INK, 3);
  b += W_('M128 170L160 204H196');
  b += t(120, 32, 'A (anode)', { a: 'middle', w: 600 }) + t(120, 308, 'K (cathode)', { a: 'middle', w: 600 }) + t(200, 208, 'G', { w: 700, c: RED });
  b += t(120, 352, 'Symbol', { a: 'middle', c: GREY, w: 600 });
  // Four layers
  const lx = 262, lw = 120, ly = [70, 118, 166, 214, 262], cols = ['#FFE4E6', '#DBEAFE', '#FFE4E6', '#DBEAFE'], nm = ['P', 'N', 'P', 'N'];
  for (let k = 0; k < 4; k++) b += `<rect x="${lx}" y="${ly[k]}" width="${lw}" height="48" fill="${cols[k]}" stroke="${INK}" stroke-width="2"/>` + t(lx + lw / 2, ly[k] + 30, nm[k], { a: 'middle', sz: 17, w: 700, c: k % 2 ? '#1D4ED8' : RED });
  b += W_(`M${lx + lw / 2} 40V70M${lx + lw / 2} 262V310`);
  b += W_(`M${lx + lw} 190H${lx + lw + 30}`) + t(lx + lw + 36, 195, 'G', { w: 700, c: RED });
  b += t(lx + lw / 2, 32, 'A', { a: 'middle', w: 600 }) + t(lx + lw / 2, 328, 'K', { a: 'middle', w: 600 });
  [['J1', 118], ['J2', 166], ['J3', 214]].forEach(([j, y]) => { b += t(lx - 8, y + 4, j, { a: 'end', sz: 12, c: GREY, w: 600 }); });
  b += t(lx + lw / 2, 352, 'Four layers, three junctions', { a: 'middle', c: GREY, w: 600 });
  // Two-transistor model: Q1 PNP on top, Q2 NPN below, each collector drives the other base.
  b += W_('M530 40V80L560 103') + arrow(530, 80, 556, 100) + W_('M560 92V138', INK, 4) + W_('M560 127L530 150V230');
  b += W_('M560 115H624V196') + W_('M594 214V258', INK, 4) + W_('M594 222L624 196') + W_('M594 250L624 273V300') + arrow(594, 250, 620, 270);
  b += W_('M530 236H594') + dot(530, 236) + W_('M530 236H478') + t(470, 241, 'G', { a: 'end', w: 700, c: RED });
  b += t(530, 32, 'A', { a: 'middle', w: 600 }) + t(624, 318, 'K', { a: 'middle', w: 600 });
  b += t(574, 92, 'Q1 (PNP)', { sz: 12, c: GREY, w: 600 }) + t(634, 232, 'Q2 (NPN)', { sz: 12, c: GREY, w: 600 });
  b += t(567, 352, 'Two-transistor model', { a: 'middle', c: GREY, w: 600 });
  b += t(360, 384, 'Gate current turns Q2 on, Q2 pulls base current out of Q1, and Q1 feeds it back into the base of Q2.', { a: 'middle', c: RED, sz: 12.5, w: 600 });
  b += t(360, 402, 'Once that loop gain passes 1, the pair holds itself on with no gate current.', { a: 'middle', c: GREY, sz: 12.5 });
  save('scr-structure.svg', svg(720, 410, b));
}

// ---------- dark stacked waveform helper ----------
function stack({ title, panels, xmax, xt, xl, foot }) {
  const W = 720, L = 84, Rr = 696, y00 = 56, gap = 30;
  const H = y00 + panels.reduce((s, p) => s + p.h, 0) + gap * (panels.length - 1) + 74 + 18 * ([].concat(foot).length - 1);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="28" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  let y0 = y00;
  const X = (x) => L + (x / xmax) * (Rr - L);
  panels.forEach((p) => {
    const Y = (v) => y0 + p.h - ((v - p.yr[0]) / (p.yr[1] - p.yr[0])) * p.h;
    s += `<rect x="${L}" y="${y0}" width="${Rr - L}" height="${p.h}" fill="none" stroke="#1E293B"/>`;
    s += `<g stroke="#1E293B">${xt.map((v) => `<path d="M${X(v)} ${y0}V${y0 + p.h}"/>`).join('')}</g>`;
    if (p.yr[0] < 0) s += `<path d="M${L} ${Y(0)}H${Rr}" stroke="#334155"/>`;
    (p.hl ?? []).forEach((h) => { s += `<path d="M${L} ${Y(h.y)}H${Rr}" stroke="${h.c}" stroke-dasharray="5 5"/><text x="${Rr - 6}" y="${Y(h.y) - 5}" ${M} font-size="11" fill="${h.c}" text-anchor="end">${h.t}</text>`; });
    p.series.forEach((sr) => { let d = ''; sr.x.forEach((x, i) => (d += `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(sr.y[i]).toFixed(1)}`)); s += `<path d="${d}" fill="none" stroke="${sr.c}" stroke-width="${sr.w ?? 2.4}"${sr.op ? ` stroke-opacity="${sr.op}"` : ''}/>`; });
    (p.rects ?? []).forEach((r) => { s += `<rect x="${(X(r.x0) - (r.min ? r.min / 2 : 0)).toFixed(1)}" y="${Y(r.y)}" width="${Math.max(r.min ?? 2, X(r.x1) - X(r.x0))}" height="${Y(p.yr[0]) - Y(r.y)}" fill="${r.c}"/>`; });
    s += `<g ${M} font-size="11" text-anchor="end" fill="#94A3B8">${p.yt.map(([v, txt]) => `<text x="${L - 7}" y="${Y(v) + 4}">${txt}</text>`).join('')}</g>`;
    s += `<text x="${L + 8}" y="${y0 - 8}" ${F} font-size="12.5" font-weight="600" fill="${p.lc ?? '#FFFFFF'}">${p.label}</text>`;
    if (p.right) s += `<text x="${Rr}" y="${y0 - 8}" ${F} font-size="12" fill="${p.right.c}" text-anchor="end">${p.right.t}</text>`;
    y0 += p.h + gap;
  });
  y0 -= gap;
  s += `<g ${M} font-size="11" fill="#94A3B8">${xt.map((v) => `<text x="${X(v)}" y="${y0 + 17}" text-anchor="middle">${xl(v)}</text>`).join('')}</g>`;
  [].concat(foot).forEach((ln, j) => { s += `<text x="${L}" y="${y0 + 42 + j * 18}" ${F} font-size="12" fill="#CBD5E1">${ln}</text>`; });
  return s + brand(W, H, { dark: true }) + '</svg>';
}

// ---------- Figure 2: latching and holding in the DC mode ----------
{
  const base = { Vs: 12, keep: 0.3, tw: 1e-3, Vgg: 5, Rg: 360 };
  const a = PS.simulateDC({ ...base, R: 220 }), b = PS.simulateDC({ ...base, R: 470 }), ms = (arr) => arr.map((x) => x * 1e3);
  const ig = PS.gateCurrent({ Vgg: 5, Rg: 360 });
  save('scr-latching-holding.svg', stack({
    title: 'TN1205H on 12 V: one 1 ms gate pulse, then the supply drops to 30 % at 10 ms',
    xmax: 20, xt: [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20], xl: (v) => `${v} ms`,
    panels: [
      { h: 70, yr: [0, 12], yt: [[0, '0'], [10, '10 mA']], label: `gate current ${fx(ig * 1e3, 2)} mA for 1 ms`, lc: '#F472B6', rects: [{ x0: 1, x1: 2, y: ig * 1e3, c: '#F472B6' }], hl: [{ y: 5, c: '#CBD5E1', t: 'IGT 5 mA' }], series: [] },
      { h: 80, yr: [0, 14], yt: [[0, '0'], [12, '12 V']], label: 'supply voltage', lc: '#FBBF24', series: [{ x: ms(a.out.t), y: a.out.u, c: '#FBBF24' }] },
      { h: 200, yr: [0, 60], yt: [[0, '0'], [20, '20 mA'], [40, '40 mA'], [60, '60 mA']], label: 'anode current', right: { c: '#CBD5E1', t: 'cyan: R = 220 Ω · amber: R = 470 Ω' },
        hl: [{ y: 40, c: '#34D399', t: 'IL 40 mA' }, { y: 20, c: '#F87171', t: 'IH 20 mA' }],
        series: [{ x: ms(b.out.t), y: b.out.ia.map((x) => x * 1e3), c: '#FBBF24', w: 2.4 }, { x: ms(a.out.t), y: a.out.ia.map((x) => x * 1e3), c: '#22D3EE', w: 2.6 }] },
    ],
    foot: [`220 Ω: ${fx(PS.theoryDC({ R: 220 }).Ion * 1e3, 2)} mA, above IL, so it latches. After the drop it carries ${fx(PS.theoryDC({ R: 220 }).I2 * 1e3, 2)} mA, below IH, and turns off.`, `470 Ω: ${fx(PS.theoryDC({ R: 470 }).Ion * 1e3, 2)} mA, below IL, so it stops the moment the gate pulse ends.`],
  }));
}

// ---------- Figure 3: phase control at α = 60°, 230 V 50 Hz, 47 Ω ----------
{
  const a = PS.analyseAC({ ...WE }), s = a.sim, n = s.th.length, Vm = a.S.Vm, T = s.T * 1e3;
  const x = [], v = [], vr = [], vak = [], i = [], gates = [];
  for (let k = 0; k < 2 * n; k += 2) { const j = k % n; x.push(((k + 0.5) / n) * T); v.push(s.v[j]); vr.push(s.vr[j]); vak.push(s.vak[j]); i.push(s.i[j]); }
  for (let c = 0; c < 2; c++) gates.push({ x0: c * T + (60 / 360) * T, x1: c * T + (60 / 360) * T + 0.1, y: 2.4, c: '#F472B6', min: 5 });
  save('scr-phase-control.svg', stack({
    title: 'Half wave phase control: 230 V, 50 Hz, R = 47 Ω, fired at α = 60°',
    xmax: 2 * T, xt: [0, 5, 10, 15, 20, 25, 30, 35, 40], xl: (q) => `${q} ms`,
    panels: [
      { h: 150, yr: [-350, 350], yt: [[-325, '−325 V'], [0, '0'], [325, '+325 V']], label: 'mains (yellow) and load voltage (cyan)', series: [{ x, y: v, c: '#FBBF24', w: 1.4, op: 0.6 }, { x, y: vr, c: '#22D3EE', w: 2.6 }] },
      { h: 110, yr: [-350, 350], yt: [[-325, '−325 V'], [0, '0'], [325, '+325 V']], label: 'anode to cathode voltage VAK', lc: '#A78BFA', series: [{ x, y: vak, c: '#A78BFA', w: 2.2 }] },
      { h: 110, yr: [0, 8], yt: [[0, '0'], [4, '4 A'], [8, '8 A']], label: 'anode current; pink: 100 µs gate pulses (drawn wider)', lc: '#FBBF24', rects: gates, series: [{ x, y: i, c: '#FBBF24', w: 2.4 }] },
    ],
    foot: [`Conduction from 60° to ${fx(a.meas.off, 2)}°, where the current falls to IH.`, `Average load voltage ${fx(a.meas.vavg, 2)} V, RMS ${fx(a.meas.vrms, 2)} V, load power ${fx(a.meas.p, 1)} W.`],
  }));
}

// ---------- Figure 4: average and RMS load voltage against α, 120 V and 230 V ----------
{
  const W = 720, L = 84, Rr = 696, y0 = 50, h = 320, H = h + 120, X = (a) => L + (a / 180) * (Rr - L), Y = (v) => y0 + h - (v / 175) * h;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="28" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">Half wave SCR into 47 Ω: load voltage against firing angle α</text>`;
  const xt = [0, 30, 60, 90, 120, 150, 180], yt = [0, 25, 50, 75, 100, 125, 150, 175];
  s += `<g stroke="#1E293B">${xt.map((v) => `<path d="M${X(v)} ${y0}V${y0 + h}"/>`).join('')}${yt.map((v) => `<path d="M${L} ${Y(v)}H${Rr}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${xt.map((v) => `<text x="${X(v)}" y="${y0 + h + 17}" text-anchor="middle">${v}°</text>`).join('')}${yt.map((v) => `<text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${v} V</text>`).join('')}</g>`;
  const sets = [['230', 'vrms', '#FBBF24', '230 V RMS'], ['230', 'vavg', '#22D3EE', '230 V average'], ['120', 'vrms', '#F472B6', '120 V RMS'], ['120', 'vavg', '#A78BFA', '120 V average']];
  const ends = [];
  sets.forEach(([src, k, c, name]) => {
    const sw = PS.sweepAC({ src, Rac: 47 }, 73), ys = sw[k], yi = k === 'vavg' ? sw.iavg : sw.irms;
    s += `<path d="${sw.xs.map((a, j) => `${j ? 'L' : 'M'}${X(a).toFixed(1)} ${Y(ys[j]).toFixed(1)}`).join('')}" fill="none" stroke="${c}" stroke-width="2.6"/>`;
    s += `<path d="${sw.xs.map((a, j) => `${j ? 'L' : 'M'}${X(a).toFixed(1)} ${Y(yi[j]).toFixed(1)}`).join('')}" fill="none" stroke="#FFFFFF" stroke-width="1" stroke-dasharray="4 4"/>`;
    ends.push([ys[0], c, `${name}: ${fx(ys[0], 1)} V at 0°`, name === '120 V RMS' ? 22 : -7]);
  });
  ends.forEach(([v, c, txt, dy]) => { s += `<text x="${X(3)}" y="${(Y(v) + dy).toFixed(1)}" ${F} font-size="12.5" font-weight="600" fill="${c}">${txt}</text>`; });
  s += `<text x="${Rr - 8}" y="${y0 + 18}" ${F} font-size="12" fill="#CBD5E1" text-anchor="end">solid: lab with the TN1205H · dashed white: ideal formula</text>`;
  s += `<text x="${(L + Rr) / 2}" y="${y0 + h + 40}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">firing angle α</text>`;
  s += `<text transform="translate(16 ${y0 + h / 2}) rotate(-90)" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">load voltage</text>`;
  save('scr-voltage-vs-alpha.svg', s + brand(W, H, { dark: true }) + '</svg>');
}
