# Aggregate usage totals

The owner dashboard shows page loads, games started, games completed, and verified
signups for the last 7, 30 or 90 UTC dates. Counts are actions, not unique people.
Reloads and replayed games count again; no returning-person estimate is produced.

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
It creates the daily-total table and validated RPC, updates the protected report,
and extends the existing cleanup job if Cron is installed. No service-role key
belongs in browser code. New counter reporting starts at activation, not from
historic identifier-based events. Deployment preserves unrelated published UI.

## Validation

Run `npm run typecheck`, `npm test`, and `npm run build`. Database fixtures verify
schema minimization, validation, atomic cap, retention, owner-only reads and
revocation. Transport fixtures verify a shared anon token, no cookies/referrer,
and only a fixed metric in the body. Browser checks exercise gameplay increments,
legacy refusal, off/on preferences, GPC/DNT, portal suppression, absence of any
banner, visible privacy access, and owner sign-in on desktop/phone layouts. All
automated tests use local fixtures and block production service requests.
