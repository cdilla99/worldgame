/* Device profiles contain no credentials. Cloud access always requires Supabase authentication. */
(function (root) {
  'use strict';
  const KEY = 'earthling-player-profiles-v1';
  const RESOURCES = ['geowars-stats', 'geowars-learning', 'geowars-daily-worldle', 'geowars-session-queue', 'geowars-ranked-history', 'geowars-ranked-queue'];
  const ICONS = [["\ud83c\udf0d", "Earth Africa"], ["\ud83c\udf0e", "Earth Americas"], ["\ud83c\udf0f", "Earth Asia"], ["\ud83d\ude80", "Rocket"], ["\ud83d\udef8", "Flying saucer"], ["\ud83d\udef0\ufe0f", "Satellite"], ["\ud83c\udf19", "Moon"], ["\u2b50", "Star"], ["\u2600\ufe0f", "Sun"], ["\ud83e\ude90", "Saturn"], ["\u2604\ufe0f", "Comet"], ["\ud83c\udf08", "Rainbow"], ["\ud83e\udd8a", "Fox"], ["\ud83d\udc3c", "Panda"], ["\ud83d\udc2c", "Dolphin"], ["\ud83e\udd89", "Owl"], ["\ud83d\udc28", "Koala"], ["\ud83d\udc2f", "Tiger"], ["\ud83e\udd81", "Lion"], ["\ud83d\udc3b", "Bear"], ["\ud83d\udc38", "Frog"], ["\ud83d\udc22", "Turtle"], ["\ud83d\udc19", "Octopus"], ["\ud83d\udc27", "Penguin"], ["\ud83e\udd8b", "Butterfly"], ["\ud83d\udc1d", "Bee"], ["\ud83e\udd8e", "Gecko"], ["\ud83e\udd9c", "Parrot"], ["\ud83e\udda9", "Flamingo"], ["\ud83e\udda6", "Otter"], ["\ud83d\udc3a", "Wolf"], ["\ud83e\udd88", "Shark"], ["\ud83d\udc33", "Whale"], ["\ud83e\udd92", "Giraffe"], ["\ud83e\udd93", "Zebra"], ["\ud83d\udc18", "Elephant"], ["\ud83e\udd94", "Hedgehog"], ["\ud83d\udc3f\ufe0f", "Chipmunk"], ["\ud83e\udd9a", "Peacock"], ["\ud83e\udda5", "Sloth"], ["\ud83c\udf35", "Cactus"], ["\ud83c\udf32", "Pine tree"], ["\ud83c\udf34", "Palm tree"], ["\ud83c\udf40", "Clover"], ["\ud83c\udf3b", "Sunflower"], ["\ud83c\udf3a", "Hibiscus"], ["\ud83c\udf44", "Mushroom"], ["\ud83c\udf31", "Seedling"], ["\ud83c\udfd4\ufe0f", "Mountain"], ["\ud83c\udf0b", "Volcano"], ["\ud83c\udfdd\ufe0f", "Island"], ["\ud83c\udf0a", "Wave"], ["\u2744\ufe0f", "Snowflake"], ["\ud83d\udd25", "Fire"], ["\ud83d\udc8e", "Gem"], ["\ud83e\udded", "Compass"], ["\ud83d\udd2d", "Telescope"], ["\ud83c\udf88", "Balloon"], ["\ud83c\udfa8", "Palette"], ["\ud83c\udfb5", "Music note"], ["\u26bd", "Football"], ["\ud83c\udfc0", "Basketball"], ["\ud83c\udfae", "Game controller"], ["\ud83e\udde9", "Puzzle"]];
  const AVATARS = Object.freeze(ICONS.map(icon => icon[0]));
  function read() {
    const value = JSON.parse(localStorage.getItem(KEY) || '{"active":"guest","profiles":[]}');
    if (!Array.isArray(value.profiles)) throw new Error('Player profiles could not be read.');
    return value;
  }
  function write(value) { localStorage.setItem(KEY, JSON.stringify(value)); }
  function id() { return root.crypto.randomUUID(); }
  function active() {
    try { const state = read(); return state.profiles.find(p => p.id === state.active) || null; }
    catch (_) { return null; }
  }
  function storageKey(key, profile) {
    const player = profile === undefined ? active() : profile;
    return player ? key + ':player:' + player.id : key;
  }
  function list() { try { return read().profiles; } catch (_) { return []; } }
  function create(name, avatar, keepGuest) {
    const normalized = String(name || '').trim().slice(0, 40);
    if (!normalized) throw new Error('Enter a nickname.');
    const state = read();
    const profile = { id: id(), name: normalized, avatar: AVATARS.includes(avatar) ? avatar : AVATARS[0] };
    // Copy first, commit the profile second, clear guest records last. Failed storage
    // writes leave the original guest data intact.
    const takingGuest = keepGuest && !active();
    if (takingGuest) RESOURCES.forEach(key => {
      const value = localStorage.getItem(key);
      if (value) localStorage.setItem(storageKey(key, profile), value);
    });
    state.profiles.push(profile);
    state.active = profile.id;
    write(state);
    if (takingGuest) RESOURCES.forEach(key => localStorage.removeItem(key));
    return profile;
  }
  function select(profileId) {
    const state = read();
    if (profileId !== 'guest' && !state.profiles.some(p => p.id === profileId)) throw new Error('Player not found.');
    state.active = profileId;
    write(state);
  }
  function update(profileId, changes) {
    const state = read();
    const profile = state.profiles.find(p => p.id === profileId);
    if (!profile) throw new Error('Player not found.');
    Object.assign(profile, changes);
    write(state);
    return profile;
  }
  function forgetAccount(userId) {
    if (!userId) return;
    const state = read();
    const removed = state.profiles.filter(profile => profile.cloudUserId === userId);
    removed.forEach(profile => RESOURCES.forEach(key => localStorage.removeItem(storageKey(key, profile))));
    state.profiles = state.profiles.filter(profile => profile.cloudUserId !== userId);
    if (removed.some(profile => profile.id === state.active)) state.active = 'guest';
    write(state);
  }
  root.GeoWarsProfiles = Object.freeze({ active, list, create, select, update, storageKey, forgetAccount, avatars: AVATARS, icons: ICONS, id });
})(window);
