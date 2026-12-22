# Google Play release

The owner selected a new listing with application ID `com.earthlinggame.app`.
The production wrapper is Earthling 1.0.0, version code 1. It loads the live
`https://earthlinggame.com/` site; website releases also change the installed app.
This is an Android package, not an iOS build.

## Release baseline confirmed December 21, 2026

The owner confirmed the current educational family geography game as the release
baseline after reviewing the licensing findings. The latest audience clarification
is a mixed audience including children, teenagers and adults, rather than children
alone. A 13-year-old was given as an example, not an explicit minimum age. Exact
Play Console age groups remain unselected. Keep the existing gameplay, economics
data and identified audio; do not remove features or reopen general provenance
questions solely because development used multiple LLMs. Act on concrete findings
or required Play Console declarations. This decision is not a statement that
Google has approved the app or that outstanding checks have passed.

Audio provenance is recorded in `audio-provenance.json`: all eight recordings
exactly match the owner's original downloaded packs. The five music recordings'
bundled CC0 licence is preserved under `sounds/`, along with source credits.
The detailed third-party register is `../NOTICE.md`.

Concrete items that remain before public release:

- Landmark photo credits/licences: the dynamic thumbnail pipeline does not yet
  retain and deliver each photograph's creator and licence details.
- Audience declaration: select the actual intended age groups, including younger
  groups if they are targeted. The About page's family origin is consistent with
  the latest clarification and does not need rewriting merely to omit children.
  A mixed audience does not itself remove applicable Families requirements;
  review the account/data and social safeguards for the selected ages and locales.
- JDSherbert recordings: verify visible credit and whether their raw-file web
  distribution meets the applicable terms; they are not currently played but
  are copied into the website build.
- Complete the existing Play signing/domain association, Console declarations
  and Play-installed device check listed below.

Salary figures are facts; the remaining question concerns the actual source,
compilation and applicable reuse terms. The Economist publishes its own Big Mac
data under CC BY 4.0, but it has not been established as the source of every
current price or salary entry. Keep the canonical economics file intact and
preserve the existing evidence rather than asserting blanket clearance or
silently changing its attribution.

## Build and signing

Run `./tools/android/build-production.ps1` after the existing Android setup.
The production project is isolated under `.android-local/production-project`.
Outputs are `android-release/production/earthling-1.0.0.aab` for Play upload and
`earthling-1.0.0.apk` for direct installation. The build verifies the APK signature,
16 KB alignment, and the required browser-helper launch component. A build receipt
records package identity, source state, artifact hashes, and the upload certificate.

The upload key and its password are separate, ignored files under `.android-local`:
`production-upload.jks` and `production-upload-key-password.txt`. They have restricted
Windows permissions. Back up both securely before depending on this release;
never commit them or include them in the store listing or public website.
The preview signing key is not reused.

## Account deletion

Signed-in players can choose Delete account in the account menu, confirm their
account email, and permanently delete their account. The authenticated database
function takes no target user ID and validates a live session, verified account,
and matching email. Deletion cascades to account-owned game records, progress,
rankings, Santa lists, and related private records. The current browser removes
profiles linked to that account without clearing other players' profiles.

The external deletion URL for Play Console is
`https://earthlinggame.com/delete-account.html`. It leads to authentication and
the same confirmation flow. Support requests are available for users who cannot
sign in. Anonymous usage totals and provider backups/security logs follow their
retention policies; cached copies on other devices are not remotely erased.

The required migration is `20261218000000_account_deletion.sql`. It was applied
to the linked production database on December 19, 2026, before publishing the
website UI. A subsequent dry run confirmed the remote database is up to date.
No production accounts were deleted during implementation or testing.

## Play Console handoff

1. Create the new Earthling listing with the selected package ID and upload the AAB.
2. Configure Play App Signing. Copy the **app signing** SHA-256 certificate from
   Play Console, not merely the upload-key certificate.
3. Add that certificate and `com.earthlinggame.app` to the existing website's
   `.well-known/assetlinks.json`, preserving the preview entry. The generated
   `assetlinks-production-upload.json` identifies directly installed APKs only;
   it does not establish trust for Google's separately signed distribution.
4. Use `https://earthlinggame.com/privacy.html` for privacy and the deletion URL
   above for account deletion. Complete Data Safety, audience/content ratings,
   app access instructions, contact information, and listing screenshots using
   the actual app behavior. These declarations have not been submitted.
5. Verify a Play-installed build on a phone before claiming store readiness.
   No device/browser tests or production-email tests were run for this change,
   following the owner's code-checks-only instruction.

Suggested listing copy for review:

- App name: Earthling
- Short description: Explore 197 countries and test your geography.
- Description: Explore countries on an interactive globe, find countries in Country
  Hunt, identify their outlines in Shape Quiz, and try the Daily Quiz. Create a free
  account with an email code or Google to save progress across devices and join
  leaderboards. Internet access is required.

Validation: type checking, French/Spanish translation coverage, all 387 code tests,
and the production website build passed. Database tests execute the migrations in
local PostgreSQL, test unauthorized requests and stale sessions, verify rollback
on a failed deletion, and preserve another player's records. These checks do not
constitute Google Play approval.

Release preparation also updates Vite from 8.1.6 to the patched 8.1.7 for
[GHSA-p4f5-76q4-ffq7](https://github.com/advisories/GHSA-p4f5-76q4-ffq7).
The clean install reports no known dependency vulnerabilities.
