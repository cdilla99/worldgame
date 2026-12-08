# EARTHLING

EARTHLING is a browser-based world geography game with two connected experiences:

- Shape Challenge: identify countries from silhouette outlines.
- World Explorer: rotate an interactive globe, browse country facts, and play Country Hunt.

The app uses Vite with a vanilla JavaScript/TypeScript runtime. Existing gameplay remains in ordered classic scripts while typed data accessors are bundled as modules.

The app opens directly on the live globe on every screen size, with #daily links opening the daily puzzle. Explore, Quiz and Daily Quiz lead to exploration, the existing activity launcher, and the daily puzzle. On phones (below 768px, plus short touch landscape screens), these destinations use fixed bottom tabs. The Quiz launcher retains remembered difficulty and region settings. Explore and Country Hunt use a viewport-locked globe with two-axis drag and pinch zoom. Place details appear in a peek sheet with capital and one available economy fact; drag or tap the handle to expand, swipe down from peek or use the close button to dismiss. Full details scroll inside the sheet. Player and Settings controls remain in the top-right corner outside timed runs. Timed runs hide navigation and require confirmation before exiting. Shape Quiz and Daily Puzzle adapt to the visual viewport while typing, with up to three suggestions above the input. Suggestions submit immediately on phones. Both games accept explicit country aliases and accent/punctuation variations through `country-names.js`, retaining the existing scoring multipliers and difficulty choice counts. Daily sharing prefers the native Share Sheet and falls back to copying. The landing page does not advertise installation; offline gameplay caching is not provided by a service worker.

Practice displays progress above the shape, counts revealed answers as exploration, and ends on a discovery summary. Country framing uses the bundled geometry across the Atlas, Daily Puzzle and quiz, with regression checks covering all 197 countries. See [RELEASE.md](RELEASE.md) for deployment preparation and the remaining physical-phone checks.

The desktop launcher uses aligned title, artwork and action rows; phones use artwork beside the title and an action row below it, with prominent Explore the globe / Learn country shapes buttons and secondary Quiz buttons with at least 44px touch targets. The words globe and shape use a slightly tilted warm amber highlight. Its decorative globe and shape previews cycle through countries while visible. Reduced-motion preferences keep them still by default. The footer's Play previews / Pause previews control explicitly starts or pauses both demos without changing gameplay, and hidden/offscreen previews stop repainting.

The responsive behavior lives in `mobile.css` and `mobile-experience.js`, sharing the existing game controls and country card with desktop. Browser tests cover short phones, touch interaction, five-round completion, saved settings, and switching between phone and desktop layouts. Physical iOS and Android keyboard checks remain a manual QA step.

Navigation uses the same Explore / Quiz / Daily Quiz destinations on desktop and phones. The Earthling globe mark and wordmark appear on the main screens and results; selecting the brand returns to Play, with confirmation before abandoning an active run. Mobile Globe and Shapes share one expandable country-details sheet. Quiz outlines fill the space between the compact branded header and the answer controls; landscape places outlines beside the answers. The convention checks cover browsing, Daily, settings, player selection, leaderboards, both games, and their exit/results flows without connecting to live accounts.

## Current gameplay

### 1) Shape Challenge

- Sprint mode: 60-second timed run.
- Practice mode: untimed learning loop.
- Difficulty and region filters.
- Multiple answer paths (typed answer, options), with hint controls.
- Session results for everyone; saved best scores for signed-in players.

### 2) World Explorer

- Interactive globe with drag, zoom, keyboard support, and search.
- Countries / Territories & regions / All places filters live in the Settings gear under Globe search & selection and apply to search and globe selection. All places is the default on every screen size. Other land stays visible for context; Country Hunt always uses the country pool. Shapes uses the same soft chevrons as the globe, positioned beside its artwork for previous/next browsing.
- Drag in either direction to rotate; pinch to zoom on touchscreens. The mobile globe owns touch gestures while the expanded detail sheet scrolls internally. Desktop zoom also supports the mouse wheel, zoom buttons and Ctrl/Cmd + scroll.
- Mobile Explore has a Globe / Shapes view switch and expandable search across all places; timed games stay under Play. Search has a magnifying-glass icon. Compact zoom and reset icons sit at the lower left, clear of the country card; subtle side arrows rotate the globe while browsing. Country peeks show a bold capital, then Coke (330 ml, USD) on its own row, with a quiet See more / See less action. Missing prices remain Data unavailable; Big Mac stays in the full Economy section. Territory peeks omit economics. Expanded mobile details hide the account control and group the small Zoom to place action beside See less. Population counts omit the word people; one-to-four-person icons indicate under 1 million, 1–10 million, 10–100 million, and 100 million or more. Original date/context remains in the count's title. Desktop retains its place-detail controls. See the [Mobbin review and human test script](docs/mobbin-explorer-review.md) for the earlier review.
- Country and territory detail panel (flag, capital, population, languages, currency, facts).
- Country Hunt: 60-second find-the-country challenge on the globe.
- Distance and direction guidance after misses.
- Optional haptics on supported mobile devices.

## Data scope

- Canonical dataset: 197 countries.
- Explorer accounts for all 249 ISO country-and-area codes, plus Kosovo, using 55 territory/area records alongside the country pool and Antarctica. See [coverage decisions and validation](docs/explorer-coverage.md), including three point markers and three explicit map-unit exclusions.
- Globe geometry is bundled locally in the repository and loaded lazily when Explorer opens.

## Identity and stats

The player chooser supports saved nickname profiles and personal scores. Opt-in
leaderboards for Country Hunt and timed Shape Quiz are available from the player
menu and game results after the [leaderboard migration](docs/leaderboard.md) is
applied. Players choose a separate public nickname and confirm participation.
Raw game sessions and account details stay private. Explorer describes countries,
territories, and regions; the 197-country count applies to country quizzes and
learning progress.

- Guests can play offline and see round results. Saved best scores and icon customization require sign-in.
- Optional Supabase-backed profile flow is available through magic links.
- Existing device profiles and their cached progress are preserved; guest rounds no longer create saved best scores.

## Run locally

Install exactly from the lockfile and start Vite:

```text
npm ci
npm run dev
```

## Validation

For isolated hands-on testing, use `npm run review:local` and open
`http://127.0.0.1:4174/`. This separate review server uses fake accounts,
tab-scoped sample storage and a browser policy that blocks external connections.
Choose guest, signed-in, 2/3 progression, new-unlock results, all-earned or sync-error
states, plus phone/desktop sizes and English/French/Spanish. Reset sample starts a
fresh isolated state; resizing keeps the current game. The fake sign-in button
does not use Google. Sample unlock results simulate a completed round; use a 2/3
preset and play a full qualifying game to test normal progression.

The review server is loopback-only and serves the built app without changing it.
Review controls and fixtures are outside `dist` and are not deployed. Real Google
sign-in, cross-device syncing and live leaderboards need a separate test backend.
The normal `npm run dev` and `npm run preview` commands still use the app's usual
backend configuration; use the dedicated review URL for isolated testing.

Run `npm run test:local-review` to check isolation and review controls.

Run the complete source-quality check:

```text
npm run check
```

This runs the TypeScript check, Node test suite, and production build. Individual commands are also available:

```text
npm run typecheck
npm test
npm run build
```

New components have incremental French/Spanish coverage checks:
`npm run check:translations` (also enforced by the build). Register component
boundaries once; new or edited source phrases then require translations without
reprocessing the rest of the app. After browser testing is authorized, run
`npm run test:e2e:translations` for the focused localized Santa flows.
See [localization.md](docs/localization.md#incremental-component-checks) for scope and limitations.

For browser-facing changes, install Chromium and WebKit once and run the browser suite, including the iPhone viewport checks:

```text
npx playwright install chromium webkit
npm run test:e2e
```

Run the existing visual acceptance matrix against the production build with:

```text
npm run test:visual
```

Browser reports are written to `playwright-report/` and `test-results/`. Visual captures are written to `tests/manual/visual-qa-artifacts/`. Lighthouse reports are written to `.lighthouseci/`; all are generated and Git-ignored.

## GitHub Actions

- **CI** runs type checking, Node tests, and the Vite production build on pushes and pull requests.
- **Browser smoke** installs pinned Playwright Chromium and WebKit, checks browser flows and iPhone layouts, and uploads failure reports for 14 days.
- **Lighthouse** records initially nonblocking performance, accessibility, best-practices, and SEO baselines on pull requests.
- **Supabase migrations** runs only for Supabase/workflow changes and validates migrations, lint, RLS pgTAP tests, and local reset behavior using Docker-backed Supabase services.

The Node suite covers core modules, compatibility facades, gameplay flows, explorer behavior, and property-based checks.

## Deploy

Netlify configuration is in netlify.toml.

- Build command: `npm run build`
- Publish directory: `dist`

Recent production releases have also used direct Netlify deployments from a local
`dist` build. Confirm the deployed build and its source revision separately; a Git
push alone does not establish which build is live. The Supabase workflow validates
migrations against a local database and does not apply them to production.

## Project structure highlights

- index.html: app shell and screen markup.
- app.js: primary gameplay and screen orchestration.
- globe-explorer.js: explorer and Country Hunt controller.
- styles.css, globe-explorer.css, ux-polish.css: visual layers.
- data/: country and territory records.
- assets/: bundled globe geometry and SVG assets.
- src/: modular core and feature units used by compatibility facades.
- supabase/: local Supabase config and migrations.
- tests/: Node tests and lightweight HTML/manual QA fixtures.

## Notes for contributors

- Preserve compatibility-facade behavior unless intentionally refactoring both runtime and tests.
- Keep Explorer and Shape Challenge UX parity across desktop and mobile.
- Prefer small, validated changes and run the test suite before merging.

- Game difficulty progression: guests have Easy; signed-in players have Medium and Auto. Three completed 60-second Shape Quiz Medium games with at least five correct answers earn Hard; three Hard games with 25+ points earn Expert. Hunt targets remain 4/5 countries. Auto games can earn one credit toward the next locked level: five correct Medium-or-harder answers toward Hard, or five correct Hard-or-harder answers toward Expert, with at least 80% accuracy on that difficulty group. Easy questions do not affect these counters. Three credits are required per level and each game progresses separately. Existing achievements remain valid. Scores and Auto counters are client-reported, not verified gameplay. Apply `20261206000000_progression_server_runs.sql` and `20261207000000_progression_learning_unlocks.sql` before releasing the updated frontend. The original sync-only progression migration is already applied in production; the additive server-run upgrade preserves its saved achievements. Completion retries remain account-scoped and duplicate run IDs count once.
- Player icons: 64 curated choices in the signed-in player menu. Apply `supabase/migrations/20261126000000_player_icons.sql` for cross-device icon sync and public leaderboard icons. Before that migration, choices stay on the device; the UI reports unavailable cloud sync.
- Santa's Nice List: add up to 12 first names or nicknames from the Santa card in the player account menu. The North Pole shows them in gold among a stable shuffled pool from Canadian/US 2024 top-ten names. Apply `supabase/migrations/20261201000000_santa_scroll.sql` before releasing the feature. Private RPCs use the authenticated account ID; there is no public names endpoint or device cache. Removing all names deletes the saved row. Until the migration is applied, the editor reports a load error and offers Retry. No PIN is required.
- Santa's optional Naughty List: signed-in parents can expand "Edit Naughty List" beneath the Nice List editor to save up to 12 first names or nicknames. These names are private to the account and render like the existing fictional names, without highlights or stars. The workshop disclosure is visually secondary. Apply `supabase/migrations/20261202000000_santa_naughty_names.sql` before deploying the matching frontend. The separate private table/RPCs preserve Nice List names and introduction preferences; clearing the Naughty List deletes its saved row. Without the migration, the collapsed editor offers Retry after a load failure. Published on 2 December 2026 in Netlify deployment `6b10b50188ee54216cd59da6`; the Naughty List migration is applied in production.
- Santa's additional names: "Show more names" reveals 10 at a time, up to 30, for guests and accounts. The additional pool uses the 15 most frequent remaining names per sex in Ontario's 2013–2022 birth registrations, excluding names already on either list. This is a provincial proxy for Toronto children aged roughly 4–13 in 2026. Sources: Government of Ontario [female](https://data.ontario.ca/dataset/ontario-top-baby-names-female) and [male](https://data.ontario.ca/dataset/ontario-top-baby-names-male) datasets, under the Open Government Licence – Ontario. All public entries are fictional; personal names remain private and are not duplicated by the additional pool.
- Santa sign-in introduction: a small dialog links directly to Santa's section in the player menu. It appears once per signed-in session; "Don't show again" is saved privately to the account after applying `supabase/migrations/20261201010000_santa_intro_preference.sql`. Removing children's names preserves this preference. Reloads, token refreshes, guests, and unavailable preference reads do not show repeated prompts.

- Guests can play and see round results. Icon customization and best-score UI require sign-in; guest rounds do not create best-score history or session uploads. The gear sits beside the player control within the existing header layout.

Daily Puzzle uses a deterministic 100-day difficulty cycle: 60 Easy, 30 Medium, 8 Hard and 2 Expert, with stretch days spaced ten days apart. A saved day keeps its target across schedule changes. Optional continent and region hints persist without consuming guesses or affecting streaks; shared results include the number of hints used. Easy and Medium Shape Quiz rounds show choices immediately on all screen sizes.
