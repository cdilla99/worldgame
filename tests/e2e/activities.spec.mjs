import { sampleAccount } from './helpers/santa-account.mjs';
import { openLauncher, startLauncherGame } from './helpers/navigation.mjs';
import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'reduce', hasTouch: true });
test.beforeEach(async ({ page }) => { await page.route(/^https:\/\//, route => route.abort()); });

for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1440, height: 900 }, { width: 1920, height: 1080 }]) {
  test(`${viewport.width}: activity home is centered, scales previews and exposes both paths`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await expect(page.locator('body')).toHaveAttribute('data-activity', 'hunt-explore');
    await openLauncher(page);
    await expect(page.locator('.atlas-primary-nav')).toBeVisible();
    for (const id of ['btn-explore-hunt', 'btn-challenge-hunt', 'btn-explore-shapes', 'btn-challenge-shapes']) await expect(page.locator('#' + id)).toBeVisible();
    await expect(page.locator('#btn-activity-daily')).toBeHidden();
    for (const button of await page.locator('.activity-paths button').all()) {
      await expect(button).toHaveAccessibleName(/^(Explore the globe|Learn country shapes|Country Hunt quiz|Shape quiz)$/);
      await expect(button.locator('.activity-action-label')).toBeVisible();
      const box = await button.boundingBox();
      expect(box.width).toBeGreaterThan(40);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
    await expect(page.locator('[data-level="cadet"]')).toBeHidden();
    await expect(page.locator('#btn-sprint')).toBeHidden();
    const app = await page.locator('.app').boundingBox();
    expect(Math.abs(app.x - (viewport.width - app.x - app.width))).toBeLessThanOrEqual(1);
    const globe = await page.locator('.atlas-hunt-preview').boundingBox();
    expect(globe.width).toBeGreaterThanOrEqual(viewport.width >= 1024 ? 230 : 100);
    expect(Math.abs(globe.width - globe.height)).toBeLessThanOrEqual(1);
    const cards = await page.locator('.atlas-challenge-card').all();
    for (const card of cards) {
      const preview = await card.locator('.atlas-challenge-stage').boundingBox();
      expect(preview.width).toBeGreaterThan(preview.height * 0.7);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
    await page.screenshot({ path: `test-results/activity-home-${viewport.width}.png`, fullPage: true });
  });
}

test('action labels remain visible on touch and keyboard navigation', async ({ page }) => {
  await page.goto('/');
  await openLauncher(page);
  const explore = page.getByRole('button', { name: 'Explore the globe', exact: true });
  await explore.focus();
  await expect(explore.locator('.activity-action-label')).toBeVisible();
  await expect(explore.locator('.activity-action-label')).toHaveText('Explore the globe');
  await page.keyboard.press('Tab');
  const challenge = page.getByRole('button', { name: 'Country Hunt quiz', exact: true });
  await expect(challenge).toBeFocused();
  await expect(challenge.locator('.activity-action-label')).toBeVisible();
  await expect(challenge.locator('.activity-action-label')).toHaveText('Quiz');
  await expect(explore.locator('.activity-action-label')).toBeVisible();
});

test('Shape Quiz difficulty pauses play, resumes on dismissal, and restarts on selection', async ({ page }) => {
  await sampleAccount(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await startLauncherGame(page, 'shapes');
  await expect(page.locator('#game')).toBeVisible();
  await expect(page.locator('#game-mode-label')).toBeHidden();
  await expect(page.locator('#btn-game-difficulty')).toHaveText('Difficulty: Auto');
  await page.locator('#btn-game-difficulty').click();
  await expect(page.locator('#activity-settings-dialog')).toBeVisible();
  const paused = await page.locator('#timer-text').textContent();
  await page.waitForTimeout(1100);
  await expect(page.locator('#timer-text')).toHaveText(paused);
  await page.locator('#btn-close-activity-settings').click();
  await expect(page.locator('#btn-game-difficulty')).toHaveText('Difficulty: Auto');
  await expect(page.locator('#btn-game-difficulty')).toBeFocused();
  await expect.poll(() => page.locator('#timer-text').textContent()).not.toBe(paused);
  const currentCard = await page.evaluate(() => state.currentCard.id);
  await page.locator('#btn-game-difficulty').click();
  await page.locator('[data-level="adaptive"]').click();
  await expect(page.locator('#activity-settings-dialog')).toBeHidden();
  expect(await page.evaluate(() => state.currentCard.id)).toBe(currentCard);
  await page.locator('#btn-game-difficulty').click();
  await page.locator('[data-level="expert"]').click();
  await expect(page.locator('#btn-game-difficulty')).toHaveText('Difficulty: Expert');
  await expect(page.locator('#activity-settings-dialog')).toBeHidden();
  await expect(page.locator('#choices')).toBeHidden();
  await page.locator('#btn-i-know').click();
  await expect(page.locator('#answer-input')).toBeVisible();
  await expect(page.locator('#btn-bail')).toBeHidden();
  // Even a stale UI dispatch must not discard the only available answer path.
  await page.locator('#btn-bail').dispatchEvent('click');
  await expect(page.locator('#answer-input')).toBeVisible();
  await page.screenshot({ path: 'test-results/activity-game-desktop.png', fullPage: true });
});

for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 844, height: 390 }]) {
  test(`${viewport.width}: active quiz gives the outline space and keeps exit usable without horizontal overflow`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await startLauncherGame(page, 'shapes');
    await expect(page.locator('#btn-game-difficulty')).toBeHidden();
    await expect(page.locator('#silhouette-box')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('#btn-quit')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
    await page.screenshot({ path: `test-results/activity-game-${viewport.width}.png`, fullPage: true });
  });
}

test('Country Hunt applies configured difficulty and confirms returning to Play', async ({ page }) => {
  await sampleAccount(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await openLauncher(page);
  await page.locator('#btn-challenge-hunt').click();
  await page.locator('#play-difficulty').selectOption('expert');
  await page.locator('#btn-activity-start').click();
  await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().huntActive)).toBe(true);
  expect(await page.evaluate(() => GeoWars.activities.getHuntOptions().level)).toBe('expert');
  await expect.poll(() => page.evaluate(() => {
    const id = GeoWars.explorer.getState().huntTargetId;
    return countryCards.some(c => c.id === id && ['hard', 'expert'].includes(c.difficulty));
  })).toBe(true);
  await page.locator('#btn-explorer-home').click();
  await expect(page.locator('#hunt-switch-confirm')).toBeVisible();
  await page.locator('#btn-hunt-switch-yes').click();
  await expect(page.locator('body')).toHaveAttribute('data-activity', 'home');
});

test('Shape Quiz Explore and Daily Puzzle are reachable from the activity home', async ({ page }) => {
  await page.goto('/');
  await openLauncher(page);
  await openLauncher(page);
  await page.locator('#btn-explore-shapes').click();
  await expect(page.locator('#atlas-shapes-workspace')).toBeVisible();
  await expect(page.locator('body')).toHaveAttribute('data-atlas-view', 'shapes');
  await page.locator('#btn-explorer-home').click();
  await page.locator('#btn-open-worldle').click();
  await expect(page.locator('#worldle-screen')).toBeVisible();
  await expect(page.locator('#activity-context')).toBeHidden();
  await page.locator('#btn-explorer-home').click();
  await expect(page.locator('body')).toHaveAttribute('data-activity', 'home');
});

test('plain Sign in opens the player chooser with Google available inside', async ({ page }) => {
  await page.goto('/');
  await page.locator('#atlas-utility-menu > summary').click();
  await page.locator('#btn-menu-signin').click();
  await expect(page.locator('#player-profile-modal')).toBeVisible();
  await expect(page.locator('#player-google-status')).not.toHaveText('');
});

test('a long signed-in name stays inside the phone header', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  await page.evaluate(() => renderPlayerContext({ claimed: true, local: true, displayName: 'A very long player name on a shared phone', email: 'player@example.test' }));
  await expect(page.locator('#atlas-utility-menu > summary')).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('flag colours and symbols stay concealed until the hint or answer reveals them', async ({ page }) => {
  await page.route('https://flagcdn.com/**', route => route.fulfill({
    contentType: 'image/svg+xml',
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="100"><path fill="#e30a17" d="M0 0h160v100H0z"/><circle fill="white" cx="65" cy="50" r="27"/><circle fill="#e30a17" cx="73" cy="50" r="22"/><path fill="white" d="m110 35 5 10h11l-9 7 3 11-10-6-10 6 3-11-9-7h11z"/></svg>'
  }));
  for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await startLauncherGame(page, 'shapes');
    await page.evaluate(() => startGame({ deckCardIds: [countryCards.find(c => /turk/i.test(c.name)).id, 2], sessionKind: 'standard' }));
    const hint = page.locator('#flag-hint');
    await expect(hint).toBeVisible();
    await expect(hint).toHaveAttribute('aria-label', /Flag hidden/);
    await expect.poll(() => hint.locator('img').evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(hint.locator('img')).toBeHidden();
    await hint.screenshot({ path: `test-results/flag-covered-${viewport.width}.png` });
    await page.locator('#btn-show-flag').click();
    await expect(hint.locator('img')).toBeVisible();
    await expect(hint).toHaveClass(/flag-revealed/);
    await page.evaluate(() => nextRound());
    await expect(hint.locator('img')).toBeHidden();
    await expect(hint).toHaveAttribute('aria-label', /Flag hidden/);
    const answer = await page.evaluate(() => state.currentCard.name);
    if (await page.locator('#btn-show-options').isVisible()) await page.locator('#btn-show-options').click();
    await page.locator('#choices button').filter({ hasText: answer }).click();
    await expect(hint).toHaveClass(/flag-revealed/);
    await expect(page.locator('#feedback-flag img')).toBeVisible();
  }
});

for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1440, height: 900 }]) {
  test(`${viewport.width}: challenge results keep the completed level and replay at the chosen difficulty`, async ({ page }) => {
  await sampleAccount(page);
    await page.setViewportSize(viewport);
    await page.goto('/');
    await startLauncherGame(page, 'shapes');
    const answer = await page.evaluate(() => state.currentCard.name);
    if (await page.locator('#btn-show-options').isVisible()) await page.locator('#btn-show-options').click();
    await page.locator('#choices button').filter({ hasText: answer }).click();
    await page.evaluate(() => endGame());
    await expect(page.locator('#results')).toBeVisible();
    await expect(page.locator('#btn-again')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('#btn-home')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('#res-score')).toBeVisible();
    await expect(page.locator('#res-streak')).not.toBeVisible();
    await page.locator('#quiz-result-details > summary').click();
    const levels = page.locator('#quiz-next-difficulty');
    await expect(levels).toBeVisible();
    await expect(levels.locator('button')).toHaveText(await page.evaluate(() => GeoWarsDifficulty.listLevels().map(level => level.name)));
    await expect(levels.getByRole('button', { name: 'Auto', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await levels.getByRole('button', { name: 'Medium', exact: true }).click();
    await expect(levels.getByRole('button', { name: 'Medium', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#res-level')).toHaveText('Auto');
    expect(await page.evaluate(() => state.level)).toBe('adaptive');
    await expect(page.locator('#res-correct')).toHaveText('1/1');
    await expect(page.locator('#btn-again')).toHaveText('Play Medium');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
    await page.screenshot({ path: `test-results/challenge-results-${viewport.width}.png`, fullPage: true });
    await page.locator('#btn-again').click();
    await expect(page.locator('#game')).toBeVisible();
    await expect(page.locator('#btn-game-difficulty')).toHaveText('Difficulty: Medium');
    expect(await page.evaluate(() => state.level)).toBe('explorer');
    await page.evaluate(() => endGame());
    await page.locator('#quiz-result-details > summary').click();
    await expect(levels.getByRole('button', { name: 'Medium', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#res-correct')).toHaveText('0/1');
  });
}

test('Country Hunt results replay with a new difficulty and retain the final score', async ({ page }) => {
  await sampleAccount(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await startLauncherGame(page, 'hunt');
  await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().huntTargetId)).not.toBeNull();
  await page.evaluate(() => {
    GeoWars.explorer.submitCountry(GeoWars.explorer.getState().huntTargetId);
    GeoWars.explorer.endHunt(true);
  });
  await page.locator('#hunt-result-details > summary').click();
  const levels = page.locator('#hunt-next-difficulty');
  await expect(levels).toBeVisible();
  await levels.getByRole('button', { name: 'Expert', exact: true }).click();
  await expect(page.locator('#explorer-hunt-final-score')).toHaveText('1');
  expect(await page.evaluate(() => GeoWars.activities.getHuntOptions().level)).toBe('adaptive');
  await expect(page.locator('#btn-explorer-hunt-again')).toHaveText('Play Expert');
  await page.screenshot({ path: 'test-results/hunt-results-difficulty.png', fullPage: true });
  await page.locator('#btn-explorer-hunt-again').click();
  await expect.poll(() => page.evaluate(() => {
    const target = GeoWars.explorer.getState().huntTargetId;
    return countryCards.some(c => c.id === target && ['hard', 'expert'].includes(c.difficulty));
  })).toBe(true);
  await expect(page.locator('#btn-activity-difficulty')).toHaveText('Difficulty: Expert');
  await expect(levels).toBeHidden();
});
