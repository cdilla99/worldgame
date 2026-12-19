/* Presentation only: verification and progress remain with existing controllers. */
(function (root) {
  'use strict';
  const byId = id => document.getElementById(id);
  const text = value => root.EarthlingI18n?.text(value) || value;
  function render(claimed = Boolean(root.GeoWarsDB?.isClaimed?.())) {
    const modal = byId('player-profile-modal');
    const creating = !byId('local-player-form').hidden;
    modal.dataset.signedIn = String(claimed);
    byId('chooser-current-card').hidden = !claimed;
    byId('player-switch-options').hidden = !claimed;
    byId('player-cloud-options').hidden = claimed;
    byId('player-google-title').hidden = !claimed;
    if (!claimed && !creating) byId('player-cloud-options').open = true;
    byId('player-profile-title').textContent = text(creating ? 'Add a device player'
      : claimed ? 'Your player' : modal.dataset.accountIntent === 'sign-in' ? 'Sign in' : 'Create free account');
    byId('player-profile-description').textContent = text(claimed
      ? 'Choose a saved player or create one.' : 'Create a free account or sign in with email or Google.');
  }
  root.EarthlingAccountEntry = {
    render,
    offlineMessage() { return text('Connect to the internet to sign in.'); }
  };
})(window);
