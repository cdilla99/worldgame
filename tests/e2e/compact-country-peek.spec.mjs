import {test,expect} from '@playwright/test';
test.use({isMobile:true,hasTouch:true,reducedMotion:'reduce'});
test.beforeEach(async({page})=>{
  await page.route(/^https:\/\//,r=>r.abort());
  await page.goto('/');
  await page.evaluate(()=>GeoWars.activities.explore('globe'));
});
async function select(page,name){
  await page.evaluate(name=>GeoWars.explorer.selectCountry([...countryCards,...GeoWarsExplorerTerritories].find(c=>c.name===name).id),name);
  await expect(page.locator('#explorer-country-name')).toHaveText(name);
}
for(const viewport of [{width:320,height:568},{width:390,height:844},{width:430,height:932},{width:844,height:390}]){
  test(`${viewport.width}: compact header and two prices stay aligned and preserve detail data`,async({page})=>{
    await page.setViewportSize(viewport);
    await select(page,'Brazil');
    const capital=page.locator('.country-peek-capital');
    await expect(capital).toBeVisible();
    await expect(capital.locator('dd')).toHaveCSS('font-weight','700');
    await expect(capital.locator('dd')).toHaveText(await page.locator('#explorer-country-capital').textContent());
    const countryBox=await page.locator('#explorer-country-name').boundingBox(),capitalBox=await capital.boundingBox();
    expect(capitalBox.x).toBeGreaterThanOrEqual(countryBox.x+countryBox.width);
    await expect(page.locator('.country-peek-population')).toBeVisible();
    await expect(page.locator('.country-peek-population use')).toHaveAttribute('href',await page.locator('#explorer-population-icon use').getAttribute('href'));
    await expect(page.locator('#explorer-country-population')).toBeHidden();
    const coke=page.locator('.country-peek-coke'),mac=page.locator('.country-peek-big-mac');
    await expect(mac).toBeVisible();
    await expect(mac.locator('strong')).toHaveText(await page.locator('#explorer-economics-big-mac').textContent());
    await expect(coke.locator('strong')).toHaveText(await page.locator('#explorer-economics-coke').textContent());
    const cokeBox=await coke.boundingBox(),macBox=await mac.boundingBox();
    expect(Math.abs(cokeBox.y-macBox.y)).toBeLessThan(1);
    expect(macBox.x).toBeGreaterThanOrEqual(cokeBox.x+cokeBox.width);
    const peekText=await page.locator('.country-sheet-peek').textContent();
    await page.screenshot({path:`test-results/compact-peek-${test.info().project.name}-${viewport.width}.png`,scale:'css'});
    await page.locator('#country-sheet-toggle').click();
    await expect(page.locator('#explorer-country-population')).toBeVisible();
    await expect(mac).toBeVisible();
    await expect(page.locator('#explorer-economics-big-mac')).toBeHidden();
    await expect(page.locator('#explorer-economics-salary')).toBeVisible();
    await expect(page.locator('.country-sheet-peek')).toHaveText(peekText);
    await page.screenshot({path:`test-results/expanded-country-${test.info().project.name}-${viewport.width}.png`,scale:'css'});
    await page.locator('#country-sheet-toggle').click();
    for(const name of ['Sri Lanka','Bosnia and Herzegovina','United Arab Emirates']){
      await select(page,name);
      await expect(capital.locator('dd')).toHaveText(await page.locator('#explorer-country-capital').textContent());
      const nameBox=await page.locator('#explorer-country-name').boundingBox(),meta=await page.locator('.country-peek-meta').boundingBox();
      expect(nameBox.x+nameBox.width).toBeLessThanOrEqual(meta.x);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    }
    await page.screenshot({path:`test-results/compact-peek-long-${test.info().project.name}-${viewport.width}.png`,scale:'css'});
    await select(page,'Afghanistan');
    await expect(mac).toBeHidden();
    await expect(page.locator('#explorer-economics-big-mac')).toHaveText("No McDonald's");
    await page.locator('#country-sheet-toggle').click();
    await expect(page.locator('#explorer-economics-big-mac')).toBeVisible();
    await page.locator('#country-sheet-toggle').click();
    await select(page,'Andorra');
    await expect(mac.locator('strong')).toHaveText(/^~\$/);
    await select(page,'Sint Maarten');
    await expect(coke).toBeHidden(); await expect(mac).toBeHidden();
    await expect(page.locator('.country-peek-population')).toBeVisible();
    await select(page,'United States Minor Outlying Islands');
    await expect(page.locator('.country-peek-population')).toBeHidden();
  });
}
test('desktop uses the capital header and retains facts and economics when resizing',async({page})=>{
  await page.setViewportSize({width:1280,height:800});
  await select(page,'Canada');
  await expect(page.locator('.country-peek-meta')).toBeVisible();
  await expect(page.locator('.country-sheet-peek')).toBeHidden();
  await expect(page.locator('.country-peek-capital dd')).toHaveText('Ottawa');
  await page.locator('#explorer-more-details > summary').click();
  await expect(page.locator('#explorer-economics-salary')).toBeVisible();
  await expect(page.locator('#explorer-economics-big-mac')).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('.country-peek-capital dd')).toHaveText('Ottawa');
  await expect(page.locator('.country-peek-big-mac')).toBeVisible();
});
