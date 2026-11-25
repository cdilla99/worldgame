# Compact UI and monthly leaderboard production release

Published https://earthlinggame.netlify.app with Netlify deployment 6affc05afb3d272ce3e95e8b.
Immutable deployment: https://6affc05afb3d272ce3e95e8b--earthlinggame.netlify.app
Previous deployment: 6aff8e0bae17501a90500ddf.

Includes reviewed compact home header/cards, simple globe wordmark, top-users leaderboard with Month / All time, signed-in-only enrollment, corrected loading copy, mobile target wrapping and larger Explore globe, simplified Hunt/setup/results, and the current-player overview with deferred switching and Google sign-in. Current palette retained; independent palette mockups are not in the production artifact.

Applied 20261119000000_top_users_leaderboard in a guarded transaction before frontend publication and recorded it in migration history. Preserved backward-compatible weekly/filtered requests, consent-token scoping, top-50 projection, private table restrictions and existing moderation functions. Saved the previous function definition locally at .scratch/top-users-previous-function.json. No player, score or consent rows were created or modified for verification.

Release checks: typecheck, 238 unit/database tests and build passed. Recent relevant browser checks: 24 simplified-flow checks, 5 completed-score/replay checks, 8 direct Google sign-in checks and 40 account/overview/Privacy checks passed. Production verification matched 12 assets including HTML, JS, CSS and economics module against dist and confirmed CSP. Public PostgREST leaderboard calls returned HTTP 200 for month/all with zero ranked entries. SQL verification confirmed anonymous users cannot read private leaderboard profile/run tables and old filtered requests still work.

Evidence files: .scratch/production-compact-ui-deploy.json, .scratch/leaderboard-static-verification.json, .scratch/production-compact-ui-database-verification.json, .scratch/production-compact-ui-public-api.json.

Deployment was performed directly from the reviewed local build. Source changes remain uncommitted in the shared working tree. No payment implementation was added.
