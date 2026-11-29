import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';

test('owner gameplay reports preserve account isolation, count players once, and separate data scopes', async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth;
      create table auth.users(id uuid primary key,raw_user_meta_data jsonb default '{}',email_confirmed_at timestamptz,is_anonymous boolean default false);
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
      grant usage on schema auth,public to anon,authenticated;
      grant execute on all functions in schema auth to anon,authenticated;
      alter default privileges in schema public grant all on tables to anon,authenticated;
      alter default privileges in schema public grant execute on functions to anon,authenticated;
      set timezone to 'Pacific/Auckland';`);
    const migrationDir = new URL('../supabase/migrations/', import.meta.url);
    for (const name of readdirSync(migrationDir).filter(name => name.endsWith('.sql')).sort()) {
      await db.exec(readFileSync(new URL(name, migrationDir), 'utf8'));
    }
    const [owner, ada, ben, cy, guest, pending] = Array.from({ length: 6 }, randomUUID);
    await db.query(`insert into auth.users(id,email_confirmed_at,is_anonymous,raw_user_meta_data) values
      ($1,now()-interval '30 days',false,'{"email":"private@example.test"}'),
      ($2,now()-interval '30 days',false,'{}'),($3,now()-interval '30 days',false,'{}'),
      ($4,now()-interval '30 days',false,'{}'),($5,now(),true,'{}'),($6,null,false,'{}')`,
    [owner, ada, ben, cy, guest, pending]);
    await db.query('insert into earthling_private.analytics_owners values($1)', [owner]);
    const day = offset => `(((now() at time zone 'UTC')::date + (${offset}))::timestamp at time zone 'UTC')`;
    async function quiz(player, offset, mode, difficulty, score, correct, total, streak, duration) {
      await db.query(`insert into public.game_sessions(id,player_id,mode,difficulty,score,correct_count,total_count,best_streak,duration_seconds,played_at)
        values($1,$2,$3,$4,$5,$6,$7,$8,$9,${day(offset)})`, [randomUUID(), player, mode, difficulty, score, correct, total, streak, duration]);
    }
    await quiz(ada, -1, 'sprint', 'expert', 100, 10, 12, 8, 60);
    await quiz(ada, 0, 'practice', 'cadet', 20, 2, 4, 2, null);
    await quiz(ben, 0, 'sprint', 'adaptive', 0, 0, 0, 0, 0);
    await quiz(ada, 0, 'practice', 'local-import', 100000, 10000, 10000, 999, null);
    await quiz(ada, -100, 'sprint', 'expert', 200, 20, 20, 20, 60);
    await quiz(ada, 1, 'sprint', 'expert', 200, 20, 20, 20, 60);
    for (const player of [guest, pending]) await quiz(player, 0, 'practice', 'all', 500, 50, 50, 50, 60);
    async function run(player, offset, mode, region, submitted, eligible) {
      await db.query(`insert into public.leaderboard_runs
        (id,player_id,mode,level,region,started_at,finished_at,score,correct_count,total_count,duration_seconds,eligible)
        values($1,$2,$3,'explorer',$4,${day(offset)},${submitted ? (offset === 0 ? 'now()' : day(offset) + "+ interval '60 seconds'") : 'null'},
          $5,$6,$7,$8,$9)`, [randomUUID(), player, mode, region, submitted ? 10 : null,
        submitted ? 10 : null, submitted ? 20 : null, submitted ? 60 : null, eligible]);
    }
    // The same timed quiz also has an online record, with a different run ID.
    await run(ada, -1, 'sprint', 'Europe', true, true);
    await run(ben, 0, 'hunt', 'all', true, false);
    await run(cy, 0, 'hunt', 'all', false, false);
    await run(ada, -100, 'hunt', 'all', true, true);
    await run(ada, 1, 'hunt', 'all', true, true);
    for (const player of [guest, pending]) await run(player, 0, 'hunt', 'all', true, true);
    await db.query(`insert into public.leaderboard_profiles(player_id,nickname) values
      ($1,'PrivateAda'),($2,'PrivateBen'),($3,'GuestAlias'),($4,'PendingAlias')`, [ada, ben, guest, pending]);
    const dates = (await db.query(`select (now() at time zone 'UTC')::date::text as today,
      ((now() at time zone 'UTC')::date-1)::text as yesterday,
      ((now() at time zone 'UTC')::date-10)::text as old`)).rows[0];
    await db.query('insert into public.player_progress(player_id,learning,daily) values($1,$2,$3),($4,$5,$6),($7,$8,$9),($10,$11,$12)', [
      ada, { 124: { seen: 10, correct: 8, box: 4 }, 840: { seen: 2, correct: 1, box: 1 }, bad: { seen: 900, correct: 900 }, 999: 'broken' },
      { [dates.today]: { guesses: ['a', 'b'], completed: true, won: true },
        [dates.yesterday]: { guesses: ['a', 'b', 'c', 'd', 'e', 'f'], completed: true, won: false },
        [dates.old]: { guesses: ['a'], completed: true, won: true }, '2026-11-99': { guesses: ['a'], completed: true, won: true } },
      ben, { 124: { seen: 0, correct: 0 }, 840: { seen: 2, correct: 99 }, 999: { seen: 'not-a-number' } },
      { [dates.today]: { guesses: ['a'], completed: false, won: false }, [dates.yesterday]: { guesses: [], completed: false },
        [dates.old]: { guesses: 'broken', completed: true } },
      cy, { 124: { seen: 5, correct: 5, box: 5 } }, {},
      guest, { 124: { seen: 90000, correct: 90000, box: 5 } }, { [dates.today]: { guesses: ['a'], completed: true, won: true } }
    ]);
    async function actor(id, anonymous = false) {
      await db.exec('reset role');
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id || '']);
      await db.query("select set_config('request.jwt.claims',$1,false)", [JSON.stringify({ is_anonymous: anonymous })]);
      await db.exec(id ? 'set role authenticated' : 'set role anon');
    }
    const report = async days => (await db.query('select public.get_owner_gameplay($1) as report', [days])).rows[0].report;
    await actor(null); await assert.rejects(report(7), /permission denied/);
    await actor(ada); await assert.rejects(report(7), /Verified owner access/);
    assert.equal((await db.query('select * from public.game_sessions')).rows.length, 5, 'ordinary account retains only its own records');
    await actor(owner, true); await assert.rejects(report(7), /Verified owner access/);
    await actor(owner);
    for (const days of [null, 0, 2, 365]) await assert.rejects(report(days), /Invalid reporting period/);
    const value = await report(7);
    assert.deepEqual(value.players, { active: 3, repeat_players: 1, quiz_players: 2, quiz_sessions: 3 });
    assert.equal(value.quiz.sessions, 3, 'legacy, guest, pending, older and future uploads do not inflate round totals');
    assert.equal(value.quiz.correct, 12); assert.equal(value.quiz.answers, 16); assert.equal(value.quiz.best_streak, 8);
    assert.equal(value.quiz.modes.find(row => row.mode === 'sprint').timed_sessions, 2, 'a valid zero duration is preserved');
    assert.equal(value.quiz.modes.find(row => row.mode === 'practice').timed_sessions, 0, 'unknown durations are not zero-duration samples');
    assert.equal(value.online.starts, 3); assert.equal(value.online.players, 3);
    assert.equal(value.online.submissions, 2); assert.equal(value.online.eligible, 1);
    assert.equal(value.online.profiles_all_time, 2);
    assert.deepEqual(value.online.regions, [{ region: 'all', starts: 2 }, { region: 'Europe', starts: 1 }]);
    assert.deepEqual(value.daily, { players: 2, attempts: 3, completed: 2, wins: 1, winning_guesses: 2, winning_results: 1 });
    assert.deepEqual(value.learning, { players: 2, country_records: 3, mastered_records: 2, seen: 17, correct: 14 });
    const todayReport = await report(1);
    assert.equal(todayReport.players.repeat_players, 0);
    assert.equal(todayReport.quiz.sessions, 2);
    assert.equal(todayReport.daily.attempts, 2);
    assert.deepEqual(todayReport.learning, value.learning, 'current cumulative learning does not change with the date filter');
    const window = {};
    vm.runInNewContext(readFileSync(new URL('../owner-report.js', import.meta.url), 'utf8'), { window });
    for (const days of [1, 7, 30, 90]) assert.ok(window.EarthlingOwnerReport.normalizeGameplay(await report(days), days));
    const json = JSON.stringify(value);
    for (const secret of [owner, ada, ben, cy, 'private@example.test', 'PrivateAda', 'PrivateBen', 'player_id']) {
      assert.equal(json.includes(secret), false, secret + ' must not appear in the aggregate response');
    }
    assert.equal(json.includes('"a"'), false, 'answer text is never returned');
    await assert.rejects(db.query('select * from earthling_private.analytics_owners'), /permission denied/);
    assert.equal((await db.query('select * from public.game_sessions')).rows.length, 0, 'owner dashboard access grants no raw player records');
    await db.exec('reset role');
    await db.exec('delete from public.game_sessions; delete from public.leaderboard_runs; delete from public.player_progress;');
    await actor(owner);
    const empty = await report(7);
    assert.equal(empty.players.active, 0); assert.deepEqual(empty.quiz.modes, []);
    assert.equal(empty.daily.attempts, 0); assert.equal(empty.learning.seen, 0);
    assert.ok(window.EarthlingOwnerReport.normalizeGameplay(empty, 7));
    await db.exec('reset role');
    await db.query('delete from earthling_private.analytics_owners where user_id=$1', [owner]);
    await actor(owner); await assert.rejects(report(7), /Verified owner access/);
  } finally { await db.close(); }
});
