# Google Play release

The owner selected a new listing with application ID `com.earthlinggame.app`.
The production wrapper is Earthling 1.0.0, version code 1. It loads the live
`https://earthlinggame.com/` site; website releases also change the installed app.
Web-only fixes do not require a new AAB; Android/TWA configuration changes do.
This is an Android package, not an iOS build.

## Status reconciled December 24, 2026

The owner supplied an Antigravity handoff reporting the Console and Supabase
work below. These external changes were not independently inspected in Console
or Supabase during this documentation update. This status supersedes the earlier
preparation notes that described verification, reviewer access, signing and
declarations as pending.

- Developer verification is complete, confirmed directly by the owner.
- Antigravity reports that all 10 of 10 App content declarations, including
  Data Safety and a 13+ target audience, and the closed testing release were
  submitted on December 21, 2026. The owner subsequently confirms the Alpha closed
  testing release is approved and live: "Available to selected testers" as of December 21,
  across 178 countries/regions, with zero pending or rejected items. This is
  approval of the closed testing release, not a production launch.
- Closed testing opt-in: https://play.google.com/apps/testing/com.earthlinggame.app
- Play Store listing: https://play.google.com/store/apps/details?id=com.earthlinggame.app
- A dedicated reviewer account was reportedly created in Supabase, with login
  details and instructions saved in Play Console's Sign-in details. Password
  sign-in is implemented. Keep account credentials in the private Console
  instructions; do not recreate the account or put credentials in Git.
- Antigravity reports copying both production SHA-256 fingerprints in
  `../.well-known/assetlinks.json` directly from Play App Signing. The December 24
  read-only website review confirmed that the live file matches the repository.
- The owner has not invited testers. A Play-installed phone check and the closed
  testing period remain outstanding; no testing start date is recorded.

Next: install the approved Alpha through Google Play and complete the phone
checklist, then invite testers using the closed-test opt-in link. Record opt-in
dates and feedback. For personal developer
accounts covered by Google's new-account rule, at least 12 testers must remain
opted in continuously for 14 days before applying for production access; internal
testing does not satisfy this requirement. See
[Google's testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en).

## Release baseline confirmed December 21, 2026

The owner confirmed the current educational family geography game as the release
baseline after reviewing the licensing findings. The initial audience clarification
described a mixed family audience including children, teenagers and adults.
The December 24 Antigravity handoff subsequently reports a submitted 13+ Console
target audience, replacing the earlier pending age-group selection. Exact selected
Console bands and declaration answers were not supplied. Keep audience-facing copy
and actual behavior consistent with the submitted audience. Keep the existing
gameplay, economics data and identified audio; do not remove features or reopen general provenance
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
- Audience/data consistency: the declaration is reported submitted as 13+.
  Preserve that status and review concrete discrepancies between the submitted
  answers, actual behavior and intended audience; submission alone does not
  resolve an identified discrepancy.
- JDSherbert recordings: verify visible credit and whether their raw-file web
  distribution meets the applicable terms; they are not currently played but
  are copied into the website build.
- Complete the Play-installed phone check and closed testing, and obtain the
  applicable production access/release
  approvals. Signing configuration and declarations are reported complete above.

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

The saved direct-install production APK uses the upload certificate, which is
absent from the current website association file. Browser controls are therefore
expected for that APK. This is separate from Play's signing certificates and is
not evidence of a Play distribution defect. Use a Play-installed build for release
verification. Add upload-certificate trust only if full-screen direct-install
support is intentionally needed; it is not required for the current Play path.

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

The listing/upload and approved live closed Alpha, Play App Signing association,
reviewer access instructions and App content declarations are reported complete
in the status above. Continue from the current Console state rather than creating
a replacement listing, signing key or reviewer account.

Privacy remains `https://earthlinggame.com/privacy.html`; the account deletion
URL is listed above. The ignored preparation pack under
`android-release/play-store-preparation` contains historical drafts, not an export
of the submitted declarations. An earlier ZIP may also contain outdated status.
The feature graphic now exists at
`android-release/play-store-preparation/assets/feature-graphic-1024x500.png`.

Verify a Play-installed build on a phone before claiming store readiness. Include
full-screen launch, Google/email sign-in and logout, account isolation, progress,
leaderboards, portrait/landscape layout, Android Back and English/French/Spanish.
Reviewer sign-in should use the existing private Console credentials; this update
does not test them or delete any production account.

Suggested listing copy for review:

- App name: Earthling
- Short description: Explore 197 countries and test your geography.
- Description: Explore countries on an interactive globe, find countries in Country
  Hunt, identify their outlines in Shape Quiz, and try the Daily Quiz. Create a free
  account with an email code or Google to save progress across devices and join
  leaderboards. Internet access is required.

Validation on December 24 at source commit `80a930a`: clean `npm ci`, type checking,
French/Spanish translation coverage, all 388 code tests and the production website
build passed. These checks preceded this documentation-only reconciliation; no
browser/device tests or production authentication were performed for this update.
Database tests execute the migrations in
local PostgreSQL, test unauthorized requests and stale sessions, verify rollback
on a failed deletion, and preserve another player's records. These checks do not
constitute Google Play approval.

Release preparation also updates Vite from 8.1.6 to the patched 8.1.7 for
[GHSA-p4f5-76q4-ffq7](https://github.com/advisories/GHSA-p4f5-76q4-ffq7).
The clean install reports no known dependency vulnerabilities.
