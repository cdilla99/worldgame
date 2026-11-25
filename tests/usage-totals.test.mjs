import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { randomUUID } from 'node:crypto';

test('aggregate counters store one daily row, bound input, and require verified owner reads', async () => {
  const db=new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth;
      create table auth.users(id uuid primary key,email_confirmed_at timestamptz,is_anonymous boolean default false);
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
      grant usage on schema public,auth to anon,authenticated;
      grant execute on all functions in schema auth to anon,authenticated;
      alter default privileges in schema public grant execute on functions to anon,authenticated;`);
    for(const name of ['20261120000000_private_analytics.sql','20261120010000_owner_google_access.sql','20261120020000_minimal_owner_counts.sql','20261120030000_aggregate_usage_totals.sql'])
      await db.exec(readFileSync(new URL('../supabase/migrations/'+name,import.meta.url),'utf8'));
    const owner=randomUUID(),other=randomUUID();
    await db.query('insert into auth.users values($1,now(),false),($2,now(),false)',[owner,other]);
    await db.query('insert into earthling_private.analytics_owners values($1)',[owner]);
    async function actor(id) {
      await db.exec('reset role');
      await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id||'']);
      await db.exec(id?'set role authenticated':'set role anon');
    }
    const record=metric=>db.query('select public.record_usage_total($1)',[metric]);
    const report=async()=> (await db.query('select public.get_owner_analytics(7) as result')).rows[0].result;
    await actor(null);
    await record('page_load');await record('page_load');await record('game_start');await record('game_complete');
    await assert.rejects(record('email@example.test'),/Invalid usage counter/);
    await assert.rejects(record(null),/Invalid usage counter/);
    await assert.rejects(db.query('select public.record_analytics_event($1)',[{}]),/permission denied/);
    await assert.rejects(db.query('select * from earthling_private.usage_daily'),/permission denied/);
    await assert.rejects(report(),/permission denied/);
    await actor(other);await assert.rejects(report(),/Verified owner access/);
    await assert.rejects(db.query('update earthling_private.usage_daily set page_loads=999'),/permission denied/);
    await actor(owner);
    assert.deepEqual(await report(),{days:7,page_loads:2,starts:1,completions:1,signups:2});
    await db.exec('reset role');
    const columns=(await db.query("select column_name from information_schema.columns where table_schema='earthling_private' and table_name='usage_daily' order by ordinal_position")).rows.map(row=>row.column_name);
    assert.deepEqual(columns,['day','page_loads','starts','completions']);
    assert.equal((await db.query('select count(*)::int as n from earthling_private.usage_daily')).rows[0].n,1);
    await db.exec("insert into earthling_private.usage_daily values((now() at time zone 'UTC')::date-100,100,100,100)");
    await actor(null);await record('page_load');
    await db.exec('reset role');
    assert.equal((await db.query('select count(*)::int as n from earthling_private.usage_daily')).rows[0].n,1);
    await db.exec('update earthling_private.usage_daily set page_loads=199998,starts=1,completions=1');
    await actor(null);await record('page_load');
    await actor(owner);assert.equal((await report()).page_loads,199998,'daily admission cap is atomic');
    await db.exec('reset role');await db.query('delete from earthling_private.analytics_owners where user_id=$1',[owner]);
    await actor(owner);await assert.rejects(report(),/Verified owner access/);
  } finally { await db.close(); }
});

test('counter transport never attaches account tokens, cookies, URLs or identities', async () => {
  const requests=[];
  const window={addEventListener(){}};
  const context={window,fetch:async(url,options)=>{requests.push({url,options});return {ok:true};}};
  vm.runInNewContext(readFileSync(new URL('../supabase-client.js',import.meta.url),'utf8'),context);
  await window.GeoWarsDB.countUsage('page_load');
  await window.GeoWarsDB.countUsage('invalid');
  assert.equal(requests.length,1);
  const {url,options}=requests[0];
  assert.ok(url.endsWith('/rest/v1/rpc/record_usage_total'));
  assert.equal(options.credentials,'omit');assert.equal(options.referrerPolicy,'no-referrer');
  assert.deepEqual(JSON.parse(options.body),{metric:'page_load'});
  const claims=JSON.parse(Buffer.from(options.headers.Authorization.split('.')[1],'base64url').toString());
  assert.equal(claims.role,'anon');assert.equal(claims.sub,undefined);
});
