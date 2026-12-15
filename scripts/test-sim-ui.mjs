// Browser test for every simulator on the site: run after `PREVIEW=1 npx astro build`.
//   node scripts/test-sim-ui.mjs            all pages with a simulator
//   node scripts/test-sim-ui.mjs ohms-law    only pages whose URL contains one of the words
// For each simulator, on desktop and phone width, it fails when:
//   - the page throws a JavaScript error or logs a console error,
//   - the scope canvas is blank,
//   - any slider, checkbox or option button changes nothing on screen (canvas, readouts or tables) on every tab,
//   - any text shows NaN, undefined, Infinity or a badly scaled number such as "1000.0 m",
//   - any row of the "Theory vs simulated" table fails, including after moving each control to its extremes,
//   - the page scrolls sideways on a phone, or a worked example equation is too wide for it.
// Physics accuracy is tested separately in scripts/test-sims.mjs. This file tests what the reader sees and touches.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = await import('playwright')); }

const root = new URL('..', import.meta.url).pathname, dist = join(root, 'dist'), PORT = Number(process.env.UI_PORT || 4399);
const only = process.argv.slice(2);
const pages = [];
const walk = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (f === 'index.html' && /<section class="sim"[^>]*aria-label="[^"]*simulator"/.test(readFileSync(p, 'utf8'))) pages.push('/' + p.slice(dist.length + 1).replace(/index\.html$/, '')); });
walk(dist);
const list = pages.filter((u) => !only.length || only.some((w) => u.includes(w))).sort();
if (!list.length) { console.error('No simulator pages found. Run `PREVIEW=1 npx astro build` first.'); process.exit(1); }

const server = spawn('npx', ['astro', 'preview', '--port', String(PORT)], { cwd: root, stdio: 'ignore' });
const base = `http://localhost:${PORT}`;
for (let k = 0; k < 60; k++) { try { const r = await fetch(base + '/'); if (r.ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }

const BAD_TEXT = [/\bNaN\b/, /\bundefined\b/, /\bInfinity\b/, /\bnull\b/, /\b\d{4,}\.\d+\s?[pnµmkMG](?=[A-Za-zΩ°%]|\s|$)/];
const failures = [];
const fail = (page, msg) => { failures.push(`${page}: ${msg}`); console.log(`  FAIL ${msg}`); };

const browser = await chromium.launch();
for (const url of list) {
  console.log(url);
  for (const vp of [{ width: 1280, height: 900, name: 'desktop' }, { width: 390, height: 844, name: 'phone' }]) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await page.goto(base + url, { waitUntil: 'networkidle' });
    const sims = page.locator('section.sim');
    const nSims = await sims.count();
    if (!nSims) fail(url, 'no simulator rendered');
    if (vp.name === 'phone' && (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1))) fail(url, 'phone: page scrolls sideways');
    // Worked example equations must fit a phone screen without scrolling inside their box.
    if (vp.name === 'phone') for (const m of await page.evaluate(() => [...document.querySelectorAll('.we-m')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.slice(0, 50)))) fail(url, `phone: worked example equation too wide: ${m}`);
    for (let s = 0; s < nSims; s++) {
      const sim = sims.nth(s);
      await sim.scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
      const sig = () => sim.evaluate((el) => { const c = el.querySelector('canvas'); return (c ? c.toDataURL() : '') + '|' + el.innerText; });
      const checkText = async (where) => {
        const t = await sim.innerText();
        for (const re of BAD_TEXT) { const m = t.match(re); if (m) fail(url, `${vp.name}: bad value "${m[0]}" ${where}`); }
        const failed = await sim.locator('[data-acc] tr').evaluateAll((rows) => rows.filter((r) => /Fail/.test(r.innerText)).map((r) => r.innerText.replace(/\s+/g, ' ')));
        failed.forEach((r) => fail(url, `${vp.name}: theory check failed ${where}: ${r}`));
      };
      const blank = await sim.evaluate((el) => { const c = el.querySelector('canvas'); if (!c || !c.width) return true; const x = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; const first = x.slice(0, 4).join(); for (let i = 0; i < x.length; i += 4 * 97) if (x.slice(i, i + 4).join() !== first) return false; return true; });
      if (blank) fail(url, `${vp.name}: simulator canvas is blank`);
      await checkText('on load');
      if (vp.name === 'phone') continue; // the control sweep runs once, on desktop

      const tabs = sim.locator('[role="tab"]'), nTabs = Math.max(1, await tabs.count());
      // Controls: sliders, checkboxes and option buttons, but not tabs, reset, copy link, CSV or full screen.
      const ctlSel = 'input[type="range"], input[type="checkbox"], button:not([role="tab"]):not([data-reset]):not([data-share]):not([data-csv]):not([data-fs])';
      const ids = await sim.evaluate((el, sel) => [...el.querySelectorAll(sel)].map((c, i) => { c.setAttribute('data-uitest', String(i)); const lab = c.closest('label')?.innerText || c.innerText || c.getAttribute('aria-label') || c.getAttribute('data-k') || c.outerHTML.slice(0, 60); return { i, lab: lab.trim().split('\n')[0] }; }), ctlSel);
      const effect = new Map(ids.map((c) => [c.i, false])), seen = new Map(ids.map((c) => [c.i, false]));
      for (let t = 0; t < nTabs; t++) {
        if (await tabs.count()) { await tabs.nth(t).click(); await page.waitForTimeout(250); }
        for (const { i } of ids) {
          if (effect.get(i)) continue;
          const reset = sim.locator('[data-reset]');
          if (await reset.count()) { await reset.first().click(); await page.waitForTimeout(150); }
          const c = sim.locator(`[data-uitest="${i}"]`);
          if (!(await c.isVisible())) continue;
          const info = await c.evaluate((e) => ({ tag: e.tagName, type: e.type, on: e.classList.contains('on'), disabled: e.disabled }));
          if (info.disabled || (info.tag === 'BUTTON' && info.on)) continue;
          seen.set(i, true);
          const before = await sig();
          if (info.type === 'range') {
            await c.evaluate((e) => { const v = +e.value, mx = +e.max, mn = +e.min; e.value = String(v !== mx ? mx : mn); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); });
          } else await c.click();
          await page.waitForTimeout(250);
          const after = await sig();
          if (after !== before) effect.set(i, true);
          await checkText(`after changing "${ids.find((x) => x.i === i).lab}"`);
          // Any tab change by the control (for example a source button that opens the time view) is undone by the next tab click.
          if (await tabs.count()) { await tabs.nth(t).click(); await page.waitForTimeout(100); }
        }
      }
      // Buttons that start "on" are tried after another option in the same group is chosen; treat never-seen controls as fine.
      for (const { i, lab } of ids) if (seen.get(i) && !effect.get(i)) fail(url, `control "${lab}" changes nothing on screen on any tab`);
    }
    errs.forEach((e) => fail(url, `${vp.name}: page error: ${e}`));
    await ctx.close();
  }
}
await browser.close();
server.kill();
if (failures.length) { console.error(`\nSimulator UI test failed (${failures.length}):\n` + failures.join('\n')); process.exit(1); }
console.log(`\nSimulator UI test: ${list.length} pages passed.`);
