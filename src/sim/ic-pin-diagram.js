// IC pin diagrams (/tools/ic-pin-diagram/): pin maps of 19 common non logic ICs (timers, op amps, comparators,
// regulators, drivers, a counter, a shift register, an RS-232 driver, an optocoupler and a temperature sensor), each
// taken from the manufacturer datasheet named in `src`, with the key ratings from the same datasheet, search, URL hash
// state and the package drawings (DIP top view, TO-220 and TO-92 front view) drawn as SVG. Plain JS, no DOM, shared with
// the page, the printable chart and scripts/test-sims.mjs. Gate ICs live on /tools/logic-gate-ic-numbers/.

// ---------- Pin types ----------
export const TYPES = {
  pwr: { name: 'Supply', color: '#be123c' },
  gnd: { name: 'Ground', color: '#0f172a' },
  in: { name: 'Input', color: '#2563eb' },
  out: { name: 'Output', color: '#059669' },
  ctl: { name: 'Control or setting', color: '#d97706' },
  nc: { name: 'Not connected', color: '#cbd5e1' },
};

// ---------- Categories ----------
export const CATS = [
  { id: 'timer', name: 'Timers' },
  { id: 'opamp', name: 'Op amps' },
  { id: 'comp', name: 'Comparators' },
  { id: 'reg', name: 'Regulators' },
  { id: 'driver', name: 'Drivers' },
  { id: 'digital', name: 'Counter and shift register' },
  { id: 'misc', name: 'Audio, interface, sensor' },
];
export const catOf = (id) => CATS.find((c) => c.id === id) || null;

// ---------- Packages ----------
// view: how the drawing is seen. DIP: from the top, notch up, pin 1 top left, count down the left and up the right.
// TO-220 and TO-92: from the front (printed face towards you, legs down), pin 1 on the left.
export const PACKAGES = {
  'DIP-6': { pins: 6, kind: 'dip', view: 'Top view' },
  'DIP-8': { pins: 8, kind: 'dip', view: 'Top view' },
  'DIP-14': { pins: 14, kind: 'dip', view: 'Top view' },
  'DIP-16': { pins: 16, kind: 'dip', view: 'Top view' },
  'TO-220': { pins: 3, kind: 'to220', view: 'Front view' },
  'TO-92': { pins: 3, kind: 'to92', view: 'Front view' },
};

// ---------- Datasheet sources ----------
const TI = (p, part) => ({ part: part || p.toUpperCase(), by: 'Texas Instruments', url: `https://www.ti.com/lit/ds/symlink/${p}.pdf` });
const SRC = {
  ne555: TI('ne555', 'NE555'), na556: TI('na556', 'NA556, NE556'), lm741: TI('lm741', 'LM741'), lm358: TI('lm358', 'LM358'),
  lm324: TI('lm324', 'LM324'), tl072: TI('tl072', 'TL072'), lm311: TI('lm111', 'LM111, LM211, LM311'), lm339: TI('lm339', 'LM339'),
  lm7800: TI('lm7800', 'LM340, LM7805'), lm317: TI('lm317', 'LM317'), lm386: TI('lm386', 'LM386'), uln2003a: TI('uln2003a', 'ULN2003A'),
  l293: TI('l293', 'L293, L293D'), hc595: TI('sn74hc595', 'SN74HC595'), max232: TI('max232', 'MAX232'), lm35: TI('lm35', 'LM35'),
  mc7900: { part: 'MC7900 series', by: 'onsemi', url: 'https://www.onsemi.com/pdf/datasheet/mc7900-d.pdf' },
  hef4017: { part: 'HEF4017B', by: 'Nexperia', url: 'https://assets.nexperia.com/documents/data-sheet/HEF4017B.pdf' },
  n35: { part: '4N35', by: 'Vishay', url: 'https://www.vishay.com/docs/81181/4n35.pdf' },
};
// Second sources that settle a detail the first one leaves open.
const MC7800 = { part: 'MC7800 series (tab)', by: 'onsemi', url: 'https://www.onsemi.com/pdf/datasheet/mc7800-d.pdf' };
const ON4N35 = { part: '4N35 (pin order)', by: 'onsemi', url: 'https://www.onsemi.com/pdf/datasheet/4n35-d.pdf' };

// ---------- The ICs ----------
// pins: [name, type, what it does], pin 1 first. Names follow the datasheet pin functions table (a minus sign, not a
// hyphen, in IN−). specs: [label, value] rows taken from the same datasheet.
const P = (rows) => rows.map(([name, type, desc]) => ({ name, type, desc }));
const OPAMP2 = (o1, m1, p1, vn, p2, m2, o2, vp) => P([
  [o1, 'out', 'Output of amplifier 1'], [m1, 'in', 'Inverting input of amplifier 1'], [p1, 'in', 'Non inverting input of amplifier 1'],
  [vn, 'gnd', 'Negative supply, or ground on a single supply'], [p2, 'in', 'Non inverting input of amplifier 2'],
  [m2, 'in', 'Inverting input of amplifier 2'], [o2, 'out', 'Output of amplifier 2'], [vp, 'pwr', 'Positive supply'],
]);

export const ICS = [
  { id: 'ne555', range: '4.5 to 16 V', name: 'NE555', title: '555 timer', cat: 'timer', pkg: 'DIP-8', src: SRC.ne555, aka: '555 lm555 na555 sa555 se555 timer astable monostable oscillator',
    pins: P([
      ['GND', 'gnd', 'Ground'],
      ['TRIG', 'in', 'Trigger. Below 1/3 VCC it starts a timing cycle and sets the output high'],
      ['OUT', 'out', 'Output. Sources or sinks up to 200 mA'],
      ['RESET', 'ctl', 'Active low reset. Tie to VCC when not used'],
      ['CONT', 'ctl', 'Control voltage, sits at 2/3 VCC. Bypass to ground with a small capacitor'],
      ['THRES', 'in', 'Threshold. Above 2/3 VCC it ends the cycle and sets the output low'],
      ['DISCH', 'out', 'Discharge. Open collector that empties the timing capacitor'],
      ['VCC', 'pwr', 'Supply, 4.5 to 16 V'],
    ]),
    specs: [['Supply', '4.5 to 16 V (18 V absolute maximum)'], ['Output current', 'up to 200 mA, source or sink'], ['Astable frequency', 'f ≈ 1.44 / ((RA + 2RB) × C)']],
    note: 'Astable wiring: join pins 2 and 6, put RA from pin 8 to pin 7 and RB from pin 7 to pins 2 and 6, and the timing capacitor from pins 2 and 6 to ground.' },
  { id: 'ne556', range: '4.5 to 16 V', name: 'NE556', title: 'Dual 555 timer', cat: 'timer', pkg: 'DIP-14', src: SRC.na556, aka: '556 na556 sa556 dual timer two 555',
    pins: P([
      ['1DISCH', 'out', 'Timer 1 discharge (open collector)'], ['1THRES', 'in', 'Timer 1 threshold'], ['1CONT', 'ctl', 'Timer 1 control voltage'],
      ['1RESET', 'ctl', 'Timer 1 active low reset'], ['1OUT', 'out', 'Timer 1 output'], ['1TRIG', 'in', 'Timer 1 trigger'], ['GND', 'gnd', 'Ground for both timers'],
      ['2TRIG', 'in', 'Timer 2 trigger'], ['2OUT', 'out', 'Timer 2 output'], ['2RESET', 'ctl', 'Timer 2 active low reset'], ['2CONT', 'ctl', 'Timer 2 control voltage'],
      ['2THRES', 'in', 'Timer 2 threshold'], ['2DISCH', 'out', 'Timer 2 discharge (open collector)'], ['VCC', 'pwr', 'Supply for both timers, 4.5 to 16 V'],
    ]),
    specs: [['Supply', '4.5 to 16 V (18 V absolute maximum)'], ['Inside', 'two independent 555 timers sharing VCC and GND']],
    note: 'The pin numbers do not follow the 555. Timer 1 output is pin 5 here, not pin 3.' },
  { id: 'lm741', range: '±15 V typical (±18 V max for the LM741C)', name: 'LM741', title: 'Single op amp', cat: 'opamp', pkg: 'DIP-8', src: SRC.lm741, aka: '741 ua741 op amp opamp operational amplifier single',
    pins: P([
      ['OFFSET N1', 'ctl', 'Offset null. A pot across pins 1 and 5 trims the offset'], ['IN−', 'in', 'Inverting input'], ['IN+', 'in', 'Non inverting input'],
      ['V−', 'gnd', 'Negative supply'], ['OFFSET N2', 'ctl', 'Offset null, second end'], ['OUTPUT', 'out', 'Output'], ['V+', 'pwr', 'Positive supply'], ['NC', 'nc', 'No connection, leave it floating'],
    ]),
    specs: [['Supply', 'specified at ±15 V'], ['Absolute maximum', '±18 V (LM741C), ±22 V (LM741, LM741A)']],
    note: '' },
  { id: 'lm358', range: '3 to 30 V', name: 'LM358', title: 'Dual op amp, single supply', cat: 'opamp', pkg: 'DIP-8', src: SRC.lm358, aka: '358 lm358n lm2904 dual op amp opamp single supply',
    pins: OPAMP2('OUT1', 'IN1−', 'IN1+', 'V−', 'IN2+', 'IN2−', 'OUT2', 'V+'),
    specs: [['Supply', '3 to 30 V single, or ±1.5 to ±15 V'], ['Absolute maximum', '32 V (±16 V)']],
    note: 'Same pins as the TL072 and most other dual op amps.' },
  { id: 'lm324', range: '3 to 30 V', name: 'LM324', title: 'Quad op amp, single supply', cat: 'opamp', pkg: 'DIP-14', src: SRC.lm324, aka: '324 lm324n lm2902 quad op amp opamp four',
    pins: P([
      ['1OUT', 'out', 'Output of amplifier 1'], ['1IN−', 'in', 'Inverting input 1'], ['1IN+', 'in', 'Non inverting input 1'], ['VCC+', 'pwr', 'Positive supply'],
      ['2IN+', 'in', 'Non inverting input 2'], ['2IN−', 'in', 'Inverting input 2'], ['2OUT', 'out', 'Output of amplifier 2'], ['3OUT', 'out', 'Output of amplifier 3'],
      ['3IN−', 'in', 'Inverting input 3'], ['3IN+', 'in', 'Non inverting input 3'], ['VCC−', 'gnd', 'Negative supply, or ground'], ['4IN+', 'in', 'Non inverting input 4'],
      ['4IN−', 'in', 'Inverting input 4'], ['4OUT', 'out', 'Output of amplifier 4'],
    ]),
    specs: [['Supply', '3 to 30 V'], ['Absolute maximum', '32 V']],
    note: 'Power goes in on pin 4 and ground on pin 11, not on the corner pins as on logic chips.' },
  { id: 'tl072', range: '4.5 to 40 V (TL072H), keep within ±18 V', name: 'TL072', title: 'Dual JFET input op amp', cat: 'opamp', pkg: 'DIP-8', src: SRC.tl072, aka: '072 tl072cp tl082 jfet fet low noise audio dual op amp opamp',
    pins: OPAMP2('1OUT', '1IN−', '1IN+', 'VCC−', '2IN+', '2IN−', '2OUT', 'VCC+'),
    specs: [['Supply', '4.5 to 40 V total (±2.25 to ±20 V) for the TL072H'], ['Safe limit', 'the datasheet warns that above 36 V (±18 V) can damage the device']],
    note: 'Same pins as the LM358 and most other dual op amps.' },
  { id: 'lm311', range: '3.5 to 30 V', name: 'LM311', title: 'Single comparator', cat: 'comp', pkg: 'DIP-8', src: SRC.lm311, aka: '311 lm311n comparator open collector strobe',
    pins: P([
      ['EMIT OUT', 'out', 'Emitter of the output transistor, kept apart from VCC−'], ['IN+', 'in', 'Non inverting input'], ['IN−', 'in', 'Inverting input'],
      ['VCC−', 'gnd', 'Negative supply, or ground'], ['BALANCE', 'ctl', 'Offset balance'], ['BAL/STRB', 'ctl', 'Balance and strobe'],
      ['COL OUT', 'out', 'Open collector output. Needs a pull up resistor'], ['VCC+', 'pwr', 'Positive supply'],
    ]),
    specs: [['Supply', '3.5 to 30 V, also runs from a single 5 V'], ['Absolute maximum', '36 V between VCC+ and VCC−'], ['Output', 'open collector, 40 V maximum on the LM311']],
    note: 'The pin order is not the 741 order. Pin 2 is the non inverting input here.' },
  { id: 'lm339', range: '2 to 30 V', name: 'LM339', title: 'Quad comparator', cat: 'comp', pkg: 'DIP-14', src: SRC.lm339, aka: '339 lm339n lm2901 quad comparator open collector four',
    pins: P([
      ['OUT1', 'out', 'Output of the comparator on pins 6 and 7 (open collector)'], ['OUT2', 'out', 'Output of the comparator on pins 4 and 5 (open collector)'], ['VCC', 'pwr', 'Positive supply'],
      ['IN2−', 'in', 'Inverting input, pairs with pin 2'], ['IN2+', 'in', 'Non inverting input, pairs with pin 2'], ['IN1−', 'in', 'Inverting input, pairs with pin 1'],
      ['IN1+', 'in', 'Non inverting input, pairs with pin 1'], ['IN3−', 'in', 'Inverting input 3'], ['IN3+', 'in', 'Non inverting input 3'], ['IN4−', 'in', 'Inverting input 4'],
      ['IN4+', 'in', 'Non inverting input 4'], ['GND', 'gnd', 'Ground (negative supply)'], ['OUT4', 'out', 'Output 4 (open collector)'], ['OUT3', 'out', 'Output 3 (open collector)'],
    ]),
    specs: [['Supply', '2 to 30 V (LM339B: 2 to 36 V)'], ['Absolute maximum', '36 V (LM339B: 38 V)'], ['Outputs', 'open collector, each needs a pull up resistor']],
    note: 'Supply on pin 3 and ground on pin 12. TI notes that some makers swap the names of channels 1 and 2, but the pairs stay: pin 2 goes with pins 4 and 5, pin 1 with pins 6 and 7.' },
  { id: 'lm7805', range: 'input 7.5 to 20 V (35 V max)', name: '7805', title: '+5 V fixed regulator', cat: 'reg', pkg: 'TO-220', src: SRC.lm7800, src2: MC7800, aka: 'lm7805 l7805 mc7805 78xx 7812 7809 regulator positive fixed 5v',
    pins: P([['INPUT', 'pwr', 'Unregulated input'], ['GND', 'gnd', 'Ground. The metal tab is ground too'], ['OUTPUT', 'out', 'Regulated +5 V output']]),
    specs: [['Output current', '1.5 A with a heatsink'], ['Input', '7.5 to 20 V in the line regulation test, 35 V absolute maximum'], ['Dropout', '2 V typical at 1 A'], ['Capacitors', '0.22 µF on the input, 0.1 µF on the output']],
    tab: 'GND', note: 'The LM7812 and LM7815 in the same datasheet use the same three pins.' },
  { id: 'mc7905', range: 'input down to −35 V', name: '7905', title: '−5 V fixed regulator', cat: 'reg', pkg: 'TO-220', src: SRC.mc7900, aka: 'lm7905 l7905 mc7905 79xx 7912 negative regulator fixed',
    pins: P([['GND', 'gnd', 'Ground'], ['INPUT', 'pwr', 'Negative unregulated input. The metal tab is the input'], ['OUTPUT', 'out', 'Regulated −5 V output']]),
    specs: [['Output current', 'above 1.0 A with a good heatsink'], ['Input', 'down to −35 V absolute maximum'], ['Capacitors', '0.33 µF on the input, 1.0 µF on the output']],
    tab: 'INPUT', note: 'Pins 1 and 2 are the other way round from the 7805, and the tab carries the input voltage.' },
  { id: 'lm317', range: 'input 3 to 40 V above the output', name: 'LM317', title: 'Adjustable regulator', cat: 'reg', pkg: 'TO-220', src: SRC.lm317, aka: '317 lm317t adjustable variable regulator positive',
    pins: P([['ADJUST', 'ctl', 'Adjust. Connect to the R1 and R2 divider'], ['OUTPUT', 'out', 'Regulated output. The metal tab is the output'], ['INPUT', 'pwr', 'Unregulated input']]),
    specs: [['Output', '1.25 to 37 V, up to 1.5 A'], ['Input minus output', '3 V minimum, 40 V maximum'], ['Output voltage', 'VO = 1.25 V × (1 + R2 / R1) + IADJ × R2'], ['Usual R1', '240 Ω from OUTPUT to ADJUST']],
    tab: 'OUTPUT', note: 'The pin order is not the 7805 order: ADJUST is pin 1 and INPUT is pin 3.' },
  { id: 'lm386', range: '4 to 12 V', name: 'LM386', title: 'Audio power amplifier', cat: 'misc', pkg: 'DIP-8', src: SRC.lm386, aka: '386 lm386n audio amplifier speaker power amp',
    pins: P([
      ['GAIN', 'ctl', 'Gain setting. Open: gain 20. 10 µF to pin 8: gain 200'], ['−INPUT', 'in', 'Inverting input'], ['+INPUT', 'in', 'Non inverting input'], ['GND', 'gnd', 'Ground'],
      ['VOUT', 'out', 'Output to the speaker'], ['VS', 'pwr', 'Supply'], ['BYPASS', 'ctl', 'Bypass decoupling'], ['GAIN', 'ctl', 'Gain setting, second end'],
    ]),
    specs: [['Supply', '4 to 12 V (LM386N-4: 5 to 18 V)'], ['Gain', '20 (26 dB) with pins 1 and 8 open, 200 (46 dB) with 10 µF across them']],
    note: '' },
  { id: 'uln2003', range: 'loads up to 50 V', name: 'ULN2003A', title: '7 channel Darlington driver', cat: 'driver', pkg: 'DIP-16', src: SRC.uln2003a, aka: 'uln2003 2003 uln darlington array relay stepper driver sink',
    pins: P([
      ['1B', 'in', 'Input 1'], ['2B', 'in', 'Input 2'], ['3B', 'in', 'Input 3'], ['4B', 'in', 'Input 4'], ['5B', 'in', 'Input 5'], ['6B', 'in', 'Input 6'], ['7B', 'in', 'Input 7'],
      ['E', 'gnd', 'Common emitter. Tie to ground'], ['COM', 'pwr', 'Common of the flyback diodes. Tie to the load supply for relays and motors'],
      ['7C', 'out', 'Output 7 (sinks current)'], ['6C', 'out', 'Output 6'], ['5C', 'out', 'Output 5'], ['4C', 'out', 'Output 4'], ['3C', 'out', 'Output 3'], ['2C', 'out', 'Output 2'], ['1C', 'out', 'Output 1'],
    ]),
    specs: [['Outputs', '50 V, 500 mA per channel, sinking'], ['Inputs', '2.7 kΩ base resistor inside, works from 5 V TTL or CMOS']],
    note: 'Each input sits straight across from its output: pin 1 drives pin 16.' },
  { id: 'l293d', range: 'VCC1 4.5 to 7 V, VCC2 up to 36 V', name: 'L293D', title: 'Dual H bridge motor driver', cat: 'driver', pkg: 'DIP-16', src: SRC.l293, aka: 'l293 293 motor driver h bridge dc motor stepper',
    pins: P([
      ['1,2EN', 'ctl', 'Enable for drivers 1 and 2 (high = on)'], ['1A', 'in', 'Input 1'], ['1Y', 'out', 'Output 1 to the motor'], ['GND', 'gnd', 'Ground and heat sink'],
      ['GND', 'gnd', 'Ground and heat sink'], ['2Y', 'out', 'Output 2 to the motor'], ['2A', 'in', 'Input 2'], ['VCC2', 'pwr', 'Motor supply, from VCC1 up to 36 V'],
      ['3,4EN', 'ctl', 'Enable for drivers 3 and 4 (high = on)'], ['3A', 'in', 'Input 3'], ['3Y', 'out', 'Output 3 to the motor'], ['GND', 'gnd', 'Ground and heat sink'],
      ['GND', 'gnd', 'Ground and heat sink'], ['4Y', 'out', 'Output 4 to the motor'], ['4A', 'in', 'Input 4'], ['VCC1', 'pwr', 'Logic supply, 4.5 to 7 V'],
    ]),
    specs: [['Logic supply VCC1', '4.5 to 7 V'], ['Motor supply VCC2', 'VCC1 to 36 V'], ['Current', '600 mA per channel, 1.2 A peak (L293: 1 A)'], ['Diodes', 'clamp diodes built in on the L293D']],
    note: 'Pin 8 is the motor supply and pin 16 the 5 V logic supply. All four middle pins are ground.' },
  { id: 'cd4017', range: '3 to 15 V', name: 'CD4017', title: 'Decade counter, 10 outputs', cat: 'digital', pkg: 'DIP-16', src: SRC.hef4017, aka: '4017 hef4017 cd4017be johnson decade counter led chaser',
    pins: P([
      ['Q5', 'out', 'Decoded output 5'], ['Q1', 'out', 'Decoded output 1'], ['Q0', 'out', 'Decoded output 0 (high after reset)'], ['Q2', 'out', 'Decoded output 2'],
      ['Q6', 'out', 'Decoded output 6'], ['Q7', 'out', 'Decoded output 7'], ['Q3', 'out', 'Decoded output 3'], ['VSS', 'gnd', 'Ground'],
      ['Q8', 'out', 'Decoded output 8'], ['Q4', 'out', 'Decoded output 4'], ['Q9', 'out', 'Decoded output 9'], ['Q5-9', 'out', 'Carry out, low while Q5 to Q9 are active'],
      ['CP1', 'ctl', 'Clock inhibit. Hold low to count on pin 14'], ['CP0', 'in', 'Clock. Counts on the rising edge'], ['MR', 'ctl', 'Reset. High sends the count back to Q0'], ['VDD', 'pwr', 'Supply'],
    ]),
    specs: [['Supply', '3 to 15 V (HEF4017B), 18 V absolute maximum'], ['Counting', 'one step per rising edge on pin 14 while pin 13 is low']],
    note: 'The outputs are not in order around the chip. Q0 is pin 3, Q1 pin 2, Q2 pin 4.' },
  { id: 'hc595', range: '2 to 6 V', name: '74HC595', title: '8 bit shift register with latch', cat: 'digital', pkg: 'DIP-16', src: SRC.hc595, aka: '595 sn74hc595 shift register serial to parallel latch led arduino',
    pins: P([
      ['QB', 'out', 'Parallel output B'], ['QC', 'out', 'Parallel output C'], ['QD', 'out', 'Parallel output D'], ['QE', 'out', 'Parallel output E'], ['QF', 'out', 'Parallel output F'],
      ['QG', 'out', 'Parallel output G'], ['QH', 'out', 'Parallel output H'], ['GND', 'gnd', 'Ground'], ["QH'", 'out', 'Serial out, to SER of the next chip'],
      ['SRCLR', 'ctl', 'Shift register clear, active low. Tie high'], ['SRCLK', 'in', 'Shift register clock'], ['RCLK', 'in', 'Storage register (latch) clock'],
      ['OE', 'ctl', 'Output enable, active low. Tie low'], ['SER', 'in', 'Serial data in'], ['QA', 'out', 'Parallel output A'], ['VCC', 'pwr', 'Supply, 2 to 6 V'],
    ]),
    specs: [['Supply', '2 to 6 V'], ['Output current', '±35 mA per pin, ±70 mA through VCC or GND in total']],
    note: 'QA is on pin 15, on the other side from QB to QH.' },
  { id: 'max232', range: '4.5 to 5.5 V', name: 'MAX232', title: 'RS-232 driver and receiver', cat: 'misc', pkg: 'DIP-16', src: SRC.max232, aka: '232 max232n rs232 serial uart ttl level converter',
    pins: P([
      ['C1+', 'ctl', 'Charge pump capacitor C1, positive end'], ['VS+', 'ctl', 'Positive charge pump output, to a storage capacitor only'], ['C1−', 'ctl', 'Capacitor C1, negative end'],
      ['C2+', 'ctl', 'Capacitor C2, positive end'], ['C2−', 'ctl', 'Capacitor C2, negative end'], ['VS−', 'ctl', 'Negative charge pump output, to a storage capacitor only'],
      ['T2OUT', 'out', 'RS-232 output of driver 2'], ['R2IN', 'in', 'RS-232 input of receiver 2'], ['R2OUT', 'out', 'Logic output of receiver 2, to the UART'],
      ['T2IN', 'in', 'Logic input of driver 2, from the UART'], ['T1IN', 'in', 'Logic input of driver 1, from the UART'], ['R1OUT', 'out', 'Logic output of receiver 1, to the UART'],
      ['R1IN', 'in', 'RS-232 input of receiver 1'], ['T1OUT', 'out', 'RS-232 output of driver 1'], ['GND', 'gnd', 'Ground'], ['VCC', 'pwr', 'Supply, 5 V'],
    ]),
    specs: [['Supply', '4.5 to 5.5 V'], ['Capacitors', 'four 1 µF charge pump capacitors'], ['Speed', 'up to 120 kbit/s']],
    note: 'Pins 2 and 6 are charge pump outputs. They only feed their storage capacitors.' },
  { id: '4n35', range: 'no supply pin', name: '4N35', title: 'Optocoupler, phototransistor output', cat: 'misc', pkg: 'DIP-6', src: SRC.n35, src2: ON4N35, aka: 'opto optocoupler optoisolator isolator phototransistor 4n25 4n36',
    pins: P([
      ['A', 'in', 'LED anode'], ['K', 'in', 'LED cathode'], ['NC', 'nc', 'No connection'],
      ['E', 'out', 'Phototransistor emitter'], ['C', 'out', 'Phototransistor collector'], ['B', 'ctl', 'Phototransistor base'],
    ]),
    specs: [['Isolation', '5000 V rms'], ['LED current', '50 mA absolute maximum'], ['CTR', '100 % minimum at IF = 10 mA, VCE = 10 V']],
    note: 'There is no supply pin. The LED side and the transistor side are separate circuits.' },
  { id: 'lm35', range: '4 to 30 V', name: 'LM35', title: 'Temperature sensor, 10 mV/°C', cat: 'misc', pkg: 'TO-92', src: SRC.lm35, aka: 'lm35dz temperature sensor celsius analog thermometer',
    pins: P([['+VS', 'pwr', 'Supply, 4 to 30 V'], ['VOUT', 'out', 'Output, 10 mV per °C'], ['GND', 'gnd', 'Ground']]),
    specs: [['Supply', '4 to 30 V'], ['Output', '10 mV/°C, 0 mV at 0 °C'], ['Accuracy', '0.5 °C at 25 °C'], ['Range', '−55 to 150 °C']],
    note: 'TI draws it from below. Seen from the flat face with the legs down, +VS is on the left.' },
];
for (const ic of ICS) { ic.n = ic.pins.length; ic.view = PACKAGES[ic.pkg].view; }
export const icById = (id) => ICS.find((c) => c.id === String(id || '').toLowerCase()) || null;
// Pin numbers of a given type, for example the supply or ground pins.
export const pinsOfType = (ic, type) => ic.pins.map((p, i) => (p.type === type ? i + 1 : 0)).filter(Boolean);
export const pinName = (ic, n) => (ic.pins[n - 1] ? ic.pins[n - 1].name : '');

// ---------- Worked examples ----------
// 555 astable (NE555 datasheet): f ≈ 1.44 / ((RA + 2RB) C), high time 0.693 (RA + RB) C, low time 0.693 RB C.
export function astable555(RA, RB, C) {
  if (!(RA > 0 && RB > 0 && C > 0)) return null;
  const tH = 0.693 * (RA + RB) * C, tL = 0.693 * RB * C;
  return { f: 1.44 / ((RA + 2 * RB) * C), tH, tL, T: tH + tL, duty: (RA + RB) / (RA + 2 * RB) };
}
// LM317 output with IADJ left out (it adds about IADJ × R2).
export function lm317Vout(R1, R2, Vref = 1.25) {
  if (!(R1 > 0 && R2 >= 0)) return null;
  return Vref * (1 + R2 / R1);
}
// LM35 output in volts for a temperature in °C.
export const lm35Vout = (t) => 0.01 * t;

// ---------- Search, filters and hash ----------
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const HAY = new Map(ICS.map((c) => [c.id, ' ' + norm(`${c.id} ${c.name} ${c.title} ${c.aka} ${catOf(c.cat).name} ${c.pkg}`) + ' ']));
// Squash a typed part number: "LM 555", "NE555P", "SN74HC595N", "CD4017BE" all reach their IC.
const squash = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
// Part number tokens of an IC (words with a digit), for example ne555, 555, lm555.
const TOKENS = new Map(ICS.map((c) => [c.id, HAY.get(c.id).split(' ').filter((t) => /\d/.test(t) && t.length >= 3)]));
// Best part number match for a squashed query: an exact token first, else the longest token the query starts with
// (so NE555P finds the NE555 and LM358N the LM358, never the LM35).
function partMatch(sq) {
  if (!/\d/.test(sq) || sq.length < 3) return [];
  const exact = ICS.filter((c) => TOKENS.get(c.id).includes(sq));
  if (exact.length) return exact;
  let best = 0, hit = [];
  for (const c of ICS) for (const t of TOKENS.get(c.id)) if (sq.startsWith(t) && t.length >= best) { if (t.length > best) hit = []; best = t.length; hit.push(c); }
  return [...new Set(hit)];
}
export function search(q = '', cat = 'all') {
  const words = norm(q).split(' ').filter(Boolean), sq = squash(q);
  const byPart = partMatch(sq);
  const out = ICS.filter((c) => (cat === 'all' || c.cat === cat) && (!words.length || words.every((w) => HAY.get(c.id).includes(' ' + w)) || byPart.includes(c)));
  const pick = byPart.find((c) => out.includes(c) && (squash(c.name) === sq || c.id === sq || TOKENS.get(c.id).includes(sq) || sq.startsWith(squash(c.name)))) || byPart.find((c) => out.includes(c));
  return { ids: out.map((c) => c.id), ic: pick ? pick.id : out.length === 1 ? out[0].id : '' };
}
const CAT_IDS = ['all', ...CATS.map((c) => c.id)];
export function parseHash(h = '') {
  const p = new URLSearchParams(String(h).replace(/^#/, ''));
  const cat = p.get('cat') || 'all', ic = (p.get('ic') || '').toLowerCase();
  return { q: (p.get('q') || '').slice(0, 40), cat: CAT_IDS.includes(cat) ? cat : 'all', ic: icById(ic) ? ic : '' };
}
export function makeHash({ q = '', cat = 'all', ic = '' } = {}) {
  const p = new URLSearchParams();
  if (q) p.set('q', q);
  if (cat !== 'all') p.set('cat', cat);
  if (ic) p.set('ic', ic);
  return p.toString();
}

// ---------- Drawings ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const FONT = 'Arial, Helvetica, sans-serif';
// DIP geometry: body from x 150 to 290, pins every 34 px from y = 56.
export const DIP = { W: 440, bx: 150, bw: 140, y0: 56, pitch: 34, stub: 22 };
export const dipPinPos = (ic, n) => {
  const half = ic.n / 2, left = n <= half, k = left ? n - 1 : ic.n - n;
  return { x: left ? DIP.bx : DIP.bx + DIP.bw, y: DIP.y0 + k * DIP.pitch, left };
};
export const dipHeight = (ic) => DIP.y0 + (ic.n / 2 - 1) * DIP.pitch + 44;

function dip(ic) {
  const { W, bx, bw, y0, pitch, stub } = DIP, H = dipHeight(ic), top = y0 - 26, bot = y0 + (ic.n / 2 - 1) * pitch + 26;
  let s = `<rect x="${bx}" y="${top}" width="${bw}" height="${bot - top}" rx="8" fill="#f8fafc" stroke="#0f172a" stroke-width="2"/>`;
  s += `<path d="M${bx + bw / 2 - 14} ${top}A14 14 0 0 0 ${bx + bw / 2 + 14} ${top}" fill="#e2e8f0" stroke="#0f172a" stroke-width="2"/>`;
  s += `<circle cx="${bx + 30}" cy="${top + 12}" r="4.5" fill="#0f172a"/>`;
  for (let n = 1; n <= ic.n; n++) {
    const { x, y, left } = dipPinPos(ic, n), p = ic.pins[n - 1], c = TYPES[p.type].color;
    const sx = left ? x - stub : x;
    s += `<rect x="${sx}" y="${y - 7}" width="${stub}" height="14" fill="${c}" stroke="#0f172a" stroke-width="1.2"/>`;
    s += `<text x="${left ? x + 8 : x - 8}" y="${y + 5}" font-family="${FONT}" font-size="13" font-weight="700" text-anchor="${left ? 'start' : 'end'}" fill="#0f172a">${n}</text>`;
    s += `<text x="${left ? sx - 8 : sx + stub + 8}" y="${y + 5}" font-family="${FONT}" font-size="14" text-anchor="${left ? 'end' : 'start'}" fill="${p.type === 'nc' ? '#64748b' : p.type === 'pwr' ? '#be123c' : '#0f172a'}" font-weight="${p.type === 'pwr' || p.type === 'gnd' ? 700 : 400}">${esc(p.name)}</text>`;
  }
  const cy = (top + bot) / 2;
  s += `<text x="${bx + bw / 2}" y="${cy}" font-family="${FONT}" font-size="15" font-weight="700" text-anchor="middle" fill="#475569">${esc(ic.name)}</text>`;
  s += `<text x="${bx + bw / 2}" y="${cy + 20}" font-family="${FONT}" font-size="12" text-anchor="middle" fill="#64748b">${esc(ic.pkg)}</text>`;
  return { s, W, H };
}

// TO-220 and TO-92 front view: legs at x = 140, 210, 280.
export const LEG_X = [140, 210, 280];
function threeLeg(ic) {
  const W = 420, H = 300, to220 = ic.pkg === 'TO-220';
  let s = '';
  const bodyTop = to220 ? 96 : 40, bodyBot = 168;
  if (to220) {
    // Metal tab with its mounting hole above the plastic body.
    s += `<path d="M120 22H300V${bodyTop}H120Z" fill="#cbd5e1" stroke="#0f172a" stroke-width="2"/>`;
    s += `<circle cx="210" cy="56" r="15" fill="#fff" stroke="#0f172a" stroke-width="2"/>`;
    s += `<text x="312" y="50" font-family="${FONT}" font-size="12" fill="#475569">Tab = ${esc(ic.tab)}</text>`;
    s += `<rect x="116" y="${bodyTop}" width="188" height="${bodyBot - bodyTop}" rx="4" fill="#334155" stroke="#0f172a" stroke-width="2"/>`;
  } else {
    s += `<path d="M150 ${bodyBot}V${bodyTop + 50}A60 50 0 0 1 270 ${bodyTop + 50}V${bodyBot}Z" fill="#334155" stroke="#0f172a" stroke-width="2"/>`;
    s += `<text x="262" y="${bodyTop + 2}" font-family="${FONT}" font-size="12" fill="#475569">flat face towards you</text>`;
  }
  s += `<text x="210" y="${bodyBot - 30}" font-family="${FONT}" font-size="17" font-weight="700" text-anchor="middle" fill="#f8fafc">${esc(ic.name)}</text>`;
  ic.pins.forEach((p, i) => {
    const x = LEG_X[i], c = TYPES[p.type].color;
    s += `<rect x="${x - 6}" y="${bodyBot}" width="12" height="66" fill="${c}" stroke="#0f172a" stroke-width="1.2"/>`;
    s += `<text x="${x}" y="${bodyBot + 88}" font-family="${FONT}" font-size="14" font-weight="700" text-anchor="middle" fill="#0f172a">${i + 1}</text>`;
    s += `<text x="${x}" y="${bodyBot + 108}" font-family="${FONT}" font-size="14" text-anchor="middle" fill="${p.type === 'pwr' ? '#be123c' : '#0f172a'}" font-weight="${p.type === 'pwr' || p.type === 'gnd' ? 700 : 400}">${esc(p.name)}</text>`;
  });
  return { s, W, H };
}

// The full pin diagram as an SVG string.
export function svg(ic) {
  const { s, W, H } = PACKAGES[ic.pkg].kind === 'dip' ? dip(ic) : threeLeg(ic);
  const label = `${ic.name} ${ic.title} pin diagram, ${ic.pkg}, ${ic.view.toLowerCase()}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title>${s}</svg>`;
}
