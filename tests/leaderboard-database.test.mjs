import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';

test('leaderboard PostgreSQL authorization, consent, validation, grouping and revocation', async () => {
  const db=new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated; create schema auth;
      create table auth.users(id uuid primary key, raw_user_meta_data jsonb default '{}');
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
      grant usage on schema auth,public to anon,authenticated;
      grant execute on all functions in schema auth to anon,authenticated;
      alter default privileges in schema public grant all on tables to anon,authenticated;
    `);
    for (const file of ['20260718224628_create_players_schema.sql','20260806000000_restrict_game_sessions_read.sql',
      '20261108000000_player_profile_sync.sql','20261110000000_harden_player_writes.sql','20261117000000_opt_in_leaderboards.sql','20261119000000_top_users_leaderboard.sql']) {
      await db.exec(fs.readFileSync(new URL('../supabase/migrations/'+file,import.meta.url),'utf8'));
    }
    const ada=randomUUID(),ben=randomUUID(),cy=randomUUID();
    await db.query('insert into auth.users(id) values($1),($2),($3)',[ada,ben,cy]);
    async function actor(id, anonymous=false) {
      await db.exec('reset role');
      await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id || '']);
      await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({is_anonymous:anonymous})]);
      await db.exec(id ? 'set role authenticated' : 'set role anon');
    }
    async function begin(level='cadet',region='all',mode='hunt') {
      const id=randomUUID(); await db.query('select public.begin_leaderboard_run($1,$2,$3,$4)',[id,mode,level,region]); return id;
    }
    async function finish(id,score=3,duration=60) {
      await db.exec('reset role');
      await db.query("update public.leaderboard_runs set started_at=clock_timestamp()-interval '61 seconds' where id=$1",[id]);
      await db.exec('set role authenticated');
      await db.query('select public.finish_leaderboard_run($1,$2)',[id,{score,correct:score,total:score+1,duration}]);
    }
    const board=async (period='all',level='cadet',region='all') => (await db.query('select public.get_leaderboard($1,$2,$3,$4) as value',['hunt',level,region,period])).rows[0].value;
    const join=async name => db.query('select public.set_leaderboard_profile($1,true)',[name]);
    await actor(ada); const privateRun=await begin(); await finish(privateRun);
    await join('Ada'); assert.equal((await board()).rows.length,0,'joining must not publish earlier runs');
    const completed=await begin(); await finish(completed);
    await db.query('select public.finish_leaderboard_run($1,$2)',[completed,{score:999}]);
    assert.equal((await board()).rows[0].score,3,'completion retries cannot rewrite scores');
    const partial=await begin(); await finish(partial,10,12);
    const adaptive=await begin('adaptive'); await finish(adaptive,20);
    const asia=await begin('cadet','Asia'); await finish(asia,8);
    assert.equal((await board()).rows[0].score,3);
    assert.equal((await board('all','cadet','Asia')).rows[0].score,8);
    const instant=await begin();
    await assert.rejects(db.query('select public.finish_leaderboard_run($1,$2)',[instant,{score:1,correct:1,total:2,duration:60}]),/Invalid run result/);
    await assert.rejects(db.query('select public.finish_leaderboard_run($1,$2)',[instant,{score:-1,correct:0,total:0,duration:0}]),/Invalid run result/);
    await actor(ben); await assert.rejects(join('ada'),/nickname is taken/); await join('Ben');
    assert.equal((await db.query('select * from public.leaderboard_runs')).rows.length,0,'run history remains owner-only');
    await assert.rejects(db.query('select public.finish_leaderboard_run($1,$2)',[completed,{score:1,correct:1,total:1,duration:1}]),/Run not found/);
    await assert.rejects(db.query('update public.leaderboard_runs set score=999'),/permission denied/);
    await assert.rejects(db.query("update public.leaderboard_profiles set nickname='stolen'"),/permission denied/);
    await assert.rejects(db.query('truncate public.leaderboard_runs'),/permission denied/);
    await finish(await begin());
    await actor(cy); await join('Cy_3'); await finish(await begin(),1);
    const ranks=(await board()).rows.map(row=>Number(row.rank)); assert.deepEqual(ranks,[1,1,3]);
    await actor(null);
    const publicRows=(await board()).rows;
    assert.deepEqual(Object.keys(publicRows[0]).sort(),['is_you','level','mode','nickname','rank','region','score']);
    await assert.rejects(db.query('select * from public.leaderboard_runs'),/permission denied/);
    await assert.rejects(db.query('select * from public.leaderboard_profiles'),/permission denied/);
    await assert.rejects(db.query("select public.set_leaderboard_profile('Hack',true)"),/permission denied/);
    await actor(ada,true); await assert.rejects(join('Hack'),/Sign in/);
    await actor(ada); await join('NewAda');
    assert.ok((await board()).rows.some(row=>row.nickname==='NewAda'));
    const pending=await begin();
    await db.query("select public.set_leaderboard_profile('',false)");
    assert.ok(!(await board()).rows.some(row=>row.nickname==='NewAda'));
    await join('AdaAgain'); await finish(pending,5);
    assert.ok(!(await board()).rows.some(row=>row.nickname==='AdaAgain'),'rejoining must not resurrect old consent');
    const fresh=await begin(); await finish(fresh,4);
    assert.ok((await board('week')).rows.some(row=>row.nickname==='AdaAgain'));
    await db.exec('reset role');
    await db.query("update public.leaderboard_runs set finished_at=now()-interval '9 days' where id=$1",[fresh]);
    await db.exec('set role authenticated');
    assert.ok(!(await board('week')).rows.some(row=>row.nickname==='AdaAgain'));
    assert.ok((await board()).rows.some(row=>row.nickname==='AdaAgain'));
    await assert.rejects(join('<script>'),/Use 3-20/);
    await assert.rejects(db.query("select public.get_leaderboard('practice','cadet','all','all')"),/Invalid leaderboard/);
    // The overview selects one best run per user across games and settings.
    await actor(ada); await finish(await begin('expert','Europe','sprint'),20);
    const overview=(await db.query("select public.get_leaderboard('*','*','*','all') as value")).rows[0].value;
    const winner=overview.rows[0];
    assert.equal(winner.nickname,'AdaAgain'); assert.equal(winner.score,20);
    assert.equal(winner.mode,'sprint'); assert.equal(winner.level,'expert'); assert.equal(winner.region,'Europe');
    assert.equal(overview.rows.filter(row=>row.nickname==='AdaAgain').length,1);
    assert.equal((await board()).rows.find(row=>row.nickname==='AdaAgain').score,4);
    const monthly=async()=> (await db.query("select public.get_leaderboard('*','*','*','month') as value")).rows[0].value;
    assert.ok((await monthly()).rows.some(row=>row.nickname==='AdaAgain' && row.score===20));
    await db.exec('reset role');
    await db.query("update public.leaderboard_runs set finished_at=date_trunc('month',now() at time zone 'UTC') at time zone 'UTC' - interval '1 second' where player_id=$1",[ada]);
    await actor(ada);
    assert.ok(!(await monthly()).rows.some(row=>row.nickname==='AdaAgain'));
    assert.ok((await db.query("select public.get_leaderboard('*','*','*','all') as value")).rows[0].value.rows.some(row=>row.nickname==='AdaAgain'));
    // Fixture-only setup for the public projection's top-50 boundary.
    await db.exec('reset role');
    for (let i=0;i<52;i++) {
      const id=randomUUID();
      await db.query('insert into auth.users(id) values($1)',[id]);
      await db.query('insert into public.leaderboard_profiles(player_id,nickname) values($1,$2)',[id,'Ranker_'+String(i).padStart(2,'0')]);
      await db.query(`insert into public.leaderboard_runs(id,player_id,mode,level,region,entry_token,score,eligible,finished_at)
        select $1,player_id,'hunt','cadet','all',entry_token,9,true,now() from public.leaderboard_profiles where player_id=$2`,[randomUUID(),id]);
    }
    await actor(ada);
    const crowded=await board();
    assert.equal(crowded.rows.length,50);
    assert.equal(crowded.own_entry.nickname,'AdaAgain');
    assert.equal(Number(crowded.own_entry.rank),53);
    assert.equal(crowded.rows.some(row=>row.is_you),false);
  } finally { await db.close(); }
});
