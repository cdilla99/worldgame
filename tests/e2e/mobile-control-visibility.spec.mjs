import { openExplorerSearch } from './helpers/navigation.mjs';
import { test, expect } from '@playwright/test';

test.use({ isMobile: true, hasTouch: true });

for (const viewport of [
  { width: 320, height: 568 }, { width: 390, height: 844 },
  { width: 662, height: 580 }, { width: 844, height: 390 }
]) {
  test(`${viewport.width}: Explore exposes a view toggle, one navigation and an icon-only account`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.route(/^https:\/\//, route => route.abort());
    await page.goto('/');
    await expect(page.locator('body')).toHaveAttribute('data-activity', 'hunt-explore');
    await expect(page.locator('.mobile-place-filter')).toHaveCount(0);
    await expect(page.locator('#atlas-explore-switch')).toBeVisible();
    await expect(page.locator('.explorer-place-filters')).toHaveJSProperty('hidden', false);
    await expect(page.locator('#activity-context')).toHaveJSProperty('hidden', true);
    await expect(page.locator('.activity-home-shortcuts')).toHaveJSProperty('hidden', true);
    await expect(page.locator('.player-menu-guest')).toHaveJSProperty('hidden', true);
    await expect(page.locator('.player-menu-identity')).toBeHidden();
    await expect(page.locator('#btn-header-google')).toBeHidden();
    await expect(page.locator('body > .atlas-primary-nav')).toBeVisible();

    // Older presentation rules cannot reintroduce the inactive controls.
    await page.addStyleTag({ content: `
      body.activity-navigation #activity-context { display: grid; }
      body.activity-navigation .activity-home-shortcuts { display: flex; }
      body.activity-navigation .explorer-place-filters { display: flex; }
      body.activity-navigation .player-menu-guest { display: inline; }
    ` });
    for (const selector of ['#activity-context', '.activity-home-shortcuts', '.explorer-place-filters', '.player-menu-guest']) {
      await expect(page.locator(selector)).toBeHidden();
    }
    await expect(page.locator('#explorer-country-search')).toBeHidden();
    const searchButton = page.locator('.mobile-search-toggle');
    const searchInput = page.locator('#explorer-country-search');
    const searchResults = page.locator('#explorer-search-results');
    const buttonBefore = await searchButton.boundingBox();
    const globeBefore = await page.locator('#explorer-globe-canvas').boundingBox();
    await searchButton.click();
    await expect(searchInput).toBeFocused();
    await expect(page.locator('.explorer-globe-controls')).toBeHidden();
    const buttonAfter = await searchButton.boundingBox();
    expect(buttonAfter).toEqual(buttonBefore);
    expect(await page.locator('#explorer-globe-canvas').boundingBox()).toEqual(globeBefore);
    const inputBox = await searchInput.boundingBox();
    expect(inputBox.y).toBeGreaterThanOrEqual(buttonAfter.y + buttonAfter.height);
    expect(inputBox.x).toBeGreaterThanOrEqual(8);
    expect(inputBox.x + inputBox.width).toBeLessThanOrEqual(viewport.width - 8);
    const shapesButton = await page.locator('#btn-atlas-shapes').boundingBox();
    expect(shapesButton.x + shapesButton.width).toBeLessThanOrEqual(buttonAfter.x);
    await searchInput.fill('un');
    await expect(page.getByRole('option', { name: /^United States Minor Outlying Islands/ })).toBeVisible();
    const resultsBox = await searchResults.boundingBox();
    const navBox = await page.locator('body > .atlas-primary-nav').boundingBox();
    expect(resultsBox.y + resultsBox.height).toBeLessThanOrEqual(navBox.y);
    await page.screenshot({ path: `test-results/mobile-search-${viewport.width}.png`, scale: 'css' });
    await searchButton.click();
    await expect(searchInput).toBeHidden();
    await expect(searchResults).toBeHidden();
    await expect(page.locator('.explorer-globe-controls')).toBeVisible();
    await searchButton.click();
    await expect(searchResults).toBeVisible();
    await searchInput.press('Escape');
    await expect(searchInput).toBeHidden();
    await expect(searchResults).toBeHidden();
    await expect(searchButton).toBeFocused();
    await searchButton.click();
    await page.locator('#btn-atlas-shapes').click();
    await expect(page.locator('#atlas-shapes-workspace')).toBeVisible();
    await page.locator('#btn-atlas-globe').click();
    await expect(searchInput).toBeHidden();
    await searchButton.click();
    await (await openExplorerSearch(page)).fill('Canada');
    await page.getByRole('option', { name: /^Canada/ }).click();
    await expect(page.locator('#explorer-country-name')).toHaveText('Canada');
    await expect(page.locator('#explorer-country-search')).toBeHidden();
    await expect(page.locator('#atlas-explore-switch')).toBeVisible();
    const camera = await page.locator('.explorer-globe-controls').boundingBox();
    expect(camera.x).toBeLessThan(viewport.width / 2);
    expect(camera.y).toBeGreaterThan(viewport.height * .4);
    const peekBox = await page.locator('.explorer-info-panel').boundingBox();
    expect(camera.x + camera.width <= peekBox.x || camera.y + camera.height <= peekBox.y).toBe(true);
    await page.locator('#btn-atlas-shapes').click();
    await expect(page.locator('#atlas-shapes-workspace')).toBeVisible();
    await expect(page.locator('#btn-atlas-shapes')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#atlas-shape-art svg')).toBeVisible();
    await page.screenshot({ path: `test-results/mobile-shapes-${viewport.width}.png` });
    await page.locator('#btn-atlas-globe').click();
    await expect(page.locator('#atlas-globe-workspace')).toBeVisible();
    await expect(page.locator('#btn-atlas-globe')).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `test-results/mobile-controls-${viewport.width}.png` });

    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(page.locator('.mobile-place-filter')).toHaveCount(0);
    await expect(page.locator('.mobile-search-toggle')).toBeHidden();
    await expect(page.locator('.explorer-place-filters')).toBeHidden();
    await expect(page.locator('#explorer-country-search')).toBeVisible();
    await expect(page.locator('.player-menu-guest')).toBeVisible();
    await page.setViewportSize(viewport);
    await expect(page.locator('.explorer-place-filters')).toBeHidden();
    await expect(page.locator('#activity-context')).toBeHidden();
    await expect(page.locator('.player-menu-guest')).toBeHidden();
  });
}

test('Search results remain usable in a keyboard-sized viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route(/^https:\/\//, route => route.abort());
  await page.goto('/');
  await page.locator('.mobile-search-toggle').click();
  await (await openExplorerSearch(page)).fill('un');
  await page.setViewportSize({ width: 390, height: 400 });
  const results = page.locator('#explorer-search-results');
  await expect(results).toBeVisible();
  const box = await results.boundingBox();
  expect(box.y + box.height).toBeLessThanOrEqual(340);
  await expect(page.locator('#explorer-country-search')).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: 'test-results/mobile-search-keyboard.png', scale: 'css' });
  await page.getByRole('option', { name: /^United Kingdom/ }).click();
  await expect(page.locator('#explorer-country-name')).toHaveText('United Kingdom');
  await expect(results).toBeHidden();
  await expect(page.locator('#explorer-country-search')).toBeHidden();
  await expect(page.locator('.explorer-globe-controls')).toBeVisible();
});
