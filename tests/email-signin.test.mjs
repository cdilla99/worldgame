import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function harness({ send = async () => ({ success: true }), verify = async () => ({ success: true }), passwordSignIn = async () => ({ success: true }) } = {}) {
  let now = 0, reloads = 0, cancellations = 0;
  const timers = new Map(), nodes = new Map();
  const node = id => {
    if (!nodes.has(id)) nodes.set(id, { value: '', hidden: false, disabled: false, textContent: '',
      events: {}, classList: { toggle() {} }, setAttribute() {}, focus() {}, reportValidity: () => true,
      addEventListener(name, callback) { this.events[name] = callback; } });
    return nodes.get(id);
  };
  const root = { GeoWarsDB: { sendPlayerEmailCode: send, verifyPlayerEmailCode: verify, signInWithPassword: passwordSignIn, cancelEmailSignIn() { cancellations++; } },
    location: { reload() { reloads++; } } };
  vm.runInNewContext(fs.readFileSync(new URL('../email-signin.js', import.meta.url), 'utf8'), {
    window: root, document: { getElementById: node }, Date: { now: () => now },
    setTimeout(callback, delay) { const id = {}; timers.set(id, { callback, at: now + delay }); return id; },
    clearTimeout(id) { timers.delete(id); }
  });
  node('player-profile-email').value = 'player@example.test';
  const event = { preventDefault() {} };
  return { node, root, timers, send: () => root.EarthlingEmailSignIn.submit(event),
    verify: () => node('player-code-form').events.submit(event),
    submitPassword: () => node('player-password-form').events.submit(event),
    advance(ms) { now += ms; for (const [id, timer] of timers) if (timer.at <= now) { timers.delete(id); timer.callback(); } },
    reloads: () => reloads, cancellations: () => cancellations };
}

test('changing email keeps the send cooldown and re-enables the form when it ends', async () => {
  const h = harness();
  await h.send();
  assert.equal(h.node('player-profile-form').hidden, true);
  assert.equal(h.node('player-code-form').hidden, false);
  assert.equal(h.node('player-signin-alternatives').hidden, true);
  assert.equal(h.node('player-email-title').textContent, 'Check your email');
  assert.equal(h.node('player-code-destination').textContent, 'player@example.test');
  assert.equal(h.node('btn-resend-player-code').disabled, true);
  h.node('player-email-code').value = '123456';
  h.node('btn-change-player-email').events.click();
  assert.equal(h.node('player-email-code').value, '');
  assert.equal(h.node('player-signin-alternatives').hidden, false);
  assert.equal(h.node('player-email-title').textContent, 'Continue with email');
  assert.equal(h.node('player-code-destination').textContent, '');
  assert.equal(h.node('btn-send-player-link').disabled, true);
  assert.equal(h.cancellations(), 1);
  h.advance(60000);
  assert.equal(h.node('btn-send-player-link').disabled, false);
  assert.equal(h.node('btn-resend-player-code').disabled, false);
});

test('invalid codes can be retried without requesting another email', async () => {
  let attempts = 0, sends = 0;
  const h = harness({ send: async () => { sends++; return { success: true }; },
    verify: async () => ++attempts === 1 ? { error: 'invalid_code' } : { success: true } });
  await h.send();
  await h.verify();
  assert.match(h.node('player-profile-status').textContent, /incorrect or expired/);
  assert.equal(h.node('btn-verify-player-code').disabled, false);
  await h.verify();
  assert.equal(sends, 1);
  assert.equal(h.reloads(), 1);
});

test('refreshing availability cannot bypass the resend cooldown', async () => {
  const h = harness();
  await h.send();
  h.root.EarthlingEmailSignIn.reset();
  h.root.EarthlingEmailSignIn.setAvailable(true);
  assert.equal(h.node('btn-send-player-link').disabled, true);
  h.advance(60000);
  assert.equal(h.node('btn-send-player-link').disabled, false);
  h.root.EarthlingEmailSignIn.setAvailable(false);
  assert.equal(h.node('btn-send-player-link').disabled, true);
  assert.equal(h.node('btn-verify-player-code').disabled, true);
});

test('closed chooser ignores late code requests and verification results', async () => {
  let release;
  const h = harness({ send: () => new Promise(resolve => { release = resolve; }) });
  const pending = h.send();
  h.root.EarthlingEmailSignIn.reset();
  release({ success: true });
  await pending;
  assert.equal(h.node('player-profile-form').hidden, false);
  assert.equal(h.node('player-code-form').hidden, true);
  assert.equal(h.node('player-profile-status').textContent, '');
  assert.equal(h.reloads(), 0);
});

test('failed sends recover and rate-limited sends enforce a cooldown', async () => {
  let attempts = 0;
  const h = harness({ send: async () => ({ error: ++attempts === 1 ? 'send_failed' : 'rate_limited' }) });
  await h.send();
  assert.match(h.node('player-profile-status').textContent, /Could not send/);
  assert.equal(h.node('btn-send-player-link').disabled, false);
  await h.send();
  assert.equal(h.node('btn-send-player-link').disabled, true);
  h.advance(60000);
  assert.equal(h.node('btn-send-player-link').disabled, false);
});

test('password sign-in copies email, reports bad credentials, and resets cleanly', async () => {
  let attempts = 0;
  const h = harness({ passwordSignIn: async () => ++attempts === 1 ? { error: 'invalid_credentials' } : { success: true } });
  h.node('btn-use-password-signin').events.click();
  assert.equal(h.node('player-profile-form').hidden, true);
  assert.equal(h.node('player-password-form').hidden, false);
  assert.equal(h.node('player-password-email').value, 'player@example.test');
  h.node('player-password-input').value = 'wrong-pass';
  await h.submitPassword();
  assert.match(h.node('player-profile-status').textContent, /Incorrect email or password/);
  assert.equal(h.node('btn-password-signin').disabled, false);
  h.node('player-password-input').value = 'good-pass';
  await h.submitPassword();
  assert.equal(h.reloads(), 1);
  h.root.EarthlingEmailSignIn.reset();
  assert.equal(h.node('player-profile-form').hidden, false);
  assert.equal(h.node('player-password-form').hidden, true);
  assert.equal(h.node('player-password-input').value, '');
});
