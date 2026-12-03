// Free Tools section. Only built, tested tools belong here: the menu, the hub and the sitemap read this list.
export type Tool = { slug: string; name: string; short: string; blurb: string; isNew?: boolean; icon: string };

export const TOOLS: Tool[] = [
  { slug: 'truth-table-generator', name: 'Truth Table Generator', short: 'Truth table generator', isNew: true,
    blurb: 'Type any Boolean expression and get the full truth table with step columns, minterms and a CSV download.',
    icon: 'M4 5h16v14H4zM4 10h16M10 5v14' },
  { slug: 'boolean-algebra-calculator', name: 'Boolean Algebra Calculator', short: 'Boolean algebra calculator', isNew: true,
    blurb: 'Simplify an expression to its minimal SOP and POS, with the Quine McCluskey working, NAND and NOR forms.',
    icon: 'M5 7h6M8 4v6M14 17h6M5 17l5 0M15 5l4 4M19 5l-4 4' },
  { slug: 'k-map-calculator', name: 'K Map Calculator', short: 'K map calculator', isNew: true,
    blurb: 'Click cells or paste minterms for 2 to 5 variables and see every group drawn on the Karnaugh map.',
    icon: 'M4 4h16v16H4zM12 4v16M4 12h16' },
];

// Simulators live inside the lessons. Each link goes to the article that hosts the lab.
export const LABS = [
  { name: 'DC circuit lab', href: '/basics/ohms-law/', blurb: "Ohm's law, dividers, series and parallel, Thevenin" },
  { name: 'RC, RL and RLC lab', href: '/basics/rlc-circuit/', blurb: 'Transients, Bode plots and resonance' },
  { name: 'Rectifier and Zener lab', href: '/analog/half-wave-rectifier/', blurb: 'Half wave, bridge, ripple, multipliers' },
  { name: 'Buck and boost converter lab', href: '/power-electronics/buck-converter/', blurb: 'CCM and DCM switching waveforms' },
  { name: 'Logic gate lab', href: '/digital/logic-gates/', blurb: 'Gates, NAND builds and propagation delay' },
];
