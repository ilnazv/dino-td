# Dino TD

A browser tower defense game with a 2.5D look: a real 3D scene seen by a fixed, tilted camera.
TypeScript, Vite and Three.js, with an HTML overlay for the interface.

## Commands

- `npm run dev`: play locally
- `npm run check`: types, lint and unit tests
- `npm run test:e2e`: build the game and test it in Chromium
- `npm run format`: fix formatting and safe lint issues

## Code map

| Folder        | Holds                                          | May import    |
| ------------- | ---------------------------------------------- | ------------- |
| `src/sim/`    | Game rules and state                           | `sim`, `data` |
| `src/data/`   | Maps, enemies, towers and waves, as plain data | `sim` types   |
| `src/render/` | Three.js drawing                               | `sim`         |
| `src/input/`  | Mouse and keyboard                             | nothing       |
| `src/ui/`     | HTML overlay                                   | `sim`         |
| `src/main.ts` | Wires it together and runs the loop            | everything    |

## Rules

- `sim/` and `data/` never use Three.js, the browser, real time or `Math.random`. Use `world.rng`.
- Code outside `sim/` reads the world but changes it only through `applyCommand` and `stepWorld`.
- Put balance numbers in `data/`, not in logic.
- A new game rule needs a unit test in `tests/unit/`.
- Ask before adding a runtime dependency.

## Done means

1. `npm run check` passes.
2. For changes to rendering, input or UI: `npm run test:e2e` passes, and you have looked at the game
   running.
3. Docs that the change made untrue are updated in the same commit.

## Docs

- `docs/game-design.md`: what the game is. Read before adding or changing gameplay.
- `docs/architecture.md`: how the code works now. Read before structural changes.
- `docs/roadmap.md`: what is done and what is next.
- `docs/decisions/`: why things are the way they are. Do not reverse a decision without asking; add
  a new record that replaces the old one.

## Skills

Recipes for repeated tasks live in `.claude/skills/<name>/SKILL.md`. Write one only after doing the
task for real, so it describes steps that work.
