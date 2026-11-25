# Desktop country details, currency symbols and click volume

24 November 2026. Published to https://earthlinggame.com in deploy
`6b05fa8f94dfc58ab5335450`. Direct deployment; no Git commit or push.

Navigation tap gain increased from 0.014 to 0.025 and submit tap gain from
0.018 to 0.032 (roughly +5 dB). The 329.63/392 Hz sine tones, 40 ms duration,
smooth envelope, common mute/volume bus, and answer/finish cues are preserved.
The former high-frequency noise burst remains absent.

Desktop Explore and Shapes cards reuse the existing capital header component,
placing the capital to the right of the country name. The redundant capital
facts row is hidden. The Shapes sidebar no longer flexes to the outline's
height, avoiding the empty lower card area. A quiet See more/See less disclosure
replaces the large accordion bar. Globe focus is a smaller text action.
These layout rules are scoped to desktop exploration, excluding active Hunt.

Currency display uses browser Intl currency names and narrow symbols when
recognised, retaining the original currency name beside the symbol. Pound
sterling and Taiwan dollar aliases are explicit. Unknown and compound names
remain unchanged. If Intl support is unavailable, original names remain.
Screen-reader currency labels retain the original name, avoiding duplicate
symbol/name announcements. Canonical data and economics were not modified.

Validation: typecheck, 256 tests, coverage and production build passed. The
final 34 Chromium/WebKit cases cover desktop globe/shape cards, stable repeated
disclosure, currency formatting, eight desktop mouse Hunt cases and sixteen
mobile touch Hunt cases with both motion settings. Existing mobile compact
card checks also passed during implementation. Live scripts match the build
by SHA-256; four live detail-card, four desktop Hunt and six mobile Hunt checks
passed, including actual flags. Remote account/score services were blocked.
