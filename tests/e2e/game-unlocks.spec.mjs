import { test, expect } from '@playwright/test';
import { sampleAccount } from './helpers/santa-account.mjs';
import { openLauncher, startLauncherGame } from './helpers/navigation.mjs';

test.use({ hasTouch: true, reducedMotion: 'reduce' });
const viewports = [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1440, height: 900 }];
const advanced = ['adaptive', 'explorer', 'earthling', 'expert'];

for (const [index, viewport] of viewports.entries()) for (const game of ['shapes', 'hunt']) for (const level of ['cadet', 'explorer']) {
  test(`${game} ${level} ${viewport.width}: difficulty pools stay bounded through answers and replay`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await sampleAccount(page, { language: ['en', 'fr', 'es'][index], progression: [] });
    await page.addInitScript(level => localStorage.setItem('earthling-quiz-preferences', JSON.stringify({ level, continent: 'Oceania', mode: 'sprint' })), level);
    await page.goto('/');
    await expect.poll(() => page.evaluate(() => GeoWarsDB.isClaimed())).toBe(true);
    await startLauncherGame(page, game);
    for (let round = 0; round < 2; round++) {
      if (game === 'hunt') await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().huntTargetId)).not.toBeNull();
      const snapshot = await page.evaluate(({ game, level }) => {
        const target = game === 'hunt' ? countryCards.find(card => card.id === GeoWars.explorer.getState().huntTargetId) : state.currentCard;
        const eligible = card => level === 'cadet' ? card.id >= 1 && card.id <= 25 : ['easy', 'medium'].includes(card.difficulty);
        return {
          id: target.id, targetEligible: eligible(target), continent: target.continent,
          level: game === 'hunt' ? GeoWars.activities.getHuntOptions().level : state.level,
          choicesValid: game === 'hunt' || (state.choices.length === 4 && new Set(state.choices.map(card => card.id)).size === 4 && state.choices.every(eligible)),
        };
      }, { game, level });
      expect(snapshot.level).toBe(level);
      expect(snapshot.continent).toBe('Oceania');
      expect(snapshot.targetEligible).toBe(true);
      expect(snapshot.choicesValid).toBe(true);
      if (game === 'hunt') {
        await page.evaluate(id => GeoWars.explorer.submitCountry(id), snapshot.id);
        await expect(page.locator('#explorer-hunt-score')).toHaveText(String(round + 1));
        await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().huntTargetId)).not.toBe(snapshot.id);
      } else {
        if (await page.locator('#btn-show-options').isVisible()) await page.locator('#btn-show-options').click();
        const correct = await page.evaluate(() => state.choices.findIndex(card => card.id === state.currentCard.id));
        await page.locator('#choices .choice-btn').nth(correct).click();
        await page.locator('#btn-feedback-next').click();
      }
    }
    await finish(page, game);
    await page.locator(game === 'hunt' ? '#btn-explorer-hunt-again' : '#btn-again').click();
    if (game === 'hunt') await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().huntActive)).toBe(true);
    else await expect(page.locator('#game')).toBeVisible();
    expect(await page.evaluate(() => GeoWars.activities.getHuntOptions().level)).toBe(level);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

async function finish(page, game) {
  if (game === 'hunt') {
    await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().huntTargetId)).not.toBeNull();
    await expect(page.locator('body')).not.toHaveClass(/has-hunt-results/);
  }
  await page.evaluate(game => {
    if (game === 'hunt') GeoWars.explorer.endHunt(true);
    else endGame();
  }, game);
  await expect(page.locator(game === 'hunt' ? '#explorer-hunt-summary' : '#results')).toBeVisible();
}

for (const viewport of viewports) for (const game of ['hunt', 'shapes']) {
  test(`${game} ${viewport.width}x${viewport.height}: guest Easy, replay, unlock, advanced play, sign-out`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setViewportSize(viewport);
    await sampleAccount(page, { signedIn: false });
    await page.goto('/');
    await expect.poll(() => page.evaluate(() => !!GeoWars.activities)).toBe(true);
    await page.evaluate(() => GeoWarsDB.init());
    await startLauncherGame(page, game);
    expect(await page.evaluate(() => GeoWars.activities.getHuntOptions().level)).toBe('cadet');
    await expect(page.locator('#player-profile-modal')).toBeHidden();
    await finish(page, game);
    const replay = game === 'hunt' ? '#btn-explorer-hunt-again' : '#btn-again';
    await page.locator(replay).click();
    if (game === 'hunt') await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().huntActive)).toBe(true);
    else await expect(page.locator('#game')).toBeVisible();
    await finish(page, game);
    const group = page.locator(game === 'hunt' ? '#hunt-next-difficulty' : '#quiz-next-difficulty');
    await expect(group).toHaveJSProperty('hidden', false);
    const details = group.locator('..');
    if (!await details.evaluate(element => element.open)) await details.locator(':scope > summary').click();
    await group.locator('[data-next-level="expert"]').click();
    await expect(page.locator('#player-profile-modal')).toBeVisible();
    expect(await page.evaluate(() => GeoWars.activities.getHuntOptions().level)).toBe('cadet');
    await page.locator('#btn-close-player-modal').click();

    // Exercise actual local authentication integration with a stubbed provider.
    const signIn = await page.evaluate(async () => {
      const result = await GeoWarsDB.signInWithGoogle({ token: 'fixture-token', nonce: 'fixture-nonce', profileId: GeoWarsProfiles.active()?.id || null });
      dispatchEvent(new Event('geowars:auth-changed'));
      return result;
    });
    expect(signIn).toEqual({ success: true });
    await expect.poll(() => page.evaluate(() => GeoWarsGameProgression.unlocked('hunt', 'expert'))).toBe(true);
    if (!await details.evaluate(element => element.open)) await details.locator(':scope > summary').click();
    await group.locator('[data-next-level="expert"]').click();
    await page.locator(replay).click();
    expect(await page.evaluate(() => GeoWars.activities.getHuntOptions().level)).toBe('expert');
    if (game === 'hunt') await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().huntActive)).toBe(true);
    else await expect(page.locator('#game')).toBeVisible();
    await page.screenshot({ path: `test-results/unlock-${game}-${viewport.width}.png` });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await finish(page, game);
    await page.evaluate(async () => { await GeoWarsDB.ownerSignOut(); });
    await expect.poll(() => page.evaluate(() => GeoWarsDB.isClaimed())).toBe(false);
    await page.locator(replay).click();
    await expect(page.locator('#player-profile-modal')).toBeVisible();
    if (game === 'hunt') expect(await page.evaluate(() => GeoWars.explorer.getState().huntActive)).toBe(false);
    else await expect(page.locator('#results')).toBeVisible();
    expect(errors).toEqual([]);
  });
}

for (const game of ['hunt', 'shapes']) for (const level of advanced) {
  test(`${game}: signed-in ${level} starts at the chosen difficulty`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await sampleAccount(page);
    await page.goto('/');
    await expect.poll(() => page.evaluate(({ game, level }) => GeoWarsGameProgression.unlocked(game === 'hunt' ? 'hunt' : 'sprint', level), { game, level })).toBe(true);
    await startLauncherGame(page, game, level);
    const actual = await page.evaluate(game => game === 'hunt' ? GeoWars.activities.getHuntOptions().level : state.level, game);
    expect(actual).toBe(level);
    await finish(page, game);
  });
}

for (const game of ['hunt', 'shapes']) test(`${game}: saved settings survive reload and sign-out restores guest restrictions without blocking exploration`, async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await sampleAccount(page);
  await page.goto('/');
  await expect.poll(() => page.evaluate(game => GeoWarsGameProgression.unlocked(game === 'hunt' ? 'hunt' : 'sprint', 'expert'), game)).toBe(true);
  await startLauncherGame(page, game, 'expert');
  await finish(page, game);
  await page.evaluate(() => GeoWars.activities.home());
  await page.reload();
  await expect.poll(() => page.evaluate(() => GeoWarsDB.isClaimed())).toBe(true);
  await openLauncher(page);
  await page.locator('#btn-challenge-' + game).click();
  await expect(page.locator('#play-difficulty')).toHaveValue('expert');
  await page.locator('#btn-close-activity-settings').click();
  await page.evaluate(async () => { await GeoWarsDB.ownerSignOut(); });
  await page.locator('#btn-challenge-' + game).click();
  await expect(page.locator('#play-difficulty')).toHaveValue('cadet');
  await page.locator('#btn-quiz-unlock').click();
  await expect(page.locator('#player-profile-modal')).toBeVisible();
  await page.locator('#btn-close-player-modal').click();
  await page.locator('#btn-challenge-' + game).click();
  for (const level of advanced) await expect(page.locator(`#play-difficulty option[value="${level}"]`)).toBeDisabled();
  await page.locator('#btn-close-activity-settings').click();
  for (const view of ['globe', 'shapes']) {
    await page.locator(view === 'globe' ? '#btn-explore-hunt' : '#btn-explore-shapes').click();
    await expect(page.locator('body')).toHaveAttribute('data-activity', view === 'globe' ? 'hunt-explore' : 'shapes-explore');
    await expect(page.locator('#player-profile-modal')).toBeHidden();
    await openLauncher(page);
  }
});

for (const language of ['fr', 'es']) for (const viewport of viewports) test(`${language} ${viewport.width}: shared unlock notice and sign-in action`, async ({ page }) => {
  await page.setViewportSize(viewport);
  await sampleAccount(page, { language, signedIn: false });
  await page.goto('/');
  await openLauncher(page);
  if (viewport.width >= 960) await page.locator('#btn-challenge-hunt').click();
  else await page.locator('#btn-home-difficulty').click();
  const notice = page.locator('#quiz-unlock-notice');
  await expect(notice).toBeVisible();
  const expected = await page.evaluate(language => (language === 'fr' ? EarthlingFrench : EarthlingSpanish)['Sign in for free to play Medium and Auto. Earn Hard and Expert as you play.'], language);
  await expect(notice.locator('p')).toHaveText(expected);
  const freeButton = await page.evaluate(language => (language === 'fr' ? EarthlingFrench : EarthlingSpanish)['Sign in free'], language);
  await expect(page.locator('#btn-quiz-unlock')).toHaveText(freeButton);
  await page.screenshot({ path: `test-results/unlock-settings-${language}-${viewport.width}.png` });
  expect(await page.locator('#activity-settings-dialog').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.locator('#btn-quiz-unlock').click();
  await expect(page.locator('#activity-settings-dialog')).toBeHidden();
  await expect(page.locator('#player-profile-modal')).toBeVisible();
  const freeNote = await page.evaluate(language => (language === 'fr' ? EarthlingFrench : EarthlingSpanish)['Your account is free. Save your progress across devices.'], language);
  await expect(page.locator('#player-free-account-note')).toHaveText(freeNote);
});
