'use strict';

/**
 * GeoWars Globe Explorer
 *
 * A dedicated country-level learning surface. The large geometry asset loads
 * only after Explore opens, keeping the landing page light and preserving the
 * landing globe's region-selection responsibility.
 */
(function installGlobeExplorer(root) {
  const geometryUrl = 'assets/globe-countries.js?v=20260831-cy-ps197';
  const territoryGeometryUrl = 'assets/globe-territories.js?v=20261117-coverage1';
  const featureGeometryUrl = 'assets/globe-features.js?v=20261128-north-pole1';
  const MIN_ZOOM = 1;
  const DEFAULT_VIEW = Object.freeze({ longitude: -16, latitude: 12, zoom: MIN_ZOOM });
  // Zoom 9 stopped well short of small island and microstate outlines. At 60 the
  // globe renders roughly 180 px per degree, which resolves Malta, Singapore,
  // and Bahrain as real shapes; true microstates keep their marker dot.
  const MAX_ZOOM = 60;
  const ZOOM_STEP = 1.35;
  const GEOMETRY_TIMEOUT_MS = 10000;
  const LANDMARK_WIKIPEDIA_CANDIDATES = Object.freeze({
    'Chichen Itza pyramid': Object.freeze(['Chichen Itza']),
    'Christ the Redeemer': Object.freeze(['Christ the Redeemer (statue)']),
    'Meroe pyramids': Object.freeze(['Pyramids of Meroë']),
    'Tigris and Euphrates marshes': Object.freeze(['Mesopotamian Marshes']),
    'Leptis Magna Roman ruins': Object.freeze(['Leptis Magna']),
    'Sahara oases': Object.freeze(['Sahara']),
    'Sahara dunes of the Tenere': Object.freeze(['Ténéré']),
    'Serengeti plains': Object.freeze(['Serengeti']),
    'Białowieża bison reserve': Object.freeze(['Białowieża Forest'])
  });
  const EMPTY_LANDMARK_CANDIDATES = Object.freeze([]);
  let currencyCodesByName;
  const currencyIconsByCode = Object.freeze({
    USD: 'dollar', CAD: 'dollar', MXN: 'dollar', AUD: 'dollar', NZD: 'dollar',
    SGD: 'dollar', BND: 'dollar', TWD: 'dollar', HKD: 'dollar', JMD: 'dollar',
    BBD: 'dollar', BSD: 'dollar', BZD: 'dollar', GYD: 'dollar', SRD: 'dollar',
    TTD: 'dollar', FJD: 'dollar', SBD: 'dollar', LRD: 'dollar', NAD: 'dollar', XCD: 'dollar',
    EUR: 'euro', GBP: 'pound', EGP: 'pound', JPY: 'yen', CNY: 'yen',
    INR: 'rupee', NPR: 'rupee-nepalese', PHP: 'peso', KRW: 'won', KPW: 'won',
    RUB: 'ruble', BRL: 'real', TRY: 'lira', THB: 'baht', VND: 'dong', NGN: 'naira',
    PYG: 'guarani', PLN: 'zloty', UAH: 'hryvnia', ILS: 'shekel', KZT: 'tenge',
    MNT: 'tugrik', BDT: 'taka', AMD: 'dram', GEL: 'lari', AZN: 'manat', LAK: 'kip',
    MVR: 'rufiyaa', IRR: 'iranian-rial', GTQ: 'quetzal', HUF: 'forint',
    CZK: 'krone-czech', DKK: 'krone-danish', SEK: 'krone-swedish',
    CHF: 'frank', TOP: 'paanga', KGS: 'som', AFN: 'afghani'
  });
  function currencyDetails(value) {
    const fallback = { label: value, items: [] };
    if (!value || !root.Intl?.NumberFormat) return fallback;
    try {
      if (!currencyCodesByName) {
        currencyCodesByName = new Map(Object.entries({
          'pound sterling': 'GBP', 'taiwan dollar': 'TWD', 'mexican peso': 'MXN', 'renminbi (yuan)': 'CNY',
          'boliviano': 'BOB', 'paraguayan guaraní': 'PYG', 'balboa and us dollar': 'PAB/USD',
          'polish złoty': 'PLN', 'uae dirham': 'AED', 'taka': 'BDT', 'dram': 'AMD',
          'lari': 'GEL', 'manat': 'AZN', 'ngultrum': 'BTN', 'rufiyaa': 'MVR',
          'kip': 'LAK', 'kyat': 'MMK', 'tögrög': 'MNT', 'uzbekistani soʻm': 'UZS',
          'kyrgyzstani som': 'KGS', 'pula': 'BWP', 'ariary': 'MGA', 'leone': 'SLE',
          'convertible mark': 'BAM', 'trinidad and tobago dollar': 'TTD',
          'guyanese dollar': 'GYD', 'nicaraguan cordoba': 'NIO',
          'sao tome and principe dobra': 'STN', "tongan pa'anga": 'TOP', 'israeli shekel': 'ILS'
        }));
        const codes = root.Intl.supportedValuesOf?.('currency') || ['EUR','USD','GBP','CAD','AUD','NZD','JPY','CNY','INR','BRL','RUB','KRW','TWD','CHF','SEK','NOK','DKK','PLN','TRY'];
        const names = root.Intl.DisplayNames ? new root.Intl.DisplayNames(['en'], {type:'currency'}) : null;
        for (const code of codes) {
          if (names) currencyCodesByName.set(names.of(code).toLowerCase(), code);
        }
        currencyCodesByName.set('euro', 'EUR');
        currencyCodesByName.set('us dollar', 'USD');
      }
      const code = currencyCodesByName.get(value.toLowerCase());
      if (!code) return fallback;
      const locale = root.EarthlingI18n?.locale || 'en';
      const items = code.split('/').map(currencyCode => ({
        code: currencyCode,
        symbol: new root.Intl.NumberFormat(locale, { style: 'currency', currency: currencyCode, currencyDisplay: 'narrowSymbol' })
          .formatToParts(0).find(part => part.type === 'currency')?.value || currencyCode,
        icon: currencyIconsByCode[currencyCode] || null
      }));
      const label = !locale.startsWith('en') && root.Intl.DisplayNames
        ? code.split('/').map(currencyCode => new root.Intl.DisplayNames([locale], { type: 'currency' }).of(currencyCode)).join(' / ')
        : value;
      return { label, items };
    } catch (_) { return fallback; }
  }
  function currencyLabel(value) {
    const details = currencyDetails(value);
    const symbols = details.items.filter(item => item.symbol !== item.code).map(item => item.symbol).join(' / ');
    return symbols ? `${symbols} ${details.label}` : details.label;
  }
  function renderCurrency(element, value) {
    if (!element) return;
    const details = currencyDetails(value);
    // Keep a readable fallback even when there is no mapped currency or SVG.
    element.textContent = currencyLabel(value) || 'Data unavailable';
    element.classList.add('explorer-currency');
    element.setAttribute('aria-label', details.label || 'Data unavailable');
    if (!details.items.length) return;
    element.replaceChildren();
    details.items.forEach((item, index) => {
      if (index) element.append(document.createTextNode(' / '));
      if (item.icon) {
        const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        icon.setAttribute('class', 'currency-symbol-icon');
        icon.setAttribute('viewBox', '0 0 24 24');
        icon.setAttribute('width', '18'); icon.setAttribute('height', '18');
        icon.setAttribute('fill', 'none'); icon.setAttribute('stroke', 'currentColor');
        icon.setAttribute('stroke-width', '1.8'); icon.setAttribute('stroke-linecap', 'round');
        icon.setAttribute('stroke-linejoin', 'round');
        icon.setAttribute('aria-hidden', 'true'); icon.setAttribute('focusable', 'false');
        const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
        use.setAttribute('href', `assets/currency-icons.svg?v=20261129-1#currency-${item.icon}`);
        icon.append(use); element.append(icon);
      } else {
        const symbol = document.createElement('span');
        symbol.className = 'currency-symbol-text'; symbol.setAttribute('aria-hidden', 'true');
        symbol.textContent = item.symbol; element.append(symbol);
      }
    });
    const name = document.createElement('span');
    name.className = 'currency-name'; name.textContent = details.label;
    element.append(name);
  }
  const clamp = (value, minimum, maximum) =>
    Math.min(maximum, Math.max(minimum, value));
  const toRadians = degrees => degrees * Math.PI / 180;
  const normalizeLongitude = longitude => {
    let result = longitude % 360;
    if (result > 180) result -= 360;
    if (result < -180) result += 360;
    return result;
  };

  function initializeExplorer() {
    const screen = document.getElementById('explorer');
    const openButton = document.getElementById('btn-open-explorer');
    const openHuntButton = document.getElementById('btn-open-explorer-hunt');
    const homeButtons = Array.from(document.querySelectorAll('[data-explorer-home]'));
    const canvas = document.getElementById('explorer-globe-canvas');
    const globeFrame = document.getElementById('explorer-globe-frame');
    const status = document.getElementById('explorer-globe-status');
    const loading = document.getElementById('explorer-globe-loading');
    const error = document.getElementById('explorer-globe-error');
    const errorTitle = document.getElementById('explorer-globe-error-title');
    const errorCopy = document.getElementById('explorer-globe-error-copy');
    const geometryRetryButton = document.getElementById('btn-explorer-globe-retry');
    const searchFallbackButton = document.getElementById('btn-explorer-search-fallback');
    const live = document.getElementById('explorer-live');
    const searchInput = document.getElementById('explorer-country-search');
    const searchList = document.getElementById('explorer-search-results');
    const viewDetailsButton = document.getElementById('btn-explorer-view-details');
    const backToGlobeButton = document.getElementById('btn-explorer-back-to-globe');
    const placeFilterButtons = Array.from(document.querySelectorAll('[data-explorer-place-filter]'));
    const placeSummary = document.getElementById('explorer-place-summary');
    const placeFilterLabels = { countries: 'Countries', regions: 'Territories & regions', all: 'All places' };
    const emptyCard = document.getElementById('explorer-empty-card');
    const countryCard = document.getElementById('explorer-country-card');
    const countryFacts = countryCard?.querySelector('.explorer-country-facts');
    const flag = document.getElementById('explorer-country-flag');
    const name = document.getElementById('explorer-country-name');
    const region = document.getElementById('explorer-country-region');
    const identityKicker = document.getElementById('explorer-country-kicker');
    const territoryStatus = document.getElementById('explorer-country-status');
    const santaVisit = document.getElementById('explorer-santa-visit');
    if (santaVisit) santaVisit.hidden = true;
    const capital = document.getElementById('explorer-country-capital');
    const population = document.getElementById('explorer-country-population');
    const languages = document.getElementById('explorer-country-languages');
    const currency = document.getElementById('explorer-country-currency');
    const area = document.getElementById('explorer-country-area');
    const neighbors = document.getElementById('explorer-country-neighbors');
    const landmark = document.getElementById('explorer-country-landmark');
    const fact = document.getElementById('explorer-country-fact');
    const details = document.getElementById('explorer-more-details');
    const focusCountryButton = document.getElementById('btn-explorer-focus-country');
    const landmarkMedia = document.getElementById('explorer-landmark-media');
    const landmarkMediaImage = document.getElementById('explorer-landmark-media-image');
    const landmarkMediaToggle = document.getElementById('explorer-landmark-media-toggle');
    const landmarkLearnMore = document.getElementById('explorer-landmark-learn-more');
    const landmarkMediaSource = document.getElementById('explorer-landmark-media-source');
    const landmarkPlaceholder = document.getElementById('explorer-landmark-placeholder');
    const landmarkPlaceholderLink = document.getElementById('explorer-landmark-placeholder-link');
    const landmarkStatus = document.getElementById('explorer-landmark-status');
    const zoomInButton = document.getElementById('btn-explorer-zoom-in');
    const zoomOutButton = document.getElementById('btn-explorer-zoom-out');
    const resetButton = document.getElementById('btn-explorer-reset');
    const musicButton = document.getElementById('btn-explorer-music');
    const musicButtonLabel = musicButton?.querySelector('span');
    const musicButtonUse = musicButton?.querySelector('use');
    const hapticsButton = document.getElementById('btn-explorer-haptics');
    const hapticsButtonLabel = hapticsButton?.querySelector('span');
    const freeModeButton = document.getElementById('btn-explorer-free');
    const huntModeButton = document.getElementById('btn-explorer-hunt');
    const huntHud = document.getElementById('explorer-hunt-hud');
    const huntTime = document.getElementById('explorer-hunt-time');
    const huntTarget = document.getElementById('explorer-hunt-target');
    const huntTargetFlag = document.getElementById('explorer-hunt-target-flag');
    const huntScoreElement = document.getElementById('explorer-hunt-score');
    const huntExitButton = document.getElementById('btn-explorer-hunt-exit');
    const huntCompare = document.getElementById('explorer-hunt-compare');
    const huntPanelTarget = document.getElementById('explorer-hunt-panel-target');
    const huntPanelTargetFlag = document.getElementById('explorer-hunt-panel-target-flag');
    const huntSelectionCard = document.getElementById('explorer-hunt-selection-card');
    const huntSelectedFlag = document.getElementById('explorer-hunt-selected-flag');
    const huntSelectionLabel = document.getElementById('explorer-hunt-selection-label');
    const huntSelectedCountry = document.getElementById('explorer-hunt-selected-country');
    const huntSelectionFeedback = document.getElementById('explorer-hunt-selection-feedback');
    const huntFeedback = document.getElementById('explorer-hunt-feedback');
    const huntFeedbackFlag = document.getElementById('explorer-hunt-feedback-flag');
    const huntFeedbackOutcome = document.getElementById('explorer-hunt-feedback-outcome');
    const huntFeedbackSelected = document.getElementById('explorer-hunt-feedback-selected');
    const huntFeedbackArrow = document.getElementById('explorer-hunt-feedback-arrow');
    const huntFeedbackDistance = document.getElementById('explorer-hunt-feedback-distance');
    const huntFeedbackDirection = document.getElementById('explorer-hunt-feedback-direction');
    const huntGuidance = document.getElementById('explorer-hunt-guidance');
    const huntDirectionArrow = document.getElementById('explorer-hunt-direction-arrow');
    const huntDistance = document.getElementById('explorer-hunt-distance');
    const huntDirection = document.getElementById('explorer-hunt-direction');
    const huntCelebration = document.getElementById('explorer-hunt-celebration');
    const huntCelebrationCountry = document.getElementById('explorer-hunt-celebration-country');
    const huntSummary = document.getElementById('explorer-hunt-summary');
    const huntFinalScore = document.getElementById('explorer-hunt-final-score');
    const huntAvgGuesses = document.getElementById('explorer-hunt-avg-guesses');
    const huntAgainButton = document.getElementById('btn-explorer-hunt-again');
    const huntFreeButton = document.getElementById('btn-explorer-hunt-free');
    const stageTitle = document.getElementById('explorer-stage-title');
    const stageHeadingCopy = document.querySelector('.explorer-stage-heading > p');
    const emptyCardTitle = emptyCard?.querySelector('h2');
    const emptyCardCopy = emptyCard?.querySelector('p');
    const navigation = root.GeoWars?.navigate;
    const geography = root.GeoWarsGeography;
    const cards = typeof countryCards !== 'undefined' && Array.isArray(countryCards)
      ? countryCards
      : [];
    const territoryCards = Array.isArray(root.GeoWarsExplorerTerritories)
      ? root.GeoWarsExplorerTerritories
      : [];
    const featureCards = Array.isArray(root.GeoWarsExplorerFeatures) ? root.GeoWarsExplorerFeatures : [];
    const explorerCards = [...cards, ...territoryCards, ...featureCards];

    if (
      !screen || !openButton || !canvas || !globeFrame || !status ||
      !searchInput || !searchList || !emptyCard || !countryCard || !cards.length
    ) return;

    const context = canvas.getContext('2d');
    const hitCanvas = document.createElement('canvas');
    const hitContext = hitCanvas.getContext('2d', { willReadFrequently: true });
    if (!context || !hitContext) return;

    const cardsById = new Map(explorerCards.map(card => [card.id, card]));
    const geometryById = new Map();
    const southPoleMarker = document.createElement('span');
    southPoleMarker.id = 'explorer-south-pole-marker';
    southPoleMarker.className = 'explorer-pole-marker';
    southPoleMarker.textContent = 'South Pole · 90°S';
    southPoleMarker.setAttribute('aria-hidden', 'true');
    southPoleMarker.hidden = true;
    globeFrame.appendChild(southPoleMarker);
    const northPoleMarker = document.createElement('button');
    northPoleMarker.id = 'explorer-north-pole-marker';
    northPoleMarker.className = 'explorer-north-pole-marker';
    northPoleMarker.type = 'button';
    northPoleMarker.hidden = true;
    northPoleMarker.setAttribute('aria-label', "North Pole, 90 degrees north. Open Santa's workshop");
    northPoleMarker.setAttribute('aria-controls', 'explorer-country-card');
    northPoleMarker.setAttribute('aria-expanded', 'false');
    northPoleMarker.title = "Santa's workshop";
    const poleSymbol = document.createElement('span');
    poleSymbol.className = 'explorer-pole-symbol';
    poleSymbol.setAttribute('aria-hidden', 'true');
    northPoleMarker.appendChild(poleSymbol);
    northPoleMarker.addEventListener('click', () => {
      if (!huntActive && isPlaceAvailable(cardsById.get(2002))) selectCountry(2002, { source: 'pole' });
    });
    globeFrame.appendChild(northPoleMarker);
    const pointers = new Map();
    const prefersReducedMotion = root.matchMedia('(prefers-reduced-motion: reduce)');
    let geometryPromise = null;
    let geometryState = 'idle';
    let geometryLoadAttempt = 0;
    let territoryGeometryReady = false;
    let countries = [];
    let drawOrder = [];
    let size = 560;
    let center = 280;
    let baseRadius = 252;
    let longitude = DEFAULT_VIEW.longitude;
    let latitude = DEFAULT_VIEW.latitude;
    let zoom = DEFAULT_VIEW.zoom;
    let hoveredCountryId = null;
    let selectedCountryId = null;
    // Guards the one-time default country selection (Canada) applied on first open.
    let defaultSelectionApplied = false;
    let centeredCountryId = null;
    let dragging = false;
    let primaryPointerId = null;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;
    let dragDistance = 0;
    let pinchDistance = 0;
    let pinchZoom = 1;
    let pinchCenter = null;
    let animationFrame = 0;
    let interactionFrame = 0;
    let resizeFrame = 0;
    let searchMatches = [];
    let placeFilter = 'all';
    let activeSearchIndex = -1;
    let opened = false;
    let huntActive = false;
    let huntTimeLeft = 60;
    let huntScore = 0;
    let huntGuesses = 0;
    let huntTargetId = null;
    let lastHuntTargetId = null;
    let huntDeck = [];
    let huntDeadline = 0;
    let huntPausedAt = 0;
    let huntInterval = 0;
    let huntAdvanceTimeout = 0;
    let huntSessionId = 0;
    let huntLeaderboardRun = null;
    let huntRunOptions = null;
    let landmarkMediaRequestId = 0;
    let pendingLandmarkCountry = null;
    let landmarkImageObserver = null;
    const huntPauseReasons = new Set();

    function getRadius() {
      return baseRadius * zoom;
    }

    function matchesPlaceFilter(card, filter = placeFilter) {
      if (!card) return false;
      const isCountry = !card.kind || card.kind === 'country';
      return filter === 'all' || (filter === 'countries' ? isCountry : !isCountry);
    }

    function isPlaceAvailable(card) {
      return matchesPlaceFilter(card, huntActive ? 'countries' : placeFilter);
    }

    function syncPlaceFilterControls() {
      placeFilterButtons.forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.explorerPlaceFilter === placeFilter));
      });
      const label = placeFilterLabels[placeFilter];
      searchInput.setAttribute('placeholder', `Search ${label.toLowerCase()}`);
      searchInput.setAttribute('aria-label', `Search ${label.toLowerCase().replace('&', 'and')}`);
      if (placeSummary) {
        const count = huntActive ? cards.length : explorerCards.filter(card => matchesPlaceFilter(card)).length;
        const noun = huntActive || placeFilter === 'countries' ? (count === 1 ? 'country' : 'countries')
          : placeFilter === 'regions' ? 'territories & regions' : (count === 1 ? 'place' : 'places');
        placeSummary.textContent = `${count} ${noun}`;
      }
      if (emptyCardTitle) emptyCardTitle.textContent = placeFilter === 'countries'
        ? 'Select a country' : placeFilter === 'regions' ? 'Select a territory or region' : 'Select a place';
    }

    function setPlaceFilter(nextFilter) {
      if (huntActive || !Object.hasOwn(placeFilterLabels, nextFilter)) return false;
      if (nextFilter === placeFilter) return true;
      stopAnimation();
      placeFilter = nextFilter;
      hoveredCountryId = null;
      centeredCountryId = null;
      const selected = cardsById.get(selectedCountryId);
      if (selected && !matchesPlaceFilter(selected)) {
        if (searchInput.value === selected.name) searchInput.value = '';
        selectedCountryId = null;
        hideLandmarkMedia();
        countryCard.classList.add('hidden');
        if (santaVisit) santaVisit.hidden = true;
        emptyCard.classList.remove('hidden');
      }
      huntSummary?.classList.add('hidden');
      huntCompare?.classList.add('hidden');
      syncPlaceFilterControls();
      syncFocusControl();
      renderSearchResults();
      draw();
      setStatus(`${placeFilterLabels[placeFilter]} selected. Search or select a matching place on the globe.`);
      return true;
    }

    function focusActionFor(country) {
      return country.kind === 'pole' ? 'Zoom to North Pole' : country.kind === 'continent' ? 'Zoom to continent' : country.kind === 'territory' ? 'Zoom to territory' : 'Zoom to country';
    }

    function getCountryName(id) {
      return cardsById.get(id)?.name || 'Country';
    }

    // Hit-test ids are encoded as colours in an offscreen buffer. Packing the id
    // straight into RGB puts every id (1..255) in the red channel alone, so
    // neighbouring countries differ by a single unit in one channel. Canvas
    // anti-aliasing then blends adjacent fills into intermediate reds that decode
    // to a *different valid* id — the cause of clicks near a border snapping to a
    // far-away country (e.g. taps near Russia landing on Vietnam=26 / Singapore=29).
    //
    // Spreading the bits across all three channels makes adjacent ids differ in
    // several channels at once, so a blended edge pixel almost never lands on
    // another valid id. The transform is a reversible bit interleave.
    // Country, territory, and feature IDs occupy separate ranges, so the
    // encoding must cover the full 0..2047 (11-bit) range. Bits are interleaved
    // across R/G/B (4/4/3 bits) so neighbouring ids differ in several channels,
    // then each channel is scaled by HIT_STEP so its quantised levels sit far
    // apart on the 0..255 scale. Max channel value: 15 * 16 = 240 (in range).
    const HIT_BITS = 11;
    const HIT_STEP = 16;

    function encodeHitId(id) {
      let r = 0, g = 0, b = 0;
      for (let bit = 0; bit < HIT_BITS; bit++) {
        const value = (id >> bit) & 1;
        const channel = bit % 3;
        const shift = Math.floor(bit / 3);
        if (channel === 0) r |= value << shift;
        else if (channel === 1) g |= value << shift;
        else b |= value << shift;
      }
      return [r * HIT_STEP, g * HIT_STEP, b * HIT_STEP];
    }

    function decodeHitId(pixel) {
      const r = Math.round(pixel[0] / HIT_STEP);
      const g = Math.round(pixel[1] / HIT_STEP);
      const b = Math.round(pixel[2] / HIT_STEP);
      let id = 0;
      for (let bit = 0; bit < HIT_BITS; bit++) {
        const channel = bit % 3;
        const shift = Math.floor(bit / 3);
        const source = channel === 0 ? r : channel === 1 ? g : b;
        id |= ((source >> shift) & 1) << bit;
      }
      return id;
    }

    function colorForId(id) {
      return encodeHitId(id);
    }

    function idForColor(pixel) {
      // Reject anti-aliased edge pixels: a channel value far from a clean
      // multiple of HIT_STEP is a blend of two countries, not a solid fill.
      // Canvas solid fills render at exact multiples of HIT_STEP (0, 16, 32, ...).
      // Anti-aliasing blends adjacent fills into intermediate values that can
      // decode to ghost IDs. We only accept pixels within ±1 of a clean multiple
      // to allow for minor canvas rendering quantization while rejecting blends.
      const tolerance = 1;
      for (let i = 0; i < 3; i++) {
        const remainder = pixel[i] % HIT_STEP;
        if (remainder > tolerance && remainder < HIT_STEP - tolerance) return null;
      }
      const id = decodeHitId(pixel);
      return isPlaceAvailable(cardsById.get(id)) ? id : null;
    }

    function project(longitudeValue, latitudeValue) {
      const radius = getRadius();
      const lambda = toRadians(normalizeLongitude(longitudeValue - longitude));
      const phi = toRadians(latitudeValue);
      const phi0 = toRadians(latitude);
      const cosPhi = Math.cos(phi);
      const visibility = Math.sin(phi0) * Math.sin(phi) +
        Math.cos(phi0) * cosPhi * Math.cos(lambda);
      return {
        x: center + radius * cosPhi * Math.sin(lambda),
        y: center - radius * (
          Math.cos(phi0) * Math.sin(phi) -
          Math.sin(phi0) * cosPhi * Math.cos(lambda)
        ),
        visible: visibility >= -0.012,
        visibility
      };
    }

    function appendProjectedRing(targetContext, ring) {
      let drawing = false;
      ring.forEach(point => {
        const projected = project(point[0], point[1]);
        if (!projected.visible) {
          drawing = false;
          return;
        }
        if (!drawing) targetContext.moveTo(projected.x, projected.y);
        else targetContext.lineTo(projected.x, projected.y);
        drawing = true;
      });
    }

    function appendCountryPath(targetContext, country) {
      country.p.forEach(polygon => {
        polygon.forEach(ring => appendProjectedRing(targetContext, ring));
      });
    }

    function drawOcean(targetContext) {
      const radius = getRadius();
      targetContext.save();
      targetContext.beginPath();
      targetContext.arc(center, center, radius, 0, Math.PI * 2);
      const ocean = targetContext.createRadialGradient(
        center - radius * 0.38,
        center - radius * 0.42,
        Math.max(1, radius * 0.05),
        center,
        center,
        radius * 1.08
      );
      ocean.addColorStop(0, '#65b8ff');
      ocean.addColorStop(0.3, '#246dc9');
      ocean.addColorStop(0.72, '#123b78');
      ocean.addColorStop(1, '#06172f');
      targetContext.fillStyle = ocean;
      targetContext.fill();
      targetContext.restore();
    }

    function drawGraticule(targetContext) {
      const radius = getRadius();
      targetContext.save();
      targetContext.beginPath();
      targetContext.arc(center, center, radius, 0, Math.PI * 2);
      targetContext.clip();
      targetContext.beginPath();
      for (let meridian = -180; meridian < 180; meridian += 30) {
        const points = [];
        for (let parallel = -90; parallel <= 90; parallel += 3) {
          points.push([meridian, parallel]);
        }
        appendProjectedRing(targetContext, points);
      }
      for (let parallel = -60; parallel <= 60; parallel += 30) {
        const points = [];
        for (let meridian = -180; meridian <= 180; meridian += 3) {
          points.push([meridian, parallel]);
        }
        appendProjectedRing(targetContext, points);
      }
      targetContext.strokeStyle = 'rgba(202, 229, 255, 0.15)';
      targetContext.lineWidth = 0.75;
      targetContext.stroke();
      targetContext.restore();
    }

    function drawCountry(targetContext, country, hitTarget) {
      const available = isPlaceAvailable(cardsById.get(country.i));
      if (hitTarget && !available) return;
      const radius = getRadius();
      const selected = country.i === selectedCountryId;
      const hovered = country.i === hoveredCountryId;
      targetContext.save();
      targetContext.beginPath();
      appendCountryPath(targetContext, country);

      if (hitTarget) {
        const color = colorForId(country.i);
        targetContext.fillStyle = `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
        targetContext.strokeStyle = targetContext.fillStyle;
        targetContext.lineWidth = country.s ? 2.4 : 1.2;
        targetContext.fill('evenodd');
        targetContext.stroke();
      } else {
        // Clamp the gradient to the visible frame. At deep zoom the sphere radius
        // reaches tens of thousands of pixels, and spanning it per country per
        // frame is expensive for no visible benefit.
        const gradientSpan = Math.min(radius, size);
        const land = targetContext.createLinearGradient(
          center - gradientSpan,
          center - gradientSpan,
          center + gradientSpan,
          center + gradientSpan
        );
        if (!available) {
          land.addColorStop(0, '#435c5a');
          land.addColorStop(1, '#253b3b');
        } else if (country.f) {
          land.addColorStop(0, '#f0f7f8');
          land.addColorStop(0.6, '#d0e4e9');
          land.addColorStop(1, '#9fbfc9');
        } else if (selected) {
          land.addColorStop(0, '#effff6');
          land.addColorStop(0.48, '#78f0b6');
          land.addColorStop(1, '#20a67a');
        } else if (hovered) {
          land.addColorStop(0, '#d5ffe5');
          land.addColorStop(0.55, '#59dba3');
          land.addColorStop(1, '#208d6f');
        } else {
          land.addColorStop(0, '#8be5bc');
          land.addColorStop(0.6, '#35b489');
          land.addColorStop(1, '#176c5a');
        }
        targetContext.fillStyle = land;
        if (selected) {
          targetContext.shadowColor = 'rgba(86, 240, 166, 0.72)';
          targetContext.shadowBlur = 12;
        }
        targetContext.fill('evenodd');
      }
      targetContext.restore();
    }

    function drawCountryOutline(targetContext, country) {
      const selected = country.i === selectedCountryId;
      const hovered = country.i === hoveredCountryId;
      const compactBoost = size <= 430 ? 0.16 : 0;
      const zoomBoost = Math.min(0.36, Math.max(0, zoom - 1) * 0.085);

      targetContext.save();
      targetContext.beginPath();
      appendCountryPath(targetContext, country);
      targetContext.lineJoin = 'round';
      targetContext.lineCap = 'round';

      if (selected) {
        targetContext.strokeStyle = 'rgba(244, 255, 249, 0.98)';
        targetContext.lineWidth = 2.05 + compactBoost;
        targetContext.shadowColor = 'rgba(86, 240, 166, 0.76)';
        targetContext.shadowBlur = 8;
      } else if (hovered) {
        targetContext.strokeStyle = 'rgba(224, 255, 238, 0.94)';
        targetContext.lineWidth = 1.45 + compactBoost;
        targetContext.shadowColor = 'rgba(72, 227, 160, 0.48)';
        targetContext.shadowBlur = 5;
      } else {
        targetContext.strokeStyle = 'rgba(3, 38, 52, 0.76)';
        targetContext.lineWidth = 0.82 + compactBoost + zoomBoost;
      }

      targetContext.stroke();
      targetContext.restore();
    }

    function drawSmallCountryMarkers(targetContext, hitTarget) {
      const touchMarker = zoom >= 2 && root.matchMedia?.('(pointer: coarse)').matches;
      const touchHitRadius = touchMarker ? 14 * size / Math.max(1, canvas.getBoundingClientRect().width) : 5;
      countries.filter(country => country.s).forEach(country => {
        if (!isPlaceAvailable(cardsById.get(country.i))) return;
        const projected = project(country.x, country.y);
        if (!projected.visible) return;
        const selected = country.i === selectedCountryId;
        const hovered = country.i === hoveredCountryId;
        // Approximate the country's real on-screen radius in pixels from its
        // angular extent and the current sphere radius. When the actual outline
        // is already big enough to click, an overlapping stand-in dot only
        // steals pointer hits from neighbouring countries — the root cause of
        // clicks selecting a far-away small country. So the dot is drawn only
        // while the real shape is still too small to reliably target.
        const angularRadius = getCountryAngularRadius(country);
        const screenRadius = getRadius() * Math.sin(toRadians(Math.max(angularRadius, 0.01)));
        const REAL_SHAPE_CLICKABLE_PX = touchMarker ? touchHitRadius : 7;
        const shapeIsClickable = screenRadius >= REAL_SHAPE_CLICKABLE_PX;
        // Past this altitude the real outline is legible, so a stand-in dot on
        // top of it is just noise. The hit marker also disappears once the real
        // shape is large enough to be its own hit target.
        if (!country.m && !hitTarget && !selected && !hovered && (zoom >= 24 || shapeIsClickable)) return;
        if (hitTarget && shapeIsClickable && !selected && !hovered) return;
        // A tighter hit dot (min 5px radius) keeps microstates tappable without
        // spilling far over their neighbours at low zoom.
        const markerRadius = hitTarget
          ? Math.max(touchHitRadius, 8 / Math.sqrt(zoom))
          : selected ? 5.4 : hovered ? 4.7 : zoom >= 1.15 ? 2.7 : 2.25;
        targetContext.save();
        targetContext.beginPath();
        targetContext.arc(projected.x, projected.y, markerRadius, 0, Math.PI * 2);
        if (hitTarget) {
          const color = colorForId(country.i);
          targetContext.fillStyle = `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
        } else {
          targetContext.fillStyle = selected
            ? '#f1fff7'
            : hovered
              ? '#b8ffda'
              : 'rgba(218, 255, 237, 0.82)';
          targetContext.strokeStyle = selected
            ? '#45dea0'
            : 'rgba(4, 26, 46, 0.82)';
          targetContext.lineWidth = selected ? 2.2 : 1.1;
          targetContext.shadowColor = 'rgba(72, 227, 160, 0.45)';
          targetContext.shadowBlur = selected || hovered ? 9 : 3;
        }
        targetContext.fill();
        if (!hitTarget) targetContext.stroke();
        targetContext.restore();
      });
    }

    function drawAtmosphere(targetContext) {
      const radius = getRadius();
      targetContext.save();
      targetContext.beginPath();
      targetContext.arc(center, center, radius, 0, Math.PI * 2);
      const shade = targetContext.createRadialGradient(
        center - radius * 0.2,
        center - radius * 0.23,
        radius * 0.38,
        center,
        center,
        radius
      );
      shade.addColorStop(0, 'rgba(255,255,255,0.055)');
      shade.addColorStop(0.64, 'rgba(4,15,38,0)');
      shade.addColorStop(1, 'rgba(1,7,22,0.66)');
      targetContext.fillStyle = shade;
      targetContext.fill();
      targetContext.strokeStyle = 'rgba(185, 225, 255, 0.76)';
      targetContext.lineWidth = 1.25;
      targetContext.stroke();
      targetContext.restore();
    }

    function updateCenteredCountry() {
      let nearestId = null;
      let nearestDistance = Number.POSITIVE_INFINITY;
      countries.forEach(country => {
        if (!isPlaceAvailable(cardsById.get(country.i))) return;
        const projected = project(country.x, country.y);
        if (!projected.visible) return;
        const distance = Math.hypot(projected.x - center, projected.y - center);
        if (distance < nearestDistance) {
          nearestId = country.i;
          nearestDistance = distance;
        }
      });
      centeredCountryId = nearestId;
      if (nearestId) {
        const centeredLabel = huntActive
          ? `Country Hunt globe. Find ${getCountryName(huntTargetId)}. `
          : `Interactive world globe. ${getCountryName(nearestId)} is centered. `;
        canvas.setAttribute(
          'aria-label',
          centeredLabel + 'Use arrow keys to rotate, plus or minus to zoom, and Enter to select.'
        );
      } else {
        canvas.setAttribute('aria-label', 'Interactive world globe. Use arrow keys to rotate and find matching places, plus or minus to zoom, and Enter to select.');
      }
    }

    function draw() {
      if (interactionFrame) root.cancelAnimationFrame(interactionFrame);
      interactionFrame = 0;
      if (!countries.length) return;
      const devicePixelRatio = Math.min(root.devicePixelRatio || 1, 2);
      context.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
      context.clearRect(0, 0, size, size);

      context.save();
      context.beginPath();
      context.rect(0, 0, size, size);
      context.clip();
      drawOcean(context);
      drawGraticule(context);
      drawOrder.forEach(country => drawCountry(context, country, false));
      drawOrder
        .filter(country => country.i !== hoveredCountryId && country.i !== selectedCountryId)
        .forEach(country => drawCountryOutline(context, country));
      const hoveredCountry = geometryById.get(hoveredCountryId);
      const selectedCountry = geometryById.get(selectedCountryId);
      if (hoveredCountry && hoveredCountry !== selectedCountry) {
        drawCountryOutline(context, hoveredCountry);
      }
      if (selectedCountry) drawCountryOutline(context, selectedCountry);
      const pole = project(0, -90);
      southPoleMarker.hidden = huntActive || !isPlaceAvailable(cardsById.get(2001)) || !geometryById.has(2001) || !pole.visible || pole.visibility < 0.2;
      southPoleMarker.style.left = `${pole.x}px`;
      southPoleMarker.style.top = `${pole.y}px`;
      const northPole = project(0, 90);
      northPoleMarker.hidden = huntActive || !isPlaceAvailable(cardsById.get(2002)) || !geometryById.has(2002)
        || !northPole.visible || northPole.visibility < 0.2 || northPole.y < 24 || northPole.y > size - 24;
      northPoleMarker.style.left = `${northPole.x}px`;
      northPoleMarker.style.top = `${northPole.y}px`;
      northPoleMarker.setAttribute('aria-expanded', String(selectedCountryId === 2002 && !northPoleMarker.hidden));
      drawSmallCountryMarkers(context, false);
      drawAtmosphere(context);
      context.restore();

      // Picking is only used after a gesture ends. Avoid projecting and painting
      // every country a second time while a finger is rotating or pinching.
      if (!dragging || dragDistance < 7) {
        hitContext.setTransform(1, 0, 0, 1, 0, 0);
        hitContext.clearRect(0, 0, size, size);
        hitContext.save();
        hitContext.beginPath();
        hitContext.rect(0, 0, size, size);
        hitContext.clip();
        drawOrder.forEach(country => drawCountry(hitContext, country, true));
        drawSmallCountryMarkers(hitContext, true);
        hitContext.restore();
      }

      updateCenteredCountry();
      syncGlobeControls();
    }

    function resize() {
      const rect = globeFrame.getBoundingClientRect();
      if (!rect.width) return;
      // Match the frame's content box, including short iPhone viewports. A
      // 220px minimum cropped the globe and its hit map inside smaller frames.
      size = Math.max(1, Math.min(globeFrame.clientWidth, globeFrame.clientHeight || globeFrame.clientWidth));
      center = size / 2;
      baseRadius = size * 0.45;
      const devicePixelRatio = Math.min(root.devicePixelRatio || 1, 2);
      canvas.width = Math.round(size * devicePixelRatio);
      canvas.height = Math.round(size * devicePixelRatio);
      canvas.style.width = `${size}px`;
      canvas.style.height = `${size}px`;
      hitCanvas.width = size;
      hitCanvas.height = size;
      draw();
    }

    function setStatus(message) {
      status.textContent = message;
    }

    function resetGlobeView() {
      longitude = DEFAULT_VIEW.longitude;
      latitude = DEFAULT_VIEW.latitude;
      zoom = DEFAULT_VIEW.zoom;
    }

    function syncGlobeControls() {
      const ready = countries.length >= cards.length && geometryState !== 'loading';
      zoomInButton.disabled = !ready || zoom >= MAX_ZOOM;
      zoomOutButton.disabled = !ready || zoom <= MIN_ZOOM;
      resetButton.disabled = !ready;
    }

    function setLoading(active) {
      loading.classList.toggle('hidden', !active);
      canvas.classList.toggle('is-loading', active);
      globeFrame.setAttribute('aria-busy', String(active));
      if (geometryRetryButton) {
        geometryRetryButton.disabled = active;
        if (active) geometryRetryButton.textContent = 'Loading…';
      }
      syncGlobeControls();
    }

    function showGeometryError(loadError) {
      console.warn('[GeoWars Explorer]', loadError);
      geometryState = 'error';
      setLoading(false);
      canvas.classList.add('hidden');
      error.classList.remove('hidden');
      if (errorTitle) errorTitle.textContent = 'The map could not load';
      if (errorCopy) {
        errorCopy.textContent = root.navigator?.onLine === false
          ? 'You appear to be offline. Reconnect, then try again.'
          : 'Check your connection, then try again.';
      }
      if (geometryRetryButton) {
        geometryRetryButton.disabled = false;
        geometryRetryButton.textContent = huntActive ? 'Retry Country Hunt' : 'Try again';
      }
      if (huntActive && huntTarget) huntTarget.textContent = 'Map unavailable';
      const recoveryMessage = huntActive
        ? 'Country Hunt is waiting for the map. Retry when you are ready.'
        : 'The interactive globe is unavailable. You can retry or use country search.';
      setStatus(recoveryMessage);
      live.textContent = recoveryMessage;
      if (opened && !document.hidden) {
        root.requestAnimationFrame(() => geometryRetryButton?.focus({ preventScroll: true }));
      }
    }

    function loadGeometryAsset(globalName, url, errorMessage, expectedCount, attempt) {
      const cachedData = root[globalName];
      if (Array.isArray(cachedData) && cachedData.length === expectedCount) {
        return Promise.resolve(cachedData);
      }
      if (cachedData != null) {
        try { root[globalName] = undefined; } catch (assignmentError) {}
      }
      return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        let settled = false;
        const finish = (callback, value) => {
          if (settled) return;
          settled = true;
          root.clearTimeout(timeoutId);
          script.remove();
          callback(value);
        };
        const timeoutId = root.setTimeout(
          () => finish(reject, new Error(errorMessage + ' (timed out)')),
          GEOMETRY_TIMEOUT_MS
        );
        script.src = attempt > 1 ? url + '&retry=' + attempt : url;
        script.async = true;
        script.onload = () => {
          const loadedData = root[globalName];
          if (!Array.isArray(loadedData) || loadedData.length !== expectedCount) {
            finish(reject, new Error(errorMessage + ' (incomplete data)'));
            return;
          }
          finish(resolve, loadedData);
        };
        script.onerror = () => finish(reject, new Error(errorMessage));
        document.head.appendChild(script);
      });
    }

    function loadGeometry() {
      if (countries.length === explorerCards.length) return Promise.resolve(countries);
      if (geometryPromise) return geometryPromise;
      geometryLoadAttempt += 1;
      geometryState = 'loading';
      setLoading(true);
      error.classList.add('hidden');

      geometryPromise = Promise.allSettled([
        loadGeometryAsset(
          'GeoWarsGlobeCountries',
          geometryUrl,
          'Country geometry failed to load',
          cards.length,
          geometryLoadAttempt
        ),
        loadGeometryAsset(
          'GeoWarsGlobeTerritories',
          territoryGeometryUrl,
          'Territory geometry failed to load',
          territoryCards.length,
          geometryLoadAttempt
        ),
        featureCards.length ? loadGeometryAsset('GeoWarsGlobeFeatures', featureGeometryUrl,
          'Continent geometry failed to load', featureCards.length, geometryLoadAttempt) : Promise.resolve([])
      ]).then(results => {
        const countryResult = results[0];
        const territoryResult = results[1];
        if (countryResult.status !== 'fulfilled') throw countryResult.reason;
        const countryData = countryResult.value;
        const territoryData = territoryResult.status === 'fulfilled' ? territoryResult.value : [];
        territoryGeometryReady = territoryData.length === territoryCards.length;
        const featureData = results[2]?.status === 'fulfilled' ? results[2].value : [];
        countries = [...countryData, ...territoryData, ...featureData];
        geometryById.clear();
        countries.forEach(country => geometryById.set(country.i, country));
        drawOrder = [...countries].sort((first, second) => first.s - second.s);
        geometryState = territoryGeometryReady && featureData.length === featureCards.length ? 'ready' : 'partial';
        canvas.classList.remove('hidden');
        error.classList.add('hidden');
        setLoading(false);
        root.requestAnimationFrame(resize);
        if (!territoryGeometryReady && !huntActive) {
          setStatus('Country globe ready. Territory outlines are temporarily unavailable.');
        }
        return countries;
      }).catch(loadError => {
        showGeometryError(loadError);
        return [];
      }).finally(() => {
        if (geometryState === 'error') geometryPromise = null;
      });

      return geometryPromise;
    }

    function readCountryAt(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const x = Math.floor((clientX - rect.left) * size / rect.width);
      const y = Math.floor((clientY - rect.top) * size / rect.height);
      if (x < 0 || y < 0 || x >= size || y >= size) return null;

      // Sample a small window instead of a single pixel. Anti-aliased seam
      // pixels are discarded by idForColor, so we tally the solid-fill pixels
      // and take the id with the clearest majority. This keeps taps landing on
      // the country actually under the cursor even right next to a border,
      // instead of snapping to a blended-edge id from a neighbour.
      const halfWindow = 3;
      const left = Math.max(0, x - halfWindow);
      const top = Math.max(0, y - halfWindow);
      const width = Math.min(size, x + halfWindow + 1) - left;
      const height = Math.min(size, y + halfWindow + 1) - top;
      const { data } = hitContext.getImageData(left, top, width, height);

      const counts = new Map();
      const centerX = x - left;
      const centerY = y - top;
      let bestId = null;
      let bestScore = -Infinity;
      for (let py = 0; py < height; py++) {
        for (let px = 0; px < width; px++) {
          const offset = (py * width + px) * 4;
          const id = idForColor([data[offset], data[offset + 1], data[offset + 2]]);
          if (id === null) continue;
          // Weight samples by closeness to the exact click point so the pixel
          // under the cursor dominates ties.
          const distance = Math.abs(px - centerX) + Math.abs(py - centerY);
          const weight = (halfWindow * 2 + 2) - distance;
          const score = (counts.get(id) || 0) + weight;
          counts.set(id, score);
          if (score > bestScore) {
            bestScore = score;
            bestId = id;
          }
        }
      }
      return bestId;
    }

    function scheduleInteractionDraw() {
      if (!interactionFrame) interactionFrame = root.requestAnimationFrame(draw);
    }

    function setRotation(nextLongitude, nextLatitude, deferDraw = false) {
      longitude = normalizeLongitude(nextLongitude);
      latitude = clamp(nextLatitude, -90, 90);
      if (deferDraw) scheduleInteractionDraw();
      else draw();
    }

    function setZoom(nextZoom, deferDraw = false) {
      zoom = clamp(nextZoom, MIN_ZOOM, MAX_ZOOM);
      if (deferDraw) scheduleInteractionDraw();
      else draw();
    }

    function stopAnimation() {
      if (animationFrame) root.cancelAnimationFrame(animationFrame);
      animationFrame = 0;
    }

    // Angular "radius" of a country in degrees: the farthest any polygon vertex
    // sits from its centroid, corrected for longitude convergence toward the
    // poles. Cached on the geometry record since polygons never change.
    function getCountryAngularRadius(geometry) {
      if (typeof geometry._ar === 'number' && geometry._ar > 0) return geometry._ar;
      const centerLon = geometry.x;
      const centerLat = geometry.y;
      const cosLat = Math.max(0.12, Math.cos(toRadians(centerLat)));
      let maxDegrees = 0;
      (Array.isArray(geometry.p) ? geometry.p : []).forEach(polygon => {
        polygon.forEach(ring => {
          ring.forEach(point => {
            const deltaLon = normalizeLongitude(point[0] - centerLon) * cosLat;
            const deltaLat = point[1] - centerLat;
            const degrees = Math.hypot(deltaLon, deltaLat);
            if (degrees > maxDegrees) maxDegrees = degrees;
          });
        });
      });
      // Only cache a real measurement. Caching a 0 from a placeholder/partial
      // geometry would be sticky and permanently mis-frame the country.
      if (maxDegrees > 0) geometry._ar = maxDegrees;
      return maxDegrees;
    }

    // Choose a zoom that frames the selected country: fit its angular extent to
    // a comfortable fraction of the visible disc. Replaces the old binary
    // small-flag jump so mid-sized countries no longer slam to a deep zoom, and
    // it can ease back OUT when a large country is selected after a small one.
    function fitZoomForCountry(geometry) {
      // A pole has no land outline to fit; retain the surrounding Arctic context.
      if (cardsById.get(geometry.i)?.kind === 'pole') return 1.35;
      // The visible hemisphere spans ~90° from center to limb; aim for the
      // country's radius to occupy ~14% of the on-screen radius at zoom 1 so
      // its outline AND several neighboring countries stay in frame — the shape
      // in geographic context is the teaching point, not a disc-filling
      // close-up. At 0.26 a medium country like Tanzania filled the whole globe
      // and lost all surrounding borders; 0.14 keeps the neighbors visible.
      const targetFraction = 0.14;
      // Cap auto-fit well below the manual MAX_ZOOM. Without this, small
      // countries (San Marino) and territories (Svalbard) slam to zoom 60 and
      // the outline fills the entire disc, losing all geographic context.
      // Users can still pinch/+ in to MAX_ZOOM manually if they want detail.
      const AUTO_FIT_MAX_ZOOM = 8;
      const angularRadius = getCountryAngularRadius(geometry);
      // If the polygon is missing at call time (placeholder/partial load), fall
      // back to a modest medium-country framing rather than Math.max(zoom, 6),
      // which used to magnify to a near-blank close-up and then ratchet upward
      // on every subsequent selection.
      if (!(angularRadius > 0)) return clamp((90 * targetFraction) / 8, 1.05, AUTO_FIT_MAX_ZOOM);
      const desired = (90 * targetFraction) / angularRadius;
      return clamp(desired, 1.05, AUTO_FIT_MAX_ZOOM);
    }

    function animateToCountry(country) {
      const geometry = geometryById.get(country.id);
      if (!geometry) return;
      stopAnimation();
      const targetLatitude = geometry.f ? geometry.y : clamp(geometry.y, -62, 66);
      // Frame the country by its actual extent rather than a binary size flag,
      // and allow easing back out (no Math.max ratchet) when switching from a
      // small country to a large one.
      const targetZoom = fitZoomForCountry(geometry);
      if (prefersReducedMotion.matches) {
        longitude = geometry.x;
        latitude = targetLatitude;
        zoom = targetZoom;
        draw();
        return;
      }

      const startLongitude = longitude;
      const startLatitude = latitude;
      const startZoom = zoom;
      const deltaLongitude = normalizeLongitude(geometry.x - longitude);
      const started = root.performance.now();
      const duration = 460;
      const step = now => {
        const progress = clamp((now - started) / duration, 0, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        longitude = normalizeLongitude(startLongitude + deltaLongitude * eased);
        latitude = startLatitude + (targetLatitude - startLatitude) * eased;
        zoom = startZoom + (targetZoom - startZoom) * eased;
        draw();
        if (progress < 1) animationFrame = root.requestAnimationFrame(step);
        else animationFrame = 0;
      };
      animationFrame = root.requestAnimationFrame(step);
    }

    function setDetailValue(element, value) {
      if (element) element.textContent = String(value || '—').replace(/\b(?:about|around)\s+(?=\d)/gi, '~');
    }

    function renderPopulation(hint) {
      const original = String(hint || '—');
      const clean = original.replace(/\s*\bpeople\b/gi, '').trim();
      const match = clean.match(/^(?:(about|around|approximately)\s+|(~))?(\d[\d,]*(?:\.\d+)?)\s*(billion|million|thousand)?(?:\s*\([^)]*\))?$/i);
      const amount = match ? Number(match[3].replace(/,/g, '')) * ({billion:1e9, million:1e6, thousand:1e3}[match[4]?.toLowerCase()] || 1) : null;
      const tier = amount === null ? null : amount < 1e6 ? 1 : amount < 1e7 ? 2 : amount < 1e8 ? 3 : 4;
      setDetailValue(population, match ? `${match[1] || match[2] ? '~' : ''}${match[3]}${match[4] ? ' ' + match[4] : ''}` : clean);
      if (population) {
        population.dataset.populationTier = tier ? String(tier) : 'unknown';
        population.title = original;
      }
      const icon = document.getElementById('explorer-population-icon');
      const symbol = icon?.querySelector('use');
      icon?.classList.toggle('hidden', tier === null);
      if (symbol && tier) {
        const sprite = (symbol.getAttribute('href') || 'assets/geowars-icons.svg').split('#')[0];
        symbol.setAttribute('href', `${sprite}#icon-population-${tier}`);
      }
    }

    function clearLandmarkMedia() {
      landmarkImageObserver?.disconnect();
      landmarkImageObserver = null;
      landmarkMedia?.classList.add('hidden');
      landmarkMedia?.classList.remove('is-expanded');
      if (landmarkMediaImage) {
        landmarkMediaImage.onload = null;
        landmarkMediaImage.onerror = null;
        landmarkMediaImage.removeAttribute('src');
        landmarkMediaImage.removeAttribute('alt');
      }
      landmarkMediaToggle?.setAttribute('aria-expanded', 'false');
      landmarkMediaToggle?.removeAttribute('aria-label');
      landmarkLearnMore?.removeAttribute('href');
      if (landmarkLearnMore) landmarkLearnMore.textContent = 'Wikipedia';
      landmarkMediaSource?.removeAttribute('href');
    }

    function hideLandmarkMedia() {
      landmarkMediaRequestId += 1;
      clearLandmarkMedia();
      landmarkPlaceholder?.classList.add('hidden');
    }

    function getApprovedLandmarkCandidates(landmarkName) {
      const candidates = LANDMARK_WIKIPEDIA_CANDIDATES[landmarkName];
      return candidates || (landmarkName ? Object.freeze([landmarkName]) : EMPTY_LANDMARK_CANDIDATES);
    }

    function getLandmarkDirectCandidates(country) {
      const directCandidates = [];
      const seen = new Set();
      const addCandidate = candidate => {
        if (typeof candidate !== 'string') return;
        const title = candidate.trim();
        if (!title || seen.has(title)) return;
        seen.add(title);
        directCandidates.push(title);
      };

      (Array.isArray(country?.landmarks) ? country.landmarks : []).forEach(landmarkName => {
        if (typeof landmarkName !== 'string' || !landmarkName.trim()) return;
        const label = landmarkName.trim();
        getApprovedLandmarkCandidates(label).forEach(addCandidate);
        addCandidate(label);
      });
      return directCandidates;
    }

    function normalizeLandmarkMediaPage(page, candidateTitle, requireResponseTitle = false) {
      const imageUrl = page?.thumbnail?.source;
      const sourceUrl = page?.fullurl || page?.canonicalurl;
      const responseTitle = typeof page?.title === 'string' ? page.title.trim() : '';
      const resolvedTitle = responseTitle || candidateTitle;
      if (typeof imageUrl !== 'string' || !imageUrl
        || typeof sourceUrl !== 'string' || !sourceUrl
        || (requireResponseTitle && !responseTitle)
        || typeof resolvedTitle !== 'string' || !resolvedTitle) return null;

      // API text is untrusted. Only use Wikimedia images and English Wikipedia links.
      try {
        const image = new URL(imageUrl);
        const source = new URL(sourceUrl);
        if (image.protocol !== 'https:' || !['upload.wikimedia.org', 'thumb.wikimedia.org'].includes(image.hostname)
          || source.protocol !== 'https:' || source.hostname !== 'en.wikipedia.org'
          || image.username || image.password || source.username || source.password) return null;
      } catch (_) { return null; }

      return Object.freeze({ imageUrl, sourceUrl, resolvedTitle });
    }

    function normalizeLandmarkMediaResponse(data, candidateTitle) {
      const pages = data?.query?.pages;
      if (!pages || typeof pages !== 'object') return null;

      const [page] = Object.values(pages);
      return normalizeLandmarkMediaPage(page, candidateTitle);
    }

    function normalizeLandmarkSearchResponse(data) {
      const pages = data?.query?.pages;
      if (!pages || typeof pages !== 'object') return EMPTY_LANDMARK_CANDIDATES;

      return Object.values(pages)
        .sort((first, second) => {
          const firstIndex = Number.isFinite(first?.index) ? first.index : Number.POSITIVE_INFINITY;
          const secondIndex = Number.isFinite(second?.index) ? second.index : Number.POSITIVE_INFINITY;
          return firstIndex - secondIndex;
        })
        .map(page => normalizeLandmarkMediaPage(page, '', true))
        .filter(Boolean);
    }

    function loadLandmarkMedia(country) {
      const landmarkName = (Array.isArray(country?.landmarks) ? country.landmarks : [])
        .find(candidate => typeof candidate === 'string' && candidate.trim())?.trim();
      hideLandmarkMedia();
      if (!landmarkName || !root.fetch || !landmarkMedia || !landmarkMediaImage) return;
      landmarkPlaceholder?.classList.remove('hidden');
      if (landmarkStatus) landmarkStatus.textContent = 'Loading photo…';
      if (landmarkPlaceholderLink) {
        landmarkPlaceholderLink.textContent = landmarkName;
        landmarkPlaceholderLink.href = 'https://en.wikipedia.org/w/index.php?search=' + encodeURIComponent(`${landmarkName} ${country.name}`);
      }
      const showUnavailable = () => {
        clearLandmarkMedia();
        if (landmarkStatus) landmarkStatus.textContent = 'Photo unavailable · Wikipedia';
        landmarkPlaceholder?.classList.remove('hidden');
      };

      const requestId = landmarkMediaRequestId;
      const candidates = getLandmarkDirectCandidates(country);
      let candidateIndex = 0;
      let candidateAttemptId = 0;
      let fallbackAttempted = false;

      const displayMedia = (media, isCurrentAttempt, onImageError) => {
        clearLandmarkMedia();
        landmarkMediaImage.onload = () => {
          if (isCurrentAttempt()) {
            landmarkMedia.classList.remove('hidden');
            landmarkPlaceholder?.classList.add('hidden');
          }
        };
        landmarkMediaImage.onerror = () => {
          if (isCurrentAttempt()) onImageError();
        };
        landmarkMediaImage.alt = `${media.resolvedTitle} in ${country.name}`;
        landmarkMediaToggle?.setAttribute('aria-label', `Expand image of ${media.resolvedTitle}`);
        if (landmarkLearnMore) {
          landmarkLearnMore.href = media.sourceUrl;
          landmarkLearnMore.textContent = media.resolvedTitle;
        }
        if (landmarkMediaSource) landmarkMediaSource.href = media.sourceUrl;
        const loadImage = () => {
          if (!isCurrentAttempt()) return;
          // The image stays hidden until loaded. Start its request only when
          // the reserved placeholder approaches the viewport.
          landmarkMediaImage.loading = 'eager';
          landmarkMediaImage.src = media.imageUrl;
        };
        if (root.IntersectionObserver && landmarkPlaceholder) {
          landmarkImageObserver = new root.IntersectionObserver(entries => {
            if (!isCurrentAttempt() || !entries.some(entry => entry.isIntersecting)) return;
            landmarkImageObserver?.disconnect();
            landmarkImageObserver = null;
            loadImage();
          }, { rootMargin: '160px' });
          landmarkImageObserver.observe(landmarkPlaceholder);
        } else loadImage();
      };

      const beginFallback = () => {
        if (requestId !== landmarkMediaRequestId || fallbackAttempted) return;
        fallbackAttempted = true;
        const searchAttemptId = ++candidateAttemptId;
        const isCurrentSearchAttempt = () =>
          requestId === landmarkMediaRequestId && searchAttemptId === candidateAttemptId;

        const endpoint = 'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*'
          + '&generator=search&gsrsearch=' + encodeURIComponent(`${landmarkName} ${country.name}`)
          + '&gsrnamespace=0&gsrlimit=10&prop=pageimages|info'
          + '&piprop=thumbnail&inprop=url&pithumbsize=640';

        root.fetch(endpoint)
          .then(response => isCurrentSearchAttempt() && response.ok ? response.json() : null)
          .then(data => {
            if (!isCurrentSearchAttempt()) return;
            const fallbackCandidates = normalizeLandmarkSearchResponse(data);
            let fallbackCandidateIndex = 0;
            const tryNextFallbackCandidate = () => {
              if (requestId !== landmarkMediaRequestId) return;
              const media = fallbackCandidates[fallbackCandidateIndex++];
              if (!media) {
                showUnavailable();
                return;
              }

              const imageAttemptId = ++candidateAttemptId;
              const isCurrentImageAttempt = () =>
                requestId === landmarkMediaRequestId && imageAttemptId === candidateAttemptId;
              displayMedia(media, isCurrentImageAttempt, tryNextFallbackCandidate);
            };
            tryNextFallbackCandidate();
          })
          .catch(() => {
            if (isCurrentSearchAttempt()) showUnavailable();
          });
      };

      const tryNextCandidate = () => {
        if (requestId !== landmarkMediaRequestId) return;
        const wikipediaTitle = candidates[candidateIndex++];
        if (!wikipediaTitle) {
          beginFallback();
          return;
        }

        const attemptId = ++candidateAttemptId;
        const isCurrentAttempt = () =>
          requestId === landmarkMediaRequestId && attemptId === candidateAttemptId;
        const endpoint = 'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*'
          + '&titles=' + encodeURIComponent(wikipediaTitle)
          + '&redirects=1&prop=pageimages|info&piprop=thumbnail&inprop=url&pithumbsize=640';

        root.fetch(endpoint)
          .then(response => isCurrentAttempt() && response.ok ? response.json() : null)
          .then(data => {
            if (!isCurrentAttempt()) return;
            const media = normalizeLandmarkMediaResponse(data, wikipediaTitle);
            if (!media) {
              tryNextCandidate();
              return;
            }
            displayMedia(media, isCurrentAttempt, tryNextCandidate);
          })
          .catch(() => {
            if (isCurrentAttempt()) tryNextCandidate();
          });
      };

      tryNextCandidate();
    }

    landmarkMediaToggle?.addEventListener('click', () => {
      const expanded = landmarkMedia?.classList.toggle('is-expanded');
      landmarkMediaToggle.setAttribute('aria-expanded', String(expanded));
      const landmarkName = landmarkMediaImage?.alt?.replace(/ in .*$/, '') || 'landmark';
      landmarkMediaToggle.setAttribute('aria-label', `${expanded ? 'Collapse' : 'Expand'} image of ${landmarkName}`);
    });

    function playExplorerSound(method, ...args) {
      if (document.hidden) return;
      const audio = root.AudioEngine;
      if (!audio || typeof audio[method] !== 'function') return;
      try {
        audio.init?.();
        audio[method](...args);
      } catch (audioError) {}
    }

    function isNonRectFlag(country) {
      const code = root.AssetFallbacks?.getCountryCode?.(country);
      return code === 'NP';
    }

    // Regional-indicator flag emoji have no glyphs on Windows and most Linux
    // builds, where they render as bare ISO letters. Every flag slot therefore
    // renders an image and degrades to an explicit code chip, never to emoji.
    function renderFlagCodeInto(element, country) {
      const code = root.AssetFallbacks?.getCountryCode?.(country);
      element.replaceChildren();
      element.classList.add('is-flag-code');
      element.textContent = code || '\u2014';
    }

    function renderFlagInto(element, country) {
      if (!element || !country) return;
      element.replaceChildren();
      if (country.kind === 'continent') { element.textContent = '❄'; return; }
      if (country.kind === 'pole') {
        const symbol = document.createElement('span');
        symbol.className = 'explorer-pole-symbol';
        element.appendChild(symbol);
        return;
      }
      element.classList.remove('is-flag-code');
      if (!root.AssetFallbacks?.prepareImage) {
        renderFlagCodeInto(element, country);
        return;
      }
      const flagImage = document.createElement('img');
      flagImage.alt = '';
      if (isNonRectFlag(country)) flagImage.classList.add('is-nonrect-flag');
      element.appendChild(flagImage);
      root.AssetFallbacks.prepareImage(flagImage, 'flag', country, {
        countryName: country.name,
        alt: '',
        variant: 'compact'
      });
    }

    function resetHuntFeedback() {
      if (!huntFeedback) return;
      huntFeedback.classList.remove('is-correct', 'is-wrong');
      huntFeedback.classList.add('is-waiting');
      huntFeedbackFlag?.replaceChildren();
      if (huntFeedbackOutcome) huntFeedbackOutcome.textContent = '';
      if (huntFeedbackSelected) huntFeedbackSelected.textContent = 'Tap a country on the globe.';
      if (huntFeedbackArrow) huntFeedbackArrow.textContent = '';
      if (huntFeedbackDistance) huntFeedbackDistance.textContent = '';
      if (huntFeedbackDirection) huntFeedbackDirection.textContent = '';
    }

    function renderHuntFeedback(country, correct, hint) {
      if (!huntFeedback || !country) return;
      globeFrame.classList.remove('tap-correct', 'tap-miss');
      void globeFrame.offsetWidth;
      globeFrame.classList.add(correct ? 'tap-correct' : 'tap-miss');
      huntFeedback.classList.remove('is-waiting', 'is-correct', 'is-wrong');
      void huntFeedback.offsetWidth;
      huntFeedback.classList.add(correct ? 'is-correct' : 'is-wrong');
      renderFlagInto(huntFeedbackFlag, country);
      if (huntFeedbackOutcome) {
        huntFeedbackOutcome.textContent = correct ? 'Correct country' : 'Not the target';
      }
      if (huntFeedbackSelected) huntFeedbackSelected.textContent = country.name;
      if (correct) {
        if (huntFeedbackArrow) huntFeedbackArrow.textContent = '\u2713';
        if (huntFeedbackDistance) huntFeedbackDistance.textContent = '+1 found';
        if (huntFeedbackDirection) huntFeedbackDirection.textContent = 'Next target loading';
        return;
      }
      if (huntFeedbackArrow) huntFeedbackArrow.textContent = hint?.arrow || '\u2192';
      if (huntFeedbackDistance) huntFeedbackDistance.textContent = hint?.displayDistance || 'Keep looking';
      if (huntFeedbackDirection) {
        huntFeedbackDirection.textContent = hint
          ? hint.directionLabel + ' \u00B7 ' + hint.proximity
          : 'Try another country';
      }
    }

    function hideHuntGuidance() {
      huntGuidance?.classList.add('hidden');
      huntGuidance?.removeAttribute('aria-label');
      if (huntDirectionArrow) huntDirectionArrow.textContent = '↗';
      if (huntDistance) huntDistance.textContent = '—';
      if (huntDirection) huntDirection.textContent = 'Direction to the target';
    }

    function renderHuntGuidance(country, target) {
      const selectedGeometry = geometryById.get(country?.id);
      const targetGeometry = geometryById.get(target?.id);
      const hint = geography?.hintBetween?.(selectedGeometry, targetGeometry);
      if (!hint) {
        hideHuntGuidance();
        return null;
      }
      if (huntDirectionArrow) huntDirectionArrow.textContent = hint.arrow;
      if (huntDistance) huntDistance.textContent = hint.displayDistance;
      if (huntDirection) huntDirection.textContent = `${hint.directionLabel} · ${hint.proximity}`;
      if (huntGuidance) {
        huntGuidance.setAttribute(
          'aria-label',
          `${target.name} is approximately ${hint.displayDistance} ${hint.directionLabel} of ${country.name}. ${hint.proximity}.`
        );
        huntGuidance.classList.remove('hidden');
      }
      return hint;
    }

    function resetHuntSelection() {
      huntSelectionCard?.classList.remove('is-correct', 'is-wrong');
      huntSelectionCard?.classList.add('is-empty');
      if (huntSelectedFlag) huntSelectedFlag.replaceChildren();
      if (huntSelectionLabel) huntSelectionLabel.textContent = 'Selected';
      if (huntSelectedCountry) huntSelectedCountry.textContent = 'Tap a country';
      if (huntSelectionFeedback) huntSelectionFeedback.textContent = '';
      hideHuntGuidance();
      resetHuntFeedback();
    }

    function renderHuntTarget(country) {
      if (!country) return;
      if (huntTarget) huntTarget.textContent = country.name;
      if (huntPanelTarget) huntPanelTarget.textContent = country.name;
      renderFlagInto(huntTargetFlag, country);
      renderFlagInto(huntPanelTargetFlag, country);
    }

    function renderHuntSelection(country, correct, target) {
      if (!country || !target) return null;
      huntSelectionCard?.classList.remove('is-empty', 'is-correct', 'is-wrong');
      if (huntSelectionCard) void huntSelectionCard.offsetWidth;
      huntSelectionCard?.classList.add(correct ? 'is-correct' : 'is-wrong');
      renderFlagInto(huntSelectedFlag, country);
      if (huntSelectionLabel) huntSelectionLabel.textContent = correct ? 'Correct country' : 'Not the target';
      if (huntSelectedCountry) huntSelectedCountry.textContent = country.name;
      const hint = correct ? null : renderHuntGuidance(country, target);
      if (correct) hideHuntGuidance();
      renderHuntFeedback(country, correct, hint);
      if (huntSelectionFeedback) {
        huntSelectionFeedback.textContent = correct
          ? `You found ${target.name}. Next country coming up.`
          : hint
            ? `${target.name} is ~${hint.displayDistance} ${hint.directionLabel}. Keep looking.`
            : `${country.name} is not ${target.name}. Keep looking.`;
      }
      return hint;
    }

    function showHuntCelebration(country) {
      if (!huntCelebration || !country) return;
      if (huntCelebrationCountry) huntCelebrationCountry.textContent = country.name;
      huntCelebration.classList.remove('hidden');
      huntCelebration.classList.remove('is-active');
      void huntCelebration.offsetWidth;
      huntCelebration.classList.add('is-active');
    }

    function hideHuntCelebration() {
      huntCelebration?.classList.add('hidden');
      huntCelebration?.classList.remove('is-active');
    }
    function renderCountryCard(country, options = {}) {
      if (!country) return;
      emptyCard.classList.add('hidden');
      countryCard.classList.remove('hidden');
      const isTerritory = country.kind === 'territory';
      const isContinent = country.kind === 'continent';
      const isPole = country.kind === 'pole';
      const workshop = isPole ? country.workshop : null;
      if (workshop) countryCard.setAttribute('tabindex', '0');
      else countryCard.removeAttribute('tabindex');
      if (countryFacts) countryFacts.hidden = isPole;
      if (santaVisit) santaVisit.hidden = !workshop;
      if (workshop) {
        const workshopValues = {
          'explorer-workshop-elves': '~' + workshop.estimatedElves.toLocaleString(root.EarthlingI18n?.language !== 'en' ? root.EarthlingI18n?.locale || 'en-US' : 'en-US'),
          'explorer-workshop-salary': workshop.annualSalaryUsd.toLocaleString(root.EarthlingI18n?.language !== 'en' ? root.EarthlingI18n?.locale || 'en-US' : 'en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }),
          'explorer-workshop-big-mac': workshop.bigMacPrice,
          'explorer-workshop-coke': workshop.cocaColaPrice
        };
        for (const [id, value] of Object.entries(workshopValues)) {
          const element = document.getElementById(id);
          if (element) element.textContent = value;
        }
        const workshopFacts = document.getElementById('explorer-workshop-facts');
        workshopFacts?.replaceChildren();
        for (const text of workshop.funFacts) {
          const item = document.createElement('li');
          item.textContent = text;
          workshopFacts?.appendChild(item);
        }
      }
      const focusLabel = focusCountryButton?.querySelector('span');
      if (focusLabel) focusLabel.textContent = focusActionFor(country);
      [capital, languages, currency, neighbors].forEach(value => {
        if (value?.parentElement) value.parentElement.hidden = isContinent || isPole;
      });
      if (area?.parentElement) area.parentElement.hidden = isPole;
      if (population?.parentElement) population.parentElement.hidden = isPole;
      if (landmark?.parentElement) landmark.parentElement.hidden = isPole;
      if (identityKicker) identityKicker.textContent = isPole ? 'Geographic point selected' : isContinent ? 'Continent selected' : isTerritory ? 'Territory selected' : 'Country selected';
      if (territoryStatus) {
        const relationship = country.parentName ? ` · Connected to ${country.parentName}` : '';
        territoryStatus.textContent = isContinent || isPole ? [country.status, country.flagNote].filter(Boolean).join(' ') : isTerritory ? `${country.status}${relationship}. ${country.flagNote}${country.geometryNote ? ` ${country.geometryNote}` : ''}` : '';
        territoryStatus.classList.toggle('hidden', !isTerritory && !isContinent && !isPole);
      }
      const detailsSummary = details?.querySelector('summary');
      if (detailsSummary) detailsSummary.textContent = details.open ? 'See less' : 'See more';
      flag.replaceChildren();
      flag.hidden = isContinent || isPole;
      flag.classList.remove('is-flag-code');
      flag.setAttribute('aria-label', `${country.name} flag`);
      if (isContinent || isPole) {
        flag.removeAttribute('aria-label');
      } else if (root.AssetFallbacks?.prepareImage) {
        const flagImage = document.createElement('img');
        flagImage.alt = `${country.name} flag`;
        if (isNonRectFlag(country)) flagImage.classList.add('is-nonrect-flag');
        flag.appendChild(flagImage);
        root.AssetFallbacks.prepareImage(flagImage, 'flag', country, {
          countryName: country.name,
          alt: flagImage.alt,
          variant: 'compact'
        });
      } else {
        renderFlagCodeInto(flag, country);
      }
      name.textContent = country.name;
      region.textContent = [country.continent, country.subregion].filter((value, index, values) => value && values.indexOf(value) === index).join(' · ');
      setDetailValue(capital, country.capital);
      renderPopulation(country.population_hint);
      setDetailValue(languages, country.main_languages?.join(', '));
      renderCurrency(currency, country.currency);
      const areaText = country.area_hint || country.detail_notes?.area;
      setDetailValue(area, areaText ? areaText.replace(/square kilo(?:meters|metres)/gi, 'km²') : areaText);
      if (area) area.setAttribute('aria-label', area.textContent.replace(/km²/g, 'square kilometres'));
      setDetailValue(
        neighbors,
        country.neighbors?.length ? country.neighbors.join(', ') : 'No land borders'
      );
      setDetailValue(landmark, country.landmarks?.[0]);
      setDetailValue(fact, country.fun_facts?.[0] || country.built_in_clue);
      if (fact) fact.hidden = isPole && !country.fun_facts?.[0] && !country.built_in_clue;
      if (fact?.parentElement) {
        const additionalFacts = (country.fun_facts || []).slice(1).map(value => {
          const paragraph = document.createElement('p');
          paragraph.className = 'explorer-fact';
          setDetailValue(paragraph, value);
          return paragraph;
        });
        fact.parentElement.replaceChildren(fact, ...additionalFacts);
      }
      hideLandmarkMedia();
      pendingLandmarkCountry = options.landmarkMedia === false || isPole ? null : country;
      loadPendingLandmark();
    }

    function loadPendingLandmark() {
      if (!details?.open || !pendingLandmarkCountry) return;
      const country = pendingLandmarkCountry;
      pendingLandmarkCountry = null;
      loadLandmarkMedia(country);
    }

    details?.addEventListener('toggle', () => {
      const summary = details.querySelector('summary');
      if (summary) summary.textContent = details.open ? 'See less' : 'See more';
      loadPendingLandmark();
    });

    // Hunt lifecycle signal for the Atlas mode controller. Guarded so harnesses
    // without event support keep working.
    function emitModeChange(mode, summary) {
      if (typeof root.dispatchEvent !== 'function' || typeof CustomEvent !== 'function') return;
      root.dispatchEvent(new CustomEvent('geowars:explorer-mode', {
        detail: { mode, summary: Boolean(summary) }
      }));
    }

    function dispatchCountryEvent(country, source) {
      root.dispatchEvent(new CustomEvent('geowars:explorer-country', {
        detail: { countryId: country.id, placeId: country.id, kind: country.kind || 'country', source }
      }));
    }

    // Render the shared facts card without changing Explorer selection state.
    // The country event is retained for economics rendering, but this path does
    // not touch the camera, search, sound, or live-region selection feedback.
    function renderCountry(countryId, options = {}) {
      const country = cardsById.get(Number(countryId));
      if (!country) return;
      renderCountryCard(country);
      dispatchCountryEvent(country, options.source || 'render');
    }

    function selectCountry(countryId, options = {}) {
      const country = cardsById.get(Number(countryId));
      if (!country) return;
      playExplorerSound('playSubmitClick');
      selectedCountryId = country.id;
      hoveredCountryId = country.id;
      renderCountryCard(country);
      dismissSearch();
      searchInput.value = country.name;
      const focusAction = focusActionFor(country);
      setStatus(`${country.name} ${country.kind || 'country'} selected. Use ${focusAction} to center and magnify it.`);
      live.textContent = country.kind === 'continent'
        ? `${country.name} continent selected. Geographic South Pole at 90 degrees south. Activate Zoom to continent to center it.`
        : `${country.name} selected.${country.capital ? ` Capital: ${country.capital}.` : ''} Activate ${focusAction} to center and magnify it.`;
      // Selection no longer moves the camera by default. Exploratory taps keep
      // the current view (and neighbours) in frame; centering + auto-zoom is an
      // explicit action via focusSelectedCountry() (card button, second tap on
      // the selected country, or a second keyboard activation).
      if (options.animate === true) animateToCountry(country);
      else draw();
      syncFocusControl();
      dispatchCountryEvent(country, options.source || 'globe');
    }

    // Explicit "center + auto-zoom on the selected country" action. Kept
    // separate from selectCountry so exploratory selection stays calm; this is
    // reached via the card button, a second tap on the already-selected
    // country, or a second keyboard activation. No-op during a hunt (the hunt
    // flow owns its own camera behaviour).
    function focusSelectedCountry() {
      if (huntActive || !selectedCountryId) return;
      const country = cardsById.get(selectedCountryId);
      if (!country) return;
      animateToCountry(country);
      setStatus(`Centered on ${country.name}.`);
      live.textContent = `Centered and zoomed to ${country.name}.`;
    }

    // The card focus button only makes sense once a country is selected and we
    // are not mid-hunt.
    function syncFocusControl() {
      const available = !huntActive && Boolean(selectedCountryId);
      if (viewDetailsButton) viewDetailsButton.disabled = !available;
      if (!focusCountryButton) return;
      focusCountryButton.disabled = !available;
    }

    function viewPlaceDetails() {
      if (huntActive || !selectedCountryId || !details) return;
      const country = cardsById.get(selectedCountryId);
      if (!country) return;
      dispatchCountryEvent(country, 'details');
      details.open = true;
      root.GeoWars?.mobile?.showDetails?.();
      root.requestAnimationFrame(() => {
        details.scrollIntoView({ block: 'start', behavior: prefersReducedMotion.matches ? 'instant' : 'smooth' });
        details.focus({ preventScroll: true });
      });
    }

    function backToGlobe() {
      if (huntActive) return;
      canvas.scrollIntoView({ block: 'center', behavior: prefersReducedMotion.matches ? 'instant' : 'smooth' });
      canvas.focus({ preventScroll: true });
    }

    function setExplorerMode(mode) {
      const isHunt = mode === 'hunt';
      syncPlaceFilterControls();
      syncFocusControl();
      freeModeButton?.classList.toggle('is-active', !isHunt);
      huntModeButton?.classList.toggle('is-active', isHunt);
      freeModeButton?.setAttribute('aria-pressed', String(!isHunt));
      huntModeButton?.setAttribute('aria-pressed', String(isHunt));
      screen.classList.toggle('is-hunt-active', isHunt);
      huntHud?.classList.toggle('hidden', !isHunt);
      if (stageTitle) stageTitle.textContent = isHunt ? 'Country Hunt' : 'Explore the world';
      if (stageHeadingCopy) {
        stageHeadingCopy.textContent = isHunt
          ? 'Find as many countries as you can.'
          : 'Drag, zoom, or search the world.';
      }
    }

    function clearHuntTimers() {
      if (huntInterval) root.clearInterval(huntInterval);
      if (huntAdvanceTimeout) root.clearTimeout(huntAdvanceTimeout);
      huntInterval = 0;
      huntAdvanceTimeout = 0;
    }

    function resetHuntPauseState() {
      huntPauseReasons.clear();
      huntPausedAt = 0;
      screen.classList.remove('is-hunt-paused');
    }

    function pauseHuntClock(reason) {
      if (!huntActive || huntPauseReasons.has(reason)) return;
      updateHuntClock();
      if (!huntActive) return;
      if (huntPauseReasons.size === 0 && huntDeadline) huntPausedAt = Date.now();
      huntPauseReasons.add(reason);
      screen.classList.add('is-hunt-paused');
    }

    function resumeHuntClock(reason) {
      if (!huntPauseReasons.delete(reason)) return;
      if (huntPauseReasons.size > 0) return;
      if (huntPausedAt && huntDeadline) huntDeadline += Date.now() - huntPausedAt;
      huntPausedAt = 0;
      screen.classList.remove('is-hunt-paused');
      updateHuntClock();
      if (!huntActive || !huntDeadline) return;
      if (huntAdvanceTimeout) scheduleHuntAdvance();
      else if (huntTargetId === null) chooseNextHuntTarget();
    }

    function handleHuntVisibility() {
      if (!huntActive) return;
      if (document.hidden) {
        pauseHuntClock('document-hidden');
        return;
      }
      const wasVisibilityPaused = huntPauseReasons.has('document-hidden');
      resumeHuntClock('document-hidden');
      if (wasVisibilityPaused && huntActive && huntDeadline && !huntPauseReasons.size) {
        live.textContent = 'Country Hunt resumed. ' + huntTimeLeft + ' seconds remain.';
      }
    }

    function chooseNextHuntTarget() {
      if (!huntActive || !cards.length || huntPauseReasons.size) return;
      updateHuntClock();
      if (!huntActive) return;
      // Complete one pass through the eligible pool rather than repeating
      // completed targets within the same timed game.
      if (!huntDeck.length && lastHuntTargetId !== null) {
        endHunt(true);
        return;
      }
      const options = huntRunOptions || root.GeoWars?.activities?.getHuntOptions?.();
      const pool = options && root.GeoWarsDifficulty
        ? root.GeoWarsDifficulty.buildLevelDeck(options.level, cards, options.continent)
        : cards;
      if (!huntDeck.length) huntDeck = pool.slice();
      if (!huntDeck.length) {
        endHunt(true);
        return;
      }
      const unasked = huntDeck.filter(country => country.id !== lastHuntTargetId);
      const candidates = unasked.length ? unasked : huntDeck;
      const next = options?.level === 'adaptive' && root.GeoWarsLearning?.selectAdaptiveCountry
        ? (huntAutoSession?.select(candidates, lastHuntTargetId) || root.GeoWarsLearning.selectAdaptiveCountry(candidates, lastHuntTargetId))
        : candidates[Math.floor(Math.random() * candidates.length)];
      huntDeck.splice(huntDeck.findIndex(country => country.id === next.id), 1);
      huntTargetId = next.id;
      lastHuntTargetId = next.id;
      selectedCountryId = null;
      hoveredCountryId = null;
      renderHuntTarget(next);
      resetHuntSelection();
      hideHuntCelebration();
      huntCompare?.classList.remove('hidden');
      emptyCard.classList.add('hidden');
      countryCard.classList.add('hidden');
      setStatus(`Find ${next.name}.`);
      live.textContent = `Find ${next.name}. ${huntTimeLeft} seconds remain.`;
      playExplorerSound('playRoundStart', huntScore);
      draw();
    }

    function scheduleHuntAdvance() {
      if (huntAdvanceTimeout) root.clearTimeout(huntAdvanceTimeout);
      huntAdvanceTimeout = root.setTimeout(() => {
        // Retain the pending handle while explicitly paused. Resuming schedules
        // feedback again without consuming a target in the background.
        if (huntPauseReasons.size) return;
        huntAdvanceTimeout = 0;
        chooseNextHuntTarget();
      }, 1500);
    }

    function updateHuntClock() {
      if (!huntActive || !huntDeadline || huntPauseReasons.size) return;
      const nextTime = Math.max(0, Math.ceil((huntDeadline - Date.now()) / 1000));
      if (nextTime !== huntTimeLeft) {
        huntTimeLeft = nextTime;
        if (huntTime) huntTime.textContent = String(huntTimeLeft);
      }
      if (huntTimeLeft <= 0) endHunt(true);
    }

    let huntAutoSession = null;
    function startHunt() {
      const chosenOptions = root.GeoWars?.activities?.getHuntOptions?.();
      if (root.GeoWars?.gameAccess?.isLocked(chosenOptions?.level || 'adaptive', 'hunt')) {
        root.GeoWars.gameAccess.request('hunt', chosenOptions?.level || 'adaptive');
        return;
      }
      if (huntActive && huntDeadline) {
        void root.GeoWarsLeaderboard?.finishRun(huntLeaderboardRun, {
          score: huntScore, correct: huntScore, total: huntGuesses, duration: 60 - huntTimeLeft
        });
      }
      huntLeaderboardRun = null;
      huntRunOptions = { level: chosenOptions?.level || 'adaptive', continent: chosenOptions?.continent || 'all' };
      huntAutoSession = huntRunOptions.level === 'adaptive' ? root.GeoWarsLearning?.createAdaptiveSession?.() : null;
      clearHuntTimers();
      const sessionId = ++huntSessionId;
      stopAnimation();
      resetGlobeView();
      centeredCountryId = null;
      huntActive = true;
      huntDeadline = 0;
      resetHuntPauseState();
      huntTimeLeft = 60;
      huntScore = 0;
      huntGuesses = 0;
      huntTargetId = null;
      lastHuntTargetId = null;
      huntDeck = [];
      selectedCountryId = null;
      hoveredCountryId = null;
      dismissSearch();
      searchInput.value = '';
      huntSummary?.classList.add('hidden');
      huntCompare?.classList.add('hidden');
      hideHuntCelebration();
      resetHuntSelection();
      if (huntTime) huntTime.textContent = '60';
      if (huntScoreElement) huntScoreElement.textContent = '0';
      if (huntTarget) huntTarget.textContent = 'Get ready…';
      setExplorerMode('hunt');
      if (document.hidden) pauseHuntClock('document-hidden');
      setStatus('Loading your first country…');
      loadGeometry().then(loadedCountries => {
        if (!huntActive || sessionId !== huntSessionId || loadedCountries.length < cards.length) return;
        // Geometry may finish loading after the player has signed out.
        if (root.GeoWars?.gameAccess?.isLocked(huntRunOptions.level, 'hunt')) {
          endHunt(false);
          root.GeoWars.gameAccess.request('hunt', huntRunOptions.level);
          return;
        }
        huntDeadline = Date.now() + 60000;
        root.EarthlingUsage?.count('game_start');
        huntLeaderboardRun = root.GeoWarsLeaderboard?.beginRun({ mode: 'hunt', level: huntRunOptions.level, region: huntRunOptions.continent });
        if (huntPauseReasons.size) huntPausedAt = Date.now();
        chooseNextHuntTarget();
        if (!huntActive) return;
        huntInterval = root.setInterval(updateHuntClock, 250);
        canvas.focus({ preventScroll: true });
      });
      emitModeChange('hunt', false);
    }

    function endHunt(showSummary = true) {
      if (huntActive && huntDeadline && huntTimeLeft <= 0) root.EarthlingUsage?.count('game_complete');
      if (huntActive && huntDeadline && huntTimeLeft <= 0) root.EarthlingAdBreaks?.completedRound();
      const completedScore = huntScore;
      if (huntActive && huntDeadline) {
        void root.GeoWarsLeaderboard?.finishRun(huntLeaderboardRun, {
          score: huntScore, correct: huntScore, total: huntGuesses, duration: 60 - huntTimeLeft
        });
        huntLeaderboardRun = null;
      }
      huntSessionId += 1;
      clearHuntTimers();
      huntActive = false;
      huntDeadline = 0;
      resetHuntPauseState();
      huntTargetId = null;
      hideHuntCelebration();
      huntCompare?.classList.add('hidden');
      setExplorerMode('free');
      if (showSummary) {
        emptyCard.classList.add('hidden');
        countryCard.classList.add('hidden');
        huntSummary?.classList.remove('hidden');
        if (huntFinalScore) huntFinalScore.textContent = String(completedScore);
        if (huntAvgGuesses) {
          if (completedScore > 0) {
            const avg = (huntGuesses / completedScore).toFixed(1);
            huntAvgGuesses.textContent = `Avg ${avg} ${avg === '1.0' ? 'guess' : 'guesses'} per country.`;
            huntAvgGuesses.classList.remove('hidden');
          } else {
            huntAvgGuesses.classList.add('hidden');
          }
        }
        setStatus(`Country Hunt complete. ${completedScore} ${completedScore === 1 ? 'country' : 'countries'} found.`);
        const completeLabel = root.EarthlingI18n?.text('Country Hunt complete') || 'Country Hunt complete';
        const foundLabel = root.EarthlingI18n?.text('Countries found') || 'Countries found';
        live.textContent = `${completeLabel}. ${foundLabel}: ${completedScore}.`;
        playExplorerSound('playGameEnd');
      }
      draw();
      emitModeChange('free', showSummary);
      if (showSummary) root.GeoWars?.feedback?.pulseScore(huntFinalScore);
    }

    function showFreeExplorer() {
      endHunt(false);
      dismissHuntSummary();
      setStatus(geometryState === 'partial'
        ? 'Country globe ready. Territory outlines are temporarily unavailable.'
        : 'Drag to explore. Select a country or territory to learn more.');
      canvas.focus({ preventScroll: true });
    }

    // Hide the Country Hunt summary and restore the free-explore card without
    // changing status text, focus, or camera. No-op while a hunt is running.
    function dismissHuntSummary() {
      if (huntActive) return false;
      huntSummary?.classList.add('hidden');
      huntCompare?.classList.add('hidden');
      if (selectedCountryId) {
        renderCountryCard(cardsById.get(selectedCountryId));
      } else {
        // Show the "select a country" placeholder before a selection. On
        // narrow/mobile layouts the globe leads the experience instead, so
        // CSS hides .explorer-empty-card below the mobile breakpoint.
        emptyCard.classList.remove('hidden');
        countryCard.classList.add('hidden');
      }
      syncFocusControl();
      return true;
    }

    function handleCountryActivation(countryId, options = {}) {
      if (!isPlaceAvailable(cardsById.get(Number(countryId)))) return;
      if (!huntActive) {
        // Activating the already-selected country is the "confirm" gesture that
        // centers and zooms — the deliberate second step after an exploratory
        // first selection. A different country just selects (no camera move).
        if (Number(countryId) === selectedCountryId) {
          focusSelectedCountry();
        } else {
          selectCountry(countryId, options);
        }
        return;
      }
      updateHuntClock();
      if (!huntActive) return;
      const country = cardsById.get(Number(countryId));
      const target = cardsById.get(huntTargetId);
      if (!country || !target || huntAdvanceTimeout || huntPauseReasons.size) return;
      selectedCountryId = country.id;
      hoveredCountryId = country.id;
      huntGuesses += 1;
      if (huntRunOptions?.level === 'adaptive') {
        huntAutoSession?.record(target.id, country.id === target.id);
        root.GeoWarsGameProgression?.answer?.(huntLeaderboardRun, target, country.id === target.id);
        root.GeoWarsLearning?.record(target.id, country.id === target.id);
      }
      if (country.id === target.id) {
        huntScore += 1;
        if (huntScoreElement) huntScoreElement.textContent = String(huntScore);
        root.GeoWars?.feedback?.pulseScore(huntScoreElement);
        renderHuntSelection(country, true, target);
        showHuntCelebration(country);
        playExplorerSound('playCorrect', 3, huntScore);
        root.GeoWarsHaptics?.play?.('correct');
        setStatus(`Correct — ${country.name}.`);
        live.textContent = `Correct. You found ${country.name}. ${huntScore} ${huntScore === 1 ? 'country' : 'countries'} found.`;
        draw();
        scheduleHuntAdvance();
      } else {
        const hint = renderHuntSelection(country, false, target);
        if (hint?.proximity === 'Nearby') playExplorerSound('playNearMiss');
        else playExplorerSound('playWrong');
        root.GeoWarsHaptics?.play?.(hint?.proximity === 'Nearby' ? 'near' : 'wrong');
        const guidanceCopy = hint ? ` ${hint.displayDistance} ${hint.directionLabel}.` : '';
        setStatus(`You selected ${country.name}.${guidanceCopy} Keep looking for ${target.name}.`);
        live.textContent = `${country.name} is not the target.${guidanceCopy} Keep looking for ${target.name}.`;
        draw();
      }
    }    function dismissSearch() {
      activeSearchIndex = -1;
      searchMatches = [];
      searchList.replaceChildren();
      searchList.classList.add('hidden');
      searchInput.setAttribute('aria-expanded', 'false');
      searchInput.removeAttribute('aria-activedescendant');
    }

    function chooseSearchResult(index) {
      const country = searchMatches[index];
      if (!country) return;
      selectCountry(country.id, { source: 'search', animate: false });
      animateToCountry(country, 0);
      searchInput.focus({ preventScroll: true });
    }

    function renderSearchResults() {
      if (huntActive) return;
      const query = searchInput.value.trim().toLocaleLowerCase('en');
      searchList.replaceChildren();
      activeSearchIndex = -1;
      if (!query) {
        dismissSearch();
        return;
      }

      searchMatches = explorerCards
        .filter(country => matchesPlaceFilter(country))
        .filter(country => [country.name, ...(country.aliases || [])].some(name => root.EarthlingCountryNames?.matches(name, query) ?? name.toLocaleLowerCase('en').includes(query)))
        .sort((first, second) => {
          const firstStarts = first.name.toLocaleLowerCase('en').startsWith(query) ? 0 : 1;
          const secondStarts = second.name.toLocaleLowerCase('en').startsWith(query) ? 0 : 1;
          return firstStarts - secondStarts || first.name.localeCompare(second.name);
        })
        .slice(0, 8);

      if (!searchMatches.length) {
        const noResults = document.createElement('p');
        noResults.className = 'explorer-search-empty';
        noResults.textContent = placeFilter === 'countries' ? 'No countries found.'
          : placeFilter === 'regions' ? 'No territories or regions found.' : 'No places found.';
        searchList.appendChild(noResults);
      } else {
        searchMatches.forEach((country, index) => {
          const option = document.createElement('button');
          option.type = 'button';
          option.id = `explorer-search-option-${index}`;
          option.className = 'explorer-search-option';
          option.setAttribute('role', 'option');
          option.setAttribute('aria-selected', 'false');
          const resultType = country.kind === 'pole' ? 'Geographic North Pole · Santa' : country.kind === 'continent' ? 'Continent' : country.kind === 'territory'
            ? `Territory · ${country.parentName || country.subregion}`
            : country.continent;
          const flag = document.createElement('span');
          flag.className = 'explorer-search-option-flag';
          flag.setAttribute('aria-hidden', 'true');
          const name = document.createElement('strong');
          name.textContent = country.name;
          const context = document.createElement('small');
          context.textContent = resultType;
          option.appendChild(flag);
          option.appendChild(name);
          option.appendChild(context);
          renderFlagInto(flag, country);
          option.addEventListener('pointerdown', event => {
            // Keep mouse focus in the combobox. Touch must retain its native
            // click, and the popup must stay in place until that click arrives.
            if (event.pointerType !== 'touch') event.preventDefault();
          });
          option.addEventListener('click', () => chooseSearchResult(index));
          searchList.appendChild(option);
        });
      }

      searchList.classList.remove('hidden');
      searchInput.setAttribute('aria-expanded', 'true');
    }

    function setActiveSearchIndex(nextIndex) {
      if (!searchMatches.length) return;
      activeSearchIndex = (nextIndex + searchMatches.length) % searchMatches.length;
      Array.from(searchList.querySelectorAll('[role="option"]')).forEach((option, index) => {
        const active = index === activeSearchIndex;
        option.classList.toggle('is-active', active);
        option.setAttribute('aria-selected', String(active));
      });
      const activeOption = document.getElementById(`explorer-search-option-${activeSearchIndex}`);
      if (activeOption) {
        searchInput.setAttribute('aria-activedescendant', activeOption.id);
        activeOption.scrollIntoView({ block: 'nearest' });
      }
    }

    function renderMusicControl(playbackState) {
      if (!musicButton) return;
      const music = root.BackgroundMusic;
      const muted = music?.isMuted?.() || false;
      const playing = typeof playbackState === 'boolean'
        ? playbackState
        : !!music?.isPlaying?.();
      musicButton.setAttribute('aria-checked', String(!muted && playing));
      musicButton.setAttribute('aria-label', 'Music');
      musicButton.dataset.playing = String(playing);
      if (musicButtonLabel) musicButtonLabel.textContent = 'Music';
      if (musicButtonUse) {
        const href = muted
          ? 'assets/geowars-icons.svg#icon-sound-muted'
          : 'assets/geowars-icons.svg#icon-sound';
        musicButtonUse.setAttribute('href', href);
        musicButtonUse.setAttributeNS('http://www.w3.org/1999/xlink', 'href', href);
      }
    }

    function startExplorerMusic() {
      const music = root.BackgroundMusic;
      if (!music || music.isMuted?.()) {
        renderMusicControl(false);
        return Promise.resolve(false);
      }
      if (music.isPlaying?.()) { renderMusicControl(true); return Promise.resolve(true); }
      if (musicButtonLabel) musicButtonLabel.textContent = 'Music';
      try {
        return Promise.resolve(music.start()).then(playing => {
          renderMusicControl(!!playing && !!music.isPlaying?.());
          return !!playing;
        });
      } catch (musicError) {
        renderMusicControl(false);
        return Promise.resolve(false);
      }
    }

    function stopExplorerMusic() {
      try { root.BackgroundMusic?.stop?.(); } catch (_) { /* Music never blocks navigation. */ }
      renderMusicControl(false);
    }

    function toggleExplorerMusic() {
      const music = root.BackgroundMusic;
      if (!music) return;
      const currentlyMuted = music.isMuted?.() || false;
      try {
        if (currentlyMuted) {
          music.setMuted(false);
          if (!music.isPlaying?.()) startExplorerMusic();
          else renderMusicControl(true);
        } else if (!music.isPlaying?.()) {
          startExplorerMusic();
        } else {
          music.setMuted(true);
          renderMusicControl(false);
        }
      } catch (musicError) {
        renderMusicControl(false);
      }
    }

    function renderHapticsControl() {
      if (!hapticsButton) return;
      const haptics = root.GeoWarsHaptics;
      const supported = !!haptics?.isSupported?.();
      screen.classList.toggle('has-haptics', supported);
      hapticsButton.classList.toggle('hidden', !supported);
      if (!supported) return;
      const enabled = !!haptics.isEnabled?.();
      hapticsButton.setAttribute('aria-pressed', String(enabled));
      hapticsButton.setAttribute('aria-label', enabled ? 'Turn haptics off' : 'Turn haptics on');
      if (hapticsButtonLabel) hapticsButtonLabel.textContent = enabled ? 'Haptics on' : 'Haptics off';
    }

    function toggleExplorerHaptics() {
      root.GeoWarsHaptics?.toggle?.();
      renderHapticsControl();
    }

    function retryGeometry() {
      if (geometryState === 'loading') return;
      if (huntActive) {
        startHunt();
        return;
      }
      loadGeometry().then(loadedCountries => {
        if (loadedCountries.length < cards.length) return;
        root.requestAnimationFrame(() => {
          resize();
          canvas.focus({ preventScroll: true });
        });
      });
    }

    function useSearchFallback() {
      showFreeExplorer();
      setStatus('The map is unavailable. Search for any country or territory to view its facts.');
      searchInput.focus({ preventScroll: true });
    }

    function refreshGeometryErrorCopy() {
      if (error.classList.contains('hidden') || !errorCopy) return;
      errorCopy.textContent = root.navigator?.onLine === false
        ? 'You appear to be offline. Reconnect, then try again.'
        : 'Connection restored. Try loading the map again.';
    }

    function openExplorer() {
      opened = true;
      try { root.AudioEngine?.init?.(); } catch (audioError) {}
      renderMusicControl(false);
      navigation?.showExplorer?.();
      // Default the globe to Canada on the first open (mirrors the Shapes view's
      // default outline) so the experience leads with a real country card rather
      // than the empty placeholder. Only applies once and never during a hunt;
      // returning home still clears back to the unselected state.
      if (!defaultSelectionApplied && !huntActive && selectedCountryId === null) {
        defaultSelectionApplied = true;
        const defaultCountry = cardsById.get(2); // Canada
        if (defaultCountry && isPlaceAvailable(defaultCountry)) {
          selectedCountryId = defaultCountry.id;
          hoveredCountryId = defaultCountry.id;
          renderCountryCard(defaultCountry);
          dispatchCountryEvent(defaultCountry, 'initial');
        }
      }
      // Establish the focus button's disabled state on open: with no country
      // selected (and no hunt running) "Zoom to country" has nothing to act on.
      syncFocusControl();
      setStatus(selectedCountryId
        ? `${getCountryName(selectedCountryId)} selected. Use Zoom to country to center and magnify it.`
        : 'Drag to explore. Select a country or territory to learn more.');
      loadGeometry().then(() => root.requestAnimationFrame(() => {
        resize();
        if (selectedCountryId) animateToCountry(cardsById.get(selectedCountryId));
      }));
    }

    function returnHome() {
      stopAnimation();
      endHunt(false);
      // Explorer is the app's home screen, so navigating "home" from within it
      // must reset selection/view state itself: showScreen() is a no-op when
      // Explorer is already visible, and openExplorer() would otherwise
      // re-center on a still-selected country instead of returning to the
      // default, unselected view.
      selectedCountryId = null;
      hoveredCountryId = null;
      centeredCountryId = null;
      syncFocusControl();
      resetGlobeView();
      try { root.BackgroundMusic?.stop?.(); } catch (musicError) {}
      renderMusicControl(false);
      showFreeExplorer();
      live.textContent = status.textContent;
      navigation?.showHome?.();
    }

    openButton.addEventListener('click', () => {
      openExplorer();
      showFreeExplorer();
    });
    const landingGlobeShell = document.getElementById('landing-globe-shell');
    landingGlobeShell?.addEventListener('click', () => {
      openExplorer();
      showFreeExplorer();
    });
    renderHapticsControl();
    syncPlaceFilterControls();
    placeFilterButtons.forEach(button => button.addEventListener('click', () => {
      setPlaceFilter(button.dataset.explorerPlaceFilter);
    }));
    syncGlobeControls();
    openHuntButton?.addEventListener('click', () => {
      openExplorer();
      startHunt();
    });
    freeModeButton?.addEventListener('click', showFreeExplorer);
    huntModeButton?.addEventListener('click', startHunt);
    huntExitButton?.addEventListener('click', () => endHunt(true));
    huntAgainButton?.addEventListener('click', () => {
      const owner = root.GeoWarsProfiles?.active()?.id;
      if (root.EarthlingAdBreaks) root.EarthlingAdBreaks.replay(startHunt, () => !huntActive && !huntSummary.classList.contains('hidden') && owner === root.GeoWarsProfiles?.active()?.id);
      else startHunt();
    });
    huntFreeButton?.addEventListener('click', () => {
      if (root.GeoWars?.activities) root.GeoWars.activities.home({ focus: true });
      else showFreeExplorer();
    });
    focusCountryButton?.addEventListener('click', focusSelectedCountry);
    viewDetailsButton?.addEventListener('click', viewPlaceDetails);
    backToGlobeButton?.addEventListener('click', backToGlobe);
    homeButtons.forEach(button => button.addEventListener('click', returnHome));
    musicButton?.addEventListener('click', toggleExplorerMusic);
    hapticsButton?.addEventListener('click', toggleExplorerHaptics);
    geometryRetryButton?.addEventListener('click', retryGeometry);
    searchFallbackButton?.addEventListener('click', useSearchFallback);
    document.addEventListener('visibilitychange', handleHuntVisibility);
    root.addEventListener('pagehide', () => pauseHuntClock('document-hidden'));
    root.addEventListener('pageshow', () => {
      if (!document.hidden) handleHuntVisibility();
    });
    root.addEventListener('online', refreshGeometryErrorCopy);
    root.addEventListener('offline', refreshGeometryErrorCopy);
    // Multiplicative steps keep the full 1-60 range reachable in a dozen taps and
    // feel constant at every altitude, unlike the previous fixed increments.
    zoomInButton.addEventListener('click', () => setZoom(zoom * ZOOM_STEP));
    zoomOutButton.addEventListener('click', () => setZoom(zoom / ZOOM_STEP));
    [['btn-explorer-rotate-left', -15], ['btn-explorer-rotate-right', 15]].forEach(([id, step]) => {
      document.getElementById(id)?.addEventListener('click', () => {
        stopAnimation();
        hoveredCountryId = null;
        setRotation(longitude + step / zoom, latitude);
        setStatus('Drag to rotate, or use the rotation arrows.');
      });
    });
    resetButton.addEventListener('click', () => {
      stopAnimation();
      resetGlobeView();
      hoveredCountryId = null;
      setStatus(huntActive
        ? `Find ${getCountryName(huntTargetId)}.`
        : selectedCountryId
          ? `${getCountryName(selectedCountryId)} selected.`
          : 'Drag to explore. Select a country or territory to learn more.');
      draw();
      canvas.focus({ preventScroll: true });
    });

    searchInput.addEventListener('input', renderSearchResults);
    searchInput.addEventListener('focus', () => {
      if (searchInput.value.trim()) renderSearchResults();
    });
    searchInput.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveSearchIndex(activeSearchIndex + 1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveSearchIndex(activeSearchIndex - 1);
      } else if (event.key === 'Enter' && activeSearchIndex >= 0) {
        event.preventDefault();
        chooseSearchResult(activeSearchIndex);
      } else if (event.key === 'Escape') {
        event.preventDefault();
        dismissSearch();
      }
    });

    document.addEventListener('pointerdown', event => {
      if (!event.target.closest('.explorer-search')) dismissSearch();
    });

    canvas.addEventListener('pointerdown', event => {
      stopAnimation();
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      canvas.setPointerCapture(event.pointerId);
      if (pointers.size === 1) {
        primaryPointerId = event.pointerId;
        dragging = true;
        startX = lastX = event.clientX;
        startY = lastY = event.clientY;
        dragDistance = 0;
      } else if (pointers.size === 2) {
        const [first, second] = [...pointers.values()];
        pinchDistance = Math.hypot(second.x - first.x, second.y - first.y);
        pinchZoom = zoom;
        pinchCenter = { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
      }
      globeFrame.classList.add('is-dragging');
    });

    canvas.addEventListener('pointermove', event => {
      if (pointers.has(event.pointerId)) {
        pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      }

      if (pointers.size >= 2) {
        const [first, second] = [...pointers.values()];
        const nextDistance = Math.hypot(second.x - first.x, second.y - first.y);
        const nextCenter = { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
        if (pinchCenter) {
          setRotation(longitude - (nextCenter.x - pinchCenter.x) * 0.38 / Math.sqrt(zoom),
            latitude + (nextCenter.y - pinchCenter.y) * 0.28 / Math.sqrt(zoom), true);
        }
        pinchCenter = nextCenter;
        if (pinchDistance > 0) setZoom(pinchZoom * nextDistance / pinchDistance, true);
        dragDistance = Math.max(dragDistance, 12);
        return;
      }

      if (dragging && event.pointerId === primaryPointerId) {
        const deltaX = event.clientX - lastX;
        const deltaY = event.clientY - lastY;
        dragDistance = Math.max(
          dragDistance,
          Math.hypot(event.clientX - startX, event.clientY - startY)
        );
        const dragScale = Math.sqrt(zoom);
        setRotation(
          longitude - deltaX * 0.38 / dragScale,
          latitude + deltaY * 0.28 / dragScale,
          true
        );
        lastX = event.clientX;
        lastY = event.clientY;
        return;
      }

      if (!dragging && countries.length) {
        const nextHovered = readCountryAt(event.clientX, event.clientY);
        if (nextHovered !== hoveredCountryId) {
          hoveredCountryId = nextHovered;
          if (huntActive) {
            setStatus(nextHovered
              ? `Select this country to find ${getCountryName(huntTargetId)}.`
              : `Find ${getCountryName(huntTargetId)}.`);
          } else {
            setStatus(nextHovered
              ? `${getCountryName(nextHovered)}. Select to learn more.`
              : selectedCountryId
                ? `${getCountryName(selectedCountryId)} selected.`
                : 'Drag to explore. Select a country or territory to learn more.');
          }
          draw();
        }
      }
    });

    function finishPointer(event) {
      const wasPrimary = event.pointerId === primaryPointerId;
      const releasePoint = pointers.get(event.pointerId) || {
        x: event.clientX,
        y: event.clientY
      };
      pointers.delete(event.pointerId);
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }

      if (!pointers.size) {
        dragging = false;
        // Flush the final view and restore its hit map before the next tap.
        draw();
        primaryPointerId = null;
        pinchDistance = 0;
        pinchCenter = null;
        globeFrame.classList.remove('is-dragging');
        if (event.type !== 'pointercancel' && wasPrimary && dragDistance < 7 && countries.length) {
          const countryId = readCountryAt(releasePoint.x, releasePoint.y);
          if (countryId) handleCountryActivation(countryId, { source: event.pointerType || 'pointer' });
        } else if (dragDistance >= 7) {
          setStatus(huntActive
            ? `Find ${getCountryName(huntTargetId)}. Press Enter to choose the centered country.`
            : centeredCountryId
              ? `${getCountryName(centeredCountryId)} centered. Press Enter to select.`
              : 'Drag to explore. Select a country or territory to learn more.');
        }
      } else if (wasPrimary) {
        const [nextPointerId, nextPointer] = pointers.entries().next().value;
        primaryPointerId = nextPointerId;
        startX = lastX = nextPointer.x;
        startY = lastY = nextPointer.y;
      }
    }

    canvas.addEventListener('pointerup', finishPointer);
    canvas.addEventListener('pointercancel', finishPointer);
    canvas.addEventListener('pointerleave', event => {
      if (dragging || pointers.has(event.pointerId)) return;
      hoveredCountryId = null;
      setStatus(huntActive
        ? `Find ${getCountryName(huntTargetId)}.`
        : selectedCountryId
          ? `${getCountryName(selectedCountryId)} selected.`
          : 'Drag to explore. Select a country or territory to learn more.');
      draw();
    });
    canvas.addEventListener('wheel', event => {
      // A mouse wheel over the globe zooms. Touch-first devices retain page
      // scrolling; modified wheel events also support trackpad pinch zoom.
      const mouseAvailable = root.matchMedia('(any-hover: hover) and (any-pointer: fine)').matches;
      if (!mouseAvailable && !event.ctrlKey && !event.metaKey) return;
      if (!countries.length || !event.deltaY) return;
      event.preventDefault();
      stopAnimation();
      setZoom(zoom * (event.deltaY < 0 ? 1.14 : 1 / 1.14), true);
    }, { passive: false });
    canvas.addEventListener('keydown', event => {
      const rotation = {
        ArrowLeft: [-10, 0],
        ArrowRight: [10, 0],
        ArrowUp: [0, 7],
        ArrowDown: [0, -7]
      };
      if (rotation[event.key]) {
        event.preventDefault();
        stopAnimation();
        setRotation(
          longitude + rotation[event.key][0] / zoom,
          latitude + rotation[event.key][1] / zoom
        );
        setStatus(huntActive
          ? `Find ${getCountryName(huntTargetId)}. Press Enter to choose the centered country.`
          : centeredCountryId
            ? centeredCountryId === selectedCountryId
              ? `${getCountryName(centeredCountryId)} selected. Press Enter again to zoom in.`
              : `${getCountryName(centeredCountryId)} centered. Press Enter to select.`
            : 'Use arrow keys to explore.');
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        setZoom(zoom * ZOOM_STEP);
      } else if (event.key === '-' || event.key === '_') {
        event.preventDefault();
        setZoom(zoom / ZOOM_STEP);
      } else if (event.key === 'Home') {
        event.preventDefault();
        resetButton.click();
      } else if ((event.key === 'Enter' || event.key === ' ') && centeredCountryId) {
        event.preventDefault();
        handleCountryActivation(centeredCountryId, { source: 'keyboard' });
      }
    });

    const resizeObserver = new ResizeObserver(() => {
      if (!opened || screen.classList.contains('hidden')) return;
      root.cancelAnimationFrame(resizeFrame);
      resizeFrame = root.requestAnimationFrame(resize);
    });
    resizeObserver.observe(globeFrame);

    root.GeoWars = root.GeoWars || {};
    root.GeoWars.explorer = {
      open: openExplorer,
      close: returnHome,
      startMusic: startExplorerMusic,
      stopMusic: stopExplorerMusic,
      renderCountry,
      selectCountry,
      focusSelectedCountry,
      setPlaceFilter,
      dismissSearch,
      startHunt,
      endHunt,
      dismissHuntSummary,
      pauseHunt: pauseHuntClock,
      resumeHunt: resumeHuntClock,
      submitCountry: handleCountryActivation,
      getState: () => ({
        opened,
        placeFilter,
        longitude,
        latitude,
        zoom,
        selectedCountryId,
        hoveredCountryId,
        centeredCountryId,
        huntActive,
        huntTimeLeft,
        huntScore,
        huntGuesses,
        huntTargetId,
        huntPaused: huntPauseReasons.size > 0,
        geometryState,
        geometryReady: countries.length === explorerCards.length,
        territoryGeometryReady
      })
    };

    // The country Explorer is the app's home experience. The controller is
    // initialized after app.js, so open it once the DOM and data hooks exist.
    if (
      !screen.classList.contains('hidden') &&
      typeof root.requestAnimationFrame === 'function' &&
      typeof document.head?.appendChild === 'function'
    ) openExplorer();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeExplorer, { once: true });
  } else {
    initializeExplorer();
  }
}(window));
