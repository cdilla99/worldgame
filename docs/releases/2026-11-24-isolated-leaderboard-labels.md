# Isolated leaderboard labels, coloured entries and information popout

24 November 2026

Published to https://earthlinggame.com in deploy `6b062c6a26c8113f0e8ff86a`.
Direct local build deployment; no Git commit or push.

The reported screenshot showed the lowercase labels without their coloured
highlights. The previous implementation depended on shared mode-word pseudo
elements. Replaced those labels with self-contained SVG assets containing
outlined Sora lettering and an opaque lime/lilac marker. No browser font,
negative stacking layer or shared highlight rule is needed to paint them.
`scripts/build-leaderboard-labels.py` regenerates the assets with FontTools.
Sora's existing OFL notice remains bundled and attribution is in `NOTICE.md`.

Every leaderboard entry now has the selected mode's lime or lilac fill with
dark readable text. Current-player and off-list own-rank states use the same
palette. Removed the standing results spacer and the obsolete rules row and
divider. Account controls remain available in their existing disclosure.

A small information icon beside Leaderboard opens the ranking explanation.
The visible icon is 18px with a 44px target. The popout uses native popovers
where supported, with a local fallback. Close, Escape and outside click dismiss
it without closing the main leaderboard. It is positioned within the dialog's
viewport bounds and does not move the score list. Its 24px corner radius is
the 8px inner-control radius plus 16px padding.

Changes are confined to leaderboard markup, controller and styles plus its new
assets/generator and attribution. No shared theme, launcher, header navigation,
game controller, ranking formula, database or economics changes were made.
Component selectors isolate the new SVG, entry and popout styling under
`#leaderboard-dialog`. Stylesheet and script URLs are versioned.

Validation: typecheck, 256 unit tests, coverage and build passed. All 44 targeted
Chromium/WebKit browser cases passed: 16 leaderboard cases, 12 launcher cases,
10 header cases and 6 nickname signup cases. Coverage includes actual raster
pixels in the SVGs, both entry colours, text contrast, nested radius geometry,
native/fallback popout dismissal, unchanged row position, guest/empty/long
boards, filter loading and first-row visibility in short landscape screens.
External account/score services were blocked; ranking fixtures stayed local.
Ten live Chromium/WebKit checks also passed at 320/390/477px portrait, 844px
landscape and 1280px desktop. These checked actual SVG raster colours, both
entry fills, information dismissal, nested radii, filters and ranked setup.
Reduced-transparency fallback passed in Chromium. The delivered controller
matched the local source exactly. Live checks blocked browser writes and
external services and used in-memory guest-view ranking fixtures only.

Live screenshot review caught native popovers briefly using default placement
before their asynchronous toggle event. The final controller positions the
panel in the trigger's click handler, before native opening, and retains resize
positioning. All 16 leaderboard cases passed again, including beforetoggle
assertions proving the first visible frame already has anchored coordinates
and a width no greater than 320px. The controller URL was advanced to version 2.
All ten final live viewport checks also passed with explicit popout bounds.
