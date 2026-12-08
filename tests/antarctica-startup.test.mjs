import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

test('Antarctica has separate polar geometry and never enters the 197-country dataset', () => {
  const context = { window: {} };
  vm.createContext(context);
  vm.runInContext(readFileSync('data/geographic-features.js', 'utf8'), context);
  vm.runInContext(readFileSync('assets/globe-features.js', 'utf8'), context);
  vm.runInContext(readFileSync('data/countries.js', 'utf8') + ';globalThis.testCountries=countryCards;', context);
  const feature = context.window.GeoWarsExplorerFeatures[0];
  const geometry = context.window.GeoWarsGlobeFeatures[0];
  assert.equal(feature.kind, 'continent');
  assert.equal(feature.flag, null);
  assert.equal(feature.id, geometry.i);
  assert.equal(geometry.y, -90);
  assert.equal(context.testCountries.length, 197);
  assert.ok(!context.testCountries.some(country => country.id === feature.id));
  for (const polygon of geometry.p) for (const ring of polygon) {
    assert.ok(ring.length >= 4);
    assert.equal(JSON.stringify(ring[0]), JSON.stringify(ring.at(-1)));
    assert.ok(ring.every(([longitude, latitude]) => longitude >= -180 && longitude <= 180 && latitude >= -90 && latitude < -60));
  }
});

test('North Pole is an exact Explorer point with Santa aliases and no invented country or land area', () => {
  const context = { window: {} };
  vm.createContext(context);
  vm.runInContext(readFileSync('data/geographic-features.js', 'utf8'), context);
  vm.runInContext(readFileSync('assets/globe-features.js', 'utf8'), context);
  vm.runInContext(readFileSync('data/countries.js', 'utf8') + ';globalThis.testCountries=countryCards;', context);
  const pole = context.window.GeoWarsExplorerFeatures.find(place => place.id === 2002);
  const geometry = context.window.GeoWarsGlobeFeatures.find(place => place.i === pole.id);
  assert.equal(pole.kind, 'pole'); assert.equal(pole.name, 'North Pole');
  assert.equal(pole.flag, null); assert.equal(pole.capital, null); assert.equal(pole.area_hint, null);
  assert.ok(pole.aliases.includes('Santa'));
  assert.match(pole.status, /Christmas stories/);
  assert.equal(geometry.y, 90); assert.equal(geometry.x, 0); assert.equal(geometry.c, null);
  assert.equal(geometry.m, 1); assert.equal(geometry.p.length, 0);
  assert.equal(context.testCountries.length, 197);
  assert.ok(!context.testCountries.some(country => country.id === pole.id));
  assert.deepEqual(Array.from(pole.fun_facts), []);
});

test('background music loops Soup tracks and avoids repeating the last choice without retry loops', async () => {
  const recordings = [];
  class Audio {
    paused = true;
    currentTime = 10;
    constructor(src) { this.src = src; recordings.push(this); }
    addEventListener() {}
    load() {}
    pause() { this.paused = true; }
    play() { this.paused = false; return Promise.resolve(); }
  }
  const math = Object.create(Math);
  math.random = () => 0;
  const context = { window: { Audio }, Math: math };
  vm.runInNewContext(readFileSync('background-music.js', 'utf8'), context);
  const music = context.window.BackgroundMusic;
  for (let i = 0; i < 4; i++) {
    assert.equal(await music.start(), true);
    assert.match(recordings[i].src, /^sounds\/Soup%20[123]\.ogg$/);
    assert.equal(recordings[i].loop, true);
    if (i) {
      assert.notEqual(recordings[i].src, recordings[i - 1].src);
      assert.equal(recordings[i - 1].paused, true);
      assert.equal(recordings[i - 1].currentTime, 0);
    }
  }
  music.setMuted(true);
  assert.equal(recordings.at(-1).muted, true);
  music.stop();
  assert.equal(music.isPlaying(), false);
});

test('background music creates no audio or network work until start is requested', async () => {
  let created = 0;
  let loaded = 0;
  class Audio {
    paused = true;
    constructor() { created++; }
    addEventListener() {}
    load() { loaded++; }
    pause() { this.paused = true; }
    play() { this.paused = false; return Promise.resolve(); }
  }
  const context = { window: { Audio } };
  vm.createContext(context);
  vm.runInContext(readFileSync('background-music.js', 'utf8'), context);
  assert.equal(created, 0);
  assert.equal(loaded, 0);
  assert.equal(await context.window.BackgroundMusic.start(), true);
  assert.equal(created, 1);
  assert.equal(loaded, 1);
});
