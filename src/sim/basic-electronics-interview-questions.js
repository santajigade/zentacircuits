// Basic electronics interview questions (/tools/basic-electronics-interview-questions/).
// The formulas the model answers quote, so every number on the page is computed, and the small circuit
// sketches drawn inline next to some answers. Plain JS, no DOM. Search, filter and hash state live in qalist.js.

// ---------- Formulas ----------
export const ohmI = (v, r) => v / r;
export const ser = (...r) => r.reduce((s, x) => s + x, 0);
export const par = (...r) => 1 / r.reduce((s, x) => s + 1 / x, 0);
export const divider = (vin, r1, r2) => (vin * r2) / (r1 + r2);
export const powerVR = (v, r) => (v * v) / r;
export const tau = (r, c) => r * c;
export const charged = (n) => 1 - Math.exp(-n); // fraction of the final voltage after n time constants
export const xc = (f, c) => 1 / (2 * Math.PI * f * c);
export const xl = (f, l) => 2 * Math.PI * f * l;
export const fres = (l, c) => 1 / (2 * Math.PI * Math.sqrt(l * c));
export const peakFromRms = (vrms) => vrms * Math.SQRT2;
export const capSeries = (...c) => par(...c);
export const capParallel = (...c) => ser(...c);
// Full wave rectifier into a capacitor: peak to peak ripple, ripple at twice the mains frequency.
export const rippleFW = (iLoad, fMains, c) => iLoad / (2 * fMains * c);
// Average output and rectification efficiency (ideal diodes, resistive load).
export const halfAvg = (vm) => vm / Math.PI;
export const fullAvg = (vm) => (2 * vm) / Math.PI;
export const effHalf = () => 4 / Math.PI ** 2;
export const effFull = () => 8 / Math.PI ** 2;
export const zenerR = (vin, vz, iz, il) => (vin - vz) / (iz + il);
export const ledR = (vs, vf, i) => (vs - vf) / i;
export const alphaFromBeta = (b) => b / (b + 1);
// Voltage divider bias with a stiff divider: base voltage, emitter current (about equal to the collector current).
export function dividerBias({ vcc, r1, r2, re, vbe = 0.7 }) {
  const vb = divider(vcc, r1, r2), ve = vb - vbe;
  return { vb, ve, ie: ve / re };
}
export const baseR = (vin, vbe, ib) => (vin - vbe) / ib;
export const invGain = (rf, rin) => -rf / rin;
export const nonInvGain = (rf, rg) => 1 + rf / rg;
// Highest full swing sine frequency: the slope of Vp sin(2πft) peaks at 2πf Vp.
export const srMaxF = (sr, vp) => sr / (2 * Math.PI * vp);
export const gbwBandwidth = (gbw, noiseGain) => gbw / noiseGain;
export const db = (ratio) => 20 * Math.log10(ratio);
export const twosComplement = (n, bits = 8) => ((n < 0 ? (1 << bits) + n : n) >>> 0).toString(2).padStart(bits, '0');

// Short number text: 3 or 4 significant figures, no trailing zeros. num(687.5) = "687.5", num(3183.1) = "3183".
export const num = (v, sig = 4) => {
  if (!Number.isFinite(v)) throw new Error(`num: not a finite number (${v})`);
  return String(Number(v.toPrecision(sig))).replace(/^-/, '−'); // typographic minus sign
};

// ---------- Circuit sketches ----------
// White background, #0F172A strokes, #BE123C labels, Open Sans. Every element is drawn between two
// axis aligned points; leads fill the gap between the points and the element body.
const INK = '#0F172A', RED = '#BE123C', FONT = "'Open Sans', Arial, sans-serif";
const r1 = (v) => Math.round(v * 10) / 10;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const line = (x1, y1, x2, y2) => `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}"/>`;
const poly = (pts) => `<polyline points="${pts.map(([x, y]) => `${r1(x)},${r1(y)}`).join(' ')}" fill="none"/>`;
const wire = (...pts) => poly(pts);
const dot = (x, y) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="3.2" fill="${INK}" stroke="none"/>`;
const term = (x, y) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="4" fill="#fff"/>`;
const label = (x, y, t, anchor = 'start', size = 13) => `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${anchor}" font-size="${size}" font-weight="600" fill="${RED}" stroke="none">${esc(t)}</text>`;

function axis([x1, y1], [x2, y2], L) {
  const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len;
  const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
  const a = [cx - (ux * L) / 2, cy - (uy * L) / 2], b = [cx + (ux * L) / 2, cy + (uy * L) / 2];
  const at = (t, n = 0) => [a[0] + ux * t - uy * n, a[1] + uy * t + ux * n];
  return { a, b, ux, uy, at, leads: line(x1, y1, a[0], a[1]) + line(b[0], b[1], x2, y2) };
}

export function resistor(p1, p2) {
  const L = 40, A = 7, g = axis(p1, p2, L);
  const pts = [g.a];
  for (let k = 0; k < 6; k++) pts.push(g.at(((2 * k + 1) * L) / 12, k % 2 ? -A : A));
  pts.push(g.b);
  return g.leads + poly(pts);
}

export function capacitor(p1, p2) {
  const gap = 8, W = 13, g = axis(p1, p2, gap);
  const [a1, a2] = [g.at(0, -W), g.at(0, W)], [b1, b2] = [g.at(gap, -W), g.at(gap, W)];
  return g.leads + `<g stroke-width="2.6">${line(...a1, ...a2)}${line(...b1, ...b2)}</g>`;
}

// p1 is the anode, p2 the cathode. kind: 'diode', 'zener' or 'led'.
export function diode(p1, p2, kind = 'diode') {
  const L = 20, W = 10, g = axis(p1, p2, L);
  const [t1, t2, tip] = [g.at(0, -W), g.at(0, W), g.at(L)];
  let s = g.leads + `<polygon points="${[t1, t2, tip].map(([x, y]) => `${r1(x)},${r1(y)}`).join(' ')}" fill="#fff"/>`;
  const [k1, k2] = [g.at(L, -W), g.at(L, W)];
  if (kind === 'zener') s += poly([g.at(L - 4, -W - 3), k1, k2, g.at(L + 4, W + 3)]);
  else s += line(...k1, ...k2);
  if (kind === 'led') {
    // two small arrows leaving the diode on its +normal side
    for (const t of [5, 13]) {
      const [x0, y0] = g.at(t, W + 4), [x1, y1] = g.at(t + 9, W + 13);
      const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l;
      const h1 = [x1 - ux * 5 - uy * 3, y1 - uy * 5 + ux * 3], h2 = [x1 - ux * 5 + uy * 3, y1 - uy * 5 - ux * 3];
      s += line(x0, y0, x1, y1) + `<polygon points="${r1(x1)},${r1(y1)} ${r1(h1[0])},${r1(h1[1])} ${r1(h2[0])},${r1(h2[1])}" fill="${INK}"/>`;
    }
  }
  return s;
}

// DC cell between p1 (+) and p2 (−): long plate on the + side.
export function battery(p1, p2) {
  const gap = 8, g = axis(p1, p2, gap);
  const plus = g.at(-4, -20);
  return g.leads + line(...g.at(0, -14), ...g.at(0, 14)) + `<g stroke-width="3.2">${line(...g.at(gap, -7), ...g.at(gap, 7))}</g>`
    + `<text x="${r1(plus[0])}" y="${r1(plus[1] + 4)}" text-anchor="middle" font-size="13" font-weight="700" fill="${INK}" stroke="none">+</text>`;
}

export const ground = (x, y) => line(x, y, x, y + 6) + line(x - 12, y + 6, x + 12, y + 6) + line(x - 7.5, y + 11, x + 7.5, y + 11) + line(x - 3, y + 16, x + 3, y + 16);

// Relay coil between two points on a vertical line, four bumps.
export function coil(p1, p2) {
  const L = 40, g = axis(p1, p2, L), n = 4, step = L / n;
  let d = `M${r1(g.a[0])} ${r1(g.a[1])}`;
  for (let i = 0; i < n; i++) d += ` a${step / 2} ${step / 2} 0 0 1 ${r1(g.ux * step)} ${r1(g.uy * step)}`;
  return g.leads + `<path d="${d}" fill="none"/>`;
}

// NPN with its base bar at x, centred on y. Returns the drawing and the C, B and E terminal points.
export function npn(x, y) {
  const C = [x + 18, y - 22], E = [x + 18, y + 22];
  const e0 = [x, y + 7], e1 = [x + 18, y + 18];
  const dx = e1[0] - e0[0], dy = e1[1] - e0[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l;
  const h1 = [e1[0] - ux * 8 - uy * 4, e1[1] - uy * 8 + ux * 4], h2 = [e1[0] - ux * 8 + uy * 4, e1[1] - uy * 8 - ux * 4];
  const svg = `<circle cx="${x + 8}" cy="${y}" r="23" fill="none" stroke-width="1.5"/>`
    + `<g stroke-width="3">${line(x, y - 13, x, y + 13)}</g>`
    + wire([x, y - 7], [x + 18, y - 18], C) + wire(e0, e1, E)
    + `<polygon points="${r1(e1[0])},${r1(e1[1])} ${r1(h1[0])},${r1(h1[1])} ${r1(h2[0])},${r1(h2[1])}" fill="${INK}"/>`;
  return { svg, B: [x, y], C, E };
}

// Op amp triangle with its left edge at x, centred on y. Inverting input on top.
export function opamp(x, y) {
  const w = 72, h = 36;
  const svg = `<polygon points="${x},${y - h} ${x},${y + h} ${x + w},${y}" fill="#fff"/>`
    + `<text x="${x + 8}" y="${y - 12}" font-size="18" font-weight="700" fill="${INK}" stroke="none">−</text>`
    + `<text x="${x + 8}" y="${y + 24}" font-size="16" font-weight="700" fill="${INK}" stroke="none">+</text>`;
  return { svg, inv: [x, y - 16], non: [x, y + 16], out: [x + w, y] };
}

function frame(w, h, title, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(title)}" font-family="${esc(FONT)}">`
    + `<title>${esc(title)}</title><rect width="${w}" height="${h}" fill="#fff"/>`
    + `<g stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none">${body}</g></svg>`;
}

// Each figure: a title (also the alt text) and the drawing. Values match the worked answers.
export const FIGS = {
  rc: () => frame(320, 190, 'RC charging circuit: a DC source V charges capacitor C = 100 µF through resistor R = 10 kΩ', [
    battery([50, 50], [50, 150]), wire([50, 50], [90, 50]), resistor([90, 50], [170, 50]), wire([170, 50], [220, 50]),
    capacitor([220, 50], [220, 150]), wire([220, 150], [50, 150]),
    label(130, 34, 'R = 10 kΩ', 'middle'), label(242, 104, 'C = 100 µF'), label(20, 104, 'V', 'middle'),
    label(130, 178, 'τ = RC = 1 s', 'middle'),
  ].join('')),
  divider: () => frame(270, 214, 'Voltage divider: 12 V across R1 = 10 kΩ in series with R2 = 4.7 kΩ, output taken across R2', [
    term(140, 26), resistor([140, 30], [140, 105]),resistor([140, 105], [140, 180]), ground(140, 180),
    wire([140, 105], [226, 105]), term(230, 105), dot(140, 105),
    label(130, 20, 'Vin = 12 V', 'end'), label(158, 72, 'R1 = 10 kΩ'), label(158, 148, 'R2 = 4.7 kΩ'), label(230, 92, 'Vout', 'middle'),
  ].join('')),
  led: () => frame(320, 190, 'LED with a series resistor: a 5 V supply, R = 330 Ω and an LED with a forward drop of about 2 V', [
    battery([50, 50], [50, 150]), wire([50, 50], [90, 50]), resistor([90, 50], [170, 50]), wire([170, 50], [230, 50]),
    diode([230, 50], [230, 150], 'led'), wire([230, 150], [50, 150]),
    label(130, 34, 'R = 330 Ω', 'middle'), label(18, 104, '5 V', 'middle'), label(252, 104, 'LED'), label(140, 178, 'Vf ≈ 2 V, I ≈ 9.1 mA', 'middle'),
  ].join('')),
  zener: () => frame(350, 200, 'Zener shunt regulator: 12 V input, series resistor 270 Ω, 5.1 V Zener diode and a load resistor in parallel with it', [
    battery([40, 50], [40, 150]), wire([40, 50], [80, 50]), resistor([80, 50], [160, 50]), wire([160, 50], [290, 50]),
    diode([200, 150], [200, 50], 'zener'), resistor([290, 50], [290, 150]), wire([290, 150], [40, 150]), dot(200, 50), dot(200, 150),
    label(120, 34, 'R = 270 Ω', 'middle'), label(62, 124, '12 V'), label(214, 104, 'Vz = 5.1 V'), label(304, 104, 'RL'), label(245, 40, 'Vout', 'middle'),
    label(170, 186, '20 mA load, 5 mA Zener', 'middle'),
  ].join('')),
  relay: () => {
    const T = npn(186, 166);
    return frame(340, 240, 'NPN transistor as a switch: a 5 V logic pin drives the base through RB = 820 Ω, the collector switches a 12 V relay coil with a flyback diode across it', [
      term(204, 22), wire([204, 26], [204, 40]), coil([204, 40], [204, 120]), wire([204, 40], [262, 40]), wire([204, 120], [262, 120]),
      diode([262, 120], [262, 40]), dot(204, 40), dot(204, 120), wire([204, 120], T.C), T.svg, wire(T.E, [204, 206]), ground(204, 206),
      term(30, 166), resistor([34, 166], [140, 166]), wire([140, 166], T.B),
      label(216, 24, '+12 V'), label(184, 84, 'Relay', 'end'), label(278, 84, 'Diode'), label(87, 150, 'RB = 820 Ω', 'middle'), label(30, 196, '5 V logic', 'start', 12),
    ].join(''));
  },
  inverting: () => {
    const O = opamp(170, 120);
    return frame(340, 210, 'Inverting amplifier: Vin through Rin = 10 kΩ to the inverting input, Rf = 100 kΩ from output back to the inverting input, non inverting input grounded', [
      term(30, O.inv[1]), resistor([34, O.inv[1]], [140, O.inv[1]]), wire([140, O.inv[1]], O.inv), dot(150, O.inv[1]),
      wire([150, O.inv[1]], [150, 44], [190, 44]), resistor([190, 44], [270, 44]), wire([270, 44], [270, O.out[1]]), dot(270, O.out[1]),
      wire(O.non, [150, O.non[1]], [150, 172]), ground(150, 172), O.svg, wire(O.out, [306, O.out[1]]), term(310, O.out[1]),
      label(87, O.inv[1] - 16, 'Rin = 10 kΩ', 'middle'), label(230, 28, 'Rf = 100 kΩ', 'middle'), label(30, O.inv[1] + 24, 'Vin', 'middle'), label(310, O.out[1] + 24, 'Vout', 'middle'),
    ].join(''));
  },
};
export const figSvg = (key) => (FIGS[key] ? FIGS[key]() : '');
