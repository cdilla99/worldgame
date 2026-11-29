/* Phone layout enhancements. Existing controllers continue to own game state. */
(function (root) {
  'use strict';

  function initializeMobileExperience() {
    const phone = root.matchMedia('(max-width: 767px), (max-width: 960px) and (max-height: 500px) and (pointer: coarse)');
    const panel = document.querySelector('.explorer-info-panel');
    const card = document.getElementById('explorer-country-card');
    const toggle = document.getElementById('country-sheet-toggle');
    const label = document.getElementById('country-sheet-label');
    const placeDetails = document.getElementById('explorer-more-details');
    const focusPlace = document.getElementById('btn-explorer-focus-country');
    const countryIdentity = card?.querySelector('.explorer-country-identity');
    const sheetActions = document.createElement('div');
    sheetActions.className = 'country-sheet-actions';
    const setup = document.getElementById('atlas-menu-setup-slot');
    const quiz = document.getElementById('shape-challenge-panel');
    const start = document.getElementById('btn-start-game');
    const settings = document.getElementById('challenge-settings');
    const difficulty = settings?.querySelector('fieldset');
    const settingsTitle = settings?.querySelector('.game-setup-title');
    const playerMenu = document.getElementById('atlas-utility-menu');
    const appSettings = document.getElementById('app-settings');
    const languagePicker = document.getElementById('header-language');
    const playerButton = playerMenu?.querySelector('summary');
    const playerPanel = document.getElementById('atlas-utility-panel');
    const playerBackdrop = document.getElementById('player-menu-backdrop');
    function closePlayerMenu() {
      if (playerMenu) playerMenu.open = false;
      syncPlayerMenu();
      playerButton?.focus({ preventScroll: true });
    }
    function syncPlayerMenu() {
      const modal = Boolean(phone.matches && playerMenu?.open);
      document.body.classList.toggle('player-sheet-open', modal);
      if (playerBackdrop) playerBackdrop.hidden = !modal;
      if (modal) {
        const anchor = playerButton.getBoundingClientRect();
        playerPanel?.style.setProperty('--player-menu-top', `${Math.max(8, anchor.bottom + 8)}px`);
        playerPanel?.style.setProperty('--player-menu-right', `${Math.max(12, root.innerWidth - anchor.right)}px`);
        playerPanel?.setAttribute('role', 'dialog');
        playerPanel?.setAttribute('aria-modal', 'true');
        if (!playerPanel?.contains(document.activeElement)) {
          document.getElementById('btn-close-player-panel')?.focus({ preventScroll: true });
        }
      } else {
        playerPanel?.removeAttribute('role');
        playerPanel?.removeAttribute('aria-modal');
      }
    }
    playerMenu?.addEventListener('toggle', syncPlayerMenu);
    phone.addEventListener('change', syncPlayerMenu);
    root.addEventListener('resize', () => { if (playerMenu?.open) syncPlayerMenu(); });
    document.getElementById('btn-close-player-panel')?.addEventListener('click', closePlayerMenu);
    playerBackdrop?.addEventListener('click', closePlayerMenu);
    let expanded = false;
    let lastMode = '';
    let dragStart = null;
    let dragClickUntil = 0;
    const nav = document.querySelector('.atlas-primary-nav');
    const header = document.querySelector('.atlas-header');
    const brand = header?.querySelector('.explorer-brand');
    brand?.classList.add('app-brand');
    const gameUtility = document.querySelector('#game .game-utility');
    const gameStage = document.getElementById('game-stage-region');
    const gameHeading = gameStage?.querySelector('.game-card-heading');
    function syncQuizHeading() {
      if (!gameHeading || !gameUtility || !gameStage) return;
      const inToolbar = phone.matches && document.body.classList.contains('mobile-sprint');
      if (inToolbar && gameHeading.parentElement !== gameUtility) gameUtility.insertBefore(gameHeading, gameUtility.querySelector('.game-hud'));
      else if (!inToolbar && gameHeading.parentElement !== gameStage) gameStage.insertBefore(gameHeading, document.getElementById('silhouette-box'));
    }
    const search = document.querySelector('.explorer-search');
    const searchInput = document.getElementById('explorer-country-search');
    const searchInputWrap = searchInput?.closest('.explorer-search-input-wrap');
    const searchToggle = document.createElement('button');
    searchToggle.type = 'button'; searchToggle.className = 'mobile-search-toggle';
    const searchIcon = search?.querySelector('.explorer-search-icon')?.cloneNode(true);
    if (searchIcon) { searchIcon.classList.remove('explorer-search-icon'); searchIcon.classList.add('mobile-search-icon'); searchToggle.append(searchIcon); }
    const searchToggleLabel = document.createElement('span');
    searchToggleLabel.textContent = 'Search';
    searchToggle.append(searchToggleLabel);
    searchToggle.setAttribute('aria-label', 'Search');
    searchToggle.setAttribute('aria-controls', 'explorer-country-search');
    searchToggle.setAttribute('aria-expanded', 'false');
    searchToggle.hidden = true;
    search?.prepend(searchToggle);
    function closeSearch() {
      const wasOpen = search?.classList.contains('is-search-open');
      search?.classList.remove('is-search-open');
      document.body.classList.remove('is-globe-search-open');
      searchToggle.setAttribute('aria-expanded', 'false');
      searchToggle.setAttribute('aria-label', 'Search');
      searchToggleLabel.textContent = 'Search';
      if (searchInputWrap) searchInputWrap.hidden = phone.matches;
      if (wasOpen) {
        root.GeoWars?.explorer?.dismissSearch?.();
        if (document.activeElement === searchInput) searchInput.blur();
      }
    }
    searchToggle.addEventListener('click', () => {
      const open = !search.classList.contains('is-search-open');
      if (!open) { closeSearch(); searchToggle.focus(); return; }
      search.classList.add('is-search-open');
      document.body.classList.add('is-globe-search-open');
      if (searchInputWrap) searchInputWrap.hidden = false;
      searchToggle.setAttribute('aria-expanded', 'true');
      searchToggle.setAttribute('aria-label', 'Close search');
      searchToggleLabel.textContent = 'Close';
      searchInput?.focus({ preventScroll: true });
    });
    search?.addEventListener('keydown', event => {
      if (event.key === 'Escape' && phone.matches && search.classList.contains('is-search-open')) {
        event.preventDefault();
        closeSearch();
        searchToggle.focus({ preventScroll: true });
      }
    });
    document.addEventListener('pointerdown', event => {
      if (phone.matches && search?.classList.contains('is-search-open') && !search.contains(event.target)) closeSearch();
    });
    const filters = document.querySelector('.explorer-place-filters');
    const peek = document.createElement('dl');
    peek.className = 'country-sheet-peek';
    const capitalRow = document.createElement('dl');
    capitalRow.className = 'country-peek-capital';
    const capitalLabel = document.createElement('dt');
    capitalLabel.textContent = 'Capital';
    const capitalValue = document.createElement('dd');
    capitalRow.append(capitalLabel, capitalValue);
    const cokeRow = document.createElement('div');
    cokeRow.className = 'country-peek-coke';
    const cokeLabel = document.createElement('dt');
    cokeLabel.textContent = 'Cola · 330 ml';
    const cokeValue = document.createElement('dd');
    const cokePrice = document.createElement('strong');
    const cokeCurrency = document.createElement('small');
    cokeCurrency.textContent = 'USD';
    cokeValue.append(cokePrice, cokeCurrency);
    cokeRow.append(cokeLabel, cokeValue);
    const bigMacRow = document.createElement('div');
    bigMacRow.className = 'country-peek-big-mac';
    const bigMacLabel = document.createElement('dt');
    bigMacLabel.textContent = 'Big Mac';
    const bigMacValue = document.createElement('dd');
    const bigMacPrice = document.createElement('strong');
    const bigMacCurrency = document.createElement('small');
    bigMacCurrency.textContent = 'USD';
    bigMacValue.append(bigMacPrice, bigMacCurrency);
    bigMacRow.append(bigMacLabel, bigMacValue);
    const headerMeta = document.createElement('div');
    headerMeta.className = 'country-peek-meta';
    const populationIndicator = document.createElement('span');
    populationIndicator.className = 'country-peek-population';
    populationIndicator.setAttribute('role', 'img');
    const populationIcon = document.getElementById('explorer-population-icon')?.cloneNode(true);
    if (populationIcon) {
      populationIcon.removeAttribute('id');
      populationIcon.setAttribute('class', 'country-peek-population-icon');
      populationIndicator.append(populationIcon);
    }
    headerMeta.append(capitalRow, populationIndicator);
    countryIdentity?.append(headerMeta);
    peek.append(cokeRow, bigMacRow);
    card?.querySelector('.explorer-country-identity')?.after(peek);
    const closeSheet = document.createElement('button');
    closeSheet.type = 'button';
    closeSheet.className = 'country-sheet-close';
    closeSheet.textContent = '×';
    closeSheet.setAttribute('aria-label', 'Dismiss place details');
    card?.append(closeSheet);
    function dismissSheet() {
      expandSheet(false);
      panel?.classList.add('is-dismissed');
      document.getElementById('explorer-globe-canvas')?.focus({ preventScroll: true });
    }
    closeSheet.addEventListener('click', dismissSheet);
    function syncPeek() {
      const capital = document.getElementById('explorer-country-capital')?.textContent || 'Data unavailable';
      headerMeta.hidden = Boolean(document.getElementById('explorer-country-capital')?.parentElement?.hidden);
      const economy = document.getElementById('explorer-economics-callout');
      const coke = document.getElementById('explorer-economics-coke')?.textContent || 'Data unavailable';
      const showCoke = Boolean(economy && !economy.classList.contains('hidden'));
      const bigMac = document.getElementById('explorer-economics-big-mac')?.textContent || '';
      bigMacRow.hidden = !showCoke || !/\$\d/.test(bigMac);
      if (bigMacPrice.textContent !== bigMac) bigMacPrice.textContent = bigMac;
      const population = document.getElementById('explorer-country-population');
      const tier = population?.dataset.populationTier;
      populationIndicator.hidden = !['1', '2', '3', '4'].includes(tier);
      const populationLabel = 'Population size: ' + ({1:'small',2:'medium',3:'large',4:'very large'}[tier] || 'unavailable');
      populationIndicator.setAttribute('aria-label', populationLabel);
      populationIndicator.title = populationLabel;
      const sourceSymbol = document.querySelector('#explorer-population-icon use')?.getAttribute('href');
      const peekSymbol = populationIcon?.querySelector('use');
      if (sourceSymbol && peekSymbol?.getAttribute('href') !== sourceSymbol) peekSymbol?.setAttribute('href', sourceSymbol);
      if (capitalValue.textContent !== capital) capitalValue.textContent = capital;
      if (cokeRow.hidden === showCoke) cokeRow.hidden = !showCoke;
      if (cokePrice.textContent !== coke) cokePrice.textContent = coke;
      cokeCurrency.hidden = !/\d/.test(coke);
      cokeRow.classList.toggle('is-unavailable', !/\d/.test(coke));
    }
    new MutationObserver(syncPeek).observe(card, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'] });
    if (root.ResizeObserver && panel) new root.ResizeObserver(() => {
      if (phone.matches && !expanded && panel.classList.contains('is-country-sheet') && !panel.classList.contains('is-dismissed')) {
        const height = panel.getBoundingClientRect().height;
        if (height) document.body.style.setProperty('--country-peek-height', `${height}px`);
      }
    }).observe(panel);
    function syncSurface() {
      const activity = document.body.dataset.activity;
      syncQuizHeading();
      if (!phone.matches || activity !== 'hunt-explore') closeSearch();
      // Own visibility as state, rather than depending on competing legacy CSS.
      searchToggle.hidden = !phone.matches;
      if (filters) filters.hidden = false;
      if (searchInputWrap) searchInputWrap.hidden = phone.matches && !search?.classList.contains('is-search-open');
      const guestLabel = playerMenu?.querySelector('.player-menu-guest');
      if (guestLabel) guestLabel.hidden = phone.matches || playerMenu.dataset.signedIn === 'true';
      const playerIdentity = playerMenu?.querySelector('.player-menu-identity');
      if (playerIdentity) playerIdentity.hidden = phone.matches || playerMenu.dataset.signedIn !== 'true';
      const homeSettings = document.getElementById('activity-home-settings');
      if (homeSettings) homeSettings.hidden = !(phone.matches && activity === 'home');
      document.body.classList.toggle('mobile-globe', phone.matches && ['hunt-explore', 'hunt-challenge'].includes(activity) && !document.body.classList.contains('has-hunt-results'));
      document.body.classList.toggle('mobile-exploring', phone.matches && ['hunt-explore', 'shapes-explore'].includes(activity));
      if (phone.matches) {
        if (brand && brand.parentElement !== document.body) document.body.append(brand);
        if (brand) { brand.hidden = !document.getElementById('game')?.classList.contains('hidden'); brand.classList.toggle('is-standalone-brand', false); }
        if (nav && nav.parentElement !== document.body) document.body.append(nav);
        if (playerMenu && playerMenu.parentElement !== document.body) document.body.append(playerMenu);
        if (appSettings && appSettings.parentElement !== document.body) document.body.append(appSettings);
        if (languagePicker && languagePicker.parentElement !== document.body) document.body.append(languagePicker);
        const activeTab = activity === 'daily' ? 'btn-open-worldle'
          : ['hunt-explore', 'shapes-explore'].includes(activity) ? 'btn-mode-explore' : 'btn-mode-challenge';
        nav?.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button.id === activeTab)));
      } else if (header) {
        const resultsVisible = !document.getElementById('results')?.classList.contains('hidden');
        if (brand) {
          brand.hidden = false;
          brand.classList.toggle('is-standalone-brand', resultsVisible);
          if (resultsVisible && brand.parentElement !== document.querySelector('.app')) document.querySelector('.app')?.prepend(brand);
          else if (!resultsVisible && brand.parentElement !== header) header.prepend(brand);
        }
        if (nav && nav.parentElement !== header) header.insertBefore(nav, document.getElementById('btn-header-google'));
        if (playerMenu && playerMenu.parentElement !== header) header.append(playerMenu);
        if (appSettings && appSettings.parentElement !== header) header.append(appSettings);
        if (languagePicker && languagePicker.parentElement !== header) header.append(languagePicker);
      }
      sync();
      syncKeyboard();
    }
    new MutationObserver(syncSurface).observe(document.body, { attributes: true, attributeFilter: ['data-activity', 'data-atlas-mode', 'data-atlas-view'] });

    function expandSheet(value) {
      expanded = Boolean(value);
      panel?.classList.toggle('is-expanded', expanded);
      const showingDetails = phone.matches && expanded && panel?.classList.contains('is-country-sheet');
      document.body.classList.toggle('country-details-expanded', Boolean(showingDetails));
      if (playerMenu) {
        playerMenu.inert = Boolean(showingDetails);
        if (showingDetails && playerMenu.open) playerMenu.open = false;
      }
      toggle?.setAttribute('aria-expanded', String(expanded));
      if (label) label.textContent = expanded ? 'See less' : 'See more';
      // Desktop owns its native accordion; phone sheet resets must not close it.
      if (placeDetails && phone.matches) placeDetails.open = expanded;
      if (!expanded && panel) panel.scrollTop = 0;
    }

    function sync() {
      const mode = document.body.dataset.atlasMode;
      const view = document.body.dataset.atlasView;
      const eligible = phone.matches && mode === 'explore' && ['globe', 'shapes'].includes(view)
        && card && !card.classList.contains('hidden');
      panel?.classList.toggle('is-country-sheet', Boolean(eligible));
      if (lastMode !== `${mode}:${view}` || !eligible) expandSheet(false);
      else if (placeDetails && expanded !== placeDetails.open) expandSheet(placeDetails.open);
      lastMode = `${mode}:${view}`;
    }

    function syncLayout() {
      // Move the original controls; no parallel state or duplicate element IDs.
      syncQuizHeading();
      if (card && toggle && focusPlace && countryIdentity && placeDetails) {
        if (phone.matches) {
          card.insertBefore(sheetActions, placeDetails);
          sheetActions.append(toggle, focusPlace);
        } else {
          countryIdentity.append(focusPlace);
          card.insertBefore(toggle, placeDetails);
          sheetActions.remove();
        }
      }
      if (quiz && setup && start && !document.body.classList.contains('activity-navigation')) {
        quiz.insertBefore(setup, start);
        if (difficulty) setup.insertBefore(difficulty, setup.querySelector('.game-setup-wrap'));
        if (settings) settings.open = false;
        if (settingsTitle) settingsTitle.textContent = 'Choose a region';
      }
      const playButton = document.getElementById('btn-mode-challenge');
      playButton?.setAttribute('aria-label', 'Play, Country Hunt and Shape Quiz');
      const dailyButton = document.getElementById('btn-open-worldle');
      dailyButton?.setAttribute('aria-label', phone.matches ? 'Daily, identify the mystery country' : 'Daily Puzzle, identify the mystery country');
      const timedLabel = document.querySelector('#btn-sprint .mode-title');
      if (timedLabel) timedLabel.textContent = phone.matches ? 'Timed' : 'Sprint';
      sync();
    }

    toggle?.addEventListener('click', event => {
      if (event.detail === 0 || Date.now() > dragClickUntil) expandSheet(!expanded);
    });
    toggle?.addEventListener('pointerdown', event => {
      dragStart = event.clientY;
      toggle.setPointerCapture(event.pointerId);
    });
    toggle?.addEventListener('pointerup', event => {
      if (panel) panel.style.transform = '';
      if (dragStart === null) return;
      const distance = event.clientY - dragStart;
      dragStart = null;
      if (Math.abs(distance) > 25) {
        if (distance > 0 && !expanded) dismissSheet();
        else expandSheet(distance < 0);
        // The pointer gesture already performed the action; suppress its click.
        dragClickUntil = Date.now() + 300;
      }
    });
    toggle?.addEventListener('pointermove', event => {
      if (dragStart !== null && phone.matches && panel) panel.style.transform = `translateY(${Math.max(-60, Math.min(120, event.clientY - dragStart))}px)`;
    });
    toggle?.addEventListener('pointercancel', () => { dragStart = null; if (panel) panel.style.transform = ''; });
    panel?.addEventListener('keydown', event => {
      if (event.key === 'Escape' && expanded) {
        expandSheet(false);
        toggle?.focus({ preventScroll: true });
      }
    });
    function handlePlaceSelection() {
      if (phone.matches) closeSearch();
      panel?.classList.remove('is-dismissed');
      expandSheet(false);
      sync();
      // The workshop is above the ordinary details toggle. Leaving its sheet
      // collapsed clips both the content and the control needed to reveal it.
      const santaVisit = document.getElementById('explorer-santa-visit');
      if (phone.matches && santaVisit && !santaVisit.hidden) expandSheet(true);
      root.requestAnimationFrame(syncPeek);
    }
    root.addEventListener('geowars:explorer-country', handlePlaceSelection);
    phone.addEventListener('change', () => { syncLayout(); syncSurface(); });
    placeDetails?.addEventListener('toggle', () => {
      if (phone.matches && panel?.classList.contains('is-country-sheet') && expanded !== placeDetails.open) expandSheet(placeDetails.open);
    });
    playerMenu?.addEventListener('keydown', event => {
      if (event.key === 'Escape' && playerMenu.open) {
        event.preventDefault();
        closePlayerMenu();
      }
      if (event.key === 'Tab' && phone.matches && playerMenu.open) {
        const controls = Array.from(playerPanel.querySelectorAll('button, a[href], summary, input, select, [tabindex="0"]'))
          .filter(element => !element.disabled && element.getClientRects().length > 0);
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && (document.activeElement === first || !playerPanel.contains(document.activeElement))) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    });
    document.addEventListener('pointerdown', event => {
      if (playerMenu?.open && !playerMenu.contains(event.target) && !event.target.closest?.('dialog[open]')) playerMenu.open = false;
    });

    // A real keyboard can cover the viewport without changing the layout size.
    // Keep the guess field and suggestions in view using the visual viewport.
    const viewport = root.visualViewport;
    function syncKeyboard() {
      const typing = phone.matches && ['worldle-guess-input', 'answer-input'].includes(document.activeElement?.id);
      // The focus state also covers browsers that resize the layout viewport.
      document.body.classList.toggle('is-phone-keyboard', typing);
      document.body.style.setProperty('--mobile-visible-height', `${viewport?.height || root.innerHeight}px`);
      document.body.style.setProperty('--mobile-visible-top', `${viewport?.offsetTop || 0}px`);
    }
    viewport?.addEventListener('resize', syncKeyboard);
    ['worldle-guess-submit', 'btn-submit-answer'].forEach(id => {
      document.getElementById(id)?.addEventListener('pointerdown', event => {
        if (phone.matches) event.preventDefault();
      });
    });
    viewport?.addEventListener('scroll', syncKeyboard);
    root.addEventListener('resize', syncKeyboard);
    // Keep the layout stable between pointerdown (input blur) and button click.
    // Removing keyboard layout on blur can move Submit out from under the tap.
    let keyboardFocusTimer;
    document.addEventListener('focusin', () => {
      root.clearTimeout(keyboardFocusTimer);
      if (['worldle-guess-input', 'answer-input'].includes(document.activeElement?.id)) syncKeyboard();
      else keyboardFocusTimer = root.setTimeout(syncKeyboard, 180);
    });
    document.addEventListener('focusout', () => {
      root.clearTimeout(keyboardFocusTimer);
      keyboardFocusTimer = root.setTimeout(syncKeyboard, 180);
    });

    root.GeoWars = root.GeoWars || {};
    root.GeoWars.mobile = Object.freeze({
      sync,
      showDetails() {
        if (phone.matches && panel?.classList.contains('is-country-sheet')) expandSheet(true);
      }
    });
    syncLayout();
    syncSurface();
    syncPeek();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initializeMobileExperience, { once: true });
  else initializeMobileExperience();
})(window);
