// Reusable engine for viva and interview question pages (src/components/tools/QAList.astro):
// search, unit filter, chip counts and URL hash state. Plain JS, no DOM, shared with scripts/test-sims.mjs.
// An item is { id, u, q, a, tags? } where a is a list of answer blocks (strings, { m: 'formula' } or { code: 'C snippet' }).

// Micro sign (U+00B5) and Greek mu both read as u, so "100 µF" and "100 uF" find the same answers.
export const norm = (s) => String(s ?? '').replace(/[µμ]/g, 'u').replace(/Ω/g, ' ohm ').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// Plain text of an answer: paragraphs, formula lines and code joined.
export const answerText = (item) => (item.a || []).map((b) => (typeof b === 'string' ? b : b.code ?? b.m)).join(' ');

export function searchText(item, units = []) {
  const un = units.find((x) => x.id === item.u)?.name ?? '';
  const t = norm([item.q, answerText(item), un, ...(item.tags || [])].join(' '));
  return { t: ` ${t} `, squash: t.replace(/ /g, '') };
}

// Every word of the query must start a word in the text ("kvl" finds KVL, "bias" finds biasing).
// A mixed letter and digit word such as 7805 or rc1 also matches the text with spaces squashed out.
export function matches(item, q, units = []) {
  const words = norm(q).split(' ').filter(Boolean);
  if (!words.length) return true;
  const { t, squash } = searchText(item, units);
  return words.every((w) => t.includes(' ' + w) || (/[a-z]/.test(w) && /[0-9]/.test(w) && squash.includes(w)));
}

// u is a unit id or 'all'; q is free text.
export function filterQA(list, { u = 'all', q = '' } = {}, units = []) {
  return list.filter((it) => (u === 'all' || it.u === u) && matches(it, q, units));
}

// Count per unit under the current search, for the chip labels.
export function counts(list, { q = '' } = {}, units = []) {
  const hit = list.filter((it) => matches(it, q, units));
  const out = { all: hit.length };
  for (const x of units) out[x.id] = hit.filter((it) => it.u === x.id).length;
  return out;
}

// #u=diodes&q=zener&id=zener-regulator. Unknown values fall back to the defaults.
export const MAXQ = 80;
export function parseHash(hash, { units = [], ids = [] } = {}) {
  let h;
  try { h = new URLSearchParams(String(hash ?? '').replace(/^#/, '')); } catch { h = new URLSearchParams(); }
  const u = h.get('u'), id = h.get('id');
  return {
    u: units.some((x) => x.id === u) ? u : 'all',
    q: (h.get('q') || '').replace(/[\u0000-\u001f]/g, ' ').slice(0, MAXQ),
    id: ids.includes(id) ? id : '',
  };
}

export function buildHash({ u = 'all', q = '', id = '' } = {}) {
  const h = new URLSearchParams();
  if (u && u !== 'all') h.set('u', u);
  if (q && q.trim()) h.set('q', q.trim().slice(0, MAXQ));
  if (id) h.set('id', id);
  return h.toString();
}

// State to show for a hash: a shared question link always shows its question, even if the filters would hide it.
export function resolve(list, state, units = []) {
  const s = { ...state };
  if (s.id && !filterQA(list, s, units).some((it) => it.id === s.id)) { s.u = 'all'; s.q = ''; }
  return s;
}
