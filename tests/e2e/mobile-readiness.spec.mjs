import { test, expect } from '@playwright/test';
import { expectInViewport, startLauncherGame } from './helpers/navigation.mjs';
import { sampleAccount } from './helpers/santa-account.mjs';

test.use({ isMobile: true, hasTouch: true, reducedMotion: 'reduce' });

for (const language of ['en', 'fr', 'es']) {
  for (const viewport of [{ width: 390, height: 664 }, { width: 844, height: 390 }]) {
    test(`${language} ${viewport.width}: touch search selects each result once without activating the globe below`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await sampleAccount(page, { language, signedIn: false });
      await page.goto('/');
      await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().geometryReady)).toBe(true);
      await page.evaluate(() => {
        window.__searchSelections = [];
        addEventListener('geowars:explorer-country', event => window.__searchSelections.push({ id: event.detail.countryId, source: event.detail.source }));
      });
      const expected = [];
      for (const name of ['Saint Vincent and the Grenadines', 'Canada', 'Malta']) {
        const id = await page.evaluate(name => countryCards.find(country => country.name === name).id, name);
        await page.locator('.mobile-search-toggle').tap();
        await page.locator('#explorer-country-search').fill(name);
        const option = page.locator('#explorer-search-results [role="option"]');
        await expect(option).toHaveCount(1);
        await option.tap();
        await expect(page.locator('#explorer-country-search')).toBeHidden();
        expect(await page.evaluate(() => GeoWars.explorer.getState().selectedCountryId)).toBe(id);
        expected.push({ id, source: 'search' });
        expect(await page.evaluate(() => window.__searchSelections)).toEqual(expected);
      }
    });
  }

  for (const viewport of [{ width: 320, height: 568 }, { width: 667, height: 375 }, { width: 844, height: 390 }]) {
    test(`${language} ${viewport.width}: six Hard answers, region clue and Skip fit together`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await sampleAccount(page, { language });
      await page.goto('/');
      await expect.poll(() => page.evaluate(() => GeoWarsGameProgression.unlocked('sprint', 'earthling'))).toBe(true);
      await startLauncherGame(page, 'shapes', 'earthling');
      await page.locator('#btn-show-options').click();
      await expect(page.locator('#choices .choice-btn:not(.hidden)')).toHaveCount(6);
      await page.locator('#btn-show-region').click();
      for (const selector of ['#choices', '#region-reveal-card', '#flag-hint', '#btn-show-flag', '#btn-show-region', '#btn-skip']) await expectInViewport(page, selector);
      for (const button of await page.locator('#choices .choice-btn:not(.hidden), #btn-skip').all()) {
        const box = await button.boundingBox();
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.width).toBeGreaterThanOrEqual(44);
      }
      expect(await page.locator('#answer-interaction-panel').evaluate(element => element.scrollHeight <= element.clientHeight + 1)).toBe(true);
      await page.screenshot({ path: `test-results/mobile-hard-${language}-${viewport.width}.png`, scale: 'css' });
    });
  }
}
