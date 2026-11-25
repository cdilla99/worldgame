/* First-party daily totals. No visitor/session IDs or individual event log. */
(function () {
  'use strict';
  const preferenceKey = 'earthling-usage-disabled';
  try {
    // Honor an earlier explicit refusal and retire the former identifiers.
    if (localStorage.getItem('earthling-analytics-consent') === 'no') localStorage.setItem(preferenceKey, '1');
    localStorage.removeItem('earthling-analytics-consent');
    localStorage.removeItem('earthling-analytics-visitor');
  } catch (_) {}
  try { sessionStorage.removeItem('earthling-analytics-session'); } catch (_) {}
  try {
    const choice = new URLSearchParams(location.search).get('usage');
    if (choice === 'off') localStorage.setItem(preferenceKey, '1');
    if (choice === 'on') localStorage.removeItem(preferenceKey);
  } catch (_) {}
  if (window.EarthlingDistribution?.portal) return;
  function disabled() {
    if (navigator.globalPrivacyControl === true || navigator.doNotTrack === '1') return true;
    try { return localStorage.getItem(preferenceKey) === '1'; } catch (_) { return true; }
  }
  function count(metric) {
    if (disabled() || !['page_load', 'game_start', 'game_complete'].includes(metric)) return;
    void window.GeoWarsDB?.countUsage(metric);
  }
  window.EarthlingUsage = Object.freeze({ count });
  count('page_load');
})();
