import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';

test('identifiable player directory requires owner access, paginates stably, and treats searches literally', async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth;
      create table auth.users(id uuid primary key,raw_user_meta_data jsonb default '{}',email text,email_confirmed_at timestamptz,is_anonymous boolean default false);
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
      grant usage on schema auth,public to anon,authenticated;
      grant execute on all functions in schema auth to anon,authenticated;
      alter default privileges in schema public grant all on tables to anon,authenticated;
      alter default privileges in schema public grant execute on functions to anon,authenticated;`);
    const directory = new URL('../supabase/migrations/', import.meta.url);
    for (const file of readdirSync(directory).filter(name => name.endsWith('.sql')).sort()) await db.exec(readFileSync(new URL(file, directory), 'utf8'));
    const owner = randomUUID(), ada = randomUUID(), guest = randomUUID(), pending = randomUUID(), future = randomUUID();
    await db.query(`insert into auth.users(id,email,email_confirmed_at,is_anonymous,raw_user_meta_data) values
      ($1,'owner@example.test',now()-interval '1 year',false,'{}'),
      ($2,'ada@example.test',now()-interval '1 day',false,'{"full_name":"Ada Sample"}'),
      ($3,'guest@example.test',now(),true,'{}'),($4,'pending@example.test',null,false,'{}'),
      ($5,'future@example.test',now()+interval '1 day',false,'{}')`, [owner, ada, guest, pending, future]);
    await db.query('insert into earthling_private.analytics_owners values($1)', [owner]);
    await db.query("insert into public.leaderboard_profiles(player_id,nickname) values($1,'AtlasFox42')", [ada]);
    await db.query('insert into earthling_private.player_icons values($1,$2)', [ada, '\u{1f98a}']);
    const sampleIds = Array.from({ length: 27 }, randomUUID);
    for (const [index, id] of sampleIds.entries()) {
      await db.query("insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values($1,$2,now()-interval '2 days',$3)",
        [id, 'sample' + index + '@example.test', { display_name: index === 0 ? 'Percent%_Person' : 'Sample ' + index }]);
    }
    await db.query(`insert into public.game_sessions(id,player_id,mode,difficulty,score,correct_count,total_count,best_streak,played_at) values
      ($1,$2,'sprint','expert',10,1,2,1,now()-interval '2 hours'),
      ($3,$2,'practice','local-import',1000,100,100,100,now()),
      ($4,$2,'sprint','expert',10,1,2,1,now()+interval '1 day')`, [randomUUID(), ada, randomUUID(), randomUUID()]);
    await db.query(`insert into public.leaderboard_runs(id,player_id,mode,level,region,started_at,finished_at)
      values($1,$2,'sprint','expert','all',now()-interval '1 hour',now()-interval '59 minutes')`, [randomUUID(), ada]);
    async function actor(id, anonymous = false) {
      await db.exec('reset role');
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id || '']);
      await db.query("select set_config('request.jwt.claims',$1,false)", [JSON.stringify({ is_anonymous: anonymous })]);
      await db.exec(id ? 'set role authenticated' : 'set role anon');
    }
    const list = async (term = '', page = 0, size = 25) => (await db.query('select public.get_owner_players($1,$2,$3) as directory', [term, page, size])).rows[0].directory;
    await actor(null); await assert.rejects(list(), /permission denied/);
    await actor(ada); await assert.rejects(list(), /Verified owner access/);
    await actor(owner, true); await assert.rejects(list(), /Verified owner access/);
    await actor(owner);
    for (const args of [['x'.repeat(121)], ['', -1], ['', 40001], ['', 0, 100], ['', null], ['', 0, null]]) {
      await assert.rejects(list(...args), /Invalid directory request/);
    }
    const first = await list(), second = await list('', 1);
    assert.equal(first.total, 29, 'includes accounts with no games; excludes guests, pending, and future confirmations');
    assert.equal(first.rows.length, 25); assert.equal(second.rows.length, 4);
    assert.equal(new Set([...first.rows, ...second.rows].map(row => row.email)).size, 29, 'stable tie-breaking prevents overlaps');
    assert.deepEqual(first, await list());
    const row = (await list('ADA@EXAMPLE')).rows[0];
    assert.equal(row.name, 'Ada Sample', 'Google metadata is used when profile name is the default');
    assert.equal(row.email, 'ada@example.test'); assert.equal(row.nickname, 'AtlasFox42');
    assert.equal(row.avatar, '\u{1f98a}');
    assert.equal(row.quiz_sessions, 1, 'legacy imports and future uploads are excluded');
    assert.equal(row.online_starts, 1);
    assert.ok(Date.parse(row.last_game_at) > Date.parse(row.joined_at));
    assert.equal((await list('atlasFOX')).total, 1, 'nickname search is case-insensitive');
    assert.equal((await list('%_')).total, 1, 'SQL wildcard characters are literal');
    assert.equal((await list("' OR true --")).total, 0, 'search is parameterized');
    assert.equal((await list('missing-person')).rows.length, 0);
    assert.deepEqual(Object.keys(row).sort(), ['name', 'email', 'nickname', 'avatar', 'joined_at', 'last_game_at', 'quiz_sessions', 'online_starts'].sort());
    assert.equal(JSON.stringify(first).includes(ada), false, 'internal account IDs are not returned');
    await assert.rejects(db.query('select email from auth.users'), /permission denied/);
    assert.equal((await db.query('select * from public.game_sessions')).rows.length, 0, 'owner directory adds no raw-table permissions');
    const window = {};
    vm.runInNewContext(readFileSync(new URL('../owner-report.js', import.meta.url), 'utf8'), { window });
    assert.ok(window.EarthlingOwnerReport.normalizePlayers(first, 0));
    assert.ok(window.EarthlingOwnerReport.normalizePlayers(second, 1));
    const fifty = await list('', 0, 50);
    assert.ok(window.EarthlingOwnerReport.normalizePlayers(fifty, 0, 50));
    await db.exec('reset role');
    await db.query('delete from earthling_private.analytics_owners where user_id=$1', [owner]);
    await actor(owner); await assert.rejects(list(), /Verified owner access/);
  } finally { await db.close(); }
});
