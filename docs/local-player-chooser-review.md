# Two-step player chooser — local review

The initial chooser lists device players and an Add a device player action,
followed by Google sign-in under Save progress across devices. Privacy remains
available in the shared dialog footer. Authenticated players do not see redundant
Google sign-in controls.

Add opens a separate nickname form. Back returns to selection and preserves the
nickname draft. The guest-progress checkbox appears only when the current player
is Guest and transferable activity exists. Creation continues through the existing
profile and progress-transfer code. Moving to creation cancels pending Google
intent; Back renders a fresh provider button without automatically signing in.

Short landscape phones use two columns in the selection step, keeping Google
visible without requiring a scroll. Portrait uses the sequential list layout.

Validation: typecheck, build, 238 unit tests, and 40 Chromium/WebKit browser checks
passed. Coverage includes Back/focus, draft preservation, guest transfers, multiple
profiles, Google sign-in and failure/cancellation handling, Privacy, and portrait/
landscape widths. Screenshots were inspected. Browser services used local fixtures.
No production database or authentication configuration was changed.

This revision is local only at http://127.0.0.1:4173/ . Refresh before review.
