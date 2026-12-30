# Dino TD

A browser tower defense game with a 2.5D look: a real 3D scene seen by a fixed, tilted camera.
TypeScript, Vite and Three.js, with an HTML overlay for the interface.

Codex reads this file directly. Claude Code imports it from `CLAUDE.md`. Keep shared rules here.
Do not read `.env` or `.env.*` files.

## Commands

- `npm run dev`: play locally; `/beta/` has the work that is not released, `/playground.html` shows single models,
  `/?renderer=2d` plays with the rules drawn flat
- `npm run check`: types, lint and unit tests
- `npm run test:e2e`: build the game and test it in Chromium
- `npm run balance`: simulate whole games and show which building plans win and how much of the money they need;
  `npm run balance -- spear.damage=12` shows the results before and after changing numbers, and adding
  `level=spiral` shows one level. It remembers results and plays only what changed.
  `npm run balance -- suggest level=spiral` looks for better money and waves, and prints them to copy
- `npm run tune`: describe the tunes in numbers, list what is likely to sound wrong and write them to `tunes/` as
  sound files; `npm run tune -- level` takes only that one, and `effects` the sound effects
- `npm run record-games`: record the fixed test games again, only when the rules are meant to change
- `npm run in-turn -- <script>`: run a heavy Node script of your own when no other session runs one
- `npm run format`: fix formatting and safe lint issues

## Working in parallel

- Give each parallel session its own worktree. Use the worktree provided by your tool or create one
  with `git worktree add -b <branch> ../dino-td-<name> origin/main`. Run `npm ci` in each new worktree.
- Give each worktree its own port for browser tests, by setting `E2E_PORT` to 4181, 4182 and so on.
- Heavy work takes turns: only one session on the computer runs tests, browser tests or balancing at a time.
  `npm test`, `check`, `test:e2e`, `balance` and `record-games` wait for their turn by themselves and say for whom.
  - Run them in the background, as waiting can take longer than a command may. Do not stop them for waiting,
    do not start a second copy, and do not go around them with `npx vitest run` or `npx playwright test`.
  - Start your own heavy scripts, such as many simulated games, with `npm run in-turn -- <script> [arguments]`.
  - No turn is needed for one or two quick test files (`npx vitest run tests/unit/path.test.ts`), types, lint, `dev`
    or `tune`.
  - Do not run two heavy commands of your own at the same time either. Keep each turn short: run only what you need.
  - Keep the worktree on the same branch while a command waits or runs. Stop its dev server before `npm run test:e2e`.
- Say in the roadmap or the pull request what you are building, so two sessions do not build the same thing.
- Merge only when the user asks. When the pushed commit has the latest `origin/main` merged in and has passed the local
  checks it needs (see "Local checks"), run `gh pr merge <number> --auto --squash --match-head-commit <commit>`.
  GitHub then merges by itself once its check `pr-ready` passes.
- After merging, wait in the background for CI on `main` before the next merge. If it fails or is cancelled,
  tell the user and fix it. After publication check both the game and the beta.
- Start new branches from `origin/main`. When another pull request is merged first, merge `origin/main` into
  your branch and run the local checks it needs again.
- If a branch builds on a pull request that was squash-merged, start from the new `origin/main` and cherry-pick only
  the follow-up commits. Check `git diff origin/main --stat` for unrelated changes and missing files.

## Code map

| Folder            | Holds                                          | May import                      |
| ----------------- | ---------------------------------------------- | ------------------------------- |
| `src/sim/`        | Game rules and state                           | `sim`, `data`                   |
| `src/data/`       | Maps, enemies, towers, waves and tunes as data | `sim` and `audio` types         |
| `src/audio/`      | Calculating the sound of tunes and effects     | `sim`                           |
| `src/sound/`      | Playing tunes and effects in the browser       | `audio`, `sim`                  |
| `src/render/`     | Three.js drawing                               | `sim`                           |
| `src/render2d/`   | Flat 2D drawing of the rules, development only | `sim`, the `Renderer` interface |
| `src/input/`      | Mouse and keyboard                             | nothing                         |
| `src/ui/`         | HTML overlay                                   | `sim`                           |
| `src/playground/` | Page for looking at models, published too      | everything                      |
| `src/gates.ts`    | Which work is released, and which only in beta | `sim` types                     |
| `src/progress.ts` | Which levels are won, kept in the browser      | `sim`                           |
| `src/main.ts`     | Wires it together and runs the loop            | everything                      |

## Rules

- `sim/`, `data/` and `audio/` never use Three.js, the browser, real time or `Math.random`. Use `world.rng`.
- Code outside `sim/` reads the world but changes it only through `applyCommand` and `stepWorld`, which
  `GameSession` wraps for playing a game. `render/` and `ui/` never change it.
- Put balance numbers in `data/`, not in logic.
- Do not balance after every change, as it takes long. Give new things rough numbers with which `npm run check` passes,
  and say in the roadmap that they are not balanced. Run `npm run balance` once, when all planned tasks of the session are done.
- A dino has the same stats in every wave and level, its reward included. Balance levels with how many dinos come, how
  close together, and money, never by changing a dino for one of them (`docs/decisions/0006-constant-dino-stats.md`).
- New worlds and any other work in progress must not be available to players, only at `/beta/`
  (`docs/decisions/0010-beta-and-gates.md`):
  - Every world has a gate of its own in `src/gates.ts`, and so has every other chunk of work that players would notice before it is
    ready. New gates start as `beta`, before or together with the first pull request that needs them.
  - Change a gate to `released` only when the user says so, in a pull request of its own.
  - Look at such work, and link to it in pull requests, at `/beta/`. Prove in the browser tests that `/` does not have it.
- A new game rule needs a unit test in `tests/unit/`.
- Ask before adding a runtime dependency.

## New levels

- Read `docs/plans/new-worlds.md`, `docs/plans/story.md` and the world's plan. Keep later story hints out of names, art and text.
- In `scripts/balance/targets.ts`, add the level to `targets` and `tooLittle`. Keep it in `notBalancedYet` until balanced.
- Add its mix to `src/render/themes/jungle/mapDetails.ts` and its landmark to the world's `landmarks.ts`.
- Add its ford count in `tests/unit/river.test.ts`. Extend both ends of a river more than 25 tiles beyond the map
  (see `tests/unit/water.test.ts`).
- Look at the whole map page at 800 × 600. Adding a place can move other names over each other, water or lava.
  Check wider fonts with `expectRoomForPlaces`. Show a wave with dinos in the pull request.

## Browser tests

- On Windows, set `CI=1` to reproduce runs without the graphics card. Retry a timeout before assuming the game is broken.
- To skip intros when testing a level, use `page.emulateMedia({ reducedMotion: 'reduce' })`.
- When counting sounds, advance game time with `page.clock` and wait for the audio clock too. See
  `tests/e2e/ice.spec.ts` and the gaps for each effect in `src/sound/crowd.ts`.
- Keep the stand-in for `src/sim/stats.ts` in `tests/e2e/renderer.spec.ts` in sync with the exports it needs.

## Variants

When the user asks for several variants of anything (dinos, towers, maps, sounds, tunes, any other asset), keep
the ones that are not chosen, so that they can be used later without paying to make them again.

- Before making a new asset, look in `docs/variants.md` for one to use or adapt.
- Make variants on a branch `prototype/<topic>`. Once the user has chosen, commit all of them there, in a state that
  runs, and push the branch. Never delete it, and do not merge it.
- Only what is chosen goes into the game's pull request. Looks that the Playground can show may go in as well.
- In that same pull request, add the others to `docs/variants.md`: name, branch, file, and the page that shows them.

## Local checks

What to run on your computer before merging depends on what the pull request changes compared with `origin/main`:

| Changes                                                                 | Run locally                                |
| ----------------------------------------------------------------------- | ------------------------------------------ |
| Only docs, `.claude/`, `.agents/`, `.codex/` or `.github/`              | Nothing: the checks on GitHub are enough   |
| Also `scripts/` or `tests/unit/`                                        | Types, lint and the unit tests it concerns |
| Anything else, such as `src/`, `tests/e2e/`, packages or build settings | `npm run check` and `npm run test:e2e`     |

When in doubt, use the lower row. GitHub runs types, lint and all unit tests on every pull request, but the browser tests
only after merging.

## Done means

1. The local checks that the change needs have passed.
2. For changes to rendering, input or UI: you have looked at the game running.
3. Docs that the change made untrue are updated in the same commit.

## Pull requests

- Keep each PR small: one behavior that a reviewer can check in a few minutes. Aim for under 600
  changed lines, not counting tests, docs and lock files.
- Before starting a task that will not fit, split it into PRs in `docs/roadmap.md`, each with
  acceptance criteria, and get the split approved.
- Acceptance criteria are things a person can see in the game or a test can prove, not descriptions
  of code.
- Each PR leaves the game working and does not mix in unrelated changes. Note those for later.
- Build one PR at a time. If the work outgrows its PR, stop and propose a new split.
- Fill in `.github/pull_request_template.md`, with steps to check each criterion.
- When a PR changes what a person sees, new levels included, its description must show it: a few
  screenshots, or a GIF if it moves. It is not ready to merge without them. Upload them with
  `gh pr create --attach <file>` or `gh pr edit --attach <file>`, and do not commit them.
- On a pull request GitHub runs only `npm run check`, so say in the description that the browser tests passed
  locally, or why they were not needed. After a merge it also runs the browser tests, then publishes. It skips both when only docs,
  `.claude/`, `.agents/`, `.codex/`, `scripts/` or unit tests changed; the list is in `.github/workflows/ci.yml`.

## Docs

- `docs/game-design.md`: what the game is. Read before adding or changing gameplay.
- `docs/architecture.md`: how the code works now. Read before structural changes.
- `docs/roadmap.md`: what is done, and the next PRs with their acceptance criteria.
- `docs/variants.md`: looks, sounds and other assets that were made but not chosen. Read before making new ones.
- `docs/decisions/`: why things are the way they are. Do not reverse a decision without asking; add
  a new record that replaces the old one.

## Skills

Claude Code discovers skills in `.claude/skills/` and Codex in `.agents/skills/`. Keep one recipe and
one set of scripts per skill. The other tool's entry should point to the recipe. Write a recipe only
after doing the task for real, so it describes steps that work.
