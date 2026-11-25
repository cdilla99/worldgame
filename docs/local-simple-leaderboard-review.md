# Simple launch leaderboard

Local only. Game and period remain visible; difficulty and region move into a collapsed Filters disclosure. Keep both settings in ranking queries so incompatible scores are never combined.

An empty board shows one message and a Play action carrying the selected game, difficulty and region into setup. Hide empty table headings, absent personal bests and unavailable reporting. Refresh automatically on open or filter change; Retry appears on failure. Nickname enrollment remains explicit inside Join leaderboard; existing participants see Your entry. Consent, rename, leave, reporting, score submission and account ownership protections remain intact.

Validation: typecheck, 238 unit tests, build, 26 Chromium/WebKit browser checks including phone portrait and landscape. Additional six empty-board checks after visual contrast and disclosure-indicator fixes. Browser fixtures block external HTTPS and mock ranking responses.
