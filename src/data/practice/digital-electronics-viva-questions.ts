// Digital electronics viva questions: model answers grouped by syllabus unit, shown by src/components/tools/QAList.astro.
// Every number in an answer is computed below with src/sim/digital-electronics-viva-questions.js, and
// scripts/test-sims.mjs recomputes the same values independently, so a wrong figure fails the build.
// a = answer blocks: a string is a paragraph, { m } is a formula line. fig = a logic sketch key from FIGS.
// Complements are written with a prime (A′), so no overline can join two letters.
import * as E from '../../sim/digital-electronics-viva-questions.js';
const n = E.num;

export type Block = string | { m: string };
export type QA = { id: string; u: string; q: string; a: Block[]; fig?: string; tags?: string[] };

export const UNITS: { id: string; name: string }[] = [
  { id: 'codes', name: 'Number systems and codes' },
  { id: 'boolean', name: 'Gates and Boolean algebra' },
  { id: 'comb', name: 'Combinational circuits' },
  { id: 'seq', name: 'Latches and flip flops' },
  { id: 'counters', name: 'Counters and registers' },
  { id: 'families', name: 'Logic families, memory, ADC and DAC' },
];

// Worked values used in the answers (and checked again in scripts/test-sims.mjs).
const kDc = E.kmap(4, [1, 3, 7, 11, 15], [0, 2, 5]);
const sync6 = E.syncCounter(6);
export const V = {
  frac: E.fracToBin(13.25),
  hex3af: E.fromBase('3AF', 16),
  bin3af: E.group(E.toBase(0x3af, 2), 4),
  b6: E.toBase(0xb6, 16),
  bcd59: E.bcd(59),
  bin59: E.toBase(59, 2),
  bcdAdd: E.bcdAdd(7, 8),
  x3of5: E.excess3(5),
  x3of4: E.excess3(4),
  x3of59: E.excess3(59),
  gray13: E.toBase(E.binToGray(13), 2, 4),
  bin13: E.toBase(13, 2, 4),
  grayBack: E.grayToBinBits('1110'),
  grayBackDec: E.grayToBin(0b1110),
  sm6: E.signMag(-6),
  oc6: E.onesComp(-6),
  tc6: E.twosComp(-6),
  ocZero: E.onesComp(0) + ' and ' + E.invert(E.onesComp(0)),
  ovf: E.addSigned(100, 50),
  range8: E.signedRange(8),
  par: { even: E.parityBit('1011001', 'even'), odd: E.parityBit('1011001', 'odd'), ones: E.ones('1011001') },
  asciiA: E.ascii('A'),
  asciiABin: E.toBase(E.ascii('A'), 2, 7),
  asciia: E.ascii('a'),
  m5: E.minterm(5),
  M5: E.maxterm(5),
  fn2: E.functionsOf(2),
  corners: E.kmap(4, [0, 2, 8, 10]).sop.text,
  kDc: { sop: kDc.sop.text, pos: kDc.pos.text },
  par3: E.mintermsOf(3, (a: number, b: number, c: number) => a ^ b ^ c),
  carry3: E.mintermsOf(3, (a: number, b: number, c: number) => E.fullAdder(a, b, c).c),
  sum3: E.mintermsOf(3, (a: number, b: number, c: number) => E.fullAdder(a, b, c).s),
  sel8: E.selectLines(8),
  sel16: E.selectLines(16),
  prio: E.priorityEncode([0, 1, 0, 1]),
  rcaDelay: E.rippleCarryDelay(4),
  rca16: E.rippleCarryDelay(16),
  sub: E.twosSub(25, 37),
  subPos: E.twosSub(37, 25),
  fmax: E.fmax(5e-9, 12e-9, 3e-9),
  ffMod10: E.ffNeeded(10),
  ffMod6: E.ffNeeded(6),
  ffMod100: E.ffNeeded(100),
  reset6: E.resetGate(6),
  reset10: E.resetGate(10),
  ripF: E.rippleFmax(4, 10e-9),
  decade: 1e3 / 10,
  johnson3: E.johnsonSeq(3),
  ring4: E.ringSeq(4),
  siso4: E.sisoClocks(4),
  shl: { from: E.toBase(3, 2, 4), to: E.toBase(6, 2, 4) },
  sync6,
  sync6run: E.runSync(6, sync6.ins, 6, 2).seq.map((s: number) => E.toBase(s, 2, 3)),
  nmC: E.noiseMargin({ voh: E.LS.vohClassic, vih: E.LS.vih, vil: E.LS.vil, vol: E.LS.vol }),
  nmTI: E.noiseMargin({ voh: E.LS.vohTI, vih: E.LS.vih, vil: E.LS.vil, vol: E.LS.vol }),
  fanLS: E.fanOut(E.LS),
  fanStd: E.fanOut(E.STD),
  lsLow: E.LS.iol / E.LS.iil,
  lsHigh: E.LS.ioh / E.LS.iih,
  tpd: E.avgTpd(E.LS.tplh, E.LS.tphl),
  pdp: E.powerDelay(2e-3, 10e-9),
  addr2k: E.addrLines(2048),
  bits2k: E.memBits(2048, 8),
  chips: E.chipsNeeded(2048, 8, 1024, 4),
  addr64k: E.addrLines(65536),
  lsb8: E.dacLsb(5, 8),
  pct8: E.dacPctRes(8),
  half8: E.dacOut(128, 5, 8),
  r2r: E.dacOut(0b1010, 10, 4),
  adc: E.adcCode(3.2, 5, 8),
  adcBin: E.toBase(E.adcCode(3.2, 5, 8), 2, 8),
  flash8: E.flashComparators(8),
  flash3: E.flashComparators(3),
  sar8: E.sarClocks(8),
};
const mv = (v: number) => n(v * 1e3);

export const QUESTIONS: QA[] = [
  // ---------- Number systems and codes ----------
  { id: 'decimal-fraction-binary', u: 'codes', q: 'Convert 13.25 from decimal to binary.', tags: ['binary', 'fraction', 'conversion'], a: [
    'Treat the whole number and the fraction separately. Divide 13 by 2 again and again and read the remainders from the bottom up, which gives 1101.',
    `For 0.25, multiply by 2 and write down the whole number part each time: 0.25 × 2 = 0.5, so the bit is 0. Then 0.5 × 2 = 1.0, so the bit is 1, and the fraction left is zero.`,
    { m: `13.25 = ${V.frac.text} (binary)` },
    'Read the fraction bits from the top down, the opposite of the division method. Check: 8 + 4 + 1 + 0.25 = 13.25.' ] },
  { id: 'hex-to-decimal', u: 'codes', q: 'Convert hexadecimal 3AF to decimal and to binary.', tags: ['hexadecimal', 'hex', 'base 16'], a: [
    'Each hex digit has a weight that is a power of 16. A is 10 and F is 15.',
    { m: `3 × 256 + 10 × 16 + 15 = ${V.hex3af}` },
    `For binary, write each hex digit as 4 bits: 3 = 0011, A = 1010, F = 1111. So 3AF = ${V.bin3af}.`,
    'No division is needed, because 16 is 2 to the power 4. That is why engineers like hex.' ] },
  { id: 'why-hex-octal', u: 'codes', q: 'Why do we use hexadecimal and octal when computers work in binary?', tags: ['hex', 'octal', 'shorthand'], a: [
    'They are short ways to write binary. One hex digit stands for exactly 4 bits, and one octal digit for exactly 3 bits. So you can convert by grouping, with no arithmetic.',
    `For example, 1011 0110 in binary is ${V.b6} in hex. Reading a memory address or a register value as two hex digits is much easier than reading eight 1s and 0s.`,
    'Octal was popular on older machines with 12 and 36 bit words. Hex took over once 8 bit bytes became the standard.' ] },
  { id: 'bcd-vs-binary', u: 'codes', q: 'What is BCD, and how is it different from pure binary?', tags: ['bcd', '8421', 'binary coded decimal'], a: [
    'In BCD (binary coded decimal), each decimal digit gets its own 4 bit group. Pure binary converts the whole number in one go.',
    { m: `59 in BCD = ${V.bcd59}` },
    { m: `59 in binary = ${V.bin59}` },
    'BCD uses more bits (8 here against 6), and the codes 1010 to 1111 are never used. But it is easy to send to a seven segment display, which is why meters, clocks and calculators use it.' ] },
  { id: 'bcd-addition', u: 'codes', q: 'How do you add two BCD digits, for example 7 + 8?', tags: ['bcd adder', 'add 6', 'correction'], a: [
    `First add them as ordinary binary: 0111 + 1000 = ${V.bcdAdd.rawBin}. That is ${V.bcdAdd.raw}, which is not a valid BCD digit.`,
    'When the sum is more than 9, or a carry comes out of the 4 bits, add 6 (0110) to correct it.',
    { m: `1111 + 0110 = ${E.group(V.bcdAdd.corrected, 4)}` },
    `Read it as two BCD digits, ${V.bcdAdd.bcd}, which is 15. Adding 6 works because 6 is the number of unused codes, from 1010 to 1111, that the sum has to skip over.` ] },
  { id: 'excess-3-code', u: 'codes', q: 'What is excess-3 code, and why is it called self complementing?', tags: ['xs-3', 'excess 3', 'non weighted'], a: [
    'Excess-3 adds 3 to each decimal digit and then writes the result as 4 bit binary.',
    { m: `5 in excess-3 = ${V.x3of5}` },
    `It is self complementing because inverting every bit gives the 9's complement. The 9's complement of 5 is 4, and 4 in excess-3 is ${V.x3of4}, which is ${V.x3of5} with every bit flipped.`,
    'This made decimal subtraction simple in older calculators. Excess-3 is a non weighted code, so its bit positions have no fixed values.' ] },
  { id: 'gray-code', u: 'codes', q: 'What is Gray code, and how do you convert binary to Gray?', tags: ['gray code', 'reflected binary', 'unit distance', 'encoder'], a: [
    'In Gray code only one bit changes between one number and the next. That is why it is called a unit distance code.',
    'To convert, keep the first bit as it is. Each following Gray bit is the XOR of that binary bit and the binary bit on its left.',
    { m: `13 = ${V.bin13} (binary)` },
    { m: `→ ${V.gray13} (Gray)` },
    'Rotary shaft encoders use it, because a reading taken in the middle of a change can only be wrong by one step. K map rows and columns also follow Gray order.' ] },
  { id: 'gray-to-binary', u: 'codes', q: 'How do you convert Gray code back to binary?', tags: ['gray code', 'xor', 'conversion'], a: [
    'Copy the first bit. Then XOR each new Gray bit with the binary bit you have just written, not with the Gray bit.',
    'For Gray 1110: the first binary bit is 1. Next, 1 XOR 1 = 0. Then 0 XOR 1 = 1. Then 1 XOR 0 = 1.',
    { m: `Gray 1110 → binary ${V.grayBack} = ${V.grayBackDec}` },
    'In hardware this needs a chain of XOR gates, so the last bit has to wait for all the earlier ones. Binary to Gray has no such chain.' ] },
  { id: 'signed-forms', u: 'codes', q: 'Write −6 in sign magnitude, 1\'s complement and 2\'s complement form using 8 bits.', tags: ['signed numbers', 'ones complement', 'twos complement', 'negative'], a: [
    'All three start from +6 = 00000110 and differ only in how the negative is shown.',
    { m: `Sign magnitude: ${V.sm6}` },
    { m: `1's complement: ${V.oc6}` },
    { m: `2's complement: ${V.tc6}` },
    `Sign magnitude just sets the top bit. 1's complement inverts every bit, and 2's complement adds 1 to that. The first two both have two zeros (for 1's complement they are ${V.ocZero}), which complicates the hardware. 2's complement has only one zero, and that is why computers use it.` ] },
  { id: 'twos-overflow', u: 'codes', q: 'When does overflow happen in 2\'s complement addition?', tags: ['overflow', 'signed', 'carry'], a: [
    `An 8 bit signed number covers ${n(V.range8[0])} to +${V.range8[1]}. Overflow happens when the true answer falls outside that range.`,
    `Example: 100 + 50 = 150. The adder gives ${V.ovf.result}, which reads as ${n(V.ovf.value)}.`,
    'The rule is easy to check: overflow happens only when both inputs have the same sign and the result has the other sign. Adding a positive and a negative number can never overflow.',
    'In hardware, overflow is the XOR of the carry into the sign bit and the carry out of it.' ] },
  { id: 'parity-bit', u: 'codes', q: 'What is a parity bit? Find the even and odd parity bits for 1011001.', tags: ['parity', 'error detection', 'even parity', 'odd parity'], a: [
    'A parity bit is one extra bit added so that the total number of 1s is even (even parity) or odd (odd parity). The receiver counts the 1s again to check the data.',
    `1011001 has ${V.par.ones} ones, which is already even. So the even parity bit is ${V.par.even} and the odd parity bit is ${V.par.odd}.`,
    'Parity catches any single bit error, but two flipped bits cancel out and pass unnoticed. It cannot say which bit is wrong either, so it cannot correct anything. A Hamming code can.' ] },
  { id: 'weighted-codes', u: 'codes', q: 'What is the difference between weighted and non weighted codes?', tags: ['8421', '2421', 'excess-3', 'gray'], a: [
    'In a weighted code, every bit position has a fixed value, and you add the weights of the 1s to get the digit. 8421 BCD and 2421 are weighted codes. In 8421, 0110 = 4 + 2 = 6.',
    'In a non weighted code, the positions have no fixed values. Excess-3 and Gray code are the usual examples.',
    'Non weighted codes are chosen for some other useful property, such as self complementing in excess-3 or a single bit change in Gray code.' ] },
  { id: 'ascii-code', u: 'codes', q: 'What is ASCII, and how many bits does it use?', tags: ['ascii', 'alphanumeric code', 'character'], a: [
    'ASCII (American Standard Code for Information Interchange) is an alphanumeric code. It gives a 7 bit number to each letter, digit, symbol and control character, so it has 128 codes.',
    { m: `'A' = ${V.asciiA} = ${V.asciiABin}` },
    `Lowercase 'a' is ${V.asciia}, exactly 32 more, so only one bit differs between the cases. In practice it is stored in an 8 bit byte, and the spare bit was once used for parity.` ] },

  // ---------- Logic gates and Boolean algebra ----------
  { id: 'nand-as-not', u: 'boolean', q: 'How do you use a NAND gate as a NOT gate?', fig: 'nandnot', tags: ['nand', 'inverter', 'universal gate'], a: [
    'There are two ways. Tie both inputs together, so the gate sees A and A:',
    { m: 'Y = (A · A)′ = A′' },
    'Or hold one input at logic 1, so the output is (A · 1)′ = A′.',
    'In a lab, tying the inputs together is the usual choice. With TTL it does load the driving gate a little more, so with a long chain of gates some people prefer the second method.' ] },
  { id: 'xor-from-nand', u: 'boolean', q: 'How many NAND gates do you need to build an XOR gate?', tags: ['xor', 'nand only', 'universal gate'], a: [
    'Four. The first NAND makes X = (AB)′. The second and third make (A · X)′ and (B · X)′. The fourth NANDs those two together.',
    { m: 'Y = ((A·X)′ · (B·X)′)′ = A ⊕ B' },
    'The trick is that the first gate is shared. Working it out directly from the SOP form, A′B + AB′, would take five NAND gates.' ] },
  { id: 'and-from-nor', u: 'boolean', q: 'How do you make an AND gate using only NOR gates?', tags: ['nor', 'nor only', 'and'], a: [
    'Invert both inputs with two NOR gates (inputs tied), then feed A′ and B′ into a third NOR gate.',
    { m: '(A′ + B′)′ = A · B' },
    'That is De Morgan\'s law used backwards, and it takes three NOR gates. In the same way, an OR gate from NANDs needs three NAND gates.' ] },
  { id: 'de-morgan-theorems', u: 'boolean', q: 'State De Morgan\'s theorems and prove one with a truth table.', tags: ['de morgan', 'complement', 'theorem'], a: [
    'First theorem: the complement of a product is the sum of the complements. Second theorem: the complement of a sum is the product of the complements.',
    { m: '(A · B)′ = A′ + B′' },
    { m: '(A + B)′ = A′ · B′' },
    'To prove the first, write all four input pairs. (AB)′ is 1, 1, 1, 0, and A′ + B′ is also 1, 1, 1, 0, so the two are equal. A quick way to remember it: break the bar and change the sign.' ] },
  { id: 'absorption-laws', u: 'boolean', q: 'Prove that A + AB = A and A + A′B = A + B.', tags: ['absorption', 'boolean laws', 'simplification'], a: [
    'For the first, take A common:',
    { m: 'A + AB = A(1 + B) = A · 1 = A' },
    'For the second, use the distributive law of OR over AND:',
    { m: 'A + A′B = (A + A′)(A + B)' },
    { m: '= A + B' },
    'Both come up often when you simplify by hand. The second one is the one students forget, because there is no rule like it in ordinary algebra.' ] },
  { id: 'sop-pos-forms', u: 'boolean', q: 'What are SOP and POS forms? What makes a form canonical?', tags: ['sum of products', 'product of sums', 'canonical'], a: [
    'SOP (sum of products) ORs together AND terms, such as AB + A′C. POS (product of sums) ANDs together OR terms, such as (A + B)(A′ + C).',
    'A form is canonical, or standard, when every term contains every variable, either true or complemented. Canonical SOP is a sum of minterms and canonical POS is a product of maxterms.',
    'SOP is built with AND gates feeding an OR gate, or all NAND gates. POS is built with OR gates feeding an AND gate, or all NOR gates.' ] },
  { id: 'minterm-maxterm', u: 'boolean', q: 'What is the difference between a minterm and a maxterm?', tags: ['minterm', 'maxterm', 'sigma', 'pi'], a: [
    'A minterm is an AND term that is 1 for exactly one input row. A maxterm is an OR term that is 0 for exactly one input row.',
    { m: `m5 = ${V.m5}` },
    { m: `M5 = ${V.M5}` },
    'Row 5 is A = 1, B = 0, C = 1. In the minterm, a 0 bit shows up as a complemented variable, and in the maxterm a 1 bit does. Mj is always the complement of mj.' ] },
  { id: 'kmap-gray-order', u: 'boolean', q: 'Why are K map rows and columns written as 00, 01, 11, 10?', tags: ['karnaugh map', 'gray code', 'adjacent cells'], a: [
    'That is Gray code order. Any two cells that touch differ in only one variable.',
    'When two touching cells are both 1, the variable that changes between them drops out. That is the rule XY + XY′ = X, done by eye.',
    'If the map used plain binary order, 01 would sit next to 10. Those differ in two bits, so the groups would give wrong answers. The edges also wrap around, so the left and right columns count as neighbours.' ] },
  { id: 'kmap-grouping', u: 'boolean', q: 'What are the rules for grouping cells in a K map?', tags: ['karnaugh map', 'pairs', 'quads', 'octets'], a: [
    'Groups must be rectangles of 1, 2, 4, 8 or 16 cells. A group of 3 or 6 is never allowed. Make each group as big as you can, use as few groups as you can, and overlap them freely.',
    'A pair removes one variable, a quad removes two and an octet removes three. The edges wrap, so the four corners of a 4 variable map are one quad:',
    { m: `Σm(0, 2, 8, 10) = ${V.corners}` },
    'Students often miss that corner quad in a viva, so look for it first.' ] },
  { id: 'dont-care', u: 'boolean', q: 'What are don\'t care conditions, and how do you use them in a K map?', tags: ['dont care', 'x', 'bcd', 'karnaugh map'], a: [
    'A don\'t care is an input combination that never happens, or whose output does not matter. A BCD circuit never sees 1010 to 1111, so those six inputs are don\'t cares.',
    'Mark them X on the map. Treat an X as 1 when it makes a group bigger, and ignore it otherwise. You never have to cover an X.',
    { m: 'F = Σm(1, 3, 7, 11, 15)' },
    { m: '+ d(0, 2, 5)' },
    { m: `F = ${V.kDc.sop}` },
    'Here the X cells 0 and 2 complete the quad A′B′. Without them you would need a longer expression.' ] },
  { id: 'kmap-limits', u: 'boolean', q: 'What are the limits of the K map method?', tags: ['quine mccluskey', 'tabulation', 'karnaugh map'], a: [
    'It works well up to 4 variables and is still manageable at 5. Beyond that, finding adjacent cells by eye becomes unreliable.',
    'It also depends on how good you are at spotting groups, so two students can end up with different answers that both work.',
    'For more variables, use the Quine McCluskey tabulation method. It follows fixed steps, so a computer can do it. Logic synthesis tools use methods like Espresso, which build on the same idea.' ] },
  { id: 'duality-principle', u: 'boolean', q: 'What is the principle of duality in Boolean algebra?', tags: ['duality', 'dual', 'boolean laws'], a: [
    'If a Boolean identity is true, its dual is also true. To get the dual, swap AND with OR and swap 0 with 1. Leave the variables alone.',
    'Example: A + 0 = A has the dual A · 1 = A. And A + BC = (A + B)(A + C) has the dual A(B + C) = AB + AC.',
    'So every law in Boolean algebra comes as a pair, and once you have proved one you get the other for free. Do not mix this up with the complement, which also inverts the variables.' ] },
  { id: 'boolean-functions-count', u: 'boolean', q: 'How many different Boolean functions can be made from two variables?', tags: ['truth table', 'functions', 'combinations'], a: [
    'Two variables give 4 rows in the truth table. Each row can have an output of 0 or 1, so the number of different output columns is 2 to the power 4.',
    { m: `2^(2^2) = ${V.fn2}` },
    'These 16 include the constants 0 and 1, A, B, their complements, AND, OR, NAND, NOR, XOR, XNOR and the two implication functions. For n variables the formula is 2 to the power 2^n.' ] },
  { id: 'xor-uses', u: 'boolean', q: 'What are the main uses of the XOR gate?', tags: ['xor', 'controlled inverter', 'parity generator'], a: [
    'XOR is a controlled inverter. A ⊕ 0 = A and A ⊕ 1 = A′, so one input decides whether the other passes through as it is or gets inverted.',
    'That makes it the core of the adder and subtractor, parity generators and checkers, binary to Gray converters and comparators.',
    'A chain of XOR gates gives 1 when an odd number of inputs are 1, so it generates the parity bit directly. XNOR gives 1 when the two inputs are equal, which is exactly a 1 bit equality check.' ] },

  // ---------- Combinational circuits ----------
  { id: 'half-adder', u: 'comb', q: 'Draw a half adder and write its equations.', fig: 'halfadder', tags: ['adder', 'sum', 'carry', 'xor'], a: [
    'A half adder adds two bits and gives a sum and a carry.',
    { m: 'S = A ⊕ B' },
    { m: 'C = A · B' },
    'So it needs one XOR gate and one AND gate. Its limitation is that it has no input for a carry coming from the previous stage. That is why it can only be used for the lowest bit, and a full adder is needed for the others.' ] },
  { id: 'full-adder', u: 'comb', q: 'How is a full adder different from a half adder? Write its equations.', tags: ['full adder', 'carry in', 'carry out'], a: [
    'A full adder adds three bits: A, B and the carry in from the previous stage.',
    { m: 'S = A ⊕ B ⊕ Cin' },
    { m: 'Cout = AB + Cin(A ⊕ B)' },
    `As minterms, S = Σm(${V.sum3.join(', ')}) and Cout = Σm(${V.carry3.join(', ')}). You can build one from two half adders and an OR gate that combines their two carries.` ] },
  { id: 'ripple-carry-delay', u: 'comb', q: 'Why is a ripple carry adder slow, and how does a carry look ahead adder help?', tags: ['ripple carry', 'carry lookahead', 'propagation delay'], a: [
    'In a ripple carry adder, each full adder has to wait for the carry from the one before it. If each stage adds about 2 gate delays to the carry, then:',
    { m: `4 bits: ${V.rcaDelay} gate delays` },
    { m: `16 bits: ${V.rca16} gate delays` },
    'So the delay grows in step with the number of bits.',
    'A carry look ahead adder works out every carry at once from the generate terms (G = AB) and propagate terms (P = A ⊕ B) of all the bits. The delay then stays roughly the same as the word gets longer, but the circuit needs more gates.' ] },
  { id: 'half-subtractor', u: 'comb', q: 'Write the equations of a half subtractor.', tags: ['subtractor', 'borrow', 'difference'], a: [
    'A half subtractor works out A − B for two bits. It gives a difference D and a borrow Bo.',
    { m: 'D = A ⊕ B' },
    { m: 'Bo = A′ · B' },
    'The difference is the same XOR as in a half adder. The borrow is 1 only when A = 0 and B = 1, because that is the only case where you have to borrow. So it is the half adder with one inverter added.' ] },
  { id: 'adder-subtractor', u: 'comb', q: 'How can one 4 bit adder also do subtraction?', tags: ['adder subtractor', 'twos complement', 'mode control'], a: [
    'Put an XOR gate in each B input, all driven by a mode line M, and connect M to the carry in as well.',
    'With M = 0, the XOR gates pass B through and the carry in is 0, so the circuit works out A + B.',
    'With M = 1, the XOR gates invert B and the carry in adds 1. That makes the 2\'s complement of B, so the same adder works out A − B. This is how the ALU in every processor subtracts.' ] },
  { id: 'multiplexer', u: 'comb', q: 'What is a multiplexer? How many select lines does a 16 to 1 mux need?', tags: ['mux', 'data selector', 'select lines'], a: [
    'A multiplexer (mux) is a data selector. It has many data inputs and one output, and the select lines decide which input reaches the output.',
    `With n select lines it can choose from 2^n inputs. So an 8 to 1 mux needs ${V.sel8} select lines and a 16 to 1 mux needs ${V.sel16}.`,
    'Uses: sharing one line between several signals, building any logic function, and the data path inside processors. You can also build bigger muxes from smaller ones; five 4 to 1 muxes make a 16 to 1.' ] },
  { id: 'mux-logic-function', u: 'comb', q: 'How do you build F = Σm(1, 2, 4, 7) with an 8 to 1 multiplexer?', tags: ['mux', 'implementation', 'minterms'], a: [
    'Connect A, B and C to the three select lines. Then tie each data input to 1 or 0 according to the truth table.',
    'Here I1, I2, I4 and I7 go to logic 1, and I0, I3, I5 and I6 go to logic 0. For any input, the mux picks the matching row of the truth table.',
    `This function is in fact A ⊕ B ⊕ C, since odd parity of three bits is Σm(${V.par3.join(', ')}). You can also put A and B on the select lines of a 4 to 1 mux. Each data input then becomes 0, 1, C or C′, so the smaller mux does the same job.` ] },
  { id: 'demux-vs-decoder', u: 'comb', q: 'What is the difference between a demultiplexer and a decoder?', tags: ['demux', 'decoder', 'enable'], a: [
    'A demux takes one data input and sends it to one of many outputs, chosen by the select lines. A decoder takes an n bit code and makes exactly one of its 2^n outputs active.',
    'They are really the same circuit. Take a 2 to 4 decoder with an enable pin, use the enable as the data input, and it becomes a 1 to 4 demux. That is why chip makers sell them as one part, the decoder/demultiplexer.',
    'Decoders are used to select memory chips and to drive displays.' ] },
  { id: 'decoder-full-adder', u: 'comb', q: 'How do you build a full adder with a 3 to 8 decoder?', tags: ['decoder', 'full adder', 'minterm'], a: [
    'A 3 to 8 decoder makes every minterm of A, B and Cin. So any 3 input function only needs an OR gate on the right outputs, numbered below:',
    { m: `S = OR of ${V.sum3.join(', ')}` },
    { m: `Cout = OR of ${V.carry3.join(', ')}` },
    'So the circuit is one decoder plus two 4 input OR gates. If the decoder has active low outputs, use NAND gates instead of OR gates.' ] },
  { id: 'priority-encoder', u: 'comb', q: 'What is a priority encoder, and why is it needed?', tags: ['encoder', 'priority', 'interrupt'], a: [
    'A plain encoder does the opposite of a decoder: one active input out of 2^n gives an n bit code. If two inputs are active at once, a plain encoder gives a wrong code.',
    `A priority encoder solves this by always encoding the highest numbered active input. In a 4 to 2 priority encoder with D3 and D1 both high, the output is ${V.prio}, the code for D3.`,
    'It also has a valid output that shows when at least one input is active. Interrupt controllers and keyboard encoders use priority encoders.' ] },
  { id: 'magnitude-comparator', u: 'comb', q: 'Design a 1 bit magnitude comparator.', tags: ['comparator', 'equality', 'xnor'], a: [
    'It has three outputs, one for each result.',
    { m: 'A > B: A · B′' },
    { m: 'A = B: (A ⊕ B)′' },
    { m: 'A < B: A′ · B' },
    'For more bits, start from the most significant bit. The numbers are equal only if every bit pair is equal. Otherwise the first bit pair that differs, going from the top, decides which number is bigger.' ] },
  { id: 'binary-to-gray-converter', u: 'comb', q: 'Design a 4 bit binary to Gray code converter.', tags: ['code converter', 'gray code', 'xor'], a: [
    'Write the truth table for 16 inputs and simplify each output with a K map. You get one XOR gate per output, except for the first bit:',
    { m: 'G3 = B3' },
    { m: 'G2 = B3 ⊕ B2, G1 = B2 ⊕ B1' },
    { m: 'G0 = B1 ⊕ B0' },
    'So it takes three XOR gates. The Gray to binary converter also uses three XOR gates, but they form a chain: B2 = G3 ⊕ G2, then B1 = B2 ⊕ G1, and so on.' ] },
  { id: 'seven-segment-decoder', u: 'comb', q: 'What does a BCD to seven segment decoder do?', tags: ['seven segment', '7447', '7448', 'display'], a: [
    'It turns a 4 bit BCD digit into the seven signals, a to g, that light the right segments to show that digit. For 7, only a, b and c are on.',
    'The output polarity has to match the display. A common anode display needs active low outputs, such as the 7447 decoder and driver. A common cathode display needs active high outputs, such as the 7448.',
    'Each segment still needs its own current limiting resistor, so the LEDs and the chip are not overloaded.' ] },
  { id: 'static-hazard', u: 'comb', q: 'What is a static hazard, and how do you remove it?', tags: ['hazard', 'glitch', 'consensus term'], a: [
    'A static hazard is a short unwanted glitch at the output when one input changes, even though the output should stay the same. It happens because two paths through the circuit have different delays.',
    'Example: F = AB + A′C with B = C = 1. When A changes, one AND term turns off a little before the other turns on, and F can drop briefly to 0.',
    'The fix is to add the redundant consensus term BC, which covers the gap between the two groups on the K map:',
    { m: 'F = AB + A′C + BC' } ] },

  // ---------- Latches and flip flops ----------
  { id: 'nor-sr-latch', u: 'seq', q: 'Draw an SR latch using NOR gates and explain how it works.', fig: 'srlatch', tags: ['sr latch', 'nor', 'set', 'reset', 'memory'], a: [
    'Two NOR gates are cross coupled, so each output feeds back into an input of the other gate. That feedback is what stores the bit.',
    'S = 1, R = 0 sets Q to 1. S = 0, R = 1 resets Q to 0. S = R = 0 holds the last state, and that is the memory.',
    'S = R = 1 drives both outputs to 0, so it is not allowed. The NAND version works the same way, except its inputs are active low.' ] },
  { id: 'gated-d-latch', u: 'seq', q: 'How does a D latch avoid the invalid state of the SR latch?', tags: ['d latch', 'gated latch', 'transparent latch'], a: [
    'It has one data input D. D goes to S, and D′ goes to R through an inverter. S and R are now always opposite, so the S = R = 1 case cannot happen.',
    'While the enable is high, Q follows D, which is why it is called a transparent latch. When the enable goes low, Q holds the last value.',
    'The 74HC373 octal latch works this way. It is used to hold an address on a bus that carries both address and data.' ] },
  { id: 'jk-characteristic', u: 'seq', q: 'Write the characteristic table and equation of a JK flip flop.', tags: ['jk flip flop', 'characteristic equation', 'toggle'], a: [
    'J = 0, K = 0: no change. J = 0, K = 1: reset, Q = 0. J = 1, K = 0: set, Q = 1. J = 1, K = 1: toggle, Q becomes Q′.',
    { m: 'Q(next) = J·Q′ + K′·Q' },
    'The toggle row is what makes the JK more useful than the SR. There is no forbidden input. With J and K tied together it becomes a T flip flop, which is the basic part of every counter.' ] },
  { id: 'master-slave-jk', u: 'seq', q: 'How does a master slave JK flip flop work?', tags: ['master slave', 'jk', 'clock'], a: [
    'It uses two latches in series. The master is enabled while the clock is high, and the slave while the clock is low, through an inverter.',
    'While the clock is high, the master takes in J and K but the slave is closed, so Q cannot change. When the clock falls, the master closes and the slave copies it to Q.',
    'So the output changes only once per clock cycle, and the feedback from Q cannot race around. One catch remains: the master can catch a short glitch on J or K while the clock is high. Modern edge triggered flip flops do not have this problem.' ] },
  { id: 't-flip-flop', u: 'seq', q: 'What is a T flip flop, and where is it used?', tags: ['t flip flop', 'toggle', 'frequency divider'], a: [
    'T stands for toggle. With T = 0 the output holds, and with T = 1 the output flips at every clock edge.',
    { m: 'Q(next) = T ⊕ Q' },
    'You do not usually buy a T flip flop as a chip. You make one from a JK by tying J = K = T, or from a D by feeding D = T ⊕ Q.',
    'With T held at 1 it divides the clock frequency by 2, so it is the building block of counters.' ] },
  { id: 'excitation-table', u: 'seq', q: 'What is an excitation table? Give it for the JK flip flop.', tags: ['excitation table', 'jk', 'counter design'], a: [
    'A characteristic table tells you the next state for given inputs. An excitation table works the other way round: for a transition you want, it tells you which inputs to apply. You need it to design counters.',
    `For JK: 0 → 0 needs J, K = ${E.jkExcite(0, 0).join(', ')}. 0 → 1 needs ${E.jkExcite(0, 1).join(', ')}. 1 → 0 needs ${E.jkExcite(1, 0).join(', ')}. 1 → 1 needs ${E.jkExcite(1, 1).join(', ')}.`,
    'X is a don\'t care. Every JK row has one, and that is why JK based counters simplify so nicely. For a D flip flop it is simple: D equals the next state.' ] },
  { id: 'flip-flop-conversion', u: 'seq', q: 'How do you convert a JK flip flop into a D flip flop, and a D into a T?', tags: ['conversion', 'jk to d', 'd to t'], a: [
    'JK to D: connect J = D and K = D′ through an inverter. J and K are now always opposite, so the flip flop just sets or resets to follow D.',
    'D to T: put an XOR gate in front, D = T ⊕ Q. With T = 1, D becomes Q′, so the output toggles.',
    'The general method: write the truth table of the flip flop you want, use the excitation table of the one you have to fill in its inputs, then simplify with a K map.' ] },
  { id: 'setup-hold-time', u: 'seq', q: 'What are setup time and hold time? How do they limit the clock speed?', tags: ['setup time', 'hold time', 'timing', 'maximum frequency'], a: [
    'Setup time is how long the input must be steady before the clock edge. Hold time is how long it must stay steady after the edge. Break either and the flip flop can store the wrong value.',
    'Between two flip flops, the clock period must cover clock to Q delay, plus the logic delay, plus setup time. With 5 ns, 12 ns and 3 ns:',
    { m: `fmax = 1 / 20 ns = ${n(V.fmax / 1e6)} MHz` },
    'A hold time problem cannot be fixed by slowing the clock, so it is the more dangerous of the two.' ] },
  { id: 'metastability', u: 'seq', q: 'What is metastability in a flip flop?', tags: ['metastable', 'synchroniser', 'asynchronous input'], a: [
    'If the input changes inside the setup and hold window, the flip flop can get stuck halfway between 0 and 1 for a while before it settles. That in between state is metastability.',
    'It cannot be removed completely, only made very unlikely. The usual fix is a synchroniser: two flip flops in series, so the first one has a whole clock period to settle.',
    'It matters for every signal that does not come from the same clock, such as push buttons, sensors and data from another clock domain.' ] },
  { id: 'preset-clear', u: 'seq', q: 'What are preset and clear inputs on a flip flop?', tags: ['preset', 'clear', 'asynchronous', '7474'], a: [
    'They are asynchronous inputs. They act right away, without waiting for a clock edge. Preset forces Q = 1 and clear forces Q = 0.',
    'On the 7474 dual D flip flop both are active low, so they are drawn with a bubble and held high in normal use. Pulling both low together is not allowed.',
    'They are used to put a counter or register in a known state at power up, and to load a starting 1 into a ring counter.' ] },
  { id: 'mealy-moore', u: 'seq', q: 'What is the difference between a Mealy and a Moore machine?', tags: ['state machine', 'fsm', 'mealy', 'moore'], a: [
    'In a Moore machine, the outputs depend only on the present state. In a Mealy machine, they depend on the present state and the present inputs.',
    'A Mealy machine often needs fewer states and responds one clock earlier. But a glitch on an input can reach the output directly.',
    'A Moore machine is safer, because its outputs change only at a clock edge. A sequence detector, such as one that spots 101, is the classic viva example that can be drawn both ways.' ] },

  // ---------- Counters and registers ----------
  { id: 'ripple-vs-synchronous', u: 'counters', q: 'What is the difference between an asynchronous and a synchronous counter?', tags: ['ripple counter', 'synchronous counter', 'propagation delay'], a: [
    'In an asynchronous (ripple) counter, only the first flip flop gets the clock. Each one after that is clocked by the output of the one before. In a synchronous counter, every flip flop shares the same clock.',
    'A ripple counter is simple, but the delays add up. With 4 stages of 10 ns each:',
    { m: 'fmax = 1 / (4 × 10 ns)' },
    { m: `= ${n(V.ripF / 1e6)} MHz` },
    'Its outputs also pass through wrong states for a moment while the change ripples through, which can cause glitches in decoders. Synchronous counters need more gates but avoid both problems.' ] },
  { id: 'two-bit-ripple-counter', u: 'counters', q: 'Explain a 2 bit ripple counter with its sequence.', fig: 'ripple2', tags: ['ripple counter', 'asynchronous', 'frequency divider'], a: [
    'Two T flip flops have T held at 1. The clock drives FF0, and Q0 drives the clock of FF1. Both change state on a falling edge.',
    'Q0 toggles on every clock, and Q1 toggles every time Q0 falls from 1 to 0. Reading Q1 Q0, the count goes 00, 01, 10, 11, then back to 00.',
    'So Q0 is the clock divided by 2 and Q1 is the clock divided by 4. From a 1 kHz clock you get 500 Hz and 250 Hz.' ] },
  { id: 'mod-n-counter', u: 'counters', q: 'What is a mod N counter, and how many flip flops does a mod 10 counter need?', tags: ['mod n', 'modulus', 'flip flops needed'], a: [
    'A mod N counter goes through N different states and then starts again. You need the smallest number of flip flops n for which 2^n is at least N.',
    `Mod 6 needs ${V.ffMod6}, mod 10 needs ${V.ffMod10} and mod 100 needs ${V.ffMod100}.`,
    `For a ripple mod 10 counter, let it count to 10 (${V.reset10.bin}) and use a NAND gate on ${V.reset10.qs.join(' and ')} to clear all the flip flops at once. State 1010 lasts only a few nanoseconds, so the count you see is 0 to 9.` ] },
  { id: 'decade-counter', u: 'counters', q: 'What is a decade counter, and what is it used for?', tags: ['decade', 'bcd counter', '7490', 'mod 10'], a: [
    'A decade counter is a mod 10 counter that counts 0000 to 1001 in BCD and then goes back to 0000. The 7490 is the usual lab chip. Inside it are a divide by 2 stage and a divide by 5 stage, which you join to divide by 10.',
    `It is used in frequency counters, digital clocks and as a frequency divider. A 1 kHz input gives ${n(V.decade)} Hz at the last output.`,
    'Several decade counters in a row give a multi digit counter that can drive seven segment displays directly through BCD decoders.' ] },
  { id: 'up-down-counter', u: 'counters', q: 'How do you make a ripple counter count down instead of up?', tags: ['down counter', 'up down counter', 'ripple'], a: [
    'With flip flops that trigger on the falling edge, an up counter clocks each stage from the Q of the one before. To count down, clock each stage from Q′ instead.',
    'For rising edge flip flops it is the other way round: Q′ gives an up count and Q gives a down count.',
    'An up down counter puts a small switch made of gates (two ANDs and an OR, or a 2 to 1 mux) between stages, so a single control line chooses Q or Q′. The 74193 is a synchronous up down counter chip.' ] },
  { id: 'ring-counter', u: 'counters', q: 'What is a ring counter? How many states does a 4 bit ring counter have?', tags: ['ring counter', 'shift register', 'one hot'], a: [
    'A ring counter is a shift register with the last output fed back to the first input. A single 1 is loaded, usually with preset, and it circulates.',
    { m: `${V.ring4.join(' → ')}` },
    'So n flip flops give only n states, which wastes flip flops. On the other hand, each state is already decoded, with one output per state, so no gates are needed. That makes it handy for sequencing steps one by one, such as stepper motor phases.' ] },
  { id: 'johnson-counter', u: 'counters', q: 'What is a Johnson counter, and how does it differ from a ring counter?', tags: ['johnson counter', 'twisted ring', 'switch tail'], a: [
    'A Johnson counter feeds the inverted last output, Q′, back to the first input. It is also called a twisted ring counter. With 3 flip flops it counts:',
    { m: `${V.johnson3.join(', ')}` },
    `So n flip flops give 2n states: ${V.johnson3.length} states from 3 flip flops, against 3 for a ring counter. Each state can be decoded with one 2 input AND gate. It starts cleanly from all zeros after a reset, but with no extra logic it can get stuck in unused states if noise upsets it.` ] },
  { id: 'shift-register-types', u: 'counters', q: 'Name the types of shift registers. How many clocks does a 4 bit SISO register need?', tags: ['siso', 'sipo', 'piso', 'pipo', 'shift register'], a: [
    'By how data goes in and comes out: SISO (serial in, serial out), SIPO (serial in, parallel out), PISO (parallel in, serial out) and PIPO (parallel in, parallel out).',
    `In a 4 bit SISO register, it takes ${V.siso4.load} clocks to load 4 bits. The first bit is then at the output, and the last bit needs 3 more clocks, so ${V.siso4.all} clocks in total to read everything out.`,
    'SIPO and PISO convert between serial and parallel data, as in a UART or the 74HC595 used to drive LEDs from a few pins.' ] },
  { id: 'shift-multiply', u: 'counters', q: 'Why does shifting a binary number left multiply it by 2?', tags: ['shift left', 'shift right', 'multiply', 'divide'], a: [
    'Every bit moves to a position worth twice as much, and a 0 comes in on the right. So the value doubles.',
    { m: `${V.shl.from} (3) → ${V.shl.to} (6)` },
    'Shifting right halves the value and drops the remainder. For signed numbers, an arithmetic right shift copies the sign bit, so negative numbers stay negative.',
    'Processors use this because a shift is much faster than a full multiply, and a shift register does it in one clock.' ] },
  { id: 'counter-lockout', u: 'counters', q: 'What is lock out in a counter, and how is it avoided?', tags: ['lock out', 'unused states', 'self starting'], a: [
    'A counter with unused states can land in one at power up or after noise. If the unused states only lead to each other, the counter never comes back to the main count. That is lock out.',
    'To avoid it, decide where each unused state should go during design, and check that every one of them leads into the main loop. A counter like that is called self starting.',
    `The synchronous mod 6 counter worked out on this page is self starting: its unused states go ${V.sync6run.join(' → ')}.` ] },
  { id: 'synchronous-counter-design', u: 'counters', q: 'What are the steps to design a synchronous counter?', tags: ['counter design', 'state table', 'excitation', 'k map'], a: [
    `Step 1: find the number of flip flops. A mod 6 counter needs ${V.sync6.n}.`,
    'Step 2: write the state table, from present state to next state.',
    'Step 3: use the excitation table to fill in the flip flop inputs for each row, and mark unused states as don\'t cares.',
    'Step 4: simplify each input with a K map, then draw the circuit and check where the unused states go.',
    `For a mod 6 counter with JK flip flops this gives J2 = ${V.sync6.ins[0].j}, K2 = ${V.sync6.ins[0].k}, J1 = ${V.sync6.ins[1].j}, K1 = ${V.sync6.ins[1].k} and J0 = K0 = ${V.sync6.ins[2].j}.` ] },

  // ---------- Logic families, memory, ADC and DAC ----------
  { id: 'ttl-vs-cmos', u: 'families', q: 'Compare TTL and CMOS logic families.', tags: ['ttl', 'cmos', 'logic family', '74ls', '74hc'], a: [
    'TTL uses bipolar transistors and runs from 5 V. CMOS uses complementary MOSFETs and, in the 74HC series, runs from 2 V to 6 V.',
    'CMOS draws almost no current when its inputs are not changing, so its static power is tiny. TTL draws current all the time. CMOS also has better noise margins and a much higher fan out, because its inputs draw almost no current.',
    'TTL is harder to damage with static electricity and can drive heavier loads. Today almost all new logic is CMOS, and TTL is mostly found in labs and older equipment.' ] },
  { id: 'noise-margin', u: 'families', q: 'What is noise margin? Find it for 74LS TTL.', tags: ['noise margin', 'vih', 'vil', 'voh', 'vol', '74ls'], a: [
    'Noise margin is how much noise a signal can pick up between one gate and the next and still be read correctly.',
    { m: 'NM high = VOH − VIH' },
    { m: `= 2.7 − 2.0 = ${n(V.nmC.high)} V` },
    { m: 'NM low = VIL − VOL' },
    { m: `= 0.8 − 0.5 = ${n(V.nmC.low)} V` },
    `These use the classic 74LS figures quoted in most textbooks. TI's current SN74LS00 data sheet lists VOH as 2.5 V minimum, which gives ${n(V.nmTI.high)} V for the high side. The low side is the weak one for TTL.` ] },
  { id: 'fan-out', u: 'families', q: 'What is fan out? Work it out for a 74LS gate.', tags: ['fan out', 'fan in', 'loading', 'iol', 'iil'], a: [
    'Fan out is how many inputs of the same family one output can drive and still keep its logic levels. Check it in both states and take the smaller number.',
    { m: 'Low: IOL / IIL' },
    { m: `= 8 mA / 0.4 mA = ${n(V.lsLow)}` },
    { m: 'High: IOH / IIH' },
    { m: `= 0.4 mA / 20 µA = ${n(V.lsHigh)}` },
    `So a 74LS gate has a fan out of ${V.fanLS}. Standard 7400 TTL, with 16 mA and 1.6 mA, has ${V.fanStd}. Fan in, by contrast, just means the number of inputs a gate has.` ] },
  { id: 'propagation-delay', u: 'families', q: 'What is propagation delay of a logic gate?', tags: ['propagation delay', 'tplh', 'tphl', 'speed'], a: [
    'It is the time from an input change to the matching output change, measured between the 50 % points of the two edges. There are two values, tPLH for a low to high output and tPHL for high to low.',
    `For the SN74LS00, TI gives typical values of 9 ns and 10 ns, so the average is:`,
    { m: `tpd = (9 + 10) / 2 = ${n(V.tpd * 1e9)} ns` },
    'Delays add up along a path, so the longest path sets how fast the whole circuit can run.' ] },
  { id: 'power-delay-product', u: 'families', q: 'What is the speed power product of a logic family?', tags: ['power delay product', 'figure of merit', 'energy'], a: [
    'It is the average power per gate multiplied by the propagation delay. The unit is joules, so it is the energy used each time the gate switches.',
    { m: `2 mW × 10 ns = ${n(V.pdp * 1e12)} pJ` },
    'A lower value is better. You can always make a gate faster by giving it more current, so this product is a fairer way to compare families than speed or power alone.' ] },
  { id: 'totem-pole-open-collector', u: 'families', q: 'What is the difference between totem pole and open collector outputs?', tags: ['totem pole', 'open collector', 'pull up', 'wired and'], a: [
    'A totem pole output has one transistor that pulls up and another that pulls down. It switches fast, but two totem pole outputs must never be tied together. If one goes high and the other low, a large current flows between them.',
    'An open collector output can only pull low. It needs an external pull up resistor. You can tie several of them together on one pull up, which gives a wired AND.',
    'Open collector (or open drain in CMOS) is used for I2C, interrupt lines and driving loads from a different supply voltage.' ] },
  { id: 'tri-state-buffer', u: 'families', q: 'What is a tri state buffer, and why is it used?', tags: ['tri state', 'high impedance', 'bus', 'enable'], a: [
    'Its output has three states: 0, 1 and high impedance. In high impedance, the output is effectively disconnected from the line.',
    'When enable is active, the buffer passes its input. When enable is off, it lets go of the line.',
    'That lets many devices share one data bus, as long as only one is enabled at a time. Memory chips and processors use it on their data pins. The 74HC244 and 74HC245 are common bus buffer chips.' ] },
  { id: 'cmos-unused-inputs', u: 'families', q: 'Why should unused CMOS inputs never be left floating?', tags: ['floating input', 'cmos', 'pull up', 'pull down'], a: [
    'A CMOS input has a very high resistance, so an open input picks up stray charge and can float anywhere between 0 and the supply.',
    'Halfway up, both the top and bottom transistors conduct a little. Current then flows straight from supply to ground, the chip heats up, and the output can oscillate.',
    'Tie unused inputs to VCC or ground, either directly or through a resistor, depending on the gate. A floating TTL input usually reads as high, but it picks up noise, so tie it too.' ] },
  { id: 'rom-vs-ram', u: 'families', q: 'What is the difference between ROM and RAM, and between SRAM and DRAM?', tags: ['rom', 'ram', 'sram', 'dram', 'volatile'], a: [
    'ROM keeps its data with the power off, so it is non volatile. It holds firmware. Types are mask ROM, PROM, EPROM, EEPROM and flash. RAM can be read and written quickly but loses its data at power off, so it is volatile.',
    'SRAM stores each bit in a flip flop, usually six transistors. It is fast and needs no refresh, so it is used for cache.',
    'DRAM stores each bit as charge on a tiny capacitor with one transistor. That is denser and cheaper, but the charge leaks away, so it must be refreshed every few milliseconds.' ] },
  { id: 'memory-address-lines', u: 'families', q: 'How many address and data lines does a 2K × 8 memory need?', tags: ['address lines', 'memory size', 'memory expansion'], a: [
    `2K is 2048 locations, and 2^11 = 2048, so it needs ${V.addr2k} address lines. Each location holds 8 bits, so it has 8 data lines.`,
    { m: `Size = 2048 × 8 = ${V.bits2k} bits` },
    `To build it from 1K × 4 chips, you need two chips side by side for 8 bits and two banks for 2K, so ${V.chips} chips. The extra address line picks the bank through a decoder. A 64K memory needs ${V.addr64k} address lines.` ] },
  { id: 'dac-resolution', u: 'families', q: 'What is the resolution of an 8 bit DAC with a 5 V reference?', tags: ['dac', 'resolution', 'lsb', 'step size'], a: [
    'Resolution is the smallest change in output, which is the voltage step for one count (1 LSB).',
    { m: `Step = 5 V / 2^8 = ${mv(V.lsb8)} mV` },
    `As a percentage of full scale it is 1 / (2^8 − 1), about ${n(V.pct8, 3)} %. The code 10000000 (128) gives ${n(V.half8)} V, half the reference.`,
    'Each extra bit halves the step. Some textbooks divide by 2^n − 1 instead of 2^n for the step, so say which one you are using.' ] },
  { id: 'r2r-dac', u: 'families', q: 'Why is the R-2R ladder preferred over the weighted resistor DAC?', tags: ['r-2r ladder', 'weighted resistor', 'dac'], a: [
    'A binary weighted DAC needs resistors of R, 2R, 4R, 8R and so on. For 8 bits that is a 128 to 1 range, and it is hard to make such different values accurately on a chip.',
    'The R-2R ladder needs only two values, R and 2R, however many bits there are. Matching two values is easy.',
    'For a 4 bit ladder with a 10 V reference, the code 1010 (ten) gives:',
    { m: `10 × 10 / 16 = ${n(V.r2r)} V` },
    'Each bit adds half the voltage of the bit above it, so 1000 gives 5 V and 0010 gives 1.25 V.' ] },
  { id: 'adc-types', u: 'families', q: 'Compare flash, successive approximation and dual slope ADCs.', tags: ['adc', 'flash', 'sar', 'dual slope'], a: [
    `Flash: one comparator for each level, ${V.flash8} for 8 bits (${V.flash3} for 3 bits). It is the fastest type, but it is large and power hungry.`,
    `Successive approximation (SAR): it tries one bit at a time, from the top bit down, so 8 bits take ${V.sar8} clock cycles. It is a good balance of speed and cost, and most microcontrollers use it.`,
    'Dual slope: it integrates the input and then a reference for a measured time. It is slow but very accurate and rejects mains hum, which is why digital multimeters use it.' ] },
  { id: 'adc-output-code', u: 'families', q: 'An 8 bit ADC has a 0 to 5 V range. What code does it give for 3.2 V?', tags: ['adc', 'quantisation', 'digital output'], a: [
    'Work out what fraction of the full range the input is, then multiply by the number of codes, 256, and drop the fraction.',
    { m: `3.2 / 5 × 256 = ${n(3.2 / 5 * 256)} → ${V.adc}` },
    { m: `${V.adc} = ${V.adcBin} (binary)` },
    `Every code covers one step of ${mv(V.lsb8)} mV, so any input from ${n(V.adc * V.lsb8)} V up to just under ${n((V.adc + 1) * V.lsb8)} V gives the same code. That uncertainty of one step is the quantisation error.` ] },
];
