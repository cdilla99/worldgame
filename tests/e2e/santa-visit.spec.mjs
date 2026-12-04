import { test, expect } from '@playwright/test';
import { sampleAccount } from './helpers/santa-account.mjs';

test.use({ hasTouch: true, reducedMotion: 'reduce' });
const copies = {
  en: { visit: 'Visit North Pole', place: 'North Pole' },
  fr: { visit: 'Visiter le pôle Nord', place: 'Pôle Nord' },
  es: { visit: 'Visitar el Polo Norte', place: 'Polo Norte' }
};
for (const [language, copy] of Object.entries(copies)) for (const viewport of [
  { width: 320, height: 568 }, { width: 844, height: 390 }, { width: 1440, height: 900 }
]) {
  test(`${language} ${viewport.width}: saved Santa names lead directly to the North Pole`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await sampleAccount(page, { language });
    await page.goto('/#daily');
    await page.locator('#atlas-utility-menu > summary').click();
    await page.locator('#santa-account > summary').click();
    const visit = page.locator('#santa-visit-north-pole');
    const input = page.locator('#santa-name-inputs input').first();
    await expect(page.locator('#santa-names-purpose')).toBeVisible();
    await input.fill('Aurora');
    await expect(visit).toBeHidden();
    await page.locator('#santa-save-names').click();
    await expect(visit).toBeVisible();
    await expect(visit).toHaveText(copy.visit);
    await visit.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `test-results/santa-visit-action-${language}-${viewport.width}.png` });
    await visit.click();
    await expect(page.locator('#atlas-utility-menu')).toHaveJSProperty('open', false);
    await expect(page.locator('#explorer-country-name')).toHaveText(copy.place);
    await expect(page.locator('#santa-scroll-reveal')).toHaveJSProperty('open', true);
    await expect(page.locator('#santa-scroll-reveal > summary')).toBeFocused();
    await expect(page.locator('#santa-scroll-names .santa-scroll-personal bdi')).toHaveText(['Aurora', 'Oliver']);
    await expect(page.locator('#santa-scroll-names .santa-scroll-personal').first()).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `test-results/santa-visit-${language}-${viewport.width}.png` });
  });
}
