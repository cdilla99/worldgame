import { test, expect } from '@playwright/test';
import { sampleAccount } from './helpers/santa-account.mjs';

test.use({ hasTouch: true, reducedMotion: 'reduce' });
async function setup(page, language = 'en', unavailable = false) {
  await sampleAccount(page, { language });
  await page.goto('/');
  await page.evaluate(({ unavailable }) => {
    window.__totalCalls = [];
    const original = GeoWarsDB.leaderboardRequest;
    const games = [
      { score: 35, mode: 'sprint', level: 'explorer', region: 'North America', month: true },
      { score: 20, mode: 'sprint', level: 'explorer', region: 'North America', month: false },
      { score: 10, mode: 'sprint', level: 'cadet', region: 'all', month: true },
      { score: 5, mode: 'hunt', level: 'explorer', region: 'all', month: true }
    ];
    GeoWarsDB.leaderboardRequest = async (method, args, ...rest) => {
      if (!['get_leaderboard', 'get_leaderboard_totals'].includes(method)) return original(method, args, ...rest);
      __totalCalls.push({ method, args });
      if (unavailable && method === 'get_leaderboard_totals') return { error: 'Function unavailable' };
      const matching = games.filter(g => g.mode === args.board_mode
        && (args.board_level === '*' || g.level === args.board_level)
        && (args.board_region === '*' || g.region === args.board_region)
        && (args.board_period === 'all' || g.month));
      const best = matching.reduce((best, g) => !best || g.score > best.score ? g : best, null);
      const total = method === 'get_leaderboard_totals';
      return { data: { rows: best ? [{ ...best, rank: 2, nickname: 'Tighe', is_you: true,
        score: total ? matching.reduce((sum, g) => sum + g.score, 0) : best.score,
        games_played: matching.length }] : [] } };
    };
    GeoWarsLeaderboard.open();
  }, { unavailable });
  await page.locator('[data-board-game="sprint"]').click();
  await page.locator('#leaderboard-difficulty').selectOption('explorer');
}

for (const language of ['en', 'fr', 'es']) for (const viewport of [
  { width: 320, height: 568 }, { width: 390, height: 844 },
  { width: 844, height: 390 }, { width: 1440, height: 900 }
]) test(`${language} ${viewport.width}: best game and cumulative totals respect every filter`, async ({ page }) => {
  await page.setViewportSize(viewport);
  await setup(page, language);
  const score = page.locator('#leaderboard-rows td').last();
  const best = page.locator('[data-board-metric="best"]');
  const total = page.locator('[data-board-metric="total"]');
  const translated = text => page.evaluate(text => EarthlingI18n.text(text), text);
  await expect(best).toHaveAttribute('aria-pressed', 'true');
  await expect(best).toHaveText(await translated('Best game'));
  await expect(total).toHaveText(await translated('Total points'));
  await expect(score).toHaveText('35');
  await total.click();
  await expect(score).toHaveText('55');
  await expect(page.locator('#leaderboard-total-explanation')).toBeVisible();
  await expect(page.locator('#leaderboard-best-explanation')).toBeHidden();
  await expect(page.locator('.leaderboard-game-count')).toContainText(await translated('Games played'));
  await expect(page.locator('[data-game-count]')).toHaveText('2');
  await page.locator('[data-board-period="month"]').click();
  await expect(score).toHaveText('35');
  await expect(page.locator('[data-game-count]')).toHaveText('1');
  await page.locator('[data-board-period="all"]').click();
  await page.locator('#leaderboard-difficulty').selectOption('*');
  await expect(score).toHaveText('65');
  await expect(page.locator('[data-game-count]')).toHaveText('3');
  await page.locator('#leaderboard-region').selectOption('all');
  await expect(score).toHaveText('10');
  await page.locator('[data-board-game="hunt"]').click();
  await expect(score).toHaveText('5');
  await expect(page.locator('#leaderboard-score-unit')).toHaveText(await translated('Total countries found'));
  expect(await page.evaluate(() => __totalCalls.at(-1))).toMatchObject({ method: 'get_leaderboard_totals',
    args: { board_mode: 'hunt', board_level: '*', board_region: 'all', board_period: 'all' } });
  await best.click();
  await expect(page.locator('.leaderboard-game-count')).toHaveCount(0);
  await expect(page.locator('#leaderboard-best-explanation')).toBeVisible();
  expect(await page.evaluate(() => __totalCalls.at(-1).method)).toBe('get_leaderboard');
  expect(await page.locator('#leaderboard-dialog').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: `test-results/leaderboard-totals-${language}-${viewport.width}.png` });
});

test('unavailable totals never masquerade as a best-game score', async ({ page }) => {
  await setup(page, 'en', true);
  await page.locator('[data-board-metric="total"]').click();
  await expect(page.locator('#leaderboard-status')).toHaveText("Couldn't load the leaderboard.");
  await expect(page.locator('#leaderboard-rows tr')).toHaveCount(0);
  await expect(page.locator('#leaderboard-refresh')).toBeVisible();
  await page.locator('[data-board-metric="best"]').click();
  await expect(page.locator('#leaderboard-rows td').last()).toHaveText('35');
});
