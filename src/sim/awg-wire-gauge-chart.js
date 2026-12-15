// AWG wire gauge chart (/tools/awg-wire-gauge-chart/): American Wire Gauge sizes 0000 (4/0) to 40, computed from the
// gauge's defining geometric progression, never typed from a table:
//   d(n) = 0.005 in × 92^((36 − n) / 39) = 0.127 mm × 92^((36 − n) / 39)     (n = −3 for 0000, −2 for 000, −1 for 00)
// Sources, fetched 15 Dec 2026:
//   NBS Handbook 100, Copper Wire Tables (NIST): No. 0000 is defined as 0.4600 in and No. 36 as 0.0050 in, 38 sizes
//     between them in geometric progression (p. 6); International Annealed Copper Standard at 20 °C: 0.017241 Ω·mm²/m
//     (1.7241 µΩ·cm), density 8.89 g/cm³, temperature coefficient 0.00393 per °C (pp. 2 to 5).
//     https://nvlpubs.nist.gov/nistpubs/Legacy/hb/nbshandbook100.pdf
//   NBS Handbook 109, Aluminum Wire Tables (NIST): hard drawn EC aluminium (EC-H19) at 20 °C is 61.0 % IACS,
//     0.028264 Ω·mm²/m, temperature coefficient 0.00403 per °C (Table 1, p. 5).
//     https://nvlpubs.nist.gov/nistpubs/Legacy/hb/nbshandbook109.pdf
//   Wikipedia, American wire gauge: published table used as the cross check in scripts/test-sims.mjs.
//     https://en.wikipedia.org/wiki/American_wire_gauge
// Resistances are DC values for one solid round conductor at 20 °C. No current rating (ampacity) is computed: it is
// not a property of the gauge alone (insulation temperature rating, ambient, bundling and installation set it).
// Plain JS, no DOM.

export const SOURCES = {
  cu: { name: 'NBS Handbook 100, Copper Wire Tables', url: 'https://nvlpubs.nist.gov/nistpubs/Legacy/hb/nbshandbook100.pdf' },
  al: { name: 'NBS Handbook 109, Aluminum Wire Tables', url: 'https://nvlpubs.nist.gov/nistpubs/Legacy/hb/nbshandbook109.pdf' },
  wiki: { name: 'Wikipedia, American wire gauge', url: 'https://en.wikipedia.org/wiki/American_wire_gauge' },
};

export const D36_MM = 0.127;          // 36 AWG, exactly 0.0050 in
export const D36_IN = 0.005;
export const STEP = 92 ** (1 / 39);   // ratio between neighbouring gauges, about 1.1229
export const RHO = { cu: 0.017241, al: 0.028264 };      // Ω·mm²/m at 20 °C (IACS copper, EC-H19 aluminium)
export const ALPHA = { cu: 0.00393, al: 0.00403 };      // per °C at 20 °C
export const DENSITY_CU = 8.89;                         // g/cm³, IACS
export const MAT = { cu: 'Copper (100 % IACS)', al: 'Aluminium (EC-H19, 61 % IACS)' };
export const FT_PER_KM = 1000 / 0.3048;                 // 1 ft = 0.3048 m exactly

export const NMIN = -3, NMAX = 40;
export const GAUGES = Array.from({ length: NMAX - NMIN + 1 }, (_, i) => NMIN + i);

/** Printed name of gauge n: 0000, 000, 00, 0, 1 ... */
export const label = (n) => (n < 0 ? '0'.repeat(1 - n) : String(n));
/** Alternative name: 4/0, 3/0, 2/0, 1/0 for the zero sizes, empty otherwise. */
export const altLabel = (n) => (n <= 0 ? `${1 - n}/0` : '');

/** Gauge number from text: "10", "0000", "4/0", "00", "2/0", "-3". NaN when not a gauge in range. */
export function parseGauge(s) {
  const t = String(s ?? '').trim().replace(/\s*awg$/i, '').replace('−', '-');
  let n = NaN;
  if (/^0{2,4}$/.test(t)) n = 1 - t.length;
  else if (/^[1-4]\/0$/.test(t)) n = 1 - Number(t[0]);
  else if (/^-?(0|[1-9]\d*)$/.test(t)) n = Number(t);
  return Number.isInteger(n) && n >= NMIN && n <= NMAX ? n : NaN;
}

/** Diameter in mm of gauge n (any real n, so fractional gauges work too). */
export const diameterMm = (n) => D36_MM * 92 ** ((36 - n) / 39);
export const diameterIn = (n) => D36_IN * 92 ** ((36 - n) / 39);
/** Cross section area in mm². */
export const areaMm2 = (n) => (Math.PI / 4) * diameterMm(n) ** 2;
/** Area in circular mils: the diameter in thousandths of an inch, squared. */
export const circularMils = (n) => (diameterIn(n) * 1000) ** 2;
export const kcmil = (n) => circularMils(n) / 1000;
/** DC resistance at 20 °C in Ω per km and Ω per 1000 ft. */
export const ohmPerKm = (n, mat = 'cu') => (RHO[mat] / areaMm2(n)) * 1000;
export const ohmPer1000ft = (n, mat = 'cu') => ohmPerKm(n, mat) / FT_PER_KM * 1000;
/** Copper mass in kg per km (area in mm² × density in g/cm³ gives kg/km). */
export const kgPerKm = (n) => areaMm2(n) * DENSITY_CU;

/** Fractional gauge for a diameter in mm (inverse of diameterMm). */
export const gaugeFromDiameter = (dmm) => (dmm > 0 && Number.isFinite(dmm) ? 36 - 39 * Math.log(dmm / D36_MM) / Math.log(92) : NaN);
/** Fractional gauge for an area in mm². */
export const gaugeFromArea = (a) => (a > 0 && Number.isFinite(a) ? gaugeFromDiameter(Math.sqrt((4 * a) / Math.PI)) : NaN);

export function row(n) {
  return { n, name: label(n), alt: altLabel(n), dmm: diameterMm(n), din: diameterIn(n), mm2: areaMm2(n), kcmil: kcmil(n), cmil: circularMils(n),
    cuKm: ohmPerKm(n, 'cu'), cuKft: ohmPer1000ft(n, 'cu'), alKm: ohmPerKm(n, 'al'), alKft: ohmPer1000ft(n, 'al'), kg: kgPerKm(n) };
}
export const chart = () => GAUGES.map(row);

/** Find the nearest gauge for a measured size. kind: 'mm' or 'in' (diameter), 'mm2' or 'kcmil' (area).
 * Returns the fractional gauge, the nearest whole gauge by area (in range), and the smallest gauge whose area is at
 * least the given area (the next size up when you must not go thinner). Null for bad input. */
export function nearest(kind, v) {
  if (!Number.isFinite(v) || v <= 0) return null;
  const dmm = kind === 'mm' ? v : kind === 'in' ? v * 25.4 : kind === 'mm2' ? Math.sqrt((4 * v) / Math.PI) : kind === 'kcmil' ? Math.sqrt(v * 1000) / 1000 * 25.4 : NaN;
  if (!Number.isFinite(dmm)) return null;
  const g = gaugeFromDiameter(dmm), a = (Math.PI / 4) * dmm * dmm;
  const lo = Math.floor(g), hi = Math.ceil(g);
  // Between two gauges, pick the one with the smaller relative area difference.
  let pick = lo === hi ? lo : Math.abs(Math.log(areaMm2(lo) / a)) <= Math.abs(Math.log(areaMm2(hi) / a)) ? lo : hi;
  const inRange = g >= NMIN - 0.5 && g <= NMAX + 0.5;
  pick = Math.min(NMAX, Math.max(NMIN, pick));
  const up = Math.floor(g + 1e-9); // thicker or equal (smaller gauge number means a bigger wire)
  return { g, dmm, mm2: a, n: pick, inRange, atLeast: up < NMIN ? null : Math.min(NMAX, up), diff: (areaMm2(pick) / a - 1) * 100 };
}

export const fix = (v, d = 3) => (Number.isFinite(v) ? (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d) : '');
/** Significant figure format without exponent, for the chart columns. */
export function sig(v, s = 4) {
  if (!Number.isFinite(v)) return '';
  if (v === 0) return '0';
  const d = Math.max(0, s - 1 - Math.floor(Math.log10(Math.abs(v))));
  return v.toFixed(Math.min(d, 6));
}

// URL hash: #awg=10&u=mm&m=cu   or   #find=mm2&v=2.5&u=mm&m=cu
export const KINDS = ['mm', 'in', 'mm2', 'kcmil'];
export function parseHash(h = '') {
  const q = new URLSearchParams(String(h).replace(/^#/, ''));
  const u = q.get('u') === 'in' ? 'in' : 'mm';
  const m = q.get('m') === 'al' ? 'al' : 'cu';
  const kind = KINDS.includes(q.get('find')) ? q.get('find') : null;
  const v = Number(q.get('v'));
  if (kind && q.get('v') !== '' && Number.isFinite(v) && v > 0) {
    const r = nearest(kind, v);
    return { u, m, find: kind, v, n: r.n };
  }
  const n = parseGauge(q.get('awg'));
  return { u, m, find: null, v: 0, n: Number.isFinite(n) ? n : 12 };
}
export function makeHash({ u = 'mm', m = 'cu', find = null, v = 0, n = 12 } = {}) {
  const q = new URLSearchParams();
  if (find) { q.set('find', find); q.set('v', String(Number(Number(v).toPrecision(8)))); } else q.set('awg', label(n));
  q.set('u', u); q.set('m', m);
  return q.toString();
}
