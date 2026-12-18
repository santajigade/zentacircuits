// Free e-books: data for the E-Books menu, the /ebooks/ hub and each book page.
// ebooks.json is generated from the book sources (title, parts, chapters, page counts, file sizes).
// Only add a book here when its PDF is in public/ebooks/files/. Never list a book that is not ready.
import data from './ebooks.json';

export interface Chapter { n: number; title: string; sims: string[] }
export interface Part { n: string; title: string; blurb: string; chapters: Chapter[] }
export interface Ebook {
  no: number; slug: string; title: string; sub: string; kicker: string; pages: number; chapters: number;
  pdf: { file: string; mb: number }; xlsx: { file: string; kb: number } | null; parts: Part[];
  group: string; short: string; about: string[]; who: string; xlsxLabel: string;
}

export const EBOOK_GROUPS = [
  { id: 'foundations', name: 'Foundations', color: '#E11D48' },
  { id: 'power', name: 'Power and protection', color: '#1D4ED8' },
  { id: 'design', name: 'Design and systems', color: '#047857' },
  { id: 'career', name: 'Career and reference', color: '#7C3AED' },
] as const;

const COPY: Record<string, Pick<Ebook, 'group' | 'short' | 'about' | 'who' | 'xlsxLabel'>> = {
  'electronics-fundamentals-in-practice': {
    group: 'foundations', short: 'Ohm\'s law to logic gates',
    about: [
      'This is the starting book. It begins with charge, current and voltage and works through DC circuits and the circuit theorems, capacitors and inductors, AC circuits, diodes, transistors, op amps, digital logic and practical bench skills.',
      'Every chapter has worked examples with real part values, common mistakes, a short summary and exercises with answers at the back. Where the site has a simulator for the topic, the chapter carries a QR code so you can try the circuit while you read.',
    ],
    who: 'Students starting electronics, hobbyists who want the theory behind their projects, and engineers from other fields who need a solid refresher.',
    xlsxLabel: 'Fundamentals calculators',
  },
  'analog-electronics-in-practice': {
    group: 'foundations', short: 'Transistors, op amps, filters',
    about: [
      'BJTs, JFETs and MOSFETs, biasing, small signal and power amplifiers, op amp circuits, active filters, oscillators and noise. Each design is worked step by step, from the requirement to standard resistor and capacitor values.',
      'The book spends real time on the things that make analog circuits misbehave on the bench: offsets, bandwidth limits, stability and layout.',
    ],
    who: 'Electronics students past the basics and engineers who design or debug amplifiers and signal paths.',
    xlsxLabel: 'Analog design calculators',
  },
  'digital-electronics-in-practice': {
    group: 'foundations', short: 'Gates to microcontrollers',
    about: [
      'Number systems, Boolean algebra and K maps, logic families, combinational and sequential circuits, counters, memory, ADCs and DACs, and how all of it comes together in a microcontroller.',
      'Timing diagrams run through the book, because most real digital faults are timing faults.',
    ],
    who: 'Students taking digital electronics and engineers who work with logic, FPGAs or microcontrollers.',
    xlsxLabel: 'Digital design calculators',
  },
  'power-supply-design-in-practice': {
    group: 'power', short: 'Linear and switching supplies',
    about: [
      'Transformers and rectifiers, linear regulators and LDOs, buck, boost and flyback converters, control loops, protection, thermal design and layout.',
      'The last part walks through complete supply designs from specification to bill of materials, so you see how the individual chapters fit together.',
    ],
    who: 'Engineers who design or select power supplies, and students who want to move past the textbook buck converter.',
    xlsxLabel: 'Power supply calculators',
  },
  'power-electronics-in-practice': {
    group: 'power', short: 'MOSFETs, IGBTs, inverters',
    about: [
      'Power diodes, MOSFETs, IGBTs and SiC and GaN devices, gate drivers, converters, inverters, motor drives and the losses and heat that come with them.',
      'Worked design examples at the end take a converter, an inverter and a motor drive through device choice, loss estimates and thermal checks.',
    ],
    who: 'Engineers in drives, inverters, chargers and industrial power, and students heading into power electronics.',
    xlsxLabel: 'Power electronics calculators',
  },
  'circuit-protection-design': {
    group: 'power', short: 'Fuses, TVS, surge, ESD',
    about: [
      'Fuses and PTCs, eFuses and inrush limiting, TVS diodes, varistors and gas discharge tubes, ESD and surge protection, reverse polarity, isolation and thermal protection, all sized against real test levels.',
      'Four case studies at the end protect a PLC input module, an automotive ECU, a mains smart plug and an outdoor sensor on long cables.',
    ],
    who: 'Hardware engineers who need products to pass EMC and survive the field, and anyone who has lost a board to a spike.',
    xlsxLabel: 'Protection sizing calculators',
  },
  'pcb-design-in-practice': {
    group: 'design', short: 'Layout, grounding, EMC',
    about: [
      'Stackups, footprints, placement, routing, grounding, power distribution, signal integrity, EMC and design for manufacturing, with the reason behind each rule.',
      'Four case studies at the end lay out a data logger, a four layer MCU board and a 48 V buck converter, and fix a board that failed radiated emissions.',
    ],
    who: 'Engineers moving from schematics to layout and designers who want fewer board spins.',
    xlsxLabel: 'PCB calculators',
  },
  'sensors-and-signal-conditioning': {
    group: 'design', short: 'Sensor to trustworthy data',
    about: [
      'Temperature, pressure, force, flow, level and position sensors, plus the bridges, amplifiers, filters and ADC front ends that read them. Error budgets show where accuracy is really lost.',
      'Application designs at the end take four measurements from sensor choice to calibrated reading.',
    ],
    who: 'Instrumentation, test and embedded engineers, and students working on measurement projects.',
    xlsxLabel: 'Signal conditioning calculators',
  },
  'embedded-systems-arduino-esp32': {
    group: 'design', short: 'Arduino and ESP32 projects',
    about: [
      'Microcontroller basics, GPIO, timers, interrupts, ADC, PWM, UART, I2C and SPI, sensors and actuators, Wi-Fi and low power design on Arduino and ESP32.',
      'Projects with full code at the end build complete devices: an energy monitor, an SD card data logger, a PID motor speed controller and a keypad door lock.',
    ],
    who: 'Hobbyists, students and engineers who want to build connected devices that keep working.',
    xlsxLabel: 'Embedded calculators',
  },
  'electronics-testing-and-troubleshooting': {
    group: 'design', short: 'Find the fault, fix it',
    about: [
      'Safe working, multimeters, oscilloscopes and probes, component testing, systematic fault finding and repair of real circuits.',
      'Four workshops at the end repair a switching adapter and an audio amplifier, bring up a new prototype and build an automated test fixture.',
    ],
    who: 'Technicians, repair and test engineers, and anyone who spends time at the bench.',
    xlsxLabel: 'Test and measurement calculators',
  },
  'electronics-interview-guide': {
    group: 'career', short: 'Questions with model answers',
    about: [
      'Interview questions with model answers on circuits, components, analog, digital, embedded, power, PCB and testing, plus numerical and design problems.',
      'Four mock interviews at the end show how questions chain together in a real technical round, with notes on what the interviewer is checking.',
    ],
    who: 'Final year students, graduates and engineers preparing for hardware, firmware, power or test roles.',
    xlsxLabel: 'Interview practice tools',
  },
  'electronics-engineers-toolkit': {
    group: 'career', short: '115 Excel calculators',
    about: [
      'A quick reference of formulas, typical values and design rules from the whole series, organised by topic.',
      'The companion workbook has 115 calculators in one Excel file. Type your values in and the results update, with every formula visible.',
    ],
    who: 'Working engineers and students who want the formulas and calculators from all the books in one place.',
    xlsxLabel: 'Toolkit workbook (115 calculators)',
  },
};

export const EBOOKS: Ebook[] = (data as Omit<Ebook, keyof (typeof COPY)[string]>[])
  .filter((b) => COPY[b.slug])
  .map((b) => ({ ...b, ...COPY[b.slug] }));

export const ebookUrl = (b: Ebook) => `/ebooks/${b.slug}/`;
export const ebookCover = (b: Ebook) => `/images/ebooks/${b.slug}.webp`;
export const ebookOg = (b: Ebook) => `/images/ebooks/${b.slug}-og.png`;
export const totalPages = () => EBOOKS.reduce((s, b) => s + b.pages, 0);
