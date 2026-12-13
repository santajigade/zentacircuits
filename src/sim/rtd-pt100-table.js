// RTD Pt100 table (/tools/rtd-pt100-table/): resistance against temperature for platinum RTDs to IEC 60751
// (alpha 0.00385), computed with the Callendar-Van Dusen equation:
//   0 to 850 °C:    R(t) = R0 (1 + A t + B t²)
//   −200 to 0 °C:   R(t) = R0 (1 + A t + B t² + C (t − 100) t³)
// with A = 3.9083e-3, B = −5.775e-7, C = −4.183e-12. Pt100 has R0 = 100 Ω, Pt1000 has R0 = 1000 Ω. Adds the exact
// inverse (resistance to temperature), the slope in Ω/°C, the IEC 60751 class A and B tolerances, URL hash state and
// the printable tables. Checked in scripts/test-sims.mjs against published table points. Plain JS, no DOM.

export const SOURCES = {
  wiki: { name: 'Heraeus Nexensos, platinum sensor tolerances and Callendar-Van Dusen constants', url: 'https://www.heraeus.com/en/hne/technical_sensor_academy/reference_tables/tolerances.html' },
  ti: { name: 'WIKA, Pt100 tolerance classes in IEC 60751', url: 'https://blog.wika.com/en/knowhow/pt100-in-class-b-oder-f-03-what-does-iec-60751-say/' },
  polito: { name: 'IEC 751 platinum resistance table (Politecnico di Torino copy)', url: 'https://led.det.polito.it/datasheet/Sensori/IEC751.pdf' },
};

export const A = 3.9083e-3, B = -5.775e-7, C = -4.183e-12;
export const TMIN = -200, TMAX = 850;
export const SENSORS = { pt100: { name: 'Pt100', r0: 100 }, pt1000: { name: 'Pt1000', r0: 1000 } };

/** Resistance in ohms at t °C for nominal R0. */
export function resistance(t, r0 = 100) {
  if (!Number.isFinite(t)) return NaN;
  const base = 1 + A * t + B * t * t;
  return r0 * (t < 0 ? base + C * (t - 100) * t ** 3 : base);
}
/** Slope dR/dt in Ω/°C. */
export function slope(t, r0 = 100) {
  return r0 * (A + 2 * B * t + (t < 0 ? C * (4 * t ** 3 - 300 * t * t) : 0));
}
/** Temperature in °C for a resistance in ohms. Exact quadratic at or above R0, Newton iteration below. */
export function temperature(r, r0 = 100) {
  if (!Number.isFinite(r) || r <= 0) return NaN;
  const x = r / r0;
  if (x >= 1) return (-A + Math.sqrt(A * A - 4 * B * (1 - x))) / (2 * B);
  let t = (-A + Math.sqrt(A * A - 4 * B * (1 - x))) / (2 * B); // quadratic start, then Newton on the full equation
  for (let k = 0; k < 50; k++) {
    const d = (resistance(t, r0) - r) / slope(t, r0);
    t -= d;
    if (Math.abs(d) < 1e-12) break;
  }
  return t;
}
/** IEC 60751 tolerance in °C for class A and class B at temperature t. */
export const tolA = (t) => 0.15 + 0.002 * Math.abs(t);
export const tolB = (t) => 0.3 + 0.005 * Math.abs(t);
/** Mean temperature coefficient alpha = (R100 − R0) / (100 R0). */
export const alpha = () => (resistance(100) - resistance(0)) / (100 * resistance(0));

/** Block table: one row per 10 °C, cell k holds t = base + k (row −200 holds −200 to −191, row 840 holds 840 to 850). */
export function decadeRows(r0 = 100, from = TMIN, to = TMAX) {
  const rows = [];
  for (let base = from; base <= to; base += 10) rows.push({ base, cells: Array.from({ length: 10 }, (_, k) => (base + k <= to ? resistance(base + k, r0) : null)) });
  return rows;
}

/** Flat table in 1 °C steps. */
export function table(r0 = 100, from = TMIN, to = TMAX, step = 1) {
  const out = [];
  for (let t = from; t <= to + 1e-9; t += step) out.push({ t, r: resistance(t, r0), s: slope(t, r0) });
  return out;
}

export const fix = (v, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : '');

// URL hash: #s=pt100&t=100  or  #s=pt1000&r=1385.1
export function parseHash(h = '') {
  const q = new URLSearchParams(String(h).replace(/^#/, ''));
  const s = SENSORS[q.get('s')] ? q.get('s') : 'pt100';
  const r = Number(q.get('r')), t = Number(q.get('t'));
  if (q.has('r') && Number.isFinite(r) && r > 0) return { s, mode: 'r', r, t: temperature(r, SENSORS[s].r0) };
  const tt = q.has('t') && Number.isFinite(t) ? Math.min(TMAX, Math.max(TMIN, t)) : 100;
  return { s, mode: 't', t: tt, r: resistance(tt, SENSORS[s].r0) };
}
export function makeHash({ s = 'pt100', mode = 't', t = 100, r = 0 } = {}) {
  const q = new URLSearchParams({ s });
  if (mode === 'r') q.set('r', String(Number(r.toPrecision(10)))); else q.set('t', String(Number(t.toPrecision(8))));
  return q.toString();
}
