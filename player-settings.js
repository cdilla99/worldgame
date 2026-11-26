/* Account identity and application preferences have separate controls. */
(function (root) {
  'use strict';
  const settings = document.getElementById('app-settings');
  const account = document.getElementById('atlas-utility-menu');
  const panel = settings.querySelector('.settings-panel');
  const trigger = settings.querySelector('summary');
  const picker = document.getElementById('player-icon-options');
  const status = document.getElementById('player-icon-status');
  const profiles = root.GeoWarsProfiles;
  const phone = root.matchMedia('(max-width: 767px), (max-width: 960px) and (max-height: 500px) and (pointer: coarse)');
  let generation = 0;
  let saving = false;
  function close() { settings.open = false; trigger.focus({ preventScroll: true }); }
  settings.addEventListener('toggle', () => {
    if (settings.open) { account.open = false; document.getElementById('settings-close').focus({ preventScroll: true }); }
  });
  account.addEventListener('toggle', () => { if (account.open) settings.open = false; });
  document.getElementById('settings-close').addEventListener('click', close);
  document.addEventListener('pointerdown', event => { if (settings.open && !settings.contains(event.target)) settings.open = false; });
  settings.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); close(); }
    if (event.key === 'Tab' && phone.matches) {
      const controls = Array.from(panel.querySelectorAll('button:not([hidden]):not(.hidden)'));
      const first = controls[0], last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  function selectedIcon() {
    let icon = profiles.active()?.avatar;
    if (!root.GeoWarsDB?.isClaimed?.()) return '\u{1f30d}';
    return profiles.avatars.includes(icon) ? icon : '\u{1f30d}';
  }
  function paint() {
    const signedIn = Boolean(root.GeoWarsDB?.isClaimed?.());
    document.getElementById('player-icon-picker').hidden = !signedIn;
    document.getElementById('atlas-stats-slot').hidden = !signedIn;
    if (!signedIn) { document.getElementById('player-icon-picker').open = false; feedback(''); }
    const icon = selectedIcon();
    document.getElementById('current-player-icon').textContent = icon;
    picker.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.icon === icon)));
    let headerIcon = account.querySelector('.player-chosen-icon');
    if (!headerIcon) {
      headerIcon = document.createElement('span'); headerIcon.className = 'player-chosen-icon'; headerIcon.setAttribute('aria-hidden', 'true');
      account.querySelector('summary').insertBefore(headerIcon, account.querySelector('.player-avatar'));
      account.querySelector('.player-avatar').hidden = true;
    }
    headerIcon.hidden = !signedIn;
    account.querySelector('.player-avatar').hidden = signedIn;
    if (headerIcon.textContent !== icon) headerIcon.textContent = icon;
  }
  function feedback(message) { status.hidden = !message; status.textContent = message; }
  async function syncIcon() {
    const owner = profiles.active();
    if (!owner || !root.GeoWarsDB?.isClaimed?.()) return;
    const version = ++generation;
    const pending = owner.iconPending;
    const result = await root.GeoWarsDB.leaderboardRequest(pending ? 'set_player_icon' : 'get_player_icon', pending ? { chosen_icon: owner.avatar } : {}, true);
    if (version !== generation || profiles.active()?.id !== owner.id) return;
    if (result.error) { if (pending) feedback('Icon saved on this device. Cloud sync unavailable; sync will retry when connected.'); return; }
    if (pending) profiles.update(owner.id, { iconPending: false });
    else if (profiles.avatars.includes(result.data)) profiles.update(owner.id, { avatar: result.data });
    else return;
    paint();
    root.renderPlayerContext?.();
    feedback('');
  }
  profiles.icons.forEach(([icon, label]) => {
    const button = document.createElement('button'); button.type = 'button'; button.textContent = icon;
    button.dataset.icon = icon; button.title = label; button.setAttribute('aria-label', label);
    button.addEventListener('click', async () => {
      if (saving || !root.GeoWarsDB?.isClaimed?.()) return;
      const owner = profiles.active();
      try {
        ++generation;
        if (!owner) return;
        profiles.update(owner.id, { avatar: icon, iconPending: true });
        paint(); root.renderPlayerContext?.(); feedback('Icon saved.');
        saving = true;
        await syncIcon();
      } catch (_) { feedback('Could not save your icon. Please retry.'); }
      finally { saving = false; }
    });
    picker.append(button);
  });
  root.addEventListener('geowars:auth-changed', () => { paint(); void syncIcon(); });
  root.addEventListener('online', () => { void syncIcon(); });
  paint();
  void root.GeoWarsDB?.init?.().then(() => { paint(); return syncIcon(); });
})(window);
