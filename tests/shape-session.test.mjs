import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
function actualFunction(name) {
  const start = source.indexOf(`function ${name}(`);
  const end = source.indexOf('\n}', start);
  assert.ok(start >= 0 && end > start);
  return source.slice(start, end + 2);
}

// Run the classic gameplay functions against a deterministic clock. Accounts,
// audio generation and production services are not involved.
function session() {
  let now = 1000, nextTimer = 1, feedbackHidden = true, ended = 0, rounds = 0;
  const timers = new Map();
  const schedule = (callback, delay, repeat = false) => {
    const id = nextTimer++;
    timers.set(id, { callback, delay, repeat, at: now + delay });
    return id;
  };
  const state = {
    mode: 'sprint', timer: null, timerDeadline: null, timerRemainingMs: 60000,
    timeLeft: 60, gameOver: false, answered: false, feedbackTimeout: null,
    currentCard: { id: 1, stars: 1 }, roundHistory: [],
    score: 0, correct: 0, streak: 0, bestStreak: 0,
  };
  const context = vm.createContext({
    state, Date: { now: () => now },
    setInterval: (callback, delay) => schedule(callback, delay, true),
    setTimeout: (callback, delay) => schedule(callback, delay),
    clearInterval: id => timers.delete(id), clearTimeout: id => timers.delete(id),
    $feedback: { classList: { contains: () => feedbackHidden } },
    feedbackFacts: { open: false },
    AudioEngine: { playTimerWarning() {}, playCorrect() {}, playWrong() {} },
    updateTimerDisplay() {}, updateHUD() {}, recordLearningOutcome() {},
    showFeedback() { feedbackHidden = false; },
    nextRound() { rounds++; state.answered = false; feedbackHidden = true; },
    endGame() {
      ended++; state.gameOver = true;
      timers.delete(state.timer); timers.delete(state.feedbackTimeout);
    },
  });
  for (const name of ['startTimer', 'pauseTimer', 'updateSprintClock', 'resumeTimer',
    'handleAnswer', 'advanceFromFeedback', 'pauseFeedbackAdvance']) {
    vm.runInContext(actualFunction(name), context);
  }
  function advance(milliseconds) {
    const target = now + milliseconds;
    for (;;) {
      const due = [...timers].filter(([, timer]) => timer.at <= target)
        .sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) break;
      const [id, timer] = due;
      now = timer.at;
      if (timer.repeat) timer.at += timer.delay;
      else timers.delete(id);
      timer.callback();
    }
    now = target;
  }
  return { context, state, timers, advance, jump: milliseconds => { now += milliseconds; },
    ended: () => ended, rounds: () => rounds };
}

test('rapid answers and feedback cannot extend a 60-second Shape Quiz', () => {
  const run = session();
  run.context.startTimer();
  const deadline = run.state.timerDeadline;
  for (let index = 0; index < 100; index++) {
    run.context.handleAnswer(true, null, 1);
    run.advance(400);
    run.context.advanceFromFeedback();
    assert.equal(run.state.timerDeadline, deadline);
  }
  assert.equal(run.state.timeLeft, 20);
  run.advance(20000);
  assert.equal(run.state.timeLeft, 0);
  assert.equal(run.ended(), 1);
  run.advance(10000);
  assert.equal(run.ended(), 1);
});

test('feedback advances sooner and duplicate answer events score only once', () => {
  const run = session();
  run.context.startTimer();
  run.context.handleAnswer(true, null, 3);
  run.context.handleAnswer(true, null, 3);
  assert.equal(run.state.score, 3);
  assert.equal(run.state.roundHistory.length, 1);
  run.advance(1499);
  assert.equal(run.rounds(), 0);
  run.advance(1);
  assert.equal(run.rounds(), 1);
  assert.equal(run.state.timeLeft, 59);
});

test('reading expanded facts stops auto-advance without extending the game', () => {
  const run = session();
  run.context.startTimer();
  run.context.handleAnswer(false, null, 1);
  run.context.pauseFeedbackAdvance();
  run.advance(60000);
  assert.equal(run.rounds(), 0);
  assert.equal(run.ended(), 1);
});

test('explicit pauses preserve fractional seconds and repeated resumes grant no time', () => {
  const run = session();
  run.context.startTimer();
  run.advance(475);
  run.context.pauseTimer();
  assert.equal(run.state.timerRemainingMs, 59525);
  run.advance(30000);
  assert.equal(run.ended(), 0);
  run.context.resumeTimer();
  const deadline = run.state.timerDeadline;
  run.advance(400);
  run.context.resumeTimer();
  assert.equal(run.state.timerDeadline, deadline);
  run.advance(59125);
  run.context.updateSprintClock();
  assert.equal(run.ended(), 1);
});

test('pausing during feedback prevents advancement until play resumes', () => {
  const run = session();
  run.context.startTimer();
  run.context.handleAnswer(true, null, 1);
  run.context.pauseTimer();
  run.advance(10000);
  run.context.advanceFromFeedback();
  assert.equal(run.rounds(), 0);
  run.context.resumeTimer();
  run.advance(1500);
  assert.equal(run.rounds(), 1);
});

test('a delayed clock callback cannot accept an answer after the deadline', () => {
  const run = session();
  run.context.startTimer();
  run.jump(60000);
  run.context.handleAnswer(true, null, 3);
  assert.equal(run.ended(), 1);
  assert.equal(run.state.score, 0);
  assert.equal(run.state.roundHistory.length, 0);
});

test('a throttled clock catches up using elapsed time rather than tick count', () => {
  const run = session();
  run.context.startTimer();
  run.jump(61750);
  run.context.updateSprintClock();
  assert.equal(run.state.timeLeft, 0);
  assert.equal(run.ended(), 1);
});

test('pausing at an elapsed deadline finishes rather than trapping a zero-second game', () => {
  const run = session();
  run.context.startTimer();
  run.jump(60000);
  run.context.pauseTimer();
  assert.equal(run.state.timeLeft, 0);
  assert.equal(run.ended(), 1);
  run.context.resumeTimer();
  assert.equal(run.timers.size, 0);
});

test('untimed practice remains untimed and replay starts with a fresh deadline', () => {
  const run = session();
  run.state.mode = 'showoff';
  run.context.resumeTimer();
  run.context.handleAnswer(true, null, 1);
  assert.equal(run.timers.size, 0);
  assert.equal(run.state.score, 1);
  run.advance(120000);
  assert.equal(run.ended(), 0);
  run.state.mode = 'sprint';
  run.state.answered = false;
  run.context.startTimer();
  run.advance(60000);
  assert.equal(run.ended(), 1);
  run.state.gameOver = false;
  run.context.startTimer();
  assert.equal(run.state.timeLeft, 60);
  run.advance(60000);
  assert.equal(run.ended(), 2);
});
