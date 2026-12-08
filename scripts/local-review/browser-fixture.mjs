// These functions are serialized into the isolated review page, never the build.
export function installReviewStorage(options) {
  const backing = window.sessionStorage;
  function storage(kind) {
    const prefix = 'earthling-review:' + options.session + ':' + kind + ':';
    const keys = () => Array.from({ length: backing.length }, (_, i) => backing.key(i)).filter(key => key?.startsWith(prefix));
    return Object.freeze({
      get length() { return keys().length; },
      key(index) { return keys()[index]?.slice(prefix.length) ?? null; },
      getItem(key) { return backing.getItem(prefix + String(key)); },
      setItem(key, value) { backing.setItem(prefix + String(key), String(value)); },
      removeItem(key) { backing.removeItem(prefix + String(key)); },
      clear() { keys().forEach(key => backing.removeItem(key)); }
    });
  }
  Object.defineProperty(window, 'localStorage', { configurable: true, value: storage('local') });
  Object.defineProperty(window, 'sessionStorage', { configurable: true, value: storage('session') });
  const identity = sessionStorage.getItem('__review-signed-in');
  window.__earthlingReviewOptions = options;
  return {
    language: localStorage.getItem('earthling.language') || options.language,
    signedIn: identity === null ? options.signedIn : identity === 'true'
  };
}

export function installReviewBehaviour(options) {
  const notify = (type, detail) => window.parent.postMessage({ source: 'earthling-local-review', session: options.session, type, ...detail }, location.origin);
  const originalCreate = window.supabase.createClient;
  window.supabase.createClient = (...args) => {
    const client = originalCreate(...args);
    const signIn = client.auth.signInWithIdToken;
    const signOut = client.auth.signOut;
    client.auth.signInWithIdToken = async (...values) => {
      const result = await signIn(...values);
      sessionStorage.setItem('__review-signed-in', 'true');
      return result;
    };
    client.auth.signOut = async (...values) => {
      sessionStorage.setItem('__review-signed-in', 'false');
      return signOut(...values);
    };
    return client;
  };
  window.__progressionFail = options.scenario === 'sync-error';
  window.addEventListener('message', event => {
    if (event.source !== parent || event.origin !== location.origin || event.data?.source !== 'earthling-review-controls') return;
    if (event.data.type === 'sync-error') {
      window.__progressionFail = Boolean(event.data.enabled);
      void window.GeoWarsGameProgression?.sync();
    }
  });
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  async function waitFor(predicate) {
    for (let i = 0; i < 400; i++) {
      if (predicate()) return;
      await delay(50);
    }
    throw new Error('The local sample could not finish loading. Reset the sample and retry.');
  }
  async function ready() {
    try {
      await waitFor(() => window.GeoWars?.activities && window.GeoWarsGameProgression);
      await window.GeoWarsDB.init();
      await window.GeoWarsGameProgression.sync();
      // An interrupted sign-in already restores its own setup through the app.
      if (!sessionStorage.getItem('__review-opened')) {
        sessionStorage.setItem('__review-opened', 'true');
        window.GeoWars.activities.home({ announce: false });
        const claimed = window.GeoWarsDB.isClaimed();
        const level = !claimed ? 'cadet' : ['near-expert', 'expert-unlocked'].includes(options.scenario) ? 'earthling' : 'explorer';
        document.querySelector(`[data-level="${level}"]`)?.click();
        if (claimed && ['hard-unlocked', 'expert-unlocked'].includes(options.scenario)) {
          notify('loading', { message: 'Preparing a simulated completed round…' });
          if (options.game === 'sprint') {
            window.GeoWars.activities.startQuiz();
            state.score = level === 'explorer' ? 5 : 25;
            state.correct = 5; state.total = 6; state.timeLeft = 0;
            endGame();
          } else {
            window.GeoWars.activities.startHunt();
            await waitFor(() => window.GeoWars.explorer.getState().huntTargetId !== null);
            const count = level === 'explorer' ? 4 : 5;
            for (let i = 0; i < count; i++) {
              window.GeoWars.explorer.submitCountry(window.GeoWars.explorer.getState().huntTargetId);
              await delay(1700);
            }
            // Only sample-result presets advance time; normal play keeps real time.
            const now = Date.now;
            try {
              Date.now = () => now() + 61000;
              await waitFor(() => !window.GeoWars.explorer.getState().huntActive);
            } finally { Date.now = now; }
          }
          await waitFor(() => !!document.querySelector(options.game === 'hunt' ? '#hunt-result-progression .result-unlock-play' : '#quiz-result-progression .result-unlock-play'));
        }
      }
      notify('ready', { language: window.EarthlingI18n.language, claimed: window.GeoWarsDB.isClaimed() });
    } catch (error) { notify('error', { message: error.message }); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, { once: true });
  else void ready();
}

export function installReviewGoogle() {
  let version = 0;
  window.EarthlingGoogleSignIn = Object.freeze({
    cancel() { version++; },
    async render(container, handlers) {
      const attempt = ++version;
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'profile-submit'; button.textContent = 'Use local sample account';
      button.addEventListener('click', async () => {
        if (attempt !== version || button.disabled) return;
        button.disabled = true; handlers.onStart?.();
        const result = await window.GeoWarsDB.signInWithGoogle({ token: 'local-review', nonce: 'local-review', profileId: window.GeoWarsProfiles.active()?.id || null });
        if (attempt === version) handlers.onResult?.(result);
      });
      container.replaceChildren(button);
      return { success: true };
    }
  });
}
