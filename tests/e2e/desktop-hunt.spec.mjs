import {test,expect} from '@playwright/test';
import {sampleAccount} from './helpers/santa-account.mjs';

for(const viewport of [{width:1280,height:720},{width:1440,height:900}])for(const dpr of [1,2]){
  test.describe(`${viewport.width} at ${dpr}x`,()=>{
    test.use({viewport,deviceScaleFactor:dpr,isMobile:false,hasTouch:false,reducedMotion:'reduce'});
    test('desktop Hunt accepts real mouse guesses and shows feedback in a centred layout',async({page})=>{
      const errors=[];page.on('pageerror',error=>errors.push(error.message));
      await sampleAccount(page);
      await page.goto('/');
      await page.locator('#btn-mode-challenge').click();
      // Fix only the target sequence; guesses below use actual pointer events.
      await page.evaluate(()=>{
        GeoWarsLearning.createAdaptiveSession=()=>null;
        GeoWarsLearning.selectAdaptiveCountry=(pool,previous)=>pool.find(c=>c.name===(countryCards.find(c=>c.id===previous)?.name==='Brazil'?'Argentina':'Brazil'))||pool[0];
      });
      await page.locator('#btn-challenge-hunt').click();
      await expect(page.locator('#activity-settings-dialog')).toBeVisible();
      await page.locator('#play-difficulty').selectOption('adaptive');
      await expect(page.locator('#btn-activity-start')).toHaveText('Start Hunt');
      await page.locator('#btn-activity-start').click();
      await expect.poll(()=>page.evaluate(()=>GeoWars.explorer.getState().huntActive)).toBe(true);
      await expect(page.locator('#explorer-hunt-target')).toHaveText('Brazil');
      const canvas=page.locator('#explorer-globe-canvas');
      await expect(canvas).toBeInViewport({ratio:1});
      await expect(page.locator('#activity-context')).toBeHidden();
      await expect(page.locator('.explorer-stage-heading')).toBeHidden();
      await expect(page.locator('#explorer-hunt-feedback')).toBeVisible();
      for(const control of await page.locator('.explorer-globe-controls button').all()) await expect(control).toBeInViewport({ratio:1});
      const box=await canvas.boundingBox();
      expect(Math.abs(box.x+box.width/2-viewport.width/2)).toBeLessThan(2);
      await canvas.click({position:{x:box.width*.5,y:box.height*.5}});
      await expect.poll(()=>page.evaluate(()=>GeoWars.explorer.getState().huntGuesses)).toBe(1);
      await expect(page.locator('#explorer-hunt-feedback')).toHaveClass(/is-wrong/);
      await expect(page.locator('#explorer-hunt-feedback')).toBeInViewport({ratio:1});
      await expect(page.locator('#explorer-hunt-feedback-distance')).toHaveText(/km/);
      await page.screenshot({path:`test-results/desktop-hunt-wrong-${test.info().project.name}-${viewport.width}-${dpr}.png`,scale:'css'});
      // Brazil's interior at roughly 53 W, 10 S in the default orthographic view.
      await canvas.click({position:{x:box.width*.234,y:box.height*.65}});
      await expect(page.locator('#explorer-hunt-score')).toHaveText('1');
      await expect(page.locator('#explorer-hunt-feedback')).toHaveClass(/is-correct/);
      await expect(page.locator('#explorer-hunt-feedback-distance')).toHaveText('+1 found');
      await expect(page.locator('#explorer-hunt-target')).toHaveText('Argentina');
      const longitude=await page.evaluate(()=>GeoWars.explorer.getState().longitude);
      await page.mouse.move(box.x+box.width*.5,box.y+box.height*.5);
      await page.mouse.down();await page.mouse.move(box.x+box.width*.5+70,box.y+box.height*.5,{steps:6});await page.mouse.up();
      expect(await page.evaluate(()=>GeoWars.explorer.getState().longitude)).not.toBe(longitude);
      await page.locator('#btn-explorer-hunt-exit').click();
      await expect.poll(()=>page.evaluate(()=>GeoWars.explorer.getState().huntActive)).toBe(false);
      await expect(page.locator('#explorer-hunt-summary')).toBeVisible();
      expect(errors).toEqual([]);
    });
  });
}
