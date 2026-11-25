# Local landing and Play setup review — November 19, 2026

Available locally at http://127.0.0.1:4173/ . This revision has not been deployed.

Landing actions now read Explore globe, Learn shapes, and Play · 60s. Each game
has a visible one-line description. A real completed personal best appears when
device history has a run matching the selected difficulty and region; there are
no placeholder scores. Daily challenge keeps its existing direct entry and result
status. Difficulty and Region have moved off the landing page into game setup.

Play opens a modal for the chosen game with two native selectors and Start.
Selections use the existing game settings and persist as presets. Closing,
Escape, or the backdrop does not start a round. Only Start begins play. Empty
country pools disable Start. Untimed exploration remains one tap away. The
existing in-game difficulty editor and replay behavior continue to use their
existing controls. No database or authentication change is included.

Reference review: the preceding Mobbin comparison used Babbel's visible next
activity/progress and The Atlantic's labeled game cards. These informed the
descriptions, clearer entry actions, and contextual best scores; they do not
establish measured first-time usability outcomes.

Validation: typecheck, build, and all 238 unit tests passed. The existing activity
regression checks passed 20 cases. The revised setup and sound checks passed
15 cases in Chromium/WebKit, with one WebKit Web Audio case skipped because that
engine does not expose Web Audio in this environment. Two final portrait and
landscape visual checks passed; screenshots were inspected. Tests blocked
external services. Other legacy timed-game browser fixtures were updated to
press Start explicitly; the entire browser suite was not rerun.

Review: open Play, change both selectors, cancel, reopen and confirm the presets,
then Start. Try Explore globe directly and confirm no setup is required. Complete
a timed round and return home to inspect its matching personal best.

Ordinary-feature follow-up: unfinished Daily Challenges now show an in-progress
guess count on Home and expose a Continue action to assistive technology. Opening
the challenge resumes the saved puzzle. Existing solved/completed states remain.
The expanded ordinary-feature run passed 62 checks covering setup, preferences,
Auto difficulty, personal bests, daily completion, replay, and navigation guards.
The new daily-resume case passed separately. Typecheck, build, and all 238 unit
tests passed. These changes remain local and have not been published.

Review refinement: landing buttons now say Play; the 60-second rule remains in
the setup sheet. Daily Challenge uses a quiet outlined pill with a smaller label
and icon, retaining a 44 px touch target. Privacy is linked from the sign-in/player
chooser only, not the main footer. Its standalone page and in-place dialog remain
available. Privacy/setup browser checks passed 16 cases, followed by focused
portrait/landscape styling checks on the final palette.
