import { openLauncher, startLauncherGame } from './helpers/navigation.mjs';
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route(/^https:\/\//, route => route.abort());
});

test('activity navigation fits narrow through wide screens with reachable controls', async ({ page }) => {
  test.setTimeout(60000);
  for (const width of [320, 390, 600, 768, 900, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await openLauncher(page);
    for (const selector of ['#btn-challenge-hunt', '#btn-challenge-shapes', '#atlas-utility-menu > summary']) {
      const button = page.locator(selector);
      await expect(button).toBeVisible();
      const box = await button.boundingBox();
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
    await expect(page.locator('.atlas-primary-nav')).toBeVisible();
    await expect(page.locator('#btn-header-google')).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test('Settings contains preferences while challenge controls live in the difficulty dialog', async ({ page }) => {
  await page.goto('/');
  await page.locator('#app-settings > summary').click();
  await expect(page.locator('#btn-choose-player')).toBeHidden();
  await expect(page.getByRole('switch', { name: 'Sound effects', exact: true })).toBeVisible();
  await expect(page.locator('#btn-explorer-music')).toBeVisible();
  await expect(page.locator('#atlas-utility-panel [data-level]')).toHaveCount(0);
  await page.locator('#settings-close').click();
  await startLauncherGame(page, 'shapes');
  await page.locator('#btn-game-difficulty').click();
  await expect(page.locator('#activity-settings-dialog [data-level]')).toHaveCount(5);
  await expect(page.locator('#activity-settings-dialog [data-continent]:visible')).toHaveCount(0);
  await expect(page.locator('#btn-sprint')).toBeHidden();
  await expect(page.locator('#btn-showoff')).toBeHidden();
});

test('section navigation focuses its heading and keeps the active tab accessible', async ({ page }) => {
  await page.goto('/');
  await openLauncher(page);
  await page.locator('#btn-mode-explore').click();
  await expect(page.locator('#atlas-globe-title')).toBeFocused();
  await expect(page.locator('#explorer-live')).toContainText('Explore mode');
  await page.locator('#btn-mode-challenge').click();
  await expect(page.locator('#atlas-challenge-title')).toBeFocused();
  await expect(page.locator('#btn-mode-challenge')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#btn-mode-explore').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#atlas-globe-title')).toBeFocused();
});

test('bundled Sora and Inter fonts load locally', async ({ page }) => {
  await page.goto('/');
  const loaded = await page.evaluate(async () => {
    await Promise.all([document.fonts.load('700 20px Sora'), document.fonts.load('400 16px Inter')]);
    return { sora: document.fonts.check('700 20px Sora'), inter: document.fonts.check('400 16px Inter') };
  });
  expect(loaded).toEqual({ sora: true, inter: true });
});

test('quiz outlines fit their frame and the flag hint stays in its corner', async ({ page }) => {
  for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(size);
    await page.goto('/');
    await startLauncherGame(page, 'shapes');
    for (let round = 0; round < 8; round++) {
      await expect(page.locator('#silhouette-img')).toBeVisible();
      const fit = await page.evaluate(() => {
        const box = document.getElementById('silhouette-box').getBoundingClientRect();
        const path = document.querySelector('#silhouette-img path').getBoundingClientRect();
        const flag = document.getElementById('flag-hint').getBoundingClientRect();
        return { inside: path.left >= box.left - 1 && path.right <= box.right + 1 && path.top >= box.top - 1 && path.bottom <= box.bottom + 1,
          flagInCorner: flag.right <= box.right && flag.bottom <= box.bottom && flag.left > box.left + box.width / 2 };
      });
      expect(fit).toEqual({ inside: true, flagInCorner: true });
      await page.locator('#btn-skip').click();
    }
  }
});

test('Country Hunt globe turns and the quiz preview changes its outline', async ({ page }) => {
  await page.goto('/');
  await openLauncher(page);
  const globe = page.locator('canvas.atlas-hunt-preview');
  await expect(globe).toBeVisible();
  const first = await globe.evaluate(canvas => canvas.toDataURL());
  await expect.poll(() => globe.evaluate(canvas => canvas.toDataURL()), { timeout: 4000 }).not.toBe(first);
  const outline = page.locator('#quiz-preview-art .atlas-quiz-shape.is-visible path');
  await expect(outline).toHaveCount(1);
  const initial = await outline.getAttribute('d');
  await expect.poll(() => outline.getAttribute('d'), { timeout: 8000 }).not.toBe(initial);
});

test('previews remain still when reduced motion is preferred', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.route(/^https:\/\//, route => route.abort());
  await page.goto('/');
  await openLauncher(page);
  const globe = page.locator('canvas.atlas-hunt-preview');
  const outline = page.locator('#quiz-preview-art .atlas-quiz-shape.is-visible path');
  await expect(outline).toHaveCount(1);
  const image = await globe.evaluate(canvas => canvas.toDataURL());
  const shape = await outline.getAttribute('d');
  await page.waitForTimeout(4000);
  expect(await globe.evaluate(canvas => canvas.toDataURL())).toBe(image);
  expect(await outline.getAttribute('d')).toBe(shape);
  await context.close();
});

test('Explore and Quiz action labels have readable text contrast', async ({ page }) => {
  await page.goto('/');
  await openLauncher(page);
  const measure = () => page.locator('.activity-paths .activity-action-label').evaluateAll(labels => {
    const rgba = color => {
      const values = color.match(/[\d.]+/g).map(Number);
      return [values[0], values[1], values[2], values[3] ?? 1];
    };
    function over(front, back) {
      const alpha = front[3] + back[3] * (1 - front[3]);
      return [...front.slice(0, 3).map((value, index) => alpha ? (value * front[3] + back[index] * back[3] * (1 - front[3])) / alpha : 0), alpha];
    }
    function luminance(rgb) {
      const channels = rgb.slice(0, 3).map(value => {
        const channel = value / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      });
      return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
    }
    return labels.filter(label => label.checkVisibility()).map(label => {
      let background = [0, 0, 0, 0];
      for (let element = label; element && background[3] < 1; element = element.parentElement) background = over(background, rgba(getComputedStyle(element).backgroundColor));
      background = over(background, [255, 255, 255, 1]);
      const a = luminance(over(rgba(getComputedStyle(label).color), background));
      const b = luminance(background);
      return { text: label.textContent.trim(), foreground: getComputedStyle(label).color, background, ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) };
    });
  });
  await expect.poll(async () => {
    const ratios = await measure();
    return ratios.length ? Math.min(...ratios.map(result => result.ratio)) : 0;
  }, { message: 'Visible action labels must reach readable contrast after the navigation transition' }).toBeGreaterThanOrEqual(4.5);
  const ratios = await measure();
  ratios.forEach(result => expect(result.ratio, JSON.stringify(result)).toBeGreaterThanOrEqual(4.5));
});

test('existing Atlas APIs remain available alongside activity navigation', async ({ page }) => {
  await page.goto('/');
  const apis = await page.evaluate(() => ['showGlobe', 'showShapes', 'showExplore', 'showChallenge', 'openDailyPuzzle'].every(name => typeof GeoWars.atlas[name] === 'function'));
  expect(apis).toBe(true);
  await page.evaluate(() => GeoWars.atlas.showShapes());
  await expect(page.locator('#atlas-shapes-workspace')).toBeVisible();
  await page.evaluate(() => GeoWars.activities.home());
  await expect(page.locator('body')).toHaveAttribute('data-activity', 'home');
});
