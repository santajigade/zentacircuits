// VLSI interview questions (/tools/vlsi-interview-questions/).
// The formulas the model answers quote, so every number on the page is computed here: setup and hold slack,
// maximum clock frequency, clock skew, dynamic power α C V² f, voltage scaling, IR drop, floorplan sites,
// quadratic placement cost and the JESD78 latch-up supply stress. Plain JS, no DOM.
// Search, filter and hash state live in qalist.js.

// ---------- Timing (UBC ELEX 2117, "Timing Analysis") ----------
// Available setup time at the capturing flip flop: tSU(avail) = Tclock − tCO(max) − tPD(max).
export const setupAvailable = ({ T, tco, tpd }) => T - tco - tpd;
// Slack = tSU(available) − tSU(required). Positive passes, negative is a violation.
export const setupSlack = ({ T, tco, tpd, tsu }) => setupAvailable({ T, tco, tpd }) - tsu;
// The shortest period sets slack to zero: Tmin = tCO + tPD + tSU, so fmax = 1 / Tmin.
export const minPeriod = ({ tco, tpd, tsu }) => tco + tpd + tsu;
export const fmax = (p) => 1 / minPeriod(p);
// Hold, with one clock and no skew: the earliest new data reaches D at tCO(min) + tPD(min) after the edge,
// and D must stay valid for tH after that same edge.
export const holdArrival = ({ tcoMin, tpdMin }) => tcoMin + tpdMin;
export const holdSlack = ({ tcoMin, tpdMin, th }) => holdArrival({ tcoMin, tpdMin }) - th;
// Clock skew: the clock reaches different flip flops at different times. Spread of the arrival times.
export const skew = (arrivals) => Math.max(...arrivals) - Math.min(...arrivals);

// ---------- Power (UMBC CMPE 413, "Power Dissipation") ----------
// Each cycle moves a charge Q = C × VDD; Pdynamic = α C VDD² fsw.
export const charge = (C, vdd) => C * vdd;
export const dynamicPower = ({ alpha, C, vdd, f }) => alpha * C * vdd * vdd * f;
export const totalPower = (pStatic, pDynamic) => pStatic + pDynamic;
// Same α, C and f at a new supply: power scales with the square of the voltage.
export const voltageRatio = (v1, v2) => (v2 / v1) ** 2;
export const ACTIVITY = { clock: 1, dataMax: 0.5, staticCmos: 0.1 };

// ---------- Physical design (Cornell ECE 6745, "Advanced Back-End Flow") ----------
// Fixed floorplan: each site is one cell height tall and one routing track wide.
export function siteGrid({ width, height, rowHeight, siteWidth }) {
  const rows = Math.floor(height / rowHeight + 1e-9), perRow = Math.floor(width / siteWidth + 1e-9);
  return { rows, perRow, sites: rows * perRow };
}
// Automatic floorplan from a target cell density (cell area / core area) and an aspect ratio (height / width).
export function autoCore({ cellArea, density, aspect = 1 }) {
  const area = cellArea / density, width = Math.sqrt(area / aspect);
  return { area, width, height: width * aspect };
}
// Quadratic placement cost: the sum of squared Euclidean distances over every two pin connection.
export const quadCost = (pairs) => pairs.reduce((s, [a, b]) => s + (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2, 0);
// One movable cell tied to fixed pins: the quadratic cost is lowest at the mean of the pin positions.
export const quadBest = (pins) => [pins.reduce((s, p) => s + p[0], 0) / pins.length, pins.reduce((s, p) => s + p[1], 0) / pins.length];
// IR drop: the gates see the supply minus the drop in the grid.
export const effectiveVdd = (vdd, drop) => vdd - drop;
export const dropPct = (vdd, drop) => (drop / vdd) * 100;

// ---------- Latch-up (TI SCAA124, JEDEC JESD78 summary) ----------
export const LATCHUP = { ioPulse: 0.1, overVoltage: 1.5, pulseMin: 2e-3, pulseMax: 10e-3 };
// Supply pins get an over-voltage pulse of 1.5 × VMAX (the maximum operating supply).
export const latchupSupplyStress = (vmax) => LATCHUP.overVoltage * vmax;

// Short number text: 4 significant figures, no trailing zeros, typographic minus.
export const num = (v, sig = 4) => {
  if (!Number.isFinite(v)) throw new Error(`num: not a finite number (${v})`);
  return String(Number(v.toPrecision(sig))).replace(/^-/, '−');
};
