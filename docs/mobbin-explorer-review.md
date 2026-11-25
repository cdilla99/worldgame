# Explorer: Mobbin review and usability test

Reviewed 17 November 2026. Task: explore a place, discover extra information,
reach its final section, and return to the map without assistance.

Ordering update, November 18: the user subsequently prioritized Economy first
inside expanded country details, with larger amounts. See the
[Economy review](mobbin-economy-review.md). The Economy-last decision below is
historical and is superseded by that change.

## Evidence and limits

The original usability feedback reported difficulty scrolling past the globe and
discovering extra details. The local app subsequently gained page-friendly
gestures, an entry action below the globe, and in-page expansion. Its remaining
hierarchy problem was two adjacent, similarly emphasized details buttons above
the place identity.

This review examined the actual preview images of the six Mobbin examples below.
They are iOS reference screens, not landscape examples or evidence that their
patterns will improve EARTHLING's task completion. The prototype is the local
implementation; browser checks exercise its portrait and landscape behavior.
No human usability sessions have been conducted for this revision.

## Reference comparison

| Reference | Observed pattern | Application to EARTHLING |
| --- | --- | --- |
| [Pangea: selected place](https://mobbin.com/screens/35d864c0-77f9-492e-8ffb-595593434807) | Map remains visible above a place panel; place name and identity precede actions and photos. | Keep map context and place identity; avoid placing two disclosure actions before the name. |
| [Bump: place preview](https://mobbin.com/screens/6e595a2b-8cf0-4099-8bc1-52b9ccc6223f) | Place name, location, and descriptive information appear together beneath the map. | Keep basic information visible before asking users to expand additional content. |
| [Hypelist: selected place](https://mobbin.com/screens/4eff0b57-4a5d-4e0e-a16f-548a425c94c9) | Map sits above a recognizable place header and labeled Description, Location, and Website sections. | Use a predictable reading order and specific labels for information. |
| [IKEA: location information](https://mobbin.com/screens/81f009dd-88a0-48d5-8236-7ebf777516a6) | Location identity precedes separate disclosures labeled by their contents. | Name the extra content explicitly: landmarks, neighbors, and facts. |
| [foodpanda: location and opening hours](https://mobbin.com/screens/2c0099c7-9479-4661-a945-dd1ec9c41da2) | Opening hours expand within the page and use a nearby collapse control; address and map remain part of the same reading flow. | Keep ordinary page scrolling and place the disclosure next to the section it expands. |
| [Google Maps: place overview](https://mobbin.com/screens/dd7fda51-b299-4ebe-aa49-951454abe659) | Place name provides context above labeled address, hours, and website rows. Hours expand locally. | Preserve the selected place while moving between overview information and a specific expanded section. |

These screens establish visual precedents for hierarchy and disclosure. They do
not reveal gesture implementations, scroll locking, screen-reader behavior,
or task-completion rates; those require separate testing.

## Chosen approach: inline progressive disclosure

Keep the existing page scroll. The globe shortcut is an entry into place details;
the quieter disclosure inside the place card controls a specific section. Their
positions and labels now distinguish those roles.

| Stage | Before review | Revised local flow |
| --- | --- | --- |
| Enter information | Globe shortcut followed immediately by another prominent details button. | Globe shortcut leads into the existing place card. |
| Identify the place | Identity follows both controls. | Identity and basic facts precede the section disclosure. |
| Discover extra content | Generic details wording. | Country disclosure names landmarks, facts, and economy; territory wording names landmarks, neighbors, and facts; continents name landmarks and facts. |
| Read the content | Page scroll already restored by the preceding fix. | Retain page scroll, landmark loading, economics ordering, and territory economics exclusions. |
| Continue exploring | User must manually scroll back to find the globe. | Back to globe restores map focus without resetting selection, rotation, or zoom. |

An overlay bottom sheet would require another interaction and scrolling model.
A dedicated details page would require maintaining navigation state across views.
The inline approach fits the current app and can be tested with a small change.
Reconsider either alternative if observation shows that page length still causes
people to lose their place.

## Implementation and automated checks

- Move the existing mobile disclosure below basic facts; retain its element ID,
  keyboard behavior, shared expansion state, and shape-view compatibility.
- Give the disclosure a quieter border than the globe entry action.
- Name the disclosure by its contents rather than repeating the entry action.
- Keep Zoom to place visible and usable on mobile before details expansion.
- Add Back to globe after the additional information. Keep economics as the final
  content section; the return control is outside that section.
- Retain vertical page scrolling over the globe and the absence of a nested
  mobile scroll area.
- Check 320×568, 390×844, and 844×390 in Chromium and WebKit phone emulation.
  Chromium can also inject real touch-input events. Playwright cannot inject the
  equivalent swipe in mobile WebKit, so those gesture cases remain explicitly
  skipped there.

Automated checks are functional and layout checks. They do not establish whether
an uncoached person understands the revised hierarchy.

Validation on this revision: typecheck, production build, and all 65 unit-test
files passed. The focused browser run passed 15 cases covering the details
flow, return action, scrolling, globe dragging, and country cards (including
shape-view compatibility and a desktop-width card). Three real-swipe cases were
skipped in WebKit because its Playwright mobile driver does not support the
required touch injection. The equivalent Chromium touch cases passed.
Portrait and landscape screenshots were visually inspected.

Reproduce the focused browser run with:

```sh
npx playwright test tests/e2e/explorer-scroll-details.spec.mjs tests/e2e/globe-drag.spec.mjs tests/e2e/country-card.spec.mjs --workers=1
```

## Human test: ready to run with 3–5 participants

Recruit people who did not help build the interface. Include the person who
reported the original difficulty if possible, but also include new users. Use
their usual phones and record device, browser, and orientation. Do not show the
controls or explain where information is located beforehand.

### Moderator script

1. Say: “Explore a place you are interested in. Find something about it that you
   did not already know, then return to exploring the globe.”
2. Let the participant work. Ask them to describe what they are thinking; avoid
   mentioning scrolling, details, expansion, or the return control.
3. If they finish, say: “Find the last information shown for that place.” Then ask
   them to continue exploring a different place.
4. Repeat briefly in the other phone orientation. Note whether prior exposure
   changes their behavior; do not treat the second attempt as first-use evidence.
5. Ask: “Where did you expect more information?” “What did you expect each
   control to do?” “Was there a point where scrolling behaved unexpectedly?”

If help is needed, record the obstacle and exact help before assisting. Stop a
frustrating task rather than coaching repeatedly. Capture screens or recordings
only with the participant's consent.

### Observation scorecard

| Participant | Device / browser / first orientation | Found extra content unaided? | Time to extra content | Reached final section? | Returned to globe unaided? | Scroll stalls / wrong turns / assistance |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Pending | Pending | Pending | Pending | Pending | Pending |
| 2 | Pending | Pending | Pending | Pending | Pending | Pending |
| 3 | Pending | Pending | Pending | Pending | Pending | Pending |
| 4 (optional) | Pending | Pending | Pending | Pending | Pending | Pending |
| 5 (optional) | Pending | Pending | Pending | Pending | Pending | Pending |

### Proposed decision rules

- A participant passes the core task when they discover extra information,
  reach the final section, and return to the map without help.
- Aim for at least 4 of 5 participants, or all 3 if only 3 participate, to pass.
  This is a practical design gate, not a statistical estimate of all users.
- Any repeatable scroll trap blocks acceptance regardless of the completion count.
- If two participants hesitate between the entry and disclosure controls, revise
  their hierarchy or labels before changing the whole navigation model.
- Record whether users notice existing capital, language, and population facts
  but miss additional content; that distinguishes a disclosure issue from a
  general information-navigation issue.

Status: reference review and local prototype prepared. Human sessions and their
results remain pending; do not replace these entries with simulated participants.
