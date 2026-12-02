import { test, expect } from '@playwright/test';
import { sampleAccount } from './helpers/santa-account.mjs';

for (const viewport of [{ width: 320, height: 568 }, { width: 844, height: 390 }, { width: 1440, height: 900 }]) {
  test(`${viewport.width}: account shows only the chosen avatar and keeps the menu accessible`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await sampleAccount(page);
    await page.goto('/');
    const trigger = page.locator('#atlas-utility-menu > summary');
    await expect(trigger.locator('.player-chosen-icon')).toBeVisible();
    await expect(trigger.locator('.player-avatar')).toBeHidden();
    await expect(trigger).toHaveAccessibleName('Player menu for parent');
    await trigger.click();
    await expect(page.locator('#atlas-utility-panel')).toBeVisible();
    await page.locator('#player-icon-picker > summary').click();
    const choice = page.locator('#player-icon-options button').last();
    const icon = await choice.textContent();
    await choice.click();
    await expect(trigger.locator('.player-chosen-icon')).toHaveText(icon);
    await page.locator('#btn-close-player-panel').click();
    await expect(trigger.locator('.player-chosen-icon')).toBeVisible();
    await expect(trigger.locator('.player-avatar')).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
