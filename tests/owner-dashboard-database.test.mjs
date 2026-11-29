import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import test from 'node:test';

test('owner trends use UTC dates, reconcile totals, exclude guest accounts, and preserve owner-only access', async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth;
      create table auth.users(id uuid primary key,email_confirmed_at timestamptz,is_anonymous boolean default false);
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
      grant usage on schema public,auth to anon,authenticated;
      grant execute on all functions in schema auth to anon,authenticated;
      alter default privileges in schema public grant execute on functions to anon,authenticated;
      set timezone to 'Pacific/Auckland';`);
    for (const name of ['20261120000000_private_analytics.sql', '20261120010000_owner_google_access.sql',
      '20261120020000_minimal_owner_counts.sql', '20261120030000_aggregate_usage_totals.sql',
      '20261128000000_owner_dashboard_trends.sql']) {
      await db.exec(readFileSync(new URL('../supabase/migrations/' + name, import.meta.url), 'utf8'));
    }
    const [owner, other, boundary, before, today, guest, pending, future] = Array.from({ length: 8 }, randomUUID);
    await db.query(`insert into auth.users values
      ($1,((now() at time zone 'UTC')::date-1)::timestamp at time zone 'UTC',false),
      ($2,now()-interval '200 days',false),
      ($3,((now() at time zone 'UTC')::date-6)::timestamp at time zone 'UTC',false),
      ($4,(((now() at time zone 'UTC')::date-6)::timestamp at time zone 'UTC')-interval '1 microsecond',false),
      ($5,(now() at time zone 'UTC')::date::timestamp at time zone 'UTC',false),
      ($6,now(),true),($7,null,false),($8,now()+interval '1 day',false)`,
    [owner, other, boundary, before, today, guest, pending, future]);
    await db.query('insert into earthling_private.analytics_owners values($1)', [owner]);
    await db.exec(`insert into earthling_private.usage_daily values
      ((now() at time zone 'UTC')::date,30,10,8),
      ((now() at time zone 'UTC')::date-6,20,5,2),
      ((now() at time zone 'UTC')::date-7,100,50,40),
      ((now() at time zone 'UTC')::date-89,2,1,0),
      ((now() at time zone 'UTC')::date-90,1000,500,400),
      ((now() at time zone 'UTC')::date+1,2000,1000,800)`);
    async function actor(id, anonymous = false) {
      await db.exec('reset role');
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id || '']);
      await db.query("select set_config('request.jwt.claims',$1,false)", [JSON.stringify({ is_anonymous: anonymous })]);
      await db.exec(id ? 'set role authenticated' : 'set role anon');
    }
    const report = async days => (await db.query('select public.get_owner_analytics($1) as result', [days])).rows[0].result;
    await actor(null);
    await assert.rejects(report(7), /permission denied/);
    await actor(other);
    await assert.rejects(report(7), /Verified owner access/);
    await actor(owner, true);
    await assert.rejects(report(7), /Verified owner access/);
    await actor(owner);
    for (const table of ['usage_daily', 'analytics_events', 'analytics_owners']) {
      await assert.rejects(db.query('select * from earthling_private.' + table), /permission denied/);
    }
    await assert.rejects(db.query('select * from auth.users'), /permission denied/);
    await assert.rejects(db.query('select public.record_analytics_event($1)', [{}]), /permission denied/);
    for (const days of [null, 0, -1, 2, 365]) await assert.rejects(report(days), /Invalid reporting period/);
    const seven = await report(7);
    assert.equal(seven.registered_players, 5, 'all-time total excludes anonymous, pending, and future confirmations');
    assert.equal(seven.signups, 3, 'signup boundary is inclusive at the first UTC midnight');
    assert.equal(seven.page_loads, 50);
    assert.equal(seven.starts, 15);
    assert.equal(seven.completions, 10);
    assert.equal(seven.daily.length, 7);
    assert.equal(seven.daily[0].day, seven.from);
    assert.equal(seven.daily.at(-1).day, seven.to);
    assert.deepEqual(seven.daily[1], { day: seven.daily[1].day, page_loads: 0, starts: 0, completions: 0, signups: 0 });
    for (const days of [1, 7, 30, 90]) {
      const value = await report(days);
      assert.equal(value.daily.length, days);
      assert.equal(Date.parse(value.to) - Date.parse(value.from), (days - 1) * 86400000);
      for (const key of ['page_loads', 'starts', 'completions', 'signups']) {
        assert.equal(value[key], value.daily.reduce((sum, row) => sum + row[key], 0));
      }
      for (let i = 1; i < days; i++) assert.equal(Date.parse(value.daily[i].day) - Date.parse(value.daily[i - 1].day), 86400000);
      assert.deepEqual(Object.keys(value.daily[0]).sort(), ['day', 'page_loads', 'starts', 'completions', 'signups'].sort());
      assert.equal(JSON.stringify(value).includes(owner), false, 'report never returns identities');
    }
    assert.equal((await report(1)).page_loads, 30);
    assert.equal((await report(1)).signups, 1);
    assert.equal((await report(90)).page_loads, 152, '90-day limit excludes older and future rows');
    await db.exec('reset role');
    const columns = (await db.query("select column_name from information_schema.columns where table_schema='earthling_private' and table_name='usage_daily' order by ordinal_position")).rows.map(row => row.column_name);
    assert.deepEqual(columns, ['day', 'page_loads', 'starts', 'completions']);
    await db.query('delete from auth.users where id=$1', [other]);
    await actor(owner);
    assert.equal((await report(7)).registered_players, 4, 'deleted accounts leave the current account total');
    await db.exec('reset role');
    await db.query('delete from earthling_private.analytics_owners where user_id=$1', [owner]);
    await actor(owner);
    await assert.rejects(report(7), /Verified owner access/);
  } finally { await db.close(); }
});
