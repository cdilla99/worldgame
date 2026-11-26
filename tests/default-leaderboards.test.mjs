import {PGlite} from '@electric-sql/pglite';
import {readFileSync,readdirSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import test from 'node:test';

test('default aliases, private durable opt-outs, Auto scores and participation generations',async()=>{
  const db=new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth;
      create table auth.users(id uuid primary key,raw_user_meta_data jsonb default '{}',email_confirmed_at timestamptz,is_anonymous boolean default false);
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
      grant usage on schema auth,public to anon,authenticated;
      grant execute on all functions in schema auth to anon,authenticated;
      alter default privileges in schema public grant all on tables to anon,authenticated;`);
    const migrationDir=new URL('../supabase/migrations/',import.meta.url);
    for(const name of readdirSync(migrationDir).filter(n=>n.endsWith('.sql')&&n<'20261121000000_default_leaderboards.sql').sort())
      await db.exec(readFileSync(new URL(name,migrationDir),'utf8'));
    const ada=randomUUID(),ben=randomUUID(),former=randomUUID();
    await db.query('insert into auth.users(id,raw_user_meta_data) values($1,$4),($2,$4),($3,$4)',[ada,ben,former,{full_name:'Private Real Name',email:'private@example.test'}]);
    await db.query("insert into public.leaderboard_runs(id,player_id,mode,level,region,entry_token) values($1,$2,'hunt','cadet','all',$3)",[randomUUID(),former,randomUUID()]);
    await db.exec(readFileSync(new URL('20261121000000_default_leaderboards.sql',migrationDir),'utf8'));
    const legacy=randomUUID(),legacyToken=randomUUID();
    await db.query('insert into auth.users(id) values($1)',[legacy]);
    await db.query("insert into public.leaderboard_profiles(player_id,nickname,entry_token) values($1,'Earthling_b76d4b5014',$2),($3,'AtlasFox42',$4)",[legacy,legacyToken,ben,randomUUID()]);
    await db.exec(readFileSync(new URL('20261123000000_readable_leaderboard_nicknames.sql',migrationDir),'utf8'));
    await db.exec(readFileSync(new URL('20261126000000_player_icons.sql',migrationDir),'utf8'));
    const readable=/^[A-Z][a-z]+[A-Z][a-z]+[0-9]{2,4}$/;
    const migrated=(await db.query('select nickname,entry_token from public.leaderboard_profiles where player_id=$1',[legacy])).rows[0];
    assert.match(migrated.nickname,readable);
    assert.equal(migrated.entry_token,legacyToken,'renaming preserves participation and score visibility');
    assert.equal((await db.query('select nickname from public.leaderboard_profiles where player_id=$1',[ben])).rows[0].nickname,'AtlasFox42','custom names survive migration');
    const samples=(await db.query('select earthling_private.generate_leaderboard_nickname() as nickname from generate_series(1,500)')).rows;
    for(const {nickname} of samples){
      assert.match(nickname,readable);assert.ok(nickname.length<=20);
      await db.query('select earthling_private.check_leaderboard_nickname($1)',[nickname]);
    }
    async function actor(id,anonymous=false){
      await db.exec('reset role');
      await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id||'']);
      await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({is_anonymous:anonymous})]);
      await db.exec(id?'set role authenticated':'set role anon');
    }
    const ensure=async()=> (await db.query('select public.ensure_leaderboard_profile() as p')).rows[0].p;
    const set=(name,on)=>db.query('select public.set_leaderboard_profile($1,$2)',[name,on]);
    const board=async()=> (await db.query("select public.get_leaderboard('hunt','adaptive','all','all') as b")).rows[0].b;
    await actor(null);await assert.rejects(ensure(),/permission denied/);
    await assert.rejects(db.query('select public.set_player_icon($1)', ['\u{1f98a}']), /permission denied/);
    await actor(ada,true);await assert.rejects(ensure(),/Sign in/);
    await assert.rejects(db.query('select public.set_player_icon($1)', ['\u{1f98a}']), /Sign in/);
    await actor(former);assert.equal(await ensure(),null,'known former participants stay opted out');
    await actor(ada);
    assert.equal((await db.query('select public.get_player_icon() as icon')).rows[0].icon,null);
    await db.query('select public.set_player_icon($1)', ['\u{1f98a}']);
    assert.equal((await db.query('select public.get_player_icon() as icon')).rows[0].icon,'\u{1f98a}');
    await assert.rejects(db.query('select public.set_player_icon($1)', ['<script>']), /check constraint/);
    await assert.rejects(db.query('select * from earthling_private.player_icons'), /permission denied/);
    const alias=await ensure();assert.match(alias.nickname,readable);
    assert.deepEqual(Object.keys(alias),['nickname']);assert.deepEqual(await ensure(),alias);
    await assert.rejects(db.query('select * from earthling_private.leaderboard_preferences'),/permission denied/);
    await assert.rejects(db.query('select earthling_private.generate_leaderboard_nickname()'),/permission denied/);
    const run=randomUUID();
    await db.query("select public.begin_leaderboard_run($1,'hunt','adaptive','all')",[run]);
    await db.exec('reset role');
    await db.query("update public.leaderboard_runs set started_at=clock_timestamp()-interval '61 seconds' where id=$1",[run]);
    await actor(ada);
    await db.query('select public.finish_leaderboard_run($1,$2)',[run,{score:3,correct:3,total:4,duration:60}]);
    assert.equal((await board()).rows[0].nickname,alias.nickname,'ordinary Auto runs rank');
    assert.equal((await board()).rows[0].avatar,'\u{1f98a}','public rows include the chosen icon');
    assert.equal((await board()).own_entry.avatar,'\u{1f98a}');
    await set('AtlasFox',true);assert.equal((await board()).rows[0].nickname,'AtlasFox');
    await set('',false);assert.equal(await ensure(),null);assert.equal((await board()).rows.length,0);
    const offRun=randomUUID();
    assert.equal((await db.query("select public.begin_leaderboard_run($1,'hunt','adaptive','all') as id",[offRun])).rows[0].id,null);
    assert.equal((await db.query('select count(*)::int as n from public.leaderboard_runs where id=$1',[offRun])).rows[0].n,0);
    await actor(ben);
    assert.equal((await db.query('select public.get_player_icon() as icon')).rows[0].icon,null,'another account cannot read the private icon record');
    await db.query('select public.set_player_icon($1)', ['\u{1f422}']);
    assert.equal((await db.query('select public.get_player_icon() as icon')).rows[0].icon,'\u{1f422}');
    const other=await ensure();assert.notEqual(other.nickname,alias.nickname);
    await actor(ada);assert.equal(await ensure(),null,'account opt-out survives another session');
    await set('',true);assert.match((await ensure()).nickname,readable);
    assert.equal((await board()).rows.length,0,'turning back on cannot republish old scores');
    await db.exec('reset role');
    await db.query("insert into earthling_private.leaderboard_blocks(player_id,reason) values($1,'moderated')",[ben]);
    await actor(ben);assert.equal(await ensure(),null);
    await assert.rejects(set('',true),/restricted/);
    // Force collisions to verify retries for both automatic enrollment and rejoining.
    await db.exec('reset role');
    const newcomer=randomUUID();
    await db.query('insert into auth.users(id) values($1)',[newcomer]);
    await db.exec(`create sequence earthling_private.nickname_test_counter;
      create or replace function earthling_private.generate_leaderboard_nickname() returns text
      language plpgsql set search_path = '' as $$
      declare n integer := nextval('earthling_private.nickname_test_counter');
      begin return case when n=1 then 'AtlasFox42' else 'RetryOtter'||(100+n)::text end; end;
      $$;`);
    await actor(newcomer);assert.equal((await ensure()).nickname,'RetryOtter102');
    await db.exec('reset role; alter sequence earthling_private.nickname_test_counter restart with 1');
    await actor(ada);await set(null,true);
    assert.equal((await ensure()).nickname,'RetryOtter103');
    await db.exec(`reset role;
      create or replace function earthling_private.generate_leaderboard_nickname() returns text
      language sql set search_path = '' as $$select 'AtlasFox42'::text$$;`);
    await actor(ada);
    await assert.rejects(set('',true),/Could not generate a unique nickname/);
    assert.equal((await ensure()).nickname,'RetryOtter103','exhausted retries preserve the existing profile');
  } finally {await db.close();}
});
