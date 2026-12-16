// SMD package sizes (/tools/smd-package-sizes/): chip resistor case sizes from 01005 to 2512 with imperial and metric
// codes, body dimensions and ratings, typed only from two maker datasheets (fetched 16 Dec 2026):
//   Vishay CRCW-SR e3, document 20116, "Superior Sulfur Resistant Thick Film Chip Resistors", revision 14-Oct-2026:
//     imperial size, metric size code, P70, Umax (AC RMS or DC), L, W, H, T1, T2 in mm, mass in mg, max film temperature.
//     https://www.vishay.com/docs/20116/crcw-sre3.pdf
//   Yageo RC_L series, "General Purpose Chip Resistors", product specification V.11, 15 May 2020: rated power at 70 °C
//     (and the high power version where listed), max working voltage, max overload voltage, L, W, H in mm.
//     https://www.mouser.com/datasheet/2/447/PYu_RC_Group_51_RoHS_L_11-1984063.pdf
// Working voltage rule (Yageo datasheet): the lesser of sqrt(P × R) and the max working voltage.
// Note: the Vishay sheet prints RR3246M as the metric code of its 2010 size, whose own dimensions are 5.00 × 2.50 mm.
// The value is kept as printed and flagged (codeMatchesDims). Plain JS, no DOM.

export const SOURCES = {
  vishay: { name: 'Vishay CRCW-SR e3 (document 20116, rev. 14-Oct-2026)', short: 'Vishay CRCW-SR e3', url: 'https://www.vishay.com/docs/20116/crcw-sre3.pdf' },
  yageo: { name: 'Yageo RC_L series, product specification V.11 (15 May 2020)', short: 'Yageo RC_L', url: 'https://www.mouser.com/datasheet/2/447/PYu_RC_Group_51_RoHS_L_11-1984063.pdf' },
};

export const MM_PER_IN = 25.4;

// Tolerance helper: nominal n with + p / − m (mm).
const t = (n, p, m = p) => ({ n, p, m });

// Vishay CRCW-SR e3, table order.
export const VISHAY = [
  { imp: '01005', met: 'RR0402M', P: 0.031, U: 15, L: t(0.40, 0.02), W: t(0.20, 0.02), H: t(0.13, 0.02), T1: t(0.10, 0.03), T2: t(0.10, 0.03), mg: 0.038, film: 125 },
  { imp: '0201', met: 'RR0603M', P: 0.05, U: 25, L: t(0.60, 0.03), W: t(0.30, 0.03), H: t(0.23, 0.03), T1: t(0.15, 0.05), T2: t(0.10, 0.05), mg: 0.17, film: 125 },
  { imp: '0402', met: 'RR1005M', P: 0.063, U: 50, L: t(1.00, 0.10, 0.05), W: t(0.50, 0.05), H: t(0.32, 0.05), T1: t(0.25, 0.10), T2: t(0.20, 0.10), mg: 0.52, film: 155 },
  { imp: '0603', met: 'RR1608M', P: 0.1, U: 75, L: t(1.60, 0.10), W: t(0.80, 0.10), H: t(0.45, 0.10), T1: t(0.30, 0.20, 0.10), T2: t(0.30, 0.20), mg: 2, film: 155 },
  { imp: '0805', met: 'RR2012M', P: 0.125, U: 150, L: t(2.00, 0.10), W: t(1.25, 0.15), H: t(0.50, 0.10), T1: t(0.40, 0.20), T2: t(0.40, 0.20), mg: 4.5, film: 155 },
  { imp: '1206', met: 'RR3216M', P: 0.25, U: 200, L: t(3.10, 0.10), W: t(1.55, 0.10), H: t(0.55, 0.10), T1: t(0.40, 0.20), T2: t(0.50, 0.30), mg: 9, film: 155 },
  { imp: '1210', met: 'RR3225M', P: 0.5, U: 200, L: t(3.10, 0.10), W: t(2.55, 0.10), H: t(0.60, 0.10), T1: t(0.40, 0.20), T2: t(0.50, 0.30), mg: 15, film: 155 },
  { imp: '2010', met: 'RR3246M', P: 0.75, U: 200, L: t(5.00, 0.15), W: t(2.50, 0.15), H: t(0.60, 0.10), T1: t(0.50, 0.25), T2: t(0.60, 0.30), mg: 23, film: 155 },
  { imp: '2512', met: 'RR6332M', P: 1.0, U: 200, L: t(6.30, 0.20), W: t(3.20, 0.20), H: t(0.60, 0.10), T1: t(0.50, 0.25), T2: t(0.60, 0.30), mg: 38, film: 155 },
];

// Yageo RC_L. P as a fraction string as printed; hp = high power version where the sheet lists one; ov = max overload V.
export const YAGEO = [
  { imp: '01005', part: 'RC0100', P: '1/32', hp: null, U: 15, ov: 30, L: t(0.40, 0.02), W: t(0.20, 0.02), H: t(0.13, 0.02) },
  { imp: '0201', part: 'RC0201', P: '1/20', hp: null, U: 25, ov: 50, L: t(0.60, 0.03), W: t(0.30, 0.03), H: t(0.23, 0.03) },
  { imp: '0402', part: 'RC0402', P: '1/16', hp: '1/8', U: 50, ov: 100, L: t(1.00, 0.05), W: t(0.50, 0.05), H: t(0.35, 0.05) },
  { imp: '0603', part: 'RC0603', P: '1/10', hp: '1/5', U: 75, ov: 150, L: t(1.60, 0.10), W: t(0.80, 0.10), H: t(0.45, 0.10) },
  { imp: '0805', part: 'RC0805', P: '1/8', hp: '1/4', U: 150, ov: 300, L: t(2.00, 0.10), W: t(1.25, 0.10), H: t(0.50, 0.10) },
  { imp: '1206', part: 'RC1206', P: '1/4', hp: '1/2', U: 200, ov: 400, L: t(3.10, 0.10), W: t(1.60, 0.10), H: t(0.55, 0.10) },
  { imp: '1210', part: 'RC1210', P: '1/2', hp: null, U: 200, ov: 500, L: t(3.10, 0.10), W: t(2.60, 0.15), H: t(0.55, 0.10) },
  { imp: '1218', part: 'RC1218', P: '1', hp: null, U: 200, ov: 500, L: t(3.10, 0.10), W: t(4.60, 0.10), H: t(0.55, 0.10) },
  { imp: '2010', part: 'RC2010', P: '3/4', hp: null, U: 200, ov: 500, L: t(5.00, 0.10), W: t(2.50, 0.15), H: t(0.55, 0.10) },
  { imp: '2512', part: 'RC2512', P: '1', hp: '2', U: 200, ov: 500, hpOv: 400, L: t(6.35, 0.10), W: t(3.10, 0.15), H: t(0.55, 0.10) },
];

/** "1/16" to 0.0625. */
export const frac = (s) => { const [a, b = '1'] = String(s).split('/'); return Number(a) / Number(b); };

// Union of sizes, smallest body (L × W, nominal, Vishay where given) first.
export const SIZES = [...new Set([...VISHAY, ...YAGEO].map((r) => r.imp))]
  .map((imp) => ({ imp, v: VISHAY.find((r) => r.imp === imp) || null, y: YAGEO.find((r) => r.imp === imp) || null }))
  .map((s) => ({ ...s, L: (s.v || s.y).L, W: (s.v || s.y).W, area: (s.v || s.y).L.n * (s.v || s.y).W.n }))
  .sort((a, b) => a.area - b.area);
export const IMPERIAL = SIZES.map((s) => s.imp);

/** Ratings of one size for maker 'vishay' or 'yageo' (power in W, Umax in V); null when that maker has no such size. */
export function rating(imp, maker) {
  const s = SIZES.find((x) => x.imp === imp);
  if (!s) return null;
  if (maker === 'vishay') return s.v ? { P: s.v.P, U: s.v.U } : null;
  if (maker === 'yageo') return s.y ? { P: frac(s.y.P), U: s.y.U, ov: s.y.ov } : null;
  return null;
}

// Code normalising: "0603", "0603 imperial", "RR1608M", "1608", "1608M".
const clean = (s) => String(s ?? '').trim().toUpperCase().replace(/\s+/g, '');
export const byImperial = (code) => SIZES.find((s) => s.imp === clean(code)) || null;
export function byMetric(code) {
  const c = clean(code).replace(/^RR/, '').replace(/M$/, '');
  if (!/^\d{4}$/.test(c)) return null;
  const v = VISHAY.find((r) => r.met === `RR${c}M`);
  return v ? SIZES.find((s) => s.imp === v.imp) : null;
}
/** Metric code (as printed by Vishay) of an imperial size, or '' when the sheet has none. */
export const imperialToMetric = (imp) => byImperial(imp)?.v?.met ?? '';
/** Imperial size of a metric code, or ''. */
export const metricToImperial = (met) => byMetric(met)?.imp ?? '';
/** Every reading of an ambiguous 4 digit code: the size if read as imperial and the size if read as metric. */
export function readings(code) {
  return { imperial: byImperial(code), metric: byMetric(code) };
}

export const mmToIn = (mm) => mm / MM_PER_IN;
export const inToMm = (inch) => inch * MM_PER_IN;

/** Digits a code would have from the dimensions: imperial in hundredths of an inch, metric in tenths of a mm. */
export function codeFromDims(L, W) {
  return { impL: mmToIn(L) * 100, impW: mmToIn(W) * 100, metL: L * 10, metW: W * 10 };
}
/** Code digits split into length and width: '0603' gives [6, 3]; '01005' gives [1, 0.5] (hundredths of an inch). */
export function codeDigits(code) {
  const c = clean(code).replace(/^RR/, '').replace(/M$/, '');
  if (c === '01005') return [1, 0.5];
  return /^\d{4}$/.test(c) ? [Number(c.slice(0, 2)), Number(c.slice(2))] : null;
}
/** True when the printed metric code agrees with the printed L and W to within 1 unit (0.1 mm). */
export function codeMatchesDims(row) {
  const d = codeDigits(row.met), f = codeFromDims(row.L.n, row.W.n);
  return !!d && Math.abs(d[0] - f.metL) <= 1 + 1e-9 && Math.abs(d[1] - f.metW) <= 1 + 1e-9;
}

const EPS = 1e-9;
const le = (a, b) => a <= b * (1 + EPS) + 1e-15;

/** Working voltage limit for a size and resistance: lesser of sqrt(P × R) and Umax. */
export const vLimit = (P, U, R) => Math.min(Math.sqrt(P * R), U);

/** Load from R plus one of V, I or P. Returns { P, V, I } or null on bad input. */
export function load({ R, V, I, P } = {}) {
  if (!(Number.isFinite(R) && R > 0)) return null;
  if (V != null && V !== '') { if (!(Number.isFinite(V) && V >= 0)) return null; return { R, P: (V * V) / R, V, I: V / R, from: 'V' }; }
  if (I != null && I !== '') { if (!(Number.isFinite(I) && I >= 0)) return null; return { R, P: I * I * R, V: I * R, I, from: 'I' }; }
  if (P != null && P !== '') { if (!(Number.isFinite(P) && P >= 0)) return null; const v = Math.sqrt(P * R); return { R, P, V: v, I: v / R, from: 'P' }; }
  return null;
}

/** Will this size carry the load? Uses the maker's P and the lesser of sqrt(P × R) and Umax. */
export function fits(imp, maker, ld) {
  const r = rating(imp, maker);
  if (!r || !ld) return null;
  const lim = vLimit(r.P, r.U, ld.R);
  const powerOk = le(ld.P, r.P), voltOk = le(ld.V, lim);
  return { imp, maker, Prated: r.P, U: r.U, vlim: lim, powerOk, voltOk, ok: powerOk && voltOk, use: ld.P / r.P };
}

/** Smallest size (by body area) of one maker that carries R with V, I or P. Returns the fits() result or null. */
export function smallest(maker, q) {
  const ld = load(q);
  if (!ld) return null;
  for (const s of SIZES) {
    const f = fits(s.imp, maker, ld);
    if (f && f.ok) return { ...f, load: ld };
  }
  return { none: true, load: ld };
}

export const fix = (v, d = 2) => (Number.isFinite(v) ? (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d) : '');
/** Significant figure format without exponent. */
export function sig(v, s = 3) {
  if (!Number.isFinite(v)) return '';
  if (v === 0) return '0';
  const d = Math.max(0, s - 1 - Math.floor(Math.log10(Math.abs(v))));
  return v.toFixed(Math.min(d, 8));
}
/** Tolerance as text: "1.60 ± 0.10" or "1.00 +0.10/−0.05" (minus sign, not a dash). */
export const tol = (x, d = 2) => (x.p === x.m ? `${x.n.toFixed(d)} ± ${x.p.toFixed(d)}` : `${x.n.toFixed(d)} +${x.p.toFixed(d)}/−${x.m.toFixed(d)}`);
/** Same in inches, 4 decimals. */
export const tolIn = (x) => (x.p === x.m ? `${mmToIn(x.n).toFixed(4)} ± ${mmToIn(x.p).toFixed(4)}` : `${mmToIn(x.n).toFixed(4)} +${mmToIn(x.p).toFixed(4)}/−${mmToIn(x.m).toFixed(4)}`);
/** Power as "0.25 W (1/4 W)". */
export const watts = (P) => `${Number(P.toPrecision(3))} W`;
/** Engineering ohms: 1000 gives "1 kΩ". */
export function ohms(R) {
  if (!Number.isFinite(R)) return '';
  const [m, u] = R >= 1e6 ? [1e6, 'MΩ'] : R >= 1e3 ? [1e3, 'kΩ'] : [1, 'Ω'];
  return `${Number((R / m).toPrecision(4))} ${u}`;
}

// URL hash: #s=0603&c=1206&u=mm&R=1000&m=v&x=12
//   s size, c comparison size (optional), u mm|in, R ohms, m v|i|p (what x is), x the value (V, A or W).
export const MODES = ['v', 'i', 'p'];
export function parseHash(h = '') {
  const q = new URLSearchParams(String(h).replace(/^#/, ''));
  const s = byImperial(q.get('s')) ? clean(q.get('s')) : '0603';
  const c0 = clean(q.get('c'));
  const c = byImperial(c0) && c0 !== s ? c0 : '';
  const u = q.get('u') === 'in' ? 'in' : 'mm';
  const m = MODES.includes(q.get('m')) ? q.get('m') : 'v';
  const R = Number(q.get('R')), x = Number(q.get('x'));
  const okR = q.get('R') !== null && q.get('R') !== '' && Number.isFinite(R) && R > 0;
  const okX = q.get('x') !== null && q.get('x') !== '' && Number.isFinite(x) && x >= 0;
  return { s, c, u, m, R: okR ? R : 0, x: okX ? x : 0, find: okR && okX };
}
export function makeHash({ s = '0603', c = '', u = 'mm', m = 'v', R = 0, x = 0, find = false } = {}) {
  const q = new URLSearchParams();
  q.set('s', s);
  if (c) q.set('c', c);
  q.set('u', u);
  if (find && R > 0) { q.set('R', String(Number(Number(R).toPrecision(8)))); q.set('m', m); q.set('x', String(Number(Number(x).toPrecision(8)))); }
  return q.toString();
}
/** The finder query a parsed hash describes. */
export const queryOf = (st) => ({ R: st.R, V: st.m === 'v' ? st.x : undefined, I: st.m === 'i' ? st.x : undefined, P: st.m === 'p' ? st.x : undefined });
