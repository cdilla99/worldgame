import {test,expect} from '@playwright/test';
test.use({reducedMotion:'reduce'});
test.beforeEach(async({page})=>{
  await page.route(/^https:\/\//,r=>r.abort());
  await page.goto('/');
});
for(const viewport of [{width:1280,height:800},{width:1570,height:950}])for(const view of ['globe','shapes']){
  test(`${viewport.width}: ${view} uses a compact capital header and quiet stable disclosure`,async({page})=>{
    await page.setViewportSize(viewport);
    await page.evaluate(view=>GeoWars.activities.explore(view),view);
    if(view==='shapes') await page.locator('#atlas-shape-country').selectOption({label:'Spain'});
    else await page.evaluate(()=>GeoWars.explorer.selectCountry(countryCards.find(c=>c.name==='Spain').id));
    await expect(page.locator('#explorer-country-name')).toHaveText('Spain');
    const capital=page.locator('.country-peek-capital');
    await expect(capital.locator('dd')).toHaveText('Madrid');
    const name=await page.locator('#explorer-country-name').boundingBox(),cap=await capital.boundingBox();
    expect(cap.x).toBeGreaterThanOrEqual(name.x+name.width);
    expect(cap.y).toBeLessThan(name.y+name.height);
    await expect(page.locator('#explorer-country-capital')).toBeHidden();
    await expect(page.locator('#explorer-country-population')).toBeVisible();
    await expect(page.locator('#explorer-country-currency')).toHaveText('Euro');
    await expect(page.locator('#explorer-country-currency')).toHaveAttribute('aria-label','Euro');
    const summary=page.locator('#explorer-more-details > summary');
    await expect(summary).toHaveText('See more');
    await expect(summary).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
    expect((await summary.boundingBox()).width).toBeLessThan(130);
    const panel=page.locator('.explorer-info-panel');
    expect((await panel.boundingBox()).height).toBeLessThan(460);
    await page.screenshot({path:`test-results/desktop-details-${test.info().project.name}-${view}-${viewport.width}.png`,scale:'css'});
    for(let i=0;i<2;i++){
      await summary.click();
      await expect(summary).toHaveText('See less');
      await expect(page.locator('#explorer-more-details')).toHaveJSProperty('open',true);
      await expect(page.locator('#explorer-economics-salary')).toBeVisible();
      await summary.click();
      await expect(summary).toHaveText('See more');
    }
    if(view==='shapes') await page.locator('#atlas-shape-country').selectOption({label:'Bosnia and Herzegovina'});
    else await page.evaluate(()=>GeoWars.explorer.selectCountry(countryCards.find(c=>c.name==='Bosnia and Herzegovina').id));
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  });
}
test('currency symbols preserve names, compound labels and unavailable states',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>GeoWars.activities.explore('globe'));
  for (const [name, label, icon] of [
    ['Spain', 'Euro', 'euro'], ['United States', 'US dollar', 'dollar'],
    ['Canada', 'Canadian dollar', 'dollar'], ['Japan', 'Japanese yen', 'yen'],
    ['India', 'Indian rupee', 'rupee'], ['United Kingdom', 'Pound sterling', 'pound'],
    ['Brazil', 'Brazilian real', 'real']
  ]) {
    await page.evaluate(name => GeoWars.explorer.selectCountry(countryCards.find(country => country.name === name).id), name);
    const value = page.locator('#explorer-country-currency');
    await expect(value).toHaveText(label);
    await expect(value).toHaveAttribute('aria-label', label);
    await expect(value.locator('.currency-symbol-icon')).toHaveCount(1);
    await expect(value.locator('.currency-symbol-icon')).toHaveAttribute('aria-hidden', 'true');
    await expect(value.locator('use')).toHaveAttribute('href', new RegExp('#currency-' + icon + '$'));
  }
  await page.evaluate(()=>GeoWars.explorer.selectCountry(1033));
  await expect(page.locator('#explorer-country-currency')).toHaveText('Pound sterling and Manx pound');
  await page.evaluate(()=>GeoWars.explorer.selectCountry(1054));
  await expect(page.locator('#explorer-country-currency')).toHaveText('No permanent civilian economy');
});
