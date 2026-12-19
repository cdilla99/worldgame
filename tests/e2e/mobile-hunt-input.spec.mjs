import {test,expect} from '@playwright/test';
import { sampleAccount } from './helpers/santa-account.mjs';
const flag=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="28"><path fill="#209c49" d="M0 0h40v28H0z"/><path fill="#ffdf00" d="m20 3 16 11-16 11L4 14z"/><circle fill="#002776" cx="20" cy="14" r="7"/></svg>');

async function tapBrazil(page){
  const box=await page.locator('#explorer-globe-canvas').boundingBox();
  const view=await page.evaluate(()=>GeoWars.explorer.getState());
  const rad=d=>d*Math.PI/180,lambda=rad(-53-view.longitude),phi=rad(-10),phi0=rad(view.latitude);
  const radius=box.width*.45*view.zoom;
  await page.touchscreen.tap(box.x+box.width/2+radius*Math.cos(phi)*Math.sin(lambda),box.y+box.height/2-radius*(Math.cos(phi0)*Math.sin(phi)-Math.sin(phi0)*Math.cos(phi)*Math.cos(lambda)));
}
for(const viewport of [{width:320,height:568},{width:390,height:844},{width:477,height:667},{width:844,height:390}])for(const motion of ['no-preference','reduce']){
  test.describe(`${viewport.width} ${motion}`,()=>{
    test.use({viewport,isMobile:true,hasTouch:true,reducedMotion:motion});
    test('real touch guesses show readable feedback and the target flag; desktop survives resize',async({page,browserName})=>{
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await sampleAccount(page);
      await page.route('https://flagcdn.com/**',r=>r.fulfill({contentType:'image/svg+xml',body:flag}));
      await page.addInitScript(() => localStorage.setItem('earthling-quiz-preferences', JSON.stringify({ level: 'adaptive', mode: 'sprint', continent: 'all' })));
      await page.goto('/');
      await expect.poll(() => page.evaluate(() => GeoWarsDB.isClaimed())).toBe(true);
      await page.evaluate(()=>{
        GeoWarsLearning.selectAdaptiveCountry=(pool,previous)=>pool.find(c=>c.name===(countryCards.find(c=>c.id===previous)?.name==='Brazil'?'Argentina':'Brazil'))||pool[0];
        GeoWars.activities.home();
      });
      await expect(page.locator('body')).toHaveAttribute('data-activity','home');
      await page.locator('#btn-challenge-hunt').tap();
      await expect(page.locator('#explorer-hunt-target')).toHaveText('Brazil');
      const targetFlag=page.locator('#explorer-hunt-target-flag');
      await expect(targetFlag).toBeVisible();
      await expect(targetFlag.locator('img')).toBeVisible();
      await expect.poll(()=>targetFlag.locator('img').evaluate(i=>i.complete&&i.naturalWidth>0)).toBe(true);
      const canvas=page.locator('#explorer-globe-canvas'),feedback=page.locator('#explorer-hunt-feedback');
      const box=await canvas.boundingBox();
      await canvas.tap({position:{x:box.width*.5,y:box.height*.5}});
      await expect.poll(()=>page.evaluate(()=>GeoWars.explorer.getState().huntGuesses)).toBe(1);
      await expect(feedback).toHaveClass(/is-wrong/);
      await expect(feedback).toBeInViewport({ratio:1});
      await expect(feedback).toHaveCSS('opacity','1');
      await expect(feedback).toHaveCSS('animation-name','none');
      await expect(page.locator('#explorer-hunt-feedback-selected')).toBeVisible();
      const distance=page.locator('#explorer-hunt-feedback-distance');
      await expect(distance).toBeVisible();
      await expect(distance).toHaveText(/km/);
      expect((await distance.boundingBox()).width).toBeGreaterThan(40);
      await expect(page.locator('#explorer-hunt-feedback-direction')).toBeVisible();
      if(viewport.width===390&&motion==='no-preference'){
        await page.waitForTimeout(2700); // Regression: the previous toast faded to zero at 2400ms.
        await expect(feedback).toHaveCSS('opacity','1');
      }
      await page.screenshot({path:`test-results/mobile-hunt-fixed-${browserName}-${viewport.width}-${motion}.png`,scale:'css'});
      await tapBrazil(page);
      await expect(page.locator('#explorer-hunt-score')).toHaveText('1');
      await expect(feedback).toHaveClass(/is-correct/);
      await expect(distance).toHaveText('+1 found');
      await expect(distance).toBeVisible();
      await expect(page.locator('#explorer-hunt-target')).toHaveText('Argentina');
      await expect(targetFlag.locator('img')).toHaveAttribute('src',/\/ar\.png/);
      if(browserName==='chromium'&&viewport.width===390&&motion==='no-preference'){
        const before=await page.evaluate(()=>GeoWars.explorer.getState());
        const cdp=await page.context().newCDPSession(page),x=box.x+box.width*.5,y=box.y+box.height*.5;
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
        for(let step=1;step<=5;step++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+step*12,y}]});
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        expect(await page.evaluate(()=>GeoWars.explorer.getState().longitude)).not.toBe(before.longitude);
        expect(await page.evaluate(()=>GeoWars.explorer.getState().huntGuesses)).toBe(2);
        await tapBrazil(page);
        await expect.poll(()=>page.evaluate(()=>GeoWars.explorer.getState().huntGuesses)).toBe(3);
        await expect(distance).toBeVisible();
        await cdp.detach();
      }
      await page.locator('#explorer-hunt-target').evaluate(el=>el.textContent='Saint Vincent and the Grenadines');
      await expect(page.locator('#explorer-hunt-target')).toBeInViewport({ratio:1});
      await expect(targetFlag).toBeInViewport({ratio:1});
      await expect(page.locator('#btn-explorer-hunt-exit')).toBeInViewport({ratio:1});
      const hud=await page.locator('#explorer-hunt-hud').boundingBox(),fb=await feedback.evaluate(el=>el.getBoundingClientRect().toJSON());
      expect(hud.y+hud.height).toBeLessThanOrEqual(fb.y);
      await page.setViewportSize({width:1280,height:720});
      await expect(page.locator('body')).not.toHaveClass(/mobile-globe/);
      await expect(feedback).toBeInViewport({ratio:1});
      const desktop=await canvas.boundingBox();
      expect(Math.abs(desktop.x+desktop.width/2-640)).toBeLessThan(2);
      await page.locator('#btn-explorer-hunt-exit').click();
      await expect.poll(()=>page.evaluate(()=>GeoWars.explorer.getState().huntActive)).toBe(false);
      expect(errors).toEqual([]);
    });
  });
}
