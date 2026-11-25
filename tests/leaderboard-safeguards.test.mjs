import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';

test('leaderboard moderation, report privacy, quotas and overlapping scores', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated; create schema auth;
      create table auth.users(id uuid primary key, raw_user_meta_data jsonb default '{}', email_confirmed_at timestamptz, is_anonymous boolean default false);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
      grant usage on schema auth,public to anon,authenticated;
      grant execute on all functions in schema auth to anon,authenticated;
      alter default privileges in schema public grant all on tables to anon,authenticated;
    `);
    for (const file of fs.readdirSync(new URL('../supabase/migrations/', import.meta.url)).filter(file => file.endsWith('.sql')).sort()) {
      await db.exec(fs.readFileSync(new URL('../supabase/migrations/' + file, import.meta.url), 'utf8'));
    }
    const ada = randomUUID(), ben = randomUUID();
    await db.query('insert into auth.users(id) values($1),($2)', [ada, ben]);
    async function actor(id, anonymous = false) {
      await db.exec('reset role');
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id || '']);
      await db.query("select set_config('request.jwt.claims',$1,false)", [JSON.stringify({is_anonymous:anonymous})]);
      await db.exec(id ? 'set role authenticated' : 'set role anon');
    }
    const join = name => db.query('select public.set_leaderboard_profile($1,true)', [name]);
    const report = (name = 'AtlasFox', reason = 'nickname') => db.query('select public.report_leaderboard_player($1,$2)', [name, reason]);
    async function begin() {
      const id = randomUUID();
      await db.query("select public.begin_leaderboard_run($1,'hunt','cadet','all')", [id]);
      return id;
    }
    await actor(ada);
    for (const name of ['ADMIN_123', 'EarthlingOfficial', 'fUck', 'sh1t']) {
      await assert.rejects(join(name), /nickname is not allowed/);
    }
    await join('AtlasFox');
    await assert.rejects(report(), /own nickname/);
    const first = await begin(), overlapping = await begin();
    await db.exec('reset role');
    await db.query("update public.leaderboard_runs set started_at=clock_timestamp()-interval '61 seconds' where id in ($1,$2)", [first, overlapping]);
    await db.exec('set role authenticated');
    for (const id of [first, overlapping]) {
      await db.query('select public.finish_leaderboard_run($1,$2)', [id, {score:3,correct:3,total:4,duration:60}]);
    }
    const ranked = (await db.query('select eligible from public.leaderboard_runs order by id')).rows;
    assert.equal(ranked.filter(row => row.eligible).length, 1, 'concurrent full runs cannot both rank');
    const sequential = await begin();
    await db.exec('reset role');
    await db.query("update public.leaderboard_runs set started_at=started_at-interval '60 seconds' where id in ($1,$2)", [first, overlapping]);
    await db.query("update public.leaderboard_runs set started_at=clock_timestamp()-interval '61 seconds' where id=$1", [sequential]);
    await db.exec('set role authenticated');
    await db.query('select public.finish_leaderboard_run($1,$2)', [sequential, {score:4,correct:4,total:4,duration:60}]);
    assert.equal((await db.query('select eligible from public.leaderboard_runs where id=$1', [sequential])).rows[0].eligible, true);
    const fastHunt = await begin();
    await db.exec('reset role');
    await db.query("update public.leaderboard_runs set started_at=started_at-interval '60 seconds' where player_id=$1 and id<>$2", [ada,fastHunt]);
    await db.query("update public.leaderboard_runs set started_at=clock_timestamp()-interval '61 seconds' where id=$1", [fastHunt]);
    await db.exec('set role authenticated');
    await assert.rejects(db.query('select public.finish_leaderboard_run($1,$2)', [fastHunt, {score:201,correct:201,total:201,duration:60}]), /Invalid run result/);
    await db.query('select public.finish_leaderboard_run($1,$2)', [fastHunt, {score:40,correct:40,total:40,duration:60}]);
    assert.equal((await db.query('select eligible from public.leaderboard_runs where id=$1', [fastHunt])).rows[0].eligible, true, 'feedback pauses permit legitimate Hunt scores above 38');
    await actor(ben); await join('Ben');
    await report(); await report('atlasfox'); await report('AtlasFox', 'score');
    await assert.rejects(report('AtlasFox', 'arbitrary'), /Choose a report reason/);
    await assert.rejects(db.query('select * from earthling_private.leaderboard_reports'), /permission denied/);
    await assert.rejects(db.query('insert into earthling_private.leaderboard_blocks(player_id,reason) values($1,$2)', [ada, 'forged']), /permission denied/);
    await actor(null); await assert.rejects(report(), /permission denied/);
    await actor(ben, true); await assert.rejects(report(), /Sign in/);
    await db.exec('reset role');
    assert.equal((await db.query('select count(*)::integer as count from earthling_private.leaderboard_reports')).rows[0].count, 2, 'reports are idempotent');
    // Operator actions are private SQL, never an ordinary player's RPC.
    await db.query('insert into earthling_private.leaderboard_blocks(player_id,reason) values($1,$2)', [ada, 'Repeated abuse']);
    await db.query('delete from public.leaderboard_profiles where player_id=$1', [ada]);
    await actor(ada); await assert.rejects(join('AnotherName'), /participation is restricted/);
    const blockedRun = randomUUID();
    assert.equal((await db.query("select public.begin_leaderboard_run($1,'hunt','cadet','all') as id", [blockedRun])).rows[0].id, null);
    await actor(ben);
    for (let i = 0; i < 10; i++) await begin();
    await assert.rejects(begin(), /Ranked run limit/);
    await actor(ben);
    for (let i = 0; i < 10; i++) {
      await db.exec('reset role');
      const target = randomUUID();
      await db.query('insert into auth.users(id) values($1)', [target]);
      await db.query('insert into public.leaderboard_profiles(player_id,nickname) values($1,$2)', [target, 'Player_' + i]);
      await db.exec('set role authenticated');
      if (i < 8) await report('Player_' + i);
      else await assert.rejects(report('Player_' + i), /Daily report limit/);
    }
  } finally { await db.close(); }
});
