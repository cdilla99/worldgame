import {test,expect} from '@playwright/test';
test.use({hasTouch:true,isMobile:true,reducedMotion:'reduce'});
for(const viewport of [{width:320,height:568},{width:360,height:740},{width:390,height:844},{width:430,height:932},{width:844,height:390},{width:1440,height:900}]) {
  test(`${viewport.width}: launcher has balanced artwork, aligned actions and clear settings`,async({page})=>{
    await page.setViewportSize(viewport);
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.route(/^https:\/\//,route=>route.abort());
    await page.goto('/');
    if(await page.locator('body').getAttribute('data-activity')!=='home') await page.locator('#btn-mode-challenge').click();
    await page.evaluate(()=>document.fonts.ready);
    await expect(page.locator('#btn-preview-motion')).toHaveCount(0);
    await expect(page.locator('#activity-hunt-preview canvas')).toBeVisible();
    await expect(page.locator('#activity-shape-preview svg')).toBeVisible();
    for(const id of ['btn-explore-hunt','btn-challenge-hunt','btn-explore-shapes','btn-challenge-shapes']) await expect(page.locator('#'+id)).toBeInViewport({ratio:1});
    const navigationTop=await page.locator('.atlas-primary-nav').evaluate(nav=>getComputedStyle(nav).position==='fixed' && getComputedStyle(nav).display!=='none' ? nav.getBoundingClientRect().top : innerHeight);
    for (const button of await page.locator('.activity-paths button').all()) {
      const box = await button.boundingBox();
      expect(box.y + box.height).toBeLessThanOrEqual(navigationTop);
    }
    const cards=await page.locator('.atlas-challenge-card').evaluateAll(elements=>elements.map(card=>{
      const box=el=>{const r=el.getBoundingClientRect();return{x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
      return {card:box(card),title:box(card.querySelector('h3')),art:box(card.querySelector('.atlas-challenge-stage')),actions:box(card.querySelector('.activity-paths'))};
    }));
    for(const {card,title,art,actions} of cards){
      expect(title.y).toBeGreaterThan(card.y);expect(actions.bottom).toBeLessThan(card.bottom);
      expect(art.right).toBeLessThanOrEqual(card.right);expect(art.y).toBeGreaterThan(card.y);
      if (viewport.width < 960) expect(actions.right).toBeLessThanOrEqual(art.x);
      else expect(actions.y).toBeGreaterThanOrEqual(art.bottom-1);
    }
    if(viewport.width>=768){expect(Math.abs(cards[0].actions.y-cards[1].actions.y)).toBeLessThan(1);}
    await expect(page.locator('#btn-explore-hunt .activity-action-label')).toHaveText('Explore');
    await expect(page.locator('#btn-explore-shapes .activity-action-label')).toHaveText('Learn');
    for (const button of await page.locator('.activity-paths button').all()) {
      const box = await button.boundingBox();
      expect(box.width).toBeLessThan(130);
      if (viewport.width >= 960) expect(box.height).toBe(22);
      else expect(box.height).toBeGreaterThanOrEqual(48);
      if (viewport.width < 960) {
        const label=button.locator('.activity-action-label');
        await expect(label).toHaveCSS('font-size','15px');
        expect((await label.boundingBox()).height).toBeGreaterThanOrEqual(44);
      }
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.screenshot({path:`test-results/launcher-${viewport.width}.png`,scale:'css'});
    if (viewport.width < 960) await expect(page.locator('.activity-home-footer')).toBeHidden();
    await page.locator('#atlas-utility-menu > summary').click();
    const menuLinks = page.locator('.player-about-links a');
    for (const link of await menuLinks.all()) {
      await expect(link).toHaveCSS('text-decoration-line','none');
      await expect(link).toHaveCSS('font-weight','500');
      expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
    }
    const linkBoxes = await menuLinks.evaluateAll(links=>links.map(link=>link.getBoundingClientRect().toJSON()));
    expect(linkBoxes[0].x).toBe(linkBoxes[1].x);
    expect(linkBoxes[1].y).toBeGreaterThanOrEqual(linkBoxes[0].bottom);
    await page.screenshot({path:`test-results/player-menu-links-${viewport.width}.png`,scale:'css'});
    await page.locator('.player-about-links .app-privacy-link').click();
    await expect(page.locator('#privacy-dialog')).toBeVisible();
    await page.locator('#privacy-dialog > header button').click();
    if (!await page.locator('#atlas-utility-menu').evaluate(menu=>menu.open)) await page.locator('#atlas-utility-menu > summary').click();
    await page.locator('.player-about-links a[href="/about.html"]').click();
    await expect(page).toHaveURL(/\/about\.html$/);
    await expect(page.getByRole('heading',{name:'About Earthling Game'})).toBeVisible();
    await expect(page.locator('main')).toContainText('my curious children');
    await expect(page.locator('[itemprop="name"]').first()).toHaveText('Collin Dillon');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href','https://earthlinggame.com/about.html');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.screenshot({path:`test-results/about-${viewport.width}.png`});
    await page.getByRole('link',{name:'Back to the game'}).click();
    await expect(page.locator('#btn-explorer-home')).toBeVisible();
  });
}
