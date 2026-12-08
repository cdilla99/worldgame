import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';

test('cumulative rankings sum only eligible current-participation runs within every selected filter', async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth;
      create table auth.users(id uuid primary key,raw_user_meta_data jsonb default '{}',email_confirmed_at timestamptz,is_anonymous boolean default false);
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
      grant usage on schema auth,public to anon,authenticated;
      grant execute on all functions in schema auth to anon,authenticated;`);
    const dir = new URL('../supabase/migrations/', import.meta.url);
    for (const file of readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) await db.exec(readFileSync(new URL(file, dir), 'utf8'));
    const ada = randomUUID(), ben = randomUUID(), blocked = randomUUID();
    for (const [id, name] of [[ada, 'Ada'], [ben, 'Ben'], [blocked, 'Blocked']]) {
      await db.query('insert into auth.users(id) values($1)', [id]);
      await db.query('insert into public.leaderboard_profiles(player_id,nickname) values($1,$2)', [id, name]);
    }
    async function run(owner, score, options = {}) {
      await db.query(`insert into public.leaderboard_runs(id,player_id,mode,level,region,entry_token,score,
        correct_count,total_count,duration_seconds,eligible,finished_at)
        select $1,$2,$3,$4,$5,case when $6 then gen_random_uuid() else entry_token end,$7,10,10,$8,$9,
          case when $10 then null else now()-$11::interval end
        from public.leaderboard_profiles where player_id=$2`, [randomUUID(), owner, options.mode || 'sprint',
        options.level || 'explorer', options.region || 'North America', !!options.oldMembership, score,
        options.duration ?? 60, options.eligible ?? true, !!options.unfinished, options.age || '0 days']);
    }
    await run(ada, 35); await run(ada, 20); await run(ben, 55); await run(blocked, 999);
    await db.query("insert into earthling_private.leaderboard_blocks(player_id,reason) values($1,'fixture')", [blocked]);
    for (const options of [{ eligible: false }, { duration: 12 }, { unfinished: true }, { oldMembership: true }]) await run(ada, 999, options);
    await run(ada, 7, { region: 'all' }); await run(ada, 8, { level: 'cadet' });
    await run(ada, 9, { mode: 'hunt' }); await run(ada, 10, { age: '400 days' });
    const query = async (period = 'month', level = 'explorer', region = 'North America', mode = 'sprint', rpc = 'get_leaderboard_totals') =>
      (await db.query(`select public.${rpc}($1,$2,$3,$4) as board`, [mode, level, region, period])).rows[0].board;
    const own = async (...args) => (await query(...args)).rows.find(r => r.nickname === 'Ada');
    const rows = (await query()).rows;
    assert.deepEqual(rows.map(r => [r.nickname, r.rank, r.score, r.games_played]), [['Ada', 1, 55, 2], ['Ben', 1, 55, 1]]);
    assert.equal((await own('all')).score, 65);
    assert.equal((await own('month', '*')).score, 63);
    assert.equal((await own('month', 'explorer', '*')).score, 62);
    assert.equal((await own('month', 'explorer', 'all')).score, 7);
    assert.equal((await own('month', 'explorer', 'North America', 'hunt')).score, 9);
    assert.equal((await query('month', 'explorer', 'North America', 'sprint', 'get_leaderboard')).rows.find(r => r.nickname === 'Ben').score, 55);
    assert.deepEqual(await query(), await query(), 'repeated reads never accumulate duplicate credits');
    await assert.rejects(query('invalid'), /Invalid leaderboard settings/);
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [ada]);
    await db.exec('set role authenticated');
    assert.equal((await query()).own_entry.nickname, 'Ada');
    await db.exec('reset role');
    await db.exec(`with accounts as (insert into auth.users(id) select gen_random_uuid() from generate_series(1,50) returning id)
      insert into public.leaderboard_profiles(player_id,nickname) select id,'Player'||row_number() over() from accounts;`);
    await db.exec(`insert into public.leaderboard_runs(id,player_id,mode,level,region,entry_token,score,duration_seconds,eligible,finished_at)
      select gen_random_uuid(),player_id,'sprint','explorer','North America',entry_token,100,60,true,now()
      from public.leaderboard_profiles where nickname like 'Player%';`);
    await db.exec('set role authenticated');
    const outside = await query();
    assert.equal(outside.rows.length, 50); assert.equal(outside.own_entry.rank, 51);
    assert.equal(outside.own_entry.score, 55); assert.equal(outside.own_entry.games_played, 2);
    for (const row of [...outside.rows, outside.own_entry]) assert.deepEqual(Object.keys(row).sort(),
      ['avatar', 'games_played', 'is_you', 'level', 'mode', 'nickname', 'rank', 'region', 'score']);
    await db.exec('reset role'); await db.query("select set_config('request.jwt.claim.sub','',false)"); await db.exec('set role anon');
    assert.equal((await query()).own_entry, null);
    assert.ok((await query()).rows.every(r => r.is_you === false));
    await assert.rejects(db.query('select * from public.leaderboard_runs'), /permission denied/);
  } finally { await db.close(); }
});
