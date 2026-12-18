// Featured / share image for a How It Works page: 1200x630 PNG in public/images/how-it-works/<slug>.png.
// Takes a real frame of the page's animation ([data-hiw-hero] canvas) and sets it beside the title.
// Usage: PREVIEW=1 npx astro build, then `node scripts/make-hiw-image.mjs <slug> [<slug>...]` (starts its own preview server).
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = new URL('..', import.meta.url).pathname, PORT = 4417, base = `http://localhost:${PORT}`;
const slugs = process.argv.slice(2);
if (!slugs.length) { console.error('usage: node scripts/make-hiw-image.mjs <slug>...'); process.exit(1); }
const server = spawn('npx', ['astro', 'preview', '--port', String(PORT)], { cwd: root, stdio: 'ignore' });
for (let k = 0; k < 60; k++) { try { if ((await fetch(base + '/')).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const LOGO = `<svg width="44" height="44" viewBox="0 0 64 64"><g stroke="#FB7185" stroke-width="4" stroke-linecap="round">${[20, 29, 38, 47].map((y) => `<path d="M6 ${y}H14M50 ${y}H58"/>`).join('')}</g><rect x="14" y="10" width="36" height="46" rx="5" fill="#FB7185"/><path d="M28 10a4 4 0 0 0 8 0" fill="#18181B"/><path d="M24 24H40L24 44H40" fill="none" stroke="#18181B" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const browser = await chromium.launch();
try {
  for (const slug of slugs) {
    const p = await browser.newPage({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 2 });
    await p.goto(`${base}/how-it-works/${slug}/`, { waitUntil: 'networkidle' });
    await p.waitForTimeout(3500);
    const cv = await p.$('[data-hiw-hero]');
    if (!cv) throw new Error(`${slug}: no [data-hiw-hero] canvas`);
    const shot = (await cv.screenshot({ type: 'png' })).toString('base64');
    // Name and group come from the built page: the last breadcrumb item and the eyebrow ("<group> · How it works").
    const name = (await p.textContent('nav.crumbs > span:last-child')).trim();
    const group = (await p.textContent('.eyebrow')).split('·')[0].trim();
    const html = `<html><body style="margin:0;width:1200px;height:630px;background:#0B1220;font-family:'Open Sans',Arial,sans-serif;display:flex;overflow:hidden">
      <div style="width:470px;padding:46px 34px 40px 52px;display:flex;flex-direction:column;justify-content:space-between;box-sizing:border-box">
        <div style="display:flex;align-items:center;gap:10px">${LOGO}<span style="color:#fff;font-weight:700;font-size:26px">Zenta<span style="color:#FB7185">Circuits</span></span></div>
        <div><div style="color:#FDA4AF;font-weight:700;font-size:17px;letter-spacing:.12em;text-transform:uppercase;margin-bottom:14px">How it works · ${esc(group)}</div>
        <div style="color:#fff;font-weight:800;font-size:48px;line-height:1.08">How ${esc(/^[aeiou]/i.test(name) ? 'an ' + name : 'a ' + name)} works</div>
        <div style="margin-top:18px;display:inline-block;background:#E11D48;color:#fff;font-weight:700;font-size:19px;padding:9px 16px;border-radius:999px">Live animation · Free</div></div>
        <div style="color:#94A3B8;font-size:19px">zentacircuits.com/how-it-works</div>
      </div>
      <div style="flex:1;display:flex;align-items:center;justify-content:center;padding:24px 28px 24px 0"><img src="data:image/png;base64,${shot}" style="max-width:100%;max-height:582px;border-radius:14px"></div>
    </body></html>`;
    const q = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    await q.setContent(html, { waitUntil: 'load' });
    await q.screenshot({ path: `${root}public/images/how-it-works/${slug}.png` });
    console.log(`wrote public/images/how-it-works/${slug}.png`);
  }
} finally { await browser.close(); server.kill(); }
