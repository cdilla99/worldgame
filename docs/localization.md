# English / French / Spanish local preview

The player app offers English, Canadian French and neutral Spanish in the visible header language menu beside Settings.
English is the default. The preference uses only `earthling.language` in local
storage; changing language reloads the app and returns to its home view. It does
not change player storage keys, country IDs, daily puzzle seeds, scores or cloud
records. The selector explains the reload before it is used.

`french.js` and `spanish.js` contain interface translations. `i18n.js` translates text
nodes and accessible attributes at the presentation boundary, including content
inserted by the existing classic scripts. It never rewrites HTML or input values.
Player identity fields are excluded. Original preview labels remain available to
the two legacy showcase lookups via `EarthlingI18n.source`.

Country and territory display names use the browser's French or Spanish region names.
Both Congos have explicit distinct names. Answer matching accepts English, French and
Spanish, regardless of the display language, with the existing accent-insensitive
normalization. Canonical geography records remain untouched. Autocomplete keeps
canonical identities internally and fills the input using the displayed name.
Country economics use the existing accessor and data source; French changes
number/currency formatting only. USD values and missing values are preserved.

## Legacy translation gaps repaired December 1, 2026

French and Spanish catalogs now cover the previously missing territory facts,
landmarks, status notes, quantities, language/currency labels, owner dashboard
labels, older sign-in errors and game feedback. Proper place names and brands
retain their established spelling. Canonical records remain unchanged.
The owner page now loads the shared presentation translator and formats its
dates/numbers using the selected locale. Composed territory descriptions and
owner pagination, update messages and chart descriptions also translate.

The build checks 391 registered territory messages and 67 owner-page messages in
both languages. Source-based regression checks cover owner labels and representative
authentication errors. Focused browser checks cover territory facts and owner reports
in French and Spanish on phone portrait, landscape and desktop. This is translation
coverage and implementation validation, not independent native-speaker certification.
No production deployment is performed by these changes.

## Incremental component checks

New or edited components register their source boundaries in
`scripts/translation-components.json`: HTML element IDs, JavaScript files that
produce UI messages, and text fields in data records. Santa's Nice List is the first
registered component; this does not establish full coverage for older screens.
The check reads live source text, rather than a second manually maintained list of
phrases. New labels, validation errors, accessibility attributes, and registered
facts therefore require French and Spanish entries when their English copy changes.

Run `npm run check:translations`, or target one component with
`npm run check:translations -- --component santa-scroll`. It reports missing,
empty, corrupted, or unchanged English entries with the source and language.
Only explicitly listed proper names/brands may stay unchanged. The build runs this
check, so the existing CI build enforces it without a separate workflow.

The JavaScript extractor recognizes literal UI assignments, `text`, `feedback`,
`setAttribute` accessibility labels, and `Error` messages. Dynamically assembled
sentences need an explicit complete-message translation strategy and focused tests;
the check rejects concatenation/interpolation at recognized UI sinks. Indirect
messages from other modules must be registered or covered by a focused test.
Unregistered components and arbitrary computed copy are not a full-app coverage claim.

After browser testing is authorized, `npm run test:e2e:translations` builds and
checks Santa's Nice List, legacy territory details and owner reports in Canadian French and Spanish at 320×568, 844×390, and
1440×900. It verifies labels, accessibility text, duplicate-name validation,
failed saves, failed loads and retry, facts, the reveal, unchanged personal names,
and horizontal overflow. Visible registered English fallback text fails the check.
Requests to external services are blocked; account data is simulated. English
layout coverage remains in `tests/e2e/santa-scroll.spec.mjs`.

Review the focused screenshots in `test-results/` for wrapping and natural phrasing.
Automated checks prove coverage and behavior, not native-speaker language quality.

## Editorial validation, November 28, 2026

A simulated Canadian French and neutral Spanish editorial pass corrected singular
agreement, article-sensitive country prompts, decimal formatting, and wording for
winning percentages and shape navigation. The review is an AI self-review, not an
independent native-speaker certification. Browser and visual validation remain pending.

`localization-audit.json` records catalog sizes and source-level coverage. All
591 country facts, 197 built-in clues and 197 nearby-country clues now have
translations in each language, stored by canonical country ID in
`country-text-fr.js` and `country-text-es.js`. Missing Spanish keys relative
to French include proper names and secondary text; their count is not a UI
translation accuracy percentage. Both releases remain incomplete.

Regression checks cover singular/plural cases, decimal and billion-scale values,
and all 197 displayed country names as accepted answers in English, French and
Spanish (591 language-country combinations). Catalog integrity checks reject
duplicate keys, malformed entries and Unicode replacement characters.

Unit coverage in `tests/i18n.test.mjs` verifies cross-language answer identity,
ambiguous-name rejection, unchanged canonical records, storage failures, protected
user names, dynamic text replacement and original-label retrieval. Required
typechecking, unit tests and the production build also run independently of browser
tests.


## Country-content completion

Each language contains 197 rows with five strings per row: three facts, the
built-in clue, and the nearby-country clue. The runtime maps those entries to
English source strings at the presentation boundary; canonical records, answer
IDs, progress and the economics dataset remain unchanged. Explorer cards,
home previews, quiz feedback and Daily reveals use the same translation map.
The new content scripts load only in the player app, not on About/Privacy pages.

Coverage tests require all 985 entries per language to resolve to their exact
catalog text. Numerical quantities are checked against English, with the French
and Spanish seventeenth-century wording treated as equivalent to "1600s".
A source fingerprint in the audit report makes source edits require translation
review. These checks verify coverage and data consistency, not independent human
language certification or the accuracy of the original geography claims.

Potential English-source wording to review separately: the UK nearby-country
clue describes Scotland and Wales as sharing its island, and the Qatar clue's
bridge wording does not specify its endpoints. Their meaning was preserved;
no new geographic claims or source-data corrections were introduced here.
