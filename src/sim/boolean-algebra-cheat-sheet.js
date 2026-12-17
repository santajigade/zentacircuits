// Boolean algebra cheat sheet: every law with its dual, proved by an exhaustive truth table, a dual maker, an identity
// checker and a step by step simplification whose every step is checked. Plain JS, no DOM, shared with the tests.
import { parse, evalAst, varsOf, show, bitsOf, minimise, formatForm, truthTable, BoolError } from './boolean.js';

export const GROUPS = [
  { id: 'basic', name: 'Basic laws', blurb: 'One variable with a constant or with itself.' },
  { id: 'order', name: 'Order and grouping', blurb: 'Swap, regroup and multiply out, just like ordinary algebra (and one way it is not).' },
  { id: 'reduce', name: 'Laws that shrink an expression', blurb: 'The ones you actually use to remove terms and literals.' },
  { id: 'demorgan', name: 'De Morgan’s theorems', blurb: 'Break a bar, change the sign. They also turn any circuit into NAND or NOR form.' },
  { id: 'xor', name: 'XOR and XNOR', blurb: 'Identities for parity, adders and comparators.' },
];

// Each law has one or two forms. The second form is the dual of the first (swap AND and OR, 0 and 1, XOR and XNOR);
// the tests check that. ex: a short example of the law in use, as an identity that is also proved.
export const LAWS = [
  { id: 'identity', name: 'Identity', group: 'basic', forms: [['A + 0', 'A'], ['A·1', 'A']], ex: ['BC + 0', 'BC'], tip: 'OR with 0 and AND with 1 change nothing.' },
  { id: 'null', name: 'Null (annulment)', group: 'basic', forms: [['A + 1', '1'], ['A·0', '0']], ex: ['(A′B + C)·0', '0'], tip: 'A 1 into an OR, or a 0 into an AND, decides the output alone.' },
  { id: 'idempotent', name: 'Idempotent', group: 'basic', forms: [['A + A', 'A'], ['A·A', 'A']], ex: ['AB + AB', 'AB'], tip: 'Repeating a term adds nothing. Delete the copy.' },
  { id: 'complement', name: 'Complement', group: 'basic', forms: [['A + A′', '1'], ['A·A′', '0']], ex: ['BC + (BC)′', '1'], tip: 'A signal and its inverse: one of them is always 1, both are never 1.' },
  { id: 'involution', name: 'Involution (double NOT)', group: 'basic', forms: [['A′′', 'A']], ex: ['((A + B)′)′', 'A + B'], tip: 'Two inversions cancel. It is its own dual.' },
  { id: 'commutative', name: 'Commutative', group: 'order', forms: [['A + B', 'B + A'], ['A·B', 'B·A']], ex: ['C + AB', 'AB + C'], tip: 'Input order does not matter, so gate pins can be swapped.' },
  { id: 'associative', name: 'Associative', group: 'order', forms: [['A + (B + C)', '(A + B) + C'], ['A·(B·C)', '(A·B)·C']], ex: ['A(BC)D', '(AB)(CD)'], tex: ['A + (B + C) = (A + B) + C', 'A \\cdot (B \\cdot C) = (A \\cdot B) \\cdot C', 'A \\cdot (B \\cdot C) \\cdot D = (A \\cdot B) \\cdot (C \\cdot D)'], tip: 'Any grouping works, so a 4 input gate can be built from 2 input gates.' },
  { id: 'distributive', name: 'Distributive', group: 'order', forms: [['A·(B + C)', 'A·B + A·C'], ['A + B·C', '(A + B)·(A + C)']], ex: ['(A + B)(A + C′)', 'A + BC′'], tip: 'The second form has no match in ordinary algebra. It is the one students forget.' },
  { id: 'absorption', name: 'Absorption', group: 'reduce', forms: [['A + A·B', 'A'], ['A·(A + B)', 'A']], ex: ['B′ + AB′C', 'B′'], tip: 'A term that contains a smaller term from the same sum disappears.' },
  { id: 'redundancy', name: 'Redundant literal', group: 'reduce', forms: [['A + A′·B', 'A + B'], ['A·(A′ + B)', 'A·B']], ex: ['C + C′D', 'C + D'], tip: 'A literal whose inverse already stands alone in the sum can be dropped.' },
  { id: 'adjacency', name: 'Combining (adjacency)', group: 'reduce', forms: [['A·B + A·B′', 'A'], ['(A + B)·(A + B′)', 'A']], ex: ['A′BC + A′BC′', 'A′B'], tip: 'Two terms that differ in one variable merge. This is a K map pair.' },
  { id: 'consensus', name: 'Consensus', group: 'reduce', forms: [['A·B + A′·C + B·C', 'A·B + A′·C'], ['(A + B)·(A′ + C)·(B + C)', '(A + B)·(A′ + C)']], ex: ['XY + X′Z + YZ', 'XY + X′Z'], tip: 'The term made of the two partners of A and A′ is redundant.' },
  { id: 'demorgan2', name: 'De Morgan, two variables', group: 'demorgan', forms: [['(A·B)′', 'A′ + B′'], ['(A + B)′', 'A′·B′']], ex: ['(AB′)′', 'A′ + B'], tip: 'A NAND gate equals an OR gate with inverted inputs; a NOR equals an AND with inverted inputs.' },
  { id: 'demorgan3', name: 'De Morgan, any number', group: 'demorgan', forms: [['(A·B·C)′', 'A′ + B′ + C′'], ['(A + B + C)′', 'A′·B′·C′']], ex: ['(A + BC)′', 'A′·(B′ + C′)'], tip: 'Apply it from the outside in: the long bar breaks first.' },
  { id: 'xordef', name: 'XOR and XNOR in AND OR form', group: 'xor', forms: [['A ^ B', 'A·B′ + A′·B'], ['A ⊙ B', '(A + B′)·(A′ + B)']], ex: ['A ⊙ B', 'AB + A′B′'], tip: 'XOR is 1 when the inputs differ; XNOR is 1 when they match.' },
  { id: 'xorconst', name: 'XOR with a constant', group: 'xor', forms: [['A ^ 0', 'A'], ['A ⊙ 1', 'A']], ex: ['A ^ 1', 'A′'], tip: 'XOR with 0 passes the bit, XOR with 1 inverts it: a controlled inverter.' },
  { id: 'xorself', name: 'XOR with itself', group: 'xor', forms: [['A ^ A', '0'], ['A ⊙ A', '1']], ex: ['A ^ A′', '1'], tip: 'Any bit XORed with itself is 0, which is how a register is cleared or two words compared.' },
  { id: 'xornot', name: 'XNOR is NOT XOR', group: 'xor', forms: [['(A ^ B)′', 'A ⊙ B'], ['(A ⊙ B)′', 'A ^ B']], ex: ['(A ^ B)′', 'A′ ^ B'], tip: 'Inverting either input of an XOR, or its output, gives an XNOR.' },
];

/** Dual of an AST: AND and OR swap, NAND and NOR swap, XOR and XNOR swap, 0 and 1 swap; variables and NOT stay. */
export function dual(n) {
  const sw = { and: 'or', or: 'and', nand: 'nor', nor: 'nand', xor: 'xnor', xnor: 'xor' };
  if (n.t === 'var') return { ...n };
  if (n.t === 'const') return { t: 'const', v: 1 - n.v };
  if (n.t === 'not') return { t: 'not', a: dual(n.a) };
  return { t: sw[n.t], a: dual(n.a), b: dual(n.b) };
}

const PREC = { or: 1, nor: 1, xor: 2, xnor: 2, and: 3, nand: 3, not: 4, var: 5, const: 5 };
/** KaTeX source for an AST. NOT is an overline; AND is always a \cdot so neighbouring bars stay separate. */
export function toTex(n) {
  if (n.t === 'var') return n.v;
  if (n.t === 'const') return String(n.v);
  if (n.t === 'not') return `\\overline{${toTex(n.a)}}`;
  const op = { and: ' \\cdot ', or: ' + ', xor: ' \\oplus ', xnor: ' \\odot ', nand: ' \\uparrow ', nor: ' \\downarrow ' }[n.t];
  const wrap = (c, right) => {
    const s = toTex(c);
    if (c.t === 'var' || c.t === 'const' || c.t === 'not') return s;
    if (c.t === n.t && ['and', 'or', 'xor', 'xnor'].includes(n.t)) return right ? `(${s})` : s;
    if (PREC[c.t] > PREC[n.t]) return s;
    return `(${s})`;
  };
  return `${wrap(n.a, false)}${op}${wrap(n.b, true)}`;
}
export const texOf = (src) => toTex(parse(src));
export const identityTex = ([l, r]) => `${texOf(l)} = ${texOf(r)}`;
/** TeX for form i of a law (i = 2 is the example). The associative law keeps its brackets, so it has its own TeX. */
export const lawTex = (law, i) => (law.tex ? law.tex[i] : identityTex(i === 2 ? law.ex : law.forms[i]));

/** Exhaustive truth table proof of lhs = rhs: every row of the union of their variables. */
export function prove(lhs, rhs) {
  const L = typeof lhs === 'string' ? parse(lhs) : lhs, R = typeof rhs === 'string' ? parse(rhs) : rhs;
  const vars = [...varsOf(R, varsOf(L))].sort();
  const rows = [];
  for (let k = 0; k < 1 << vars.length; k++) {
    const b = bitsOf(k, vars.length), env = {};
    vars.forEach((v, i) => (env[v] = b[i]));
    const l = evalAst(L, env), r = evalAst(R, env);
    rows.push({ bits: b, l, r, ok: l === r });
  }
  return { vars, rows, ok: rows.every((x) => x.ok), bad: rows.filter((x) => !x.ok).length };
}

export const lawById = (id) => LAWS.find((l) => l.id === id) || null;

/** Search over name, group, tip and the plain forms. */
export function search(q = '', group = 'all') {
  const words = String(q).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
  return LAWS.filter((l) => {
    if (group !== 'all' && l.group !== group) return false;
    const hay = `${l.name} ${l.id} ${GROUPS.find((g) => g.id === l.group).name} ${l.tip}`.toLowerCase();
    return words.every((w) => hay.includes(w) || (w === 'xor' && l.group === 'xor') || (w === 'nand' && l.group === 'demorgan') || (w === 'nor' && l.group === 'demorgan'));
  });
}

/** Checks any identity typed as "left = right". Returns the proof, the dual identity and its proof. */
export function check(text) {
  const s = String(text || '').trim();
  const parts = s.split('=');
  if (parts.length !== 2 || !parts[0].trim() || !parts[1].trim()) throw new BoolError('Type one identity with a single = sign, for example A + AB = A');
  const L = parse(parts[0]), R = parse(parts[1]);
  const vars = new Set(); varsOf(L, vars); varsOf(R, vars);
  if (vars.size > 6) throw new BoolError('Up to 6 variables here, so the proof table stays readable');
  const p = prove(L, R), dL = dual(L), dR = dual(R), dp = prove(dL, dR);
  return { lhs: show(L), rhs: show(R), tex: `${toTex(L)} = ${toTex(R)}`, proof: p, dual: { lhs: show(dL), rhs: show(dR), tex: `${toTex(dL)} = ${toTex(dR)}`, proof: dp } };
}

// The worked simplification on the page. Each step names the law used; the tests check every step against the start.
export const EXAMPLE = {
  start: 'A′B′C + A′BC + AB′C',
  steps: [
    { e: 'A′C·(B′ + B) + AB′C', law: 'distributive', why: 'Take A′C out of the first two terms.' },
    { e: 'A′C·1 + AB′C', law: 'complement', why: 'B′ + B = 1.' },
    { e: 'A′C + AB′C', law: 'identity', why: 'A′C · 1 = A′C.' },
    { e: 'C·(A′ + AB′)', law: 'distributive', why: 'Take C out of both terms.' },
    { e: 'C·(A′ + B′)', law: 'redundancy', why: 'A′ + A·B′ = A′ + B′, with A′ standing alone.' },
    { e: 'A′C + B′C', law: 'distributive', why: 'Multiply out to get a sum of products.' },
  ],
};
export const EXAMPLE2 = {
  start: '(A + B)′ + (A′ + B)′',
  steps: [
    { e: 'A′B′ + A·B′', law: 'demorgan2', why: 'Break each bar: (A + B)′ = A′B′ and (A′ + B)′ = A·B′.' },
    { e: 'B′', law: 'adjacency', why: 'The two terms differ only in A.' },
  ],
};

/** Checks a worked example: every step equals the start, and the last step is a minimal SOP. */
export function checkExample(x) {
  const st = x.steps.map((s) => ({ ...s, ok: prove(x.start, s.e).ok, tex: texOf(s.e) }));
  const tt = truthTable([x.start]);
  const n = tt.n, ones = tt.outputs[0].minterms;
  const min = minimise(n, ones, [], tt.vars);
  const lits = (e) => (show(parse(e)).match(/[A-Z]/g) || []).length;
  return { steps: st, ok: st.every((s) => s.ok), minterms: ones, vars: tt.vars, minimal: min.sop, startLits: lits(x.start), endLits: lits(x.steps[x.steps.length - 1].e) };
}

// Hash state: law (a law id to open), q (search), g (group), chk (identity to check).
export function parseHash(h) {
  const q = new URLSearchParams(String(h || '').replace(/^#/, ''));
  const g = q.get('g');
  return { law: lawById(q.get('law') || '') ? q.get('law') : '', q: (q.get('q') || '').slice(0, 60), g: GROUPS.some((x) => x.id === g) ? g : 'all', chk: (q.get('chk') || '').slice(0, 120) };
}
export function makeHash(s) {
  const q = new URLSearchParams();
  if (s.law) q.set('law', s.law);
  if (s.q) q.set('q', s.q);
  if (s.g && s.g !== 'all') q.set('g', s.g);
  if (s.chk) q.set('chk', s.chk);
  return q.toString();
}
export const count = () => LAWS.reduce((n, l) => n + l.forms.length, 0);
export { show, parse };
