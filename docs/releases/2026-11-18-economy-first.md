# Economy-first accordion — November 18, 2026

Published to https://earthlinggame.netlify.app as deployment
`6afe2e568c91debb1ccea1b0`:
https://6afe2e568c91debb1ccea1b0--earthlinggame.netlify.app

Economy is the first section inside expanded country details. The disclosure now
reads “Economy, landmarks & facts.” Salary has a full-width card and 28–36 px
value; Big Mac and Coke use 24 px values. Price cards sit together when space
permits and stack in narrow containers. Labels and year/currency metadata are
larger, with left-aligned amounts and tabular numerals.

The [Mobbin review](../mobbin-economy-review.md) records the actual Wealthfront,
Cleo AI, and Neo Financial previews used as references. They informed numeric
hierarchy and spacing; they are not evidence of measured usability improvements.

Country data, estimate prefixes, and territory exclusion retain their existing
behavior. Landmark content and facts follow Economy. The canonical economics
JSON is unchanged. No database migration or authentication change was needed.

Validation:

- Reproducible install, typecheck, production build, and 238 unit tests passed.
- Broad Explorer, economics, and country-card browser checks: 36 passed,
  3 unsupported WebKit swipe-injection cases skipped. The equivalent Chromium
  swipe cases passed.
- After correcting a narrow-phone status-text wrap, all 10 final focused checks
  passed, including numeric visibility/size, no clipping, portrait/landscape in
  Chromium and WebKit, and country-card layouts at 320, 390, 844, and 1440 px.
- Portrait and landscape screenshots were inspected, including WebKit's 320 px
  stacked cards. External services were blocked or fulfilled with local fixtures;
  no browser tests connected to production services.
- Nine production static artifacts matched the tested build after accounting for
  the known Netlify HTML rewrites. The compiled economics module and stylesheet
  were included, and the production CSP was present.

Frontend rollback target: `6afe2a06956dcd2183cd156a` from the preceding release.
Source remains in the working tree, uncommitted and unpushed, alongside the
earlier authorized changes. Existing unrelated edits were preserved.
