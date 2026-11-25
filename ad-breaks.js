/* Between-round ad boundary. No ad SDK or network request is loaded by this file. */
(function (root) {
  'use strict';
  function create(options = {}) {
    const now = options.now || (() => Date.now());
    const schedule = options.setTimeout || root.setTimeout.bind(root);
    const cancel = options.clearTimeout || root.clearTimeout.bind(root);
    const notify = options.onState || (() => {});
    const startedAt = now();
    let rounds = 0, lastRequest = -Infinity, provider = null, pending = false;
    function completedRound() { rounds++; }
    function installProvider(adapter, approval) {
      if (pending) throw new Error('Cannot replace an active ad provider.');
      if (approval !== true || (typeof adapter?.requestBreak !== 'function' || typeof adapter.cancelPending !== 'function')) throw new Error('Publisher approval and an ad adapter are required.');
      provider = adapter;
    }
    function replay(next, canContinue = () => true) {
      if (pending || !canContinue()) return;
      if (!provider || rounds < 3 || now() - startedAt < 180000 || now() - lastRequest < 180000) { next(); return; }
      pending = true; lastRequest = now();
      let settled = false, timer;
      const finish = () => {
        if (settled) return;
        settled = true; cancel(timer); pending = false; notify('idle');
        if (canContinue()) next();
      };
      notify('requesting');
      // Failure to fill/load an ad must not block replay. Once an ad starts,
      // its SDK owns completion/error callbacks; do not start gameplay under it.
      timer = schedule(() => { try { provider.cancelPending(); } catch (_) {} finish(); }, 8000);
      try {
        provider.requestBreak({
          started() { if (settled) return; cancel(timer); notify('showing'); },
          finished: finish, error: finish
        });
      } catch (_) { finish(); }
    }
    return Object.freeze({ completedRound, replay, installProvider, snapshot: () => ({ completedRounds: rounds, pending, providerInstalled: !!provider }) });
  }
  let app, previousInert, previousMusicMuted, previousSoundEnabled;
  const live = create({ onState(state) {
    if (state === 'requesting') {
      app = root.document?.querySelector('.app'); previousInert = !!app?.inert;
      if (app) app.inert = true;
    }
    if (state === 'showing') {
      previousMusicMuted = root.BackgroundMusic?.isMuted();
      previousSoundEnabled = root.AudioEngine?.isEnabled();
      root.BackgroundMusic?.setMuted(true); root.AudioEngine?.setEnabled(false);
    }
    if (state === 'idle') {
      if (app) app.inert = previousInert;
      if (previousMusicMuted !== undefined) root.BackgroundMusic?.setMuted(previousMusicMuted);
      if (previousSoundEnabled !== undefined) root.AudioEngine?.setEnabled(previousSoundEnabled);
      app = null; previousMusicMuted = previousSoundEnabled = undefined;
    }
  }});
  root.EarthlingAdBreaks = Object.freeze({ ...live, create });
})(window);
