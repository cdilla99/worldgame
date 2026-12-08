import { test, expect } from '@playwright/test';
import { createLocalReviewServer } from '../../scripts/local-review/server.mjs';

let review;
test.beforeAll(async () => { review = await createLocalReviewServer({ port: 0 }); });
test.afterAll(async () => { await review.close(); });
const app = page => page.frameLocator('#game-preview');

async function open(page) {
  const external = [];
  // If browser policy ever regresses, intercept rather than contact production.
  await page.context().route('**/*', route => {
    const url = new URL(route.request().url());
    // Serve a test image for the explicitly permitted public flag host; tests
    // still make no external requests.
    if (url.origin === 'https://flagcdn.com' && route.request().resourceType() === 'image') {
      return route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="40"><rect width="60" height="40" fill="red"/><rect x="20" width="20" height="40" fill="white"/></svg>' });
    }
    if (url.origin !== review.url) { external.push(url.origin); return route.abort(); }
    return route.continue();
  });
  await page.goto(review.url);
  await expect(page.locator('#status')).toContainText('Ready');
  return external;
}

async function scenario(page, value, game = 'sprint') {
  await page.locator('#game').selectOption(game);
  await page.locator('#scenario').selectOption(value);
  await expect(page.locator('#status')).toContainText('Ready');
}

for (const game of ['sprint', 'hunt']) test(`${game}: guest, seeded progress, unlock samples, resizing and language`, async ({ page }) => {
  const external = await open(page);
  await scenario(page, 'near-hard', game);
  const frame = page.frames().find(frame => frame.url().includes('/play.html'));
  expect(await frame.evaluate(game => GeoWarsGameProgression.summary(game).medium, game)).toBe(2);
  expect(await frame.evaluate(game => GeoWarsGameProgression.unlocked(game, 'earthling'), game)).toBe(false);
  expect(await frame.evaluate(game => GeoWarsGameProgression.summary(game === 'hunt' ? 'sprint' : 'hunt').medium, game)).toBe(0);
  const session = new URL(frame.url()).searchParams.get('session');
  await page.locator('#screen').selectOption('844x390');
  expect(new URL(frame.url()).searchParams.get('session')).toBe(session);
  await scenario(page, 'hard-unlocked', game);
  const result = app(page).locator(game === 'hunt' ? '#hunt-result-progression' : '#quiz-result-progression');
  await expect(result).toContainText('Hard unlocked!');
  await expect(result.locator('.result-unlock-play')).toHaveText('Play Hard');
  await result.locator('.result-unlock-play').click();
  if (game === 'hunt') await expect(app(page).locator('#explorer-hunt-summary')).toBeHidden();
  else await expect(app(page).locator('#game')).toBeVisible();
  await scenario(page, 'expert-unlocked', game);
  await expect(result).toContainText('Expert unlocked!');
  await page.locator('#language').selectOption('fr');
  await expect(page.locator('#status')).toContainText('Ready');
  await expect(result).toContainText('Niveau Expert débloqué !');
  await page.locator('#language').selectOption('es');
  await expect(page.locator('#status')).toContainText('Ready');
  await expect(result).toContainText('¡Nivel Experto desbloqueado!');
  expect(external).toEqual([]);
});

test('fake sign-in survives reload, fake sign-out stays signed out, and real storage is untouched', async ({ page }) => {
  const external = await open(page);
  await page.evaluate(() => localStorage.setItem('local-review-sentinel', 'keep'));
  let frame = page.frames().find(frame => frame.url().includes('/play.html'));
  expect(await frame.evaluate(() => localStorage.getItem('local-review-sentinel'))).toBeNull();
  await frame.evaluate(() => localStorage.setItem('local-review-sentinel', 'sample'));
  expect(await page.evaluate(() => localStorage.getItem('local-review-sentinel'))).toBe('keep');
  await frame.evaluate(() => GeoWars.gameAccess.signIn('sprint', 'explorer'));
  await app(page).getByRole('button', { name: 'Use local sample account', exact: true }).click();
  await expect(app(page).locator('#play-difficulty')).toHaveValue('explorer');
  frame = page.frames().find(frame => frame.url().includes('/play.html'));
  expect(await frame.evaluate(() => GeoWarsDB.isClaimed())).toBe(true);
  await frame.evaluate(async () => { await GeoWarsDB.ownerSignOut(); location.reload(); });
  await expect(page.locator('#status')).toContainText('Guest');
  await expect.poll(() => page.frames().find(frame => frame.url().includes('/play.html'))?.evaluate(() => GeoWarsDB.isClaimed())).toBe(false);
  await scenario(page, 'new-account');
  frame = page.frames().find(frame => frame.url().includes('/play.html'));
  await frame.evaluate(async () => { await GeoWarsDB.ownerSignOut(); location.reload(); });
  await expect(page.locator('#status')).toContainText('Guest');
  await expect.poll(() => page.frames().find(frame => frame.url().includes('/play.html'))?.evaluate(() => GeoWarsDB.isClaimed())).toBe(false);
  expect(external).toEqual([]);
});

test('sync failure can recover and CSP rejects production requests before the network', async ({ page }) => {
  const external = await open(page);
  await scenario(page, 'sync-error');
  let frame = page.frames().find(frame => frame.url().includes('/play.html'));
  await frame.evaluate(() => GeoWars.activities.openSettings('difficulty', document.activeElement, 'sprint'));
  await expect(app(page).locator('#game-progression-panel')).toContainText('Progress sync unavailable');
  await page.locator('#sync-error').uncheck();
  await expect(app(page).locator('#game-progression-panel')).not.toContainText('Progress sync unavailable');
  const blocked = await frame.evaluate(async () => {
    try { await fetch('https://njlklquuzrezqheikcxp.supabase.co/rest/v1/rpc/record_usage_total', { method: 'POST', body: '{}' }); return false; }
    catch { return true; }
  });
  expect(blocked).toBe(true);
  expect(external).toEqual([]);
});

test('review displays flag images while production connections stay blocked', async ({ page }) => {
  const external = await open(page);
  const frame = page.frames().find(frame => frame.url().includes('/play.html'));
  await frame.evaluate(() => {
    GeoWars.activities.explore('globe');
    GeoWars.explorer.selectCountry(countryCards.find(card => card.name === 'Canada').id);
  });
  const flag = app(page).locator('#explorer-country-flag img');
  await expect(flag).toBeVisible();
  await expect.poll(() => flag.evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);
  await expect(app(page).locator('#explorer-country-flag .asset-flag-code')).toHaveCount(0);
  expect(external).toEqual([]);
});

test('reset discards sample progress and full-size tabs keep the same isolation', async ({ page }) => {
  const external = await open(page);
  await scenario(page, 'all-earned', 'hunt');
  let frame = page.frames().find(frame => frame.url().includes('/play.html'));
  expect(await frame.evaluate(() => GeoWarsGameProgression.unlocked('hunt', 'expert'))).toBe(true);
  expect(await frame.evaluate(() => GeoWarsGameProgression.unlocked('sprint', 'expert'))).toBe(false);
  await frame.evaluate(() => localStorage.setItem('sample-only', 'reset me'));
  const previous = frame.url();
  await page.getByRole('button', { name: 'Reset sample', exact: true }).click();
  await expect(page.locator('#status')).toContainText('Ready');
  frame = page.frames().find(frame => frame.url().includes('/play.html'));
  expect(frame.url()).not.toBe(previous);
  expect(await frame.evaluate(() => localStorage.getItem('sample-only'))).toBeNull();
  const popupPromise = page.waitForEvent('popup');
  await page.getByRole('link', { name: 'Open sample full size' }).click();
  const popup = await popupPromise;
  await popup.waitForFunction(() => window.GeoWarsDB?.isClaimed() && window.GeoWarsGameProgression?.unlocked('hunt', 'expert'));
  expect(new URL(popup.url()).origin).toBe(review.url);
  expect(await popup.evaluate(() => window.parent === window)).toBe(true);
  await popup.close();
  expect(external).toEqual([]);
});
