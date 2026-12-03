// Regenerates icons/*.png from tools/make-icons.html using Playwright (run once; not part of the game).
//   python3 -m http.server 8000   (in the repo folder, in another terminal)
//   node tools/make-icons.mjs
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const base = process.env.BASE_URL || 'http://localhost:8000';
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size] of [
  ['icon-512.png', 512],
  ['icon-192.png', 192],
  ['apple-touch-icon.png', 180],
]) {
  await page.setViewportSize({ width: size, height: size });
  await page.goto(`${base}/tools/make-icons.html?size=${size}`);
  await page.locator('#c').screenshot({ path: `icons/${name}` });
  console.log('wrote icons/' + name);
}
await browser.close();
