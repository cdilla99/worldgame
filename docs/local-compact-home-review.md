# Compact home review

Implemented locally from the marked screenshot: move Leaderboard and Daily challenge into the home header, remove visible game descriptions, and remove the old toolbar row. Descriptions remain accessible through existing aria-describedby references. Keep artwork and Explore/Play actions unchanged.

Mobbin reference inspected: The Atlantic games screen https://mobbin.com/screens/5c6e604d-2942-4a9f-92e1-e6d74a0f50bc — title, artwork and Play-focused cards. Header placement is our adaptation, not a Mobbin prescription. Also inspected Xbox's game catalog https://mobbin.com/screens/332cb390-fb06-4cd9-a872-35ba79d1a05b for separation of navigation and game content.

Header uses one row at 640px and above where available; narrow phones use a compact second row. Long local nicknames plus Sign in can also use a second row at intermediate widths. Buttons keep visible labels and 44px minimum heights. Hidden home shortcuts are not shown during gameplay. Fixed a logo click-area overlap found by rectangle checks with a long nickname.

Source: index.html, retro-theme.css. Regression coverage: home-play-settings.spec.mjs and player-accounts.spec.mjs. Typecheck, 238 unit tests and build passed. Home/Hunt checks: 18 passed; long-nickname account header checks: 10 passed. Four final narrow/640px checks passed after the click-area correction. Reviewed portrait, landscape and 640px screenshots in Chromium/WebKit. No deployment performed.
