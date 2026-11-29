/* Shared, explicit answer aliases. Ambiguous names are never guessed. */
(function (root) {
  'use strict';
  function normalize(value) {
    return String(value || '').trim().toLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/^st\.?\s+/, 'saint ')
      .replace(/[^a-z0-9]/g, '');
  }
  const aliases = new Map();
  [
    ['United States', 'USA', 'US', 'United States of America'],
    ['United Kingdom', 'UK', 'Great Britain', 'Britain'],
    ['United Arab Emirates', 'UAE'],
    ['Democratic Republic of the Congo', 'DRC', 'DR Congo', 'Congo Kinshasa'],
    ['Republic of the Congo', 'Congo Brazzaville'],
    ['Czechia', 'Czech Republic'],
    ['South Korea', 'Republic of Korea'],
    ['North Korea', 'DPRK'],
    ['Ivory Coast', "Côte d’Ivoire", "Cote d'Ivoire"],
    ['Timor-Leste', 'East Timor'],
    ['Eswatini', 'Swaziland']
  ].forEach(([name, ...alternatives]) => alternatives.forEach(alias => aliases.set(normalize(alias), normalize(name))));
  function canonical(value) { const key = normalize(root.EarthlingI18n?.canonicalName(value) || value); return aliases.get(key) || key; }
  root.EarthlingCountryNames = Object.freeze({
    normalize,
    matches: (name, query) => Boolean(normalize(query)) && (canonical(name).includes(canonical(query)) || Boolean(root.EarthlingI18n?.matches(name, query))),
    equals: (guess, name) => Boolean(normalize(guess)) && canonical(guess) === canonical(name)
  });
})(window);
