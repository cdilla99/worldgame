import { openLauncher, startLauncherGame } from './helpers/navigation.mjs';
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // No browser check can reach Supabase, Google, or other production services.
  await page.route(/^https:\/\//, route => route.abort());
});

for (const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390},{width:1440,height:900}]) {
  test(`owner access without extra authentication and report layout ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.route(/\/supabase-client\.js(?:\?.*)?$/, route => route.fulfill({contentType:'text/javascript',body:`
      window.testOwner = { authorized: false, signedIn: true };
      window.GeoWarsDB = {
        init: async () => {}, getPlayer: () => testOwner.signedIn ? {id:'owner'} : null,
        analyticsRequest: async name => {
          if (name === 'analytics_owner_access') return {data:testOwner.authorized};
          if (!testOwner.authorized) return {error:'Verified owner access required'};
          return {data:{days:7,page_loads:40,starts:25,completions:18,signups:4,registered_players:12}};
        },
        ownerSignOut: async () => {testOwner.signedIn=false; return {success:true};},
        sendPlayerMagicLink: async () => ({success:true})
      };
    `}));
    await page.goto('/?usage=off');
    await expect(page.locator('#btn-explorer-home .earthling-brand')).toBeVisible();
    const readBrand=element=>{
      const style=getComputedStyle(element), mark=getComputedStyle(element.querySelector('svg'));
      const theme=getComputedStyle(document.documentElement);
      return {color:style.color,font:style.fontFamily,size:style.fontSize,weight:style.fontWeight,
        globeColor:mark.color,globeWidth:mark.width,
        palette:['--color-page','--color-primary','--color-text','--color-surface','--color-border'].map(key=>theme.getPropertyValue(key).trim())};
    };
    const { size, globeWidth, ...appBrand } = await page.locator('#btn-explorer-home .earthling-brand').evaluate(readBrand);
    await page.goto('/owner.html');
    await expect(page.getByRole('link',{name:'EARTHLING home',exact:true})).toBeVisible();
    expect(await page.locator('.owner-header .earthling-brand').evaluate(readBrand)).toMatchObject(appBrand);
    await expect(page.locator('#owner-status')).toContainText('not authorized');
    await expect(page.locator('#owner-report')).toBeHidden();
    await page.evaluate(() => { testOwner.authorized=true; dispatchEvent(new Event('geowars:auth-changed')); });
    await expect(page.locator('#owner-mfa')).toHaveCount(0);
    await expect(page.locator('#owner-report')).toBeVisible();
    await expect(page.locator('#owner-refresh')).toBeInViewport({ratio:1});
    await expect(page.locator('#owner-refresh')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    expect((await page.locator('#owner-refresh').boundingBox()).height).toBeGreaterThanOrEqual(44);
    await expect(page.locator('.card')).toHaveCount(6);
    await expect(page.locator('.metric-signups')).toContainText('Verified signups');
    await expect(page.locator('.metric-rate')).toContainText('72%');
    await expect(page.locator('.metric-players')).toContainText('12');
    await expect(page.locator('#owner-sources')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({path:'test-results/owner-'+test.info().project.name+'-'+viewport.width+'.png',fullPage:true});
    await page.getByRole('button',{name:'Sign out',exact:true}).click();
    await expect(page.locator('#owner-report')).toBeHidden();
    await expect(page.locator('#owner-cards')).toBeEmpty();
    await expect(page.locator('#owner-login')).toBeVisible();
  });
}

for (const previousChoice of [null,'yes','no']) {
  test(`no prompt or legacy identifiers with previous choice ${previousChoice}`, async ({page}) => {
    let collected=0; const totals=[];
    await page.route('**/rest/v1/rpc/record_analytics_event',route=>{collected++;return route.abort();});
    await page.route('**/rest/v1/rpc/record_usage_total',route=>{totals.push(route.request().postDataJSON());return route.fulfill({status:204});});
    await page.addInitScript(choice=>{
      if(choice) localStorage.setItem('earthling-analytics-consent',choice);
      localStorage.setItem('earthling-analytics-visitor','old-browser-id');
      sessionStorage.setItem('earthling-analytics-session','old-session');
      localStorage.setItem('earthling-test-preserve','keep');
    },previousChoice);
    await page.setViewportSize({width:390,height:844});
    await page.goto('/?analytics=settings&utm_source=friends');
    await expect(page.locator('#analytics-choice')).toHaveCount(0);
    await expect(page.locator('[data-analytics-settings]')).toHaveCount(0);
    expect(await page.evaluate(()=>typeof EarthlingAnalytics)).toBe('undefined');
    for(const key of ['earthling-analytics-consent','earthling-analytics-visitor'])
      expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBeNull();
    expect(await page.evaluate(()=>sessionStorage.getItem('earthling-analytics-session'))).toBeNull();
    expect(await page.evaluate(()=>localStorage.getItem('earthling-test-preserve'))).toBe('keep');
    await startLauncherGame(page, 'shapes');
    await expect(page.locator('#game')).toBeVisible();
    await page.evaluate(()=>endGame());
    await expect(page.locator('#results')).toBeVisible();
    await page.locator('#btn-home').click();
    await page.locator('#btn-open-worldle').click();
    const target=await page.evaluate(()=>GeoWarsDailyWorldle.getDailyGame(countryCards).target.name);
    await page.locator('#worldle-guess-input').fill(target);
    await page.locator('#worldle-guess-input').press('Enter');
    await expect(page.locator('#worldle-guess-input')).toBeDisabled();
    expect(collected).toBe(0);
    await expect.poll(()=>totals.map(row=>row.metric)).toEqual(previousChoice==='no'?[]:['page_load','game_start','game_complete','game_start','game_complete']);
    expect(totals.every(row=>Object.keys(row).join(',')==='metric')).toBe(true);
    await page.screenshot({path:`test-results/minimal-privacy-${test.info().project.name}-${previousChoice}.png`});
  });
}

test('Privacy exposes the aggregate-count explanation and a working opt-out', async ({page}) => {
  const totals=[];
  await page.route('**/rest/v1/rpc/record_usage_total',route=>{totals.push(route.request().postDataJSON());return route.fulfill({status:204});});
  await page.goto('/');
  await expect.poll(()=>totals.length).toBe(1);
  await page.locator('#atlas-utility-menu > summary').click();
  await page.locator('.player-about-links .app-privacy-link').click();
  const dialog=page.getByRole('dialog',{name:'Privacy',exact:true});
  await expect(dialog).toContainText('Only daily totals are stored');
  await dialog.getByRole('link',{name:'Turn off usage counts',exact:true}).click();
  await expect(page.locator('body')).toHaveAttribute('data-activity','hunt-explore');
  expect(await page.evaluate(()=>localStorage.getItem('earthling-usage-disabled'))).toBe('1');
  expect(totals.length).toBe(1);
});

test('Hunt counts starts and a timed finish without counting an abandoned run as complete', async ({page}) => {
  const totals=[];
  await page.route('**/rest/v1/rpc/record_usage_total',route=>{totals.push(route.request().postDataJSON().metric);return route.fulfill({status:204});});
  await page.clock.install();
  await page.goto('/');
  await startLauncherGame(page, 'hunt');
  await expect.poll(()=>totals).toEqual(['page_load','game_start']);
  await page.evaluate(()=>GeoWars.explorer.endHunt(false));
  expect(totals).toEqual(['page_load','game_start']);
  await page.evaluate(()=>GeoWars.explorer.startHunt());
  await expect.poll(()=>totals).toEqual(['page_load','game_start','game_start']);
  await page.clock.fastForward(61000);
  await expect.poll(()=>totals).toEqual(['page_load','game_start','game_start','game_complete']);
});

for (const preference of ['off','gpc','dnt','portal']) {
  test(`aggregate totals respect ${preference} without showing a banner`, async ({page}) => {
    const totals=[];
    await page.route('**/rest/v1/rpc/record_usage_total',route=>{totals.push(route.request().postDataJSON());return route.fulfill({status:204});});
    await page.addInitScript(preference=>{
      if(preference==='gpc')Object.defineProperty(navigator,'globalPrivacyControl',{value:true});
      if(preference==='dnt')Object.defineProperty(navigator,'doNotTrack',{value:'1'});
      if(preference==='portal')window.EarthlingDistribution={portal:true};
    },preference);
    await page.goto(preference==='off'?'/?usage=off':'/');
    await expect(page.locator('#analytics-choice')).toHaveCount(0);
    await page.evaluate(()=>window.EarthlingUsage?.count('game_start'));
    expect(totals).toEqual([]);
    expect(await page.evaluate(()=>localStorage.getItem('earthling-analytics-visitor'))).toBeNull();
    if(preference==='off') {
      await page.goto('/');
      expect(totals).toEqual([]);
      await page.goto('/?usage=on');
      await expect.poll(()=>totals.map(row=>row.metric)).toEqual(['page_load']);
      expect(await page.evaluate(()=>localStorage.getItem('earthling-usage-disabled'))).toBeNull();
    }
  });
}

test('owner Google sign-in uses the real identity facade and directly opens reports', async ({ page }) => {
  await page.route('**/vendor/supabase-2.119.0.js', route => route.fulfill({contentType:'text/javascript',body:`
    window.supabase={createClient:()=>{
      let listener,session=null;
      return {
        auth:{
          onAuthStateChange:fn=>{listener=fn;},getSession:async()=>({data:{session}}),
          signInWithIdToken:async credentials=>{
            if(credentials.provider!=='google'||!credentials.nonce)throw Error('Invalid Google credentials');
            session={user:{id:'11111111-1111-4111-8111-111111111111',email:'owner@example.test',is_anonymous:false}};
            listener('SIGNED_IN',session);return {data:{session}};
          },mfa:{listFactors:async()=>({data:{totp:[]}})}
        },
        rpc:async (name,args)=>({data:name==='analytics_owner_access'?true:name==='get_owner_analytics'?{
          days:args.days,page_loads:0,starts:0,completions:0,signups:0,registered_players:1,
          from:new Date(Date.parse('2026-11-28')-(args.days-1)*86400000).toISOString().slice(0,10),to:'2026-11-28',
          daily:Array.from({length:args.days},(_,i)=>({
            day:new Date(Date.parse('2026-11-28')-(args.days-1-i)*86400000).toISOString().slice(0,10),
            page_loads:0,starts:0,completions:0,signups:0
          }))
        }:name==='get_owner_gameplay'?{
          days:args.days,from:new Date(Date.parse('2026-11-28')-(args.days-1)*86400000).toISOString().slice(0,10),to:'2026-11-28',
          players:{active:0,repeat_players:0,quiz_players:0,quiz_sessions:0},
          quiz:{sessions:0,answers:0,correct:0,best_streak:0,modes:[],difficulties:[]},
          online:{profiles_all_time:0,players:0,starts:0,submissions:0,eligible:0,modes:[],regions:[]},
          daily:{players:0,attempts:0,completed:0,wins:0,winning_guesses:0,winning_results:0},
          learning:{players:0,country_records:0,mastered_records:0,seen:0,correct:0}
        }:name==='get_owner_players'?{
          page_index:args.page_index,page_size:args.page_size,total:1,rows:[{
            name:'Owner Fixture',email:'owner@example.test',nickname:'AtlasFox42',avatar:null,
            joined_at:'2026-11-27T00:00:00Z',last_game_at:null,quiz_sessions:0,online_starts:0
          }]
        }:{learning:{},daily:{}}}),
        from:()=>{throw Error('No production database access in this fixture');}
      };
    }};
  `}));
  await page.route('https://accounts.google.com/gsi/client', route => route.fulfill({contentType:'text/javascript',body:`
    window.google={accounts:{id:{
      initialize:options=>{window.fixtureGoogle=options;},
      renderButton:(container,options)=>{
        const button=document.createElement('button');button.textContent='Fixture Google sign-in';
        button.onclick=()=>{options.click_listener();fixtureGoogle.callback({state:options.state,credential:'fixture-token'});};
        container.append(button);
      }
    }}};
  `}));
  await page.goto('/owner.html');
  await expect(page.getByRole('button',{name:'Fixture Google sign-in'})).toBeVisible();
  await page.screenshot({path:'test-results/owner-login-'+test.info().project.name+'.png',fullPage:true});
  await page.getByRole('button',{name:'Fixture Google sign-in'}).click();
  await expect(page.locator('#owner-report')).toBeVisible();
  await expect(page.locator('#owner-mfa')).toHaveCount(0);
  await expect(page.locator('#owner-status')).toContainText('Updated');
  await expect(page.locator('#owner-cards .card')).toHaveCount(6);
  await expect(page.locator('#owner-charts svg')).toHaveCount(1);
  await page.getByRole('button',{name:'Games started: 0. Show daily trend',exact:true}).click();
  await expect(page.locator('#owner-charts h3')).toHaveText('Games started');
  await expect(page.locator('#owner-daily-rows tr')).toHaveCount(7);
  await expect(page.locator('#owner-account-report')).toBeVisible();
  await expect(page.getByRole('heading',{name:'Players',exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Gameplay',exact:true})).toBeVisible();
  await expect(page.locator('#owner-player-directory')).toBeVisible();
  await expect(page.locator('#owner-directory-rows')).toContainText('owner@example.test');
  await page.locator('#owner-period').selectOption('1');
  await expect(page.locator('#owner-daily-rows tr')).toHaveCount(1);
  const download = page.waitForEvent('download');
  await page.getByRole('button',{name:'Export CSV'}).click();
  expect((await download).suggestedFilename()).toBe('earthling-activity-2026-11-28-to-2026-11-28.csv');
  expect(await page.evaluate(()=>GeoWarsDB.getPlayer().email)).toBe('owner@example.test');
  expect(await page.evaluate(()=>GeoWarsProfiles.active().cloudUserId)).toBe('11111111-1111-4111-8111-111111111111');
});
