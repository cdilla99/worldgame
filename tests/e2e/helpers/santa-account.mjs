export async function sampleAccount(page, { language = 'en', introHidden = true, signedIn = true, progression = 'earned' } = {}) {
  await page.route(/^https:\/\//, route => route.abort());
  await page.addInitScript(({ language, introHidden, signedIn, progression }) => {
    localStorage.setItem('earthling.language', language);
    const user = { id: '11111111-1111-4111-8111-111111111111', email: 'parent@example.test', is_anonymous: false, last_sign_in_at: '2026-12-01T12:00:00Z' };
    window.__santaUser = user;
    window.__santaPreferenceCalls = [];
    window.__santaFailPreference = false;
    const earned = [];
    if (progression === 'earned') for (const mode of ['hunt', 'sprint']) for (const level of ['explorer', 'earthling']) for (let i = 0; i < 3; i++) {
      earned.push({ id: '33333333-1111-4111-8111-' + String(earned.length + 1).padStart(12, '0'), mode, level, score: mode === 'hunt' ? 5 : 30, correct: 5, total: 6, duration: 60 });
    }
    let progressionRuns = JSON.parse(sessionStorage.getItem('__test-game-progression') || JSON.stringify(Array.isArray(progression) ? progression : earned));
    window.__progressionFail = false;
    let names = ['Zoë', 'Oliver'];
    let naughtyNames = [];
    window.__santaFailNaughtySave = false;
    window.__santaFailLoad = false;
    window.__santaFailSave = false;
    window.supabase = { createClient: () => ({
      auth: {
        onAuthStateChange(callback) { window.__santaAuthChange = callback; },
        getSession: async () => ({ data: { session: !sessionStorage.getItem('__test-account-deleted') && (signedIn || sessionStorage.getItem('__santa-test-signed-in')) ? { user } : null } }),
        signInWithOtp: async ({ email }) => {
          sessionStorage.setItem('email-request', email);
          sessionStorage.setItem('email-sends', String(Number(sessionStorage.getItem('email-sends') || 0) + 1));
          return { data: {} };
        },
        verifyOtp: async ({ token }) => {
          if (token !== '123456') return { error: { status: 403 } };
          sessionStorage.setItem('__santa-test-signed-in', 'true');
          return { data: { session: { user } } };
        },
        signInWithIdToken: async () => {
          sessionStorage.setItem('__santa-test-signed-in', 'true');
          return { data: { user, session: { user } } };
        },
        signOut: async () => { sessionStorage.removeItem('__santa-test-signed-in'); window.__santaAuthChange('SIGNED_OUT', null); return { error: null }; }
      },
      rpc: async (method, args) => {
        if (method === 'delete_my_account') {
          const calls = JSON.parse(sessionStorage.getItem('__test-account-deletions') || '[]');
          calls.push(args);
          sessionStorage.setItem('__test-account-deletions', JSON.stringify(calls));
          if (window.__accountDeletionFail) return { error: { message: 'offline' } };
          sessionStorage.setItem('__test-account-deleted', 'true');
          return { data: true };
        }
        if (method === 'get_game_progression') {
          if (window.__progressionFail) return { error: { message: 'offline' } };
          return { data: { runs: progressionRuns } };
        }
        if (method === 'start_game_progression') {
          sessionStorage.setItem('__test-progression-mode', args.run_mode);
          sessionStorage.setItem('__test-progression-level', args.run_level);
          return { data: args.run_id };
        }
        if (method === 'finish_game_progression') {
          if (window.__progressionFail) return { error: { message: 'offline' } };
          progressionRuns = window.GeoWarsGameProgression.merge(progressionRuns, [{
            id: args.run_id, mode: sessionStorage.getItem('__test-progression-mode') || 'hunt',
            level: sessionStorage.getItem('__test-progression-level') || 'explorer', ...args.result, ruleVersion: 2
          }]);
          sessionStorage.setItem('__test-game-progression', JSON.stringify(progressionRuns));
          return { data: { runs: progressionRuns } };
        }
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
        if (method === 'get_santa_naughty_names') return { data: naughtyNames };
        if (method === 'set_santa_naughty_names') {
          if (window.__santaFailNaughtySave) return { error: { message: 'offline' } };
          naughtyNames = args.chosen_names; return { data: naughtyNames };
        }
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
  }, { language, introHidden, signedIn, progression });
}
