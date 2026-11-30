// Shared number formatter for every simulator: SI prefix plus 4 significant digits.
// Rounds first, then picks the prefix, so 0.99999 mA shows as "1.000 mA" and never as "1000.0 µA".
const PREFIXES = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];

export function fmtSI(v, unit = '', zero = 0) {
  if (!Number.isFinite(v)) return 'n/a';
  if (Math.abs(v) <= zero) v = 0;
  if (v === 0) return `0.000 ${unit}`.trim();
  const r = Number(v.toPrecision(4)), a = Math.abs(r);
  const [scale, pre] = PREFIXES.find(([s]) => a >= s) || PREFIXES[PREFIXES.length - 1];
  const x = r / scale, ax = Math.abs(x);
  const txt = ax >= 100 ? x.toFixed(1) : ax >= 10 ? x.toFixed(2) : x.toFixed(3);
  return `${txt} ${pre}${unit}`.trim();
}
