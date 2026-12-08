/* Signed-in players rank under public aliases; account opt-outs stay private. */
(function (root) {
  'use strict';
  const modes = ['hunt', 'sprint'];
  const profileId = () => root.GeoWarsProfiles?.active()?.id || null;
  const key = (name, owner = profileId()) => name + (owner ? ':player:' + owner : '');
  const read = (name, owner) => {
    try { const data = JSON.parse(root.localStorage.getItem(key(name, owner)) || '[]'); return Array.isArray(data) ? data : []; }
    catch (_) { return []; }
  };
  const write = (name, owner, value) => root.localStorage.setItem(key(name, owner), JSON.stringify(value));
  async function request(method, args, privateRequest = false) {
    try {
      return await root.GeoWarsDB?.leaderboardRequest?.(method, args, privateRequest)
        || { error: "Couldn't load the leaderboard." };
    } catch (_) { return { error: "Couldn't load the leaderboard." }; }
  }
  let preparedRun = null;
  let personalNext = false;
  function beginRun(options) {
    root.GeoWarsGameProgression?.beginRound(options.mode);
    if (preparedRun && preparedRun.owner === profileId() && options.mode === preparedRun.mode && options.level === preparedRun.level && options.region === preparedRun.region) {
      const ready = preparedRun; preparedRun = null; personalNext = false; return ready;
    }
    const personal = personalNext;
    personalNext = false;
    if (!modes.includes(options.mode)) return null;
    const run = {
      id: root.crypto.randomUUID(), owner: profileId(), account: root.GeoWarsDB?.getPlayer?.()?.id || null, mode: options.mode,
      level: options.level || 'adaptive', region: options.region || 'all', finished: false, trackScores: Boolean(root.GeoWarsDB?.isClaimed?.())
    };
    run.progressionTicket = root.GeoWarsGameProgression?.begin?.(run) || Promise.resolve(false);
    run.ticket = Promise.resolve(root.GeoWarsDB?.init?.()).then(async () => {
      if (personal || profileId() !== run.owner || !root.GeoWarsDB?.isClaimed?.()) return false;
      const profile = await request('get_leaderboard_profile', {}, true);
      if (profile.error || !profile.data || profileId() !== run.owner) return false;
      const result = await request('begin_leaderboard_run', {
        run_id: run.id, run_mode: run.mode, run_level: run.level, run_region: run.region
      }, true);
      return !result.error && result.data === run.id;
    }).catch(() => false);
    return run;
  }
  const flushing = new Map();
  async function flush() {
    const owner = profileId();
    if (!root.GeoWarsDB?.isClaimed?.()) return;
    if (flushing.has(owner)) return flushing.get(owner);
    const task = (async () => {
      for (const item of read('geowars-ranked-queue', owner).slice(0, 30)) {
        if (profileId() !== owner) return;
        const remove = () => write('geowars-ranked-queue', owner,
          read('geowars-ranked-queue', owner).filter(entry => entry.id !== item.id));
        if (item.endedAt && Date.now() - item.endedAt > 86400000) { remove(); continue; }
        const result = await request('finish_leaderboard_run', { run_id: item.id, result: item.result }, true);
        if (profileId() !== owner) return;
        if (result.error && !/Invalid run result|Run not found/.test(result.error)) return;
        // Rejected/expired uploads remain in private history, but cannot block
        // every subsequent valid run in this player's queue.
        remove();
      }
    })();
    flushing.set(owner, task);
    try { await task; } catch (_) { /* Keep pending runs when device storage is unavailable. */ }
    finally { flushing.delete(owner); }
  }
  async function finishRun(run, result) {
    if (!run?.trackScores) return;
    if (!run || run.finished) return;
    run.finished = true;
    const saved = { id: run.id, mode: run.mode, level: run.level, region: run.region,
      score: result.score, correct: result.correct, total: result.total,
      duration: Math.max(0, Math.min(60, Math.floor(result.duration))), endedAt: Date.now() };
    if (![saved.score, saved.correct, saved.total, saved.duration].every(Number.isFinite)) return;
    root.GeoWarsGameProgression?.record(run, saved);
    try {
      const history = read('geowars-ranked-history', run.owner);
      if (!history.some(item => item.id === saved.id)) write('geowars-ranked-history', run.owner, [...history, saved].slice(-200));
      if (!await run.ticket) return;
      const queue = read('geowars-ranked-queue', run.owner);
      if (!queue.some(item => item.id === saved.id)) {
        write('geowars-ranked-queue', run.owner, [...queue, { id: saved.id, endedAt: saved.endedAt, result: {
          score: saved.score, correct: saved.correct, total: saved.total, duration: saved.duration
        } }]);
      }
      if (profileId() === run.owner) await flush();
    } catch (_) { /* Main game progress uses its existing independent save path. */ }
  }
  function personalBest(settings) {
    if (!root.GeoWarsDB?.isClaimed?.()) return null;
    const eligible = read('geowars-ranked-history').filter(item => item.duration === 60
      && item.mode === settings.mode && item.level === settings.level && item.region === settings.region);
    return eligible.length ? Math.max(...eligible.map(item => item.score)) : null;
  }
  async function prepareRanked(options = { mode: 'hunt', level: 'explorer', region: 'all' }) {
    if (!modes.includes(options.mode) || !['adaptive','cadet','explorer','earthling','expert'].includes(options.level)) return 'Choose a difficulty to rank.';
    preparedRun = null; personalNext = false;
    const owner = profileId();
    try { await root.GeoWarsDB?.init?.(); } catch (_) { return "Can't connect. Try again or play for a personal score."; }
    if (!root.GeoWarsDB?.isClaimed?.()) return 'Sign in to rank.';
    const profile = await request('get_leaderboard_profile', {}, true);
    if (profile.error) return "Can't connect. Try again or play for a personal score.";
    if (!profile.data) return 'Choose a public nickname in Leaderboard to rank, or play for a personal score.';
    const run = beginRun(options);
    if (!await run.ticket || owner !== profileId()) return "Can't start a ranked run. Try again or play for a personal score.";
    preparedRun = run;
    return null;
  }
  root.GeoWarsLeaderboard = { beginRun, finishRun, flush, personalBest, prepareRanked,
    discardPrepared: () => { preparedRun = null; },
    markPersonalRun: () => { preparedRun = null; personalNext = true; }
  };
  root.addEventListener?.('online', () => { void flush(); });

  function initialize() {
    const byId = id => document.getElementById(id);
    const dialog = byId('leaderboard-dialog');
    if (!dialog) return;
    const form = byId('leaderboard-profile-form');
    const nickname = byId('leaderboard-nickname');
    const status = byId('leaderboard-status');
    const rows = byId('leaderboard-rows');
    const results = dialog.querySelector('.leaderboard-results');
    const rankingHelp = byId('leaderboard-ranking-help');
    const rankingInfo = byId('leaderboard-info');
    const nativeHelpPopover = typeof rankingHelp.showPopover === 'function';
    if (nativeHelpPopover) {
      rankingHelp.hidden = false;
      rankingInfo.setAttribute('popovertarget', rankingHelp.id);
    } else rankingHelp.removeAttribute('popover');
    function rankingHelpOpen() {
      return nativeHelpPopover ? rankingHelp.matches(':popover-open') : !rankingHelp.hidden;
    }
    function positionRankingHelp() {
      const anchor = rankingInfo.getBoundingClientRect();
      const frame = dialog.getBoundingClientRect();
      const inset = 16;
      const width = Math.min(320, frame.width - inset * 2);
      const left = Math.max(frame.left + inset, Math.min(anchor.left, frame.right - inset - width));
      const top = anchor.bottom + 8;
      rankingHelp.style.width = width + 'px';
      rankingHelp.style.position = nativeHelpPopover ? 'fixed' : 'absolute';
      rankingHelp.style.left = (nativeHelpPopover ? left : left - frame.left) + 'px';
      rankingHelp.style.top = (nativeHelpPopover ? top : top - frame.top) + 'px';
      rankingHelp.style.maxHeight = Math.max(100, frame.bottom - inset - top) + 'px';
    }
    function hideRankingHelp(restoreFocus = false) {
      if (nativeHelpPopover && rankingHelpOpen()) rankingHelp.hidePopover();
      if (!nativeHelpPopover) rankingHelp.hidden = true;
      rankingInfo.setAttribute('aria-expanded', 'false');
      if (restoreFocus && dialog.open) rankingInfo.focus({ preventScroll: true });
    }
    rankingInfo.addEventListener('click', () => {
      if (nativeHelpPopover) {
        // Native toggle runs after this click handler. Position first so the
        // very first painted frame uses the anchored popout dimensions.
        if (!rankingHelpOpen()) positionRankingHelp();
        return;
      }
      if (rankingHelpOpen()) hideRankingHelp(true);
      else {
        rankingHelp.hidden = false;
        rankingInfo.setAttribute('aria-expanded', 'true');
        positionRankingHelp();
        byId('leaderboard-help-close').focus({ preventScroll: true });
      }
    });
    rankingHelp.addEventListener('toggle', () => {
      const visible = rankingHelpOpen();
      rankingInfo.setAttribute('aria-expanded', String(visible));
      if (visible) {
        positionRankingHelp();
        byId('leaderboard-help-close').focus({ preventScroll: true });
      }
    });
    byId('leaderboard-help-close').addEventListener('click', () => hideRankingHelp(true));
    dialog.addEventListener('keydown', event => {
      if (event.key === 'Escape' && rankingHelpOpen()) {
        event.preventDefault(); event.stopPropagation(); hideRankingHelp(true);
      }
    }, true);
    if (!nativeHelpPopover) document.addEventListener('pointerdown', event => {
      if (rankingHelpOpen() && !rankingHelp.contains(event.target) && !rankingInfo.contains(event.target)) hideRankingHelp();
    });
    root.addEventListener('resize', () => { if (rankingHelpOpen()) positionRankingHelp(); });

    const period = byId('leaderboard-period');
    const boardGame = byId('leaderboard-game');
    const boardDifficulty = byId('leaderboard-difficulty');
    const boardRegion = byId('leaderboard-region');
    let boardMetric = 'best';
    function gameCount(entry) {
      const label = byId('leaderboard-game-count-template').content.firstElementChild.cloneNode(true);
      label.querySelector('[data-game-count]').textContent = Number(entry.games_played).toLocaleString();
      return label;
    }
    const own = byId('leaderboard-own-rank');
    const save = byId('leaderboard-join');
    const leave = byId('leaderboard-leave');
    const reportOpen = byId('leaderboard-report-open');
    const reportForm = byId('leaderboard-report-form');
    const reportPlayer = byId('leaderboard-report-player');
    const reportSubmit = byId('leaderboard-report-submit');
    let enrolled = null;
    let selectedOwner = null;
    let requestVersion = 0;
    let opener = null;
    let requestNickname = false;
    let nicknameDraftReady = false;
    let playerNicknameVersion = 0;
    const levelNames = { adaptive: 'Auto', cadet: 'Easy', explorer: 'Medium', earthling: 'Hard', expert: 'Expert' };
    const regionNames = { all: 'Worldwide', 'North America': 'Americas' };
    function appendRow(row) {
      const tr = document.createElement('tr');
      if (row.is_you) tr.classList.add('is-you');
      const rank = document.createElement('td');
      const rankBadge = document.createElement('span');
      rankBadge.className = 'leaderboard-rank-badge'; rankBadge.textContent = String(row.rank);
      rank.appendChild(rankBadge);
      if ([1, 2, 3].includes(Number(row.rank))) tr.dataset.rank = String(row.rank);
      const player = document.createElement('td');
      const name = document.createElement('strong'); name.textContent = row.nickname;
      const identity = document.createElement('div'); identity.className = 'leaderboard-player-name';
      const avatar = document.createElement('span');
      avatar.className = 'leaderboard-player-icon';
      avatar.setAttribute('aria-hidden', 'true');
      const chosenIcon = row.is_you ? root.GeoWarsProfiles?.active()?.avatar : row.avatar;
      avatar.textContent = root.GeoWarsProfiles?.avatars.includes(chosenIcon) ? chosenIcon : '\u{1f30d}';
      identity.append(avatar, name);
      if (row.is_you) {
        const badge = document.createElement('span'); badge.className = 'leaderboard-you'; badge.textContent = 'You';
        identity.appendChild(badge);
      }
      const context = document.createElement('small');
      const levelName = levelNames[row.level] || row.level || '';
      const regionName = regionNames[row.region] || row.region || '';
      context.textContent = [boardDifficulty.value === '*' ? levelName : '', boardRegion.value === '*' ? regionName : ''].filter(Boolean).join(' · ');
      player.appendChild(identity);
      if (boardMetric === 'total') player.appendChild(gameCount(row));
      else if (context.textContent) player.appendChild(context);
      const score = document.createElement('td'); score.textContent = Number(row.score).toLocaleString();
      tr.append(rank, player, score);
      rows.appendChild(tr);
    }
    function preview() {
      byId('leaderboard-name-preview').textContent = nickname.value.trim() || (root.EarthlingI18n?.text('Your nickname') || 'Your nickname');
    }
    function suggestNickname() {
      const adjectives = ['Bright','Brave','Calm','Clever','Cosmic','Curious','Gentle','Golden','Happy','Lucky','Nimble','Quiet','Silver','Sunny','Swift'];
      const animals = ['Badger','Dolphin','Falcon','Finch','Fox','Gecko','Heron','Koala','Lemur','Lynx','Otter','Owl','Panda','Puffin','Robin','Seal','Tiger','Turtle'];
      const values = new Uint32Array(3); root.crypto.getRandomValues(values);
      const words = adjectives[values[0] % adjectives.length] + animals[values[1] % animals.length];
      let number = 10 + values[2] % 9990;
      if (words + number === nickname.value) number = 10 + (number - 9) % 9990;
      nickname.value = words + number;
      preview();
    }
    async function refreshPlayerNickname() {
      const version = ++playerNicknameVersion;
      const panel = byId('player-public-nickname');
      const name = byId('player-public-name');
      panel.hidden = !root.GeoWarsDB?.isClaimed?.();
      name.textContent = ''; name.hidden = true;
      if (panel.hidden) return;
      const owner = profileId(), account = root.GeoWarsDB.getPlayer?.()?.id;
      const profile = await request('get_leaderboard_profile', {}, true);
      if (version !== playerNicknameVersion || owner !== profileId() || account !== root.GeoWarsDB.getPlayer?.()?.id || !root.GeoWarsDB.isClaimed()) return;
      name.textContent = !profile.error ? profile.data?.nickname || '' : '';
      name.hidden = !name.textContent;
    }
    async function refresh() {
      const version = ++requestVersion;
      results.style.setProperty('--leaderboard-results-height', Math.max(112, Math.min(320, results.getBoundingClientRect().height)) + 'px');
      results.setAttribute('aria-busy', 'true');
      dialog.dataset.game = boardGame.value;
      dialog.querySelectorAll('[data-board-game]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.boardGame === boardGame.value)));
      dialog.querySelectorAll('[data-board-period]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.boardPeriod === period.value)));
      rows.closest('table').setAttribute('aria-busy', 'true');
      byId('leaderboard-membership').hidden = !root.GeoWarsDB?.isClaimed?.();
      const owner = profileId();
      status.textContent = 'Loading leaderboard…';
      rows.replaceChildren(); own.textContent = '';
      reportForm.hidden = true; reportOpen.disabled = true; reportOpen.hidden = true;
      rows.closest('table').hidden = true;
      byId('leaderboard-refresh').hidden = true;
      reportPlayer.replaceChildren();
      byId('leaderboard-personal-best').textContent = '';
      const pending = read('geowars-ranked-queue').length;
      if (pending) byId('leaderboard-personal-best').textContent += ` ${pending} ${pending === 1 ? 'run waiting' : 'runs waiting'} to sync.`;
      byId('leaderboard-personal-best').hidden = !byId('leaderboard-personal-best').textContent;
      const scoreKind = boardMetric === 'best' ? 'best' : 'total-' + boardGame.value;
      byId('leaderboard-score-unit').textContent = byId('leaderboard-score-labels').content.querySelector('[data-score-kind="' + scoreKind + '"]').textContent;
      byId('leaderboard-best-explanation').hidden = boardMetric !== 'best';
      byId('leaderboard-total-explanation').hidden = boardMetric !== 'total';
      save.disabled = true; leave.disabled = true;
      try { await root.GeoWarsDB?.init?.(); }
      catch (_) {
        if (version === requestVersion) { status.textContent = "Couldn't load the leaderboard."; byId('leaderboard-refresh').hidden = false; results.setAttribute('aria-busy', 'false'); }
        return;
      }
      if (version !== requestVersion || !dialog.open) return;
      const claimed = Boolean(root.GeoWarsDB?.isClaimed?.());
      byId('leaderboard-membership').hidden = !claimed;
      if (!claimed) byId('leaderboard-membership').open = false;
      const [board, profile] = await Promise.all([
        request(boardMetric === 'total' ? 'get_leaderboard_totals' : 'get_leaderboard', { board_mode: boardGame.value, board_level: boardDifficulty.value, board_region: boardRegion.value, board_period: period.value }),
        claimed ? request('get_leaderboard_profile', {}, true) : Promise.resolve({ data: null })
      ]);
      if (version !== requestVersion || !dialog.open) return;
      if (owner !== profileId()) { status.textContent = 'Player changed. Refresh the leaderboard.'; return; }
      enrolled = profile.error ? null : profile.data;
      const choosing = requestNickname && claimed && !profile.error;
      dialog.classList.toggle('is-choosing-nickname', Boolean(choosing));
      if (choosing) hideRankingHelp();
      byId('leaderboard-title').textContent = choosing ? enrolled ? byId('btn-edit-nickname').textContent : 'Choose your nickname' : 'Leaderboard';
      const nameChanged = selectedOwner !== owner;
      if (nameChanged) { nickname.value = ''; nicknameDraftReady = false; }
      selectedOwner = owner;
      if (enrolled) { nickname.value = enrolled.nickname; nicknameDraftReady = true; }
      else if (claimed && !profile.error && !nicknameDraftReady) { suggestNickname(); nicknameDraftReady = true; }
      byId('leaderboard-participation').hidden = !claimed;
      byId('leaderboard-participation').textContent = profile.error ? 'Leaderboard settings unavailable.' : enrolled
        ? `Leaderboard on as ${enrolled.nickname}. Completed scores are public.`
        : 'Choose a public nickname. Your scores stay personal until you confirm.';
      byId('leaderboard-membership-label').textContent = enrolled ? `Playing as ${enrolled.nickname}` : 'Choose your nickname';
      dialog.querySelector('.leaderboard-membership-action').hidden = !enrolled;
      byId('leaderboard-membership').hidden = !claimed || Boolean(profile.error);
      if (claimed && (!enrolled || choosing) && !profile.error) byId('leaderboard-membership').open = true;
      save.textContent = enrolled ? 'Save nickname' : 'Use this name';
      save.disabled = !claimed || Boolean(profile.error);
      leave.hidden = !claimed || !enrolled; leave.disabled = !claimed || Boolean(profile.error);
      leave.textContent = enrolled ? 'Turn off leaderboard' : 'Turn on leaderboard';
      preview();
      if (board.error && !choosing) {
        status.textContent = "Couldn't load the leaderboard.";
        byId('leaderboard-refresh').hidden = false;
        results.setAttribute('aria-busy', 'false');
        return;
      }
      (board.data?.rows || []).forEach(appendRow);
      (board.data?.rows || []).filter(row => !row.is_you).forEach(row => {
        const option = document.createElement('option');
        option.value = row.nickname; option.textContent = row.nickname;
        reportPlayer.appendChild(option);
      });
      reportOpen.disabled = !claimed || !reportPlayer.options.length;
      reportOpen.hidden = reportOpen.disabled;
      rows.closest('table').hidden = !rows.children.length;
      if (board.data?.own_entry && !(board.data.rows || []).some(row => row.is_you)) {
        const entry = board.data.own_entry;
        const identity = document.createElement('span'); identity.textContent = `Your rank: ${entry.rank} · ${entry.nickname}`;
        const score = document.createElement('strong'); score.textContent = Number(entry.score).toLocaleString();
        const unit = document.createElement('span'); unit.className = 'sr-only'; unit.textContent = entry.mode === 'sprint' ? 'points' : 'countries';
        own.append(identity, score, unit);
        if (boardMetric === 'total') own.appendChild(gameCount(entry));
      }
      rows.closest('table').setAttribute('aria-busy', 'false');
      results.setAttribute('aria-busy', 'false');
      status.textContent = choosing || rows.children.length ? '' : 'No scores yet.';
      if (profile.error) { status.textContent += ' Public nickname settings could not be loaded.'; byId('leaderboard-refresh').hidden = false; }
    }
    function open(options) {
      const activeRun = root.GeoWars?.explorer?.getState?.().huntActive;
      const quizRunning = typeof state !== 'undefined' && state && !state.gameOver
        && !byId('game')?.classList.contains('hidden');
      if (activeRun || quizRunning) return;
      requestNickname = Boolean(options?.chooseNickname);
      opener = document.activeElement;
      const menu = byId('atlas-utility-menu');
      if (menu?.open) { menu.open = false; opener = menu.querySelector('summary'); }
      if (!dialog.open) {
        hideRankingHelp();
        byId('leaderboard-membership').open = false;
        dialog.showModal();
        dialog.querySelector('.leaderboard-content').scrollTop = 0;
      }
      void refresh().then(() => {
        if (dialog.open && !byId('leaderboard-membership').hidden) {
          if (!enrolled) save.focus({ preventScroll: true });
          else if (requestNickname) nickname.focus({ preventScroll: true });
        }
      });
    }
    dialog.addEventListener('close', () => { requestVersion++; hideRankingHelp(); opener?.focus({ preventScroll: true }); });
    byId('leaderboard-close').addEventListener('click', () => dialog.close());
    byId('leaderboard-not-now').addEventListener('click', () => dialog.close());
    byId('leaderboard-refresh').addEventListener('click', () => { void flush().then(refresh); });
    [period, boardGame, boardDifficulty, boardRegion].forEach(control => control.addEventListener('change', () => { void refresh(); }));
    dialog.querySelectorAll('[data-board-metric]').forEach(button => button.addEventListener('click', () => {
      if (boardMetric === button.dataset.boardMetric) return;
      boardMetric = button.dataset.boardMetric;
      dialog.querySelectorAll('[data-board-metric]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      void refresh();
    }));
    [['[data-board-game]', boardGame, 'boardGame'], ['[data-board-period]', period, 'boardPeriod']].forEach(([selector, control, property]) => {
      dialog.querySelectorAll(selector).forEach(button => button.addEventListener('click', () => {
        if (control.value === button.dataset[property]) return;
        control.value = button.dataset[property];
        control.dispatchEvent(new Event('change', { bubbles: true }));
      }));
    });
    const promptedOwners = new Set();
    let pendingNicknamePrompt = null;
    function showPendingNickname() {
      const pending = pendingNicknamePrompt;
      if (!pending) return;
      if (pending.owner !== profileId() || pending.account !== root.GeoWarsDB?.getPlayer?.()?.id || !root.GeoWarsDB?.isClaimed?.()) {
        pendingNicknamePrompt = null; return;
      }
      // A sign-in return or a running game takes priority. Offer the optional
      // nickname when the player reaches results or returns to the launcher.
      if (root.GeoWars?.explorer?.getState?.().huntActive || !byId('game')?.classList.contains('hidden') || document.querySelector('dialog[open]')) return;
      pendingNicknamePrompt = null;
      promptedOwners.add(pending.owner);
      root.closePlayerModal?.();
      open({ chooseNickname: true });
    }
    new MutationObserver(showPendingNickname).observe(document.body, { attributes: true, attributeFilter: ['class', 'data-activity'] });
    root.addEventListener('geowars:explorer-mode', showPendingNickname);
    root.addEventListener('geowars:auth-changed', async () => {
      void refreshPlayerNickname();
      if (!root.GeoWarsDB?.isClaimed?.()) { nickname.value = ''; nicknameDraftReady = false; pendingNicknamePrompt = null; }
      byId('leaderboard-membership').hidden = !root.GeoWarsDB?.isClaimed?.();
      if (dialog.open) void refresh();
      else if (root.GeoWarsDB?.isClaimed?.()) {
        const owner = profileId(), account = root.GeoWarsDB.getPlayer?.()?.id;
        const profile = await request('get_leaderboard_profile', {}, true);
        if (!profile.error && !profile.data && owner === profileId() && account === root.GeoWarsDB.getPlayer?.()?.id && root.GeoWarsDB?.isClaimed?.() && !promptedOwners.has(owner)) {
          pendingNicknamePrompt = { owner, account };
          showPendingNickname();
        }
      }
    });
    byId('leaderboard-generate-name').addEventListener('click', () => {
      suggestNickname(); nickname.focus({ preventScroll: true });
    });
    byId('btn-edit-nickname').addEventListener('click', () => {
      root.closePlayerModal?.();
      open({ chooseNickname: true });
    });
    nickname.addEventListener('input', preview);
    reportOpen.addEventListener('click', () => {
      if (selectedOwner !== profileId()) { status.textContent = 'Player changed. Refresh before reporting.'; return; }
      reportForm.hidden = false;
      reportPlayer.focus();
      reportForm.scrollIntoView({ block: 'nearest' });
    });
    byId('leaderboard-report-cancel').addEventListener('click', () => {
      reportForm.hidden = true; reportOpen.focus();
    });
    reportForm.addEventListener('submit', async event => {
      event.preventDefault();
      if (selectedOwner !== profileId()) { status.textContent = 'Player changed. Refresh before reporting.'; return; }
      const version = ++requestVersion; const owner = profileId();
      reportSubmit.disabled = true;
      const result = await request('report_leaderboard_player', {
        reported_nickname: reportPlayer.value, report_reason: byId('leaderboard-report-reason').value
      }, true);
      reportSubmit.disabled = false;
      if (version !== requestVersion || owner !== profileId() || !dialog.open) return;
      if (result.error) { status.textContent = result.error; return; }
      reportForm.hidden = true; reportOpen.focus();
      status.textContent = 'Report recorded for review. The player has not been automatically removed.';
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (selectedOwner !== profileId()) { status.textContent = 'Player changed. Refresh before joining.'; return; }
      if (!/^[A-Za-z0-9_]{3,20}$/.test(nickname.value.trim())) {
        status.textContent = 'Use 3–20 letters, numbers or underscores.'; nickname.focus(); return;
      }
      const version = ++requestVersion;
      save.disabled = true; leave.disabled = true;
      const result = await request('set_leaderboard_profile', { public_nickname: nickname.value.trim(), participate: true }, true);
      if (version !== requestVersion || selectedOwner !== profileId() || !dialog.open) return;
      if (result.error) { status.textContent = result.error; save.disabled = false; leave.disabled = !enrolled; return; }
      await refresh();
      status.textContent = 'Public nickname saved. New completed runs can appear on the leaderboard.';
    });
    leave.addEventListener('click', async () => {
      if (selectedOwner !== profileId()) { status.textContent = 'Player changed. Refresh before leaving.'; return; }
      if (!enrolled) { byId('leaderboard-membership').open = true; nickname.focus(); return; }
      const version = ++requestVersion; const owner = profileId();
      save.disabled = true; leave.disabled = true;
      const result = await request('set_leaderboard_profile', { public_nickname: '', participate: false }, true);
      if (version !== requestVersion || owner !== profileId() || !dialog.open) return;
      if (result.error) { status.textContent = result.error; leave.disabled = false; save.disabled = false; return; }
      nickname.value = ''; nicknameDraftReady = false;
      await refresh();
      status.textContent = 'Leaderboard off. Your personal progress is unchanged.';
    });
    document.querySelectorAll('[data-leaderboard-open]').forEach(button => button.addEventListener('click', open));
    root.GeoWarsLeaderboard.open = open;
    root.GeoWarsLeaderboard.refreshPlayerNickname = refreshPlayerNickname;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, { once: true });
  else initialize();
})(window);
