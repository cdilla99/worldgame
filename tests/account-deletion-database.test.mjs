import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';

test('account deletion validates the live session and email, cascades owned data, and preserves other players', async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role;
      create schema auth;
      create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz,
        is_anonymous boolean default false, raw_user_meta_data jsonb default '{}', raw_app_meta_data jsonb default '{}',
        created_at timestamptz default now(), last_sign_in_at timestamptz);
      create table auth.sessions(id uuid primary key, user_id uuid references auth.users(id) on delete cascade);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
      grant usage on schema auth,public to anon,authenticated;
      grant execute on all functions in schema auth to anon,authenticated;
      alter default privileges in schema public grant all on tables to anon,authenticated;
      alter default privileges in schema public grant execute on functions to anon,authenticated;`);
    const folder = new URL('../supabase/migrations/', import.meta.url);
    for (const file of readdirSync(folder).filter(file => file.endsWith('.sql')).sort()) {
      await db.exec(readFileSync(new URL(file, folder), 'utf8'));
    }
    const ada = randomUUID(), ben = randomUUID(), session = randomUUID(), benSession = randomUUID();
    await db.query("insert into auth.users(id,email,email_confirmed_at) values($1,'ada@example.test',now()),($2,'ben@example.test',now())", [ada, ben]);
    await db.query('insert into auth.sessions values($1,$2),($3,$4)', [session, ada, benSession, ben]);
    await db.query('insert into public.player_progress(player_id) values($1),($2)', [ada, ben]);
    await db.query("insert into public.game_sessions(player_id,mode) values($1,'practice'),($2,'practice')", [ada, ben]);
    for (const table of ['santa_scrolls', 'santa_preferences', 'santa_naughty_scrolls', 'game_progression']) {
      await db.query(`insert into earthling_private.${table}(owner_id) values($1),($2)`, [ada, ben]);
    }
    async function actor(id, sessionId, anonymous = false) {
      await db.exec('reset role');
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id || '']);
      await db.query("select set_config('request.jwt.claims',$1,false)", [JSON.stringify({ is_anonymous: anonymous, session_id: sessionId })]);
      await db.exec(id ? 'set role authenticated' : 'set role anon');
    }
    const remove = email => db.query('select public.delete_my_account($1) as deleted', [email]);
    await actor(null, null);
    await assert.rejects(remove('ada@example.test'), /permission denied/);
    await actor(ada, session, true);
    await assert.rejects(remove('ada@example.test'), /Sign in/);
    await actor(ada, randomUUID());
    await assert.rejects(remove('ada@example.test'), /Sign in again/);
    await actor(ada, benSession);
    await assert.rejects(remove('ada@example.test'), /Sign in again/);
    await actor(ada, session);
    await assert.rejects(remove('ben@example.test'), /Confirm/);
    await assert.rejects(remove(''), /Confirm/);
    await db.exec('reset role');
    await db.query('update auth.users set email_confirmed_at=null where id=$1', [ada]);
    await actor(ada, session);
    await assert.rejects(remove('ada@example.test'), /Confirm/);
    await db.exec('reset role');
    await db.query('update auth.users set email_confirmed_at=now() where id=$1', [ada]);
    // A storage ownership restriction must roll back the entire deletion.
    await db.exec('create table auth.owned_objects(owner_id uuid references auth.users(id) on delete restrict)');
    await db.query('insert into auth.owned_objects values($1)', [ada]);
    await actor(ada, session);
    await assert.rejects(remove('ada@example.test'), /foreign key/);
    await db.exec('reset role');
    assert.equal((await db.query('select count(*)::int as count from public.player_progress where player_id=$1', [ada])).rows[0].count, 1);
    await db.exec('delete from auth.owned_objects');
    await actor(ada, session);
    assert.equal((await remove(' ADA@example.test ')).rows[0].deleted, true);
    await assert.rejects(remove('ada@example.test'), /Sign in again/);
    await db.exec('reset role');
    for (const [table, column] of [['auth.users','id'], ['auth.sessions','user_id'], ['public.players','id'],
      ['public.player_progress','player_id'], ['public.game_sessions','player_id'], ['public.leaderboard_profiles','player_id'],
      ['earthling_private.santa_scrolls','owner_id'], ['earthling_private.santa_preferences','owner_id'],
      ['earthling_private.santa_naughty_scrolls','owner_id'], ['earthling_private.game_progression','owner_id']]) {
      assert.equal((await db.query(`select count(*)::int as count from ${table} where ${column}=$1`, [ada])).rows[0].count, 0, table);
    }
    assert.equal((await db.query('select count(*)::int as count from auth.users where id=$1', [ben])).rows[0].count, 1);
    assert.equal((await db.query('select count(*)::int as count from public.player_progress where player_id=$1', [ben])).rows[0].count, 1);
  } finally { await db.close(); }
});
