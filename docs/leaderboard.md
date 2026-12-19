# Leaderboards

Current behavior: new signed-in players receive an editable suggested public nickname, with Try another and Use this name actions. Nothing is saved or published until confirmation. Not now keeps progress personal. Existing public nicknames stay unchanged. The player panel shows Public nickname and a visible Edit nickname action for signed-in players. Google names and email addresses are never used as public aliases. Guests remain local. The optional first-sign-in prompt waits until a running game ends or sign-in return setup is finished.

Migration `20261123010000_choose_public_nickname.sql` was applied to production with the mobile design release. It stops automatic enrollment and rejects blank nicknames while preserving existing names, scores, moderation, quotas, and participation tokens.

The leaderboard's Play ranked challenge action opens ranked setup on phones and desktops. It applies the selected game and difficulty before starting, and checks sign-in, confirmed public nickname, and a server-issued run ticket before the game clock starts. A rejected check leaves setup open with an explanation and a personal-play alternative.

Historical behavior: `20261123000000_readable_leaderboard_nicknames.sql` enabled generated names. It also replaces nicknames matching the exact legacy format `Earthling_` plus ten lowercase hexadecimal characters, preserving participation tokens and scores. Names outside that format are retained. A manually chosen name matching that exact legacy format cannot be distinguished from an automatically assigned one and will also be replaced.

Ordinary Play and replay can rank completed timed Country Hunt and Shape Quiz runs, including Auto difficulty. The board labels the difficulty and supports an Auto filter. Practice and partial games remain personal. Previous scores are not backfilled.

The leaderboard defaults to All regions, including saved regional games. A Region filter selects Worldwide or an individual region; Worldwide means games played with the full country pool. Rows show region context when viewing All regions. Regional scores remain saved under their original pool and do not become Worldwide scores.

Best game is the default scoring method. Total points sums eligible completed 60-second runs for the selected game, period, difficulty and region. Games played is not displayed on the public leaderboard; game counts remain available in the underlying data for owner reporting. Country Hunt totals count countries found. Existing eligible history counts, with participation tokens and moderation preserved; partial, unranked and previous-participation runs do not count. Apply `20261207010000_leaderboard_totals.sql` before deploying this UI. The separate totals RPC preserves compatibility with clients using the original best-game RPC.

The leaderboard shows participation and a Turn off leaderboard control. Joining again requires choosing and confirming a nickname. Turning off removes the public profile and records an account-scoped preference; automatic enrollment cannot override it. Turning back on creates a new entry token so previous scores stay hidden. Known previous departures with historical participation tokens are preserved during migration.

`20261121000000_default_leaderboards.sql` adds a private RLS-protected preference table and authenticated enrollment RPC. Enrollment and run-ticket creation share one transaction and account lock. Existing time, payload, rate, overlap and moderation checks remain. No new account IDs, email addresses, or raw sessions are exposed in public responses.

## Historical opt-in implementation notes


Implementation prepared locally on 17 November 2026. No migration has been
applied to a remote database and no site deployment has been performed.

## Player flow

Open **Leaderboard** from the player menu or a game's results. Guests can browse.
Signed-in players choose a **Public nickname**, preview it, confirm the public
participation checkbox, and join. The field is initially blank; account names and
email addresses are not automatically published. **Not now** leaves progress
private. **Sign in to join** opens the existing player chooser, retains the typed
nickname, and reopens the board when the chooser closes; joining still requires
explicit confirmation.

Public nicknames use 3–20 ASCII letters, digits, or underscores. They are unique
ignoring case. Renaming updates all currently visible ranking rows. Leaving
removes all public rankings immediately; rejoining creates a new participation
generation, so old runs cannot reappear. Personal progress is retained.

## Ranking rules

- Separate boards for Country Hunt and timed Shape Quiz, each fixed difficulty
  (Easy, Medium, Hard, Expert), and geographic pool.
- This week and All time filters. Weeks reset Monday 00:00 UTC and use the server
  receipt/completion week. An offline completion can therefore count in the later
  week when its upload reaches the server.
- One best completed 60-second score per participating account and comparison
  group. Equal scores share standard competition ranks: 1, 1, 3.
- Top 50 rows are returned, with the current player's own rank separately when
  outside the top 50. Public rows contain only rank, nickname, score, and an
  is-you marker; they contain no account ID, email, or raw session history.
- Only runs whose server-side start captured the current participation generation
  can appear publicly. Joining after a run starts never publishes that run.
- Practice, curated quiz sessions, Auto difficulty, partial games, and games that
  started without a server ticket are not ranked. Local eligible-format history
  remains available as a private best-on-this-device indicator.

## Storage and authentication

`leaderboard.js` records private local history, with a maximum of 200 recent runs
per device profile. Its pending completion queue is also profile-scoped. Guest
progress transfer includes the new keys, and resetting local stats clears them.
An acknowledged server-issued run ID is required for uploads. Retries reuse that
ID and cannot increment or replace a previously finished result. Temporary
failures keep an upload pending; rejected or expired uploads remain in private
history without blocking later valid scores. Refresh and online events retry the
pending queue.

Country Hunt records settings when the run starts and uses that snapshot for the
whole run. It starts its record only after geometry loads and the game clock
begins. Restarting, leaving, or manually ending a game records it as partial;
only a completed timer is eligible. Timed Shape Quiz uses a separate snapshot;
existing personal-score aggregation continues through its existing save path.

The database stores a server start timestamp and the participation token at that
instant. It bounds modes, levels, regions, payload size, integer counts, scores,
and duration. Completion requires elapsed server time consistent with the result
(one second tolerance for request timing), within 24 hours of start. It validates
Country Hunt's score equals countries found; both games allow at most 200 correct
answers. Hunt pauses its active-play clock during answer feedback, so a ceiling
derived from its 1.6-second transition would wrongly reject fast players.
Shape Quiz allows at most 15 points per correct answer. Start and profile updates use existing upload
quotas. A future change to timing, scoring, or pools needs a new rules version.

These are community rankings of player-submitted scores, not independently
verified answer-by-answer competition. The server does not replay every answer
or prevent a modified client from fabricating plausible totals after waiting.
Stronger anti-cheat would require server-issued questions and answer validation.
Do not use these community rankings to award prizes or claim verified competition.

The November 18 safeguards add serialized completion checks so only one run in
an overlapping 59-second interval can rank, across games and devices. The interval
retains the existing one-second request tolerance. Other overlapping completions
remain private. Starts are capped at 10 per minute and 500 per rolling 24 hours,
in addition to the existing upload quotas. These controls limit bulk submission;
they do not establish that the submitted answers were played honestly.

Nickname validation now rejects reserved staff identities and a small baseline
of offensive English names, including common number substitutions. It cannot
recognize every offensive name, language, or evasion. Signed-in players can
explicitly report another player shown in the board for a nickname, impersonation,
or suspicious score. Reports are private, duplicate submissions are idempotent,
and each reporter can create at most 10 reports per rolling 24 hours. A report
does not automatically penalize its target. See [moderation](leaderboard-moderation.md).

## Database rollout

Apply `supabase/migrations/20261117000000_opt_in_leaderboards.sql` and
`supabase/migrations/20261118000000_leaderboard_safeguards.sql`, followed by
`supabase/migrations/20261118010000_correct_hunt_score_bound.sql`, to the intended
Supabase environment after the existing migrations, then deploy the matching
static app. The user authorized this release on November 18; record the observed
deployment result separately from local validation.

The migration adds two RLS-protected tables, four authenticated functions for
profile/run operations, and a limited public ranking function. It does not restore
public access to `players`, `game_sessions`, or `player_progress`, or alter existing
progress. All functions use an empty search path and explicit execute grants.
Until that migration exists, the dialog reports unavailable service and disables
joining; it does not show invented rankings. Ordinary play remains available.

## Validation

`tests/leaderboard-database.test.mjs` runs the actual migrations in local PGlite
PostgreSQL. It checks owner isolation, direct-write denial, anonymous denial,
case-insensitive nickname uniqueness, consent timing, leaving/rejoining, completed
and partial runs, duplicate completion, elapsed-time validation, comparison groups,
weekly boundaries, tie ranks, and the top-50/own-rank projection.

`tests/leaderboard.test.mjs` checks device-profile isolation, private guest history,
captured settings, duplicate prevention, offline retries, and rejected-queue
recovery. `tests/e2e/leaderboard.spec.mjs` uses local service fixtures, with HTTPS
requests blocked, for nickname selection, consent, rename, filtering, leaving,
guest browsing, unavailable service, and Country Hunt timer completion. Phone
portrait and landscape are checked in Chromium and WebKit emulation.

```text
npm ci
npm run typecheck
npm test
npm run build
npx playwright test tests/e2e/leaderboard.spec.mjs --workers=1
```

Windows sandbox fallback: run each unit file separately with
`node --test --test-isolation=none <file>` and use
`npm run build -- --configLoader native` when process creation is restricted.
Browser processes require the approved sandbox permissions.

Release validation: all 238 unit tests across 68 files passed, including the PostgreSQL
migration tests. Typecheck and production build passed. The expanded Playwright
run passed 55 Explorer, country-card, leaderboard, nickname-profile, and sign-in
regression checks in Chromium and WebKit. Three WebKit swipe-injection cases were
skipped because the driver cannot inject those gestures; their Chromium versions
passed. Portrait and landscape screenshots were inspected. Browser fixtures made
no requests to production accounts or databases. See the
[November 18 release record](releases/2026-11-18-explorer-leaderboards.md).

On November 18, a fresh online `npm audit --json --prefer-online --offline=false`
reported zero vulnerabilities. GitHub withdrew the previously flagged
[picomatch advisory](https://github.com/advisories/GHSA-fc5q-39xc-vjpf) that day.
No toolchain downgrade was needed. PGlite is a test-only addition and is not shipped
in the browser application.

Physical-phone and uncoached human usability sessions remain separate from these
automated checks. See the Mobbin review for the proposed participant tasks.
