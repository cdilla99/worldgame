# Player identity and signed-in header — November 19, 2026

Published to https://earthlinggame.netlify.app as deployment
`6aff3264e5f48861db9610c5`:
https://6aff3264e5f48861db9610c5--earthlinggame.netlify.app

The header previously used a single initial for both local and authenticated
players. It did not subscribe to authentication changes, and asynchronous
identity renders could complete with an outdated snapshot. The chooser also
offered Google sign-in even when the current player was already authenticated.

Changes:

- Show the current nickname with “Signed in” or “On this device.” Initials no
  longer serve as the sole visible player identifier. Long nicknames truncate
  with an ellipsis in the header and appear in full in the player menu.
- Hide the separate header sign-in action and chooser Google prompt for an
  authenticated current player. Local-only profiles retain the sign-in action.
- Wait for session initialization before resolving identity; render from current
  identity, discard superseded renders, and refresh after authentication events.
  Events are deferred beyond the Supabase callback to avoid auth-lock reentry.
- Preserve account-to-device-profile isolation: an unrelated authenticated
  account does not turn the selected local profile into a claimed profile.
- Pass the actual chooser opener through the accessibility wrapper so Safari,
  which does not always focus a clicked button, restores focus correctly.

Validation: typecheck, production build, and all 238 unit tests passed. The final
browser run passed 49 checks in Chromium and WebKit, including restored sign-in,
sign-out, offline profiles, Google failure/cancellation handling, long nicknames,
chooser focus, menu behavior, and leaderboard account controls. Phone portrait,
landscape, and desktop widths were covered. Screenshots were inspected. External
services were blocked or fulfilled by local fixtures; no browser tests used
production accounts or databases.

No database migration or authentication-provider configuration was changed.
Rollback frontend: `6afe2e568c91debb1ccea1b0`. Source remains uncommitted in the
working tree alongside the earlier authorized changes.
