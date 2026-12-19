import { expect } from '@playwright/test';

export async function expectInViewport(page, target) {
  const locator = typeof target === 'string' ? page.locator(target) : target;
  // WebKit can round a boundary by a fraction of a CSS pixel. The explicit
  // rectangle check below still rejects clipping beyond one pixel at any edge.
  await expect(locator).toBeInViewport({ ratio: 0.95 });
  await expect.poll(() => locator.evaluate(element => {
    const box = element.getBoundingClientRect();
    return box.left >= -1 && box.top >= -1 && box.right <= innerWidth + 1 && box.bottom <= innerHeight + 1;
  })).toBe(true);
}

export async function openExplorerSearch(page) {
  const search = page.locator('#explorer-country-search');
  if (!await search.isVisible()) await page.locator('.mobile-search-toggle').click();
  await expect(search).toBeVisible();
  return search;
}

// Every screen size enters Explore. The Quiz tab opens the shared launcher.
export async function openLauncher(page) {
  if (await page.locator('body').getAttribute('data-activity') !== 'home') {
    await page.locator('#btn-mode-challenge').click();
  }
  await expect(page.locator('body')).toHaveAttribute('data-activity', 'home');
}

export async function startLauncherGame(page, game = 'shapes', level) {
  await openLauncher(page);
  const phone = await page.evaluate(() => matchMedia('(max-width: 767px), (max-width: 960px) and (max-height: 500px) and (pointer: coarse)').matches);
  if (level && phone) {
    await page.locator('#btn-home-difficulty').click();
    await page.locator('#progression-game').selectOption(game === 'hunt' ? 'hunt' : 'sprint');
    await page.locator('#activity-settings-dialog [data-level="' + level + '"]').click();
  }
  await page.locator('#btn-challenge-' + game).click();
  if (!phone) {
    await expect(page.locator('#activity-settings-dialog')).toBeVisible();
    if (level) await page.locator('#play-difficulty').selectOption(level);
    await page.locator('#btn-activity-start').click();
  }
  if (game === 'hunt') {
    await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().huntActive)).toBe(true);
  } else {
    await expect(page.locator('#game')).toBeVisible();
  }
}
