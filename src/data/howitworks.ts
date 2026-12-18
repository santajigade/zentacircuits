// "How It Works": one animated explainer per device, URL /how-it-works/<slug>/ (docs/HOW-IT-WORKS-GUIDE.md).
// A page goes live when its `live` time has passed (preview builds show all). The menu, the hub and the sitemap list
// live pages only; a group with no live page is hidden. Never a "coming soon" entry.
// Page bodies: src/hiw-pages/<slug>.astro. Animations: src/components/hiw/. Engines: src/sim/<engine>.js.
import { IS_PREVIEW } from './site';

export const HIW_GROUPS = [
  { id: 'motors-and-actuators', name: 'Motors and Actuators', color: '#C2410C' },
  { id: 'sensors', name: 'Sensors', color: '#7C3AED' },
  { id: 'power-and-energy', name: 'Power and Energy', color: '#1D4ED8' },
  { id: 'displays-and-input', name: 'Displays and Input', color: '#0E7490' },
  { id: 'wireless-and-communication', name: 'Wireless and Communication', color: '#BE185D' },
  { id: 'chips-and-signal-circuits', name: 'Chips and Signal Circuits', color: '#047857' },
  { id: 'test-and-measurement', name: 'Test and Measurement', color: '#B45309' },
  { id: 'home-electronics', name: 'Home Electronics', color: '#4338CA' },
] as const;
export type HiwGroup = (typeof HIW_GROUPS)[number]['id'];
export const hiwGroup = (id: string) => HIW_GROUPS.find((g) => g.id === id)!;

export interface Hiw {
  slug: string;
  name: string; // short device name for menus and breadcrumbs, e.g. "DC Motor"
  menuSub: string; // one line under the name in the menu, max 40 characters
  group: HiwGroup;
  title: string; // H1, starts with the search phrase
  seoTitle: string; // <title>, 50 to 60 characters
  description: string; // meta description, 130 to 160 characters
  lead: string; // first paragraph, uses the focus phrase in its first sentence
  focusKeyword: string;
  live: string; // ISO time with +05:30; the page is public once this has passed
  updated?: string;
  tags: string[];
  toc: { slug: string; text: string }[];
  references: { text: string; url: string }[];
  related: string[]; // article slugs (last part of the article id) shown in the sidebar
}

export const HOW_IT_WORKS: Hiw[] = [
  {
    slug: 'dc-motor', name: 'DC Motor', menuSub: 'Magnets, coil, commutator', group: 'motors-and-actuators',
    title: 'How Does a DC Motor Work? Working Principle with Animation',
    seoTitle: 'How Does a DC Motor Work? Working Principle and Animation',
    description: 'How does a DC motor work? See the working principle in a live animation of the magnets, coil, commutator and brushes, then change voltage and load.',
    lead: 'A DC motor turns electrical energy into rotation using a magnetic field, a coil and a commutator. Below, the DC motor working principle runs as a live animation: change the voltage and the load, and watch speed, current and torque respond, with numbers from a real 12 V motor datasheet.',
    focusKeyword: 'how does a dc motor work',
    live: '2026-12-18T21:30:00+05:30',
    tags: ['Live animation', 'Adjustable sliders', 'Formulas and worked example'],
    toc: [
      { slug: 'dc-motor-animation', text: 'DC motor animation' }, { slug: 'what-happens-inside', text: 'What happens inside' },
      { slug: 'dc-motor-formulas', text: 'Three equations' }, { slug: 'dc-motor-parts', text: 'Parts and what they do' },
      { slug: 'types-of-dc-motor', text: 'Brushed DC motor types' }, { slug: 'driving-a-dc-motor', text: 'Bench tips' },
      { slug: 'dc-motor-faq', text: 'FAQ' }, { slug: 'references', text: 'References' },
    ],
    references: [
      { text: 'Microchip Technology, AN905: Brushed DC Motor Fundamentals', url: 'https://www.microchip.com/en-us/application-notes/an905' },
      { text: 'Mabuchi FK-280PM-12300 performance data, Caltech ME72 motor resources', url: 'https://robotics.caltech.edu/~me72/resources/motors.html' },
    ],
    related: ['bldc-motor', 'pulse-width-modulation', 'mosfet', 'relay'],
  },
  {
    slug: 'ultrasonic-sensor', name: 'Ultrasonic Sensor', menuSub: 'Sound burst, echo, time of flight', group: 'sensors',
    title: 'How Does an Ultrasonic Sensor Work? Explained with a Live Animation',
    seoTitle: 'How Does an Ultrasonic Sensor Work? HC-SR04 Animation',
    description: 'How does an ultrasonic sensor work? Watch an HC-SR04 send a 40 kHz burst, catch the echo and turn its time into distance, then change range and temperature.',
    lead: 'An ultrasonic sensor finds distance by sending out a burst of sound and timing how long the echo takes to come back. Below, the ultrasonic sensor working principle runs as a live animation of an HC-SR04: move the target, change the air temperature, and watch the Echo pulse and the reading respond.',
    focusKeyword: 'how does an ultrasonic sensor work',
    live: '2026-12-19T06:00:00+05:30',
    tags: ['Live animation', 'Timing chart', 'Worked example'],
    toc: [
      { slug: 'ultrasonic-sensor-animation', text: 'Watch one measurement' }, { slug: 'hc-sr04-parts', text: 'What is on the board' },
      { slug: 'inside-one-measurement', text: 'Step by step' }, { slug: 'distance-formula', text: 'Echo time to distance' },
      { slug: 'where-it-struggles', text: 'Where it struggles' }, { slug: 'wiring-tips', text: 'Wiring and code tips' },
      { slug: 'ultrasonic-sensor-faq', text: 'FAQ' }, { slug: 'references', text: 'References' },
    ],
    references: [
      { text: 'Texas Instruments, SLAA907: Ultrasonic Sensing Basics', url: 'https://www.ti.com/lit/SLAA907' },
      { text: 'Elecfreaks, HC-SR04 Ultrasonic Ranging Module datasheet (University of Nebraska-Lincoln course copy)', url: 'https://cse.unl.edu/~jfalkinburg/cse_courses/2019/236/HC-SR04.pdf' },
      { text: 'Cytron Technologies, HC-SR04 Ultrasonic Sensor user manual (University of Maine course copy)', url: 'https://web.eece.maine.edu/~zhu/book/lab/HC-SR04%20User%20Manual.pdf' },
      { text: 'SparkFun, HC-SR04-33 Ultrasonic Ranging Module datasheet', url: 'https://cdn.sparkfun.com/assets/a/8/9/c/a/HC-SR04-33_Datasheet.pdf' },
    ],
    related: ['gpio', 'voltage-divider', 'temperature-sensor', 'band-pass-filter'],
  },
];

export const isHiwLive = (h: Hiw) => IS_PREVIEW || new Date(h.live) <= new Date();
export const liveHiw = () => HOW_IT_WORKS.filter(isHiwLive).sort((a, b) => +new Date(b.live) - +new Date(a.live));
export const hiwUrl = (h: Hiw) => `/how-it-works/${h.slug}/`;
export const hiwImg = (h: Hiw) => `/images/how-it-works/${h.slug}.png`;
