/* Deletion always requires an authenticated RPC and an explicit confirmation. */
(function (root) {
  'use strict';
  const byId = id => document.getElementById(id);
  const text = value => root.EarthlingI18n?.text(value) || value;
  const dialog = byId('account-deletion-dialog');
  const button = byId('btn-delete-account');
  const form = byId('account-deletion-form');
  const input = byId('account-deletion-email');
  const submit = byId('account-deletion-submit');
  const status = byId('account-deletion-status');
  let busy = false;
  let deleted = false;
  let email = '';
  function sync() { button.hidden = !root.GeoWarsDB?.isClaimed?.(); }
  function controls() {
    input.disabled = busy;
    submit.disabled = busy || !email || input.value.trim().toLowerCase() !== email.toLowerCase();
    byId('account-deletion-cancel').disabled = busy;
    form.setAttribute('aria-busy', String(busy));
  }
  async function open() {
    await root.GeoWarsDB.init();
    if (!root.GeoWarsDB.isClaimed()) {
      button.dataset.accountIntent = 'sign-in';
      button.dataset.intent = 'sign-in';
      await root.openPlayerModal({ currentTarget: button });
      return;
    }
    email = root.GeoWarsDB.getEmail() || '';
    deleted = false;
    input.value = '';
    byId('account-deletion-current-email').textContent = email;
    form.hidden = false;
    byId('account-deletion-done').hidden = true;
    status.textContent = '';
    document.getElementById('atlas-utility-menu').open = false;
    controls();
    if (!dialog.open) dialog.showModal();
    byId('account-deletion-title').focus();
  }
  input.addEventListener('input', controls);
  button.addEventListener('click', () => { void open(); });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || submit.disabled) return;
    busy = true;
    controls();
    status.textContent = text('Deleting account…');
    let result;
    try { result = await root.GeoWarsDB.deleteAccount(input.value); }
    catch (_) { result = { error: 'delete_failed' }; }
    busy = false;
    if (result.success) {
      deleted = true;
      form.hidden = true;
      byId('account-deletion-done').hidden = false;
      status.textContent = text(result.localCleanupFailed
        ? 'Account deleted. Clear this browser’s site data to remove cached progress.'
        : 'Your account and associated data have been deleted.');
      sync();
      byId('account-deletion-done').focus();
    } else {
      status.textContent = text(result.error === 'email_mismatch' ? 'Enter your account email to confirm deletion.'
        : result.error === 'player_changed' ? 'The selected player changed. Close this dialog and try again.'
        : result.error === 'sign_in_required' ? 'Sign in again to delete your account.'
        : 'Could not delete your account. Please retry or contact support.');
      controls();
    }
  });
  byId('account-deletion-cancel').addEventListener('click', () => dialog.close());
  byId('account-deletion-done').addEventListener('click', () => dialog.close());
  dialog.addEventListener('cancel', event => { if (busy) event.preventDefault(); });
  dialog.addEventListener('close', () => {
    if (deleted) root.location.replace('/');
    else document.querySelector('#atlas-utility-menu > summary').focus({ preventScroll: true });
  });
  root.addEventListener('geowars:auth-changed', sync);
  root.addEventListener('load', async () => {
    sync();
    await root.GeoWarsDB.init();
    sync();
    if (new URLSearchParams(root.location.search).get('account') === 'delete') void open();
  });
  sync();
})(window);
