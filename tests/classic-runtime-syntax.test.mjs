import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { createHarness } from './helpers/atlas-mode-harness.mjs';

test('all ordered player scripts parse together before application startup', () => {
  const page = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const scripts = [...page.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/g)]
    .map(match => match[1].split('?')[0]);
  assert.ok(scripts.includes('app.js'));
  // Compilation catches duplicate declarations even inside functions that the
  // focused behavior harnesses do not execute. Also check shared global scope.
  const sources = scripts.map(file => {
    const source = fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8');
    assert.doesNotThrow(() => new vm.Script(source, { filename: file }), file);
    return source;
  });
  assert.doesNotThrow(() => new vm.Script(sources.join('\n;\n'), { filename: 'ordered-player-runtime.js' }));
});

test('the actual Daily click handler opens the puzzle from Play and Explore', () => {
  const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const binding = app.match(/if \(\$btnOpenWorldle\) \{[\s\S]*?\n\}/)?.[0];
  assert.ok(binding, 'Daily navigation binding exists');
  for (const destination of ['play', 'globe', 'shapes']) {
    const harness = createHarness();
    if (destination === 'play') harness.showChallenge();
    else if (destination === 'shapes') harness.showShapes();
    else harness.showExplore();
    const button = harness.document.getElementById('btn-open-worldle');
    vm.runInNewContext(binding, { window: harness.root, $btnOpenWorldle: button });
    button.click();
    assert.equal(harness.modelState.mode, 'daily', destination);
    assert.equal(harness.worldle.openCalls, 1, destination);
    assert.equal(harness.document.getElementById('worldle-screen').hidden, false, destination);
    assert.equal(button.getAttribute('aria-pressed'), 'true', destination);
  }
});
