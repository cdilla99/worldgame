import { openLauncher, startLauncherGame } from './helpers/navigation.mjs';
import { expect, test } from '@playwright/test';

test.use({ hasTouch: true, reducedMotion: 'no-preference' });
test.beforeEach(async ({ page }) => {
  await page.route(/^https:\/\//, route => route.abort());
  await page.goto('/');
  await page.evaluate(() => {
    window.feedbackCalls = [];
    for (const name of ['playCorrect', 'playWrong', 'playGameEnd', 'playAnthem', 'playSpeedBonus']) {
      const original = AudioEngine[name];
      AudioEngine[name] = function (...args) {
        feedbackCalls.push(name);
        return original.apply(this, args);
      };
    }
  });
});

for (const viewport of [{ width: 320, height: 568 }, { width: 844, height: 390 }]) {
  test(`${viewport.width}: both games give one answer cue, pulse the real score and finish cleanly`, async ({ page, browserName }) => {
    await page.setViewportSize(viewport);
    await startLauncherGame(page, 'shapes');
    await expect(page.locator('#silhouette-img')).toBeVisible();
    const quiz = await page.evaluate(() => {
      feedbackCalls.length = 0;
      state.streak = 3;
      handleAnswer(true, null, 1);
      return { score: state.score, shown: Number(document.getElementById('score-display').textContent), pulses: document.getElementById('score-display').getAnimations().length, calls: [...feedbackCalls] };
    });
    expect(quiz.shown).toBe(quiz.score);
    expect(quiz.pulses).toBe(1);
    expect(quiz.calls).toEqual(['playCorrect']);
    await expect(page.locator('#score-display')).toHaveAccessibleName(`Current score: ${quiz.score}`);
    await expect(page.locator('#feedback')).toHaveClass(/feedback-correct/);
    await page.evaluate(() => { feedbackCalls.length = 0; endGame(); });
    await expect(page.locator('#results')).toBeVisible();
    expect(await page.evaluate(() => feedbackCalls)).toEqual(['playGameEnd']);
    await expect(page.locator('#btn-again')).toBeVisible();
    await page.screenshot({ path: `test-results/feedback-quiz-${browserName}-${viewport.width}.png` });
    await page.locator('#btn-home').click();

    await startLauncherGame(page, 'hunt');
    await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().huntTargetId)).not.toBeNull();
    const hunt = await page.evaluate(() => {
      feedbackCalls.length = 0;
      GeoWars.explorer.submitCountry(GeoWars.explorer.getState().huntTargetId);
      return { score: document.getElementById('explorer-hunt-score').textContent, pulses: document.getElementById('explorer-hunt-score').getAnimations().length, calls: [...feedbackCalls] };
    });
    expect(hunt.score).toBe('1');
    expect(hunt.pulses).toBe(1);
    expect(hunt.calls).toEqual(['playCorrect']);
    expect(await page.locator('.particle').count()).toBe(0);
    await expect(page.locator('#explorer-hunt-feedback')).toHaveClass(/is-correct/);
    await page.screenshot({ path: `test-results/feedback-hunt-${browserName}-${viewport.width}.png` });
    await page.evaluate(() => { feedbackCalls.length = 0; GeoWars.explorer.endHunt(true); });
    await expect(page.locator('#explorer-hunt-summary')).toBeVisible();
    expect(await page.locator('#explorer-hunt-final-score').evaluate(el => getComputedStyle(el).display)).toBe('inline-block');
    expect(await page.evaluate(() => feedbackCalls)).toEqual(['playGameEnd']);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.locator('#btn-explorer-hunt-again')).toBeInViewport({ ratio: 1 });
  });
}

test('typed answers produce one cue without a second submit sound', async ({ page }) => {
  await page.locator('#btn-challenge-shapes').click();

  await page.locator('#play-difficulty').selectOption('cadet');
  await page.locator('#btn-activity-start').click();
  await expect(page.locator('#silhouette-img')).toBeVisible();
  // Use the existing typed-answer path even when this difficulty starts with choices.
  const result = await page.evaluate(() => {
    let submits = 0;
    AudioEngine.playSubmitClick = () => submits++;
    feedbackCalls.length = 0;
    document.getElementById('answer-input').value = state.currentCard.name;
    submitTypedAnswer();
    return { submits, calls: [...feedbackCalls], correct: state.correct };
  });
  expect(result.submits).toBe(0);
  expect(result.calls).toEqual(['playCorrect']);
  expect(result.correct).toBe(1);
});

test('reduced motion keeps scores immediate; muted feedback creates no sound', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await startLauncherGame(page, 'shapes');
  await expect(page.locator('#silhouette-img')).toBeVisible();
  const result = await page.evaluate(() => {
    AudioEngine.setEnabled(false);
    const Context = window.AudioContext || window.webkitAudioContext;
    let starts = 0;
    if (Context) {
      const create = Context.prototype.createOscillator;
      Context.prototype.createOscillator = function (...args) { starts++; return create.apply(this, args); };
    }
    handleAnswer(false, null, 1);
    const wrongScore = state.score;
    state.answered = false;
    handleAnswer(true, null, 1);
    const element = document.getElementById('score-display');
    return { starts, wrongScore, score: state.score, shown: Number(element.textContent), animations: element.getAnimations().length };
  });
  expect(result.starts).toBe(0);
  expect(result.wrongScore).toBe(0);
  expect(result.shown).toBe(result.score);
  expect(result.animations).toBe(0);
});
