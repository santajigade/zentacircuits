// ZentaCircuits logo for figures: the IC chip mark and the wordmark, small, in the bottom right corner.
// Every figure from 3 Dec 2026 carries it (the content check looks for data-brand="zentacircuits").
//   import { brand } from './fig-brand.mjs';
//   svg body + brand(W, H)               white diagrams (red chip, dark wordmark)
//   svg body + brand(W, H, { dark: true }) dark charts (light wordmark)
// Keep about 130 × 26 px clear in the bottom right corner of every figure; move it with { x, y } (its right and bottom edge) only if that corner is busy.
export function brand(W, H, { dark = false, x = W - 8, y = H - 6 } = {}) {
  const chip = dark ? '#FB7185' : '#E11D48', hole = dark ? '#0E1828' : '#FFFFFF', ink = dark ? '#E2E8F0' : '#0F172A';
  const w = 112, h = 20, x0 = x - w, y0 = y - h, s = 18 / 64;
  const pins = [20, 29, 38, 47].map((p) => `<path d="M6 ${p}H14M50 ${p}H58" stroke="${chip}" stroke-width="4" stroke-linecap="round"/>`).join('');
  return `<g data-brand="zentacircuits"><rect x="${x0 - 4}" y="${y0 - 2}" width="${w + 6}" height="${h + 4}" rx="4" fill="${dark ? '#0E1828' : '#FFFFFF'}" opacity="0.92"/>` +
    `<g transform="translate(${x0} ${y0 + 1}) scale(${s})">${pins}<rect x="14" y="10" width="36" height="46" rx="5" fill="${chip}"/><path d="M28 10a4 4 0 0 0 8 0" fill="${hole}"/><path d="M24 24H40L24 44H40" fill="none" stroke="${hole}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></g>` +
    `<text x="${x0 + 21}" y="${y0 + 14.5}" font-family="Open Sans, DejaVu Sans, sans-serif" font-size="12.5" font-weight="700" fill="${ink}">Zenta<tspan fill="${chip}">Circuits</tspan></text></g>`;
}
