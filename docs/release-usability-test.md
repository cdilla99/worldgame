# Release usability test

Prepared November 18, 2026. Human sessions and physical-device results are pending.
Phone browser emulation does not complete this test.

The user requested Playwright checks in place of arranging human sessions for
this release. That automated pass is complete: 55 checks passed in Chromium and
WebKit, with three unsupported WebKit swipe-injection cases explicitly skipped.
Coverage includes Greenland and its alias, country/territory filters, Gibraltar,
portrait/landscape changes, extra content, return-to-globe, actual Chromium touch
scrolling, nickname consent, renaming, leaving, reporting, and account isolation.
This verifies behavior and layout; the scorecard below remains available for
future human discovery testing. See the [release record](releases/2026-11-18-explorer-leaderboards.md).

Use 3–5 people who did not build the app. Include a real iPhone/Safari and Android/
Chrome if available, and test the smallest supported phone in both orientations.
Use the release preview URL recorded in the release notes. Obtain consent before
recording. Use disposable tester nicknames; joining a public board publishes them.

1. Follow the uncoached Explorer task and scorecard in
   [the Explorer review](mobbin-explorer-review.md#human-test-ready-to-run-with-35-participants).
2. Ask: “Find Greenland and find out what kind of place it is.” Record whether
   search and the Countries / Territories & regions / All places filters make sense.
3. Ask: “Play a timed game, then find how your result compares with others.”
   Record whether the player finds the leaderboard and understands its settings.
4. Ask: “Choose the name other players should see. Before joining, tell me what
   you expect to become public.” Do not prompt the consent checkbox.
5. Ask the player to change that public name, then stop appearing publicly.
   Confirm they understand that leaving keeps their personal progress.
6. Ask where they would report an offensive name. Cancel the report; do not send
   test reports to a live moderation queue.

| Participant | Device/browser | Explorer task unaided | Greenland found | Public-name consequences understood | Renamed and left unaided | Obstacles |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Pending | Pending | Pending | Pending | Pending | Pending |
| 2 | Pending | Pending | Pending | Pending | Pending | Pending |
| 3 | Pending | Pending | Pending | Pending | Pending | Pending |
| 4 (optional) | Pending | Pending | Pending | Pending | Pending | Pending |
| 5 (optional) | Pending | Pending | Pending | Pending | Pending | Pending |

Any repeatable scroll trap, accidental publication, lost personal progress, or
inability to leave public rankings requires a fix before accepting the release.
For discovery tasks, aim for 4 of 5 unassisted passes, or all 3 if testing only 3.
Record actual observations and assistance; do not substitute simulated users.
