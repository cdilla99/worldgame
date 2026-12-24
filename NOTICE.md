# Third-Party Attributions and Data Sources

EARTHLING uses third-party data and assets. This file documents the origin and
licensing evidence for each, to support due-diligence review. Asset evidence was
updated December 21, 2026. The December 24 Antigravity handoff supplied by the owner
reports a submitted 13+ Play Console target audience, superseding the earlier
pending selection for the family geography release. See `docs/google-play-release.md`
for current submission and testing status. This is a source register, not
a certification of every asset's provenance, ownership or Google Play compliance.

> Status legend: **OK** = the identified source permits reuse subject to its
> conditions; **REVIEW** = provenance, permission or compliance work remains;
> **RESTRICTED** = published restrictions require checking against the intended
> use. Free distribution and educational use do not automatically remove licence
> conditions. Source verification does not prove a particular local file matches
> that source. First-party LICENSE does not override third-party terms.

---

## Map / geographic data

### Natural Earth — country and continent geometry — OK
- Used for: bundled globe geometry (`assets/globe-data.js`, `assets/globe-countries.js`, `assets/globe-territories.js`) and derived country silhouettes (see `scripts/build-globe-country-data.mjs`).
- Source: Natural Earth 1:110m and 1:50m Admin 0 boundaries — https://www.naturalearthdata.com/
- License: Public domain. Free for any use, including commercial, with no attribution required (attribution appreciated).

## Country silhouettes (Shape Challenge)

### MapsIcon country outlines — RESTRICTED (residual paths remain)
- Used for: country outline images in the Shape Challenge, referenced via
  `SILHOUETTE_BASE_URL` in `src/data/chunks/*.js` and the silhouette URL template
  in `asset-fallbacks.js`.
- Source: https://github.com/djaiss/mapsicon
- [Published terms](https://raw.githubusercontent.com/djaiss/mapsicon/master/README.md),
  checked December 21, 2026: credit is required and reselling the maps is forbidden.
  These are custom terms; this does not establish that every free game is prohibited.
- Current state: the normal shape path already uses Natural Earth through
  `shape-geometry.js` and `app.js`. MapsIcon remains in fallback code, the modular
  silhouette feature, generated chunks and `scripts/rebuild-chunks.mjs`.
- Resolution: remove the residual dependency consistently, or establish permission
  for the intended distribution and deliver the required credit. Do not describe
  the migration as complete merely because the normal rendering path is local.

## Flags

### FlagCDN / Flagpedia.net — OK
- Used for: country flag images (`asset-fallbacks.js` flag URL template, landing
  preview in `index.html` and `app.js`).
- Source: https://flagcdn.com (service of https://flagpedia.net)
- License: Flag images are in the public domain and are stated to be free for
  commercial and non-commercial use, including in software and mobile apps.
- Note: These are loaded at runtime from a third-party CDN. Licensing is clear,
  but availability depends on the external host. Consider self-hosting for
  production resilience.

### flag-icons — historical reference, not an active flag fallback
- The current `asset-fallbacks.js` uses FlagCDN PNG/SVG and local Nepal/Peru assets;
  the previously documented flag-icons mirror is absent.
- Source: https://github.com/lipis/flag-icons
- License: MIT (code) with flag images in the public domain.

## Landmark images

### Peru flag with coat of arms - public domain
- Used for: Peru flag slots throughout the app, locally hosted at
  `assets/flags/pe.svg` in its native 3:2 proportions.
- Source: https://commons.wikimedia.org/wiki/File:State_flag_of_Peru_(variant).svg
- Author: FDRMRZUSA; released into the public domain worldwide.
- Artwork downloaded unchanged on 24 November 2026. This familiar emblem
  variant is used for player recognition; the plain national tricolour is
  also a valid flag of Peru.

### Wikipedia / Wikimedia landmark images — REVIEW
- Used for: optional landmark thumbnails in World Explorer, fetched live from the
  Wikipedia API (`globe-explorer.js`). Displayed with a "Learn about this
  landmark" link and an "Image from Wikipedia" source link.
- Source: https://en.wikipedia.org/w/api.php
- License: Varies per file. Wikipedia page thumbnails are not a blanket licence
  grant. `globe-explorer.js` retains image/article URLs and a title, but not the
  creator, file-description page, licence/version or required attribution.
- Resolution: use a reviewed catalogue or a metadata-validated pipeline that
  rejects unsupported licences and displays each file's required credits.
  Hotlinking does not remove reuse obligations. See
  [Wikimedia's reuse guidance](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia).

### Santa photograph — OK at the identified source
- `assets/santa-wikimedia.jpg` is recorded as Jon Sullivan's *Santa Claus for
  Christmas*. The [source file page](https://commons.wikimedia.org/wiki/File:Santa_Claus_for_Christmas.jpg)
  confirms the author's public-domain dedication. See `assets/santa-wikimedia.LICENSE.md`.
  A binary comparison with the source download was not performed in this review.

## Economics data

### Country Economics 2026 — RESTRICTED salary source; other provenance REVIEW
- Used for: economic comparison callout (`data/country-economics-2026.min.json`).
- Provenance (see `data/README.md`): average gross salary compiled from wage.is
  (which attributes national statistics offices, ILO/OECD, and other official
  sources), plus Big Mac and Coca-Cola reference prices. USD conversions use 2026
  exchange rates.
- Salary licence: [wage.is terms](https://wage.is/terms/), checked December 21,
  2026, license structured salary data under
  [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/), with attribution
  and non-commercial-use conditions. Establish suitability for the actual use,
  obtain separate permission, or independently source data under suitable terms.
  A free download price alone does not establish non-commercial use.
- Food-price provenance: documentation says these fields came from an earlier
  dataset version, but does not establish source-specific reuse permission.
- The canonical economics JSON was not edited, duplicated or regenerated in this review.
- Individual factual numbers are not automatically protected by a website's
  licence label. The unresolved issue is which compilation, terms or other
  rights apply to this actual reuse; this register makes no determination that
  the publisher owns the underlying facts. Canada's
  [copyright guidance](https://www.ised-isde.canada.ca/site/ised/en/about-copyright)
  distinguishes facts from protected expression.
- The Economist's [official Big Mac data repository](https://github.com/TheEconomist/big-mac-data#licence)
  licenses its own generated data under CC BY 4.0. This supplies a possible
  documented source for Big Mac fields, not proof that it supplied the current
  values or permission for unrelated salary/food-price compilations.
- The owner confirmed retaining the current economic comparisons as part of the
  December 21 release baseline. That decision does not change the dataset's
  provenance or establish legal clearance. See `docs/google-play-release.md`.

## Audio

### Bencho interface sounds — MIT
- Used for: correct-answer, incorrect-answer and round-completion feedback in
  `audio-engine.js`, adapted from the Paid, Bump and Landed synthesis recipes.
- Source: https://github.com/cabralorenzo/bencho/blob/main/sounds/sounds.ts
- Copyright (c) 2026 Lorenzo Cabra. The full MIT permission and warranty notice
  is retained in the distributed `audio-engine.js` source.
- Only these free recipes are included. No Bencho Pro assets, branding,
  photographs or cuelume-derived Beacon/Plop recipes are used.

### Music recordings — OK, exact archive matches and bundled CC0 licence
- Vorbis tags identify Abstraction / Benjamin Burnes as artist/composer.
  `Soup 1.ogg`, `Soup 2.ogg`, `Soup 3.ogg` are titled *Primordial Soup BASE*,
  *JANGLES*, and *MELODY*; `background-music.js` plays them.
  `Dune 1.ogg` and `Dune 2.ogg` are titled *The Walking Dunes EVENING OASIS*
  and *UNBLINKING SUN*. No active playback reference to the Dune files was found.
- The creator's [Music Loop Bundle](https://tallbeard.itch.io/music-loop-bundle)
  has a CC0 dedication permitting commercial reuse. Its pack-specific terms
  differ from the general [Abstraction licensing page](https://abstractionmusic.com/).
- Follow-up: all five local recordings exactly match entries in the original
  `music-loop-bundle-2026-q2.zip` in the owner's Downloads folder (SHA-256 compared).
  Its bundled `_LICENSE.txt` confirms CC0; a copy is retained as
  `sounds/abstraction-CC0-LICENSE.txt`. Exact mappings are in
  `docs/audio-provenance.json`. Suggested voluntary credit: Abstraction /
  Benjamin Burnes, with the pack link. The pack-specific licence resolves the
  previous uncertainty about the different general website terms.

### Two UI recordings — exact archive matches; credit and packaging REVIEW
- Tags identify `cancel.ogg` and `Popup.ogg` as JDSherbert's *Ultimate UI SFX Pack*
  Cancel - 1 and Popup Open - 1. No active playback references were found.
- [Creator terms](https://jdsherbert.itch.io/terms-and-conditions) permit use in
  finished projects, require visible credit, and restrict raw-file redistribution
  and inclusion in repositories/templates. Individual pack licences take precedence.
  [Pack source](https://jdsherbert.itch.io/ultimate-ui-sfx-pack).
- Both files exactly match entries in the owner's original
  `JDSherbert - Ultimate UI SFX Pack (FREE).zip`. That archive contains audio but
  no licence document. Retain the applicable licence and resolve web/raw-file
  packaging, obtain clarification, or omit unused recordings from releases.
  Attribution alone does not resolve packaging. `sounds/README.md` now records
  the creator credit and source, but visible in-app credits remain to be reviewed.

### Bell recording — OK at the verified source, subject to use restrictions
- `sounds/bell1.wav` exactly matches `FilmCow Designed SFX/sci fi bell 1.wav`
  in the owner's original `FilmCow Designed SFX.zip`.
- [FilmCow's terms](https://filmcow.itch.io/filmcow-sfx) permit personal and
  commercial projects without mandatory credit. They prohibit use for national
  government projects, law-enforcement projects, and groups identified as hate
  groups by SPLC or CAHN. This is a custom royalty-free licence, not CC0.
- No active playback reference was found. Preserve the source/terms evidence.
- `vite.config.js` copies the entire `sounds/` directory. Unused files are still
  distributed, including the Dune recordings, UI recordings and bell.

## Backend / SDK

### Supabase JS SDK — OK
- Used for: optional sign-in, account storage and backend requests. The current
  build serves a locally copied Supabase UMD bundle, not a CDN-loaded SDK.
- License: MIT.
- Note: The Supabase anon key in `supabase-client.js` is a public browser key by
  design. Security depends on Row-Level Security being correctly enforced on the
  backend; review RLS policies before relying on it in production.
- The lockfile has nine production package entries: Supabase SDK, auth-js,
  functions-js, phoenix, postgrest-js, realtime-js, storage-js and iceberg-js (MIT),
  plus tslib (0BSD). Preserve the installed components' notices, including any
  bundled transitive notices; the Phoenix notice names Chris McCord.
- `vite.config.js` currently copies only the top-level Supabase licence explicitly.
  This review did not complete the bundle's transitive-notice verification.

### Android wrapper — REVIEW of complete distribution notices
- The generated app uses Android Browser Helper 2.8.0, under
  [Apache-2.0](https://raw.githubusercontent.com/GoogleChrome/android-browser-helper/main/LICENSE),
  and a Bubblewrap-generated project. Review the full Maven runtime dependency
  graph and licences/notices delivered with the AAB. Build-tool dependencies are
  not automatically distributed runtime dependencies.

---

## Original EARTHLING assets

The following are project-specific assets, with no other source recorded here:
`assets/geowars-icons.svg`, `assets/geowars-logo.svg`, `assets/earthling-icon.svg`,
`assets/landing-globe.svg`,
and the project-specific source code. The owner identifies ChatGPT, Kiro, Claude
and "GitHub Pro", and confirms separately downloading royalty-free audio.
The GitHub product name does not establish whether Copilot was used or its plan.
Exact plans, creation dates and uploaded inputs remain unconfirmed.
LLM assurances of originality are not
independent evidence of third-party permission. This register does not establish
exclusive ownership or trademark clearance for the "EARTHLING" name.

Current terms reviewed: [ChatGPT](https://openai.com/policies/row-terms-of-use/),
[Claude](https://www.anthropic.com/legal/consumer-terms),
[AWS AI Services section 50.2 for Kiro](https://aws.amazon.com/service-terms/),
and [GitHub AI Features section J](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service).
They assign provider rights in output or preserve the user's content, subject
to applicable conditions; they do not clear third-party material. Review the
actual session-era terms and any code-reference notices. Copilot use is not
assumed from a GitHub Pro subscription.

The current main wordmark uses outlined Orbitron; older leaderboard labels are
documented as Sora. `assets/fonts/` contains Orbitron, Sora and Inter under SIL
Open Font License 1.1, with local notices included. Verify exact font-version
provenance and applicable conversion/modification conditions. Do not replace
historical notices simply because current upstream copyright dates differ.
Phosphor Icons (MIT) are embedded in the navigation; see
`assets/phosphor-icons-LICENSE.txt`.
Tabler currency icons (MIT) are covered by `assets/currency-icons.LICENSE.txt`.

## Other content requiring evidence

- Country facts, clues, translations and compiled descriptions: trace distinctive
  wording and any source-dataset terms. Ordinary facts and copied expression or
  compilation rights are separate questions; no exhaustive similarity review was made.
- `santa-scroll.js` cites Statistics Canada, US SSA and Ontario baby-name data for
  fictional background names. Verify and publish source acknowledgements,
  including Open Government Licence - Ontario conditions. Ontario's source and
  licence pages could not be retrieved in this review. Player-entered private
  names are a separate privacy matter.

## Release evidence and remaining work

This root register is not currently copied into `dist`. Updating it alone does
not deliver credits to players. Prepare distributed notices and appropriate
visible credits before release. Review existing public distributions separately
if restricted raw assets have already been published.

The initial evidence review and local asset fingerprints are retained in
`.scratch/licensing-audit-2026-12-21.md` and
`.scratch/licensing-inventory-2026-12-21.json`. They do not certify ownership,
all legal compliance, or Google Play approval. The audience declaration is now
reported submitted as 13+; keep actual behavior and audience-facing copy
consistent with the submitted declaration. Licensing evidence does not determine
audience classification or resolve the remaining attribution items.
