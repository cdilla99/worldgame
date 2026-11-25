# Leaderboard accent and navigation spacing - 24 November 2026

Published to https://earthlinggame.com in deploy `6b06100ea13b41e26c26bcbf`.
Direct local build deployment; no Git commit or push.

The desktop Leaderboard action now has a 16px orange outline trophy, a cream
label and an orange label underline on hover or keyboard focus. It retains a
transparent background and its existing click target. The primary desktop
navigation uses 16px gaps between button boxes (24px between labels), with a
larger 28px gap before the account control (32px between visible content).
The mobile navigation and Player menu retain their existing presentation.

Changed `index.html` and the desktop header rules in `mobile-native.css`.
Updated `tests/e2e/header-navigation.spec.mjs` to check trophy visibility,
color, keyboard activation, spacing and overflow at 768/1024/1280/1440px.
Included this suite in the existing WebKit project.

Validation: typecheck, 256 unit tests, coverage and build passed. The header
and launcher suites passed 18 Chromium/WebKit cases; the final account gap
adjustment passed all 10 header cases again. An independent local browser
review passed 8 desktop/phone portrait/landscape checks across both engines.
The same 8 checks passed against the published production site.
Account and score services were blocked during browser checks.
