import { sampleAccount } from './helpers/santa-account.mjs';
import { openExplorerSearch, openLauncher, startLauncherGame } from './helpers/navigation.mjs';
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route(/^https:\/\//, route => route.abort());
  // These full navigation controls belong to desktop; phone exits are covered
  // in app-conventions and mobile-refinements.
  await page.setViewportSize({ width: 1440, height: 900 });
  await sampleAccount(page);
  await page.goto('/');
});

test('Daily Puzzle preserves guesses after visiting another activity', async ({ page }) => {
  await page.locator('#btn-open-worldle').click();
  const wrong = await page.evaluate(() => {
    const target = GeoWarsDailyWorldle.getDailyGame(countryCards).target;
    return countryCards.find(card => card.id !== target.id).name;
  });
  await page.locator('#worldle-guess-input').fill(wrong);
  await page.locator('#worldle-guess-submit').click();
  await expect(page.locator('.worldle-guess-row')).toHaveCount(1);
  await page.locator('#btn-explorer-home').click();
  await openLauncher(page);
  await page.locator('#btn-explore-shapes').click();
  await expect(page.locator('#atlas-shapes-workspace')).toBeVisible();
  await page.locator('#btn-mode-challenge').click();
  await page.locator('#btn-open-worldle').click();
  await expect(page.locator('.worldle-guess-row')).toHaveCount(1);
  await expect(page.locator('.worldle-guess-row')).toContainText(wrong);
  await expect(page.locator('#worldle-title')).toBeFocused();
});

test('leaving a completed puzzle cancels its delayed result dialog', async ({ page }) => {
  await page.locator('#btn-open-worldle').click();
  const answer = await page.evaluate(() => GeoWarsDailyWorldle.getDailyGame(countryCards).target.name);
  await page.locator('#worldle-guess-input').fill(answer);
  await page.locator('#worldle-guess-submit').click();
  await page.locator('#btn-explorer-home').click();
  await page.waitForTimeout(1600);
  await expect(page.locator('#worldle-modal')).toBeHidden();
  await expect(page.locator('body')).toHaveAttribute('data-activity', 'home');
});

test('Explore during Country Hunt requires confirmation and cancel restores focus', async ({ page }) => {
  await startLauncherGame(page, 'hunt');
  await expect(page.locator('#explorer-hunt-hud')).toBeVisible();
  await page.locator('#btn-mode-explore').click();
  await expect(page.locator('#hunt-switch-confirm')).toBeVisible();
  await page.locator('#btn-hunt-switch-no').click();
  await expect(page.locator('#btn-mode-explore')).toBeFocused();
  expect(await page.evaluate(() => GeoWars.explorer.getState().huntActive)).toBe(true);
  await page.locator('#btn-mode-explore').click();
  await page.locator('#btn-hunt-switch-yes').click();
  await expect(page.locator('body')).toHaveAttribute('data-activity', 'hunt-explore');
  expect(await page.evaluate(() => GeoWars.explorer.getState().huntActive)).toBe(false);
});

test('Quiz retains an active Country Hunt and Home requires confirmation before ending it', async ({ page }) => {
  await startLauncherGame(page, 'hunt');
  await page.locator('#btn-mode-challenge').click();
  expect(await page.evaluate(() => GeoWars.explorer.getState().huntActive)).toBe(true);
  await expect(page.locator('#hunt-switch-confirm')).toBeHidden();
  await page.locator('#btn-explorer-home').click();
  await expect(page.locator('#hunt-switch-confirm')).toBeVisible();
  await expect(page.locator('#hunt-switch-message')).toHaveText('Returning to all activities will end your current Country Hunt.');
  await page.locator('#btn-hunt-switch-no').click();
  await expect(page.locator('#btn-explorer-home')).toBeFocused();
  expect(await page.evaluate(() => GeoWars.explorer.getState().huntActive)).toBe(true);
  await page.locator('#btn-explorer-home').click();
  await page.locator('#btn-hunt-switch-yes').click();
  await expect(page.locator('body')).toHaveAttribute('data-activity', 'home');
});

test('legacy navigation API cannot silently end a hunt for Daily Puzzle', async ({ page }) => {
  await startLauncherGame(page, 'hunt');
  await page.evaluate(() => GeoWars.atlas.openDailyPuzzle());
  await expect(page.locator('#hunt-switch-confirm')).toBeVisible();
  await page.locator('#btn-hunt-switch-yes').click();
  await expect(page.locator('#worldle-screen')).toBeVisible();
  expect(await page.evaluate(() => GeoWars.explorer.getState().huntActive)).toBe(false);
});

test('hunt summary can replay at a new difficulty or return Home', async ({ page }) => {
  await startLauncherGame(page, 'hunt');
  await page.locator('#btn-explorer-hunt-exit').click();
  await expect(page.locator('#explorer-hunt-summary')).toBeVisible();
  await page.locator('#btn-explorer-hunt-again').click();
  expect(await page.evaluate(() => GeoWars.explorer.getState().huntActive)).toBe(true);
  await page.locator('#btn-explorer-hunt-exit').click();
  await page.locator('#hunt-result-details > summary').click();
  await page.locator('#hunt-next-difficulty').getByRole('button', { name: 'Medium', exact: true }).click();
  await page.locator('#btn-explorer-hunt-again').click();
  expect(await page.evaluate(() => GeoWars.explorer.getState().huntActive)).toBe(true);
  await expect(page.locator('#btn-activity-difficulty')).toHaveText('Difficulty: Medium');
  await page.locator('#btn-explorer-hunt-exit').click();
  await page.locator('#btn-explorer-hunt-free').click();
  await expect(page.locator('body')).toHaveAttribute('data-activity', 'home');
});

test('difficulty and region persist without appearing on the activity home', async ({ page }) => {
  await page.evaluate(() => GeoWars.activities.openSettings('difficulty'));
  await page.locator('[data-level="explorer"]').click();
  await page.evaluate(() => GeoWars.activities.openSettings('region'));
  await page.locator('[data-continent="Europe"]').click();
  await page.reload();
  await expect(page.locator('[data-level="explorer"]')).toBeHidden();
  await startLauncherGame(page, 'shapes');
  await expect(page.locator('#btn-game-difficulty')).toHaveText('Difficulty: Medium');
  expect(await page.evaluate(() => state.currentCard.continent)).toBe('Europe');
});

test('home logo returns to both activity cards and retains the selected country', async ({ page }) => {
  await openLauncher(page);
  await page.locator('#btn-explore-hunt').click();
  await (await openExplorerSearch(page)).fill('Canada');
  await page.getByRole('option', { name: /Canada/ }).click();
  const selected = await page.evaluate(() => GeoWars.explorer.getState().selectedCountryId);
  await page.locator('#btn-explorer-home').click();
  await expect(page.locator('body')).toHaveAttribute('data-activity', 'home');
  expect(await page.evaluate(() => GeoWars.explorer.getState().selectedCountryId)).toBe(selected);
  await expect(page.locator('#btn-explore-shapes')).toBeVisible();
  await expect(page.locator('#landing')).toBeHidden();
});
