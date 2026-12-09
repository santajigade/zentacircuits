// Sequential logic engine: SR, gated SR and D latches, and master slave SR, D, JK and T flip flops,
// simulated gate by gate with an inertial delay per gate. Shared by the browser lab and the Node build tests.
//
// Time is counted in steps of tpd / K. Every gate has delay K steps (the gate that drives Q̄ in every latch
// gets K(1 + m) steps, so a small mismatch decides who wins a race). Inertial delay: an output only follows
// its target value once that value has been steady for the full gate delay, so pulses shorter than the delay vanish.

export const K = 20; // steps per gate delay

export const MODES = {
  srnor: { name: 'SR latch (NOR)', short: 'SR NOR', group: 'latch', ins: ['S', 'R'], clock: null, pre: -1 },
  srnand: { name: 'SR latch (NAND)', short: 'S̄R̄ NAND', group: 'latch', ins: ['Sn', 'Rn'], clock: null, pre: -1 },
  gsr: { name: 'Gated SR latch', short: 'Gated SR', group: 'latch', ins: ['S', 'R'], clock: 'EN', pre: -1 },
  dlatch: { name: 'D latch', short: 'D latch', group: 'latch', ins: ['D'], clock: 'EN', pre: 0 },
  srff: { name: 'SR flip flop', short: 'SR FF', group: 'ff', ins: ['S', 'R'], clock: 'CLK', pre: -1 },
  dff: { name: 'D flip flop', short: 'D FF', group: 'ff', ins: ['D'], clock: 'CLK', pre: 0 },
  jkff: { name: 'JK flip flop', short: 'JK FF', group: 'ff', ins: ['J', 'K'], clock: 'CLK', pre: 2 },
  tff: { name: 'T flip flop', short: 'T FF', group: 'ff', ins: ['T'], clock: 'CLK', pre: 1 },
};
export const LABEL = { Sn: 'S̄', Rn: 'R̄', Qb: 'Q̄', Qm: 'Qm', CLK: 'CLK', EN: 'EN' };
export const lab = (k) => LABEL[k] ?? k;

// Default stimulus (8 clock periods) for each mode. Each string is the value of that input in each period.
export const DEFAULTS = {
  srnor: { S: '01000110', R: '00010010' },
  srnand: { Sn: '10111001', Rn: '11101101' },
  gsr: { S: '10001000', R: '00100010' },
  dlatch: { D: '10110100' },
  srff: { S: '10001000', R: '00100001' },
  dff: { D: '10110100' },
  jkff: { J: '10110110', K: '00011110' },
  tff: { T: '10110111' },
};
export const STEPS = 8;

// Typical propagation delay per gate (datasheet typicals at the usual supply).
export const FAMILIES = {
  '74HC': { tpd: 8e-9, note: 'CMOS at 5 V' },
  '74LS': { tpd: 10e-9, note: 'Low power Schottky TTL' },
  '74LVC': { tpd: 3e-9, note: 'Low voltage CMOS at 3.3 V' },
  CD4000B: { tpd: 60e-9, note: 'CMOS 4000 series at 10 V' },
};

// Netlists. Gate: [output, type, inputs, qbSide]. Pairs: cross coupled [Q, Q̄] nodes set from the power up state.
function masterSlave(data, srMaster) {
  const g = [['CLKn', 'NOT', ['CLK']]];
  if (srMaster) g.push(['am', 'NAND', ['S', 'CLKn']], ['bm', 'NAND', ['R', 'CLKn']]);
  else g.push(['am', 'NAND', [data, 'CLKn']], ['Dn', 'NOT', [data]], ['bm', 'NAND', ['Dn', 'CLKn']]);
  g.push(['Qm', 'NAND', ['am', 'Qmb']], ['Qmb', 'NAND', ['bm', 'Qm'], 1]);
  g.push(['as', 'NAND', ['Qm', 'CLK']], ['bs', 'NAND', ['Qmb', 'CLK']], ['Q', 'NAND', ['as', 'Qb']], ['Qb', 'NAND', ['bs', 'Q'], 1]);
  return g;
}
export const NETS = {
  srnor: { gates: [['Q', 'NOR', ['R', 'Qb']], ['Qb', 'NOR', ['S', 'Q'], 1]], pairs: [['Q', 'Qb']] },
  srnand: { gates: [['Q', 'NAND', ['Sn', 'Qb']], ['Qb', 'NAND', ['Rn', 'Q'], 1]], pairs: [['Q', 'Qb']] },
  gsr: { gates: [['a', 'NAND', ['S', 'EN']], ['b', 'NAND', ['R', 'EN']], ['Q', 'NAND', ['a', 'Qb']], ['Qb', 'NAND', ['b', 'Q'], 1]], pairs: [['Q', 'Qb']] },
  dlatch: { gates: [['a', 'NAND', ['D', 'EN']], ['Dn', 'NOT', ['D']], ['b', 'NAND', ['Dn', 'EN']], ['Q', 'NAND', ['a', 'Qb']], ['Qb', 'NAND', ['b', 'Q'], 1]], pairs: [['Q', 'Qb']] },
  srff: { gates: masterSlave(null, true), pairs: [['Qm', 'Qmb'], ['Q', 'Qb']] },
  dff: { gates: masterSlave('D'), pairs: [['Qm', 'Qmb'], ['Q', 'Qb']] },
  jkff: { gates: [['Kn', 'NOT', ['K']], ['p', 'NAND', ['J', 'Qb']], ['q', 'NAND', ['Kn', 'Q']], ['Dj', 'NAND', ['p', 'q']], ...masterSlave('Dj')], pairs: [['Qm', 'Qmb'], ['Q', 'Qb']] },
  tff: { gates: [['Dt', 'XOR', ['T', 'Q']], ...masterSlave('Dt')], pairs: [['Qm', 'Qmb'], ['Q', 'Qb']] },
};
export const gateCount = (mode) => NETS[mode].gates.length;

const OPS = {
  NAND: (x) => 1 - (x.every(Boolean) ? 1 : 0),
  NOR: (x) => 1 - (x.some(Boolean) ? 1 : 0),
  NOT: (x) => 1 - x[0],
  XOR: (x) => x.reduce((a, b) => a ^ b, 0),
};

// Characteristic tables: rows of [inputs..., Q(next) text]. Q means "no change", Q̄ means toggle.
export const CHAR = {
  srnor: { head: ['S', 'R', 'Q next', 'State'], rows: [[0, 0, 'Q', 'Hold'], [0, 1, '0', 'Reset'], [1, 0, '1', 'Set'], [1, 1, '0*', 'Not allowed (Q = Q̄ = 0)']] },
  srnand: { head: ['S̄', 'R̄', 'Q next', 'State'], rows: [[1, 1, 'Q', 'Hold'], [1, 0, '0', 'Reset'], [0, 1, '1', 'Set'], [0, 0, '1*', 'Not allowed (Q = Q̄ = 1)']] },
  gsr: { head: ['EN', 'S', 'R', 'Q next', 'State'], rows: [[0, 'x', 'x', 'Q', 'Hold (latch closed)'], [1, 0, 0, 'Q', 'Hold'], [1, 0, 1, '0', 'Reset'], [1, 1, 0, '1', 'Set'], [1, 1, 1, '1*', 'Not allowed (Q = Q̄ = 1)']] },
  dlatch: { head: ['EN', 'D', 'Q next', 'State'], rows: [[0, 'x', 'Q', 'Hold (latch closed)'], [1, 0, '0', 'Q follows D'], [1, 1, '1', 'Q follows D']] },
  srff: { head: ['CLK', 'S', 'R', 'Q next', 'State'], rows: [['↑', 0, 0, 'Q', 'Hold'], ['↑', 0, 1, '0', 'Reset'], ['↑', 1, 0, '1', 'Set'], ['↑', 1, 1, '?', 'Not allowed'], ['0, 1 or ↓', 'x', 'x', 'Q', 'No edge, hold']] },
  dff: { head: ['CLK', 'D', 'Q next', 'State'], rows: [['↑', 0, '0', 'Store 0'], ['↑', 1, '1', 'Store 1'], ['0, 1 or ↓', 'x', 'Q', 'No edge, hold']] },
  jkff: { head: ['CLK', 'J', 'K', 'Q next', 'State'], rows: [['↑', 0, 0, 'Q', 'Hold'], ['↑', 0, 1, '0', 'Reset'], ['↑', 1, 0, '1', 'Set'], ['↑', 1, 1, 'Q̄', 'Toggle'], ['0, 1 or ↓', 'x', 'x', 'Q', 'No edge, hold']] },
  tff: { head: ['CLK', 'T', 'Q next', 'State'], rows: [['↑', 0, 'Q', 'Hold'], ['↑', 1, 'Q̄', 'Toggle'], ['0, 1 or ↓', 'x', 'Q', 'No edge, hold']] },
};
export const EQUATION = {
  srnor: 'Q(next) = S + R′·Q, with S·R = 0',
  srnand: 'Q(next) = S̄′ + R̄·Q, with S̄ + R̄ = 1',
  gsr: 'Q(next) = EN·(S + R′·Q) + EN′·Q',
  dlatch: 'Q(next) = EN·D + EN′·Q',
  srff: 'Q(next) = S + R′·Q at each rising edge, S·R = 0',
  dff: 'Q(next) = D at each rising edge',
  jkff: 'Q(next) = J·Q′ + K′·Q at each rising edge',
  tff: 'Q(next) = T ⊕ Q at each rising edge',
};
// Excitation tables: for each change Q to Q(next), the inputs needed (x = don't care).
export const EXCITE = {
  srff: { head: ['Q', 'Q next', 'S', 'R'], rows: [[0, 0, 0, 'x'], [0, 1, 1, 0], [1, 0, 0, 1], [1, 1, 'x', 0]] },
  dff: { head: ['Q', 'Q next', 'D'], rows: [[0, 0, 0], [0, 1, 1], [1, 0, 0], [1, 1, 1]] },
  jkff: { head: ['Q', 'Q next', 'J', 'K'], rows: [[0, 0, 0, 'x'], [0, 1, 1, 'x'], [1, 0, 'x', 1], [1, 1, 'x', 0]] },
  tff: { head: ['Q', 'Q next', 'T'], rows: [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]] },
};

/** Input value of a stimulus pattern at step s. */
function stim(pattern, s, P, ph) {
  const k = Math.floor((s - ph) / P);
  return +pattern[Math.min(STEPS - 1, Math.max(0, k))];
}

/**
 * Simulate. period: clock period in gate delays (even integer 16..64), phase: where in each period the
 * inputs change (0.05..0.95), m: extra delay of the Q̄ side gates (0..0.5), q0: power up state of every latch.
 */
export function simulate({ mode = 'dff', pat, period = 24, phase = 0.2, m = 0, q0 = 0 } = {}) {
  const M = MODES[mode], net = NETS[mode];
  pat = { ...DEFAULTS[mode], ...(pat || {}) };
  const P = Math.round(period * K), ph = Math.round(phase * period * K), N = STEPS * P;
  const sig = {}, names = [...M.ins, ...(M.clock ? [M.clock] : [])];
  for (const k of names) sig[k] = new Uint8Array(N + 1);
  for (let s = 0; s <= N; s++) {
    for (const k of M.ins) sig[k][s] = stim(pat[k], s, P, ph);
    if (M.clock) sig[M.clock][s] = s % P >= P / 2 ? 1 : 0;
  }
  // Power up: latch pairs from q0, then settle every gate at zero delay with the t = 0 inputs.
  const v = {}; for (const k of names) v[k] = sig[k][0];
  for (const [g] of net.gates) v[g] = 0;
  for (const [a, b] of net.pairs) { v[a] = q0; v[b] = 1 - q0; }
  for (let it = 0; it < 40; it++) {
    let ch = false;
    for (const [o, t, ins] of net.gates) { const y = OPS[t](ins.map((i) => v[i])); if (y !== v[o]) { v[o] = y; ch = true; } }
    if (!ch) break;
  }
  const del = net.gates.map((g) => Math.round(K * (1 + (g[3] ? m : 0))));
  for (const [o] of net.gates) { sig[o] = new Uint8Array(N + 1); sig[o][0] = v[o]; }
  // Compiled loop: node arrays by index, gate type codes, inputs as index lists.
  const G = net.gates.length, out = net.gates.map(([o]) => sig[o]), insA = net.gates.map(([, , ins]) => ins.map((x) => sig[x]));
  const code = net.gates.map(([, t]) => ({ NAND: 0, NOR: 1, NOT: 2, XOR: 3 })[t]);
  const tgt = Int8Array.from(net.gates.map(([o]) => v[o])), since = new Float64Array(G).fill(-1e9);
  for (let s = 1; s <= N; s++) {
    for (let i = 0; i < G; i++) {
      const xs = insA[i], c = code[i];
      let y;
      if (c === 2) y = 1 - xs[0][s - 1];
      else if (c === 3) { y = 0; for (let j = 0; j < xs.length; j++) y ^= xs[j][s - 1]; }
      else { let all = 1, any = 0; for (let j = 0; j < xs.length; j++) { const b = xs[j][s - 1]; all &= b; any |= b; } y = c === 0 ? 1 - all : 1 - any; }
      if (y !== tgt[i]) { tgt[i] = y; since[i] = s - 1; }
      out[i][s] = s - since[i] >= del[i] ? y : out[i][s - 1];
    }
  }
  return { mode, sig, names, N, P, ph, K, period, phase, m, q0, pat, rows: [...M.ins, ...(M.clock ? [M.clock] : []), ...(M.group === 'ff' ? ['Qm'] : []), 'Q', 'Qb'] };
}

/** Theory delay (in gate delays) from a single input event to a Q transition, or null if this event cannot move Q. */
export function theoryDelay(mode, which, rise, dir, m) {
  const latchCore = (setG, resetG) => (dir ? setG : resetG); // dir 1: Q rises
  switch (mode) {
    case 'srnor': if (which === 'S' && rise) return dir ? 2 + m : null; if (which === 'R' && rise) return dir ? null : 1; return null;
    case 'srnand': if (which === 'Sn' && !rise) return dir ? 1 : null; if (which === 'Rn' && !rise) return dir ? null : 2 + m; return null;
    case 'gsr': if ((which === 'EN' && rise) || (which === 'S' && rise) || (which === 'R' && rise)) return latchCore(2, 3 + m); return null;
    case 'dlatch': if (which === 'EN' && rise) return latchCore(2, 3 + m); if (which === 'D') return rise ? (dir ? 2 : null) : (dir ? null : 4 + m); return null;
    default: if (which === 'CLK' && rise) return latchCore(2, 3 + m); return null;
  }
}

/** Reference (zero delay) behaviour plus checks of the simulation against it. */
export function analyse(r) {
  const { mode, sig, N, K: k, m } = r, M = MODES[mode], ins = M.ins, ck = M.clock;
  const all = [...ins, ...(ck ? [ck] : [])];
  // Stimulus events.
  const ev = [];
  for (let s = 1; s <= N; s++) {
    const ch = all.filter((x) => sig[x][s] !== sig[x][s - 1]);
    if (ch.length) ev.push({ s, ch, rise: Object.fromEntries(ch.map((x) => [x, sig[x][s]])) });
  }
  // Capture edges and timing windows (setup before, hold after).
  const tsu = Math.round((M.pre + 4.5 + m) * k), th = (M.group === 'ff' ? 2 : 1) * k;
  const capture = (e) => ck && e.ch.includes(ck) && (M.group === 'ff' ? e.rise[ck] === 1 : e.rise[ck] === 0);
  const violations = [];
  for (const e of ev) if (capture(e)) {
    const bad = ev.some((d) => d.ch.some((x) => x !== ck) && d.s > e.s - tsu && d.s < e.s + th);
    if (bad) violations.push(e.s);
  }
  const vset = new Set(violations);
  // Reference state: 0 or 1, 'F' (both outputs forced equal), or 'X' (unknown until it can be read back).
  const forced = mode === 'srnor' ? 0 : 1;
  let ref = r.q0, prevF = false;
  const W = Math.round((6 + m) * k), quiet = 3 * k;
  const samples = [], delays = [];
  let checked = 0, ok = 0, compChecked = 0, compOk = 0, osc = 0;
  const at = (x, s) => sig[x][s];
  const stable = (s) => { for (let j = Math.max(1, s - quiet); j <= s; j++) if (at('Q', j) !== at('Q', j - 1) || at('Qb', j) !== at('Qb', j - 1)) return false; return true; };
  const sample = (s, sinceEv) => {
    if (sinceEv < W || !stable(s)) return;
    const q = at('Q', s), qb = at('Qb', s);
    if (ref === 'X') { if (q !== qb) ref = q; samples.push({ s, kind: 'adopt' }); return; }
    if (ref === 'F') { checked++; const good = q === forced && qb === forced; ok += good; samples.push({ s, kind: good ? 'ok' : 'bad' }); return; }
    checked++; compChecked++;
    const good = q === ref; ok += good; compOk += qb === 1 - q;
    samples.push({ s, kind: good ? 'ok' : 'bad' });
  };
  // Power up: a set or reset input already active at t = 0 wins over the power up state.
  if (mode === 'srnor' || mode === 'srnand') {
    const S = mode === 'srnor' ? at('S', 0) : 1 - at('Sn', 0), R = mode === 'srnor' ? at('R', 0) : 1 - at('Rn', 0);
    ref = S && R ? 'F' : S ? 1 : R ? 0 : ref;
  }
  let refM = r.q0;
  if (mode === 'srff') { const S = at('S', 0), R = at('R', 0); refM = S && R ? 'F' : S ? 1 : R ? 0 : refM; }
  let last = 0;
  for (let i = 0; i <= ev.length; i++) {
    const e = ev[i], s = e ? e.s : N;
    sample(e ? s - 1 : s, (e ? s - 1 : s) - last);
    if (!e) break;
    const before = ref;
    const val = (x) => at(x, s), old = (x) => at(x, s - 1);
    // Next reference state.
    const srLevel = (S, R) => (S && R ? 'F' : S ? 1 : R ? 0 : before === 'F' ? 'X' : before);
    if (mode === 'srnor') ref = srLevel(val('S'), val('R'));
    else if (mode === 'srnand') ref = srLevel(1 - val('Sn'), 1 - val('Rn'));
    else if (mode === 'gsr') ref = vset.has(s) ? 'X' : val('EN') ? srLevel(val('S'), val('R')) : before === 'F' ? 'X' : before;
    else if (mode === 'dlatch') ref = vset.has(s) ? 'X' : val('EN') ? val('D') : before;
    else if (capture(e)) {
      if (vset.has(s) || before === 'X') ref = 'X';
      else if (mode === 'dff') ref = old('D');
      else if (mode === 'tff') ref = old('T') ? 1 - before : before;
      else if (mode === 'jkff') { const J = old('J'), Kk = old('K'); ref = J && Kk ? 1 - before : J ? 1 : Kk ? 0 : before; }
      else { ref = vset.has(s) || refM === 'F' || refM === 'X' ? 'X' : refM; if (refM === 'F') refM = 'X'; }
    }
    // SR flip flop master latch: transparent while CLK is low, so S = R = 1 there upsets it even without an edge.
    if (mode === 'srff' && val('CLK') === 0) { const S = val('S'), R = val('R'); refM = S && R ? 'F' : S ? 1 : R ? 0 : refM === 'F' ? 'X' : refM; }
    // Delay of a clean single event: settled before, defined state, no timing violation, exactly one Q change.
    const next = ev[i + 1] ? ev[i + 1].s : N + 1;
    let nQ = 0, tq = -1;
    for (let j = s; j < next && j <= N; j++) if (at('Q', j) !== at('Q', j - 1)) { nQ++; if (tq < 0) tq = j; }
    if (nQ > 4) osc++;
    if (e.ch.length === 1 && s - 1 - last >= W && (before === 0 || before === 1) && (ref === 0 || ref === 1) && !vset.has(s) && nQ === 1) {
      const which = e.ch[0], dir = at('Q', tq), th0 = theoryDelay(mode, which, e.rise[which] === 1, dir, m);
      if (th0 !== null) delays.push({ s, dir, sim: (tq - s) / k, theory: th0 });
    }
    last = s;
  }
  return { events: ev, violations, samples, checked, ok, compChecked, compOk, delays, osc, tsu: tsu / k, th: th / k };
}

/** Theory vs simulated rows. tpd in seconds. */
export function accuracy(r, a, tpd) {
  const rows = [];
  rows.push({ name: 'Q matches the characteristic table', theory: a.checked, sim: a.ok, unit: '', pass: a.ok === a.checked && a.checked > 0, none: a.checked === 0 });
  rows.push({ name: 'Q̄ is the complement of Q', theory: a.compChecked, sim: a.compOk, unit: '', pass: a.compOk === a.compChecked, none: a.compChecked === 0 });
  for (const dir of [1, 0]) {
    const d = a.delays.filter((x) => x.dir === dir);
    const name = `${MODES[r.mode].group === 'ff' ? 'Clock to Q' : 'Input to Q'} delay, Q ${dir ? 'rising' : 'falling'}`;
    if (!d.length) { rows.push({ name, theory: null, sim: null, unit: 's', none: true, pass: true }); continue; }
    const th = d.reduce((t, x) => t + x.theory, 0) / d.length, sm = d.reduce((t, x) => t + x.sim, 0) / d.length;
    const worst = Math.max(...d.map((x) => Math.abs(x.sim - x.theory) / x.theory));
    rows.push({ name, theory: th * tpd, sim: sm * tpd, unit: 's', pass: worst <= 0.01, n: d.length });
  }
  return rows;
}

export const run = (o) => { const r = simulate(o); return { r, a: analyse(r) }; };

// Hash helpers for share links.
export function makeHash(st) {
  const q = new URLSearchParams({ mode: st.mode, T: String(st.period), ph: String(st.phase), m: String(st.m), q0: String(st.q0), fam: st.fam });
  for (const k of MODES[st.mode].ins) q.set(k, st.pat[k]);
  return q.toString();
}
export function parseHash(str, base) {
  const q = new URLSearchParams(str), st = JSON.parse(JSON.stringify(base));
  const mode = q.get('mode'); if (mode && MODES[mode]) { st.mode = mode; st.pat = { ...DEFAULTS[mode] }; }
  const num = (k, lo, hi, step) => { const x = Number(q.get(k)); return q.get(k) !== null && Number.isFinite(x) ? Math.min(hi, Math.max(lo, Math.round(x / step) * step)) : null; };
  const T = num('T', 16, 64, 2); if (T !== null) st.period = T;
  const ph = num('ph', 0.05, 0.95, 0.05); if (ph !== null) st.phase = +ph.toFixed(2);
  const mm = num('m', 0, 0.5, 0.05); if (mm !== null) st.m = +mm.toFixed(2);
  if (q.get('q0') === '1' || q.get('q0') === '0') st.q0 = +q.get('q0');
  if (q.get('fam') && FAMILIES[q.get('fam')]) st.fam = q.get('fam');
  for (const k of MODES[st.mode].ins) { const p = q.get(k); if (p && /^[01]{8}$/.test(p)) st.pat[k] = p; }
  return st;
}
