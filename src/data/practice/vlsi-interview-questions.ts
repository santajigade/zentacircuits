// VLSI interview questions: model answers grouped by unit, shown by src/components/tools/QAList.astro.
// Every number in an answer is computed below with src/sim/vlsi-interview-questions.js, and
// scripts/test-sims.mjs recomputes the same values independently, so a wrong figure fails the build.
// Facts come from TI SCAA124 (latch-up), UBC ELEX 2117 (timing), UMBC CMPE 641 (ASIC flow),
// Cornell ECE 6745 (back-end flow), WSU EE 434 (design styles) and UMBC CMPE 413 (power).
// a = answer blocks: a string is a paragraph, { m } is a formula line.
import * as E from '../../sim/vlsi-interview-questions.js';
const n = E.num;

export type Block = string | { m: string } | { code: string };
export type QA = { id: string; u: string; q: string; a: Block[]; tags?: string[] };

export const UNITS: { id: string; name: string }[] = [
  { id: 'flow', name: 'Design flow and methodology' },
  { id: 'timing', name: 'Timing and STA' },
  { id: 'power', name: 'Power' },
  { id: 'pd', name: 'Physical design' },
  { id: 'latchup', name: 'Latch-up and reliability' },
  { id: 'cells', name: 'Cells and design styles' },
];

// Worked values used in the answers (and checked again in scripts/test-sims.mjs). Times in seconds.
const PATH = { T: 2e-9, tco: 0.3e-9, tpd: 1.4e-9, tsu: 0.1e-9 };
const SLOW = { ...PATH, tpd: 1.7e-9 };
const HOLD = { tcoMin: 0.2e-9, tpdMin: 0.05e-9, th: 0.1e-9 };
const ARR = [1.2e-9, 1.35e-9, 1.28e-9];
const BLOCK = { alpha: 0.1, C: 1.5e-9, vdd: 0.9, f: 800e6 };
const CLK = { alpha: 1, C: 150e-12, vdd: 0.9, f: 800e6 };
export const V = {
  path: PATH,
  avail: E.setupAvailable(PATH),
  slack: E.setupSlack(PATH),
  tmin: E.minPeriod(PATH),
  fmax: E.fmax(PATH),
  slackSlow: E.setupSlack(SLOW),
  fmaxSlow: E.fmax(SLOW),
  holdArr: E.holdArrival(HOLD),
  holdSlack: E.holdSlack(HOLD),
  skew: E.skew(ARR),
  pData: E.dynamicPower(BLOCK),
  pClk: E.dynamicPower(CLK),
  pWorst: E.dynamicPower({ ...BLOCK, alpha: E.ACTIVITY.dataMax }),
  qClk: E.charge(CLK.C, CLK.vdd),
  ratio: E.voltageRatio(0.9, 0.8),
  pLow: E.dynamicPower({ ...BLOCK, vdd: 0.8 }),
  pTotal: E.totalPower(20e-3, E.dynamicPower(BLOCK)),
  quiz: E.dynamicPower({ alpha: 0.1, C: 1e-9, vdd: 0.8, f: 1e9 }),
  quizRef: E.dynamicPower({ alpha: 0.1, C: 1e-9, vdd: 1.0, f: 1e9 }),
  grid: E.siteGrid({ width: 200, height: 100, rowHeight: 2, siteWidth: 0.2 }),
  core: E.autoCore({ cellArea: 12000, density: 0.7, aspect: 1 }),
  quadStart: E.quadCost([[[0, 0], [4, 0]], [[0, 0], [0, 3]]]),
  quadAt: E.quadBest([[4, 0], [0, 3]]),
  quadEnd: E.quadCost([[[2, 1.5], [4, 0]], [[2, 1.5], [0, 3]]]),
  veff: E.effectiveVdd(0.9, 0.045),
  dropPct: E.dropPct(0.9, 0.045),
  lu36: E.latchupSupplyStress(3.6),
  lu198: E.latchupSupplyStress(1.98),
};
const ns = (s: number) => n(s * 1e9);
const mW = (w: number) => n(w * 1e3);

export const QUESTIONS: QA[] = [
  // ---------- Design flow and methodology ----------
  { id: 'asic-design-flow', u: 'flow', q: 'Walk me through the ASIC design flow.', tags: ['asic flow', 'rtl', 'physical design', 'specification'], a: [
    'I split it into three stages. High level design captures the specification, partitions the work between hardware and software, and picks the IP blocks.',
    'RTL design writes the logic in Verilog or VHDL and verifies it at system, timing and logic level. Then physical design turns the netlist into a layout: floorplanning, place and route, and clock insertion.',
    'Physical design ends with checks on the layout: extraction of the physical view, timing and signal integrity, then DRC and LVS.' ] },
  { id: 'front-end-back-end', u: 'flow', q: 'What is the difference between front end and back end work in VLSI?', tags: ['front end', 'back end', 'rtl', 'physical design', 'roles'], a: [
    'Front end covers everything up to a verified netlist: the RTL in Verilog or VHDL, its verification, and synthesis to gates.',
    'Back end takes that netlist and builds the physical chip: floorplan, power plan, placement, clock tree, routing, extraction and the DRC and LVS checks.',
    'Static timing analysis shows up on both sides. It runs on the netlist after synthesis, and again in the back end, where the timing closure loop works on the placed design.' ] },
  { id: 'high-level-design', u: 'flow', q: 'What happens in the high level design stage, before any RTL is written?', tags: ['specification', 'hw sw partitioning', 'ip selection', 'architecture'], a: [
    'Three things. First, you capture the specification, so everyone agrees on what the chip must do.',
    'Second, you partition the job between hardware and software: what runs in dedicated logic and what runs as code on a processor.',
    'Third, you select IP, the ready made blocks you will reuse instead of designing from scratch. RTL design starts only once these three are settled.' ] },
  { id: 'rtl-synthesis', u: 'flow', q: 'What does RTL synthesis do, and how do you check its output?', tags: ['synthesis', 'library mapping', 'formal verification', 'netlist'], a: [
    'Synthesis turns RTL into a gate level netlist and maps it onto a cell library, so every gate in the netlist is a real standard cell.',
    'The output still has to behave like the RTL. You check that with functional verification or with formal verification.',
    'After that you run static timing analysis on the netlist to see whether it meets the clock.' ] },
  { id: 'test-insertion', u: 'flow', q: 'What is test insertion, and what structures does it add?', tags: ['dft', 'scan chain', 'atpg', 'bist', 'jtag', 'boundary scan'], a: [
    'Test insertion adds the logic that lets you test the manufactured chip. The main piece is the scan chain, which links the flip flops into chains for testing.',
    'ATPG, automatic test pattern generation, creates the test patterns. LBIST and MBIST add built in self test for logic and for memory.',
    'The last piece is boundary scan, reached through the JTAG port.' ] },
  { id: 'physical-verification', u: 'flow', q: 'Which checks run on the finished layout?', tags: ['physical verification', 'drc', 'lvs', 'extraction', 'signal integrity'], a: [
    'First, extraction of the physical view, so the parasitic resistance and capacitance of the real wires are known.',
    'With those parasitics you verify timing and signal integrity again, including crosstalk, VDD drop and electromigration.',
    'Then DRC confirms the layout obeys the design rules, and LVS (layout versus schematic) confirms the layout is the same circuit as the netlist. The flow also lists power analysis as part of this verification.' ] },
  { id: 'parasitic-extraction', u: 'flow', q: 'Why is parasitic extraction needed after routing?', tags: ['extraction', 'parasitics', 'rc', 'crosstalk', 'timing'], a: [
    'Once the wires exist, extraction reads their parasitic resistance and capacitance from the layout. That is the extracted physical view.',
    'Those values feed the timing and signal integrity verification of the real layout.',
    'They are also what the remaining checks need: crosstalk between wires, the VDD drop in the power grid and electromigration.' ] },

  // ---------- Timing and STA ----------
  { id: 'static-timing-analysis', u: 'timing', q: 'What is static timing analysis, and what does it report?', tags: ['sta', 'slack', 'setup', 'hold', 'timing report'], a: [
    'STA checks timing paths for setup and hold violations at the capturing flip flops, and reports a slack for each one.',
    { m: 'slack = available − required' },
    'Positive slack means the path meets timing with that much margin, and negative slack means it fails by that much.',
    'In the back end STA drives timing closure: find the violating end points, fix them, rerun STA on the changed part, and repeat.' ] },
  { id: 'setup-slack', u: 'timing', q: 'How do you calculate setup slack for a flip flop to flip flop path?', tags: ['setup slack', 'tco', 'tpd', 'tsu', 'calculation'], a: [
    'Start from the clock period and subtract the slowest clock to output delay and the slowest logic delay. What is left is the setup time available at the next flip flop. Slack is that minus the setup time the flip flop needs.',
    { m: 'tSU(avail) = T − tCO − tPD' },
    { m: 'slack = tSU(avail) − tSU(req)' },
    `Take T = 2 ns, tCO(max) = 0.3 ns, tPD(max) = 1.4 ns and tSU = 0.1 ns:`,
    { m: `tSU(avail) = ${ns(V.avail)} ns` },
    { m: `slack = ${ns(V.slack)} ns` },
    'Positive, so the path passes with 0.2 ns to spare.' ] },
  { id: 'max-clock-frequency', u: 'timing', q: 'What is the maximum clock frequency of a path?', tags: ['fmax', 'clock frequency', 'critical path', 'minimum period'], a: [
    'It is the frequency at which the setup slack drops to exactly zero. Set slack to zero and the shortest period is the sum of the three delays.',
    { m: 'fmax = 1 / (tCO + tPD + tSU)' },
    `With tCO = 0.3 ns, tPD = 1.4 ns and tSU = 0.1 ns, the minimum period is ${ns(V.tmin)} ns:`,
    { m: `fmax = ${n(V.fmax / 1e6)} MHz` },
    'In a real chip you work this out for the slowest path, the critical path, because it sets the clock for the whole design.' ] },
  { id: 'negative-slack-fix', u: 'timing', q: 'STA shows negative setup slack. What do you do?', tags: ['negative slack', 'timing closure', 'buffer insertion', 'gate sizing'], a: [
    `Say the logic delay in the last example grows to 1.7 ns. The slack becomes ${ns(V.slackSlow)} ns and the path can only run at ${n(V.fmaxSlow / 1e6)} MHz, below the 500 MHz target.`,
    'The closure loop is simple to state: find the violating end points, resize gates and insert buffers on those paths, then run an incremental STA.',
    'You iterate until every path meets timing.' ] },
  { id: 'hold-check', u: 'timing', q: 'How is a hold check different from a setup check?', tags: ['hold time', 'hold slack', 'min delay', 'race'], a: [
    'Setup looks at the slowest path against the next clock edge. Hold looks at the fastest path against the same edge: the new data must not reach D before the flip flop has finished capturing the old value.',
    'With one clock and no skew, data launched at the edge arrives after tCO(min) + tPD(min). D has to stay valid for tH after that edge.',
    { m: 'hold slack = tCO + tPD − tH' },
    `With 0.2 ns, 0.05 ns and tH = 0.1 ns, the slack is ${ns(V.holdSlack)} ns. Note that the clock period does not appear anywhere in the hold check.` ] },
  { id: 'clock-to-output', u: 'timing', q: 'What is clock to output delay, and where does it enter a timing path?', tags: ['tco', 'clock to q', 'propagation delay', 'launch'], a: [
    'tCO is the delay from the active clock edge to the change at Q. It is a kind of propagation delay, but measured from the clock rather than from a data input.',
    'It is the first piece of every flip flop to flip flop path. The launching flip flop uses up tCO before the data even reaches the logic.',
    'For setup you take the maximum tCO, because a late launch eats into the available time. For hold you take the minimum, because an early launch is the risk there.' ] },
  { id: 'clock-skew', u: 'timing', q: 'What is clock skew?', tags: ['skew', 'clock tree', 'cts', 'arrival time'], a: [
    'Clock skew means the clock edge reaches different flip flops at different times.',
    `If the edge arrives at three flip flops at 1.20 ns, 1.35 ns and 1.28 ns, the skew between them is ${ns(V.skew)} ns.`,
    { m: `skew = 1.35 − 1.20 = ${ns(V.skew)} ns` },
    'Clock tree synthesis fights it by balancing the delay at each level of the clock tree. Zero skew routing algorithms such as DME aim to remove it.' ] },
  { id: 'timing-violation-effect', u: 'timing', q: 'What actually happens in silicon when a setup or hold requirement is violated?', tags: ['metastability', 'violation', 'setup', 'hold'], a: [
    'The flip flop can go metastable. Its output can sit near the switching threshold, neither a clean 0 nor a clean 1, for a long time before it settles.',
    'The fix is to meet the setup and hold times. That is exactly what STA and timing closure are for.' ] },

  // ---------- Power ----------
  { id: 'dynamic-power-equation', u: 'power', q: 'Write the dynamic power equation and explain each term.', tags: ['dynamic power', 'switching power', 'alpha c v2 f', 'activity factor'], a: [
    { m: 'P = α × C × VDD² × f' },
    'C is the capacitance being switched, VDD is the supply and f is the switching frequency. α, the activity factor, is the fraction of cycles in which the node actually switches.',
    'Each cycle moves a charge Q = C × VDD out of the supply, and that charge is drawn at VDD, which is where the square comes from.',
    'The square is the point to stress in an interview: a small cut in VDD gives a large cut in dynamic power.' ] },
  { id: 'activity-factor', u: 'power', q: 'What is the activity factor, and what values does it take?', tags: ['activity factor', 'alpha', 'switching activity', 'clock'], a: [
    `A clock switches every cycle, so its α is ${E.ACTIVITY.clock}. For a data signal α is at most ${E.ACTIVITY.dataMax}.`,
    `Real static CMOS logic switches far less. Empirically it comes out at about ${E.ACTIVITY.staticCmos}.`,
    `That gap matters. Using 0.5 instead of 0.1 for the block in the next question would predict ${mW(V.pWorst)} mW instead of ${mW(V.pData)} mW.` ] },
  { id: 'dynamic-power-calculation', u: 'power', q: 'A logic block has 1.5 nF of switched capacitance at 0.9 V and 800 MHz. What is its dynamic power?', tags: ['dynamic power', 'calculation', 'worked example'], a: [
    'Static CMOS logic has an activity factor of about 0.1, so use that.',
    { m: 'α = 0.1, C = 1.5 nF' },
    { m: 'VDD = 0.9 V, f = 800 MHz' },
    { m: `P = ${mW(V.pData)} mW` },
    'Say the assumption out loud. If the interviewer meant a worst case data activity of 0.5, the same block would draw five times as much.' ] },
  { id: 'clock-power', u: 'power', q: 'Why is the clock net so expensive in dynamic power?', tags: ['clock power', 'clock tree', 'activity factor', 'clock gating'], a: [
    'Because its activity factor is 1. It charges and discharges its whole capacitance every single cycle, while logic switches only about a tenth of the time.',
    'Compare a 150 pF clock net with the 1.5 nF logic block, both at 0.9 V and 800 MHz:',
    { m: `P(clock) = ${mW(V.pClk)} mW` },
    { m: `P(logic) = ${mW(V.pData)} mW` },
    'The clock has a tenth of the capacitance and still burns the same power.' ] },
  { id: 'voltage-scaling', u: 'power', q: 'If you drop the supply from 0.9 V to 0.8 V, how much dynamic power do you save?', tags: ['voltage scaling', 'vdd', 'quadratic', 'low power'], a: [
    'Dynamic power goes with VDD squared, so with α, C and f unchanged the ratio is:',
    { m: `(0.8 / 0.9)² = ${n(V.ratio)}` },
    `The block that drew ${mW(V.pData)} mW now draws ${mW(V.pLow)} mW, a saving of about ${n((1 - V.ratio) * 100, 2)} % from an 11 % cut in voltage.`,
    'The cost is speed. A lower supply makes the gates slower, so you trade it against the timing slack you have.' ] },
  { id: 'short-circuit-power', u: 'power', q: 'What is short circuit power in CMOS?', tags: ['short circuit power', 'crowbar current', 'slew', 'input transition'], a: [
    'A real input edge takes time to rise or fall. During that edge both the NMOS and the PMOS are on for a short while, so current flows straight from VDD to ground.',
    'It depends on the input slew and on the output capacitance.' ] },
  { id: 'static-power-sources', u: 'power', q: 'Where does static power come from in a CMOS chip?', tags: ['static power', 'leakage', 'subthreshold', 'gate tunnelling'], a: [
    'Four sources. Subthreshold conduction through transistors that are meant to be off, tunnelling current through the thin gate oxide, and leakage through reverse biased diodes.',
    'The fourth is contention current in ratioed circuits.',
    'None of these needs a node to switch, which is why they count as static power.' ] },
  { id: 'total-power-static', u: 'power', q: 'Why has static power become a design issue in newer process nodes?', tags: ['total power', 'leakage', '130 nm', 'technology scaling'], a: [
    'Total power is the sum of the two parts.',
    { m: 'P(total) = P(static) + P(dyn)' },
    `If the block above leaks 20 mW on top of its ${mW(V.pData)} mW of switching power, it draws ${mW(V.pTotal)} mW in total.`,
    'Below 130 nm, static power is rapidly becoming a primary design issue, so low power work has to look at both terms.' ] },

  // ---------- Physical design ----------
  { id: 'floorplan-goals', u: 'pd', q: 'What is the goal of floorplanning?', tags: ['floorplan', 'sites', 'io pins', 'macros'], a: [
    'Floorplanning sets up the space the rest of the flow works in. It creates the grid of sites the standard cells will sit on, positions the I/O pins around the block and places the macros.',
    'Each site is one standard cell height tall and one routing track wide, so the cells line up in rows.',
    'Everything after it, from the power plan to routing, works inside this grid.' ] },
  { id: 'floorplan-sites', u: 'pd', q: 'How many placement sites does a 200 µm by 100 µm core hold with 2 µm rows and 0.2 µm sites?', tags: ['sites', 'rows', 'core area', 'calculation'], a: [
    'A row is one cell height tall and a site is one routing track wide, so count rows down the height and sites across the width.',
    { m: `rows = 100 / 2 = ${V.grid.rows}` },
    { m: `sites per row = ${V.grid.perRow}` },
    { m: `total = ${V.grid.sites} sites` },
    'These are round example numbers. The real row height and site width come from your cell library.' ] },
  { id: 'fixed-auto-floorplan', u: 'pd', q: 'What is the difference between a fixed and an automatic floorplan?', tags: ['floorplan', 'cell density', 'aspect ratio', 'core size'], a: [
    'In a fixed floorplan you give the width, the height and the pin positions yourself.',
    'In an automatic floorplan you give a target cell density and an aspect ratio, and the tool sizes the core.',
    `For 12000 µm² of cells at 0.7 density and a square shape, the core is about ${n(V.core.area, 3)} µm², or ${n(V.core.width, 3)} µm on a side.` ] },
  { id: 'power-plan', u: 'pd', q: 'What goes into a power plan?', tags: ['power plan', 'power grid', 'power ring', 'straps'], a: [
    'Four layers of structure. A local power ring around each macro, and a global ring around the whole block.',
    'Metal 1 straps run along the standard cell rows, so every cell picks up VDD and ground where it sits.',
    'On top sits a power grid on the upper metal layers. The voltage it loses on the way to the cells is the IR drop.' ] },
  { id: 'ir-drop', u: 'pd', q: 'What is IR drop, and why do you care about it?', tags: ['ir drop', 'static ir', 'dynamic ir', 'power grid'], a: [
    'Current flowing through the resistance of the power grid drops some voltage, so the gates see less than the nominal supply. It comes in two kinds, static and dynamic IR drop.',
    `A 45 mV drop on a 0.9 V supply leaves ${n(V.veff)} V across the gates, a ${n(V.dropPct)} % loss.`,
    'Lower effective voltage means longer propagation delays and smaller noise margins, so IR drop eats into both timing and noise.' ] },
  { id: 'global-detailed-placement', u: 'pd', q: 'What is the difference between global and detailed placement?', tags: ['placement', 'global placement', 'quadratic', 'wirelength'], a: [
    'Global placement spreads the cells over the core to minimise a cost function. The quadratic version is the sum of squared Euclidean distances over the connections.',
    'One cell tied to pins at (4, 0) and (0, 3), starting at (0, 0):',
    { m: `cost = 16 + 9 = ${V.quadStart}` },
    { m: `at (${V.quadAt.join(', ')}): cost = ${V.quadEnd}` },
    'Detailed placement then makes the result legal and polishes it locally.' ] },
  { id: 'legalisation', u: 'pd', q: 'What does legalisation do in placement?', tags: ['legalisation', 'detailed placement', 'overlap', 'sites'], a: [
    'Global placement leaves cells at loose positions, often overlapping and off the site grid.',
    'Legalisation snaps every cell onto a site in a row and removes the overlaps, so the placement can actually be built.',
    'It is the first part of detailed placement. Local optimisation follows it.' ] },
  { id: 'clock-tree-synthesis', u: 'pd', q: 'What does clock tree synthesis try to achieve?', tags: ['cts', 'clock tree', 'skew', 'dme', 'clock buffers'], a: [
    'CTS builds the network that carries the clock from its source to every flip flop. It creates a tree topology and sizes the clock buffers.',
    'The goals pull against each other: sharp rise and fall times on the clock, a balanced delay at each level of the tree so the skew stays small, and as little buffer area as possible.',
    'Deferred merge embedding, DME, is a zero skew routing algorithm used for this.' ] },
  { id: 'global-detailed-routing', u: 'pd', q: 'How does routing work, and what is rip up and reroute?', tags: ['routing', 'global routing', 'maze routing', 'rip up and reroute'], a: [
    'Routing runs in two steps. Global routing divides the block into tiles, called gtiles, and plans which tiles each net passes through.',
    'Detailed routing then draws the real wires on the tracks, using maze routing inside the plan.',
    'When a net cannot be routed because the space is taken, the router rips up some nets already in the way and reroutes them, then tries again.' ] },

  // ---------- Latch-up and reliability ----------
  { id: 'what-is-latchup', u: 'latchup', q: 'What is latch-up in CMOS?', tags: ['latch-up', 'scr', 'thyristor', 'low impedance'], a: [
    'Latch-up is a condition where a low impedance path forms between a supply pin and ground.',
    'It comes from parasitic structures in the silicon that form PNPN thyristors, also called SCRs. Once triggered, the path stays on even after the trigger has gone, and it usually takes a power cycle to clear it.',
    'Think of it as a short across the supply that the chip switched on by itself.' ] },
  { id: 'latchup-parasitic', u: 'latchup', q: 'Which parasitic transistors cause latch-up in a CMOS inverter?', tags: ['latch-up', 'parasitic pnp', 'parasitic npn', 'n-well', 'substrate'], a: [
    'Two bipolar transistors. The PMOS forms a vertical PNP: its P+ source or drain is the emitter, the N-well is the base and the substrate is the collector.',
    'The NMOS side forms a lateral NPN from the N+ source or drain, the P- substrate and the N-well.',
    'Each transistor\'s collector feeds the other\'s base, which is exactly the PNPN thyristor structure.' ] },
  { id: 'latchup-feedback', u: 'latchup', q: 'Explain the positive feedback loop that keeps latch-up going.', tags: ['latch-up', 'positive feedback', 'trigger', 'substrate voltage'], a: [
    'A current impulse at the PMOS drain forward biases the P+ to N-well junction. The vertical PNP starts injecting carriers into the substrate.',
    'Those carriers raise the substrate voltage, which turns on the lateral NPN. The NPN pulls current from the N-well, which keeps the PNP on.',
    'Each transistor now holds the other on. That loop is why only removing the power supply stops it.' ] },
  { id: 'latchup-triggers', u: 'latchup', q: 'What triggers latch-up, and when are you safe from it?', tags: ['latch-up', 'trigger', 'overshoot', 'undershoot', 'absolute maximum'], a: [
    'The two triggers are current injection and overvoltage. In practice that means overshoots and undershoots outside the normal operating voltage and current levels.',
    'If every level stays within the absolute maximum ratings, latch-up is not a risk.',
    'So the board level defence is to keep every pin and supply within those ratings.' ] },
  { id: 'latchup-temperature', u: 'latchup', q: 'Why is a chip more likely to latch up when it is hot?', tags: ['latch-up', 'temperature', 'well resistance', 'substrate resistance'], a: [
    'The substrate and well resistances rise with temperature.',
    'A higher resistance means a given injected current builds a bigger voltage in the substrate or the well. That forward biases the parasitic junctions more easily and turns on the bipolar transistors sooner.',
    'So the same disturbance that is harmless at room temperature can latch a hot part.' ] },
  { id: 'latchup-prevention', u: 'latchup', q: 'How do you prevent latch-up in layout?', tags: ['latch-up', 'guard ring', 'well tap', 'substrate tie', 'spacing'], a: [
    'Start with spacing between the devices, set by the process characterisation and the design rules.',
    'Add guard rings around the parts that inject carriers or around critical PMOS and NMOS devices. Diodes or substrate resistors act as syphons for the injected carriers.',
    'Finally, substrate ties and well taps. TI\'s latch-up note calls them necessary for latch-up immunity.' ] },
  { id: 'latchup-epi', u: 'latchup', q: 'How does an epitaxial layer help against latch-up?', tags: ['latch-up', 'epi layer', 'epitaxial', 'substrate'], a: [
    'The devices sit in a thin EPI layer grown on a highly doped substrate.',
    'That heavily doped substrate gives majority carriers an easy path to ground, so the substrate voltage cannot rise much. It also reflects minority carriers.',
    'Both effects starve the parasitic bipolar transistors of the bias they need to turn on.' ] },
  { id: 'latchup-test', u: 'latchup', q: 'How is a chip tested for latch-up?', tags: ['latch-up', 'jesd78', 'jedec', 'stress test', 'vmax'], a: [
    'JEDEC JESD78 stresses the pins by type: input, output, bidirectional, power supply and ground. I/O pins usually get a current pulse, typically 100 mA.',
    'Supply pins get an over-voltage pulse of 1.5 times VMAX, the maximum operating supply. Pulse widths are most often 2 ms to 10 ms, and timing or clock pins are generally not stressed.',
    { m: `VMAX 3.6 V: ${n(V.lu36)} V pulse` },
    { m: `VMAX 1.98 V: ${n(V.lu198)} V pulse` },
    'The test also finds parasitic paths nobody spotted in layout.' ] },

  // ---------- Cells and design styles ----------
  { id: 'full-custom-vs-standard-cell', u: 'cells', q: 'Compare full custom design with standard cell based design.', tags: ['full custom', 'standard cell', 'design style', 'asic'], a: [
    'In full custom design the transistors are drawn by hand, and placement and routing are done custom. In standard cell design you build from a library of ready cells and place and route them automatically.',
    'The big difference is time. Full custom takes several months, while a standard cell design can take a few days to weeks.' ] },
  { id: 'standard-cell', u: 'cells', q: 'What is a standard cell?', tags: ['standard cell', 'cell library', 'characterised', 'cell height'], a: [
    'A standard cell is one logic gate from a library, such as an inverter or a NAND, already laid out.',
    'All cells in a library have the same height, while the width varies from cell to cell.',
    'Each cell is pre-characterised for timing and power, so timing and power analysis can use those numbers directly.' ] },
  { id: 'cell-same-height', u: 'cells', q: 'Why do all standard cells in a library have the same height?', tags: ['cell height', 'rows', 'sites', 'power rails'], a: [
    'Because they are placed in rows. Each placement site is exactly one cell height tall, so any cell fits any row.',
    'The power plan runs metal 1 straps along those rows. Cells of equal height line up under the same straps and pick up VDD and ground automatically.',
    'Only the width changes, which keeps placement a grid problem.' ] },
  { id: 'cell-characterisation', u: 'cells', q: 'What does it mean that a standard cell library is pre-characterised?', tags: ['characterisation', 'timing model', 'power model', 'cell library'], a: [
    'Every cell comes with its timing and power already worked out and stored in the library.',
    'Synthesis maps your RTL onto those cells, and static timing analysis and power analysis then build on the stored numbers along each path.',
    'So you work from the library numbers, not from transistor level simulation of each cell.' ] },
  { id: 'design-styles', u: 'cells', q: 'Apart from full custom and standard cell, which design styles do you know?', tags: ['fpga', 'pla', 'design style', 'programmable logic'], a: [
    'Two more: the FPGA, a field programmable gate array, and the PLA, a programmable logic array.',
    'As the names say, both are programmable structures. In full custom you draw the transistors and in standard cell you place ready cells, but in these two you program a fixed array.', ] },
  { id: 'design-rules', u: 'cells', q: 'What are design rules?', tags: ['design rules', 'drc', 'minimum width', 'minimum spacing'], a: [
    'Design rules are the geometry limits a layout must obey so the fab can build it reliably.',
    'They are mostly minimum distances, for example between two poly lines or around a contact, and minimum widths, for example of a metal 1 wire.',
    'DRC, the design rule check, runs those rules over the whole layout and flags every shape that breaks one.' ] },
  { id: 'drc-vs-lvs', u: 'cells', q: 'What is the difference between DRC and LVS?', tags: ['drc', 'lvs', 'layout versus schematic', 'sign off'], a: [
    'DRC asks whether the layout can be manufactured. It checks the shapes against the design rules: widths, spacings and so on.',
    'LVS, layout versus schematic, asks whether the layout is the circuit you meant. It extracts the devices and connections from the layout and compares them with the netlist.',
    'A layout can pass DRC and still fail LVS, for example with two nets shorted by a clean, rule abiding wire.' ] },
];
