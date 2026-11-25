import {PGlite} from '@electric-sql/pglite';
import {readFileSync,readdirSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import test from 'node:test';

test('new accounts require a confirmed nickname; reading and starting a run never enroll them',async()=>{
  const db=new PGlite();
  try{
    await db.exec(`create role anon; create role authenticated; create schema auth;
      create table auth.users(id uuid primary key,raw_user_meta_data jsonb default '{}',email_confirmed_at timestamptz,is_anonymous boolean default false);
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
      grant usage on schema auth,public to anon,authenticated;
      grant execute on all functions in schema auth to anon,authenticated;
      alter default privileges in schema public grant all on tables to anon,authenticated;`);
    const directory=new URL('../supabase/migrations/',import.meta.url);
    for(const name of readdirSync(directory).filter(n=>n.endsWith('.sql')&&n<'20261123010000_choose_public_nickname.sql').sort()) await db.exec(readFileSync(new URL(name,directory),'utf8'));
    const owner=randomUUID(),existing=randomUUID();
    await db.query('insert into auth.users(id) values($1),($2)',[owner,existing]);
    await db.query("insert into public.leaderboard_profiles(player_id,nickname) values($1,'ExistingFox42')",[existing]);
    await db.exec(readFileSync(new URL('20261123010000_choose_public_nickname.sql',directory),'utf8'));
    async function actor(id,anonymous=false){
      await db.exec('reset role');
      await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id||'']);
      await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({is_anonymous:anonymous})]);
      await db.exec(id?'set role authenticated':'set role anon');
    }
    const ensure=async()=>(await db.query('select public.ensure_leaderboard_profile() as p')).rows[0].p;
    const save=(name,on=true)=>db.query('select public.set_leaderboard_profile($1,$2)',[name,on]);
    await actor(owner); assert.equal(await ensure(),null);
    assert.equal((await db.query("select public.begin_leaderboard_run($1,'hunt','cadet','all') as run",[randomUUID()])).rows[0].run,null);
    await assert.rejects(save(''),/Choose a nickname/); await assert.rejects(save(null),/Choose a nickname/);
    assert.equal(await ensure(),null);
    await save('SunnyOtter42'); assert.deepEqual(await ensure(),{nickname:'SunnyOtter42'});
    await actor(existing); assert.deepEqual(await ensure(),{nickname:'ExistingFox42'});
    await assert.rejects(save('SunnyOtter42'),/nickname is taken/);
    await actor(owner); await save('',false); assert.equal(await ensure(),null);
    await actor(owner,true); await assert.rejects(save('OtherFox42'),/Sign in/);
    await actor(null); await assert.rejects(ensure(),/permission denied/);
  }finally{await db.close();}
});
