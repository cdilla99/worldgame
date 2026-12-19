import { openLauncher, startLauncherGame } from './helpers/navigation.mjs';
import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });
test.beforeEach(async ({ page }) => {
  await page.route(/^https:\/\//, route => route.abort());
  await page.addInitScript(() => {
    window.soundStarts = 0;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const create = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function (...args) {
      const oscillator = create.apply(this, args);
      const start = oscillator.start;
      oscillator.start = function (...values) { window.soundStarts++; return start.apply(this, values); };
      return oscillator;
    };
  });
});

test('desktop home is silent until activation and gives one cue per keyboard or pointer action', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const music = [];
  await page.route('**/sounds/**', route => { music.push(route.request().url()); return route.abort(); });
  await page.goto('/');
  test.skip(!await page.evaluate(() => !!(window.AudioContext || window.webkitAudioContext)), 'This browser build does not expose Web Audio; fallback navigation is tested separately.');
  await page.waitForLoadState('networkidle');
  expect(await page.evaluate(() => soundStarts)).toBe(0);
  await page.locator('#btn-mode-challenge').hover();
  expect(await page.evaluate(() => soundStarts)).toBe(0);
  await page.locator('#btn-mode-challenge').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('body')).toHaveAttribute('data-activity', 'home');
  expect(await page.evaluate(() => soundStarts)).toBe(0);
  await page.locator('#btn-challenge-shapes').click();
  await expect(page.locator('#activity-settings-dialog')).toBeVisible();
  await expect.poll(() => page.evaluate(() => soundStarts)).toBe(1);
  await page.locator('#btn-close-activity-settings').click();
  await expect.poll(() => page.evaluate(() => soundStarts)).toBe(2);
  await page.locator('#btn-mode-explore').click();
  await expect.poll(() => page.evaluate(() => soundStarts)).toBe(3);
  await expect.poll(() => music.length).toBeGreaterThan(0);
  expect(music.every(url => /\/sounds\/Soup(?:%20| )[123]\.ogg$/.test(url))).toBe(true);
});

test('sound-effects preference persists and is shared with the game mute control', async ({ page }) => {
  await page.goto('/');
  const supportsAudio = await page.evaluate(() => !!(window.AudioContext || window.webkitAudioContext));
  await page.locator('#app-settings > summary').click();
  const effects = page.getByRole('switch', { name: 'Sound effects', exact: true });
  await expect(effects).toHaveAttribute('aria-checked', 'true');
  await effects.click();
  await expect(effects).toHaveAttribute('aria-checked', 'false');
  const before = await page.evaluate(() => soundStarts);
  await page.locator('#settings-close').click();
  await page.evaluate(() => GeoWars.activities.openSettings('difficulty'));
  expect(await page.evaluate(() => soundStarts)).toBe(before);
  await page.reload();
  expect(await page.evaluate(() => soundStarts)).toBe(0);
  await startLauncherGame(page, 'shapes');
  expect(await page.evaluate(() => soundStarts)).toBe(0);
  const mute = page.locator('#btn-mute');
  const phone = await page.evaluate(() => matchMedia('(max-width: 767px), (max-width: 960px) and (max-height: 500px) and (pointer: coarse)').matches);
  await expect(mute).toHaveAttribute('aria-label', 'Enable sound effects');
  if (phone) {
    await expect(mute).toBeHidden();
    expect(await page.evaluate(() => AudioEngine.isEnabled())).toBe(false);
  } else {
    await expect(mute).toHaveAccessibleName('Enable sound effects');
    await mute.click();
    expect(await page.evaluate(() => soundStarts)).toBe(supportsAudio ? 1 : 0);
    await expect(mute).toHaveAccessibleName('Mute sound effects');
  }
  await page.evaluate(() => endGame());
  await page.locator('#btn-home').click();
  await page.locator('#app-settings > summary').click();
  if (phone) {
    await expect(effects).toHaveAttribute('aria-checked', 'false');
    await effects.click();
    expect(await page.evaluate(() => soundStarts)).toBe(supportsAudio ? 1 : 0);
    await expect(mute).toHaveAttribute('aria-label', 'Mute sound effects');
  }
  await expect(effects).toHaveAttribute('aria-checked', 'true');

});

test('navigation works when Web Audio is unavailable', async ({ page }) => {
  await page.addInitScript(() => { window.AudioContext = undefined; window.webkitAudioContext = undefined; });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await page.evaluate(() => GeoWars.activities.openSettings('region'));
  await expect(page.locator('#activity-settings-dialog')).toBeVisible();
  await page.locator('#btn-close-activity-settings').click();
  await page.locator('#btn-open-worldle').click();
  await expect(page.locator('#worldle-screen')).toBeVisible();
  expect(errors).toEqual([]);
});
