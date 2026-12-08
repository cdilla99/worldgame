import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { contentSecurityPolicy } from '../security-headers.mjs';
import { htmlMessages } from '../scripts/translation-coverage.mjs';

const source = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('public pages use game-focused titles and descriptions with consistent canonical and sharing URLs', () => {
  const titles = new Set();
  for (const [file, canonical] of [['index.html', 'https://earthlinggame.com/'], ['about.html', 'https://earthlinggame.com/about.html'], ['privacy.html', 'https://earthlinggame.com/privacy.html']]) {
    const html = source(file);
    const title = html.match(/<title>([^<]+)<\/title>/)[1];
    titles.add(title);
    assert.match(title, /Earthling Game/); assert.doesNotMatch(title, /Collin Dillon/);
    for (const key of ['property="og:title"', 'name="twitter:title"']) {
      assert.ok(html.includes(`<meta ${key} content="${title}"`));
    }
    assert.ok(html.includes(`rel="canonical" href="${canonical}"`));
    assert.ok(html.includes(`property="og:url" content="${canonical}"`));
    for (const key of ['name="description"', 'property="og:description"', 'name="twitter:description"']) {
      const description = html.match(new RegExp('<meta ' + key + ' content="([^"]+)"'))[1];
      for (const word of ['Earthling Game', 'earthlinggame']) assert.ok(description.includes(word), `${file}: ${word}`);
      assert.doesNotMatch(description, /Collin Dillon/);
    }
    assert.ok(html.includes('property="og:site_name" content="Earthling Game"'));
    const image = html.match(/property="og:image" content="([^"]+)"/)[1];
    assert.equal(new URL(image).origin, 'https://earthlinggame.com');
    assert.ok(existsSync(new URL('..' + new URL(image).pathname, import.meta.url)));
  }
  assert.equal(titles.size, 3);
});

test('creator identity is connected to Toronto and the game without changing the game masthead', () => {
  const html = source('index.html');
  assert.doesNotMatch(html, /id="site-creator"|id="site-title"/);
  assert.match(html, /href="\/about.html">About Earthling Game/);
  const about = source('about.html');
  assert.match(about, /<title>About Earthling Game<\/title>/);
  assert.match(about, /Created by <span itemprop="name">Collin Dillon<\/span>/);
  assert.match(about, /in Toronto for my curious children/);
  const match = html.match(/<script id="earthling-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/);
  const schema = JSON.parse(match[1]);
  assert.equal(schema['@context'], 'https://schema.org');
  const game = schema['@graph'].find(node => node['@type'] === 'VideoGame');
  const person = schema['@graph'].find(node => node['@type'] === 'Person');
  const site = schema['@graph'].find(node => node['@type'] === 'WebSite');
  assert.equal(game.name, 'Earthling Game'); assert.equal(game.alternateName, 'earthlinggame');
  assert.equal(person.name, 'Collin Dillon');
  assert.deepEqual(person.homeLocation, { '@type': 'City', name: 'Toronto' });
  for (const field of ['author', 'creator']) {
    assert.equal(game[field]['@type'], 'Person'); assert.equal(game[field]['@id'], person['@id']);
    assert.equal(game[field].name, person.name);
  }
  assert.equal(site.name, game.name); assert.equal(site.alternateName, game.alternateName);
  for (const url of person.sameAs) assert.equal(new URL(url).protocol, 'https:');
  const hash = createHash('sha256').update(match[1].replace(/\r\n?/g, '\n')).digest('base64');
  assert.ok(contentSecurityPolicy.includes("'sha256-" + hash + "'"));
  assert.doesNotMatch(contentSecurityPolicy.match(/script-src [^;]+/)[0], /unsafe-inline|unsafe-eval/);
});

test('metadata translation extraction includes human descriptions and leaves URLs and JSON-LD intact', () => {
  const html = `<head id="metadata"><title>Example game</title><meta name="description" content="A geography game"><meta property="og:title" content="Example creator"><meta property="og:image:alt" content="Orange globe"><meta property="og:url" content="https://example.test/"><meta property="og:image" content="https://example.test/image.png"><script type="application/ld+json">{"name":"Must stay canonical"}</script></head>`;
  assert.deepEqual(htmlMessages(html, ['metadata']).map(entry => entry.text), ['Example game', 'A geography game', 'Example creator', 'Orange globe']);
});

test('indexing files expose public canonical pages and retain owner privacy', () => {
  const robots = source('robots.txt'), sitemap = source('sitemap.xml');
  assert.match(robots, /User-agent: \*/); assert.match(robots, /Allow: \//);
  assert.match(robots, /Disallow: \/owner/);
  assert.match(robots, /Sitemap: https:\/\/earthlinggame.com\/sitemap.xml/);
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  assert.deepEqual(urls, ['https://earthlinggame.com/', 'https://earthlinggame.com/about.html', 'https://earthlinggame.com/privacy.html']);
  assert.doesNotMatch(sitemap, /owner|local-review|play\.html/);
  assert.match(source('owner.html'), /name="robots" content="noindex,nofollow,noarchive"/);
});
