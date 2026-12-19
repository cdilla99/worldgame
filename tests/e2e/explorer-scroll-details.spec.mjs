import { openExplorerSearch, expectInViewport } from './helpers/navigation.mjs';
import { expect, test } from '@playwright/test';

test.use({ hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
test.beforeEach(async ({ page }) => {
  await page.route(/^https:\/\//, route => route.abort());
});

async function selectPlace(page, query, name = query) {
  await (await openExplorerSearch(page)).fill(query);
  await page.getByRole('option', { name: new RegExp(`^${name}`) }).tap();
  await expect(page.locator('#explorer-country-name')).toHaveText(name);
  await expect(page.locator('#explorer-country-search')).toBeHidden();
}

test('territories retain compact place details without advertising country economics', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await selectPlace(page, 'Greenland');
  await expect(page.locator('#explorer-more-details')).toHaveJSProperty('open', false);
  await expect(page.locator('.country-peek-population')).toBeVisible();
  for (const price of ['coke', 'big-mac']) await expect(page.locator(`.country-peek-${price}`)).toBeHidden();
  const toggle = page.locator('#country-sheet-toggle');
  await expect(toggle).toHaveText('Economy, landmarks & facts');
  await toggle.tap();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#explorer-economics-callout')).toBeHidden();
  await expect(page.locator('#explorer-country-status')).toContainText('Kingdom of Denmark');
});

for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 844, height: 390 }]) {
  test(`${viewport.width}x${viewport.height}: economy leads the details and keeps compact prices readable`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    for (const country of ['Egypt', 'Chad', 'Switzerland']) {
      await selectPlace(page, country);
      const toggle = page.locator('#country-sheet-toggle');
      if (await toggle.getAttribute('aria-expanded') !== 'true') await toggle.tap();
      await expect(page.locator('#explorer-more-details')).toHaveJSProperty('open', true);
      const economics = page.locator('#explorer-economics-callout');
      await expect(economics).toBeVisible();
      expect(await economics.evaluate(element => element.previousElementSibling.tagName)).toBe('SUMMARY');
      const salary = page.locator('#explorer-economics-salary');
      await salary.scrollIntoViewIfNeeded();
      await expect(salary).toBeInViewport();
      expect(await salary.evaluate(element => parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(16);
      for (const price of ['coke', 'big-mac']) {
        const compact = page.locator(`.country-peek-${price} strong`);
        const original = page.locator(`#explorer-economics-${price}`);
        if (price === 'big-mac' && !/\$\d/.test(await original.textContent())) {
          await expect(compact).toBeHidden();
          await expect(original).toBeVisible();
          continue;
        }
        await compact.scrollIntoViewIfNeeded();
        await expect(compact).toBeVisible();
        await expect(compact).toHaveText(await page.locator(`#explorer-economics-${price}`).textContent());
        expect(await compact.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
        expect(await compact.evaluate(element => parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(16);
      }
      await toggle.tap();
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      expect(await page.evaluate(() => scrollY === 0 && document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  });

  test(`${viewport.width}x${viewport.height}: Greenland aliases and small territories remain searchable across rotation`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await selectPlace(page, 'Kalaallit Nunaat', 'Greenland');
    await expect(page.locator('#explorer-country-status')).toContainText('Kingdom of Denmark');
    await selectPlace(page, 'Gibraltar');
    for (const price of ['coke', 'big-mac']) await expect(page.locator(`.country-peek-${price}`)).toBeHidden();
    await selectPlace(page, 'Canada');
    await expect(page.locator('.country-peek-capital dd')).toHaveText('Ottawa');
    const selected = await page.evaluate(() => GeoWars.explorer.getState().selectedCountryId);
    await page.locator('#country-sheet-toggle').tap();
    await page.setViewportSize({ width: viewport.height, height: viewport.width });
    await expect(page.locator('#explorer-more-details')).toHaveJSProperty('open', true);
    await expect(page.locator('#explorer-economics-callout')).toBeVisible();
    await page.locator('#country-sheet-toggle').tap();
    await expectInViewport(page, '#explorer-globe-canvas');
    expect(await page.evaluate(() => GeoWars.explorer.getState().selectedCountryId)).toBe(selected);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test(`${viewport.width}x${viewport.height}: details scroll inside their sheet and dismiss back to the selected globe`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await selectPlace(page, 'Canada');
    const selected = await page.evaluate(() => GeoWars.explorer.getState().selectedCountryId);
    const toggle = page.locator('#country-sheet-toggle');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect((await toggle.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await toggle.tap();
    await expect(toggle).toHaveText('See less');
    const panel = page.locator('.explorer-info-panel.is-country-sheet');
    await expect(panel).toHaveCSS('overflow-y', 'auto');
    const finalFact = page.locator('#explorer-more-details .explorer-more-facts').last();
    await finalFact.scrollIntoViewIfNeeded();
    await expect(finalFact).toBeInViewport();
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await page.getByRole('button', { name: 'Dismiss place details', exact: true }).tap();
    await expect(panel).toHaveClass(/is-dismissed/);
    await expect(page.locator('#explorer-globe-canvas')).toBeFocused();
    expect(await panel.evaluate(element => element.scrollTop)).toBe(0);
    expect(await page.evaluate(() => GeoWars.explorer.getState().selectedCountryId)).toBe(selected);
  });

  test(`${viewport.width}x${viewport.height}: a real vertical touch scrolls the details without rotating the globe`, async ({ page, browserName, context }) => {
    test.skip(browserName !== 'chromium', 'Real swipe injection uses Chromium CDP; both engines verify sheet scrolling above.');
    await page.setViewportSize(viewport);
    await page.goto('/');
    await selectPlace(page, 'Canada');
    await page.locator('#country-sheet-toggle').tap();
    const panel = page.locator('.explorer-info-panel.is-country-sheet');
    await expect(panel).toHaveCSS('overflow-y', 'auto');
    expect(await panel.evaluate(element => element.scrollHeight > element.clientHeight)).toBe(true);
    const box = await panel.boundingBox();
    const x = box.x + box.width / 2, y = box.y + box.height * 0.75;
    const before = await page.evaluate(() => ({ scroll: document.querySelector('.explorer-info-panel').scrollTop, ...GeoWars.explorer.getState() }));
    const client = await context.newCDPSession(page);
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let step = 1; step <= 6; step++) await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - step * 15 }] });
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect.poll(() => panel.evaluate(element => element.scrollTop)).toBeGreaterThan(before.scroll);
    const after = await page.evaluate(() => GeoWars.explorer.getState());
    expect(after.latitude).toBe(before.latitude);
    expect(after.longitude).toBe(before.longitude);
    expect(after.selectedCountryId).toBe(before.selectedCountryId);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });
}
