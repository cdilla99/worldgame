import { openExplorerSearch } from './helpers/navigation.mjs';
import { expect, test } from '@playwright/test';

test.use({ hasTouch: true, isMobile: true, reducedMotion: 'reduce' });

test('territories keep zoom available without advertising country economics', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route(/^https:\/\//, route => route.abort());
  await page.goto('/');
  await page.evaluate(() => GeoWars.activities.explore('globe'));
  await (await openExplorerSearch(page)).fill('Greenland');
  await page.getByRole('option', { name: /Greenland/ }).tap();
  await expect(page.locator('#explorer-more-details')).toHaveJSProperty('open', false);
  await expect(page.getByRole('button', { name: 'Zoom to territory', exact: true })).toBeVisible();
  await expect(page.locator('#country-sheet-label')).toHaveText('Landmarks, neighbors & facts');
  await page.getByRole('button', { name: 'View place details', exact: true }).tap();
  await expect(page.locator('#explorer-economics-callout')).toBeHidden();
});

for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 844, height: 390 }]) {
  test(`${viewport.width}x${viewport.height}: economy leads the accordion with readable amounts`, async ({ page, browserName }) => {
    await page.setViewportSize(viewport);
    await page.route(/^https:\/\//, route => route.abort());
    await page.goto('/');
    await page.evaluate(() => GeoWars.activities.explore('globe'));
    await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().geometryReady)).toBe(true);
    for (const country of ['Egypt', 'Chad', 'Switzerland']) {
      await (await openExplorerSearch(page)).fill(country);
      await page.getByRole('option', {name:new RegExp(`^${country}`)}).tap();
      await expect(page.locator('#explorer-country-name')).toHaveText(country);
      await expect(page.locator('#country-sheet-label')).toHaveText('Economy, landmarks & facts');
      await page.getByRole('button', {name:'View place details',exact:true}).tap();
      const economics = page.locator('#explorer-economics-callout');
      await expect(page.locator('#explorer-more-details')).toBeFocused();
      for (const value of await economics.locator('dd').all()) await expect(value).toBeInViewport({ratio:1});
      expect(await economics.evaluate(element => element.previousElementSibling.tagName)).toBe('SUMMARY');
      const sizes = await economics.locator('dd').evaluateAll(elements => elements.map(element => ({
        value:element.textContent, size:parseFloat(getComputedStyle(element).fontSize),
        height:element.getBoundingClientRect().height, lineHeight:parseFloat(getComputedStyle(element).lineHeight),
        fits:element.scrollWidth<=element.clientWidth
      })));
      for (const [index, value] of sizes.entries()) {
        expect(value.size).toBeGreaterThanOrEqual(value.value.includes('$') ? (index===0 ? 28 : 24) : 16);
        expect(value.fits).toBe(true);
        if (value.value.includes('$')) expect(value.height).toBeLessThanOrEqual(value.lineHeight+1);
      }
      if (country==='Chad') await page.screenshot({path:`test-results/economy-first-${browserName}-${viewport.width}.png`});
      expect(await page.evaluate(() => document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    }
  });

  test(`${viewport.width}x${viewport.height}: Greenland aliases, place filters and small territories remain usable`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.route(/^https:\/\//, route => route.abort());
    await page.goto('/');
    await page.evaluate(() => GeoWars.activities.explore('globe'));
    await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().geometryReady)).toBe(true);
    const search = page.locator('#explorer-country-search');
    const name = page.locator('#explorer-country-name');
    await search.fill('Kalaallit Nunaat');
    await page.getByRole('option', {name:/Greenland/}).tap();
    await expect(name).toHaveText('Greenland');
    await expect(page.locator('#explorer-country-status')).toContainText('Kingdom of Denmark');
    await page.getByRole('button', {name:'View place details',exact:true}).tap();
    await expect(page.locator('#explorer-economics-callout')).toBeHidden();
    await page.getByRole('button', {name:'Back to globe',exact:true}).tap();
    await expect(name).toHaveText('Greenland');
    await page.locator('[data-explorer-place-filter="countries"]').tap();
    await search.fill('Greenland');
    await expect(page.locator('#explorer-search-results')).toHaveText('No countries found.');
    await page.locator('[data-explorer-place-filter="regions"]').tap();
    await page.getByRole('option', {name:/Greenland/}).tap();
    await search.fill('Canada');
    await expect(page.locator('#explorer-search-results')).toHaveText('No territories or regions found.');
    await search.fill('Gibraltar');
    await page.getByRole('option', {name:/Gibraltar/}).tap();
    await expect(name).toHaveText('Gibraltar');
    await page.getByRole('button', {name:'Zoom to territory',exact:true}).tap();
    await page.locator('[data-explorer-place-filter="all"]').tap();
    await search.fill('Canada');
    await page.getByRole('option', {name:/^Canada/}).tap();
    await expect(name).toHaveText('Canada');
    await page.getByRole('button', {name:'View place details',exact:true}).tap();
    await expect(page.locator('#explorer-economics-callout')).toBeVisible();
    const selected = await page.evaluate(() => GeoWars.explorer.getState().selectedCountryId);
    await page.setViewportSize({width:viewport.height,height:viewport.width});
    await expect(page.locator('#explorer-more-details')).toHaveJSProperty('open',true);
    await page.getByRole('button', {name:'Back to globe',exact:true}).tap();
    await expect(page.locator('#explorer-globe-canvas')).toBeInViewport();
    expect(await page.evaluate(() => GeoWars.explorer.getState().selectedCountryId)).toBe(selected);
    expect(await page.evaluate(() => document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  });

  test(`${viewport.width}x${viewport.height}: Explorer details are discoverable and use page scrolling`, async ({ page, browserName }) => {
    await page.setViewportSize(viewport);
    await page.route(/^https:\/\//, route => route.abort());
    await page.goto('/');
    await page.evaluate(() => GeoWars.activities.explore('globe'));
    await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().geometryReady)).toBe(true);
    const action = page.getByRole('button', { name: 'View place details', exact: true });
    await expect(action).toBeVisible();
    await expect(page.locator('#country-sheet-label')).toHaveText('Economy, landmarks & facts');
    await expect(page.locator('#explorer-more-details')).not.toHaveAttribute('open', '');
    const focusButton = page.getByRole('button', { name: 'Zoom to country', exact: true });
    await expect(focusButton).toBeVisible();
    await expect(focusButton).toBeEnabled();
    expect((await focusButton.boundingBox()).height).toBeGreaterThanOrEqual(44);
    expect(await page.locator('#country-sheet-toggle').evaluate(element =>
      Boolean(element.previousElementSibling?.classList.contains('explorer-country-facts'))
    )).toBe(true);
    expect((await action.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await page.screenshot({ path: `test-results/explorer-start-${browserName}-${viewport.width}x${viewport.height}.png` });
    await action.tap();
    await expect(page.locator('#explorer-more-details')).toHaveAttribute('open', '');
    await expect(page.locator('#country-sheet-toggle')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#country-sheet-label')).toHaveText('Hide extra details');
    await expect(page.locator('#explorer-more-details')).toBeFocused();
    await expect(page.locator('#explorer-economics-callout')).toBeInViewport();
    await page.screenshot({ path: `test-results/explorer-open-${browserName}-${viewport.width}x${viewport.height}.png` });
    const panel = page.locator('.explorer-info-panel');
    expect(await panel.evaluate(element => getComputedStyle(element).overflowY)).toBe('visible');
    await page.locator('#explorer-economics-callout').scrollIntoViewIfNeeded();
    await expect(page.locator('#explorer-economics-callout')).toBeInViewport();
    await page.getByRole('button', { name: 'Back to globe', exact: true }).tap();
    await expect(page.locator('#explorer-globe-canvas')).toBeInViewport();
    await expect(page.locator('#explorer-globe-canvas')).toBeFocused();
    expect(await page.evaluate(() => GeoWars.explorer.getState().selectedCountryId)).toBe(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

    const canvas = page.locator('#explorer-globe-canvas');
    await canvas.scrollIntoViewIfNeeded();
    const box = await canvas.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    const before = await page.evaluate(() => ({ y: scrollY, zoom: GeoWars.explorer.getState().zoom }));
    if (browserName === 'chromium') {
      await page.mouse.wheel(0, 180);
      await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before.y);
    } else {
      // Playwright cannot inject wheel input in mobile WebKit. Verify the event
      // remains uncancelled and page flow/layout above works on this engine.
      expect(await canvas.evaluate(element => element.dispatchEvent(
        new WheelEvent('wheel', { deltaY: 180, bubbles: true, cancelable: true })
      ))).toBe(true);
      expect(await canvas.evaluate(element => getComputedStyle(element).touchAction)).toBe('pan-y');
    }
    expect(await page.evaluate(() => GeoWars.explorer.getState().zoom)).toBe(before.zoom);
    await page.screenshot({ path: `test-results/explorer-details-${browserName}-${viewport.width}x${viewport.height}.png` });
  });

  test(`${viewport.width}x${viewport.height}: a real vertical touch scrolls over the globe`, async ({ page, browserName, context }) => {
    test.skip(browserName !== 'chromium', 'Real swipe injection uses Chromium CDP; WebKit checks native layout and wheel scrolling above.');
    await page.setViewportSize(viewport);
    await page.route(/^https:\/\//, route => route.abort());
    await page.goto('/');
    await page.evaluate(() => GeoWars.activities.explore('globe'));
    await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().geometryReady)).toBe(true);
    await page.getByRole('button', { name: 'View place details', exact: true }).tap();
    const canvas = page.locator('#explorer-globe-canvas');
    await canvas.scrollIntoViewIfNeeded();
    expect(await canvas.evaluate(element => getComputedStyle(element).touchAction)).toBe('pan-y');
    const box = await canvas.boundingBox();
    const x = box.x + box.width / 2;
    const y = box.y + box.height * 0.75;
    const before = await page.evaluate(() => ({ y: scrollY, latitude: GeoWars.explorer.getState().latitude, selected: GeoWars.explorer.getState().selectedCountryId }));
    const client = await context.newCDPSession(page);
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let step = 1; step <= 6; step++) {
      await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - step * 15 }] });
    }
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before.y);
    const after = await page.evaluate(() => GeoWars.explorer.getState());
    expect(after.latitude).toBe(before.latitude);
    expect(after.selectedCountryId).toBe(before.selected);
  });
}
