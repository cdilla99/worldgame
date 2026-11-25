import { expect, test } from '@playwright/test';
test.use({isMobile:true,hasTouch:true,reducedMotion:'reduce'});
for (const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390}]) {
  test(`${viewport.width}: Hunt prioritizes the map and puts camera controls last`, async ({page,browserName}) => {
    await page.setViewportSize(viewport);
    await page.route(/^https:\/\//,route=>route.abort());
    await page.goto('/');
    await page.evaluate(()=>GeoWars.activities.startHunt());
    await expect.poll(()=>page.evaluate(()=>GeoWars.explorer.getState().huntActive)).toBe(true);
    await expect(page.locator('#btn-activity-explore')).toBeHidden();
    await expect(page.locator('#btn-activity-difficulty')).toBeHidden();
    await expect(page.locator('#explorer-hunt-feedback')).toHaveText('Tap a country on the globe.');
    await page.screenshot({path:`test-results/simple-hunt-${browserName}-${viewport.width}.png`});
    const beforeFeedback = await page.locator('#explorer-globe-canvas').boundingBox();
    await page.evaluate(() => GeoWars.explorer.submitCountry(countryCards.find(c => c.id !== GeoWars.explorer.getState().huntTargetId).id));
    await expect(page.locator('#explorer-hunt-feedback')).toHaveClass(/is-wrong/);
    expect((await page.locator('#explorer-globe-canvas').boundingBox()).y).toBeCloseTo(beforeFeedback.y, 0);
    const controls=page.locator('.explorer-globe-controls');
    expect(await controls.evaluate(el=>el.previousElementSibling.id)).toBe('explorer-hunt-feedback');
    for (const button of await controls.locator('button').all()) {
      await expect(button).toBeInViewport({ratio:1});
      expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
    }
    expect((await controls.boundingBox()).width).toBeLessThanOrEqual(180);
    await page.locator('#explorer-hunt-target').evaluate(el => { el.textContent = 'Saint Vincent and the Grenadines'; });
    const target = page.locator('#explorer-hunt-target');
    expect(await target.evaluate(el => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
    await expect(target).toBeInViewport({ratio:1});
    for (const button of await controls.locator('button').all()) await expect(button).toBeInViewport({ratio:1});
    const globe=await page.locator('.explorer-globe-frame').boundingBox();
    expect(globe.width).toBeGreaterThan(viewport.width===390?320:159);
    await page.screenshot({path:`test-results/hunt-layout-${browserName}-${viewport.width}.png`});
    await page.evaluate(()=>{GeoWars.explorer.endHunt(false);GeoWars.activities.explore('globe');});
    await expect.poll(()=>controls.evaluate(el=>el.parentElement.classList.contains('explorer-globe-wrap'))).toBe(true);
    expect((await page.locator('.explorer-globe-frame').boundingBox()).width).toBeGreaterThanOrEqual(viewport.width===844?180:200);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({path:`test-results/explore-larger-${browserName}-${viewport.width}.png`,fullPage:true});
  });
}
