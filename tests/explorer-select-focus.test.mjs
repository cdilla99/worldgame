import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

// Regression coverage for decoupling selection from camera movement in the
// World Explorer. Before this change, a single tap/selection immediately
// re-centered and auto-zoomed the globe, yanking the view away from the
// surrounding countries. Now selection only shows the info card; centering +
// auto-zoom is an explicit action (the "Zoom to country" card button, a second
// activation of the already-selected country, or a second keyboard Enter),
// exposed as explorer.focusSelectedCountry().
//
// animateToCountry() requires loaded geometry and RAF, neither of which the
// minimal fixture provides, so camera math is asserted at the source level
// (mirroring tests/country-hunt.test.mjs). The observable focus-button state
// and the select-does-not-animate contract are asserted behaviorally.

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(testDirectory, '..');
const explorerSource = fs.readFileSync(path.join(root, 'globe-explorer.js'), 'utf8');
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

class FakeClassList {
  constructor(initial = '') { this.values = new Set(initial.split(/\s+/).filter(Boolean)); }
  add(...names) { names.forEach(name => this.values.add(name)); }
  remove(...names) { names.forEach(name => this.values.delete(name)); }
  contains(name) { return this.values.has(name); }
  toggle(name, force) {
    const next = force === undefined ? !this.values.has(name) : Boolean(force);
    if (next) this.values.add(name); else this.values.delete(name);
    return next;
  }
}

class FakeElement {
  constructor(tag = 'div', id = '') {
    this.tagName = tag.toUpperCase();
    this.id = id;
    this.classList = new FakeClassList('');
    this.attributes = new Map();
    this.listeners = new Map();
    this.children = [];
    this.dataset = {};
    this.style = {};
    this.clientWidth = this.clientHeight = 560;
    this.textContent = '';
    this.value = '';
    this.disabled = false;
  }
  addEventListener(type, listener) {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(listener);
    this.listeners.set(type, listeners);
  }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  removeAttribute(name) { this.attributes.delete(name); }
  appendChild(child) { this.children.push(child); child.parentNode = this; return child; }
  replaceChildren(...children) { this.children = []; children.forEach(child => this.appendChild(child)); }
  remove() {}
  querySelector() { return null; }
  querySelectorAll() { return []; }
  closest() { return null; }
  focus(options) { this.focusOptions = options; }
  scrollIntoView(options) { this.scrollOptions = options; }
  click() { (this.listeners.get('click') ?? []).forEach(listener => listener({ preventDefault() {} })); }
  dispatch(type, event = {}) {
    const dispatched = { preventDefault() {}, target: this, ...event };
    (this.listeners.get(type) ?? []).forEach(listener => listener(dispatched));
  }
  getContext() { return createCanvasContext(); }
  getBoundingClientRect() { return { left: 0, top: 0, width: 560, height: 560 }; }
  setPointerCapture() {}
  releasePointerCapture() {}
  hasPointerCapture() { return false; }
}

function createCanvasContext() {
  return new Proxy({}, {
    get(target, property) {
      if (property === 'getImageData') return () => ({ data: [0, 0, 0, 0] });
      if (property === 'createLinearGradient' || property === 'createRadialGradient') return () => ({ addColorStop() {} });
      return target[property] ?? (() => {});
    },
    set(target, property, value) { target[property] = value; return true; }
  });
}

function createHarness({ includePlaces = false, geometryReady = false, northPole = false, reducedMotion = false, atlas = false } = {}) {
  const elements = new Map();
  const homeButtons = [];
  const getElement = id => {
    if (!elements.has(id)) {
      const element = new FakeElement('div', id);
      if (id === 'explorer-empty-card' || id === 'explorer-landmark-media') element.classList.add('hidden');
      if (id === 'btn-explorer-home') homeButtons.push(element);
      elements.set(id, element);
    }
    return elements.get(id);
  };
  const document = {
    readyState: 'complete',
    hidden: false,
    getElementById: getElement,
    querySelector: selector => selector.startsWith('#') ? getElement(selector.slice(1)) : null,
    querySelectorAll: selector => selector === '[data-explorer-home]' ? [getElement('btn-explorer-home')]
      : selector === '[data-explorer-place-filter]' ? ['countries', 'regions', 'all'].map(filter => {
        const button = getElement(`filter-${filter}`);
        button.dataset.explorerPlaceFilter = filter;
        return button;
      }) : [],
    createElement: tag => new FakeElement(tag),
    head: { appendChild() {} },
    addEventListener() {}
  };
  const country = {
    id: 42,
    name: 'Fixture Country',
    flag: '🏳️',
    continent: 'Africa',
    subregion: 'Fixture region',
    landmarks: [],
    main_languages: ['Fixture'],
    neighbors: [],
    kind: 'country'
  };
  class ResizeObserver { observe() {} disconnect() {} }
  class CustomEvent { constructor(type, options = {}) { this.type = type; this.detail = options.detail; } }
  const events = [];
  const audioCalls = [];
  const animationFrames = [];
  const featureContext = { window: {} };
  if (northPole) vm.runInNewContext(fs.readFileSync(new URL('../data/geographic-features.js', import.meta.url), 'utf8'), featureContext);
  const poleCard = featureContext.window.GeoWarsExplorerFeatures?.find(place => place.id === 2002);
  const root = {
    document,
    ...(geometryReady ? { GeoWarsGlobeCountries: [
      { i: country.id, c: 'XX', x: 0, y: 0, s: 0, p: [] },
      ...(atlas ? [{ i: 43, c: 'XY', x: -74, y: 4, s: 0, p: [] }] : [])
    ], GeoWarsGlobeTerritories: [] } : {}),
    GeoWarsExplorerTerritories: includePlaces ? [{
      ...country, id: 1014, name: 'Greenland', kind: 'territory', capital: 'Nuuk',
      status: 'Self-governing territory', flagNote: 'Greenland flag', aliases: ['Kalaallit Nunaat']
    }] : [],
    GeoWarsExplorerFeatures: northPole ? [poleCard] : includePlaces ? [{
      ...country, id: 2001, name: 'Antarctica', kind: 'continent', capital: null,
      status: 'Continent', flagNote: 'No national flag'
    }] : [],
    performance: { now: () => 0 },
    ...(geometryReady && northPole ? { GeoWarsGlobeFeatures: [{ i: 2002, c: null, x: 0, y: 90, s: 1, m: 1, f: 1, p: [] }] } : {}),
    matchMedia: query => ({ matches: reducedMotion && query === '(prefers-reduced-motion: reduce)', addEventListener() {}, removeEventListener() {} }),
    requestAnimationFrame: callback => { animationFrames.push(callback); return animationFrames.length; },
    cancelAnimationFrame() {},
    setTimeout: () => 0,
    clearTimeout() {},
    setInterval: () => 0,
    clearInterval() {},
    addEventListener() {},
    dispatchEvent() {},
    fetch() { return Promise.reject(new Error('network access is not used by this fixture')); },
    AudioEngine: {
      init() {},
      playSubmitClick() { audioCalls.push('playSubmitClick'); }
    },
    BackgroundMusic: { stop() {} },
    dispatchEvent(event) { events.push(event); },
    GeoWars: { navigate: { showHome() {}, showExplorer() {} } }
  };
  const studyCountry = { ...country, id: 43, name: 'Study Country' };
  const sandbox = { window: root, document, countryCards: atlas ? [country, studyCountry] : [country], ResizeObserver, CustomEvent, console };
  vm.runInNewContext(explorerSource, sandbox, { filename: 'globe-explorer.js' });
  if (atlas) vm.runInNewContext(fs.readFileSync(new URL('../atlas.js', import.meta.url), 'utf8'), sandbox, { filename: 'atlas.js' });
  return {
    atlas: root.GeoWars.atlas,
    studyCountry,
    explorer: root.GeoWars.explorer,
    country,
    events,
    audioCalls,
    canvas: getElement('explorer-globe-canvas'),
    northPoleMarker: getElement('explorer-globe-frame').children.find(child => child.id === 'explorer-north-pole-marker'),
    details: getElement('explorer-more-details'),
    viewDetailsButton: getElement('btn-explorer-view-details'),
    backToGlobeButton: getElement('btn-explorer-back-to-globe'),
    flushFrames: () => animationFrames.splice(0).forEach(callback => callback(0)),
    searchInput: getElement('explorer-country-search'),
    searchList: getElement('explorer-search-results'),
    filterButtons: Object.fromEntries(['countries', 'regions', 'all'].map(filter => [filter, getElement(`filter-${filter}`)])),
    placeSummary: getElement('explorer-place-summary'),
    live: getElement('explorer-live'),
    countryName: getElement('explorer-country-name'),
    santaVisit: getElement('explorer-santa-visit'),
    workshopElves: getElement('explorer-workshop-elves'),
    workshopSalary: getElement('explorer-workshop-salary'),
    workshopBigMac: getElement('explorer-workshop-big-mac'),
    workshopCoke: getElement('explorer-workshop-coke'),
    workshopFacts: getElement('explorer-workshop-facts'),
    countryCapital: getElement('explorer-country-capital'),
    focusButton: getElement('btn-explorer-focus-country'),
    countryCard: getElement('explorer-country-card'),
    emptyCard: getElement('explorer-empty-card'),
    huntSummary: getElement('explorer-hunt-summary'),
    huntCompare: getElement('explorer-hunt-compare')
  };
}

function modeEvents(events) {
  return events.filter(event => event.type === 'geowars:explorer-mode');
}

test('the country card markup includes a Zoom to country control', () => {
  assert.match(indexHtml, /id="btn-explorer-focus-country"/);
  assert.match(indexHtml, /Zoom to country/);
});

test('returning from Shapes selects and locates the studied country on the Globe', async () => {
  const h = createHarness({ atlas: true, geometryReady: true, reducedMotion: true });
  await new Promise(setImmediate);
  h.flushFrames();
  h.explorer.selectCountry(h.country.id);
  h.atlas.showShapes({ focus: false });
  h.atlas.selectCountry(h.studyCountry.id);
  assert.equal(h.countryName.textContent, h.studyCountry.name);
  assert.equal(h.explorer.getState().selectedCountryId, h.country.id, 'Shapes previews leave the hidden globe unchanged');
  h.atlas.showGlobe({ focus: false });
  assert.equal(h.explorer.getState().selectedCountryId, h.studyCountry.id);
  assert.equal(h.searchInput.value, h.studyCountry.name);
  assert.equal(h.countryName.textContent, h.studyCountry.name);
  assert.equal(h.explorer.getState().longitude, -74);
  assert.equal(h.explorer.getState().latitude, 4);
  h.explorer.selectCountry(h.country.id);
  h.atlas.showGlobe({ focus: false });
  assert.equal(h.explorer.getState().selectedCountryId, h.country.id, 'reopening Globe does not restore an old shape selection');
});

test('returning from Shapes makes countries visible when the Globe had a regions filter', () => {
  const h = createHarness({ atlas: true, includePlaces: true });
  h.explorer.setPlaceFilter('regions');
  h.atlas.showShapes({ focus: false });
  h.atlas.selectCountry(h.studyCountry.id);
  h.atlas.showGlobe({ focus: false });
  assert.equal(h.explorer.getState().placeFilter, 'countries');
  assert.equal(h.explorer.getState().selectedCountryId, h.studyCountry.id);
  assert.equal(h.searchInput.value, h.studyCountry.name);
  assert.equal(h.countryName.textContent, h.studyCountry.name);
});

test('Santa marker and search select North Pole, focus reaches 90N, and country filters hide it', async () => {
  const { explorer, northPoleMarker, searchInput, searchList, countryName, santaVisit,
    workshopElves, workshopSalary, workshopBigMac, workshopCoke, workshopFacts, flushFrames } = createHarness({
    geometryReady: true, northPole: true, reducedMotion: true
  });
  await new Promise(resolve => setImmediate(resolve));
  flushFrames();
  assert.equal(northPoleMarker.hidden, false);
  assert.match(northPoleMarker.getAttribute('aria-label'), /90 degrees north.*Santa/);
  assert.equal(northPoleMarker.textContent, '');
  assert.equal(northPoleMarker.children.some(child => child.tagName === 'IMG'), false);
  assert.equal(santaVisit.hidden, true);
  searchInput.value = 'Santa'; searchInput.dispatch('input');
  assert.equal(searchList.children[0].children[1].textContent, 'North Pole');
  northPoleMarker.click();
  assert.equal(explorer.getState().selectedCountryId, 2002);
  assert.equal(countryName.textContent, 'North Pole');
  assert.equal(santaVisit.hidden, false);
  assert.equal(workshopElves.textContent, '~12,000');
  assert.equal(workshopSalary.textContent, '$999,999');
  assert.equal(workshopBigMac.textContent, 'Free');
  assert.equal(workshopCoke.textContent, 'Free');
  assert.equal(workshopFacts.children.length, 4);
  assert.equal(northPoleMarker.getAttribute('aria-expanded'), 'true');
  explorer.focusSelectedCountry();
  assert.equal(explorer.getState().latitude, 90);
  assert.equal(explorer.getState().zoom, 1.35);
  explorer.setPlaceFilter('countries');
  assert.equal(northPoleMarker.hidden, true);
  assert.equal(explorer.getState().selectedCountryId, null);
  assert.equal(santaVisit.hidden, true);
  explorer.selectCountry(42);
  assert.equal(santaVisit.hidden, true, 'workshop figures do not appear on a country card');
  explorer.setPlaceFilter('all');
  assert.equal(northPoleMarker.hidden, false);
  explorer.startHunt();
  await new Promise(resolve => setImmediate(resolve));
  flushFrames();
  assert.equal(northPoleMarker.hidden, true);
});

test('ordinary wheel scrolling passes through the loaded globe while Ctrl+wheel zooms', async () => {
  const { explorer, canvas } = createHarness({ geometryReady: true });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(explorer.getState().geometryReady, true);
  const initialZoom = explorer.getState().zoom;
  let prevented = false;
  canvas.dispatch('wheel', { deltaY: 100, preventDefault() { prevented = true; } });
  assert.equal(prevented, false);
  assert.equal(explorer.getState().zoom, initialZoom);
  canvas.dispatch('wheel', { deltaY: -100, ctrlKey: true, preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.ok(explorer.getState().zoom > initialZoom);
});

test('vertical and sideways touches rotate the globe on both axes', () => {
  const { explorer, canvas } = createHarness();
  const before = explorer.getState();
  canvas.dispatch('pointerdown', { pointerId: 1, pointerType: 'touch', clientX: 200, clientY: 200 });
  canvas.dispatch('pointermove', { pointerId: 1, pointerType: 'touch', clientX: 200, clientY: 140 });
  assert.notEqual(explorer.getState().latitude, before.latitude);
  assert.equal(explorer.getState().longitude, before.longitude);
  canvas.dispatch('pointercancel', { type: 'pointercancel', pointerId: 1, pointerType: 'touch', clientX: 200, clientY: 140 });
  assert.equal(explorer.getState().selectedCountryId, null);
  canvas.dispatch('pointerdown', { pointerId: 2, pointerType: 'touch', clientX: 200, clientY: 200 });
  canvas.dispatch('pointermove', { pointerId: 2, pointerType: 'touch', clientX: 250, clientY: 200 });
  assert.notEqual(explorer.getState().longitude, before.longitude);
});

test('View place details opens and brings the additional facts into view without changing selection', () => {
  const { explorer, country, details, viewDetailsButton, flushFrames, events } = createHarness();
  assert.equal(viewDetailsButton.disabled, true);
  explorer.selectCountry(country.id);
  assert.equal(viewDetailsButton.disabled, false);
  viewDetailsButton.click();
  assert.equal(details.open, true);
  flushFrames();
  assert.equal(details.scrollOptions.block, 'start');
  assert.equal(details.focusOptions.preventScroll, true);
  assert.equal(explorer.getState().selectedCountryId, country.id);
  assert.equal(events.at(-1).detail.source, 'details');
  assert.equal(events.at(-1).detail.countryId, country.id);
  explorer.startHunt();
  assert.equal(viewDetailsButton.disabled, true);
});

test('Back to globe restores the map focus without resetting the place or camera', () => {
  const { explorer, country, canvas, backToGlobeButton } = createHarness();
  explorer.selectCountry(country.id);
  const before = explorer.getState();
  backToGlobeButton.click();
  const after = explorer.getState();
  assert.equal(canvas.scrollOptions.block, 'center');
  assert.equal(canvas.focusOptions.preventScroll, true);
  assert.equal(after.selectedCountryId, before.selectedCountryId);
  assert.equal(after.latitude, before.latitude);
  assert.equal(after.longitude, before.longitude);
  assert.equal(after.zoom, before.zoom);
});

test('place filters narrow real search results, include aliases, and update accessible controls', () => {
  const { explorer, searchInput, searchList, filterButtons, placeSummary } = createHarness({ includePlaces: true });
  const search = query => {
    searchInput.value = query;
    searchInput.dispatch('input');
    return searchList.children.map(option => option.children[1]?.textContent || option.textContent);
  };
  assert.equal(explorer.getState().placeFilter, 'all');
  assert.equal(filterButtons.all.getAttribute('aria-pressed'), 'true');
  assert.deepEqual(search('green'), ['Greenland']);
  filterButtons.countries.click();
  assert.equal(explorer.getState().placeFilter, 'countries');
  assert.deepEqual(search('green'), ['No countries found.']);
  assert.deepEqual(search('fixture'), ['Fixture Country']);
  assert.equal(searchInput.getAttribute('aria-label'), 'Search countries');
  filterButtons.regions.click();
  assert.deepEqual(search('fixture'), ['No territories or regions found.']);
  assert.deepEqual(search('Kalaallit'), ['Greenland']);
  assert.deepEqual(search('Antarctica'), ['Antarctica']);
  assert.equal(filterButtons.countries.getAttribute('aria-pressed'), 'false');
  assert.equal(filterButtons.regions.getAttribute('aria-pressed'), 'true');
  assert.equal(placeSummary.textContent, '2 territories & regions');
  filterButtons.all.click();
  assert.deepEqual(search('fixture'), ['Fixture Country']);
  assert.equal(placeSummary.textContent, '3 places');
});

test('changing place filters clears incompatible selection and blocks map activation outside the filter', () => {
  const { explorer, country, countryCard, emptyCard, searchInput, focusButton } = createHarness({ includePlaces: true });
  explorer.selectCountry(country.id);
  assert.equal(explorer.setPlaceFilter('regions'), true);
  assert.equal(explorer.getState().selectedCountryId, null);
  assert.equal(searchInput.value, '');
  assert.equal(countryCard.classList.contains('hidden'), true);
  assert.equal(emptyCard.classList.contains('hidden'), false);
  assert.equal(focusButton.disabled, true);
  explorer.submitCountry(country.id);
  assert.equal(explorer.getState().selectedCountryId, null);
  explorer.submitCountry(1014);
  assert.equal(explorer.getState().selectedCountryId, 1014);
  explorer.setPlaceFilter('all');
  assert.equal(explorer.getState().selectedCountryId, 1014);
  assert.equal(explorer.setPlaceFilter('invalid'), false);
  assert.equal(explorer.getState().placeFilter, 'all');
});

test('filtered results support keyboard selection and preserve the filter across a country hunt', () => {
  const { explorer, searchInput, placeSummary } = createHarness({ includePlaces: true });
  explorer.setPlaceFilter('regions');
  searchInput.value = 'Kalaallit';
  searchInput.dispatch('input');
  searchInput.dispatch('keydown', { key: 'ArrowDown' });
  searchInput.dispatch('keydown', { key: 'Enter' });
  assert.equal(explorer.getState().selectedCountryId, 1014);
  explorer.startHunt();
  assert.equal(explorer.getState().huntActive, true);
  assert.equal(placeSummary.textContent, '1 country');
  assert.equal(explorer.setPlaceFilter('all'), false);
  explorer.endHunt(false);
  assert.equal(explorer.getState().placeFilter, 'regions');
  assert.equal(placeSummary.textContent, '2 territories & regions');
  assert.equal(searchInput.getAttribute('aria-label'), 'Search territories and regions');
});

test('selectCountry no longer moves the camera unless animate is explicitly true', () => {
  // Selection must default to a calm, camera-preserving update; the auto-fit
  // animation is opt-in via { animate: true }.
  assert.match(
    explorerSource,
    /function selectCountry\(countryId, options = \{\}\)[\s\S]*if \(options\.animate === true\) animateToCountry\(country\);\s*else draw\(\);/,
    'selectCountry must only animate when options.animate === true'
  );
});

test('focusSelectedCountry is the explicit center + zoom action and is exposed on the API', () => {
  assert.match(explorerSource, /function focusSelectedCountry\(\) \{[\s\S]*animateToCountry\(country\);/);
  // No-op guard so it cannot fight the hunt camera or run without a selection.
  assert.match(explorerSource, /function focusSelectedCountry\(\) \{\s*if \(huntActive \|\| !selectedCountryId\) return;/);
  assert.match(explorerSource, /focusSelectedCountry,/);
});

test('activating the already-selected country focuses it instead of re-selecting', () => {
  assert.match(
    explorerSource,
    /if \(Number\(countryId\) === selectedCountryId\) \{\s*focusSelectedCountry\(\);\s*\} else \{\s*selectCountry\(countryId, options\);\s*\}/
  );
});

test('renderCountry updates facts and economics without selection side effects', () => {
  const harness = createHarness();
  const { explorer, country, events, audioCalls, searchInput, live, countryCard, countryName, countryCapital } = harness;

  explorer.open();
  const before = explorer.getState();
  const beforeLive = live.textContent;
  const beforeEvents = events.length;

  explorer.renderCountry(country.id, { source: 'atlas-shapes' });

  const after = explorer.getState();
  assert.equal(after.selectedCountryId, before.selectedCountryId);
  assert.equal(after.hoveredCountryId, before.hoveredCountryId);
  assert.equal(after.longitude, before.longitude);
  assert.equal(after.latitude, before.latitude);
  assert.equal(after.zoom, before.zoom);
  assert.equal(searchInput.value, '');
  assert.equal(live.textContent, beforeLive);
  assert.deepEqual(audioCalls, []);
  assert.equal(countryCard.classList.contains('hidden'), false);
  assert.equal(countryName.textContent, country.name);
  assert.equal(countryCapital.textContent, '—');
  assert.equal(events.length, beforeEvents + 1);
  assert.equal(events.at(-1).type, 'geowars:explorer-country');
  assert.equal(events.at(-1).detail.countryId, country.id);
  assert.equal(events.at(-1).detail.source, 'atlas-shapes');
});

test('selectCountry retains selection feedback and sound behavior', () => {
  const harness = createHarness();
  const { explorer, country, events, audioCalls, searchInput, live } = harness;

  explorer.open();
  const beforeEvents = events.length;
  explorer.selectCountry(country.id, { animate: false, source: 'globe' });

  assert.equal(explorer.getState().selectedCountryId, country.id);
  assert.equal(searchInput.value, country.name);
  assert.match(live.textContent, /Fixture Country selected/);
  assert.deepEqual(audioCalls, ['playSubmitClick']);
  assert.equal(events.length, beforeEvents + 1);
  assert.equal(events.at(-1).detail.source, 'globe');
});

test('the Zoom to country button is disabled until a country is selected', () => {
  const harness = createHarness();
  const { explorer, focusButton } = harness;

  explorer.open();
  assert.equal(focusButton.disabled, true, 'focus button must start disabled with no selection');

  explorer.selectCountry(harness.country.id, { animate: false });
  assert.equal(focusButton.disabled, false, 'focus button must enable once a country is selected');
});

test('the Zoom to country button is disabled during a hunt', () => {
  const harness = createHarness();
  const { explorer, focusButton } = harness;

  explorer.open();
  explorer.selectCountry(harness.country.id, { animate: false });
  assert.equal(focusButton.disabled, false, 'precondition: focus button enabled before the hunt');

  explorer.startHunt();
  assert.equal(focusButton.disabled, true, 'focus button must be disabled while a hunt is active');
});

// Hunt lifecycle hooks consumed by the Atlas mode controller
// (mode-first-navigation, Requirements 3.10, 3.12).

test('startHunt emits a hunt mode event without a summary', () => {
  const { explorer, events } = createHarness();

  explorer.open();
  const before = modeEvents(events).length;
  explorer.startHunt();

  const emitted = modeEvents(events);
  assert.equal(emitted.length, before + 1);
  assert.deepEqual({ ...emitted.at(-1).detail }, { mode: 'hunt', summary: false });
  assert.equal(explorer.getState().huntActive, true);
});

test('endHunt(true) emits a free mode event with a summary and shows the summary', () => {
  const { explorer, events, huntSummary, countryCard, emptyCard } = createHarness();

  explorer.open();
  explorer.startHunt();
  const before = modeEvents(events).length;
  explorer.endHunt(true);

  const emitted = modeEvents(events);
  assert.equal(emitted.length, before + 1);
  assert.deepEqual({ ...emitted.at(-1).detail }, { mode: 'free', summary: true });
  assert.equal(explorer.getState().huntActive, false);
  assert.equal(huntSummary.classList.contains('hidden'), false);
  assert.equal(countryCard.classList.contains('hidden'), true);
  assert.equal(emptyCard.classList.contains('hidden'), true);
});

test('endHunt(false) emits a free mode event without a summary and leaves the summary hidden', () => {
  const { explorer, events, huntSummary } = createHarness();

  explorer.open();
  explorer.startHunt();
  const before = modeEvents(events).length;
  explorer.endHunt(false);

  const emitted = modeEvents(events);
  assert.equal(emitted.length, before + 1);
  assert.deepEqual({ ...emitted.at(-1).detail }, { mode: 'free', summary: false });
  assert.equal(explorer.getState().huntActive, false);
  assert.equal(huntSummary.classList.contains('hidden'), true);
});

test('dismissHuntSummary hides a visible summary and returns true', () => {
  const { explorer, events, huntSummary, huntCompare, emptyCard, countryCard } = createHarness();

  explorer.open();
  explorer.startHunt();
  explorer.endHunt(true);
  assert.equal(huntSummary.classList.contains('hidden'), false, 'precondition: summary visible');
  const before = modeEvents(events).length;

  assert.equal(explorer.dismissHuntSummary(), true);
  assert.equal(huntSummary.classList.contains('hidden'), true);
  assert.equal(huntCompare.classList.contains('hidden'), true);
  // No selection survives a hunt, so the free-explore placeholder returns.
  assert.equal(emptyCard.classList.contains('hidden'), false);
  assert.equal(countryCard.classList.contains('hidden'), true);
  assert.equal(modeEvents(events).length, before, 'dismissing the summary emits no mode event');
});

test('dismissHuntSummary returns false and changes nothing while a hunt is active', () => {
  const { explorer, events, huntSummary, huntCompare, emptyCard, countryCard } = createHarness();

  explorer.open();
  explorer.startHunt();
  const snapshot = () => ({
    summary: huntSummary.classList.contains('hidden'),
    compare: huntCompare.classList.contains('hidden'),
    empty: emptyCard.classList.contains('hidden'),
    card: countryCard.classList.contains('hidden'),
    huntActive: explorer.getState().huntActive,
    events: events.length
  });
  const before = snapshot();

  assert.equal(explorer.dismissHuntSummary(), false);
  assert.deepEqual(snapshot(), before);
  assert.equal(explorer.getState().huntActive, true);
});
