# Peru flag recognition - 24 November 2026

Published to https://earthlinggame.com in deploy `6b061a6cb2cb1ececcad2f93`.
Direct local build deployment; no Git commit or push.

Peru now uses the familiar flag with the coat of arms through the shared
`asset-fallbacks.js` registry. The local `assets/flags/pe.svg` keeps its native
3:2 proportions and works without external image requests. No plain-tricolour
mirror is used, so a retry cannot silently switch flag variants.

The public-domain Wikimedia artwork and its author are documented in
`NOTICE.md`. The canonical country model and all other flag sources remain
unchanged. Versioned the asset registry script URL in `index.html`.

Validation: typecheck, 256 unit tests, coverage and production build passed.
Six focused Chromium/WebKit cases passed at 320px portrait, 844px landscape
and 1280px desktop, checking search results, details, quiz hints, answer
feedback and Daily flag rendering. The desktop fixture handles the setup
dialog; the mobile fixture handles direct start and the collapsed search.
External services were blocked. Visual review confirmed the emblem is visible
in the compact mobile country card. The downloaded SVG has no scripts,
foreignObject/image elements or external references.
Six production checks also passed across both engines and all three viewports,
including an exact comparison of the live SVG with the vetted local artwork.
