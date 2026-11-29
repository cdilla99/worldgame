import fs from 'node:fs';
import vm from 'node:vm';
import { assertPlaceCoverage, assertMapSourceCoverage, assertGeometryCoverage, coveragePolicy } from './explorer-coverage.mjs';

const root = new URL('../', import.meta.url);
function load(file, expression) {
  return vm.runInNewContext(fs.readFileSync(new URL(file, root), 'utf8') + '\n' + expression, { window: {} });
}
const countries = load('data/countries.js', 'countryCards');
const territories = load('data/territories.js', 'window.GeoWarsExplorerTerritories');
const features = load('data/geographic-features.js', 'window.GeoWarsExplorerFeatures');
const countryGeometry = load('assets/globe-countries.js', 'window.GeoWarsGlobeCountries');
const territoryGeometry = load('assets/globe-territories.js', 'window.GeoWarsGlobeTerritories');
const featureGeometry = load('assets/globe-features.js', 'window.GeoWarsGlobeFeatures');
const mapSource = JSON.parse(fs.readFileSync(
  process.argv[2] || new URL('tests/fixtures/natural-earth-map-units.json', root), 'utf8'
));
assertPlaceCoverage(countries, territories, featureGeometry.map(record => record.c));
assertMapSourceCoverage(mapSource.features, countries, territories);
assertGeometryCoverage(countries, countryGeometry);
assertGeometryCoverage(territories, territoryGeometry);
assertGeometryCoverage(features, featureGeometry);
console.log(`Explorer coverage: ${coveragePolicy.isoAlpha2.split(' ').length} ISO areas, ${countries.length} quiz countries, ${territories.length} Explorer territories, ${features.length} geographic features; ${territoryGeometry.filter(record => record.m).length} documented territory point markers; ${Object.keys(coveragePolicy.mapUnitExclusions).length} documented map-unit exclusions.`);
