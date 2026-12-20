import {test,expect} from '@playwright/test';
import { openLauncher, startLauncherGame } from './helpers/navigation.mjs';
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
    await page.setViewportSize(viewport); await page.goto('/'); await openLauncher(page);
    await page.evaluate(async()=>{await GeoWarsDB.init();dispatchEvent(new Event('geowars:auth-changed'));});
    const dialog=page.locator('#leaderboard-dialog'), input=page.locator('#leaderboard-nickname');
    await expect(dialog).toBeVisible(); await expect(input).toHaveValue(/^[A-Z][a-z]+[A-Z][a-z]+\d{2,4}$/);
    const suggestion = await input.inputValue();
    await expect(page.locator('#leaderboard-name-visibility')).toBeVisible();
    await expect(page.locator('#leaderboard-title')).toHaveText('Choose your nickname');
    await expect(input).toBeInViewport({ratio:1});
    await expect(page.locator('#leaderboard-join')).toBeInViewport({ratio:1});
    await expect(page.locator('#leaderboard-generate-name')).toBeInViewport({ratio:1});
    await page.screenshot({path:`test-results/nickname-start-${viewport.width}.png`,scale:'css'});
    await expect(page.locator('#leaderboard-membership')).toBeVisible();
    await expect(page.locator('#leaderboard-join')).toHaveText('Use this name');
    await expect(page.locator('#leaderboard-join')).toBeFocused();
    await page.evaluate(async()=>{const run=GeoWarsLeaderboard.beginRun({mode:'hunt',level:'cadet',region:'all'});await run.ticket;});
    expect(await page.evaluate(()=>__nicknameCalls.some(c=>['set_leaderboard_profile','ensure_leaderboard_profile','begin_leaderboard_run'].includes(c.name)))).toBe(false);
    await page.locator('#leaderboard-generate-name').click();
    await expect(input).toHaveValue(/^[A-Z][a-z]+[A-Z][a-z]+\d{2,4}$/);
    await expect(input).not.toHaveValue(suggestion);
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
  await page.goto('/'); await openLauncher(page);
  await page.evaluate(async()=>{await GeoWarsDB.init();dispatchEvent(new Event('geowars:auth-changed'));});
  await expect(page.locator('#leaderboard-nickname')).toBeVisible();
  await page.locator('#leaderboard-generate-name').click();
  await page.locator('#leaderboard-not-now').click();
  expect(await page.evaluate(()=>__nickname)).toBeNull();
  expect(await page.evaluate(()=>__nicknameCalls.some(c=>c.name==='set_leaderboard_profile'))).toBe(false);
  await page.evaluate(()=>dispatchEvent(new Event('geowars:auth-changed')));
  await expect(page.locator('#leaderboard-dialog')).toBeHidden();
});

test('a suggested nickname is saved only after Use this name, and an edited draft survives reopening', async ({ page }) => {
  await page.goto('/'); await openLauncher(page);
  await page.evaluate(async () => { await GeoWarsDB.init(); dispatchEvent(new Event('geowars:auth-changed')); });
  const input = page.locator('#leaderboard-nickname');
  await expect(input).toHaveValue(/^[A-Z][a-z]+[A-Z][a-z]+\d{2,4}$/);
  const suggestion = await input.inputValue();
  expect(await page.evaluate(() => __nicknameCalls.some(call => call.name === 'set_leaderboard_profile'))).toBe(false);
  await page.locator('#leaderboard-join').click();
  expect(await page.evaluate(() => __nickname.nickname)).toBe(suggestion);
  await page.locator('#leaderboard-close').click();
  await page.evaluate(() => { __nickname = null; GeoWarsLeaderboard.open({ chooseNickname: true }); });
  await input.fill('MyDraft42');
  await page.locator('#leaderboard-not-now').click();
  await page.evaluate(() => GeoWarsLeaderboard.open({ chooseNickname: true }));
  await expect(input).toHaveValue('MyDraft42');
  await expect(input).not.toHaveValue('PrivateAccountName');
});

for (const [language, viewport] of [['en', { width: 320, height: 568 }], ['fr', { width: 844, height: 390 }], ['es', { width: 1280, height: 800 }]]) {
  test(`${language}: player panel shows the public nickname and an explicit edit action`, async ({ page, browserName }) => {
    await page.setViewportSize(viewport);
    await page.addInitScript(language => localStorage.setItem('earthling.language', language), language);
    await page.goto('/'); await openLauncher(page);
    await page.evaluate(async () => { await GeoWarsDB.init(); __nickname = { nickname: 'ExistingFox42' }; });
    await page.evaluate(() => openPlayerModal());
    await expect(page.locator('#player-public-name')).toHaveText('ExistingFox42');
    const edit = page.locator('#btn-edit-nickname');
    await expect(edit).toBeVisible();
    await expect(edit).toHaveText(await page.evaluate(() => EarthlingI18n.text('Edit nickname')));
    await expect(page.locator('#player-switch-options')).not.toHaveAttribute('open', '');
    await page.screenshot({ path: `test-results/nickname-panel-${language}-${browserName}.png` });
    await edit.click();
    await expect(page.locator('#player-profile-modal')).toBeHidden();
    await expect(page.locator('#leaderboard-dialog')).toBeVisible();
    await expect(page.locator('#leaderboard-title')).toHaveText(await edit.textContent());
    await expect(page.locator('#leaderboard-nickname')).toHaveValue('ExistingFox42');
    await expect(page.locator('#leaderboard-generate-name')).toHaveText(await page.evaluate(() => EarthlingI18n.text('Try another')));
    await expect(page.locator('#leaderboard-name-visibility')).toHaveText(await page.evaluate(() => EarthlingI18n.text('Other players see this name on the leaderboard.')));
    await page.locator('#leaderboard-nickname').fill('RenamedFox42');
    expect(await page.evaluate(() => __nickname.nickname)).toBe('ExistingFox42');
    await page.locator('#leaderboard-join').click();
    expect(await page.evaluate(() => __nickname.nickname)).toBe('RenamedFox42');
    await page.locator('#leaderboard-close').click();
    await page.evaluate(() => openPlayerModal());
    await expect(page.locator('#player-public-name')).toHaveText('RenamedFox42');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `test-results/nickname-edit-${language}-${browserName}.png` });
  });
}

test('guest player panel keeps public nickname controls hidden', async ({ page }) => {
  await page.goto('/'); await openLauncher(page);
  await page.evaluate(async () => { await GeoWarsDB.init(); GeoWarsDB.isClaimed = () => false; await openPlayerModal(); });
  await expect(page.locator('#player-public-nickname')).toBeHidden();
  expect(await page.evaluate(() => __nicknameCalls.some(call => call.name === 'set_leaderboard_profile'))).toBe(false);
});

for (const game of ['shapes', 'hunt']) test(`${game}: nickname prompt waits for game results and retains the selected settings`, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/'); await openLauncher(page);
  await page.evaluate(() => GeoWarsDB.init());
  await startLauncherGame(page, game);
  const options = await page.evaluate(() => GeoWars.activities.getHuntOptions());
  await page.evaluate(() => dispatchEvent(new Event('geowars:auth-changed')));
  await expect(page.locator('#leaderboard-dialog')).toBeHidden();
  // Wait for the async nickname eligibility response without changing the run.
  await expect.poll(() => page.evaluate(() => __nicknameCalls.filter(call => call.name === 'get_leaderboard_profile').length)).toBeGreaterThan(1);
  await page.evaluate(game => game === 'hunt' ? GeoWars.explorer.endHunt(true) : endGame(), game);
  await expect(page.locator('#leaderboard-dialog')).toBeVisible();
  await expect(page.locator('#leaderboard-nickname')).toHaveValue(/^[A-Z][a-z]+[A-Z][a-z]+\d{2,4}$/);
  await page.locator('#leaderboard-not-now').click();
  expect(await page.evaluate(() => GeoWars.activities.getHuntOptions())).toEqual(options);
  expect(await page.evaluate(() => __nickname)).toBeNull();
});
test('existing nicknames survive sign-in and leaving requires a new explicit choice to rejoin',async({page})=>{
  await page.goto('/'); await openLauncher(page);
  await page.evaluate(async()=>{await GeoWarsDB.init();__nickname={nickname:'ExistingFox42'};dispatchEvent(new Event('geowars:auth-changed'));});
  await expect(page.locator('#leaderboard-dialog')).toBeHidden();
  await page.locator('#atlas-utility-menu > summary').click();
  await page.locator('#atlas-utility-panel [data-leaderboard-open]').click();
  await expect(page.locator('#leaderboard-participation')).toContainText('ExistingFox42');
  await page.locator('#leaderboard-membership > summary').click();
  await expect(page.locator('#leaderboard-nickname')).toHaveValue('ExistingFox42');
  await page.locator('#leaderboard-leave').click();
  await expect(page.locator('#leaderboard-nickname')).toHaveValue(/^[A-Z][a-z]+[A-Z][a-z]+\d{2,4}$/);
  await expect(page.locator('#leaderboard-join')).toHaveText('Use this name');
  expect(await page.evaluate(()=>__nickname)).toBeNull();
  expect(await page.evaluate(()=>__nicknameCalls.some(c=>c.name==='ensure_leaderboard_profile'))).toBe(false);
});
for(const viewport of [{width:320,height:568},{width:844,height:390},{width:1280,height:800}]) {
  for(const scenario of ['guest','no-nickname','connection-failed','hunt','sprint']) {
    test(`${viewport.width}: ranked API checks eligibility before starting (${scenario})`,async({page})=>{
      await page.setViewportSize(viewport);
      await page.clock.install();
      await page.goto('/'); await openLauncher(page);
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
      await page.locator('#leaderboard-difficulty').selectOption('cadet');
      // The leaderboard no longer launches games. Keep eligibility coverage on
      // the supported ranked facade used by integrations.
      await page.locator('#leaderboard-close').click();
      await page.evaluate(mode=>GeoWars.activities.openRankedChallenge({mode,level:'cadet',region:'all'}),scenario==='sprint'?'sprint':'hunt');
      await expect(page.locator('#activity-settings-dialog')).toBeVisible();
      await expect(page.locator('#activity-settings-title')).toHaveText('Ranked challenge');
      await expect(page.locator('#play-difficulty')).toHaveValue('cadet');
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
        expect(starts[0].args).toMatchObject({run_mode:scenario,run_level:'cadet',run_region:'all'});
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
