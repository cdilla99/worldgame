# Reviewed UI production release — November 19, 2026

Published the locally reviewed build to https://earthlinggame.netlify.app .
Deployment: `6aff8e0bae17501a90500ddf`.
Immutable URL: https://6aff8e0bae17501a90500ddf--earthlinggame.netlify.app

Includes the landing descriptions and personal bests, Play setup with explicit
Start, secondary Daily Challenge and unfinished-puzzle status, Privacy in the
player chooser, larger Hunt globe with bottom camera controls, and the two-step
player chooser. This publication supersedes the local-only status in the related
review notes. No new database migration was required.

The reviewed build had passed typecheck, build, 238 unit tests, and focused
browser checks recorded in those review notes, including 40 final player/Privacy
checks. Production verification matched 12 static artifacts against the local
build and confirmed CSP. No production test users or scores were created.

Previous frontend deployment: `6aff3264e5f48861db9610c5`.
Source changes remain uncommitted and unpushed in the working tree.
