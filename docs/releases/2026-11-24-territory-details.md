# Territory details — 24 November 2026

Published at https://earthlinggame.com in Netlify deploy
`6b0527c6081c950d6c98b0c2` (ready). Prior deploy:
`6b052320fec51e4a772c777d`. Direct deployment from local `dist`; no Git commit
or branch push was made, preserving the existing working tree.

Sint Maarten's missing population, area, landmark and fact were empty source
fields. Filled the remaining 39 partial territory records and updated three
Caribbean Netherlands population hints and two existing territory facts.
All 55 territory cards now have usable details or an explicit scoped exception.
US Minor Outlying Islands retain an unverified aggregate-area explanation.
Territory economics remain excluded. Existing game-pool IDs and geometry were
preserved. References and caveats: `data/territory-detail-sources.json` and
`docs/explorer-coverage.md`.

Validation:

- `npm run check`: typecheck, 255 tests, independent place/geometry coverage,
  and production build passed. Existing classic-script build warnings remain.
- `territory-details.spec.mjs`: 10 Chromium/WebKit checks passed at 320, 390,
  844 and 1280px, including expansion/collapse, all 55 records, and exclusion
  of country economics. Initial test navigation and touch-layout assumptions
  were corrected; the final run passed all checks.
- Live scripts match the local build by SHA-256. Six read-only live browser
  checks covered all 55 territories (330 selections), phone portrait,
  landscape, and desktop in Chromium and WebKit. External services were
  blocked; landmark photos were not asserted. Production is ready.
