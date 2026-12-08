import { test, expect } from '@playwright/test';
import { sampleAccount } from './helpers/santa-account.mjs';

test.use({ hasTouch: true, reducedMotion: 'reduce' });
for (const language of ['en', 'fr', 'es']) for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1440, height: 900 }]) {
  test(`${language} ${viewport.width}: secondary Naughty List editor saves privately and preserves Nice List`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await sampleAccount(page, { language });
    await page.goto('/');
    await expect.poll(() => page.evaluate(() => GeoWarsDB.isClaimed())).toBe(true);
    await page.locator('#atlas-utility-menu > summary').click();
    await page.locator('#santa-account > summary').click();
    const editor = page.locator('#santa-naughty-editor');
    await expect(editor).toHaveJSProperty('open', false);
    const niceBefore = await page.locator('#santa-scroll-names .santa-scroll-personal bdi').allTextContents();
    await editor.locator('summary').click();
    const input = page.locator('#santa-naughty-inputs input').first();
    await expect(input).toBeEnabled();
    await input.fill('Aurora');
    await page.evaluate(() => { window.__santaFailNaughtySave = true; });
    await page.locator('#santa-naughty-form button[type="submit"]').click();
    await expect(input).toHaveValue('Aurora');
    await expect(page.locator('#santa-naughty-editor-status')).not.toBeEmpty();
    await page.evaluate(() => { window.__santaFailNaughtySave = false; });
    await page.locator('#santa-naughty-form button[type="submit"]').click();
    await expect(page.locator('#santa-naughty-names bdi')).toHaveText(['Amelia', 'Arjun', 'Chloe', 'Ethan', 'Justin', 'Liam', 'Mark', 'Maya', 'Noah', 'Olivia', 'Sofia', 'Zara', 'Aurora']);
    await expect(page.locator('#santa-scroll-names .santa-scroll-personal bdi')).toHaveText(niceBefore);
    expect(await editor.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.screenshot({ path: `test-results/naughty-editor-${language}-${viewport.width}.png` });
    await page.locator('#btn-close-player-panel').click();
    await page.evaluate(() => GeoWars.activities.explore('globe'));
    await page.locator('.explorer-north-pole-marker').click();
    await page.locator('#santa-naughty-reveal > summary').click();
    const list = page.locator('#santa-naughty-names');
    await list.scrollIntoViewIfNeeded();
    expect(await list.evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length)).toBe(2);
    expect(await list.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    const styles = await page.locator('#santa-naughty-names li').evaluateAll(items => items.map(item => {
      const s = getComputedStyle(item); return [s.color, s.fontSize, s.fontWeight, s.fontStyle];
    }));
    expect(styles.every(s => JSON.stringify(s) === JSON.stringify(styles[0]))).toBe(true);
    await expect(page.locator('#santa-naughty-names span')).toHaveCount(0);
    await page.screenshot({ path: `test-results/naughty-list-${language}-${viewport.width}.png` });
    await page.evaluate(() => GeoWarsDB.ownerSignOut());
    await expect(page.locator('#santa-naughty-names bdi')).toHaveText(['Amelia', 'Arjun', 'Chloe', 'Ethan', 'Justin', 'Liam', 'Mark', 'Maya', 'Noah', 'Olivia', 'Sofia', 'Zara']);
    await expect(editor).toBeHidden();
  });
}
