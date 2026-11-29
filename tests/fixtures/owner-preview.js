/* Development-only sample data. Served by Vite, never copied into dist. */
(function () {
  'use strict';
  const notice = document.createElement('p');
  notice.className = 'preview-notice';
  notice.textContent = 'Local design preview · Sample data only. No live accounts or analytics are accessed.';
  document.querySelector('.owner-heading').before(notice);
  let signedIn = true;
  const today = new Date().toISOString().slice(0, 10);
  function report(days) {
    const end = Date.parse(today + 'T00:00:00Z');
    const daily = Array.from({ length: days }, (_, i) => {
      const ago = days - 1 - i;
      const seed = 90 - ago;
      const starts = 18 + seed % 11 * 3;
      return {
        day: new Date(end - ago * 86400000).toISOString().slice(0, 10),
        page_loads: 65 + seed % 9 * 13 + Math.floor(seed / 9) * 4,
        starts, completions: Math.round(starts * (0.6 + seed % 4 * 0.05)),
        signups: seed % 4 === 0 ? 2 : seed % 3 === 0 ? 1 : 0
      };
    });
    return {
      days, from: daily[0].day, to: today, as_of: new Date().toISOString(),
      ...Object.fromEntries(['page_loads', 'starts', 'completions', 'signups'].map(key => [key, daily.reduce((sum, row) => sum + row[key], 0)])),
      registered_players: 184, daily
    };
  }
  function gameplay(days) {
    const period = report(days);
    const sessions = days * 23, practice = Math.floor(sessions * 0.4), sprint = sessions - practice;
    const quizPlayers = Math.min(100, 12 + days * 3), onlinePlayers = Math.min(70, 6 + days * 3);
    const modes = [
      { mode: 'sprint', starts: days * 5, submissions: days * 4, eligible: days * 3 },
      { mode: 'hunt', starts: days * 7, submissions: days * 6, eligible: days * 5 }
    ].map(row => ({ ...row, score_total: row.submissions * (row.mode === 'hunt' ? 12 : 120),
      correct: row.submissions * 12, answers: row.submissions * 16, duration_total: row.submissions * 55 }));
    const active = quizPlayers + Math.floor(onlinePlayers * 0.4);
    return {
      days, from: period.from, to: period.to,
      players: { active, repeat_players: days > 1 ? Math.floor(active * 0.35) : 0, quiz_players: quizPlayers, quiz_sessions: sessions },
      quiz: { sessions, answers: sessions * 10, correct: sessions * 8, best_streak: 10,
        modes: [{ mode: 'practice', sessions: practice, score_total: practice * 80, correct: practice * 8,
          answers: practice * 10, duration_total: 0, timed_sessions: 0 },
        { mode: 'sprint', sessions: sprint, score_total: sprint * 80, correct: sprint * 8,
          answers: sprint * 10, duration_total: sprint * 60, timed_sessions: sprint }],
        difficulties: [{ difficulty: 'adaptive', sessions: practice }, { difficulty: 'explorer', sessions: sprint }] },
      online: { profiles_all_time: 102, players: onlinePlayers, starts: days * 12, submissions: days * 10, eligible: days * 8,
        modes, regions: [{ region: 'all', starts: days * 8 }, { region: 'Europe', starts: days * 4 }] },
      daily: { players: Math.min(60, days * 4), attempts: days * 9, completed: days * 7, wins: days * 5,
        winning_guesses: days * 15, winning_results: days * 5 },
      learning: { players: 86, country_records: 912, mastered_records: 248, seen: 7520, correct: 6016 }
    };
  }
  function players({ search_text = '', page_index = 0, page_size = 25 }) {
    const term = search_text.trim().toLowerCase();
    const rows = Array.from({ length: 184 }, (_, i) => {
      const index = i + 1, tag = String(index).padStart(3, '0');
      const quizzes = index % 7, runs = index % 5;
      return { name: 'Sample Player ' + tag, email: 'player' + tag + '@example.test', nickname: 'AtlasFox' + tag,
        avatar: ['\u{1f30d}', '\u{1f98a}', '\u{1f422}', '\u{1f680}'][i % 4],
        joined_at: new Date(Date.now() - index * 86400000).toISOString(),
        last_game_at: quizzes + runs ? new Date(Date.now() - index * 3600000).toISOString() : null,
        quiz_sessions: quizzes, online_starts: runs };
    }).filter(row => [row.name, row.email, row.nickname].some(value => value.toLowerCase().includes(term)));
    return { page_index, page_size, total: rows.length, rows: rows.slice(page_index * page_size, (page_index + 1) * page_size) };
  }
  window.GeoWarsDB = {
    init: async () => {},
    getPlayer: () => signedIn ? { id: 'local-sample-owner' } : null,
    analyticsRequest: async (method, args) => ({ data: method === 'analytics_owner_access' ? signedIn
      : method === 'get_owner_players' ? players(args) : method === 'get_owner_gameplay' ? gameplay(args.days) : report(args.days) }),
    ownerSignOut: async () => { signedIn = false; return { success: true }; }
  };
  window.EarthlingGoogleSignIn = {
    cancel: () => {},
    render: async container => {
      const button = document.createElement('button');
      button.textContent = 'Open sample dashboard';
      button.onclick = () => { signedIn = true; window.dispatchEvent(new Event('geowars:auth-changed')); };
      container.replaceChildren(button);
      return {};
    }
  };
})();
