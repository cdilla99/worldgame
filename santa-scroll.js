/* Personal names stay in memory and in private account storage, never in analytics or device caches. */
(function (root) {
  'use strict';
  // Selected Canadian and US top-ten names for 2024, plus Bradford (not records of other users).
  // https://www150.statcan.gc.ca/n1/pub/11-627-m/11-627-m2025045-eng.htm
  // https://www.ssa.gov/news/en/press/releases/2025-05-09.html
  const BACKGROUND_NAMES = Object.freeze(['Noah', 'Liam', 'Charlotte', 'Theodore', 'Emma', 'Leo', 'Amelia', 'William', 'Sophia', 'Oliver', 'Sofia', 'Lucas', 'Mia', 'James', 'Chloe', 'Benjamin', 'Lily', 'Thomas', 'Ava', 'Elijah', 'Mateo', 'Henry', 'Isabella', 'Evelyn', 'Bradford']);
  // Ontario birth registrations, 2013–2022: 15 most frequent additional names per sex.
  // Provincial proxy for Toronto children aged roughly 4–13 in 2026; fictional entries only.
  // Source: Government of Ontario, Open Government Licence – Ontario.
  // https://data.ontario.ca/dataset/ontario-top-baby-names-female
  // https://data.ontario.ca/dataset/ontario-top-baby-names-male
  const MORE_NAMES = Object.freeze(['Abigail', 'Ethan', 'Emily', 'Jack', 'Ella', 'Jacob', 'Avery', 'Logan', 'Hannah', 'Nathan', 'Isla', 'Owen', 'Maya', 'Alexander', 'Aria', 'Mason', 'Mila', 'Daniel', 'Grace', 'Jackson', 'Scarlett', 'Adam', 'Sophie', 'Carter', 'Audrey', 'Gabriel', 'Elizabeth', 'Aiden', 'Claire', 'Ryan']);
  const MAX_NAMES = 12;
  const nameKey = name => name.normalize('NFC').toLowerCase();
  function normalizeNames(values) {
    if (!Array.isArray(values) || values.length > MAX_NAMES) throw new Error('Use up to 12 names.');
    const names = values.map(value => {
      if (typeof value !== 'string' || /[<>\p{Cc}\p{Cf}]/u.test(value)) throw new Error('Use first names or nicknames without special symbols.');
      const name = value.normalize('NFC').trim().replace(/\s+/gu, ' ');
      if (!name || Array.from(name).length > 40) throw new Error('Each name must be between 1 and 40 characters.');
      return name;
    });
    if (new Set(names.map(nameKey)).size !== names.length) throw new Error('Each name only needs to be added once.');
    return names;
  }
  // A seeded shuffle keeps the surrounding names and their positions consistent across visits/devices.
  function scrollEntries(personalNames, seed, moreCount = 0) {
    const personal = normalizeNames(personalNames);
    const keys = new Set(personal.map(nameKey));
    const entries = BACKGROUND_NAMES.filter(name => !keys.has(nameKey(name))).map(name => ({ name, personal: false }));
    let state = 2166136261;
    for (const char of String(seed || 'north-pole')) state = Math.imul(state ^ char.codePointAt(0), 16777619) >>> 0;
    for (let i = entries.length - 1; i > 0; i--) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const j = state % (i + 1);
      [entries[i], entries[j]] = [entries[j], entries[i]];
    }
    personal.forEach((name, index) => entries.splice(Math.min(2 + index * 3, entries.length), 0, { name, personal: true }));
    entries.push(...MORE_NAMES.filter(name => !keys.has(nameKey(name))).slice(0, Math.max(0, Math.min(MORE_NAMES.length, moreCount))).map(name => ({ name, personal: false })));
    return entries;
  }
  root.EarthlingSanta = Object.freeze({ normalizeNames, scrollEntries });
  if (!root.document) return;
  const document = root.document;
  const card = document.getElementById('santa-account');
  const form = document.getElementById('santa-names-form');
  const fields = document.getElementById('santa-names-fields');
  const inputs = document.getElementById('santa-name-inputs');
  const list = document.getElementById('santa-scroll-names');
  const more = document.getElementById('santa-more-names');
  const add = document.getElementById('santa-add-name');
  const retry = document.getElementById('santa-retry');
  const status = document.getElementById('santa-account-status');
  const visit = document.getElementById('santa-visit-north-pole');
  if (!card || !form || !list) return;
  const text = value => root.EarthlingI18n?.text(value) || value;
  let owner = null;
  let names = [];
  let generation = 0;
  let loaded = false;
  let pending = false;
  let dirty = false;
  let moreCount = 0;
  function accountOwner() {
    return root.GeoWarsDB?.isClaimed() ? root.GeoWarsProfiles?.active()?.cloudUserId || null : null;
  }
  function feedback(message) {
    status.textContent = text(message);
    if (visit) visit.hidden = !owner || !loaded || pending || dirty || !names.length;
  }
  function renderScroll() {
    list.replaceChildren(...scrollEntries(names, owner, moreCount).map(entry => {
      const item = document.createElement('li');
      if (entry.personal) {
        item.className = 'santa-scroll-personal';
        const star = document.createElement('span');
        star.setAttribute('aria-hidden', 'true');
        star.textContent = '✦';
        item.append(star);
      }
      const label = document.createElement('bdi');
      label.textContent = entry.name;
      item.append(label);
      return item;
    }));
    if (more) more.hidden = scrollEntries(names, owner, MORE_NAMES.length).length === list.children.length;
  }
  more?.addEventListener('click', () => {
    const previousCount = list.children.length;
    moreCount = Math.min(MORE_NAMES.length, moreCount + 10);
    renderScroll();
    const firstNew = list.children[previousCount];
    if (firstNew) {
      firstNew.tabIndex = -1;
      firstNew.focus({ preventScroll: true });
      firstNew.scrollIntoView({ block: 'nearest' });
    }
  });
  function updateAdd() { add.disabled = inputs.children.length >= MAX_NAMES; }
  function addRow(value = '') {
    const row = document.createElement('div');
    row.className = 'santa-name-row';
    const label = document.createElement('label');
    const caption = document.createElement('span');
    caption.className = 'sr-only';
    caption.textContent = text('First name or nickname');
    const input = document.createElement('input');
    input.type = 'text'; input.maxLength = 80; input.value = value;
    input.autocomplete = 'off'; input.spellcheck = false;
    input.setAttribute('aria-describedby', 'santa-names-purpose santa-names-help');
    input.placeholder = text('First name or nickname');
    input.setAttribute('translate', 'no');
    label.append(caption, input);
    const remove = document.createElement('button');
    remove.type = 'button'; remove.textContent = text('Remove');
    remove.addEventListener('click', () => {
      const next = row.nextElementSibling || row.previousElementSibling;
      row.remove(); dirty = true; updateAdd(); feedback('');
      (next?.querySelector('input') || add).focus();
    });
    row.append(label, remove); inputs.append(row); updateAdd();
    return input;
  }
  function renderEditor() {
    inputs.replaceChildren();
    (names.length ? names : ['']).forEach(addRow);
    dirty = false;
  }
  function resetAccount() {
    const next = accountOwner();
    if (next === owner) return;
    owner = next; names = []; loaded = false; pending = false; dirty = false; ++generation;
    inputs.replaceChildren(); fields.disabled = true; retry.hidden = true; feedback('');
    card.open = false; renderScroll();
  }
  function paintAccount() {
    resetAccount();
    form.hidden = !owner;
    document.getElementById('santa-signin').hidden = Boolean(owner);
    card.hidden = !owner || Boolean(root.EarthlingDistribution?.portal);
  }
  async function loadNames(force = false) {
    paintAccount();
    if (!owner || pending || (loaded && (!force || dirty))) return;
    const version = ++generation;
    pending = true; fields.disabled = true; retry.hidden = true; feedback('Loading names…');
    const result = await root.GeoWarsDB.santaRequest('get_santa_names');
    if (version !== generation || accountOwner() !== owner) return;
    pending = false;
    try {
      if (result.error) throw new Error(result.error);
      names = normalizeNames(result.data); loaded = true;
      renderScroll(); renderEditor(); fields.disabled = false; feedback('');
    } catch (_) {
      fields.disabled = true; retry.hidden = false;
      feedback("Could not load names. Please retry.");
    }
  }
  add.addEventListener('click', () => {
    if (inputs.children.length >= MAX_NAMES) return;
    addRow().focus(); dirty = true; feedback('');
  });
  form.addEventListener('input', () => { dirty = true; feedback(''); });
  retry.addEventListener('click', () => { void loadNames(true); });
  visit?.addEventListener('click', () => {
    if (!owner || !loaded || pending || dirty || !names.length) return;
    document.getElementById('btn-close-player-panel')?.click();
    root.GeoWars.activities.explore('globe');
    root.requestAnimationFrame(() => {
      root.GeoWars.explorer.selectCountry(2002, { source: 'santa', animate: true });
      const reveal = document.getElementById('santa-scroll-reveal');
      reveal.open = true;
      root.requestAnimationFrame(() => {
        reveal.querySelector('summary').focus({ preventScroll: true });
        reveal.scrollIntoView({ block: 'start', behavior: 'instant' });
      });
    });
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!owner || !loaded || pending) return;
    let chosen;
    try { chosen = normalizeNames(Array.from(inputs.querySelectorAll('input'), input => input.value).filter(value => value.trim())); }
    catch (error) { feedback(error.message); return; }
    const version = ++generation;
    pending = true; fields.disabled = true; feedback('Saving names…');
    const result = await root.GeoWarsDB.santaRequest('set_santa_names', { chosen_names: chosen });
    if (version !== generation || accountOwner() !== owner) return;
    pending = false; fields.disabled = false;
    if (result.error) { feedback("Could not save names. Please retry."); return; }
    names = chosen; renderScroll(); renderEditor();
    feedback('Names saved. Find them at the North Pole.');
  });
  card.addEventListener('toggle', () => { if (card.open) void loadNames(true); });
  root.addEventListener('geowars:auth-changed', () => { paintAccount(); void loadNames(); });
  root.addEventListener('geowars:explorer-country', () => {
    if (!document.getElementById('explorer-santa-visit')?.hidden) void loadNames(true);
  });
  root.addEventListener('online', () => { void loadNames(true); });
  // Clear names immediately when switching local profiles, including before an auth request completes.
  root.addEventListener('storage', event => {
    if (event.key === 'earthling-player-profiles-v1' || event.key === null) { paintAccount(); void loadNames(); }
  });
  paintAccount(); renderScroll();
  void root.GeoWarsDB?.init().then(() => { paintAccount(); return loadNames(); });
})(window);
