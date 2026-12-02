(function () {
  'use strict';
  const db = window.GeoWarsDB;
  const reports = window.EarthlingOwnerReport;
  const $ = id => document.getElementById(id);
  const locale = window.EarthlingI18n?.locale;
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const dateFormat = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const metrics = [['page_loads', 'Page loads'], ['starts', 'Games started'],
    ['completions', 'Games completed'], ['signups', 'Verified signups']];
  let generation = 0;
  let authorized = false;
  let currentReport = null;
  let selectedMetric = 'page_loads';
  let directoryGeneration = 0;
  let directoryPage = 0;
  let directoryQuery = '';
  const metricButtons = new Map();
  const accountContainers = ['owner-players-cards', 'owner-quiz-summary', 'owner-quiz-results',
    'owner-difficulties', 'owner-regions', 'owner-online-summary', 'owner-online-modes',
    'owner-daily-summary', 'owner-learning-summary'];

  function status(message) { $('owner-status').textContent = message; }
  function formatDate(day) { return dateFormat.format(new Date(day + 'T00:00:00Z')); }
  function clearReport() {
    currentReport = null;
    metricButtons.clear();
    $('owner-report').hidden = true;
    $('owner-export').disabled = true;
    for (const id of ['owner-cards', 'owner-charts', 'owner-daily-rows']) $(id).replaceChildren();
    for (const id of accountContainers) $(id).replaceChildren();
    $('owner-account-report').hidden = true;
    $('owner-gameplay-unavailable').hidden = true;
    $('owner-daily-details').open = false;
    $('owner-range').textContent = '';
  }
  function clearAccess() {
    authorized = false;
    ++directoryGeneration;
    directoryPage = 0;
    directoryQuery = '';
    $('owner-player-directory').hidden = true;
    $('owner-directory-rows').replaceChildren();
    $('owner-directory-status').textContent = '';
    $('owner-players-page').textContent = '';
    $('owner-player-search').value = '';
    $('owner-players-prev').disabled = true;
    $('owner-players-next').disabled = true;
    $('owner-player-search-button').disabled = false;
    $('owner-tools').hidden = true;
    $('owner-refresh').disabled = false;
    $('owner-report').removeAttribute('aria-busy');
    clearReport();
  }
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function card(key, label, value, note) {
    const selectable = metrics.some(([metric]) => metric === key);
    const node = element(selectable ? 'button' : 'div', 'card metric-' + key);
    if (selectable) {
      node.type = 'button';
      node.setAttribute('aria-controls', 'owner-charts');
      node.setAttribute('aria-pressed', String(key === selectedMetric));
      node.setAttribute('aria-label', label + ': ' + value + '. Show daily trend');
      node.addEventListener('click', () => selectMetric(key));
      metricButtons.set(key, node);
    }
    node.append(element('span', 'metric-label', label), element('strong', '', value));
    if (note) node.append(element('span', 'metric-note', note));
    return node;
  }
  function selectMetric(key) {
    if (!currentReport?.daily) return;
    selectedMetric = key;
    for (const [metric, button] of metricButtons) button.setAttribute('aria-pressed', String(metric === key));
    renderChart(currentReport);
  }
  function renderChart(report) {
    $('owner-charts').replaceChildren();
    if (!report.daily) return;
    const [key, label] = metrics.find(([metric]) => metric === selectedMetric);
    $('owner-charts').append(chart(report, key, label));
  }
  function svgElement(tag, attributes, text) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function average(total, samples, suffix = '') {
    return samples > 0 ? number.format(total / samples) + suffix : '—';
  }
  function percentage(correct, total) {
    return total > 0 ? number.format(correct / total * 100) + '%' : '—';
  }
  function stats(id, values) {
    for (const [label, value, note] of values) {
      const group = element('div', 'detail-metric');
      const definition = element('dd', '', value);
      if (note) definition.append(element('span', 'detail-note', note));
      group.append(element('dt', '', label), definition);
      $(id).append(group);
    }
  }
  function table(id, caption, headers, rows, empty) {
    if (!rows.length) { $(id).append(element('p', 'table-empty', empty)); return; }
    const scroll = element('div', 'table-scroll');
    scroll.tabIndex = 0;
    scroll.setAttribute('role', 'region');
    scroll.setAttribute('aria-label', caption);
    const node = element('table', 'breakdown-table');
    const head = element('thead'), header = element('tr'), body = element('tbody');
    for (const text of headers) {
      const cell = element('th', '', text); cell.scope = 'col'; header.append(cell);
    }
    head.append(header);
    for (const values of rows) {
      const row = element('tr');
      values.forEach((value, index) => {
        const cell = element(index === 0 ? 'th' : 'td');
        if (value && typeof value === 'object' && value.tagName) cell.append(value);
        else cell.textContent = value;
        if (index === 0) cell.scope = 'row';
        row.append(cell);
      });
      body.append(row);
    }
    node.append(element('caption', 'visually-hidden', caption), head, body);
    scroll.append(node); $(id).append(scroll);
  }
  function playerIdentity(player) {
    const node = element('div', 'directory-player');
    const avatar = element('span', 'directory-avatar', player.avatar || Array.from(player.name.trim())[0].toUpperCase());
    avatar.setAttribute('aria-hidden', 'true');
    const copy = element('span', 'directory-player-copy');
    copy.append(element('strong', 'directory-name', player.name));
    if (player.email) copy.append(element('span', 'directory-email', player.email));
    node.append(avatar, copy);
    return node;
  }
  function directoryDate(timestamp) {
    return timestamp ? dateFormat.format(new Date(timestamp)) : '—';
  }
  async function loadDirectory(page = 0) {
    if (!authorized) return;
    const request = ++directoryGeneration;
    const query = directoryQuery;
    $('owner-player-directory').hidden = false;
    $('owner-directory-rows').replaceChildren();
    $('owner-players-page').textContent = '';
    $('owner-players-prev').disabled = true;
    $('owner-players-next').disabled = true;
    $('owner-player-search-button').disabled = true;
    $('owner-directory-status').textContent = 'Loading players…';
    try {
      const result = await db.analyticsRequest('get_owner_players', { search_text: query, page_index: page, page_size: 25 });
      if (request !== directoryGeneration || !authorized) return;
      const directory = !result.error ? reports.normalizePlayers(result.data, page) : null;
      if (!directory) {
        $('owner-directory-status').textContent = 'Player directory unavailable. Use Search to retry.';
        return;
      }
      if (page > 0 && !directory.rows.length) { void loadDirectory(0); return; }
      directoryPage = page;
      table('owner-directory-rows', 'Verified player accounts, all time',
        ['Player', 'Leaderboard alias', 'Joined · UTC', 'Last recorded game · UTC', 'Quiz sessions', 'Online starts'],
        directory.rows.map(player => [playerIdentity(player), player.nickname || '—', directoryDate(player.joined_at),
          directoryDate(player.last_game_at), number.format(player.quiz_sessions), number.format(player.online_starts)]),
        query ? 'No players match this search.' : 'No verified player accounts yet.');
      const first = page * 25 + 1, last = page * 25 + directory.rows.length;
      $('owner-directory-status').textContent = directory.total
        ? number.format(first) + '–' + number.format(last) + ' of ' + number.format(directory.total) + (query ? ' matching players' : ' players')
        : query ? 'No matching players.' : 'No verified players.';
      $('owner-players-page').textContent = directory.total ? 'Page ' + (page + 1) + ' of ' + Math.ceil(directory.total / 25) : '';
      $('owner-players-prev').disabled = page === 0;
      $('owner-players-next').disabled = last >= directory.total;
    } catch (_) {
      if (request === directoryGeneration && authorized) $('owner-directory-status').textContent = 'Player directory unavailable. Use Search to retry.';
    } finally {
      if (request === directoryGeneration) $('owner-player-search-button').disabled = false;
    }
  }
  function renderAccountReport(game) {
    $('owner-account-report').hidden = !game;
    $('owner-gameplay-unavailable').hidden = !!game;
    if (!game) return;
    const { players, quiz, online, daily, learning } = game;
    const modeLabels = { practice: 'Practice quiz', sprint: 'Timed quiz', hunt: 'Globe Hunt' };
    const levelLabels = { adaptive: 'Auto', cadet: 'Cadet', explorer: 'Explorer', earthling: 'Earthling',
      expert: 'Expert', not_recorded: 'Not recorded', other: 'Other / legacy' };
    stats('owner-players-cards', [
      ['Active game players', number.format(players.active)],
      ['Played on 2+ dates', number.format(players.repeat_players)],
      ['Quiz players', number.format(players.quiz_players)],
      ['Quiz sessions / player', average(players.quiz_sessions, players.quiz_players)]
    ]);
    stats('owner-quiz-summary', [
      ['Saved quiz sessions', number.format(quiz.sessions)], ['Answers', number.format(quiz.answers)],
      ['Answer accuracy', percentage(quiz.correct, quiz.answers)],
      ['Best quiz streak', quiz.sessions ? number.format(quiz.best_streak) : '—']
    ]);
    table('owner-quiz-results', 'Saved quiz results by mode', ['Mode', 'Sessions', 'Average score', 'Accuracy', 'Average duration'],
      quiz.modes.map(row => [modeLabels[row.mode], number.format(row.sessions), average(row.score_total, row.sessions),
        percentage(row.correct, row.answers), average(row.duration_total, row.timed_sessions, ' s')]), 'No saved quiz sessions in this period.');
    table('owner-difficulties', 'Saved quiz sessions by difficulty', ['Difficulty', 'Sessions'],
      quiz.difficulties.map(row => [levelLabels[row.difficulty], number.format(row.sessions)]), 'No saved quiz difficulties in this period.');
    table('owner-regions', 'Online run starts by selected game region', ['Game region', 'Starts'],
      online.regions.map(row => [row.region === 'all' ? 'All countries' : row.region === 'other' ? 'Other' : row.region, number.format(row.starts)]),
      'No online run starts in this period.');
    stats('owner-online-summary', [
      ['Leaderboard profiles', number.format(online.profiles_all_time), 'All time · current'],
      ['Online players', number.format(online.players)], ['Recorded starts', number.format(online.starts)],
      ['Submitted results', number.format(online.submissions)], ['Rank-eligible results', number.format(online.eligible)]
    ]);
    table('owner-online-modes', 'Online runs by mode', ['Mode', 'Starts', 'Submitted', 'Eligible', 'Average score', 'Accuracy', 'Average duration'],
      online.modes.map(row => [modeLabels[row.mode], number.format(row.starts), number.format(row.submissions), number.format(row.eligible),
        average(row.score_total, row.submissions), percentage(row.correct, row.answers), average(row.duration_total, row.submissions, ' s')]),
      'No online runs started in this period.');
    stats('owner-daily-summary', [
      ['Players', number.format(daily.players)], ['Saved attempts', number.format(daily.attempts)],
      ['Completed', number.format(daily.completed)], ['Wins', number.format(daily.wins)],
      ['Win rate', percentage(daily.wins, daily.completed)],
      ['Average winning guesses', average(daily.winning_guesses, daily.winning_results)]
    ]);
    stats('owner-learning-summary', [
      ['Learners', number.format(learning.players)], ['Country records', number.format(learning.country_records)],
      ['Mastered records', number.format(learning.mastered_records)], ['Review answers', number.format(learning.seen)],
      ['Correct review answers', number.format(learning.correct)], ['Review accuracy', percentage(learning.correct, learning.seen)]
    ]);
  }
  function chart(report, key, label) {
    const panel = element('section', 'chart-panel metric-' + key);
    const heading = element('div', 'chart-heading');
    const legend = element('span', 'chart-unit', 'Daily count');
    heading.append(element('h3', '', label), legend);
    // Match the plot to its container so axis text remains legible on phones.
    const width = Math.max(280, Math.round($('owner-charts').clientWidth || 680) - 40);
    const bottom = 222, right = width - 16, left = 44;
    const svg = svgElement('svg', { viewBox: '0 0 ' + width + ' 260', role: 'img', 'aria-labelledby': key + '-chart-title ' + key + '-chart-description' });
    const maximum = Math.max(1, ...report.daily.map(row => row[key]));
    const magnitude = 10 ** Math.floor(Math.log10(maximum));
    const peak = [1, 2, 5, 10].find(step => step * magnitude >= maximum) * magnitude;
    const x = index => report.days === 1 ? (left + right) / 2 : left + index / (report.days - 1) * (right - left);
    const y = value => bottom - value / peak * 198;
    svg.append(svgElement('title', { id: key + '-chart-title' }, label + ' by UTC date'));
    svg.append(svgElement('desc', { id: key + '-chart-description' },
      number.format(report[key]) + ' total from ' + formatDate(report.from) + ' to ' + formatDate(report.to) + '. Exact values are in View daily totals.'));
    for (const value of peak > 1 ? [peak, peak / 2, 0] : [1, 0]) {
      svg.append(svgElement('line', { x1: left, x2: right, y1: y(value), y2: y(value), class: 'chart-gridline' }));
      svg.append(svgElement('text', { x: left - 10, y: y(value) + 4, 'text-anchor': 'end', class: 'chart-axis' }, new Intl.NumberFormat(locale, { notation: 'compact' }).format(value)));
    }
    const points = report.daily.map((row, index) => [x(index), y(row[key])]);
    const line = points.map(([px, py], index) => (index ? 'L' : 'M') + px.toFixed(2) + ',' + py.toFixed(2)).join(' ');
    svg.append(svgElement('path', { d: line + ' L' + x(report.days - 1) + ',' + bottom + ' L' + x(0) + ',' + bottom + ' Z', class: 'chart-area' }));
    svg.append(svgElement('path', { d: line, class: 'chart-line', 'vector-effect': 'non-scaling-stroke' }));
    for (let i = 0; i < points.length; i++) {
      const [cx, cy] = points[i];
      const point = svgElement('circle', { cx, cy, r: report.days > 30 ? 2 : 3.5, class: 'chart-point' });
      const localizedLabel = window.EarthlingI18n?.text(label) || label;
      point.append(svgElement('title', {}, formatDate(report.daily[i].day) + ': ' + number.format(report.daily[i][key]) + ' ' + localizedLabel.toLocaleLowerCase(locale)));
      svg.append(point);
    }
    svg.append(svgElement('text', { x: left, y: 250, class: 'chart-axis' }, formatDate(report.from)));
    if (report.days > 1) svg.append(svgElement('text', { x: right, y: 250, 'text-anchor': 'end', class: 'chart-axis' }, formatDate(report.to)));
    if (report.days > 2 && width >= 560) {
      const middle = Math.floor((report.days - 1) / 2);
      svg.append(svgElement('text', { x: x(middle), y: 250, 'text-anchor': 'middle', class: 'chart-axis' }, formatDate(report.daily[middle].day)));
    }
    panel.append(heading, svg);
    return panel;
  }
  function renderReport(report) {
    for (const [key, label] of metrics) {
      $('owner-cards').append(card(key, label, number.format(report[key])));
    }
    const rate = reports.completionRate(report);
    $('owner-cards').append(
      card('rate', 'Completion rate', rate === null ? '—' : number.format(rate) + '%',
        rate === null ? 'No starts recorded' : 'Completed ÷ started'),
      card('players', 'Registered players', report.registered_players === null ? '—' : number.format(report.registered_players),
        report.registered_players === null ? 'Total unavailable' : 'All time')
    );
    $('owner-range').textContent = report.from
      ? (report.days === 1 ? formatDate(report.from) : formatDate(report.from) + ' – ' + formatDate(report.to)) + ' · UTC'
      : 'Last ' + report.days + ' UTC dates';
    const hasDaily = report.daily !== null;
    for (const [key, button] of metricButtons) {
      button.disabled = !hasDaily;
      if (!hasDaily) {
        button.removeAttribute('aria-pressed');
        const [, label] = metrics.find(([metric]) => metric === key);
        button.setAttribute('aria-label', label + ': ' + number.format(report[key]) + '. Daily trend unavailable');
      }
    }
    $('owner-trends-unavailable').hidden = hasDaily;
    $('owner-daily-details').hidden = !hasDaily;
    $('owner-coverage').hidden = !hasDaily;
    $('owner-empty').hidden = !hasDaily || metrics.some(([key]) => report[key] > 0);
    $('owner-report').hidden = false;
    if (hasDaily) {
      renderChart(report);
      for (const day of report.daily) {
        const row = element('tr');
        const heading = element('th', '', formatDate(day.day));
        heading.scope = 'row';
        row.append(heading, ...metrics.map(([key]) => element('td', '', number.format(day[key]))));
        $('owner-daily-rows').append(row);
      }
    }
    $('owner-export').disabled = false;
    renderAccountReport(report.gameplay);
  }
  async function loadReport() {
    if (!authorized) return false;
    const request = ++generation;
    const days = Number($('owner-period').value);
    clearReport();
    $('owner-report').setAttribute('aria-busy', 'true');
    $('owner-refresh').disabled = true;
    status('Loading activity…');
    try {
      const [overviewRequest, gameplayRequest] = await Promise.allSettled([
        db.analyticsRequest('get_owner_analytics', { days }),
        db.analyticsRequest('get_owner_gameplay', { days })
      ]);
      if (request !== generation) return false;
      const result = overviewRequest.status === 'fulfilled' ? overviewRequest.value : { error: 'Request failed. Please refresh.' };
      if (result.error) { status(result.error); return false; }
      const report = reports.normalize(result.data, days);
      if (!report) { status('Invalid report response. Please refresh.'); return false; }
      const gameplay = gameplayRequest.status === 'fulfilled' && !gameplayRequest.value.error
        ? reports.normalizeGameplay(gameplayRequest.value.data, days) : null;
      if (gameplay && (!report.from || (report.from === gameplay.from && report.to === gameplay.to))) report.gameplay = gameplay;
      renderReport(report);
      currentReport = report;
      const updated = report.as_of ? new Date(report.as_of) : new Date();
      status('Updated ' + updated.toLocaleTimeString(locale));
      return true;
    } catch (_) {
      if (request === generation) status('Request failed. Please refresh.');
      return false;
    } finally {
      if (request === generation) {
        $('owner-refresh').disabled = false;
        $('owner-report').removeAttribute('aria-busy');
      }
    }
  }
  async function checkAccess() {
    const request = ++generation;
    clearAccess();
    status('Checking access…');
    await db.init();
    if (request !== generation) return;
    const signedIn = !!db.getPlayer();
    $('owner-login').hidden = signedIn;
    $('owner-signout').hidden = !signedIn;
    if (!signedIn) { status('Sign in with your owner account to continue.'); await renderGoogle(); return; }
    window.EarthlingGoogleSignIn?.cancel();
    const access = await db.analyticsRequest('analytics_owner_access');
    if (request !== generation) return;
    if (access.error || access.data !== true) { status(access.error || 'This account is not authorized for owner access.'); return; }
    authorized = true;
    $('owner-tools').hidden = false;
    await Promise.all([loadReport(), loadDirectory()]);
  }
  async function busy(button, action) {
    button.disabled = true;
    try { await action(); } catch (_) { status('Request failed. Please retry.'); }
    finally { button.disabled = false; }
  }
  async function renderGoogle() {
    const request = generation;
    const result = await window.EarthlingGoogleSignIn.render($('owner-google-button'), {
      onStart: () => { if (request === generation) status('Checking Google sign-in…'); },
      onResult: result => {
        if (request !== generation) return;
        if (result?.error) status(result.error);
        else void verifyAccess();
      }
    });
    if (request === generation && result.error) status(result.error);
  }
  async function verifyAccess() {
    const request = generation + 1;
    try { await checkAccess(); }
    catch (_) {
      if (request !== generation) return;
      clearAccess(); status('Could not verify access. Please reload.');
    }
  }
  $('owner-google-retry').addEventListener('click', event => void busy(event.currentTarget, renderGoogle));
  $('owner-signout').addEventListener('click', event => {
    ++generation;
    clearAccess();
    void busy(event.currentTarget, async () => {
      const result = await db.ownerSignOut();
      if (result.error) status(result.error);
      else await verifyAccess();
    });
  });
  $('owner-refresh').addEventListener('click', () => { void loadReport(); void loadDirectory(directoryPage); });
  $('owner-period').addEventListener('change', () => void loadReport());
  $('owner-player-search-form').addEventListener('submit', event => {
    event.preventDefault();
    const query = $('owner-player-search').value.trim();
    if (query.length > 120) { $('owner-directory-status').textContent = 'Use up to 120 characters to search.'; return; }
    directoryQuery = query;
    void loadDirectory();
  });
  $('owner-player-reset').addEventListener('click', () => {
    directoryQuery = '';
    $('owner-player-search').value = '';
    void loadDirectory();
  });
  $('owner-players-prev').addEventListener('click', () => { if (directoryPage > 0) void loadDirectory(directoryPage - 1); });
  $('owner-players-next').addEventListener('click', () => { if (!$('owner-players-next').disabled) void loadDirectory(directoryPage + 1); });
  $('owner-export').addEventListener('click', () => {
    if (!authorized || !currentReport) return;
    const url = URL.createObjectURL(new Blob([reports.csv(currentReport)], { type: 'text/csv;charset=utf-8' }));
    const link = element('a');
    link.href = url;
    link.download = 'earthling-activity-' + (currentReport.from || currentReport.days + '-days') + (currentReport.to ? '-to-' + currentReport.to : '') + '.csv';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  // Discard sensitive DOM and pending responses on every identity change.
  window.addEventListener('geowars:auth-changed', () => { void verifyAccess(); });
  window.addEventListener('pagehide', () => { ++generation; clearAccess(); });
  window.addEventListener('pageshow', event => { if (event.persisted) void verifyAccess(); });
  window.addEventListener('resize', () => { if (currentReport?.daily) renderChart(currentReport); });
  void verifyAccess();
})();
