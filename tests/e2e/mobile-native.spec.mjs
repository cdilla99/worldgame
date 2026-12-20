import { openLauncher, expectInViewport, openExplorerSearch, startLauncherGame } from './helpers/navigation.mjs';
import { sampleAccount } from './helpers/santa-account.mjs';
import { test, expect } from '@playwright/test';
test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
test.beforeEach(async ({page}) => {
  await page.route(/^https:\/\//, route => route.abort());
  await page.goto('/');
});
for (const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390},{width:1280,height:800}]) {
  test(`${viewport.width}: detail typography continues the country peek`, async ({page}) => {
    await page.setViewportSize(viewport);
    await page.evaluate(()=>GeoWars.explorer.selectCountry(countryCards.find(card=>card.name==='Canada').id));
    const title=page.locator('#explorer-country-name');
    const titleSize=await title.evaluate(e=>getComputedStyle(e).fontSize);
    const peek=page.locator('.country-sheet-peek');
    const previewText=await peek.textContent();
    const disclosure=page.locator(viewport.width<960?'#country-sheet-toggle':'#explorer-more-details > summary');
    await disclosure.click();
    await expect(title).toHaveCSS('font-size',titleSize);
    await expect(peek).toHaveText(previewText);
    await expect(page.locator('#explorer-economics-callout')).toHaveCSS('background-image','none');
    for (const id of ['explorer-economics-salary','explorer-economics-big-mac']) await expect(page.locator('#'+id)).toHaveCSS('font-size','16px');
    const extraCoke=page.locator('.explorer-economics-values > div').filter({has:page.locator('#explorer-economics-coke')});
    if(viewport.width<960) {
      await expect(extraCoke).toBeHidden();
      await expect(page.locator('.country-peek-coke')).toBeVisible();
    } else await expect(extraCoke).toBeVisible();
    await page.screenshot({path:`test-results/details-continuity-${viewport.width}.png`,scale:'css'});
    await page.locator('#explorer-country-fact').scrollIntoViewIfNeeded();
    await expect(page.locator('#explorer-country-fact')).toBeVisible();
    await disclosure.click();
    await expect(page.locator('#explorer-more-details')).toHaveJSProperty('open',false);
    if(viewport.width<960) {
      await expect(peek).toBeVisible();
      expect(await page.evaluate(()=>scrollY)).toBe(0);
    }
  });
}
test('globe owns touch gestures and country sheet expands, dismisses and restores', async ({page}) => {
  await expect(page.locator('body')).toHaveAttribute('data-activity','hunt-explore');
  await expect(page.locator('body')).toHaveClass(/mobile-globe/);
  await expect(page.locator('body > .atlas-primary-nav')).toBeVisible();
  await expect(page.locator('#explorer-globe-canvas')).toHaveCSS('touch-action','none');
  await page.getByRole('button',{name:'Search',exact:true}).click();
  await (await openExplorerSearch(page)).fill('Malta');
  await page.getByRole('option', {name:/Malta/}).click();
  await expect(page.locator('.country-peek-capital')).toContainText('Valletta');
  await expect(page.locator('#explorer-country-population')).toBeHidden();
  await page.locator('#country-sheet-toggle').click();
  await expect(page.locator('.is-country-sheet')).toHaveClass(/is-expanded/);
  await expect(page.locator('#explorer-country-population')).toBeVisible();
  await page.locator('.country-sheet-close').click();
  await expect(page.locator('.is-country-sheet')).toBeHidden();
  await page.evaluate(() => GeoWars.explorer.selectCountry(1, {source:'test'}));
  await expect(page.locator('.is-country-sheet')).toBeVisible();
  await page.evaluate(() => scrollTo(0, 400));
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.screenshot({path:'test-results/mobile-native-globe.png'});
  await page.setViewportSize({width:844,height:390});
  await expect(page.locator('body > .atlas-primary-nav')).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({path:'test-results/mobile-native-landscape.png'});
});
test('quiz suggestions submit immediately and remain visible in a reduced keyboard viewport', async ({page}) => {
  await sampleAccount(page);
  await page.reload();
  await expect.poll(() => page.evaluate(() => GeoWarsDB.isClaimed())).toBe(true);
  await page.evaluate(() => { document.querySelector('[data-level="earthling"]').click(); GeoWars.activities.startQuiz(); });
  await page.locator('#btn-i-know').click();
  await page.setViewportSize({width:390,height:440});
  await page.locator('#answer-input').fill('uzb');
  await expect(page.locator('body')).toHaveClass(/is-phone-keyboard/);
  await expect(page.locator('#silhouette-box')).toBeInViewport();
  await expect(page.locator('#answer-input')).toBeInViewport();
  await expect(page.getByRole('option',{name:'Uzbekistan'})).toBeInViewport();
  await page.screenshot({path:'test-results/mobile-native-keyboard.png'});
  await page.locator('#answer-input').fill('an');
  for (let i=0;i<3;i++) await expectInViewport(page, page.locator('#autocomplete-list [role="option"]').nth(i));
  const answer = await page.evaluate(() => state.currentCard.name);
  await page.locator('#answer-input').fill(answer);
  await page.getByRole('option',{name:answer,exact:true}).click();
  await expect(page.locator('#feedback-country-name')).not.toHaveText('');
  await expect(page.locator('#feedback')).toHaveClass(/feedback-correct/);
});
test('four answer choices form two columns with 48px touch targets', async ({page}) => {
  await page.evaluate(() => { document.querySelector('[data-level="cadet"]').click(); GeoWars.activities.startQuiz(); });
  const choices=page.locator('#choices button:not(.hidden)');
  await expect(choices).toHaveCount(4);
  const boxes=await choices.evaluateAll(elements=>elements.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,height:r.height};}));
  expect(boxes.every(box=>box.height>=48)).toBe(true);
  expect(boxes[0].y).toBe(boxes[1].y);
  expect(boxes[2].y).toBe(boxes[3].y);
  expect(boxes[2].y).toBeGreaterThan(boxes[0].y);
});

for (const viewport of [{width:320,height:568}, {width:527,height:551}, {width:390,height:844}, {width:844,height:390}]) {
  test(`${viewport.width}: quiz gives the outline the remaining viewport`, async ({page}) => {
    await page.setViewportSize(viewport);
    await sampleAccount(page);
    await page.reload();
    await expect.poll(() => page.evaluate(() => GeoWarsDB.isClaimed())).toBe(true);
    await page.evaluate(() => {
      document.querySelector('[data-level="cadet"]').click();
      GeoWars.activities.startQuiz();
      state.deck = [countryCards.find(card => card.name === 'United States')];
      nextRound();
    });
    await expect(page.locator('#silhouette-img')).toBeVisible();
    await expect(page.locator('#silhouette-img')).toHaveAttribute('viewBox', /.+/);
    const art = await page.locator('#silhouette-img path').boundingBox();
    expect(Math.max(art.width, art.height)).toBeGreaterThan(200);
    const stage = await page.locator('.game-stage').boundingBox();
    expect(stage.height).toBeGreaterThanOrEqual(art.height);
    const heading = await page.locator('#btn-game-home').boundingBox();
    await expect(page.locator('#btn-game-home .earthling-brand')).toHaveText('earthling game');
    const timer = await page.locator('#timer-container').boundingBox();
    expect(heading.y + heading.height).toBeLessThan(stage.y);
    expect(heading.x + heading.width).toBeLessThan(timer.x);
    for (const selector of ['#silhouette-box', '#flag-hint', '#choices', '#btn-show-flag', '#btn-show-region', '#btn-skip']) {
      await expectInViewport(page, page.locator(selector));
    }
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1 && scrollY === 0)).toBe(true);
    await page.screenshot({path:`test-results/quiz-stage-${viewport.width}.png`,scale:'css'});
    await page.locator('#btn-show-flag').click();
    await page.locator('#btn-show-region').click();
    await expect(page.locator('#flag-hint')).toHaveClass(/flag-revealed/);
    for (const selector of ['#choices', '#region-reveal-card', '#btn-skip']) await expectInViewport(page, page.locator(selector));
    await page.evaluate(() => handleAnswer(true, null, 1));
    await expect(page.locator('#feedback')).toBeVisible();
    await expect(page.locator('#game-stage-title')).toBeHidden();
    await page.locator('#btn-feedback-next').click();
    await expect(page.locator('#game-stage-title')).toBeVisible();
    await page.locator('#btn-game-home').click();
    await page.locator('#btn-quit-yes').click();
    await startLauncherGame(page, 'shapes', 'earthling');
    await page.locator('#btn-show-options').click();
    await expect(page.locator('#choices .choice-btn:not(.hidden)')).toHaveCount(6);
    await page.locator('#btn-show-region').click();
    for (const selector of ['#silhouette-box', '#choices', '#region-reveal-card', '#btn-skip']) await expectInViewport(page, page.locator(selector));
    await page.setViewportSize({width:1280,height:800});
    await expect(page.locator('#game-stage-region > .game-card-heading #game-stage-title')).toBeVisible();
  });
}
test('mobile launcher keeps all activity paths in a short viewport', async ({page}) => {
  await page.setViewportSize({width:320,height:568});
  await page.locator('#btn-mode-challenge').click();
  for (const id of ['btn-explore-hunt','btn-challenge-hunt','btn-challenge-shapes','btn-open-worldle']) {
    await expectInViewport(page, page.locator('#'+id));
  }
});
test('Daily keeps outline, input and suggestion visible above a simulated keyboard', async ({page}) => {
  await page.locator('#btn-open-worldle').click();
  await page.setViewportSize({width:390,height:440});
  await page.locator('#worldle-guess-input').fill('uzb');
  await expect(page.locator('.worldle-silhouette-card')).toBeInViewport();
  await expect(page.locator('#worldle-guess-input')).toBeInViewport();
  await expect(page.getByRole('option',{name:/Uzbekistan/})).toBeInViewport();
  await page.screenshot({path:'test-results/mobile-native-daily-keyboard.png'});
});
test('Hunt uses the compact HUD and desktop restores original navigation ownership', async ({page}) => {
  await page.evaluate(() => GeoWars.activities.startHunt());
  await expect(page.locator('#explorer-hunt-hud')).toBeInViewport();
  await expect(page.locator('.activity-context')).toBeHidden();
  await expect(page.locator('body > .atlas-utility-menu')).toBeHidden();
  await expect(page.locator('body > .atlas-primary-nav')).toBeHidden();
  await page.screenshot({path:'test-results/mobile-native-hunt.png'});
  await page.setViewportSize({width:1280,height:800});
  await expect(page.locator('.atlas-header > .atlas-utility-menu')).toBeVisible();
  await expect(page.locator('body')).not.toHaveClass(/mobile-globe/);
});

for (const viewport of [{width:320,height:568}, {width:756,height:533}, {width:844,height:390}]) {
  test(`${viewport.width}: country peek keeps capital in the header and available prices beside each other`, async ({page}) => {
    await page.setViewportSize(viewport);
    await page.evaluate(() => GeoWars.explorer.selectCountry(countryCards.find(card=>card.name==='Canada').id));
    const capital = page.locator('.country-peek-capital');
    const coke = page.locator('.country-peek-coke');
    await expect(capital).toContainText('Ottawa');
    await expect(coke).toContainText('Cola · 330 ml');
    await expect(coke.locator('strong')).toHaveText(await page.locator('#explorer-economics-coke').textContent());
    await expect(page.locator('.country-sheet-peek')).toContainText('Big Mac');
    const capitalBox=await capital.boundingBox(), cokeBox=await coke.boundingBox();
    expect(cokeBox.y).toBeGreaterThanOrEqual(capitalBox.y+capitalBox.height);
    expect(await coke.locator('strong').evaluate(e=>Number(getComputedStyle(e).fontWeight))).toBeGreaterThanOrEqual(600);
    const more=page.locator('#country-sheet-toggle');
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await expectInViewport(page, more);
    expect((await more.boundingBox()).y).toBeGreaterThanOrEqual(cokeBox.y+cokeBox.height);
    expect(await more.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    await more.click();
    await expect(more).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#explorer-more-details')).toHaveJSProperty('open',true);
    await expect(coke).toBeVisible();
    await more.click();
    // Missing cola data retains its label; the available Big Mac remains separate.
    await page.locator('#explorer-economics-coke').evaluate(e=>e.textContent='Data unavailable');
    await expect(coke).toContainText('Data unavailable');
    await expect(page.locator('.country-sheet-peek')).toContainText('Big Mac');
    await page.evaluate(()=>GeoWars.explorer.selectCountry(countryCards.find(card=>card.name==='Kazakhstan').id));
    await expect(page.locator('#explorer-country-name')).toHaveText('Kazakhstan');
    await expect(coke).toBeVisible();
    await expect(coke.locator('strong')).toHaveText(await page.locator('#explorer-economics-coke').textContent());
    await page.screenshot({path:`test-results/country-peek-${viewport.width}.png`,scale:'css'});
    await page.locator('.mobile-search-toggle').click();
    await (await openExplorerSearch(page)).fill('Åland');
    await page.getByRole('option',{name:/^Åland Islands/}).click();
    await expect(coke).toBeHidden();
  });
}

for (const viewport of [{width:390,height:844}, {width:844,height:390}]) test(`${viewport.width}: subtle rotation arrows move the globe without selecting a country`, async ({page}) => {
  await page.setViewportSize(viewport);
  await expect(page.locator('.country-peek-coke')).toBeVisible();
  await expect(page.locator('.country-peek-coke strong')).toHaveText(/\$\d/);
  await page.locator('#btn-explorer-reset').click();
  const before=await page.evaluate(()=>GeoWars.explorer.getState());
  await page.locator('#btn-explorer-rotate-left').click();
  const left=await page.evaluate(()=>GeoWars.explorer.getState());
  expect(left.longitude).not.toBe(before.longitude);
  expect(left.latitude).toBe(before.latitude);
  expect(left.selectedCountryId).toBe(before.selectedCountryId);
  await page.locator('#btn-explorer-rotate-right').click();
  expect((await page.evaluate(()=>GeoWars.explorer.getState())).longitude).toBeCloseTo(before.longitude);
  await expect(page.locator('.explorer-globe-controls')).toHaveCSS('backdrop-filter','none');
  await page.screenshot({path:`test-results/rotation-arrows-${viewport.width}.png`,scale:'css'});
  for (const selector of ['#btn-explorer-reset','#btn-explorer-rotate-left','#btn-explorer-rotate-right']) {
    const box=await page.locator(selector).boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(44); expect(box.height).toBeGreaterThanOrEqual(44);
  }
  await page.evaluate(()=>GeoWars.activities.startHunt());
  await expect(page.locator('#btn-explorer-rotate-left')).toBeHidden();
  await expect(page.locator('#btn-explorer-rotate-right')).toBeHidden();
});

for (const viewport of [{width:320,height:568}, {width:670,height:538}, {width:844,height:390}]) {
  test(`${viewport.width}: country controls and expanded facts stay compact`, async ({page}) => {
    await page.setViewportSize(viewport);
    await expect(page.locator('.mobile-search-toggle .mobile-search-icon')).toBeVisible();
    await expect(page.locator('.mobile-search-toggle .mobile-search-icon')).toHaveCSS('fill','none');
    await page.locator('.mobile-search-toggle').click();
    await (await openExplorerSearch(page)).fill('Canada');
    await page.getByRole('option',{name:/^Canada/}).click();
    const capital=page.locator('.country-peek-capital dd');
    await expect(capital).toHaveText('Ottawa');
    expect(await capital.evaluate(e=>Number(getComputedStyle(e).fontWeight))).toBeGreaterThanOrEqual(700);
    const camera=await page.locator('.explorer-globe-controls').boundingBox();
    const peek=await page.locator('.explorer-info-panel').boundingBox();
    expect(camera.x).toBeLessThan(32);
    expect(camera.y).toBeGreaterThan(viewport.height*.4);
    expect(camera.x+camera.width <= peek.x || camera.y+camera.height <= peek.y).toBe(true);
    await page.screenshot({path:`test-results/compact-peek-${viewport.width}.png`,scale:'css'});
    await page.locator('#country-sheet-toggle').click();
    await expect(page.locator('#atlas-utility-menu')).toHaveJSProperty('inert',true);
    await expect(page.locator('#atlas-utility-menu > summary')).toBeHidden();
    const zoom=page.locator('#btn-explorer-focus-country');
    await expect(zoom).toBeVisible();
    expect((await zoom.boundingBox()).width).toBeLessThan(150);
    expect(await zoom.evaluate(e=>parseFloat(getComputedStyle(e).fontSize))).toBeLessThanOrEqual(12);
    for (const selector of ['#explorer-country-languages','#explorer-country-currency']) {
      expect(await page.locator(selector).evaluate(e=>parseFloat(getComputedStyle(e).fontSize))).toBeLessThanOrEqual(12);
    }
    await expect(page.locator('#explorer-country-population')).toHaveText('~40 million');
    const population=await page.locator('#explorer-country-population').evaluate(e=>({height:e.getBoundingClientRect().height,line:parseFloat(getComputedStyle(e).lineHeight)}));
    expect(population.height).toBeLessThanOrEqual(population.line+1);
    await page.locator('.explorer-info-panel').evaluate(e=>e.scrollTop=0);
    await page.screenshot({path:`test-results/compact-details-${viewport.width}.png`,scale:'css'});
    await page.locator('#country-sheet-toggle').click();
    await expect(page.locator('#atlas-utility-menu')).toHaveJSProperty('inert',false);
    await expect(page.locator('#atlas-utility-menu > summary')).toBeVisible();
  });
}

test('population indicators cover four size ranges and retain their numeric values', async ({page}) => {
  for (const [name,tier] of [['Iceland','1'],['Jamaica','2'],['Canada','3'],['India','4']]) {
    await page.evaluate(name=>GeoWars.explorer.selectCountry(countryCards.find(card=>card.name===name).id),name);
    await expect(page.locator('#explorer-country-population')).toHaveAttribute('data-population-tier',tier);
    await expect(page.locator('#explorer-population-icon use')).toHaveAttribute('href',new RegExp(`#icon-population-${tier}$`));
    await expect(page.locator('#explorer-country-population')).not.toContainText('people');
    await expect(page.locator('#explorer-country-population')).toContainText(/\d/);
  }
  await page.locator('.mobile-search-toggle').click();
  await (await openExplorerSearch(page)).fill('Åland');
  await page.getByRole('option',{name:/^Åland Islands/}).click();
  await expect(page.locator('#explorer-country-population')).toHaveText('30,836');
  await expect(page.locator('#explorer-country-population')).toHaveAttribute('title',/end of 2025/);
});

for (const viewport of [{width:320,height:568},{width:844,height:390},{width:1280,height:800}]) {
  test(`${viewport.width}: highlighted mode words and quiet browsing controls`, async ({page}) => {
    await page.setViewportSize(viewport);
    if (await page.locator('body').getAttribute('data-activity')!=='home') await page.locator('#btn-mode-challenge').click();
    await expect(page.locator('#atlas-challenge-hunt-title .mode-word')).toHaveText('globe.');
    await expect(page.locator('#atlas-challenge-quiz-title .mode-word')).toHaveText('shape.');
    await page.screenshot({path:`test-results/mode-highlights-${viewport.width}.png`,scale:'css'});
    await openLauncher(page);
    await page.locator('#btn-explore-shapes').click();
    await page.locator('#atlas-shape-country').selectOption('2');
    const left=page.locator('#btn-atlas-shape-previous'), right=page.locator('#btn-atlas-shape-next');
    for (const button of [left,right]) {
      await expectInViewport(page, button);
      await expect(button).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
      const box=await button.boundingBox();expect(box.width).toBeGreaterThanOrEqual(44);expect(box.height).toBeGreaterThanOrEqual(44);
    }
    expect(await left.locator('path').getAttribute('d')).toBe(await page.locator('#btn-explorer-rotate-left path').getAttribute('d'));
    await right.click(); await expect(page.locator('#atlas-shape-country')).not.toHaveValue('2');
    await left.click(); await expect(page.locator('#atlas-shape-country')).toHaveValue('2');
    await expect(page.locator('#activity-context')).toBeHidden();
    await page.screenshot({path:`test-results/shape-chevrons-${viewport.width}.png`,scale:'css'});
    await page.locator('#btn-atlas-globe').click();
    await expect(page.locator('.explorer-search .explorer-place-filters')).toHaveCount(0);
    await expect(page.locator('.explorer-place-filters')).toBeHidden();
    await page.locator('#app-settings > summary').click();
    await expect(page.locator('[data-explorer-place-filter="all"]')).toHaveAttribute('aria-pressed','true');
    await page.locator('[data-explorer-place-filter="regions"]').click();
    expect(await page.evaluate(()=>GeoWars.explorer.getState().placeFilter)).toBe('regions');
    await page.locator('#settings-close').click();
    if(viewport.width<960) await page.locator('.mobile-search-toggle').click();
    await (await openExplorerSearch(page)).fill('Greenland');
    await page.getByRole('option',{name:/^Greenland/}).click();
    await expect(page.locator('#explorer-country-name')).toHaveText('Greenland');
    expect(await page.evaluate(()=>GeoWars.explorer.getState().placeFilter)).toBe('regions');
  });
}
