// Shared MCQ helpers for every practice quiz: seeded shuffles, question sets and scoring. Plain JS, no DOM.
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function shuffle(arr, seed) {
  const r = rng(seed), a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// Options in a seeded order; `a` follows the correct option. The data may keep the correct option first,
// so the quiz always shows options through this (seed 1 by default).
export function shuffleOptions(q, seed) {
  const order = shuffle(q.o.map((_, i) => i), ((seed >>> 0) * 7919 + q.id * 104729) >>> 0);
  return { ...q, o: order.map((i) => q.o[i]), a: order.indexOf(q.a), order };
}
// The question set: one unit or all, or an explicit list of ids; seed 0 keeps the written question order.
export function buildSet(questions, { unit = 'all', n = 0, seed = 0, ids = null } = {}) {
  let qs = ids && ids.length ? questions.filter((q) => ids.includes(q.id)) : questions.filter((q) => unit === 'all' || q.u === unit);
  if (seed) qs = shuffle(qs, seed);
  if (n > 0) qs = qs.slice(0, n);
  return qs.map((q) => shuffleOptions(q, seed || 1));
}
export function score(set, picks) {
  let right = 0, answered = 0;
  const wrong = [];
  set.forEach((q, i) => {
    if (picks[i] == null) return;
    answered++;
    if (picks[i] === q.a) right++; else wrong.push(i);
  });
  return { right, answered, total: set.length, wrong, pct: set.length ? (100 * right) / set.length : 0 };
}
