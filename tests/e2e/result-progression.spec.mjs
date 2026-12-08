import { test, expect } from '@playwright/test';
import { sampleAccount } from './helpers/santa-account.mjs';
import { startLauncherGame } from './helpers/navigation.mjs';

test.use({ hasTouch: true, reducedMotion: 'reduce' });
const viewports = [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1440, height: 900 }];
const modeFor = game => game === 'hunt' ? 'hunt' : 'sprint';
const panelFor = game => game === 'hunt' ? '#hunt-result-progression' : '#quiz-result-progression';
const replayFor = game => game === 'hunt' ? '#btn-explorer-hunt-again' : '#btn-again';

async function finish(page, game, level, qualifying = true) {
  if (game === 'hunt') {
    await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().huntActive)).toBe(true);
    await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().huntTargetId)).not.toBeNull();
    await expect(page.locator('body')).not.toHaveClass(/has-hunt-results/);
    if (qualifying) for (let i = 0; i < (level === 'explorer' ? 4 : 5); i++) {
      await page.evaluate(() => GeoWars.explorer.submitCountry(GeoWars.explorer.getState().huntTargetId));
      await page.clock.fastForward(1601);
    }
    await page.clock.fastForward(61000);
    await page.clock.runFor(50);
  } else {
    await page.evaluate(({ level, qualifying }) => {
      state.score = qualifying ? level === 'explorer' ? 5 : 25 : 0;
      state.correct = qualifying ? 5 : 0; state.total = 6; state.timeLeft = 0; endGame();
    }, { level, qualifying });
    await page.clock.runFor(850);
  }
  await expect(page.locator(panelFor(game))).toBeVisible();
  if (await page.evaluate(() => matchMedia('(max-width: 767px), (max-width: 960px) and (max-height: 500px) and (pointer: coarse)').matches)) {
    await expect(page.locator('#btn-mode-challenge')).toBeInViewport();
  }
  const heading = game === 'hunt' ? 'Country Hunt' : 'Shape Quiz';
  await expect(page.locator(game === 'hunt' ? '#explorer-hunt-summary-title' : '#results-title')).toHaveText(await page.evaluate(heading => EarthlingI18n.text(heading), heading));
  await expect(page.locator(game === 'hunt' ? '#hunt-result-details' : '#quiz-result-details')).not.toHaveAttribute('open', '');
}

async function setup(page, { game, viewport, language = 'en', target = 'earthling', signedIn = true }) {
  await page.setViewportSize(viewport);
  const runs = [], mode = modeFor(game);
  if (signedIn) {
    for (const level of ['explorer', ...(target === 'expert' ? ['earthling'] : [])]) {
      const count = level === 'explorer' && target === 'expert' ? 3 : 2;
      for (let i = 0; i < count; i++) runs.push({
        id: '44444444-1111-4111-8111-' + String(runs.length + 1).padStart(12, '0'),
        mode, level, score: mode === 'hunt' ? 5 : 30, correct: 5, total: 6, duration: 60
      });
    }
  }
  await sampleAccount(page, { progression: runs, signedIn, language });
  await page.clock.install();
  const errors = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => !!GeoWars.activities)).toBe(true);
  await page.evaluate(async () => { await GeoWarsDB.init(); await GeoWarsGameProgression.sync(); });
  return errors;
}

const cases = viewports.flatMap(viewport => ['hunt', 'shapes'].flatMap(game => ['earthling', 'expert'].map(target => ({ viewport, game, target, language: 'en' }))));
for (const language of ['fr', 'es']) for (const viewport of viewports.slice(0, 2)) for (const game of ['hunt', 'shapes']) {
  cases.push({ viewport, game, target: language === 'fr' ? 'earthling' : 'expert', language });
}
for (const options of cases) test(`${options.language} ${options.game} ${options.viewport.width}: visible progress and ${options.target} celebration launches earned level`, async ({ page }) => {
  const { game, target, language, viewport } = options;
  const errors = await setup(page, options);
  const source = target === 'earthling' ? 'explorer' : 'earthling';
  await page.evaluate(level => selectLevelOption(document.querySelector(`[data-level="${level}"]`)), source);
  await startLauncherGame(page, game);
  await finish(page, game, source, false);
  const panel = page.locator(panelFor(game));
  const progress = target === 'earthling' ? 'Unlock Hard: {count}/3 games' : 'Unlock Expert: {count}/3 games';
  const translate = value => page.evaluate(value => EarthlingI18n.text(value), value);
  await expect(panel).toContainText((await translate(progress)).replace('{count}', '2'));
  await expect(panel.locator('h3')).toHaveCount(0);
  await page.mouse.move(0, 0);
  const replayBackground = await page.locator(replayFor(game)).evaluate(el => getComputedStyle(el).backgroundColor);
  await page.locator(replayFor(game)).click();
  await finish(page, game, source);
  await expect(panel.locator('strong')).toHaveText(await translate(target === 'earthling' ? 'Hard unlocked!' : 'Expert unlocked!'));
  const play = panel.locator('.result-unlock-play');
  await expect(play).toHaveText(await translate(target === 'earthling' ? 'Play Hard' : 'Play Expert'));
  await page.mouse.move(0, 0);
  expect(await play.evaluate(el => getComputedStyle(el).backgroundColor)).toBe(replayBackground);
  expect(await page.locator(replayFor(game)).evaluate(el => getComputedStyle(el).backgroundColor)).not.toBe(replayBackground);
  expect(await panel.evaluate(el => !el.closest('details') && el.scrollWidth <= el.clientWidth)).toBe(true);
  if (viewport.height === 390) expect(await page.evaluate(game => {
    const replay = document.getElementById(game === 'hunt' ? 'btn-explorer-hunt-again' : 'btn-again').getBoundingClientRect();
    const navigation = document.getElementById('btn-mode-challenge').closest('nav').getBoundingClientRect();
    return replay.bottom <= navigation.top;
  }, game)).toBe(true);
  await page.screenshot({ path: `test-results/result-${language}-${game}-${target}-${viewport.width}.png` });
  await play.click();
  expect(await page.evaluate(() => GeoWars.activities.getHuntOptions().level)).toBe(target);
  if (game === 'hunt') await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().huntActive)).toBe(true);
  else await expect(page.locator('#game')).toBeVisible();
  expect(await page.evaluate(mode => GeoWarsGameProgression.earnedLevel(mode), modeFor(game))).toBeNull();
  expect(errors).toEqual([]);
});

for (const viewport of viewports) for (const game of ['hunt', 'shapes']) test(`${game} ${viewport.width}: guest sign-in restores Medium setup after reload`, async ({ page }) => {
  const language = viewport.width === 390 ? 'fr' : viewport.width === 844 ? 'es' : 'en';
  const errors = await setup(page, { viewport, game, signedIn: false, language });
  await startLauncherGame(page, game);
  await finish(page, game, 'cadet', false);
  const panel = page.locator(panelFor(game));
  await expect(panel).toContainText(await page.evaluate(() => EarthlingI18n.text('Sign in free to play Medium and Auto.')));
  await page.screenshot({ path: `test-results/result-guest-${game}-${viewport.width}.png` });
  await page.locator(game === 'hunt' ? '#explorer-hunt-summary > [data-leaderboard-open]' : '#results [data-leaderboard-open]').click();
  await expect(page.locator('#leaderboard-dialog')).toBeVisible();
  await page.locator('#leaderboard-close').click();
  // Stub only the provider UI; execute the app's real Google callback and reload.
  await page.evaluate(() => {
    window.EarthlingGoogleSignIn = {
      cancel() {},
      async render(container, { onResult }) {
        const button = document.createElement('button'); button.textContent = 'Fixture account';
        button.addEventListener('click', async () => onResult(await GeoWarsDB.signInWithGoogle({ token: 'fixture', nonce: 'fixture', profileId: GeoWarsProfiles.active()?.id || null })));
        container.replaceChildren(button); return { success: true };
      }
    };
  });
  await panel.locator('.result-sign-in').click();
  await expect(page.locator('#player-profile-modal')).toBeVisible();
  await page.getByRole('button', { name: 'Fixture account', exact: true }).click();
  const dialog = page.locator('#activity-settings-dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('data-game-mode', modeFor(game));
  await expect(page.locator('#play-difficulty')).toHaveValue('explorer');
  expect(await page.evaluate(() => sessionStorage.getItem('earthling-game-sign-in'))).toBeNull();
  await page.locator('#btn-activity-start').click();
  if (game === 'hunt') await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().huntActive)).toBe(true);
  else await expect(page.locator('#game')).toBeVisible();
  expect(errors).toEqual([]);
});

for (const game of ['hunt', 'shapes']) test(`${game}: Auto results show the relevant achievement goal`, async ({ page }) => {
  await setup(page, { game, viewport: viewports[0] });
  await page.evaluate(() => selectLevelOption(document.querySelector('[data-level="adaptive"]')));
  await startLauncherGame(page, game);
  await finish(page, game, 'adaptive');
  await expect(page.locator(panelFor(game))).toContainText('Auto: 5+ Medium-or-harder correct, 80% accuracy in 60s');
  await expect(page.locator(panelFor(game))).not.toContainText("Doesn't earn unlocks");
  await expect(page.locator(panelFor(game) + ' .result-unlock-play')).toHaveCount(0);
  expect(await page.evaluate(mode => GeoWarsGameProgression.summary(mode).medium, modeFor(game))).toBe(2);
});

test('cancelled sign-in discards the navigation intent', async ({ page }) => {
  await setup(page, { game: 'hunt', viewport: viewports[0], signedIn: false });
  await page.evaluate(() => GeoWars.gameAccess.signIn('hunt', 'expert'));
  await expect(page.locator('#player-profile-modal')).toBeVisible();
  await page.locator('#btn-close-player-modal').click();
  expect(await page.evaluate(() => sessionStorage.getItem('earthling-game-sign-in'))).toBeNull();
});

for (const level of ['adaptive', 'expert']) test(`sign-in return keeps ${level} intent and rechecks its lock`, async ({ page }) => {
  await setup(page, { game: 'hunt', viewport: viewports[0], signedIn: false });
  await page.evaluate(async level => {
    document.querySelector('[data-continent="Europe"]').click();
    GeoWars.gameAccess.signIn('hunt', level);
    await GeoWarsDB.signInWithGoogle({ token: 'fixture', nonce: 'fixture', profileId: GeoWarsProfiles.active()?.id || null });
  }, level);
  await page.reload();
  await expect(page.locator('#activity-settings-dialog')).toBeVisible();
  await expect(page.locator('#activity-settings-dialog')).toHaveAttribute('data-game-mode', 'hunt');
  if (level === 'adaptive') {
    await expect(page.locator('#play-difficulty')).toHaveValue(level);
    await expect(page.locator('#play-region')).toHaveValue('Europe');
  } else {
    await expect(page.locator('#activity-settings-dialog')).toHaveAttribute('data-section', 'difficulty');
    await expect(page.locator('#activity-settings-dialog [data-level="expert"]')).toHaveAttribute('data-game-locked', 'true');
  }
  expect(await page.evaluate(() => GeoWars.explorer.getState().huntActive)).toBe(false);
});

for (const value of ['expired', 'malformed']) test(`${value} sign-in return cannot navigate`, async ({ page }) => {
  await setup(page, { game: 'hunt', viewport: viewports[0] });
  await page.evaluate(value => sessionStorage.setItem('earthling-game-sign-in', value === 'malformed' ? '{' : JSON.stringify({
    mode: 'hunt', level: 'explorer', region: 'all', createdAt: Date.now() - 31 * 60 * 1000
  })), value);
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!GeoWars.activities)).toBe(true);
  await expect(page.locator('#activity-settings-dialog')).toBeHidden();
  expect(await page.evaluate(() => sessionStorage.getItem('earthling-game-sign-in'))).toBeNull();
});
