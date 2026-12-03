// Boolean engine for the free tools: parser, truth tables, Quine McCluskey minimisation (SOP and POS),
// exact minimum cover, NAND and NOR forms and Karnaugh map layout. Plain JS, shared by the browser and the Node tests.

export const MAX_VARS = 8;
export class BoolError extends Error { constructor(msg, pos = -1) { super(msg); this.pos = pos; } }

const KW = { AND: 'and', OR: 'or', NOT: 'not', XOR: 'xor', NAND: 'nand', NOR: 'nor', XNOR: 'xnor' };
const SYM = {
  "'": 'post', '′': 'post', '’': 'post', '~': 'not', '!': 'not', '¬': 'not',
  '*': 'and', '·': 'and', '.': 'and', '&': 'and', '∧': 'and', '⋅': 'and', '×': 'and',
  '+': 'or', '|': 'or', '∨': 'or', '^': 'xor', '⊕': 'xor', '⊙': 'xnor',
  '(': '(', ')': ')', '[': '(', ']': ')',
};

/** Splits an expression into tokens. Letters are single letter variables unless the word is an operator keyword. */
export function tokenize(src) {
  const s = String(src).normalize('NFC'), t = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (/[A-Za-z]/.test(c)) {
      let j = i;
      while (j < s.length && /[A-Za-z]/.test(s[j])) j++;
      const w = s.slice(i, j), up = w.toUpperCase();
      if (w.length > 1 && KW[up]) t.push({ k: KW[up], p: i });
      else for (let q = 0; q < w.length; q++) t.push({ k: 'var', v: w[q].toUpperCase(), p: i + q });
      i = j; continue;
    }
    if (c === '0' || c === '1') { t.push({ k: 'const', v: +c, p: i }); i++; continue; }
    if ((c === '&' || c === '|') && s[i + 1] === c) { t.push({ k: SYM[c], p: i }); i += 2; continue; }
    if (SYM[c]) { t.push({ k: SYM[c], p: i }); i++; continue; }
    throw new BoolError(`Unexpected character "${c}" at position ${i + 1}`, i);
  }
  return t;
}

/**
 * Parses into an AST. Precedence, highest first: NOT (prefix or postfix '), AND (also implicit, as in AB),
 * XOR and XNOR, then OR and NOR. Binary operators group left to right.
 */
export function parse(src) {
  const t = tokenize(src);
  if (!t.length) throw new BoolError('Type an expression, for example A·B + C′');
  let i = 0;
  const peek = () => t[i], eat = (k) => (t[i] && t[i].k === k ? t[i++] : null);
  const startsUnary = (x) => x && (x.k === 'var' || x.k === 'const' || x.k === '(' || x.k === 'not');
  function orL() {
    let a = xorL();
    for (let o; (o = eat('or') || eat('nor'));) a = { t: o.k, a, b: xorL() };
    return a;
  }
  function xorL() {
    let a = andL();
    for (let o; (o = eat('xor') || eat('xnor'));) a = { t: o.k, a, b: andL() };
    return a;
  }
  function andL() {
    let a = unary();
    for (;;) {
      const o = eat('and') || eat('nand');
      if (o) { a = { t: o.k, a, b: unary() }; continue; }
      if (startsUnary(peek())) { a = { t: 'and', a, b: unary() }; continue; }
      return a;
    }
  }
  function unary() {
    if (eat('not')) return { t: 'not', a: unary() };
    let a = primary();
    while (eat('post')) a = { t: 'not', a };
    return a;
  }
  function primary() {
    const x = peek();
    if (!x) throw new BoolError('The expression ends too early. Is an operand missing?', -1);
    if (x.k === 'var') { i++; return { t: 'var', v: x.v }; }
    if (x.k === 'const') { i++; return { t: 'const', v: x.v }; }
    if (x.k === '(') {
      i++;
      const e = orL();
      if (!eat(')')) throw new BoolError('A closing bracket is missing', peek() ? peek().p : -1);
      return e;
    }
    throw new BoolError(`Unexpected "${x.k === 'post' ? "'" : x.k.toUpperCase()}" at position ${x.p + 1}`, x.p);
  }
  const ast = orL();
  if (i < t.length) throw new BoolError(`Unexpected ${t[i].k === ')' ? 'closing bracket' : 'symbol'} at position ${t[i].p + 1}`, t[i].p);
  return ast;
}

export function varsOf(ast, set = new Set()) {
  if (ast.t === 'var') set.add(ast.v);
  if (ast.a) varsOf(ast.a, set);
  if (ast.b) varsOf(ast.b, set);
  return set;
}

export function evalAst(n, env) {
  switch (n.t) {
    case 'var': return env[n.v] ? 1 : 0;
    case 'const': return n.v;
    case 'not': return 1 - evalAst(n.a, env);
    case 'and': return evalAst(n.a, env) & evalAst(n.b, env);
    case 'or': return evalAst(n.a, env) | evalAst(n.b, env);
    case 'xor': return evalAst(n.a, env) ^ evalAst(n.b, env);
    case 'nand': return 1 - (evalAst(n.a, env) & evalAst(n.b, env));
    case 'nor': return 1 - (evalAst(n.a, env) | evalAst(n.b, env));
    case 'xnor': return 1 - (evalAst(n.a, env) ^ evalAst(n.b, env));
  }
  throw new BoolError('Unknown node');
}

const PREC = { or: 1, nor: 1, xor: 2, xnor: 2, and: 3, nand: 3, not: 4, var: 5, const: 5 };
const OPS = { and: '·', or: ' + ', xor: ' ⊕ ', nand: ' NAND ', nor: ' NOR ', xnor: ' XNOR ' };
/** Prints an AST with the fewest brackets that keep its meaning. */
export function show(n) {
  if (n.t === 'var') return n.v;
  if (n.t === 'const') return String(n.v);
  if (n.t === 'not') { const s = show(n.a); return PREC[n.a.t] >= 4 ? `${s}′` : `(${s})′`; }
  const leaf = (c) => c.t === 'var' || c.t === 'const' || c.t === 'not';
  const loose = (c, right) => {
    if (leaf(c)) return false;
    if (c.t === n.t) return right && !['and', 'or', 'xor'].includes(n.t);
    return !(c.t === 'and' && ['or', 'xor', 'xnor', 'nor'].includes(n.t));
  };
  const l = show(n.a), r = show(n.b);
  const L = loose(n.a, false) ? `(${l})` : l, R = loose(n.b, true) ? `(${r})` : r;
  return `${L}${OPS[n.t]}${R}`;
}

/** Every operator node in evaluation order (inner first), without repeats. Used for the step columns. */
export function steps(ast) {
  const out = [], seen = new Set();
  (function walk(n) {
    if (n.a) walk(n.a);
    if (n.b) walk(n.b);
    if (n.t === 'var' || n.t === 'const') return;
    const s = show(n);
    if (!seen.has(s)) { seen.add(s); out.push({ label: s, node: n }); }
  })(ast);
  return out;
}

/** Bits of row k for n variables, first variable is the most significant bit. */
export const bitsOf = (k, n) => Array.from({ length: n }, (_, i) => (k >> (n - 1 - i)) & 1);

/**
 * Truth table for one or more expressions over the union of their variables (sorted A to Z).
 * Returns { vars, cols:[{label, values}], outputs:[{label, values, minterms}] }.
 */
export function truthTable(exprs, { showSteps = false, vars: forced } = {}) {
  const asts = exprs.map((e) => (typeof e === 'string' ? parse(e) : e));
  const vs = forced || [...asts.reduce((s, a) => varsOf(a, s), new Set())].sort();
  if (vs.length > MAX_VARS) throw new BoolError(`Up to ${MAX_VARS} variables are supported (this has ${vs.length})`);
  const N = 1 << vs.length, envs = [];
  for (let k = 0; k < N; k++) { const b = bitsOf(k, vs.length), env = {}; vs.forEach((v, i) => (env[v] = b[i])); envs.push(env); }
  const cols = [], outputs = [];
  asts.forEach((ast, j) => {
    if (showSteps) for (const s of steps(ast).slice(0, -1)) if (!cols.some((c) => c.label === s.label)) cols.push({ label: s.label, values: envs.map((e) => evalAst(s.node, e)) });
    const values = envs.map((e) => evalAst(ast, e));
    outputs.push({ label: exprs.length > 1 ? `F${j + 1}` : 'F', expr: show(ast), values, minterms: values.flatMap((v, k) => (v ? [k] : [])) });
  });
  return { vars: vs, n: vs.length, rows: N, cols, outputs };
}

// ---------- Quine McCluskey ----------
const pop = (x) => { let c = 0; while (x) { x &= x - 1; c++; } return c; };
const keyOf = (t) => `${t.v}|${t.m}`;

/** Prime implicants of ones plus don't cares. Each term is { v, m, cov } where m marks the eliminated bits. */
export function primeImplicants(n, ones, dcs = []) {
  let cur = new Map();
  for (const x of [...new Set([...ones, ...dcs])].sort((a, b) => a - b)) cur.set(`${x}|0`, { v: x, m: 0, cov: [x] });
  const rounds = [], primes = [];
  while (cur.size) {
    const list = [...cur.values()], used = new Set(), next = new Map();
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (a.m !== b.m) continue;
      const d = a.v ^ b.v;
      if (!d || d & (d - 1)) continue;
      const t = { v: a.v & ~d, m: a.m | d };
      used.add(i); used.add(j);
      const k = keyOf(t);
      if (!next.has(k)) next.set(k, { ...t, cov: [...new Set([...a.cov, ...b.cov])].sort((x, y) => x - y) });
    }
    rounds.push(list.map((t, i) => ({ ...t, ones: pop(t.v), used: used.has(i) })).sort((a, b) => a.ones - b.ones || a.v - b.v));
    list.forEach((t, i) => { if (!used.has(i)) primes.push(t); });
    cur = next;
  }
  primes.sort((a, b) => pop(b.m) - pop(a.m) || a.v - b.v);
  return { primes, rounds };
}

export const literalsOf = (t, n) => n - pop(t.m);

/**
 * Smallest set of prime implicants that covers every one: fewest terms first, then fewest literals.
 * Exact branch and bound search (gives the same answer as Petrick's method), with a greedy fallback on huge charts.
 */
export function minCover(primes, ones, n) {
  const need = new Set(ones);
  const cov = primes.map((p) => p.cov.filter((x) => need.has(x)));
  const by = new Map(ones.map((x) => [x, []]));
  cov.forEach((c, i) => c.forEach((x) => by.get(x).push(i)));
  const essential = [...new Set(ones.filter((x) => by.get(x).length === 1).map((x) => by.get(x)[0]))];
  const cost = (i) => 1000 + literalsOf(primes[i], n);
  let left = new Set(ones);
  essential.forEach((i) => cov[i].forEach((x) => left.delete(x)));
  const base = essential.reduce((s, i) => s + cost(i), 0);

  // Greedy seed.
  let g = [], gl = new Set(left);
  while (gl.size) {
    let bi = -1, bs = -1;
    cov.forEach((c, i) => { const s = c.filter((x) => gl.has(x)).length * 1000 - literalsOf(primes[i], n); if (s > bs) { bs = s; bi = i; } });
    g.push(bi); cov[bi].forEach((x) => gl.delete(x));
  }
  let best = g, bestCost = g.reduce((s, i) => s + cost(i), 0), nodes = 0, exact = true;
  const maxCov = Math.max(1, ...cov.map((c) => c.length));
  (function rec(chosen, rem, c) {
    if (++nodes > 200000) { exact = false; return; }
    if (!rem.size) { if (c < bestCost) { bestCost = c; best = [...chosen]; } return; }
    if (c + Math.ceil(rem.size / maxCov) * 1000 >= bestCost) return;
    let pick = -1, few = Infinity;
    for (const x of rem) { const k = by.get(x).length; if (k < few) { few = k; pick = x; } }
    const cand = [...by.get(pick)].sort((a, b) => cov[b].filter((x) => rem.has(x)).length - cov[a].filter((x) => rem.has(x)).length);
    for (const i of cand) {
      const r2 = new Set(rem); cov[i].forEach((x) => r2.delete(x));
      chosen.push(i); rec(chosen, r2, c + cost(i)); chosen.pop();
    }
  })([], left, 0);
  const chosen = [...essential, ...best];
  return { chosen: chosen.map((i) => primes[i]), essential: essential.map((i) => primes[i]), exact, cost: base + bestCost };
}

/** Literals of a product term (SOP) or sum term (POS, from an implicant of the complement). */
export function termLits(t, vars, sum = false) {
  const n = vars.length, out = [];
  for (let i = 0; i < n; i++) {
    const bit = 1 << (n - 1 - i);
    if (t.m & bit) continue;
    const one = !!(t.v & bit);
    out.push({ name: vars[i], neg: sum ? one : !one });
  }
  return out;
}

/** Plain text of a minimised form: SOP like A′B + C, POS like (A + B′)(C). */
export function formatForm(terms, vars, kind = 'sop', style = 'prime') {
  const lit = (l) => (l.neg ? (style === 'ascii' ? `${l.name}'` : `${l.name}′`) : l.name);
  if (kind === 'sop') {
    if (!terms.length) return '0';
    return terms.map((t) => { const L = termLits(t, vars); return L.length ? L.map(lit).join('') : '1'; }).join(' + ');
  }
  if (!terms.length) return '1';
  return terms.map((t) => { const L = termLits(t, vars, true); return !L.length ? '0' : L.length === 1 && terms.length > 1 ? lit(L[0]) : L.length === 1 ? lit(L[0]) : `(${L.map(lit).join(' + ')})`; }).join('');
}

/** Full minimisation of a function given by minterms and don't cares. */
export function minimise(n, ones, dcs = [], vars = 'ABCDEFGH'.slice(0, n).split('')) {
  const N = 1 << n, on = [...new Set(ones)].sort((a, b) => a - b), dc = [...new Set(dcs)].filter((x) => !on.includes(x)).sort((a, b) => a - b);
  const zeros = [];
  for (let k = 0; k < N; k++) if (!on.includes(k) && !dc.includes(k)) zeros.push(k);
  const S = primeImplicants(n, on, dc), sc = minCover(S.primes, on, n);
  const P = primeImplicants(n, zeros, dc), pc = minCover(P.primes, zeros, n);
  const sop = sortTerms(sc.chosen), pos = sortTerms(pc.chosen);
  const litS = sop.reduce((s, t) => s + literalsOf(t, n), 0), litP = pos.reduce((s, t) => s + literalsOf(t, n), 0);
  return {
    n, vars, ones: on, dcs: dc, zeros,
    sop: { terms: sop, text: formatForm(sop, vars, 'sop'), ascii: formatForm(sop, vars, 'sop', 'ascii'), literals: litS, primes: S.primes, essential: sc.essential, rounds: S.rounds, exact: sc.exact, gates: gateCount(sop, n, 'sop') },
    pos: { terms: pos, text: formatForm(pos, vars, 'pos'), ascii: formatForm(pos, vars, 'pos', 'ascii'), literals: litP, primes: P.primes, essential: pc.essential, rounds: P.rounds, exact: pc.exact, gates: gateCount(pos, n, 'pos') },
  };
}
// Fewest literals first, then in variable order (1 before 0 before dash), so outputs read in a stable textbook order.
const rank = { '1': 0, '0': 1, '-': 2 };
const sortTerms = (ts) => [...ts].sort((a, b) => pop(b.m) - pop(a.m) || cmpD(a, b));
const cmpD = (a, b) => { const n = 8, x = dashes(a, n), y = dashes(b, n); for (let i = 0; i < n; i++) if (x[i] !== y[i]) return rank[x[i]] - rank[y[i]]; return 0; };

/** Gate count for a two level circuit: inverters for complemented inputs, AND gates for terms, one OR (or the reverse for POS). */
export function gateCount(terms, n, kind) {
  const inv = new Set(); let first = 0;
  const vars = 'ABCDEFGH'.slice(0, n).split('');
  for (const t of terms) { const L = termLits(t, vars, kind === 'pos'); L.forEach((l) => l.neg && inv.add(l.name)); if (L.length > 1) first++; }
  const second = terms.length > 1 ? 1 : 0;
  return { not: inv.size, level1: first, level2: second, total: inv.size + first + second, inputs: terms.reduce((s, t) => s + (literalsOf(t, n) > 1 ? literalsOf(t, n) : 0), 0) + (second ? terms.length : 0) };
}

/** NAND only form of a SOP and NOR only form of a POS, written with ↑ and ↓ style brackets in plain text. */
export function nandForm(terms, vars) {
  if (!terms.length) return '0';
  const lit = (l) => (l.neg ? `(${l.name}·${l.name})′` : l.name);
  const prod = (t) => { const L = termLits(t, vars); return L.length === 1 ? (L[0].neg ? L[0].name : `(${L[0].name}·${L[0].name})′`) : `(${L.map(lit).join('·')})′`; };
  if (terms.length === 1) { const L = termLits(terms[0], vars); if (!L.length) return '1'; return L.length === 1 ? (L[0].neg ? `(${L[0].name}·${L[0].name})′` : L[0].name) : `((${L.map(lit).join('·')})′·(${L.map(lit).join('·')})′)′`; }
  return `(${terms.map(prod).join(' · ')})′`;
}
export function norForm(terms, vars) {
  if (!terms.length) return '1';
  const lit = (l) => (l.neg ? `(${l.name} + ${l.name})′` : l.name);
  const sum = (t) => { const L = termLits(t, vars, true); return L.length === 1 ? (L[0].neg ? L[0].name : `(${L[0].name} + ${L[0].name})′`) : `(${L.map(lit).join(' + ')})′`; };
  if (terms.length === 1) { const L = termLits(terms[0], vars, true); if (!L.length) return '0'; return L.length === 1 ? (L[0].neg ? `(${L[0].name} + ${L[0].name})′` : L[0].name) : `((${L.map(lit).join(' + ')})′ + (${L.map(lit).join(' + ')})′)′`; }
  return `(${terms.map(sum).join(' + ')})′`;
}

/** Text notation of an implicant such as 1-0- (first variable first). */
export const dashes = (t, n) => Array.from({ length: n }, (_, i) => { const b = 1 << (n - 1 - i); return t.m & b ? '-' : t.v & b ? '1' : '0'; }).join('');

/** Parses "1, 3, 5-7" (ranges allowed). */
export function parseList(s, max) {
  const out = new Set();
  for (const part of String(s).split(/[\s,;]+/).filter(Boolean)) {
    const m = part.match(/^(\d+)(?:-(\d+))?$/);
    if (!m) throw new BoolError(`"${part}" is not a number or range`);
    const a = +m[1], b = m[2] ? +m[2] : a;
    if (b < a) throw new BoolError(`Range "${part}" runs backwards`);
    for (let k = a; k <= b; k++) { if (k >= max) throw new BoolError(`${k} is too large. With this many variables the largest index is ${max - 1}`); out.add(k); }
  }
  return [...out].sort((x, y) => x - y);
}

/** Checks two expressions for equality over the union of their variables. */
export function equivalent(e1, e2) {
  const tt = truthTable([e1, e2]);
  const diff = [];
  for (let k = 0; k < tt.rows; k++) if (tt.outputs[0].values[k] !== tt.outputs[1].values[k]) diff.push(k);
  return { equal: !diff.length, diff, vars: tt.vars, tt };
}

// ---------- Karnaugh map layout ----------
export const GRAY = { 1: [0, 1], 2: [0, 1, 3, 2] };
/** Map geometry: rows and columns bits, maps (1 or 2 for 5 variables). */
export function kmapLayout(n) {
  if (n < 2 || n > 5) throw new BoolError('K maps here cover 2 to 5 variables');
  const map = n === 5 ? 1 : 0, rb = n === 2 ? 1 : n === 3 ? 1 : 2, cb = n - map - rb;
  const rows = GRAY[rb], cols = GRAY[cb];
  const cell = (mp, r, c) => (mp << (rb + cb)) | (rows[r] << cb) | cols[c];
  return { n, maps: map ? 2 : 1, rb, cb, rows, cols, cell };
}
/** Rectangles (in grid positions) that draw one implicant on the map, split where the group wraps around an edge. */
export function groupRects(t, L) {
  const { rb, cb, rows, cols, maps } = L, n = L.n;
  const sel = (codes, bitsLow, width) => {
    const mask = (1 << width) - 1, vm = (t.v >> bitsLow) & mask, mm = (t.m >> bitsLow) & mask;
    return codes.map((code, p) => ((code & ~mm) === (vm & ~mm) ? p : -1)).filter((p) => p >= 0);
  };
  const runs = (ps, len) => {
    if (ps.length === len) return [[0, len - 1]];
    const out = []; let s = ps[0], prev = ps[0];
    for (const p of ps.slice(1)) { if (p === prev + 1) { prev = p; continue; } out.push([s, prev]); s = prev = p; }
    out.push([s, prev]);
    return out;
  };
  const rs = runs(sel(rows, cb, rb), rows.length), cs = runs(sel(cols, 0, cb), cols.length);
  const mapsHit = [];
  for (let mp = 0; mp < maps; mp++) {
    if (maps === 2) { const b = 1 << (n - 1); if (!(t.m & b) && ((t.v & b) ? 1 : 0) !== mp) continue; }
    mapsHit.push(mp);
  }
  const out = [];
  for (const mp of mapsHit) for (const [r0, r1] of rs) for (const [c0, c1] of cs) out.push({ map: mp, r0, r1, c0, c1, wrapR: rs.length > 1, wrapC: cs.length > 1 });
  return out;
}

/** HTML of a minimised form with overbars for complements (escape free: names are single letters). */
export function htmlForm(terms, vars, kind = 'sop') {
  const lit = (l) => (l.neg ? `<span class="ov">${l.name}</span>` : l.name);
  if (kind === 'sop') {
    if (!terms.length) return '0';
    return terms.map((t) => { const L = termLits(t, vars); return L.length ? L.map(lit).join('') : '1'; }).join(' + ');
  }
  if (!terms.length) return '1';
  return terms.map((t) => { const L = termLits(t, vars, true); return !L.length ? '0' : L.length === 1 ? lit(L[0]) : `(${L.map(lit).join(' + ')})`; }).join('');
}
/** Short Σm and ΠM notation. */
export const sigma = (list) => `Σm(${list.join(', ')})`;
export const pi = (list) => `ΠM(${list.join(', ')})`;
