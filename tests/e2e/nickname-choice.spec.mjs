import {test,expect} from '@playwright/test';
test.use({isMobile:true,hasTouch:true,reducedMotion:'reduce'});
test.beforeEach(async({page})=>{
  await page.route(/^https:\/\//,route=>route.abort());
  await page.addInitScript(()=>{
    window.__nickname=null; window.__nicknameCalls=[];
    window.supabase={createClient:()=>({
      auth:{onAuthStateChange(){},getSession:async()=>({data:{session:{user:{id:'11111111-1111-4111-8111-111111111111',email:'private@example.test',is_anonymous:false}}}})},
      from:()=>({select(){return this;},eq(){return this;},single:async()=>({data:{display_name:'PrivateAccountName',games_played:0,total_score:0,total_correct:0,best_streak:0}})}),
      rpc:async(name,args)=>{
        window.__nicknameCalls.push({name,args});
        if(name==='sync_player_progress')return {data:{learning:args.incoming_learning,daily:args.incoming_daily}};
        if(name==='get_leaderboard_profile')return {data:window.__nickname};
        if(name==='get_leaderboard')return {data:{rows:[],own_entry:null}};
        if(name==='set_leaderboard_profile'){
          if(args.public_nickname==='Taken')return {error:{message:'That nickname is taken. Choose another'}};
          window.__nickname=args.participate?{nickname:args.public_nickname}:null;
          return {data:window.__nickname};
        }
        if(name==='begin_leaderboard_run')return {data:args.run_id};
        return {data:null};
      }
    })};
  });
});
for(const viewport of [{width:320,height:568},{width:844,height:390},{width:1280,height:800}]){
  test(`${viewport.width}: signup offers a typed or generated name before confirmation`,async({page})=>{
    await page.setViewportSize(viewport); await page.goto('/');
    await page.evaluate(async()=>{await GeoWarsDB.init();dispatchEvent(new Event('geowars:auth-changed'));});
    const dialog=page.locator('#leaderboard-dialog'), input=page.locator('#leaderboard-nickname');
    await expect(dialog).toBeVisible(); await expect(input).toHaveValue('');
    await expect(page.locator('#leaderboard-title')).toHaveText('Choose your nickname');
    await expect(input).toBeInViewport({ratio:1});
    await expect(page.locator('#leaderboard-join')).toBeInViewport({ratio:1});
    await expect(page.locator('#leaderboard-generate-name')).toBeInViewport({ratio:1});
    await page.screenshot({path:`test-results/nickname-start-${viewport.width}.png`,scale:'css'});
    await expect(page.locator('#leaderboard-membership')).toBeVisible();
    await expect(page.locator('#leaderboard-join')).toHaveText('Use this name');
    await page.evaluate(async()=>{const run=GeoWarsLeaderboard.beginRun({mode:'hunt',level:'cadet',region:'all'});await run.ticket;});
    expect(await page.evaluate(()=>__nicknameCalls.some(c=>['set_leaderboard_profile','ensure_leaderboard_profile','begin_leaderboard_run'].includes(c.name)))).toBe(false);
    await page.locator('#leaderboard-generate-name').click();
    await expect(input).toHaveValue(/^[A-Z][a-z]+[A-Z][a-z]+\d{2,4}$/);
    expect(await page.evaluate(()=>__nickname)).toBeNull();
    await input.fill('Taken'); await page.locator('#leaderboard-join').click();
    await expect(page.locator('#leaderboard-status')).toContainText('nickname is taken');
    await input.fill('AtlasFox42'); await page.locator('#leaderboard-join').click();
    await expect(page.locator('#leaderboard-participation')).toContainText('AtlasFox42');
    expect(await page.evaluate(()=>__nickname.nickname)).toBe('AtlasFox42');
    await page.screenshot({path:`test-results/nickname-choice-${viewport.width}.png`,scale:'css'});
    await page.locator('#leaderboard-close').click();
    await page.evaluate(()=>dispatchEvent(new Event('geowars:auth-changed')));
    await expect(dialog).toBeHidden();
  });
}
test('Not now leaves the player unnamed and scores personal',async({page})=>{
  await page.goto('/');
  await page.evaluate(async()=>{await GeoWarsDB.init();dispatchEvent(new Event('geowars:auth-changed'));});
  await expect(page.locator('#leaderboard-nickname')).toBeVisible();
  await page.locator('#leaderboard-generate-name').click();
  await page.locator('#leaderboard-not-now').click();
  expect(await page.evaluate(()=>__nickname)).toBeNull();
  expect(await page.evaluate(()=>__nicknameCalls.some(c=>c.name==='set_leaderboard_profile'))).toBe(false);
});
test('existing nicknames survive sign-in and leaving requires a new explicit choice to rejoin',async({page})=>{
  await page.goto('/');
  await page.evaluate(async()=>{await GeoWarsDB.init();__nickname={nickname:'ExistingFox42'};dispatchEvent(new Event('geowars:auth-changed'));});
  await expect(page.locator('#leaderboard-dialog')).toBeHidden();
  await page.locator('#atlas-utility-menu > summary').click();
  await page.locator('#atlas-utility-panel [data-leaderboard-open]').click();
  await expect(page.locator('#leaderboard-participation')).toContainText('ExistingFox42');
  await page.locator('#leaderboard-membership > summary').click();
  await expect(page.locator('#leaderboard-nickname')).toHaveValue('ExistingFox42');
  await page.locator('#leaderboard-leave').click();
  await expect(page.locator('#leaderboard-nickname')).toHaveValue('');
  await expect(page.locator('#leaderboard-join')).toHaveText('Use this name');
  expect(await page.evaluate(()=>__nickname)).toBeNull();
  expect(await page.evaluate(()=>__nicknameCalls.some(c=>c.name==='ensure_leaderboard_profile'))).toBe(false);
});
for(const viewport of [{width:320,height:568},{width:844,height:390},{width:1280,height:800}]) {
  for(const scenario of ['guest','no-nickname','connection-failed','hunt','sprint']) {
    test(`${viewport.width}: ranked API checks eligibility before starting (${scenario})`,async({page})=>{
      await page.setViewportSize(viewport);
      await page.clock.install();
      await page.goto('/');
      await page.evaluate(async scenario=>{
        await GeoWarsDB.init();
        if(scenario==='guest') GeoWarsDB.isClaimed=()=>false;
        else if(scenario!=='no-nickname') __nickname={nickname:'AtlasFox42'};
        if(scenario==='connection-failed') {
          const original=GeoWarsDB.leaderboardRequest;
          GeoWarsDB.leaderboardRequest=(name,...args)=>name==='begin_leaderboard_run'?Promise.resolve({error:'Unavailable'}):original(name,...args);
        }
        GeoWarsLeaderboard.open();
      },scenario);
      if(scenario==='sprint') await page.locator('[data-board-game=sprint]').click();
      await page.locator('#leaderboard-difficulty').selectOption('earthling');
      // The leaderboard no longer launches games. Keep eligibility coverage on
      // the supported ranked facade used by integrations.
      await page.locator('#leaderboard-close').click();
      await page.evaluate(mode=>GeoWars.activities.openRankedChallenge({mode,level:'earthling',region:'all'}),scenario==='sprint'?'sprint':'hunt');
      await expect(page.locator('#activity-settings-dialog')).toBeVisible();
      await expect(page.locator('#activity-settings-title')).toHaveText('Ranked challenge');
      await expect(page.locator('#play-difficulty')).toHaveValue('earthling');
      expect(await page.evaluate(()=>GeoWars.explorer.getState().huntActive)).toBe(false);
      await expect(page.locator('#game')).toBeHidden();
      expect(await page.evaluate(()=>__nicknameCalls.some(c=>c.name==='begin_leaderboard_run'))).toBe(false);
      await page.locator('#btn-activity-start').click();
      if(['guest','no-nickname','connection-failed'].includes(scenario)) {
        const message=scenario==='guest'?'Sign in to rank.':scenario==='no-nickname'?'Choose a public nickname':"Can't start a ranked run";
        await expect(page.locator('#activity-settings-description')).toContainText(message);
        await expect(page.locator('#activity-settings-dialog')).toBeVisible();
        expect(await page.evaluate(()=>GeoWars.explorer.getState().huntActive)).toBe(false);
        await expect(page.locator('#game')).toBeHidden();
      } else {
        await expect(page.locator('#activity-settings-dialog')).toBeHidden();
        if(scenario==='hunt') await expect.poll(()=>page.evaluate(()=>GeoWars.explorer.getState().huntActive)).toBe(true);
        else await expect(page.locator('#game')).toBeVisible();
        const starts=await page.evaluate(()=>__nicknameCalls.filter(c=>c.name==='begin_leaderboard_run'));
        expect(starts).toHaveLength(1);
        expect(starts[0].args).toMatchObject({run_mode:scenario,run_level:'earthling',run_region:'all'});
        if(scenario==='sprint') for(let second=0;second<61;second++) await page.clock.fastForward(1000);
        else await page.clock.fastForward(61_000);
        await expect.poll(()=>page.evaluate(()=>__nicknameCalls.filter(c=>c.name==='finish_leaderboard_run').length)).toBe(1);
        const finish=await page.evaluate(()=>__nicknameCalls.find(c=>c.name==='finish_leaderboard_run'));
        expect(finish.args.run_id).toBe(starts[0].args.run_id);
        expect(finish.args.result.duration).toBe(60);
      }
      expect(await page.evaluate(()=>__nicknameCalls.some(c=>c.name==='set_leaderboard_profile'))).toBe(false);
    });
  }
}
