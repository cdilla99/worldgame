import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../globe-explorer.js', import.meta.url), 'utf8');
const formatter = source.slice(source.indexOf('  let currencyCodesByName;'), source.indexOf('  const clamp ='));
function load(locale) {
  const context = vm.createContext({ root: { Intl, EarthlingI18n: { locale } } });
  vm.runInContext(formatter + '\nthis.formatCurrency = currencyLabel;', context);
  return context.formatCurrency;
}
test('currency facts retain their names alongside standard currency symbols', () => {
  for (const locale of ['en-CA', 'fr-CA', 'es']) {
    const format = load(locale);
    for (const [name, symbol] of [['Mexican peso', '$'], ['Euro', '€'], ['Pound sterling', '£'],
      ['Japanese yen', '¥'], ['Indian rupee', '₹'], ['Renminbi (yuan)', '¥'], ['Polish złoty', 'zł'],
      ['Israeli shekel', '₪']]) {
      assert.ok(format(name).startsWith(symbol + ' '), `${locale}: ${name}`);
      assert.ok(format(name).length > symbol.length + 1, 'keep the name beside the symbol');
    }
    assert.equal(format('Swiss franc').startsWith('CHF '), false, 'do not invent a glyph or repeat a code as an icon');
    assert.equal(format('Unknown currency'), 'Unknown currency', 'do not guess an unknown symbol');
    assert.equal(format(null), null);
    const combined = format('Balboa and US dollar');
    assert.match(combined, /balboa/i, 'retain the balboa name');
    assert.match(combined, /dollar|dólar/i, 'retain the dollar name');
  }
  assert.equal(load('en-CA')('Mexican peso'), '$ Mexican peso');
  assert.equal(load('fr-CA')('Mexican peso'), '$ peso mexicain');
  assert.equal(load('es')('Mexican peso'), '$ peso mexicano');
});

test('SVG rendering preserves names, uses the correct peso sign, and has readable fallbacks', () => {
  class Element {
    constructor(tag) { this.tag = tag; this.children = []; this.attributes = {}; this.classList = { add() {} }; }
    setAttribute(name, value) { this.attributes[name] = value; }
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    set textContent(value) { this.children = [{ tag: '#text', textContent: String(value) }]; }
    get textContent() { return this.children.map(child => child.textContent).join(''); }
  }
  const context = vm.createContext({ root: { Intl, EarthlingI18n: { locale: 'en-CA' } }, document: {
    createElement: tag => new Element(tag),
    createElementNS: (_, tag) => new Element(tag),
    createTextNode: value => ({ tag: '#text', textContent: value })
  } });
  vm.runInContext(formatter, context);
  const render = value => { const element = new Element('dd'); context.renderCurrency(element, value); return element; };
  const mexico = render('Mexican peso');
  assert.equal(mexico.children[0].tag, 'svg');
  assert.ok(mexico.children[0].children[0].attributes.href.endsWith('#currency-dollar'));
  assert.equal(mexico.children[0].attributes['aria-hidden'], 'true');
  assert.equal(mexico.textContent, 'Mexican peso');
  assert.equal(mexico.attributes['aria-label'], 'Mexican peso');
  const philippines = render('Philippine peso');
  assert.ok(philippines.children[0].children[0].attributes.href.endsWith('#currency-peso'));
  const fallback = render('UAE dirham');
  assert.equal(fallback.children.some(child => child.tag === 'svg'), false);
  assert.match(fallback.textContent, /AED/);
  assert.match(fallback.textContent, /UAE dirham/);
  assert.equal(render('Unknown currency').textContent, 'Unknown currency');
  assert.equal(render(null).textContent, 'Data unavailable');
  const reused = new Element('dd');
  context.renderCurrency(reused, 'Euro');
  context.renderCurrency(reused, 'Mexican peso');
  assert.equal(reused.children.filter(child => child.tag === 'svg').length, 1);
  assert.equal(reused.textContent, 'Mexican peso');
});

test('every mapped currency icon is packaged locally with its license', () => {
  const context = vm.createContext({ root: {} });
  vm.runInContext(formatter + '\nthis.icons = currencyIconsByCode;', context);
  const sprite = readFileSync(new URL('../assets/currency-icons.svg', import.meta.url), 'utf8');
  const ids = new Set([...sprite.matchAll(/id="([^"]+)"/g)].map(match => match[1]));
  for (const [code, icon] of Object.entries(context.icons)) assert.ok(ids.has('currency-' + icon), `${code}: ${icon}`);
  assert.equal(context.icons.MXN, 'dollar');
  assert.equal(context.icons.PHP, 'peso');
  assert.equal(/<(?:script|foreignObject|image)\b|\bon\w+=|\bhref=/i.test(sprite), false);
  assert.match(readFileSync(new URL('../assets/currency-icons.LICENSE.txt', import.meta.url), 'utf8'), /MIT License/);
});
