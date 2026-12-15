// Figures and numbers for the MOSFET article. Run: node scripts/figs-mosfet.mjs
// Curves and waveforms come from the Transistor lab engine (src/sim/transistor.js) at its default settings:
// Vth 2 V, k 0.2 A/V², λ 0.02 /V, VDD 12 V, RD 100 Ω (model values, not datasheet numbers).
// Worked example data: Infineon IRLZ44NPbF datasheet (RDS(on) 0.025 Ω max at VGS 5 V, ID 25 A; Qg 48 nC max at
// VGS 5 V; RthJA 62 °C/W; VGS(th) 1 to 2 V). Pinouts: IRLZ44N TO-220 G, D, S; onsemi 2N7000 TO-92 pins 1, 2, 3 = S, G, D.
import { writeFileSync } from 'node:fs';
import * as T from '../src/sim/transistor.js';
import { brand } from './fig-brand.mjs';
const out = 'public/images/figures/';
const F = 'font-family="Open Sans, DejaVu Sans, sans-serif"', M = 'font-family="DejaVu Sans Mono, monospace"';
const INK = '#0F172A', RED = '#BE123C', GREY = '#475569';
const save = (name, s) => { writeFileSync(out + name, s); console.log('wrote', name); };
const fx = (v, d = 3) => v.toFixed(d);
const P = { ...T.DEFAULTS };

// ---------- lab numbers quoted in the text ----------
const show = (lab, o) => { const q = T.mosQ({ ...P, ...o }); console.log(lab, q.region, 'Id', fx(q.id * 1e3, 2), 'mA, Vds', fx(q.vds, 3), 'V, P', fx(q.pw * 1e3, 1), 'mW'); return q; };
const q0 = show('default', {}); show('Vgs 4', { vgs: 4 }); const q5 = show('Vgs 5', { vgs: 5 }); show('Vgs 1.5', { vgs: 1.5 }); show('lam 0', { lam: 0 }); show('RD 47', { rd: 47 });
const tr = T.mosTransfer(P, 10, 1000); let mi = 0; tr.pw.forEach((v, i) => { if (v > tr.pw[mi]) mi = i; });
console.log('gate sweep peak power', fx(tr.pw[mi], 4), 'W at Vgs', tr.vg[mi], 'V, Vds', fx(tr.vds[mi], 3), 'V; VDD²/4RD', P.vdd ** 2 / (4 * P.rd));
const bq = T.bjtQ({ ...P, mode: 'bjt' });
console.log('BJT default: Ib', bq.ib, 'Ic', fx(bq.ic * 1e3, 3), 'mA, Vce', fx(bq.vce, 3), 'V, Ic/Ib', fx(bq.beta, 1), bq.region);
for (const o of [{}, { miller: false }, { rg: 100 }, { rg: 10000 }, { fsw: 1e6 }]) {
  const m = T.switchSim({ ...P, mode: 'switch', ...o }).meas;
  console.log('switch', JSON.stringify(o), 'tr', fx(m.tr * 1e9, 1), 'ns, tf', fx(m.tf * 1e9, 1), 'ns, loss', fx(m.pAvg * 1e3, 2), 'mW, switching', fx(m.pSw * 1e3, 2), 'mW, Qg', fx(m.qg * 1e9, 3), 'nC, settled', m.settledOn && m.settledOff, 'Vds on', fx(m.vdOn, 3));
}

// ---------- worked example: IRLZ44N switching a 12 V, 5 A load from a 5 V logic pin ----------
{
  const I = 5, Rds = 0.025, RthJA = 62, Qg = 48e-9, Vdrv = 5, Rg = 220, f = 1e3, Rpd = 10e3, Vth4 = 0.035;
  const Pc = I * I * Rds, dT = Pc * RthJA, Ipk = Vdrv / Rg, tmin = Qg / Ipk, Pg = Vdrv * Qg * f, Iavg = Qg * f, Ipd = Vdrv / Rpd;
  console.log('WE: conduction', fx(Pc, 4), 'W; rise', fx(dT, 2), '°C; Vds on', fx(I * Rds, 3), 'V; gate peak', fx(Ipk * 1e3, 2), 'mA; Qg/Ipk', fx(tmin * 1e6, 3), 'µs; gate power', fx(Pg * 1e3, 3), 'mW; avg gate I', fx(Iavg * 1e6, 1), 'µA; pulldown', fx(Ipd * 1e3, 2), 'mA');
  console.log('WE: at 4 V drive (0.035 Ω)', fx(I * I * Vth4, 4), 'W, rise', fx(I * I * Vth4 * RthJA, 2), '°C');
}

// ---------- helpers ----------
const svg = (w, h, body) => { const H = h + 26; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w * 2}" height="${H * 2}"><rect width="${w}" height="${H}" fill="#FFFFFF"/>${body}${brand(w, H)}</svg>`; };
const W_ = (d, c = INK, w = 2.5, dash = '') => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linejoin="round" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
const t = (x, y, s, { c = INK, a = 'start', sz = 14, w = 400 } = {}) => `<text x="${x}" y="${y}" ${F} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const circ = (x, y) => `<circle cx="${x}" cy="${y}" r="5" fill="#fff" stroke="${INK}" stroke-width="2"/>`;

// Multi panel dark chart sharing one x axis. panels: [{ yr, yt, yl, ylab, series, marks, leg }]
function chart({ title, xr, xt, xl, xlab, panels, ph = 250, W = 720 }) {
  const L = 78, Rr = W - 24, gap = 26, top = 48, H = top + panels.length * ph + (panels.length - 1) * gap + 70;
  const X = (v) => L + ((v - xr[0]) / (xr[1] - xr[0])) * (Rr - L);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#0E1828"/>`;
  s += `<text x="${W / 2}" y="28" text-anchor="middle" ${F} font-size="15" fill="#FFFFFF">${title}</text>`;
  panels.forEach((p, k) => {
    const y0 = top + k * (ph + gap), Y = (v) => y0 + ph - ((v - p.yr[0]) / (p.yr[1] - p.yr[0])) * ph;
    s += `<defs><clipPath id="c${k}"><rect x="${L}" y="${y0 - 2}" width="${Rr - L}" height="${ph + 4}"/></clipPath></defs>`;
    s += `<rect x="${L}" y="${y0}" width="${Rr - L}" height="${ph}" fill="none" stroke="#1E293B"/>`;
    s += `<g stroke="#1E293B">${xt.map((v) => `<path d="M${X(v)} ${y0}V${y0 + ph}"/>`).join('')}${p.yt.map((v) => `<path d="M${L} ${Y(v)}H${Rr}"/>`).join('')}</g>`;
    s += `<g ${M} font-size="11" fill="#94A3B8">${p.yt.map((v) => `<text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${p.yl(v)}</text>`).join('')}</g>`;
    if (k === panels.length - 1) s += `<g ${M} font-size="11" fill="#94A3B8">${xt.map((v) => `<text x="${X(v)}" y="${y0 + ph + 17}" text-anchor="middle">${xl(v)}</text>`).join('')}</g>`;
    s += `<text transform="translate(16 ${y0 + ph / 2}) rotate(-90)" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${p.ylab}</text>`;
    (p.marks || []).forEach((m) => {
      if (m.x !== undefined) s += `<path d="M${X(m.x)} ${y0}V${y0 + ph}" stroke="${m.c ?? '#64748B'}" stroke-dasharray="4 4"/><text x="${X(m.x) + (m.left ? -5 : 5)}" y="${y0 + (m.ty ?? 14)}" ${M} font-size="11" fill="${m.c ?? '#CBD5E1'}" text-anchor="${m.left ? 'end' : 'start'}">${m.t}</text>`;
      else if (m.y !== undefined) s += `<path d="M${L} ${Y(m.y)}H${Rr}" stroke="${m.c ?? '#64748B'}" stroke-dasharray="4 4"/><text x="${m.tx ? X(m.tx) : L + 6}" y="${Y(m.y) + (m.below ? 15 : -6)}" ${M} font-size="11" fill="${m.c ?? '#CBD5E1'}" text-anchor="${m.right ? 'end' : 'start'}">${m.t}</text>`;
      else if (m.pt) s += `<circle cx="${X(m.pt[0])}" cy="${Y(m.pt[1])}" r="5.5" fill="${m.c}"/><text x="${X(m.pt[0]) + (m.dx ?? 9)}" y="${Y(m.pt[1]) + (m.dy ?? -8)}" ${F} font-size="12" font-weight="600" fill="${m.c}" text-anchor="${m.a ?? 'start'}">${m.t}</text>`;
      else if (m.txt) s += `<text x="${X(m.txt[0])}" y="${Y(m.txt[1])}" ${M} font-size="11" fill="${m.c}" text-anchor="${m.a ?? 'start'}">${m.t}</text>`;
    });
    p.series.forEach((sr) => { let d = ''; sr.x.forEach((x, i) => (d += `${i ? 'L' : 'M'}${X(x).toFixed(2)} ${Y(sr.y[i]).toFixed(2)}`)); s += `<path d="${d}" fill="none" stroke="${sr.c}" stroke-width="${sr.w ?? 2.4}" clip-path="url(#c${k})"${sr.dash ? ` stroke-dasharray="${sr.dash}"` : ''}/>`; });
    (p.leg || []).forEach((g, i) => { s += `<text x="${g.x ?? L + 10}" y="${(g.y ?? y0 + 20) + i * 18}" text-anchor="${g.a ?? 'start'}" ${F} font-size="12" fill="${g.c}">${g.t}</text>`; });
  });
  s += `<text x="${(L + Rr) / 2}" y="${H - 30}" text-anchor="middle" ${M} font-size="11" fill="#94A3B8">${xlab}</text>`;
  return s + brand(W, H, { dark: true }) + '</svg>';
}

// ---------- Figure 1: N-channel and P-channel enhancement MOSFET symbols ----------
{
  // One symbol: gate plate at gx, channel segments at gx + 12, drain up, source down, body arrow in (N) or out (P).
  const sym = (gx, cy, n) => {
    let b = '';
    const cx = gx + 12, dx = cx + 50;
    b += W_(`M${gx - 60} ${cy + 26}H${gx}V${cy - 30}`) + W_(`M${gx} ${cy + 26}V${cy + 30}`); // gate lead and plate
    b += W_(`M${cx} ${cy - 34}V${cy - 16}M${cx} ${cy - 9}V${cy + 9}M${cx} ${cy + 16}V${cy + 34}`, INK, 3.5); // broken channel: enhancement
    b += W_(`M${cx} ${cy - 25}H${dx}V${cy - 80}`) + W_(`M${cx} ${cy + 25}H${dx}V${cy + 80}`) + W_(`M${cx} ${cy}H${dx}V${cy + 25}`);
    b += `<circle cx="${dx}" cy="${cy + 25}" r="3.5" fill="${INK}"/>`;
    // body arrow on the middle line
    const ax = cx + 22;
    b += n ? `<path d="M${cx + 2} ${cy}l14 -7v14z" fill="${INK}"/>` : `<path d="M${ax + 14} ${cy}l-14 -7v14z" fill="${INK}"/>`;
    b += circ(dx, cy - 84) + circ(dx, cy + 84) + circ(gx - 64, cy + 26);
    b += t(dx + 14, cy - 80, 'D', { sz: 16, w: 700, c: RED }) + t(dx + 14, cy + 90, 'S', { sz: 16, w: 700, c: RED }) + t(gx - 64, cy + 52, 'G', { a: 'middle', sz: 16, w: 700, c: RED });
    return b;
  };
  let b = '';
  b += t(190, 34, 'N-channel enhancement', { a: 'middle', w: 700, sz: 15 }) + t(190, 52, 'arrow points in, toward the channel', { a: 'middle', sz: 12, c: GREY });
  b += t(530, 34, 'P-channel enhancement', { a: 'middle', w: 700, sz: 15 }) + t(530, 52, 'arrow points out, away from the channel', { a: 'middle', sz: 12, c: GREY });
  b += sym(180, 170, true) + sym(520, 170, false);
  b += t(190, 296, 'turns on when the gate is driven', { a: 'middle', sz: 12, c: GREY }) + t(190, 312, 'above the source by more than Vth', { a: 'middle', sz: 12, c: GREY });
  b += t(530, 296, 'turns on when the gate is pulled', { a: 'middle', sz: 12, c: GREY }) + t(530, 312, 'below the source by more than |Vth|', { a: 'middle', sz: 12, c: GREY });
  b += `<rect x="40" y="332" width="640" height="56" rx="6" fill="#F8FAFC" stroke="#CBD5E1"/>`;
  b += t(60, 355, 'Pin order is set by the part, not the symbol:', { sz: 12.5, w: 600 });
  b += t(60, 376, 'IRLZ44N (TO-220): G, D, S', { sz: 12.5, c: GREY }) + t(360, 376, '2N7000 (TO-92): pin 1 S, pin 2 G, pin 3 D', { sz: 12.5, c: GREY });
  save('mosfet-symbols.svg', svg(720, 400, b));
}

// ---------- Figure 2: output curve family with load line (lab defaults) ----------
{
  const vmax = 12, list = [2.5, 3, 5], cols = ['#475569', '#64748B', '#CBD5E1'];
  const series = list.map((v, i) => { const c = T.mosCurve(P, v, vmax, 300); return { x: c.v, y: c.i.map((x) => x * 1e3), c: cols[i], w: 1.8 }; });
  const user = T.mosCurve(P, P.vgs, vmax, 300); series.push({ x: user.v, y: user.i.map((x) => x * 1e3), c: '#22D3EE', w: 2.8 });
  const ex = [], ey = []; for (let k = 0; k <= 200; k++) { const v = (5 * k) / 200; ex.push(v); ey.push(0.5 * P.kn * v * v * (1 + P.lam * v) * 1e3); }
  series.push({ x: ex, y: ey, c: '#FBBF24', w: 1.6, dash: '6 5' });
  series.push({ x: [0, P.vdd], y: [(P.vdd / P.rd) * 1e3, 0], c: '#F472B6', w: 2, dash: '7 4' });
  const lbl = list.filter((v) => v < 5).map((v) => { const i = T.mosfet(T.mosModel(P), v, vmax).id * 1e3; return { txt: [11.9, i + 3], t: `Vgs ${v} V`, c: '#94A3B8', a: 'end' }; });
  lbl.push({ txt: [1.5, 147], t: 'Vgs 5 V: the steep line at left', c: '#CBD5E1' });
  save('mosfet-output-curves.svg', chart({
    title: 'Output curves Id against Vds with the 100 Ω load line (lab engine defaults)', xr: [0, 12], xt: [0, 2, 4, 6, 8, 10, 12], xl: (v) => `${v} V`, xlab: 'drain to source voltage Vds',
    panels: [{
      yr: [0, 200], yt: [0, 40, 80, 120, 160, 200], yl: (v) => `${v} mA`, ylab: 'drain current Id', series, ph: 300,
      marks: [...lbl,
        { pt: [q0.vds, q0.id * 1e3], c: '#FBBF24', t: `Q at Vgs 2.8 V: ${fx(q0.vds, 2)} V, ${fx(q0.id * 1e3, 1)} mA (saturation)`, dx: 10, dy: -22 },
        { pt: [q5.vds, q5.id * 1e3], c: '#34D399', t: `Q at Vgs 5 V: ${fx(q5.vds, 2)} V, ${fx(q5.id * 1e3, 1)} mA (triode)`, dx: 140, dy: -12 },
        { txt: [5.4, 185], t: 'amber dashed: Vds = Vgs − Vth', c: '#FBBF24' }, { txt: [5.4, 170], t: 'pink dashed: load line, 12 V and 100 Ω', c: '#F472B6' }, { txt: [5.4, 155], t: 'cyan: your Vgs, 2.8 V', c: '#22D3EE' },
      ],
    }], ph: 300,
  }));
}

// ---------- Figure 3: gate sweep, drain current and power in the MOSFET ----------
{
  const t3 = T.mosTransfer(P, 6, 600);
  save('mosfet-gate-sweep.svg', chart({
    title: 'Sweep the gate from 0 to 6 V with RD = 100 Ω in place (lab engine)', xr: [0, 6], xt: [0, 1, 2, 3, 4, 5, 6], xl: (v) => `${v} V`, xlab: 'gate to source voltage Vgs', ph: 190,
    panels: [
      { yr: [0, 150], yt: [0, 50, 100, 150], yl: (v) => `${v} mA`, ylab: 'drain current', series: [{ x: t3.vg, y: t3.circ.map((v) => v * 1e3), c: '#22D3EE' }],
        marks: [{ x: P.vth, t: 'Vth 2 V', c: '#94A3B8', left: true, ty: 16 }, { y: (P.vdd / P.rd) * 1e3, t: 'VDD / RD = 120 mA', c: '#94A3B8', tx: 0.15 }] },
      { yr: [0, 0.4], yt: [0, 0.1, 0.2, 0.3, 0.4], yl: (v) => `${fx(v, 1)} W`, ylab: 'power in MOSFET', series: [{ x: t3.vg, y: t3.pw, c: '#FBBF24' }],
        marks: [{ x: P.vth, t: '', c: '#94A3B8' }, { pt: [tr.vg[mi], tr.pw[mi]], c: '#F472B6', t: `peak ${fx(tr.pw[mi], 3)} W at Vgs ${tr.vg[mi]} V, Vds ${fx(tr.vds[mi], 2)} V`, dx: 12, dy: -4 },
          { txt: [0.15, 0.33], t: 'off: no current', c: '#94A3B8' }, { txt: [5.85, 0.33], t: 'fully on: tiny Vds', c: '#94A3B8', a: 'end' }] },
    ],
  }));
}

// ---------- Figure 4: turn-on edge with and without the Miller capacitance ----------
{
  const a = T.switchSim({ ...P, mode: 'switch' }).rec, b = T.switchSim({ ...P, mode: 'switch', miller: false }).rec;
  const cut = (r, key) => { const x = [], y = []; r.t.forEach((v, i) => { if (v <= 2.6e-6) { x.push(v * 1e6); y.push(r[key][i]); } }); return { x, y }; };
  const g1 = cut(a, 'vg'), g2 = cut(b, 'vg'), d1 = cut(a, 'vd'), d2 = cut(b, 'vd');
  save('mosfet-switching-edge.svg', chart({
    title: 'Turn-on edge: 5 V drive through Rg = 1 kΩ, Cgs = 1 nF (lab engine)', xr: [0, 2.5], xt: [0, 0.5, 1, 1.5, 2, 2.5], xl: (v) => `${v} µs`, xlab: 'time after the gate drive steps to 5 V', ph: 180,
    panels: [
      { yr: [0, 6], yt: [0, 2, 4, 6], yl: (v) => `${v} V`, ylab: 'gate Vgs', series: [{ ...g2, c: '#94A3B8', dash: '6 4' }, { ...g1, c: '#FBBF24' }],
        marks: [{ y: 2, t: 'Vth 2 V', c: '#64748B', tx: 2.45, right: true, below: true }],
        leg: [{ t: 'solid: Cgd = 100 pF included (Miller)', c: '#FBBF24' }, { t: 'dashed: Cgd left out', c: '#94A3B8' }] },
      { yr: [0, 14], yt: [0, 4, 8, 12], yl: (v) => `${v} V`, ylab: 'drain Vds', series: [{ ...d2, c: '#94A3B8', dash: '6 4' }, { ...d1, c: '#F472B6' }],
        leg: [{ t: 'the drain falls more slowly while Cgd charges', c: '#F472B6', x: 694, a: 'end', y: 48 + 180 + 26 + 20 }] },
    ],
  }));
}
