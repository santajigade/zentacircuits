// Free Tools section. The menu, the /tools/ hub, the sitemap and the tool pages all read this file.
// A tool goes live at 6:00 AM IST on its `live` date (the site rebuilds at 06:00, 12:00 and 18:00 IST).
// Each live tool needs a page at src/tool-pages/<slug>.astro. Planned items sit in PLANNED and show as "Soon" until live.
import { IS_PREVIEW } from './site';

export type Group = 'simulators' | 'solvers' | 'downloads' | 'practice';
export type Fmt = 'PDF' | 'DOCX' | 'XLSX' | 'PDF+XLSX';
export type Tool = { slug: string; name: string; short: string; sub: string; blurb: string; group: Group; live: string; icon: string; fmt?: Fmt };

export const GROUPS: { id: Group; name: string; all: string }[] = [
  { id: 'simulators', name: 'Simulators', all: 'All simulators' },
  { id: 'solvers', name: 'Solvers', all: 'All solvers' },
  { id: 'downloads', name: 'Downloads', all: 'All downloads' },
  { id: 'practice', name: 'Practice', all: 'All practice' },
];

export const TOOLS: Tool[] = [
  // Circuit simulator: built in stages, hidden (live date far ahead) until every stage passes. Visible in PREVIEW builds.
  { slug: 'circuit-simulator', name: 'Circuit Simulator', short: 'Circuit simulator', sub: 'Draw, run, watch current flow', group: 'simulators', live: '2026-12-09T16:30:00+05:30',
    blurb: 'Draw any circuit with real parts, press Run and read every voltage and current. Checked against ngspice.',
    icon: 'M3 12h4l2-5 3 10 3-10 2 5h4' },
  { slug: 'truth-table-generator', name: 'Truth Table Generator', short: 'Truth table generator', sub: 'Any Boolean expression', group: 'solvers', live: '2026-12-03T06:00:00+05:30',
    blurb: 'Type any Boolean expression and get the full truth table with step columns, minterms and a CSV download.',
    icon: 'M4 5h16v14H4zM4 10h16M10 5v14' },
  { slug: 'boolean-algebra-calculator', name: 'Boolean Algebra Calculator', short: 'Boolean algebra calculator', sub: 'Step by step working', group: 'solvers', live: '2026-12-03T06:00:00+05:30',
    blurb: 'Simplify an expression to its minimal SOP and POS, with the Quine McCluskey working, NAND and NOR forms.',
    icon: 'M5 7h6M8 4v6M14 17h6M5 17l5 0M15 5l4 4M19 5l-4 4' },
  { slug: 'k-map-calculator', name: 'K Map Calculator', short: 'K map calculator', sub: '2 to 5 variables', group: 'solvers', live: '2026-12-03T06:00:00+05:30',
    blurb: 'Click cells or paste minterms for 2 to 5 variables and see every group drawn on the Karnaugh map.',
    icon: 'M4 4h16v16H4zM12 4v16M4 12h16' },
  { slug: 'electronics-formulas', name: 'Electronics Formula Sheet', short: 'Electronics formula sheet', sub: 'Basics to power electronics', group: 'downloads', live: '2026-12-04T00:00:00+05:30', fmt: 'PDF',
    blurb: 'Over 60 formulas in seven units, searchable and typeset, with worked examples, calculator links and a free PDF.',
    icon: 'M6 3h9l4 4v14H6zM14 3v5h5M9 12h6M9 16h4' },
  { slug: 'control-systems-mcq', name: 'Control Systems MCQ', short: 'Control systems MCQ', sub: 'Scored quiz with explanations', group: 'practice', live: '2026-12-04T00:00:00+05:30',
    blurb: '49 questions from transfer functions to state space, scored in your browser with the working for every answer.',
    icon: 'M10 6h10M10 12h10M10 18h10M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17' },
  { slug: 'electronic-symbols', name: 'Electronic Symbols Chart', short: 'Electronic symbols chart', sub: '104 symbols, IEC and ANSI', group: 'downloads', live: '2026-12-05T00:00:00+05:30', fmt: 'PDF',
    blurb: '104 schematic symbols, searchable, with IEC and ANSI drawings side by side, SVG downloads and a free PDF chart.',
    icon: 'M2 12h4l1.5-4 3 8 3-8 3 8 1.5-4h4' },
  { slug: 'final-year-projects-for-ece', name: 'Final Year Projects for ECE', short: 'Final year projects for ECE', sub: 'With block diagrams and parts', group: 'practice', live: '2026-12-05T00:00:00+05:30',
    blurb: '25 buildable projects with block diagrams, real parts lists, rough costs and the working, filtered by difficulty and domain.',
    icon: 'M8 8h8v8H8zM10 4v4M14 4v4M10 16v4M14 16v4M4 10h4M4 14h4M16 10h4M16 14h4' },
  { slug: 'resistor-color-code-chart', name: 'Resistor Color Code Chart', short: 'Resistor colour code chart', sub: 'Printable 4, 5, 6 band', group: 'downloads', live: '2026-12-06T00:00:00+05:30', fmt: 'PDF',
    blurb: 'Every colour with its digit, multiplier, tolerance and tempco, 4, 5 and 6 band layouts and 73 common values drawn as real resistors.',
    icon: 'M2 12h4M18 12h4M6 8h12v8H6zM9 8v8M12 8v8M16 8v8' },
  { slug: 'basic-electronics-interview-questions', name: 'Basic Electronics Interview Questions', short: 'Electronics interview questions', sub: 'For freshers and engineers', group: 'practice', live: '2026-12-06T00:00:00+05:30',
    blurb: '54 questions in six units, from Ohm\'s law to op amps and bench work, each with a checked model answer.',
    icon: 'M4 4h16v12H10l-4 4v-4H4zM9.5 8.5a2.5 2.5 0 1 1 3.3 2.4c-.5.2-.8.6-.8 1.1M12 13.8v.2' },
  { slug: 'logic-gate-ic-numbers', name: 'Logic Gate IC Numbers', short: 'Logic gate IC numbers', sub: '74xx and 4000 series list', group: 'downloads', live: '2026-12-07T00:00:00+05:30', fmt: 'PDF',
    blurb: 'The IC number for every gate in the 74xx and 4000 series, 25 checked pin diagrams, truth tables and a free PDF.',
    icon: 'M7 3h10v18H7zM4 6h3M4 10h3M4 14h3M4 18h3M17 6h3M17 10h3M17 14h3M17 18h3M10 3a2 2 0 0 0 4 0' },
  { slug: 'digital-electronics-viva-questions', name: 'Digital Electronics Viva Questions', short: 'Digital electronics viva', sub: 'Questions with answers', group: 'practice', live: '2026-12-07T00:00:00+05:30',
    blurb: '77 viva questions in six units, from number systems and K maps to flip flops, counters and logic families, each with a checked answer.',
    icon: 'M4 8h5a4 4 0 0 1 0 8H4zM2 10h2M2 14h2M13 12h3M16 6h5M16 18h5M16 6v12' },
  { slug: 'internship-report-format', name: 'Internship Report Format', short: 'Internship report format', sub: 'For ECE and EEE, editable', group: 'downloads', live: '2026-12-08T00:00:00+05:30', fmt: 'DOCX',
    blurb: 'An editable Word template with all 16 sections, electronics examples, and a tool that fills your cover page and certificates.',
    icon: 'M6 3h9l4 4v14H6zM14 3v5h5M9 11h7M9 14h7M9 17h4' },
  { slug: 'embedded-systems-interview-questions', name: 'Embedded Systems Interview Questions', short: 'Embedded systems interview', sub: 'Questions with C code', group: 'practice', live: '2026-12-08T00:00:00+05:30',
    blurb: '56 interview questions in six units, from volatile and bit masks to timers, I2C, CAN and RTOS, with C snippets and checked numbers.',
    icon: 'M7 7h10v10H7zM9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4M11 10l-2 2 2 2M13 10l2 2-2 2' },
  { slug: 'electronic-components-list', name: 'Electronic Components List', short: 'Electronic components list', sub: '40 parts, values and tests', group: 'downloads', live: '2026-12-09T00:00:00+05:30', fmt: 'PDF',
    blurb: '40 common components with symbol, function, real values, part numbers, a multimeter test for each, search, CSV and a free PDF.',
    icon: 'M2 12h5M7 7v10M10 7v10M10 12h4M14 7l6 5-6 5zM20 7v10M20 12h2' },
  { slug: '8051-pin-diagram', name: '8051 Pin Diagram', short: '8051 pin diagram', sub: '40 pin DIP, every port function', group: 'downloads', live: '2026-12-10T00:00:00+05:30', fmt: 'PDF',
    blurb: 'All 40 pins of the 8051 from the AT89S52 datasheet: ports, alternate functions, crystal and reset circuit, timing and a free PDF.',
    icon: 'M8 3h8v18H8zM5 6h3M5 10h3M5 14h3M5 18h3M16 6h3M16 10h3M16 14h3M16 18h3M11 3a1 1 0 0 0 2 0' },
  { slug: 'ic-pin-diagram', name: 'IC Pin Diagrams', short: 'IC pin diagrams', sub: '555, 741, 7805, LM317 and more', group: 'downloads', live: '2026-12-09T00:00:00+05:30', fmt: 'PDF',
    blurb: 'Pinouts of 19 common ICs from timers to motor drivers, every pin explained, key ratings from the datasheets and a free PDF.',
    icon: 'M8 4h8v16H8zM5 7h3M5 11h3M5 15h3M16 7h3M16 11h3M16 15h3M11 4a1 1 0 0 0 2 0' },
  { slug: 'esp32-pinout', name: 'ESP32 Pinout', short: 'ESP32 pinout', sub: 'DevKitC GPIO, ADC, safe pins', group: 'downloads', live: '2026-12-10T00:00:00+05:30', fmt: 'PDF',
    blurb: 'Both DevKitC V4 headers from Espressif docs: ADC1 and ADC2, touch, strapping and input only pins, a pin picker and a free PDF.',
    icon: 'M7 3h10v18H7zM9 5h6v5H9zM4 7h3M4 11h3M4 15h3M17 7h3M17 11h3M17 15h3' },
  { slug: 'arduino-uno-pinout', name: 'Arduino UNO Pinout', short: 'Arduino Uno pinout', sub: 'PWM, ADC, I2C, SPI, UART', group: 'downloads', live: '2026-12-11T00:00:00+05:30', fmt: 'PDF',
    blurb: 'Every UNO R3 header pin with its ATmega328P port, PWM, ADC, I2C, SPI and interrupt jobs, a pin picker, analogRead converter and PDF.',
    icon: 'M3 6h18v12H3zM6 6v2M9 6v2M12 6v2M15 6v2M18 6v2M8 18v-2M11 18v-2M14 18v-2M17 18v-2M7 11h5v3H7z' },
];

const NEW_DAYS = 14; // "New" badge for two weeks after going live
export const isLive = (t: Tool) => IS_PREVIEW || new Date(t.live) <= new Date();
export const isNew = (t: Tool) => Date.now() - +new Date(t.live) < NEW_DAYS * 864e5;
export const liveTools = () => TOOLS.filter(isLive).sort((a, b) => +new Date(b.live) - +new Date(a.live));

// Simulators live inside the lessons. Each link goes to the article that hosts the lab.
export const LABS = [
  { name: 'DC circuit lab', href: '/basics/ohms-law/', blurb: "Ohm's law, dividers, series and parallel, Thevenin", sub: "Ohm's law, dividers, Thevenin" },
  { name: 'RC, RL and RLC lab', href: '/basics/rlc-circuit/', blurb: 'Transients, Bode plots and resonance', sub: 'Transients and Bode plots' },
  { name: 'Rectifier and Zener lab', href: '/analog/half-wave-rectifier/', blurb: 'Half wave, bridge, ripple, multipliers', sub: 'Ripple, PIV, regulation' },
  { name: 'Buck and boost converter lab', href: '/power-electronics/buck-converter/', blurb: 'CCM and DCM switching waveforms', sub: 'Scope, losses, efficiency' },
  { name: 'Logic gate lab', href: '/digital/logic-gates/', blurb: 'Gates, NAND builds and propagation delay', sub: 'Truth tables and timing' },
];

// Planned items, in build order (see docs/tools-plan.csv). Reference only: never shown on the site.
// Santaji's rule (9 Dec 2026): no "coming soon" items anywhere, only pages that exist.
export const PLANNED: { slug: string; name: string; sub: string; group: Group; fmt?: Fmt }[] = [
  { slug: 'electronics-formulas', name: 'Electronics formula sheet', sub: 'Basics to power electronics', group: 'downloads', fmt: 'PDF' },
  { slug: 'control-systems-mcq', name: 'Control systems MCQ', sub: 'Scored quiz with explanations', group: 'practice' },
  { slug: 'electronic-symbols', name: 'Electronic symbols chart', sub: '104 symbols, IEC and ANSI', group: 'downloads', fmt: 'PDF' },
  { slug: 'final-year-projects-for-ece', name: 'Final year projects for ECE', sub: 'With block diagrams and parts', group: 'practice' },
  { slug: 'resistor-color-code-chart', name: 'Resistor colour code chart', sub: 'Printable 4, 5, 6 band', group: 'downloads', fmt: 'PDF' },
  { slug: 'basic-electronics-interview-questions', name: 'Electronics interview questions', sub: 'For freshers and engineers', group: 'practice' },
  { slug: 'logic-gate-ic-numbers', name: 'Logic gate IC numbers', sub: '74xx and 4000 series list', group: 'downloads', fmt: 'PDF' },
  { slug: 'digital-electronics-viva-questions', name: 'Digital electronics viva', sub: 'Questions with answers', group: 'practice' },
  { slug: 'internship-report-format', name: 'Internship report format', sub: 'For ECE and EEE, editable', group: 'downloads', fmt: 'DOCX' },
  { slug: 'embedded-systems-interview-questions', name: 'Embedded systems interview', sub: 'Questions with answers', group: 'practice' },
  { slug: 'electronic-components-list', name: 'Electronic components list', sub: 'What each part does', group: 'downloads', fmt: 'PDF' },
  { slug: 'ic-pin-diagram', name: 'IC pin diagrams', sub: '555, 741, 7805, LM317 and more', group: 'downloads', fmt: 'PDF' },
  { slug: '8051-pin-diagram', name: '8051 pin diagram', sub: '40 pin DIP, every port function', group: 'downloads', fmt: 'PDF' },
  { slug: 'esp32-pinout', name: 'ESP32 pinout', sub: 'DevKitC GPIO, ADC, safe pins', group: 'downloads', fmt: 'PDF' },
  { slug: 'arduino-uno-pinout', name: 'Arduino Uno pinout', sub: 'PWM, ADC, I2C, SPI, UART', group: 'downloads', fmt: 'PDF' },
  { slug: 'cable-size-chart', name: 'Cable size chart', sub: 'mm² sizes and current ratings', group: 'downloads', fmt: 'PDF+XLSX' },
  { slug: 'raspberry-pi-pinout', name: 'Raspberry Pi pinout', sub: '40 pin header, BCM numbers', group: 'downloads', fmt: 'PDF' },
  { slug: 'breadboard-diagram', name: 'Breadboard diagram', sub: 'How rows and rails connect', group: 'downloads', fmt: 'PDF' },
  { slug: 'standard-resistor-values', name: 'Standard resistor values', sub: 'E6 to E192 series', group: 'downloads', fmt: 'PDF+XLSX' },
  { slug: 'rtd-pt100-table', name: 'RTD Pt100 table', sub: '−200 to 850 °C in 1 °C steps', group: 'downloads', fmt: 'PDF+XLSX' },
  { slug: 'transistor-pinout', name: 'Transistor pinout chart', sub: 'BC547, 2N2222, TIP31 and more', group: 'downloads', fmt: 'PDF' },
  { slug: 'thermocouple-table', name: 'Thermocouple table', sub: 'Types K, J, T, E, N, R, S, B', group: 'downloads', fmt: 'PDF+XLSX' },
  { slug: 'bill-of-materials-template', name: 'BOM template', sub: 'Excel with live costing', group: 'downloads', fmt: 'XLSX' },
  { slug: 'awg-wire-gauge-chart', name: 'AWG wire gauge chart', sub: 'Diameter, area, current, mm²', group: 'downloads', fmt: 'PDF' },
  { slug: 'smd-package-sizes', name: 'SMD package sizes', sub: '0201 to 2512, SOT, SOIC', group: 'downloads', fmt: 'PDF' },
  { slug: 'mini-project-report-format', name: 'Mini project report format', sub: 'Editable report template', group: 'downloads', fmt: 'DOCX' },
  { slug: 'boolean-algebra-cheat-sheet', name: 'Boolean algebra cheat sheet', sub: 'Laws, theorems, examples', group: 'downloads', fmt: 'PDF' },
  { slug: 'op-amp-cheat-sheet', name: 'Op amp cheat sheet', sub: 'Configurations and formulas', group: 'downloads', fmt: 'PDF' },
  { slug: 'k-map-template', name: 'K map template', sub: '2 to 5 variable, printable', group: 'downloads', fmt: 'PDF' },
  { slug: 'digital-electronics-mcq', name: 'Digital electronics MCQ', sub: 'Scored quiz with explanations', group: 'practice' },
  { slug: 'vlsi-interview-questions', name: 'VLSI interview questions', sub: 'Design and verification', group: 'practice' },
  { slug: 'electronics-mini-projects', name: 'Electronics mini projects', sub: 'With circuits and parts lists', group: 'practice' },
  { slug: 'basic-electronics-mcq', name: 'Basic electronics MCQ', sub: 'Scored quiz with explanations', group: 'practice' },
  { slug: 'arduino-projects-for-beginners', name: 'Arduino projects for beginners', sub: 'Code and wiring included', group: 'practice' },
  { slug: 'power-electronics-mcq', name: 'Power electronics MCQ', sub: 'Scored quiz with explanations', group: 'practice' },
  { slug: 'analog-electronics-mcq', name: 'Analog electronics MCQ', sub: 'Scored quiz with explanations', group: 'practice' },
  { slug: '8051-viva-questions', name: '8051 viva questions', sub: 'Microcontroller lab viva', group: 'practice' },
  { slug: 'analog-electronics-viva-questions', name: 'Analog electronics viva', sub: 'Questions with answers', group: 'practice' },
  { slug: 'op-amp-interview-questions', name: 'Op amp interview questions', sub: 'Questions with answers', group: 'practice' },
  { slug: 'number-system-converter', name: 'Number system converter', sub: 'Binary, decimal, hex, octal', group: 'solvers' },
  { slug: 'binary-calculator', name: 'Binary calculator', sub: 'Add, subtract, multiply, divide', group: 'solvers' },
  { slug: 'twos-complement-calculator', name: 'Two\'s complement calculator', sub: 'Signed binary with steps', group: 'solvers' },
  { slug: 'ieee-754-converter', name: 'IEEE 754 converter', sub: 'Float to binary and back', group: 'solvers' },
  { slug: 'smd-resistor-code-calculator', name: 'SMD resistor code calculator', sub: '3 digit, 4 digit, EIA 96', group: 'solvers' },
  { slug: 'capacitor-code-calculator', name: 'Capacitor code calculator', sub: '104, 472J and more', group: 'solvers' },
  { slug: 'bode-plot-generator', name: 'Bode plot generator', sub: 'Gain and phase from H(s)', group: 'solvers' },
  { slug: 'rms-calculator', name: 'RMS calculator', sub: 'Sine, square, triangle, PWM', group: 'solvers' },
  { slug: 'crc-calculator', name: 'CRC calculator', sub: 'CRC 8, 16, 32 with steps', group: 'solvers' },
  { slug: 'bitwise-calculator', name: 'Bitwise calculator', sub: 'AND, OR, XOR, shifts', group: 'solvers' },
  { slug: 'gray-code-converter', name: 'Gray code converter', sub: 'Binary to Gray and back', group: 'solvers' },
  { slug: 'bcd-converter', name: 'BCD converter', sub: '8421, excess 3, 2421', group: 'solvers' },
  { slug: 'fourier-series-calculator', name: 'Fourier series calculator', sub: 'Harmonics, live synthesis', group: 'solvers' },
  { slug: 'hamming-code-calculator', name: 'Hamming code calculator', sub: 'Encode, detect, correct', group: 'solvers' },
  { slug: 'seven-segment-decoder', name: 'Seven segment decoder', sub: 'Segments, truth table, logic', group: 'simulators' },
  { slug: 'flip-flop-simulator', name: 'Flip flop simulator', sub: 'SR, D, JK, T with timing', group: 'simulators' },
  { slug: 'logic-circuit-simulator', name: 'Logic circuit simulator', sub: 'Drag and drop gates', group: 'simulators' },
  { slug: 'logic-diagram-generator', name: 'Logic diagram generator', sub: 'Expression to circuit', group: 'solvers' },
  { slug: 'inductor-color-code-calculator', name: 'Inductor colour code calculator', sub: '4 band, µH values', group: 'solvers' },
];
export const plannedLeft = () => { const live = new Set(liveTools().map((t) => t.slug)); return PLANNED.filter((p) => !live.has(p.slug)); };
