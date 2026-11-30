# PR Detective

A code-review awareness game: inspect each pull request, decide whether it is safe to merge, and read the explanation. All examples are training scenarios; `.example` endpoints are fictional.

Each game includes the full set of 22 cases in shuffled order. The original 16 remain, alongside six sourced Composer, Laravel, pip, and uv examples. When the bank grows, active saved games keep their current case and existing order, with missing cases appended. Completed games keep their historical result; replay includes the full current set.

## Development

Use the existing Vite+ toolchain. Install dependencies only with the repository owner's permission.

```sh
vp dev
vp check
vp test --run
vp run build
```

## Source structure

- `src/app`: application composition, actor ownership, and lazy loading.
- `src/components`: shared header, sound control, avatar, and footer.
- `src/features/game`: XState machine, snapshot persistence, game screens, code diffs, audio, and training data.
- `src/features/leaderboard`: Firebase adapter, React Query queries and optimistic mutations, player-name validation, and standings UI.
- `src/lib`: browser focus utilities and Firebase configuration.
- `src/styles`: shared styles. Feature styles and tests live with their features.

`@xstate/react` owns the game actor. Its persisted snapshot is saved to local storage after every transition, including the initial shuffle. Reloading resumes the same case and phase. Restoration checks the save format and case IDs, uses current case content, and reconstructs scores from decisions. Invalid or unavailable storage falls back to a playable fresh game. Replay replaces the saved run.

React Query owns leaderboard requests and score submissions. Pending scores appear optimistically; failed submissions restore the previous standings. Scores are saved only after a player explicitly enters a nickname and submits the form. Each game gets its own persistent ID and, on submission, a separate anonymous Firebase identity. Refreshes and retries reuse that game's identity to avoid duplicate entries. Play again starts a separate game with a blank nickname, suitable for shared devices; repeated nicknames are allowed. Results code, including Firebase, loads separately from the game.

The restart control appears beside sound from the second case onward and asks for confirmation. On results, the logo also starts another game. A separate XState actor watches interaction: after five idle minutes it opens a native modal with a 30-second countdown. Only “I'm here” cancels the automatic restart. Timers use wall-clock deadlines so a suspended tab cannot stretch the countdown indefinitely. An idle restart never submits a score.

## Adding cases

Edit `src/features/game/data/levels.json` and add an object to its `levels` array. The adjacent JSON Schema provides editor validation and field descriptions. `levels.ts` only supplies the game's TypeScript types and exports the JSON data.

- Give each case a unique, stable `id`; saved games use it to find the case again.
- `fake: true` means **Request changes** is correct; `false` means **LGTM** is correct.
- Each file has a `path` and `lines`. A line's `kind` is `"+"`, `"-"`, or `" "` for added, removed, or unchanged code.
- Store the exact code in `text`. JSON escapes such as `\\u000a` represent literal source-code escapes; do not normalize unusual whitespace or Unicode in the concealment cases.
- Set `tell: true` on clues to highlight after the decision. Add `explanation` and an optional `source` with `label` and HTTPS `url`.

Run `vp check` and `vp test --run` after editing. The tests check all case data, IDs, diff markers, and the existing whitespace/Unicode tricks. There is no executable fixture code in the case bank; code snippets are displayed as text.

When adding or removing cases, update the maximum score in `firestore.rules` to match the total case count and publish those rules in Firebase. A test checks that the local limit matches the bank.

## Leaderboard limits

The browser calculates scores, so rankings are for casual play. Trusted rankings require server-side game sessions and score validation; Firestore field validation cannot establish that a player actually completed a game.

The existing Firestore schema requires a `best` field. The adapter writes a constant `0` for compatibility with deployed rules; the game does not track streaks. Historical entries remain readable. Local rules are in `firestore.rules`; changing that file does not deploy it.

The local rules allow scores up to 22, matching the full case bank. Publish this updated limit in Firebase to accept scores above the previous limit of 16. Writes use `users/{auth.uid}` as required by the rules. Existing entries need no migration.

## Validation

Unit tests cover game transitions, duplicate decisions, persistence and save compatibility, JSON case data, inactivity deadlines and cancellation, scenario content, audio failure, player names, explicit per-game submissions, retry deduplication, shared-device identity separation, malformed leaderboard data, and optimistic submission rollback.

Browser checks use isolated contexts, without modifying an existing player save or submitting production scores. They cover a complete run, refresh before answering and during reveal, restored results, replay, autofocus, keyboard navigation, mobile diff geometry, tab overflow, and delayed results loading. Controlled-clock checks cover restart confirmation, the first-case restriction, the idle countdown, presence confirmation, and automatic restart.

The production build still reports upstream Primer custom-media warnings and a large Firebase results chunk. The full Primer theme stylesheet is also a remaining payload optimization opportunity.
