/* Locale affects presentation only. Never translate saved records or user identities. */
(function (root) {
  'use strict';
  const storageKey = 'earthling.language';
  let language = 'en';
  try { const saved = root.localStorage.getItem(storageKey); if (['fr', 'es'].includes(saved)) language = saved; } catch (_) { /* Private browsing. */ }
  const locale = { en: 'en-CA', fr: 'fr-CA', es: 'es' }[language];
  const catalog = (language === 'es' ? root.EarthlingSpanish : root.EarthlingFrench) || {};
  const countryText = language === 'es' ? root.EarthlingCountryTextES : root.EarthlingCountryTextFR;
  const countryContent = new Map();
  for (const country of root.countryCards || []) {
    const translated = countryText?.[country.id];
    const original = [...country.fun_facts, country.built_in_clue, country.nearby_country_clue];
    if (!Array.isArray(translated) || translated.length !== original.length) continue;
    original.forEach((value, index) => {
      if (typeof translated[index] === 'string' && translated[index].trim()) {
        countryContent.set(value, translated[index]);
        // Explorer normalizes numeric approximations before inserting details.
        countryContent.set(value.replace(/\b(?:about|around)\s+(?=\d)/gi, '~'), translated[index]);
      }
    });
  }
  const names = new Map();
  const aliases = new Map();
  const originals = new WeakMap();
  const territoryPhrases = [...new Set((root.GeoWarsExplorerTerritories || []).flatMap(record =>
    [record.status, record.flagNote, record.geometryNote].filter(Boolean)))].sort((a, b) => b.length - a.length);
  const excluded = 'script,style,code,pre,textarea,[translate="no"],[contenteditable="true"],.player-menu-name,#player-context-name,#chooser-current-name,#device-player-list,.directory-player,.directory-email,.directory-name,#leaderboard-name-preview,#leaderboard-rows strong,#leaderboard-report-player option';
  const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  function registerPlaces(cards) {
    for (const nameLanguage of ['fr', 'es']) {
    const display = new Intl.DisplayNames([nameLanguage === 'fr' ? 'fr-CA' : 'es'], { type: 'region' });
    const translatedNames = new Map();
    for (const card of cards || []) {
      const points = Array.from(card.flag || '').map(letter => letter.codePointAt(0));
      const code = card.iso2 || card.countryCode || (points.length === 2 && points.every(point => point >= 0x1F1E6 && point <= 0x1F1FF)
        ? String.fromCharCode(...points.map(point => point - 0x1F1E6 + 65)) : null);
      if (!code || !/^[A-Z]{2}$/.test(code)) continue;
      const label = display.of(code);
      if (label && label !== code) translatedNames.set(card.name, label);
    }
    // Explicitly distinguish both Congos; never accept the ambiguous short name.
    translatedNames.set('Republic of the Congo', nameLanguage === 'es' ? 'República del Congo' : 'République du Congo');
    translatedNames.set('Democratic Republic of the Congo', nameLanguage === 'es' ? 'República Democrática del Congo' : 'République démocratique du Congo');
    translatedNames.set('North Pole', nameLanguage === 'es' ? 'Polo Norte' : 'Pôle Nord');
    translatedNames.set('Antarctica', nameLanguage === 'es' ? 'Antártida' : 'Antarctique');
    for (const [english, label] of translatedNames) {
      aliases.set(normalize(label), english);
      if (nameLanguage === (language === 'es' ? 'es' : 'fr')) names.set(english, label);
    }
    }
  }
  function translateValue(value) {
    if (countryContent.has(value)) return countryContent.get(value);
    const detail = /^(Fact|Clue|Landmark): (.+)$/.exec(value);
    if (detail) {
      const labels = language === 'es' ? { Fact: 'Dato: ', Clue: 'Pista: ', Landmark: 'Lugar destacado: ' }
        : { Fact: 'Fait : ', Clue: 'Indice : ', Landmark: 'Site remarquable : ' };
      return labels[detail[1]] + translateValue(detail[2]);
    }
    if (Object.hasOwn(catalog, value)) return catalog[value];
    if (names.has(value)) return names.get(value);
    // Territory status rows combine several independently maintained source phrases.
    let territoryText = value;
    for (const phrase of territoryPhrases) if (catalog[phrase]) territoryText = territoryText.replaceAll(phrase, catalog[phrase]);
    if (territoryText !== value) return territoryText.replace(/Connected to (.+?)(?=\. |$)/g, (_, place) =>
      (language === 'es' ? 'Vinculado a ' : 'Lié à ') + (names.get(place) || catalog[place] || place));
    const ownerPatterns = language === 'es' ? [
      [/^Page (\d+) of (\d+)$/, 'Página $1 de $2'],
      [/^(.+–.+) of (.+) matching players$/, '$1 de $2 jugadores coincidentes'],
      [/^(.+–.+) of (.+) players$/, '$1 de $2 jugadores'],
      [/^Last (\d+) UTC dates$/, 'Últimas $1 fechas UTC'],
      [/^Updated (.+)$/, 'Actualizado $1'],
      [/^(.+) by UTC date$/, m => translateValue(m[1]) + ' por fecha UTC'],
      [/^(.+): (.+)\. Daily trend unavailable$/, m => translateValue(m[1]) + ': ' + m[2] + '. Tendencia diaria no disponible'],
      [/^(.+) total from (.+) to (.+)\. Exact values are in View daily totals\.$/, '$1 en total desde $2 hasta $3. Los valores exactos están en Ver totales diarios.']
    ] : [
      [/^Page (\d+) of (\d+)$/, 'Page $1 sur $2'],
      [/^(.+–.+) of (.+) matching players$/, '$1 sur $2 joueurs correspondants'],
      [/^(.+–.+) of (.+) players$/, '$1 sur $2 joueurs'],
      [/^Last (\d+) UTC dates$/, '$1 dernières dates UTC'],
      [/^Updated (.+)$/, 'Mis à jour $1'],
      [/^(.+) by UTC date$/, m => translateValue(m[1]) + ' par date UTC'],
      [/^(.+): (.+)\. Daily trend unavailable$/, m => translateValue(m[1]) + ' : ' + m[2] + '. Tendance quotidienne indisponible'],
      [/^(.+) total from (.+) to (.+)\. Exact values are in View daily totals\.$/, '$1 au total du $2 au $3. Les valeurs exactes figurent dans Voir les totaux quotidiens.']
    ];
    for (const [pattern, replacement] of ownerPatterns) {
      const match = pattern.exec(value);
      if (match) return typeof replacement === 'function' ? replacement(match) : value.replace(pattern, replacement);
    }
    const identityLabel = /^(Manage player|Player menu for|Sign in and player preferences for|Population size:|Current streak:|Current round:|Current score:) (.+)$/.exec(value);
    if (identityLabel) return (catalog[identityLabel[1]] || identityLabel[1]) + ' ' + identityLabel[2];
    const number = raw => new Intl.NumberFormat(locale, { maximumFractionDigits: 10 }).format(Number(raw.replace(/,/g, '')));
    const plural = raw => language === 'fr' ? Number(raw.replace(/,/g, '')) >= 2 : Number(raw.replace(/,/g, '')) !== 1;
    const amount = /^(about |around |~)?([\d,]+(?:\.\d+)?) (million|billion|thousand)( people| square kilometers| km²)?$/.exec(value);
    if (amount) {
      const [, prefix, raw, unit, suffix] = amount;
      const units = language === 'es' ? { million: plural(raw) ? 'millones' : 'millón', billion: 'mil millones', thousand: 'mil' }
        : { million: 'million' + (plural(raw) ? 's' : ''), billion: 'milliard' + (plural(raw) ? 's' : ''), thousand: 'millier' + (plural(raw) ? 's' : '') };
      const connector = language === 'es' && unit === 'thousand' ? ' ' : ' de ';
      const ending = suffix === ' people' ? (language === 'es' ? connector + 'habitantes' : ' d’habitants')
        : suffix === ' square kilometers' ? (language === 'es' ? connector + 'kilómetros cuadrados' : ' de kilomètres carrés')
        : suffix === ' km²' ? connector + 'km²' : '';
      const approximation = prefix === '~' ? '~' : prefix ? (language === 'es' ? 'aprox. ' : 'environ ') : '';
      return approximation + number(raw) + ' ' + units[unit] + ending;
    }
    const patterns = language === 'es' ? [
      [/^(\d+) guesses left$/, match => `${match[1]} intento${match[1] === '1' ? '' : 's'} restante${match[1] === '1' ? '' : 's'}`],
      [/^Round (\d+)(\/\d+)?$/, 'Ronda $1$2'],
      [/^Country (\d+) of (\d+)$/, 'País $1 de $2'],
      [/^Streak (\d+)$/, 'Racha $1'],
      [/^(\d+) learned$/, match => `${match[1]} aprendido${match[1] === '1' ? '' : 's'}`],
      [/^(\d+) due$/, '$1 para repasar'],
      [/^(\d+) in progress$/, '$1 en curso'],
      [/^(\d+) countr(?:y|ies) completed\.$/, match => match[1] === '1' ? '1 país completado.' : `${match[1]} países completados.`],
      [/^(\d+) found$/, match => `${match[1]} encontrado${match[1] === '1' ? '' : 's'}`],
      [/^Review (\d+) countries$/, match => match[1] === '1' ? 'Repasar 1 país' : `Repasar ${match[1]} países`],
      [/^Daily done · (\d+)-day streak$/, 'Desafío completado · racha de $1 días'],
      [/^Solved in (\d+) guess(?:es)?$/, match => `Resuelto en ${match[1]} intento${match[1] === '1' ? '' : 's'}`],
      [/^(\d+) guesses used$/, match => `${match[1]} intento${match[1] === '1' ? '' : 's'} usado${match[1] === '1' ? '' : 's'}`],
      [/^(\d+\/\d+) guesses$/, '$1 intentos'],
      [/^~([\d.,]+) million people$/, '~$1 millones de habitantes'],
      [/^~([\d,]+) people$/, '~$1 habitantes'],
      [/^~([\d.,]+) million km²$/, '~$1 millones de km²'],
      [/^(~?)([\d.,]+) million$/, '$1$2 millones'],
      [/^(~?)([\d.,]+) billion$/, '$1$2 mil millones'],
      [/^(~?)([\d.,]+) thousand$/, '$1$2 mil'],
      [/^about ([\d.,]+) million people$/, 'unos $1 millones de habitantes'],
      [/^about ([\d,]+) people$/, 'unos $1 habitantes'],
      [/^around ([\d.,]+) million square kilometers$/, 'unos $1 millones de kilómetros cuadrados'],
      [/^around ([\d,]+) square kilometers$/, 'unos $1 kilómetros cuadrados'],
      [/^(.+) flag$/, match => 'Bandera: ' + translateValue(match[1])],
      [/^Answer: (.+)\.$/, match => 'Respuesta: ' + translateValue(match[1]) + '.'],
      [/^Answer: (.+)$/, match => 'Respuesta: ' + translateValue(match[1])],
      [/^Find (.+)$/, match => 'País objetivo: ' + translateValue(match[1])],
      [/^Explore (.+)$/, match => 'Explorar: ' + translateValue(match[1])],
      [/^Part of (.+)$/, match => 'Parte de ' + translateValue(match[1])],
      [/^Revealed · (.+)$/, match => 'Revelado · ' + translateValue(match[1])],
      [/^Territory · (.+)$/, match => 'Territorio · ' + translateValue(match[1])]
    ] : [
      [/^(\d+) guesses left$/, match => `${match[1]} essai${match[1] === '1' ? '' : 's'} restant${match[1] === '1' ? '' : 's'}`],
      [/^Round (\d+)$/, 'Manche $1'],
      [/^Country (\d+) of (\d+)$/, 'Pays $1 sur $2'],
      [/^Streak (\d+)$/, 'Série $1'],
      [/^Round (\d+)(\/\d+)$/, 'Manche $1$2'],
      [/^(\d+) learned$/, '$1 appris'],
      [/^(\d+) due$/, '$1 à revoir'],
      [/^(\d+) in progress$/, '$1 en cours'],
      [/^(\d+) countr(?:y|ies) completed\.$/, match => `${match[1]} pays terminé${Number(match[1]) < 2 ? '' : 's'}.`],
      [/^(\d+) found$/, match => `${match[1]} trouvé${Number(match[1]) < 2 ? '' : 's'}`],
      [/^Review (\d+) countries$/, 'Réviser $1 pays'],
      [/^Daily done · (\d+)-day streak$/, 'Défi terminé · série de $1 jours'],
      [/^Solved in (\d+) guess(?:es)?$/, match => `Résolu en ${match[1]} essai${match[1] === '1' ? '' : 's'}`],
      [/^(\d+) guesses used$/, match => `${match[1]} essai${Number(match[1]) < 2 ? '' : 's'} utilisé${Number(match[1]) < 2 ? '' : 's'}`],
      [/^(\d+\/\d+) guesses$/, '$1 essais'],
      [/^~([\d.,]+) million people$/, '~$1 millions d’habitants'],
      [/^~([\d,]+) people$/, '~$1 habitants'],
      [/^~([\d.,]+) million km²$/, '~$1 millions de km²'],
      [/^(~?)([\d.,]+) million$/, '$1$2 millions'],
      [/^(~?)([\d.,]+) billion$/, '$1$2 milliards'],
      [/^(~?)([\d.,]+) thousand$/, '$1$2 milliers'],
      [/^about ([\d.,]+) million people$/, 'environ $1 millions d’habitants'],
      [/^about ([\d,]+) people$/, 'environ $1 habitants'],
      [/^around ([\d.,]+) million square kilometers$/, 'environ $1 millions de kilomètres carrés'],
      [/^around ([\d,]+) square kilometers$/, 'environ $1 kilomètres carrés'],
      [/^(.+) flag$/, match => 'Drapeau : ' + translateValue(match[1])],
      [/^Answer: (.+)\.$/, match => 'Réponse : ' + translateValue(match[1]) + '.'],
      [/^Answer: (.+)$/, match => 'Réponse : ' + translateValue(match[1])],
      [/^Find (.+)$/, match => 'Pays à trouver : ' + translateValue(match[1])],
      [/^Explore (.+)$/, match => 'Explorer : ' + translateValue(match[1])],
      [/^Part of (.+)$/, match => 'Fait partie de : ' + translateValue(match[1])],
      [/^Revealed · (.+)$/, match => 'Révélé · ' + translateValue(match[1])],
      [/^Territory · (.+)$/, match => 'Territoire · ' + translateValue(match[1])]
    ];
    for (const [pattern, replacement] of patterns) {
      const match = pattern.exec(value);
      if (match) return typeof replacement === 'function' ? replacement(match) : value.replace(pattern, replacement);
    }
    // Compound UI labels and geography lists retain their original separators.
    if (value.includes(' · ')) return value.split(' · ').map(part => translateValue(part)).join(' · ');
    if (value.includes(', ')) return value.split(', ').map(part => names.get(part) || catalog[part] || part).join(', ');
    return value;
  }
  function text(value) {
    if (language === 'en' || typeof value !== 'string') return value;
    const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(value);
    return match[1] + translateValue(match[2]) + match[3];
  }
  function source(node) {
    const saved = node && originals.get(node.firstChild);
    return saved && node.firstChild?.nodeValue === saved.output ? saved.input : node?.textContent;
  }
  function matches(name, query) {
    const needle = normalize(query);
    return Boolean(needle) && ([name, names.get(name)].some(value => value && normalize(value).includes(needle))
      || [...aliases].some(([label, english]) => english === name && label.includes(needle)));
  }
  function canonicalName(value) {
    const key = normalize(value);
    return aliases.get(key) || value;
  }
  function translateNode(node) {
    if (node.nodeType === 3) {
      if (!node.parentElement || node.parentElement.closest(excluded)) return;
      const current = node.nodeValue;
      const saved = originals.get(node);
      if (saved?.output === current) return;
      const output = text(current);
      originals.set(node, { input: current, output });
      if (current !== output) node.nodeValue = output;
      return;
    }
    if (node.nodeType !== 1 || node.closest(excluded)) return;
    for (const attribute of ['aria-label', 'placeholder', 'title', 'alt']) {
      if (attribute === 'title' && node.hasAttribute('data-user-title')) continue;
      if (node.hasAttribute(attribute)) {
        const current = node.getAttribute(attribute);
        const output = text(current);
        if (current !== output) node.setAttribute(attribute, output);
      }
    }
    for (const child of node.childNodes) translateNode(child);
  }
  root.EarthlingI18n = Object.freeze({ language, locale, text, source, matches, canonicalName,
    countryName: name => language !== 'en' ? names.get(name) || name : name,
    registerPlaces,
    setLanguage(next) {
      if (!['en', 'fr', 'es'].includes(next) || next === language) return;
      try { root.localStorage.setItem(storageKey, next); }
      catch (_) { return false; }
      root.location.reload();
      return true;
    }
  });
  registerPlaces(root.countryCards);
  registerPlaces(root.GeoWarsExplorerTerritories);
  if (!root.document) return; // Pure functions are also exercised without a browser.
  root.document.documentElement.lang = language === 'en' ? 'en' : locale;
  function start() {
    registerPlaces(root.countryCards);
    registerPlaces(root.GeoWarsExplorerTerritories);
    const select = root.document.getElementById('app-language');
    const currentLanguage = root.document.getElementById('language-current');
    if (currentLanguage) currentLanguage.textContent = { en: 'English', fr: 'Français', es: 'Español' }[language];
    if (select) {
      select.value = language;
      select.setAttribute('aria-label', { en: 'Change language', fr: 'Changer de langue', es: 'Cambiar de idioma' }[language]);
      select.addEventListener('change', () => {
        if (root.EarthlingI18n.setLanguage(select.value) === false) {
          select.value = language;
          const status = root.document.getElementById('language-status');
          if (status) status.textContent = language === 'es' ? 'El navegador no pudo guardar el idioma.' : language === 'fr' ? 'Le navigateur ne permet pas d’enregistrer la langue.' : 'Your browser could not save the language preference.';
        }
      });
    }
    if (language === 'en') return;
    translateNode(root.document.body);
    root.document.title = text(root.document.title);
    root.document.querySelectorAll('meta[name="description"], meta[property="og:title"], meta[property="og:description"], meta[property="og:image:alt"], meta[name="twitter:title"], meta[name="twitter:description"], meta[name="twitter:image:alt"]').forEach(meta => {
      meta.content = text(meta.content);
    });
    const socialLocale = root.document.querySelector('meta[property="og:locale"]');
    if (socialLocale) socialLocale.content = language === 'fr' ? 'fr_CA' : 'es_ES';
    const observer = new MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'childList') for (const node of record.addedNodes) translateNode(node);
        else translateNode(record.target);
      }
    });
    observer.observe(root.document.body, { childList: true, characterData: true, subtree: true, attributes: true,
      attributeFilter: ['aria-label', 'placeholder', 'title', 'alt'] });
  }
  if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})(window);
