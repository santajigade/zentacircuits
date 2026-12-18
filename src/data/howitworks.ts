// "How it works" pages: one animated explainer per device, URL /how-it-works/<slug>/.
// A page builds in preview builds always, and in the live build only once `live` is set (owner approval).
export interface Hiw { slug: string; title: string; seoTitle: string; description: string; group: string; lead: string; live: boolean; tags: string[]; img: string }
export const HOW_IT_WORKS: Hiw[] = [
  {
    slug: 'dc-motor', group: 'Motors and actuators', live: false,
    title: 'How a DC Motor Works',
    seoTitle: 'How a DC Motor Works: Live Animation and Formulas',
    description: 'See how a brushed DC motor works in a live animation: magnets, coil, commutator and brushes. Change the voltage and load and watch speed, current and torque.',
    lead: 'Change the supply voltage and the load, and watch the coil, the commutator and the current do their jobs. The readings come from a real 12 V motor datasheet.',
    tags: ['Live animation', 'Adjustable sliders', 'Formulas and worked example'],
    img: '/images/how-it-works/dc-motor.png',
  },
];
