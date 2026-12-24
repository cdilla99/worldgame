import { expect, test } from '@playwright/test';
import { startLauncherGame, expectInViewport } from './helpers/navigation.mjs';
import { sampleAccount } from './helpers/santa-account.mjs';

test.use({ hasTouch: true, reducedMotion: 'reduce' });

async function openQuiz(page, language, level = 'explorer', continent = 'all') {
  await sampleAccount(page, { language });
  await page.addInitScript(({ level, continent }) => {
    localStorage.setItem('earthling-quiz-preferences', JSON.stringify({ mode: 'sprint', level, continent }));
  }, { level, continent });
  await page.clock.install();
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => GeoWarsDB.isClaimed())).toBe(true);
  await page.evaluate(() => AudioEngine.setEnabled(false));
  await startLauncherGame(page, 'shapes');
  await expect(page.locator('#silhouette-img')).toBeVisible();
  await expectInViewport(page, '#timer-container');
  for (const choice of await page.locator('.choice-btn:visible').all()) {
    await expectInViewport(page, choice);
  }
  // Let the launcher and shape-rendering animation frames complete before
  // freezing time; the test then controls elapsed gameplay time precisely.
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 250)));
}

async function answerCorrectly(page) {
  const index = await page.evaluate(() => state.choices.findIndex(card => card.id === state.currentCard.id));
  await page.locator(`.choice-btn[data-idx="${index}"]`).tap();
}

for (const viewport of [{ width: 375, height: 548 }, { width: 844, height: 390 }]) {
  test.describe(`${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport, isMobile: true });

    for (const language of ['en', 'fr', 'es']) {
      test(`${language}: feedback stays inside a 60-second game and targets do not repeat`, async ({ page }) => {
        await openQuiz(page, language);
        const expectedTimerName = await page.evaluate(() => EarthlingI18n.text('Sprint timer'));
        await expect(page.locator('#timer-container')).toHaveAccessibleName(expectedTimerName);
        const picks = [];
        for (let index = 0; index < 6; index++) {
          picks.push(await page.evaluate(() => state.currentCard.id));
          await answerCorrectly(page);
          await expect(page.locator('#feedback')).toBeVisible();
          await page.clock.fastForward(1500);
        }
        expect(new Set(picks).size).toBe(picks.length);
        expect(await page.evaluate(() => state.timeLeft)).toBeLessThanOrEqual(51);
        const remaining = await page.evaluate(() => state.timerDeadline - Date.now());
        await page.clock.fastForward(remaining);
        await expect.poll(() => page.evaluate(() => state.gameOver)).toBe(true);
        expect(await page.evaluate(() => state.timeLeft)).toBe(0);
        await page.clock.runFor(850);
        await expect(page.locator('#results')).toBeVisible();
        await expect(page.locator('.review-row')).toHaveCount(6);
        const title = await page.evaluate(() => EarthlingI18n.text('Shape Quiz'));
        await expect(page.locator('#results-title')).toHaveText(title);
        await expectInViewport(page, '#btn-again');
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await page.screenshot({ path: `test-results/shape-session-${language}-${viewport.width}.png` });
      });

      test(`${language}: a small country pool finishes once and replay starts fresh`, async ({ page }) => {
        await openQuiz(page, language, 'cadet', 'Oceania');
        const count = await page.evaluate(() => GeoWarsDifficulty.buildLevelDeck(state.level, countryCards, state.continent).length);
        expect(count).toBeGreaterThan(0);
        expect(count).toBeLessThan(10);
        const picks = [];
        for (let index = 0; index < count; index++) {
          picks.push(await page.evaluate(() => state.currentCard.id));
          await answerCorrectly(page);
          await page.clock.fastForward(1500);
        }
        expect(new Set(picks).size).toBe(count);
        expect(await page.evaluate(() => state.gameOver)).toBe(true);
        expect(await page.evaluate(() => state.timeLeft)).toBeGreaterThan(0);
        await page.clock.runFor(850);
        await expect(page.locator('.review-row')).toHaveCount(count);
        await page.locator('#btn-again').tap();
        await expect(page.locator('#game')).toBeVisible();
        expect(await page.evaluate(() => ({ time: state.timeLeft, answers: state.roundHistory.length, over: state.gameOver })))
          .toEqual({ time: 60, answers: 0, over: false });
      });
    }

    test('quit confirmation preserves the remaining time', async ({ page }) => {
      await openQuiz(page, 'en');
      await page.clock.runFor(475);
      await page.locator('#btn-quit').tap();
      await expect(page.locator('#quit-confirm')).toBeVisible();
      const paused = await page.evaluate(() => ({ time: state.timeLeft, remaining: state.timerRemainingMs, card: state.currentCard.id }));
      await page.clock.runFor(10000);
      expect(await page.evaluate(() => ({ time: state.timeLeft, remaining: state.timerRemainingMs, card: state.currentCard.id }))).toEqual(paused);
      await page.locator('#btn-quit-no').tap();
      await page.clock.runFor(1500);
      expect(await page.evaluate(() => state.currentCard.id)).toBe(paused.card);
      await page.clock.fastForward(await page.evaluate(() => state.timerDeadline - Date.now()));
      await page.clock.runFor(250);
      expect(await page.evaluate(() => state.gameOver)).toBe(true);
    });
  });
}

test.describe('desktop settings', () => {
  test.use({ viewport: { width: 1440, height: 900 }, isMobile: false });
  test('difficulty settings pause the clock and resume without resetting it', async ({ page }) => {
    await openQuiz(page, 'en');
    await page.clock.runFor(475);
    await page.locator('#btn-game-difficulty').click();
    await expect(page.locator('#activity-settings-dialog')).toBeVisible();
    const paused = await page.evaluate(() => state.timerRemainingMs);
    await page.clock.runFor(10000);
    expect(await page.evaluate(() => state.timerRemainingMs)).toBe(paused);
    await page.locator('#btn-close-activity-settings').click();
    await page.clock.fastForward(paused);
    await page.clock.runFor(250);
    expect(await page.evaluate(() => state.gameOver)).toBe(true);
  });
});
