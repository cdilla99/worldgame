# Mobile Hunt feedback and flags — 24 November 2026

Production deploy: `6b05f6f73282d524a7145675`, https://earthlinggame.com.
Direct local build deployment; no Git commit or push.

Mobile touch guesses registered, but the mobile stylesheet hid the flag and
selection columns while retaining the three-column feedback grid. Guidance
landed in the first narrow column and its distance text had no usable width.
The target flag in the HUD was also explicitly hidden. These were mobile
display issues; pointer handlers and the working desktop controller/layout
were not changed.

The mobile-only rules now show a compact target flag and a two-column feedback
row containing the selected country plus readable distance/direction. Feedback
no longer fades to zero after 2.4 seconds; it remains until the next guess or
target reset. Pointer events still pass through the feedback to the globe.
Below 360px the HUD uses two rows to keep long target names readable, with
feedback positioned below it. The prior desktop rules remain intact.

Validation:

- Typecheck, all 256 automated tests, coverage and production build passed.
- Sixteen real-touch cases passed across Chromium/WebKit, 320/390/477px
  portrait and 844px landscape, with both motion preferences. They verify
  decoded flag fixtures, visible text widths, wrong and correct guesses,
  scoring, next targets, persistent feedback, long-name geometry and resizing
  to desktop. Chromium also exercised native touch dragging and a subsequent
  real tap. Four narrow-screen cases were rerun after resolving their HUD
  overlap; the other twelve passed unchanged.
- Eight existing desktop real-mouse cases passed at 1280×720 and 1440×900,
  device pixel ratios 1 and 2, in Chromium/WebKit.
- Six local and six live mobile checks loaded actual FlagCDN images, used real
  touch taps, verified readable feedback and completed the existing end-run
  confirmation. Four live desktop mouse checks confirmed the working desktop
  layout and interaction flow. Account/score services were blocked.
- A separate paint-order probe confirmed that feedback text is painted above
  the globe. Its existing background transition reaches the opaque surface
  colour; the initial transition frame can be translucent.
