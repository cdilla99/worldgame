import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { assertPlaceCoverage, assertMapSourceCoverage, assertGeometryCoverage, coveragePolicy } from '../scripts/explorer-coverage.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

function loadWindowScript(file, property) {
  const context = { window: {} };
  vm.createContext(context);
  vm.runInContext(read(file), context);
  return context.window[property];
}

function loadCountryCards() {
  return vm.runInNewContext(read('data/countries.js') + '\ncountryCards', {});
}

test('all Explorer territories have usable details or an explicit scoped exception', () => {
  const records = loadWindowScript('data/territories.js', 'GeoWarsExplorerTerritories');
  const sources = JSON.parse(read('data/territory-detail-sources.json')).records;
  for (const record of records) {
    for (const field of ['capital', 'population_hint', 'currency']) {
      assert.ok(record[field]?.trim(), `${record.name}: missing ${field}`);
    }
    assert.ok(record.area_hint || record.detail_notes?.area, `${record.name}: unexplained missing area`);
    for (const field of ['main_languages', 'landmarks', 'fun_facts']) {
      assert.ok(record[field]?.length && record[field].every(value => value.trim()), `${record.name}: missing ${field}`);
    }
    if (record.id >= 1015 && !['IM', 'AX'].includes(record.iso2)) {
      assert.ok(sources[record.id]?.statistics?.length, `${record.name}: missing statistics sources`);
      assert.ok(sources[record.id]?.landmarkAndFact?.length, `${record.name}: missing landmark source`);
    }
  }
  const outlying = records.find(record => record.iso2 === 'UM');
  assert.equal(outlying.area_hint, null);
  assert.match(outlying.detail_notes.area, /not verified/);
  for (const code of ['GS', 'IO', 'TF', 'HM', 'BV', 'UM']) {
    assert.match(records.find(record => record.iso2 === code).population_hint, /No permanent/);
  }
});

test('Sint Maarten uses its own verified facts and reciprocal Saint Martin border', () => {
  const records = loadWindowScript('data/territories.js', 'GeoWarsExplorerTerritories');
  const sintMaarten = records.find(record => record.iso2 === 'SX');
  assert.equal(sintMaarten.population_hint, '42,449 people (1 January 2025 estimate)');
  assert.equal(sintMaarten.area_hint, '34 square kilometers');
  assert.equal(sintMaarten.capital, 'Philipsburg');
  assert.equal(sintMaarten.currency, 'Caribbean guilder');
  assert.deepEqual(Array.from(sintMaarten.main_languages), ['Dutch', 'English']);
  assert.match(sintMaarten.landmarks[0], /Fort Amsterdam/);
  assert.ok(sintMaarten.neighbors.includes('Saint Martin'));
  assert.ok(records.find(record => record.iso2 === 'MF').neighbors.includes('Sint Maarten'));
});

test('Isle of Man and Åland have dated population, area and a landmark for their detail panels', () => {
  const territories = loadWindowScript('data/territories.js', 'GeoWarsExplorerTerritories');
  const man = territories.find(place => place.iso2 === 'IM');
  const aland = territories.find(place => place.iso2 === 'AX');
  assert.equal(man.population_hint, '84,069 people (2021 census)');
  assert.equal(man.area_hint, '572 square kilometers');
  assert.equal(man.landmarks[0], 'Castle Rushen');
  assert.equal(aland.population_hint, '30,836 people (end of 2025)');
  assert.equal(aland.area_hint, '1,556 square kilometers of land (2026)');
  assert.equal(aland.landmarks[0], 'Kastelholm Castle');
});

test('Explorer covers the independent 249-area ISO inventory plus Kosovo', () => {
  const countries = loadCountryCards();
  const territories = loadWindowScript('data/territories.js', 'GeoWarsExplorerTerritories');
  const features = loadWindowScript('assets/globe-features.js', 'GeoWarsGlobeFeatures');
  const codes = coveragePolicy.isoAlpha2.split(' ');
  assert.equal(codes.length, 249);
  assert.equal(new Set(codes).size, 249);
  assert.equal(countries.length, 197);
  assertPlaceCoverage(countries, territories, features.map(record => record.c));
  // Every territory is required by the independent inventory, including the
  // separately identified islands that share the BQ and SJ area codes.
  for (const territory of territories) {
    assert.throws(() => assertPlaceCoverage(countries, territories.filter(card => card.id !== territory.id)),
      /coverage is incomplete|Unexpected number/, territory.name);
  }
  assert.throws(() => assertPlaceCoverage(countries, territories, []), /Missing: AQ/);
});

test('every source map unit is covered or explicitly excluded with a reason', () => {
  const fixture = JSON.parse(read('tests/fixtures/natural-earth-map-units.json'));
  const countries = loadCountryCards();
  const territories = loadWindowScript('data/territories.js', 'GeoWarsExplorerTerritories');
  assert.equal(fixture.features.length, 265);
  assertMapSourceCoverage(fixture.features, countries, territories);
  assert.ok(Object.values(coveragePolicy.mapUnitExclusions).every(reason => reason.length > 50));
  assert.throws(() => assertMapSourceCoverage([...fixture.features, {
    properties: { NAME: 'New map unit', GU_A3: 'NEW', ISO_A2: 'ZZ' }
  }], countries, territories), /Unreviewed map units: New map unit/);
  assert.throws(() => assertMapSourceCoverage(fixture.features, countries,
    territories.filter(card => card.iso2 !== 'GL')), /Greenland/);
});

test('every Explorer entity has matching valid geometry and marker exceptions are explicit', () => {
  const countries = loadCountryCards();
  const territories = loadWindowScript('data/territories.js', 'GeoWarsExplorerTerritories');
  const countryGeometry = loadWindowScript('assets/globe-countries.js', 'GeoWarsGlobeCountries');
  const territoryGeometry = loadWindowScript('assets/globe-territories.js', 'GeoWarsGlobeTerritories');
  const features = loadWindowScript('data/geographic-features.js', 'GeoWarsExplorerFeatures');
  const featureGeometry = loadWindowScript('assets/globe-features.js', 'GeoWarsGlobeFeatures');
  assertGeometryCoverage(countries, countryGeometry);
  assertGeometryCoverage(territories, territoryGeometry);
  assertGeometryCoverage(features, featureGeometry);
  assert.equal(new Set([...countries, ...territories, ...features].map(card => card.id)).size,
    countries.length + territories.length + features.length);
  const markers = Array.from(territoryGeometry.filter(record => record.m), record => record.c).sort();
  assert.deepEqual(markers, Object.keys(coveragePolicy.markerOnly).sort());
  const puertoRico = territories.find(card => card.iso2 === 'PR');
  assert.throws(() => assertGeometryCoverage(territories, territoryGeometry.filter(record => record.i !== puertoRico.id)), /IDs must match/);
  const broken = territoryGeometry.map(record => record.i === puertoRico.id ? { ...record, p: [] } : record);
  assert.throws(() => assertGeometryCoverage(territories, broken), /Missing Explorer outline: Puerto Rico/);
});

function ringContains([longitude, latitude], ring) {
  let inside = false;
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index++) {
    const [x1, y1] = ring[index];
    const [x2, y2] = ring[previous];
    const intersects = (y1 > latitude) !== (y2 > latitude) &&
      longitude < ((x2 - x1) * (latitude - y1)) / (y2 - y1) + x1;
    if (intersects) inside = !inside;
  }
  return inside;
}

function geometryContains(record, point) {
  return record.p.some(polygon =>
    ringContains(point, polygon[0]) && !polygon.slice(1).some(ring => ringContains(point, ring))
  );
}

test('World Explorer includes separately identified territory records', () => {
  const records = loadWindowScript('data/territories.js', 'GeoWarsExplorerTerritories');
  assert.equal(new Set(records.map(record => record.id)).size, records.length);
  assert.ok(records.every(record => record.kind === 'territory'));
  assert.ok(records.every(record => record.status && record.flagNote));
  assert.deepEqual(
    Array.from(records.filter(record => record.parentName === 'France'), record => record.name).sort(),
    ['French Guiana', 'Guadeloupe', 'Martinique', 'Mayotte', 'Réunion', 'Saint Pierre and Miquelon',
      'Wallis and Futuna', 'Saint Martin', 'Saint Barthélemy', 'French Polynesia',
      'New Caledonia', 'French Southern Territories'].sort()
  );
});

test('territory geometry is complete and does not remain inside parent-country hit areas', () => {
  const countries = loadWindowScript('assets/globe-countries.js', 'GeoWarsGlobeCountries');
  const territories = loadWindowScript('assets/globe-territories.js', 'GeoWarsGlobeTerritories');
  const france = countries.find(record => record.i === 7);
  const frenchGuiana = territories.find(record => record.i === 1001);
  const westernSahara = territories.find(record => record.i === 1013);

  const records = loadWindowScript('data/territories.js', 'GeoWarsExplorerTerritories');
  assert.equal(territories.length, records.length);
  assert.ok(territories.every(record => record.t === 1));
  assertGeometryCoverage(records, territories);
  assert.ok(geometryContains(frenchGuiana, [-53.2, 3.9]));
  assert.ok(!geometryContains(france, [-53.2, 3.9]));
  assert.ok(geometryContains(westernSahara, [-13.2, 24.2]));
});

test('Greenland is searchable as a territory with selectable Arctic geometry', () => {
  const records = loadWindowScript('data/territories.js', 'GeoWarsExplorerTerritories');
  const territories = loadWindowScript('assets/globe-territories.js', 'GeoWarsGlobeTerritories');
  const countries = loadWindowScript('assets/globe-countries.js', 'GeoWarsGlobeCountries');
  const greenland = records.find(record => record.name === 'Greenland');
  assert.ok(greenland);
  assert.equal(greenland.iso2, 'GL');
  assert.equal(greenland.parentId, 60);
  assert.equal(greenland.capital, 'Nuuk');
  const geometry = territories.find(record => record.i === greenland.id);
  assert.equal(geometry.c, 'GL');
  assert.ok(geometryContains(geometry, [-42, 72]));
  assert.ok(!geometryContains(countries.find(record => record.i === 60), [-42, 72]));
});

test('Explorer loads and searches territory entities while Country Hunt remains canonical', () => {
  const html = read('index.html');
  const script = read('globe-explorer.js');

  assert.match(html, /data\/territories\.js\?v=/);
  assert.match(html, /id="explorer-country-status"/);
  assert.match(script, /GeoWarsGlobeTerritories/);
  assert.match(script, /const explorerCards = \[\.\.\.cards, \.\.\.territoryCards, \.\.\.featureCards\]/);
  assert.match(script, /searchMatches = explorerCards/);
  assert.match(script, /buildLevelDeck\(options.level, cards, options.continent\)/);
  assert.match(script, /if \(!huntDeck\.length\) huntDeck = pool\.slice\(\)/);
  assert.match(script, /Territory selected/);
});
