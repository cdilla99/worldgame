import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { countries } from '../src/data/index.js';

const require = createRequire(import.meta.url);
const ladder = require('../difficulty-ladder.js');
const syntheticPool = [
	{ id: 1, name: 'Alpha', continent: 'Europe', difficulty: 'easy' },
	{ id: 2, name: 'Bravo', continent: 'Asia', difficulty: 'easy' },
	{ id: 3, name: 'Charlie', continent: 'Europe', difficulty: 'medium' },
	{ id: 4, name: 'Delta', continent: 'Africa', difficulty: 'hard' },
	{ id: 5, name: 'Echo', continent: 'Europe', difficulty: 'expert' }
];

assert.deepEqual(ladder.LEVEL_ORDER, ['adaptive', 'cadet', 'explorer', 'earthling', 'expert']);
assert.deepEqual(
	ladder.listLevels().map(level => level.name),
	['Auto', 'Easy', 'Medium', 'Hard', 'Expert'],
	'display labels use the plain-language difficulty scale while level IDs remain stable'
);
assert.ok(ladder.getLevel('cadet').allowedModes.includes('sprint'), 'cadet keeps Sprint available');
assert.equal(ladder.getLevel('cadet').showSprintTimer, true, 'cadet Sprint uses the timer');
assert.equal(ladder.getLevel('explorer').showSprintTimer, true, 'explorer Sprint uses the timer');
assert.equal(ladder.getLevel('earthling').showTypedAnswer, true);
assert.equal(ladder.getLevel('expert').showFlagHint, false);
assert.equal(ladder.getDefaultLevel(false), 'adaptive');
assert.equal(ladder.getDefaultLevel(true), 'adaptive');
assert.equal(ladder.getLevel('adaptive').showTypedAnswer, false);
assert.equal(ladder.getLevel('adaptive').choiceCount, 4);

const cadetDeck = ladder.buildLevelDeck('cadet', countries, 'all');
assert.ok(cadetDeck.length > 0, 'cadet level produces a playable deck');
assert.ok(cadetDeck.every(country => country.id >= 1 && country.id <= 25), 'cadet uses the curated beginner pool');

const cadetEuropeDeck = ladder.buildLevelDeck('cadet', syntheticPool, 'Europe');
assert.deepEqual(cadetEuropeDeck.map(country => country.name), ['Alpha', 'Charlie', 'Echo'], 'continent filters still apply to the level deck');

const expertDeck = ladder.buildLevelDeck('expert', countries, 'all');
assert.ok(expertDeck.length > 0, 'expert level produces a playable deck');
assert.ok(expertDeck.every(country => country.difficulty === 'hard' || country.difficulty === 'expert'), 'expert level narrows the pool to harder countries');

const sampleCard = syntheticPool[0];
const choiceSet = ladder.createChoices(sampleCard, syntheticPool, 4);
assert.equal(choiceSet.length, 4, 'choice generation respects the requested count');
assert.equal(choiceSet.filter(country => country.id === sampleCard.id).length, 1, 'the correct answer appears exactly once');
assert.equal(new Set(choiceSet.map(country => country.id)).size, choiceSet.length, 'choice generation does not duplicate countries');

const appSource = await readFile(new URL('../app.js', import.meta.url), 'utf8');
assert.match(appSource, /state\.choices\[i\]\?\.id === state\.currentCard\.id/, 'choice feedback tolerates hidden unused option buttons');
assert.match(appSource, /function renderLocalSilhouette\(card\)/, 'remote silhouette failures use the bundled country geometry fallback');
assert.match(appSource, /renderLocalSilhouette\(card\)\.catch\(\(\) => handleSilhouetteAssetFailure\(card\)\)/, 'the recovery panel is shown only after the local fallback also fails');

console.log('difficulty ladder unit tests passed');

test('Palestine is eligible only on Expert, including regional decks and answer options', () => {
	const palestine = countries.find(card => card.id === 197);
	assert.equal(palestine.name, 'Palestine');
	for (const level of ladder.LEVEL_ORDER) {
		for (const region of ['all', 'Asia']) {
			const pool = ladder.buildLevelDeck(level, countries, region);
			assert.equal(pool.some(card => card.id === palestine.id), level === 'expert', `${level} / ${region}`);
		}
		assert.equal(ladder.isCountryAllowed(level, palestine), level === 'expert');
	}
	for (const level of ['adaptive', 'earthling']) {
		const correct = countries[0];
		const choices = ladder.createChoices(correct, countries, countries.length, level);
		assert.equal(choices.some(card => card.id === palestine.id), false, `${level} answer options`);
		assert.equal(choices.length, 196);
	}
	assert.equal(ladder.buildLevelDeck('expert', countries, 'Europe').some(card => card.id === palestine.id), false);
});
