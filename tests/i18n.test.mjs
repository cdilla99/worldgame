import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';

const require = createRequire(import.meta.url);
const cards = require('../data/countries.js');
const source = name => fs.readFileSync(new URL('../' + name, import.meta.url), 'utf8');
function load(language = 'en', blocked = false) {
  const writes = [];
  const root = { countryCards: cards, localStorage: {
    getItem: () => { if (blocked) throw new Error('Storage denied'); return language; },
    setItem: (...args) => { if (blocked) throw new Error('Storage denied'); writes.push(args); }
  }, location: { reload: () => writes.push('reload') } };
  const context = vm.createContext({ window: root, Intl });
  for (const file of ['data/territories.js', 'french.js', 'spanish.js', 'country-text-fr.js', 'country-text-es.js', 'i18n.js', 'country-names.js']) vm.runInContext(source(file), context);
  return { root, writes, context };
}
test('French changes presentation without mutating the 197-country records', () => {
  const before = JSON.stringify(cards);
  const { root } = load('fr');
  assert.equal(root.EarthlingI18n.language, 'fr');
  assert.equal(root.EarthlingI18n.text('Settings'), 'Paramètres');
  assert.equal(root.EarthlingI18n.text('  United States\n'), '  États-Unis\n');
  assert.equal(root.EarthlingI18n.text('Round 12'), 'Manche 12');
  assert.equal(root.EarthlingI18n.text('Hard · Worldwide'), 'Difficile · Monde entier');
  assert.equal(root.EarthlingI18n.text('Country 2 of 5'), 'Pays 2 sur 5');
  assert.equal(root.EarthlingI18n.text('1 guesses left'), '1 essai restant');
  assert.equal(root.EarthlingI18n.text('2 guesses left'), '2 essais restants');
  assert.equal(root.EarthlingI18n.text('Solved in 1 guess'), 'Résolu en 1 essai');
  assert.equal(root.EarthlingI18n.text('North Pole'), 'Pôle Nord');
  assert.equal(root.EarthlingI18n.text('French Guiana'), 'Guyane française');
  assert.equal(cards.length, 197);
  assert.equal(JSON.stringify(cards), before);
  for (const card of cards) assert.equal(typeof root.EarthlingI18n.countryName(card.name), 'string');
});
test('French and English answers share canonical identities in both languages', () => {
  for (const language of ['en', 'fr']) {
    const { root } = load(language);
    for (const [guess, name] of [
      ['etats-unis', 'United States'], ['Royaume-Uni', 'United Kingdom'],
      ['Allemagne', 'Germany'], ['Côte d’Ivoire', 'Ivory Coast'],
      ['Republique democratique du Congo', 'Democratic Republic of the Congo']
    ]) assert.equal(root.EarthlingCountryNames.equals(guess, name), true, guess);
    assert.equal(root.EarthlingCountryNames.matches('United States', 'états'), true);
    assert.equal(root.EarthlingCountryNames.matches('Germany', 'allem'), true);
    assert.equal(root.EarthlingCountryNames.equals('Congo', 'Republic of the Congo'), false);
    assert.equal(root.EarthlingCountryNames.equals('Congo', 'Democratic Republic of the Congo'), false);
    assert.equal(root.EarthlingCountryNames.equals('Korea', 'South Korea'), false);
  }
});

test('Spanish uses the same country identities, accepts accented and unaccented answers, and keeps French aliases', () => {
  const before = JSON.stringify(cards);
  for (const language of ['en', 'fr', 'es']) {
    const { root } = load(language);
    for (const [guess, name] of [['Estados Unidos', 'United States'], ['Espana', 'Spain'],
      ['Alemania', 'Germany'], ['Mexico', 'Mexico'], ['Reino Unido', 'United Kingdom'],
      ['Republica Democratica del Congo', 'Democratic Republic of the Congo']]) {
      assert.equal(root.EarthlingCountryNames.equals(guess, name), true, `${language}: ${guess}`);
    }
    assert.equal(root.EarthlingCountryNames.matches('United States', 'estad'), true);
    assert.equal(root.EarthlingCountryNames.equals('Allemagne', 'Germany'), true);
    assert.equal(root.EarthlingCountryNames.equals('Congo', 'Republic of the Congo'), false);
  }
  const { root, writes } = load('es');
  const i18n = root.EarthlingI18n;
  assert.equal(i18n.locale, 'es');
  assert.equal(i18n.text('Settings'), 'Ajustes');
  assert.equal(i18n.text('Daily'), 'Desafío diario');
  assert.equal(i18n.countryName('Spain'), 'España');
  assert.equal(i18n.countryName('North Pole'), 'Polo Norte');
  assert.equal(i18n.text('Round 2'), 'Ronda 2');
  assert.equal(i18n.text('Hard · Worldwide'), 'Difícil · Todo el mundo');
  assert.equal(i18n.text('1 guesses left'), '1 intento restante');
  assert.equal(i18n.text('2 guesses left'), '2 intentos restantes');
  assert.equal(i18n.text('Solved in 1 guess'), 'Resuelto en 1 intento');
  assert.equal(i18n.text('Find United States'), 'País objetivo: Estados Unidos');
  assert.equal(i18n.text('Untranslated English fact.'), 'Untranslated English fact.');
  i18n.setLanguage('fr');
  assert.deepEqual(writes, [['earthling.language', 'fr'], 'reload']);
  assert.equal(JSON.stringify(cards), before);
});
test('language preferences use their own storage key and handle unavailable storage', () => {
  const english = load('invalid');
  assert.equal(english.root.EarthlingI18n.text('Settings'), 'Settings');
  assert.equal(english.root.EarthlingI18n.setLanguage('de'), undefined);
  english.root.EarthlingI18n.setLanguage('fr');
  assert.deepEqual(english.writes, [['earthling.language', 'fr'], 'reload']);
  const blocked = load('fr', true);
  assert.equal(blocked.root.EarthlingI18n.language, 'en');
  assert.equal(blocked.root.EarthlingI18n.setLanguage('fr'), false);
  assert.deepEqual(blocked.writes, []);
});

test('editorial regression: singular agreement, geography prompts and large-number meaning', () => {
  const fr = load('fr').root.EarthlingI18n;
  const es = load('es').root.EarthlingI18n;
  for (const [source, french, spanish] of [
    ['1 found', '1 trouvé', '1 encontrado'],
    ['2 found', '2 trouvés', '2 encontrados'],
    ['1 country completed.', '1 pays terminé.', '1 país completado.'],
    ['2 countries completed.', '2 pays terminés.', '2 países completados.'],
    ['1 guesses used', '1 essai utilisé', '1 intento usado'],
    ['Find United States', 'Pays à trouver : États-Unis', 'País objetivo: Estados Unidos'],
    ['Find France', 'Pays à trouver : France', 'País objetivo: Francia'],
    ['United States flag', 'Drapeau : États-Unis', 'Bandera: Estados Unidos'],
    ['~1.4 billion', '~1,4 milliard', '~1,4 mil millones'],
    ['~2 thousand people', '~2 milliers d’habitants', '~2 mil habitantes'],
    ['about 1 million people', 'environ 1 million d’habitants', 'aprox. 1 millón de habitantes'],
    ['~9.8 million km²', '~9,8 millions de km²', '~9,8 millones de km²']
  ]) {
    assert.equal(fr.text(source), french, `French: ${source}`);
    assert.equal(es.text(source), spanish, `Spanish: ${source}`);
  }
});

test('every displayed country name remains a valid answer in each language', () => {
  for (const language of ['en', 'fr', 'es']) {
    const { root } = load(language);
    for (const card of cards) {
      const displayed = root.EarthlingI18n.countryName(card.name);
      assert.equal(root.EarthlingCountryNames.equals(displayed, card.name), true, `${language}: ${displayed}`);
    }
  }
});

test('catalog entries are well formed, unique, and do not contain replacement characters', () => {
  for (const file of ['french.js', 'spanish.js']) {
    const catalog = source(file).split('const entries = `')[1].split('`;')[0].trim().split('\n');
    const keys = new Set();
    for (const line of catalog) {
      const separator = line.indexOf('|');
      assert.ok(separator > 0 && separator < line.length - 1, `${file}: ${line}`);
      const key = line.slice(0, separator);
      assert.equal(keys.has(key), false, `${file}: duplicate ${key}`);
      assert.equal(line.includes('\uFFFD'), false, `${file}: encoding error`);
      keys.add(key);
    }
  }
});

test('both country catalogs cover every fact and clue without changing the English records', () => {
  const originals = JSON.stringify(cards);
  for (const language of ['fr', 'es']) {
    const { root } = load(language);
    const translations = language === 'fr' ? root.EarthlingCountryTextFR : root.EarthlingCountryTextES;
    assert.equal(Object.keys(translations).length, 197);
    let translatedCount = 0;
    for (const country of cards) {
      const texts = [...country.fun_facts, country.built_in_clue, country.nearby_country_clue];
      assert.equal(translations[country.id].length, texts.length, country.name);
      texts.forEach((english, index) => {
        const localized = translations[country.id][index];
        assert.ok(typeof localized === 'string' && localized.trim().length > 10, `${language}: ${country.id}/${index}`);
        assert.equal(localized.includes('\uFFFD'), false);
        assert.notEqual(localized, english);
        assert.equal(root.EarthlingI18n.text(english), localized, `${language}: ${country.id}/${index}`);
        const explorerValue = english.replace(/\b(?:about|around)\s+(?=\d)/gi, '~');
        assert.equal(root.EarthlingI18n.text(explorerValue), localized, `${language}: Explorer ${country.id}/${index}`);
        if (index < country.fun_facts.length) {
          assert.equal(root.EarthlingI18n.text('Fact: ' + english), (language === 'es' ? 'Dato: ' : 'Fait : ') + localized,
            `${language}: quiz feedback ${country.id}/${index}`);
        }
        translatedCount += 1;
      });
    }
    assert.equal(translatedCount, 985);
  }
  assert.equal(JSON.stringify(cards), originals);
  const sourceContent = cards.map(c => [c.id, ...c.fun_facts, c.built_in_clue, c.nearby_country_clue]);
  const report = JSON.parse(source('docs/localization-audit.json'));
  assert.equal(createHash('sha256').update(JSON.stringify(sourceContent)).digest('hex'), report.countryContentSourceSha256,
    'English content changed: review the corresponding translations and source fingerprint');
});

test('country translations preserve the source numerical quantities', () => {
  function quantities(value) {
    return (value.replace(/XVII/g, '1600').match(/\d+(?:[ ,]\d{3})*(?:[.,]\d+)?/g) || [])
      .map(number => Number(number.replace(/ (?=\d)/g, '').replace(/,(?=\d{3}(?:\D|$))/g, '').replace(',', '.')))
      .sort((a, b) => a - b);
  }
  for (const language of ['fr', 'es']) {
    const { root } = load(language);
    const translations = language === 'fr' ? root.EarthlingCountryTextFR : root.EarthlingCountryTextES;
    for (const country of cards) [...country.fun_facts, country.built_in_clue, country.nearby_country_clue].forEach((english, index) => {
      // France's "1600s" is rendered as the equivalent seventeenth century.
      assert.deepEqual(quantities(translations[country.id][index]), quantities(english), `${language}: ${country.id}/${index}`);
    });
  }
});
test('presentation translation skips user names and retains original labels for game logic', () => {
  const { root, context } = load('fr');
  let onReady;
  let onMutation;
  function text(value, parent) { return { nodeType: 3, nodeValue: value, parentElement: parent }; }
  function element(protectedName = false) {
    return { nodeType: 1, childNodes: [], closest: () => protectedName ? {} : null,
      hasAttribute: () => false, append(value) { this.childNodes.push(text(value, this)); },
      get firstChild() { return this.childNodes[0]; }, get textContent() { return this.firstChild?.nodeValue; } };
  }
  const body = element();
  const label = element(); label.append('United States');
  const player = element(true); player.append('United States');
  body.childNodes.push(label, player);
  const englishDescription = source('index.html').match(/name="description" content="([^"]+)"/)[1];
  const description = { content: englishDescription }, socialLocale = { content: 'en_CA' };
  root.document = { readyState: 'loading', documentElement: {}, body, title: 'Earthling Game by Collin Dillon',
    addEventListener: (_, callback) => { onReady = callback; }, getElementById: () => null,
    querySelectorAll: () => [description], querySelector: () => socialLocale };
  context.MutationObserver = class { constructor(callback) { onMutation = callback; } observe() {} };
  vm.runInContext(source('i18n.js'), context);
  onReady();
  assert.equal(root.document.documentElement.lang, 'fr-CA');
  assert.equal(root.document.title, 'Earthling Game de Collin Dillon');
  assert.equal(description.content, root.EarthlingFrench[englishDescription]);
  assert.equal(socialLocale.content, 'fr_CA');
  assert.equal(label.textContent, 'États-Unis');
  assert.equal(player.textContent, 'United States');
  assert.equal(root.EarthlingI18n.source(label), 'United States');
  label.firstChild.nodeValue = 'Germany';
  onMutation([{ type: 'characterData', target: label.firstChild }]);
  assert.equal(label.textContent, 'Allemagne');
  assert.equal(root.EarthlingI18n.source(label), 'Germany');
  onMutation([{ type: 'characterData', target: label.firstChild }]);
  assert.equal(label.textContent, 'Allemagne');
});
