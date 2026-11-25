# Explorer and leaderboard release — November 18, 2026

Production: https://earthlinggame.netlify.app

Netlify deployment: `6afe2a06956dcd2183cd156a`.
Immutable deployment URL:
https://6afe2a06956dcd2183cd156a--earthlinggame.netlify.app

Review preview:
https://explorer-rankings-review--earthlinggame.netlify.app

## Released behavior

- Explorer includes Greenland, all 249 ISO areas, Kosovo, and Antarctica through
  197 quiz countries, 55 territories/regions, and one continent record. Three
  areas use documented point markers. The canonical quiz roster remains 197.
- Search accepts territory aliases and supports Countries / Territories & regions /
  All places. Territory cards retain their status and avoid country economics.
- Page scrolling works over the globe; place details have explicit controls and a
  return action. Existing facts, landmarks, neighbors, and country economics remain.
- Public leaderboards require explicit participation and a separately chosen
  nickname. Timed Shape Quiz and Country Hunt have separate comparison groups.
  Players can rename, leave, or report another displayed player.
- Server timing/bounds, start quotas, consent tokens, and closely spaced-run
  checks constrain uploads. Moderation reports and account restrictions stay
  private. Rankings remain bounded player-submitted scores, not independently
  verified competition; do not introduce prizes without server-issued questions
  and answer validation.

## Database rollout and recovery

Applied to linked Supabase project `njlklquuzrezqheikcxp` (`geowars`):

1. `20261117000000_opt_in_leaderboards.sql`
2. `20261118000000_leaderboard_safeguards.sql`
3. `20261118010000_correct_hunt_score_bound.sql`

The third migration corrects a validator assumption: Hunt pauses during its
1.6-second answer feedback, so a fast player can legitimately exceed 38 answers
within 60 seconds of active play. Both games now permit at most 200 correct
answers; Hunt points must equal countries found.

Before rollout, database, auth, and REST health checks were unhealthy and both
CLI and management SQL connections timed out. A controlled project restart
restored all three services. Reported disk usage was about 14%; the underlying
outage cause was not established. All three services remained healthy after the
migrations and frontend publication.

Production catalog inspection confirmed RLS on existing player tables and new
leaderboard tables, no anonymous raw-table reads, no ordinary-player writes to
ranked records, private moderation tables, empty function search paths, and
authenticated-only mutation RPCs. Only the public ranking projection is callable
anonymously. No production test players, scores, or reports were created.

## Validation

- Reproducible `npm ci`, typecheck, production build, and all 238 unit tests across 68 files
  passed. Local PostgreSQL tests execute the migrations and cover authorization,
  consent, retries, ranking groups, report privacy, moderation, quotas, overlapping
  starts, and legitimate Hunt scores above 38.
- Expanded Playwright run: **55 passed, 3 skipped** across Chromium and WebKit.
  Cases cover 320×568, 390×844, 844×390, orientation changes, Greenland/aliases,
  country/territory filters, Gibraltar, details, zoom, touch scrolling, local
  profiles, sign-in failure handling, nickname consent, rename, leaving, reporting,
  and game completion. WebKit's unsupported real-swipe cases were skipped; the
  equivalent Chromium cases passed. All service fixtures were local, with external
  HTTPS requests blocked.
- Eight deployed static artifacts were compared with the tested build, including
  scripts, territory data/geometry, styles, and privacy content. HTML comparison
  accounted only for Netlify's observed Pretty URL link rewriting and exact hosting
  comment. Production CSP was present.
- A fresh online dependency audit reported zero vulnerabilities. The previously
  flagged picomatch advisory was withdrawn November 18; no toolchain downgrade
  was applied.
- Physical-device and uncoached human discovery results remain unmeasured. The
  user requested Playwright validation for this release. A future human test
  worksheet remains in `docs/release-usability-test.md`.

Reproduce the expanded browser checks against the local built app:

```sh
npx playwright test tests/e2e/leaderboard.spec.mjs tests/e2e/explorer-scroll-details.spec.mjs tests/e2e/globe-drag.spec.mjs tests/e2e/country-card.spec.mjs tests/e2e/player-accounts.spec.mjs --workers=1 --max-failures=1
```

## Recovery and operations

Previous frontend deployment: `6afa50f86b92e3dc123ca418`, at
https://6afa50f86b92e3dc123ca418--earthlinggame.netlify.app . Restore that deployment
through Netlify if frontend rollback is required. Keep the additive database
schema in place; the previous frontend does not use it. Do not drop player data.

Review the private moderation queue using `docs/leaderboard-moderation.md`.
Report submission does not notify an operator automatically.

The frontend was deployed from the working tree. Source changes are not yet
committed or pushed. Existing edits to `AGENTS.md` and the untracked home-design
concept were preserved. Commit the reviewed source before a later repository build
can supersede this manually published release.
