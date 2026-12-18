// Thumbnail (1080x1350 PNG) for a How It Works social video: title, FREE · NO SIGNUP pill, 3 feature cards,
// a real frame of the animation and the site URL. Usage: node scripts/social/thumb-hiw.mjs <plan.json> <out.png> <base url>
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const [planFile, out, BASE = 'http://localhost:4340'] = process.argv.slice(2);
const P = JSON.parse(readFileSync(planFile, 'utf8')); const T = P.thumb;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1300, height: 1000 }, deviceScaleFactor: 2 });
await p.goto(`${BASE}/how-it-works/${P.slug}/`, { waitUntil: 'load' }); await p.waitForTimeout(3300);
const cv = await p.$('[data-hiw-hero]'); const bb = await cv.boundingBox();
const shot = (await cv.screenshot()).toString('base64');
const ratio = bb.height / bb.width, w = Math.min(900, 540 / ratio), left = (1080 - w) / 2;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const logo = `<svg width="54" height="54" viewBox="0 0 64 64"><g stroke="#FB7185" stroke-width="4" stroke-linecap="round">${[20, 29, 38, 47].map((y) => `<path d="M6 ${y}H14M50 ${y}H58"/>`).join('')}</g><rect x="14" y="10" width="36" height="46" rx="5" fill="#FB7185"/><path d="M28 10a4 4 0 0 0 8 0" fill="#0B1320"/><path d="M24 24H40L24 44H40" fill="none" stroke="#0B1320" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const html = `<html><body style="margin:0;width:1080px;height:1350px;font-family:'Open Sans',Arial,sans-serif;color:#fff;background:radial-gradient(1100px 800px at 85% 0%,#4c0b24 0%,#0B1320 60%);position:relative;overflow:hidden">
<div style="position:absolute;left:60px;top:52px;display:flex;align-items:center;gap:14px">${logo}<span style="font-weight:800;font-size:38px">Zenta<span style="color:#FB7185">Circuits</span></span></div>
<div style="position:absolute;left:60px;top:150px;display:inline-block;background:#047857;font-weight:800;font-size:28px;padding:10px 24px;border-radius:999px;letter-spacing:.04em">FREE · NO SIGNUP</div>
<div id="t" style="position:absolute;left:60px;right:60px;top:236px;font-weight:800;font-size:112px;line-height:1.0;letter-spacing:-2px">${esc(T.line1)}<br>${esc(T.line2)} <span style="background:linear-gradient(90deg,#FB7185,#FBBF24);-webkit-background-clip:text;background-clip:text;color:transparent">${esc(T.grad)}</span></div>
<div style="position:absolute;left:60px;right:60px;top:500px;display:flex;gap:18px">
${T.cards.map(([a, c]) => `<div style="flex:1;background:rgba(255,255,255,.07);border:2px solid rgba(255,255,255,.14);border-radius:20px;padding:18px 20px"><div style="font-weight:800;font-size:40px;color:#FDA4AF">${esc(a)}</div><div style="font-size:25px;color:#E2E8F0;margin-top:4px">${esc(c)}</div></div>`).join('')}
</div>
<img src="data:image/png;base64,${shot}" style="position:absolute;left:${left}px;top:690px;width:${w}px;border-radius:24px;border:3px solid rgba(255,255,255,.16);box-shadow:0 30px 70px rgba(0,0,0,.55)">
<div style="position:absolute;left:0;right:0;bottom:42px;text-align:center;font-size:36px;font-weight:700;color:#FDA4AF">zentacircuits.com/how-it-works</div>
</body></html>`;
const q = await b.newPage({ viewport: { width: 1080, height: 1350 } });
await q.setContent(html, { waitUntil: 'load' });
// Shrink the title if a long device name would wrap onto a third line.
await q.evaluate(() => { const t = document.querySelector('#t'); let f = 112; while (t.getBoundingClientRect().height > 240 && f > 60) { f -= 4; t.style.fontSize = f + 'px'; } });
await q.screenshot({ path: out }); await b.close(); console.log('wrote', out);
