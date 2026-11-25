# Mobbin review: coverage wording, leaderboards, and nicknames

Reviewed 17 November 2026. This is a design and implementation brief, not a
launched leaderboard. No public score access or account behavior was changed.

Implementation follow-up: the local feature and database migration are now
prepared. See [leaderboard behavior, validation, and rollout](leaderboard.md).
The current-product section below records the state at the time of this review;
the migration has not been applied to a remote database.

## Current product

- Explorer covers countries, territories, and geographic regions. The 197-country
  count describes the quiz pool and country-learning progress.
- Personal scores and saved nickname profiles exist. Public rankings do not.
- Nicknames can be created and selected in the existing player chooser. Those
  device profiles are not an agreement to publish a name or score.
- The existing game-session path records Sprint and Practice sessions. Country
  Hunt's score is held in its controller and displayed in its summary, without
  being submitted through `GeoWarsDB.saveGameSession`.
- Public session reading was removed in
  `20260806000000_restrict_game_sessions_read.sql`; subsequent hardening retains
  owner-only session access. A new public ranking should use a deliberately
  limited API, rather than restoring raw session reads.

## Screens examined

Observations below come from the returned screen images. They show interface
patterns, not measured usability or the apps' underlying privacy implementations.

| Reference | Visible pattern | Use for EARTHLING |
| --- | --- | --- |
| [Apple Games: player profile](https://mobbin.com/screens/e5c28d51-7658-497d-8ec9-05dd19308673) | A focused profile editor with avatar, Nickname field, and confirmation control. | Make the chosen player name explicit and editable before public participation. |
| [Xbox: gamertag](https://mobbin.com/screens/1367c28b-bd60-4714-9824-6890d92f7454) | Gamertag field, suggested alternatives, and a sentence identifying the name as public. | Explain exactly which name other players will see; offer alternatives if a name is unavailable. |
| [PlayStation: online identity](https://mobbin.com/screens/ea6c53f5-3bd2-4d3e-8249-06cf8820908d) | Online ID is presented separately from personal-name fields, with suggestions. | Keep public identity separate from Google account or email identity. EARTHLING need not request personal-name fields. |
| [Swarm: leaderboard](https://mobbin.com/screens/a4cda0ce-7d23-4d76-9abb-da67f5eea782) | Current Week / Last Week switch and simple rows containing rank, player identity, and points. | Start with an easily scanned ranking and an explicit time period. |
| [Uxcel: learning leaderboard](https://mobbin.com/screens/778be332-5ece-430a-893c-283fa94b3d9f) | League name, time remaining, advancement rule, and ranked rows with points. | Make the scoring group and period clear. Leagues and promotion can wait until participation justifies them. |
| [TikTok: final ranking](https://mobbin.com/screens/89b3f540-2784-4578-a02b-67b7fc2798b2) | Ranking period, detailed point rules, a top-three presentation, and further rows. | Rules must be available, but the dense explanation and large podium are unnecessary for an initial geography-game board. |

## Decisions

### Coverage wording

Use **Countries, territories & regions** for broad Explorer descriptions.
Use **197 quiz countries** where describing the game pool. Keep the Explorer's
dynamic filtered counts and the country-learning denominator tied to their own
datasets. Do not replace every 197 with a larger number: the two counts describe
different activities. This recommendation follows the app's data model; Mobbin
does not establish geographic completeness.

### Personal scores and public rankings

Keep **Your scores** for the existing personal history. Use **Leaderboard** only
for an actual ranking of participating players. A signed-out player should be
able to view a public board; entering it should be a separate action.

Proposed board hierarchy:

1. Heading: Leaderboard.
2. Visible game mode, difficulty, and geographic pool identifying comparable runs.
3. Period switch: This week / All time, with an explicit weekly reset rule.
4. Rank / Nickname / Score rows. Highlight the current player's row with a text
   marker such as You, not color alone.
5. Show the current player's rank separately if outside the displayed top rows.
6. Small Rules action and the selected profile's public-nickname settings.

Use one best eligible result per participant for the selected period. Define tie
handling and weekly timezone before implementation; do not silently break ties
using a hidden metric. Never combine Practice totals, legacy imported totals,
timed quiz points, and Country Hunt's countries-found count on one scale.
Only offer modes that actually have an eligible score-recording implementation.

### Public nickname flow

Proposed first participation:

1. Player selects **Join leaderboard** after a supported competitive game or on
   the board. Browsing and private play remain possible without joining.
2. Show **Choose your public nickname**, prefilling a saved device nickname when
   one exists. Do not automatically publish a Google real name or email prefix.
3. Show **Other players will see this nickname and your ranked scores.**
4. Validate the nickname and provide a concrete, accessible error if unavailable
   or disallowed. Define normalization, length, and duplicate-name policy before
   claiming a nickname is available. The existing local profile allows duplicate
   names and is not a public-name availability service.
5. Preview a ranking row with the chosen nickname, game mode, and score.
6. Confirm **Join leaderboard**. Include an equally understandable **Not now**
   action that retains private progress.
7. If account linking is required, preserve the selected nickname through sign-in.
   Provide a settings route to edit it and leave public rankings later.

These are recommendations for the new public feature, not claims that the
reference apps all have this exact participation flow.

## Implementation scope before launch

- Add a public participation preference and public nickname separate from any
  automatic account display-name fallback. Decide whether renaming updates old
  ranking rows or only future entries, and explain the chosen behavior.
- Add a limited ranking read path returning only rank, public nickname, eligible
  score, comparison group, and the information needed to identify the current
  player's own row. Keep raw sessions and account details private.
- Establish score eligibility and server-side validation. The existing session
  storage is a foundation, not proof of a cheat-resistant public competition.
- If Country Hunt is included, add its completed-run persistence, rule/version
  identification, retry deduplication, and appropriate validation before its
  leaderboard UI. Check the backend mode constraints as part of that work.
- Cover unavailable nicknames, offline results, empty rankings, loading failures,
  linked accounts, renaming, leaving the board, and narrow phone layouts.
- Test with local fixtures; do not use production accounts or services in tests.

## Acceptance tasks for 3–5 participants

1. Find a personal best and explain whether other players can see it.
2. Find this week's ranking for the relevant game and explain its score unit.
3. Join with a chosen nickname and identify what information becomes public.
4. Decline joining and confirm the game result remains in personal history.
5. Change the public nickname, then find the participant's own ranking row.

Record unaided completion, time, mistaken assumptions about public visibility,
and confusion between modes or score units. Human sessions remain pending.

## Recommendation

Keep the clarified coverage wording and existing nickname chooser. Design a
simple, opt-in public board around the selected nickname, using Swarm's ranking
clarity and Apple Games/Xbox's identity-entry clarity as references. Build the
ranking data path and Country Hunt persistence as explicit feature work before
advertising a public leaderboard.
