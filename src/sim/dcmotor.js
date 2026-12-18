// DC motor engine for the "How it works" DC motor animation.
// Linear permanent magnet DC motor model calibrated to the Mabuchi FK-280PM-12300 data at 12 V:
// no load 12,300 r/min at 0.075 A, maximum efficiency 10,710 r/min at 0.50 A and 3.40 mN·m (3.81 W),
// stall 26.3 mN·m at 3.40 A. Speed in r/min, torque in mN·m, current in A, voltage in V.

export const DATA = { vNom: 12, n0: 12300, i0: 0.075, nMax: 10710, iMax: 0.5, tMax: 3.4, pMax: 3.81, ts: 26.3, is: 3.4 };

const RPM = (2 * Math.PI) / 60; // rad/s per r/min
export const R = DATA.vNom / DATA.is; // winding resistance, from stall: V = I·R with no back EMF
export const KT = DATA.ts / (DATA.is - DATA.i0); // torque constant, mN·m per A of load current
export const KE = (DATA.vNom - DATA.i0 * R) / (DATA.n0 * RPM); // back EMF constant, V per rad/s
export const TF = KT * DATA.i0; // friction torque inside the motor, mN·m

export const V_MIN = 0, V_MAX = 15, T_MAX = 35;
export const AX = { tMax: 35, nMax: 16000, iMax: 5 };

// Back EMF at a speed (r/min)
export const emf = (n) => KE * n * RPM;

// Current drawn at speed n with supply v (A). Never below zero: the motor is not driven as a generator here.
export function current(v, n) { return Math.max(0, (v - emf(n)) / R); }

// Steady state for supply v and load torque tl (mN·m) that opposes motion.
// Returns speed, current, back EMF, shaft torque, input and output power, copper loss and efficiency.
export function steady(v, tl) {
  v = Math.max(0, v); tl = Math.max(0, tl);
  const iNeed = (tl + TF) / KT; // current needed to make the load torque plus friction
  let n = (v - iNeed * R) / (KE * RPM);
  let stalled = false;
  if (n <= 0) { n = 0; stalled = true; }
  const i = stalled ? v / R : iNeed;
  const tShaft = stalled ? 0 : tl; // at standstill the shaft holds the load without turning
  return point(v, n, i, tShaft, stalled);
}

function point(v, n, i, tShaft, stalled) {
  const w = n * RPM;
  const pin = v * i, pout = (tShaft / 1000) * w, cu = i * i * R;
  return { v, n, i, e: emf(n), t: tShaft, tMotor: Math.max(0, KT * i - TF), pin, pout, cu, eff: pin > 0 ? pout / pin : 0, stalled };
}

// Speed and current on the speed-torque line at supply v, for shaft torque t (mN·m)
export function line(v, t) {
  const i = (t + TF) / KT;
  const n = Math.max(0, (v - i * R) / (KE * RPM));
  return { n, i, eff: v * i > 0 ? ((t / 1000) * n * RPM) / (v * i) : 0 };
}

// Stall torque and no load speed at supply v
export const stallTorque = (v) => Math.max(0, (KT * v) / R - TF);
export const noLoadSpeed = (v) => Math.max(0, (v - DATA.i0 * R) / (KE * RPM));

// Maximum efficiency point at supply v (golden section search on torque)
export function maxEff(v) {
  const ts = stallTorque(v);
  if (ts <= 0) return { t: 0, n: 0, i: 0, eff: 0 };
  let a = 0, b = ts;
  const g = (Math.sqrt(5) - 1) / 2;
  for (let k = 0; k < 80; k++) {
    const c = b - g * (b - a), d = a + g * (b - a);
    if (line(v, c).eff > line(v, d).eff) b = d; else a = c;
  }
  const t = (a + b) / 2;
  return { t, ...line(v, t) };
}

// Time step of the speed. The electrical time constant is ignored (L/R is far shorter than the mechanical one).
// The mechanical equation J dω/dt = KT(I − I0) − TL with I = (V − KE ω)/R is linear in ω, so it is solved exactly:
// ω moves toward the steady value with time constant tau. tau is a display value (the real one is a few tens of ms).
export function stepSpeed(n, v, tl, dt, tau = 0.45) {
  const target = steady(v, tl).n;
  const a = 1 - Math.exp(-Math.max(0, dt) / tau);
  const next = n + (target - n) * a;
  return Math.max(0, next);
}

// Live readings at the present (possibly not yet steady) speed
export function live(v, tl, n) {
  const s = steady(v, tl);
  if (s.stalled) return s;
  const i = current(v, n);
  const tShaft = Math.min(tl, Math.max(0, KT * i - TF));
  return point(v, n, i, tShaft, false);
}

// Instantaneous torque on the single teaching coil at angle th (radians, coil plane angle from the field axis).
// The commutator flips the current every half turn, so the torque never changes sign: proportional to |cos th|.
export const coilTorque = (th) => Math.abs(Math.cos(th));

export const DEFAULTS = { v: 12, tl: 3.4 };
