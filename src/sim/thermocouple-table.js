// Thermocouple table (/tools/thermocouple-table/): EMF against temperature for thermocouple types K, J, T, E, N, R, S
// and B with the reference junction at 0 °C, from the NIST ITS-90 reference functions:
//   E = sum c_i t^i                                   (E in mV, t in °C)
//   type K above 0 °C adds  a0 exp(a1 (t − a2)²)
// and the NIST inverse functions t = sum d_i E^i over their stated ranges and error bands.
// Coefficients copied from the NIST ITS-90 Thermocouple Database (SRD 60), fetched 14 Dec 2026:
//   https://its90.nist.gov/downloadFiles/allcoeff.tab.txt   (reference and inverse coefficients, all types)
//   https://its90.nist.gov/RefFunctions                     (form of the reference functions, type K exponential term)
//   https://its90.nist.gov/ThermoDownloads                  (per type tables, e.g. downloadFiles/type_k.tab.txt)
// The engine also solves the reference function exactly for mV to °C (bisection, so it is valid wherever the NIST
// inverse is not, and agrees with it inside the NIST error band), adds cold junction compensation, URL hash state and
// the printable 1 °C tables. Checked in scripts/test-sims.mjs against published NIST table points. Plain JS, no DOM.

export const SOURCES = {
  coeff: { name: 'NIST ITS-90 Thermocouple Database, coefficients of all types', url: 'https://its90.nist.gov/downloadFiles/allcoeff.tab.txt' },
  ref: { name: 'NIST ITS-90 reference function coefficients', url: 'https://its90.nist.gov/RefFunctions' },
  tables: { name: 'NIST ITS-90 thermocouple tables download', url: 'https://its90.nist.gov/ThermoDownloads' },
};

export const ORDER = ['K', 'J', 'T', 'E', 'N', 'R', 'S', 'B'];

// Reference functions: ranges [lo, hi] in °C with c0, c1, ... Inverse: E range in mV, t range in °C, error band in °C.
export const TYPES = {
  K: {
    name: 'Type K', wires: 'Ni-Cr alloy vs. Ni-Al alloy', color: '#facc15', tmin: -270, tmax: 1372,
    ref: [
      { lo: -270, hi: 0, c: [0, 0.394501280250e-1, 0.236223735980e-4, -0.328589067840e-6, -0.499048287770e-8, -0.675090591730e-10, -0.574103274280e-12, -0.310888728940e-14, -0.104516093650e-16, -0.198892668780e-19, -0.163226974860e-22] },
      { lo: 0, hi: 1372, c: [-0.176004136860e-1, 0.389212049750e-1, 0.185587700320e-4, -0.994575928740e-7, 0.318409457190e-9, -0.560728448890e-12, 0.560750590590e-15, -0.320207200030e-18, 0.971511471520e-22, -0.121047212750e-25], exp: true },
    ],
    a: { a0: 0.118597600000e0, a1: -0.118343200000e-3, a2: 0.126968600000e3 }, // exponential term, 0 to 1372 °C only
    inv: [
      { elo: -5.891, ehi: 0, tlo: -200, thi: 0, err: [-0.02, 0.04], d: [0, 2.5173462e1, -1.1662878e0, -1.0833638e0, -8.977354e-1, -3.7342377e-1, -8.6632643e-2, -1.0450598e-2, -5.1920577e-4] },
      { elo: 0, ehi: 20.644, tlo: 0, thi: 500, err: [-0.05, 0.04], d: [0, 2.508355e1, 7.860106e-2, -2.503131e-1, 8.31527e-2, -1.228034e-2, 9.804036e-4, -4.41303e-5, 1.057734e-6, -1.052755e-8] },
      { elo: 20.644, ehi: 54.886, tlo: 500, thi: 1372, err: [-0.05, 0.06], d: [-1.318058e2, 4.830222e1, -1.646031e0, 5.464731e-2, -9.650715e-4, 8.802193e-6, -3.11081e-8] },
    ],
  },
  J: {
    name: 'Type J', wires: 'Fe vs. Cu-Ni alloy', color: '#f87171', tmin: -210, tmax: 1200,
    ref: [
      { lo: -210, hi: 760, c: [0, 0.503811878150e-1, 0.304758369300e-4, -0.856810657200e-7, 0.132281952950e-9, -0.170529583370e-12, 0.209480906970e-15, -0.125383953360e-18, 0.156317256970e-22] },
      { lo: 760, hi: 1200, c: [0.296456256810e3, -0.149761277860e1, 0.317871039240e-2, -0.318476867010e-5, 0.157208190040e-8, -0.306913690560e-12] },
    ],
    inv: [
      { elo: -8.095, ehi: 0, tlo: -210, thi: 0, err: [-0.05, 0.03], d: [0, 1.9528268e1, -1.2286185e0, -1.0752178e0, -5.9086933e-1, -1.7256713e-1, -2.8131513e-2, -2.396337e-3, -8.3823321e-5] },
      { elo: 0, ehi: 42.919, tlo: 0, thi: 760, err: [-0.04, 0.04], d: [0, 1.978425e1, -2.001204e-1, 1.036969e-2, -2.549687e-4, 3.585153e-6, -5.344285e-8, 5.09989e-10] },
      { elo: 42.919, ehi: 69.553, tlo: 760, thi: 1200, err: [-0.04, 0.03], d: [-3.11358187e3, 3.00543684e2, -9.9477323e0, 1.7027663e-1, -1.43033468e-3, 4.73886084e-6] },
    ],
  },
  T: {
    name: 'Type T', wires: 'Cu vs. Cu-Ni alloy', color: '#60a5fa', tmin: -270, tmax: 400,
    ref: [
      { lo: -270, hi: 0, c: [0, 0.387481063640e-1, 0.441944343470e-4, 0.118443231050e-6, 0.200329735540e-7, 0.901380195590e-9, 0.226511565930e-10, 0.360711542050e-12, 0.384939398830e-14, 0.282135219250e-16, 0.142515947790e-18, 0.487686622860e-21, 0.107955392700e-23, 0.139450270620e-26, 0.797951539270e-30] },
      { lo: 0, hi: 400, c: [0, 0.387481063640e-1, 0.332922278800e-4, 0.206182434040e-6, -0.218822568460e-8, 0.109968809280e-10, -0.308157587720e-13, 0.454791352900e-16, -0.275129016730e-19] },
    ],
    inv: [
      { elo: -5.603, ehi: 0, tlo: -200, thi: 0, err: [-0.02, 0.04], d: [0, 2.5949192e1, -2.1316967e-1, 7.9018692e-1, 4.2527777e-1, 1.3304473e-1, 2.0241446e-2, 1.2668171e-3] },
      { elo: 0, ehi: 20.872, tlo: 0, thi: 400, err: [-0.03, 0.03], d: [0, 2.5928e1, -7.602961e-1, 4.637791e-2, -2.165394e-3, 6.048144e-5, -7.293422e-7] },
    ],
  },
  E: {
    name: 'Type E', wires: 'Ni-Cr alloy vs. Cu-Ni alloy', color: '#c084fc', tmin: -270, tmax: 1000,
    ref: [
      { lo: -270, hi: 0, c: [0, 0.586655087080e-1, 0.454109771240e-4, -0.779980486860e-6, -0.258001608430e-7, -0.594525830570e-9, -0.932140586670e-11, -0.102876055340e-12, -0.803701236210e-15, -0.439794973910e-17, -0.164147763550e-19, -0.396736195160e-22, -0.558273287210e-25, -0.346578420130e-28] },
      { lo: 0, hi: 1000, c: [0, 0.586655087100e-1, 0.450322755820e-4, 0.289084072120e-7, -0.330568966520e-9, 0.650244032700e-12, -0.191974955040e-15, -0.125366004970e-17, 0.214892175690e-20, -0.143880417820e-23, 0.359608994810e-27] },
    ],
    inv: [
      { elo: -8.825, ehi: 0, tlo: -200, thi: 0, err: [-0.01, 0.03], d: [0, 1.6977288e1, -4.351497e-1, -1.5859697e-1, -9.2502871e-2, -2.6084314e-2, -4.1360199e-3, -3.403403e-4, -1.156489e-5] },
      { elo: 0, ehi: 76.373, tlo: 0, thi: 1000, err: [-0.02, 0.02], d: [0, 1.7057035e1, -2.3301759e-1, 6.5435585e-3, -7.3562749e-5, -1.7896001e-6, 8.4036165e-8, -1.3735879e-9, 1.0629823e-11, -3.2447087e-14] },
    ],
  },
  N: {
    name: 'Type N', wires: 'Ni-Cr-Si alloy vs. Ni-Si-Mg alloy', color: '#34d399', tmin: -270, tmax: 1300,
    ref: [
      { lo: -270, hi: 0, c: [0, 0.261591059620e-1, 0.109574842280e-4, -0.938411115540e-7, -0.464120397590e-10, -0.263033577160e-11, -0.226534380030e-13, -0.760893007910e-16, -0.934196678350e-19] },
      { lo: 0, hi: 1300, c: [0, 0.259293946010e-1, 0.157101418800e-4, 0.438256272370e-7, -0.252611697940e-9, 0.643118193390e-12, -0.100634715190e-14, 0.997453389920e-18, -0.608632456070e-21, 0.208492293390e-24, -0.306821961510e-28] },
    ],
    inv: [
      { elo: -3.99, ehi: 0, tlo: -200, thi: 0, err: [-0.02, 0.03], d: [0, 3.8436847e1, 1.1010485e0, 5.2229312e0, 7.2060525e0, 5.8488586e0, 2.7754916e0, 7.7075166e-1, 1.1582665e-1, 7.3138868e-3] },
      { elo: 0, ehi: 20.613, tlo: 0, thi: 600, err: [-0.02, 0.03], d: [0, 3.86896e1, -1.08267e0, 4.70205e-2, -2.12169e-6, -1.17272e-4, 5.3928e-6, -7.98156e-8] },
      { elo: 20.613, ehi: 47.513, tlo: 600, thi: 1300, err: [-0.04, 0.02], d: [1.972485e1, 3.300943e1, -3.915159e-1, 9.855391e-3, -1.274371e-4, 7.767022e-7] },
    ],
  },
  R: {
    name: 'Type R', wires: 'Pt-13% Rh vs. Pt', color: '#fb923c', tmin: -50, tmax: 1768.1,
    ref: [
      { lo: -50, hi: 1064.18, c: [0, 0.528961729765e-2, 0.139166589782e-4, -0.238855693017e-7, 0.356916001063e-10, -0.462347666298e-13, 0.500777441034e-16, -0.373105886191e-19, 0.157716482367e-22, -0.281038625251e-26] },
      { lo: 1064.18, hi: 1664.5, c: [0.295157925316e1, -0.252061251332e-2, 0.159564501865e-4, -0.764085947576e-8, 0.205305291024e-11, -0.293359668173e-15] },
      { lo: 1664.5, hi: 1768.1, c: [0.152232118209e3, -0.268819888545e0, 0.171280280471e-3, -0.345895706453e-7, -0.934633971046e-14] },
    ],
    inv: [
      { elo: -0.226, ehi: 1.923, tlo: -50, thi: 250, err: [-0.02, 0.02], d: [0, 1.889138e2, -9.383529e1, 1.3068619e2, -2.270358e2, 3.5145659e2, -3.89539e2, 2.8239471e2, -1.2607281e2, 3.1353611e1, -3.3187769e0] },
      { elo: 1.923, ehi: 13.228, tlo: 250, thi: 1200, err: [-0.005, 0.005], d: [1.334584505e1, 1.472644573e2, -1.844024844e1, 4.031129726e0, -6.24942836e-1, 6.468412046e-2, -4.458750426e-3, 1.994710149e-4, -5.31340179e-6, 6.481976217e-8] },
      { elo: 11.361, ehi: 19.739, tlo: 1064, thi: 1664.5, err: [-0.0005, 0.001], d: [-8.199599416e1, 1.553962042e2, -8.342197663e0, 4.279433549e-1, -1.19157791e-2, 1.492290091e-4] },
      { elo: 19.739, ehi: 21.103, tlo: 1664.5, thi: 1768.1, err: [-0.001, 0.002], d: [3.406177836e4, -7.023729171e3, 5.582903813e2, -1.952394635e1, 2.560740231e-1] },
    ],
  },
  S: {
    name: 'Type S', wires: 'Pt-10% Rh vs. Pt', color: '#f472b6', tmin: -50, tmax: 1768.1,
    ref: [
      { lo: -50, hi: 1064.18, c: [0, 0.540313308631e-2, 0.125934289740e-4, -0.232477968689e-7, 0.322028823036e-10, -0.331465196389e-13, 0.255744251786e-16, -0.125068871393e-19, 0.271443176145e-23] },
      { lo: 1064.18, hi: 1664.5, c: [0.132900444085e1, 0.334509311344e-2, 0.654805192818e-5, -0.164856259209e-8, 0.129989605174e-13] },
      { lo: 1664.5, hi: 1768.1, c: [0.146628232636e3, -0.258430516752e0, 0.163693574641e-3, -0.330439046987e-7, -0.943223690612e-14] },
    ],
    inv: [
      { elo: -0.235, ehi: 1.874, tlo: -50, thi: 250, err: [-0.02, 0.02], d: [0, 1.8494946e2, -8.00504062e1, 1.0223743e2, -1.52248592e2, 1.88821343e2, -1.59085941e2, 8.2302788e1, -2.34181944e1, 2.7978626e0] },
      { elo: 1.874, ehi: 11.95, tlo: 250, thi: 1200, err: [-0.01, 0.01], d: [1.291507177e1, 1.466298863e2, -1.534713402e1, 3.145945973e0, -4.163257839e-1, 3.187963771e-2, -1.2916375e-3, 2.183475087e-5, -1.447379511e-7, 8.211272125e-9] },
      { elo: 10.332, ehi: 17.536, tlo: 1064, thi: 1664.5, err: [-0.0002, 0.0002], d: [-8.087801117e1, 1.621573104e2, -8.536869453e0, 4.719686976e-1, -1.441693666e-2, 2.08161889e-4] },
      { elo: 17.536, ehi: 18.693, tlo: 1664.5, thi: 1768.1, err: [-0.002, 0.002], d: [5.333875126e4, -1.235892298e4, 1.092657613e3, -4.265693686e1, 6.24720542e-1] },
    ],
  },
  B: {
    name: 'Type B', wires: 'Pt-30% Rh vs. Pt-6% Rh', color: '#a3e635', tmin: 0, tmax: 1820, invMin: 250,
    ref: [
      { lo: 0, hi: 630.615, c: [0, -0.246508183460e-3, 0.590404211710e-5, -0.132579316360e-8, 0.156682919010e-11, -0.169445292400e-14, 0.629903470940e-18] },
      { lo: 630.615, hi: 1820, c: [-0.389381686210e1, 0.285717474700e-1, -0.848851047850e-4, 0.157852801640e-6, -0.168353448640e-9, 0.111097940130e-12, -0.445154310330e-16, 0.989756408210e-20, -0.937913302890e-24] },
    ],
    inv: [
      { elo: 0.291, ehi: 2.431, tlo: 250, thi: 700, err: [-0.02, 0.03], d: [9.8423321e1, 6.99715e2, -8.4765304e2, 1.0052644e3, -8.3345952e2, 4.5508542e2, -1.5523037e2, 2.988675e1, -2.474286e0] },
      { elo: 2.431, ehi: 13.82, tlo: 700, thi: 1820, err: [-0.01, 0.02], d: [2.1315071e2, 2.8510504e2, -5.2742887e1, 9.9160804e0, -1.2965303e0, 1.119587e-1, -6.0625199e-3, 1.8661696e-4, -2.4878585e-6] },
    ],
  },
};

const poly = (c, x) => { let s = 0; for (let i = c.length - 1; i >= 0; i--) s = s * x + c[i]; return s; };
const isType = (k) => Object.prototype.hasOwnProperty.call(TYPES, k);

/** EMF in mV at t °C, reference junction at 0 °C. NaN outside the type's range. */
export function emf(type, t) {
  const T = TYPES[type];
  if (!T || !Number.isFinite(t) || t < T.tmin || t > T.tmax) return NaN;
  const r = T.ref.find((s) => t >= s.lo && t <= s.hi); // shared end points belong to the lower range (equal to 1e-7 mV)
  let e = poly(r.c, t);
  if (r.exp) e += T.a.a0 * Math.exp(T.a.a1 * (t - T.a.a2) ** 2);
  return e;
}
/** Seebeck coefficient dE/dt in µV/°C (central difference on the reference function, one sided at the ends). */
export function seebeck(type, t) {
  const T = TYPES[type]; if (!T || !Number.isFinite(t)) return NaN;
  const h = 1e-3, a = Math.max(T.tmin, t - h), b = Math.min(T.tmax, t + h);
  return ((emf(type, b) - emf(type, a)) / (b - a)) * 1000;
}
/** Lowest temperature for mV to °C. Type B is not single valued below about 42 °C, so it starts where NIST's inverse starts. */
export const invMin = (type) => TYPES[type].invMin ?? TYPES[type].tmin;
export const emfRange = (type) => [emf(type, invMin(type)), emf(type, TYPES[type].tmax)];

/** Exact temperature for an EMF (reference junction 0 °C), by bisection on the reference function. NaN out of range. */
export function temperature(type, e) {
  const T = TYPES[type];
  if (!T || !Number.isFinite(e)) return NaN;
  let lo = invMin(type), hi = T.tmax;
  const elo = emf(type, lo), ehi = emf(type, hi);
  if (e < elo - 1e-12 || e > ehi + 1e-12) return NaN;
  for (let k = 0; k < 200 && hi - lo > 1e-12; k++) { const m = (lo + hi) / 2; if (emf(type, m) < e) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
/** NIST inverse polynomial for an EMF, with the segment used. Null outside NIST's inverse ranges. */
export function nistInverse(type, e) {
  const T = TYPES[type];
  if (!T || !Number.isFinite(e)) return null;
  const s = T.inv.find((r) => e >= r.elo && e <= r.ehi);
  return s ? { t: poly(s.d, e), seg: s } : null;
}

/** Cold junction compensation. Meter mV with terminals at tcj °C to hot junction °C, with the working. */
export function fromMeter(type, mv, tcj) {
  const ecj = emf(type, tcj), total = mv + ecj, t = temperature(type, total), raw = temperature(type, mv);
  return { ecj, total, t, raw, nist: nistInverse(type, total), ok: Number.isFinite(ecj) && Number.isFinite(t) };
}
/** Hot junction °C with terminals at tcj °C to the mV the meter shows. */
export function toMeter(type, t, tcj) {
  const e = emf(type, t), ecj = emf(type, tcj);
  return { e, ecj, mv: e - ecj, ok: Number.isFinite(e) && Number.isFinite(ecj) };
}

/** Block table rows: row base holds t = base + k for k = 0..9 (rows of 10 °C, NaN cells become null past the end). */
export function decadeRows(type) {
  const T = TYPES[type], rows = [], top = Math.floor(T.tmax);
  for (let base = T.tmin; base <= top; base += 10) rows.push({ base, cells: Array.from({ length: 10 }, (_, k) => (base + k <= top ? emf(type, base + k) : null)) });
  return rows;
}
/** Flat table in 1 °C steps. */
export function table(type) {
  const T = TYPES[type], out = [];
  for (let t = T.tmin; t <= Math.floor(T.tmax); t++) out.push({ t, e: emf(type, t), s: seebeck(type, t) });
  return out;
}

export const fix = (v, d = 3) => (Number.isFinite(v) ? (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d) : '');

// URL hash: #tc=K&m=v&mv=10&cj=25  (meter mV to °C)  or  #tc=J&m=t&t=400&cj=30  (°C to meter mV)
export function parseHash(h = '') {
  const q = new URLSearchParams(String(h).replace(/^#/, ''));
  const tc = isType(q.get('tc')) ? q.get('tc') : 'K';
  const T = TYPES[tc];
  const num = (k, d) => { const v = Number(q.get(k)); return q.has(k) && q.get(k) !== '' && Number.isFinite(v) ? v : d; };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const cj = clamp(num('cj', 25), Math.max(T.tmin, -50), Math.min(T.tmax, 100));
  if (q.get('m') === 't') return { tc, m: 't', t: clamp(num('t', 100), T.tmin, Math.floor(T.tmax)), cj, mv: 0 };
  const [elo, ehi] = emfRange(tc);
  const mv = num('mv', NaN);
  return { tc, m: 'v', mv: Number.isFinite(mv) ? clamp(mv, elo - emf(tc, cj), ehi - emf(tc, cj)) : Number(fix(toMeter(tc, 100, cj).mv, 3)), cj, t: 0 };
}
export function makeHash({ tc = 'K', m = 'v', mv = 0, t = 100, cj = 25 } = {}) {
  const q = new URLSearchParams({ tc, m });
  if (m === 't') q.set('t', String(Number(Number(t).toPrecision(8)))); else q.set('mv', String(Number(Number(mv).toPrecision(8))));
  q.set('cj', String(Number(Number(cj).toPrecision(6))));
  return q.toString();
}
