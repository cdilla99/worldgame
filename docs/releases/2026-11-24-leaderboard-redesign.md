# Leaderboard hierarchy and rounded insets - 24 November 2026

Published to https://earthlinggame.com in deploy `6b0621814ed72dbb3f5b32ca`.
Direct local build deployment; no Git commit or push.

Rebuilt the existing leaderboard dialog around its ranking rows. Country Hunt
and Shape Quiz are now two buttons with a mode-coloured active underline.
Month/All time form a compact switch beside Difficulty, ahead of the rankings.
Their values still flow through the original controls and ranking request.

Rows show rank, nickname, a quiet You label and one right-aligned numeric score.
Difficulty appears when the board spans all difficulties; a non-worldwide
region is retained if returned by the service. Removed repeated game/worldwide
text and the visible player-count sentence. Your row uses a dark raised tint
and a thin orange edge instead of a bright mint block.

The header and Play action remain accessible while the middle scrolls. Own rank
is shown above Play only when it is outside the returned rows. Play names its
game and opens the existing explicit ranked setup. Filter refreshes preserve
result space and disable Play while the request is pending. Rules start
collapsed. Playing as [nickname] / Edit opens account management, including
the opt-out action. Nickname choice and confirmation remain explicit.

Nested corner geometry uses shared variables: 8px inner controls plus 4px switch
padding gives a 12px switch radius. The dialog uses 8px plus its responsive
24/16/12px inset; report-form corners use 8px plus 12px padding. Focus remains
visible with a scoped 2px orange outline. The You label meets 4.5:1 contrast.

Changed `index.html`, `leaderboard.css`, `leaderboard.js` and the leaderboard
row rules in `color-separation.css`. Versioned stylesheet/script URLs. No
database, ranking formula, economics, country data or game-controller changes.

Validation: typecheck, all 256 unit tests, coverage and production build passed.
52 targeted Chromium/WebKit cases passed across layout, nickname enrollment,
rename, explicit rejoining, guest/error states, reporting, profile switching,
filters and ranked launch eligibility. Ten affected layout/contrast cases
passed again after the final text-colour adjustment. Screens covered 320/390px
portrait, 844px landscape and 1280px desktop, plus long and empty boards,
keyboard operation and a delayed filter response. External account/score
services were blocked; fixture rankings were never written to production.
Eight live Chromium/WebKit viewport checks also passed, including exact source
comparison, nested radii, game/period/difficulty controls, numeric formatting
and the configured ranked setup. Live checks blocked external services and
all browser writes, and used in-memory fixtures rather than production scores.

References reviewed through Mobbin before implementation:
- Blank Street: https://mobbin.com/screens/b9d7bd8a-e70e-4fb4-896c-da1c9f454bc5
- adidas Running: https://mobbin.com/screens/edfc9544-fecb-4544-ba29-de3e6c0fdd8d
- Greg: https://mobbin.com/screens/883a8e50-05d4-4538-ab9f-f2eb7502aab2
