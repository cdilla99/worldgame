import { test, expect } from '@playwright/test';
import { sampleAccount } from './helpers/santa-account.mjs';
import { startLauncherGame } from './helpers/navigation.mjs';

test.use({ reducedMotion: 'reduce' });
async function contained(page, selector, parent) {
  const art = await page.locator(selector).boundingBox();
  const box = await page.locator(parent).boundingBox();
  expect(art).not.toBeNull();
  expect(art.x).toBeGreaterThanOrEqual(box.x - 1);
  expect(art.y).toBeGreaterThanOrEqual(box.y - 1);
  expect(art.x + art.width).toBeLessThanOrEqual(box.x + box.width + 1);
  expect(art.y + art.height).toBeLessThanOrEqual(box.y + box.height + 1);
}
for (const viewport of [
  { width: 1024, height: 600 }, { width: 1366, height: 768 },
  { width: 1440, height: 900 }, { width: 1920, height: 1080 }, { width: 2560, height: 1440 }
]) test(`${viewport.width}x${viewport.height}: artwork fills desktop space without clipping countries or hiding controls`, async ({ page }) => {
  await page.setViewportSize(viewport);
  await sampleAccount(page);
  await page.goto('/');
  await page.evaluate(() => GeoWars.explorer.selectCountry(countryCards.find(c => c.name === 'Canada').id));
  const globe = page.locator('.explorer-globe-frame');
  await expect(globe).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#explorer-country-name')).toBeInViewport();
  const diameter = (await globe.boundingBox()).width;
  if (viewport.height >= 900) expect(diameter).toBeGreaterThan(540);
  await page.evaluate(() => GeoWars.atlas.showShapes({ focus: false }));
  for (const name of ['Chile', 'Canada', 'Japan', 'Indonesia']) {
    const id = await page.evaluate(name => String(countryCards.find(c => c.name === name).id), name);
    await page.locator('#atlas-shape-country').selectOption(id);
    await expect(page.locator('#atlas-shape-art')).not.toHaveAttribute('aria-busy', 'true');
    await expect(page.locator('#atlas-shape-art svg')).toBeVisible();
    await contained(page, '#atlas-shape-art svg path', '.atlas-shape-plate');
    await expect(page.locator('#atlas-shape-country')).toBeInViewport();
  }
  if (viewport.height >= 900) {
    const shape = await page.locator('#atlas-shape-art svg').boundingBox();
    expect(Math.max(shape.width, shape.height)).toBeGreaterThan(380);
  }
  if (viewport.width === 1920) await page.screenshot({ path: 'test-results/desktop-explore-shapes.png' });
  await startLauncherGame(page, 'shapes');
  await expect(page.locator('#silhouette-img')).toBeVisible();
  await contained(page, '#silhouette-img', '#silhouette-box');
  await expect(page.locator('#silhouette-box')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#answer-interaction-panel')).toBeInViewport({ ratio: 1 });
  if (viewport.height >= 900) expect((await page.locator('#silhouette-img').boundingBox()).height).toBeGreaterThan(430);
  if (viewport.width === 1920) await page.screenshot({ path: 'test-results/desktop-quiz-shape.png' });
  await page.evaluate(() => { state.gameOver = true; clearInterval(state.timer); });
  await page.locator('#btn-game-home').click();
  await page.locator('#btn-open-worldle').click();
  await expect(page.locator('#worldle-shape-art svg')).toBeVisible();
  await contained(page, '#worldle-shape-art svg path', '.worldle-silhouette-card');
  await expect(page.locator('.worldle-silhouette-card')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#worldle-guess-input')).toBeInViewport({ ratio: 1 });
  if (viewport.width === 1920) await page.screenshot({ path: 'test-results/desktop-daily-shape.png' });
  await startLauncherGame(page, 'hunt');
  await expect(page.locator('#explorer-globe-canvas')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#explorer-hunt-feedback')).toBeInViewport({ ratio: 1 });
  for (const control of await page.locator('.explorer-globe-controls button').all()) await expect(control).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
