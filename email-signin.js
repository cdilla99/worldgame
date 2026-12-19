/* Email challenges never change the selected player until Supabase verifies them. */
(function (root) {
  'use strict';
  const byId = id => document.getElementById(id);
  const text = value => root.EarthlingI18n?.text(value) || value;
  let version = 0;
  let busy = false;
  let available = true;
  let resendAt = 0;
  let timer = null;
  const errors = {
    invalid_email: text('Enter a valid email address.'),
    offline: text('Connect to the internet and try again.'),
    busy: text('Sign-in is already in progress. Please wait.'),
    player_changed: text('The selected player changed. Request a new code.'),
    rate_limited: text('Too many attempts. Wait a minute and try again.'),
    send_failed: text('Could not send the code. Check your email address and try again.'),
    invalid_code: text('The code is incorrect or expired. Try again or request a new code.'),
    verify_failed: text('Could not finish signing in. Check your connection and try again.')
  };
  function status(message, error = false) {
    const node = byId('player-profile-status');
    node.textContent = text(message);
    node.classList.toggle('hidden', !message);
    node.classList.toggle('is-error', error);
  }
  function controls() {
    byId('player-profile-email').disabled = busy;
    byId('player-email-code').disabled = busy;
    byId('btn-send-player-link').disabled = busy || !available || Date.now() < resendAt;
    byId('btn-verify-player-code').disabled = busy || !available;
    byId('btn-change-player-email').disabled = busy;
    byId('btn-resend-player-code').disabled = busy || !available || Date.now() < resendAt;
    byId('btn-send-player-link').textContent = text(busy ? 'Sending…' : 'Send sign-in code');
    byId('btn-verify-player-code').textContent = text(busy ? 'Signing in…' : 'Verify and sign in');
    byId('player-email-options').setAttribute('aria-busy', String(busy));
  }
  function showCodeStep(show) {
    byId('player-profile-form').hidden = show;
    byId('player-code-form').hidden = !show;
    byId('player-signin-alternatives').hidden = show;
    byId('player-free-account-note').hidden = show;
    byId('player-email-title').textContent = text(show ? 'Check your email' : 'Continue with email');
    byId('player-code-destination').textContent = show ? byId('player-profile-email').value.trim() : '';
  }
  function reset() {
    version++;
    root.GeoWarsDB?.cancelEmailSignIn();
    clearTimeout(timer);
    timer = null;
    busy = false;
    // Keep the cooldown even if the dialog is closed and reopened.
    showCodeStep(false);
    byId('player-email-code').value = '';
    cooldown();
    status('');
  }
  function cooldown() {
    clearTimeout(timer);
    controls();
    timer = setTimeout(controls, Math.max(0, resendAt - Date.now()));
  }
  async function submit(event) {
    event?.preventDefault();
    if (busy) return;
    if (Date.now() < resendAt) {
      status(errors.rate_limited, true);
      cooldown();
      return;
    }
    if (!byId('player-profile-form').reportValidity()) return;
    const attempt = ++version;
    busy = true;
    controls();
    status('');
    let result;
    try { result = await root.GeoWarsDB.sendPlayerEmailCode(byId('player-profile-email').value); }
    catch (_) { result = { error: 'send_failed' }; }
    if (attempt !== version) return;
    busy = false;
    if (result.success || result.error === 'rate_limited') resendAt = Date.now() + 60000;
    cooldown();
    if (!result.success) {
      status(errors[result.error] || errors.send_failed, true);
      return;
    }
    showCodeStep(true);
    byId('player-email-code').value = '';
    status(text('Code sent. Check your inbox and spam folder.'));
    byId('player-email-code').focus();
  }
  async function verify(event) {
    event.preventDefault();
    if (busy) return;
    const attempt = ++version;
    busy = true;
    controls();
    status('');
    let result;
    try { result = await root.GeoWarsDB.verifyPlayerEmailCode(byId('player-email-code').value); }
    catch (_) { result = { error: 'verify_failed' }; }
    if (attempt !== version) return;
    busy = false;
    controls();
    if (result.success) root.location.reload();
    else {
      status(errors[result.error] || errors.verify_failed, true);
      byId('player-email-code').focus();
    }
  }
  root.EarthlingEmailSignIn = { submit, reset, setAvailable(value) { available = Boolean(value); controls(); } };
  byId('player-code-form').addEventListener('submit', verify);
  byId('btn-resend-player-code').addEventListener('click', submit);
  byId('btn-change-player-email').addEventListener('click', () => {
    reset();
    byId('player-profile-email').focus();
  });
})(window);
