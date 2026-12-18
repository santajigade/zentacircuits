// Browser test of every How It Works page (dist/how-it-works/<slug>/): desktop and phone.
// Fails on page errors, NaN/undefined text, a blank animation canvas, a slider or button with no visible effect,
// and sideways scrolling on a phone. Run after `PREVIEW=1 npx astro build` (npm run test:ui does both).
import { spawn } from 'node:child_process';
import { readdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = new URL('..', import.meta.url).pathname, PORT = 4419, base = `http://localhost:${PORT}`;
const dir = root + 'dist/how-it-works';
const slugs = existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name) : [];
if (!slugs.length) { console.log('No How It Works pages built.'); process.exit(0); }
const server = spawn('npx', ['astro', 'preview', '--port', String(PORT)], { cwd: root, stdio: 'ignore' });
for (let k = 0; k < 60; k++) { try { if ((await fetch(base + '/')).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
const BAD = [/\bNaN\b/, /\bundefined\b/, /\bInfinity\b/, /\[object Object\]/];
const failures = [];
const browser = await chromium.launch();
const state = (p) => p.evaluate(() => {
  const root = document.querySelector('.hiw');
  const c = root.querySelector('[data-hiw-hero]');
  const k = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let h = 0, lit = 0; for (let i = 0; i < k.length; i += 397) { h = (h * 31 + k[i]) >>> 0; if (k[i] > 60) lit++; }
  return { text: root.innerText, h, lit };
});
for (const slug of slugs) {
  for (const vp of [{ width: 1280, height: 900, n: 'desktop' }, { width: 390, height: 844, n: 'phone' }]) {
    const tag = `/how-it-works/${slug}/ ${vp.n}`;
    const ctx = await browser.newContext({ viewport: vp }); const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(`${base}/how-it-works/${slug}/`, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
    const s0 = await state(p);
    if (s0.lit < 20) failures.push(`${tag}: animation canvas looks blank`);
    const pause = await p.$('.hiw [data-pause]'); if (pause) { await pause.click(); await p.waitForTimeout(200); }
    for (const r of await p.$$('.hiw input[type=range]')) {
      const a = await state(p);
      const [mn, mx] = await r.evaluate((e) => [e.min, e.max]);
      for (const v of [mn, mx]) { await r.evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, v); await p.waitForTimeout(250); }
      const b = await state(p);
      if (a.text === b.text && a.h === b.h) failures.push(`${tag}: slider ${await r.getAttribute('data-k')} changes nothing`);
    }
    for (const b of await p.$$('.hiw button:not([data-dl]):not([data-pause])')) {
      const a = await state(p); await b.click(); await p.waitForTimeout(400); const c = await state(p);
      if (a.text === c.text && a.h === c.h) failures.push(`${tag}: button "${(await b.innerText()).trim()}" changes nothing`);
    }
    const txt = await p.evaluate(() => document.querySelector('main')?.innerText ?? document.body.innerText);
    for (const re of BAD) if (re.test(txt)) failures.push(`${tag}: text matches ${re}`);
    if (vp.n === 'phone' && await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) failures.push(`${tag}: sideways scroll`);
    errs.forEach((e) => failures.push(`${tag}: page error ${e}`));
    await ctx.close();
  }
  console.log(`checked /how-it-works/${slug}/`);
}
await browser.close(); server.kill();
if (failures.length) { console.error(failures.join('\n')); console.error(`How It Works UI: ${failures.length} failures`); process.exit(1); }
console.log(`How It Works UI: all ${slugs.length} pages passed`);
