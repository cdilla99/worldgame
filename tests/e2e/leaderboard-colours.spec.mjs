import { test, expect } from '@playwright/test';
import { sampleAccount } from './helpers/santa-account.mjs';

test.use({ hasTouch: true, reducedMotion: 'reduce' });
for (const language of ['en', 'fr', 'es']) for (const viewport of [
  { width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1440, height: 900 }
]) test(`${language} ${viewport.width}: mode colours, rank medals and scoring selection remain clear`, async ({ page }) => {
  await page.setViewportSize(viewport);
  await sampleAccount(page, { language });
  await page.goto('/');
  await page.evaluate(() => {
    const original = GeoWarsDB.leaderboardRequest;
    GeoWarsDB.leaderboardRequest = async (method, args, ...rest) => {
      if (!['get_leaderboard', 'get_leaderboard_totals'].includes(method)) return original(method, args, ...rest);
      return { data: { rows: ['PT_The_Best', 'Tighe', 'Adam', 'AtlasFox'].map((nickname, i) => ({
        rank: i + 1, nickname, score: [56, 31, 19, 13][i], games_played: [9, 8, 3, 2][i],
        is_you: i === 1, mode: args.board_mode, level: 'explorer', region: 'all'
      })) } };
    };
    GeoWarsLeaderboard.open();
  });
  const translated = text => page.evaluate(text => EarthlingI18n.text(text), text);
  const selected = page.locator('[data-board-metric="best"]');
  const total = page.locator('[data-board-metric="total"]');
  await expect(selected).toHaveCSS('background-color', 'rgb(215, 255, 100)');
  await expect(total).not.toHaveCSS('background-color', 'rgb(215, 255, 100)');
  await expect(page.locator('#leaderboard-score-unit')).toHaveText(await translated('Best score'));
  const medals = page.locator('.leaderboard-rank-badge');
  for (const [i, colour] of ['rgb(244, 201, 93)', 'rgb(195, 205, 217)', 'rgb(223, 170, 131)'].entries()) {
    await expect(medals.nth(i)).toHaveText(String(i + 1));
    await expect(medals.nth(i)).toHaveCSS('background-color', colour);
  }
  const own = page.locator('#leaderboard-rows .is-you');
  await expect(own.locator('td').first()).toHaveCSS('box-shadow', 'rgb(215, 255, 100) 3px 0px 0px 0px inset');
  await expect(own.locator('.leaderboard-you')).toHaveCSS('background-color', 'rgb(215, 255, 100)');
  expect(await own.locator('td').first().evaluate(el => getComputedStyle(el).backgroundColor)).not.toBe(
    await page.locator('#leaderboard-rows tr').first().locator('td').first().evaluate(el => getComputedStyle(el).backgroundColor));
  await total.click();
  await expect(page.locator('#leaderboard-score-unit')).toHaveText(await translated('Total countries found'));
  await expect(total).toHaveAttribute('aria-pressed', 'true');
  await expect(selected).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.leaderboard-game-count, [data-game-count]')).toHaveCount(0);
  await page.screenshot({ path: `test-results/leaderboard-colours-globe-${language}-${viewport.width}.png` });
  await page.locator('[data-board-game="sprint"]').click();
  await expect(total).toHaveCSS('background-color', 'rgb(184, 174, 255)');
  await expect(page.locator('#leaderboard-score-unit')).toHaveText(await translated('Total points'));
  await expect(own.locator('td').last()).toHaveCSS('color', 'rgb(184, 174, 255)');
  await expect(own.locator('.leaderboard-you')).toHaveCSS('background-color', 'rgb(184, 174, 255)');
  const contrasts = await page.locator('[data-board-metric="total"], .leaderboard-you, [data-rank] .leaderboard-rank-badge').evaluateAll(elements => elements.map(el => {
    const luminance = text => text.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => v / 255)
      .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
      .reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
    const css = getComputedStyle(el), values = [luminance(css.color), luminance(css.backgroundColor)].sort((a, b) => b - a);
    return (values[0] + .05) / (values[1] + .05);
  }));
  for (const ratio of contrasts) expect(ratio).toBeGreaterThanOrEqual(4.5);
  await selected.focus(); await page.keyboard.press('Enter');
  await expect(selected).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#leaderboard-score-unit')).toHaveText(await translated('Best score'));
  expect(await page.locator('#leaderboard-dialog').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.screenshot({ path: `test-results/leaderboard-colours-shape-${language}-${viewport.width}.png` });
});
