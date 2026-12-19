import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function harness({ claimed = true, outcome = async () => ({ success: true }), search = '' } = {}) {
  const nodes = new Map(), rootEvents = {}, requests = [], destinations = [];
  let signins = 0;
  function node(id) {
    if (!nodes.has(id)) nodes.set(id, { value: '', disabled: false, hidden: false, textContent: '', dataset: {}, events: {},
      addEventListener(name, callback) { this.events[name] = callback; }, setAttribute() {}, focus() {},
      showModal() { this.open = true; }, close() { this.open = false; this.events.close?.(); } });
    return nodes.get(id);
  }
  const root = { GeoWarsDB: { init: async () => {}, isClaimed: () => claimed, getEmail: () => 'player@example.test',
    deleteAccount: async email => { requests.push(email); return outcome(); } },
    openPlayerModal: async () => { signins++; },
    location: { search, replace: value => destinations.push(value) },
    addEventListener(name, callback) { rootEvents[name] = callback; } };
  vm.runInNewContext(readFileSync(new URL('../account-deletion.js', import.meta.url), 'utf8'), {
    window: root, document: { getElementById: node, querySelector: () => node('summary') }, URLSearchParams
  });
  const event = { preventDefault() {} };
  const tick = () => new Promise(resolve => setImmediate(resolve));
  return { node, requests, destinations, signins: () => signins,
    async open() { node('btn-delete-account').events.click(); await tick(); },
    confirm(value = 'player@example.test') { node('account-deletion-email').value = value; node('account-deletion-email').events.input(); },
    submit: () => node('account-deletion-form').events.submit(event),
    load: () => rootEvents.load(), tick };
}

test('deletion requires a matching typed email and preserves cancellation', async () => {
  const h = harness();
  await h.open();
  assert.equal(h.node('account-deletion-dialog').open, true);
  assert.equal(h.node('account-deletion-submit').disabled, true);
  h.confirm('another@example.test');
  await h.submit();
  assert.equal(h.requests.length, 0);
  h.node('account-deletion-cancel').events.click();
  assert.equal(h.node('account-deletion-dialog').open, false);
  assert.equal(h.requests.length, 0);
});

test('failed deletion remains recoverable without reporting success', async () => {
  const h = harness({ outcome: async () => ({ error: 'delete_failed' }) });
  await h.open(); h.confirm(); await h.submit();
  assert.equal(h.node('account-deletion-form').hidden, false);
  assert.equal(h.node('account-deletion-submit').disabled, false);
  assert.match(h.node('account-deletion-status').textContent, /Could not delete/);
  assert.equal(h.destinations.length, 0);
});

test('pending deletion cannot be submitted twice or dismissed with Escape', async () => {
  let release;
  const h = harness({ outcome: () => new Promise(resolve => { release = () => resolve({ success: true }); }) });
  await h.open(); h.confirm();
  const pending = h.submit();
  await h.tick(); await h.submit();
  assert.equal(h.requests.length, 1);
  let prevented = false;
  h.node('account-deletion-dialog').events.cancel({ preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  release(); await pending;
  assert.equal(h.node('account-deletion-form').hidden, true);
  assert.match(h.node('account-deletion-status').textContent, /have been deleted/);
  h.node('account-deletion-done').events.click();
  assert.deepEqual(h.destinations, ['/']);
});

test('the public deletion route authenticates visitors before showing confirmation', async () => {
  const h = harness({ claimed: false, search: '?account=delete' });
  await h.load(); await h.tick();
  assert.equal(h.signins(), 1);
  assert.equal(h.requests.length, 0);
  assert.notEqual(h.node('account-deletion-dialog').open, true);
});
