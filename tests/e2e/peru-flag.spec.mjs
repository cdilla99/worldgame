import { openLauncher, openExplorerSearch } from './helpers/navigation.mjs';
import { expect, test } from '@playwright/test';

test.use({hasTouch:true});
test.beforeEach(async({page})=>{
  await page.route(/^https:\/\//,route=>route.abort());
});

async function expectPeruFlag(image) {
  await expect(image).toHaveAttribute('src',/assets\/flags\/pe\.svg$/);
  await expect.poll(()=>image.evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
  expect(await image.evaluate(img=>img.naturalWidth/img.naturalHeight)).toBeCloseTo(1.5,2);
}

for(const viewport of [{width:320,height:568},{width:844,height:390},{width:1280,height:800}]) {
  test(`${viewport.width}: Peru uses the emblem flag in details, quiz and Daily`,async({page})=>{
    await page.setViewportSize(viewport);
    await page.goto('/');
    await page.evaluate(()=>GeoWars.activities.home());
    await openLauncher(page);
    await page.locator('#btn-explore-hunt').click();
    if(!await page.locator('#explorer-country-search').isVisible()) await page.locator('.mobile-search-toggle').click();
    await (await openExplorerSearch(page)).fill('Peru');
    await expectPeruFlag(page.locator('.explorer-search-option-flag img').first());
    await page.getByRole('option',{name:/^Peru/}).click();
    await expectPeruFlag(page.locator('#explorer-country-flag img'));
    await page.locator('#explorer-country-card').screenshot({path:`test-results/peru-details-${viewport.width}.png`,scale:'css'});

    await page.goto('/');
    await page.evaluate(()=>GeoWars.activities.home());
    await page.locator('#btn-challenge-shapes').click();
    if(await page.locator('#btn-activity-start').isVisible()) await page.locator('#btn-activity-start').click();
    await page.evaluate(()=>startGame({deckCardIds:[countryCards.find(card=>card.name==='Peru').id,2],sessionKind:'standard'}));
    await page.locator('#btn-show-flag').click();
    await expectPeruFlag(page.locator('#flag-hint img'));
    if(await page.locator('#btn-show-options').isVisible()) await page.locator('#btn-show-options').click();
    await page.locator('#choices button').filter({hasText:'Peru'}).click();
    await expectPeruFlag(page.locator('#feedback-flag img'));

    await page.goto('/');
    await page.locator('#btn-open-worldle').click();
    await page.locator('#worldle-guess-input').fill('Peru');
    await expectPeruFlag(page.locator('.worldle-autocomplete-flag img').first());
    await page.locator('#worldle-guess-submit').click();
    await expectPeruFlag(page.locator('.worldle-guess-flag img').first());
  });
}
