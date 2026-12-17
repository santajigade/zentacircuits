// Op amp cheat sheet: eleven configurations with their gain or cutoff formulas, a schematic for each (SVG string),
// and a calculator that shows the working, including the limits of a real part (finite open loop gain, gain
// bandwidth product, slew rate and input offset). Plain JS, no DOM, shared with scripts/test-sims.mjs.
import { fmtSI } from './format.js';
import { AMPS } from './opamp.js';

const TWO_PI = 2 * Math.PI;
const par = (a, b) => (a * b) / (a + b);

// ---------- SI input parsing: 10k, 4.7k, 2k2, 100n, 1M, 2.2u, 2.2µ, 1e3 ----------
const MUL = { p: 1e-12, n: 1e-9, u: 1e-6, µ: 1e-6, μ: 1e-6, m: 1e-3, k: 1e3, K: 1e3, M: 1e6, G: 1e9 };
export function parseSI(s) {
  const t = String(s ?? '').trim().replace(/\s+/g, '').replace(/(Ω|ohms?|ohm|F|Hz|V\/µs|V\/us|V)$/i, '');
  if (!t) return NaN;
  let m = t.match(/^([+-]?\d+)([pnuµμmkKMG])(\d+)$/); // 2k2, 4n7 style
  if (m) return Number(`${m[1]}.${m[3]}`) * MUL[m[2]];
  m = t.match(/^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)([pnuµμmkKMG]?)$/i);
  if (!m) return NaN;
  const suf = m[2] === 'K' ? 'k' : m[2];
  return Number(m[1]) * (suf ? MUL[suf] : 1);
}
export const fmt = (v, u = '') => fmtSI(v, u, 1e-15).replace(/^-/, '−');
/** Short value for formulas: 3 significant digits, prefix, no trailing zeros. */
export function short(v, u = '') {
  const s = fmtSI(v, u, 1e-15).replace(/^-/, '−');
  return s.replace(/(\.\d*?)0+(\s|$)/, '$1$2').replace(/\.(\s|$)/, '$1');
}
/** A value for KaTeX: the number upright as maths, the prefix and unit as upright text (µ as \\mu). */
export function texNum(v, u = '') {
  const t = short(v, u).replace(/−/g, '-'), i = t.indexOf(' ');
  if (i < 0) return t;
  const num = t.slice(0, i), unit = t.slice(i + 1).replace(/Ω/g, '');
  if (!unit) return num;
  return `${num}\\,${unit.split('µ').map((x) => (x ? `\\text{${x}}` : '')).join('\\mu')}`;
}
const texSR = (sr) => `${+(sr / 1e6).toPrecision(4)}\\,\\text{V/}\\mu\\text{s}`;

// Real part defaults from the transistor-free op amp lab presets (TI LM741 and TL071 datasheets).
export const PARTS = {
  '741': { name: 'LM741', gbw: AMPS['741'].gbw, A0: AMPS['741'].A0, sr: AMPS['741'].sr, note: AMPS['741'].note },
  tl071: { name: 'TL071', gbw: AMPS.tl071.gbw, A0: AMPS.tl071.A0, sr: AMPS.tl071.sr, note: AMPS.tl071.note },
};

// Every configuration: id, name, short, kind ('amp' has a resistive noise gain, 'filter', 'integ', 'diff', 'schmitt'),
// tex (main formula), note, params [{k, label, unit, def}].
export const CONFIGS = [
  { id: 'inverting', name: 'Inverting amplifier', kind: 'amp', tex: 'V_{out} = -\\dfrac{R_f}{R_{in}}\\,V_{in}', note: 'Input resistance is Rin. Output is upside down.', learn: '/analog/inverting-amplifier/',
    params: [{ k: 'Rin', label: 'Rin', unit: 'Ω', def: 10e3 }, { k: 'Rf', label: 'Rf', unit: 'Ω', def: 100e3 }, { k: 'vin', label: 'Vin (peak)', unit: 'V', def: 0.1 }] },
  { id: 'noninv', name: 'Non inverting amplifier', kind: 'amp', tex: 'V_{out} = \\left(1 + \\dfrac{R_f}{R_g}\\right) V_{in}', note: 'Gain is never below 1. Input draws almost no current.', learn: '/analog/non-inverting-amplifier/',
    params: [{ k: 'Rg', label: 'Rg', unit: 'Ω', def: 10e3 }, { k: 'Rf', label: 'Rf', unit: 'Ω', def: 90e3 }, { k: 'vin', label: 'Vin (peak)', unit: 'V', def: 0.1 }] },
  { id: 'buffer', name: 'Voltage follower', kind: 'amp', tex: 'V_{out} = V_{in}', note: 'Gain 1 with a very high input and a very low output resistance.', learn: '/analog/voltage-follower/',
    params: [{ k: 'vin', label: 'Vin (peak)', unit: 'V', def: 1 }] },
  { id: 'summing', name: 'Summing amplifier', kind: 'amp', tex: 'V_{out} = -R_f\\left(\\dfrac{V_1}{R_1} + \\dfrac{V_2}{R_2}\\right)', note: 'Noise gain is 1 + Rf / (R1 ∥ R2), so bandwidth drops as inputs are added.', learn: '/analog/summing-amplifier/',
    params: [{ k: 'R1', label: 'R1', unit: 'Ω', def: 10e3 }, { k: 'R2', label: 'R2', unit: 'Ω', def: 10e3 }, { k: 'Rf', label: 'Rf', unit: 'Ω', def: 10e3 }, { k: 'v1', label: 'V1', unit: 'V', def: 1 }, { k: 'v2', label: 'V2', unit: 'V', def: 0.5 }] },
  { id: 'difference', name: 'Difference amplifier', kind: 'amp', tex: 'V_{out} = \\dfrac{R_2}{R_1}\\,(V_2 - V_1)', note: 'Needs two matched pairs: R1 and R1, R2 and R2.', learn: '/analog/differential-amplifier/',
    params: [{ k: 'R1', label: 'R1', unit: 'Ω', def: 10e3 }, { k: 'R2', label: 'R2', unit: 'Ω', def: 47e3 }, { k: 'v1', label: 'V1', unit: 'V', def: 1.0 }, { k: 'v2', label: 'V2', unit: 'V', def: 1.1 }] },
  { id: 'inamp', name: 'Instrumentation amplifier (3 op amp)', kind: 'amp', tex: 'G = \\left(1 + \\dfrac{2R_1}{R_g}\\right)\\dfrac{R_3}{R_2}', note: 'One resistor Rg sets the gain. Both inputs are high impedance.',
    params: [{ k: 'R1', label: 'R1', unit: 'Ω', def: 25e3 }, { k: 'Rg', label: 'Rg', unit: 'Ω', def: 1e3 }, { k: 'R2', label: 'R2', unit: 'Ω', def: 10e3 }, { k: 'R3', label: 'R3', unit: 'Ω', def: 10e3 }, { k: 'vd', label: 'V2 − V1', unit: 'V', def: 0.01 }] },
  { id: 'integrator', name: 'Integrator', kind: 'integ', tex: 'V_{out} = -\\dfrac{1}{RC}\\int V_{in}\\,dt', note: 'Add Rf across C so DC gain stops at −Rf / R and the output does not drift.', learn: '/analog/op-amp-integrator/', calc: 'electronics/op-amp-integrator/',
    params: [{ k: 'R', label: 'R', unit: 'Ω', def: 10e3 }, { k: 'C', label: 'C', unit: 'F', def: 10e-9 }, { k: 'Rf', label: 'Rf (across C)', unit: 'Ω', def: 1e6 }, { k: 'f', label: 'Signal f', unit: 'Hz', def: 1e3 }] },
  { id: 'differentiator', name: 'Differentiator', kind: 'diff', tex: 'V_{out} = -RC\\,\\dfrac{dV_{in}}{dt}', note: 'Gain rises with frequency, so real builds add a small resistor in series with C.',
    params: [{ k: 'R', label: 'R', unit: 'Ω', def: 10e3 }, { k: 'C', label: 'C', unit: 'F', def: 10e-9 }, { k: 'f', label: 'Signal f', unit: 'Hz', def: 1e3 }] },
  { id: 'schmitt', name: 'Schmitt trigger (inverting)', kind: 'schmitt', tex: 'V_{T\\pm} = \\pm V_{sat}\\,\\dfrac{R_2}{R_1 + R_2}', note: 'Positive feedback through R1 gives two thresholds, so noise cannot make the output chatter.', learn: '/analog/schmitt-trigger/',
    params: [{ k: 'R1', label: 'R1 (output to +)', unit: 'Ω', def: 100e3 }, { k: 'R2', label: 'R2 (+ to ground)', unit: 'Ω', def: 10e3 }, { k: 'vsat', label: '±Vsat', unit: 'V', def: 13 }] },
  { id: 'lpf', name: 'Active low pass, first order', kind: 'filter', tex: 'f_c = \\dfrac{1}{2\\pi R C},\\quad A_0 = 1 + \\dfrac{R_f}{R_g}', note: 'RC in front of a non inverting stage. Rolls off at 20 dB per decade.', learn: '/analog/low-pass-filter/',
    params: [{ k: 'R', label: 'R', unit: 'Ω', def: 10e3 }, { k: 'C', label: 'C', unit: 'F', def: 10e-9 }, { k: 'Rg', label: 'Rg', unit: 'Ω', def: 10e3 }, { k: 'Rf', label: 'Rf', unit: 'Ω', def: 10e3 }, { k: 'f', label: 'Signal f', unit: 'Hz', def: 1e3 }] },
  { id: 'sallenkey', name: 'Sallen Key low pass, unity gain', kind: 'filter', tex: '\\begin{aligned} f_0 &= \\dfrac{1}{2\\pi\\sqrt{R_1 R_2 C_1 C_2}} \\\\ Q &= \\dfrac{\\sqrt{R_1 R_2 C_1 C_2}}{C_2 (R_1 + R_2)} \\end{aligned}', note: 'Second order, 40 dB per decade. C1 goes to the output, C2 to ground. Equal R and C1 = 2 C2 gives Q = 0.707.',
    params: [{ k: 'R1', label: 'R1', unit: 'Ω', def: 10e3 }, { k: 'R2', label: 'R2', unit: 'Ω', def: 10e3 }, { k: 'C1', label: 'C1 (to output)', unit: 'F', def: 20e-9 }, { k: 'C2', label: 'C2 (to ground)', unit: 'F', def: 10e-9 }, { k: 'f', label: 'Signal f', unit: 'Hz', def: 1e3 }] },
];
export const configById = (id) => CONFIGS.find((c) => c.id === id) || null;
export const LIMITS = [
  { id: 'gbw', name: 'Closed loop bandwidth', tex: 'f_{CL} \\approx \\dfrac{GBW}{NG}', note: 'NG is the noise gain 1 + Rf / Rg, the same for the inverting and non inverting builds.' },
  { id: 'aol', name: 'Gain with a finite open loop gain', tex: 'G = \\dfrac{G_{ideal}}{1 + NG / A_{OL}}', note: 'The error is about NG / AOL. Matters at high gain or high frequency.' },
  { id: 'fpbw', name: 'Full power bandwidth', tex: 'f_{max} = \\dfrac{SR}{2\\pi V_p}', note: 'Above this a sine of peak Vp turns into a triangle.' },
  { id: 'vos', name: 'Output offset from Vos', tex: 'V_{out,os} = V_{os} \\cdot NG', note: 'Use the DC noise gain. An integrator without Rf has no limit.' },
];

/** Noise gain (1 / β) of the resistive configurations, at DC for the others. */
export function noiseGain(id, p) {
  switch (id) {
    case 'inverting': return 1 + p.Rf / p.Rin;
    case 'noninv': return 1 + p.Rf / p.Rg;
    case 'buffer': return 1;
    case 'summing': return 1 + p.Rf / par(p.R1, p.R2);
    case 'difference': return 1 + p.R2 / p.R1;
    case 'inamp': return 1 + (2 * p.R1) / p.Rg; // first stage, which sets the bandwidth in practice
    case 'integrator': return 1 + p.Rf / p.R; // at DC
    case 'differentiator': return 1; // at DC: C blocks, so the stage is a follower for the offset
    case 'schmitt': return 1;
    case 'lpf': return 1 + p.Rf / p.Rg;
    case 'sallenkey': return 1;
  }
  return 1;
}

/** Ideal signal gain (signed, at the chosen frequency for the reactive ones, as magnitude and phase). */
export function idealGain(id, p) {
  switch (id) {
    case 'inverting': return -p.Rf / p.Rin;
    case 'noninv': return 1 + p.Rf / p.Rg;
    case 'buffer': return 1;
    case 'summing': return -p.Rf / p.R1; // gain from V1
    case 'difference': return p.R2 / p.R1;
    case 'inamp': return (1 + (2 * p.R1) / p.Rg) * (p.R3 / p.R2);
  }
  return NaN;
}

/** Complex transfer function H(j2πf) of the reactive configurations: [re, im]. */
export function H(id, p, f) {
  const w = TWO_PI * f;
  const div = ([a, b], [c, d]) => { const m = c * c + d * d; return [(a * c + b * d) / m, (b * c - a * d) / m]; };
  switch (id) {
    case 'integrator': { // −(Rf ∥ 1/jwC) / R
      const zf = div([p.Rf, 0], [1, w * p.Rf * p.C]);
      return [-zf[0] / p.R, -zf[1] / p.R];
    }
    case 'differentiator': return [0, -w * p.R * p.C];
    case 'lpf': { const a = 1 + p.Rf / p.Rg; return div([a, 0], [1, w * p.R * p.C]); }
    case 'sallenkey': return div([1, 0], [1 - w * w * p.R1 * p.R2 * p.C1 * p.C2, w * p.C2 * (p.R1 + p.R2)]);
  }
  return [NaN, NaN];
}
const mag = ([a, b]) => Math.hypot(a, b);
const phase = ([a, b]) => (Math.atan2(b, a) * 180) / Math.PI;

/** −3 dB frequency of two cascaded single poles f1 and f2 (both stages of the in-amp). */
export function cascadeF3(f1, f2) {
  const a = f1 * f1, b = f2 * f2, A = 1 / (a * b), B = 1 / a + 1 / b; // A x² + B x − 1 = 0
  return Math.sqrt(2 / (B + Math.sqrt(B * B + 4 * A))); // the stable form of (−B + √(B² + 4A)) / 2A
}

/**
 * Full analysis with working. part: { gbw, A0, sr, vos }. Returns { cfg, ng, rows:[[label, text]], steps:[{t, tex}], warn:[] }.
 */
export const VOS_DEFAULT = 1e-3; // an example input offset; type the one from your datasheet
export function analyse(id, p, part = { ...PARTS['741'], vos: VOS_DEFAULT }) {
  const cfg = configById(id);
  if (!cfg) throw new Error('Unknown configuration');
  for (const q of cfg.params) if (!Number.isFinite(p[q.k])) throw new Error(`Enter a value for ${q.label}`);
  for (const q of cfg.params) if (q.unit !== 'V' && q.unit !== 'Hz' && !(p[q.k] > 0)) throw new Error(`${q.label} must be above zero`);
  if (cfg.params.some((q) => q.unit === 'Hz') && !(p.f > 0)) throw new Error('Signal f must be above zero');
  const ng = noiseGain(id, p), rows = [], steps = [], warn = [];
  const fcl = part.gbw / part.A0 + part.gbw / ng; // exact for a single pole op amp
  let vout = NaN, peakOut = NaN;
  if (cfg.kind === 'amp') {
    const g = idealGain(id, p), gr = g / (1 + ng / part.A0);
    if (id === 'inverting') steps.push({ t: 'Ideal gain', tex: `G = -\\dfrac{${texNum(p.Rf)}}{${texNum(p.Rin)}} = ${texNum(g)}` });
    if (id === 'noninv') steps.push({ t: 'Ideal gain', tex: `G = 1 + \\dfrac{${texNum(p.Rf)}}{${texNum(p.Rg)}} = ${texNum(g)}` });
    if (id === 'buffer') steps.push({ t: 'Ideal gain', tex: 'G = 1' });
    if (id === 'summing') {
      vout = -p.Rf * (p.v1 / p.R1 + p.v2 / p.R2);
      steps.push({ t: 'Each input alone', tex: `-\\dfrac{R_f}{R_1} = ${texNum(-p.Rf / p.R1)},\\; -\\dfrac{R_f}{R_2} = ${texNum(-p.Rf / p.R2)}` });
      steps.push({ t: 'Output', tex: `V_{out} = ${texNum(-p.Rf / p.R1)} \\times ${texNum(p.v1, 'V')} + (${texNum(-p.Rf / p.R2)}) \\times ${texNum(p.v2, 'V')} = ${texNum(vout, 'V')}` });
    }
    if (id === 'difference') {
      vout = (p.R2 / p.R1) * (p.v2 - p.v1);
      steps.push({ t: 'Differential gain', tex: `\\dfrac{R_2}{R_1} = \\dfrac{${texNum(p.R2)}}{${texNum(p.R1)}} = ${texNum(g)}` });
      steps.push({ t: 'Output', tex: `V_{out} = ${texNum(g)} \\times (${texNum(p.v2, 'V')} - ${texNum(p.v1, 'V')}) = ${texNum(vout, 'V')}` });
    }
    if (id === 'inamp') {
      const g1 = 1 + (2 * p.R1) / p.Rg;
      steps.push({ t: 'First stage gain', tex: `1 + \\dfrac{2 \\times ${texNum(p.R1)}}{${texNum(p.Rg)}} = ${texNum(g1)}` });
      steps.push({ t: 'Total gain', tex: `G = ${texNum(g1)} \\times \\dfrac{${texNum(p.R3)}}{${texNum(p.R2)}} = ${texNum(g)}` });
      vout = g * p.vd;
    }
    if (['inverting', 'noninv', 'buffer'].includes(id)) vout = g * p.vin;
    peakOut = Math.abs(vout);
    if (id !== 'summing' && id !== 'difference' && id !== 'inamp') steps.push({ t: 'Output peak', tex: `V_{out} = ${texNum(g)} \\times ${texNum(p.vin, 'V')} = ${texNum(vout, 'V')}` });
    if (id === 'inamp') steps.push({ t: 'Output', tex: `V_{out} = ${texNum(g)} \\times ${texNum(p.vd, 'V')} = ${texNum(vout, 'V')}` });
    steps.push({ t: 'Noise gain', tex: `NG = ${texNum(ng)}` });
    steps.push({ t: 'Closed loop bandwidth', tex: `f_{CL} \\approx \\dfrac{${texNum(part.gbw, 'Hz')}}{${texNum(ng)}} = ${texNum(part.gbw / ng, 'Hz')}` });
    steps.push({ t: 'Gain with real AOL', tex: `G = \\dfrac{${texNum(g)}}{1 + ${texNum(ng)} / ${texNum(part.A0)}} = ${texNum(gr)}` });
    rows.push(['Ideal gain', short(g)], ['Gain with AOL', short(gr)], ['Gain error', `${(((g - gr) / g) * 100).toPrecision(3)} %`], ['Output', fmt(vout, 'V')], ['Noise gain', short(ng)]);
    let bw = fcl;
    if (id === 'inamp') { const f2 = part.gbw / (1 + p.R3 / p.R2); bw = cascadeF3(part.gbw / ng, f2); rows.push(['Bandwidth (both stages)', fmt(bw, 'Hz')]); }
    else rows.push(['Closed loop bandwidth', fmt(bw, 'Hz')]);
    if (Math.abs(g) > 1000) warn.push('Gains above about 1000 in one stage leave very little bandwidth and loop gain. Split it over two stages.');
  } else if (cfg.kind === 'schmitt') {
    const b = p.R2 / (p.R1 + p.R2), vt = p.vsat * b;
    steps.push({ t: 'Feedback fraction', tex: `\\beta = \\dfrac{${texNum(p.R2)}}{${texNum(p.R1)} + ${texNum(p.R2)}} = ${b.toPrecision(4)}` });
    steps.push({ t: 'Thresholds', tex: `V_{T\\pm} = \\pm ${texNum(p.vsat, 'V')} \\times ${b.toPrecision(4)} = \\pm ${texNum(vt, 'V')}` });
    steps.push({ t: 'Hysteresis', tex: `V_H = 2 \\times ${texNum(vt, 'V')} = ${texNum(2 * vt, 'V')}` });
    rows.push(['Upper threshold', fmt(vt, 'V')], ['Lower threshold', fmt(-vt, 'V')], ['Hysteresis', fmt(2 * vt, 'V')]);
    peakOut = p.vsat;
  } else {
    const h = H(id, p, p.f), m = mag(h);
    if (id === 'integrator') {
      const fu = 1 / (TWO_PI * p.R * p.C), fc = 1 / (TWO_PI * p.Rf * p.C);
      steps.push({ t: 'Unity gain frequency', tex: `f_u = \\dfrac{1}{2\\pi R C} = ${texNum(fu, 'Hz')}` });
      steps.push({ t: 'Ideal gain at f', tex: `|G| = \\dfrac{f_u}{f} = ${texNum(fu / p.f)}` });
      steps.push({ t: 'Rf limits DC gain', tex: `-\\dfrac{R_f}{R} = ${texNum(-p.Rf / p.R)},\\; f_c = ${texNum(fc, 'Hz')}` });
      rows.push(['Unity gain frequency', fmt(fu, 'Hz')], ['DC gain limit', short(-p.Rf / p.R)], ['Integrates above', fmt(fc, 'Hz')]);
      if (p.f < 10 * fc) warn.push('The signal is less than ten times above the Rf corner, so the output is only partly integrated.');
    }
    if (id === 'differentiator') {
      const fu = 1 / (TWO_PI * p.R * p.C);
      steps.push({ t: 'Gain at f', tex: `|G| = 2\\pi f R C = ${texNum(m)}` });
      steps.push({ t: 'Unity gain frequency', tex: `f_u = \\dfrac{1}{2\\pi R C} = ${texNum(fu, 'Hz')}` });
      rows.push(['Unity gain frequency', fmt(fu, 'Hz')]);
      warn.push('Noise gain rises with frequency until it meets the op amp gain at about √(fu × GBW). Add a series resistor with C to stop ringing.');
      rows.push(['Ringing point √(fu·GBW)', fmt(Math.sqrt(fu * part.gbw), 'Hz')]);
    }
    if (id === 'lpf') {
      const fc = 1 / (TWO_PI * p.R * p.C), a0 = 1 + p.Rf / p.Rg;
      steps.push({ t: 'Cutoff', tex: `f_c = \\dfrac{1}{2\\pi \\times ${texNum(p.R)} \\times ${texNum(p.C, 'F')}} = ${texNum(fc, 'Hz')}` });
      steps.push({ t: 'Passband gain', tex: `A_0 = 1 + \\dfrac{${texNum(p.Rf)}}{${texNum(p.Rg)}} = ${texNum(a0)}` });
      steps.push({ t: 'Gain at f', tex: `|G| = \\dfrac{A_0}{\\sqrt{1 + (f/f_c)^2}} = ${texNum(m)}` });
      rows.push(['Cutoff fc', fmt(fc, 'Hz')], ['Passband gain', short(a0)]);
    }
    if (id === 'sallenkey') {
      const f0 = 1 / (TWO_PI * Math.sqrt(p.R1 * p.R2 * p.C1 * p.C2)), Q = Math.sqrt(p.R1 * p.R2 * p.C1 * p.C2) / (p.C2 * (p.R1 + p.R2));
      steps.push({ t: 'Natural frequency', tex: `f_0 = \\dfrac{1}{2\\pi\\sqrt{R_1 R_2 C_1 C_2}} = ${texNum(f0, 'Hz')}` });
      steps.push({ t: 'Quality factor', tex: `Q = ${Q.toPrecision(4)}` });
      steps.push({ t: 'Gain at f', tex: `|G| = ${texNum(m)}` });
      rows.push(['f0', fmt(f0, 'Hz')], ['Q', Q.toPrecision(4)]);
      if (Q > 0.75) warn.push('Q above 0.707 gives a peak near f0 (gain of about Q at f0).');
    }
    rows.push(['Gain at signal f', `${short(m)} (${(20 * Math.log10(m)).toFixed(2).replace('-', '−')} dB)`], ['Phase at signal f', `${phase(h).toFixed(1).replace('-', '−')}°`]);
    peakOut = NaN;
  }
  // Real part limits that apply to every configuration.
  if (cfg.kind === 'schmitt') {
    const ts = (2 * p.vsat) / part.sr;
    steps.push({ t: 'Switching time', tex: `t = \\dfrac{2 \\times ${texNum(p.vsat, 'V')}}{${texSR(part.sr)}} = ${texNum(ts, 's')}` });
    rows.push(['Output switching time', fmt(ts, 's')]);
    return { cfg, ng, rows, steps, warn, fcl, fp: NaN, osNg: 1, ts };
  }
  const vp = Number.isFinite(peakOut) && peakOut > 0 ? peakOut : 10;
  const fp = part.sr / (TWO_PI * vp);
  steps.push({ t: 'Full power bandwidth', tex: `f_{max} = \\dfrac{${texSR(part.sr)}}{2\\pi \\times ${texNum(vp, 'V')}} = ${texNum(fp, 'Hz')}` });
  const osNg = id === 'integrator' ? 1 + p.Rf / p.R : ng;
  steps.push({ t: 'Output offset', tex: `${texNum(part.vos, 'V')} \\times ${texNum(osNg)} = ${texNum(part.vos * osNg, 'V')}` });
  rows.push([`Full power BW at ${short(vp, 'V')} peak`, fmt(fp, 'Hz')], ['Output offset from Vos', fmt(part.vos * osNg, 'V')]);
  return { cfg, ng, rows, steps, warn, fcl, fp, osNg };
}

export function defaults(id) { const c = configById(id); return Object.fromEntries(c.params.map((q) => [q.k, q.def])); }

// Hash: c (config), one key per param, part (741 or tl071).
export function parseHash(h) {
  const q = new URLSearchParams(String(h || '').replace(/^#/, ''));
  const c = configById(q.get('c') || '') ? q.get('c') : 'inverting';
  const vals = {};
  for (const prm of configById(c).params) { const v = q.get(prm.k); vals[prm.k] = v != null ? v.slice(0, 20) : inputText(prm.def, prm.unit); }
  const part = PARTS[q.get('part')] ? q.get('part') : '741';
  return { c, vals, part };
}
export function makeHash(s) {
  const q = new URLSearchParams({ c: s.c });
  for (const [k, v] of Object.entries(s.vals || {})) q.set(k, v);
  if (s.part && s.part !== '741') q.set('part', s.part);
  return q.toString();
}
/** Value strings that the input boxes show for the defaults (10k, 100n, 0.1). */
export const inputText = (v, unit = '') => (unit === 'V' ? String(v) : short(v).replace(/ /g, ''));

// ---------- Schematics: SVG strings on a 240 × 132 grid, dark strokes on light ----------
const zig = (x1, y, x2) => { const m = (x1 + x2) / 2; return `M${x1} ${y}H${m - 12}l2 -5l4 10l4 -10l4 10l4 -10l4 10l2 -5H${x2}`; };
const zigV = (x, y1, y2) => { const m = (y1 + y2) / 2; return `M${x} ${y1}V${m - 12}l5 2l-10 4l10 4l-10 4l10 4l-10 4l5 2V${y2}`; };
const cap = (x1, y, x2) => { const m = (x1 + x2) / 2; return `M${x1} ${y}H${m - 3}M${m - 3} ${y - 8}V${y + 8}M${m + 3} ${y - 8}V${y + 8}M${m + 3} ${y}H${x2}`; };
const capV = (x, y1, y2) => { const m = (y1 + y2) / 2; return `M${x} ${y1}V${m - 3}M${x - 8} ${m - 3}H${x + 8}M${x - 8} ${m + 3}H${x + 8}M${x} ${m + 3}V${y2}`; };
const gnd = (x, y) => `M${x} ${y}V${y + 6}M${x - 8} ${y + 6}H${x + 8}M${x - 5} ${y + 9}H${x + 5}M${x - 2} ${y + 12}H${x + 2}`;
const AMP = 'M110 30V100L170 65Z';
const OUT = 'M170 65H222';
const T = (x, y, s, a = 'middle', c = '#BE123C') => `<text x="${x}" y="${y}" text-anchor="${a}" fill="${c}">${s}</text>`;
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#0F172A"/>`;
const pins = `${T(116, 49, '−', 'start', '#0F172A')}${T(116, 89, '+', 'start', '#0F172A')}`;
const term = (x, y) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff" stroke="#0F172A" stroke-width="1.5"/>`;

const SCH = {
  inverting: () => [[zig(12, 45, 80), 'M80 45H110', 'M95 45V15', zig(95, 15, 196), 'M196 15V65', 'M110 85H95', gnd(95, 85)], `${T(46, 34, 'Rin')}${T(146, 9, 'Rf')}${T(12, 62, 'Vin', 'start', '#0F172A')}${term(12, 45)}${dot(95, 45)}${dot(196, 65)}`],
  noninv: () => [['M30 85H110', 'M110 45H95', 'M95 45V15', zig(95, 15, 196), 'M196 15V65', zig(40, 45, 95), 'M40 45H30', gnd(30, 45)], `${T(68, 34, 'Rg')}${T(146, 9, 'Rf')}${T(30, 102, 'Vin', 'start', '#0F172A')}${term(30, 85)}${dot(95, 45)}${dot(196, 65)}`],
  buffer: () => [['M30 85H110', 'M110 45H95', 'M95 45V15H196V65'], `${T(30, 102, 'Vin', 'start', '#0F172A')}${term(30, 85)}${dot(196, 65)}`],
  summing: () => [[zig(22, 45, 80), 'M80 45H110', zig(22, 25, 80), 'M80 25H95V45', 'M95 25V8', zig(95, 8, 196), 'M196 8V65', 'M110 85H95', gnd(95, 85)], `${T(51, 58, 'R1')}${T(51, 16, 'R2')}${T(146, 0, 'Rf')}${T(2, 49, 'V1', 'start', '#0F172A')}${T(2, 29, 'V2', 'start', '#0F172A')}${dot(95, 45)}${dot(95, 25)}${dot(196, 65)}`],
  difference: () => [[zig(22, 45, 80), 'M80 45H110', 'M95 45V15', zig(95, 15, 196), 'M196 15V65', zig(22, 85, 80), 'M80 85H110', zigV(95, 85, 116), gnd(95, 116)], `${T(51, 34, 'R1')}${T(51, 101, 'R1')}${T(146, 9, 'R2')}${T(108, 107, 'R2', 'start')}${T(2, 49, 'V1', 'start', '#0F172A')}${T(2, 89, 'V2', 'start', '#0F172A')}${dot(95, 45)}${dot(95, 85)}${dot(196, 65)}`],
  inamp: () => [['M22 45H110', 'M22 85H110', 'M100 45V53', zigV(100, 53, 77), 'M100 77V85'], `${T(86, 69, 'Rg', 'end')}${T(140, 70, 'INA', 'middle', '#0F172A')}${T(2, 49, 'V1', 'start', '#0F172A')}${T(2, 89, 'V2', 'start', '#0F172A')}${T(140, 124, 'R1, R2 and R3 sit inside the chip', 'middle', '#475569')}${dot(100, 45)}${dot(100, 85)}`],
  integrator: () => [[zig(12, 45, 80), 'M80 45H110', 'M95 45V30', cap(95, 30, 196), 'M196 30V65', 'M95 30V8', zig(95, 8, 196), 'M196 8V30', 'M110 85H95', gnd(95, 85)], `${T(46, 34, 'R')}${T(156, 26, 'C', 'start')}${T(146, 0, 'Rf')}${T(12, 62, 'Vin', 'start', '#0F172A')}${term(12, 45)}${dot(95, 45)}${dot(95, 30)}${dot(196, 30)}${dot(196, 65)}`],
  differentiator: () => [[cap(12, 45, 80), 'M80 45H110', 'M95 45V15', zig(95, 15, 196), 'M196 15V65', 'M110 85H95', gnd(95, 85)], `${T(46, 31, 'C')}${T(146, 9, 'R')}${T(12, 62, 'Vin', 'start', '#0F172A')}${term(12, 45)}${dot(95, 45)}${dot(196, 65)}`],
  schmitt: () => [['M12 45H110', 'M110 85H95V104', zig(95, 104, 196), 'M196 104V65', 'M95 104H72', zig(30, 104, 72), gnd(30, 104)], `${T(146, 122, 'R1')}${T(51, 122, 'R2')}${T(12, 62, 'Vin', 'start', '#0F172A')}${term(12, 45)}${dot(95, 104)}${dot(196, 65)}`],
  lpf: () => [[zig(12, 85, 70), 'M70 85H110', capV(80, 85, 112), gnd(80, 112), 'M110 45H95', 'M95 45V15', zig(95, 15, 196), 'M196 15V65', zig(40, 45, 95), 'M40 45H30', gnd(30, 45)], `${T(41, 76, 'R')}${T(90, 103, 'C', 'start')}${T(68, 34, 'Rg')}${T(146, 9, 'Rf')}${T(4, 102, 'Vin', 'start', '#0F172A')}${dot(80, 85)}${dot(95, 45)}${dot(196, 65)}`],
  sallenkey: () => [[zig(6, 85, 52), zig(52, 85, 98), 'M98 85H110', capV(98, 85, 112), gnd(98, 112), 'M52 85V10', cap(52, 10, 208), 'M208 10V65', 'M110 45H102V26H196V65'], `${T(6, 102, 'Vin', 'start', '#0F172A')}${T(29, 76, 'R1')}${T(75, 76, 'R2')}${T(140, -1, 'C1', 'end')}${T(84, 104, 'C2', 'end')}${dot(52, 85)}${dot(98, 85)}${dot(196, 65)}${dot(208, 65)}`],
};
/** Schematic of a configuration as a standalone SVG string. */
export function schematic(id) {
  const [paths, extra] = SCH[id]();
  return `<svg viewBox="0 -10 240 142" role="img" aria-label="Schematic of the ${configById(id).name.toLowerCase()}" xmlns="http://www.w3.org/2000/svg">`
    + `<g fill="none" stroke="#0F172A" stroke-width="1.6" stroke-linejoin="round">${paths.map((d) => `<path d="${d}"/>`).join('')}<path d="${AMP}" fill="#fff"/><path d="${OUT}"/></g>`
    + `<g font-family="Open Sans, Arial, sans-serif" font-size="11" font-weight="600">${pins}${extra}${T(238, 55, 'Vout', 'end', '#0F172A')}</g>`
    + `${term(222, 65)}</svg>`;
}
