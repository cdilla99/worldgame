# Larger mobile game-card buttons - 24 November 2026

Published to https://earthlinggame.com in deploy `6b061c0425c5f886d9958a91`.
Direct local build deployment; no Git commit or push.

Explore, Learn and both Play actions now have visibly larger mobile controls:
15px semibold labels, at least 44px visible surfaces and 48px tap targets.
Explore and Learn have a quiet outline; Play retains the matching lime/lilac
fill and its triangle, enlarged from 14px to 16px. Corners remain 4px.

The change is scoped to the existing mobile media query in `mobile-native.css`.
Desktop buttons retain their 22px visual height. No game controllers or data
changed. The stylesheet URL in `index.html` is versioned for cache refresh.

Validation: typecheck, all 256 unit tests, coverage and production build passed.
The updated launcher suite passed all 12 Chromium/WebKit cases at 320/360/390/
430px portrait, 844px landscape and 1440px desktop. Checks cover button visibility,
label and target size, artwork separation, bottom navigation clearance and
horizontal overflow. Visual review covered the narrow and standard phone
screenshots. External account, image and score services were blocked.

Eight live Chromium/WebKit viewport checks passed at 320/390px portrait,
844px landscape and 1280px desktop. Each phone check tapped all four game-card
actions and confirmed the expected destination, as well as the larger visible
surfaces and tap targets. Desktop retained its existing button height.
