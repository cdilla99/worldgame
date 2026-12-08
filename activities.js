/* Two activities, each with untimed Practise and timed Play paths. */
(function (root) {
  'use strict';

  function initialize() {
    const atlas = root.GeoWars?.atlas;
    if (!atlas) return;
    const byId = id => document.getElementById(id);
    const body = document.body;
    const phone = root.matchMedia('(max-width: 767px), (max-width: 960px) and (max-height: 500px) and (pointer: coarse)');
    const game = byId('game');
    const context = byId('activity-context');
    const dialog = byId('activity-settings-dialog');
    const setup = byId('atlas-menu-setup-slot');
    const settings = byId('challenge-settings');
    const homeDifficultyValue = byId('home-difficulty-value');
    const homeRegionValue = byId('home-region-value');
    let settingsSnapshot = null;
    let opener = null;
    let frame = 0;
    let pendingPlay = null;
    let rankedIntent = false;
    let personalPlay = false;
    let launchingHunt = false;
    let settingsMode = 'hunt';
    const defaultLevel = () => root.GeoWarsDB?.isClaimed?.() ? 'explorer' : 'cadet';
    const signInIntentKey = 'earthling-game-sign-in';
    let signInIntent = null;
    function clearSignInIntent() {
      signInIntent = null;
      try { root.sessionStorage.removeItem(signInIntentKey); } catch (_) { /* Navigation still works without storage. */ }
    }
    function rememberSignIn(mode, level) {
      signInIntent = { mode, level, region: selectedRegion(), createdAt: Date.now() };
      try { root.sessionStorage.setItem(signInIntentKey, JSON.stringify(signInIntent)); } catch (_) { /* The account dialog remains usable. */ }
    }
    async function restoreSignInIntent() {
      await root.GeoWarsDB?.init?.();
      if (!root.GeoWarsDB?.isClaimed?.()) return;
      let intent = signInIntent;
      try { intent = intent || JSON.parse(root.sessionStorage.getItem(signInIntentKey) || 'null'); } catch (_) { /* Ignore malformed navigation state. */ }
      clearSignInIntent();
      if (!intent || !['hunt', 'sprint'].includes(intent.mode) || !root.GeoWarsDifficulty.listLevels().some(level => level.id === intent.level) ||
          !Number.isFinite(intent.createdAt) || Date.now() - intent.createdAt < 0 || Date.now() - intent.createdAt > 30 * 60 * 1000) return;
      await root.GeoWarsGameProgression.sync();
      home({ announce: false });
      Array.from(setup.querySelectorAll('[data-continent]')).find(button => button.dataset.continent === intent.region)?.click();
      if (root.GeoWars.gameAccess.isLocked(intent.level, intent.mode)) {
        openSettings('difficulty', byId('btn-home-difficulty'), intent.mode);
        byId('game-progression-panel').focus();
      } else {
        setup.querySelector(`[data-level="${intent.level}"]`)?.click();
        rankedIntent = false; personalPlay = false; pendingPlay = intent.mode;
        openSettings('play', byId(intent.mode === 'hunt' ? 'btn-challenge-hunt' : 'btn-challenge-shapes'));
      }
    }
    body.classList.add('activity-navigation');
    // Capture the originating home action before navigation changes the screen.
    // Native keyboard activation also produces a trusted click; hover and script
    // clicks never make sound. Start retains the engine's round-start cue.
    document.addEventListener('click', event => {
      if (!event.isTrusted || document.hidden || body.dataset.activity !== 'home') return;
      const control = event.target.closest?.('button, summary, a[href]');
      if (!control || control.disabled || control.getAttribute('aria-disabled') === 'true') return;
      if (['btn-sound-effects', 'btn-explorer-music', 'btn-activity-start'].includes(control.id)) return;
      if (control.closest('#player-google-button')) return;
      try { root.AudioEngine?.playInterfaceClick?.(); } catch (_) { /* Audio never blocks an action. */ }
    }, true);

    // Relocate the original controls and preview: no duplicate IDs or state.
    byId('activity-shape-preview').append(byId('quiz-preview-art'));
    byId('activity-legacy-controls').append(byId('shape-challenge-panel'));
    byId('activity-settings-slot').append(setup);
    settings.open = true;
    const difficultyGroup = setup.querySelector('[data-level]')?.closest('fieldset');
    const regionGroup = setup.querySelector('[data-continent]')?.closest('fieldset');
    if (difficultyGroup) setup.prepend(difficultyGroup);
    byId('game-utility-region').insertBefore(byId('btn-game-difficulty'), game.querySelector('.game-hud'));

    function selectedLevel() { return setup.querySelector('[data-level].active')?.dataset.level || 'adaptive'; }
    function selectedRegion() { return setup.querySelector('[data-continent].active')?.dataset.continent || 'all'; }
    function quizActive() { return !game.classList.contains('hidden'); }
    function isHidden(element, hidden) { if (element && element.hidden !== hidden) element.hidden = hidden; }
    function text(element, value) { if (element && element.textContent !== value) element.textContent = value; }

    function createReplayDifficulty(id, replayId, defaultLabel) {
      const mode = id === 'hunt-next-difficulty' ? 'hunt' : 'sprint';
      const group = byId(id);
      const replay = byId(replayId);
      const label = replay.querySelector('span') || replay;
      const levels = root.GeoWarsDifficulty.listLevels();
      let shown = false;
      let sourceLevel = null;
      let nextLevel = null;
      const buttons = levels.map(level => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.nextLevel = level.id;
        button.textContent = level.name;
        button.addEventListener('click', () => {
          if (root.GeoWars.gameAccess.isLocked(level.id, mode)) {
            root.GeoWars.gameAccess.request(mode, level.id);
            return;
          }
          nextLevel = level.id; render();
        });
        group.querySelector('.next-difficulty-options').append(button);
        return button;
      });
      function render() {
        buttons.forEach(button => {
          button.setAttribute('aria-pressed', String(button.dataset.nextLevel === nextLevel));
          const locked = root.GeoWars.gameAccess.isLocked(button.dataset.nextLevel, mode);
          button.dataset.gameLocked = String(locked);
          if (locked) button.title = root.GeoWarsDB?.isClaimed?.() ? byId('game-progression-panel').title : byId('quiz-unlock-notice').title;
          else button.removeAttribute('title');
        });
        text(label, nextLevel === sourceLevel ? defaultLabel : 'Play ' + root.GeoWarsDifficulty.getLevelLabel(nextLevel));
      }
      // Keep finished stats attached to their original level. Apply the next
      // selection only at the replay boundary, before the engine starts.
      replay.addEventListener('click', () => {
        if (!group.hidden) setup.querySelector(`[data-level="${nextLevel}"]`)?.click();
      }, { capture: true });
      return function syncReplayDifficulty(visible) {
        isHidden(group, !visible);
        if (visible) {
          if (!shown) group.closest('details').open = false;
          if (!shown || sourceLevel !== selectedLevel()) nextLevel = sourceLevel = selectedLevel();
          buttons.forEach(button => {
            button.disabled = root.GeoWarsDifficulty.buildLevelDeck(button.dataset.nextLevel, root.countryCards || [], selectedRegion()).length === 0;
          });
          render();
        }
        shown = visible;
      };
    }
    const syncQuizReplay = createReplayDifficulty('quiz-next-difficulty', 'btn-again', 'Play again');
    const syncHuntReplay = createReplayDifficulty('hunt-next-difficulty', 'btn-explorer-hunt-again', 'Play again');

    function sync() {
      frame = 0;
      const current = atlas.getState();
      const quiz = quizActive();
      const home = !quiz && current.mode === 'challenge' && current.challengeStage === 'panel';
      const daily = !quiz && current.mode === 'daily';
      const shapes = quiz || (current.mode === 'explore' && current.view === 'shapes');
      const challenge = quiz || (current.mode === 'challenge' && !home);
      body.dataset.activity = home ? 'home' : daily ? 'daily' : `${shapes ? 'shapes' : 'hunt'}-${challenge ? 'challenge' : 'explore'}`;
      const huntActive = !!root.GeoWars.explorer?.getState?.().huntActive;
      body.classList.toggle('mobile-sprint', root.matchMedia('(max-width: 767px), (max-width: 960px) and (max-height: 500px) and (pointer: coarse)').matches &&
        (huntActive || (quiz && state.mode === 'sprint' && !state.gameOver)));
      const globeControls = document.querySelector('.explorer-globe-controls');
      const feedback = byId('explorer-hunt-feedback');
      const globeWrap = document.querySelector('.explorer-globe-wrap');
      if (huntActive && globeControls?.parentElement !== feedback.parentElement) feedback.after(globeControls);
      else if (!huntActive && globeControls?.parentElement !== globeWrap) globeWrap.insertBefore(globeControls, byId('btn-explorer-view-details'));
      const huntResults = current.mode === 'challenge' && current.challengeStage === 'summary';
      const enteringHuntResults = huntResults && !body.classList.contains('has-hunt-results');
      body.classList.toggle('has-hunt-results', huntResults);
      if (enteringHuntResults) root.requestAnimationFrame(() => byId('explorer-hunt-summary-title')?.focus());
      const dailyGame = root.GeoWarsDailyWorldle?.getDailyGame(root.countryCards || []);
      const dailyStatus = byId('activity-daily-status');
      const dailyGuesses = dailyGame?.guesses?.length || 0;
      isHidden(dailyStatus, !dailyGame?.completed && !dailyGuesses);
      if (dailyGame?.completed) {
        const count = dailyGame.guesses.length;
        const result = dailyGame.won ? 'Solved' : 'Completed';
        text(dailyStatus, `${result} · ${count} ${count === 1 ? 'guess' : 'guesses'}`);
        byId('btn-activity-daily').setAttribute('aria-label', `Daily challenge, ${result.toLowerCase()} today in ${count} ${count === 1 ? 'guess' : 'guesses'}. View result`);
      } else if (dailyGuesses) {
        text(dailyStatus, `In progress · ${dailyGuesses} ${dailyGuesses === 1 ? 'guess' : 'guesses'}`);
        byId('btn-activity-daily').setAttribute('aria-label', `Daily challenge, ${dailyGuesses} ${dailyGuesses === 1 ? 'guess' : 'guesses'} made. Continue`);
      } else byId('btn-activity-daily').setAttribute('aria-label', 'Daily challenge');
      // Phone destinations live in the bottom tabs; do not expose a second mode switch.
      isHidden(context, home || quiz || daily || phone.matches || !challenge);
      isHidden(document.querySelector('.activity-home-shortcuts'), phone.matches);
      isHidden(byId('btn-activity-daily'), true); // Daily has one destination in the primary navigation.
      text(byId('activity-section-title'), daily ? 'Daily Puzzle' : challenge ? shapes ? 'Shape Quiz' : 'Country Hunt' : shapes ? 'Shapes' : 'Globe');
      text(byId('activity-section-description'), '');
      isHidden(byId('btn-activity-explore'), daily);
      isHidden(byId('btn-activity-challenge'), daily || challenge);
      isHidden(byId('btn-activity-difficulty'), daily || !challenge);
      byId('btn-activity-explore').setAttribute('aria-pressed', String(!challenge));
      const levelName = root.GeoWarsDifficulty?.getLevelLabel(selectedLevel()) || 'Auto';
      text(byId('hunt-difficulty-label'), 'Find / ' + levelName);
      [byId('btn-game-difficulty'), byId('btn-activity-difficulty')].forEach(button => text(button, 'Difficulty: ' + levelName));
      const homeLevel = selectedLevel();
      const homeRegion = selectedRegion();
      text(homeDifficultyValue, root.GeoWarsDifficulty.getLevelLabel(homeLevel));
      text(homeRegionValue, setup.querySelector(`[data-continent="${homeRegion}"]`)?.textContent.trim() || 'Worldwide');
      syncQuizReplay(!byId('results').classList.contains('hidden') && state.sessionKind === 'standard' && state.mode === 'sprint');
      syncHuntReplay(current.mode === 'challenge' && current.challengeStage === 'summary');
      const quizProgress = byId('quiz-result-progression'), huntProgress = byId('hunt-result-progression');
      isHidden(quizProgress, byId('quiz-next-difficulty').hidden);
      quizProgress.dataset.resultLevel = huntProgress.dataset.resultLevel = selectedLevel();
      root.GeoWarsGameProgression.paint();
    }
    function scheduleSync() { if (!frame) frame = root.requestAnimationFrame(sync); }

    function home(options) {
      options = Object.assign({ opener: document.activeElement }, options);
      root.GeoWars.navigate.showExplorer();
      const opened = atlas.showHome ? atlas.showHome(options) : atlas.showChallenge(options);
      if (opened !== false && options.announce !== false) text(byId('explorer-live'), 'All activities. Explore the globe, learn shapes, or start a game.');
      return opened;
    }
    function explore(view) {
      atlas.showExplore({ view: view === 'shapes' ? 'shapes' : 'globe', focus: true, music: true });
      scheduleSync();
    }
    function startQuiz(mode = 'sprint') {
      // Saved advanced choices fall back to Easy for guests on a fresh launch.
      if (root.GeoWars.gameAccess.isLocked(selectedLevel(), 'sprint')) setup.querySelector(`[data-level="${defaultLevel()}"]`)?.click();
      byId(mode === 'sprint' ? 'btn-sprint' : 'btn-showoff').click();
      byId('btn-start-game').click();
      scheduleSync();
    }
    function startHunt() {
      if (root.GeoWars.gameAccess.isLocked(selectedLevel(), 'hunt')) setup.querySelector(`[data-level="${defaultLevel()}"]`)?.click();
      launchingHunt = true;
      try { byId('btn-challenge-hunt').click(); } finally { launchingHunt = false; }
      scheduleSync();
    }
    function challengeCurrent() {
      if (atlas.getState().view === 'shapes') startQuiz();
      else startHunt();
    }

    function openSettings(section = 'difficulty', trigger = document.activeElement, modeOverride = null) {
      if (dialog.open) return;
      opener = trigger;
      settingsMode = modeOverride || pendingPlay || (quizActive() || atlas.getState().view === 'shapes' ? 'sprint' : 'hunt');
      dialog.dataset.gameMode = settingsMode;
      byId('progression-game').value = settingsMode;
      byId('progression-game-picker').hidden = Boolean(modeOverride || pendingPlay || quizActive() || root.GeoWars.explorer?.getState?.().huntActive);
      byId('game-progression-panel').dataset.gameProgression = settingsMode;
      root.GeoWarsGameProgression.paint();
      if (!quizActive() && !root.GeoWars.explorer?.getState?.().huntActive && root.GeoWars.gameAccess.isLocked(selectedLevel(), settingsMode)) {
        setup.querySelector(`[data-level="${defaultLevel()}"]`)?.click();
      }
      settingsSnapshot = {
        level: selectedLevel(), region: selectedRegion(), quiz: quizActive(),
        hunt: atlas.getState().mode === 'challenge' && atlas.getState().challengeStage !== 'panel',
        timed: typeof state !== 'undefined' && state.mode === 'sprint' && !state.gameOver
      };
      if (settingsSnapshot.quiz && settingsSnapshot.timed) root.clearInterval(state.timer);
      if (settingsSnapshot.hunt) root.GeoWars.explorer.pauseHunt?.('settings');
      settings.open = true;
      dialog.dataset.section = section;
      difficultyGroup.hidden = section === 'region';
      regionGroup.hidden = section === 'difficulty';
      text(byId('activity-settings-title'), section === 'region' ? 'Region' : !byId('progression-game-picker').hidden ? 'Difficulty' : settingsMode === 'hunt' ? 'Country Hunt' : 'Shape Quiz');
      byId('btn-close-activity-settings').setAttribute('aria-label', `Close ${section} settings`);
      text(byId('activity-settings-description'), settingsSnapshot.quiz || settingsSnapshot.hunt ? 'Changing this starts a new game.' : '');
      setup.querySelectorAll('[data-continent]').forEach(button => {
        button.disabled = root.GeoWarsDifficulty.buildLevelDeck(selectedLevel(), root.countryCards || [], button.dataset.continent).length === 0;
      });
      dialog.dataset.gameAccess = 'true';
      refreshGameAccess();
      dialog.showModal();
      isHidden(byId('activity-play-fields'), section !== 'play');
      isHidden(byId('activity-play-options'), section !== 'play');
      isHidden(byId('play-personal-best'), true);
      isHidden(byId('btn-activity-start'), section !== 'play');
      isHidden(byId('btn-activity-personal'), true);
      if (section !== 'play') rankedIntent = false;
      if (section === 'play') {
        text(byId('activity-settings-title'), pendingPlay === 'hunt' ? 'Country Hunt' : 'Shape Quiz');
        byId('btn-close-activity-settings').setAttribute('aria-label', 'Close game setup');
        refreshPlayFields();
        byId('activity-settings-title').focus();
      } else setup.querySelector(section === 'region' ? '[data-continent].active' : '[data-level].active')?.focus();
    }
    function closeSettings(apply) {
      if (!dialog.open || !settingsSnapshot) return;
      if (apply && root.GeoWarsDifficulty?.buildLevelDeck(selectedLevel(), root.countryCards || [], selectedRegion()).length === 0) {
        text(byId('activity-settings-description'), 'No countries. Change difficulty or region.');
        return;
      }
      const previous = settingsSnapshot;
      const nextGame = pendingPlay;
      pendingPlay = null;
      settingsSnapshot = null;
      dialog.close();
      delete dialog.dataset.gameAccess;
      if (apply && nextGame) nextGame === 'hunt' ? startHunt() : startQuiz();
      else if (apply && previous.quiz) startQuiz(typeof state !== 'undefined' ? state.mode : 'sprint');
      else if (apply && previous.hunt) startHunt();
      else {
        if (previous.quiz && previous.timed && !state.gameOver && state.timeLeft > 0) root.resumeTimer();
        if (previous.hunt) root.GeoWars.explorer.resumeHunt?.('settings');
      }
      if (!apply || !nextGame) opener?.focus({ preventScroll: true });
      scheduleSync();
    }

    function refreshGameAccess() {
      isHidden(byId('quiz-unlock-notice'), Boolean(root.GeoWarsDB?.isClaimed?.()));
      setup.querySelectorAll('[data-level]').forEach(button => {
        const locked = root.GeoWars.gameAccess.isLocked(button.dataset.level, settingsMode);
        button.dataset.gameLocked = String(locked);
        if (locked) button.setAttribute('title', root.GeoWarsDB?.isClaimed?.() ? byId('game-progression-panel').title : byId('quiz-unlock-notice').title);
        else button.removeAttribute('title');
      });
    }
    byId('progression-game').addEventListener('change', () => {
      settingsMode = byId('progression-game').value;
      dialog.dataset.gameMode = settingsMode;
      if (dialog.dataset.section === 'difficulty') text(byId('activity-settings-title'), !byId('progression-game-picker').hidden ? 'Difficulty' : settingsMode === 'hunt' ? 'Country Hunt' : 'Shape Quiz');
      byId('game-progression-panel').dataset.gameProgression = settingsMode;
      if (root.GeoWars.gameAccess.isLocked(selectedLevel(), settingsMode)) setup.querySelector(`[data-level="${defaultLevel()}"]`)?.click();
      refreshGameAccess(); root.GeoWarsGameProgression.paint();
    });
    root.addEventListener('geowars:progression-changed', () => {
      refreshGameAccess();
      if (dialog.open && pendingPlay) refreshPlayFields();
      scheduleSync();
    });
    byId('btn-quiz-unlock').addEventListener('click', () => root.GeoWars.gameAccess.signIn(settingsMode, 'explorer'));
    root.addEventListener('geowars:auth-changed', () => {
      refreshGameAccess();
      if (dialog.open && pendingPlay) refreshPlayFields();
      scheduleSync();
    });

    function refreshPlayFields() {
      if (rankedIntent && selectedRegion() !== 'all') rankedIntent = false;
      const best = root.GeoWarsLeaderboard?.personalBest({ mode: pendingPlay, level: selectedLevel(), region: selectedRegion() });
      isHidden(byId('play-personal-best'), !Number.isFinite(best) || best <= 0);
      text(byId('play-personal-best'), `Your best: ${best} ${pendingPlay === 'hunt' ? 'countries' : 'points'}`);
      byId('play-difficulty').value = selectedLevel();
      Array.from(byId('play-difficulty').options).forEach(option => {
        option.disabled = root.GeoWars.gameAccess.isLocked(option.value, pendingPlay || settingsMode);
      });
      byId('play-region').value = selectedRegion();
      Array.from(byId('play-region').options).forEach(option => {
        option.disabled = root.GeoWarsDifficulty.buildLevelDeck(selectedLevel(), root.countryCards || [], option.value).length === 0;
      });
      const empty = root.GeoWarsDifficulty.buildLevelDeck(selectedLevel(), root.countryCards || [], selectedRegion()).length === 0;
      byId('btn-activity-start').disabled = empty;
      isHidden(byId('btn-activity-personal'), !rankedIntent);
      const gameLabel = pendingPlay === 'hunt' ? 'Hunt' : 'Quiz';
      text(byId('btn-activity-start'), rankedIntent ? `Start Ranked ${gameLabel}` : `Start ${gameLabel}`);
      text(byId('activity-settings-title'), rankedIntent ? 'Ranked challenge' : pendingPlay === 'hunt' ? 'Country Hunt' : 'Shape Quiz');
      text(byId('activity-settings-description'), empty ? 'No countries. Change difficulty or region.' : (rankedIntent ? 'Finish this run to submit your score. Connection checked when you start.' : ''));
    }
    function openRankedChallenge(options, trigger = document.activeElement) {
      if (['hunt', 'sprint'].includes(options.mode) && root.GeoWars.gameAccess.isLocked(options.level, options.mode)) {
        root.GeoWars.gameAccess.request(options.mode, options.level);
        return;
      }
      if (!['hunt', 'sprint'].includes(options.mode) || home({ opener: trigger }) === false) return;
      pendingPlay = options.mode;
      rankedIntent = true;
      personalPlay = false;
      [['play-difficulty', options.level], ['play-region', options.region]].forEach(([id, value]) => {
        const control = byId(id);
        control.value = value;
        control.dispatchEvent(new Event('change', { bubbles: true }));
      });
      openSettings('play', trigger);
    }
    [['play-difficulty', '[data-level]', 'level'], ['play-region', '[data-continent]', 'continent']].forEach(([id, selector, key]) => {
      const select = byId(id);
      setup.querySelectorAll(selector).forEach(button => {
        const option = document.createElement('option'); option.value = button.dataset[key];
        option.textContent = key === 'level' ? root.GeoWarsDifficulty.getLevelLabel(option.value) : button.textContent.trim();
        select.append(option);
      });
      select.addEventListener('change', () => {
        Array.from(setup.querySelectorAll(selector)).find(button => button.dataset[key] === select.value)?.click();
        refreshPlayFields(); scheduleSync();
      });
    });
    [['btn-challenge-hunt', 'hunt'], ['btn-challenge-shapes', 'sprint']].forEach(([id, mode]) => {
      byId(id).addEventListener('click', event => {
        if (launchingHunt || body.dataset.activity !== 'home') return;
        event.preventDefault(); event.stopImmediatePropagation();
        if (dialog.open) return;
        if (root.matchMedia('(max-width: 767px), (max-width: 960px) and (max-height: 500px) and (pointer: coarse)').matches) {
          root.GeoWarsLeaderboard?.discardPrepared();
          mode === 'hunt' ? startHunt() : startQuiz();
          return;
        }
        rankedIntent = false; personalPlay = false; pendingPlay = mode; openSettings('play', event.currentTarget);
      }, { capture: true });
    });
    byId('btn-activity-personal').addEventListener('click', () => { rankedIntent = false; personalPlay = true; refreshPlayFields(); });
    dialog.addEventListener('ranked-setup', () => { rankedIntent = true; refreshPlayFields(); });
    byId('btn-activity-start').addEventListener('click', async () => {
      if (rankedIntent) {
        const snapshot = settingsSnapshot;
        const start = byId('btn-activity-start'); start.disabled = true;
        text(byId('activity-settings-description'), 'Checking leaderboard connection...');
        const error = await root.GeoWarsLeaderboard.prepareRanked({ mode: pendingPlay, level: selectedLevel(), region: selectedRegion() });
        if (!dialog.open || settingsSnapshot !== snapshot || !rankedIntent) { root.GeoWarsLeaderboard.discardPrepared(); return; }
        start.disabled = false;
        if (error) { text(byId('activity-settings-description'), error); return; }
      } else if (personalPlay) root.GeoWarsLeaderboard?.markPersonalRun();
      else root.GeoWarsLeaderboard?.discardPrepared();
      closeSettings(true);
    });
    byId('btn-explore-hunt').addEventListener('click', () => explore('globe'));
    byId('btn-explore-shapes').addEventListener('click', () => explore('shapes'));
    byId('btn-challenge-shapes').addEventListener('click', () => startQuiz());
    byId('btn-challenge-hunt').addEventListener('click', scheduleSync);
    byId('btn-activity-home').addEventListener('click', () => home({ focus: true }));
    byId('btn-explorer-home').addEventListener('click', event => {
      // The shared brand always opens the launcher through the hunt exit guard.
      event.preventDefault(); event.stopImmediatePropagation();
      home({ focus: true, opener: event.currentTarget });
    }, { capture: true });
    byId('btn-activity-daily').addEventListener('click', () => atlas.openDailyPuzzle());
    byId('btn-activity-explore').addEventListener('click', () => explore(atlas.getState().view));
    byId('btn-activity-challenge').addEventListener('click', challengeCurrent);
    ['btn-game-difficulty', 'btn-activity-difficulty', 'btn-home-difficulty'].forEach(id => {
      byId(id).addEventListener('click', event => openSettings('difficulty', event.currentTarget));
    });
    byId('btn-home-region').addEventListener('click', event => openSettings('region', event.currentTarget));
    byId('btn-close-activity-settings').addEventListener('click', () => closeSettings(false));
    setup.addEventListener('click', event => {
      const button = event.target.closest('[data-level], [data-continent]');
      if (!dialog.open || !button || button.disabled || !settingsSnapshot) return;
      if (pendingPlay) return;
      const changed = selectedLevel() !== settingsSnapshot.level || selectedRegion() !== settingsSnapshot.region;
      closeSettings(changed);
    });
    let backdropPressed = false;
    function outsideDialog(event) {
      const box = dialog.getBoundingClientRect();
      return event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom);
    }
    dialog.addEventListener('pointerdown', event => { backdropPressed = outsideDialog(event); });
    dialog.addEventListener('click', event => {
      if (backdropPressed && outsideDialog(event)) closeSettings(false);
      backdropPressed = false;
    });
    dialog.addEventListener('cancel', event => { event.preventDefault(); closeSettings(false); });
    byId('btn-header-google').addEventListener('click', event => root.openPlayerModal(event));
    byId('btn-explorer-hunt-exit').addEventListener('click', event => {
      if (!body.classList.contains('mobile-sprint')) return;
      event.preventDefault(); event.stopImmediatePropagation();
      atlas.showHome({ opener: event.currentTarget });
    }, { capture: true });
    root.addEventListener('focus', scheduleSync);
    phone.addEventListener('change', scheduleSync);
    root.addEventListener('storage', scheduleSync);
    document.addEventListener('visibilitychange', scheduleSync);
    function refreshAfterMidnight() {
      const nextDay = new Date();
      nextDay.setHours(24, 0, 0, 0);
      root.setTimeout(() => { scheduleSync(); refreshAfterMidnight(); }, Math.max(1, nextDay.getTime() - Date.now()));
    }
    refreshAfterMidnight();
    new MutationObserver(scheduleSync).observe(body, { subtree: true, attributes: true, attributeFilter: ['class', 'data-atlas-mode', 'data-atlas-view'] });
    root.GeoWars.activities = Object.freeze({
      home, explore, startQuiz, startHunt, openSettings, openRankedChallenge,
      rememberSignIn, clearSignInIntent,
      playEarned(mode, level) {
        if (root.GeoWars.gameAccess.isLocked(level, mode)) { root.GeoWars.gameAccess.request(mode, level); return; }
        const group = byId(mode === 'hunt' ? 'hunt-next-difficulty' : 'quiz-next-difficulty');
        if (group.hidden) return;
        group.querySelector(`[data-next-level="${level}"]`)?.click();
        byId(mode === 'hunt' ? 'btn-explorer-hunt-again' : 'btn-again').click();
      },
      getHuntOptions: () => ({ level: selectedLevel(), continent: selectedRegion() })
    });
    try {
      if (!localStorage.getItem('earthling-quiz-preferences')) setup.querySelector(root.GeoWarsDB?.isClaimed?.() ? '[data-level="adaptive"]' : '[data-level="cadet"]')?.click();
    } catch (_) { /* Defaults remain playable if browser storage is blocked. */ }
    if (root.location.hash === '#daily') atlas.openDailyPuzzle();
    else atlas.showExplore({ view: 'globe', focus: false, announce: false });
    sync();
    root.renderPlayerContext?.();
    void restoreSignInIntent();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, { once: true });
  else initialize();
})(window);
