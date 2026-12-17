// Quality gate for every article. The build fails if any rule breaks.
// Rules: no em or en dash, 1,200+ words of body text, SEO slug (max 40 characters, 4 words, no stop words or years),
// outbound links only to own sites or high-authority sources, 3+ references, description and title lengths.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
// Own sites, plus high-authority sources (standards bodies, government and education, semiconductor makers,
// reference publishers). Any .gov, .edu or .ac.* host is also accepted.
const ALLOWED = ['zentacircuits.com', 'zentacalculator.com', 'zentaengineering.com', 'instrumentationblog.in', 'kleevme.ae', 'kleevusa.com', 'linkedin.com',
  'wikipedia.org', 'britannica.com', 'openstax.org', 'mit.edu', 'nist.gov', 'nasa.gov', 'ieee.org', 'iec.ch', 'iso.org', 'ietf.org',
  'ti.com', 'analog.com', 'nxp.com', 'nexperia.com', 'onsemi.com', 'st.com', 'infineon.com', 'microchip.com', 'renesas.com', 'vishay.com',
  'rohm.com', 'toshiba.semicon-storage.com', 'murata.com', 'tdk.com', 'kemet.com', 'littelfuse.com', 'bourns.com', 'digikey.com', 'mouser.com',
  'allaboutcircuits.com', 'khanacademy.org', 'hyperphysics.phy-astr.gsu.edu', 'nptel.ac.in', 'bis.gov.in', 'arduino.cc', 'raspberrypi.com', 'espressif.com',
  'fluke.com', 'keysight.com', 'advancedphotonix.com', 'coilcraft.com', 'te.com', 'diodes.com'];
const AUTHORITY_TLD = /\.(gov|edu)(\.[a-z]{2})?$|\.ac\.[a-z]{2}$/;
const files = [];
const walk = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : /\.mdx?$/.test(f) && files.push(p); });
walk(join(root, 'src/content/articles'));
const errors = [];
const cats = readFileSync(join(root, 'src/data/categories.ts'), 'utf8');
const seen = new Map();
const skeletons = []; // section headings per article, for the structure variety check below
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  const rel = f.slice(root.length);
  const slug = basename(f).replace(/\.mdx?$/, '');
  if (/[–—]/.test(src)) errors.push(`${rel}: contains an em or en dash`);
  // SEO slug rules: short, lowercase hyphenated keyword, no filler or stop words, no years.
  if (slug.length > 40) errors.push(`${rel}: slug is ${slug.length} characters (limit 40)`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) errors.push(`${rel}: slug must be lowercase words joined by single hyphens`);
  const STOP = ['a', 'an', 'the', 'and', 'or', 'of', 'to', 'in', 'on', 'for', 'with', 'how', 'what', 'why', 'is', 'are', 'guide', 'tutorial', 'working', 'types', 'explained', 'complete', 'best', 'basics', 'introduction'];
  const kwWords = (((src.match(/^---\n([\s\S]*?)\n---/) || [])[1] || '').match(/^focusKeyword:\s*'([^']*)'/m)?.[1] ?? '').toLowerCase().replace(/'/g, '').split(/[\s-]+/);
  // Max 4 words, unless the slug is exactly the plan's focus keyword (the plan's URL is the final word, e.g. how-to-test-a-capacitor).
  if (slug.split('-').length > 4 && slug !== kwWords.join('-')) errors.push(`${rel}: slug has ${slug.split('-').length} words (limit 4)`);
  const bad = slug.split('-').filter((w) => (STOP.includes(w) && !kwWords.includes(w)) || /^(19|20)\d\d$/.test(w));
  if (bad.length) errors.push(`${rel}: slug contains filler or stop words: ${bad.join(', ')}`);
  if (seen.has(slug)) errors.push(`${rel}: slug "${slug}" is already used by ${seen.get(slug)}`); seen.set(slug, rel);
  const catSlug = (src.match(/^category:\s*(\S+)/m) || [])[1];
  const catLine = cats.split('\n').find((l) => l.includes(`slug: '${catSlug}'`)) || '';
  const subsLine = cats.slice(cats.indexOf(catLine)).split('subs: s(')[1]?.split(')')[0] || '';
  if (subsLine.split('|').some((x) => x.replace(/^'/, '').split(':')[0] === slug)) errors.push(`${rel}: slug "${slug}" clashes with a subcategory URL in ${catSlug}`);
  const fm = (src.match(/^---\n([\s\S]*?)\n---/) || [])[1] || '';
  const body = src.slice(fm.length + 8);
  const words = (fm.match(/shortAnswer:.*$/m)?.[0] ?? '') + ' ' + body
    .replace(/^import .*$/gm, '').replace(/<[^>]+>/g, ' ').replace(/\$\$[\s\S]*?\$\$/g, ' ').replace(/[#*_`|>\[\]()]/g, ' ');
  const n = words.split(/\s+/).filter((w) => /[A-Za-z]/.test(w)).length;
  const pubDay = ((fm.match(/^pubDate:\s*['"]?([0-9-]{10})/m) || [])[1] || '');
  const QR = pubDay >= '2026-12-10'; // content quality rules from 10 Dec 2026 (docs/WRITING-GUIDE.md, "Content quality rules")
  // Prose words: body text only, without imports, components and their props, tables, figures and display maths.
  const prose = body.replace(/^import .*$/gm, '').replace(/<figure>[\s\S]*?<\/figure>/g, ' ').replace(/<[A-Z]\w*[^>]*\/>/g, ' ').replace(/^\|.*$/gm, ' ').replace(/\$\$[\s\S]*?\$\$/g, ' ').replace(/^#{2,} .*$/gm, ' ')
    .replace(/<[^>]+>/g, ' ').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[#*_`|>\[\]()]/g, ' ');
  const np = prose.split(/\s+/).filter((w) => /[A-Za-z]/.test(w)).length;
  if (QR) { if (np < 1000 || np > 1300) errors.push(`${rel}: ${np} words of prose (1,000 to 1,300 from 10 Dec 2026)`); }
  else if (n < 1200) errors.push(`${rel}: ${n} words (minimum 1,200)`);
  const noRefs = src.replace(/references:\n(?:\s+.*\n)+?(?=\S)/, '');
  for (const m of noRefs.matchAll(/https?:\/\/([^/\s)"']+)/g)) {
    const host = m[1].replace(/^www\./, '');
    if (!ALLOWED.some((a) => host === a || host.endsWith('.' + a)) && !AUTHORITY_TLD.test(host)) errors.push(`${rel}: outbound link to ${host} is not on the allowed list`);
  }
  const refs = (fm.match(/references:\n((?:\s+- .*\n?(?:\s{4,}.*\n?)*)+)/) || [])[1] || '';
  if ((refs.match(/- text:/g) || []).length < 3) errors.push(`${rel}: needs 3 or more references`);
  const desc = (fm.match(/^description:\s*['"]?(.*?)['"]?$/m) || [])[1] || '';
  if (desc.length < 110 || desc.length > 160) errors.push(`${rel}: description is ${desc.length} characters (110 to 160)`);
  const kw = ((fm.match(/^focusKeyword:\s*['"]?(.*?)['"]?$/m) || [])[1] || '').toLowerCase();
  const title = ((fm.match(/^title:\s*['"]?(.*?)['"]?$/m) || [])[1] || '').toLowerCase();
  if (kw && !(title.includes(kw) && desc.toLowerCase().includes(kw) && slug.includes(kw.replace(/'/g, '').replace(/\s+/g, '-')))) errors.push(`${rel}: focus keyword must be in title, description and slug`);
  // Figures: the img width and height must be twice the SVG viewBox, so nothing is stretched.
  // From 3 Dec 2026 every figure carries the ZentaCircuits logo (scripts/fig-brand.mjs) and the worked example
  // uses the <WorkedExample> component (src/components/mdx/WorkedExample.astro), not a Callout.
  const pub = ((fm.match(/^pubDate:\s*['"]?([0-9-]{10})/m) || [])[1] || '');
  const branded = pub >= '2026-12-03';
  for (const m of body.matchAll(/src="\/images\/figures\/([^"]+)\.webp"[^>]*?width="(\d+)"\s+height="(\d+)"/g)) {
    const f = join(root, 'public/images/figures', m[1] + '.svg');
    if (!existsSync(f)) { errors.push(`${rel}: figure ${m[1]}.svg not found`); continue; }
    const svgSrc = readFileSync(f, 'utf8'), vb = svgSrc.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
    if (vb && (+m[2] !== 2 * +vb[1] || +m[3] !== 2 * +vb[2])) errors.push(`${rel}: ${m[1]} is ${m[2]} × ${m[3]} in the article but its viewBox needs ${2 * +vb[1]} × ${2 * +vb[2]}`);
    if (branded && !svgSrc.includes('data-brand="zentacircuits"')) errors.push(`${rel}: figure ${m[1]}.svg has no ZentaCircuits logo (use brand() from scripts/fig-brand.mjs)`);
  }
  if (branded && !body.includes('<WorkedExample')) errors.push(`${rel}: the worked example must use <WorkedExample> (see docs/WRITING-GUIDE.md)`);
  // <Mistakes> and <Steps> render empty rows if their items have the wrong shape.
  const mk = body.match(/<Mistakes items=\{\[([\s\S]*?)\]\} \/>/);
  if (mk && !/^\s*\{\s*m:/.test(mk[1])) errors.push(`${rel}: <Mistakes> items must be { m: '...', fix: '...' } objects`);
  const st = body.match(/<Steps items=\{\[([\s\S]*?)\]\} \/>/);
  if (st && !/^\s*\{\s*t:/.test(st[1])) errors.push(`${rel}: <Steps> items must be { t: '...', d: '...' } objects`);
  if (branded && /type="example"/.test(body)) errors.push(`${rel}: use <WorkedExample>, not <Callout type="example">`);
  // Structure variety (from 8 Dec 2026, owner's request): record the article's ## headings with the focus keyword and
  // filler words taken out, so "Applications of the Schmitt trigger" and "Applications of the comparator circuit" match.
  const kwSet = new Set(kw.replace(/'/g, '').split(/[\s-]+/).filter(Boolean).map(stem));
  const heads = [...body.matchAll(/^## (.+)$/gm)].map((m) => normHead(m[1], kwSet)).filter(Boolean);
  // Layout fingerprint: which ## section holds the first table, the simulator and the worked example, and how it ends.
  const secs = body.split(/^## .+$/m).slice(1);
  const at = (re) => secs.findIndex((x) => re.test(x));
  const shape = (fm.match(/^shape:\s*['"]?([a-z-]+)/m) || [])[1] || '', ending = (fm.match(/^ending:\s*['"]?([a-z-]+)/m) || [])[1] || '';
  const faqN = ((fm.match(/^faq:\n((?:\s+.*\n)+?)(?=\S)/m) || [])[1] || '').split('\n').filter((l) => /^\s+- q:/.test(l)).length;
  if (QR) {
    if (heads.length < 2 || heads.length > 6) errors.push(`${rel}: ${heads.length} ## sections (2 to 6 from 10 Dec 2026)`);
    if (!shape) errors.push(`${rel}: frontmatter needs shape (explainer, deep-analysis, q-and-a, timeline, comparison, data-led or story)`);
    if (!ending) errors.push(`${rel}: frontmatter needs ending (advice, decision-table, faq, outlook or checklist)`);
    if (ending === 'faq' && !faqN) errors.push(`${rel}: ending is faq but the faq list is empty`);
    if (faqN > 4) errors.push(`${rel}: ${faqN} FAQ items; keep only real follow up questions (at most 4)`);
  }
  skeletons.push({ rel, pub, heads, QR, shape, ending, nH: heads.length, layout: [at(/^\|.*\|/m), at(/<\w+Sim\b/), at(/<WorkedExample/)].join(',') });
  console.log(`${rel}: ${n} words`);
}
// No two articles share their section structure. An article from 8 Dec 2026 on may share at most 2 normalised ##
// headings with any other article (old or new). See "Vary the structure" in docs/WRITING-GUIDE.md.
for (const a of skeletons) {
  if (a.pub < '2026-12-08') continue;
  const hits = skeletons.filter((b) => b !== a).map((b) => ({ b, shared: [...new Set(a.heads)].filter((h) => b.heads.includes(h)) })).filter((x) => x.shared.length > 2).sort((x, y) => y.shared.length - x.shared.length);
  if (hits.length) errors.push(`${a.rel}: section headings repeat ${hits.length} other article(s), worst ${hits[0].b.rel} (${hits[0].shared.map((h) => `"${h}"`).join(', ')}); keep at most 2 shared headings and vary the structure (docs/WRITING-GUIDE.md)`);
}
// Rotation (from 10 Dec 2026): articles published the same day differ in shape, ending, section count or layout, and an
// article's shape and ending differ from those of the article published just before it.
const qr = skeletons.filter((a) => a.QR).sort((x, y) => (x.pub + x.rel).localeCompare(y.pub + y.rel));
for (const a of qr) {
  for (const b of qr) if (b !== a && b.pub === a.pub && a.rel < b.rel) {
    if (a.shape === b.shape) errors.push(`${a.rel} and ${b.rel}: same shape "${a.shape}" on the same day`);
    if (a.ending === b.ending) errors.push(`${a.rel} and ${b.rel}: same ending "${a.ending}" on the same day`);
    if (a.nH === b.nH && a.layout === b.layout) errors.push(`${a.rel} and ${b.rel}: same section count and the same places for table, simulator and worked example`);
  }
  const prev = qr.filter((b) => b.pub < a.pub).pop();
  if (prev && prev.ending === a.ending) errors.push(`${a.rel}: ending "${a.ending}" repeats the previous day's last article (${prev.rel}); rotate it`);
}
function stem(w) { return w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w; }
function normHead(h, kwSet) {
  const FILL = new Set(['a', 'an', 'the', 'of', 'and', 'or', 'to', 'in', 'on', 'for', 'with', 'your', 'its', 'it', 'is', 'are', 'how', 'does', 'do', 'you', 'op', 'amp']);
  return h.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/[\s-]+/).map(stem).filter((w) => w && !FILL.has(w) && !kwSet.has(w)).join(' ');
}
if (errors.length) { console.error('\nContent check failed:\n' + errors.join('\n')); process.exit(1); }
console.log(`Content check: ${files.length} articles passed.`);
