# Tilted atlas globe brand mark — 24 November 2026

Published to https://earthlinggame.com in deploy `6b060b404580deea310333ca`.
Direct local build deployment; no Git commit or push.

Replaced the upright globe grid with an original vector atlas mark: 15° tilt,
a 2.2-unit outer ring, a 1.5-unit curved meridian and one equator. The 32-unit
view box preserves the previous header footprint. Header orange remains
currentColor; wordmark, muted game suffix and their typography are unchanged.

The main/game headers, About page and owner header use a shared sprite symbol.
The legacy outlined lockup retains its wordmark paths and adopts the same
globe. The favicon and install icons now use a flat orange atlas globe on the
site's dark green, replacing the older illustrated planet. Regenerated the
180/192/512px PNGs from the vector and versioned icon URLs in the manifest and
page heads. No game controller, audio, economics or layout styles changed.

Validation: typecheck, 256 tests, coverage and build passed. Chromium and WebKit
checks passed at 320/390px portrait, 844px landscape and 1280px desktop, including
actual external SVG symbol rendering, wordmark text and navigation. Both engines
also loaded the About mark and decoded manifest icons at their intended raster
sizes. The same checks passed on the live site. Visual inspection covered the
header lockup and 16/24/32/64px standalone mark rendering. External account and
score services were blocked throughout browser checks.
