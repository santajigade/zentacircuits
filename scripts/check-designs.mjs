// Content check for the design walkthroughs in src/content/designs (docs/DESIGNS-GUIDE.md). Part of `npm run build`.
// Fails on: em or en dashes, fewer than 3 references, outbound links to hosts not on the allowed list (the same list as
// scripts/check-content.mjs), missing download files, a spec vs result row that fails, fewer than 3 decisions, fewer
// than 900 words of prose, figure sizes that are not twice the SVG viewBox, and near duplicate designs.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';
const root = new URL('..', import.meta.url).pathname;
const dir = join(root, 'src/content/designs');
const errors = [];
const cc = readFileSync(join(root, 'scripts/check-content.mjs'), 'utf8');
const ALLOWED = eval(cc.match(/const ALLOWED = (\[[\s\S]*?\]);/)[1]);
const AUTHORITY_TLD = /\.(gov|edu)(\.[a-z]{2})?$|\.ac\.[a-z]{2}$/;
const files = [];
if (existsSync(dir)) { const walk = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : /\.mdx?$/.test(f) && files.push(p); }); walk(dir); }
const seen = [];
for (const f of files) {
  const rel = f.slice(root.length), slug = basename(f).replace(/\.mdx?$/, '');
  const src = readFileSync(f, 'utf8'), fm = (src.match(/^---\n([\s\S]*?)\n---/) || [])[1] || '', body = src.slice(fm.length + 8);
  if (/[\u2013\u2014]/.test(src)) errors.push(`${rel}: contains an em or en dash`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 40) errors.push(`${rel}: slug must be short lowercase words joined by hyphens`);
  const refs = (fm.split(/^references:/m)[1] || '').split(/^\S/m)[0];
  if ((refs.match(/- text:/g) || []).length < 3) errors.push(`${rel}: needs at least 3 references`);
  for (const m of src.matchAll(/https?:\/\/([^/\s'")]+)/g)) {
    const host = m[1].toLowerCase().replace(/^www\./, '');
    if (!ALLOWED.some((a) => host === a || host.endsWith('.' + a)) && !AUTHORITY_TLD.test(host)) errors.push(`${rel}: link to ${host} is not on the allowed list`);
  }
  for (const m of fm.matchAll(/href: '([^']+)'/g)) if (!existsSync(join(root, 'public', m[1]))) errors.push(`${rel}: file ${m[1]} is missing in public/`);
  const nDec = (body.match(/<Decision\b/g) || []).length;
  if (nDec < 3) errors.push(`${rel}: ${nDec} decisions; a design needs at least 3`);
  const prose = body.replace(/^(import|export) .*$/gm, ' ').replace(/<figure>[\s\S]*?<\/figure>/g, ' ').replace(/<\/?[A-Z]\w*[^>]*>/g, ' ').replace(/^\|.*$/gm, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ').replace(/\{[^{}]*\}/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/^#{2,} .*$/gm, ' ');
  const np = prose.split(/\s+/).filter((w) => /[A-Za-z]/.test(w)).length;
  if (np < 900) errors.push(`${rel}: ${np} words of prose (900 or more)`);
  for (const m of body.matchAll(/<img src="\/images\/figures\/([^"]+)\.webp"[^>]*width="(\d+)" height="(\d+)"/g)) {
    const svg = join(root, 'public/images/figures', m[1] + '.svg');
    if (!existsSync(svg)) { errors.push(`${rel}: figure ${m[1]}.svg is missing`); continue; }
    const vb = readFileSync(svg, 'utf8').match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
    if (!vb || +m[2] !== 2 * +vb[1] || +m[3] !== 2 * +vb[2]) errors.push(`${rel}: ${m[1]} img size must be twice the viewBox`);
    if (!readFileSync(svg, 'utf8').includes('data-brand="zentacircuits"')) errors.push(`${rel}: ${m[1]} has no logo`);
  }
  // Spec vs result: the design's engine (src/sim/<slug>.js) must report every row as a pass.
  const engName = fm.match(/^engine: '([^']+)'/m)?.[1] ?? slug, eng = join(root, 'src/sim', `${engName}.js`);
  if (!existsSync(eng)) errors.push(`${rel}: engine src/sim/${engName}.js is missing (set engine: in the frontmatter)`);
  else {
    const E = await import(eng);
    const res = E.design?.().results ?? [];
    if (res.length < 4) errors.push(`${rel}: the engine reports ${res.length} spec vs result rows (4 or more)`);
    res.filter((r) => !r.pass).forEach((r) => errors.push(`${rel}: spec vs result fails: ${r.req}`));
  }
  // Near duplicates: titles that share most words, or specs that are mostly the same.
  const words = new Set((fm.match(/^title: '([^']+)'/m)?.[1] ?? '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 2));
  const spec = new Set([...fm.matchAll(/\{ k: '([^']+)', v: '([^']+)' \}/g)].map((m) => `${m[1]}=${m[2]}`));
  for (const o of seen) {
    const jw = [...words].filter((w) => o.words.has(w)).length / Math.max(1, new Set([...words, ...o.words]).size);
    const js = [...spec].filter((w) => o.spec.has(w)).length / Math.max(1, Math.min(spec.size, o.spec.size));
    if (jw > 0.6 || js > 0.6) errors.push(`${rel}: too close to ${o.rel} (title ${Math.round(jw * 100)} %, spec ${Math.round(js * 100)} % shared); designs must solve different problems`);
  }
  seen.push({ rel, words, spec });
  console.log(`${rel}: ${np} words, ${nDec} decisions`);
}
if (errors.length) { console.error('\nDesign check failed:\n' + errors.join('\n')); process.exit(1); }
console.log(`Design check: ${files.length} design(s) passed.`);
