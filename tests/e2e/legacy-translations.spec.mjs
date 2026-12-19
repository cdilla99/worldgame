import {test,expect}from'@playwright/test';import{readFileSync}from'node:fs';import{sampleAccount}from'./helpers/santa-account.mjs';
for(const language of ['fr','es'])for(const viewport of [{width:320,height:568},{width:844,height:390},{width:1440,height:900}]){
 test(`${language} ${viewport.width}: legacy territory facts and owner reports are translated`,async({page})=>{
  await page.setViewportSize(viewport);await sampleAccount(page,{language});await page.goto('/');
  await page.evaluate(()=>GeoWars.activities.explore('globe'));
  for(const name of ['Guam','Greenland','Curaçao']){
   await page.evaluate(name=>{const r=GeoWarsExplorerTerritories.find(r=>r.name===name);GeoWars.explorer.selectCountry(r.id);document.getElementById('explorer-more-details').open=true},name);
   await expect(page.locator('#explorer-country-status')).not.toContainText(/US territory|Self-governing|Constituent country|flag is shown/);
   await expect(page.locator('#explorer-country-fact')).not.toContainText(/The Asan Beach|world’s largest|historic districts developed/);
  }
  await page.route(/\/supabase-client\.js(?:\?.*)?$/,route=>route.fulfill({contentType:'text/javascript',body:readFileSync(new URL('../fixtures/owner-preview.js',import.meta.url),'utf8')}));
  await page.goto('/owner.html');await expect(page.locator('#owner-report')).toBeVisible();
  await expect(page.locator('h1')).toHaveText(language==='fr'?'Vue d’ensemble':'Resumen');
  await expect(page.locator('#owner-status')).not.toContainText('Updated');
  await expect(page.locator('#owner-cards')).not.toContainText(/Page loads|Games started|Registered players/);
  await expect(page.locator('#owner-charts circle title').first()).not.toContainText(/page loads|games started/);
  await page.screenshot({path:`test-results/legacy-translations-${language}-${viewport.width}.png`});
 });
}
