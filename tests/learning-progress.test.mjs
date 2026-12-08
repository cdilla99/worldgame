import assert from 'node:assert/strict';
import test from 'node:test';

// The module assigns to module.exports (Node) and window.GeoWarsLearning (browser).
// It reads localStorage and Date.now from the surrounding scope, so we install
// in-memory stubs on globalThis before importing.

function installStubs() {
  const map = new Map();
  globalThis.localStorage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); }
  };
  let clock = 1_000_000_000_000; // fixed epoch
  const realNow = Date.now;
  Date.now = () => clock;
  return {
    advanceDays(days) { clock += days * 24 * 60 * 60 * 1000; },
    store: map,
    restore() { Date.now = realNow; }
  };
}

const clock = installStubs();
const learning = (await import('../learning-progress.js')).default;

test('each Auto session starts easy despite saved learning, can reach Expert, and never shares run state', () => {
  learning.reset();
  const cards = ['easy', 'medium', 'hard', 'expert'].map((difficulty, index) => ({ id: index + 1, difficulty }));
  for (let i = 10; i < 22; i++) learning.record(i, true);
  const before = localStorage.getItem('geowars-learning');
  const session = learning.createAdaptiveSession();
  assert.equal(session.select(cards, null, () => .999).difficulty, 'easy');
  for (let i = 0; i < 8; i++) session.record(i % 4 + 1, true);
  assert.equal(session.select(cards, null, () => .999).difficulty, 'expert');
  assert.equal(learning.createAdaptiveSession().select(cards, null, () => .999).difficulty, 'easy');
  assert.equal(localStorage.getItem('geowars-learning'), before, 'the transient selector does not change learning records');
});

test('adaptive selection grows harder, eases after misses, and follows the active profile', () => {
  let profile = 'adaptive-a';
  globalThis.GeoWarsProfiles = { storageKey: key => `${profile}:${key}` };
  const cards = ['easy', 'medium', 'hard', 'expert'].map((difficulty, id) => ({ id: id + 1, difficulty }));
  try {
    assert.equal(learning.selectAdaptiveCountry(cards, null, () => 0.5).difficulty, 'easy');
    for (let id = 10; id < 18; id++) learning.record(id, true);
    assert.equal(learning.selectAdaptiveCountry(cards, null, () => 0.5).difficulty, 'hard');
    assert.notEqual(learning.selectAdaptiveCountry(cards, 3, () => 0.5).id, 3);
    profile = 'adaptive-b';
    assert.equal(learning.selectAdaptiveCountry(cards, null, () => 0.5).difficulty, 'easy');
    profile = 'adaptive-a';
    for (let id = 10; id < 18; id++) learning.record(id, false);
    assert.equal(learning.selectAdaptiveCountry(cards, null, () => 0.5).difficulty, 'easy');
    assert.equal(learning.selectAdaptiveCountry([], null), null);
    assert.equal(learning.selectAdaptiveCountry([cards[0]], 1).id, 1);
  } finally { delete globalThis.GeoWarsProfiles; }
});

test('Auto keeps the opening gentle, progresses in small regions, and uses the easiest available tier', () => {
  learning.reset();
  const cards = ['easy', 'easy', 'medium', 'hard', 'expert'].map((difficulty, index) => ({ id: index + 1, difficulty }));
  let previous = null;
  for (let answer = 0; answer < 4; answer++) {
    for (const random of [0, 0.5, 0.999999]) {
      assert.equal(learning.selectAdaptiveCountry(cards, previous, () => random).difficulty, 'easy');
    }
    const next = learning.selectAdaptiveCountry(cards, previous, () => 0.5);
    learning.record(next.id, true);
    previous = next.id;
  }
  assert.equal(learning.selectAdaptiveCountry(cards, previous, () => 0.999999).difficulty, 'expert', 'repeated correct answers can complete the opening in a small pool');
  learning.reset();
  assert.equal(learning.selectAdaptiveCountry(cards.filter(card => card.difficulty !== 'easy'), null, () => 0.999999).difficulty, 'medium');
});

test('record promotes correct answers up the Leitner boxes and schedules review', () => {
  learning.reset();
  const first = learning.record(1, true);
  assert.equal(first.seen, 1);
  assert.equal(first.correct, 1);
  assert.equal(first.box, 1, 'a correct answer moves to box 1');
  assert.ok(first.due > Date.now(), 'next review is scheduled in the future');

  const missed = learning.record(1, false);
  assert.equal(missed.box, 0, 'a miss resets to box 0');
  assert.equal(missed.seen, 2);
  assert.equal(missed.correct, 1, 'correct count is unchanged by a miss');
});

test('record rejects non-numeric ids without throwing', () => {
  learning.reset();
  assert.equal(learning.record(undefined, true), null);
  assert.equal(learning.record('nope', true), null);
});

test('getSummary counts seen, learning, mastered, and due across a universe', () => {
  learning.reset();
  const ids = [1, 2, 3, 4, 5];

  // Country 1: answer correctly enough times to reach the mastered box.
  for (let i = 0; i < learning.MASTERED_BOX; i++) {
    learning.record(1, true);
    clock.advanceDays(60); // let each review come due before the next
  }
  // Country 2: seen once but still learning.
  learning.record(2, true);

  const summary = learning.getSummary(ids, { groupOf: (id) => (id <= 2 ? 'Europe' : 'Asia') });
  assert.equal(summary.total, 5);
  assert.equal(summary.seen, 2);
  assert.equal(summary.mastered, 1, 'country 1 reached the mastered box');
  assert.equal(summary.learning, 1, 'country 2 is in progress');
  assert.equal(summary.groups.Europe.total, 2);
  assert.equal(summary.groups.Europe.mastered, 1);
  assert.equal(summary.groups.Asia.total, 3);
  assert.equal(summary.groups.Asia.mastered, 0);
});

test('selectStudyBatch prioritizes due countries, then unseen, capped at size', () => {
  learning.reset();
  const ids = [10, 11, 12, 13];

  // 10 and 11 become due (answered, then time passes well beyond box 1).
  learning.record(10, true);
  learning.record(11, true);
  clock.advanceDays(10);
  // 12 answered but NOT yet due (just answered now, box 1 = 1 day out).
  learning.record(12, true);
  // 13 never seen.

  const batch = learning.selectStudyBatch(ids, 3);
  assert.equal(batch.length, 3, 'respects the size cap');
  assert.ok(batch.includes(10) && batch.includes(11), 'due countries are included');
  assert.ok(batch.includes(13), 'an unseen country fills remaining slots');
  assert.ok(!batch.includes(12), 'a not-yet-due country is skipped');
});

test('selectStudyBatch and getSummary are safe on empty input', () => {
  learning.reset();
  assert.deepEqual(learning.selectStudyBatch([], 5), []);
  assert.deepEqual(learning.selectStudyBatch([1, 2], 0), []);
  const summary = learning.getSummary([], {});
  assert.equal(summary.total, 0);
  assert.equal(summary.mastered, 0);
  assert.deepEqual(summary.groups, {});
});

test.after(() => clock.restore());
