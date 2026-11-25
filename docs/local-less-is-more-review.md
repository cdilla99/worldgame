# Local simplification implementation

Implemented review priorities 1-3. Palette, home navigation, both games, Explore/Learn, Daily challenge, leaderboard eligibility and account behavior are unchanged.

- Hunt waiting state: one instruction, no question-mark flag or duplicate readiness/guidance labels. Retain the detailed feedback after a selection and reserve an 84px area so the globe does not move when feedback appears. Account for this height in narrow portrait sizing. Full target wrapping and reachable camera controls remain covered.
- Start screen: 60 seconds, current settings summary, Start. Difficulty and region controls are inside Change settings. Options reset closed on each opening; selection is remembered. Empty-deck errors expand options and disable Start. Focus begins on the heading rather than a dropdown.
- Results: large primary score, Play again, secondary Home/Leaderboard. Accuracy, streak, completed difficulty and next difficulty choices are under Details / Change settings. Both game result disclosures reset closed. Selecting next difficulty does not relabel or overwrite the finished run; it applies at replay. Practice-specific continuation wording is preserved.

Changed source: index.html, activities.js, app.js, globe-explorer.js, app-design.css. Updated relevant browser checks in home-play-settings, hunt-layout, activities and mode-navigation-flows.

Validation: typecheck, 238 unit tests and build passed. Final Chromium/WebKit setup/results/Hunt checks: 24 passed, including portrait and landscape. Additional completed-score/difficulty/replay checks: 5 passed. Inspected fully loaded 320px setup and Hunt screens in both browsers, and result/landscape screenshots. No production deployment or database change performed.
