export async function sampleAccount(page, { language = 'en', introHidden = true, signedIn = true } = {}) {
  await page.route(/^https:\/\//, route => route.abort());
  await page.addInitScript(({ language, introHidden, signedIn }) => {
    localStorage.setItem('earthling.language', language);
    const user = { id: '11111111-1111-4111-8111-111111111111', email: 'parent@example.test', is_anonymous: false, last_sign_in_at: '2026-12-01T12:00:00Z' };
    window.__santaUser = user;
    window.__santaPreferenceCalls = [];
    window.__santaFailPreference = false;
    let names = ['Zoë', 'Oliver'];
    window.__santaFailLoad = false;
    window.__santaFailSave = false;
    window.supabase = { createClient: () => ({
      auth: {
        onAuthStateChange(callback) { window.__santaAuthChange = callback; },
        getSession: async () => ({ data: { session: signedIn || sessionStorage.getItem('__santa-test-signed-in') ? { user } : null } }),
        signInWithIdToken: async () => {
          sessionStorage.setItem('__santa-test-signed-in', 'true');
          return { data: { user, session: { user } } };
        },
        signOut: async () => { sessionStorage.removeItem('__santa-test-signed-in'); window.__santaAuthChange('SIGNED_OUT', null); return { error: null }; }
      },
      rpc: async (method, args) => {
        if (method === 'get_santa_intro_preference') {
          window.__santaPreferenceCalls.push(method);
          if (window.__santaFailPreference) return { error: { message: 'offline' } };
          const saved = localStorage.getItem('__santa-test-intro-hidden');
          if (window.__santaHoldPreference) return new Promise(resolve => { window.__santaReleasePreference = () => resolve({ data: saved === null ? introHidden : saved === 'true' }); });
          return { data: saved === null ? introHidden : saved === 'true' };
        }
        if (method === 'set_santa_intro_preference') {
          window.__santaPreferenceCalls.push(method);
          if (window.__santaFailPreference) return { error: { message: 'offline' } };
          localStorage.setItem('__santa-test-intro-hidden', String(args.hide_intro));
          return { data: args.hide_intro };
        }
        if (method === 'get_santa_names') return window.__santaFailLoad ? { error: { message: 'offline' } } : { data: names };
        if (method === 'set_santa_names') {
          if (window.__santaFailSave) return { error: { message: 'offline' } };
          names = args.chosen_names; return { data: names };
        }
        if (method === 'get_player_icon') return { data: '🌍' };
        if (method === 'get_leaderboard_profile') return { data: { nickname: 'SampleExplorer', participation: true } };
        if (method === 'sync_player_progress') return { data: { learning: args.incoming_learning, daily: args.incoming_daily } };
        return { data: null };
      },
      from: () => ({ select() { return this; }, eq() { return this; }, single: async () => ({ data: { display_name: 'Parent', games_played: 0 } }) })
    }) };
  }, { language, introHidden, signedIn });
}
