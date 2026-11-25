# Ranked launch production fix

Published deployment `6b051cd558242d840ce12e98` to https://earthlinggame.com, replacing `6b051a206e21344cd2ea1869` through the existing direct Netlify workflow. No database migration was required. Source remains uncommitted in the shared working tree.

Reproduced a mobile failure: the leaderboard's Play ranked challenge action clicked the ordinary launcher, which immediately started a mobile game before ranked setup could check eligibility or apply the selected difficulty. A guest therefore entered a personal game from an action labelled ranked.

The leaderboard now uses a dedicated activities entry point that sets the game, difficulty and worldwide region, then opens ranked setup on all sizes. Its existing sign-in, nickname and run-ticket checks complete before starting the game timer. Guests, players without a confirmed nickname, and failed ticket requests remain in setup with an explanation. Existing public scores and participation choices are unchanged.

Before the fix, public month/all endpoints returned HTTP 200: Country Hunt had zero entries and Shape Quiz had one. Fresh guest browsers could open the board without JavaScript errors. This investigation did not access the user's signed-in session or establish why any particular earlier score was absent.

Validation: typecheck, 253 unit/database tests and build passed. Forty Chromium/WebKit browser checks passed, including both games completing simulated timers and issuing exactly one completion upload with the original ticket and difficulty; these used mocked accounts and RPCs. Six read-only production browser checks confirmed that ranked setup appears, the selected difficulty is retained, and a guest is blocked from starting until eligible. Both changed JavaScript assets match the production build. No production accounts or scores were created by testing.

Ignored evidence: `.scratch/production-rankedfix-20261124.json`, `.scratch/production-before-rankedfix-20261124.json`, `.scratch/ranked-live-verification-20261124.json`, and `test-results/ranked-fixed-live-*.png`.
