import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../mobile-experience.js', import.meta.url), 'utf8');
const handler = source.match(/function handlePlaceSelection\(\) \{[\s\S]*?\n    \}/)?.[0];
assert.ok(handler);

test('selecting Santa opens the scrollable phone sheet while ordinary place selection keeps its compact state', () => {
  for (const phone of [true, false]) for (const workshop of [true, false]) {
    let expanded = null, dismissed = true;
    const context = {
      phone: { matches: phone }, closeSearch() {},
      panel: { classList: { remove: () => { dismissed = false; } } },
      expandSheet: value => { expanded = value; }, sync() {}, syncPeek() {},
      document: { getElementById: () => ({ hidden: !workshop }) },
      root: { requestAnimationFrame: callback => callback() }
    };
    vm.runInNewContext('(' + handler + ')()', context);
    assert.equal(expanded, phone && workshop, `phone=${phone}, workshop=${workshop}`);
    assert.equal(dismissed, false);
  }
});
