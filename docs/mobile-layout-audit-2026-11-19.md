# Mobile layout audit — 2026-11-19

Reviewed the current local build at http://127.0.0.1:4173/, not the older production deployment. Chromium and WebKit phone emulation, portrait widths 320/360/390px, short portrait heights, landscape 667x375 and 844x390. Tests block external services. This is a layout audit, not a physical-device or screen-reader certification. No product source changes made during this review.

## Findings

1. High: Country Hunt hides target text on portrait phones. A long-name probe using Saint Vincent and the Grenadines gets only 33px width at 320px, 73px at 360px and 103px at 390px. Two-line CSS clamping hides the rest in both browser engines. At 320px the rendered target is about 36px tall versus 200px of wrapped content. Timer, flag, found count and End hunt share the same narrow row. Give the country prompt its own full-width row with unrestricted wrapping; keep timer, count and exit together above it. Account for the taller HUD when sizing the globe. Landscape already uses a separate target row and shows the full probe name.
2. Medium: Explore globe is visually very small at 320x568 in the initial Explore screenshot, roughly 80px across. Controls remain usable and details scroll, but this makes selecting places difficult. Revisit the narrow-screen height allocation; let details flow below the globe rather than compressing the main interaction excessively.
3. Low: Shape Quiz still displays the prior EARTHLING logo while the home and Hunt header use the approved simple globe/wordmark. Branding inconsistency, not a text overlap.

## Checks without observed issues

Landing cards and shortcut labels fit at 320px. Play setup, player chooser, nickname handling and economy amounts remain readable. Sampled Shape Quiz choices (including Democratic Republic of the Congo), hints and Skip fit within 320x568 and short landscape; no clipped choice text or horizontal page overflow. Economy details stack vertically and remain scrollable. Hunt camera controls remain in the viewport at all eight targeted long-name probes.

Automated geometry checks do not detect semantic text loss by themselves: the existing Hunt layout checks pass despite the target being truncated. Add a full-name visibility assertion with a deterministic long target when fixing the HUD.

Validation result: 73 browser checks passed; 3 WebKit swipe-injection checks skipped because that injection requires Chromium CDP. Native WebKit scrolling/layout checks ran separately. Eight additional long-name probes exposed the Hunt clipping, and eight sampled Shape Quiz layouts showed no clipping or off-screen controls. Browser suites pass but the visual findings above remain unresolved.

## Fixes completed locally

- Hunt: portrait HUD now places the flag and full target name on a separate full-width row. Remove two-line clipping. Reserve space for the taller HUD and keep camera controls clear of the bottom edge. Final long-name probes at 320/360/390 portrait and 667 landscape show no target truncation or horizontal overflow in Chromium/WebKit, with all camera controls on screen. At 320px the prompt gets 215px of text width instead of 33px.
- Explore: narrow portrait globe frame is at least 200px (208px at 320x568) rather than the former 80px; details flow below and retain normal document scrolling. Short landscape gets a larger minimum globe too.
- Shape Quiz: home control uses the approved original simple globe and lowercase wordmark, matching the other current headers. Preserve its accessible return-home label.

Changed source: app-design.css, retro-theme.css, index.html. Added regression coverage in existing Hunt layout and Play setup browser tests for full long target text, on-screen controls after wrapping, Explore frame size, and quiz brand.

Validation: typecheck, 238 unit/database tests and build passed. Final Hunt/Play suite: 16 passed. Explorer/details suite in the broader run: 23 passed, 3 platform-specific swipe injection checks skipped. Eight additional long-name probes and eight Shape Quiz viewport inspections passed after the fixes. One intermediate assertion expected the prior minimum globe width; updated it to account for the taller fully readable Hunt HUD, then reran successfully. Inspected final portrait and landscape screenshots. No publication or production database action performed.
