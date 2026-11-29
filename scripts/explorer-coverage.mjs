import fs from 'node:fs';

export const coveragePolicy = JSON.parse(fs.readFileSync(
  new URL('../data/explorer-coverage.json', import.meta.url), 'utf8'
));

export function countryCode(card) {
  return Array.from(card.flag, symbol =>
    String.fromCharCode(symbol.codePointAt(0) - 0x1F1E6 + 65)
  ).join('');
}

export function assertPlaceCoverage(countryCards, territoryCards, featureCodes = ['AQ']) {
  // Geographic points such as the North Pole do not have ISO area codes.
  featureCodes = featureCodes.filter(code => code != null);
  const expected = new Set([...coveragePolicy.isoAlpha2.split(' '), ...coveragePolicy.additionalCountryCodes]);
  const actual = new Set([...countryCards.map(countryCode), ...territoryCards.map(card => card.iso2), ...featureCodes]);
  const missing = [...expected].filter(code => !actual.has(code));
  const unknown = [...actual].filter(code => !expected.has(code));
  if (missing.length || unknown.length) {
    throw new Error(`Explorer coverage is incomplete. Missing: ${missing.join(', ') || 'none'}. Unreviewed codes: ${unknown.join(', ') || 'none'}.`);
  }
  const counts = new Map();
  for (const code of [...countryCards.map(countryCode), ...territoryCards.map(card => card.iso2), ...featureCodes]) {
    counts.set(code, (counts.get(code) || 0) + 1);
  }
  for (const [code, count] of counts) {
    if (count !== (coveragePolicy.sharedAreaCodes[code] || 1)) {
      throw new Error(`Unexpected number of Explorer records for ${code}: ${count}`);
    }
  }
}

export function assertMapSourceCoverage(features, countryCards, territoryCards) {
  const countries = new Set(countryCards.map(countryCode));
  const territories = new Set(territoryCards.map(card => card.geometryCode).filter(Boolean));
  const missing = features.filter(feature => {
    const p = feature.properties || {};
    const units = [p.GU_A3, p.SU_A3, p.ADM0_A3];
    return ![p.ISO_A2, p.ISO_A2_EH].some(code => countries.has(code)) &&
      !units.some(code => territories.has(code) || code === 'ATA' || coveragePolicy.mapUnitExclusions[code]);
  });
  if (missing.length) {
    throw new Error('Unreviewed map units: ' + missing.map(feature =>
      `${feature.properties?.NAME} (${feature.properties?.GU_A3})`
    ).join(', ') + '. Add an Explorer record or a documented coverage decision.');
  }
}

export function assertGeometryCoverage(cards, geometry) {
  const ids = new Set(cards.map(card => card.id));
  if (ids.size !== cards.length || new Set(geometry.map(record => record.i)).size !== geometry.length ||
      cards.length !== geometry.length || geometry.some(record => !ids.has(record.i))) {
    throw new Error('Explorer record and geometry IDs must match exactly, without duplicates.');
  }
  for (const card of cards) {
    const record = geometry.find(item => item.i === card.id);
    const code = card.iso2 || (card.flag ? countryCode(card) : card.name === 'Antarctica' ? 'AQ' : null);
    if (!record || record.c !== code || !Number.isFinite(record.x) || !Number.isFinite(record.y) ||
        Math.abs(record.x) > 180 || Math.abs(record.y) > 90) {
      throw new Error(`Missing or invalid Explorer geometry: ${card.name}`);
    }
    if (record.m) {
      if (card.kind === 'pole' && code === null && record.c === null
          && card.geometryNote && card.geometryPoint
          && record.x === card.geometryPoint[0] && record.y === card.geometryPoint[1]
          && Math.abs(record.y) === 90 && record.s === 1 && record.f === 1 && record.p?.length === 0) continue;
      if (!coveragePolicy.markerOnly[code] || !card.geometryNote || !card.geometryPoint ||
          record.x !== card.geometryPoint[0] || record.y !== card.geometryPoint[1] ||
          record.s !== 1 || record.t !== 1 || record.p.length) {
        throw new Error(`Unreviewed point-only Explorer geometry: ${card.name}`);
      }
      continue;
    }
    if (!record.p?.length) throw new Error(`Missing Explorer outline: ${card.name}`);
    for (const polygon of record.p) {
      if (!polygon.length) throw new Error(`Empty Explorer polygon: ${card.name}`);
      for (const ring of polygon) {
        if (ring.length < 4 || JSON.stringify(ring[0]) !== JSON.stringify(ring.at(-1)) ||
            ring.some(point => point.length !== 2 || !point.every(Number.isFinite) ||
              Math.abs(point[0]) > 180 || Math.abs(point[1]) > 90)) {
          throw new Error(`Invalid Explorer polygon: ${card.name}`);
        }
      }
    }
  }
}
