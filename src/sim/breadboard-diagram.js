// Breadboard diagram (/tools/breadboard-diagram/): a model of the two standard solderless breadboards, the 830 point
// (full) and the 400 point (half) board, built hole by hole with the metal strips that join them. Counts come from the
// BusBoard BB830 and BB400 datasheets (830 = 630 point IC area + four 50 point power rails, 400 = 300 point IC area +
// 100 points of rails, 60 vertical five hole columns), the column letters a to j, the groups of five either side of the
// centre notch, the 0.1 in (2.54 mm) pitch and the rails split into groups of 25 on some boards from Wikipedia's
// Breadboard page, and the split rail from the NYU ITP breadboard lab. The worked LED uses the Vishay TLDR5400 red LED
// (VF 1.8 V typical, 2.2 V maximum at 20 mA). Adds hole naming, net lookup, a small layout checker for the LED overlay,
// URL hash state and the SVG drawing used by the explorer and the PDF. Plain JS, no DOM.
import { seriesValues, encode, fmtOhm } from './resistor-color-code-chart.js';

export const SOURCES = {
  wiki: { name: 'Wikipedia, Breadboard', url: 'https://en.wikipedia.org/wiki/Breadboard' },
  nyu: { name: 'NYU ITP Physical Computing, Lab: Setting Up A Breadboard', url: 'https://itp.nyu.edu/physcomp/labs/breadboard/' },
  hmc: { name: "Harvey Mudd College, Auntie Spark's Guide to Breadboarding", url: 'https://pages.hmc.edu/spjut/NewE80/PDFs/AuntieSparksGuideToBreadboarding.pdf' },
  bb830: { name: 'BusBoard BB830 solderless breadboard datasheet', url: 'https://www.mouser.com/datasheet/2/58/BPS_DAT__BB830_KIT__Datasheet-1282386.pdf' },
  bb400: { name: 'BusBoard BB400 solderless breadboard datasheet', url: 'https://www.mouser.com/datasheet/2/58/BPS-DAT-(BB400)-Datasheet-932623.pdf' },
  led: { name: 'Vishay TLDR5400 red LED datasheet', url: 'https://wwwlegacy.vishay.com/docs/83003/tldr5400.pdf' },
};

// ---------- Board facts from the datasheets ----------
// BB830: 830 tie points, a 630 point IC circuit area and four 50 point power rails.
// BB400: 400 tie points, a 300 point IC circuit area, 100 points of power rails, 60 vertical columns in the circuit area.
// Each row of the IC area has 10 holes (a to e, the notch, f to j), so the row count is the IC area divided by 10.
export const PITCH_IN = 0.1, PITCH_MM = 2.54;
export const STRIP = 5; // holes joined in one terminal strip, each side of the centre notch
export const COLS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
export const RAILS = ['tn', 'tp', 'bp', 'bn']; // top minus, top plus, bottom plus, bottom minus
export const RAIL_NAME = { tn: 'Top − rail', tp: 'Top + rail', bp: 'Bottom + rail', bn: 'Bottom − rail' };
export const BOARDS = {
  full: { id: 'full', name: 'Full size, 830 points', short: '830 point', total: 830, ic: 630, railPts: 50, railGroups: 10, groupStart: 2, model: 'BB830' },
  half: { id: 'half', name: 'Half size, 400 points', short: '400 point', total: 400, ic: 300, railPts: 25, railGroups: 5, groupStart: 1, model: 'BB400' },
};
export const rowsOf = (b) => BOARDS[b].ic / COLS.length; // 63 and 30

// Rail holes come in groups of five with one empty pitch between groups. A rail hole is named by the terminal row it
// lines up with: tp3 is the top + rail hole beside row 3.
export function railPositions(b) {
  const B = BOARDS[b], out = [];
  for (let g = 0; g < B.railGroups; g++) for (let k = 0; k < STRIP; k++) out.push(B.groupStart + g * (STRIP + 1) + k);
  return out;
}

// ---------- Holes ----------
export function holes(b) {
  if (!BOARDS[b]) return [];
  const out = [], R = rowsOf(b);
  for (let r = 1; r <= R; r++) for (const c of COLS) out.push(`${c}${r}`);
  for (const rail of RAILS) for (const p of railPositions(b)) out.push(`${rail}${p}`);
  return out;
}
// Parse a hole id: { kind: 'term', col, row } or { kind: 'rail', rail, pos }, or null when the hole is not on board b.
export function parseHole(b, id) {
  if (!BOARDS[b]) return null;
  const s = String(id || '').trim().toLowerCase();
  let m = s.match(/^([a-j])(\d{1,2})$/);
  if (m) { const row = +m[2]; return row >= 1 && row <= rowsOf(b) ? { kind: 'term', col: m[1], row, id: `${m[1]}${row}` } : null; }
  m = s.match(/^(tn|tp|bp|bn)(\d{1,2})$/);
  if (m) { const pos = +m[2]; return railPositions(b).includes(pos) ? { kind: 'rail', rail: m[1], pos, id: `${m[1]}${pos}` } : null; }
  return null;
}

// ---------- Nets: which holes share one metal strip ----------
// A terminal strip is five holes in one numbered row on one side of the notch (a to e, or f to j). A rail runs the whole
// length of the board, or splits in the middle into two groups of 25 on boards with split rails (full board only).
export const canSplit = (b) => b === 'full';
export function netOf(b, id, split = false) {
  const h = parseHole(b, id);
  if (!h) return null;
  if (h.kind === 'term') return `r${h.row}${COLS.indexOf(h.col) < 5 ? 'L' : 'R'}`;
  if (split && canSplit(b)) { const pos = railPositions(b), half = pos[pos.length / 2]; return `${h.rail}${h.pos < half ? '1' : '2'}`; }
  return h.rail;
}
export function nets(b, split = false) {
  const m = new Map();
  for (const h of holes(b)) { const n = netOf(b, h, split); if (!m.has(n)) m.set(n, []); m.get(n).push(h); }
  return m;
}
export const connected = (b, x, y, split = false) => { const p = netOf(b, x, split), q = netOf(b, y, split); return p !== null && p === q; };
export function netHoles(b, id, split = false) { const n = netOf(b, id, split); return n === null ? [] : nets(b, split).get(n); }
export function netLabel(b, net) {
  if (!net) return '';
  const t = net.match(/^r(\d+)([LR])$/);
  if (t) return `Row ${t[1]}, ${t[2] === 'L' ? 'a to e' : 'f to j'}`;
  const r = net.match(/^(tn|tp|bp|bn)([12])?$/);
  if (!r) return '';
  return RAIL_NAME[r[1]] + (r[2] ? (r[2] === '1' ? ', left half' : ', right half') : '');
}
export function holeName(b, id) {
  const h = parseHole(b, id);
  if (!h) return '';
  return h.kind === 'term' ? `Hole ${h.col}${h.row}` : `${RAIL_NAME[h.rail]}, beside row ${h.pos}`;
}
// Everything the explorer card shows for one hole.
export function holeInfo(b, id, split = false) {
  const h = parseHole(b, id);
  if (!h) return null;
  const net = netOf(b, id, split), list = nets(b, split).get(net);
  const isRail = h.kind === 'rail';
  let why;
  if (!isRail) why = `One metal clip joins these ${list.length} holes. The notch in the middle cuts the row in two, so ${h.col}${h.row} is not joined to the other side of row ${h.row}, and it is not joined to row ${h.row === 1 ? 2 : h.row - 1}.`;
  else if (split && canSplit(b)) why = `This board has split rails: this half carries ${list.length} holes and the other half is a separate rail. Bridge the gap with a jumper wire if you want one long rail.`;
  else why = `The rail runs the whole length of the board, ${list.length} holes in groups of five. Feed it once and every hole on it has the same voltage.`;
  return { id: h.id, name: holeName(b, id), net, netName: netLabel(b, net), count: list.length, holes: list, why, kind: h.kind };
}

// ---------- Counts ----------
export function counts(b, split = false) {
  const all = holes(b), n = nets(b, split);
  const term = all.filter((h) => parseHole(b, h).kind === 'term').length, rail = all.length - term;
  const strips = [...n.keys()].filter((k) => k.startsWith('r')).length;
  return { total: all.length, term, rail, rows: rowsOf(b), strips, railNets: n.size - strips, perRail: BOARDS[b].railPts };
}

// ---------- Worked LED: resistor from supply and the datasheet forward voltage ----------
export const LED = { part: 'TLDR5400', colour: 'red', vfTyp: 1.8, vfMax: 2.2, iTest: 0.02, iMax: 0.05 };
export const VS = 5; // 5 V on the rails, for example from the 5V pin of an Arduino or a USB supply
export const E12 = seriesValues('E12', 1, 1e7);
export const nextE12 = (r) => (Number.isFinite(r) && r > 0 ? E12.find((v) => v >= r * (1 - 1e-12)) ?? null : null);
export function ledResistor(vs = VS, vf = LED.vfTyp, i = LED.iTest) {
  if (![vs, vf, i].every(Number.isFinite) || i <= 0 || vs <= vf) return null;
  const exact = (vs - vf) / i, r = nextE12(exact);
  if (r === null) return null;
  const iTyp = (vs - vf) / r, iLow = (vs - LED.vfMax) / r;
  return { vs, vf, i, exact, r, iTyp, iLow, p: iTyp * iTyp * r, bands: encode(r, 4, 5).bands, rText: fmtOhm(r) };
}

// ---------- Layout overlays (parts placed on named holes) ----------
// Each part: id, kind (wire, resistor, led, ic), legs (hole ids). LED legs are [anode, cathode]. The supply puts VS on
// the top + rail and 0 V on the top − rail.
const R1 = () => ledResistor().r;
export const OVERLAYS = {
  led: { name: 'LED + resistor', parts: () => [
    { id: 'W1', kind: 'wire', color: '#dc2626', legs: ['tp3', 'j3'], label: 'Red jumper, + rail to row 3' },
    { id: 'R1', kind: 'resistor', legs: ['i3', 'i8'], label: `R1, ${fmtOhm(R1())}` },
    { id: 'D1', kind: 'led', legs: ['f8', 'f9'], label: 'D1, red LED (anode f8, cathode f9)' },
    { id: 'W2', kind: 'wire', color: '#111827', legs: ['j9', 'tn10'], label: 'Black jumper, row 9 to − rail' },
  ] },
  short: { name: 'Mistake: LED in one row', parts: () => [
    { id: 'W1', kind: 'wire', color: '#dc2626', legs: ['tp3', 'j3'], label: 'Red jumper, + rail to row 3' },
    { id: 'R1', kind: 'resistor', legs: ['i3', 'i8'], label: `R1, ${fmtOhm(R1())}` },
    { id: 'D1', kind: 'led', legs: ['f8', 'g8'], label: 'D1, both legs in row 8' },
    { id: 'W2', kind: 'wire', color: '#111827', legs: ['j8', 'tn8'], label: 'Black jumper, row 8 to − rail' },
  ] },
  dip: { name: '8 pin IC across the notch', parts: () => [
    { id: 'U1', kind: 'ic', legs: ['e20', 'e21', 'e22', 'e23', 'f23', 'f22', 'f21', 'f20'], label: 'U1, 8 pin DIP, pin 1 at e20' },
  ] },
};
export const overlayParts = (id) => (OVERLAYS[id] ? OVERLAYS[id].parts() : []);

// Group the legs of the parts by net, join nets through jumper wires, then report each part. For the LED loop the
// supply is VS between the top + rail and the top − rail.
export function analyse(b, parts, split = false) {
  const bad = [];
  for (const p of parts) for (const l of p.legs) if (!parseHole(b, l)) bad.push(`${p.id} leg ${l} is not a hole on this board`);
  if (bad.length) return { ok: false, issues: bad, nets: [], parts: [] };
  const parent = new Map(), find = (x) => { while (parent.get(x) !== x) x = parent.get(x); return x; };
  const add = (x) => { if (!parent.has(x)) parent.set(x, x); };
  const join = (a, c) => { add(a); add(c); const ra = find(a), rc = find(c); if (ra !== rc) parent.set(ra, rc); };
  const n = (h) => netOf(b, h, split);
  const plus = n(railPositions(b).map((p) => `tp${p}`)[0]), minus = n(railPositions(b).map((p) => `tn${p}`)[0]);
  add(plus); add(minus);
  for (const p of parts) { p.legs.forEach((l) => add(n(l))); if (p.kind === 'wire') join(n(p.legs[0]), n(p.legs[1])); }
  const node = (h) => find(n(h)), P = find(plus), M = find(minus);
  const table = new Map();
  for (const p of parts) p.legs.forEach((l, i) => { const k = n(l); if (!table.has(k)) table.set(k, []); table.get(k).push(`${p.id}${p.kind === 'ic' ? ` pin ${i + 1}` : p.kind === 'led' ? (i ? ' cathode' : ' anode') : ''} (${l})`); });
  const netRows = [...table.entries()].map(([k, legs]) => ({ net: k, name: netLabel(b, k), legs, node: find(k) === P ? '+5 V' : find(k) === M ? '0 V' : '' }));
  const out = [], issues = [];
  for (const p of parts) {
    if (p.kind === 'wire') continue;
    const nodes = p.legs.map(node);
    if (new Set(p.legs.map(n)).size < p.legs.length) issues.push(`${p.id} has two legs in the same strip, so they are shorted together`);
    if (p.kind === 'ic') out.push({ id: p.id, ok: new Set(p.legs.map(n)).size === p.legs.length, text: `${p.legs.length} pins on ${new Set(p.legs.map(n)).size} separate strips` });
    if (p.kind === 'resistor' || p.kind === 'led') out.push({ id: p.id, nodes });
  }
  // The single loop of the overlays: + rail, R1, D1, − rail.
  const r = parts.find((p) => p.kind === 'resistor'), d = parts.find((p) => p.kind === 'led');
  let loop = null;
  if (r && d) {
    const R = ledResistor().r, ra = node(r.legs[0]), rb = node(r.legs[1]), da = node(d.legs[0]), dk = node(d.legs[1]);
    const rTop = ra === P ? rb : rb === P ? ra : null;
    if (da === dk) loop = { lit: false, iR: rTop === M ? VS / R : 0, iLed: 0, why: 'The LED legs sit on one net, so the strip shorts it out. The current flows through R1 and the jumper straight to 0 V, and the LED stays dark.' };
    else if (rTop !== null && rTop === da && dk === M) { const i = (VS - LED.vfTyp) / R; loop = { lit: true, iR: i, iLed: i, why: 'Current flows from the + rail through R1, into the LED anode, out of the cathode and back to the − rail.' }; }
    else loop = { lit: false, iR: 0, iLed: 0, why: 'There is no closed path from the + rail through R1 and the LED to the − rail.' };
  }
  return { ok: !issues.length && (!loop || loop.lit), issues, nets: netRows, parts: out, loop };
}

// ---------- Hash state ----------
export function parseHash(h = '') {
  const q = new URLSearchParams(String(h).replace(/^#/, ''));
  const b = BOARDS[q.get('b')] ? q.get('b') : 'full';
  const split = q.get('split') === '1' && canSplit(b);
  const hole = parseHole(b, q.get('h'));
  const ex = OVERLAYS[q.get('ex')] ? q.get('ex') : '';
  return { b, split, h: hole ? hole.id : '', ex };
}
export function makeHash({ b = 'full', split = false, h = '', ex = '' } = {}) {
  const q = new URLSearchParams();
  if (BOARDS[b] && b !== 'full') q.set('b', b);
  if (split && canSplit(b)) q.set('split', '1');
  const hole = parseHole(BOARDS[b] ? b : 'full', h);
  if (hole) q.set('h', hole.id);
  if (OVERLAYS[ex]) q.set('ex', ex);
  return q.toString();
}

// ---------- Drawing ----------
// One pitch (0.1 in) is 10 units. Rows run left to right; from top to bottom: top − rail, top + rail, j to f, the
// notch, e to a, bottom + rail, bottom − rail. Options: hl (holes to light up), sel (selected hole), parts, split,
// strips (draw the metal strips under the holes), title.
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const FONT = 'Arial, Helvetica, sans-serif';
const U = 10, MX = 30, MY = 26;
const YP = { tn: 0, tp: 1, j: 3, i: 4, h: 5, g: 6, f: 7, e: 10, d: 11, c: 12, b: 13, a: 14, bp: 16, bn: 17 };
export const RED = '#dc2626', BLUE = '#2563eb';
export function size(b) { return { w: MX + (rowsOf(b) + 1) * U + 22, h: MY + 17 * U + 30 }; }
export function holeXY(b, id) {
  const h = parseHole(b, id);
  if (!h) return null;
  return h.kind === 'term' ? { x: MX + h.row * U, y: MY + YP[h.col] * U } : { x: MX + h.pos * U, y: MY + YP[h.rail] * U };
}
function partSvg(b, p) {
  const pts = p.legs.map((l) => holeXY(b, l));
  if (pts.some((q) => !q)) return '';
  const dot = (q, c) => `<circle cx="${q.x}" cy="${q.y}" r="2.4" fill="${c}"/>`;
  if (p.kind === 'wire') {
    const [a, c] = pts, mx = (a.x + c.x) / 2, my = Math.min(a.y, c.y) - 6 - Math.abs(c.x - a.x) * 0.15;
    return `<path d="M${a.x} ${a.y} Q${mx} ${my} ${c.x} ${c.y}" fill="none" stroke="${p.color}" stroke-width="2.6" stroke-linecap="round"/>${dot(a, p.color)}${dot(c, p.color)}`;
  }
  if (p.kind === 'resistor') {
    const [a, c] = pts, bands = ledResistor().bands.map((n) => ({ brown: '#7c3f00', grey: '#9ca3af', gold: '#b8860b', black: '#111', red: '#dc2626' }[n] || '#555'));
    const x0 = a.x + 9, x1 = c.x - 9, y = a.y, w = x1 - x0;
    let s = `<line x1="${a.x}" y1="${y}" x2="${c.x}" y2="${y}" stroke="#64748b" stroke-width="1.6"/><rect x="${x0}" y="${y - 4.5}" width="${w}" height="9" rx="4" fill="#e7d3a8" stroke="#a16207" stroke-width="0.8"/>`;
    [0.18, 0.34, 0.5, 0.8].forEach((f, i) => { s += `<rect x="${x0 + w * f - 1.6}" y="${y - 4.5}" width="3.2" height="9" fill="${bands[i]}"/>`; });
    return s + dot(a, '#64748b') + dot(c, '#64748b');
  }
  if (p.kind === 'led') {
    const [a, k] = pts, vert = a.x === k.x;
    const cx = vert ? a.x + 9 : (a.x + k.x) / 2, cy = vert ? (a.y + k.y) / 2 : Math.max(a.y, k.y) + 13;
    const lab = vert ? `<text x="${a.x - 5}" y="${a.y + 2}" font-family="${FONT}" font-size="6" text-anchor="end" fill="#991b1b">A</text><text x="${k.x - 5}" y="${k.y + 2}" font-family="${FONT}" font-size="6" text-anchor="end" fill="#991b1b">K</text>`
      : `<text x="${cx - 9}" y="${cy + 2}" font-family="${FONT}" font-size="6" text-anchor="end" fill="#991b1b">A</text><text x="${cx + 9}" y="${cy + 2}" font-family="${FONT}" font-size="6" fill="#991b1b">K</text>`;
    return `<line x1="${a.x}" y1="${a.y}" x2="${cx}" y2="${cy}" stroke="#64748b" stroke-width="1.6"/><line x1="${k.x}" y1="${k.y}" x2="${cx}" y2="${cy}" stroke="#64748b" stroke-width="1.6"/>`
      + `<circle cx="${cx}" cy="${cy}" r="6" fill="#f87171" fill-opacity="0.92" stroke="#991b1b" stroke-width="1"/>` + lab
      + dot(a, '#64748b') + dot(k, '#64748b');
  }
  if (p.kind === 'ic') {
    const xs = pts.map((q) => q.x), x0 = Math.min(...xs) - 4, x1 = Math.max(...xs) + 4, y0 = MY + YP.f * U + 2, y1 = MY + YP.e * U - 2;
    return `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="1.5" fill="#1f2937"/><circle cx="${x0 + 4}" cy="${y1 - 4}" r="1.8" fill="#9ca3af"/>`
      + pts.map((q) => (q.y > y1 ? `<rect x="${q.x - 1.5}" y="${y1}" width="3" height="${q.y - y1 + 2}" fill="#cbd5e1"/>` : `<rect x="${q.x - 1.5}" y="${q.y - 2}" width="3" height="${y0 - q.y + 2}" fill="#cbd5e1"/>`)).join('')
      + `<text x="${(x0 + x1) / 2}" y="${(y0 + y1) / 2 + 2.5}" font-family="${FONT}" font-size="7" font-weight="700" text-anchor="middle" fill="#e5e7eb">${esc(p.id)}</text>`;
  }
  return '';
}
export function svg(b = 'full', { hl = [], sel = '', parts = [], split = false, strips = false, title = '', hit = false } = {}) {
  if (!BOARDS[b]) return '';
  const { w, h } = size(b), R = rowsOf(b), lit = new Set(hl), x = (r) => MX + r * U, y = (k) => MY + YP[k] * U;
  let s = `<rect x="${MX - 4}" y="${MY - 9}" width="${(R + 1) * U}" height="${17 * U + 18}" rx="6" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1"/>`;
  // Notch down the middle.
  s += `<rect x="${MX + 2}" y="${y('f') + 7}" width="${R * U + 6}" height="${y('e') - y('f') - 14}" rx="2" fill="#e2e8f0"/>`;
  // Rail lines, red for + and blue for −, with a break where split rails are cut.
  const pos = railPositions(b), cut = split && canSplit(b) ? (pos[pos.length / 2 - 1] + pos[pos.length / 2]) / 2 : null;
  for (const rl of RAILS) {
    const yy = y(rl) + (rl === 'tn' || rl === 'bp' ? -6 : 6), col = rl.endsWith('p') ? RED : BLUE;
    const seg = cut === null ? [[pos[0], pos.at(-1)]] : [[pos[0], cut - 1], [cut + 1, pos.at(-1)]];
    seg.forEach(([a, c]) => { s += `<line x1="${x(a) - 4}" y1="${yy}" x2="${x(c) + 4}" y2="${yy}" stroke="${col}" stroke-width="1.4"/>`; });
    s += `<text x="${MX - 10}" y="${y(rl) + 3}" font-family="${FONT}" font-size="9" font-weight="700" text-anchor="middle" fill="${col}">${rl.endsWith('p') ? '+' : '−'}</text>`;
    s += `<text x="${x(R) + 14}" y="${y(rl) + 3}" font-family="${FONT}" font-size="9" font-weight="700" text-anchor="middle" fill="${col}">${rl.endsWith('p') ? '+' : '−'}</text>`;
  }
  if (cut !== null) s += `<text x="${x(cut)}" y="${MY - 12}" font-family="${FONT}" font-size="6.5" text-anchor="middle" fill="#b45309">split</text><line x1="${x(cut)}" y1="${MY - 9}" x2="${x(cut)}" y2="${y('tp') + 4}" stroke="#b45309" stroke-width="0.8" stroke-dasharray="2 1.5"/><line x1="${x(cut)}" y1="${y('bp') - 4}" x2="${x(cut)}" y2="${y('bn') + 6}" stroke="#b45309" stroke-width="0.8" stroke-dasharray="2 1.5"/>`;
  // Metal strips under the holes (the connection view).
  if (strips) {
    for (let r = 1; r <= R; r++) ['j', 'e'].forEach((t) => { s += `<rect x="${x(r) - 2.6}" y="${y(t) - 3}" width="5.2" height="${4 * U + 6}" rx="2.6" fill="#fde68a" stroke="#d97706" stroke-width="0.6"/>`; });
    for (const rl of RAILS) { const seg = cut === null ? [[pos[0], pos.at(-1)]] : [[pos[0], cut - 1], [cut + 1, pos.at(-1)]]; seg.forEach(([a, c]) => { s += `<rect x="${x(a) - 3}" y="${y(rl) - 2.6}" width="${x(c) - x(a) + 6}" height="5.2" rx="2.6" fill="#fde68a" stroke="#d97706" stroke-width="0.6"/>`; }); }
  }
  // Labels: column letters on both sides, row numbers at 1, 5, 10, ... above j and below a.
  for (const c of COLS) { s += `<text x="${MX - 10}" y="${y(c) + 3}" font-family="${FONT}" font-size="7.5" text-anchor="middle" fill="#475569">${c}</text><text x="${x(R) + 14}" y="${y(c) + 3}" font-family="${FONT}" font-size="7.5" text-anchor="middle" fill="#475569">${c}</text>`; }
  for (let r = 1; r <= R; r++) if (r === 1 || r % 5 === 0) {
    s += `<text x="${x(r)}" y="${y('j') - 5}" font-family="${FONT}" font-size="6.5" text-anchor="middle" fill="#475569">${r}</text><text x="${x(r)}" y="${y('a') + 10}" font-family="${FONT}" font-size="6.5" text-anchor="middle" fill="#475569">${r}</text>`;
  }
  // Holes.
  for (const id of holes(b)) {
    const q = holeXY(b, id), on = lit.has(id), isSel = id === sel;
    s += `<rect x="${q.x - 2.6}" y="${q.y - 2.6}" width="5.2" height="5.2" rx="0.8" fill="${isSel ? '#be123c' : on ? '#10b981' : '#334155'}"${isSel || on ? ' stroke="#064e3b" stroke-width="0.6"' : ''}/>`;
  }
  // Parts above the holes, then large transparent hit targets (screen only).
  for (const p of parts) s += `<g data-part="${esc(p.id)}">${partSvg(b, p)}</g>`;
  if (hit) for (const id of holes(b)) { const q = holeXY(b, id); s += `<rect data-h="${id}" x="${q.x - 5}" y="${q.y - 5}" width="10" height="10" fill="transparent"><title>${esc(holeName(b, id))}</title></rect>`; }
  const label = title || `${BOARDS[b].name} solderless breadboard diagram: ${R} numbered rows with columns a to j, five holes joined per strip each side of the notch, and four power rails`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title>${s}</svg>`;
}
