# Landing hierarchy review — 2026-11-19

Local review at http://127.0.0.1:4173/. Not published in this round.

Mobbin precedents inspected:
- Fetch: https://mobbin.com/screens/fac25629-a94a-454b-869a-810a07177cb4 — visible labeled Leaderboard destination.
- Mimo: https://mobbin.com/screens/80bf7a7f-9251-454f-8a73-045dab21b334 — labeled Leaderboard navigation and dedicated ranking view.
- Apple Games: https://mobbin.com/screens/d5ef9254-2e44-49fd-a0de-f6609a794344 — scores and rankings grouped in game details.

Our adaptation: adjacent secondary Leaderboard and Daily challenge shortcuts above game cards; keep orange Play actions primary. Remove the personal-best footer from both cards. Show positive local bests in Play setup with matching game, difficulty and region. Existing history and results remain available.

Proposed original header logo: simple outlined globe and lowercase wordmark using the existing app font. No third-party branding copied. Other brand assets remain available pending logo selection.

Validation: typecheck, 238 unit tests, production build; 10 Playwright checks in Chromium and WebKit at 320x568, 390x844, 844x390 and 1440x900. Inspected portrait and landscape screenshots. Tests block external HTTPS.
