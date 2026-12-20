import { test, expect } from '@playwright/test';
import { sampleAccount } from './helpers/santa-account.mjs';

test.use({ hasTouch: true });

for (const viewport of [{ width: 320, height: 568 }, { width: 844, height: 390 }, { width: 1440, height: 900 }]) {
  test(`${viewport.width}: guests cannot see the Santa account card but can visit the public workshop`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await sampleAccount(page, { signedIn: false });
    await page.goto('/');
    await page.locator('#atlas-utility-menu > summary').click();
    await expect(page.locator('#santa-account')).toBeHidden();
    await page.evaluate(() => {
      window.GeoWarsProfiles.create('Guest child', '🌍', false);
      window.dispatchEvent(new Event('geowars:auth-changed'));
    });
    await expect(page.locator('#santa-account')).toBeHidden();
    await page.locator('#btn-close-player-panel').click();
    await page.evaluate(() => window.GeoWars.activities.explore('globe'));
    await page.locator('.explorer-north-pole-marker').click();
    await expect(page.locator('#explorer-santa-visit')).toBeVisible();
    await expect(page.locator('.explorer-santa-photo')).toBeVisible();
    await page.locator('#santa-scroll-reveal > summary').click();
    await expect(page.locator('.santa-scroll')).toBeVisible();
    await expect(page.locator('#santa-scroll-names .santa-scroll-personal')).toHaveCount(0);
    expect(await page.locator('#santa-scroll-names li').count()).toBeGreaterThan(0);
    await page.screenshot({ path: `test-results/santa-guest-${viewport.width}.png` });
  });
}

for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1440, height: 900 }]) {
  test(`${viewport.width}x${viewport.height}: Santa names can be edited only in the account menu and discovered on the scroll`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await sampleAccount(page);
    await page.goto('/');
    await expect(page.locator('#santa-scroll-names .santa-scroll-personal')).toHaveCount(2);
    await page.locator('#atlas-utility-menu > summary').click();
    await page.locator('#santa-account > summary').click();
    const editor = page.locator('#santa-name-inputs input');
    await expect(editor).toHaveCount(2);
    await expect(editor.first()).toHaveValue('Zoë');
    await editor.first().fill('Aurora');
    await page.locator('#santa-add-name').click();
    await editor.nth(2).fill('明');
    await page.locator('#santa-save-names').click();
    await expect(page.locator('#santa-account-status')).toHaveText('Names saved. Find them at the North Pole.');
    expect(await page.locator('#santa-account').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.screenshot({ path: `test-results/santa-account-${viewport.width}.png` });
    await page.locator('#btn-close-player-panel').click();
    await page.evaluate(() => GeoWars.activities.explore('globe'));
    await page.getByRole('button', { name: "North Pole, 90 degrees north. Open Santa's workshop", exact: true }).click();
    await expect(page.locator('#explorer-santa-visit')).toBeVisible();
    await expect(page.locator('#santa-scroll-names .santa-scroll-personal bdi')).toHaveText(['Aurora', 'Oliver', '明']);
    await expect(page.locator('#explorer-santa-visit input')).toHaveCount(0);
    await expect(page.locator('#explorer-santa-visit button')).toHaveCount(1);
    await expect(page.locator('#santa-more-names')).toHaveText('Show more names');
    const scroll = page.locator('.santa-scroll');
    await expect(scroll).toBeHidden();
    const reveal = page.locator('#santa-scroll-reveal');
    expect(await reveal.evaluate(el => el.nextElementSibling?.id)).toBe('santa-naughty-reveal');
    await expect(page.getByRole('heading', { name: 'Workshop facts', exact: true })).toBeVisible();
    await expect(page.locator('#explorer-country-status')).not.toContainText('not a country');
    await expect(page.locator('#explorer-santa-visit')).not.toContainText('Christmas-story estimates');
    await expect(page.locator('#explorer-santa-visit')).not.toContainText('Jon Sullivan');
    await expect(page.locator('#explorer-workshop-facts')).toContainText('St. Nicholas was a bishop in Myra');
    await expect(page.locator('#explorer-country-landmark').locator('..')).toHaveJSProperty('hidden', true);
    await expect(page.locator('.explorer-santa-photo')).toBeVisible();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    expect(await reveal.locator('summary').evaluate(el => getComputedStyle(el, '::after').animationName)).toBe('santa-reveal-shimmer');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await reveal.locator('summary').evaluate(el => getComputedStyle(el, '::after').animationName)).toBe('none');
    await page.locator('.explorer-santa-photo').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `test-results/santa-workshop-${viewport.width}.png` });
    await reveal.locator('summary').click();
    await expect(scroll).toBeVisible();
    await scroll.scrollIntoViewIfNeeded();
    expect(await scroll.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const styles = await page.locator('.santa-scroll-personal').first().evaluate(el => {
      const own = getComputedStyle(el), background = getComputedStyle(el.parentElement.querySelector('li:not(.santa-scroll-personal)'));
      return { own: parseFloat(own.fontSize), background: parseFloat(background.fontSize), gold: own.color, fill: own.backgroundImage, column: own.gridColumn, weight: own.fontWeight };
    });
    expect(styles.own).toBeGreaterThan(styles.background);
    expect(styles.own / styles.background).toBeLessThan(1.15);
    expect(styles.gold).toBe('rgb(128, 85, 20)');
    expect(styles.fill).toBe('none');
    expect(styles.column).toBe('auto');
    expect(styles.weight).toBe('700');
    await page.screenshot({ path: `test-results/santa-scroll-${viewport.width}.png` });
    await page.evaluate(() => {
      const canada = window.countryCards.find(card => card.name === 'Canada');
      window.GeoWars.explorer.selectCountry(canada.id);
    });
    await expect(page.locator('#explorer-country-landmark').locator('..')).toHaveJSProperty('hidden', false);
    await expect(page.locator('#explorer-country-landmark')).not.toHaveText('—');
  });
}
