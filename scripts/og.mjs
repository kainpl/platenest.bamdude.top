// The pictures of a shared link, public/og.png and public/og-uk.png, drawn from the example of the page:
//
//   npx playwright install chromium && node scripts/og.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { texts } from '../src/text/index.ts';
import { EXAMPLE } from '../src/ui/example.ts';

const { bed, outline, placements } = EXAMPLE;
const ring = (points) => `M${points.map((point) => point.join(' ')).join('L')}Z`;
const lines = Array.from({ length: Math.ceil(bed.width / 10) - 1 }, (_, i) => `M${10 * (i + 1)} 0V${bed.depth}M0 ${10 * (i + 1)}H${bed.width}`);
const copies = placements.map(({ x, y, angle }) => `<path d="${ring(outline[0].outer)}" transform="translate(${x} ${y}) rotate(${angle})" />`);
const fontOf = (letters, range) => {
  const file = readFileSync(new URL(`../node_modules/@fontsource-variable/inter/files/inter-${letters}-wght-normal.woff2`, import.meta.url), 'base64');
  return `@font-face { font-family: Inter; font-weight: 100 900; src: url(data:font/woff2;base64,${file}); unicode-range: ${range}; }`;
};

const pageOf = ({ title, head }, size) => `<!doctype html><meta charset="utf-8"><style>
${fontOf('latin', 'U+0000-00FF, U+2000-206F')}
${fontOf('cyrillic', 'U+0400-045F, U+0490-0491')}
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; padding: 48px; display: grid; grid-template-columns: 1fr 534px; gap: 48px; background: #0a0a0a; color: #fff; font-family: Inter; }
div { display: flex; flex-direction: column; }
b { font-size: 34px; font-weight: 700; }
h1 { margin-top: auto; font-size: ${size}px; line-height: 1.04; font-weight: 800; letter-spacing: -0.03em; }
p { margin: 28px 0 auto; font-size: 30px; line-height: 1.35; color: #b0b0b0; text-wrap: balance; }
svg { width: 534px; height: 534px; }
</style><div><b>PlateNest</b><h1>${title}</h1><p>${head.card}</p></div>
<svg viewBox="-1 -1 ${bed.width + 2} ${bed.depth + 2}"><g transform="translate(0 ${bed.depth}) scale(1 -1)">
<path d="M0 0H${bed.width}V${bed.depth}H0Z" fill="#1f1f1f" stroke="#7a7a7a" /><path d="${lines.join('')}" stroke="#3a3a3a" stroke-width="0.3" />
<g fill="#00ae42">${copies.join('')}</g></g></svg>`;

const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const [locale, name, size] of [['en', 'og', 76], ['uk', 'og-uk', 58]]) {
  await tab.setContent(pageOf(texts[locale], size));
  await tab.evaluate('document.fonts.ready.then(() => undefined)');
  await tab.screenshot({ path: fileURLToPath(new URL(`../public/${name}.png`, import.meta.url)) });
}
await browser.close();
