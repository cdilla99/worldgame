// Rasterize the existing vector brand mark for Android installs and iOS Home Screen.
import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  const svg = await readFile(new URL('../assets/earthling-icon.svg', import.meta.url), 'utf8');
  for (const size of [180, 192, 512]) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<style>html,body{margin:0;width:100%;height:100%;background:#101a18}svg{display:block;width:100%;height:100%}</style>${svg}`);
    await page.screenshot({ path: new URL(`../assets/earthling-icon-${size}.png`, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1') });
  }
} finally { await browser.close(); }
