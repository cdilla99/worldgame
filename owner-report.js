/* Owner-report validation and aggregate export. No collection. */
(function () {
  'use strict';
  const metrics = ['page_loads', 'starts', 'completions', 'signups'];
  const periods = [1, 7, 30, 90];
  const gameplayFields = {
    players: ['active', 'repeat_players', 'quiz_players', 'quiz_sessions'],
    quiz: ['sessions', 'answers', 'correct', 'best_streak'],
    online: ['profiles_all_time', 'players', 'starts', 'submissions', 'eligible'],
    daily: ['players', 'attempts', 'completed', 'wins', 'winning_guesses', 'winning_results'],
    learning: ['players', 'country_records', 'mastered_records', 'seen', 'correct']
  };
  const count = value => Number.isSafeInteger(value) && value >= 0;
  const date = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(Date.parse(value + 'T00:00:00Z'))
    && new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value;

  function normalize(input, expectedDays) {
    if (!input || !periods.includes(input.days) || input.days !== expectedDays
      || !metrics.every(key => count(input[key]))) return null;
    const result = Object.fromEntries(['days', ...metrics].map(key => [key, input[key]]));
    result.registered_players = null;
    result.daily = null;
    result.from = null;
    result.to = null;
    result.as_of = null;
    result.gameplay = null;
    // Allow the previous summary-only response during a staged rollout.
    if (input.registered_players !== undefined) {
      if (!count(input.registered_players) || input.registered_players < input.signups) return null;
      result.registered_players = input.registered_players;
    }
    if (input.daily !== undefined) {
      if (!Array.isArray(input.daily) || input.daily.length !== input.days
        || !date(input.from) || !date(input.to)
        || Date.parse(input.to + 'T00:00:00Z') - Date.parse(input.from + 'T00:00:00Z') !== (input.days - 1) * 86400000) return null;
      const totals = Object.fromEntries(metrics.map(key => [key, 0]));
      const rows = [];
      for (let i = 0; i < input.days; i++) {
        const row = input.daily[i];
        const expectedDate = new Date(Date.parse(input.from + 'T00:00:00Z') + i * 86400000).toISOString().slice(0, 10);
        if (!row || row.day !== expectedDate || !metrics.every(key => count(row[key]))) return null;
        const clean = { day: row.day };
        for (const key of metrics) { clean[key] = row[key]; totals[key] += row[key]; }
        rows.push(clean);
      }
      if (!metrics.every(key => totals[key] === input[key])) return null;
      result.daily = rows;
      result.from = input.from;
      result.to = input.to;
    }
    if (typeof input.as_of === 'string' && Number.isFinite(Date.parse(input.as_of))) result.as_of = input.as_of;
    return result;
  }

  function normalizeGameplay(input, expectedDays) {
    if (!input || !periods.includes(input.days) || input.days !== expectedDays
      || !date(input.from) || !date(input.to)
      || Date.parse(input.to) - Date.parse(input.from) !== (input.days - 1) * 86400000) return null;
    const result = { days: input.days, from: input.from, to: input.to };
    for (const [group, fields] of Object.entries(gameplayFields)) {
      if (!input[group] || !fields.every(key => count(input[group][key]))) return null;
      result[group] = Object.fromEntries(fields.map(key => [key, input[group][key]]));
    }
    const rows = (source, key, allowed, fields) => {
      if (!Array.isArray(source) || source.length > allowed.length) return null;
      const used = new Set(), clean = [];
      for (const row of source) {
        if (!row || !allowed.includes(row[key]) || used.has(row[key]) || !fields.every(field => count(row[field]))) return null;
        used.add(row[key]);
        clean.push(Object.fromEntries([key, ...fields].map(field => [field, row[field]])));
      }
      return clean;
    };
    result.quiz.modes = rows(input.quiz.modes, 'mode', ['practice', 'sprint'],
      ['sessions', 'score_total', 'correct', 'answers', 'duration_total', 'timed_sessions']);
    result.quiz.difficulties = rows(input.quiz.difficulties, 'difficulty',
      ['adaptive', 'cadet', 'explorer', 'earthling', 'expert', 'not_recorded', 'other'], ['sessions']);
    result.online.modes = rows(input.online.modes, 'mode', ['sprint', 'hunt'],
      ['starts', 'submissions', 'eligible', 'score_total', 'correct', 'answers', 'duration_total']);
    result.online.regions = rows(input.online.regions, 'region',
      ['all', 'Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania', 'other'], ['starts']);
    const { players, quiz, online, daily, learning } = result;
    if (!quiz.modes || !quiz.difficulties || !online.modes || !online.regions) return null;
    const sum = (items, key) => items.reduce((total, row) => total + row[key], 0);
    if (players.repeat_players > players.active || players.quiz_players > players.active
      || players.quiz_players > players.quiz_sessions || players.quiz_sessions !== quiz.sessions
      || players.active < online.players || players.active > players.quiz_players + online.players
      || quiz.correct > quiz.answers || quiz.best_streak > quiz.correct
      || online.players > online.starts || online.submissions > online.starts || online.eligible > online.submissions
      || daily.players > daily.attempts || daily.completed > daily.attempts || daily.wins > daily.completed
      || daily.winning_results > daily.wins || daily.winning_guesses < daily.winning_results
      || daily.winning_guesses > daily.winning_results * 6
      || learning.players > learning.country_records || learning.mastered_records > learning.country_records
      || learning.correct > learning.seen || learning.country_records > learning.seen) return null;
    if (!['sessions', 'correct', 'answers'].every(key => sum(quiz.modes, key) === quiz[key])
      || sum(quiz.difficulties, 'sessions') !== quiz.sessions
      || !['starts', 'submissions', 'eligible'].every(key => sum(online.modes, key) === online[key])
      || sum(online.regions, 'starts') !== online.starts) return null;
    if (quiz.modes.some(row => row.correct > row.answers || row.timed_sessions > row.sessions)
      || online.modes.some(row => row.correct > row.answers || row.eligible > row.submissions || row.submissions > row.starts)) return null;
    return result;
  }

  function normalizePlayers(input, expectedPage, expectedSize = 25) {
    if (!input || input.page_index !== expectedPage || input.page_size !== expectedSize
      || !count(input.total) || !Array.isArray(input.rows)
      || input.rows.length !== Math.min(expectedSize, Math.max(0, input.total - expectedPage * expectedSize))) return null;
    const text = (value, max) => typeof value === 'string' && Array.from(value).length <= max;
    const timestamp = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
    const rows = [];
    for (const row of input.rows) {
      if (!row || !text(row.name, 80) || !row.name.trim()
        || !(row.email === null || text(row.email, 320))
        || !(row.nickname === null || (text(row.nickname, 20) && /^[A-Za-z0-9_]{3,20}$/.test(row.nickname)))
        || !(row.avatar === null || text(row.avatar, 16))
        || !timestamp(row.joined_at) || !(row.last_game_at === null || timestamp(row.last_game_at))
        || !count(row.quiz_sessions) || !count(row.online_starts)) return null;
      rows.push({ name: row.name, email: row.email, nickname: row.nickname, avatar: row.avatar,
        joined_at: new Date(row.joined_at).toISOString(),
        last_game_at: row.last_game_at === null ? null : new Date(row.last_game_at).toISOString(),
        quiz_sessions: row.quiz_sessions, online_starts: row.online_starts });
    }
    return { page_index: expectedPage, page_size: expectedSize, total: input.total, rows };
  }

  // This is a period ratio, not a cohort funnel: a game can cross UTC dates.
  function completionRate(report) {
    return report.starts > 0 ? report.completions / report.starts * 100 : null;
  }

  function csv(report) {
    const rows = [['section', 'scope', 'period_start_utc', 'period_end_utc', 'metric', 'group', 'value']];
    const add = (section, scope, from, to, metric, group, value) => rows.push([section, scope, from || '', to || '', metric, group, value ?? '']);
    for (const day of report.daily || []) {
      for (const key of metrics) add('usage_daily', 'utc_date', day.day, day.day, key, '', day[key]);
    }
    const rate = completionRate(report);
    for (const key of metrics) add('usage_total', 'selected_utc_period', report.from, report.to, key, '', report[key]);
    add('usage_total', 'selected_utc_period', report.from, report.to, 'completion_rate_percent', '', rate === null ? null : Number(rate.toFixed(2)));
    add('accounts', 'all_time_current', '', '', 'registered_players', '', report.registered_players);
    if (report.gameplay) {
      const game = report.gameplay;
      const addGroup = (section, scope, group, object, fields) => {
        const current = scope === 'all_time_current';
        for (const key of fields) add(section, scope, current ? '' : game.from, current ? '' : game.to, key, group, object[key]);
      };
      for (const [group, fields] of Object.entries(gameplayFields)) {
        const scope = group === 'learning' ? 'all_time_current' : group === 'daily' ? 'selected_puzzle_dates' : 'selected_utc_period';
        addGroup(group, scope, '', game[group], fields.filter(key => key !== 'profiles_all_time'));
      }
      addGroup('online', 'all_time_current', '', game.online, ['profiles_all_time']);
      for (const row of game.quiz.modes) addGroup('quiz_modes', 'selected_utc_period', row.mode, row,
        ['sessions', 'score_total', 'correct', 'answers', 'duration_total', 'timed_sessions']);
      for (const row of game.quiz.difficulties) addGroup('quiz_difficulties', 'selected_utc_period', row.difficulty, row, ['sessions']);
      for (const row of game.online.modes) addGroup('online_modes', 'selected_utc_period', row.mode, row,
        ['starts', 'submissions', 'eligible', 'score_total', 'correct', 'answers', 'duration_total']);
      for (const row of game.online.regions) addGroup('online_regions', 'selected_utc_period', row.region, row, ['starts']);
    }
    // Values are validated dates, integers, fixed labels, or a numeric ratio.
    return rows.map(row => row.join(',')).join('\r\n') + '\r\n';
  }

  window.EarthlingOwnerReport = Object.freeze({ normalize, normalizeGameplay, normalizePlayers, completionRate, csv });
})();
