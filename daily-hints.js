/* Optional Daily clues. Reveals do not submit guesses or change statistics. */
(function (root) {
  'use strict';
  function initialize() {
    const panel = document.getElementById('daily-hints');
    if (!panel) return;
    const cards = root.countryCards || [];
    const text = value => root.EarthlingI18n?.text(value) || value;
    const continent = document.getElementById('daily-hint-continent');
    const region = document.getElementById('daily-hint-region');
    const status = document.getElementById('daily-hint-status');
    function paint(game) {
      if (!game?.target) return;
      panel.hidden = Boolean(game.completed);
      const hints = game.hints || [];
      for (const kind of ['continent', 'region']) {
        const revealed = hints.includes(kind);
        const button = document.getElementById('btn-daily-hint-' + kind);
        const value = kind === 'continent' ? continent : region;
        button.disabled = revealed || game.completed || (kind === 'region' && !hints.includes('continent'));
        value.hidden = !revealed;
        value.textContent = revealed ? text((kind === 'continent' ? game.target.continent : game.target.subregion) || 'Data unavailable') : '';
      }
      document.getElementById('daily-hints-used').hidden = hints.length === 0;
      document.getElementById('daily-hints-count').textContent = String(hints.length);
    }
    for (const kind of ['continent', 'region']) {
      document.getElementById('btn-daily-hint-' + kind).addEventListener('click', () => {
        const result = root.GeoWarsDailyWorldle.revealHint(kind, cards);
        status.textContent = result.error ? text(result.error) : '';
        if (result.game) paint(result.game);
      });
    }
    root.GeoWarsDailyHints = Object.freeze({ paint });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, { once: true });
  else initialize();
})(window);
