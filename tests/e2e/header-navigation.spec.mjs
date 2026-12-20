import {test,expect} from '@playwright/test';
import { openExplorerSearch, openLauncher } from './helpers/navigation.mjs';
test.use({viewport:{width:1280,height:800},hasTouch:true});
test.beforeEach(async({page})=>{await page.route(/^https:\/\//,r=>r.abort());await page.goto('/');await openLauncher(page);});
test('desktop header uses plain navigation and one accessible signed-out account menu',async({page})=>{
  await expect(page.locator('body')).toHaveAttribute('data-activity','home');
  await expect(page.locator('.atlas-header')).toHaveCSS('border-bottom-width','0px');
  for(const id of ['btn-home-leaderboard','btn-open-worldle']) {
    const button=page.locator('#'+id);
    await expect(button).toBeVisible();
    await expect(button).toHaveCSS('border-top-width','0px');
    await expect(button).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
    if(id==='btn-home-leaderboard') {
      await expect(button.locator('svg')).toBeVisible();
      await expect(button.locator('svg')).toHaveCSS('color','rgb(242, 140, 40)');
      await expect(button).toHaveCSS('color','rgb(241, 238, 229)');
    } else await expect(button.locator('svg')).toBeHidden();
  }
  await expect(page.locator('#btn-activity-daily')).toBeHidden();
  await expect(page.locator('#btn-header-google')).toBeHidden();
  const account=page.locator('#atlas-utility-menu > summary');
  await expect(account.locator('.player-menu-guest')).toBeVisible();
  await account.focus(); await expect(account).toBeFocused();
  await account.evaluate(element=>element.blur());
  await page.screenshot({path:'test-results/header-plain-desktop.png'});
  await account.click();
  await expect(page.locator('#atlas-utility-panel')).toBeVisible();
  await page.locator('#btn-menu-signup').click();
  await expect(page.locator('#player-profile-modal')).toBeVisible();
  await expect(page.locator('#player-profile-title')).toBeFocused();
});

test('desktop navigation has readable spacing without crowding the brand or account',async({page})=>{
  for(const width of [768,1024,1280,1440]) {
    await page.setViewportSize({width,height:800});
    await page.reload();
    const geometry=await page.evaluate(()=>{
      const rect=selector=>document.querySelector(selector).getBoundingClientRect();
      const brand=rect('.atlas-header .explorer-brand');
      const buttons=['#btn-mode-explore','#btn-mode-challenge','#btn-open-worldle'].map(rect);
      const leaderboard=rect('#btn-home-leaderboard');
      const account=rect('#atlas-utility-menu > summary');
      return {gaps:[buttons[1].left-buttons[0].right,buttons[2].left-buttons[1].right],
        brandGap:buttons[0].top >= brand.bottom ? buttons[0].top-brand.bottom : buttons[0].left-brand.right,
        leaderboardGap:buttons[0].top >= leaderboard.bottom ? buttons[0].top-leaderboard.bottom : leaderboard.left-buttons[2].right,
        accountGap:account.left-leaderboard.right,overflow:document.documentElement.scrollWidth>innerWidth};
    });
    expect(geometry.gaps).toEqual([16,16]);
    expect(geometry.brandGap).toBeGreaterThanOrEqual(width <= 1100 ? 0 : 16);
    expect(geometry.leaderboardGap).toBeGreaterThanOrEqual(width <= 1100 ? 0 : 16);
    expect(geometry.accountGap).toBeGreaterThanOrEqual(28);
    expect(geometry.overflow).toBe(false);
    await page.screenshot({path:`test-results/header-rhythm-${width}.png`});
  }
  const leaderboard=page.locator('#btn-home-leaderboard');
  await leaderboard.focus();
  await expect(leaderboard.locator('.activity-action-label')).toHaveCSS('text-decoration-line','underline');
  await page.keyboard.press('Enter');
  await expect(page.locator('#leaderboard-dialog')).toBeVisible();
});
test('signed-in header keeps the player menu without a separate sign-in action',async({page})=>{
  await page.evaluate(async()=>{
    GeoWarsDB.getIdentity=async()=>({displayName:'Alex',claimed:true,local:false});
    GeoWarsDB.isClaimed=()=>true;
    await renderPlayerContext();
  });
  await expect(page.locator('#atlas-utility-menu')).toHaveAttribute('data-signed-in','true');
  await expect(page.locator('.atlas-header .player-menu-name')).toHaveText('Alex');
  await expect(page.locator('.player-menu-guest')).toBeHidden();
  await expect(page.locator('#btn-header-google')).toBeHidden();
  await page.screenshot({path:'test-results/header-plain-signed-in.png'});
});
test('phone portrait and landscape keep one compact player/preferences control',async({page})=>{
  for(const viewport of [{width:390,height:844},{width:844,height:390}]) {
    await page.setViewportSize(viewport); await page.reload();
    await expect(page.locator('body > .atlas-utility-menu')).toBeVisible();
    await expect(page.locator('.player-menu-guest')).toBeHidden();
    await expect(page.locator('#btn-header-google')).toBeHidden();
    await page.locator('body > .atlas-utility-menu > summary').click();
    await expect(page.locator('#atlas-utility-panel')).toBeVisible();
    await page.locator('#btn-close-player-panel').click();
    await page.locator('#app-settings > summary').click();
    await expect(page.locator('#btn-sound-effects')).toBeVisible();
    await page.locator('#settings-close').click();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
});
test('desktop place details retain expansion through layout sync and new selections, and close on request',async({page})=>{
  await openLauncher(page);
  await page.locator('#btn-explore-hunt').click();
  await (await openExplorerSearch(page)).fill('Egypt');
  await page.getByRole('option',{name:/^Egypt/}).click();
  const details=page.locator('#explorer-more-details');
  await details.locator('summary').click();
  await page.evaluate(async()=>{
    GeoWars.mobile.sync();
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  });
  await expect(details).toHaveJSProperty('open',true);
  await page.locator('#atlas-utility-menu > summary').click();
  await page.locator('#atlas-utility-menu > summary').click();
  await expect(details).toHaveJSProperty('open',true);
  await details.locator('summary').click();
  await expect(details).toHaveJSProperty('open',false);
  // Exercise the existing details action even when desktop presents the summary instead.
  await page.locator('#btn-explorer-view-details').evaluate(button=>button.click());
  await page.evaluate(async()=>{
    GeoWars.mobile.sync();
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  });
  await expect(details).toHaveJSProperty('open',true);
  await (await openExplorerSearch(page)).fill('Canada');
  await page.getByRole('option',{name:/^Canada/}).click();
  await expect(page.locator('#explorer-country-name')).toHaveText('Canada');
  await expect(details).toHaveJSProperty('open',true);
  await details.locator('summary').click();
  await expect(details).toHaveJSProperty('open',false);
});
