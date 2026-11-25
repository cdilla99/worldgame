import {test, expect} from '@playwright/test';

test.beforeEach(async ({page}) => {
  // Static territory facts must work without Wikipedia, auth, or analytics.
  await page.route(/^https:\/\//, route => route.abort());
  await page.goto('/');
  await page.waitForFunction(() => window.GeoWars?.explorer?.selectCountry);
  await page.evaluate(() => document.getElementById('btn-mode-explore').click());
});

for (const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390},{width:1280,height:800}]) {
  test(`${viewport.width}: Sint Maarten details remain usable`, async ({page}) => {
    await page.setViewportSize(viewport);
    await page.evaluate(() => GeoWars.explorer.selectCountry(1052));
    await expect(page.locator('#explorer-country-name')).toHaveText('Sint Maarten');
    await expect(page.locator('#explorer-country-capital')).toHaveText('Philipsburg');
    const disclosure = page.locator('#country-sheet-toggle:visible, #explorer-more-details > summary:visible');
    await disclosure.click();
    await expect(page.locator('#explorer-country-population')).toHaveText('42,449');
    await expect(page.locator('#explorer-country-population')).toHaveAttribute('title', /1 January 2025/);
    await expect(page.locator('#explorer-country-area')).toHaveText('34 km²');
    await expect(page.locator('#explorer-country-area')).toHaveAttribute('aria-label','34 square kilometres');
    await expect(page.locator('#explorer-country-currency')).toContainText('Caribbean guilder');
    await expect(page.locator('#explorer-economics-callout')).toBeHidden();
    await page.locator('#explorer-country-landmark').scrollIntoViewIfNeeded();
    await expect(page.locator('#explorer-country-landmark')).toHaveText('Fort Amsterdam (Sint Maarten)');
    await expect(page.locator('#explorer-country-landmark')).toBeVisible();
    await expect(page.locator('#explorer-country-neighbors')).toHaveText('Saint Martin');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({path:`test-results/sint-maarten-${test.info().project.name}-${viewport.width}.png`,scale:'css'});
    await disclosure.click();
    await expect(page.locator('#explorer-more-details')).toHaveJSProperty('open', false);
  });
}

test('every territory renders its own details and keeps country economics hidden', async ({page}) => {
  test.setTimeout(90000);
  const records = await page.evaluate(() => GeoWarsExplorerTerritories);
  expect(records).toHaveLength(55);
  for (const record of records) {
    await page.evaluate(id => GeoWars.explorer.selectCountry(id, {landmarkMedia:false}), record.id);
    await expect(page.locator('#explorer-country-name')).toHaveText(record.name);
    await expect(page.locator('#explorer-country-capital')).not.toHaveText('—');
    await expect(page.locator('#explorer-country-population')).not.toHaveText('—');
    await expect(page.locator('#explorer-country-area')).not.toHaveText('—');
    if (record.iso2 === 'AX') {
      await expect(page.locator('#explorer-country-area')).toHaveText('1,556 km² of land (2026)');
    }
    await expect(page.locator('#explorer-country-languages')).not.toHaveText('—');
    await expect(page.locator('#explorer-country-currency')).not.toHaveText('—');
    await expect(page.locator('#explorer-country-landmark')).toHaveText(record.landmarks[0]);
    await expect(page.locator('#explorer-country-fact')).toHaveText(record.fun_facts[0]);
    await expect(page.locator('#explorer-economics-callout')).toBeHidden();
  }
  await page.evaluate(() => GeoWars.explorer.selectCountry(1055));
  await expect(page.locator('#explorer-country-area')).toHaveText('Combined land area not verified; islands reported separately');
});
