import { expect, test } from '@playwright/test';
import { sampleAccount } from './helpers/santa-account.mjs';
import { startLauncherGame, expectInViewport } from './helpers/navigation.mjs';

test.use({ hasTouch: true, reducedMotion: 'reduce', isMobile: true });

async function openHunt(page, language, level = 'explorer', continent = 'all') {
  await sampleAccount(page, { language });
  await page.addInitScript(({ level, continent }) => localStorage.setItem('earthling-quiz-preferences',
    JSON.stringify({ mode: 'sprint', level, continent })), { level, continent });
  await page.clock.install();
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => GeoWarsDB.isClaimed())).toBe(true);
  await page.evaluate(() => AudioEngine.setEnabled(false));
  await startLauncherGame(page, 'hunt');
  await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().huntTargetId)).not.toBeNull();
  await expectInViewport(page, '#explorer-hunt-hud');
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 250)));
}

async function findTarget(page) {
  await page.evaluate(() => GeoWars.explorer.submitCountry(GeoWars.explorer.getState().huntTargetId));
}

async function expectSummary(page, score) {
  // Pool completion can land exactly on a feedback timeout while the clock is
  // frozen. Flush the navigation/layout frame before checking the result UI.
  await page.clock.runFor(50);
  await expect(page.locator('#explorer-hunt-summary')).toBeVisible();
  await expect(page.locator('#explorer-hunt-final-score')).toHaveText(String(score));
  const copy = await page.evaluate(score => ({
    title: EarthlingI18n.text('Country Hunt'),
    live: `${EarthlingI18n.text('Country Hunt complete')}. ${EarthlingI18n.text('Countries found')}: ${score}.`,
  }), score);
  await expect(page.locator('#explorer-hunt-summary-title')).toHaveText(copy.title);
  await expect(page.locator('#explorer-live')).toHaveText(copy.live);
  await expectInViewport(page, '#btn-explorer-hunt-again');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

for (const viewport of [{ width: 375, height: 548 }, { width: 844, height: 390 }]) {
  test.describe(`${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    for (const language of ['en', 'fr', 'es']) {
      test(`${language}: correct feedback does not extend the 60-second Hunt`, async ({ page }) => {
        await openHunt(page, language);
        const started = await page.evaluate(() => Date.now());
        const targets = [];
        for (let index = 0; index < 20; index++) {
          targets.push(await page.evaluate(() => GeoWars.explorer.getState().huntTargetId));
          await findTarget(page);
          await page.clock.fastForward(1500);
        }
        expect(new Set(targets).size).toBe(20);
        expect(await page.evaluate(() => GeoWars.explorer.getState().huntTimeLeft)).toBeLessThanOrEqual(30);
        await page.clock.fastForward(await page.evaluate(started => 60000 - (Date.now() - started), started));
        expect(await page.evaluate(() => GeoWars.explorer.getState().huntActive)).toBe(false);
        expect(await page.evaluate(() => GeoWars.explorer.getState().huntTimeLeft)).toBe(0);
        await expectSummary(page, 20);
        await page.screenshot({ path: `test-results/hunt-session-${language}-${viewport.width}.png` });
      });

      test(`${language}: a small pool ends without repeats and replay starts fresh`, async ({ page }) => {
        await openHunt(page, language, 'cadet', 'Oceania');
        const pool = await page.evaluate(() => {
          const options = GeoWars.activities.getHuntOptions();
          return GeoWarsDifficulty.buildLevelDeck(options.level, countryCards, options.continent).map(card => card.id);
        });
        expect(pool.length).toBeGreaterThan(0);
        expect(pool.length).toBeLessThan(10);
        const targets = [];
        for (let index = 0; index < pool.length; index++) {
          targets.push(await page.evaluate(() => GeoWars.explorer.getState().huntTargetId));
          await findTarget(page);
          await page.clock.fastForward(1500);
        }
        expect(new Set(targets).size).toBe(pool.length);
        expect(await page.evaluate(() => GeoWars.explorer.getState().huntActive)).toBe(false);
        expect(await page.evaluate(() => GeoWars.explorer.getState().huntTimeLeft)).toBeGreaterThan(0);
        await expectSummary(page, pool.length);
        await page.locator('#btn-explorer-hunt-again').tap();
        await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().huntTargetId)).not.toBeNull();
        expect(await page.evaluate(() => {
          const state = GeoWars.explorer.getState();
          return { active: state.huntActive, time: state.huntTimeLeft, score: state.huntScore, guesses: state.huntGuesses };
        })).toEqual({ active: true, time: 60, score: 0, guesses: 0 });
      });
    }

    test('wrong guesses retain the target and nested pauses hold feedback and time', async ({ page }) => {
      await openHunt(page, 'en');
      const target = await page.evaluate(() => GeoWars.explorer.getState().huntTargetId);
      await page.evaluate(() => {
        const target = GeoWars.explorer.getState().huntTargetId;
        GeoWars.explorer.submitCountry(countryCards.find(card => card.id !== target).id);
      });
      expect(await page.evaluate(() => GeoWars.explorer.getState().huntTargetId)).toBe(target);
      expect(await page.evaluate(() => GeoWars.explorer.getState().huntScore)).toBe(0);
      expect(await page.evaluate(() => GeoWars.explorer.getState().huntGuesses)).toBe(1);
      await page.clock.runFor(475);
      await findTarget(page);
      await findTarget(page);
      expect(await page.evaluate(() => GeoWars.explorer.getState().huntScore)).toBe(1);
      await page.evaluate(() => GeoWars.explorer.pauseHunt('settings'));
      const paused = await page.evaluate(() => GeoWars.explorer.getState().huntTimeLeft);
      await page.clock.fastForward(10000);
      await page.evaluate(() => GeoWars.explorer.pauseHunt('document-hidden'));
      await page.clock.fastForward(5000);
      await page.evaluate(() => GeoWars.explorer.resumeHunt('settings'));
      expect(await page.evaluate(() => GeoWars.explorer.getState().huntPaused)).toBe(true);
      expect(await page.evaluate(() => GeoWars.explorer.getState().huntTimeLeft)).toBe(paused);
      expect(await page.evaluate(() => GeoWars.explorer.getState().huntTargetId)).toBe(target);
      await page.evaluate(() => GeoWars.explorer.resumeHunt('document-hidden'));
      await page.clock.runFor(1500);
      expect(await page.evaluate(() => GeoWars.explorer.getState().huntTargetId)).not.toBe(target);
      await page.clock.fastForward(await page.evaluate(() => GeoWars.explorer.getState().huntTimeLeft * 1000 + 250));
      await expectSummary(page, 1);
    });

    test('time expires during feedback without starting another target', async ({ page }) => {
      await openHunt(page, 'en');
      const remaining = await page.evaluate(() => GeoWars.explorer.getState().huntTimeLeft);
      await page.clock.fastForward((remaining - 1) * 1000);
      await findTarget(page);
      await page.clock.runFor(1500);
      expect(await page.evaluate(() => GeoWars.explorer.getState().huntActive)).toBe(false);
      await expectSummary(page, 1);
      await page.clock.runFor(3000);
      expect(await page.evaluate(() => GeoWars.explorer.getState().huntTargetId)).toBeNull();
      await expectSummary(page, 1);
    });
  });
}
