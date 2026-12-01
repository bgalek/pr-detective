# LGTM Game

Would you merge this pull request?

LGTM Game is a code-review awareness game. Read a contributor’s description, inspect the diff, and decide whether the change belongs in the codebase. A routine fix might hide a security risk. An unfamiliar change might be perfectly reasonable.

**[Play LGTM Game](https://pr.ananasy.it)**

## How to play

1. Read the pull request and inspect its changed files.
2. Choose **Looks Good To Me!** to approve it or **Request changes** to flag a risk.
3. Read the explanation and take another look at the highlighted clues.
4. Finish your review to see your score and revisit the decisions you missed.

Each game randomly selects 10 challenges from the 22-case bank.

## What you’ll practice

The game draws on the kinds of changes reviewers encounter in application code, dependency updates, build scripts, and CI workflows. Scenarios span JavaScript, TypeScript, Java, PHP, and Python, including tools such as Composer, Laravel, pip, and uv.

You’ll practice following a change beyond its description, checking what new code can access, and deciding whether its behavior matches its stated purpose. Safe changes are mixed in, so careful approval matters too.

The pull requests are fictional training scenarios informed by security research and real attack techniques. Research links accompany relevant explanations. Any `.example` endpoints are fictional.

## Play together

Use LGTM Game for a team review exercise, a workshop, or a challenge at a shared tablet. Compare decisions and discuss which clues changed your mind.

Refreshing keeps your place. **Play again** starts a fresh game for the next player. If a game is left inactive, a warning gives the player a chance to keep their progress before it restarts.

## Suggest a challenge

Have an idea for a convincing pull request? Contributions are welcome. Include a plausible description and diff, explain the correct decision, and link to reliable sources where possible. Scenarios live in [levels.json](src/features/game/data/levels.json).

## Run locally

With [Vite+](https://viteplus.dev/) and the project dependencies installed:

```sh
vp dev
```

To check changes:

```sh
vp check
vp test --run
vp run build
```
