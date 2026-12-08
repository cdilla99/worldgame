import { expect, test } from '@playwright/test';
import { sampleAccount } from './helpers/santa-account.mjs';
import { startLauncherGame } from './helpers/navigation.mjs';

test.use({ hasTouch: true, reducedMotion: 'reduce' });
const viewports = [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1440, height: 900 }];
const locales = {
  en: { summary: 'Scoring · hints are free', free: 'Flag and region hints do not reduce points.' },
  fr: { summary: 'Points · indices gratuits', free: 'Les indices de drapeau et de région ne réduisent pas les points.' },
  es: { summary: 'Puntuación · pistas gratis', free: 'Las pistas de bandera y región no reducen los puntos.' }
};

for (const [language, copy] of Object.entries(locales)) for (const viewport of viewports) {
  test(`${language} ${viewport.width}: scores are transparent and country details remember the reader's choice`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setViewportSize(viewport);
    await sampleAccount(page, { language });
    await page.goto('/');
    const select = name => page.evaluate(name => GeoWars.explorer.selectCountry(countryCards.find(card => card.name === name).id), name);
    await select('Canada');
    const details = page.locator('#explorer-more-details');
    const phone = viewport.width < 768 || viewport.height < 500;
    const toggle = page.locator(phone ? '#country-sheet-toggle' : '#explorer-more-details > summary');
    await toggle.click();
    await expect(details).toHaveJSProperty('open', true);
    await select('Spain');
    await expect(details).toHaveJSProperty('open', true);
    await expect(page.locator('#explorer-country-fact')).toBeVisible();
    await page.evaluate(() => GeoWars.atlas.showShapes({ focus: false }));
    await page.locator('#atlas-shape-country').selectOption({ label: language === 'en' ? 'Colombia' : language === 'fr' ? 'Colombie' : 'Colombia' });
    await expect(details).toHaveJSProperty('open', true);
    await expect(page.locator('#explorer-country-fact')).toBeVisible();
    await toggle.click();
    await page.locator('#btn-atlas-shape-next').click();
    await expect(details).toHaveJSProperty('open', false);
    await page.evaluate(() => GeoWars.atlas.showGlobe({ focus: false }));
    await expect(details).toHaveJSProperty('open', false);

    await page.evaluate(() => document.querySelector('[data-level="earthling"]').click());
    await startLauncherGame(page, 'shapes');
    await expect(page.locator('#silhouette-img')).toBeVisible();
    const stars = await page.evaluate(() => state.currentCard.stars);
    await expect(page.locator('#btn-i-know .answer-path-reward strong')).toHaveText(String(stars * 3));
    await expect(page.locator('#btn-show-options .answer-path-reward strong')).toHaveText(String(stars));
    await expect(page.locator('#quiz-scoring > summary')).toHaveText(copy.summary);
    await page.screenshot({ path: `test-results/scoring-${language}-${viewport.width}-collapsed.png` });
    await page.locator('#quiz-scoring > summary').click();
    await expect(page.locator('#quiz-scoring')).toContainText(copy.free);
    await expect(page.locator('#quiz-scoring li')).toHaveCount(6);
    await page.screenshot({ path: `test-results/scoring-${language}-${viewport.width}-expanded.png` });
    await page.locator('#quiz-scoring > summary').click();
    await page.locator('#btn-show-flag').click();
    await page.locator('#btn-show-region').click();
    expect(await page.evaluate(() => state.score)).toBe(0);
    const answer = await page.evaluate(() => state.currentCard.name);
    await page.locator('#btn-i-know').click();
    await page.locator('#answer-input').fill(answer);
    await page.locator('#answer-input').press('Enter');
    expect(await page.evaluate(() => state.score)).toBe(stars * 3);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(errors).toEqual([]);
  });
}

test('direct choices and switching from typing award the documented multipliers', async ({ page }) => {
  await sampleAccount(page);
  await page.goto('/');
  await page.evaluate(() => document.querySelector('[data-level="earthling"]').click());
  await startLauncherGame(page, 'shapes');
  for (const multiplier of [1, 2]) {
    if (multiplier === 2) {
      await page.evaluate(() => { clearTimeout(state.feedbackTimeout); nextRound(); });
      await page.locator('#btn-i-know').click();
      await page.locator('#btn-bail').click();
    } else await page.locator('#btn-show-options').click();
    const round = await page.evaluate(() => ({
      score: state.score, stars: state.currentCard.stars,
      index: state.choices.findIndex(card => card.id === state.currentCard.id)
    }));
    await page.locator(`.choice-btn[data-idx="${round.index}"]`).click();
    expect(await page.evaluate(() => state.score)).toBe(round.score + round.stars * multiplier);
  }
});
