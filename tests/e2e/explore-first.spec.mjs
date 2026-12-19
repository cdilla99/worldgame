import { openLauncher } from './helpers/navigation.mjs';
import { test, expect } from '@playwright/test';
import { sampleAccount } from './helpers/santa-account.mjs';

test.use({ hasTouch: true, reducedMotion: 'reduce' });
const locales = {
  en: { nav: ['Explore', 'Quiz', 'Daily Quiz'], globe: 'Explore the globe', shapes: 'Learn country shapes' },
  fr: { nav: ['Explorer', 'Questionnaire', 'Quiz du jour'], globe: 'Explorer le globe', shapes: 'Apprendre les silhouettes des pays' },
  es: { nav: ['Explorar', 'Cuestionario', 'Quiz diario'], globe: 'Explorar el globo', shapes: 'Aprender las siluetas de los países' }
};
for (const [language, copy] of Object.entries(locales)) {
  for (const viewport of [{ width: 320, height: 568 }, { width: 844, height: 390 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    test(`${language} ${viewport.width}: Explore starts untimed and discovery actions stay prominent`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await sampleAccount(page, { language, signedIn: false });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto('/');
      await expect(page.locator('body')).toHaveAttribute('data-activity', 'hunt-explore');
      await expect(page.locator('#btn-mode-explore')).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('#game')).toBeHidden();
      expect(await page.evaluate(() => GeoWars.explorer.getState().huntActive)).toBe(false);
      const nav = page.locator('.atlas-primary-nav .atlas-nav-copy');
      expect((await nav.allInnerTexts()).map(value => value.trim())).toEqual(copy.nav);
      const positions = await page.locator('.atlas-primary-nav > button').evaluateAll(buttons => buttons.map(button => button.getBoundingClientRect().x));
      expect(positions[0]).toBeLessThan(positions[1]);
      expect(positions[1]).toBeLessThan(positions[2]);
      if (viewport.width === 768) {
        const separation = await page.evaluate(() => {
          const nav = document.querySelector('.atlas-primary-nav').getBoundingClientRect();
          const brand = document.querySelector('.explorer-brand').getBoundingClientRect();
          return nav.top - brand.bottom;
        });
        expect(separation).toBeGreaterThanOrEqual(0);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: `test-results/explore-entry-${language}-${viewport.width}.png` });

      await page.evaluate(() => GeoWars.explorer.selectCountry(countryCards.find(card => card.name === 'Canada').id));
      await expect(page.locator('#explorer-country-name')).toHaveText(language === 'es' ? 'Canadá' : 'Canada');
      await page.locator('#btn-mode-challenge').click();
      await expect(page.locator('body')).toHaveAttribute('data-activity', 'home');
      await expect(page.locator('#btn-explore-hunt')).toHaveAccessibleName(copy.globe);
      await expect(page.locator('#btn-explore-shapes')).toHaveAccessibleName(copy.shapes);
      for (const id of ['btn-explore-hunt', 'btn-explore-shapes', 'btn-challenge-hunt', 'btn-challenge-shapes']) {
        const button = page.locator('#' + id);
        await button.scrollIntoViewIfNeeded();
        const box = await button.boundingBox();
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(await button.evaluate(el => el.scrollWidth <= el.clientWidth + 2)).toBe(true);
      }
      const colors = await page.locator('#btn-explore-hunt, #btn-challenge-hunt').evaluateAll(buttons => buttons.map(button => getComputedStyle(button).backgroundColor));
      expect(colors[0]).not.toBe('rgba(0, 0, 0, 0)');
      expect(colors[1]).toBe('rgba(0, 0, 0, 0)');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({ path: `test-results/discovery-actions-${language}-${viewport.width}.png`, fullPage: true });
      await openLauncher(page);
      await page.locator('#btn-explore-hunt').click();
      await expect(page.locator('body')).toHaveAttribute('data-activity', 'hunt-explore');
      await page.locator('#btn-mode-challenge').click();
      await openLauncher(page);
      await page.locator('#btn-explore-shapes').click();
      await expect(page.locator('body')).toHaveAttribute('data-activity', 'shapes-explore');
      await expect(page.locator('#btn-mode-explore')).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('#game')).toBeHidden();
      expect(errors).toEqual([]);
    });
  }
}

test('Daily deep links and saved quiz preferences survive the new entry screen', async ({ page }) => {
  await sampleAccount(page);
  const preferences = { mode: 'sprint', level: 'expert', continent: 'Europe' };
  await page.addInitScript(preferences => localStorage.setItem('earthling-quiz-preferences', JSON.stringify(preferences)), preferences);
  await page.goto('/#daily');
  await expect(page.locator('#worldle-screen')).toBeVisible();
  await expect(page.locator('#btn-open-worldle')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#btn-mode-explore').click();
  await expect(page.locator('body')).toHaveAttribute('data-activity', 'hunt-explore');
  const wrong = await page.evaluate(() => {
    const target = GeoWarsDailyWorldle.getDailyGame(countryCards).target;
    return countryCards.find(card => card.id !== target.id).name;
  });
  await page.locator('#btn-open-worldle').click();
  await page.locator('#worldle-guess-input').fill(wrong);
  await page.locator('#worldle-guess-submit').click();
  await expect(page.locator('.worldle-guess-row')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('.worldle-guess-row')).toHaveCount(1);
  await page.locator('#btn-mode-explore').click();
  await expect(page.locator('.player-chosen-icon')).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('earthling-quiz-preferences')))).toEqual(preferences);
});
