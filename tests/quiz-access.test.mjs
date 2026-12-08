import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const functions = source.slice(source.indexOf('function gameLevelLocked('), source.indexOf('function selectFilterOption('));

function fixture(claimed = false, quiz = true) {
  let prompts = 0;
  const button = { dataset: { level: 'explorer' } };
  const context = {
    window: { GeoWarsDB: { isClaimed: () => claimed }, GeoWarsGameProgression: { unlocked: () => true } },
    document: { getElementById: id => id === 'activity-settings-dialog' ? { dataset: { gameAccess: String(quiz) } } : null },
    state: { level: 'cadet' }, $levelButtons: [], ladderProgress: null,
    updateLevelAvailability() {}, updateFilterSummary() {}, saveQuizPreferences() {}
  };
  vm.createContext(context);
  vm.runInContext(functions, context);
  context.requestGameSignIn = () => prompts++;
  return { context, button, prompts: () => prompts };
}

test('guests keep Easy; signing in unlocks Medium and Auto while earned levels depend on progression', () => {
  const { context } = fixture();
  assert.equal(context.gameLevelLocked('cadet'), false);
  for (const level of ['adaptive', 'explorer', 'earthling', 'expert']) {
    assert.equal(context.gameLevelLocked(level), true);
    context.window.GeoWarsDB.isClaimed = () => true;
    context.window.GeoWarsGameProgression.unlocked = () => false;
    assert.equal(context.gameLevelLocked(level), ['earthling', 'expert'].includes(level));
    context.window.GeoWarsGameProgression.unlocked = () => true;
    assert.equal(context.gameLevelLocked(level), false);
    context.window.GeoWarsDB.isClaimed = () => false;
  }
  delete context.window.GeoWarsDB;
  assert.equal(context.gameLevelLocked('expert'), true);
  assert.equal(context.gameLevelLocked('cadet'), false);
});

test('locked selections prompt sign-in without changing state; signed-in players retain access', () => {
  const guest = fixture();
  guest.context.selectLevelOption(guest.button);
  assert.equal(guest.prompts(), 1);
  assert.equal(guest.context.state.level, 'cadet');
  for (const settings of [[true, true], [true, false]]) {
    const allowed = fixture(...settings);
    allowed.context.selectLevelOption(allowed.button);
    assert.equal(allowed.prompts(), 0);
    assert.equal(allowed.context.state.level, 'explorer');
  }
});

test('launch rechecks access after sign-out before audio, counters, or game mutation', () => {
  const { context, prompts } = fixture();
  context.state.level = 'expert';
  const start = source.slice(source.indexOf('function startGame(options)'), source.indexOf('  AudioEngine.init();', source.indexOf('function startGame(options)')));
  vm.runInContext(start + '\nthrow new Error("Game initialization reached");\n}', context);
  context.startGame();
  assert.equal(prompts(), 1);
  assert.equal(context.state.level, 'expert');
  context.window.GeoWarsDB.isClaimed = () => true;
  assert.throws(() => context.startGame(), /Game initialization reached/);
  context.window.GeoWarsDB.isClaimed = () => false;
  context.state.level = 'cadet';
  assert.throws(() => context.startGame(), /Game initialization reached/);
});

test('Hunt checks the shared access rule before altering a prior run or loading geometry', () => {
  const hunt = readFileSync(new URL('../globe-explorer.js', import.meta.url), 'utf8');
  const start = hunt.slice(hunt.indexOf('    function startHunt() {'), hunt.indexOf('      if (huntActive && huntDeadline)', hunt.indexOf('    function startHunt() {')));
  let claimed = false, prompts = 0, level = 'expert';
  const context = vm.createContext({
    window: { GeoWarsDB: { isClaimed: () => claimed }, GeoWarsGameProgression: { unlocked: () => true } },
    root: { GeoWars: { activities: { getHuntOptions: () => ({ level }) } } }
  });
  vm.runInContext(source.slice(source.indexOf('function gameLevelLocked('), source.indexOf('function requestGameSignIn(')), context);
  context.root.GeoWars.gameAccess = { isLocked: context.gameLevelLocked, request: () => prompts++ };
  vm.runInContext(start + '\nthrow new Error("Hunt initialization reached");\n}', context);
  context.startHunt();
  assert.equal(prompts, 1);
  claimed = true;
  assert.throws(() => context.startHunt(), /Hunt initialization reached/);
  claimed = false; level = 'cadet';
  assert.throws(() => context.startHunt(), /Hunt initialization reached/);
});
