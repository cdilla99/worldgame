# Local leaderboard opening fix

Local changes only. Not committed, pushed or deployed.

Fresh current-script desktop and mobile clicks opened without errors. Reproduced
a failure by pairing the prior built controller with the new markup: it tried
to attach a listener to the removed leaderboard-play element, threw a null
reference error and never registered the leaderboard entry-point listeners.

Retained the retired action and description IDs inside a hidden, inert,
aria-hidden wrapper. Older scripts can finish initialization, but their attempts
to unhide the child cannot expose a Play action. The current controller does
not wire that action. Advanced its URL version to avoid stale script reuse.
The visible footer remains absent unless the off-list own-rank strip is needed.
Both entry backgrounds remain at 40% opacity; text remains fully opaque.

Validation: typecheck, all 256 unit tests, coverage and build passed. All 26
targeted Chromium/WebKit browser cases passed for actual desktop-header and
mobile Player-menu clicks, 320/390px portrait, 844px landscape, 1280px desktop,
filters, information popout, close controls, hidden action and header behavior.
Six additional cached-controller cases passed across both engines and desktop/
portrait/landscape, with no JavaScript errors and the retired action invisible
even after explicitly toggling its hidden property off. External services were
blocked throughout. Other historical tests of the removed ranked Play entry
point will need updating before a full-suite GitHub/CI synchronization.

Follow-up readability review: reduced both entry fills from 40% to 12% and
standardised fully opaque cream text in both modes. Advanced the stylesheet
version for local review. Typecheck, all 256 unit tests and build passed;
eight desktop/phone portrait/landscape Chromium/WebKit cases passed, including
contrast calculated after compositing the translucent row over the glass
panel, actual foreground/background values, opening and information dismissal.
Changes remain local and have not been pushed or deployed.
