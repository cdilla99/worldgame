import { openLauncher, startLauncherGame } from './helpers/navigation.mjs';
import {test,expect} from '@playwright/test';
test('between-round hook is disabled by default and honors completed-round caps with a mock provider',async({page})=>{
 await page.route(/^https:\/\//,r=>r.abort());await page.goto('/');await page.clock.install();
 await expect.poll(()=>page.evaluate(()=>Boolean(window.EarthlingAdBreaks))).toBe(true);
 expect(await page.evaluate(()=>EarthlingAdBreaks.snapshot().providerInstalled)).toBe(false);
 await page.evaluate(()=>{window.__adRequests=0;AudioEngine.setEnabled(false);EarthlingAdBreaks.installProvider({cancelPending(){},requestBreak(cb){window.__adRequests++;cb.started();setTimeout(()=>cb.finished(),500);}},true);});
 await startLauncherGame(page, 'shapes');
 for(let round=0;round<3;round++){
  for (let second = 0; second < 61; second++) await page.clock.fastForward(1000);
  await expect(page.locator('#results')).toBeVisible();
  expect(await page.evaluate(()=>EarthlingAdBreaks.snapshot().completedRounds)).toBe(round+1);
  if(round<2){await page.locator('#btn-again').click();expect(await page.evaluate(()=>window.__adRequests)).toBe(0);}
 }
 await page.locator('#btn-again').click();expect(await page.evaluate(()=>window.__adRequests)).toBe(1);
 expect(await page.evaluate(()=>document.querySelector('.app').inert)).toBe(true);
 await page.clock.runFor(600);await expect(page.locator('#game')).toBeVisible();
 expect(await page.evaluate(()=>document.querySelector('.app').inert)).toBe(false);
 expect(await page.evaluate(()=>AudioEngine.isEnabled())).toBe(false);
});
