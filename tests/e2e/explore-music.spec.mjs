import { test, expect } from '@playwright/test';

test.use({ hasTouch: true, reducedMotion: 'reduce' });
for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1440, height: 900 }]) {
  test(`${viewport.width}: Explore loops Soup, keeps the track between views, respects mute and stops on exit`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.route(/^https:\/\//, route => route.abort());
    await page.addInitScript(() => {
      window.exploreAudio = [];
      window.Audio = class {
        paused = true;
        currentTime = 0;
        constructor(src) { this.src = src; exploreAudio.push(this); }
        addEventListener() {}
        load() {}
        pause() { this.paused = true; }
        play() { this.paused = false; return Promise.resolve(); }
      };
    });
    await page.goto('/');
    expect(await page.evaluate(() => exploreAudio.length)).toBe(0);
    await page.locator('#btn-mode-explore').click();
    expect(await page.evaluate(() => exploreAudio.length)).toBe(1);
    const first = await page.evaluate(() => ({ src: exploreAudio[0].src, loop: exploreAudio[0].loop, playing: BackgroundMusic.isPlaying() }));
    expect(first.src).toMatch(/Soup%20[123]\.ogg$/);
    expect(first.loop).toBe(true);
    expect(first.playing).toBe(true);
    await page.locator('#btn-atlas-shapes').click();
    expect(await page.evaluate(() => exploreAudio.length)).toBe(1);
    await page.locator('#app-settings > summary').click();
    await page.locator('#btn-explorer-music').click();
    await expect(page.locator('#btn-explorer-music')).toHaveAttribute('aria-checked', 'false');
    await page.locator('#settings-close').click();
    await page.locator('#btn-mode-explore').click();
    expect(await page.evaluate(() => BackgroundMusic.isMuted())).toBe(true);
    expect(await page.evaluate(() => exploreAudio.length)).toBe(1);
    await page.locator('#app-settings > summary').click();
    await page.locator('#btn-explorer-music').click();
    await expect(page.locator('#btn-explorer-music')).toHaveAttribute('aria-checked', 'true');
    await page.locator('#settings-close').click();
    await page.locator('#btn-open-worldle').click();
    expect(await page.evaluate(() => BackgroundMusic.isPlaying())).toBe(false);
    await page.locator('#btn-mode-explore').click();
    expect(await page.evaluate(() => exploreAudio.length)).toBe(2);
    expect(await page.evaluate(() => exploreAudio[1].src)).not.toBe(first.src);
    await page.locator('#btn-mode-challenge').click();
    expect(await page.evaluate(() => BackgroundMusic.isPlaying())).toBe(false);
    await page.locator('#btn-mode-explore').click();
    await page.evaluate(() => GeoWars.explorer.selectCountry(2002));
    await expect(page.locator('#explorer-country-fact')).toBeHidden();
    await expect(page.locator('#explorer-santa-visit')).not.toContainText('Unlike the South Pole');
  });
}

test('Explore starts a real bundled Soup file on activation', async ({ page }) => {
  await page.route(/^https:\/\//, route => route.abort());
  await page.goto('/');
  await page.locator('#btn-mode-explore').click();
  await expect.poll(() => page.evaluate(() => BackgroundMusic.isPlaying())).toBe(true);
  await page.locator('#btn-open-worldle').click();
  await expect.poll(() => page.evaluate(() => BackgroundMusic.isPlaying())).toBe(false);
});
