import { test, expect } from '@playwright/test';
import { sampleAccount } from './helpers/santa-account.mjs';
import { openLauncher } from './helpers/navigation.mjs';
test.use({ hasTouch: true, reducedMotion: 'reduce' });
const viewports = [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1440, height: 900 }];

async function start(page, game, level) {
  await openLauncher(page);
  const phone = await page.evaluate(() => matchMedia('(max-width: 767px), (max-width: 960px) and (max-height: 500px) and (pointer: coarse)').matches);
  if (phone) {
    await page.locator('#btn-home-difficulty').click();
    await page.locator('#progression-game').selectOption(game === 'hunt' ? 'hunt' : 'sprint');
    await page.locator(`#activity-settings-dialog [data-level="${level}"]`).click();
    await expect(page.locator('#activity-settings-dialog')).toBeHidden();
    await page.locator('#btn-challenge-' + game).click();
  } else {
    await page.locator('#btn-challenge-' + game).click();
    await page.locator('#play-difficulty').selectOption(level);
    await page.locator('#btn-activity-start').click();
  }
  if (game === 'hunt') {
    await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().huntTargetId)).not.toBeNull();
    await expect(page.locator('body')).not.toHaveClass(/has-hunt-results/);
  } else await expect(page.locator('#game')).toBeVisible();
}
async function complete(page, game, level) {
  if (game === 'hunt') {
    for (let i = 0; i < (level === 'explorer' ? 4 : 5); i++) {
      await page.evaluate(() => GeoWars.explorer.submitCountry(GeoWars.explorer.getState().huntTargetId));
      await page.clock.fastForward(1601);
    }
    await page.clock.fastForward(61000);
    await expect(page.locator('#explorer-hunt-summary')).toBeVisible();
  } else {
    // Exercise real choices and score allocation instead of inventing totals.
    for (let i = 0; i < 30; i++) {
      const done = await page.evaluate(level => level === 'explorer' ? state.correct >= 5 : state.score >= 25, level);
      if (done) break;
      await page.evaluate(() => {
        if (!document.getElementById('answer-section').classList.contains('hidden')) document.getElementById('btn-show-options').click();
        const index = state.choices.findIndex(card => card.id === state.currentCard.id);
        document.querySelector(`.choice-btn[data-idx="${index}"]`).click();
      });
      await page.clock.fastForward(3001);
    }
    await page.evaluate(() => { state.timeLeft = 1; });
    await page.clock.fastForward(61000);
    await page.clock.runFor(850);
    await expect(page.locator('#results')).toBeVisible();
  }
  await page.evaluate(() => GeoWars.activities.home());
  await expect(page.locator('body')).toHaveAttribute('data-activity', 'home');
}

for (const viewport of viewports) for (const game of ['hunt', 'shapes']) for (const target of ['earthling', 'expert']) test(`${game} ${viewport.width}: earns ${target === 'earthling' ? 'Hard' : 'Expert'}, persists, and remains private`, async ({ page }) => {
  test.setTimeout(60000);
  const mode = game === 'hunt' ? 'hunt' : 'sprint', other = game === 'hunt' ? 'sprint' : 'hunt';
  const level = target === 'earthling' ? 'explorer' : 'earthling';
  const field = target === 'earthling' ? 'medium' : 'hard';
  // Expert starts with its already-earned Medium prerequisite. Each milestone
  // below still requires three real completed rounds at the level being tested.
  const seed = target === 'expert' ? Array.from({ length: 3 }, (_, index) => ({
    id: '99999999-1111-4111-8111-' + String(index + 1).padStart(12, '0'),
    mode, level: 'explorer', score: 5, correct: 5, total: 6, duration: 60
  })) : [];
  await page.setViewportSize(viewport);
  await sampleAccount(page, { progression: seed });
  await page.clock.install();
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => GeoWarsDB.isClaimed())).toBe(true);
  await expect.poll(() => page.evaluate(({ mode, target }) => GeoWars.gameAccess.isLocked(target, mode), { mode, target })).toBe(true);
  if (target === 'expert') await expect.poll(() => page.evaluate(mode => GeoWarsGameProgression.unlocked(mode, 'earthling'), mode)).toBe(true);
  for (let count = 1; count <= 3; count++) {
    await start(page, game, level);
    await complete(page, game, level);
    await expect.poll(() => page.evaluate(({ mode, field }) => GeoWarsGameProgression.summary(mode)[field], { mode, field })).toBe(count);
    expect(await page.evaluate(({ mode, target }) => GeoWarsGameProgression.unlocked(mode, target), { mode, target })).toBe(count === 3);
  }
  expect(await page.evaluate(({ other, target }) => GeoWarsGameProgression.unlocked(other, target), { other, target })).toBe(false);
  await page.evaluate(() => { localStorage.removeItem('earthling-game-progression:' + GeoWarsDB.getPlayer().id); localStorage.removeItem('geowars-ranked-history:player:' + GeoWarsProfiles.active().id); });
  await page.reload();
  await expect.poll(() => page.evaluate(({ mode, field }) => GeoWarsGameProgression.summary(mode)[field], { mode, field })).toBe(3);
  expect(await page.evaluate(({ mode, target }) => GeoWarsGameProgression.unlocked(mode, target), { mode, target })).toBe(true);
  if (target === 'expert') expect(await page.evaluate(mode => GeoWarsGameProgression.summary(mode).title, mode)).toBe('Cartographer');
  await page.evaluate(mode => GeoWars.activities.openSettings('difficulty', document.activeElement, mode), mode);
  await page.screenshot({ path: `test-results/progression-earned-${game}-${target}-${viewport.width}.png` });
  expect(await page.locator('#activity-settings-dialog').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.locator('#btn-close-activity-settings').click();
  await page.evaluate(() => GeoWarsDB.ownerSignOut());
  expect(await page.evaluate(({ mode, target }) => GeoWarsGameProgression.unlocked(mode, target), { mode, target })).toBe(false);
});

for (const game of ['shapes', 'hunt']) for (const target of ['earthling', 'expert']) test(`${game}: consistent Auto answers unlock ${target}`, async ({ page }) => {
  test.setTimeout(60000);
  const mode = game === 'hunt' ? 'hunt' : 'sprint';
  const seed = [];
  for (const level of ['explorer', ...(target === 'expert' ? ['earthling'] : [])]) {
    const count = level === 'explorer' && target === 'expert' ? 3 : 2;
    for (let i = 0; i < count; i++) seed.push({
      id: '99999999-1111-4111-8111-' + String(seed.length + 1).padStart(12, '0'), mode, level,
      score: game === 'hunt' ? 5 : level === 'explorer' ? 5 : 25, correct: 5, total: 6, duration: 60
    });
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await sampleAccount(page, { progression: seed });
  await page.clock.install();
  await page.goto('/');
  await page.evaluate(target => {
    // Deterministic question order; answers still travel through the real game.
    GeoWarsLearning.selectAdaptiveCountry = (cards, previous, random, session) => {
      const correct = Object.values(session).reduce((sum, item) => sum + item.correct, 0);
      const difficulty = correct < 4 ? 'easy' : target === 'expert' ? 'hard' : 'medium';
      return cards.find(card => card.id !== previous && card.difficulty === difficulty) || cards[0];
    };
  }, target);
  await start(page, game, 'adaptive');
  for (let i = 0; i < 9; i++) {
    await page.evaluate(game => {
      if (game === 'hunt') GeoWars.explorer.submitCountry(GeoWars.explorer.getState().huntTargetId);
      else {
        if (!document.getElementById('answer-section').classList.contains('hidden')) document.getElementById('btn-show-options').click();
        const index = state.choices.findIndex(card => card.id === state.currentCard.id);
        document.querySelector(`.choice-btn[data-idx="${index}"]`).click();
      }
    }, game);
    if (game === 'hunt') await page.clock.fastForward(1601);
    else await page.clock.fastForward(3001);
  }
  if (game === 'hunt') await page.clock.fastForward(61000);
  else {
    await page.evaluate(() => { state.timeLeft = 1; });
    await page.clock.fastForward(61000);
  }
  await expect.poll(() => page.evaluate(({ mode, target }) => GeoWarsGameProgression.unlocked(mode, target), { mode, target })).toBe(true);
  await expect(page.locator(game === 'hunt' ? '#hunt-result-progression' : '#quiz-result-progression')).toContainText(target === 'earthling' ? 'Hard unlocked!' : 'Expert unlocked!');
});

for (const language of ['fr', 'es']) for (const viewport of viewports) test(`${language} ${viewport.width}: locked levels show translated progress and sync errors`, async ({ page }) => {
  await page.setViewportSize(viewport);
  await sampleAccount(page, { language, progression: 'empty' });
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => GeoWarsDB.isClaimed())).toBe(true);
  await page.evaluate(() => GeoWars.activities.openSettings('difficulty', document.activeElement, 'sprint'));
  const panel = page.locator('#game-progression-panel');
  const expected = await page.evaluate(language => (language === 'fr' ? EarthlingFrench : EarthlingSpanish)['Unlock Hard: {count}/3 games'].replace('{count}', '0'), language);
  await expect(panel).toContainText(expected);
  await expect(panel.locator('h3')).toHaveCount(0);
  await expect(page.locator('#activity-settings-dialog')).toHaveAccessibleName(await page.evaluate(language => (language === 'fr' ? EarthlingFrench : EarthlingSpanish)['Shape Quiz'], language));
  const hard = page.locator('#activity-settings-dialog [data-level="earthling"]');
  await expect(hard).toHaveAttribute('data-game-locked', 'true');
  await hard.click();
  await expect(page.locator('#player-profile-modal')).toBeHidden();
  await expect(panel).toBeFocused();
  await page.evaluate(async () => { window.__progressionFail = true; await GeoWarsGameProgression.sync(); });
  await expect(panel.locator('button')).toBeVisible();
  await page.screenshot({ path: `test-results/progression-locked-${language}-${viewport.width}.png` });
  expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.evaluate(() => { window.__progressionFail = false; });
  await panel.locator('button').click();
  await expect(panel.locator('button')).toHaveCount(0);
  await page.locator('#activity-settings-dialog [data-level="explorer"]').click();
  await page.evaluate(() => GeoWars.activities.openSettings('difficulty', document.activeElement, 'sprint'));
  await expect(page.locator('#auto-difficulty-help')).toBeHidden();
  await page.locator('#activity-settings-dialog [data-level="adaptive"]').click();
  await page.evaluate(() => GeoWars.activities.openSettings('difficulty', document.activeElement, 'sprint'));
  await expect(page.locator('#auto-difficulty-help')).toBeVisible();
});

for (const game of ['hunt', 'shapes']) test(`${game}: Auto starts easy again on replay, independent of saved learning`, async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await sampleAccount(page, { progression: 'empty' });
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => GeoWarsDB.isClaimed())).toBe(true);
  await page.evaluate(() => { for (const card of countryCards) GeoWarsLearning.record(card.id, true); });
  await start(page, game, 'adaptive');
  const difficulty = () => page.evaluate(game => game === 'hunt' ? countryCards.find(card => card.id === GeoWars.explorer.getState().huntTargetId)?.difficulty : state.currentCard?.difficulty, game);
  expect(await difficulty()).toBe('easy');
  await page.evaluate(game => {
    if (game === 'hunt') GeoWars.explorer.endHunt(true);
    else { for (let i = 0; i < 8; i++) state.autoSession.record(i + 1, true); endGame(); }
  }, game);
  await expect(page.locator(game === 'hunt' ? '#explorer-hunt-summary' : '#results')).toBeVisible();
  await page.locator(game === 'hunt' ? '#btn-explorer-hunt-again' : '#btn-again').click();
  if (game === 'hunt') await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().huntTargetId)).not.toBeNull();
  else await expect(page.locator('#game')).toBeVisible();
  expect(await difficulty()).toBe('easy');
  expect(await page.evaluate(() => GeoWarsGameProgression.summary('hunt').medium + GeoWarsGameProgression.summary('sprint').medium)).toBe(0);
});
