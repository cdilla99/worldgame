import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { PGlite } from '@electric-sql/pglite';

const source = readFileSync(new URL('../santa-scroll.js', import.meta.url), 'utf8');
function model() {
  const root = {};
  vm.runInNewContext(source, { window: root });
  return root.EarthlingSanta;
}
const plain = value => JSON.parse(JSON.stringify(value));

test('the scroll is stable across visits, highlights only personal names, and avoids duplicates', () => {
  const { scrollEntries } = model();
  const entries = plain(scrollEntries(['oLiViA', 'Zoë'], 'account-one'));
  assert.deepEqual(entries, plain(scrollEntries(['oLiViA', 'Zoë'], 'account-one')));
  assert.notDeepEqual(entries, plain(scrollEntries(['oLiViA', 'Zoë'], 'account-two')));
  assert.deepEqual(entries.filter(entry => entry.personal).map(entry => entry.name), ['oLiViA', 'Zoë']);
  assert.equal(entries.filter(entry => entry.name.toLowerCase() === 'olivia').length, 1);
  assert.equal(entries[2].name, 'oLiViA', 'first personal name is near the top');
  assert.equal(new Set(entries.map(entry => entry.name.toLowerCase())).size, entries.length);
  assert.ok(scrollEntries([], '').every(entry => !entry.personal));
});

test('names preserve accents and non-Latin scripts, with bounded input and safe text', () => {
  const { normalizeNames, scrollEntries } = model();
  assert.deepEqual(plain(normalizeNames(['  Ana   María  ', 'Zoe\u0308', '明', "O’Neil"])), ['Ana María', 'Zoë', '明', 'O’Neil']);
  assert.equal(normalizeNames(['𐐀'.repeat(40)])[0].length, 80, 'limit counts Unicode code points');
  for (const values of [null, [null], [''], ['<img src=x>'], ['A\nB'], ['A\u202eB'], ['A'.repeat(41)], ['Zoë', 'Zoe\u0308'], ['Ada', 'ADA'], Array(13).fill('Ada')]) {
    assert.throws(() => normalizeNames(values));
  }
  const entries = scrollEntries(Array.from({ length: 12 }, (_, i) => 'Child ' + i), 'family');
  assert.equal(entries.filter(entry => entry.personal).length, 12);
});

test('more names append 30 unique entries without moving existing names or duplicating personal names', () => {
  const { scrollEntries } = model();
  const initial = plain(scrollEntries(['Zoë', 'Ethan'], 'family'));
  for (const count of [10, 20, 30]) {
    const entries = plain(scrollEntries(['Zoë', 'Ethan'], 'family', count));
    assert.deepEqual(entries.slice(0, initial.length), initial);
    assert.equal(entries.length, initial.length + Math.min(count, 29));
    assert.equal(new Set(entries.map(entry => entry.name.toLowerCase())).size, entries.length);
    assert.deepEqual(entries.filter(entry => entry.personal).map(entry => entry.name), ['Zoë', 'Ethan']);
  }
  const full = plain(scrollEntries([], '', 30));
  assert.equal(full.length, scrollEntries([], '').length + 30);
  assert.equal(full.some(entry => entry.name === 'Olivia'), false);
  assert.ok(full.some(entry => entry.name === 'Bradford'));
  assert.deepEqual(plain(scrollEntries([], '', 100)), full);
});

test('Supabase RPCs isolate families, deny direct access, validate input, and delete removed names', async () => {
  const db = new PGlite();
  const one = '11111111-1111-4111-8111-111111111111';
  const two = '22222222-2222-4222-8222-222222222222';
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth; create schema earthling_private;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
      create function earthling_private.consume_upload(text) returns void language sql as $$select$$;
      grant usage on schema public,auth to anon,authenticated;
      grant execute on all functions in schema auth to anon,authenticated;
      alter default privileges in schema public grant execute on functions to anon,authenticated;`);
    await db.exec(readFileSync(new URL('../supabase/migrations/20261201000000_santa_scroll.sql', import.meta.url), 'utf8'));
    await db.exec(readFileSync(new URL('../supabase/migrations/20261201010000_santa_intro_preference.sql', import.meta.url), 'utf8'));
    await db.query('insert into auth.users values($1),($2)', [one, two]);
    async function actor(id, anonymous = false) {
      await db.exec('reset role');
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id || '']);
      await db.query("select set_config('request.jwt.claims',$1,false)", [JSON.stringify({ is_anonymous: anonymous })]);
      await db.exec('set role ' + (id ? 'authenticated' : 'anon'));
    }
    const get = async () => (await db.query('select public.get_santa_names() as names')).rows[0].names;
    const save = async names => (await db.query('select public.set_santa_names($1::text[]) as names', [names])).rows[0].names;
    const getPreference = async () => (await db.query('select public.get_santa_intro_preference() as hidden')).rows[0].hidden;
    const setPreference = async hidden => (await db.query('select public.set_santa_intro_preference($1) as hidden', [hidden])).rows[0].hidden;
    await actor(null);
    await assert.rejects(get(), /permission denied/);
    await assert.rejects(save(['Ada']), /permission denied/);
    await assert.rejects(getPreference(), /permission denied/);
    await assert.rejects(setPreference(true), /permission denied/);
    await actor(one, true);
    await assert.rejects(get(), /Sign in/);
    await assert.rejects(save(['Ada']), /Sign in/);
    await assert.rejects(getPreference(), /Sign in/);
    await assert.rejects(setPreference(true), /Sign in/);
    await actor(one);
    assert.deepEqual(await get(), []);
    assert.equal(await getPreference(), false);
    assert.equal(await setPreference(true), true);
    assert.equal(await getPreference(), true);
    await assert.rejects(setPreference(null), /Choose whether/);
    assert.deepEqual(await save(['  Ana  María ', 'Zoe\u0308', '明']), ['Ana María', 'Zoë', '明']);
    await assert.rejects(db.query('select * from earthling_private.santa_scrolls'), /permission denied/);
    await assert.rejects(db.query('delete from earthling_private.santa_scrolls'), /permission denied/);
    await assert.rejects(db.query('select * from earthling_private.santa_preferences'), /permission denied/);
    await assert.rejects(db.query('delete from earthling_private.santa_preferences'), /permission denied/);
    await actor(two);
    assert.deepEqual(await get(), []);
    assert.equal(await getPreference(), false, 'another account does not inherit opt-out');
    await setPreference(true);
    await save(['Ben']);
    await actor(one);
    assert.deepEqual(await get(), ['Ana María', 'Zoë', '明']);
    for (const values of [null, [null], [''], ['A'.repeat(41)], ['<script>'], ['A\nB'], ['A\u202eB'], ['Zoë', 'Zoe\u0308'], ['Ada', 'ADA'], Array(13).fill('Ada')]) {
      await assert.rejects(save(values));
    }
    await save([]);
    assert.deepEqual(await get(), []);
    assert.equal(await getPreference(), true, 'clearing names does not reset opt-out');
    assert.equal(await setPreference(false), false);
    await actor(two);
    assert.deepEqual(await get(), ['Ben']);
    await db.exec('reset role');
    assert.equal((await db.query('select count(*)::int as n from earthling_private.santa_scrolls')).rows[0].n, 1);
    assert.equal((await db.query("select relrowsecurity from pg_class where oid='earthling_private.santa_scrolls'::regclass")).rows[0].relrowsecurity, true);
    await db.query('delete from auth.users where id=$1', [two]);
    assert.equal((await db.query('select count(*)::int as n from earthling_private.santa_scrolls')).rows[0].n, 0);
    assert.equal((await db.query('select count(*)::int as n from earthling_private.santa_preferences')).rows[0].n, 1, 'deleted account preference cascades away');
    assert.equal((await db.query("select relrowsecurity from pg_class where oid='earthling_private.santa_preferences'::regclass")).rows[0].relrowsecurity, true);
  } finally { await db.close(); }
});

// DOM-shaped fixtures exercise async UI state without a browser or production services.
function ui() {
  class Element {
    children = []; listeners = {}; hidden = false; disabled = false; value = ''; textContent = ''; open = false;
    constructor(tag = 'div') { this.tag = tag; }
    setAttribute() {}
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    addEventListener(name, callback) { this.listeners[name] = callback; }
    querySelectorAll(tag) { return this.children.flatMap(child => [...(child.tag === tag ? [child] : []), ...child.querySelectorAll(tag)]); }
    focus() {}
  }
  const ids = ['santa-account', 'santa-names-form', 'santa-names-fields', 'santa-name-inputs', 'santa-scroll-names', 'santa-add-name', 'santa-retry', 'santa-account-status', 'santa-signin', 'explorer-santa-visit', 'santa-visit-north-pole'];
  const nodes = Object.fromEntries(ids.map(id => [id, new Element()]));
  nodes['santa-names-form'].append(nodes['santa-name-inputs']);
  let owner = 'one';
  const requests = [], events = {};
  const root = {
    document: { getElementById: id => nodes[id], createElement: tag => new Element(tag) },
    GeoWarsProfiles: { active: () => owner ? { cloudUserId: owner } : null },
    GeoWarsDB: { isClaimed: () => Boolean(owner), init: async () => {}, santaRequest: (method, args) => new Promise(resolve => requests.push({ method, args, resolve })) },
    addEventListener: (name, callback) => { events[name] = callback; }
  };
  vm.runInNewContext(source, { window: root });
  const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
  return { nodes, requests, events, flush, owner: value => { owner = value; } };
}

test('late account responses cannot reveal another family’s names', async () => {
  const u = ui();
  await u.flush();
  const first = u.requests[0];
  u.owner('two'); u.events['geowars:auth-changed']();
  first.resolve({ data: ['Private One'] }); await u.flush();
  assert.equal(JSON.stringify(u.nodes['santa-scroll-names']).includes('Private One'), false);
  u.requests[1].resolve({ data: ['Private Two'] }); await u.flush();
  assert.equal(u.nodes['santa-account'].hidden, false);
  assert.equal(JSON.stringify(u.nodes['santa-scroll-names']).includes('Private Two'), true);
  u.owner(null); u.events['geowars:auth-changed']();
  assert.equal(JSON.stringify(u.nodes['santa-scroll-names']).includes('Private Two'), false);
  assert.equal(u.nodes['santa-names-form'].hidden, true);
  assert.equal(u.nodes['santa-account'].hidden, true);
});

test('failed loads block edits; retry recovers; failed saves preserve drafts and existing scroll', async () => {
  const u = ui(); await u.flush();
  u.requests[0].resolve({ error: 'offline' }); await u.flush();
  assert.equal(u.nodes['santa-names-fields'].disabled, true);
  assert.equal(u.nodes['santa-visit-north-pole'].hidden, true);
  assert.equal(u.nodes['santa-retry'].hidden, false);
  u.nodes['santa-retry'].listeners.click();
  u.requests[1].resolve({ data: ['Ada'] }); await u.flush();
  assert.equal(u.nodes['santa-names-fields'].disabled, false);
  assert.equal(u.nodes['santa-visit-north-pole'].hidden, false);
  const input = u.nodes['santa-name-inputs'].querySelectorAll('input')[0];
  input.value = 'Bea'; u.nodes['santa-names-form'].listeners.input();
  assert.equal(u.nodes['santa-visit-north-pole'].hidden, true, 'unsaved edits must be saved before visiting');
  u.events['geowars:explorer-country']();
  assert.equal(u.requests.length, 2, 'refresh cannot overwrite an unsaved edit');
  const saving = u.nodes['santa-names-form'].listeners.submit({ preventDefault() {} });
  u.requests[2].resolve({ error: 'offline' }); await saving;
  assert.equal(input.value, 'Bea');
  assert.equal(JSON.stringify(u.nodes['santa-scroll-names']).includes('Ada'), true);
  const second = u.nodes['santa-names-form'].listeners.submit({ preventDefault() {} });
  assert.deepEqual(plain(u.requests[3].args), { chosen_names: ['Bea'] });
  u.requests[3].resolve({ data: ['Bea'] }); await second;
  assert.equal(JSON.stringify(u.nodes['santa-scroll-names']).includes('Bea'), true);
  assert.equal(u.nodes['santa-visit-north-pole'].hidden, false);
  u.owner(null); u.events['geowars:auth-changed']();
  assert.equal(u.nodes['santa-visit-north-pole'].hidden, true);
});

test('private transport rejects guests, unknown operations, and responses after player switches', async () => {
  const client = readFileSync(new URL('../supabase-client.js', import.meta.url), 'utf8');
  const request = client.match(/  async function santaRequest\(method, args\) \{[\s\S]*?\n  \}/)?.[0];
  assert.ok(request);
  let claimed = false, profile = 'first', resolve;
  const calls = [];
  const context = vm.createContext({
    init: async () => {}, ready: true, currentUser: { id: 'owner' },
    isClaimed: () => claimed, profiles: () => ({ active: () => ({ id: profile }) }),
    supabase: { rpc: (method, args) => { calls.push({ method, args }); return new Promise(done => { resolve = done; }); } }
  });
  const call = vm.runInContext('(' + request + ')', context);
  assert.ok((await call('get_santa_names')).error);
  claimed = true;
  assert.ok((await call('get_leaderboard')).error);
  assert.equal(calls.length, 0);
  const first = call('get_santa_names'); await new Promise(setImmediate);
  profile = 'second'; resolve({ data: ['Private'] });
  assert.ok((await first).error);
  const second = call('set_santa_names', { chosen_names: ['Ada'] }); await new Promise(setImmediate);
  resolve({ data: ['Ada'] });
  assert.deepEqual(plain(await second), { data: ['Ada'] });
});

test('Santa labels are translated while personal names remain outside the translation catalog', () => {
  for (const language of ['french', 'spanish']) {
    const root = {};
    vm.runInNewContext(readFileSync(new URL('../' + language + '.js', import.meta.url), 'utf8'), { window: root });
    const catalog = root[language === 'french' ? 'EarthlingFrench' : 'EarthlingSpanish'];
    for (const label of ["Santa's Nice List", 'Names on Santa\'s Nice List', 'Save names', 'First name or nickname', 'Names saved. Find them at the North Pole.']) {
      assert.ok(catalog[label], `${language}: ${label}`);
      assert.notEqual(catalog[label], label);
    }
  }
});
