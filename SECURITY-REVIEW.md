# Security Review

Reviewed: 2026-12-07

## Scope

The review covered the server-backed game progression integrity changes in:

- `game-progression.js`
- `leaderboard.js`
- `supabase-client.js`
- `supabase/migrations/20261202010000_game_progression.sql`
- `tests/game-progression.test.mjs`
- `tests/e2e/helpers/santa-account.mjs`

The application is not considered a sandbox for server-side gameplay verification. The database functions enforce authentication, account isolation, grants, row visibility, elapsed time, and result bounds.

## Findings

| # | Severity | File | Lines | Vulnerability | Confidence |
|---|----------|------|-------|---------------|------------|
| 1 | 🟡 MEDIUM | `supabase/migrations/20261202010000_game_progression.sql` | 25, 92-94 | An authenticated client can start multiple progression runs and later self-report qualifying score, correct, and total values. The database checks timing and bounds but has no server-observed gameplay events or authoritative result source. After 59 seconds, fresh run IDs can therefore be used to mint private achievements, including overlapping runs. | 10/10 |

## Impact

The issue affects a signed-in user's own private progression. It does not expose another account's data or directly alter public leaderboard entries. It can nevertheless bypass the intended earned-difficulty model if the progression RPCs are called directly.

## Recommended Remediation

Disposition (2026-12-07): accepted for casual private game progression. Scores are
client-reported and saved by the server; they are not verified gameplay. Stronger
anti-cheat is deferred unless achievements acquire competitive or monetary value.
Account isolation and private-data protections remain required. The measures
below describe a future authoritative scoring system, not a release prerequisite.

Bind each progression completion to authoritative server-observed gameplay data or server-recorded answer events. At minimum:

1. Derive completion from a server-controlled run state rather than client-supplied aggregate results.
2. Prevent concurrent qualifying-run farming and prerequisite skipping.
3. Reject attempts to finish a run when authoritative completion evidence is absent.
4. Keep duplicate completion handling idempotent.
5. Add abuse tests that directly invoke the progression RPCs outside the browser client.

## Validation Performed

- Account-scoped reads and writes were reviewed.
- `SECURITY DEFINER` functions use `search_path = ''`.
- Table grants and RLS deny direct client access.
- Finished run IDs are idempotent.
- Anonymous callers are rejected.
- SQL functions validate mode, level, UUID identity, elapsed time, result types, and bounds.

## Residual Risk

Client-side score aggregation remains trusted at the database boundary. Timing and quota checks reduce trivial replay but do not prove that the submitted score came from actual gameplay.
