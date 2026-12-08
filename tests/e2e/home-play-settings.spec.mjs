import { openLauncher, startLauncherGame } from './helpers/navigation.mjs';
import { expect, test } from '@playwright/test';
import { sampleAccount } from './helpers/santa-account.mjs';
test.use({ reducedMotion: 'reduce', hasTouch: true });
test.beforeEach(async ({ page }) => { await page.route(/^https:\/\//, route => route.abort()); });

for (const viewport of [{ width:320,height:568 },{ width:390,height:844 },{ width:640,height:900 },{ width:844,height:390 },{ width:1440,height:900 }]) {
  test(`${viewport.width}: Play setup, cancellation, presets, Start and one-tap Explore`, async ({ page,browserName }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await openLauncher(page);
    const phone = viewport.width < 768 || (viewport.width <= 960 && viewport.height <= 500);
    await expect(page.getByRole('button',{name:'Explore the globe',exact:true})).toBeVisible();
    await expect(page.getByRole('button',{name:'Learn country shapes',exact:true})).toBeVisible();
    await expect(page.locator('#btn-activity-daily')).toBeHidden();
    await expect(page.locator('#btn-open-worldle')).toBeVisible();
    for (const activity of ['hunt','shapes']) {
      const play = page.locator(`#btn-challenge-${activity}`);
      if (phone) {
        await page.locator('#btn-home-difficulty').click();
        await page.locator('#activity-settings-dialog [data-level="cadet"]').click();
        await page.locator('#btn-home-region').click();
        await page.locator('#activity-settings-dialog [data-continent="Europe"]').click();
        await play.click();
        await expect(page.locator('#activity-settings-dialog')).toBeHidden();
      } else {
        await play.click();
        const dialog = page.locator('#activity-settings-dialog');
        await expect(dialog).toHaveAccessibleName(activity==='hunt'?'Country Hunt':'Shape Quiz');
        await expect(page.locator('#btn-activity-start')).toHaveText(activity==='hunt'?'Start Hunt':'Start Quiz');
        await expect(page.locator('#game')).toBeHidden();
        expect(await page.evaluate(()=>GeoWars.explorer.getState().huntActive)).toBe(false);
        await page.getByLabel('Difficulty',{exact:true}).selectOption('cadet');
        await page.getByLabel('Region',{exact:true}).selectOption('Europe');
        await page.locator('#btn-close-activity-settings').click();
        await expect(play).toBeFocused();
        await play.click();
        await expect(page.locator('#play-difficulty')).toHaveValue('cadet');
        await expect(page.locator('#play-region')).toHaveValue('Europe');
        expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
        await page.locator('#btn-activity-start').click();
      }
      if (activity==='hunt') {
        await expect.poll(()=>page.evaluate(()=>GeoWars.explorer.getState().huntActive)).toBe(true);
        expect(await page.evaluate(()=>GeoWars.activities.getHuntOptions())).toEqual({level:'cadet',continent:'Europe'});
        await page.locator('#btn-explorer-home').click();
        await page.locator('#btn-hunt-switch-yes').click();
      } else {
        await expect(page.locator('#game')).toBeVisible();
        expect(await page.evaluate(()=>state.level)).toBe('cadet');
        await page.locator('#btn-game-home').click();
        await expect(page.locator('#quit-confirm')).toBeVisible();
        await page.locator('#btn-quit-yes').click();
        await openLauncher(page);
      }
    }
    await page.getByRole('button',{name:'Explore the globe',exact:true}).click();
    await expect(page.locator('#activity-settings-dialog')).not.toBeVisible();
    await expect(page.locator(phone ? '.mobile-search-toggle' : '#explorer-country-search')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  });
}

test('personal best uses actual complete local runs with matching settings',async({page})=>{
  await page.setViewportSize({ width: 1440, height: 900 });
  await sampleAccount(page);
  await page.addInitScript(() => localStorage.setItem('earthling-quiz-preferences', JSON.stringify({ level: 'adaptive', mode: 'sprint', continent: 'all' })));
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => GeoWarsDB.isClaimed())).toBe(true);
  await page.evaluate(()=>{
    localStorage.setItem('geowars-ranked-history:player:' + GeoWarsProfiles.active().id,JSON.stringify([
      {mode:'hunt',level:'adaptive',region:'all',duration:60,score:14},
      {mode:'hunt',level:'adaptive',region:'all',duration:20,score:99},
      {mode:'sprint',level:'adaptive',region:'all',duration:60,score:40}
    ]));
    GeoWars.activities.home();
  });
  await expect(page.locator('#home-hunt-best')).toHaveCount(0);
  await page.locator('#btn-challenge-hunt').click();
  await expect(page.locator('#play-personal-best')).toContainText('14 countries');
  await page.locator('#btn-close-activity-settings').click();
  await page.locator('#btn-challenge-shapes').click();
  await expect(page.locator('#play-personal-best')).toContainText('40 points');
  await page.locator('#btn-close-activity-settings').click();
  await page.locator('#btn-home-leaderboard').click();
  await expect(page.locator('#leaderboard-dialog')).toBeVisible();
});

for (const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390},{width:1440,height:900}]) {
 test(`${viewport.width}: results emphasize score and replay while retaining details`,async({page,browserName})=>{
  await sampleAccount(page);
  await page.addInitScript(() => localStorage.setItem('earthling-quiz-preferences', JSON.stringify({ level: 'adaptive', mode: 'sprint', continent: 'all' })));
  await page.setViewportSize(viewport);await page.goto('/');
  await expect.poll(() => page.evaluate(() => GeoWarsDB.isClaimed())).toBe(true);
  await startLauncherGame(page, 'shapes');
  await page.evaluate(()=>{
    const cards = countryCards.slice(0, 12);
    state.roundHistory = cards.map((card, index) => ({ card, correct: index % 2 === 0, revealed: false }));
    endGame();
  });
  await expect(page.locator('#res-score')).toBeVisible();
  await expect(page.locator('#res-streak')).not.toBeVisible();
  await expect(page.locator('#btn-again')).toHaveText('Play again');
  await expect(page.locator('#btn-again')).toBeInViewport({ratio:1});
  await expect(page.locator('.review-row')).toHaveCount(12);
  expect(await page.locator('#game-review').evaluate(el => ({
    overflow: getComputedStyle(el).overflowY,
    fits: el.scrollHeight <= el.clientHeight + 1
  }))).toEqual({overflow:'visible', fits:true});
  await page.locator('.review-row').last().scrollIntoViewIfNeeded();
  await expect(page.locator('.review-row').last()).toBeInViewport();
  await page.screenshot({path:`test-results/simple-results-${browserName}-${viewport.width}.png`,fullPage:true});
  await page.locator('#quiz-result-details > summary').click();
  await expect(page.locator('#res-correct')).toBeVisible();
  await page.locator('#quiz-next-difficulty').getByRole('button',{name:'Medium',exact:true}).click();
  await expect(page.locator('#res-level')).toHaveText('Auto');
  await expect(page.locator('#btn-again')).toHaveText('Play Medium');
  await page.locator('#btn-again').click();
  expect(await page.evaluate(()=>state.level)).toBe('explorer');
  await page.evaluate(()=>endGame());
  await expect(page.locator('#quiz-result-details')).not.toHaveJSProperty('open',true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 });
}

test('desktop place details stay in the adjacent panel and leaderboard text is readable', async ({page}) => {
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/');
  await openLauncher(page);
  await page.getByRole('button',{name:'Explore the globe',exact:true}).click();
  await expect(page.locator('#btn-explorer-view-details')).toBeHidden();
  await expect(page.locator('.explorer-info-panel')).toBeVisible();
  await page.evaluate(()=>GeoWars.activities.home());
  await page.locator('#btn-home-leaderboard').click();
  await expect(page.locator('#leaderboard-close svg')).toBeVisible();
  await expect(page.locator('#leaderboard-name-rule')).toContainText('3–20 letters');
  const html = await page.locator('body').textContent();
  expect(html).not.toMatch(/\u00c3\u2014|\u00e2\u20ac|\u00f0\u0178/);
  await page.locator('#leaderboard-close').click();
  await expect(page.locator('#leaderboard-dialog')).toBeHidden();
});
