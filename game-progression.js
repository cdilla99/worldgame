/* Private achievements use server-saved, client-reported scores, not verified gameplay. */
(function (root) {
  'use strict';
  const RULES = Object.freeze({ sprint: { explorer: 5, earthling: 25 }, hunt: { explorer: 4, earthling: 5 } });
  function adaptiveQualifies(stats, level, correct, total) {
    if (!stats || !['mediumCorrect', 'mediumTotal', 'hardCorrect', 'hardTotal'].every(key => Number.isInteger(stats[key]) && stats[key] >= 0)) return false;
    if (stats.mediumCorrect > stats.mediumTotal || stats.hardCorrect > stats.hardTotal || stats.hardCorrect > stats.mediumCorrect ||
        stats.hardTotal > stats.mediumTotal || stats.mediumCorrect > correct || stats.mediumTotal > total ||
        stats.mediumTotal - stats.mediumCorrect > total - correct ||
        stats.hardTotal - stats.hardCorrect > stats.mediumTotal - stats.mediumCorrect) return false;
    const count = level === 'earthling' ? stats.hardCorrect : stats.mediumCorrect;
    const attempts = level === 'earthling' ? stats.hardTotal : stats.mediumTotal;
    return count >= 5 && count * 5 >= attempts * 4;
  }
  function answer(run, card, correct) {
    if (!run || run.level !== 'adaptive' || run.finished || run.account !== account()) return;
    const rank = ['easy', 'medium', 'hard', 'expert'].indexOf(card?.difficulty);
    if (rank < 1) return;
    run.adaptive ||= { mediumCorrect: 0, mediumTotal: 0, hardCorrect: 0, hardTotal: 0 };
    run.adaptive.mediumTotal++;
    if (correct) run.adaptive.mediumCorrect++;
    if (rank >= 2) { run.adaptive.hardTotal++; if (correct) run.adaptive.hardCorrect++; }
  }
  const confirmed = new Map(), awards = new Map(), painted = new WeakMap(), finishing = new Map();
  const pending = new Map(), queues = new Map();
  const queueKey = owner => 'earthling-pending-achievements:' + owner;
  function queued(owner) {
    if (!queues.has(owner)) {
      let entries = [];
      try { entries = JSON.parse(root.localStorage?.getItem(queueKey(owner)) || '[]'); } catch (_) { /* Optional device storage. */ }
      queues.set(owner, Array.isArray(entries) ? entries : []);
    }
    const entries = queues.get(owner).filter(entry => qualify(entry) && Number.isFinite(entry.endedAt) &&
      entry.endedAt <= Date.now() && Date.now() - entry.endedAt < 86400000).slice(-500);
    queues.set(owner, entries);
    return entries;
  }
  function storeQueue(owner, entries) {
    queues.set(owner, entries);
    try { root.localStorage?.setItem(queueKey(owner), JSON.stringify(entries)); } catch (_) { /* Retain in memory when storage is unavailable. */ }
  }
  const account = () => root.GeoWarsDB?.isClaimed?.() ? root.GeoWarsDB.getPlayer?.()?.id || null : null;
  function qualify(run) {
    if (!run || !Object.hasOwn(RULES, run.mode) || !(Object.hasOwn(RULES[run.mode], run.level) || run.level === 'adaptive') ||
        !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(run.id || '')) return false;
    const { score, correct, total, duration } = run;
    if (![score, correct, total, duration].every(Number.isInteger) || duration !== 60 ||
        correct < 0 || total < correct || total > 1000 || score < 0) return false;
    if (!(run.mode === 'hunt' ? score === correct && correct <= 38 : correct <= 200 && score <= correct * 15)) return false;
    if (run.level === 'adaptive' || run.sourceLevel === 'adaptive') return adaptiveQualifies(run.adaptive, run.level, correct, total);
    if (run.mode === 'sprint' && run.level === 'explorer') return correct >= 5 || (run.ruleVersion !== 2 && score >= 20);
    return score >= RULES[run.mode][run.level];
  }
  function merge(...groups) {
    const runs = [], ids = new Set(), counts = {};
    for (let run of groups.flat()) {
      if (!qualify(run) || ids.has(run.id.toLowerCase())) continue;
      if (run.level === 'adaptive') {
        const level = (counts[run.mode + ':explorer'] || 0) < 3 ? 'explorer' : 'earthling';
        run = { ...run, level, sourceLevel: 'adaptive', ruleVersion: 2 };
        if (!qualify(run)) continue;
      }
      const bucket = run.mode + ':' + run.level;
      if ((counts[bucket] || 0) >= 3) continue;
      ids.add(run.id.toLowerCase()); counts[bucket] = (counts[bucket] || 0) + 1;
      runs.push({ id: run.id.toLowerCase(), mode: run.mode, level: run.level, score: run.score, correct: run.correct, total: run.total, duration: 60,
        ...(run.ruleVersion === 2 ? { ruleVersion: 2 } : {}),
        ...(run.sourceLevel === 'adaptive' ? { sourceLevel: 'adaptive', adaptive: run.adaptive } : {}) });
    }
    return runs;
  }
  const read = (owner = account()) => owner ? confirmed.get(owner) || [] : [];
  function save(owner, runs) { confirmed.set(owner, merge(read(owner), runs)); }
  function summary(mode, runs = read()) {
    const medium = runs.filter(run => run.mode === mode && run.level === 'explorer').length;
    const hard = runs.filter(run => run.mode === mode && run.level === 'earthling').length;
    return { medium, hard, title: medium < 3 ? 'Explorer' : hard < 3 ? 'Navigator' : 'Cartographer' };
  }
  function unlocked(mode, level) {
    if (level === 'cadet') return true;
    if (!account()) return false;
    if (level === 'adaptive' || level === 'explorer') return true;
    const progress = summary(mode);
    return level === 'earthling' ? progress.medium >= 3 : level === 'expert' && progress.medium >= 3 && progress.hard >= 3;
  }
  let errorOwner = null, loadedOwner = null;
  function changed() { root.dispatchEvent?.(new Event('geowars:progression-changed')); paint(); }
  async function sync() {
    const owner = account();
    if (!owner) { paint(); return; }
    if (pending.has(owner)) return pending.get(owner);
    const task = (async () => {
      await flush(owner);
      if (account() !== owner) return;
      const result = await root.GeoWarsDB.progressionRequest('get_game_progression', {});
      if (account() !== owner) return;
      if (result.error || !Array.isArray(result.data?.runs)) { errorOwner = owner; changed(); return; }
      save(owner, result.data.runs); errorOwner = queued(owner).length ? owner : null; loadedOwner = owner; changed();
    })();
    pending.set(owner, task);
    try { await task; } catch (_) { if (account() === owner) { errorOwner = owner; changed(); } }
    finally { pending.delete(owner); }
  }
  async function begin(run) {
    const owner = account();
    if (!owner || !run?.trackScores || run.account !== owner || !['explorer', 'earthling', 'adaptive'].includes(run.level)) return false;
    const result = await root.GeoWarsDB.progressionRequest('start_game_progression', {
      run_id: run.id, run_mode: run.mode, run_level: run.level
    });
    if (result.error || result.data !== run.id || account() !== owner) {
      if (account() === owner) { errorOwner = owner; changed(); }
      return false;
    }
    return true;
  }
  async function record(run, result) {
    const owner = account();
    if (!owner || !run?.trackScores || run.account !== owner || run.owner !== root.GeoWarsProfiles?.active?.()?.id) return;
    if (!result || result.duration !== 60 || !(await run.progressionTicket)) return;
    if (account() !== owner || run.owner !== root.GeoWarsProfiles?.active?.()?.id) return;
    const entry = { id: run.id, mode: run.mode, level: run.level, score: result.score, correct: result.correct, total: result.total, duration: result.duration,
      ruleVersion: 2, ...(run.level === 'adaptive' ? { adaptive: { ...run.adaptive } } : {}) };
    if (!qualify(entry)) return;
    const entries = queued(owner);
    if (!entries.some(item => item.id === entry.id)) storeQueue(owner, [...entries, { ...entry, endedAt: Date.now() }]);
    return flush(owner);
  }
  async function flush(owner) {
    if (finishing.has(owner)) return finishing.get(owner);
    const task = (async () => {
      while (account() === owner) {
        const entry = queued(owner)[0];
        if (!entry) return;
        try {
          const response = await root.GeoWarsDB.progressionRequest('finish_game_progression', {
            run_id: entry.id, result: { score: entry.score, correct: entry.correct, total: entry.total, duration: 60,
              ...(entry.level === 'adaptive' ? { adaptive: entry.adaptive } : {}) }
          });
          if (account() !== owner) return;
          if (response.error || !Array.isArray(response.data?.runs)) { errorOwner = owner; changed(); return; }
          const before = summary(entry.mode);
          save(owner, response.data.runs);
          const after = summary(entry.mode);
          const level = before.medium < 3 && after.medium >= 3 ? 'earthling'
            : before.hard < 3 && after.hard >= 3 && after.medium >= 3 ? 'expert' : null;
          if (level) awards.set(entry.mode, { owner, level });
          storeQueue(owner, queued(owner).filter(item => item.id !== entry.id));
          errorOwner = null; loadedOwner = owner; changed();
        } catch (_) { if (account() === owner) { errorOwner = owner; changed(); } return; }
      }
    })();
    finishing.set(owner, task);
    try { await task; } finally { finishing.delete(owner); }
  }
  function beginRound(mode) { awards.delete(mode); }
  function earnedLevel(mode) {
    const award = awards.get(mode);
    return award?.owner === account() ? award.level : null;
  }
  const text = value => root.EarthlingI18n?.text(value) || value;
  function format(value, count) { return value.replace('{count}', String(count)); }
  function paint() {
    if (!root.document) return;
    root.document.querySelectorAll('[data-game-progression]').forEach(panel => {
      const owner = account(), mode = panel.dataset.gameProgression || 'sprint';
      const result = panel.classList.contains('result-progression');
      const signature = [owner, mode, result && panel.dataset.resultLevel, earnedLevel(mode),
        JSON.stringify(summary(mode)), errorOwner === owner, loadedOwner === owner].join('|');
      if (painted.get(panel) === signature) return;
      painted.set(panel, signature);
      const progress = summary(mode), title = root.document.createElement('strong');
      title.textContent = !owner ? text('Novice') : progress.title === 'Explorer' ? text('Explorer') : progress.title === 'Navigator' ? text('Navigator') : text('Cartographer');
      const detail = root.document.createElement('p');
      if (!owner) detail.textContent = text('Play Medium to unlock Hard.');
      else if (progress.medium < 3) detail.textContent = format(text('Unlock Hard: {count}/3 games'), progress.medium);
      else if (progress.hard < 3) detail.textContent = format(text('Unlock Expert: {count}/3 games'), progress.hard);
      else detail.textContent = text('All levels unlocked.');
      const rule = root.document.createElement('p');
      if (progress.medium < 3) rule.textContent = mode === 'hunt'
        ? text('Medium: 4+ countries in 60s')
        : text('Medium: 5+ correct in 60s');
      else if (progress.hard < 3) rule.textContent = mode === 'hunt'
        ? text('Hard: 5+ countries in 60s')
        : text('Hard: 25+ points in 60s');
      const autoRule = root.document.createElement('p');
      if (progress.medium < 3) autoRule.textContent = text('Auto: 5+ Medium-or-harder correct, 80% accuracy in 60s');
      else if (progress.hard < 3) autoRule.textContent = text('Auto: 5+ Hard-or-harder correct, 80% accuracy in 60s');
      const status = root.document.createElement('p');
      if (owner && errorOwner === owner) status.textContent = text('Progress sync unavailable. Retry sync.');
      else if (owner && loadedOwner !== owner) status.textContent = text('Loading saved achievements…');
      if (result) {
        const earned = earnedLevel(mode);
        if (!owner) {
          detail.textContent = text('Sign in free to play Medium and Auto.');
          const button = root.document.createElement('button');
          button.type = 'button'; button.className = 'ghost-sm result-sign-in'; button.textContent = text('Sign in free');
          button.addEventListener('click', () => root.GeoWars.gameAccess.signIn(mode, 'explorer'));
          panel.replaceChildren(detail, button);
        } else if (earned) {
          title.textContent = earned === 'earthling' ? text('Hard unlocked!') : text('Expert unlocked!');
          const button = root.document.createElement('button');
          button.type = 'button'; button.className = 'ghost-sm result-unlock-play';
          button.textContent = earned === 'earthling' ? text('Play Hard') : text('Play Expert');
          button.addEventListener('click', () => root.GeoWars.activities.playEarned(mode, earned));
          panel.replaceChildren(title, button, status);
        } else panel.replaceChildren(detail, rule, autoRule, status);
      } else panel.replaceChildren(title, detail, rule, autoRule, status);
      if (owner && errorOwner === owner) {
        const retryButton = root.document.createElement('button');
        retryButton.type = 'button'; retryButton.className = 'ghost-sm'; retryButton.textContent = text('Retry sync');
        retryButton.addEventListener('click', () => { void sync(); }); panel.append(retryButton);
      }
    });
  }
  root.GeoWarsGameProgression = Object.freeze({ RULES, qualify, merge, summary, unlocked, answer, record, begin, beginRound, earnedLevel, sync, paint });
  if (!root.document) return;
  root.addEventListener('geowars:auth-changed', () => { changed(); void sync(); });
  root.addEventListener('online', () => { void sync(); });
  if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', paint, { once: true });
  else paint();
  void root.GeoWarsDB?.init?.().then(() => sync());
})(window);
