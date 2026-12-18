// Films a How It Works animation as a 1080x1350 social video (JPEG frames) with Playwright's fake clock.
// Usage: node scripts/social/film-hiw.mjs <plan.json> <out dir> <base url>   (see docs/SOCIAL-VIDEO-GUIDE.md)
// The plan (docs/social/<slug>.json) gives 6 demos: headline, subtitle and timed cursor steps
// (move to {canvas:[fx,fy]} as fractions of the [data-hiw-hero] canvas, {sel}, or {thumb:[sliderKey,value]};
// click: selector; drag: slider key from/to over dur seconds), plus the end card text.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const [planFile, OUT, BASE = 'http://localhost:4340'] = process.argv.slice(2);
const P = JSON.parse(readFileSync(planFile, 'utf8'));
const FPS = 30, W = 1080, H = 1350;
const ONLY = process.env.ONLY; // "test" renders a few frames of the first two demos only
const URL = `${BASE}/how-it-works/${P.slug}/`;
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });

const THUMB = 0.4, SEG = 7.6, END = 5;
const DEMOS = P.demos;
const TOTAL = THUMB + DEMOS.length * SEG + END;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
await page.clock.install({ time: new Date('2026-12-18T10:00:00Z') });
await page.goto(URL, { waitUntil: 'load' });
await page.clock.runFor(500);

// Build the stage: only the animation card, framed with the brand row, headline and footer.
await page.evaluate(({ W, H, slug }) => {
  const hiw = document.querySelector('.hiw');
  const st = document.createElement('div'); st.id = 'stage';
  st.innerHTML = `
  <div id="brand"><svg width="46" height="46" viewBox="0 0 64 64"><g stroke="#FB7185" stroke-width="4" stroke-linecap="round">${[20, 29, 38, 47].map((y) => `<path d="M6 ${y}H14M50 ${y}H58"/>`).join('')}</g><rect x="14" y="10" width="36" height="46" rx="5" fill="#FB7185"/><path d="M28 10a4 4 0 0 0 8 0" fill="#0B1320"/><path d="M24 24H40L24 44H40" fill="none" stroke="#0B1320" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
    <span class="w">Zenta<b>Circuits</b></span><span class="pill">How It Works</span></div>
  <div id="head"><div id="step"></div><div id="ttl"></div><div id="sub"></div></div>
  <div id="card"></div>
  <div id="foot"><span>zentacircuits.com/how-it-works/${slug}</span><span class="free">Free · No signup</span></div>
  <div id="cursor"><svg width="44" height="44" viewBox="0 0 24 24"><path d="M4 2l15 9.5-6.6 1.4L16 20l-3 1.4-3.6-7.2L4 19z" fill="#fff" stroke="#0B1320" stroke-width="1.4" stroke-linejoin="round"/></svg></div>
  <div id="rip"></div>
  <div id="endc"></div>`;
  document.body.appendChild(st);
  st.querySelector('#card').appendChild(hiw);
  for (const el of [...document.body.children]) if (el !== st) el.style.display = 'none';
  const css = document.createElement('style');
  css.textContent = `
  html,body{margin:0;background:#0B1320;overflow:hidden}
  #stage{position:fixed;inset:0;width:${W}px;height:${H}px;background:radial-gradient(1200px 700px at 80% -10%,#3b0a1e 0%,#0B1320 55%);font-family:'Open Sans',Arial,sans-serif;color:#fff;overflow:hidden}
  #brand{position:absolute;left:56px;top:44px;display:flex;align-items:center;gap:12px}
  #brand .w{font-weight:800;font-size:32px}#brand .w b{color:#FB7185}
  #brand .pill{margin-left:10px;border:2px solid #FB7185;color:#FDA4AF;border-radius:999px;padding:5px 16px;font-weight:700;font-size:20px}
  #head{position:absolute;left:56px;right:56px;top:124px}
  #step{display:inline-flex;align-items:center;gap:10px;background:#E11D48;color:#fff;font-weight:800;font-size:22px;padding:6px 16px;border-radius:10px;margin-bottom:14px}
  #ttl{font-weight:800;font-size:60px;line-height:1.08;letter-spacing:-.5px}
  #ttl em{font-style:normal;background:linear-gradient(90deg,#FB7185,#FBBF24);-webkit-background-clip:text;background-clip:text;color:transparent}
  #sub{margin-top:12px;font-size:28px;color:#CBD5E1}
  #card{position:absolute;left:30px;top:405px;width:1020px;transform-origin:top left}
  #card .hiw{margin:0!important;padding:18px!important}
  #card .hiw .top,#card .hiw .lower,#card .hiw .note{display:none!important}
  #card .reads{font-size:19px!important;gap:8px!important}#card .reads span{font-size:15px!important}#card .reads>div{padding:8px 12px!important}
  #card .row{font-size:19px!important}#card output{font-size:19px}#card .tb{font-size:16px!important;min-height:40px!important}#card .presets{font-size:16px!important}
  #foot{position:absolute;left:56px;right:56px;bottom:40px;display:flex;justify-content:space-between;align-items:center;font-size:27px;color:#E2E8F0;font-weight:600}
  #foot .free{background:#047857;color:#fff;padding:8px 18px;border-radius:999px;font-weight:800}
  #cursor{position:absolute;left:0;top:0;width:44px;height:44px;z-index:20;filter:drop-shadow(0 3px 6px rgba(0,0,0,.6));pointer-events:none}
  #rip{position:absolute;width:20px;height:20px;border:4px solid #FBBF24;border-radius:50%;z-index:19;opacity:0;pointer-events:none}
  #endc{position:absolute;inset:0;z-index:30;display:none}`;
  document.head.appendChild(css);
}, { W, H, slug: P.slug });

// Card fills the space between the headline and the footer.
const fit = await page.evaluate(() => {
  const c = document.querySelector('#card'); const h = c.getBoundingClientRect().height;
  const avail = 1350 - 405 - 110; const s = Math.min(1, avail / h); c.style.transform = `scale(${s})`;
  c.style.left = `${(1080 - 1020 * s) / 2}px`; return { h, s };
});
console.log('card', fit);

const box = (sel) => page.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, sel);
const center = async (sel) => { const b = await box(sel); return [b.x + b.w / 2, b.y + b.h / 2]; };
const canvasPt = async (fx, fy) => { const b = await box('[data-hiw-hero]'); return [b.x + fx * b.w, b.y + fy * b.h]; };
const target = async (m) => (m.canvas ? canvasPt(...m.canvas) : m.sel ? center(m.sel) : thumbPt(...m.thumb));
const thumbPt = async (k, v) => {
  const b = await box(`input[data-k="${k}"]`);
  const [mn, mx] = await page.evaluate((k) => { const e = document.querySelector(`input[data-k="${k}"]`); return [+e.min, +e.max]; }, k);
  return [b.x + 10 + ((v - mn) / (mx - mn)) * (b.w - 20), b.y + b.h / 2];
};
const setVal = (k, v) => page.evaluate(([k, v]) => { const e = document.querySelector(`input[data-k="${k}"]`); e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true })); }, [k, v]);
const click = (sel) => page.evaluate((sel) => document.querySelector(sel).click(), sel);
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

let cur = [700, 1500], ripT = -1;
const setHead = (i) => page.evaluate(({ d, i, n }) => {
  document.querySelector('#step').textContent = `${i + 1} / ${n}`;
  document.querySelector('#ttl').innerHTML = `${d.h[0]}<br>${d.h[1]}<em>${d.h[2]}</em>${d.h[3] ?? ''}`;
  document.querySelector('#sub').textContent = d.s;
}, { d: DEMOS[i], i, n: DEMOS.length });

// Resolve a demo's steps to screen points just before it starts (layout can change between demos).
async function plan(i) {
  const out = [];
  for (const st of DEMOS[i].steps) out.push(st.move ? { ...st, move: await target(st.move) } : { ...st });
  return out;
}

const TF = Math.round(TOTAL * FPS);
let f = 0, acts = [], active = [];
const shot = async () => { await page.screenshot({ path: `${OUT}/${String(f).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 88 }); f++; };
const draw = (t) => page.evaluate(({ cur, rip }) => {
  const c = document.querySelector('#cursor'); c.style.transform = `translate(${cur[0] - 6}px,${cur[1] - 4}px)`;
  const r = document.querySelector('#rip');
  if (rip >= 0 && rip < 0.5) { const s = 1 + rip * 6; r.style.opacity = String(1 - rip * 2); r.style.transform = `translate(${cur[0] - 10}px,${cur[1] - 10}px) scale(${s})`; } else r.style.opacity = '0';
}, { cur, rip: ripT });

await page.evaluate(() => { document.querySelector('#cursor').style.display = 'none'; });
// Thumbnail frames are added later by ffmpeg (separate PNG). Start straight with the demos.
for (let i = 0; i < DEMOS.length; i++) {
  await setHead(i);
  if (i === 0) { for (const x of P.setup ?? []) await setVal(x.set, x.value); await page.clock.runFor(4000); await page.evaluate(() => { document.querySelector('#cursor').style.display = 'block'; }); }
  const steps = await plan(i); const n = Math.round(SEG * FPS);
  for (let k = 0; k < n; k++) {
    const t = k / FPS;
    for (const a of steps) {
      if (a.move && t >= a.at) { if (!a.from) a.from = [...cur]; const u = ease(Math.min(1, (t - a.at) / a.dur)); cur = [a.from[0] + (a.move[0] - a.from[0]) * u, a.from[1] + (a.move[1] - a.from[1]) * u]; }
      if (a.click && t >= a.at && !a.done) { a.done = true; await click(a.click); ripT = 0; }
      if (a.drag && t >= a.at && t <= a.at + a.dur + 1 / FPS) { const u = ease(Math.min(1, (t - a.at) / a.dur)); const v = Math.round((a.from + (a.to - a.from) * u) * 10) / 10; await setVal(a.drag, v); cur = await thumbPt(a.drag, v); }
    }
    if (ripT >= 0) ripT += 1 / FPS;
    await draw(t); await page.clock.runFor(1000 / FPS); await shot();
    if (ONLY === 'test' && k === 60) break;
  }
  if (ONLY === 'test' && i === 1) break;
}

// End card
await page.evaluate(({ end, slug }) => {
  const e = document.querySelector('#endc'); e.style.display = 'flex';
  e.innerHTML = `<div style="position:absolute;inset:0;background:radial-gradient(900px 600px at 50% 30%,#3b0a1e,#0B1320 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 70px">
    <div style="font-weight:800;font-size:96px;line-height:1">Try it <span style="background:linear-gradient(90deg,#FB7185,#FBBF24);-webkit-background-clip:text;background-clip:text;color:transparent">free</span></div>
    <div style="margin-top:22px;font-size:34px;color:#CBD5E1">Move the sliders yourself. No signup.</div>
    <div style="margin-top:46px;background:#E11D48;color:#fff;font-weight:800;font-size:38px;padding:24px 46px;border-radius:18px;box-shadow:0 14px 40px rgba(225,29,72,.45)">${end.button}</div>
    <div style="margin-top:26px;font-size:34px;font-weight:700;color:#FDA4AF">zentacircuits.com/how-it-works/${slug}</div>
    <div style="margin-top:56px;display:flex;flex-direction:column;gap:20px;text-align:left">
      ${end.benefits.map((s, i) => `<div style="display:flex;align-items:center;gap:20px;font-size:34px"><span style="width:56px;height:56px;border-radius:50%;background:#fff;color:#0B1320;font-weight:800;display:flex;align-items:center;justify-content:center">${i + 1}</span>${s}</div>`).join('')}
    </div></div>`;
  document.querySelector('#cursor').style.display = 'none';
}, { end: P.end, slug: P.slug });
const ne = Math.round(END * FPS);
for (let k = 0; k < ne && ONLY !== 'test'; k++) { await page.clock.runFor(1000 / FPS); await shot(); }
writeFileSync(`${OUT}/meta.json`, JSON.stringify({ frames: f, fps: FPS, thumb: THUMB, seconds: THUMB + f / FPS }));
console.log('frames', f);
await browser.close();
