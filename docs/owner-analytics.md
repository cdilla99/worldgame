# Aggregate usage totals

The owner dashboard shows page loads, games started, games completed, and verified
signups for today or the last 7, 30 or 90 UTC dates. Select one of the first four
summary metrics to view its daily chart; the selection persists across date
filters and refresh. It includes
an accessible daily totals table, CSV export, and the current all-time total of
verified registered players. Counts are actions, not unique people. Reloads and
replayed games count again; no returning-person estimate is produced.

Completion rate divides completions by starts in the selected period. It is an
aggregate period ratio, not a cohort funnel: games can cross UTC dates, and the
ratio can exceed 100%. With zero starts it is unavailable, not 0%. Verified
signups use confirmation dates, while the all-time account total includes current
verified non-anonymous accounts regardless of when they joined. Pending and
deleted accounts are excluded. All-time account totals are not historical snapshots.

Daily series include every UTC date in the period and fill missing daily counters
with zero. No historical visits are reconstructed. Signup history can predate the
usage counters. Unique/live visitors, device types, and acquisition sources remain
unmeasured. Empty, unavailable, loading, and failed report states are distinct.
The client accepts the older summary-only response during rollout and marks
missing charts and the account total as unavailable rather than inventing data.

The owner-page layout uses a compact summary strip and one primary chart,
informed by Mobbin's [Plausible Analytics overview](https://mobbin.com/screens/d96107e0-83a3-428f-a763-ba27cb713cad)
and [Seline dashboard](https://mobbin.com/screens/4e47be94-6871-46ed-b703-eeae23153be4).
Reporting controls sit above the summary; calculation and coverage details are
available under About these numbers. Player-facing layouts are unaffected.

CSV uses a consistent long-form schema: section, scope, period start/end, metric,
group, and value. It includes daily usage, period totals, and all available player
and gameplay aggregates. `selected_utc_period`, `selected_puzzle_dates`, and
`all_time_current` distinguish different reporting bases. All-time rows have no
period boundaries. Unavailable values remain blank; measured zeros remain zero.
Dates are ISO UTC dates and counts are numeric, independent of display locale.

## Players and gameplay

`get_owner_gameplay(days)` checks the same verified owner allowlist on every read
and returns aggregates only. It does not grant the owner browser direct access to
other players' records. Quiz history, online run history, and synced progress are
existing operational data; this reporting adds no event collection or identifiers.
Only current verified non-anonymous accounts are included.

| Report | Definition and coverage |
| --- | --- |
| Active game players | Distinct accounts with a quiz upload or online run start in the selected UTC period. An account represented in both is counted once. |
| Played on 2+ dates | Accounts with those records on at least two distinct UTC dates. This is not a full retention or return-visit measure. |
| Quiz sessions per player | Non-import quiz sessions divided by accounts with those sessions. Guests, offline queues, and imported aggregates are excluded. |
| Quiz results | `game_sessions`, using upload time (`played_at`). Practice/timed modes, difficulty, scores, weighted answer accuracy, best streak, and average recorded duration. Missing durations are excluded from the duration denominator; zero is valid. |
| Online runs | `leaderboard_runs`, grouped by start date, with submitted and saved rank-eligible results. Unfinished starts remain starts. Scores/accuracy/duration use submitted results only. |
| Selected game regions | Choices recorded with online run starts, not physical visitor locations. |
| Leaderboard profiles | Current verified accounts with a leaderboard profile, across all time. Historical eligibility flags do not guarantee present public board visibility. |
| Daily challenge | Valid saved attempts keyed by puzzle date in the selected range. These are local puzzle dates, not UTC visit/completion timestamps. Wins/completions and average guesses on wins are aggregated without returning guess text. |
| Learning progress | Current cumulative synced reviews, independent of date selection. Country records are per player, not a count of distinct countries across the game. Mastered records have reached the existing mastery threshold. |

A timed quiz can be stored in both quiz history and online runs with different
IDs. Their round totals are deliberately separate; they must not be added to
estimate total games. Imported device aggregates are excluded from quiz reporting.
Learning-only and Daily-only activity is not counted in Active game players.
Saved quiz timestamps reflect receipt, so late offline uploads cannot establish
the original play date. Historical or malformed progress entries are safely
filtered; learning accuracy uses summed correct answers divided by summed reviews.

The gameplay report loads alongside the usage report. Missing/failed gameplay
reporting leaves the overview and its export usable, with an explicit unavailable
message and no invented zero values. A shared generation guard clears and discards
both reports after sign-out, account changes, and superseding date selections.

## Player directory

The separate `get_owner_players(search_text,page_index,page_size)` RPC is the
owner-only identifiable account view. Every call requires verified owner access;
ordinary signed-in players and anonymous browsers cannot call it successfully.
No direct access to auth tables or another player's private records is granted.
The public leaderboard continues to expose public aliases and scores only.

The directory lists current verified non-anonymous accounts, including accounts
with no saved games. It returns a display name, email, current public alias,
selected icon, verification date (shown as Joined), last recorded game date,
all-time non-import quiz sessions, and all-time online run starts. Google name
metadata supplies a name when the stored profile still has the default name.
Internal UUIDs, credentials, raw metadata, and answer histories are not returned.

Activity dates use quiz receipt or online run start/submission timestamps. They
do not represent live presence, Daily-only activity, or learning-only activity.
Quiz counts and online starts remain separate to avoid double-counting timed
quizzes. The directory always uses all-time records, independently of the report
date filter. Newest verified accounts appear first with a stable ID tie-breaker.

Search matches literal substrings in names, emails, or public aliases; wildcard
characters do not broaden a query. Inputs are bounded to 120 characters and
25/50 records per page (the UI uses 25). Account details use text nodes and are
never interpolated into HTML. They are not included in aggregate CSV exports,
cached in browser storage, or left in the DOM after sign-out or an identity change.
Late responses are discarded, and failures have a retry action without hiding
otherwise available aggregate reports.

## Minimum collection

`analytics.js` submits only one of three fixed counter names. It creates no
visitor/session ID, fingerprint, cookie, activity history or invitation-source
record. It also removes the identifiers from the earlier implementation. Only
an explicit off/on choice is stored as a browser preference; it is not an ID.
A prior explicit analytics refusal is honored when still present. Global Privacy
Control, Do Not Track, unavailable storage, and portal builds suppress counts.

The shared counter transport uses the public project anon key for every request,
never the signed-in user's token. Cookies and referrers are omitted. There is no
retry/offline queue or linking to account, country answers, score, nickname, full
URL, source tag, IP, or user agent in the stored statistics. Infrastructure
providers still process HTTP connection details and have their own log policies;
this implementation does not claim their infrastructure is free of personal data.

`earthling_private.usage_daily` has exactly four columns: UTC day, page loads,
game starts, completions. Counts update directly in that row. No individual event
rows are inserted. The public RPC accepts only the three fixed names. Atomic
updates cap total increments at 200,000 per day. Totals expire after 90 days,
through collection cleanup and the existing daily Cron job. The earlier
identifier-based event RPC remains revoked for every browser role. Historic raw
rows stay private and expire through the existing retention job.

Game starts occur when a quiz starts, Hunt geometry is ready, or the first Daily
guess saves. Quiz completion means reaching results, Hunt completion requires its
timer to finish, and Daily completion means a solved/exhausted puzzle. Reopening
an already-completed Daily does not increment. Failed requests, privacy choices,
ad blockers, bots, and fabricated public submissions affect totals. Counts are
approximate, not evidence of unique humans or authoritative billing data.

Verified signups are separately counted from existing operational account
records: non-anonymous accounts whose `email_confirmed_at` falls in the period.
Sending a link and signing into an old account are not new signups. Deleted
accounts no longer count. The aggregate counters never attach an account ID.

## Notice and choice

The game keeps a small Privacy link and no consent banner. The notice describes
this limited measurement and links to `/?usage=off` and `/?usage=on`. Declining
stops future increments without affecting play. GPC/DNT takes precedence over
opting in. Earlier preferences that were removed during the previous cleanup
cannot be reconstructed; the current notice and opt-out apply to the new totals.

This technical approach is limited to first-party service-improvement statistics,
with no profiling, advertising, data resale or cross-site matching. The assessment
uses [ICO statistical-purpose guidance](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/what-are-the-exceptions/)
and [CNIL audience-measurement guidance](https://www.cnil.fr/fr/node/677): aggregate
measurement must remain limited and transparent, with appropriate objection
mechanisms. Requirements depend on jurisdiction and provider processing; this is
not a blanket legal determination. Reassess before expanding collection or ads.

## Access and rollout

`/owner.html` uses Google sign-in and the existing verified owner UUID allowlist.
Every report read checks authorization in Postgres; other players cannot read
counters or raw records. There is no separate EARTHLING authenticator requirement.
Both `/owner` and `/owner.html` retain no-store/noindex and security headers.

Apply `20261120030000_aggregate_usage_totals.sql` after the earlier migrations.
It creates the daily-total table and validated RPC and extends the existing cleanup
job if Cron is installed. Then apply `20261128000000_owner_dashboard_trends.sql`
to expand the protected reporting RPC with zero-filled daily totals, the date
range, report timestamp, and verified account total. Then apply
`20261128010000_owner_gameplay_reports.sql` to add the separately authorized
gameplay reporting RPC, and `20261128020000_owner_player_directory.sql` for the
owner-only account directory. These report migrations change no collection,
retention, tables, or raw-table permissions. Deploy the database updates before
the expanded owner page so Today, daily trends, account/gameplay sections, and
the player directory are available.
No service-role key belongs in browser code. New counter reporting starts at
activation, not from historic identifier-based events. Deployment preserves
unrelated published UI.

## Local review

Run `npm run dev -- --host 127.0.0.1` and open `/owner-preview.html` for a clearly
labeled sample dashboard, with working filters, refresh, and CSV export. The Vite
development middleware substitutes `tests/fixtures/owner-preview.js` for all
identity/database scripts. It does not sign in, call Supabase, or use real account
records. The preview route and sample script are not included in production
builds. `/owner.html` remains the real owner-protected page in both environments.

## Validation

Run `npm run typecheck`, `npm test`, and `npm run build`. Database fixtures verify
schema minimization, validation, atomic cap, retention, owner-only reads and
revocation. Transport fixtures verify a shared anon token, no cookies/referrer,
and only a fixed metric in the body. Owner-dashboard unit fixtures also exercise
UTC boundaries, matching daily and period totals, verified account counts, CSV,
failed refresh/retry, rapid period changes, and clearing pending data at sign-out.
Gameplay database fixtures load the actual migration chain and check duplicate
player appearances, import exclusion, UTC/puzzle-date boundaries, cumulative
learning, current profile totals, missing durations, malformed progress, empty
results, revoked access, and absence of identity or answer text in responses.
Directory fixtures check unauthorized rejection, literal search, stable pagination,
bounded response fields, accounts without activity, private-name/email access,
DOM clearing and discarded late responses, and exclusion from aggregate exports.
Run browser checks only with explicit user approval, per `AGENTS.md`. Existing
browser fixtures exercise gameplay increments,
legacy refusal, off/on preferences, GPC/DNT, portal suppression, absence of any
banner, visible privacy access, and owner sign-in on desktop/phone layouts. All
automated tests use local fixtures and block production service requests.
