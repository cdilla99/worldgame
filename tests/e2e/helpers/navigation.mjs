import { expect } from '@playwright/test';

// Phones enter Explore directly. The Play tab opens the shared game launcher.
export async function openLauncher(page) {
  if (await page.locator('body').getAttribute('data-activity') !== 'home') {
    await page.locator('#btn-mode-challenge').click();
  }
  await expect(page.locator('body')).toHaveAttribute('data-activity', 'home');
}

export async function startLauncherGame(page, game = 'shapes') {
  await openLauncher(page);
  await page.locator('#btn-challenge-' + game).click();
  const phone = await page.evaluate(() => matchMedia('(max-width: 767px), (max-width: 960px) and (max-height: 500px) and (pointer: coarse)').matches);
  if (!phone) {
    await expect(page.locator('#activity-settings-dialog')).toBeVisible();
    await page.locator('#btn-activity-start').click();
  }
  if (game === 'hunt') {
    await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().huntActive)).toBe(true);
  } else {
    await expect(page.locator('#game')).toBeVisible();
  }
}
