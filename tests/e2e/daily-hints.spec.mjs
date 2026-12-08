import { test, expect } from '@playwright/test';
import { sampleAccount } from './helpers/santa-account.mjs';
import { startLauncherGame } from './helpers/navigation.mjs';

test.use({ hasTouch: true, reducedMotion: 'reduce' });
const viewports = [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1440, height: 900 }];
const copy = {
  en: { continent: 'Show continent', region: 'Show region', used: 'Hints used' },
  fr: { continent: 'Afficher le continent', region: 'Afficher la région', used: 'Indices utilisés' },
  es: { continent: 'Mostrar continente', region: 'Mostrar región', used: 'Pistas usadas' }
};
for (const [language, labels] of Object.entries(copy)) for (const viewport of viewports) {
  test(`${language} ${viewport.width}: optional Daily hints persist and Medium answers stay grouped`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setViewportSize(viewport);
    await sampleAccount(page, { language });
    await page.goto('/');
    await page.locator('#btn-open-worldle').click();
    await expect(page.locator('#worldle-shape-art svg')).toBeVisible();
    if (viewport.width === 844) {
      const puzzle = await page.locator('.worldle-puzzle').boundingBox();
      const controls = await page.locator('.worldle-play-panel').boundingBox();
      expect(controls.x).toBeGreaterThanOrEqual(puzzle.x + puzzle.width);
    }
    await expect(page.locator('#btn-daily-hint-continent')).toHaveText(labels.continent);
    await expect(page.locator('#btn-daily-hint-region')).toBeDisabled();
    const before = await page.evaluate(() => ({ game: GeoWarsDailyWorldle.getDailyGame(countryCards), stats: GeoWarsDailyWorldle.getStats() }));
    await page.locator('#btn-daily-hint-continent').click();
    await expect(page.locator('#daily-hint-continent')).toHaveText(await page.evaluate(value => EarthlingI18n.text(value), before.game.target.continent));
    await page.locator('#btn-daily-hint-region').click();
    await expect(page.locator('#daily-hint-region')).toHaveText(await page.evaluate(value => EarthlingI18n.text(value), before.game.target.subregion));
    await expect(page.locator('#daily-hints-used')).toContainText(labels.used);
    expect(await page.evaluate(() => GeoWarsDailyWorldle.getDailyGame(countryCards).guesses.length)).toBe(before.game.guesses.length);
    expect(await page.evaluate(() => GeoWarsDailyWorldle.getStats())).toEqual(before.stats);
    await page.screenshot({ path: `test-results/daily-hints-${language}-${viewport.width}.png` });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.reload();
    await page.locator('#btn-open-worldle').click();
    await expect(page.locator('#daily-hints-count')).toHaveText('2');
    expect(await page.evaluate(() => GeoWarsDailyWorldle.getDailyGame(countryCards).target.id)).toBe(before.game.target.id);
    await page.locator('#worldle-guess-input').fill(before.game.target.name);
    await page.locator('#worldle-guess-input').press('Enter');
    await expect(page.locator('#worldle-modal')).toBeVisible();
    const shared = await page.evaluate(() => GeoWarsDailyWorldle.generateShareData(GeoWarsDailyWorldle.getDailyGame(countryCards)).text);
    expect(shared).toContain(labels.used + ': 2');
    expect(await page.evaluate(() => GeoWarsDailyWorldle.getStats().currentStreak)).toBe(1);
    await page.locator('#btn-worldle-modal-close').click();
    await page.evaluate(() => document.querySelector('[data-level="explorer"]').click());
    await startLauncherGame(page, 'shapes');
    await expect(page.locator('.choice-btn:visible')).toHaveCount(4);
    await expect(page.locator('#answer-section')).toBeHidden();
    const choices = await page.locator('#choices').boundingBox();
    const hints = await page.locator('.hint-tools').boundingBox();
    expect(hints.y - (choices.y + choices.height)).toBeLessThan(60);
    await page.screenshot({ path: `test-results/quiz-grouped-${language}-${viewport.width}.png` });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(errors).toEqual([]);
  });
}
