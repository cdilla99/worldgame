# Release review — November 24, 2026

## Baseline follow-up

Updated the known obsolete browser scenarios for the approved UI: mobile opens
Explore, the Play tab opens the launcher, mobile starts directly, desktop uses
setup, and leaderboard dismissal replaces its retired Play action. Added a shared
navigation helper and preserved explicit ranked eligibility tests through the
supported integration facade. Existing aliases are treated as chosen names;
opting out is checked to prevent subsequent score publication. Row contrast checks
now composite the translucent fill before measuring text contrast.

All 15 focused Chromium checks for these repaired flows passed. Browser-test
syntax checks passed. App runtime and database migrations were not changed in
this follow-up. The earlier unit/build and focused browser results below still
apply to the runtime. The entire browser suite has **not** been certified green.

After the user questioned the breadth of local testing, stopped the broad run
and isolated database startup, and returned Docker Desktop to its prior stopped
state. No existing local database was reset and no production migrations were
applied. Full browser CI can run on the next push; Docker-backed database checks
remain required before deploying database changes. A source baseline commit is
separate from production-release approval.

## Initial release review

Decision: hold the production release until the browser suite is brought into
line with the approved UI and the database validation gate has been completed.
No commit, push, production deployment or production database change was made
during this review.

## Findings

1. **Browser CI is currently red.** The full 681-case Chromium/WebKit run stopped
   at its configured limit of 20 failures, after 102 passes. The remaining 559
   cases were not completed; they are not evidence of passing coverage.
   Fifteen failures in `tests/e2e/nickname-choice.spec.mjs:97` attempt to click the
   deliberately retired leaderboard Play action. Five failures in
   `tests/e2e/activities.spec.mjs:10` and `:11` expect the old landing/navigation
   behavior. These failures do not justify reverting the approved interface.
   Update obsolete scenarios to exercise the current entry points while retaining
   nickname, privacy, eligibility and score-submission coverage, then rerun the
   entire suite. Additional stale Play-action scenarios also remain in
   `tests/e2e/leaderboard.spec.mjs` (lines 196, 225 and 259).

2. **Docker-backed migration validation is outstanding.** Docker Desktop's Linux
   engine was unavailable locally. The isolated PostgreSQL fixtures passed in
   the Node suite, but they do not replace the full Supabase reset, lint and
   pgTAP workflow. The repository contains eleven untracked migration files;
   their presence does not establish whether they are applied remotely. Verify
   target migration history before any database deployment. The GitHub Supabase
   workflow validates a disposable local database; it does not deploy to production.

3. **Source synchronization and publication are separate.** Remote `develop`
   matched local HEAD `c97eec7569e2db2852ce189ab3b94311c9611a6e` at review time:
   there were no outgoing commits on that branch. The release scope is the large
   uncommitted working tree (180 pending paths before this review's documentation
   changes), not a queue of unpushed commits. Recent direct Netlify deployments
   also mean Git history alone cannot identify the live build. Corrected the
   README deployment description. Use explicit staging and a source-linked
   deployment record after checks pass; do not blindly include generated output.

## Completed checks

- Reproducible `npm ci`: passed after stopping only the verified local Vite
  process that held a Windows native-module file lock. The local review server
  was restarted at `http://127.0.0.1:5173/`.
- Install audit: zero reported known dependency vulnerabilities.
- `npm run check`: typecheck, all 256 unit tests, explorer coverage validation
  and production build passed.
- All 76 focused Chromium/WebKit browser cases passed: real desktop mouse and
  mobile touch Hunt guesses, drag/resize behavior, target flags, country-detail
  disclosure, compact prices/capital layout, currency symbols, header navigation,
  leaderboard opening/filters/contrast/popout and Peru's emblem flag. Coverage
  includes phone portrait and landscape and desktop sizes. Inspected fresh
  desktop/mobile leaderboard and Hunt screenshots. This focused pass does not
  override the full-suite blocker above.
- `git diff --check`: passed, with line-ending conversion warnings only.
- Pending-text scan: no detected private-key PEMs, scanned provider-secret
  prefixes or Supabase service-role JWTs. This is a limited automated scan,
  not a guarantee that every possible secret format is absent.
- No pending environment/key files were found by the explicit filename check.
- The canonical country model and locked economics JSON have no diff. The
  economics JSON was not read or regenerated during this review.
- Reviewed workflow behavior, SQL access-control changes, aggregate analytics
  transport, owner-report authorization, build packaging and security headers.
  Tests used local fixtures rather than production accounts or databases.

## Remaining release sequence

1. Update obsolete browser scenarios and complete the full suite without
   bypassing or disabling checks.
2. Complete Docker-backed Supabase validation and establish target migration
   state; apply only genuinely pending migrations in the intended environment.
3. Review the staged file list, commit the approved source, and push through the
   repository's checks. Keep dependencies, build output and scratch artifacts out.
4. Deploy the verified build, record its commit/deploy identifiers, and perform
   production smoke checks without altering real player scores.
