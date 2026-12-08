import {test,expect} from '@playwright/test';

test.use({hasTouch:true,reducedMotion:'reduce'});

async function openBoard(page,{many=false,empty=false,claimed=true,ownOutside=false}={}) {
  await page.route(/^https:\/\//,r=>r.abort());
  await page.goto('/');
  await page.evaluate(({many,empty,claimed,ownOutside})=>{
    window.__boardCalls=[];
    GeoWarsDB.init=async()=>{};
    GeoWarsDB.isClaimed=()=>claimed;
    GeoWarsDB.leaderboardRequest=async(method,args)=>{
      __boardCalls.push({method,args});
      if(method==='get_leaderboard_profile')return {data:{nickname:'Tighe'}};
      if(method==='get_leaderboard'){
        const row={rank:1,nickname:'Tighe',score:8,mode:args.board_mode,level:'explorer',region:'all',is_you:!ownOutside};
        const rows=empty?[]:many?Array.from({length:30},(_,i)=>({...row,rank:i+1,nickname:i===0?'Tighe':`TestPlayer${i}`,score:args.board_mode==='sprint'?1200-i:40-i,is_you:!ownOutside&&i===0})): [row];
        return {data:{rows,own_entry:ownOutside?{...row,rank:99,is_you:true}:null}};
      }
      return {data:null};
    };
  },{many,empty,claimed,ownOutside});
  if(await page.locator('#btn-home-leaderboard').isVisible()) await page.locator('#btn-home-leaderboard').click();
  else {
    await page.locator('#atlas-utility-menu > summary').click();
    await page.locator('#atlas-utility-panel [data-leaderboard-open]').click();
  }
  await expect(page.locator('#leaderboard-dialog')).toBeVisible();
  await expect(page.locator('#leaderboard-status')).not.toHaveText('Loading leaderboard…');
  await expect(page.locator('.leaderboard-results')).toHaveAttribute('aria-busy','false');
  await expect(page.locator('#leaderboard-play')).toBeHidden();
  await expect(page.locator('#leaderboard-retired-actions')).toHaveJSProperty('inert',true);
}

for(const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390},{width:1280,height:800}]){
  test(`${viewport.width}: rankings lead, controls group and rounded insets align`,async({page})=>{
    await page.setViewportSize(viewport);
    await openBoard(page);
    await expect(page.locator('[data-board-game=hunt] img')).toHaveAttribute('alt','globe.');
    await expect(page.locator('[data-board-game=sprint] img')).toHaveAttribute('alt','shape.');
    const treatments=await page.locator('#leaderboard-game-tabs img').evaluateAll(async images=>Promise.all(images.map(async image=>{
      await image.decode();
      const canvas=document.createElement('canvas');canvas.width=96;canvas.height=40;
      const context=canvas.getContext('2d');context.drawImage(image,0,0,96,40);
      return {paint:[...context.getImageData(48,8,1,1).data],height:image.closest('button').getBoundingClientRect().height};
    })));
    expect(treatments.map(t=>t.paint)).toEqual([[215,255,100,255],[184,174,255,255]]);
    for(const treatment of treatments)expect(treatment.height).toBeGreaterThanOrEqual(44);
    expect(await page.locator('#leaderboard-dialog').evaluate(el=>{
      const style=getComputedStyle(el); return (style.backdropFilter||style.webkitBackdropFilter).includes('blur(22px)');
    })).toBe(true);
    await expect(page.locator('#leaderboard-membership')).toHaveJSProperty('open',false);
    await expect(page.locator('#leaderboard-ranking-help')).toBeHidden();
    await expect(page.getByRole('button',{name:'How ranking works',exact:true})).toBeVisible();
    await expect(page.locator('.leaderboard-secondary summary').filter({hasText:'How ranking works'})).toHaveCount(0);
    await expect(page.locator('#leaderboard-leave')).toBeHidden();
    await expect(page.locator('#leaderboard-rows tr')).toHaveCount(1);
    await expect(page.locator('#leaderboard-rows td').last()).toHaveText('8');
    await expect(page.locator('#leaderboard-rows small')).toHaveText('Medium · Worldwide');
    await expect(page.locator('.leaderboard-you')).toHaveText('You');
    await expect(page.locator('#leaderboard-rows td').first()).toHaveCSS('background-color','rgba(215, 255, 100, 0.12)');
    await expect(page.locator('#leaderboard-rows td').last()).toHaveCSS('color','rgb(215, 255, 100)');
    const badgeContrast=await page.locator('.leaderboard-you').evaluate(element=>{
      const rgba=colour=>colour.match(/[\d.]+/g).map(Number);
      const over=(colour,background)=>colour.slice(0,3).map((value,i)=>value*(colour[3]??1)+background[i]*(1-(colour[3]??1)));
      // Even a white scene behind the glass must leave the row text readable.
      const panel=over(rgba(getComputedStyle(element.closest('dialog')).backgroundColor),[255,255,255]);
      const row=over(rgba(getComputedStyle(element.closest('td')).backgroundColor),panel);
      const badge=over(rgba(getComputedStyle(element).backgroundColor),row);
      const luminance=colour=>colour.slice(0,3).map(v=>v/255)
        .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
        .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
      const values=[luminance(rgba(getComputedStyle(element).color)),luminance(badge)].sort((a,b)=>a-b);
      return (values[1]+.05)/(values[0]+.05);
    });
    expect(badgeContrast).toBeGreaterThanOrEqual(4.5);
    await expect(page.locator('#leaderboard-status')).toBeEmpty();
    await page.locator('#leaderboard-rows').scrollIntoViewIfNeeded();
    await expect(page.locator('#leaderboard-rows')).toBeInViewport({ratio:1});
    await expect(page.locator('.leaderboard-footer')).toBeHidden();
    const resultGap=await page.evaluate(()=>document.querySelector('#leaderboard-membership').getBoundingClientRect().top-document.querySelector('#leaderboard-rows').getBoundingClientRect().bottom);
    expect(resultGap).toBeLessThanOrEqual(24);
    const geometry=await page.evaluate(()=>{
      const dialog=document.querySelector('#leaderboard-dialog'),period=document.querySelector('#leaderboard-period-switch');
      const style=getComputedStyle(dialog),switchStyle=getComputedStyle(period),buttonStyle=getComputedStyle(period.querySelector('button'));
      return {outer:parseFloat(style.borderRadius),inner:parseFloat(buttonStyle.borderRadius),inset:parseFloat(style.getPropertyValue('--leaderboard-inset')),
        switchRadius:parseFloat(switchStyle.borderRadius),switchPadding:parseFloat(switchStyle.paddingLeft),
        overflow:dialog.scrollWidth>dialog.clientWidth+1,documentOverflow:document.documentElement.scrollWidth>innerWidth,
        filterBottom:document.querySelector('.leaderboard-filters').getBoundingClientRect().bottom,
        tableTop:document.querySelector('.leaderboard-table').getBoundingClientRect().top};
    });
    expect(geometry.outer).toBe(geometry.inner+geometry.inset);
    expect(geometry.switchRadius).toBe(geometry.inner+geometry.switchPadding);
    expect(geometry.overflow||geometry.documentOverflow).toBe(false);
    expect(geometry.tableTop).toBeGreaterThanOrEqual(geometry.filterBottom);
    await page.screenshot({path:`test-results/leaderboard-redesign-${test.info().project.name}-${viewport.width}.png`,scale:'css'});

    const rowTop=await page.locator('#leaderboard-rows').evaluate(el=>el.getBoundingClientRect().top);
    await page.locator('#leaderboard-ranking-help').evaluate(element=>element.addEventListener('beforetoggle',event=>{
      if(event.newState==='open')window.__helpFirstFrame={left:element.style.left,top:element.style.top,width:element.style.width};
    }));
    await page.locator('#leaderboard-info').click();
    const firstFrame=await page.evaluate(()=>__helpFirstFrame);
    expect(parseFloat(firstFrame.left)).toBeGreaterThan(0);
    expect(parseFloat(firstFrame.top)).toBeGreaterThan(0);
    expect(parseFloat(firstFrame.width)).toBeLessThanOrEqual(320);
    await expect(page.locator('#leaderboard-ranking-help')).toBeVisible();
    await expect(page.locator('#leaderboard-info')).toHaveAttribute('aria-expanded','true');
    await expect(page.locator('#leaderboard-ranking-help')).toBeInViewport({ratio:1});
    expect(await page.locator('#leaderboard-rows').evaluate(el=>el.getBoundingClientRect().top)).toBe(rowTop);
    await page.screenshot({path:`test-results/leaderboard-info-${test.info().project.name}-${viewport.width}.png`,scale:'css'});
    await page.keyboard.press('Escape');
    await expect(page.locator('#leaderboard-ranking-help')).toBeHidden();
    await expect(page.locator('#leaderboard-dialog')).toBeVisible();
    await expect(page.locator('#leaderboard-info')).toBeFocused();
    await page.locator('#leaderboard-info').click();
    await page.locator('#leaderboard-help-close').click();
    await expect(page.locator('#leaderboard-ranking-help')).toBeHidden();
    await page.locator('#leaderboard-info').click();
    await page.locator('#leaderboard-title').click();
    await expect(page.locator('#leaderboard-ranking-help')).toBeHidden();

    await page.locator('[data-board-period=month]').click();
    await expect(page.locator('[data-board-period=month]')).toHaveAttribute('aria-pressed','true');
    await page.locator('[data-board-game=sprint]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-board-game=sprint]')).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('#leaderboard-score-unit')).toHaveText('Best score');
    await expect(page.locator('#leaderboard-rows td').first()).toHaveCSS('background-color','rgba(184, 174, 255, 0.12)');
    await expect(page.locator('#leaderboard-rows td').last()).toHaveCSS('color','rgb(184, 174, 255)');
    await page.locator('#leaderboard-difficulty').selectOption('explorer');
    await expect(page.locator('#leaderboard-rows small')).toHaveText('Worldwide');
    expect(await page.evaluate(()=>__boardCalls.filter(c=>c.method==='get_leaderboard').at(-1).args)).toMatchObject({board_mode:'sprint',board_period:'month',board_level:'explorer',board_region:'*'});
    await page.keyboard.press('Escape');
    await expect(page.locator('#leaderboard-dialog')).toBeHidden();
  });
}

test('long boards scroll below the header while own rank remains reachable',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await openBoard(page,{many:true,ownOutside:true});
  await expect(page.locator('#leaderboard-own-rank')).toContainText('99');
  const header=await page.locator('.leaderboard-heading').boundingBox();
  const footer=await page.locator('.leaderboard-footer').boundingBox();
  await page.locator('.leaderboard-content').evaluate(el=>el.scrollTop=el.scrollHeight);
  expect((await page.locator('.leaderboard-heading').boundingBox()).y).toBe(header.y);
  expect((await page.locator('.leaderboard-footer').boundingBox()).y).toBe(footer.y);
  await expect(page.locator('#leaderboard-own-rank')).toBeInViewport({ratio:1});
  await page.locator('#leaderboard-membership > summary').click();
  await expect(page.locator('#leaderboard-nickname')).toHaveValue('Tighe');
  await expect(page.locator('#leaderboard-leave')).toBeVisible();
  await page.screenshot({path:`test-results/leaderboard-long-${test.info().project.name}.png`,scale:'css'});
});

test('empty guest board stays honest and keeps membership controls hidden',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await openBoard(page,{empty:true,claimed:false});
  await expect(page.locator('#leaderboard-status')).toHaveText('No scores yet.');
  await expect(page.locator('.leaderboard-table')).toBeHidden();
  await expect(page.locator('#leaderboard-membership')).toBeHidden();
  await expect(page.locator('#leaderboard-play')).toBeHidden();
});

test('filter refresh holds the result space until the response arrives',async({page})=>{
  await page.setViewportSize({width:1280,height:800});
  await openBoard(page);
  const before=await page.locator('#leaderboard-dialog').boundingBox();
  await page.evaluate(()=>{
    const original=GeoWarsDB.leaderboardRequest;
    GeoWarsDB.leaderboardRequest=async(method,...args)=>{
      if(method==='get_leaderboard')await new Promise(resolve=>window.__releaseBoard=resolve);
      return original(method,...args);
    };
  });
  await page.locator('[data-board-period=month]').click();
  await expect(page.locator('#leaderboard-play')).toBeHidden();
  await expect(page.locator('.leaderboard-results')).toHaveAttribute('aria-busy','true');
  expect(Math.abs((await page.locator('#leaderboard-dialog').boundingBox()).height-before.height)).toBeLessThan(2);
  await page.evaluate(()=>__releaseBoard());
  await expect(page.locator('.leaderboard-results')).toHaveAttribute('aria-busy','false');
  await expect(page.locator('#leaderboard-rows td').last()).toHaveText('8');
});

test('ranking information falls back to a local dismissible panel without native popovers',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(()=>Object.defineProperty(HTMLElement.prototype,'showPopover',{configurable:true,value:undefined}));
  await openBoard(page);
  await page.locator('#leaderboard-info').click();
  await expect(page.locator('#leaderboard-ranking-help')).toBeVisible();
  await expect(page.locator('#leaderboard-ranking-help')).toBeInViewport({ratio:1});
  await page.keyboard.press('Escape');
  await expect(page.locator('#leaderboard-ranking-help')).toBeHidden();
  await expect(page.locator('#leaderboard-dialog')).toBeVisible();
  await page.locator('#leaderboard-info').click();
  await page.locator('#leaderboard-title').click();
  await expect(page.locator('#leaderboard-ranking-help')).toBeHidden();
});
