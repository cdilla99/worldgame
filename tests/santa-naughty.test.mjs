import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { PGlite } from '@electric-sql/pglite';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const source = read('santa-naughty.js');
const plain = value => JSON.parse(JSON.stringify(value));

function fixture() {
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
  const root = {};
  vm.runInNewContext(read('santa-scroll.js'), { window: root });
  const ids = ['santa-naughty-editor', 'santa-naughty-form', 'santa-naughty-fields', 'santa-naughty-inputs', 'santa-naughty-names', 'santa-naughty-add', 'santa-naughty-retry', 'santa-naughty-editor-status', 'explorer-santa-visit'];
  const nodes = Object.fromEntries(ids.map(id => [id, new Element()]));
  nodes['santa-naughty-form'].append(nodes['santa-naughty-inputs']);
  let owner = 'one';
  const requests = [], events = {};
  Object.assign(root, {
    document: { getElementById: id => nodes[id], createElement: tag => new Element(tag) },
    GeoWarsProfiles: { active: () => owner ? { cloudUserId: owner } : null },
    GeoWarsDB: { isClaimed: () => Boolean(owner), init: async () => {}, santaRequest: (method, args) => new Promise(resolve => requests.push({ method, args, resolve })) },
    addEventListener: (name, callback) => { events[name] = callback; }
  });
  vm.runInNewContext(source, { window: root });
  const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
  return { root, nodes, requests, events, flush, owner: value => { owner = value; } };
}

test('Naughty List names are deduplicated and rendered identically without personal markers', async () => {
  const u = fixture(); await u.flush();
  assert.equal(u.nodes['santa-naughty-editor'].open, false);
  assert.equal(u.requests[0].method, 'get_santa_naughty_names');
  u.requests[0].resolve({ data: ['oLiViA', 'Ada'] }); await u.flush();
  const entries = u.nodes['santa-naughty-names'].children;
  assert.deepEqual(entries.map(item => item.children[0].textContent), ['Amelia', 'Arjun', 'Chloe', 'Ethan', 'Justin', 'Liam', 'Mark', 'Maya', 'Noah', 'Sofia', 'Zara', 'oLiViA', 'Ada']);
  for (const entry of entries) {
    assert.equal(entry.className, undefined);
    assert.equal(entry.children.length, 1);
    assert.equal(entry.children[0].tag, 'bdi');
  }
  assert.throws(() => u.root.EarthlingSantaNaughty.listNames(['<script>']));
});

test('Naughty List discards late reads and writes after switching accounts or signing out', async () => {
  const u = fixture(); await u.flush();
  u.owner('two'); u.events['geowars:auth-changed']();
  u.requests[0].resolve({ data: ['Private One'] }); await u.flush();
  assert.equal(JSON.stringify(u.nodes).includes('Private One'), false);
  u.requests[1].resolve({ data: ['Private Two'] }); await u.flush();
  assert.equal(JSON.stringify(u.nodes).includes('Private Two'), true);
  const saving = u.nodes['santa-naughty-form'].listeners.submit({ preventDefault() {} });
  assert.equal(u.requests[2].method, 'set_santa_naughty_names');
  u.owner(null); u.events['geowars:auth-changed']();
  u.requests[2].resolve({ data: ['Private Two'] }); await saving;
  assert.equal(JSON.stringify(u.nodes).includes('Private Two'), false);
  assert.equal(u.nodes['santa-naughty-editor'].hidden, true);
  assert.equal(u.nodes['santa-naughty-form'].hidden, true);
});

test('Naughty List retry recovers and failed saves preserve drafts and saved display', async () => {
  const u = fixture(); await u.flush();
  u.requests[0].resolve({ error: 'offline' }); await u.flush();
  assert.equal(u.nodes['santa-naughty-fields'].disabled, true);
  assert.equal(u.nodes['santa-naughty-retry'].hidden, false);
  u.nodes['santa-naughty-retry'].listeners.click();
  u.requests[1].resolve({ data: ['Ada'] }); await u.flush();
  const input = u.nodes['santa-naughty-inputs'].querySelectorAll('input')[0];
  input.value = 'Bea'; u.nodes['santa-naughty-form'].listeners.input();
  u.events['geowars:explorer-country']();
  assert.equal(u.requests.length, 2);
  const saving = u.nodes['santa-naughty-form'].listeners.submit({ preventDefault() {} });
  assert.deepEqual(plain(u.requests[2].args), { chosen_names: ['Bea'] });
  u.requests[2].resolve({ error: 'offline' }); await saving;
  assert.equal(input.value, 'Bea');
  assert.equal(u.nodes['santa-naughty-names'].children.at(-1).children[0].textContent, 'Ada');
  const retry = u.nodes['santa-naughty-form'].listeners.submit({ preventDefault() {} });
  u.requests[3].resolve({ data: ['Bea'] }); await retry;
  assert.equal(u.nodes['santa-naughty-names'].children.at(-1).children[0].textContent, 'Bea');
});

test('Naughty List database isolates accounts, validates names, preserves Nice List, and cascades deletion', async () => {
  const db = new PGlite();
  const one = '11111111-1111-4111-8111-111111111111', two = '22222222-2222-4222-8222-222222222222';
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth; create schema earthling_private;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
      create function earthling_private.consume_upload(text) returns void language sql as $$select$$;
      grant usage on schema public,auth to anon,authenticated;
      grant execute on all functions in schema auth to anon,authenticated;
      alter default privileges in schema public grant execute on functions to anon,authenticated;`);
    await db.exec(read('supabase/migrations/20261201000000_santa_scroll.sql'));
    await db.exec(read('supabase/migrations/20261202000000_santa_naughty_names.sql'));
    await db.query('insert into auth.users values($1),($2)', [one, two]);
    async function actor(id, anonymous = false) {
      await db.exec('reset role');
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id || '']);
      await db.query("select set_config('request.jwt.claims',$1,false)", [JSON.stringify({ is_anonymous: anonymous })]);
      await db.exec('set role ' + (id ? 'authenticated' : 'anon'));
    }
    const get = async () => (await db.query('select public.get_santa_naughty_names() as names')).rows[0].names;
    const save = async names => (await db.query('select public.set_santa_naughty_names($1::text[]) as names', [names])).rows[0].names;
    await actor(null);
    await assert.rejects(get(), /permission denied/);
    await assert.rejects(save(['Ada']), /permission denied/);
    await actor(one, true);
    await assert.rejects(get(), /Sign in/);
    await assert.rejects(save(['Ada']), /Sign in/);
    await actor(one);
    assert.deepEqual(await get(), []);
    await db.query("select public.set_santa_names(array['Nice Child'])");
    assert.deepEqual(await save(['  Ana   Maria ', 'Zoe\u0308']), ['Ana Maria', 'Zoë']);
    for (const values of [null, [null], [''], ['<script>'], ['A\nB'], ['A\u202eB'], ['A'.repeat(41)], ['Ada', 'ADA'], Array(13).fill('Ada')]) await assert.rejects(save(values));
    await assert.rejects(db.query('select * from earthling_private.santa_naughty_scrolls'), /permission denied/);
    await assert.rejects(db.query('delete from earthling_private.santa_naughty_scrolls'), /permission denied/);
    await actor(two);
    assert.deepEqual(await get(), []);
    await save(['Ben']);
    await actor(one);
    assert.deepEqual(await get(), ['Ana Maria', 'Zoë']);
    await save([]);
    assert.deepEqual(await get(), []);
    assert.deepEqual((await db.query('select public.get_santa_names() as names')).rows[0].names, ['Nice Child']);
    await db.exec('reset role');
    assert.equal((await db.query("select relrowsecurity from pg_class where oid='earthling_private.santa_naughty_scrolls'::regclass")).rows[0].relrowsecurity, true);
    await db.query('delete from auth.users where id=$1', [two]);
    assert.equal((await db.query('select count(*)::int as n from earthling_private.santa_naughty_scrolls')).rows[0].n, 0);
  } finally { await db.close(); }
});
