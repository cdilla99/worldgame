import assert from 'node:assert/strict';
import test from 'node:test';
import { countries } from '../src/data/index.js';

function installStubs() {
  const map = new Map();
  globalThis.localStorage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); }
  };
  let clock = new Date(2026, 8, 6, 12, 0, 0).getTime(); // 2026-09-06
  const realNow = Date.now;
  Date.now = () => clock;
  return {
    advanceDays(days) { clock += days * 24 * 60 * 60 * 1000; },
    restore() { Date.now = realNow; }
  };
}

const clock = installStubs();
const worldle = (await import('../daily-worldle.js')).default;

// Mock country cards
const mockCards = [
  { id: 1, name: 'United States', continent: 'North America', latitude: 38, longitude: -97 },
  { id: 2, name: 'Canada', continent: 'North America', latitude: 56, longitude: -106 },
  { id: 3, name: 'France', continent: 'Europe', latitude: 46, longitude: 2 },
  { id: 4, name: 'Japan', continent: 'Asia', latitude: 36, longitude: 138 },
  { id: 5, name: 'Brazil', continent: 'South America', latitude: -14, longitude: -51 }
];

// Mock Geography API
const mockGeography = {
  hintBetween(from, to) {
    return {
      distanceKm: 6000,
      displayDistance: '6,000 km',
      bearingDegrees: 45,
      direction: 'NE',
      directionLabel: 'northeast',
      arrow: '↗'
    };
  }
};

test('selectDailyTarget is deterministic on the same date', () => {
  const target1 = worldle.selectDailyTarget(mockCards, '2026-09-06');
  const target2 = worldle.selectDailyTarget(mockCards, '2026-09-06');
  assert.deepEqual(target1, target2);
  assert.ok(target1 && target1.name);

  const targetNextDay = worldle.selectDailyTarget(mockCards, '2026-09-07');
  // It's a seeded selection across 5 items, so across days it should select based on seed
  assert.ok(targetNextDay && targetNextDay.name);
});

test('Daily balances difficulty deterministically and spaces stretch days apart', () => {
  const counts = { easy: 0, medium: 0, hard: 0, expert: 0 };
  let previousStretch = -10;
  for (let day = 0; day < 100; day++) {
    const key = new Date(Date.UTC(2027, 0, 1 + day)).toISOString().slice(0, 10);
    const target = worldle.selectDailyTarget(countries, key);
    counts[target.difficulty]++;
    assert.equal(worldle.selectDailyTarget([...countries].reverse(), key).id, target.id);
    if (['hard', 'expert'].includes(target.difficulty)) {
      assert.ok(day - previousStretch >= 10);
      previousStretch = day;
    }
  }
  assert.deepEqual(counts, { easy: 60, medium: 30, hard: 8, expert: 2 });
  const replacement = worldle.selectDailyTarget(countries, '2026-07-03');
  assert.notEqual(replacement.id, 197, 'a date that previously chose Palestine receives an eligible replacement');
  assert.deepEqual(worldle.selectDailyTarget(countries, '2026-07-03'), replacement);
  for (let day = 0; day < 730; day++) {
    const key = new Date(Date.UTC(2026, 0, 1 + day)).toISOString().slice(0, 10);
    assert.notEqual(worldle.selectDailyTarget(countries, key).id, 197, key);
    const previousKey = new Date(Date.UTC(2026, 0, day)).toISOString().slice(0, 10);
    assert.notEqual(worldle.selectDailyTarget(countries, key).id, worldle.selectDailyTarget(countries, previousKey).id, 'consecutive days must differ: ' + key);
  }
  assert.equal(worldle.selectDailyTarget([countries.find(card => card.id === 197)], '2026-07-03'), null);
});

test('saved Daily targets survive selection changes and hints persist without consuming guesses or stats', () => {
  worldle.reset();
  const target = countries.find(card => card.difficulty === 'hard');
  const today = worldle.dayKey();
  localStorage.setItem(worldle.STORAGE_KEY, JSON.stringify({ days: {
    [today]: { targetId: target.id, guesses: [], completed: false, won: false }
  } }));
  const initial = worldle.getDailyGame(countries);
  assert.equal(initial.target.id, target.id);
  const stats = worldle.getStats();
  assert.match(worldle.revealHint('region', countries).error, /continent first/);
  assert.equal(worldle.revealHint('continent', countries).game.hints.length, 1);
  assert.equal(worldle.revealHint('continent', countries).game.hints.length, 1);
  assert.equal(worldle.revealHint('region', countries).game.hints.length, 2);
  assert.deepEqual(worldle.getDailyGame(countries).hints, ['continent', 'region']);
  assert.equal(worldle.getDailyGame(countries).guesses.length, 0);
  assert.deepEqual(worldle.getStats(), stats);
  const won = worldle.submitGuess(target, countries, mockGeography).game;
  assert.equal(won.won, true);
  assert.equal(won.guesses.length, 1);
  assert.equal(worldle.getStats().currentStreak, 1);
  assert.match(worldle.generateShareData(won).text, /Hints used: 2/);
  assert.equal(worldle.getDailyGame(countries).target.id, target.id);
  worldle.reset();
});

test('first-open target is pinned and failed hint saves do not reveal a clue', () => {
  worldle.reset();
  const game = worldle.getDailyGame(countries);
  assert.equal(JSON.parse(localStorage.getItem(worldle.STORAGE_KEY)).days[game.dayKey].targetId, game.target.id);
  const save = localStorage.setItem;
  localStorage.setItem = () => { throw new Error('blocked'); };
  try {
    assert.match(worldle.revealHint('continent', countries).error, /Could not save/);
    assert.deepEqual(worldle.getDailyGame(countries).hints, []);
  } finally { localStorage.setItem = save; worldle.reset(); }
});

test('calculateProximityPercent correctly translates distance to percentage', () => {
  assert.equal(worldle.calculateProximityPercent(0), 100);
  assert.equal(worldle.calculateProximityPercent(20015), 0);
  assert.ok(worldle.calculateProximityPercent(5000) > 70);
});

test('evaluateGuess gives correct outcome on exact match and proximity on miss', () => {
  const target = mockCards[0];
  const guessCorrect = worldle.evaluateGuess(mockCards[0], target, mockGeography);
  assert.equal(guessCorrect.correct, true);
  assert.equal(guessCorrect.distanceKm, 0);
  assert.equal(guessCorrect.proximityPercent, 100);
  assert.equal(guessCorrect.arrow, '✓');

  const guessWrong = worldle.evaluateGuess(mockCards[2], target, mockGeography);
  assert.equal(guessWrong.correct, false);
  assert.equal(guessWrong.distanceKm, 6000);
  assert.equal(guessWrong.arrow, '↗');
  assert.ok(guessWrong.proximityPercent > 0 && guessWrong.proximityPercent < 100);
});

test('missing guidance and storage failures do not record a guess', () => {
  worldle.reset();
  const game = worldle.getDailyGame(mockCards);
  const wrong = mockCards.find(card => card.id !== game.target.id);
  const missing = worldle.submitGuess(wrong, mockCards, { hintBetween: () => null });
  assert.match(missing.error, /guidance is unavailable/);
  assert.equal(worldle.getDailyGame(mockCards).guesses.length, 0);

  const setItem = globalThis.localStorage.setItem;
  globalThis.localStorage.setItem = () => { throw new Error('Storage disabled'); };
  try {
    const result = worldle.submitGuess(wrong, mockCards, mockGeography);
    assert.match(result.error, /Could not save/);
    assert.equal(worldle.getDailyGame(mockCards).guesses.length, 0);
  } finally {
    globalThis.localStorage.setItem = setItem;
  }
});

test('submitGuess manages 6 guesses, win condition, and statistics', () => {
  worldle.reset();
  const game1 = worldle.getDailyGame(mockCards);
  assert.equal(game1.completed, false);
  assert.equal(game1.guesses.length, 0);

  const target = game1.target;
  const wrongCard = mockCards.find(c => c.id !== target.id);

  // Submit wrong guess
  const res1 = worldle.submitGuess(wrongCard, mockCards, mockGeography);
  assert.equal(res1.justCompleted, false);
  assert.equal(res1.game.guesses.length, 1);
  assert.equal(res1.evalResult.correct, false);

  // Submit winning guess
  const resWin = worldle.submitGuess(target, mockCards, mockGeography);
  assert.equal(resWin.justCompleted, true);
  assert.equal(resWin.won, true);
  assert.equal(resWin.game.completed, true);
  assert.equal(resWin.game.guesses.length, 2);

  const stats = worldle.getStats();
  assert.equal(stats.played, 1);
  assert.equal(stats.won, 1);
  assert.equal(stats.currentStreak, 1);
  assert.equal(stats.guessDistribution[2], 1);

  // Share grid generator
  const shareText = worldle.generateShareEmojiGrid(resWin.game);
  assert.ok(shareText.includes('EARTHLING Daily #'));
  assert.ok(shareText.includes('2/6'));
  assert.ok(shareText.includes('🟩🟩🟩🟩🟩 🎯'));
});

test('consecutive day wins increment streak; loss resets current streak', () => {
  worldle.reset();
  const gameDay1 = worldle.getDailyGame(mockCards);
  worldle.submitGuess(gameDay1.target, mockCards, mockGeography);
  assert.equal(worldle.getStats().currentStreak, 1);

  // Advance 1 day
  clock.advanceDays(1);
  const gameDay2 = worldle.getDailyGame(mockCards);
  worldle.submitGuess(gameDay2.target, mockCards, mockGeography);
  assert.equal(worldle.getStats().currentStreak, 2);
  assert.equal(worldle.getStats().maxStreak, 2);

  // Advance 1 day and lose (6 wrong guesses)
  clock.advanceDays(1);
  const gameDay3 = worldle.getDailyGame(mockCards);
  const wrongCards = mockCards.filter(c => c.id !== gameDay3.target.id);
  for (let i = 0; i < 6; i++) {
    const cardToGuess = wrongCards[i % wrongCards.length];
    // Modify id slightly to avoid duplicate check in test
    worldle.submitGuess({ ...cardToGuess, id: 100 + i }, mockCards, mockGeography);
  }
  const gameDay3After = worldle.getDailyGame(mockCards);
  assert.equal(gameDay3After.completed, true);
  assert.equal(gameDay3After.won, false);
  assert.equal(worldle.getStats().currentStreak, 0);
  assert.equal(worldle.getStats().maxStreak, 2);
});

test.after(() => clock.restore());

test('share data contains only a completed result, with one public Daily Challenge link', () => {
  const incomplete = { guesses: [], completed: false };
  assert.equal(worldle.generateShareData(incomplete), null);
  assert.equal(worldle.generateShareEmojiGrid(incomplete), '');
  for (const won of [true, false]) {
    const game = { completed: true, won, dayNumber: 300, target: { name: 'Canada' }, guesses: [
      { name: 'France', correct: false, proximityPercent: 30, arrow: '\u2190' },
      { name: 'Canada', correct: won, proximityPercent: won ? 100 : 10 }
    ] };
    const data = worldle.generateShareData(game);
    assert.equal(data.url, 'https://earthlinggame.netlify.app/#daily');
    assert.ok(data.text.includes(won ? '2/6' : 'X/6'));
    assert.doesNotMatch(data.text, /Canada|France|https?:/);
    assert.equal(worldle.generateShareEmojiGrid(game), `${data.text}\n\n${data.url}`);
  }
});
