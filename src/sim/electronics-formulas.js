// Electronics formula sheet: the formula data (grouped by unit) and the small compute functions behind every
// worked example on /tools/electronics-formulas/. Plain JS, no DOM, shared with scripts/test-sims.mjs.

const ZC = 'https://zentacalculator.com/';

// Each formula: id, name, tex (KaTeX source), where (what the symbols mean), calc (zentacalculator path, optional),
// learn (live ZentaCircuits page, optional), tags (extra search words).
export const UNITS = [
  {
    id: 'dc', name: 'DC circuits', blurb: 'Ohm’s law, power, series and parallel, dividers and Kirchhoff’s laws.',
    formulas: [
      { id: 'ohm', name: 'Ohm’s law', tex: 'V = I\\,R', where: 'V in volts, I in amperes, R in ohms', calc: 'physics/ohms-law/', learn: '/basics/ohms-law/', tags: 'voltage current resistance' },
      { id: 'power', name: 'Electrical power', tex: 'P = V I = I^2 R = \\dfrac{V^2}{R}', where: 'P in watts', calc: 'electrical/amps-to-watts/', tags: 'watts dissipation' },
      { id: 'rser', name: 'Resistors in series', tex: 'R_T = R_1 + R_2 + \\dots + R_n', where: 'Same current flows through every resistor', calc: 'physics/resistors-series-parallel/', learn: '/basics/series-and-parallel-circuits/', tags: 'total resistance' },
      { id: 'rpar', name: 'Resistors in parallel', tex: '\\dfrac{1}{R_T} = \\dfrac{1}{R_1} + \\dfrac{1}{R_2} + \\dots', where: 'Two resistors: R1 R2 / (R1 + R2)', calc: 'physics/resistors-series-parallel/', learn: '/basics/series-and-parallel-circuits/', tags: 'product over sum equivalent' },
      { id: 'vdiv', name: 'Voltage divider', tex: 'V_{out} = V_{in}\\,\\dfrac{R_2}{R_1 + R_2}', where: 'Unloaded output across R2', calc: 'electronics/voltage-divider/', learn: '/basics/voltage-divider/', tags: 'potential divider' },
      { id: 'idiv', name: 'Current divider', tex: 'I_1 = I_T\\,\\dfrac{R_2}{R_1 + R_2}', where: 'Current in R1 of two parallel resistors', calc: 'electronics/current-divider/', tags: 'branch current' },
      { id: 'kcl', name: 'Kirchhoff’s current law', tex: '\\sum I_{in} = \\sum I_{out}', where: 'At any node', learn: '/basics/kirchhoffs-law/', tags: 'kcl node' },
      { id: 'kvl', name: 'Kirchhoff’s voltage law', tex: '\\sum V = 0', where: 'Around any closed loop', learn: '/basics/kirchhoffs-law/', tags: 'kvl loop mesh' },
      { id: 'thev', name: 'Thevenin equivalent', tex: 'I_L = \\dfrac{V_{th}}{R_{th} + R_L}', where: 'Vth is the open circuit voltage, Rth the resistance seen with sources off', learn: '/basics/thevenins-theorem/', tags: 'thevenin norton' },
      { id: 'wire', name: 'Wire resistance', tex: 'R = \\dfrac{\\rho\\,L}{A}', where: 'ρ resistivity (copper 1.68 × 10⁻⁸ Ω·m), L length, A area', calc: 'electrical/wire-resistance/', tags: 'resistivity conductor' },
      { id: 'cser', name: 'Capacitors in series and parallel', tex: 'C_{par} = C_1 + C_2,\\quad \\dfrac{1}{C_{ser}} = \\dfrac{1}{C_1} + \\dfrac{1}{C_2}', where: 'The opposite of resistors', calc: 'electronics/capacitors-series-parallel/', tags: 'capacitance' },
      { id: 'qcv', name: 'Charge and energy in a capacitor', tex: 'Q = C V,\\quad E = \\tfrac{1}{2} C V^2', where: 'Q in coulombs, E in joules', calc: 'electronics/capacitor-energy/', tags: 'stored energy' },
      { id: 'eind', name: 'Energy in an inductor', tex: 'E = \\tfrac{1}{2} L I^2', where: 'L in henries, I in amperes', calc: 'electronics/inductor-energy/', tags: 'stored energy' },
    ],
  },
  {
    id: 'ac', name: 'AC circuits and transients', blurb: 'Reactance, impedance, resonance, time constants and filters.',
    formulas: [
      { id: 'xl', name: 'Inductive reactance', tex: 'X_L = 2\\pi f L', where: 'f in hertz, L in henries', calc: 'electronics/reactance/', tags: 'reactance inductor' },
      { id: 'xc', name: 'Capacitive reactance', tex: 'X_C = \\dfrac{1}{2\\pi f C}', where: 'f in hertz, C in farads', calc: 'electronics/reactance/', tags: 'reactance capacitor' },
      { id: 'z', name: 'Series RLC impedance', tex: '|Z| = \\sqrt{R^2 + (X_L - X_C)^2}', where: 'Phase angle φ = tan⁻¹((XL − XC) / R)', learn: '/basics/rlc-circuit/', tags: 'impedance phase angle' },
      { id: 'f0', name: 'Resonant frequency', tex: 'f_0 = \\dfrac{1}{2\\pi\\sqrt{L C}}', where: 'XL = XC, so Z = R in a series circuit', calc: 'electronics/resonant-frequency/', learn: '/basics/rlc-circuit/', tags: 'resonance lc tank' },
      { id: 'q', name: 'Quality factor (series RLC)', tex: 'Q = \\dfrac{1}{R}\\sqrt{\\dfrac{L}{C}},\\quad BW = \\dfrac{f_0}{Q}', where: 'BW is the −3 dB bandwidth', learn: '/analog/band-pass-filter/', tags: 'bandwidth selectivity' },
      { id: 'tau', name: 'Time constant', tex: '\\tau_{RC} = R C,\\quad \\tau_{RL} = \\dfrac{L}{R}', where: 'τ in seconds', calc: 'electronics/rl-time-constant/', learn: '/basics/rc-circuit/', tags: 'time constant tau' },
      { id: 'charge', name: 'RC charging', tex: 'v_C(t) = V_s\\left(1 - e^{-t/\\tau}\\right)', where: '63.2 % at 1τ, 99.3 % at 5τ', learn: '/basics/rc-circuit/', tags: 'charging discharging exponential transient' },
      { id: 'fc', name: 'RC filter cutoff', tex: 'f_c = \\dfrac{1}{2\\pi R C}', where: 'Output is 0.707 of the input (−3 dB) at fc', calc: 'electronics/rc-filter/', learn: '/analog/low-pass-filter/', tags: 'cutoff corner low pass high pass' },
      { id: 'rms', name: 'RMS of a sine wave', tex: 'V_{rms} = \\dfrac{V_p}{\\sqrt{2}} \\approx 0.707\\,V_p', where: 'Vp is the peak value', tags: 'rms peak average' },
      { id: 'pf', name: 'Real power and power factor', tex: 'P = V_{rms} I_{rms} \\cos\\varphi', where: 'cos φ is the power factor', calc: 'electrical/power-factor-correction/', tags: 'power factor real apparent' },
      { id: 'db', name: 'Gain in decibels', tex: 'G_{dB} = 20\\log_{10}\\dfrac{V_{out}}{V_{in}}', where: 'For power ratios use 10 log10', calc: 'electronics/dbm-to-watts/', tags: 'decibel db bode' },
    ],
  },
  {
    id: 'diode', name: 'Diodes and rectifiers', blurb: 'Diode equation, rectifier outputs, ripple, PIV, Zener and LED resistors.',
    formulas: [
      { id: 'shockley', name: 'Diode equation', tex: 'I_D = I_S\\left(e^{V_D / n V_T} - 1\\right)', where: 'VT = kT/q ≈ 25.85 mV at 300 K, n between 1 and 2', tags: 'shockley thermal voltage' },
      { id: 'hwdc', name: 'Half wave rectifier output', tex: 'V_{dc} = \\dfrac{V_m}{\\pi},\\quad V_{rms} = \\dfrac{V_m}{2}', where: 'No filter capacitor, ideal diode', learn: '/analog/half-wave-rectifier/', tags: 'average dc rectifier' },
      { id: 'fwdc', name: 'Full wave rectifier output', tex: 'V_{dc} = \\dfrac{2V_m}{\\pi},\\quad V_{rms} = \\dfrac{V_m}{\\sqrt{2}}', where: 'No filter capacitor, ideal diodes', learn: '/analog/full-wave-rectifier/', tags: 'average dc rectifier bridge' },
      { id: 'ripple', name: 'Capacitor filter ripple', tex: 'V_{r(pp)} \\approx \\dfrac{I_L}{f_r C}', where: 'fr = f for half wave, 2f for full wave', learn: '/analog/smoothing-capacitor/', tags: 'ripple smoothing reservoir' },
      { id: 'rf', name: 'Ripple factor (no filter)', tex: '\\gamma_{HW} = 1.21,\\quad \\gamma_{FW} = 0.482', where: 'γ = Vac(rms) / Vdc', tags: 'ripple factor' },
      { id: 'piv', name: 'Peak inverse voltage', tex: 'PIV = V_m \\;\\text{(HW, bridge)},\\quad 2V_m \\;\\text{(CT)}', where: 'HW half wave, CT centre tap. Ideal diodes, no capacitor', learn: '/analog/bridge-rectifier/', tags: 'piv reverse voltage' },
      { id: 'zener', name: 'Zener series resistor', tex: 'R_S = \\dfrac{V_{in} - V_Z}{I_Z + I_L}', where: 'Size with the lowest Vin and highest IL', calc: 'electronics/zener-resistor/', learn: '/components/zener-diode/', tags: 'zener regulator shunt' },
      { id: 'led', name: 'LED series resistor', tex: 'R = \\dfrac{V_S - V_F}{I_F}', where: 'VF from the datasheet at the chosen IF', calc: 'electronics/led-resistor/', tags: 'led current limiting' },
    ],
  },
  {
    id: 'bjt', name: 'Transistors (BJT)', blurb: 'Current relations, load line, switching and small signal values.',
    formulas: [
      { id: 'ie', name: 'Terminal currents', tex: 'I_E = I_B + I_C,\\quad I_C = \\beta I_B', where: 'β is hFE in the datasheet', tags: 'beta hfe current gain' },
      { id: 'alpha', name: 'Alpha and beta', tex: '\\alpha = \\dfrac{\\beta}{\\beta + 1},\\quad \\beta = \\dfrac{\\alpha}{1 - \\alpha}', where: 'α = IC / IE', tags: 'alpha common base' },
      { id: 'vce', name: 'Collector voltage (load line)', tex: 'V_{CE} = V_{CC} - I_C R_C', where: 'Add − IE RE when there is an emitter resistor', tags: 'load line q point bias' },
      { id: 'rb', name: 'Base resistor for a switch', tex: 'R_B = \\dfrac{V_{in} - V_{BE}}{I_B},\\quad I_B = \\dfrac{k\\,I_C}{\\beta}', where: 'Overdrive factor k of 2 to 5 for hard saturation', calc: 'electronics/transistor-base-resistor/', tags: 'saturation switch' },
      { id: 'gm', name: 'Transconductance and re', tex: 'g_m = \\dfrac{I_C}{V_T},\\quad r_e = \\dfrac{V_T}{I_E}', where: 'VT ≈ 25.85 mV at 300 K', tags: 'small signal hybrid pi' },
      { id: 'av', name: 'Common emitter gain', tex: 'A_v \\approx -\\dfrac{R_C}{r_e}', where: 'With RE bypassed. Unbypassed it is about −RC / RE. A load across RC lowers the gain', tags: 'voltage gain amplifier' },
    ],
  },
  {
    id: 'opamp', name: 'Op amps', blurb: 'Ideal op amp gains, summing, difference, integrator and bandwidth.',
    formulas: [
      { id: 'inv', name: 'Inverting amplifier', tex: 'A_v = -\\dfrac{R_f}{R_{in}}', where: 'Input resistance equals Rin', calc: 'electronics/op-amp-gain/', tags: 'inverting gain' },
      { id: 'noninv', name: 'Non inverting amplifier', tex: 'A_v = 1 + \\dfrac{R_f}{R_g}', where: 'Rg from the inverting input to ground', calc: 'electronics/op-amp-gain/', tags: 'non inverting gain' },
      { id: 'follower', name: 'Voltage follower', tex: 'V_{out} = V_{in}', where: 'Gain 1, used as a buffer', tags: 'buffer unity gain' },
      { id: 'sum', name: 'Summing amplifier', tex: 'V_{out} = -R_f\\left(\\dfrac{V_1}{R_1} + \\dfrac{V_2}{R_2} + \\dots\\right)', where: 'Inverting adder', calc: 'electronics/summing-amplifier/', tags: 'adder mixer' },
      { id: 'diff', name: 'Difference amplifier', tex: 'V_{out} = \\dfrac{R_2}{R_1}\\left(V_2 - V_1\\right)', where: 'Matched ratios R2/R1 on both inputs', calc: 'electronics/differential-amplifier/', tags: 'differential subtractor' },
      { id: 'integ', name: 'Integrator and differentiator', tex: 'V_{out} = -\\dfrac{1}{RC}\\int V_{in}\\,dt,\\quad V_{out} = -RC\\,\\dfrac{dV_{in}}{dt}', where: 'Ideal op amp', calc: 'electronics/op-amp-integrator/', tags: 'integrator differentiator' },
      { id: 'gbw', name: 'Closed loop bandwidth', tex: 'f_{-3dB} \\approx \\dfrac{GBW}{1 + R_f/R_g}', where: 'Divide by the noise gain, for either configuration', tags: 'gain bandwidth product slew' },
    ],
  },
  {
    id: 'digital', name: 'Digital electronics', blurb: 'Boolean laws, De Morgan, number ranges, ADC steps and the 555 timer.',
    formulas: [
      { id: 'bool1', name: 'Identity, null and complement laws', tex: 'A + 0 = A,\\quad A \\cdot 1 = A,\\quad A + \\overline{A} = 1', where: 'Also A + 1 = 1, A · 0 = 0 and A · A̅ = 0', learn: '/digital/logic-gates/', tags: 'boolean algebra laws' },
      { id: 'bool2', name: 'Absorption and redundancy', tex: 'A + AB = A,\\quad A + \\overline{A}B = A + B', where: 'Common simplification steps', learn: '/tools/boolean-algebra-calculator/', tags: 'boolean simplify' },
      { id: 'dist', name: 'Distributive laws', tex: 'A + BC = (A + B)(A + C)', where: 'Also A(B + C) = AB + AC. The first form has no counterpart in ordinary algebra', tags: 'boolean distributive' },
      { id: 'dm', name: 'De Morgan’s theorems', tex: '\\overline{A + B} = \\overline{A} \\cdot \\overline{B},\\quad \\overline{AB} = \\overline{A} + \\overline{B}', where: 'Break the bar, change the sign', learn: '/digital/de-morgans-law/', tags: 'de morgan nand nor' },
      { id: 'xor', name: 'XOR and XNOR', tex: 'A \\oplus B = \\overline{A}B + A\\overline{B}', where: 'XNOR is the complement: AB + A̅ · B̅', learn: '/digital/xor-gate/', tags: 'exclusive or parity' },
      { id: 'nbits', name: 'Range of N bits', tex: '0 \\text{ to } 2^N - 1,\\quad -2^{N-1} \\text{ to } 2^{N-1} - 1', where: 'Unsigned, then two’s complement', tags: 'binary twos complement' },
      { id: 'adc', name: 'ADC step size', tex: '\\text{LSB} = \\dfrac{V_{ref}}{2^N}', where: 'N is the resolution in bits', calc: 'electronics/adc-resolution/', tags: 'adc resolution quantisation' },
      { id: 'ne555', name: '555 astable frequency', tex: 'f = \\dfrac{1.44}{(R_1 + 2R_2)\\,C},\\quad D = \\dfrac{R_1 + R_2}{R_1 + 2R_2}', where: 'D is the high time fraction', calc: 'electronics/555-timer/', tags: '555 timer oscillator' },
    ],
  },
  {
    id: 'power', name: 'Power electronics', blurb: 'Duty cycle, converter ratios, inductor ripple, efficiency and regulators.',
    formulas: [
      { id: 'duty', name: 'Duty cycle', tex: 'D = \\dfrac{t_{on}}{T} = t_{on}\\,f_s', where: 'fs is the switching frequency', calc: 'electronics/pwm-duty-cycle/', tags: 'pwm duty' },
      { id: 'buck', name: 'Buck converter (CCM)', tex: 'V_{out} = D\\,V_{in},\\quad D = \\dfrac{V_{out}}{V_{in}\\,\\eta}', where: 'Second form includes efficiency η', calc: 'electronics/buck-converter/', learn: '/power-electronics/buck-converter/', tags: 'step down buck' },
      { id: 'buckripple', name: 'Buck inductor ripple', tex: '\\Delta I_L = \\dfrac{(V_{in} - V_{out})\\,D}{f_s\\,L}', where: 'Peak to peak current', calc: 'electronics/buck-converter/', learn: '/power-electronics/buck-converter/', tags: 'inductor ripple' },
      { id: 'boost', name: 'Boost converter (CCM)', tex: 'V_{out} = \\dfrac{V_{in}}{1 - D},\\quad D = 1 - \\dfrac{V_{in}\\,\\eta}{V_{out}}', where: 'Second form includes efficiency η', calc: 'electronics/boost-converter/', learn: '/power-electronics/boost-converter/', tags: 'step up boost' },
      { id: 'boostripple', name: 'Boost inductor ripple', tex: '\\Delta I_L = \\dfrac{V_{in}\\,D}{f_s\\,L}', where: 'Peak to peak current', calc: 'electronics/boost-converter/', tags: 'inductor ripple' },
      { id: 'buckboost', name: 'Buck boost converter (CCM)', tex: 'V_{out} = -V_{in}\\,\\dfrac{D}{1 - D}', where: 'Inverting output', calc: 'electronics/buck-boost-converter/', tags: 'inverting buck boost' },
      { id: 'eff', name: 'Efficiency', tex: '\\eta = \\dfrac{P_{out}}{P_{in}} = \\dfrac{P_{out}}{P_{out} + P_{loss}}', where: 'Usually quoted in percent', learn: '/power-electronics/switched-mode-power-supply/', tags: 'efficiency loss' },
      { id: 'linreg', name: 'Linear regulator loss', tex: 'P_D = (V_{in} - V_{out})\\,I_L', where: 'Heat in the pass element', calc: 'electronics/heat-sink/', tags: 'ldo 7805 heat' },
      { id: 'lm317', name: 'LM317 output voltage', tex: 'V_{out} = 1.25\\left(1 + \\dfrac{R_2}{R_1}\\right) + I_{adj} R_2', where: 'Iadj is about 50 µA', calc: 'electronics/lm317/', tags: 'adjustable regulator' },
    ],
  },
];

export const calcUrl = (f) => (f.calc ? ZC + f.calc : '');
export const count = () => UNITS.reduce((a, u) => a + u.formulas.length, 0);

// Search: lower case words, every word must appear in the name, tags, where text or unit name.
const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[’'`]/g, '').replace(/[^a-z0-9µ]+/g, ' ').trim();
export function search(q = '', unit = 'all') {
  const words = norm(q).split(' ').filter(Boolean);
  const out = [];
  for (const u of UNITS) {
    if (unit !== 'all' && u.id !== unit) continue;
    for (const f of u.formulas) {
      const hay = ' ' + norm(`${f.name} ${f.tags || ''} ${f.where} ${u.name} ${f.id}`) + ' ';
      if (words.every((w) => hay.includes(w))) out.push({ unit: u.id, id: f.id });
    }
  }
  return out;
}

// Hash state: u=<unit>&q=<text>&f=<formula id>.
export function parseHash(h = '') {
  const p = new URLSearchParams(String(h).replace(/^#/, ''));
  const u = p.get('u') || 'all';
  return { unit: u === 'all' || UNITS.some((x) => x.id === u) ? u : 'all', q: (p.get('q') || '').slice(0, 60), f: p.get('f') || '' };
}
export function makeHash({ unit = 'all', q = '', f = '' } = {}) {
  const p = new URLSearchParams();
  if (unit !== 'all') p.set('u', unit);
  if (q) p.set('q', q);
  if (f) p.set('f', f);
  return p.toString();
}

// Compute functions. All take SI units and return SI units.
const pos = (...v) => v.every((x) => Number.isFinite(x) && x > 0);
export const ohmV = (I, R) => I * R;
export const ohmI = (V, R) => (R > 0 ? V / R : NaN);
export const powerVI = (V, I) => V * I;
export const series = (...r) => r.reduce((a, b) => a + b, 0);
export const parallel = (...r) => (pos(...r) ? 1 / r.reduce((a, b) => a + 1 / b, 0) : NaN);
export const divider = (Vin, R1, R2) => (R1 + R2 > 0 ? (Vin * R2) / (R1 + R2) : NaN);
// Inverse: R1 that gives Vout from Vin with a fixed R2.
export const dividerR1 = (Vin, Vout, R2) => (Vout > 0 && Vout < Vin ? (R2 * (Vin - Vout)) / Vout : NaN);
export const currentDivider = (It, R1, R2) => (R1 + R2 > 0 ? (It * R2) / (R1 + R2) : NaN);
export const xl = (f, L) => 2 * Math.PI * f * L;
export const xc = (f, C) => (pos(f, C) ? 1 / (2 * Math.PI * f * C) : Infinity);
export const zSeries = (R, XL, XC) => Math.hypot(R, XL - XC);
export const phase = (R, XL, XC) => Math.atan2(XL - XC, R);
export const f0 = (L, C) => (pos(L, C) ? 1 / (2 * Math.PI * Math.sqrt(L * C)) : NaN);
export const qSeries = (R, L, C) => (pos(R, L, C) ? Math.sqrt(L / C) / R : NaN);
export const tauRC = (R, C) => R * C;
export const tauRL = (L, R) => (R > 0 ? L / R : NaN);
export const rcCharge = (Vs, t, tau) => (tau > 0 ? Vs * (1 - Math.exp(-t / tau)) : Vs);
export const fc = (R, C) => (pos(R, C) ? 1 / (2 * Math.PI * R * C) : NaN);
export const db = (ratio) => (ratio > 0 ? 20 * Math.log10(ratio) : -Infinity);
export const rms = (Vp) => Vp / Math.SQRT2;
export const hwDC = (Vm) => Vm / Math.PI;
export const fwDC = (Vm) => (2 * Vm) / Math.PI;
export const ripplePP = (IL, f, C, full = true) => (pos(f, C) ? IL / ((full ? 2 : 1) * f * C) : NaN);
export const zenerRs = (Vin, Vz, Iz, IL) => (Iz + IL > 0 && Vin > Vz ? (Vin - Vz) / (Iz + IL) : NaN);
export const ledR = (Vs, Vf, If) => (If > 0 && Vs > Vf ? (Vs - Vf) / If : NaN);
export const alphaOf = (beta) => beta / (beta + 1);
export const betaOf = (alpha) => (alpha < 1 ? alpha / (1 - alpha) : Infinity);
export const VT300 = (1.380649e-23 * 300) / 1.602176634e-19; // 25.85 mV
export const invGain = (Rf, Rin) => -Rf / Rin;
export const nonInvGain = (Rf, Rg) => 1 + Rf / Rg;
export const summing = (Rf, pairs) => -Rf * pairs.reduce((a, [V, R]) => a + V / R, 0);
export const ne555 = (R1, R2, C) => ({ f: 1.44 / ((R1 + 2 * R2) * C), D: (R1 + R2) / (R1 + 2 * R2) });
export const adcLsb = (Vref, N) => Vref / 2 ** N;
export const buckD = (Vin, Vout, eta = 1) => (Vin > 0 && eta > 0 ? Vout / (Vin * eta) : NaN);
export const buckRipple = (Vin, Vout, D, fs, L) => (pos(fs, L) ? ((Vin - Vout) * D) / (fs * L) : NaN);
export const boostVout = (Vin, D) => (D < 1 ? Vin / (1 - D) : Infinity);
export const boostD = (Vin, Vout, eta = 1) => (Vout > 0 ? 1 - (Vin * eta) / Vout : NaN);
export const boostRipple = (Vin, D, fs, L) => (pos(fs, L) ? (Vin * D) / (fs * L) : NaN);
export const buckBoostVout = (Vin, D) => (D < 1 ? (-Vin * D) / (1 - D) : -Infinity);
export const lm317 = (R1, R2, Iadj = 50e-6) => 1.25 * (1 + R2 / R1) + Iadj * R2;

// RC charging curve for the sheet figure: n points over 0 to 5τ, as fractions of Vs.
export function chargeCurve(n = 101) {
  const pts = [];
  for (let i = 0; i < n; i++) { const t = (5 * i) / (n - 1); pts.push([t, 1 - Math.exp(-t)]); }
  return pts;
}

// Worked examples shown on the page (numbers reproduced by the tests).
export function examples() {
  const Vin = 12, R1 = 10e3, R2 = 4.7e3;
  const div = { Vout: divider(Vin, R1, R2), I: ohmI(Vin, series(R1, R2)) };
  div.P1 = div.I ** 2 * R1;
  const R = 10e3, C = 10e-9;
  const rc = { tau: tauRC(R, C), fc: fc(R, C), t5: 5 * tauRC(R, C), v1: rcCharge(5, tauRC(R, C), tauRC(R, C)) };
  const bk = { Dideal: buckD(12, 5), Deta: buckD(12, 5, 0.9) };
  bk.ripple = buckRipple(12, 5, bk.Dideal, 500e3, 10e-6);
  return { div, rc, bk };
}
