// "How it works" pages: one animated explainer per device, URL /how-it-works/<slug>/.
// A page builds in preview builds always, and in the live build only once `live` is set (owner approval).
export interface Hiw { slug: string; name: string; title: string; seoTitle: string; description: string; group: string; lead: string; live: boolean; tags: string[]; img: string }
export const HOW_IT_WORKS: Hiw[] = [
  {
    slug: 'dc-motor', group: 'Motors and actuators', live: false,
    name: 'DC Motor',
    title: 'How Does a DC Motor Work? Working Principle with Animation',
    seoTitle: 'How Does a DC Motor Work? Working Principle and Animation',
    description: 'How does a DC motor work? See the working principle in a live animation of the magnets, coil, commutator and brushes, then change voltage and load.',
    lead: 'A DC motor turns electrical energy into rotation using a magnetic field, a coil and a commutator. Below, the DC motor working principle runs as a live animation: change the voltage and the load, and watch speed, current and torque respond, with numbers from a real 12 V motor datasheet.',
    tags: ['Live animation', 'Adjustable sliders', 'Formulas and worked example'],
    img: '/images/how-it-works/dc-motor.png',
  },
];
