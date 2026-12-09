// Electronic components list (/tools/electronic-components-list/): the common parts of an electronics lab with what
// each one does, its usual values or ratings, example part numbers, how to spot it, how to test it with a multimeter
// and where it is used. Symbols are reused from src/sim/electronic-symbols.js. Plain JS, no DOM: shared with the page,
// the printable list and scripts/test-sims.mjs.
// Ratings of named parts come from the makers' datasheets (for example onsemi BC546 to BC548, Vishay 1N4001 to 1N4007).
import { byId as symbolById, svg as symbolSvg } from './electronic-symbols.js';
import { SERIES } from './resistor-color-code-chart.js';

export const CATS = [
  { id: 'passive', name: 'Passive components', short: 'Passive', blurb: 'They cannot amplify a signal or add energy. They resist, store or pass on energy.' },
  { id: 'semi', name: 'Diodes and transistors', short: 'Diodes and transistors', blurb: 'Discrete semiconductors: one junction or one switch per part.' },
  { id: 'ic', name: 'Integrated circuits', short: 'ICs', blurb: 'Many transistors on one chip, sold as a ready made function.' },
  { id: 'em', name: 'Switches, relays and motors', short: 'Electromechanical', blurb: 'Parts with moving contacts or moving parts.' },
  { id: 'power', name: 'Power sources and sensors', short: 'Sources and sensors', blurb: 'Parts that supply energy or turn heat, light or sound into a signal.' },
];
// Kind follows the usual circuit definition: active parts need a power supply to work and can control or amplify.
export const KINDS = [
  { id: 'passive', name: 'Passive' },
  { id: 'active', name: 'Active' },
  { id: 'em', name: 'Electromechanical' },
  { id: 'source', name: 'Energy source' },
  { id: 'transducer', name: 'Transducer' },
];

// Fields: id, name, cat, kind, sym (symbol id in electronic-symbols.js), unit (what its value is measured in),
// pins (number of terminals), polar (polarity), fn (what it does), values (common values or ratings),
// parts (example part numbers or types), spot (how to identify it), test (multimeter test), uses, alias (search words).
export const ITEMS = [
  // ---------- Passive ----------
  { id: 'resistor', name: 'Resistor', cat: 'passive', kind: 'passive', sym: 'resistor', unit: 'Ohm (Ω)', pins: 2, polar: 'No',
    fn: 'Limits current and sets voltages. The voltage across it is V = I × R.',
    values: 'E12 values from 10 Ω to 1 MΩ, such as 220 Ω, 1 kΩ, 4.7 kΩ and 10 kΩ. 0.25 W is the usual size, with ±5% or ±1% tolerance.',
    parts: 'Carbon film (CFR) and metal film (MFR) 0.25 W; SMD 0805 and 0603',
    spot: 'A small cylinder with colour bands. SMD resistors carry a number code such as 103 (10 kΩ).',
    test: 'Ohms range with the part out of circuit. The reading should sit inside the tolerance of the marked value.',
    uses: 'LED current limiting, voltage dividers, pull up resistors, transistor biasing.', alias: 'ohm fixed resistance cfr mfr smd' },
  { id: 'pot', name: 'Potentiometer', cat: 'passive', kind: 'passive', sym: 'pot', unit: 'Ohm (Ω)', pins: 3, polar: 'No',
    fn: 'A resistor with a sliding contact (the wiper), so you can turn a knob to change the resistance.',
    values: '1 kΩ, 5 kΩ, 10 kΩ, 47 kΩ and 100 kΩ. B means linear taper and A means log (audio) taper on most parts.',
    parts: 'B10K rotary pot; 3296 multi turn trimmer (preset)',
    spot: 'Three pins with a shaft or a screw slot. B10K printed on the body means 10 kΩ linear.',
    test: 'Ohms across the outer pins gives the full value. Outer pin to wiper changes smoothly as you turn it.',
    uses: 'Volume controls, setting a threshold, calibrating a sensor circuit.', alias: 'pot variable resistor preset trimmer trimpot rheostat wiper knob' },
  { id: 'thermistor', name: 'Thermistor (NTC)', cat: 'passive', kind: 'passive', sym: 'ntc', unit: 'Ohm (Ω) at 25 °C', pins: 2, polar: 'No',
    fn: 'A resistor whose value changes with temperature. An NTC part falls in resistance as it gets warmer.',
    values: '10 kΩ at 25 °C is the most common sensor value; 4.7 kΩ and 100 kΩ are also sold.',
    parts: 'MF52 10K sensor; NTC 10D-9 inrush limiter',
    spot: 'A small bead or disc with two leads, often epoxy coated or sealed in a metal probe.',
    test: 'Ohms at room temperature should be close to the rated value. Hold it in your fingers and an NTC reading falls.',
    uses: 'Temperature sensing, battery packs, inrush current limiting in power supplies.', alias: 'ntc ptc temperature sensor thermal' },
  { id: 'ldr', name: 'Light dependent resistor (LDR)', cat: 'passive', kind: 'passive', sym: 'ldr', unit: 'Ohm (Ω)', pins: 2, polar: 'No',
    fn: 'A resistor whose value falls as more light lands on it.',
    values: 'GL5528: about 8 to 20 kΩ at 10 lux and 1 MΩ or more in the dark.',
    parts: 'GL5528, GL5516, GL5539',
    spot: 'A flat disc with a wavy track on the top face and two leads.',
    test: 'Ohms range. Cover it and the reading climbs high; shine a torch and it drops.',
    uses: 'Night lamps, automatic street lights, simple light meters.', alias: 'ldr photoresistor photocell light sensor' },
  { id: 'varistor', name: 'Varistor (MOV)', cat: 'passive', kind: 'passive', sym: 'varistor', unit: 'Volt (V) at 1 mA', pins: 2, polar: 'No',
    fn: 'Looks like an open circuit at normal voltage and conducts hard during a surge, clamping the spike.',
    values: '14D471K (470 V at 1 mA, 14 mm disc) on 230 V mains inputs; 07D series for smaller boards.',
    parts: '14D471K, 10D471K, 07D221K',
    spot: 'A coloured disc like a big ceramic capacitor, marked with a code such as 14D471K.',
    test: 'Ohms reads open (very high). A short, a crack or burn marks mean it has failed.',
    uses: 'Surge protection at mains inputs, extension boards, power supplies.', alias: 'mov vdr surge protection metal oxide spike' },
  { id: 'capacitor', name: 'Capacitor (ceramic)', cat: 'passive', kind: 'passive', sym: 'capacitor', unit: 'Farad (F)', pins: 2, polar: 'No',
    fn: 'Stores charge. It blocks steady DC and lets changing signals pass.',
    values: '10 pF to 1 µF. 100 nF (code 104) sits next to almost every IC; 22 pF loads a crystal. 50 V is a common rating.',
    parts: 'Ceramic disc, MLCC 0805, polyester (mylar) film',
    spot: 'A small disc or blob with a three digit code: 104 means 10 × 10⁴ pF = 100 nF.',
    test: 'Capacitance range, out of circuit. On the ohms range a good one reads open.',
    uses: 'Decoupling the supply pins of ICs, filters, timing circuits, coupling signals.', alias: 'cap ceramic mlcc disc non polarised film 104 decoupling' },
  { id: 'ecap', name: 'Electrolytic capacitor', cat: 'passive', kind: 'passive', sym: 'ecap', unit: 'Farad (F)', pins: 2, polar: 'Yes: the stripe marks the negative lead',
    fn: 'A polarised capacitor with a large value in a small can, used to store energy and smooth a supply.',
    values: '1 µF to 10,000 µF, such as 10, 47, 100, 470, 1000 and 2200 µF, at 16 V, 25 V, 35 V or 50 V.',
    parts: 'Aluminium electrolytic; tantalum for small SMD values',
    spot: 'A can with a stripe of minus signs down one side. The longer lead is positive.',
    test: 'Discharge it first, then use the capacitance range. A bulging top or leaking base means replace it.',
    uses: 'Smoothing after a rectifier, bulk storage on supply rails, audio coupling.', alias: 'electrolytic polarized polarised tantalum can smoothing filter' },
  { id: 'inductor', name: 'Inductor', cat: 'passive', kind: 'passive', sym: 'inductor', unit: 'Henry (H)', pins: 2, polar: 'No',
    fn: 'Stores energy in a magnetic field and resists any sudden change in current.',
    values: '1 µH to 10 mH. 10, 22, 47 and 100 µH are common in switching regulators, each with a current rating.',
    parts: 'Ferrite drum core, toroid, axial colour coded, SMD power inductor',
    spot: 'A coil of copper wire on a ferrite core, or a small green body with colour bands. SMD code 100 means 10 µH.',
    test: 'Ohms reads low, usually a few ohms or less. Open means a broken winding. Inductance needs an LCR meter.',
    uses: 'Buck and boost converters, filters, chokes, RF tuning.', alias: 'coil choke henry toroid ferrite' },
  { id: 'transformer', name: 'Transformer', cat: 'passive', kind: 'passive', sym: 'xfmrfe', unit: 'Volts and VA (or amps)', pins: '4 or more', polar: 'Dots mark winding phase',
    fn: 'Steps AC voltage up or down through two coupled windings, and isolates the output from the mains.',
    values: '230 V to 12-0-12 V, 9 V or 15 V secondaries at 500 mA or 1 A for bench supplies.',
    parts: 'Laminated iron core mains transformer; ferrite core in SMPS',
    spot: 'A block of stacked iron sheets with two sets of wires. The rating is printed on the label.',
    test: 'Unpowered, the primary reads a higher resistance than the secondary, and there is no continuity between the two windings.',
    uses: 'Linear power supplies, isolation, SMPS, impedance matching.', alias: 'step down step up mains xfmr isolation centre tap' },
  { id: 'crystal', name: 'Crystal (quartz)', cat: 'passive', kind: 'passive', sym: 'crystal', unit: 'Hertz (Hz)', pins: 2, polar: 'No',
    fn: 'Vibrates at one exact frequency, so it gives a chip a stable clock.',
    values: '32.768 kHz for clocks, 8 MHz, 11.0592 MHz for 8051 serial baud rates, 12 MHz and 16 MHz.',
    parts: 'HC-49 metal can; 2 pin tuning fork for 32.768 kHz',
    spot: 'A small metal can with the frequency printed on top.',
    test: 'Ohms reads open between the pins. A real check needs the oscillator running and a scope or frequency counter.',
    uses: 'Microcontroller clocks, real time clocks, radio circuits.', alias: 'xtal oscillator resonator clock quartz' },
  { id: 'fuse', name: 'Fuse', cat: 'passive', kind: 'passive', sym: 'fuse', unit: 'Amp (A) and volt (V) rating', pins: 2, polar: 'No',
    fn: 'A thin wire that melts and opens the circuit when the current gets too high.',
    values: '250 mA, 500 mA, 1 A, 2 A and 5 A in 5 × 20 mm glass tubes. F means fast acting, T means time delay (slow blow).',
    parts: 'Glass 5 × 20 mm, ceramic, blade (car), resettable PTC',
    spot: 'A glass or ceramic tube with metal caps. The rating is stamped on a cap, for example T1A 250V.',
    test: 'Continuity: close to 0 Ω means good. OL means it has blown.',
    uses: 'Mains inputs, battery packs, car wiring, power supplies.', alias: 'protection overcurrent blow fast slow ptc' },

  // ---------- Diodes and transistors ----------
  { id: 'diode', name: 'Diode', cat: 'semi', kind: 'active', sym: 'diode', unit: 'Volts and amps rating', pins: 2, polar: 'Yes: the band is the cathode',
    fn: 'Lets current flow one way only, from anode to cathode. A silicon diode drops about 0.7 V when it conducts.',
    values: '1N4007: 1000 V, 1 A. 1N4148: 100 V, fast small signal diode.',
    parts: '1N4001 to 1N4007, 1N4148, UF4007',
    spot: 'A black body with a grey band at the cathode end. The 1N4148 is a small glass part with a black band.',
    test: 'Diode mode: red on the anode reads about 0.5 to 0.7 V. Reverse the probes and it reads OL.',
    uses: 'Rectifiers, reverse polarity protection, flyback diodes across relay coils.', alias: 'rectifier pn junction 1n4007 1n4148 silicon' },
  { id: 'zener', name: 'Zener diode', cat: 'semi', kind: 'active', sym: 'zener', unit: 'Volt (V) and watt (W)', pins: 2, polar: 'Yes: the band is the cathode',
    fn: 'Holds a fixed voltage across itself when it conducts in reverse (breakdown).',
    values: '3.3 V, 5.1 V, 6.2 V, 9.1 V and 12 V at 0.5 W or 1 W.',
    parts: 'BZX55C5V1 (5.1 V, 0.5 W), 1N4733A (5.1 V, 1 W)',
    spot: 'Looks like a small glass signal diode. The voltage is in the part number, such as C5V1.',
    test: 'Diode mode reads like a normal diode forward. To see the Zener voltage, feed it through a resistor from a higher supply and measure.',
    uses: 'Simple voltage regulators, reference voltages, overvoltage clamps.', alias: 'zener regulator reference breakdown bzx 1n47' },
  { id: 'led', name: 'LED', cat: 'semi', kind: 'active', sym: 'led', unit: 'Forward volts and mA', pins: 2, polar: 'Yes: the longer leg is the anode',
    fn: 'A diode that gives out light when current flows forward through it.',
    values: 'Red drops about 1.8 to 2.2 V, blue and white about 3 to 3.4 V. Indicator LEDs run at 5 to 20 mA.',
    parts: '3 mm and 5 mm through hole, 0805 SMD, RGB',
    spot: 'The longer leg is the anode. The flat edge on the rim marks the cathode.',
    test: 'Diode mode lights many red and green LEDs faintly. Blue and white may not light, because the meter voltage is too low.',
    uses: 'Power indicators, displays, lighting, optocouplers.', alias: 'light emitting diode indicator rgb lamp' },
  { id: 'schottky', name: 'Schottky diode', cat: 'semi', kind: 'active', sym: 'schottky', unit: 'Volts and amps rating', pins: 2, polar: 'Yes: the band is the cathode',
    fn: 'A fast diode with a low forward drop, so it wastes less power than a silicon diode.',
    values: '1N5819: 40 V, 1 A. SS34: 40 V, 3 A (SMD).',
    parts: '1N5817, 1N5819, SS14, SS34',
    spot: 'Looks like a rectifier diode with a band. Read the part number to tell them apart.',
    test: 'Diode mode reads lower than a silicon diode, often 0.1 to 0.4 V, and OL in reverse.',
    uses: 'Buck and boost converters, solar panel blocking, low loss polarity protection.', alias: 'schottky barrier low drop 1n5819 ss34 fast' },
  { id: 'photodiode', name: 'Photodiode', cat: 'semi', kind: 'active', sym: 'photodiode', unit: 'Current per light level', pins: 2, polar: 'Yes: mark on the cathode',
    fn: 'Turns light into a small current. It is normally used reverse biased.',
    values: 'Current in the µA range in room light; a few hundred mV across it when open circuit in bright light.',
    parts: 'BPW34, BPV10, IR photodiodes with a black filter',
    spot: 'A clear or black flat package. Black ones pass only infrared.',
    test: 'Diode mode reads like a diode. On the mV range it makes a small voltage under a bright lamp.',
    uses: 'Light meters, IR remote receivers, smoke detectors, optical links.', alias: 'light sensor photo diode infrared ir bpw34' },
  { id: 'bridge', name: 'Bridge rectifier', cat: 'semi', kind: 'active', sym: 'bridge', unit: 'Volts and amps rating', pins: 4, polar: 'Yes: ~ ~ + − pins',
    fn: 'Four diodes in one package that turn AC into pulsing DC (full wave).',
    values: 'DB107: 1000 V, 1 A. KBPC3510: 1000 V, 35 A.',
    parts: 'DB107, W10M, KBPC3510',
    spot: 'A block with four pins marked ~, ~, + and −.',
    test: 'Diode mode: red on −, black on each ~ reads about 0.5 V. Red on each ~, black on + reads about 0.5 V. The reverse reads OL.',
    uses: 'DC power supplies, battery chargers, SMPS inputs.', alias: 'bridge full wave four diodes db107 kbpc' },
  { id: 'npn', name: 'NPN transistor', cat: 'semi', kind: 'active', sym: 'npn', unit: 'VCEO, IC and gain', pins: 3, polar: 'Pins C, B, E',
    fn: 'A small base current controls a much larger collector current, so it can switch or amplify.',
    values: 'BC547: 45 V, 100 mA, 625 mW in TO-92. 2N2222A: 40 V, 600 mA.',
    parts: 'BC547, BC548, 2N2222A, 2N3904, TIP31C',
    spot: 'A black half round TO-92 with three legs. Pin order changes between parts, so check the datasheet.',
    test: 'Diode mode, red on the base: base to emitter and base to collector both read 0.5 to 0.8 V. Collector to emitter reads OL both ways.',
    uses: 'Switching LEDs and relays, amplifiers, level shifting.', alias: 'bjt bipolar bc547 2n2222 2n3904 transistor' },
  { id: 'pnp', name: 'PNP transistor', cat: 'semi', kind: 'active', sym: 'pnp', unit: 'VCEO, IC and gain', pins: 3, polar: 'Pins C, B, E',
    fn: 'The mirror image of an NPN. It turns on when the base is pulled below the emitter.',
    values: 'BC557: 45 V, 100 mA in TO-92. 2N3906: 40 V, 200 mA.',
    parts: 'BC557, BC558, 2N3906, TIP32C',
    spot: 'Same TO-92 package as an NPN. Only the part number tells them apart.',
    test: 'Diode mode, black on the base: emitter to base and collector to base read 0.5 to 0.8 V. Collector to emitter reads OL both ways.',
    uses: 'High side switches, push pull output stages, current mirrors.', alias: 'bjt bipolar bc557 2n3906 transistor' },
  { id: 'nmos', name: 'N-channel MOSFET', cat: 'semi', kind: 'active', sym: 'nmos', unit: 'VDS, ID and RDS(on)', pins: 3, polar: 'Pins G, D, S',
    fn: 'A voltage on the gate switches a large drain current, with almost no gate current.',
    values: '2N7000: 60 V, 200 mA. IRFZ44N: 55 V, 49 A, needs about 10 V on the gate for full turn on.',
    parts: '2N7000, IRFZ44N, IRF540N, AO3400 (SMD)',
    spot: 'TO-92 for small parts, TO-220 with a metal tab (the tab is the drain) for power parts.',
    test: 'Diode mode, red on source and black on drain: the body diode reads about 0.4 to 0.7 V. Reversed reads OL. The gate shows no reading to the other pins.',
    uses: 'Motor drivers, switching power supplies, load switches driven by a microcontroller.', alias: 'mosfet nmos fet irfz44n 2n7000 irf540 power switch' },
  { id: 'pmos', name: 'P-channel MOSFET', cat: 'semi', kind: 'active', sym: 'pmos', unit: 'VDS, ID and RDS(on)', pins: 3, polar: 'Pins G, D, S',
    fn: 'Turns on when the gate is pulled below the source, so it suits switching the positive supply line.',
    values: 'IRF9540N: −100 V, −23 A. AO3401: −30 V, −4 A (SMD).',
    parts: 'IRF9540N, IRF4905, AO3401',
    spot: 'Same packages as N-channel parts. Read the part number.',
    test: 'Diode mode, red on drain and black on source: the body diode reads about 0.4 to 0.7 V. Reversed reads OL.',
    uses: 'High side load switches, reverse battery protection.', alias: 'mosfet pmos fet irf9540 ao3401 high side' },
  { id: 'scr', name: 'SCR (thyristor)', cat: 'semi', kind: 'active', sym: 'scr', unit: 'Volts and amps RMS', pins: 3, polar: 'Pins A, K, G',
    fn: 'A diode that stays off until a gate pulse turns it on, then keeps conducting until the current drops to zero.',
    values: 'BT151-500R: 500 V, 12 A RMS. C106D: 400 V, 4 A.',
    parts: 'BT151, C106D, TYN612',
    spot: 'TO-220 or TO-92 with three pins. Check the datasheet for the pin order.',
    test: 'Diode mode: gate to cathode reads like a diode junction. Anode to cathode reads OL both ways.',
    uses: 'Controlled rectifiers, crowbar protection, DC motor speed control.', alias: 'thyristor silicon controlled rectifier bt151 c106' },
  { id: 'triac', name: 'TRIAC', cat: 'semi', kind: 'active', sym: 'triac', unit: 'Volts and amps RMS', pins: 3, polar: 'Pins MT1, MT2, G',
    fn: 'Like two SCRs back to back: a gate pulse lets it switch AC in both directions.',
    values: 'BT136-600: 600 V, 4 A. BTA16-600B: 600 V, 16 A.',
    parts: 'BT136, BT139, BTA16',
    spot: 'TO-220 with three pins, often bolted to a heatsink.',
    test: 'Ohms: gate to MT1 reads a low resistance both ways. MT1 to MT2 reads open.',
    uses: 'Lamp dimmers, fan regulators, AC solid state relays.', alias: 'ac switch bt136 bta16 dimmer fan regulator' },

  // ---------- Integrated circuits ----------
  { id: 'opamp', name: 'Op amp', cat: 'ic', kind: 'active', sym: 'opamp', unit: 'Supply range, gain bandwidth', pins: 8, polar: 'Pin 1 at the notch',
    fn: 'A high gain amplifier with two inputs. Feedback resistors set exactly how much it amplifies.',
    values: 'LM358: dual, 3 to 32 V single supply. LM741: single, split supply such as ±15 V.',
    parts: 'LM358, LM741, LM324 (quad), TL072',
    spot: 'An 8 pin DIP or SOIC chip. Pin 1 sits next to the notch or dot.',
    test: 'A meter cannot test it alone. Wire it as a voltage follower and check that the output copies the input.',
    uses: 'Amplifiers, active filters, comparators, sensor signal conditioning.', alias: 'operational amplifier lm358 lm741 lm324 tl072 comparator' },
  { id: 'regulator', name: 'Voltage regulator', cat: 'ic', kind: 'active', sym: 'regulator', unit: 'Output volts and amps', pins: 3, polar: 'Pins IN, GND, OUT',
    fn: 'Holds its output at a fixed voltage while the input and the load change.',
    values: '7805: 5 V out at up to 1 A or more, input up to 35 V. LM317: adjustable 1.25 to 37 V, 1.5 A.',
    parts: '7805, 7812, 7905, LM317, AMS1117-3.3',
    spot: 'A TO-220 part with three legs and a metal tab, marked with its number.',
    test: 'Feed it 9 to 12 V with capacitors on both sides. A 7805 output should read close to 5.00 V.',
    uses: 'Supplies for logic circuits and microcontrollers.', alias: '7805 7812 lm317 linear regulator ldo ams1117' },
  { id: 'timer', name: '555 timer IC', cat: 'ic', kind: 'active', sym: 'ic', unit: 'Supply range', pins: 8, polar: 'Pin 1 at the notch',
    fn: 'Makes accurate time delays and square waves, set by a resistor and a capacitor.',
    values: 'NE555: 4.5 to 16 V supply. The CMOS TLC555 also runs from 2 V.',
    parts: 'NE555, LM555, TLC555, NE556 (dual)',
    spot: 'An 8 pin DIP marked NE555 or LM555.',
    test: 'Build a simple astable circuit with an LED. A steady blink shows a working chip.',
    uses: 'LED flashers, PWM, time delays, tone generators.', alias: 'ne555 lm555 timer astable monostable oscillator' },
  { id: 'logicic', name: 'Logic gate IC', cat: 'ic', kind: 'active', sym: 'nand', unit: 'Supply range', pins: 14, polar: 'Pin 1 at the notch',
    fn: 'Four or six logic gates in one chip, such as four NAND gates in a 7400.',
    values: '74HC: 2 to 6 V. 74LS: 5 V. CD4000 series: 3 to 18 V.',
    parts: '74HC00, 74HC08, 74HC32, CD4011',
    spot: 'A 14 pin DIP. The last digits of the number name the gate.',
    test: 'Tie the inputs high or low and check the output with a logic probe or an LED and resistor.',
    uses: 'Digital logic, glue logic between chips, simple oscillators.', alias: 'gate 7400 74hc00 cd4011 ttl cmos nand and or digital' },
  { id: 'opto', name: 'Optocoupler', cat: 'ic', kind: 'active', sym: 'opto', unit: 'CTR and isolation voltage', pins: 4, polar: 'Pin 1 is the LED anode',
    fn: 'An LED and a phototransistor in one package. It passes a signal across with no electrical connection.',
    values: 'PC817: CTR 50 to 600%, 5000 V RMS isolation.',
    parts: 'PC817, 4N35, 6N137 (fast)',
    spot: 'A small 4 or 6 pin DIP with a dot at pin 1.',
    test: 'Diode mode on pins 1 and 2 reads about 1 V. Light the LED through a resistor and the output side resistance drops.',
    uses: 'Isolating a microcontroller from mains circuits, SMPS feedback, PLC inputs.', alias: 'opto isolator optoisolator pc817 4n35 isolation' },
  { id: 'mcu', name: 'Microcontroller', cat: 'ic', kind: 'active', sym: 'ic', unit: 'Flash, RAM, clock, supply', pins: '8 to 100 or more', polar: 'Pin 1 at the notch',
    fn: 'A small computer on one chip: processor, memory and input and output pins, run by your program.',
    values: 'ATmega328P: 32 KB flash, 1.8 to 5.5 V. AT89S52 (8051): 8 KB flash, 4.0 to 5.5 V. ESP32: 3.3 V with Wi-Fi.',
    parts: 'ATmega328P, AT89S52, PIC16F877A, STM32F103, ESP32',
    spot: 'A 28 or 40 pin DIP, or a square SMD chip on a development board.',
    test: 'Load a blink program. A blinking LED proves the chip, its clock and its supply are all working.',
    uses: 'Almost every embedded product: controllers, meters, toys, appliances.', alias: 'mcu microcontroller arduino atmega 8051 pic esp32 stm32 chip' },

  // ---------- Electromechanical ----------
  { id: 'switch', name: 'Switch', cat: 'em', kind: 'em', sym: 'spst', unit: 'Contact amps and volts', pins: '2 or more', polar: 'No',
    fn: 'Opens or closes a circuit by hand.',
    values: 'Toggle, slide and rocker types, rated in amps and volts. A mains rocker might be 6 A at 250 V AC.',
    parts: 'SPST rocker, SPDT slide, DPDT toggle',
    spot: 'A lever, slider or rocker with two or more terminals.',
    test: 'Continuity: close to 0 Ω when on and OL when off.',
    uses: 'Power on and off, mode selection, reversing a motor (DPDT).', alias: 'toggle slide rocker spst spdt dpdt on off' },
  { id: 'pushbutton', name: 'Push button', cat: 'em', kind: 'em', sym: 'pbno', unit: 'Contact rating', pins: '2 or 4', polar: 'No',
    fn: 'A switch that only stays closed while you press it.',
    values: '6 × 6 mm tactile switches, rated about 12 V DC at 50 mA.',
    parts: '6 × 6 mm tactile, 12 × 12 mm tactile, panel push buttons',
    spot: 'A square button with four legs. The legs are joined in pairs inside.',
    test: 'Continuity across the two sides only while pressed. Legs on the same side always read connected.',
    uses: 'Reset buttons, user inputs, keypads.', alias: 'tactile tact switch momentary button reset' },
  { id: 'relay', name: 'Relay', cat: 'em', kind: 'em', sym: 'relay', unit: 'Coil volts, contact amps', pins: 5, polar: 'Coil: no (unless it has a diode inside)',
    fn: 'An electrically worked switch: a small coil current moves contacts that switch a bigger load.',
    values: 'Coils for 5 V, 12 V or 24 V. A 5 V SRD relay has about a 70 Ω coil and contacts rated 10 A at 250 V AC.',
    parts: 'SRD-05VDC-SL-C, JQC-3F, reed relays',
    spot: 'A plastic box with five pins: two for the coil, plus COM, NO and NC.',
    test: 'Ohms: the coil reads tens to hundreds of ohms. COM to NC is closed and COM to NO is open. Power the coil and they swap with a click.',
    uses: 'Switching mains loads from a microcontroller, motor reversing, alarms.', alias: 'relay coil contactor srd no nc com changeover' },
  { id: 'reed', name: 'Reed switch', cat: 'em', kind: 'em', sym: 'reed', unit: 'Contact rating', pins: 2, polar: 'No',
    fn: 'Two thin contacts in a glass tube that close when a magnet comes near.',
    values: 'Small glass reeds switch up to about 0.5 A; check the part datasheet.',
    parts: 'Glass reed switch, door sensor modules',
    spot: 'A small glass tube with two metal strips inside.',
    test: 'Continuity: OL normally, close to 0 Ω with a magnet next to it.',
    uses: 'Door and window sensors, float level switches, bicycle speed sensors.', alias: 'magnetic switch reed door sensor' },
  { id: 'motor', name: 'DC motor', cat: 'em', kind: 'em', sym: 'motor', unit: 'Volts, rpm, current', pins: 2, polar: 'Reverse the leads to reverse the direction',
    fn: 'Turns electrical energy into rotation.',
    values: 'Small hobby and BO gear motors run on 3 to 12 V.',
    parts: '130 size DC motor, BO gear motor, N20 gear motor',
    spot: 'A metal can with a shaft and two terminals.',
    test: 'Ohms across the terminals reads a few ohms. Open means a broken winding or brush.',
    uses: 'Robots, fans, pumps, toys.', alias: 'motor dc bo gear rotation' },
  { id: 'speaker', name: 'Loudspeaker', cat: 'em', kind: 'transducer', sym: 'speaker', unit: 'Ohm (Ω) and watt (W)', pins: 2, polar: 'Marked + for phase',
    fn: 'Turns an electrical audio signal into sound.',
    values: '8 Ω at 0.5 W for small boards; 4 Ω and 8 Ω for amplifiers.',
    parts: '8 Ω 0.5 W, 4 Ω 3 W',
    spot: 'A paper or plastic cone with a magnet at the back. The impedance is printed on the magnet.',
    test: 'Ohms reads a little below the rated value, about 6 to 7 Ω for an 8 Ω speaker, with a small click.',
    uses: 'Audio amplifiers, alarms, toys.', alias: 'speaker audio output loudspeaker sound' },
  { id: 'mic', name: 'Electret microphone', cat: 'em', kind: 'transducer', sym: 'mic', unit: 'Sensitivity (dB)', pins: 2, polar: 'Yes: the ground pin joins the case',
    fn: 'Turns sound into a small electrical signal.',
    values: 'Needs a bias supply of a few volts through a 2.2 kΩ to 10 kΩ resistor.',
    parts: '9.7 mm and 6 mm electret capsules',
    spot: 'A small metal can with a cloth top. One pin has tracks to the case: that is ground.',
    test: 'Bias it through a 2.2 kΩ resistor from 5 V and watch the output on a scope while you speak.',
    uses: 'Voice recorders, clap switches, sound sensors.', alias: 'mic microphone electret condenser audio input' },

  // ---------- Power sources and sensors ----------
  { id: 'battery', name: 'Battery', cat: 'power', kind: 'source', sym: 'battery', unit: 'Volt (V) and mAh', pins: 2, polar: 'Yes: + and −',
    fn: 'Stores chemical energy and gives it out as DC.',
    values: 'AA alkaline 1.5 V, 9 V PP3, Li-ion 18650 3.7 V nominal (4.2 V full), lead acid 12 V.',
    parts: 'AA, AAA, 9 V PP3, CR2032 coin, 18650 Li-ion',
    spot: 'The voltage and chemistry are printed on the label.',
    test: 'DC volts range. A reading under load tells you more than a reading with nothing connected.',
    uses: 'Portable circuits, backup supplies, remote sensors.', alias: 'cell battery dc supply li-ion 18650 aa 9v' },
  { id: 'solar', name: 'Solar cell', cat: 'power', kind: 'source', sym: 'solar', unit: 'Volts and watts', pins: 2, polar: 'Yes: + and −',
    fn: 'Turns light straight into DC electricity.',
    values: 'One silicon cell gives about 0.5 to 0.6 V. A 36 cell "12 V" panel reads about 21 V open circuit in sunlight.',
    parts: 'Mini panels 5 V and 6 V, 12 V panels',
    spot: 'Dark blue or black cells with thin silver lines.',
    test: 'DC volts in sunlight. Cover it and the voltage falls.',
    uses: 'Solar chargers, garden lights, remote sensor nodes.', alias: 'photovoltaic pv panel light energy' },
  { id: 'thermocouple', name: 'Thermocouple', cat: 'power', kind: 'transducer', sym: 'thermocouple', unit: 'Microvolts per °C', pins: 2, polar: 'Yes: + and − wires',
    fn: 'Two different metals joined at the tip make a small voltage that rises with temperature.',
    values: 'Type K gives about 41 µV per °C and is used up to about 1200 °C.',
    parts: 'Type K, J and T probes; MAX6675 and MAX31855 interface ICs',
    spot: 'A probe with two wires, colour coded by type.',
    test: 'Ohms reads low across the leads. On the mV range the reading rises when you heat the tip.',
    uses: 'Furnaces, ovens, industrial process plants, engine exhaust.', alias: 'temperature sensor type k j junction' },
  { id: 'phototransistor', name: 'Phototransistor', cat: 'power', kind: 'active', sym: 'phototransistor', unit: 'Current per light level', pins: 2, polar: 'Pins C and E',
    fn: 'A transistor switched by light instead of base current, so it gives a bigger signal than a photodiode.',
    values: 'IR phototransistors in a 5 mm LED style package; paired with an IR LED in the TCRT5000.',
    parts: 'L14G1, PT334, TCRT5000 (sensor pair)',
    spot: 'Looks like a clear or dark LED. The part number or the module tells you.',
    test: 'Ohms from collector to emitter falls when you shine a torch or IR remote on it.',
    uses: 'IR obstacle sensors, line followers, encoders.', alias: 'light sensor optical npn infrared ir tcrt5000' },
];

// ---------- Lookups ----------
export const byId = (id) => ITEMS.find((c) => c.id === id) || null;
export const catOf = (id) => CATS.find((c) => c.id === id) || null;
export const kindOf = (id) => KINDS.find((k) => k.id === id) || null;
export const count = () => ITEMS.length;
export const inCat = (cat) => ITEMS.filter((c) => c.cat === cat);
// The schematic symbol of a component, drawn by the symbols chart engine.
export const symbolOf = (c) => symbolById(c.sym);
export const svg = (c, label = '') => symbolSvg(symbolOf(c), 'iec', label);

// ---------- Search ----------
const norm = (x) => String(x).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[’'`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const HAY = new Map(ITEMS.map((c) => [c.id, ' ' + norm(`${c.name} ${c.alias} ${c.parts} ${catOf(c.cat).short} ${kindOf(c.kind).name} ${c.id}`) + ' ']));
// Every query word must start a word in the name, the search words, the part numbers or the category. Results keep list order.
export function search(q = '', cat = 'all', kind = 'all') {
  const words = norm(q).split(' ').filter(Boolean);
  return ITEMS.filter((c) => (cat === 'all' || c.cat === cat) && (kind === 'all' || c.kind === kind) && words.every((w) => HAY.get(c.id).includes(' ' + w))).map((c) => c.id);
}

// ---------- Hash state: q=<text>&cat=<cat>&kind=<kind>&c=<component id> ----------
export function parseHash(h = '') {
  const p = new URLSearchParams(String(h).replace(/^#/, ''));
  const cat = p.get('cat') || 'all', kind = p.get('kind') || 'all', c = p.get('c') || '';
  return {
    q: (p.get('q') || '').slice(0, 60),
    cat: cat === 'all' || catOf(cat) ? cat : 'all',
    kind: kind === 'all' || kindOf(kind) ? kind : 'all',
    c: byId(c) ? c : '',
  };
}
export function makeHash({ q = '', cat = 'all', kind = 'all', c = '' } = {}) {
  const p = new URLSearchParams();
  if (q) p.set('q', q);
  if (cat !== 'all') p.set('cat', cat);
  if (kind !== 'all') p.set('kind', kind);
  if (c) p.set('c', c);
  return p.toString();
}

// ---------- CSV export of the rows shown ----------
const CSV_COLS = [['Component', 'name'], ['Category', (c) => catOf(c.cat).name], ['Kind', (c) => kindOf(c.kind).name], ['Function', 'fn'],
  ['Common values', 'values'], ['Example parts', 'parts'], ['Unit or rating', 'unit'], ['Terminals', 'pins'], ['Polarity', 'polar'],
  ['How to spot it', 'spot'], ['Multimeter test', 'test'], ['Uses', 'uses']];
const cell = (v) => { const s = String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function toCSV(ids = ITEMS.map((c) => c.id)) {
  const rows = ids.map(byId).filter(Boolean).map((c) => CSV_COLS.map(([, f]) => cell(typeof f === 'function' ? f(c) : c[f])).join(','));
  return [CSV_COLS.map(([h]) => h).join(','), ...rows].join('\r\n') + '\r\n';
}

// ---------- Helpers for the worked examples ----------
// Ceramic capacitor code to picofarads: two digits and a multiplier digit (104 = 10 × 10⁴ pF). 8 and 9 mean × 0.01
// and × 0.1; 7 is not used. One or two digits alone are the value in pF. Anything else returns null.
export function capCode(code) {
  const s = String(code).trim();
  if (/^\d{1,2}$/.test(s)) return Number(s);
  const m = s.match(/^(\d)(\d)(\d)$/);
  if (!m) return null;
  const d = +m[3];
  if (d === 7) return null;
  const mult = d === 8 ? 0.01 : d === 9 ? 0.1 : 10 ** d;
  return Math.round((+m[1] * 10 + +m[2]) * mult * 100) / 100;
}
// Picofarads to a short label in pF, nF or µF.
export function fmtCap(pF) {
  if (!(pF > 0) || !Number.isFinite(pF)) return '';
  const t = (v) => String(Number(v.toPrecision(4)));
  return pF < 1000 ? `${t(pF)} pF` : pF < 1e6 ? `${t(pF / 1000)} nF` : `${t(pF / 1e6)} µF`;
}
// The two values of an E series (E6, E12, E24 or E96) either side of a target, and the nearer one.
export function nearestE(v, series = 'E12') {
  if (!(v > 0) || !Number.isFinite(v) || !SERIES[series]) return null;
  const dec = Math.floor(Math.log10(v) + 1e-12), list = [];
  for (const d of [dec - 1, dec, dec + 1]) for (const x of SERIES[series].list) list.push(Number((x * 10 ** d).toPrecision(6)));
  list.sort((a, b) => a - b);
  const exact = list.find((x) => Math.abs(x - v) <= v * 1e-9);
  if (exact) return { below: exact, above: exact, nearest: exact };
  const above = list.find((x) => x > v), below = [...list].reverse().find((x) => x < v);
  return { below, above, nearest: v - below <= above - v ? below : above };
}
// LED series resistor R = (Vs − Vf) / I, and the current a chosen resistor really gives.
export const ledResistor = (vs, vf, i) => (vs - vf) / i;
export const ledCurrent = (vs, vf, r) => (vs - vf) / r;
// Expected diode mode readings for a good BJT: every probe pair, red lead first.
export function bjtReadings(type = 'npn') {
  const pairs = [['B', 'E'], ['B', 'C'], ['E', 'B'], ['C', 'B'], ['C', 'E'], ['E', 'C']];
  const conducts = (red, black) => (type === 'npn' ? red === 'B' : black === 'B');
  return pairs.map(([red, black]) => ({ red, black, read: conducts(red, black) ? '0.5 to 0.8 V' : 'OL' }));
}
