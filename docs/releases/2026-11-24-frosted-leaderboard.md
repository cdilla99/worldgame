# Branded modes and frosted leaderboard - 24 November 2026

Published to https://earthlinggame.com in deploy `6b06266d20ad85b7d8ad0410`.
Direct local build deployment; no Git commit or push.

Replaced the two visible game labels with the same tilted lime globe. and lilac
shape. marker treatment used on the main page. Buttons retain full game names
in their accessible labels and the existing hunt/sprint values. The active
state uses a short mode-coloured underline. Full game names remain on Play.

Added one frosted dark-green dialog surface: 84% opaque green, a 22px backdrop
blur and restrained saturation, a fine light edge and a soft shadow. The footer
shares the same surface instead of forming an opaque strip. Filters and the
player highlight retain opaque fills for readable text. Borders are softer and
the duplicate final-row divider has been removed.

The base style remains opaque for browsers without backdrop-filter support.
A prefers-reduced-transparency rule restores an opaque surface and removes
blur. Existing control sizes, nested radius variables, keyboard operation,
enrollment, ranking and game behaviour are retained.

Changed `index.html` and `leaderboard.css`, with a versioned stylesheet URL.
Updated the existing layout tests for label text, exact main-page colours,
marker rotation, touch heights and actual computed blur.

Validation: typecheck, all 256 unit tests, coverage and production build passed.
All 14 focused Chromium/WebKit leaderboard cases passed, covering 320/390px
portrait, 844px landscape, 1280px desktop, long and empty boards, filter loading,
keyboard selection, numeric scores, text contrast and nested radius geometry.
Visual inspection covered desktop and phone portrait/landscape screenshots.
External account and score services were blocked during browser checks.
Eight live Chromium/WebKit viewport checks passed for the branded labels,
glass, radius geometry, filtering, numeric formatting and ranked setup. A
Chromium media-preference check confirmed reduced transparency restores the
opaque green surface and removes blur. Live checks blocked browser writes
and external services and used in-memory ranking fixtures only.
