import { openLauncher, openExplorerSearch } from './helpers/navigation.mjs';
import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'reduce', hasTouch: true });
test.beforeEach(async ({ page }) => { await page.route(/^https:\/\//, route => route.abort()); });

for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1440, height: 900 }]) {
  test(`${viewport.width}: Antarctica is a selectable continent with a geographic South Pole`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await openLauncher(page);
    await page.locator('#btn-explore-hunt').click();
    await (await openExplorerSearch(page)).fill('South Pole');
    await page.getByRole('option', { name: /Antarctica/ }).click();
    await expect(page.locator('#explorer-country-name')).toHaveText('Antarctica');
    await expect(page.locator('#explorer-country-status')).toContainText('no national flag');
    await expect(page.locator('#explorer-country-flag')).toBeHidden();
    await expect(page.locator('#explorer-country-capital')).toBeHidden();
    await expect(page.locator('#explorer-country-currency')).toBeHidden();
    await expect(page.locator('#explorer-economics-callout')).toBeHidden();
    const marker = page.locator('#explorer-south-pole-marker');
    await expect(marker).toBeVisible();
    await expect(marker).toContainText('90°S');
    await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().latitude)).toBeCloseTo(-90, 6);
    expect(await page.evaluate(() => countryCards.length)).toBe(197);
    const globe = page.locator('#explorer-globe-canvas');
    const box = await globe.boundingBox();
    await globe.click({ position: { x: box.width / 2 + 12, y: box.height / 2 + 12 } });
    await expect(page.locator('#explorer-country-name')).toHaveText('Antarctica');
    await page.screenshot({ path: `test-results/antarctica-${viewport.width}.png`, fullPage: true });
    await (await openExplorerSearch(page)).fill('Canada');
    await page.getByRole('option', { name: /Canada/ }).click();
    await expect(page.locator('#explorer-country-flag')).toBeVisible();
    await expect(page.locator('.country-peek-capital dd')).toBeVisible();
    await expect(page.locator('.country-peek-capital dd')).toHaveText('Ottawa');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
  });
}

test('startup does not download music before the player asks for it', async ({ page }) => {
  const musicRequests = [];
  await page.route('**/sounds/**', route => { musicRequests.push(route.request().url()); return route.abort(); });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(musicRequests).toEqual([]);
  await page.locator('#app-settings > summary').click();
  await page.getByRole('switch', { name: 'Music', exact: true }).click();
  await expect.poll(() => musicRequests.length).toBeGreaterThan(0);
});

test('Santa is searchable at the geographic North Pole without becoming a quiz country', async ({ page }) => {
  await page.goto('/');
  await openLauncher(page);
  await page.locator('#btn-explore-hunt').click();
  await (await openExplorerSearch(page)).fill('Santa');
  await page.getByRole('option', { name: /North Pole/ }).click();
  await expect(page.locator('#explorer-country-name')).toHaveText('North Pole');
  await expect(page.locator('#explorer-country-kicker')).toHaveText('Geographic point selected');
  await expect(page.locator('#explorer-country-status')).toContainText('Christmas stories');
  await expect(page.locator('#explorer-country-flag')).toBeHidden();
  await expect(page.locator('#explorer-economics-callout')).toBeHidden();
  await expect(page.getByRole('button', { name: /Open Santa's workshop/ })).toBeVisible();
  await expect(page.locator('#explorer-santa-visit')).toBeVisible();
  await expect(page.locator('#explorer-workshop-elves')).toHaveText('~12,000');
  await expect(page.locator('#explorer-workshop-salary')).toHaveText('$999,999');
  await expect(page.locator('#explorer-workshop-big-mac')).toHaveText('Free');
  await expect(page.locator('#explorer-workshop-coke')).toHaveText('Free');
  await expect(page.locator('.explorer-santa-photo a').first()).toHaveAttribute('href', 'https://en.wikipedia.org/wiki/Santa_Claus');
  await expect.poll(() => page.evaluate(() => GeoWars.explorer.getState().latitude)).toBeCloseTo(90, 6);
  expect(await page.evaluate(() => countryCards.length)).toBe(197);
});

for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1440, height: 700 }]) {
  test(`${viewport.width}: Santa's final fact is reachable by scrolling`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await openLauncher(page);
    await page.locator('#btn-explore-hunt').click();
    await page.evaluate(() => GeoWars.explorer.selectCountry(2002, { animate: true }));
    const mobile = await page.locator('body').evaluate(node => node.classList.contains('mobile-exploring'));
    const scroller = mobile ? page.locator('.explorer-info-panel.is-country-sheet') : page.locator('#explorer-country-card');
    if (mobile) await expect(scroller).toHaveClass(/is-expanded/);
    await expect.poll(() => scroller.evaluate(node => getComputedStyle(node).overflowY)).toBe('auto');
    await page.locator('#explorer-workshop-facts li').last().scrollIntoViewIfNeeded();
    await expect.poll(() => scroller.evaluate(node => node.scrollTop)).toBeGreaterThan(0);
    const visible = await page.locator('#explorer-workshop-facts li').last().evaluate((node, selector) => {
      const parent = node.closest(selector), row = node.getBoundingClientRect(), frame = parent.getBoundingClientRect();
      return row.top >= frame.top && row.bottom <= frame.bottom;
    }, mobile ? '.explorer-info-panel' : '#explorer-country-card');
    expect(visible).toBe(true);
  });
}
