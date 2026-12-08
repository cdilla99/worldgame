import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { PGlite } from '@electric-sql/pglite';
const source = readFileSync(new URL('../game-progression.js', import.meta.url), 'utf8');
const plain = value => JSON.parse(JSON.stringify(value));
const id = n => `aaaaaaaa-1111-4111-8111-${String(n).padStart(12, '0')}`;
const run = (n, mode = 'hunt', level = 'explorer') => ({ id: id(n), mode, level, score: mode === 'hunt' ? 5 : 30, correct: 5, total: 6, duration: 60 });
function fixture(seed = [], store = new Map()) {
  let owner = 'account-one', claimed = true;
  let serverRuns = seed.slice(), started = new Set(), settings = new Map(), failure = null;
  const root = {
    localStorage: { getItem: k => store.get(k), setItem: (k, v) => store.set(k, v) },
    GeoWarsProfiles: { active: () => ({ id: owner, cloudUserId: owner }) },
    GeoWarsDB: {
      isClaimed: () => claimed, getPlayer: () => ({ id: owner }), init: async () => {},
      progressionRequest: async (method, args) => {
        if (failure) return { error: failure };
        if (method === 'get_game_progression') return { data: { runs: serverRuns } };
        if (method === 'start_game_progression') {
          started.add(args.run_id);
          settings.set(args.run_id, { mode: args.run_mode, level: args.run_level });
          return { data: args.run_id };
        }
        if (method === 'finish_game_progression') {
          if (!started.has(args.run_id)) return { error: 'Run not found.' };
          serverRuns = root.GeoWarsGameProgression.merge(serverRuns, [{ id: args.run_id, ...args.result,
            ...(settings.get(args.run_id) || { mode: 'hunt', level: 'explorer' }), ruleVersion: 2 }]);
          return { data: { runs: serverRuns } };
        }
        return { error: 'Unknown operation.' };
      }
    }
  };
  vm.runInNewContext(source, { window: root, Event });
  return {
    root, api: root.GeoWarsGameProgression, store,
    owner: value => { owner = value; }, claimed: value => { claimed = value; },
    fail: value => { failure = value; }, started, server: () => serverRuns
  };
}
test('three server-saved Medium scores unlock Hard separately per game; three Hard scores unlock Expert', async () => {
  const medium = [run(1), run(2), run(3)];
  const hard = [run(4, 'hunt', 'earthling'), run(5, 'hunt', 'earthling'), run(6, 'hunt', 'earthling')];
  const f = fixture(medium.slice(0, 2));
  await f.api.sync();
  assert.equal(f.api.unlocked('hunt', 'earthling'), false);
  const more = fixture(medium); await more.api.sync();
  assert.equal(more.api.unlocked('hunt', 'earthling'), true);
  assert.equal(more.api.unlocked('sprint', 'earthling'), false);
  assert.equal(more.api.unlocked('hunt', 'expert'), false);
  const earned = fixture([...medium, ...hard]); await earned.api.sync();
  assert.equal(earned.api.unlocked('hunt', 'expert'), true);
  assert.equal(earned.api.summary('hunt').title, 'Cartographer');
});

test('short or malformed runs do not qualify; duplicate server uploads cannot earn another credit', () => {
  const { api } = fixture();
  for (const change of [{ duration: 59 }, { level: 'adaptive' }, { level: 'cadet' }, { mode: 'showoff' }, { score: 3, correct: 3 }, { total: 2 }, { id: 'bad' }, { score: 2.5 }, { correct: 39, score: 39 }]) assert.equal(api.qualify({ ...run(1), ...change }), false);
  assert.equal(api.qualify({ ...run(1, 'sprint'), score: 5, ruleVersion: 2 }), true);
  assert.equal(api.qualify({ ...run(1, 'sprint'), score: 8, correct: 4, ruleVersion: 2 }), false);
  assert.equal(api.qualify({ ...run(1, 'sprint', 'earthling'), score: 24 }), false);
  const results = plain(api.merge([run(1), { ...run(1), id: id(1).toUpperCase() }, run(2), run(3), run(4)]));
  assert.equal(results.length, 3);
  assert.equal(api.merge([run(1)], [{ ...run(1), mode: 'sprint' }]).length, 1);
});

test('Auto credits sustained difficulty-specific accuracy, ignores easy answers, and advances one tier per game', async () => {
  const f = fixture();
  const easy = { difficulty: 'easy' }, medium = { difficulty: 'medium' }, hard = { difficulty: 'hard' };
  for (let n = 1; n <= 6; n++) {
    const ticket = { ...run(n, 'sprint', 'adaptive'), owner: 'account-one', account: 'account-one', trackScores: true };
    ticket.progressionTicket = f.api.begin(ticket);
    for (let i = 0; i < 4; i++) f.api.answer(ticket, easy, true);
    for (let i = 0; i < 5; i++) f.api.answer(ticket, n <= 3 ? medium : hard, true);
    f.api.answer(ticket, n <= 3 ? medium : hard, false);
    await f.api.record(ticket, { score: 14, correct: 9, total: 10, duration: 60 });
    assert.equal(f.api.summary('sprint').medium, Math.min(n, 3));
    assert.equal(f.api.summary('sprint').hard, Math.max(0, n - 3));
  }
  assert.equal(f.api.unlocked('sprint', 'expert'), true);
  assert.equal(f.api.unlocked('hunt', 'earthling'), false);
  const evidence = { mediumCorrect: 5, mediumTotal: 7, hardCorrect: 0, hardTotal: 0 };
  assert.equal(f.api.qualify({ ...run(7, 'sprint', 'adaptive'), adaptive: evidence }), false);
  assert.equal(f.api.qualify({ ...run(7, 'sprint', 'adaptive'), adaptive: { ...evidence, mediumTotal: 6 } }), true);
  assert.equal(f.api.qualify({ ...run(7, 'sprint', 'adaptive'), adaptive: { ...evidence, mediumTotal: 6, hardCorrect: 6, hardTotal: 6 } }), false);
  assert.equal(f.api.qualify({ ...run(7, 'sprint', 'adaptive'), adaptive: { mediumCorrect: 4, mediumTotal: 4, hardCorrect: 0, hardTotal: 0 } }), false);
});

test('local storage cannot manufacture achievements and sync failure does not replace confirmed state', async () => {
  const f = fixture([run(1)]);
  f.store.set('earthling-game-progression:account-one', JSON.stringify([run(1), run(2), run(3)]));
  await f.api.sync();
  assert.equal(f.api.summary('hunt').medium, 1);
  f.fail('offline'); await f.api.sync();
  assert.equal(f.api.summary('hunt').medium, 1);
  f.owner('account-two'); assert.equal(f.api.unlocked('hunt', 'expert'), false);
  f.owner('account-one'); assert.equal(f.api.summary('hunt').medium, 1);
  f.claimed(false); assert.equal(f.api.unlocked('hunt', 'earthling'), false);
  assert.equal(f.api.unlocked('hunt', 'cadet'), true);
});

test('only a server-started 60-second run can become a confirmed achievement and celebrate once', async () => {
  const f = fixture([run(1), run(2)]);
  await f.api.sync();
  const ticket = { ...run(3), owner: 'account-one', account: 'account-one', trackScores: true };
  ticket.progressionTicket = f.api.begin(ticket);
  f.api.beginRound('hunt');
  await f.api.record(ticket, { ...ticket, duration: 59 });
  assert.equal(f.api.summary('hunt').medium, 2);
  await f.api.record(ticket, ticket);
  assert.equal(f.api.summary('hunt').medium, 3);
  assert.equal(f.api.earnedLevel('hunt'), 'earthling');
  await f.api.record(ticket, ticket);
  assert.equal(f.server().length, 3);
});

test('failed completion survives reload and retries the same run without duplicate credit', async () => {
  const f = fixture([run(1), run(2)]);
  await f.api.sync();
  const ticket = { ...run(3), owner: 'account-one', account: 'account-one', trackScores: true };
  ticket.progressionTicket = f.api.begin(ticket);
  await ticket.progressionTicket;
  f.fail('offline');
  await f.api.record(ticket, ticket);
  assert.equal(f.api.summary('hunt').medium, 2);
  const reloaded = fixture([run(1), run(2)], f.store);
  reloaded.started.add(ticket.id);
  await reloaded.api.sync();
  assert.equal(reloaded.api.summary('hunt').medium, 3);
  assert.equal(reloaded.api.earnedLevel('hunt'), 'earthling');
  assert.deepEqual(JSON.parse(f.store.get('earthling-pending-achievements:account-one')), []);
  await reloaded.api.sync();
  assert.equal(reloaded.server().length, 3);
});

test('lost server acknowledgement retries idempotently and rejected promises retain completion', async () => {
  const f = fixture([run(1), run(2)]);
  await f.api.sync();
  const ticket = { ...run(3), owner: 'account-one', account: 'account-one', trackScores: true };
  ticket.progressionTicket = f.api.begin(ticket);
  await ticket.progressionTicket;
  const request = f.root.GeoWarsDB.progressionRequest;
  let lost = true;
  f.root.GeoWarsDB.progressionRequest = async (method, args) => {
    const response = await request(method, args);
    if (method === 'finish_game_progression' && lost) { lost = false; throw new Error('Connection lost'); }
    return response;
  };
  await f.api.record(ticket, ticket);
  assert.equal(f.api.summary('hunt').medium, 2);
  await f.api.sync();
  assert.equal(f.api.summary('hunt').medium, 3);
  assert.equal(f.server().length, 3);
});

test('pending account reads do not block another account or apply stale results', async () => {
  const f = fixture();
  const requests = [];
  f.root.GeoWarsDB.progressionRequest = () => new Promise(resolve => requests.push({ owner: f.root.GeoWarsDB.getPlayer().id, resolve }));
  const first = f.api.sync();
  await new Promise(setImmediate);
  f.owner('account-two');
  const second = f.api.sync();
  await new Promise(setImmediate);
  assert.deepEqual(requests.map(item => item.owner), ['account-one', 'account-two']);
  requests[1].resolve({ data: { runs: [run(2)] } });
  await second;
  requests[0].resolve({ data: { runs: [run(1), run(2), run(3)] } });
  await first;
  assert.equal(f.api.summary('hunt').medium, 1);
  assert.equal(f.api.unlocked('hunt', 'earthling'), false);
});

test('queued completions stay with their account and expired completions are not retried', async () => {
  const f = fixture();
  const ticket = { ...run(1), owner: 'account-one', account: 'account-one', trackScores: true };
  ticket.progressionTicket = f.api.begin(ticket);
  await ticket.progressionTicket;
  f.fail('offline'); await f.api.record(ticket, ticket);
  f.fail(null); f.owner('account-two');
  await f.api.sync();
  assert.equal(f.server().length, 0);
  f.owner('account-one'); await f.api.sync();
  assert.equal(f.server().length, 1);
  f.store.set('earthling-pending-achievements:account-one', JSON.stringify([{ ...run(2), endedAt: Date.now() - 86400001 }]));
  const reloaded = fixture([], f.store);
  reloaded.started.add(id(2)); await reloaded.api.sync();
  assert.equal(reloaded.server().length, 0);
});

test('achievement database rejects unstarted results and scopes confirmed runs', async () => {
  const db = new PGlite(), one = id(101), two = id(102);
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth; create schema earthling_private;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
      create function earthling_private.consume_upload(text) returns void language sql as $$select$$;
      grant usage on schema public,auth to anon,authenticated; grant execute on all functions in schema auth to anon,authenticated;`);
    await db.exec(readFileSync(new URL('../supabase/migrations/20261202010000_game_progression.sql', import.meta.url), 'utf8'));
    const legacy = [run(90)];
    await db.query('insert into auth.users values($1)', [one]);
    await db.query('insert into earthling_private.game_progression(owner_id,runs) values($1,$2::jsonb)', [one, JSON.stringify(legacy)]);
    await db.exec(readFileSync(new URL('../supabase/migrations/20261206000000_progression_server_runs.sql', import.meta.url), 'utf8'));
    await db.exec(readFileSync(new URL('../supabase/migrations/20261207000000_progression_learning_unlocks.sql', import.meta.url), 'utf8'));
    assert.deepEqual((await db.query('select runs from earthling_private.game_progression where owner_id=$1', [one])).rows[0].runs, legacy);
    await db.query('delete from auth.users where id=$1', [one]);
    await db.query('insert into auth.users values($1),($2)', [one, two]);
    async function actor(user, anonymous = false) {
      await db.exec('reset role');
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [user || '']);
      await db.query("select set_config('request.jwt.claims',$1,false)", [JSON.stringify({ is_anonymous: anonymous })]);
      await db.exec('set role ' + (user ? 'authenticated' : 'anon'));
    }
    const get = async () => (await db.query('select public.get_game_progression() as progress')).rows[0].progress.runs;
    const start = async runId => db.query('select public.start_game_progression($1,$2,$3)', [runId, 'hunt', 'explorer']);
    const finish = async runId => db.query('select public.finish_game_progression($1,$2::jsonb) as progress', [runId, JSON.stringify(run(1))]);
    await actor(null); await assert.rejects(get(), /permission denied/);
    await actor(one, true); await assert.rejects(get(), /Sign in/);
    await actor(one);
    await assert.rejects(db.query("select public.sync_game_progression('[]'::jsonb)"), /permission denied/);
    assert.deepEqual(await get(), []);
    await assert.rejects(finish(id(1)), /not found/);
    await start(id(1));
    await assert.rejects(finish(id(1)), /Invalid achievement/);
    await db.exec('reset role');
    await db.query("update earthling_private.game_progression_runs set started_at=clock_timestamp()-interval '59 seconds' where id=$1", [id(1)]);
    await actor(one);
    assert.equal((await finish(id(1))).rows[0].progress.runs.length, 1);
    assert.equal((await finish(id(1))).rows[0].progress.runs.length, 1);
    await assert.rejects(db.query('select * from earthling_private.game_progression'), /permission denied/);
    async function agedRun(n, level, result) {
      await db.query('select public.start_game_progression($1,$2,$3)', [id(n), 'sprint', level]);
      await db.exec('reset role');
      await db.query("update earthling_private.game_progression_runs set started_at=clock_timestamp()-interval '60 seconds' where id=$1", [id(n)]);
      await actor(one);
      return db.query('select public.finish_game_progression($1,$2::jsonb)', [id(n), JSON.stringify(result)]);
    }
    await agedRun(3, 'explorer', { score: 5, correct: 5, total: 6, duration: 60 });
    assert.equal((await get()).filter(r => r.mode === 'sprint').length, 1);
    await agedRun(4, 'explorer', { score: 8, correct: 4, total: 6, duration: 60 });
    assert.equal((await get()).filter(r => r.mode === 'sprint').length, 1);
    await assert.rejects(agedRun(5, 'adaptive', { score: 20, correct: 9, total: 10, duration: 60 }), /Invalid Auto/);
    const auto = { score: 20, correct: 9, total: 10, duration: 60, adaptive: { mediumCorrect: 5, mediumTotal: 6, hardCorrect: 5, hardTotal: 6 } };
    await db.query('select public.finish_game_progression($1,$2::jsonb)', [id(5), JSON.stringify(auto)]);
    await agedRun(6, 'adaptive', auto);
    await agedRun(7, 'adaptive', auto);
    const sprint = (await get()).filter(r => r.mode === 'sprint');
    assert.equal(sprint.filter(r => r.level === 'explorer').length, 3);
    assert.equal(sprint.filter(r => r.level === 'earthling').length, 1);
    await db.query('select public.finish_game_progression($1,$2::jsonb)', [id(7), JSON.stringify(auto)]);
    assert.equal((await get()).filter(r => r.mode === 'sprint').length, 4);
    await agedRun(8, 'adaptive', { ...auto, total: 11, adaptive: { ...auto.adaptive, mediumTotal: 7, hardTotal: 7 } });
    assert.equal((await get()).filter(r => r.mode === 'sprint').length, 4);
    await assert.rejects(agedRun(9, 'adaptive', { ...auto, adaptive: { ...auto.adaptive, hardCorrect: 6 } }), /Invalid Auto/);
    await actor(two); assert.deepEqual(await get(), []);
    await start(id(2)); await actor(one);
    assert.equal((await get()).length, 5);
    await db.exec('reset role');
    await db.query('delete from auth.users where id=$1', [one]);
    assert.equal((await db.query('select count(*)::int as n from earthling_private.game_progression')).rows[0].n, 0);
    assert.equal((await db.query("select relrowsecurity from pg_class where oid='earthling_private.game_progression'::regclass")).rows[0].relrowsecurity, true);
  } finally { await db.close(); }
});
