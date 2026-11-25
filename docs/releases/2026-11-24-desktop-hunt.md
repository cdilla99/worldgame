# Desktop Country Hunt feedback and layout — 24 November 2026

Production deploy: `6b05f361dae8d9c6a5c05ca7`, https://earthlinggame.com.
Direct local build deployment; no Git commit or push.

Real mouse reproduction showed that selections incremented Hunt guesses and
updated the feedback DOM without runtime errors. The feedback component's base
style was `display: none`; only mobile breakpoints enabled it. Desktop therefore
gave no visible answer/direction feedback. The two-column Explore layout also
remained after its details column was hidden, leaving the right half empty.

Desktop active Hunt now explicitly displays feedback, uses a centred single
column, hides duplicate context/stage headings, and fits the globe, feedback and
camera controls into tested desktop viewports. The setup action now says Start
Hunt (or Start Ranked Hunt) for Hunt, retaining Quiz labels for Shape Quiz.
Phone rules and hit-testing logic were not changed.

Validation: typecheck, 256 tests and production build passed. Eight desktop
Chromium/WebKit checks used actual mouse events at 1280×720 and 1440×900, at
device pixel ratios 1 and 2. They verified wrong feedback/distance, correct
selection, score, next target, dragging and end-of-run summary. Only the test
target sequence was fixed; no submitCountry API was used. Six existing mobile
Hunt portrait/landscape checks passed. Four read-only live desktop checks passed
with actual mouse guesses, visible feedback, centred layout and working exit;
external services were blocked and no accounts or public scores changed.
