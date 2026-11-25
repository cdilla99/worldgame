(function () {
  'use strict';
  const db = window.GeoWarsDB;
  const $ = id => document.getElementById(id);
  let generation = 0;
  function status(message) { $('owner-status').textContent = message; }
  function clearReport() {
    $('owner-report').hidden = true;
    $('owner-cards').replaceChildren();
  }
  async function loadReport() {
    const request = ++generation;
    clearReport(); status('Loading activity…');
    const result = await db.analyticsRequest('get_owner_analytics', { days: Number($('owner-period').value) });
    if (request !== generation) return false;
    if (result.error) { status(result.error); return false; }
    const report = result.data;
    if (!report || !['page_loads','starts','completions','signups'].every(key => Number.isSafeInteger(report[key]) && report[key] >= 0)) { status('Invalid report response. Please retry.'); return false; }
    const metrics = [['page_loads','Page loads'],['starts','Games started'],['completions','Games completed'],['signups','Verified signups']];
    for (const [key,label] of metrics) {
      const card = document.createElement('div'); card.className = 'card';
      const title = document.createElement('span'), value = document.createElement('strong');
      title.textContent = label; value.textContent = Number(report[key] || 0).toLocaleString();
      card.append(title,value); $('owner-cards').append(card);
    }
    $('owner-report').hidden = false;
    status('Updated ' + new Date().toLocaleTimeString()); return true;
  }
  async function checkAccess() {
    ++generation; clearReport();
    await db.init();
    const signedIn = !!db.getPlayer();
    $('owner-login').hidden = signedIn; $('owner-signout').hidden = !signedIn;
    if (!signedIn) { status('Sign in with your owner account to continue.'); await renderGoogle(); return; }
    window.EarthlingGoogleSignIn?.cancel();
    const access = await db.analyticsRequest('analytics_owner_access');
    if (access.error || access.data !== true) { status(access.error || 'This account is not authorized for owner access.'); return; }
    await loadReport();
  }
  async function busy(button, action) {
    button.disabled = true;
    try { await action(); } catch (_) { status('Request failed. Please retry.'); }
    finally { button.disabled = false; }
  }
  async function renderGoogle() {
    const result = await window.EarthlingGoogleSignIn.render($('owner-google-button'), {
      onStart: () => status('Checking Google sign-in…'),
      onResult: result => { if (result?.error) status(result.error); else void checkAccess(); }
    });
    if (result.error) status(result.error);
  }
  $('owner-google-retry').addEventListener('click', event => void busy(event.currentTarget, renderGoogle));
  $('owner-signout').addEventListener('click', event => {
    ++generation; clearReport();
    void busy(event.currentTarget, async () => { const result = await db.ownerSignOut(); if (result.error) status(result.error); else await checkAccess(); });
  });
  $('owner-refresh').addEventListener('click', event => void busy(event.currentTarget, loadReport));
  $('owner-period').addEventListener('change', () => void loadReport());
  // Clear sensitive DOM whenever auth changes; recheck after the SDK releases its lock.
  window.addEventListener('geowars:auth-changed', () => { void checkAccess().catch(() => status('Could not verify access. Please reload.')); });
  window.addEventListener('pagehide', () => { ++generation; clearReport(); });
  window.addEventListener('pageshow', event => { if (event.persisted) void checkAccess(); });
  void checkAccess().catch(() => status('Could not verify access. Please reload.'));
})();
