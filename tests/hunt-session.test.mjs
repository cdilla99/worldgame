import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../globe-explorer.js', import.meta.url), 'utf8');
function actualFunction(name) {
  const start = source.indexOf(`function ${name}(`);
  const end = source.indexOf('\n    }', start);
  assert.ok(start >= 0 && end > start);
  return source.slice(start, end + 6);
}

// Exercise the actual classic gameplay and completion functions with a fake
// clock and local fixtures. No browser accounts or production writes are used.
function hunt({ count = 30, emptyFilter = false } = {}) {
  let now = 1000, nextTimer = 1;
  const timers = new Map(), results = [], targets = [];
  const cards = Array.from({ length: count }, (_, index) => ({ id: index + 1, name: `Country ${index + 1}` }));
  const node = () => ({ textContent: '', classList: { add() {}, remove() {} } });
  const root = {
    setTimeout(callback, delay) { const id = nextTimer++; timers.set(id, { callback, at: now + delay }); return id; },
    clearTimeout: id => timers.delete(id), clearInterval() {},
    GeoWarsDifficulty: { buildLevelDeck: () => emptyFilter ? [] : cards },
    GeoWarsLeaderboard: { finishRun: (_run, result) => results.push(result) },
  };
  const context = vm.createContext({
    root, cards, cardsById: new Map(cards.map(card => [card.id, card])),
    Date: { now: () => now }, Math, huntActive: true, huntDeadline: now + 60000,
    huntTimeLeft: 60, huntScore: 0, huntGuesses: 0, huntDeck: [], huntTargetId: null,
    lastHuntTargetId: null, huntRunOptions: { level: 'cadet', continent: 'all' },
    huntAutoSession: null, huntLeaderboardRun: {}, huntAdvanceTimeout: 0,
    huntInterval: 0, huntSessionId: 0, huntPausedAt: 0, huntPauseReasons: new Set(),
    selectedCountryId: null, hoveredCountryId: null, huntTime: node(), huntTarget: node(),
    huntScoreElement: node(), huntFinalScore: node(), live: node(), screen: node(),
    huntCompare: node(), emptyCard: node(), countryCard: node(), huntSummary: node(), huntAvgGuesses: null,
    isPlaceAvailable: Boolean,
    renderHuntTarget(card) { targets.push(card.id); },
    resetHuntSelection() {}, hideHuntCelebration() {}, showHuntCelebration() {},
    setStatus() {}, playExplorerSound() {}, draw() {}, emitModeChange() {}, setExplorerMode() {},
    renderHuntSelection() {}, focusSelectedCountry() {}, selectCountry() {},
  });
  for (const name of ['clearHuntTimers', 'resetHuntPauseState', 'pauseHuntClock',
    'resumeHuntClock', 'chooseNextHuntTarget', 'scheduleHuntAdvance',
    'updateHuntClock', 'endHunt', 'handleCountryActivation']) {
    vm.runInContext(actualFunction(name), context);
  }
  context.chooseNextHuntTarget();
  function advance(milliseconds) {
    const target = now + milliseconds;
    for (;;) {
      const due = [...timers].filter(([, timer]) => timer.at <= target)
        .sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) break;
      const [id, timer] = due;
      now = timer.at; timers.delete(id); timer.callback();
    }
    now = target;
    context.updateHuntClock();
  }
  return { context, results, targets, timers, advance, jump: milliseconds => { now += milliseconds; },
    correct: () => context.handleCountryActivation(context.huntTargetId) };
}

test('Hunt feedback consumes the 60-second budget without extending the deadline', () => {
  const run = hunt();
  const deadline = run.context.huntDeadline;
  for (let index = 0; index < 20; index++) {
    run.correct(); run.advance(1500);
    assert.equal(run.context.huntDeadline, deadline);
  }
  assert.equal(run.context.huntTimeLeft, 30);
  run.advance(30000);
  assert.equal(run.context.huntActive, false);
  assert.equal(run.results.length, 1);
  assert.equal(run.results[0].duration, 60);
  assert.equal(run.results[0].score, 20);
});

test('Hunt finishes a small pool once and saves its actual shorter duration', () => {
  const run = hunt({ count: 3 });
  for (let index = 0; index < 3; index++) { run.correct(); run.advance(1500); }
  assert.equal(new Set(run.targets).size, 3);
  assert.equal(run.targets.length, 3);
  assert.equal(run.context.huntActive, false);
  assert.equal(run.results[0].score, 3);
  assert.ok(run.results[0].duration > 0 && run.results[0].duration < 60);
  assert.equal(run.context.live.textContent, 'Country Hunt complete. Countries found: 3.');
});

test('wrong guesses retain the target and count as attempts without adding time', () => {
  const run = hunt();
  const target = run.context.huntTargetId, deadline = run.context.huntDeadline;
  run.context.handleCountryActivation(target === 1 ? 2 : 1);
  assert.equal(run.context.huntTargetId, target);
  assert.equal(run.context.huntGuesses, 1);
  assert.equal(run.context.huntScore, 0);
  assert.equal(run.context.huntDeadline, deadline);
  run.advance(60000);
  assert.equal(run.context.huntActive, false);
});

test('duplicate correct submissions during feedback score only once', () => {
  const run = hunt();
  run.correct(); run.correct();
  assert.equal(run.context.huntScore, 1);
  assert.equal(run.context.huntGuesses, 1);
  run.advance(1499);
  assert.equal(run.targets.length, 1);
  run.advance(1);
  assert.equal(run.targets.length, 2);
});

test('the clock can finish during final feedback and cancels the pending target', () => {
  const run = hunt();
  run.advance(59250); run.correct(); run.advance(1000);
  assert.equal(run.context.huntActive, false);
  assert.equal(run.results[0].duration, 60);
  assert.equal(run.results[0].score, 1);
  run.advance(5000);
  assert.equal(run.targets.length, 1);
  assert.equal(run.results.length, 1);
  assert.equal(run.timers.size, 0);
});

test('nested settings/background pauses preserve time without consuming unseen targets', () => {
  const run = hunt();
  run.advance(475); run.correct();
  const target = run.context.huntTargetId, deadline = run.context.huntDeadline;
  run.context.pauseHuntClock('settings'); run.advance(2000);
  run.context.pauseHuntClock('document-hidden'); run.advance(3000);
  run.context.resumeHuntClock('settings'); run.advance(5000);
  assert.equal(run.context.huntDeadline, deadline);
  assert.equal(run.context.huntTargetId, target);
  assert.equal(run.targets.length, 1);
  run.context.resumeHuntClock('document-hidden');
  assert.equal(run.context.huntDeadline, deadline + 10000);
  run.advance(1500);
  assert.equal(run.targets.length, 2);
  run.advance(58025);
  assert.equal(run.context.huntActive, false);
  assert.equal(run.results[0].duration, 60);
});

test('a delayed answer or pause at the deadline cannot leave Hunt active at zero', () => {
  for (const action of ['correct', 'pause']) {
    const run = hunt();
    run.jump(60000);
    if (action === 'correct') run.correct();
    else run.context.pauseHuntClock('settings');
    assert.equal(run.context.huntActive, false);
    assert.equal(run.context.huntScore, 0);
    assert.equal(run.results[0].duration, 60);
  }
});

test('an empty selected pool ends without falling back to out-of-region countries', () => {
  const run = hunt({ emptyFilter: true });
  assert.equal(run.context.huntActive, false);
  assert.equal(run.targets.length, 0);
  assert.equal(run.results[0].score, 0);
});
