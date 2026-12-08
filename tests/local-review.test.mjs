import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createLocalReviewServer } from '../scripts/local-review/server.mjs';

test('local review blocks production connections, replaces providers and refuses writes or files outside the build', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'earthling-review-'));
  let review;
  try {
    const dist = join(directory, 'dist'); await mkdir(dist);
    await writeFile(join(dist, 'index.html'), await readFile(new URL('../index.html', import.meta.url), 'utf8'));
    await writeFile(join(directory, 'private.txt'), 'must never be served');
    await writeFile(join(dist, 'data.json'), '{"countries":197}');
    review = await createLocalReviewServer({ distDir: dist, port: 0 });
    const response = await fetch(review.url);
    assert.equal(response.status, 200);
    const policy = response.headers.get('content-security-policy');
    assert.match(policy, /connect-src 'self';/);
    assert.match(policy, /frame-src 'self';/);
    assert.doesNotMatch(policy, /supabase|google/);
    assert.match(policy, /img-src 'self' data: blob: https:\/\/flagcdn\.com;/);
    assert.deepEqual(policy.match(/https:[^ ;]+/g), ['https://flagcdn.com']);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    const query = '?scenario=near-hard&game=hunt&language=fr&session=aaaaaaaa-1111-4111-8111-111111111111';
    const play = await (await fetch(review.url + '/play.html' + query)).text();
    assert.match(play, /<head id="seo-metadata">/);
    assert.ok(play.includes('/__review/fixture.js?'));
    assert.ok(play.indexOf('/__review/fixture.js?') < play.indexOf('src="app.js?'));
    const fixture = await (await fetch(review.url + '/__review/fixture.js' + query)).text();
    assert.match(fixture, /installReviewStorage/);
    assert.equal((fixture.match(/55555555-1111-4111-8111-/g) || []).length, 2);
    assert.match(await (await fetch(review.url + '/google-signin.js')).text(), /Use local sample account/);
    assert.match(await (await fetch(review.url + '/vendor/supabase-2.119.0.js')).text(), /Local review/);
    assert.equal((await fetch(review.url + '/play.html?scenario=invalid')).status, 400);
    assert.equal((await fetch(review.url + '/..%2fprivate.txt')).status, 403);
    assert.equal((await fetch(review.url + '/__review/server.mjs')).status, 404);
    assert.equal((await fetch(review.url + '/data.json', { method: 'POST', body: 'test' })).status, 405);
    assert.deepEqual(await (await fetch(review.url + '/data.json')).json(), { countries: 197 });
    const head = await fetch(review.url + '/data.json', { method: 'HEAD' });
    assert.equal(head.status, 200); assert.equal(await head.text(), '');
  } finally {
    await review?.close();
    // This exact directory is created by mkdtemp above and contains only test files.
    assert.ok(resolve(directory).startsWith(resolve(tmpdir()) + '\\') || resolve(directory).startsWith(resolve(tmpdir()) + '/'));
    await rm(directory, { recursive: true, force: true });
  }
});

test('review startup fails closed when the built app is missing', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'earthling-review-empty-'));
  try {
    await assert.rejects(createLocalReviewServer({ distDir: directory, port: 0 }), /Build the app first/);
  } finally {
    assert.ok(resolve(directory).startsWith(resolve(tmpdir()) + '\\') || resolve(directory).startsWith(resolve(tmpdir()) + '/'));
    await rm(directory, { recursive: true, force: true });
  }
});
