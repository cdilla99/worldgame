import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import { randomUUID } from 'node:crypto';

function harness(progression) {
  const data = new Map(); let owner = null; let signedIn = false; let offline = false;
  const starts = []; const finishes = [];
  const rejectedRuns = new Map();
  const root = {
    GeoWarsGameProgression: progression,
    crypto: { randomUUID }, localStorage: { getItem: k => data.get(k) || null, setItem: (k,v) => data.set(k,v) },
    GeoWarsProfiles: { active: () => owner ? {id: owner} : null },
    GeoWarsDB: { init: async () => {}, isClaimed: () => signedIn, leaderboardRequest: async (method,args) => {
      if (method === 'get_leaderboard_profile') return {data:{nickname:'Earthling_fixture'}};
      if (method === 'begin_leaderboard_run') { starts.push(args); return { data: args.run_id }; }
      finishes.push(args);
      if (rejectedRuns.has(args.run_id)) return { error: rejectedRuns.get(args.run_id) };
      return offline ? { error: 'offline' } : { data: null };
    } },
    addEventListener() {}
  };
  vm.runInNewContext(fs.readFileSync(new URL('../leaderboard.js', import.meta.url),'utf8'), {
    window: root, document: { readyState: 'complete', getElementById: () => null }
  });
  return { api: root.GeoWarsLeaderboard, data, starts, finishes,
    select: (id, claimed) => {owner=id; signedIn=claimed;}, offline: value => {offline=value;},
    reject: (id,message) => rejectedRuns.set(id,message) };
}
const options = {mode:'hunt',level:'cadet',region:'all'};
const result = {score:3,correct:3,total:5,duration:60};

test('new games clear the previous unlock celebration, including prepared ranked games', async () => {
  const rounds = [], h = harness({ beginRound: mode => rounds.push(mode) });
  h.select('Ada', true);
  h.api.beginRun(options);
  await h.api.prepareRanked(options);
  const prepared = h.api.beginRun(options);
  assert.ok(prepared);
  assert.deepEqual(rounds, ['hunt', 'hunt', 'hunt']);
});

test('guest Country Hunt results do not persist best scores or contact the cloud', async () => {
  const h = harness(); const run = h.api.beginRun(options);
  await h.api.finishRun(run,result); await h.api.finishRun(run,result);
  assert.equal(h.api.personalBest(options),null);
  assert.equal(h.starts.length,0); assert.equal(h.finishes.length,0);
  assert.equal(h.data.get('geowars-ranked-history'),undefined);
});

test('run settings and owner are captured at start and never transferred to another player', async () => {
  const h = harness(); h.select('Ada',true);
  const choices={...options}; const run=h.api.beginRun(choices); await run.ticket;
  choices.level='expert'; h.select('Ben',true);
  await h.api.finishRun(run,result);
  assert.equal(h.api.personalBest(options),null);
  assert.equal(h.finishes.length,0);
  h.select('Ada',true); await h.api.flush();
  assert.equal(h.api.personalBest(options),3);
  assert.equal(h.starts[0].run_level,'cadet');
  assert.equal(h.finishes[0].run_id,run.id);
});

test('offline completion retries the same server run ID without duplicate personal scores', async () => {
  const h=harness(); h.select('Ada',true); h.offline(true);
  const run=h.api.beginRun(options); await h.api.finishRun(run,result);
  assert.equal(JSON.parse(h.data.get('geowars-ranked-queue:player:Ada')).length,1);
  h.offline(false); await h.api.flush();
  assert.equal(JSON.parse(h.data.get('geowars-ranked-queue:player:Ada')).length,0);
  assert.equal(h.finishes.length,2); assert.equal(h.finishes[0].run_id,h.finishes[1].run_id);
  assert.equal(JSON.parse(h.data.get('geowars-ranked-history:player:Ada')).length,1);
});

test('partial runs, other settings and practice do not masquerade as completed board scores', async () => {
  const h=harness();
  assert.equal(h.api.beginRun({...options,mode:'practice'}),null);
  await h.api.finishRun(h.api.beginRun(options),{...result,duration:12});
  assert.equal(h.api.personalBest(options),null);
  await h.api.finishRun(h.api.beginRun({...options,region:'Asia'}),result);
  assert.equal(h.api.personalBest(options),null);
});

test('an invalid pending upload stays in private history and does not block later valid runs', async () => {
  const h=harness(); h.select('Ada',true); h.offline(true);
  const first=h.api.beginRun(options); await h.api.finishRun(first,result);
  const second=h.api.beginRun(options); await h.api.finishRun(second,result);
  h.offline(false); h.reject(first.id,'Invalid run result');
  await h.api.flush();
  assert.equal(JSON.parse(h.data.get('geowars-ranked-queue:player:Ada')).length,0);
  assert.equal(JSON.parse(h.data.get('geowars-ranked-history:player:Ada')).length,2);
  assert.ok(h.finishes.some(call=>call.run_id===second.id));
});


test('a personal-only choice applies to one run and never disables later automatic rankings', async () => {
  const h=harness(); h.select('Ada',true);
  h.api.markPersonalRun();
  const personal=h.api.beginRun(options); assert.equal(await personal.ticket,false);
  const automatic=h.api.beginRun({...options,level:'adaptive'}); assert.equal(await automatic.ticket,true);
  assert.equal(h.starts.length,1); assert.equal(h.starts[0].run_level,'adaptive');
});
