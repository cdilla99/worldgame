# Local current-player overview

Default player chooser emphasizes the selected nickname and current session state: On this device or Signed in. Saved profiles and Add a device player are inside Switch player. Save across devices reveals Google sign-in only when expanded. Privacy remains visible. The header's explicit Sign in action and results Save action can open Google directly because those are already sign-in requests.

Creating a device player closes and cancels Google; Back retains the nickname draft, returns focus to Add and does not automatically restart sign-in. Closing the cloud disclosure clears its rendered Google control and cancels its intent/version so late credentials cannot enroll a player. Existing profile switching, consent, guest progress transfer and cloud-account binding rules remain unchanged. No database changes.

Source: index.html, app.js, app-design.css. Updated player-accounts.spec.mjs with collapsed-overview checks at 320/390 portrait and 844 landscape, no initial Google render on the overview, deferred saved-player controls and cancellation of credentials after the cloud section closes. Existing tests explicitly expand the switcher when exercising saved profiles; direct sign-in tests keep it closed, matching the intended flow.

Validation: typecheck, 238 unit tests and build passed. Eight direct Google sign-in checks passed in Chromium/WebKit, including landscape and desktop. Forty remaining account/overview/Privacy checks passed. Screenshots inspected for narrow portrait and short landscape; no horizontal overflow. No production deployment performed.
