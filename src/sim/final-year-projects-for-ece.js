// Final year projects for ECE: filtering, search, URL hash state, CSV export and block diagram SVGs.
// Plain JS, no DOM, shared by src/components/tools/ProjectList.astro and scripts/test-sims.mjs.
// Also holds the small formulas the page and the project notes quote, so every number comes from code.

// ---------- Search and filters ----------
// Micro sign (U+00B5) and Greek mu both read as u, so "100 µH" and "100 uH" find the same parts.
const norm = (s) => String(s ?? '').replace(/[µμ]/g, 'u').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// Words of the query must all appear in the project text. "mq6" also matches "MQ-6" through the squashed copy.
export function searchText(p, domains = []) {
  const dn = domains.find((d) => d.id === p.domain)?.name ?? '';
  const t = norm([p.title, p.summary, dn, p.level, ...(p.parts || []).map((x) => (typeof x === 'string' ? x : x.n)), ...(p.skills || []), ...(p.blocks || []).map((b) => b.t)].join(' '));
  return { t: ` ${t} `, squash: t.replace(/ /g, '') };
}

export function matches(p, q, domains = []) {
  const words = norm(q).split(' ').filter(Boolean);
  if (!words.length) return true;
  const { t, squash } = searchText(p, domains);
  // Each word must start a word in the text ("pid" finds PID, not "rapid"). A part number typed without its
  // hyphen, such as mq6, also matches the text with spaces squashed out.
  return words.every((w) => t.includes(' ' + w) || (/[a-z]/.test(w) && /[0-9]/.test(w) && squash.includes(w)));
}

// level and domain take an id or 'all'; q is free text.
export function filterProjects(list, { d = 'all', domain = 'all', q = '' } = {}, domains = []) {
  return list.filter((p) => (d === 'all' || p.level === d) && (domain === 'all' || p.domain === domain) && matches(p, q, domains));
}

// Counts per level and per domain, each under the other filter and the search, for the chip labels.
export function counts(list, state, levels, domains) {
  const lv = { all: filterProjects(list, { ...state, d: 'all' }, domains).length };
  for (const l of levels) lv[l.id] = filterProjects(list, { ...state, d: l.id }, domains).length;
  const dm = { all: filterProjects(list, { ...state, domain: 'all' }, domains).length };
  for (const x of domains) dm[x.id] = filterProjects(list, { ...state, domain: x.id }, domains).length;
  return { levels: lv, domains: dm };
}

// ---------- URL hash ----------
// #d=beginner&domain=iot&q=esp32&p=solar-mppt-charger. Unknown values fall back to the defaults.
export function parseHash(hash, { levels = [], domains = [], ids = [] } = {}) {
  const h = new URLSearchParams(String(hash || '').replace(/^#/, ''));
  const d = h.get('d'), domain = h.get('domain'), p = h.get('p');
  return {
    d: levels.some((l) => l.id === d) ? d : 'all',
    domain: domains.some((x) => x.id === domain) ? domain : 'all',
    q: (h.get('q') || '').slice(0, 80),
    p: ids.includes(p) ? p : '',
  };
}

export function buildHash({ d = 'all', domain = 'all', q = '', p = '' } = {}) {
  const h = new URLSearchParams();
  if (d !== 'all') h.set('d', d);
  if (domain !== 'all') h.set('domain', domain);
  if (q.trim()) h.set('q', q.trim());
  if (p) h.set('p', p);
  return h.toString();
}

// ---------- CSV ----------
export function csvCell(v) {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // stop spreadsheets from running a cell as a formula
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export const fmtINR = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
export const costText = (p) => (p.cost ? `${fmtINR(p.cost[0])} to ${fmtINR(p.cost[1])}` : p.costNote || '');

export function toCSV(list, { levels = [], domains = [], base = '' } = {}) {
  const name = (arr, id) => arr.find((x) => x.id === id)?.name ?? id;
  const head = ['Project', 'Difficulty', 'Domain', 'Summary', 'Main parts', 'Rough parts cost (INR)', 'Link'];
  const rows = list.map((p) => [
    p.title, name(levels, p.level), name(domains, p.domain), p.summary,
    p.parts.map((x) => (x.q > 1 ? `${x.n} × ${x.q}` : x.n)).join('; '),
    p.cost ? `${p.cost[0]} to ${p.cost[1]}` : p.costNote || '',
    base ? `${base}#p=${p.id}` : p.id,
  ]);
  return [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

// ---------- Block diagrams ----------
// Blocks sit on a grid (c, r) of up to 4 columns and 2 rows, optionally two rows tall (h: 2).
// 'wide' draws the grid as given (flow left to right); 'tall' swaps rows and columns for phones (flow top to bottom).
export const GEOM = {
  wide: { W: 140, H: 54, GX: 44, GY: 34, M: 8 },
  tall: { W: 140, H: 50, GX: 40, GY: 30, M: 8 },
};
export const COLORS = {
  src: ['#eff8ff', '#7cb8ec'], mcu: ['#fff1f3', '#f58ea0'], proc: ['#f6f3ff', '#b3a3f5'],
  out: ['#effcf5', '#6fd3a0'], pwr: ['#fffaeb', '#ecc35a'], net: ['#f1f5f9', '#94a3b8'],
};
const FONT = "'Open Sans', Arial, sans-serif";

// Rough text width in px for Open Sans (good to a few percent), used to keep labels inside their boxes.
export function textWidth(s, size, bold = false) {
  let w = 0;
  for (const ch of String(s)) {
    if (ch === ' ') w += 0.26;
    else if ('il.,:;\'!|Ij()[]'.includes(ch)) w += 0.3;
    else if ('mwMW'.includes(ch)) w += 0.86;
    else if ('ftr'.includes(ch)) w += 0.4;
    else if (/[A-Z]/.test(ch)) w += 0.66;
    else if (/[0-9]/.test(ch)) w += 0.57;
    else if (/[a-z]/.test(ch)) w += 0.55;
    else w += 0.62; // symbols such as µ, Ω, ×, +
  }
  return w * size * (bold ? 1.06 : 1);
}
export const TITLE_PX = 13, SUB_PX = 11.5, LABEL_PX = 10.5;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r1 = (v) => Math.round(v * 10) / 10;

function boxesFor(p, mode) {
  const g = GEOM[mode];
  return p.blocks.map((b) => {
    const span = b.h || 1;
    // grid position and span in the chosen orientation
    const [c, r, cw, rh] = mode === 'tall' ? [b.r, b.c, span, 1] : [b.c, b.r, 1, span];
    const x = g.M + c * (g.W + g.GX), y = g.M + r * (g.H + g.GY);
    const w = cw * g.W + (cw - 1) * g.GX, h = rh * g.H + (rh - 1) * g.GY;
    return { id: b.id, t: b.t, s: b.s, k: b.k, c, r, cw, rh, x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
  });
}

// Does a horizontal or vertical segment pass through the inside of a box (with a small margin)?
function hits(seg, B, pad = 3) {
  const [[x1, y1], [x2, y2]] = seg;
  const lx = Math.min(x1, x2), hx = Math.max(x1, x2), ly = Math.min(y1, y2), hy = Math.max(y1, y2);
  return hx > B.x - pad && lx < B.x + B.w + pad && hy > B.y - pad && ly < B.y + B.h + pad;
}
const clear = (pts, boxes, A, B) => {
  for (let i = 0; i < pts.length - 1; i++) {
    const seg = [pts[i], pts[i + 1]];
    for (const X of boxes) if (X !== A && X !== B && hits(seg, X)) return false;
  }
  return true;
};

function route(A, B, boxes) {
  // 1. straight horizontal, where the two boxes share some height
  const oy0 = Math.max(A.y, B.y), oy1 = Math.min(A.y + A.h, B.y + B.h);
  if (oy1 - oy0 > 1 && (A.x + A.w <= B.x || B.x + B.w <= A.x)) {
    const y = (oy0 + oy1) / 2, right = A.x < B.x;
    const pts = [[right ? A.x + A.w : A.x, y], [right ? B.x : B.x + B.w, y]];
    if (clear(pts, boxes, A, B)) return { pts, straight: true };
  }
  // 2. straight vertical, where the two boxes share some width
  const ox0 = Math.max(A.x, B.x), ox1 = Math.min(A.x + A.w, B.x + B.w);
  if (ox1 - ox0 > 1 && (A.y + A.h <= B.y || B.y + B.h <= A.y)) {
    const x = (ox0 + ox1) / 2, down = A.y < B.y;
    const pts = [[x, down ? A.y + A.h : A.y], [x, down ? B.y : B.y + B.h]];
    if (clear(pts, boxes, A, B)) return { pts, straight: true };
  }
  // 3. L shape, vertical leg first: leave A from top or bottom, turn, enter B from the side
  if ((B.cy > A.y + A.h || B.cy < A.y) && (A.cx < B.x || A.cx > B.x + B.w)) {
    const ys = B.cy > A.y + A.h ? A.y + A.h : A.y, xe = A.cx < B.x ? B.x : B.x + B.w;
    const pts = [[A.cx, ys], [A.cx, B.cy], [xe, B.cy]];
    if (clear(pts, boxes, A, B)) return { pts, straight: false };
  }
  // 4. L shape, horizontal leg first: leave A from the side, turn, enter B from top or bottom
  if ((B.cx > A.x + A.w || B.cx < A.x) && (A.cy < B.y || A.cy > B.y + B.h)) {
    const xs = B.cx > A.x + A.w ? A.x + A.w : A.x, ye = A.cy < B.y ? B.y : B.y + B.h;
    const pts = [[xs, A.cy], [B.cx, A.cy], [B.cx, ye]];
    if (clear(pts, boxes, A, B)) return { pts, straight: false };
  }
  return null;
}

// Geometry of one diagram: boxes, arrows (polylines), labels and the overall size. Throws on a bad diagram.
export function layout(p, mode = 'wide') {
  const g = GEOM[mode];
  if (!g) throw new Error(`unknown mode ${mode}`);
  const boxes = boxesFor(p, mode);
  const byId = Object.fromEntries(boxes.map((b) => [b.id, b]));
  const arrows = p.links.map((L) => {
    const A = byId[L.a], B = byId[L.b];
    if (!A || !B) throw new Error(`${p.id}: arrow ${L.a} to ${L.b} names a missing block`);
    const rt = route(A, B, boxes);
    if (!rt) throw new Error(`${p.id}: no clear route for ${L.a} to ${L.b} (${mode})`);
    let label = null;
    if (L.l) {
      if (!rt.straight) throw new Error(`${p.id}: label "${L.l}" on a bent arrow ${L.a} to ${L.b}`);
      const [[x1, y1], [x2, y2]] = rt.pts;
      label = y1 === y2 ? { x: (x1 + x2) / 2, y: y1 - 5, anchor: 'middle', text: L.l } : { x: x1 + 5, y: (y1 + y2) / 2 + 4, anchor: 'start', text: L.l };
    }
    return { a: L.a, b: L.b, two: !!L.two, pts: rt.pts, label };
  });
  const w = Math.max(...boxes.map((b) => b.x + b.w)) + g.M, h = Math.max(...boxes.map((b) => b.y + b.h)) + g.M;
  return { mode, w, h, boxes, arrows };
}

const head = ([x1, y1], [x2, y2], s = 7) => {
  const L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L;
  const bx = x2 - ux * s, by = y2 - uy * s, px = -uy * s * 0.55, py = ux * s * 0.55;
  return `${r1(x2)},${r1(y2)} ${r1(bx + px)},${r1(by + py)} ${r1(bx - px)},${r1(by - py)}`;
};

export function diagramSvg(p, mode = 'wide', { cls = '' } = {}) {
  const G = layout(p, mode);
  const name = Object.fromEntries(p.blocks.map((b) => [b.id, b.t]));
  const desc = `Block diagram of the ${p.title}: ` + p.links.map((l) => `${name[l.a]} ${l.two ? 'to and from' : 'to'} ${name[l.b]}`).join(', ') + '.';
  const out = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r1(G.w)} ${r1(G.h)}" width="${r1(G.w)}" height="${r1(G.h)}" role="img" aria-label="${esc(desc)}"${cls ? ` class="${esc(cls)}"` : ''} font-family="${esc(FONT)}">`);
  out.push(`<title>${esc(desc)}</title>`);
  for (const A of G.arrows) {
    const d = A.pts.map(([x, y], i) => `${i ? 'L' : 'M'}${r1(x)} ${r1(y)}`).join(' ');
    out.push(`<path d="${d}" fill="none" stroke="#64748b" stroke-width="1.6" stroke-linejoin="round"/>`);
    const n = A.pts.length;
    out.push(`<polygon points="${head(A.pts[n - 2], A.pts[n - 1])}" fill="#64748b"/>`);
    if (A.two) out.push(`<polygon points="${head(A.pts[1], A.pts[0])}" fill="#64748b"/>`);
    if (A.label) out.push(`<text x="${r1(A.label.x)}" y="${r1(A.label.y)}" text-anchor="${A.label.anchor}" font-size="${LABEL_PX}" font-weight="600" fill="#475569">${esc(A.label.text)}</text>`);
  }
  for (const B of G.boxes) {
    const [fill, stroke] = COLORS[B.k] || COLORS.net;
    out.push(`<rect x="${r1(B.x)}" y="${r1(B.y)}" width="${r1(B.w)}" height="${r1(B.h)}" rx="9" fill="${fill}" stroke="${stroke}" stroke-width="1.4"/>`);
    out.push(`<text x="${r1(B.cx)}" y="${r1(B.cy - 4)}" text-anchor="middle" font-size="${TITLE_PX}" font-weight="700" fill="#0f172a">${esc(B.t)}</text>`);
    out.push(`<text x="${r1(B.cx)}" y="${r1(B.cy + 12)}" text-anchor="middle" font-size="${SUB_PX}" fill="#475569">${esc(B.s)}</text>`);
  }
  out.push('</svg>');
  return out.join('');
}

// ---------- Formulas quoted on the page and in the project notes ----------
export const SQRT2 = Math.SQRT2;
// LM317: Vout = Vref (1 + R2/R1) + Iadj × R2 (TI datasheet: Vref 1.25 V, Iadj 50 µA typical).
export const lm317Out = (r1, r2, iadj = 50e-6, vref = 1.25) => vref * (1 + r2 / r1) + iadj * r2;
// Full wave bridge into a capacitor: peak after two diode drops, peak to peak ripple at twice the mains frequency.
export const bridgePeak = (vrms, vf = 1) => vrms * Math.SQRT2 - 2 * vf;
export const rippleVpp = (iLoad, fMains, C) => iLoad / (2 * fMains * C);

// The whole bench supply budget in one call.
export function benchSupply({ vrms = 18, vf = 1, fMains = 50, C = 2200e-6, iLoad = 1, vout = 5, headroom = 3, r1 = 240, r2max = 5000 } = {}) {
  const vpk = bridgePeak(vrms, vf), vr = rippleVpp(iLoad, fMains, C);
  const vmin = vpk - vr, vavg = vpk - vr / 2;
  return {
    vpk, vr, vmin, vavg,
    voutMin: lm317Out(r1, 0), voutPot: lm317Out(r1, r2max), voutIdeal: 1.25 * (1 + r2max / r1),
    vregMaxLoad: vmin - headroom, vregMaxLight: vpk - headroom,
    pdiss: (vavg - vout) * iLoad,
  };
}

export const lcFreq = (L, C) => 1 / (2 * Math.PI * Math.sqrt(L * C));
export const quarterWave = (f, c = 299792458) => c / (4 * f);
export const fftBinHz = (fs, n) => fs / n;
export const xr2206Freq = (R, C) => 1 / (R * C);
export const usPerCm = (v = 343) => 2 / (v * 100) * 1e6; // round trip echo time per cm of distance
export const cd4060Out = (fosc, stage = 14) => fosc / 2 ** stage;
