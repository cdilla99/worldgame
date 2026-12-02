/* Introduce Santa once per signed-in session. Permanent opt-out belongs to the account. */
(function (root) {
  'use strict';
  const document = root.document;
  const dialog = document?.getElementById('santa-intro-dialog');
  if (!dialog || root.EarthlingDistribution?.portal) return;
  const checkbox = document.getElementById('santa-intro-hide');
  const status = document.getElementById('santa-intro-status');
  const chooser = document.getElementById('player-profile-modal');
  const text = value => root.EarthlingI18n?.text(value) || value;
  const seen = new Map();
  let identity = null, generation = 0, checking = false, pending = false, saving = false;
  let pendingDashboard = null;
  const storageKey = owner => 'earthling-santa-intro-seen:' + owner;
  function current() {
    const user = root.GeoWarsDB?.getPlayer();
    if (!root.GeoWarsDB?.isClaimed() || !user?.id) return null;
    return { owner: user.id, login: user.last_sign_in_at || 'session' };
  }
  const same = (a, b) => a?.owner === b?.owner && a?.login === b?.login;
  function wasSeen(account) {
    if (seen.get(account.owner) === account.login) return true;
    try { return root.sessionStorage.getItem(storageKey(account.owner)) === account.login; }
    catch (_) { return false; }
  }
  function markSeen(account) {
    seen.set(account.owner, account.login);
    try { root.sessionStorage.setItem(storageKey(account.owner), account.login); } catch (_) { /* Memory still prevents repeats on this page. */ }
  }
  function setBusy(value) {
    saving = value;
    dialog.querySelectorAll('button, input').forEach(control => { control.disabled = value; });
  }
  function showWhenReady() {
    if (!same(current(), identity) || document.hidden || dialog.open || saving || blocker()) return;
    if (pendingDashboard) { const account = pendingDashboard; pendingDashboard = null; openDashboard(account); return; }
    if (!pending) return;
    pending = false;
    dialog.showModal(); markSeen(identity);
    document.getElementById('santa-intro-open').focus({ preventScroll: true });
  }
  function blocker() {
    return document.querySelector('dialog[open]:not(#santa-intro-dialog)') || (chooser && !chooser.classList.contains('hidden'));
  }
  function modalChanged() {
    if (dialog.open && blocker()) { pending = true; dialog.close(); }
    showWhenReady();
  }
  async function consider() {
    const account = current();
    if (!same(account, identity)) {
      ++generation; checking = false; pending = false; pendingDashboard = null; setBusy(false);
      if (identity) {
        seen.delete(identity.owner);
        try { root.sessionStorage.removeItem(storageKey(identity.owner)); } catch (_) {}
      }
      identity = account;
      if (dialog.open) dialog.close();
    }
    if (!identity || checking || pending || dialog.open || wasSeen(identity)) return;
    const version = ++generation;
    checking = true;
    const result = await root.GeoWarsDB.santaRequest('get_santa_intro_preference');
    if (version !== generation || !same(current(), identity)) return;
    checking = false;
    // An unavailable preference must not override an opt-out or interrupt the game.
    if (result.error || typeof result.data !== 'boolean') return;
    if (result.data) { markSeen(identity); return; }
    checkbox.checked = false; status.textContent = ''; pending = true;
    root.requestAnimationFrame(showWhenReady);
  }
  function openDashboard(account) {
    if (!same(current(), account)) return;
    root.GeoWars?.activities?.home({ focus: false });
    root.requestAnimationFrame(() => {
      if (!same(current(), account)) return;
      const menu = document.getElementById('atlas-utility-menu');
      const card = document.getElementById('santa-account');
      const settings = document.getElementById('app-settings');
      if (!menu || !card) return;
      if (settings) settings.open = false;
      menu.open = true; card.open = true;
      root.requestAnimationFrame(() => {
        if (!same(current(), account)) return;
        card.querySelector('summary').focus({ preventScroll: true });
        card.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      });
    });
  }
  async function finish(open) {
    if (saving || !dialog.open || !same(current(), identity)) return;
    const account = identity, version = generation;
    if (checkbox.checked) {
      setBusy(true); status.textContent = text('Saving your choice…');
      const result = await root.GeoWarsDB.santaRequest('set_santa_intro_preference', { hide_intro: true });
      if (version !== generation || !same(current(), account)) return;
      setBusy(false);
      if (result.error || result.data !== true) {
        status.textContent = text('Could not save your choice. Please retry.');
        showWhenReady();
        return;
      }
    }
    pending = false; dialog.close();
    if (open) { pendingDashboard = account; showWhenReady(); }
  }
  document.getElementById('santa-intro-open').addEventListener('click', () => { void finish(true); });
  document.getElementById('santa-intro-later').addEventListener('click', () => { void finish(false); });
  document.getElementById('santa-intro-close').addEventListener('click', () => { void finish(false); });
  dialog.addEventListener('cancel', event => { event.preventDefault(); void finish(false); });
  dialog.addEventListener('keydown', event => event.stopPropagation());
  document.addEventListener('close', showWhenReady, true);
  document.addEventListener('visibilitychange', showWhenReady);
  if (chooser) new MutationObserver(modalChanged).observe(chooser, { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(modalChanged).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
  root.addEventListener('geowars:auth-changed', () => { void consider(); });
  root.addEventListener('online', () => { void consider(); });
  function start() { void root.GeoWarsDB?.init().then(consider); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})(window);
