import { test, expect } from '@playwright/test';
import { expectInViewport, openExplorerSearch, openLauncher, startLauncherGame } from './helpers/navigation.mjs';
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

  for (const viewport of [{ width: 667, height: 375 }, { width: 844, height: 390 }]) {
    test(`${language} ${viewport.width}: Daily country suggestions remain fully visible while choosing with the keyboard`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await sampleAccount(page, { language, signedIn: false });
      await page.goto('/');
      await page.locator('#btn-open-worldle').tap();
      await page.locator('#worldle-guess-input').fill('united');
      const options = page.locator('#worldle-suggestions [role="option"]');
      await expect(options).toHaveCount(3);
      for (const option of await options.all()) {
        await expectInViewport(page, option);
        expect((await option.boundingBox()).height).toBeGreaterThanOrEqual(44);
      }
      await page.locator('#worldle-guess-input').press('ArrowDown');
      await expectInViewport(page, '#worldle-suggestions [aria-selected="true"]');
      await options.first().tap();
      await expect(page.locator('.worldle-guess-row')).toHaveCount(1);
    });
  }

  for (const viewport of [{ width: 320, height: 568 }, { width: 667, height: 375 }]) for (const view of ['hunt', 'shapes']) {
    test(`${language} ${view} ${viewport.width}: a long country name leaves the full details target and globe controls usable`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await sampleAccount(page, { language, signedIn: false });
      await page.goto('/');
      await openLauncher(page);
      await page.locator(`#btn-explore-${view}`).tap();
      const name = 'Saint Vincent and the Grenadines';
      if (view === 'shapes') {
        const id = await page.evaluate(name => countryCards.find(country => country.name === name).id, name);
        await page.locator('#atlas-shape-country').selectOption(String(id));
      } else {
        await (await openExplorerSearch(page)).fill(name);
        await page.locator('#explorer-search-results [role="option"]').tap();
      }
      await page.evaluate(() => document.fonts.ready);
      for (const selector of ['#explorer-country-name', '.country-peek-capital dd', '#country-sheet-toggle']) await expectInViewport(page, selector);
      expect((await page.locator('#country-sheet-toggle').boundingBox()).height).toBeGreaterThanOrEqual(44);
      const panel = page.locator('.explorer-info-panel.is-country-sheet');
      expect(await panel.evaluate(element => element.scrollHeight <= element.clientHeight + 1)).toBe(true);
      if (view === 'hunt') for (const button of await page.locator('.explorer-globe-controls button:not(:disabled), #btn-explorer-rotate-left, #btn-explorer-rotate-right').all()) {
        await expectInViewport(page, button);
        await expect.poll(() => button.evaluate(element => {
          const box = element.getBoundingClientRect();
          const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
          return hit === element || element.contains(hit);
        }), { message: `Hit target for ${await button.getAttribute('id')}` }).toBe(true);
      }
      await page.screenshot({ path: `test-results/mobile-country-${language}-${view}-${viewport.width}.png`, scale: 'css' });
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
