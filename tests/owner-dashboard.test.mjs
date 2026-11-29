import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
function fixture(days = 7) {
  const end = Date.parse('2026-11-28T00:00:00Z');
  const daily = Array.from({ length: days }, (_, i) => ({
    day: new Date(end - (days - 1 - i) * 86400000).toISOString().slice(0, 10),
    page_loads: 10 + i, starts: 4, completions: 3, signups: i === days - 1 ? 1 : 0
  }));
  return { days, from: daily[0].day, to: daily.at(-1).day, as_of: '2026-11-28T12:00:00Z',
    registered_players: 12, daily,
    ...Object.fromEntries(['page_loads', 'starts', 'completions', 'signups'].map(key => [key, daily.reduce((sum, row) => sum + row[key], 0)])) };
}
function gameplayFixture(days = 7) {
  const { from, to } = fixture(days);
  return {
    days, from, to,
    players: { active: 3, repeat_players: days === 1 ? 0 : 1, quiz_players: 2, quiz_sessions: 3 },
    quiz: { sessions: 3, correct: 12, answers: 16, best_streak: 8,
      modes: [{ mode: 'practice', sessions: 1, score_total: 20, correct: 2, answers: 4, duration_total: 0, timed_sessions: 0 },
        { mode: 'sprint', sessions: 2, score_total: 100, correct: 10, answers: 12, duration_total: 60, timed_sessions: 2 }],
      difficulties: [{ difficulty: 'cadet', sessions: 1 }, { difficulty: 'expert', sessions: 2 }] },
    online: { profiles_all_time: 2, players: 3, starts: 3, submissions: 2, eligible: 1,
      modes: [{ mode: 'sprint', starts: 1, submissions: 1, eligible: 1, score_total: 100, correct: 10, answers: 12, duration_total: 60 },
        { mode: 'hunt', starts: 2, submissions: 1, eligible: 0, score_total: 10, correct: 10, answers: 20, duration_total: 60 }],
      regions: [{ region: 'all', starts: 2 }, { region: 'Europe', starts: 1 }] },
    daily: { players: 2, attempts: 3, completed: 2, wins: 1, winning_guesses: 2, winning_results: 1 },
    learning: { players: 2, country_records: 3, mastered_records: 2, seen: 17, correct: 14 }
  };
}
function directoryFixture(search = '', page = 0, size = 25) {
  const term = search.toLowerCase();
  const rows = Array.from({ length: 28 }, (_, index) => ({
    name: index === 0 ? '<img src=x> Sample' : 'Sample Player ' + (index + 1),
    email: 'player' + (index + 1) + '@example.test', nickname: index === 0 ? null : 'AtlasFox' + (index + 1), avatar: null,
    joined_at: '2026-11-27T00:00:00Z', last_game_at: index === 0 ? null : '2026-11-28T00:00:00Z',
    quiz_sessions: index, online_starts: index % 3
  })).filter(row => [row.name, row.email, row.nickname || ''].some(value => value.toLowerCase().includes(term)));
  return { page_index: page, page_size: size, total: rows.length, rows: rows.slice(page * size, (page + 1) * size) };
}
function reportApi() {
  const window = {};
  vm.runInNewContext(source('owner-report.js'), { window });
  return window.EarthlingOwnerReport;
}

test('reports reject missing dates, duplicate days, mismatched totals, and unsafe counts', () => {
  const api = reportApi();
  for (const days of [1, 7, 30, 90]) assert.ok(api.normalize(fixture(days), days));
  for (const mutate of [
    r => { r.daily[1].day = r.daily[0].day; },
    r => { r.daily.pop(); },
    r => { r.to = '2026-02-30'; },
    r => { r.page_loads++; },
    r => { r.signups = -1; },
    r => { r.registered_players = 0; },
    r => { r.starts = Number.MAX_SAFE_INTEGER + 1; },
    r => { r.daily[0].starts = '4'; },
    r => { r.from = '=malicious()'; }
  ]) {
    const value = fixture(); mutate(value);
    assert.equal(api.normalize(value, 7), null);
  }
  assert.equal(api.normalize(fixture(), 30), null, 'old period responses cannot be relabeled');
});

test('CSV preserves daily zeros and separates period totals from all-time accounts', () => {
  const api = reportApi();
  const value = fixture(1);
  value.daily[0].starts = 0; value.daily[0].completions = 0;
  value.starts = 0; value.completions = 0;
  const normalized = api.normalize(value, 1);
  assert.equal(api.completionRate(normalized), null, 'zero starts means unavailable, not 0%');
  const csv = api.csv(normalized).trimEnd().split('\r\n').map(row => row.split(','));
  assert.ok(csv.every(row => row.length === 7), 'every CSV record uses the same columns');
  assert.deepEqual(csv.find(row => row[0] === 'usage_daily' && row[4] === 'starts'),
    ['usage_daily', 'utc_date', '2026-11-28', '2026-11-28', 'starts', '', '0']);
  assert.deepEqual(csv.find(row => row[4] === 'completion_rate_percent'),
    ['usage_total', 'selected_utc_period', '2026-11-28', '2026-11-28', 'completion_rate_percent', '', '']);
  assert.deepEqual(csv.find(row => row[4] === 'registered_players'),
    ['accounts', 'all_time_current', '', '', 'registered_players', '', '12']);
  assert.equal(api.completionRate({ starts: 2, completions: 3 }), 150, 'cross-date completions are not silently clamped');
  const legacy = api.normalize({ days: 7, page_loads: 2, starts: 1, completions: 0, signups: 0 }, 7);
  assert.equal(legacy.daily, null);
  assert.equal(legacy.registered_players, null);
  assert.doesNotMatch(api.csv(legacy), /usage_daily/, 'missing daily values are never invented');
});

test('gameplay validation rejects impossible counts, duplicate groups, injected labels, and wrong ranges', () => {
  const api = reportApi();
  assert.ok(api.normalizeGameplay(gameplayFixture(), 7));
  for (const mutate of [
    r => { r.players.repeat_players = r.players.active + 1; },
    r => { r.quiz.sessions++; },
    r => { r.quiz.difficulties[0].difficulty = '=bad()'; },
    r => { r.online.regions.push(r.online.regions[0]); },
    r => { r.online.eligible = 50; },
    r => { r.daily.wins = r.daily.completed + 1; },
    r => { r.daily.winning_guesses = 100; },
    r => { r.learning.correct = r.learning.seen + 1; },
    r => { r.from = 'invalid'; },
    r => { r.quiz.modes[0].sessions = -1; }
  ]) {
    const value = gameplayFixture(); mutate(value);
    assert.equal(api.normalizeGameplay(value, 7), null);
  }
  assert.equal(api.normalizeGameplay(gameplayFixture(), 30), null);
});

test('directory validation bounds identity fields and rejects wrong pages and invalid counts', () => {
  const api = reportApi();
  assert.ok(api.normalizePlayers(directoryFixture(), 0));
  assert.ok(api.normalizePlayers(directoryFixture('', 1), 1));
  for (const mutate of [
    r => { r.page_index = 1; }, r => { r.rows.pop(); }, r => { r.total = -1; },
    r => { r.rows[0].email = {}; }, r => { r.rows[0].name = ''; },
    r => { r.rows[0].last_game_at = 'invalid'; }, r => { r.rows[0].quiz_sessions = -1; }
  ]) {
    const value = directoryFixture(); mutate(value); assert.equal(api.normalizePlayers(value, 0), null);
  }
});

// A DOM fixture exercises async auth and export behavior without a browser or network.
class Node {
  constructor(tag = 'div') { this.tagName = tag; this.children = []; this.listeners = {}; this.attributes = {}; this.hidden = true; this.disabled = false; this.value = ''; this.text = ''; }
  set textContent(value) { this.text = String(value); this.children = []; }
  get textContent() { return this.text + this.children.map(node => node.textContent).join(''); }
  append(...nodes) { for (const node of nodes) { this.children.push(node); node.parent = this; } }
  replaceChildren(...nodes) { this.text = ''; this.children = []; this.append(...nodes); }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  removeAttribute(name) { delete this.attributes[name]; }
  addEventListener(name, fn) { (this.listeners[name] ||= []).push(fn); }
  dispatch(name) { for (const fn of this.listeners[name] || []) fn({ currentTarget: this, preventDefault() {} }); }
  click() { this.dispatch('click'); }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter(node => node !== this); }
}
const flush = () => new Promise(resolve => setImmediate(resolve));
const deferred = () => { let resolve; const promise = new Promise(done => { resolve = done; }); return { resolve, promise }; };
async function dashboard(overrides = {}) {
  const nodes = Object.fromEntries([...source('owner.html').matchAll(/id="([^"]+)"/g)].map(match => [match[1], new Node()]));
  nodes['owner-period'].value = '7';
  const events = {};
  const blobs = [];
  let signedIn = true;
  const db = {
    init: async () => {}, getPlayer: () => signedIn ? { id: 'owner-fixture' } : null,
    analyticsRequest: async (method, args) => ({ data: method === 'analytics_owner_access' ? true
      : method === 'get_owner_players' ? directoryFixture(args.search_text, args.page_index, args.page_size)
        : method === 'get_owner_gameplay' ? gameplayFixture(args.days) : fixture(args.days) }),
    ownerSignOut: async () => { signedIn = false; return {}; }, ...overrides
  };
  const window = { GeoWarsDB: db, EarthlingGoogleSignIn: { cancel() {}, render: async () => ({}) },
    addEventListener: (name, fn) => { (events[name] ||= []).push(fn); } };
  const document = { body: new Node('body'), getElementById: id => nodes[id], createElement: tag => new Node(tag), createElementNS: (_, tag) => new Node(tag) };
  const context = vm.createContext({ window, document, Blob, URL: { createObjectURL: blob => { blobs.push(blob); return 'blob:fixture'; }, revokeObjectURL() {} }, setTimeout: fn => fn() });
  vm.runInContext(source('owner-report.js'), context);
  vm.runInContext(source('owner.js'), context);
  await flush();
  return { nodes, db, blobs, document, dispatch: name => { for (const fn of events[name] || []) fn({}); } };
}

test('dashboard renders six metrics, one selected trend, exact daily totals, and downloadable CSV', async () => {
  const { nodes, blobs } = await dashboard();
  assert.equal(nodes['owner-report'].hidden, false);
  assert.equal(nodes['owner-cards'].children.length, 6);
  assert.match(nodes['owner-cards'].textContent, /75%/);
  assert.equal(nodes['owner-charts'].children.length, 1);
  assert.match(nodes['owner-charts'].textContent, /Page loads/);
  assert.equal(nodes['owner-daily-rows'].children.length, 7);
  assert.equal(nodes['owner-account-report'].hidden, false);
  assert.equal(nodes['owner-players-cards'].children.length, 4);
  assert.match(nodes['owner-quiz-summary'].textContent, /75%/);
  assert.match(nodes['owner-quiz-results'].textContent, /Practice quiz/);
  assert.match(nodes['owner-online-modes'].textContent, /Globe Hunt/);
  assert.match(nodes['owner-regions'].textContent, /Europe/);
  assert.match(nodes['owner-daily-summary'].textContent, /Win rate50%/);
  assert.match(nodes['owner-learning-summary'].textContent, /Review accuracy82.4%/);
  nodes['owner-export'].click();
  assert.equal(blobs.length, 1);
  assert.match(await blobs[0].text(), /usage_total,selected_utc_period,2026-11-22,2026-11-28,starts,,28/);
  assert.match(await blobs[0].text(), /learning,all_time_current,,,seen,,17/);
  assert.match(await blobs[0].text(), /daily,selected_puzzle_dates,2026-11-22,2026-11-28,wins,,1/);
  assert.doesNotMatch(await blobs[0].text(), /@example\.test|Sample Player/, 'aggregate export contains no directory identities');
});

test('owner directory shows identities safely, searches, paginates, and remains independent of date filters', async () => {
  const { nodes } = await dashboard();
  assert.equal(nodes['owner-player-directory'].hidden, false);
  assert.match(nodes['owner-directory-rows'].textContent, /player1@example\.test/);
  assert.match(nodes['owner-directory-rows'].textContent, /<img src=x> Sample/, 'untrusted names are text, not markup');
  assert.match(nodes['owner-directory-status'].textContent, /1–25 of 28/);
  nodes['owner-players-next'].click(); await flush();
  assert.match(nodes['owner-directory-status'].textContent, /26–28 of 28/);
  assert.equal(nodes['owner-players-next'].disabled, true);
  nodes['owner-players-prev'].click(); await flush();
  assert.match(nodes['owner-directory-status'].textContent, /1–25 of 28/);
  nodes['owner-player-search'].value = 'player28@example.test';
  nodes['owner-player-search-form'].dispatch('submit'); await flush();
  assert.match(nodes['owner-directory-status'].textContent, /1–1 of 1 matching players/);
  assert.doesNotMatch(nodes['owner-directory-rows'].textContent, /player1@example\.test/);
  nodes['owner-period'].value = '30'; nodes['owner-period'].dispatch('change'); await flush();
  assert.match(nodes['owner-directory-rows'].textContent, /player28@example\.test/, 'date filters do not reset the all-time directory');
  nodes['owner-player-reset'].click(); await flush();
  assert.equal(nodes['owner-player-search'].value, '');
  assert.match(nodes['owner-directory-status'].textContent, /1–25 of 28/);
});

test('sign-out clears directory identities and search, and discards late directory responses', async () => {
  const { nodes, db } = await dashboard();
  const pending = deferred();
  db.analyticsRequest = () => pending.promise;
  nodes['owner-player-search'].value = 'private-search@example.test';
  nodes['owner-player-search-form'].dispatch('submit');
  nodes['owner-signout'].click(); await flush();
  pending.resolve({ data: directoryFixture() }); await flush();
  assert.equal(nodes['owner-player-directory'].hidden, true);
  assert.equal(nodes['owner-directory-rows'].children.length, 0);
  assert.equal(nodes['owner-player-search'].value, '');
  assert.equal(nodes['owner-directory-status'].textContent, '');
});

test('directory errors are retryable without hiding a valid overview', async () => {
  const { nodes, db } = await dashboard();
  const previous = db.analyticsRequest;
  db.analyticsRequest = async (method, args) => method === 'get_owner_players' ? { error: 'Fixture unavailable' } : previous(method, args);
  nodes['owner-player-search-form'].dispatch('submit'); await flush();
  assert.match(nodes['owner-directory-status'].textContent, /directory unavailable/);
  assert.equal(nodes['owner-directory-rows'].children.length, 0);
  assert.equal(nodes['owner-report'].hidden, false);
  db.analyticsRequest = previous;
  nodes['owner-player-search-form'].dispatch('submit'); await flush();
  assert.match(nodes['owner-directory-rows'].textContent, /player1@example\.test/);
});

test('unavailable gameplay keeps overview usable, retries successfully, and never labels missing data zero', async () => {
  let available = false;
  const { nodes, db } = await dashboard({ analyticsRequest: async (method, args) => {
    if (method === 'analytics_owner_access') return { data: true };
    if (method === 'get_owner_gameplay') return available ? { data: gameplayFixture(args.days) } : { error: 'Unavailable fixture' };
    return { data: fixture(args.days) };
  } });
  assert.equal(nodes['owner-report'].hidden, false);
  assert.equal(nodes['owner-account-report'].hidden, true);
  assert.equal(nodes['owner-gameplay-unavailable'].hidden, false);
  assert.equal(nodes['owner-players-cards'].children.length, 0);
  assert.equal(nodes['owner-export'].disabled, false);
  available = true;
  nodes['owner-refresh'].click(); await flush();
  assert.equal(nodes['owner-account-report'].hidden, false);
  assert.equal(nodes['owner-gameplay-unavailable'].hidden, true);
  db.analyticsRequest = async method => {
    if (method === 'get_owner_gameplay') {
      const wrong = gameplayFixture(); wrong.from = '2026-11-21'; wrong.to = '2026-11-27';
      return { data: wrong };
    }
    return { data: fixture() };
  };
  nodes['owner-refresh'].click(); await flush();
  assert.equal(nodes['owner-account-report'].hidden, true, 'mismatched UTC periods cannot be mixed into one report');
});

test('metric buttons switch the trend accessibly and retain selection after period changes', async () => {
  const { nodes, dispatch } = await dashboard();
  const [pages, starts, completed, signups] = nodes['owner-cards'].children;
  assert.equal(pages.attributes['aria-pressed'], 'true');
  assert.equal(starts.attributes['aria-pressed'], 'false');
  assert.equal(starts.tagName, 'button');
  assert.equal(starts.attributes['aria-controls'], 'owner-charts');
  starts.click();
  assert.equal(pages.attributes['aria-pressed'], 'false');
  assert.equal(starts.attributes['aria-pressed'], 'true');
  assert.match(nodes['owner-charts'].textContent, /Games started/);
  completed.click();
  assert.match(nodes['owner-charts'].textContent, /Games completed/);
  signups.click();
  assert.match(nodes['owner-charts'].textContent, /Verified signups/);
  nodes['owner-period'].value = '30'; nodes['owner-period'].dispatch('change');
  await flush();
  assert.equal(nodes['owner-cards'].children[3].attributes['aria-pressed'], 'true');
  assert.equal(nodes['owner-charts'].children.length, 1);
  assert.match(nodes['owner-charts'].textContent, /Verified signups/);
  nodes['owner-charts'].clientWidth = 320;
  dispatch('resize');
  const panel = nodes['owner-charts'].children[0];
  const svg = panel.children.find(node => node.tagName === 'svg');
  assert.equal(svg.attributes.viewBox, '0 0 280 260', 'phone plot keeps axis labels at readable size');
  assert.doesNotMatch(JSON.stringify(svg, (key, value) => key === 'parent' ? undefined : value), /NaN|Infinity/);
});

test('latest date filter wins and sign-out discards pending data and export', async () => {
  const { nodes, db, blobs } = await dashboard();
  const thirty = deferred(), ninety = deferred();
  db.analyticsRequest = (_, args) => args.days === 30 ? thirty.promise : ninety.promise;
  nodes['owner-period'].value = '30'; nodes['owner-period'].dispatch('change');
  nodes['owner-period'].value = '90'; nodes['owner-period'].dispatch('change');
  assert.equal(nodes['owner-export'].disabled, true);
  ninety.resolve({ data: fixture(90) }); await flush();
  thirty.resolve({ data: fixture(30) }); await flush();
  assert.equal(nodes['owner-daily-rows'].children.length, 90);
  const pending = deferred();
  db.analyticsRequest = () => pending.promise;
  nodes['owner-refresh'].click();
  nodes['owner-signout'].click(); await flush();
  pending.resolve({ data: fixture(90) }); await flush();
  assert.equal(nodes['owner-report'].hidden, true);
  assert.equal(nodes['owner-tools'].hidden, true);
  assert.equal(nodes['owner-cards'].children.length, 0);
  assert.equal(nodes['owner-account-report'].hidden, true);
  assert.equal(nodes['owner-players-cards'].children.length, 0);
  assert.equal(nodes['owner-learning-summary'].children.length, 0);
  assert.equal(nodes['owner-export'].disabled, true);
  nodes['owner-export'].click();
  assert.equal(blobs.length, 0);
});

test('failed refresh permits retry and summary-only servers clearly mark missing trends', async () => {
  const { nodes, db } = await dashboard();
  db.analyticsRequest = async () => { throw Error('offline fixture'); };
  nodes['owner-refresh'].click(); await flush();
  assert.equal(nodes['owner-report'].hidden, true);
  assert.equal(nodes['owner-refresh'].disabled, false);
  assert.match(nodes['owner-status'].textContent, /Please refresh/);
  db.analyticsRequest = async () => ({ data: { days: 7, page_loads: 0, starts: 0, completions: 0, signups: 0 } });
  nodes['owner-refresh'].click(); await flush();
  assert.equal(nodes['owner-report'].hidden, false);
  assert.equal(nodes['owner-trends-unavailable'].hidden, false);
  assert.equal(nodes['owner-charts'].children.length, 0);
  assert.equal(nodes['owner-daily-details'].hidden, true);
  assert.match(nodes['owner-cards'].textContent, /Total unavailable/);
  assert.equal(nodes['owner-cards'].children[0].disabled, true);
});

test('stale owner authorization cannot reopen a report after auth changes', async () => {
  const access = deferred();
  let reads = 0;
  const { nodes, db, dispatch } = await dashboard({ analyticsRequest: method => {
    if (method === 'analytics_owner_access') return access.promise;
    reads++; return Promise.resolve({ data: fixture() });
  } });
  db.getPlayer = () => null;
  dispatch('geowars:auth-changed'); await flush();
  access.resolve({ data: true }); await flush();
  assert.equal(reads, 0);
  assert.equal(nodes['owner-tools'].hidden, true);
  assert.equal(nodes['owner-report'].hidden, true);
});
