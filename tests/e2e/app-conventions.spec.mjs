import { test, expect } from '@playwright/test';

test.use({ isMobile: true, hasTouch: true, reducedMotion: 'reduce' });

for (const viewport of [{width:320,height:568}, {width:390,height:844}, {width:844,height:390}, {width:1280,height:800}]) {
  test(`${viewport.width}: branding, settings, account and daily navigation stay consistent`, async ({page}) => {
    test.setTimeout(60_000);
    await page.setViewportSize(viewport);
    await page.route(/^https:\/\//, route => route.abort());
    await page.goto('/');
    const phone = viewport.width < 960;
    const brand = page.locator('#btn-explorer-home');
    const nav = page.locator('.atlas-primary-nav');
    const account = page.locator('#atlas-utility-menu > summary');
    await expect(brand).toBeVisible();
    await expect(brand.locator('.earthling-brand')).toHaveText('earthling game');
    for (const id of ['btn-mode-explore','btn-mode-challenge','btn-open-worldle']) await expect(page.locator('#'+id)).toBeVisible();
    const rectangles = await page.locator('#btn-explorer-home, .atlas-primary-nav button, #btn-home-leaderboard, #atlas-utility-menu > summary').evaluateAll(elements => elements.filter(e=>e.checkVisibility()).map(e=>e.getBoundingClientRect().toJSON()));
    for (let i=0;i<rectangles.length;i++) for(let j=i+1;j<rectangles.length;j++) {
      const a=rectangles[i], b=rectangles[j];
      expect(Math.min(a.right,b.right)-Math.max(a.left,b.left) <= 1 || Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top) <= 1).toBe(true);
    }
    await page.locator('#btn-mode-explore').click();
    await page.locator('#btn-atlas-shapes').click();
    await expect(page.locator('#btn-atlas-shapes')).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('#atlas-shape-art svg')).toBeVisible();
    if (phone) {
      await expect(page.locator('#explorer-country-population')).toBeHidden();
      await page.locator('#country-sheet-toggle').click();
      await expect(page.locator('#explorer-country-population')).toBeVisible();
      await page.locator('#country-sheet-toggle').click();
      await expect(page.locator('#explorer-country-population')).toBeHidden();
    }
    await page.screenshot({path:`test-results/conventions-shapes-${viewport.width}.png`,scale:'css'});
    await page.locator('#btn-open-worldle').click();
    await expect(page.locator('#worldle-title')).toBeVisible();
    await expect(page.locator('#btn-open-worldle')).toHaveAttribute('aria-pressed','true');
    await expect(brand).toBeVisible();
    await page.locator('#btn-worldle-stats').click();
    await expect(page.locator('#worldle-modal')).toBeVisible();
    await page.locator('#btn-worldle-modal-close').click();
    await account.click();
    await expect(page.locator('#atlas-utility-panel')).toBeVisible();
    await page.locator('#btn-menu-signup').click();
    await expect(page.locator('#player-profile-modal')).toBeVisible();
    await expect(page.locator('#player-profile-title')).toHaveText('Create free account');
    await page.locator('#btn-close-player-modal').click();
    await page.locator('#app-settings > summary').click();
    const sound = page.locator('#btn-sound-effects');
    const wasEnabled = await sound.getAttribute('aria-checked');
    await sound.click();
    await expect(sound).toHaveAttribute('aria-checked',wasEnabled==='true'?'false':'true');
    await page.locator('#settings-close').click();
    if (!await page.locator('#atlas-utility-menu').evaluate(e=>e.open)) await account.click();
    await page.locator('#atlas-utility-panel [data-leaderboard-open]').click();
    await expect(page.locator('#leaderboard-dialog')).toBeVisible();
    await page.locator('#leaderboard-close').click();
    if (await page.locator('#atlas-utility-menu').evaluate(e=>e.open)) await page.locator('#btn-close-player-panel').click();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await expect(nav).toBeVisible();
  });

  test(`${viewport.width}: game cancellation, replay results and hunt exits stay reachable`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize(viewport);
    await page.route(/^https:\/\//, route => route.abort());
    await page.goto('/');
    const phone = viewport.width < 960;
    const brand = page.locator('#btn-explorer-home');
    const nav = page.locator('.atlas-primary-nav');
    await brand.click();
    await expect(page.locator('body')).toHaveAttribute('data-activity','home');
    if (phone) {
      await page.locator('#btn-home-difficulty').click();
      await page.locator('#activity-settings-dialog [data-level="cadet"]').click();
    }
    await page.locator('#btn-challenge-shapes').click();
    if (!phone) {
      await page.locator('#play-difficulty').selectOption('cadet');
      await page.locator('#btn-activity-start').click();
    }
    await expect(page.locator('#game')).toBeVisible();
    await expect(page.locator('#btn-game-home')).toBeVisible();
    await expect(page.locator('#btn-game-home .earthling-brand')).toHaveText('earthling game');
    expect(await page.locator('.earthling-brand').evaluateAll(elements=>elements.filter(e=>e.checkVisibility()).length)).toBe(1);
    await page.screenshot({path:`test-results/conventions-quiz-${viewport.width}.png`,scale:'css'});
    await page.locator('#btn-game-home').click();
    await expect(page.locator('#quit-confirm')).toBeVisible();
    await page.locator('#btn-quit-no').click();
    await expect(page.locator('#game')).toBeVisible();
    await page.evaluate(()=>endGame());
    await expect(page.locator('#results')).toBeVisible();
    await expect(brand).toBeVisible();
    await expect(page.locator('#btn-home')).toHaveText('Back to Quiz');
    await page.screenshot({path:`test-results/conventions-results-${viewport.width}.png`,scale:'css'});
    await brand.click();
    await expect(page.locator('body')).toHaveAttribute('data-activity','home');
    await page.locator('#btn-challenge-hunt').click();
    if (!phone) await page.locator('#btn-activity-start').click();
    await expect.poll(()=>page.evaluate(()=>GeoWars.explorer.getState().huntActive)).toBe(true);
    await expect(brand).toBeVisible();
    await brand.click();
    await expect(page.locator('#hunt-switch-confirm')).toBeVisible();
    await page.locator('#btn-hunt-switch-no').click();
    expect(await page.evaluate(()=>GeoWars.explorer.getState().huntActive)).toBe(true);
    await page.evaluate(()=>GeoWars.explorer.endHunt(true));
    await expect(page.locator('#btn-explorer-hunt-free')).toHaveText('Back to Quiz');
    await page.locator('#btn-explorer-hunt-free').click();
    await expect(page.locator('body')).toHaveAttribute('data-activity','home');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await expect(nav).toBeVisible();
  });
}
