# Economy-first details — November 18, 2026

The user prioritized Economy as the first section inside the optional place
details and asked for larger, easier-to-scan amounts. This supersedes the earlier
Economy-last ordering in the November 17 Explorer review.

Actual Mobbin screen previews reviewed:

| Reference | Observed pattern | Application |
| --- | --- | --- |
| [Wealthfront](https://mobbin.com/screens/876d54d9-16e7-4ab5-b6da-c2f99875b422) | A prominent, left-aligned account balance precedes smaller labeled figures. | Give annual salary a full-width row with the strongest numeric emphasis. |
| [Cleo AI](https://mobbin.com/screens/628a69b6-0842-482e-be0c-51c11601e104) | The balance dominates its card; its label has lower visual emphasis. | Keep economic labels smaller than the amounts, with clear spacing. |
| [Neo Financial](https://mobbin.com/screens/4abbfbc6-ac53-4cc4-866e-8bdc661d3039) | The current balance comes before secondary financial information. | Lead expanded country details with economic figures, then landmarks and facts. |

These are visual precedents, not controlled evidence of better discovery or a
universal rule for accordion design. They inform the hierarchy within the user's
requested ordering.

Implementation:

- Country disclosure label: “Economy, landmarks & facts.” Territory and continent
  labels continue to describe their available content.
- Economy is the first content section after the native summary in DOM and visual
  order. Landmark loading, failure, or expansion cannot move it.
- Salary uses a full-width card and 28–36 px value. Big Mac and Coke use paired
  cards with 24 px values. The price cards stack when the available width cannot
  accommodate two readable cards. Labels and year/currency metadata use 12 px text.
- Availability messages wrap naturally; secondary price-card messages use 16 px
  text. Values use tabular numerals. Cards can grow with their content.
- Existing canonical economic data, field labels, estimate prefixes, and territory
  exclusion remain. Landmark photos, neighbors, facts, and Back to globe follow.

Validation used the local built app with external services blocked. Typecheck,
production build, and all 238 unit tests passed. The broad Explorer/economics run
passed 36 browser checks; three unsupported WebKit swipe-injection cases were
skipped. After correcting narrow-card wrapping, all 10 focused responsive checks
passed on the final build. Portrait and landscape screenshots were inspected in
Chromium and WebKit, including 320×568, 390×844, and 844×390.

Cases include Chad's no-market status, Egypt's numeric prices, Switzerland's
larger salary, stable order during landmark requests/failures, and country-to-
territory switching. The final numeric checks require each amount to be fully
inside the viewport after the details action completes scrolling, with no
horizontal clipping or numeric line breaks. The canonical economics JSON was
confirmed unchanged.
