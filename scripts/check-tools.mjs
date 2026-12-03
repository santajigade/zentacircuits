// Free tool pages: guide text of 600 to 900 words plus FAQ, no en or em dashes, one H1. Runs on the built HTML.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
const dir = 'dist/tools';
let bad = 0;
for (const slug of readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)) {
  const f = `${dir}/${slug}/index.html`;
  if (!existsSync(f)) continue;
  const html = readFileSync(f, 'utf8');
  const m = html.match(/data-tool-body[^>]*>([\s\S]*?)<\/div>\s*<\/div>\s*<div class="abw/);
  const text = (m ? m[1] : '').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ');
  const words = text.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
  const visible = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '');
  const dash = /[–—]/.test(visible.replace(/<[^>]+>/g, ''));
  const h1 = (html.match(/<h1/g) || []).length;
  const ok = words >= 600 && words <= 1300 && !dash && h1 === 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  /tools/${slug}/  ${words} words${dash ? ', has a dash' : ''}${h1 !== 1 ? `, ${h1} H1` : ''}`);
  if (!ok) bad++;
}
if (bad) { console.error('Tool page checks failed.'); process.exit(1); }
