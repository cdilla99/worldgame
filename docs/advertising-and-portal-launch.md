# EARTHLING advertising and portal launch

## What is prepared

- A separate CrazyGames Basic Launch candidate. The website's Google sign-in and public leaderboard are not offered in that build. Guest/device progress is local. The live website has not been changed by this task.
- An inactive between-round hook in ad-breaks.js. No ad provider, publisher ID, tracking script, ad request or payment integration is configured.
- Three covers and two silent, 19-second gameplay previews, plus draft listing metadata, in portal-submission/.
- A ZIP with index.html at its root. The uncompressed package is under the checked 20 MB mobile limit and the 1,500-file limit.

## Your next step, in plain language

A publisher/developer account is the account YOU own on a game platform. It lets you submit the game, see its performance and eventually receive revenue. It is unrelated to players signing into EARTHLING.

1. Open https://developer.crazygames.com/ and create your developer account using your own email/account. Review the terms yourself. No account was created or terms accepted on your behalf.
2. Start a new game submission. Upload portal-submission/earthling-basic-launch.zip and choose index.html as the entry file if asked.
3. Use submission-metadata.json for the draft title, description and controls. Review the wording and choose the closest offered quiz/geography categories.
4. Upload cover-landscape.png, cover-portrait.png and cover-square.png. Upload the two preview WebM files. They are silent and include staged gameplay, without changing gameplay speed. Confirm the uploader accepts WebM; its public guide does not specify a codec/container requirement. Landscape is 1920x1080; portrait is 1080x1620 (2:3). Each preview is 19 seconds and far below 50 MB.
5. Review the platform's preview and submission answers before sending. The package has passed local checks; platform acceptance is not guaranteed.

Basic Launch is an evaluation and does NOT pay ad revenue. If selected for Full Launch, we would integrate the CrazyGames SDK, portal identity/progress features where required, approved ad callbacks and platform-specific event reporting. No real provider adapter has been installed yet.

## Ad behavior prepared for later approval

The hook counts only naturally completed 60-second timed games. It is checked only when replaying from results, never during a round, from navigation or when opening settings. It requires at least three completed rounds and three elapsed minutes, and caps requests at one per three minutes. Missing providers, failed requests and requests that do not start within eight seconds allow replay to proceed. Duplicate taps cannot launch multiple requests. Continuation verifies the original player and result screen are still selected. Audio is muted while the mock ad is showing, restored afterward, and game controls are blocked for that boundary.

The adapter must implement requestBreak(callbacks) and cancelPending(), including prevention of late display after a canceled request. Once started, an ad owns its completion/error callbacks; the app must not start gameplay behind a still-showing ad. The API's explicit approval argument is a development safeguard, not verification of an actual network approval. A real SDK adapter and its cancellation guarantees must be reviewed and tested before activation. Consent, network configuration, approved domains/CSP and publisher settings must be completed for the chosen provider. This task has not weakened the website CSP or added a broad third-party allowlist.

For the owned website, H5 Games Ads is another possible route after approval. A normal player Google account is not an approved AdSense publisher account. We have not registered, requested approval, added ads.txt, invented a publisher ID or put placeholder ad boxes into the game.

## Rebuild

Run npm run package:portal. On a Windows environment needing Vite's native loader, use npm run build -- --configLoader native, then node scripts/build-portal.mjs and python scripts/package-portal.py. Generated portal-build/ and portal-submission/ are ignored by Git and are separate from Netlify's dist/ publish directory. The build script copies the existing compatibility modules, rewrites local HTML/CSS paths for subdirectory hosting, removes unused Google/Supabase SDK scripts and never edits the canonical economics JSON.

## Verification

241 unit tests, typecheck and website build passed. Four portal browser scenarios passed (Chromium/WebKit, 320 portrait and 844 landscape) at a nested /game/ path, with no missing local resources, no Google/Supabase requests, no visible external login and no horizontal overflow. Fourteen browser checks passed for mocked ad frequency/lifecycle, results/replay and Hunt layouts. No real ad requests, test users or production scores were created. Covers and representative video frames were inspected; dimensions, silent tracks and 19-second durations were checked in the browser.

## Current references (reviewed 2026-11-19 local date)

- Basic vs Full Launch, account restrictions and size limits: https://docs.crazygames.com/requirements/intro/
- Basic Launch metrics and automatic tracking: https://docs.crazygames.com/resources/basic-launch-metrics/
- Technical requirements and relative paths: https://docs.crazygames.com/requirements/technical/
- Cover and preview specifications: https://docs.crazygames.com/requirements/game-covers/
- Ad lifecycle and non-disruption rules: https://docs.crazygames.com/requirements/ads/
- Google H5 Games Ads: https://support.google.com/adsense/answer/9959170

The Basic Launch guide announces a scoring update effective 23 November 2026. Check the live dashboard's requirements when submitting rather than relying on a fixed target or promised approval.
