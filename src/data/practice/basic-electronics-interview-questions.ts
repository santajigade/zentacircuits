// Basic electronics interview questions: model answers grouped by unit, shown by src/components/tools/QAList.astro.
// Every number in an answer is computed below with src/sim/basic-electronics-interview-questions.js, and
// scripts/test-sims.mjs recomputes the same values independently, so a wrong figure fails the build.
// a = answer blocks: a string is a paragraph, { m } is a formula line. fig = a circuit sketch key from FIGS.
import * as E from '../../sim/basic-electronics-interview-questions.js';
const n = E.num;

export type Block = string | { m: string };
export type QA = { id: string; u: string; q: string; a: Block[]; fig?: string; tags?: string[] };

export const UNITS: { id: string; name: string }[] = [
  { id: 'basics', name: 'Basics and passives' },
  { id: 'diodes', name: 'Diodes and power supplies' },
  { id: 'transistors', name: 'Transistors' },
  { id: 'opamps', name: 'Op amps' },
  { id: 'digital', name: 'Digital basics' },
  { id: 'bench', name: 'Measurement and bench' },
];

// Worked values used in the answers (and checked again in scripts/test-sims.mjs).
export const V = {
  ohmI: E.ohmI(12, 1e3),
  ser: E.ser(1e3, 2.2e3),
  par: E.par(1e3, 2.2e3),
  p12: E.powerVR(12, 1e3),
  div: E.divider(12, 10e3, 4.7e3),
  divLoaded: E.divider(12, 10e3, E.par(4.7e3, 10e3)),
  rLoaded: E.par(4.7e3, 10e3),
  xc50: E.xc(50, 1e-6),
  xc1k: E.xc(1e3, 1e-6),
  tau: E.tau(10e3, 100e-6),
  ch1: E.charged(1),
  ch5: E.charged(5),
  xl1k: E.xl(1e3, 10e-3),
  f0: E.fres(10e-3, 100e-9),
  vpk230: E.peakFromRms(230),
  cSer: E.capSeries(10e-6, 10e-6),
  cPar: E.capParallel(10e-6, 10e-6),
  ripple: E.rippleFW(0.5, 50, 2200e-6),
  halfK: E.halfAvg(1),
  fullK: E.fullAvg(1),
  effH: E.effHalf(),
  effF: E.effFull(),
  zR: E.zenerR(12, 5.1, 5e-3, 20e-3),
  zI270: E.ohmI(12 - 5.1, 270),
  zP0: E.ohmI(12 - 5.1, 270) * 5.1,
  ledR: E.ledR(5, 2, 10e-3),
  ledI330: E.ohmI(5 - 2, 330),
  ledP: (5 - 2) * E.ohmI(5 - 2, 330),
  vfShift: 50 * 2e-3,
  beta: 2e-3 / 20e-6,
  alpha: E.alphaFromBeta(2e-3 / 20e-6),
  bias: E.dividerBias({ vcc: 12, r1: 47e3, r2: 10e3, re: 1e3 }),
  biasIdiv: 12 / (47e3 + 10e3),
  rb: E.baseR(5, 0.7, 5e-3),
  ib820: E.ohmI(5 - 0.7, 820),
  pMos: 2 * 2 * 0.05,
  pBjt: 0.3 * 2,
  inv: E.invGain(100e3, 10e3),
  invOut: E.invGain(100e3, 10e3) * 0.2,
  nonInv: E.nonInvGain(47e3, 10e3),
  srF: E.srMaxF(0.5e6, 10),
  gbw: E.gbwBandwidth(1e6, 10),
  cmrr: E.db(1e5),
  bin45: (45).toString(2),
  hex45: (45).toString(16).toUpperCase(),
  oct45: (45).toString(8),
  tc5: E.twosComplement(-5, 8),
  scopeT: 4 * 0.5e-3,
  scopeF: 1 / (4 * 0.5e-3),
  shunt: E.ohmI(0.47, 10),
};
const B = V.bias;

export const QUESTIONS: QA[] = [
  // ---------- Basics and passive components ----------
  { id: 'ohms-law', u: 'basics', q: "What is Ohm's law, and where does it not apply?", tags: ['resistance', 'current', 'voltage'], a: [
    'Ohm\'s law says the current through a resistor is proportional to the voltage across it, as long as its temperature stays the same.',
    { m: 'V = I × R' },
    `So 12 V across a 1 kΩ resistor drives 12 / 1000 = ${n(V.ohmI * 1e3)} mA.`,
    'It does not hold for non linear parts. A diode or LED barely conducts until about its forward voltage, and a lamp filament\'s resistance rises a lot as it heats up. For those, use the device\'s I-V curve instead.' ] },
  { id: 'kcl-kvl', u: 'basics', q: "State Kirchhoff's current and voltage laws.", tags: ['kirchhoff', 'node', 'loop', 'mesh'], a: [
    'KCL: the currents entering a node add up to the currents leaving it. Charge cannot pile up at a junction. If 3 A and 2 A flow into a node, 5 A must flow out.',
    'KVL: the voltages around any closed loop add up to zero. The rises from sources equal the drops across the parts, because energy is conserved.',
    'Nodal analysis is built on KCL and mesh analysis on KVL.' ] },
  { id: 'series-parallel', u: 'basics', q: 'How do resistors combine in series and in parallel?', tags: ['equivalent resistance'], a: [
    'In series the same current flows through each one, so the resistances simply add.',
    { m: `1 kΩ + 2.2 kΩ = ${n(V.ser / 1e3)} kΩ` },
    'In parallel they share the same voltage, so you add the reciprocals.',
    { m: `1 kΩ ∥ 2.2 kΩ = 1 / (1/1000 + 1/2200) = ${n(V.par)} Ω` },
    'A quick check: the parallel result is always smaller than the smallest resistor. Two equal resistors in parallel give half of one.' ] },
  { id: 'resistor-power', u: 'basics', q: 'How do you choose the wattage of a resistor?', tags: ['power rating', 'dissipation', 'watt'], a: [
    'Work out the power it will dissipate, using P = V × I, P = I²R or P = V²/R.',
    { m: `P = 12² / 1000 = ${n(V.p12)} W` },
    `So a 1 kΩ resistor across 12 V dissipates ${n(V.p12)} W. A 1/4 W part survives, but it runs warm. The usual habit is to pick a rating at least twice the dissipation, so a 1/2 W resistor is the safer choice here.` ] },
  { id: 'voltage-divider', u: 'basics', q: 'What is a voltage divider, and what happens when you load it?', fig: 'divider', tags: ['potential divider', 'loading'], a: [
    'Two resistors in series across a supply. The output is taken across the bottom one.',
    { m: 'Vout = Vin × R2 / (R1 + R2)' },
    `With 12 V, R1 = 10 kΩ and R2 = 4.7 kΩ, Vout = 12 × 4.7 / 14.7 = ${n(V.div)} V.`,
    `Connect a 10 kΩ load across R2 and the bottom leg becomes 4.7 kΩ ∥ 10 kΩ = ${n(V.rLoaded)} Ω, so Vout falls to ${n(V.divLoaded)} V. Keep the load at least 10 times larger than R2, or buffer the output with an op amp follower.` ] },
  { id: 'capacitor-dc-ac', u: 'basics', q: 'How does a capacitor behave with DC and with AC?', tags: ['reactance', 'xc'], a: [
    'With DC, a capacitor charges up to the supply voltage. Then the current stops, so it acts like an open circuit.',
    'With AC, it keeps charging and discharging, so current flows. Its opposition to AC is called capacitive reactance, and it falls as the frequency rises.',
    { m: 'Xc = 1 / (2πfC)' },
    `For a 1 µF capacitor, Xc is ${n(V.xc50)} Ω at 50 Hz but only ${n(V.xc1k)} Ω at 1 kHz. That is why capacitors are used to block DC and pass signals.` ] },
  { id: 'rc-time-constant', u: 'basics', q: 'What is the time constant of an RC circuit?', fig: 'rc', tags: ['tau', 'charging', 'rc circuit'], a: [
    'It is the product of R and C, and it sets how fast the capacitor charges or discharges.',
    { m: `τ = RC = 10 kΩ × 100 µF = ${n(V.tau)} s` },
    `After one time constant, a charging capacitor reaches 1 − e⁻¹ = ${n(V.ch1 * 100, 3)} % of the supply voltage. After 5τ it reaches ${n(V.ch5 * 100, 3)} %, which engineers treat as fully charged.`,
    'Discharge follows the same curve, falling to 36.8 % of the starting voltage after one τ.' ] },
  { id: 'inductor-behaviour', u: 'basics', q: 'Why does an inductor oppose a change in current?', tags: ['inductance', 'xl', 'back emf'], a: [
    'Current through a coil builds a magnetic field. When the current tries to change, the changing field induces a voltage that fights the change.',
    { m: 'V = L × di/dt' },
    `Once the current is steady, an inductor is just a piece of wire with a little resistance. With AC it shows inductive reactance, XL = 2πfL, which rises with frequency. A 10 mH coil at 1 kHz has XL = ${n(V.xl1k)} Ω.`,
    'If you suddenly break the current, di/dt becomes huge and so does the voltage. That is the spike a relay coil throws when it switches off.' ] },
  { id: 'resonance', u: 'basics', q: 'What happens at resonance in an LC circuit?', tags: ['resonant frequency', 'rlc', 'tank'], a: [
    'At one frequency the inductive and capacitive reactances become equal and cancel each other.',
    { m: 'f₀ = 1 / (2π√(LC))' },
    `With L = 10 mH and C = 100 nF, f₀ = ${n(V.f0 / 1e3)} kHz.`,
    'In a series RLC circuit the impedance drops to just R, so the current peaks. In a parallel (tank) circuit the impedance peaks instead, which is why tanks set the frequency of oscillators and pick stations in radios.' ] },
  { id: 'rms-value', u: 'basics', q: 'What is the RMS value of an AC voltage?', tags: ['root mean square', 'peak', 'mains'], a: [
    'RMS is the DC voltage that would heat a resistor by the same amount. For a sine wave it is the peak divided by √2.',
    { m: 'Vpeak = Vrms × √2' },
    `So 230 V RMS mains actually peaks at ${n(V.vpk230)} V, and swings to ${n(2 * V.vpk230)} V peak to peak. Your multimeter shows the RMS value, and capacitors and diodes in a power supply must be rated for the peak.` ] },
  { id: 'capacitors-combine', u: 'basics', q: 'How do capacitors add in series and in parallel?', tags: ['equivalent capacitance'], a: [
    'They follow the opposite rules to resistors. In parallel, capacitances add, because the plate area effectively adds up.',
    `In series, you add reciprocals. Two 10 µF capacitors give ${n(V.cPar * 1e6)} µF in parallel and ${n(V.cSer * 1e6)} µF in series.`,
    'Series capacitors are used to get a higher voltage rating. Add balancing resistors across them so the voltage splits evenly.' ] },

  // ---------- Diodes and power supplies ----------
  { id: 'pn-junction', u: 'diodes', q: 'What is a PN junction, and what is the depletion region?', tags: ['barrier potential', 'diode'], a: [
    'It is the boundary where P type and N type semiconductor meet. Electrons from the N side and holes from the P side diffuse across and cancel each other near the boundary.',
    'That leaves a thin zone with no free carriers, only fixed ions. This is the depletion region. Its electric field creates a barrier potential, about 0.7 V for silicon and about 0.3 V for germanium.',
    'Forward bias narrows the depletion region. Reverse bias widens it.' ] },
  { id: 'forward-reverse-bias', u: 'diodes', q: 'What is forward bias and reverse bias?', tags: ['diode', 'leakage', 'breakdown'], a: [
    'Forward bias: anode (P) more positive than cathode (N). Once the voltage passes the knee, around 0.7 V for silicon, the current rises steeply.',
    'Reverse bias: cathode more positive. Only a tiny leakage current flows, until the voltage reaches breakdown.',
    'An ordinary diode should never be driven into breakdown. A Zener diode is made to work there.' ] },
  { id: 'diode-drop', u: 'diodes', q: 'Is the 0.7 V drop of a silicon diode fixed?', tags: ['forward voltage', 'temperature'], a: [
    'No. 0.7 V is a handy figure for a small silicon diode at a few milliamps. The real drop rises slowly with current: roughly 60 to 120 mV for every tenfold increase, depending on the diode.',
    `It also falls by about 2 mV for every degree Celsius rise. A 50 °C rise therefore lowers it by about ${n(V.vfShift)} V.`,
    'Schottky diodes drop much less, and LEDs much more: around 2 V for red and around 3 V for blue or white.' ] },
  { id: 'half-vs-full-wave', u: 'diodes', q: 'Compare half wave and full wave rectifiers.', tags: ['rectifier', 'ripple frequency', 'efficiency'], a: [
    'A half wave rectifier uses one diode and passes only one half of each cycle. A full wave rectifier passes both halves.',
    { m: `Half wave: Vdc = Vm/π ≈ ${n(V.halfK, 3)} Vm` },
    { m: `Full wave: Vdc = 2Vm/π ≈ ${n(V.fullK, 3)} Vm` },
    `The maximum efficiency is 4/π² ≈ ${n(V.effH * 100, 3)} % for half wave (many books round it to 40.6 %) and 8/π² ≈ ${n(V.effF * 100, 3)} % for full wave. On 50 Hz mains the ripple is at 50 Hz after a half wave rectifier and 100 Hz after a full wave one, so full wave is far easier to smooth.` ] },
  { id: 'bridge-vs-centre-tap', u: 'diodes', q: 'Why use a bridge rectifier instead of a centre tapped one?', tags: ['rectifier', 'piv', 'transformer'], a: [
    'A bridge needs no centre tapped transformer, and each diode only has to block the peak voltage Vm. In a centre tapped circuit each diode must block about 2Vm.',
    `The cost is that current passes through two diodes in each half cycle, so you lose about 2 × 0.7 = ${n(2 * 0.7)} V instead of 0.7 V. At low output voltages that loss matters.` ] },
  { id: 'ripple-filter', u: 'diodes', q: 'How do you estimate the ripple after a capacitor filter?', tags: ['smoothing capacitor', 'ripple voltage'], a: [
    'Between charging peaks, the capacitor supplies the load on its own and its voltage sags. For a full wave rectifier the peaks come at twice the mains frequency.',
    { m: 'Vripple (p-p) ≈ I / (2 × f × C)' },
    `For a 500 mA load, 50 Hz mains and 2200 µF, the ripple is 0.5 / (100 × 0.0022) = ${n(V.ripple)} V peak to peak.`,
    'Double C to halve the ripple. Keep the lowest point of the ripple above what your regulator needs.' ] },
  { id: 'zener-regulator', u: 'diodes', q: 'How does a Zener diode regulate voltage? Size the series resistor.', fig: 'zener', tags: ['zener', 'shunt regulator', 'series resistor'], a: [
    'A reverse biased Zener holds a nearly constant voltage once it is in breakdown. A series resistor drops the rest of the input. If the load takes less current, the Zener takes more, so the output stays put.',
    { m: 'R = (Vin − Vz) / (Iz + IL)' },
    `With 12 V in, a 5.1 V Zener, a 20 mA load and 5 mA kept in the Zener: R = 6.9 / 0.025 = ${n(V.zR)} Ω. Pick the next lower standard value, 270 Ω.`,
    `Check the worst case. If the load is removed, all ${n(V.zI270 * 1e3)} mA flows through the Zener, so it dissipates ${n(V.zP0 * 1e3, 3)} mW. Choose a Zener rated well above that.` ] },
  { id: 'led-resistor', u: 'diodes', q: 'How do you calculate the series resistor for an LED?', fig: 'led', tags: ['led', 'current limiting'], a: [
    'The resistor drops the difference between the supply and the LED\'s forward voltage, at the current you want.',
    { m: 'R = (Vs − Vf) / I' },
    `For a red LED (Vf about 2 V) on 5 V at 10 mA: R = 3 / 0.01 = ${n(V.ledR)} Ω. The nearest common value up is 330 Ω, which gives ${n(V.ledI330 * 1e3, 3)} mA.`,
    `The resistor dissipates 3 V × ${n(V.ledI330 * 1e3, 3)} mA = ${n(V.ledP * 1e3, 3)} mW, so a 1/4 W part is plenty. Never connect an LED straight to a supply: there is nothing to limit the current.` ] },
  { id: 'flyback-diode', u: 'diodes', q: 'Why do we put a diode across a relay coil?', fig: 'relay', tags: ['freewheeling diode', 'snubber', 'inductive kick'], a: [
    'When the transistor switches off, the coil current cannot stop instantly. The coil produces a large reverse voltage spike that can break down the transistor.',
    'A diode across the coil, cathode to the positive supply, is reverse biased in normal use. At switch off it conducts and lets the current circulate and die away. The spike is clamped to about one diode drop above the supply.',
    'This is called a flyback or freewheeling diode. The trade off is that the relay releases a little more slowly.' ] },

  // ---------- Transistors ----------
  { id: 'bjt-regions', u: 'transistors', q: 'What are the operating regions of a BJT?', tags: ['cutoff', 'active', 'saturation'], a: [
    'Cutoff: both junctions reverse biased. Almost no collector current flows, so the transistor is an open switch.',
    'Active: base emitter forward biased, base collector reverse biased. IC = β × IB, and the transistor works as an amplifier.',
    'Saturation: both junctions forward biased. IC is limited by the external circuit and VCE drops to a few tenths of a volt, so the transistor is a closed switch.',
    'A fourth region, reverse active, swaps collector and emitter. It is rarely used.' ] },
  { id: 'beta-alpha', u: 'transistors', q: 'What are β and α of a transistor?', tags: ['current gain', 'hfe'], a: [
    'β (also written hFE) is the common emitter current gain, IC / IB. α is the common base gain, IC / IE, which is just below 1.',
    { m: `β = 2 mA / 20 µA = ${n(V.beta)}` },
    { m: `α = β / (β + 1) = ${n(V.alpha)}` },
    'β varies a lot between parts of the same type, and with current and temperature. A good design does not depend on its exact value.' ] },
  { id: 'npn-vs-pnp', u: 'transistors', q: 'What is the difference between an NPN and a PNP transistor?', tags: ['bjt', 'polarity'], a: [
    'In an NPN, the main carriers are electrons. It turns on when the base is about 0.7 V above the emitter, and current flows from collector to emitter.',
    'In a PNP, the main carriers are holes. It turns on when the base is about 0.7 V below the emitter, and current flows from emitter to collector.',
    'NPN is the usual low side switch (load between supply and collector). PNP is the usual high side switch. The arrow on the emitter points in the direction of conventional current.' ] },
  { id: 'voltage-divider-bias', u: 'transistors', q: 'Why is voltage divider bias the most used biasing method?', tags: ['q point', 'stability', 'emitter resistor'], a: [
    'Because it sets the operating point almost independently of β. The divider fixes the base voltage, and the emitter resistor fixes the emitter current.',
    `Take VCC = 12 V, R1 = 47 kΩ, R2 = 10 kΩ and RE = 1 kΩ. VB = 12 × 10 / 57 = ${n(B.vb)} V, VE = ${n(B.vb)} − 0.7 = ${n(B.ve)} V, so IE = ${n(B.ve)} V / 1 kΩ = ${n(B.ie * 1e3)} mA.`,
    `β never entered the sum. It is fair to ignore the base current here because the divider carries ${n(V.biasIdiv * 1e3)} mA, about ${n(V.biasIdiv / (B.ie / 100), 2)} times the base current at a β of 100.` ] },
  { id: 'transistor-switch', u: 'transistors', q: 'How do you use a transistor as a switch? Size the base resistor.', fig: 'relay', tags: ['saturation', 'base resistor', 'relay driver'], a: [
    'Drive it hard into saturation when on, and into cutoff when off. In saturation VCE is small, so little power is lost.',
    'Say a 5 V logic pin switches a 100 mA relay coil, and the datasheet gives a minimum β of 100. The base needs at least 1 mA. Designers overdrive the base by 5 to 10 times so the transistor stays saturated, so aim for about 5 mA.',
    { m: `RB = (5 − 0.7) / 5 mA = ${n(V.rb)} Ω` },
    `Use the next lower standard value, 820 Ω, which gives IB = ${n(V.ib820 * 1e3, 3)} mA. Check that the logic pin can source that much, and always fit a flyback diode across the coil.` ] },
  { id: 'mosfet-vs-bjt', u: 'transistors', q: 'What is the difference between a MOSFET and a BJT?', tags: ['fet', 'rds on', 'gate'], a: [
    'A BJT is current controlled: a base current controls a larger collector current. A MOSFET is voltage controlled: the gate is insulated, so it draws almost no steady current, only short pulses to charge the gate capacitance.',
    `An ON MOSFET behaves like a small resistance, RDS(on). An ON BJT behaves more like a fixed voltage, VCE(sat). At 2 A, a 50 mΩ MOSFET loses I²R = ${n(V.pMos)} W, while a BJT with 0.3 V across it loses ${n(V.pBjt)} W.`,
    'That is why MOSFETs dominate power switching, while BJTs are still common in simple low current and analog circuits.' ] },
  { id: 'logic-level-mosfet', u: 'transistors', q: 'Why does a MOSFET sometimes not turn on fully from a 3.3 V microcontroller?', tags: ['vgs th', 'threshold', 'gate drive'], a: [
    'The threshold voltage VGS(th) is only where the MOSFET just starts to conduct, a tiny current such as 250 µA. It is not the voltage at which it is fully on.',
    'RDS(on) is specified at a particular gate voltage, often 10 V for standard parts. At 3.3 V such a part may stay partly on and get hot.',
    'Pick a logic level MOSFET whose datasheet gives RDS(on) at your gate voltage or lower, or add a gate driver.' ] },
  { id: 'thermal-runaway', u: 'transistors', q: 'What is thermal runaway, and how is it prevented?', tags: ['temperature', 'stability', 'emitter resistor'], a: [
    'As a BJT heats up, its VBE for the same current falls and its leakage rises. So the collector current rises, it heats up more, and the loop can run away until the transistor fails.',
    'An emitter resistor stops this. More current means more voltage across RE, which reduces the base emitter voltage and pulls the current back down. Heatsinks and proper biasing help too.' ] },

  // ---------- Op amps ----------
  { id: 'ideal-op-amp', u: 'opamps', q: 'What are the characteristics of an ideal op amp?', tags: ['operational amplifier'], a: [
    'Infinite open loop gain, infinite input impedance (no input current), zero output impedance, infinite bandwidth, zero offset voltage and infinite CMRR.',
    'Real op amps fall short on every point, and the follow up questions are usually about those gaps: offset, bias current, slew rate and gain bandwidth.' ] },
  { id: 'virtual-ground', u: 'opamps', q: 'What is a virtual short and a virtual ground?', tags: ['inverting input', 'negative feedback'], a: [
    'With negative feedback and a very high open loop gain, the output settles where the two inputs are almost equal. That is the virtual short.',
    'In an inverting amplifier the + input is grounded, so the − input also sits at about 0 V. It is called a virtual ground because it is at 0 V without being connected to ground. No current flows into it.',
    'The idea only holds while the op amp has negative feedback and the output is not saturated.' ] },
  { id: 'inverting-gain', u: 'opamps', q: 'Derive the gain of an inverting amplifier.', fig: 'inverting', tags: ['inverting amplifier', 'closed loop gain'], a: [
    'The − input is a virtual ground and takes no current. So the current through Rin, Vin / Rin, must all flow through Rf, giving Vout = −Rf × Vin / Rin.',
    { m: 'Av = −Rf / Rin' },
    `With Rin = 10 kΩ and Rf = 100 kΩ, Av = ${n(V.inv)}. A 0.2 V input gives ${n(V.invOut)} V at the output.`,
    'The input impedance equals Rin, because the input sees Rin connected to a virtual ground.' ] },
  { id: 'non-inverting-gain', u: 'opamps', q: 'What is the gain of a non inverting amplifier?', tags: ['non inverting amplifier'], a: [
    'The output feeds back through a divider, Rf on top and Rg to ground. The op amp makes the divider voltage equal Vin.',
    { m: 'Av = 1 + Rf / Rg' },
    `With Rf = 47 kΩ and Rg = 10 kΩ, Av = ${n(V.nonInv)}. The output is in phase with the input, and the gain can never be below 1.`,
    'The input goes straight to the + pin, so the input impedance is very high.' ] },
  { id: 'voltage-follower', u: 'opamps', q: 'What is a voltage follower and why use one?', tags: ['buffer', 'unity gain'], a: [
    'Connect the output straight to the − input and feed the signal into the + input. The gain is exactly 1.',
    'It is used as a buffer. It draws almost no current from the source and can drive a heavy load. Use one when a sensor or voltage divider cannot supply current without its voltage dropping.' ] },
  { id: 'slew-rate', u: 'opamps', q: 'What is slew rate?', tags: ['full power bandwidth', '741'], a: [
    'The fastest rate at which the output voltage can change, in V/µs. A sine wave of peak Vp at frequency f has a maximum slope of 2πf × Vp, so it distorts into a triangle if that slope exceeds the slew rate.',
    { m: 'f max = SR / (2π × Vp)' },
    `The 741 has a typical slew rate of 0.5 V/µs. For a 10 V peak output, f max = ${n(V.srF / 1e3, 3)} kHz, well below its 1 MHz gain bandwidth.` ] },
  { id: 'gain-bandwidth', u: 'opamps', q: 'What is the gain bandwidth product?', tags: ['gbw', 'unity gain bandwidth', 'noise gain'], a: [
    'For a voltage feedback op amp, the open loop gain falls at 20 dB per decade, so gain × bandwidth stays roughly constant.',
    { m: 'Closed loop bandwidth ≈ GBW / noise gain' },
    `A 1 MHz GBW op amp in a gain of 10 circuit gives about ${n(V.gbw / 1e3)} kHz of bandwidth. Use the noise gain, 1 + Rf/Rin, even for an inverting stage.` ] },
  { id: 'cmrr', u: 'opamps', q: 'What is CMRR?', tags: ['common mode rejection', 'differential'], a: [
    'Common mode rejection ratio: how well an amplifier ignores a voltage that appears on both inputs at once, compared with how much it amplifies the difference between them.',
    { m: 'CMRR = 20 log (Ad / Acm) dB' },
    `If Ad = 100 000 and Acm = 1, CMRR = ${n(V.cmrr)} dB. High CMRR is what lets an instrumentation amplifier pick a small sensor signal out of large mains hum on both wires.` ] },
  { id: 'comparator-vs-op-amp', u: 'opamps', q: 'Can an op amp be used as a comparator?', tags: ['hysteresis', 'schmitt trigger'], a: [
    'It works for slow signals, but a real comparator is better. Op amps are made for negative feedback. In open loop they recover slowly from saturation, and their output does not match logic levels.',
    'A comparator is built to switch fast, and many have an open collector output that you pull up to the logic supply.',
    'With a noisy input, either one can chatter near the threshold. Add a little positive feedback to give hysteresis: that turns it into a Schmitt trigger.' ] },

  // ---------- Digital basics ----------
  { id: 'logic-gates', u: 'digital', q: 'Name the basic logic gates and their outputs.', tags: ['and', 'or', 'not', 'xor', 'truth table'], a: [
    'AND: 1 only when all inputs are 1. OR: 1 when any input is 1. NOT: inverts its input.',
    'NAND and NOR are AND and OR followed by NOT.',
    'XOR: 1 when the inputs differ. XNOR: 1 when they are the same, so it works as an equality checker.' ] },
  { id: 'universal-gates', u: 'digital', q: 'Why are NAND and NOR called universal gates?', tags: ['nand', 'nor', 'de morgan'], a: [
    'Because any logic function can be built from NAND gates alone, or from NOR gates alone.',
    'With NAND: tie both inputs together to get NOT. Follow a NAND with that NOT to get AND. Put NOT on both inputs of a NAND to get OR. That last one is De Morgan\'s law:',
    { m: 'A + B = NOT(NOT A · NOT B)' },
    'Chip makers like this because a single gate type is cheap to make. In CMOS, NAND is usually preferred over NOR, because its series transistors are the faster N channel ones.' ] },
  { id: 'combinational-vs-sequential', u: 'digital', q: 'What is the difference between combinational and sequential circuits?', tags: ['memory', 'clock'], a: [
    'In a combinational circuit, the output depends only on the present inputs. Examples are adders, multiplexers and decoders.',
    'In a sequential circuit, the output also depends on what happened before, because the circuit has memory. Examples are flip flops, counters and shift registers. Most sequential circuits use a clock.' ] },
  { id: 'latch-vs-flip-flop', u: 'digital', q: 'What is the difference between a latch and a flip flop?', tags: ['level triggered', 'edge triggered'], a: [
    'A latch is level sensitive. While its enable is high, the output follows the input.',
    'A flip flop is edge triggered. It samples the input only at the clock edge and ignores it the rest of the time.',
    'Synchronous designs use flip flops, so every stage changes together and timing is easy to predict.' ] },
  { id: 'sr-invalid', u: 'digital', q: 'What is the invalid state of an SR latch?', tags: ['set reset', 'forbidden state'], a: [
    'For a NOR based SR latch, S = 1 and R = 1 together. Both outputs are forced to 0, so Q and Q̅ are no longer opposites.',
    'If both inputs then return to 0 together, the final state depends on which gate is faster, so it cannot be predicted. The JK flip flop removes this problem by making J = K = 1 a toggle.',
    'In the NAND version the inputs are active low, so the forbidden input is S̅ = R̅ = 0.' ] },
  { id: 'race-around', u: 'digital', q: 'What is the race around condition in a JK flip flop?', tags: ['master slave', 'toggle'], a: [
    'With J = K = 1 in a level triggered JK flip flop, the output toggles. If the clock stays high longer than the propagation delay, it toggles again and again, so the final state is unknown.',
    'The fix is a master slave JK, or an edge triggered flip flop that can change only once per clock edge.' ] },
  { id: 'd-flip-flop-uses', u: 'digital', q: 'What is a D flip flop used for?', tags: ['register', 'divide by two', 'frequency divider'], a: [
    'It stores one bit: at each clock edge, Q takes the value of D. Groups of them make registers and shift registers.',
    'Connect Q̅ back to D and it toggles on every clock edge, so the output is the clock frequency divided by 2. Chain these to build a ripple counter.',
    'A D flip flop is also used to synchronise a signal coming in from another clock domain. That usually needs two in a row.' ] },
  { id: 'number-systems', u: 'digital', q: 'Convert decimal 45 to binary, octal and hexadecimal.', tags: ['binary', 'hex', 'octal', 'conversion'], a: [
    'Divide by 2 repeatedly and read the remainders from bottom to top: 45, 22, 11, 5, 2, 1 gives remainders 1, 0, 1, 1, 0, 1.',
    { m: `45 = ${V.bin45} (binary)` },
    `Group the bits in threes from the right for octal, 101 101 = ${V.oct45}. Group them in fours for hex, 0010 1101 = ${V.hex45}.`,
    `Check: 2 × 16 + 13 = 45.` ] },
  { id: 'twos-complement', u: 'digital', q: 'How are negative numbers stored in binary?', tags: ['two\'s complement', 'signed'], a: [
    'Almost always as two\'s complement. Write the positive number, invert every bit, then add 1.',
    { m: `+5 = 00000101, invert = 11111010, add 1 = ${V.tc5}` },
    'An 8 bit two\'s complement number covers −128 to +127. The big advantage is that the same adder handles both addition and subtraction, and there is only one zero.' ] },

  // ---------- Measurement and practical bench ----------
  { id: 'multimeter-v-i', u: 'bench', q: 'How do you measure voltage and current with a multimeter?', tags: ['dmm', 'series', 'parallel', 'fuse'], a: [
    'Voltage: the meter goes in parallel, across the part, with the leads in the V and COM jacks. A voltmeter has a very high resistance, so it hardly disturbs the circuit.',
    'Current: break the circuit and put the meter in series, with the red lead moved to the mA or A jack. An ammeter is almost a short circuit.',
    'The classic mistake is to leave the lead in the A jack and then measure a supply voltage. That shorts the supply through the meter and blows its fuse, or worse.' ] },
  { id: 'measure-resistance', u: 'bench', q: 'Why might a resistor read wrong when measured in circuit?', tags: ['ohmmeter', 'in circuit'], a: [
    'Other parts connected in parallel give the meter\'s test current another path, so the reading comes out lower than the true value.',
    'Switch off the power and discharge the capacitors first. An ohmmeter on a live circuit gives nonsense and can be damaged. For a true value, lift one leg of the resistor and measure again.' ] },
  { id: 'check-diode', u: 'bench', q: 'How do you check a diode with a multimeter?', tags: ['diode test', 'continuity'], a: [
    'Use the diode test mode. Red on the anode and black on the cathode should read a forward drop, roughly 0.5 to 0.7 V for a silicon diode at the meter\'s small test current.',
    'Swap the leads and the meter should show OL (open). OL both ways means the diode is open. Near 0 V both ways means it is shorted.',
    'Many meters light an LED faintly in this mode, which is a quick way to find its polarity.' ] },
  { id: 'check-capacitor', u: 'bench', q: 'How do you check a capacitor on the bench?', tags: ['esr', 'electrolytic', 'capacitance'], a: [
    'Switch off the power and discharge the capacitor safely through a resistor. Look for bulging tops or leaking electrolyte.',
    'Measure it out of circuit on the capacitance range and compare with the marked value and its tolerance. On the resistance range, a good capacitor starts low and climbs towards OL as it charges.',
    'An old electrolytic can still show the right capacitance but have a high ESR (equivalent series resistance), which causes ripple and heat. An ESR meter finds that fault.' ] },
  { id: 'oscilloscope-basics', u: 'bench', q: 'How do you read frequency from an oscilloscope?', tags: ['cro', 'dso', 'timebase', 'trigger'], a: [
    'Set the trigger so the waveform stands still. Count how many horizontal divisions one full cycle covers, then multiply by the time per division to get the period.',
    `If one cycle spans 4 divisions at 0.5 ms/div, T = ${n(V.scopeT * 1e3)} ms and f = 1/T = ${n(V.scopeF)} Hz.`,
    'Amplitude works the same way, using the volts per division. With a 10x probe, compensate it on the scope\'s square wave first, and make sure the channel is set to 10x.' ] },
  { id: 'scope-ground', u: 'bench', q: 'Why must you be careful with the oscilloscope ground clip?', tags: ['earth', 'probe', 'mains'], a: [
    'On a normal bench scope, the probe ground clip connects to mains earth through the scope\'s power cord.',
    'If you clip it to a point that is not at earth potential, such as the switching node of a mains powered circuit, you create a short circuit through the probe. That can melt the probe lead and damage the circuit.',
    'Use a differential probe, or measure two channels and subtract them. Never lift the scope\'s earth pin as a workaround.' ] },
  { id: 'decoupling-capacitor', u: 'bench', q: 'What is a decoupling capacitor and where should it go?', tags: ['bypass capacitor', '100 nf', 'power supply'], a: [
    'It is a small capacitor, usually 100 nF ceramic, from each IC\'s supply pin to ground. When the chip switches, it draws short bursts of current. The capacitor supplies them locally, so the supply line does not dip.',
    'Put it as close to the pin as you can, because every millimetre of track adds inductance. Add a larger electrolytic near where power enters the board to handle slower changes in load.' ] },
  { id: 'measure-current-shunt', u: 'bench', q: 'How can you measure current without breaking the circuit?', tags: ['shunt resistor', 'clamp meter'], a: [
    'If there is a known resistor in the current path, measure the voltage across it and use Ohm\'s law.',
    `For example, 0.47 V across a 10 Ω resistor means ${n(V.shunt * 1e3)} mA. Boards often include a small shunt resistor for exactly this reason.`,
    'For larger currents, a clamp meter reads the magnetic field around a single wire. Basic clamp meters measure AC only. Hall effect models also read DC.' ] },
];
