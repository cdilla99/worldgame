# Top users leaderboard — local implementation

Supersedes the filtered launch layout. Default query: all games, all difficulties, all regions, all time. Highest numeric score per opted-in user; show game, difficulty, region and score unit on each row. Equal scores share ranks. Different games use different units, so this is a raw-score list, not a normalized skill rating. Optional filters sit in a closed disclosure at the bottom.

Database migration 20261119000000_top_users_leaderboard.sql extends the existing public RPC with wildcard selectors and contextual fields. Keeps eligible runs, current consent tokens, top-50 limit, own-rank lookup, anonymous public access and private table protections. No production database changes or site deployment performed. Until the migration is deployed, the live backend rejects wildcard selectors; do not publish the new UI before applying the migration.

Validation: typecheck, build, 238 unit/database tests, 28 Chromium/WebKit browser checks plus two populated-list visual checks. Reviewed phone portrait and landscape screenshots. Database tests verify combined best-per-user selection, metadata, filtered compatibility and private projection boundaries; safeguards run all migrations in embedded PostgreSQL. Browser tests use mocked responses and block external HTTPS.

## Follow-up: month and signed-in enrollment

Removed game, difficulty and region filters from the UI entirely. Period is the only selector: Month and All time (default). Membership disclosure starts hidden and is shown only for a claimed signed-in account; anonymous/device-only users cannot see Join leaderboard or nickname setup. Auth changes refresh visibility. Removed the leaderboard-specific sign-in action; app header sign-in remains available.

The pending top-users migration now supports calendar-month rankings from 00:00 UTC on the first day. Existing weekly RPC compatibility remains for older clients, but no weekly choice is presented. Database tests verify month boundaries and all-time retention. No live migration or deployment performed.
