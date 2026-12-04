import {test,expect} from '@playwright/test';
test.use({hasTouch:true,reducedMotion:'reduce'});
for (const viewport of [{width:320,height:568},{width:844,height:390}]) {
  for (const won of [false,true]) {
    test(`${viewport.width}: returning to ${won?'solved':'unsolved'} daily opens completed puzzle without a popup`, async ({page,browserName}) => {
      await page.setViewportSize(viewport);
      await page.route(/^https:\/\//,r=>r.abort());
      await page.goto('/');
      await page.locator('#btn-open-worldle').click();
      await expect(page.locator('#worldle-shape-art svg')).toBeVisible();
      expect(await page.evaluate(() => GeoWarsDailyWorldle.selectDailyTarget(countryCards, '2026-07-03').id)).not.toBe(197);
      const game=await page.evaluate(()=>{
        const target=GeoWarsDailyWorldle.getDailyGame(countryCards).target;
        return {answer:target.name,wrong:countryCards.filter(c=>c.id!==target.id).slice(0,6).map(c=>c.name)};
      });
      const names=won?[game.answer]:game.wrong;
      for(let i=0;i<names.length;i++) {
        await page.locator('#worldle-guess-input').fill(names[i]);
        await page.locator('#worldle-guess-input').press('Enter');
        await expect(page.locator('.worldle-guess-row:not(.is-empty)')).toHaveCount(i+1);
      }
      // The first completion still presents the actual result.
      await expect(page.locator('#worldle-modal')).toBeVisible();
      await expect(page.locator('#worldle-modal-title')).toHaveText(won?'Solved':'Not solved');
      await page.locator('#btn-worldle-modal-close').click();
      await page.locator('#btn-mode-explore').click();
      await page.locator('#btn-open-worldle').click();
      await page.clock.install();
      await page.clock.runFor(1200);
      await expect(page.locator('#worldle-modal')).toBeHidden();
      await expect(page.locator('#worldle-completed-title')).toHaveText("Today's challenge complete");
      await expect(page.locator('#worldle-completed-summary')).toContainText(game.answer);
      await expect(page.locator('#worldle-completed-summary')).toContainText(won?'Solved in 1 guess':'6 guesses used');
      await expect(page.locator('#worldle-guess-input')).toBeHidden();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      await page.screenshot({path:`test-results/daily-return-${browserName}-${viewport.width}-${won}.png`,fullPage:true});
      await page.locator('#btn-worldle-view-result').click();
      await expect(page.locator('#worldle-modal-title')).toHaveText(won?'Solved':'Not solved');
      await page.locator('#btn-worldle-modal-close').click();
      await page.locator('#btn-worldle-completed-explore').click();
      await expect(page.locator('#explorer-country-name')).toHaveText(game.answer);
    });
  }
}
