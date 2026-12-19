// Figures and numbers for the IGBT article. Run: node scripts/figs-igbt.mjs
// Devices: Infineon IKWH40N65EH7 (IGBT) and IPW65R045C7 (CoolMOS C7) from their datasheet points, through the model in
// src/sim/powerswitch.js (mode igbt). Every number and curve comes from that engine.
import { writeFileSync } from 'node:fs';
import * as PS from '../src/sim/powerswitch.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const INK = '#0F172A', RED = '#BE123C', GREY = '#475569';
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name, s.match(/viewBox="([^"]+)"/)[1]); };
const fx = (v, d = 2) => v.toFixed(d);
const AMB = '#FBBF24', CY = '#22D3EE', PK = '#F472B6', GR = '#34D399';

// ---------- numbers for the article ----------
const OP = { Vbus: 400, Iload: 20, duty: 0.5, Tj: 125 };
const at = (fsw) => PS.analyseIGBT({ ...OP, fsw });
{
  const a = at(20e3), t = a.th;
  console.log(`Operating point 400 V, 20 A, D 0.5, Tj 125 °C: VCE(sat) ${fx(t.igbt.vce, 4)} V, RDS(on) ${fx(t.mos.rds * 1e3, 3)} mΩ`);
  console.log(`  IGBT Esw ${fx(t.igbt.E * 1e3, 4)} mJ (Eon ${fx(t.igbt.Eon * 1e3, 4)}, Eoff ${fx(t.igbt.Eoff * 1e3, 4)}); MOSFET Esw ${fx(t.mos.E * 1e6, 2)} µJ (Eon ${fx(t.mos.Eon * 1e6, 2)}, Eoff ${fx(t.mos.Eoff * 1e6, 2)})`);
  console.log(`  f* closed form ${fx(t.fstar, 2)} Hz, by bisection on the integrated totals ${fx(a.sim.fstar, 2)} Hz; ${t.lowBelow} lower below f*`);
  for (const f of [1e3, 10e3, 20e3, 100e3, 200e3]) { const b = at(f), s = b.sim; console.log(`  ${f / 1e3} kHz: IGBT ${fx(s.igbt.cond, 3)} + ${fx(s.igbt.sw, 3)} = ${fx(s.igbt.tot, 3)} W (ΔTjc ${fx(s.igbt.dT, 2)} K); MOSFET ${fx(s.mos.cond, 3)} + ${fx(s.mos.sw, 3)} = ${fx(s.mos.tot, 3)} W (ΔTjc ${fx(s.mos.dT, 2)} K); output ${fx(b.th.pout, 0)} W`); }
  for (const Tj of [25, 125]) console.log(`  conduction break even at ${Tj} °C: VCE(sat) ${fx(PS.vceSat(Tj), 4)} V / RDS(on) ${fx(PS.rdsOn(Tj) * 1e3, 3)} mΩ = ${fx(PS.vceSat(Tj) / PS.rdsOn(Tj), 3)} A`);
  for (const Iload of [10, 30, 40]) { const b = PS.analyseIGBT({ ...OP, Iload, fsw: 20e3 }); console.log(`  I ${Iload} A, 20 kHz: IGBT ${fx(b.sim.igbt.tot, 3)} W, MOSFET ${fx(b.sim.mos.tot, 3)} W, f* ${Number.isFinite(b.th.fstar) ? fx(b.th.fstar, 1) + ' Hz' : 'none'}`); }
  const w = a.wI; console.log(`  IGBT edge lengths from 2E/(V·I): on ${fx(w.ton * 1e9, 1)} ns, off ${fx(w.toff * 1e9, 1)} ns; MOSFET Coss discharge current ${fx(a.wM.ic, 3)} A`);
}

// ---------- dark chart frame ----------
const head = (W, H, title) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/><text x="${W / 2}" y="28" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
const txt = (x, y, s, { c = '#E2E8F0', a = 'start', sz = 12.5, w = 400, f = F } = {}) => `<text x="${x}" y="${y}" ${f} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const leg = (x, y, c, dash, s) => `<path d="M${x} ${y - 4}h26" stroke="${c}" stroke-width="${dash ? 1.8 : 2.6}"${dash ? ' stroke-dasharray="5 4"' : ''}/>` + txt(x + 34, y, s);
const pathOf = (pts) => pts.map(([x, y], j) => `${j ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');

// ---------- Figure: total loss against switching frequency ----------
{
  const W = 720, L = 84, Rr = 696, y0 = 52, h = 330, H = h + 150;
  const f0 = 2, f1 = Math.log10(2e5), X = (f) => L + ((Math.log10(f) - f0) / (f1 - f0)) * (Rr - L);
  const y0l = 1, y1l = Math.log10(300), Y = (p) => y0 + h - ((Math.log10(p) - y0l) / (y1l - y0l)) * h;
  let s = head(W, H, 'Total loss against switching frequency: 400 V, 20 A, D = 0.5, Tj = 125 °C');
  const xt = [1e2, 2e2, 5e2, 1e3, 2e3, 5e3, 1e4, 2e4, 5e4, 1e5, 2e5], yt = [10, 20, 50, 100, 200];
  const fl = (f) => (f >= 1e3 ? `${f / 1e3} kHz` : `${f} Hz`);
  s += `<g stroke="#1E293B">${xt.map((v) => `<path d="M${X(v).toFixed(1)} ${y0}V${y0 + h}"/>`).join('')}${yt.map((v) => `<path d="M${L} ${Y(v).toFixed(1)}H${Rr}"/>`).join('')}</g><rect x="${L}" y="${y0}" width="${Rr - L}" height="${h}" fill="none" stroke="#1E293B"/>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${[1e2, 1e3, 1e4, 1e5].map((v) => `<text x="${X(v).toFixed(1)}" y="${y0 + h + 17}" text-anchor="middle">${fl(v)}</text>`).join('')}<text x="${Rr}" y="${y0 + h + 31}" text-anchor="end">200 kHz</text>${yt.map((v) => `<text x="${L - 7}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${v} W</text>`).join('')}</g>`;
  const fs = [], pI = [], pM = [];
  for (let k = 0; k <= 120; k++) { const f = 10 ** (f0 + ((f1 - f0) * k) / 120), a = at(f); fs.push(f); pI.push(a.sim.igbt.tot); pM.push(a.sim.mos.tot); }
  s += `<path d="${pathOf(fs.map((f, k) => [X(f), Y(pI[k])]))}" fill="none" stroke="${AMB}" stroke-width="2.6"/>`;
  s += `<path d="${pathOf(fs.map((f, k) => [X(f), Y(pM[k])]))}" fill="none" stroke="${CY}" stroke-width="2.6"/>`;
  const a0 = at(1e4), fst = a0.sim.fstar, pst = PS.theoryIGBT({ ...OP, fsw: fst }).igbt.tot;
  s += `<path d="M${X(fst).toFixed(1)} ${y0}V${y0 + h}" stroke="${GR}" stroke-dasharray="4 4"/><circle cx="${X(fst).toFixed(1)}" cy="${Y(pst).toFixed(1)}" r="4.5" fill="${GR}"/>`;
  s += txt(X(fst) + 8, Y(150), `crossover f* = ${fx(fst, 0)} Hz`, { c: GR, w: 600 }) + txt(X(fst) + 8, Y(150) + 17, 'IGBT lower only below it', { c: '#CBD5E1', sz: 12 });
  for (const f of [1e4, 1e5]) { const b = at(f); [[b.sim.igbt.tot, AMB], [b.sim.mos.tot, CY]].forEach(([p, c]) => { s += `<circle cx="${X(f).toFixed(1)}" cy="${Y(p).toFixed(1)}" r="4" fill="${c}"/>` + txt(X(f) - 8, Y(p) + (c === CY && f === 1e4 ? 20 : -9), `${fx(p, 1)} W`, { c, a: 'end', sz: 12, w: 600 }); }); }
  s += txt((L + Rr) / 2, y0 + h + 38, 'switching frequency (log scale)', { c: '#94A3B8', a: 'middle', sz: 11, f: M });
  s += `<text transform="translate(18 ${y0 + h / 2}) rotate(-90)" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">total loss per switch (log scale)</text>`;
  s += leg(L, y0 + h + 66, AMB, false, 'IGBT IKWH40N65EH7') + leg(L + 260, y0 + h + 66, CY, false, 'MOSFET IPW65R045C7');
  s += txt(L, y0 + h + 92, 'Conduction loss is flat; switching loss rises with fsw.', { c: '#94A3B8', sz: 12 });
  save('igbt-loss-vs-frequency.svg', s + brand(W, H, { dark: true }) + '</svg>');
}

// ---------- Figure: stacked loss bars at 10 kHz and 100 kHz ----------
{
  const W = 720, L = 84, Rr = 696, y0 = 52, h = 320, H = h + 150, top = 120, Y = (p) => y0 + h - (p / top) * h;
  let s = head(W, H, 'Where the loss goes: 400 V, 20 A, D = 0.5, Tj = 125 °C');
  const yt = [0, 20, 40, 60, 80, 100, 120];
  s += `<g stroke="#1E293B">${yt.map((v) => `<path d="M${L} ${Y(v)}H${Rr}"/>`).join('')}</g><g ${M} font-size="11" fill="#94A3B8">${yt.map((v) => `<text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${v} W</text>`).join('')}</g>`;
  const bars = [], bw = 84;
  [[1e4, 'at 10 kHz'], [1e5, 'at 100 kHz']].forEach(([f, lab], g) => {
    const a = at(f);
    [['IGBT', a.sim.igbt], ['MOSFET', a.sim.mos]].forEach(([nm, d], j) => bars.push({ x: L + 70 + g * 300 + j * 120, nm, d, lab, g }));
  });
  bars.forEach(({ x, nm, d }) => {
    s += `<rect x="${x}" y="${Y(d.cond)}" width="${bw}" height="${Y(0) - Y(d.cond)}" fill="${CY}"/><rect x="${x}" y="${Y(d.cond + d.sw)}" width="${bw}" height="${Y(d.cond) - Y(d.cond + d.sw)}" fill="${PK}"/>`;
    s += txt(x + bw / 2, Y(d.tot) - 8, `${fx(d.tot, 1)} W`, { a: 'middle', w: 700, c: '#FFFFFF' });
    s += txt(x + bw / 2, Y(d.cond / 2) + 5, fx(d.cond, 1), { a: 'middle', w: 600, c: '#0E1828', sz: 12 });
    if (Y(d.cond) - Y(d.cond + d.sw) > 18) s += txt(x + bw / 2, (Y(d.cond) + Y(d.cond + d.sw)) / 2 + 5, fx(d.sw, 1), { a: 'middle', w: 600, c: '#0E1828', sz: 12 });
    else s += txt(x + bw + 6, Y(d.cond + d.sw / 2) + 4, fx(d.sw, 2), { w: 600, c: PK, sz: 12 });
    s += txt(x + bw / 2, y0 + h + 18, nm, { a: 'middle', w: 600 });
  });
  s += txt(L + 70 + 102, y0 + h + 38, 'at 10 kHz', { a: 'middle', c: '#94A3B8' }) + txt(L + 370 + 102, y0 + h + 38, 'at 100 kHz', { a: 'middle', c: '#94A3B8' });
  s += `<rect x="${L}" y="${y0 + h + 58}" width="16" height="12" fill="${CY}"/>` + txt(L + 22, y0 + h + 69, 'conduction') + `<rect x="${L + 120}" y="${y0 + h + 58}" width="16" height="12" fill="${PK}"/>` + txt(L + 142, y0 + h + 69, 'switching (numbers in W)');
  s += txt(L, y0 + h + 94, 'Conduction loss is the same at both frequencies; switching loss scales with fsw.', { c: '#94A3B8', sz: 12 });
  save('igbt-loss-breakdown.svg', s + brand(W, H, { dark: true }) + '</svg>');
}

// ---------- Figure: on-state voltage against current ----------
{
  const W = 720, L = 84, Rr = 696, y0 = 52, h = 320, H = h + 172, X = (i) => L + (i / 40) * (Rr - L), Y = (v) => y0 + h - (v / 3.5) * h;
  let s = head(W, H, 'On-state voltage against current: constant VCE(sat) model against RDS(on)·I');
  const xt = [0, 5, 10, 15, 20, 25, 30, 35, 40], yt = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5];
  s += `<g stroke="#1E293B">${xt.map((v) => `<path d="M${X(v)} ${y0}V${y0 + h}"/>`).join('')}${yt.map((v) => `<path d="M${L} ${Y(v)}H${Rr}"/>`).join('')}</g>`;
  s += `<g ${M} font-size="11" fill="#94A3B8">${xt.map((v) => `<text x="${X(v)}" y="${y0 + h + 17}" text-anchor="middle">${v} A</text>`).join('')}${yt.map((v) => `<text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${fx(v, 1)} V</text>`).join('')}</g>`;
  const sets = [[25, '#FDE68A', '#67E8F9'], [125, AMB, CY]];
  sets.forEach(([Tj, ci, cm]) => {
    const v = PS.vceSat(Tj), r = PS.rdsOn(Tj), ix = v / r;
    s += `<path d="M${X(0)} ${Y(v)}H${X(40)}" stroke="${ci}" stroke-width="2.6"${Tj === 25 ? ' stroke-dasharray="7 5"' : ''}/>`;
    s += `<path d="M${X(0)} ${Y(0)}L${X(40)} ${Y(r * 40)}" stroke="${cm}" stroke-width="2.6"${Tj === 25 ? ' stroke-dasharray="7 5"' : ''}/>`;
    s += `<path d="M${X(ix)} ${Y(v)}V${y0 + h}" stroke="${GR}" stroke-dasharray="3 4"/><circle cx="${X(ix)}" cy="${Y(v)}" r="4.5" fill="${GR}"/>`;
    s += txt(X(ix) + (Tj === 25 ? -8 : 8), Y(0.25) - (Tj === 25 ? 0 : 0), `${fx(ix, 1)} A at ${Tj} °C`, { c: GR, w: 600, a: Tj === 25 ? 'end' : 'start' });
  });
  s += txt(X(39), Y(PS.rdsOn(125) * 40) + 4, `MOSFET at 125 °C`, { c: CY, w: 600, a: 'end' });
  s += txt((L + Rr) / 2, y0 + h + 38, 'switch current', { c: '#94A3B8', a: 'middle', sz: 11, f: M });
  s += `<text transform="translate(18 ${y0 + h / 2}) rotate(-90)" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">on-state voltage</text>`;
  const ly = y0 + h + 64;
  s += leg(L, ly, AMB, false, `IGBT VCE(sat), 40 A value: ${fx(PS.vceSat(25), 2)} V at 25 °C (dashed), ${fx(PS.vceSat(125), 3)} V at 125 °C`);
  s += leg(L, ly + 22, CY, false, `MOSFET RDS(on)·I: ${fx(PS.rdsOn(25) * 1e3, 0)} mΩ at 25 °C (dashed), ${fx(PS.rdsOn(125) * 1e3, 1)} mΩ at 125 °C`);
  s += txt(L, ly + 46, 'Green: conduction break even, where VCE(sat)·I = RDS(on)·I²', { c: GR, sz: 12 });
  save('igbt-vce-vs-rds.svg', s + brand(W, H, { dark: true }) + '</svg>');
}

// ---------- Figure: IGBT and MOSFET symbols (white) ----------
{
  const svg = (w, h, body) => { const H = h + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
  const P = (d, w = 2.5, extra = '') => `<path d="${d}" stroke="${INK}" stroke-width="${w}" fill="none" stroke-linejoin="round" stroke-linecap="round"${extra}/>`;
  const t = (x, y, s, { c = INK, a = 'start', sz = 13, w = 400 } = {}) => `<text x="${x}" y="${y}" ${F} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
  const arrowHead = (x1, y1, x2, y2) => { const a = Math.atan2(y2 - y1, x2 - x1), Lh = 12, w = 5.5, bx = x2 - Lh * Math.cos(a), by = y2 - Lh * Math.sin(a); return `<path d="M${x2} ${y2}L${(bx + w * Math.sin(a)).toFixed(1)} ${(by - w * Math.cos(a)).toFixed(1)}L${(bx - w * Math.sin(a)).toFixed(1)} ${(by + w * Math.cos(a)).toFixed(1)}Z" fill="${INK}"/>`; };
  let b = '';
  // IGBT (n-channel): insulated gate plate, one continuous bar, collector and emitter leads; the emitter arrow points out.
  const gx = 190;
  b += P(`M${gx - 90} 170H${gx}`) + P(`M${gx} 125V215`, 3) + P(`M${gx + 12} 120V220`, 4.5);
  b += P(`M${gx + 12} 142L${gx + 56} 112V60`) + P(`M${gx + 12} 198L${gx + 56} 228V280`) + arrowHead(gx + 12, 198, gx + 50, 224);
  b += t(gx - 96, 175, 'G', { a: 'end', w: 700, c: RED }) + t(gx - 96, 192, 'gate', { a: 'end', c: GREY, sz: 12 });
  b += t(gx + 66, 66, 'C', { w: 700, c: RED }) + t(gx + 82, 66, 'collector', { c: GREY, sz: 12 });
  b += t(gx + 66, 280, 'E', { w: 700, c: RED }) + t(gx + 82, 280, 'emitter', { c: GREY, sz: 12 });
  b += t(gx, 320, 'IGBT (n-channel)', { a: 'middle', w: 700 }) + t(gx, 340, 'on-state: about constant VCE(sat)', { a: 'middle', c: GREY, sz: 12.5 });
  // MOSFET (n-channel enhancement): gate plate, broken channel, drain and source leads, body arrow pointing in, body to source, body diode.
  const mx = 500;
  b += P(`M${mx - 90} 170H${mx}`) + P(`M${mx} 125V215`, 3);
  b += P(`M${mx + 12} 120V144`, 4.5) + P(`M${mx + 12} 158V182`, 4.5) + P(`M${mx + 12} 196V220`, 4.5);
  b += P(`M${mx + 12} 132H${mx + 56}V60`) + P(`M${mx + 12} 208H${mx + 56}V280`) + P(`M${mx + 56} 170H${mx + 26}`) + arrowHead(mx + 56, 170, mx + 14, 170) + P(`M${mx + 56} 170V208`);
  b += `<circle cx="${mx + 56}" cy="208" r="3.5" fill="${INK}"/><circle cx="${mx + 56}" cy="88" r="3.5" fill="${INK}"/><circle cx="${mx + 56}" cy="252" r="3.5" fill="${INK}"/>`;
  b += P(`M${mx + 56} 88H${mx + 104}V152M${mx + 104} 186V252H${mx + 56}`, 2.2, ' stroke-dasharray="5 4"') + `<path d="M${mx + 92} 186H${mx + 116}L${mx + 104} 166Z" fill="#ECFDF5" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>` + P(`M${mx + 92} 166H${mx + 116}`, 2.6);
  b += t(mx + 122, 182, 'body diode', { c: GREY, sz: 12 });
  b += t(mx - 96, 175, 'G', { a: 'end', w: 700, c: RED }) + t(mx - 96, 192, 'gate', { a: 'end', c: GREY, sz: 12 });
  b += t(mx + 66, 66, 'D', { w: 700, c: RED }) + t(mx + 82, 66, 'drain', { c: GREY, sz: 12 });
  b += t(mx + 66, 280, 'S', { w: 700, c: RED }) + t(mx + 82, 280, 'source', { c: GREY, sz: 12 });
  b += t(mx + 20, 320, 'Power MOSFET (n-channel)', { a: 'middle', w: 700 }) + t(mx + 20, 340, 'on-state: a resistance RDS(on)', { a: 'middle', c: GREY, sz: 12.5 });
  save('igbt-structure.svg', svg(720, 352, b));
}
