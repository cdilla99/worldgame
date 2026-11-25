# Landmark thumbnail recovery — 24 November 2026

Published to https://earthlinggame.com in Netlify deployment
`6b05931afb4014af5cc15bf6`, directly from the local build. No Git commit or push.

Wikipedia returns many valid images on `thumb.wikimedia.org`. Both the Explorer
URL validator and shared deployed Content Security Policy previously allowed
only `upload.wikimedia.org`. Added the exact thumbnail host to both allowlists;
HTTPS, Wikipedia source-link validation and credential rejection remain intact.
Bumped the Explorer script version. No country data or economics changed.

A bounded direct-title audit requested 646 configured primary and secondary
landmark labels. Of 286 returned thumbnails, 246 used the rejected host and 40
used the existing upload host. Labels without a direct thumbnail still use the
existing title-candidate and search fallback; this audit is not an assertion
that every label has a photo. Existing unavailable-photo links remain useful
when no image can be loaded.

Validation:

- Typecheck, all 255 tests, coverage checks and production build passed.
- Sixteen new Chromium/WebKit regression checks passed across phone portrait,
  landscape and desktop: both exact image hosts, failed-image retries, and
  rejection of a lookalike hostname. Fast fixture-image tests were adjusted
  to avoid waiting on a loading placeholder after it disappears.
- Actual photo pixels loaded locally and live for France (Mont-Saint-Michel),
  Egypt (Nile), Isle of Man (Castle Rushen), and Åland (Kastelholm Castle), with
  zero Wikipedia/Wikimedia request failures in those checks. Live checks use
  production security headers; no accounts or scores were changed.
