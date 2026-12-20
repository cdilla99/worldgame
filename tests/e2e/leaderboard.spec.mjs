import { openLauncher, startLauncherGame } from './helpers/navigation.mjs';
import { expect, test } from '@playwright/test';

test.use({ isMobile: true, hasTouch: true, reducedMotion: 'reduce' });

async function fixture(page, { claimed=true, unavailable=false, empty=false, ownInTop=false }={}) {
  await page.route(/^https:\/\//, route=>route.abort());
  await page.addInitScript(({claimed,unavailable,empty,ownInTop})=>{
    const user={id:'11111111-1111-4111-8111-111111111111',email:'private@example.test',is_anonymous:false};
    window.__rankCalls=[]; window.__publicProfile=claimed?{nickname:'Earthling_fixture'}:null; window.__optedOut=false;
    window.supabase={createClient:()=>({
      auth:{onAuthStateChange(){},getSession:async()=>({data:{session:claimed?{user}:null}})},
      from:()=>({select(){return this;},eq(){return this;},single:async()=>({data:{display_name:'AccountRealName',games_played:0,total_score:0,total_correct:0,best_streak:0}})}),
      rpc:async(name,args)=>{
        window.__rankCalls.push({name,args});
        if (name === 'get_game_progression') return { data: { runs: window.__rankedProgressionRuns || [] } };
        if(name==='sync_player_progress')return {data:{learning:args.incoming_learning,daily:args.incoming_daily}};
        if(unavailable)return {error:{message:'Function unavailable'}};
        if(name==='ensure_leaderboard_profile'){
          if(window.__optedOut)return {data:null};
          window.__publicProfile ||= {nickname:'Earthling_fixture'};
          return {data:window.__publicProfile};
        }
        if(name==='get_leaderboard_profile')return {data:window.__optedOut?null:window.__publicProfile};
        if(name==='set_leaderboard_profile'){
          if(args.public_nickname==='Taken')return {error:{message:'That nickname is taken. Choose another'}};
          window.__optedOut=!args.participate;
          window.__publicProfile=args.participate?{nickname:args.public_nickname||'Earthling_new'}:null;
          return {data:window.__publicProfile};
        }
        if(name==='get_leaderboard')return {data:{
          rows:empty?[]:ownInTop?[{rank:1,nickname:'Earthling_fixture',score:5,mode:'hunt',level:'adaptive',region:'all',is_you:true}]:[{rank:1,nickname:'<img src=x onerror=alert(1)>',score:5,mode:'hunt',level:'explorer',region:'all',is_you:false}],
          own_entry:window.__publicProfile?{rank:99,nickname:window.__publicProfile.nickname,score:1,mode:'sprint',level:'expert',region:'Europe',is_you:true}:null
        }};
        if(name==='begin_leaderboard_run'){if(window.__optedOut)return {data:null};window.__publicProfile ||= {nickname:'Earthling_fixture'};return {data:args.run_id};}
        return {data:null};
      }
    })};
  },{claimed,unavailable,empty,ownInTop});
  await page.goto('/');
}
async function open(page) {
  await page.locator('#atlas-utility-menu > summary').tap();
  await page.locator('#atlas-utility-panel').getByRole('button',{name:'Leaderboard',exact:true}).tap();
  await expect(page.locator('#leaderboard-dialog')).toBeVisible();
  if (await page.locator('#leaderboard-membership').isVisible() && !await page.locator('#leaderboard-membership').evaluate(e=>e.open)) await page.locator('#leaderboard-membership > summary').click();
  await expect(page.locator('#leaderboard-status')).not.toHaveText('Loading leaderboard…');
}

for(const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390}]) {
  test(`${viewport.width}x${viewport.height}: existing alias, rename, filtering and explicit rejoining`,async({page,browserName})=>{
    await page.setViewportSize(viewport); await fixture(page); await open(page);
    const dialog=page.locator('#leaderboard-dialog');
    await expect(page.locator('#leaderboard-close svg')).toBeVisible();
    await expect(page.locator('#leaderboard-name-rule')).toContainText('3–20 letters');
    await expect(page.locator('#leaderboard-nickname')).toHaveValue('Earthling_fixture');
    await expect(page.locator('#leaderboard-consent')).toHaveCount(0);
    await expect(page.locator('#leaderboard-participation')).toContainText('Leaderboard on');
    await expect(page.locator('#leaderboard-rows')).toContainText('<img src=x onerror=alert(1)>');
    await expect(page.locator('#leaderboard-rows img')).toHaveCount(0);
    await page.getByLabel('Public nickname',{exact:true}).fill('Taken');
    await page.locator('#leaderboard-join').tap();
    await expect(page.locator('#leaderboard-status')).toContainText('nickname is taken');
    await page.getByLabel('Public nickname',{exact:true}).fill('AtlasFox');
    await page.locator('#leaderboard-join').tap();
    await expect(page.locator('#leaderboard-status')).toContainText('Public nickname saved');
    await expect(page.locator('#leaderboard-own-rank')).toContainText('99 · AtlasFox');
    await page.getByLabel('Public nickname',{exact:true}).fill('AtlasFox2');
    await page.locator('#leaderboard-join').tap();
    await expect(page.locator('#leaderboard-own-rank')).toContainText('AtlasFox2');
    await page.locator('[data-board-period=month]').click();
    await expect(page.locator('#leaderboard-score-unit')).toHaveText('Best score');
    await expect(page.locator('#leaderboard-status')).not.toHaveText('Loading leaderboard…');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
    await page.locator('#leaderboard-join').scrollIntoViewIfNeeded();
    await page.screenshot({path:`test-results/leaderboard-${browserName}-${viewport.width}.png`});
    await page.locator('#leaderboard-leave').tap();
    await expect(page.locator('#leaderboard-status')).toContainText('Leaderboard off');
    await expect(page.locator('#leaderboard-leave')).toBeHidden();
    await expect(page.locator('#leaderboard-nickname')).toHaveValue(/^[A-Z][a-z]+[A-Z][a-z]+\d{2,4}$/);
    await page.locator('#leaderboard-close').tap();
    await expect(dialog).not.toBeVisible();
    expect(await page.evaluate(()=>window.__publicProfile)).toBeNull();
    await page.evaluate(()=>GeoWarsLeaderboard.open());
    await expect(page.locator('#leaderboard-participation')).toContainText('Choose a public nickname');
    await expect(page.locator('#leaderboard-membership')).toBeVisible();
    await page.locator('#leaderboard-generate-name').click();
    await page.locator('#leaderboard-join').click();
    await expect(page.locator('#leaderboard-participation')).toContainText('Leaderboard on');
  });
}

test('guest browsing and declining never publish a nickname',async({page})=>{
  await fixture(page,{claimed:false}); await open(page);
  await expect(page.locator('#leaderboard-membership')).not.toBeVisible();
  await expect(page.locator('#leaderboard-join')).toBeDisabled();
  await expect(page.locator('#leaderboard-report-open')).toBeDisabled();
  await page.locator('#leaderboard-close').tap();
  expect(await page.evaluate(()=>window.__rankCalls.filter(c=>c.name==='set_leaderboard_profile').length)).toBe(0);
});

test('phone player reports are explicit, private and can be cancelled',async({page,browserName})=>{
  await page.setViewportSize({width:390,height:844}); await fixture(page); await open(page);
  await page.locator('#leaderboard-report-open').tap();
  await expect(page.locator('#leaderboard-report-form')).toBeVisible();
  await page.screenshot({path:`test-results/leaderboard-report-${browserName}.png`});
  await page.locator('#leaderboard-report-cancel').tap();
  expect(await page.evaluate(()=>window.__rankCalls.filter(c=>c.name==='report_leaderboard_player').length)).toBe(0);
  await page.locator('#leaderboard-report-open').tap();
  await page.locator('#leaderboard-report-reason').selectOption('score');
  await page.locator('#leaderboard-report-submit').tap();
  await expect(page.locator('#leaderboard-status')).toContainText('Report recorded for review');
  await expect(page.locator('#leaderboard-report-form')).not.toBeVisible();
  const calls=await page.evaluate(()=>window.__rankCalls.filter(c=>c.name==='report_leaderboard_player'));
  expect(calls).toHaveLength(1); expect(calls[0].args.report_reason).toBe('score');
  expect(calls[0].args).not.toHaveProperty('player_id');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('unavailable backend leaves personal data and publishing controls safe',async({page})=>{
  await fixture(page,{unavailable:true}); await open(page);
  await expect(page.locator('#leaderboard-status')).toHaveText("Couldn't load the leaderboard.");
  await expect(page.locator('#leaderboard-refresh')).toBeVisible();
  await expect(page.locator('#leaderboard-join')).toBeDisabled();
  await expect(page.locator('#leaderboard-rows tr')).toHaveCount(0);
});

test('guest leaderboard has no nickname enrollment or sign-in action',async({page})=>{
  await fixture(page,{claimed:false}); await open(page);
  await expect(page.locator('#leaderboard-membership')).toBeHidden();
  await expect(page.getByRole('button',{name:'Join leaderboard',exact:true})).not.toBeVisible();
  await expect(page.locator('#leaderboard-sign-in')).toHaveCount(0);
  expect(await page.evaluate(()=>window.__rankCalls.some(c=>c.name==='get_leaderboard_profile'))).toBe(false);
});

test('switching device players cannot change the previous player public profile',async({page})=>{
  await fixture(page); await open(page);
  await page.getByLabel('Public nickname',{exact:true}).fill('AtlasFox');
  await page.locator('#leaderboard-join').tap();
  await expect(page.locator('#leaderboard-status')).toContainText('Public nickname saved');
  await page.evaluate(()=>GeoWarsProfiles.create('DifferentPlayer','🌍',false));
  await page.locator('#leaderboard-leave').tap();
  await expect(page.locator('#leaderboard-status')).toContainText('Player changed');
  expect(await page.evaluate(()=>window.__publicProfile.nickname)).toBe('AtlasFox');
});

test('timed Shape Quiz records its result through the same separate ranking path',async({page})=>{
  await fixture(page);
  await page.clock.install();
  await page.evaluate(async()=>{
    await GeoWarsDB.init();
    document.querySelector('[data-level="cadet"]').click();
    GeoWars.activities.startQuiz('sprint');
  });
  await expect.poll(()=>page.evaluate(()=>window.__rankCalls.some(c=>c.name==='begin_leaderboard_run'&&c.args.run_mode==='sprint'))).toBe(true);
  for (let second = 0; second < 61; second++) await page.clock.fastForward(1000);
  await expect(page.locator('#results')).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>window.__rankCalls.filter(c=>c.name==='finish_leaderboard_run').length)).toBe(1);
  expect(await page.evaluate(()=>window.__rankCalls.find(c=>c.name==='finish_leaderboard_run').args.result.duration)).toBe(60);
});

test('a timed Country Hunt records one completed run using its starting settings',async({page})=>{
  await fixture(page);
  await page.evaluate(async()=>{
    await GeoWarsDB.init();
    document.querySelector('[data-level="cadet"]').click();
    GeoWars.explorer.startHunt();
  });
  await expect.poll(()=>page.evaluate(()=>GeoWars.explorer.getState().huntTimeLeft)).toBe(60);
  await expect(page.locator('#hunt-difficulty-label')).toHaveText('Find / Easy');
  await expect.poll(()=>page.evaluate(()=>window.__rankCalls.some(c=>c.name==='begin_leaderboard_run'))).toBe(true);
  // Use the real deadline logic with an advanced browser clock, not a fabricated
  // completion call. Network/SQL timestamp validation is covered by database tests.
  await page.clock.install();
  await page.clock.fastForward(61000);
  await expect.poll(()=>page.evaluate(()=>window.__rankCalls.filter(c=>c.name==='finish_leaderboard_run').length)).toBe(1);
  const result=await page.evaluate(()=>window.__rankCalls.find(c=>c.name==='finish_leaderboard_run').args.result);
  expect(result.duration).toBe(60);
  await page.evaluate(()=>GeoWars.explorer.endHunt(false));
  expect(await page.evaluate(()=>window.__rankCalls.filter(c=>c.name==='finish_leaderboard_run').length)).toBe(1);
});

for (const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390}]) {
  test(`${viewport.width}: empty leaderboard stays compact and closes back to the app`, async ({page,browserName}) => {
    await page.setViewportSize(viewport);
    await fixture(page,{empty:true});
    await page.evaluate(()=>GeoWarsLeaderboard.open());
    await expect(page.locator('#leaderboard-status')).toContainText('No scores yet');
    await expect(page.locator('#leaderboard-profile-form')).not.toBeVisible();
    await expect(page.locator('#leaderboard-refresh')).not.toBeVisible();
    await expect(page.locator('.leaderboard-table')).not.toBeVisible();
    await expect(page.locator('#leaderboard-report-open')).not.toBeVisible();
    await expect(page.locator('#leaderboard-personal-best')).not.toBeVisible();
    await page.screenshot({path:`test-results/leaderboard-empty-${browserName}-${viewport.width}.png`});
    await page.locator('[data-board-period=month]').click();
    await expect(page.locator('#leaderboard-extra-filters')).toHaveCount(0);
    await expect(page.locator('#leaderboard-play')).toBeHidden();
    await page.locator('#leaderboard-close').click();
    await expect(page.locator('#leaderboard-dialog')).toBeHidden();
  });
}

test('rankings show numeric scores with difficulty and region context', async ({page,browserName}) => {
  await page.setViewportSize({width:390,height:844});
  await fixture(page);
  await page.evaluate(()=>GeoWarsLeaderboard.open());
  await expect(page.locator('#leaderboard-rows small')).toHaveText('Medium · Worldwide');
  await expect(page.locator('#leaderboard-rows td').last()).toHaveText('5');
  await page.screenshot({path:`test-results/leaderboard-top-users-${browserName}.png`});
  await expect(page.locator('#leaderboard-mode')).toHaveCount(0);
  const calls = await page.evaluate(()=>window.__rankCalls.filter(c=>c.name==='get_leaderboard'));
  expect(calls.at(-1).args).toEqual({board_mode:'hunt',board_level:'*',board_region:'*',board_period:'all'});
  await expect(page.locator('#leaderboard-extra-filters')).toHaveCount(0);
  await page.locator('[data-board-period=month]').click();
  await expect.poll(()=>page.evaluate(()=>window.__rankCalls.filter(c=>c.name==='get_leaderboard').at(-1).args.board_period)).toBe('month');
});

for (const scenario of ['ready', 'opted-out', 'connection-failed']) {
  test(`explicit ranked setup: ${scenario}`, async ({page}) => {
    await page.setViewportSize({width:320,height:568});
    await fixture(page, {empty:true});
    if (scenario === 'opted-out') await page.evaluate(() => { window.__optedOut=true; });
    if (scenario !== 'opted-out') await page.evaluate(() => { window.__publicProfile={nickname:'AtlasFox'}; });
    await page.evaluate(()=>GeoWarsLeaderboard.open());
    // Explicit ranked integration remains supported without a leaderboard CTA.
    await page.locator('#leaderboard-close').click();
    await page.evaluate(()=>GeoWars.activities.openRankedChallenge({mode:'hunt',level:'explorer',region:'all'}));
    await expect(page.locator('#activity-settings-title')).toHaveText('Ranked challenge');
    expect(await page.evaluate(()=>GeoWars.explorer.getState().huntActive)).toBe(false);
    if (scenario === 'connection-failed') await page.evaluate(() => {
      const original=GeoWarsDB.leaderboardRequest;
      GeoWarsDB.leaderboardRequest=(name,...args)=>name==='begin_leaderboard_run'?Promise.resolve({error:'Unavailable'}):original(name,...args);
    });
    await page.locator('#btn-activity-start').click();
    if (scenario === 'ready') {
      await expect.poll(()=>page.evaluate(()=>GeoWars.explorer.getState().huntActive)).toBe(true);
      expect(await page.evaluate(()=>__rankCalls.filter(c=>c.name==='begin_leaderboard_run').length)).toBe(1);
      await expect(page.locator('#hunt-difficulty-label')).toHaveText('Find / Medium');
    } else {
      await expect(page.locator('#activity-settings-description')).toContainText(scenario==='opted-out'?'Choose a public nickname':"Can\'t start a ranked run");
      expect(await page.evaluate(()=>GeoWars.explorer.getState().huntActive)).toBe(false);
      await page.locator('#btn-activity-personal').click();
      await expect(page.locator('#activity-settings-description')).toBeEmpty();
      await page.locator('#btn-activity-start').click();
      await expect.poll(()=>page.evaluate(()=>GeoWars.explorer.getState().huntActive)).toBe(true);
    }
  });
}

for (const viewport of [{width:320,height:568},{width:844,height:390}]) {
  test(`${viewport.width}: separate games accept harder ranked difficulties`, async ({page}) => {
    await page.setViewportSize(viewport);
    await page.addInitScript(() => {
      window.__rankedProgressionRuns = [];
      for (const level of ['explorer', 'earthling']) for (let index = 0; index < 3; index++) {
        window.__rankedProgressionRuns.push({
          id: '33333333-1111-4111-8111-' + String(window.__rankedProgressionRuns.length + 1).padStart(12, '0'),
          mode: 'sprint', level, score: 30, correct: 5, total: 6, duration: 60
        });
      }
    });
    await fixture(page, {empty:true});
    await expect.poll(() => page.evaluate(() => GeoWarsGameProgression.unlocked('sprint', 'expert'))).toBe(true);
    await page.evaluate(()=>{window.__publicProfile={nickname:'AtlasFox'};});
    await page.evaluate(()=>GeoWarsLeaderboard.open());
    await expect.poll(()=>page.evaluate(()=>__rankCalls.filter(c=>c.name==='get_leaderboard').at(-1)?.args.board_level)).toBe('*');
    await page.locator('[data-board-game=sprint]').click();
    await page.locator('#leaderboard-difficulty').selectOption('expert');
    await expect.poll(()=>page.evaluate(()=>__rankCalls.filter(c=>c.name==='get_leaderboard').at(-1)?.args.board_level)).toBe('expert');
    expect(await page.evaluate(()=>__rankCalls.filter(c=>c.name==='get_leaderboard').at(-1).args.board_mode)).toBe('sprint');
    await page.locator('#leaderboard-close').click();
    await page.evaluate(()=>GeoWars.activities.openRankedChallenge({mode:'sprint',level:'expert',region:'all'}));
    await expect(page.locator('#play-difficulty')).toHaveValue('expert');
    await expect(page.locator('#activity-settings-title')).toHaveText('Ranked challenge');
    await page.locator('#btn-activity-start').click();
    await expect(page.locator('#game')).toBeVisible();
    const run=await page.evaluate(()=>__rankCalls.find(c=>c.name==='begin_leaderboard_run').args);
    expect(run.run_mode).toBe('sprint'); expect(run.run_level).toBe('expert');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  });
}


for (const game of ['hunt','shapes']) {
  test(`ordinary ${game} Play ranks under the explicitly chosen existing alias`,async({page})=>{
    await fixture(page);
    await startLauncherGame(page,game);
    await expect.poll(()=>page.evaluate(()=>__rankCalls.some(c=>c.name==='begin_leaderboard_run'))).toBe(true);
    expect(await page.evaluate(()=>__publicProfile.nickname)).toBe('Earthling_fixture');
    const run=await page.evaluate(()=>__rankCalls.find(c=>c.name==='begin_leaderboard_run').args);
    expect(run.run_level).toBe('adaptive');
    expect(run.run_mode).toBe(game==='hunt'?'hunt':'sprint');
  });
}

for (const viewport of [{width:320,height:568},{width:844,height:390},{width:1440,height:900}]) {
  test(`${viewport.width}: participation is summarized and opt-out is available in Edit`,async({page,browserName})=>{
    await page.setViewportSize(viewport);await fixture(page,{empty:true});
    await page.evaluate(()=>GeoWarsLeaderboard.open());
    await expect(page.locator('#leaderboard-participation')).toContainText('Earthling_fixture');
    await expect(page.locator('#leaderboard-profile-form')).toBeHidden();
    await page.locator('#leaderboard-membership > summary').click();
    await expect(page.locator('#leaderboard-leave')).toBeVisible();
    await page.screenshot({path:`test-results/default-leaderboard-${browserName}-${viewport.width}.png`});
    await page.locator('#leaderboard-leave').click();
    await expect(page.locator('#leaderboard-participation')).toContainText('Choose a public nickname');
    await page.locator('#leaderboard-close').click();
    await startLauncherGame(page,'shapes');
    await expect(page.locator('#game')).toBeVisible();
    expect(await page.evaluate(()=>__rankCalls.filter(c=>c.name==='begin_leaderboard_run').length)).toBe(0);
    expect(await page.evaluate(()=>__publicProfile)).toBeNull();
  });
}

for (const viewport of [{width:320,height:568},{width:844,height:390},{width:1440,height:900}]) {
  test(`${viewport.width}: surfaces, controls and the player's row have clear colour separation`,async({page,browserName})=>{
    function contrast(a,b) {
      const luminance=value=>value.match(/[\d.]+/g).slice(0,3).map(Number)
        .map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
        .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
      const values=[luminance(a),luminance(b)].sort((x,y)=>x-y);
      return (values[1]+.05)/(values[0]+.05);
    }
    const colours=element=>{
      const s=getComputedStyle(element);
      return {background:s.backgroundColor,text:s.color,border:s.borderTopColor};
    };
    await page.setViewportSize(viewport);await fixture(page,{ownInTop:true});
    const pageColour=(await page.locator('body').evaluate(colours)).background;
    await page.screenshot({path:`test-results/colour-home-${browserName}-${viewport.width}.png`});
    await page.evaluate(()=>GeoWars.activities.openRankedChallenge({mode:'sprint',level:'adaptive',region:'all'}));
    const panel=await page.locator('#activity-settings-dialog').evaluate(colours);
    const control=await page.locator('#play-difficulty').evaluate(colours);
    expect(await page.locator('#play-difficulty').evaluate(el=>getComputedStyle(el).appearance)).toBe('none');
    const start=await page.locator('#btn-activity-start').evaluate(colours);
    expect(contrast(pageColour,panel.background)).toBeGreaterThan(1.35);
    expect(contrast(panel.background,control.background)).toBeGreaterThan(1.25);
    expect(contrast(control.border,control.background)).toBeGreaterThanOrEqual(3);
    expect(contrast(control.text,control.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(start.text,start.background)).toBeGreaterThanOrEqual(4.5);
    await page.screenshot({path:`test-results/colour-setup-${browserName}-${viewport.width}.png`});
    await page.locator('#btn-close-activity-settings').click();
    await page.evaluate(()=>GeoWars.activities.openSettings('difficulty'));
    const selected=page.locator('#activity-settings-slot [data-level="adaptive"]');
    const selectedColour=await selected.evaluate(colours);
    expect(contrast(selectedColour.text,selectedColour.background)).toBeGreaterThanOrEqual(4.5);
    expect(selectedColour.background).not.toBe((await page.locator('#activity-settings-slot [data-level="cadet"]').evaluate(colours)).background);
    await page.screenshot({path:`test-results/colour-selected-${browserName}-${viewport.width}.png`});
    await page.locator('#btn-close-activity-settings').click();
    await page.evaluate(()=>GeoWarsLeaderboard.open());
    const own=page.locator('.leaderboard-table .is-you');
    await expect(own.locator('.leaderboard-you')).toHaveText('You');
    const row=await own.locator('td').first().evaluate(el=>{
      const parse=c=>c.match(/[\d.]+/g).map(Number);
      const over=(fg,bg)=>fg.slice(0,3).map((v,i)=>v*(fg[3]??1)+bg[i]*(1-(fg[3]??1)));
      const style=getComputedStyle(el);
      const panel=over(parse(getComputedStyle(el.closest('dialog')).backgroundColor),[255,255,255]);
      return {text:style.color,background:`rgb(${over(parse(style.backgroundColor),panel).join(',')})`};
    });
    expect(row.background).not.toBe(panel.background);
    expect(contrast(row.text,row.background)).toBeGreaterThanOrEqual(4.5);
    await own.scrollIntoViewIfNeeded();
    await page.screenshot({path:`test-results/colour-ranking-${browserName}-${viewport.width}.png`});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  });
}
