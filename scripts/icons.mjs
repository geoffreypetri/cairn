// Exporte les icônes SVG en PNG. À lancer une fois après avoir modifié une icône :
//   node scripts/icons.mjs
// Nécessite Playwright avec Chromium (npx playwright install chromium).
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

// require() pour trouver aussi un Playwright installé globalement.
const { chromium } = createRequire(import.meta.url)('playwright');

const exports = [
  ['public/icons/icon.svg', 'public/icons/icon-192.png', 192],
  ['public/icons/icon.svg', 'public/icons/icon-512.png', 512],
  ['public/icons/maskable.svg', 'public/icons/maskable-512.png', 512],
];

const browser = await chromium.launch();
for (const [source, target, size] of exports) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  const svg = await readFile(source, 'utf8');
  await page.setContent(
    `<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`,
  );
  await page.screenshot({ path: target });
  await page.close();
}
await browser.close();
