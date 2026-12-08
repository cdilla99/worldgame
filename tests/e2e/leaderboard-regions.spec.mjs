import { test, expect } from '@playwright/test';
import { sampleAccount } from './helpers/santa-account.mjs';

test.use({ hasTouch: true, reducedMotion: 'reduce' });

for (const [language, viewport] of [
  ['en', { width: 390, height: 844 }],
  ['fr', { width: 844, height: 390 }],
  ['es', { width: 1440, height: 900 }]
]) test(`${language}: saved regional score appears by default and can be filtered`, async ({ page }) => {
  await page.setViewportSize(viewport);
  await sampleAccount(page, { language });
  await page.goto('/');
  await page.evaluate(() => {
    window.__regionCalls = [];
    const original = GeoWarsDB.leaderboardRequest;
    GeoWarsDB.leaderboardRequest = async (method, args, ...rest) => {
      if (method !== 'get_leaderboard') return original(method, args, ...rest);
      __regionCalls.push(args);
      // Reproduce a saved 35-point Americas game and an older zero Worldwide game.
      const worldwide = args.board_region === 'all';
      return { data: { rows: [{ rank: 2, nickname: 'Tighe', is_you: true,
        mode: 'sprint', level: 'explorer', region: worldwide ? 'all' : 'North America',
        score: worldwide ? 0 : 35 }] } };
    };
    GeoWarsLeaderboard.open();
  });
  await expect(page.locator('#leaderboard-dialog')).toBeVisible();
  await page.locator('[data-board-game="sprint"]').click();
  await page.locator('#leaderboard-difficulty').selectOption('explorer');
  await expect(page.locator('#leaderboard-region')).toHaveValue('*');
  await expect(page.locator('#leaderboard-rows td').last()).toHaveText('35');
  const translated = text => page.evaluate(text => EarthlingI18n.text(text), text);
  await expect(page.locator('#leaderboard-rows small')).toHaveText(await translated('Americas'));
  await expect(page.locator('#leaderboard-region option').first()).toHaveText(await translated('All regions'));
  await page.locator('#leaderboard-region').selectOption('all');
  await expect(page.locator('#leaderboard-rows td').last()).toHaveText('0');
  await page.locator('#leaderboard-region').selectOption('North America');
  await expect(page.locator('#leaderboard-rows td').last()).toHaveText('35');
  await expect(page.locator('#leaderboard-rows small')).toHaveCount(0);
  expect(await page.evaluate(() => __regionCalls.at(-1))).toMatchObject({
    board_mode: 'sprint', board_level: 'explorer', board_region: 'North America'
  });
  await page.locator('#leaderboard-region').selectOption('*');
  await expect(page.locator('#leaderboard-rows small')).toHaveText(await translated('Americas'));
  expect(await page.locator('#leaderboard-dialog').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
