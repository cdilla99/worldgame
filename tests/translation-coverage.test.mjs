import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { htmlMessages, scriptMessages, collectComponent, loadCatalogs, coverageErrors } from '../scripts/translation-coverage.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const components = JSON.parse(readFileSync(new URL('../scripts/translation-components.json', import.meta.url), 'utf8'));
const texts = messages => [...new Set(messages.map(entry => entry.text))];

test('registered components cover live HTML, dynamic messages, accessibility text, and facts in both catalogs', () => {
  const catalogs = loadCatalogs(root);
  for (const [name, component] of Object.entries(components)) {
    const messages = collectComponent(root, component);
    assert.ok(messages.length > (name === 'account-menu-signup' ? 5 : name === 'daily-hints' ? 4 : name === 'quiz-scoring' ? 8 : name === 'nickname-suggestion' ? 3 : name === 'quiz-unlock' ? 2 : ['explore-first', 'leaderboard-regions'].includes(name) ? 10 : 20), name);
    assert.deepEqual(coverageErrors(messages, catalogs, component.unchanged), []);
    if (name !== 'santa-scroll') continue;
    const strings = texts(messages);
    for (const phrase of ["Open Santa's Nice List", 'Names on Santa\'s Nice List', 'First name or nickname', 'Use up to 12 names.', 'Could not save names. Please retry.']) assert.ok(strings.includes(phrase), phrase);
    assert.ok(strings.some(phrase => phrase.includes('St. Nicholas')));
    assert.equal(strings.includes('Oliver'), false, 'names are data, not translation messages');
  }
});

test('a missing translation fails even when the other language and the rest of the component are complete', () => {
  const messages = collectComponent(root, components['santa-scroll']);
  const catalogs = loadCatalogs(root);
  catalogs.fr = { ...catalogs.fr };
  delete catalogs.fr["Open Santa's Nice List"];
  const errors = coverageErrors(messages, catalogs, components['santa-scroll'].unchanged);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /index.html:\d+: fr translation missing.*Open Santa/);
});

test('new or edited source copy is discovered without updating a separate phrase inventory', () => {
  const html = '<section id="feature"><button>Reveal the scroll</button><input aria-label="Nickname" placeholder="Your nickname"></section>';
  const script = `feedback("Saved your new name."); input.title = 'Edit name'; throw new Error('Invalid nickname.');`;
  const messages = [...htmlMessages(html, ['feature']), ...scriptMessages(script)];
  assert.deepEqual(texts(messages), ['Reveal the scroll', 'Nickname', 'Your nickname', 'Saved your new name.', 'Edit name', 'Invalid nickname.']);
  assert.equal(coverageErrors(messages, { fr: {}, es: {} }).length, 12);
});

test('HTML extraction includes hidden UI states, decodes entities, and excludes protected names and decorations', () => {
  const html = `<SECTION id='feature'>
    <p hidden>Try &amp; save</p><img alt="Santa&#39;s photo" src="photo.jpg">
    <span translate="no"><b>Lily</b></span><span aria-hidden="true">Decorative star</span>
    <section><button title="Open &quot;scroll&quot;">Open</button></section>
  </SECTION><button>Unrelated legacy text</button>`;
  assert.deepEqual(texts(htmlMessages(html, ['feature'])), ['Try & save', "Santa's photo", 'Open "scroll"', 'Open']);
  assert.throws(() => htmlMessages(html, ['renamed-feature']), /scope #renamed-feature is missing/);
});

test('JavaScript parsing skips comments and technical strings but catches conditional and escaped UI labels', () => {
  const code = `// feedback('Not a real label');
    const names = ['Grace', 'Oliver']; const regex = /text\\('ignored'\\)/;
    document.getElementById('technical-id');
    label.textContent = ready ? 'Saved' : 'Not saved';
    feedback('Santa\\'s scroll'); input.setAttribute('aria-label', 'First name');
    input.setAttribute('class', 'technical-class');`;
  assert.deepEqual(texts(scriptMessages(code)), ['Saved', 'Not saved', "Santa's scroll", 'First name']);
  assert.throws(() => scriptMessages('feedback(`Saved ${count} names`);'), /interpolated UI copy/);
  assert.throws(() => scriptMessages("feedback('Saved ' + count);"), /concatenated UI copy/);
});

test('blank, corrupted, and English fallback entries fail; explicit brand names can remain unchanged', () => {
  const messages = ['Missing', 'Blank', 'Broken', 'English', 'Big Mac'].map(text => ({ text, source: 'test.js:1' }));
  const catalog = { Blank: ' ', Broken: '\uFFFD', English: 'English' };
  assert.equal(coverageErrors(messages, { fr: catalog }, ['Big Mac']).length, 4);
  assert.equal(coverageErrors([{ text: 'Big Mac', source: 'test.js:1' }], { fr: catalog }).length, 1);
});
