import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { countries } from '../src/data/index.js';

const require = createRequire(import.meta.url);
const learning = require('../learning-progress.js');
const ladder = require('../difficulty-ladder.js');
const rendered = new Error('selection reached rendering');

// Execute the actual round functions, stopping at their first rendering call.
// No browser, account, network or gameplay records are involved.
function roundFunction(file, name, indent = '') {
  const source = fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  const start = source.indexOf(`function ${name}(`);
  const end = source.indexOf(`\n${indent}}`, start);
  assert.ok(start >= 0 && end > start);
  return source.slice(start, end + indent.length + 2);
}

function harness(mode, pool, level = 'adaptive', random = () => 0) {
  const adaptive = { selectAdaptiveCountry: (cards, previous) => learning.selectAdaptiveCountry(cards, previous, random) };
  const context = vm.createContext(mode === 'shape' ? {
    state: { deck: pool.slice(), level, finiteDeck: false, mode: 'showoff', total: 0 },
    learningProgress: adaptive, filterDeck: () => pool.slice(), shuffle: cards => cards,
    clearTimeout() {},
    updateSprintClock() {},
    updateHUD() { throw rendered; }, endGame() { context.ended = true; },
  } : {
    cards: pool, huntActive: true, huntRunOptions: { level, continent: 'all' }, huntAutoSession: null,
    huntDeck: [], lastHuntTargetId: null, huntTargetId: null,
    huntPauseReasons: new Set(), updateHuntClock() {},
    endHunt() { context.ended = true; context.huntActive = false; },
    root: { GeoWarsLearning: adaptive },
    renderHuntTarget() { throw rendered; },
    Math: Object.assign(Object.create(Math), { random }),
  });
  const name = mode === 'shape' ? 'nextRound' : 'chooseNextHuntTarget';
  vm.runInContext(roundFunction(mode === 'shape' ? 'app.js' : 'globe-explorer.js', name, mode === 'shape' ? '' : '    '), context);
  return {
    context,
    next() {
      assert.throws(() => context[name](), error => error === rendered);
      return mode === 'shape' ? context.state.currentCard.id : context.huntTargetId;
    },
  };
}

for (const mode of ['shape', 'hunt']) {
  for (const level of ladder.LEVEL_ORDER) {
    test(`${mode} ${level} draws each eligible country once per pass`, () => {
      for (const region of ['all', 'Europe', 'Oceania']) {
        const pool = ladder.buildLevelDeck(level, countries, region);
        // A constant RNG reproduced the old A/B/A/B/A bug. It must now be safe
        // even if randomness always favors the same part of the remaining pool.
        for (const value of [0, 0.5, 0.999999]) {
          const run = harness(mode, pool, level, () => value);
          let previous;
          for (let pass = 0; pass < (mode === 'shape' ? 3 : 1); pass++) {
            const seen = new Set();
            for (let round = 0; round < pool.length; round++) {
              const id = run.next();
              assert.ok(!seen.has(id), `${region}: country ${id} repeated before pool exhaustion`);
              if (pool.length > 1) assert.notEqual(id, previous, 'no immediate repeat between passes');
              seen.add(id);
              previous = id;
            }
            assert.deepEqual([...seen].sort((a, b) => a - b), pool.map(card => card.id).sort((a, b) => a - b));
          }
          if (mode === 'hunt') {
            run.context.chooseNextHuntTarget();
            assert.equal(run.context.ended, true);
            assert.equal(run.context.huntDeck.length, 0);
          }
        }
      }
    });
  }

  test(`${mode} handles a one-country pool and fresh sessions without hanging`, () => {
    const pool = [{ id: 42, difficulty: 'easy' }];
    const run = harness(mode, pool);
    assert.equal(run.next(), 42);
    if (mode === 'shape') assert.deepEqual([run.next(), run.next()], [42, 42]);
    else {
      run.context.chooseNextHuntTarget();
      assert.equal(run.context.ended, true);
    }
    assert.equal(harness(mode, pool).next(), 42);
  });
}

test('Auto still opens with the easiest remaining countries', () => {
  const pool = [
    { id: 1, difficulty: 'hard' }, { id: 2, difficulty: 'easy' },
    { id: 3, difficulty: 'medium' }, { id: 4, difficulty: 'easy' },
  ];
  for (const mode of ['shape', 'hunt']) {
    const run = harness(mode, pool);
    assert.deepEqual([run.next(), run.next()], [2, 4]);
    assert.equal(run.next(), 3);
    assert.equal(run.next(), 1);
  }
});

test('Country Hunt applies difficulty boundaries to each fresh session', () => {
  for (const level of ladder.LEVEL_ORDER) {
    const expected = countries.filter(card => {
      if (level === 'cadet') return card.id >= 1 && card.id <= 25;
      if (level === 'explorer') return card.difficulty === 'easy' || card.difficulty === 'medium';
      if (level === 'expert') return card.difficulty === 'hard' || card.difficulty === 'expert';
      return card.id !== 197;
    });
    const eligible = new Set(expected.map(card => card.id));
    for (let pass = 0; pass < 2; pass++) {
      const run = harness('hunt', countries, level, () => 0.999999);
      run.context.root.GeoWarsDifficulty = ladder;
      const seen = new Set();
      for (let index = 0; index < expected.length; index++) {
        const id = run.next();
        assert.ok(eligible.has(id), `out-of-level Hunt target ${id}`);
        assert.ok(!seen.has(id), 'no repeats before the eligible pool is exhausted');
        seen.add(id);
      }
      assert.deepEqual(seen, eligible);
      run.context.chooseNextHuntTarget();
      assert.equal(run.context.ended, true);
    }
  }
});

test('curated Shape sessions preserve their explicit order and end instead of refilling', () => {
  const run = harness('shape', countries.slice(0, 4));
  run.context.state.finiteDeck = true;
  run.context.state.deck = [countries[2], countries[0]];
  assert.equal(run.next(), countries[0].id);
  assert.equal(run.next(), countries[2].id);
  run.context.nextRound();
  assert.equal(run.context.ended, true);
});

for (const level of ladder.LEVEL_ORDER) {
  test(`timed Shape ${level} ends at pool exhaustion without repeating a country`, () => {
    for (const region of ['all', 'Europe', 'Oceania']) {
      const pool = ladder.buildLevelDeck(level, countries, region);
      const run = harness('shape', pool, level);
      run.context.state.mode = 'sprint';
      run.context.state.timerDeadline = 60000;
      const picks = Array.from({ length: pool.length }, () => run.next());
      assert.equal(new Set(picks).size, pool.length);
      run.context.nextRound();
      assert.equal(run.context.ended, true);
      assert.equal(run.context.state.deck.length, 0);
    }
  });
}

test('starting a new Hunt resets the consumed country deck', () => {
  const pool = countries.slice(0, 4);
  const run = harness('hunt', pool);
  run.next();
  assert.equal(run.context.huntDeck.length, 3);
  Object.assign(run.context, {
    huntDeadline: 0, huntSessionId: 0,
    clearHuntTimers() {}, stopAnimation() {}, resetGlobeView() {}, resetHuntPauseState() {},
    dismissSearch() { throw rendered; },
  });
  vm.runInContext(roundFunction('globe-explorer.js', 'startHunt', '    '), run.context);
  assert.throws(() => run.context.startHunt(), error => error === rendered);
  assert.equal(run.context.huntDeck.length, 0);
  assert.equal(run.context.lastHuntTargetId, null);
  const picks = Array.from({ length: pool.length }, () => run.next());
  assert.equal(new Set(picks).size, pool.length);
});
