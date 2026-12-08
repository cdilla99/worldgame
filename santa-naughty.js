/* Optional private Naughty List editor. Personal and fictional names render identically. */
(function (root) {
  'use strict';
  const MAX_NAMES = 12;
  const normalizeNames = values => root.EarthlingSanta.normalizeNames(values);
  function listNames(values) {
    const personal = normalizeNames(values);
    const keys = new Set(personal.map(name => name.normalize('NFC').toLowerCase()));
    return ['Amelia', 'Arjun', 'Chloe', 'Ethan', 'Justin', 'Liam', 'Mark', 'Maya', 'Noah', 'Olivia', 'Sofia', 'Zara'].filter(name => !keys.has(name.toLowerCase())).concat(personal);
  }
  root.EarthlingSantaNaughty = Object.freeze({ listNames });
  if (!root.document) return;
  const document = root.document;
  const card = document.getElementById('santa-naughty-editor');
  const form = document.getElementById('santa-naughty-form');
  const fields = document.getElementById('santa-naughty-fields');
  const inputs = document.getElementById('santa-naughty-inputs');
  const list = document.getElementById('santa-naughty-names');
  const add = document.getElementById('santa-naughty-add');
  const retry = document.getElementById('santa-naughty-retry');
  const status = document.getElementById('santa-naughty-editor-status');
  if (!card || !form || !list) return;
  const text = value => root.EarthlingI18n?.text(value) || value;
  let owner = null;
  let names = [];
  let generation = 0;
  let loaded = false;
  let pending = false;
  let dirty = false;
  function accountOwner() {
    return root.GeoWarsDB?.isClaimed() ? root.GeoWarsProfiles?.active()?.cloudUserId || null : null;
  }
  function feedback(message) { status.textContent = text(message); }
  function renderScroll() {
    list.replaceChildren(...listNames(names).map(name => {
      const item = document.createElement('li');
      const label = document.createElement('bdi');
      label.textContent = name;
      item.append(label);
      return item;
    }));
  }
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
    input.setAttribute('aria-describedby', 'santa-naughty-help');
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
    card.hidden = !owner || Boolean(root.EarthlingDistribution?.portal);
  }
  async function loadNames(force = false) {
    paintAccount();
    if (!owner || pending || (loaded && (!force || dirty))) return;
    const version = ++generation;
    pending = true; fields.disabled = true; retry.hidden = true; feedback('Loading names…');
    const result = await root.GeoWarsDB.santaRequest('get_santa_naughty_names');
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
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!owner || !loaded || pending) return;
    let chosen;
    try { chosen = normalizeNames(Array.from(inputs.querySelectorAll('input'), input => input.value).filter(value => value.trim())); }
    catch (error) { feedback(error.message); return; }
    const version = ++generation;
    pending = true; fields.disabled = true; feedback('Saving names…');
    const result = await root.GeoWarsDB.santaRequest('set_santa_naughty_names', { chosen_names: chosen });
    if (version !== generation || accountOwner() !== owner) return;
    pending = false; fields.disabled = false;
    if (result.error) { feedback("Could not save names. Please retry."); return; }
    names = chosen; renderScroll(); renderEditor();
    feedback('Names saved.');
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
