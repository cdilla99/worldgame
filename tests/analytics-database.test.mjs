import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';

test('minimal mode disables event intake and exposes only verified signup totals to the owner', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated; create schema auth;
      create table auth.users(id uuid primary key, email_confirmed_at timestamptz, is_anonymous boolean default false);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
      grant usage on schema public,auth to anon,authenticated;
      grant execute on all functions in schema auth to anon,authenticated;
      alter default privileges in schema public grant execute on functions to anon,authenticated;
    `);
    for (const file of ['20261120000000_private_analytics.sql','20261120010000_owner_google_access.sql','20261120020000_minimal_owner_counts.sql']) {
      await db.exec(fs.readFileSync(new URL('../supabase/migrations/'+file,import.meta.url),'utf8'));
    }
    const owner=randomUUID(),other=randomUUID(),guest=randomUUID(),pending=randomUUID();
    await db.query('insert into auth.users values($1,now(),false),($2,now()-interval \'1 year\',false),($3,now(),true),($4,null,false)',[owner,other,guest,pending]);
    await db.query('insert into earthling_private.analytics_owners values($1)',[owner]);
    async function actor(id) {
      await db.exec('reset role');
      await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id||'']);
      await db.exec(id?'set role authenticated':'set role anon');
    }
    await actor(null);
    await assert.rejects(db.query('select public.record_analytics_event($1)',[{}]),/permission denied/);
    await assert.rejects(db.query('select public.get_owner_analytics(7)'),/permission denied/);
    await actor(other);
    await assert.rejects(db.query('select public.get_owner_analytics(7)'),/Verified owner access/);
    await assert.rejects(db.query('select public.record_analytics_event($1)',[{}]),/permission denied/);
    await actor(owner);
    const report=(await db.query('select public.get_owner_analytics(7) as report')).rows[0].report;
    assert.deepEqual(report,{days:7,signups:1});
    await assert.rejects(db.query('select public.record_analytics_event($1)',[{}]),/permission denied/);
    await assert.rejects(db.query('select * from earthling_private.analytics_events'),/permission denied/);
    await assert.rejects(db.query('select public.get_owner_analytics(365)'),/Invalid reporting period/);
    await db.exec('reset role');
    await db.query('delete from earthling_private.analytics_owners where user_id=$1',[owner]);
    await actor(owner);
    await assert.rejects(db.query('select public.get_owner_analytics(7)'),/Verified owner access/);
  } finally { await db.close(); }
});

test('historical analytics migrations deny raw access and unauthorized reads, accepts verified owners without app MFA, bounds writes and returns aggregates', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated; create schema auth;
      create table auth.users(id uuid primary key, email_confirmed_at timestamptz, is_anonymous boolean default false);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
      grant usage on schema public,auth to anon,authenticated;
      grant execute on all functions in schema auth to anon,authenticated;
      alter default privileges in schema public grant all on tables to anon,authenticated;
      alter default privileges in schema public grant execute on functions to anon,authenticated;
    `);
    await db.exec(fs.readFileSync(new URL('../supabase/migrations/20261120000000_private_analytics.sql', import.meta.url),'utf8'));
    await db.exec(fs.readFileSync(new URL('../supabase/migrations/20261120010000_owner_google_access.sql', import.meta.url),'utf8'));
    const owner = randomUUID(), other = randomUUID(), visitor = randomUUID(), session = randomUUID();
    await db.query('insert into auth.users(id,email_confirmed_at) values($1,now()),($2,now())',[owner,other]);
    await db.query('insert into earthling_private.analytics_owners values($1)',[owner]);
    async function actor(id, aal = 'aal1', anonymous = false) {
      await db.exec('reset role');
      await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id || '']);
      await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({aal,is_anonymous:anonymous})]);
      await db.exec(id ? 'set role authenticated' : 'set role anon');
    }
    const record = (name, extra = {}) => db.query('select public.record_analytics_event($1)',[{id:randomUUID(),visitor,session,name,mode:name==='visit'?'none':'practice',source:'friends',campaign:'first_test',...extra}]);
    const report = async days => (await db.query('select public.get_owner_analytics($1) as value',[days])).rows[0].value;
    await actor(null);
    for (const table of ['analytics_owners','analytics_events']) {
      await assert.rejects(db.query('select * from earthling_private.'+table),/permission denied/);
      await assert.rejects(db.query('truncate earthling_private.'+table),/permission denied/);
    }
    await assert.rejects(report(7),/permission denied/);
    await assert.rejects(db.query('select public.analytics_owner_access()'),/permission denied/);
    await assert.rejects(record('invented'),/Invalid analytics/);
    await assert.rejects(record('visit',{source:'https://example.test/?email=private'}),/Invalid analytics/);
    await assert.rejects(record('visit',{visitor:null}),/Invalid analytics/);
    await assert.rejects(record('visit',{email:'x'.repeat(600)}),/Invalid analytics/);
    const id = randomUUID();
    await record('visit',{id}); await record('visit',{id});
    await record('game_start'); await record('game_complete'); await record('game_start');
    await actor(other,'aal2');
    assert.equal((await db.query('select public.analytics_owner_access() as allowed')).rows[0].allowed,false);
    await assert.rejects(report(7),/owner access/i);
    await assert.rejects(db.query('insert into earthling_private.analytics_owners values($1)',[other]),/permission denied/);
    await actor(owner);
    assert.equal((await db.query('select public.analytics_owner_access() as allowed')).rows[0].allowed,true);
    assert.equal((await report(7)).visitors,1,'verified allowlisted owner can read with normal Google sign-in assurance');
    await actor(owner,'aal2',true); await assert.rejects(report(7),/owner access/i);
    await actor(owner,'aal2');
    await db.exec('reset role');
    await db.query('update auth.users set email_confirmed_at=null where id=$1',[owner]);
    await actor(owner,'aal2'); await assert.rejects(report(7),/owner access/i);
    await db.exec('reset role');
    await db.query('update auth.users set email_confirmed_at=now() where id=$1',[owner]);
    await actor(owner,'aal2');
    await assert.rejects(report(365),/Invalid reporting period/);
    const summary = await report(7);
    assert.equal(summary.visitors,1); assert.equal(summary.starts,2); assert.equal(summary.completions,1);
    assert.equal(summary.repeat_players,1); assert.equal(summary.signups,2);
    assert.deepEqual(summary.sources,[{source:'friends',campaign:'first_test',visitors:1,players:1}]);
    assert.ok(!JSON.stringify(summary).includes(visitor),'raw identifiers never leave the report');
    await assert.rejects(db.query('select * from earthling_private.analytics_events'),/permission denied/);
    await db.exec('reset role');
    await db.query("insert into earthling_private.analytics_events values($1,$2,$3,now()-interval '2 days','visit','none','friends','first_test')",[randomUUID(),visitor,session]);
    await db.query("insert into earthling_private.analytics_events values($1,$2,$3,now()-interval '91 days','visit','none','friends','first_test')",[randomUUID(),randomUUID(),session]);
    await actor(null);
    for (let i=0; i<140; i++) await record('game_start');
    await actor(owner,'aal2');
    assert.equal((await report(7)).returning_visitors,1);
    await db.exec('reset role');
    assert.equal((await db.query('select count(*)::int as n from earthling_private.analytics_events where occurred_at >= current_date')).rows[0].n,128);
    assert.equal((await db.query("select count(*)::int as n from earthling_private.analytics_events where occurred_at < now()-interval '90 days'")).rows[0].n,0);
    await db.query("insert into earthling_private.analytics_events select gen_random_uuid(),gen_random_uuid(),$1,clock_timestamp(),'visit','none','direct','none' from generate_series(1,20000)",[session]);
    const before = (await db.query('select count(*)::int as n from earthling_private.analytics_events')).rows[0].n;
    await actor(null); await record('visit',{visitor:randomUUID()});
    await db.exec('reset role');
    assert.equal((await db.query('select count(*)::int as n from earthling_private.analytics_events')).rows[0].n,before,'global cap prevents further admission');
    await db.query('delete from earthling_private.analytics_owners where user_id=$1',[owner]);
    await actor(owner,'aal2'); await assert.rejects(report(7),/owner access/i);
  } finally { await db.close(); }
});
