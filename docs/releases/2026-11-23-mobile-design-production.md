# Mobile design production release

Published the reviewed local build to https://earthlinggame.com using Netlify deployment `6b051a206e21344cd2ea1869`.
Previous deployment: `6b010ee3f65f881c5a92817a`.

Includes the Earthling Game wordmark, lime and lilac mode highlights and Play buttons, compact mobile actions, aligned player-menu links, About page and search metadata, mobile country sheets, and consistent expanded country details. Privacy and About are available in the player menu; the launcher footer is hidden on phone layouts. The Netlify hostname redirects to the custom domain.

Applied and confirmed migrations `20261123000000_readable_leaderboard_nicknames` and `20261123010000_choose_public_nickname`. The former replaces legacy generated hexadecimal aliases while preserving chosen nicknames; the latter requires explicit nickname confirmation for new participation.

Validation: typecheck, 253 unit/database tests, production build, and 78 release browser checks passed. Live verification checked 12 served artifacts against the build (normalizing Netlify's clean-URL HTML rewriting), CSP, hostname redirect, and six read-only Chromium/WebKit checks across phone portrait, landscape and desktop. Live checks blocked external services and did not create accounts or scores.

Deployment followed the existing direct Netlify release workflow. Source remains uncommitted in the shared working tree; no Git branch was pushed. Evidence is stored in ignored `.scratch/production-deploy-20261123.json`, `.scratch/production-before-20261123.json`, `.scratch/production-verification-20261123.json`, and `test-results/live-release-*.png`.

Search Console submission and search ranking are not verified by this release.
