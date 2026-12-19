import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function harness({ claimed = false, intent = 'sign-up', creating = false, language = 'en' } = {}) {
  const nodes = new Map();
  function node(id) {
    if (!nodes.has(id)) nodes.set(id, { hidden: false, dataset: {}, textContent: '', open: false });
    return nodes.get(id);
  }
  node('local-player-form').hidden = !creating;
  node('player-profile-modal').dataset.accountIntent = intent;
  const context = { window: {}, document: { getElementById: node } };
  if (language !== 'en') {
    vm.runInNewContext(readFileSync(new URL(language === 'fr' ? '../french.js' : '../spanish.js', import.meta.url), 'utf8'), context);
    const catalog = context.window[language === 'fr' ? 'EarthlingFrench' : 'EarthlingSpanish'];
    context.window.EarthlingI18n = { text: value => catalog[value] || value };
  }
  context.window.GeoWarsDB = { isClaimed: () => claimed };
  vm.runInNewContext(readFileSync(new URL('../account-entry.js', import.meta.url), 'utf8'), context);
  return { node, view: context.window.EarthlingAccountEntry };
}

test('new visitors reach an expanded email form without guest or device controls', () => {
  const h = harness();
  h.view.render();
  assert.equal(h.node('player-profile-title').textContent, 'Create free account');
  assert.equal(h.node('chooser-current-card').hidden, true);
  assert.equal(h.node('player-switch-options').hidden, true);
  assert.equal(h.node('player-google-title').hidden, true);
  assert.equal(h.node('player-cloud-options').hidden, false);
  assert.equal(h.node('player-cloud-options').open, true);
});

test('returning users get a sign-in title and the same email form', () => {
  const h = harness({ intent: 'sign-in' });
  h.view.render();
  assert.equal(h.node('player-profile-title').textContent, 'Sign in');
  assert.equal(h.node('player-cloud-options').open, true);
});

test('restoring an account reveals player management and removes signup controls', () => {
  const h = harness();
  h.view.render();
  h.view.render(true);
  assert.equal(h.node('player-profile-title').textContent, 'Your player');
  assert.equal(h.node('chooser-current-card').hidden, false);
  assert.equal(h.node('player-switch-options').hidden, false);
  assert.equal(h.node('player-cloud-options').hidden, true);
  h.view.render(false);
  assert.equal(h.node('chooser-current-card').hidden, true);
  assert.equal(h.node('player-cloud-options').hidden, false);
});

test('updating account presentation preserves email and code entry', () => {
  const h = harness();
  h.node('player-profile-email').value = 'player@example.test';
  h.node('player-email-code').value = '123456';
  h.node('player-profile-form').hidden = true;
  h.node('player-code-form').hidden = false;
  h.view.render();
  h.view.render();
  assert.equal(h.node('player-profile-email').value, 'player@example.test');
  assert.equal(h.node('player-email-code').value, '123456');
  assert.equal(h.node('player-profile-form').hidden, true);
  assert.equal(h.node('player-code-form').hidden, false);
});

test('existing signed-in device-player creation retains its heading', () => {
  const h = harness({ claimed: true, creating: true });
  h.view.render();
  assert.equal(h.node('player-profile-title').textContent, 'Add a device player');
});

for (const [language, signup, signin] of [
  ['fr', 'Créer un compte gratuit', 'Se connecter'],
  ['es', 'Crear una cuenta gratis', 'Iniciar sesión']
]) {
  test(`${language} translates signup and returning-user titles`, () => {
    const h = harness({ language });
    h.view.render();
    assert.equal(h.node('player-profile-title').textContent, signup);
    h.node('player-profile-modal').dataset.accountIntent = 'sign-in';
    h.view.render();
    assert.equal(h.node('player-profile-title').textContent, signin);
    assert.notEqual(h.view.offlineMessage(), 'Connect to the internet to sign in.');
  });
}
