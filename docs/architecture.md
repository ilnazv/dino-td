# Architecture

```text
mouse, keyboard ──> input ──> main ──commands──> sim <── data
                               │                  │
                               │            world (read only)
                               └──> render, ui <──┘
```

## Simulation

`src/sim/world.ts` holds the whole game state in a `World`. Two functions change it:

- `applyCommand(world, command)` carries out a player's request, such as pausing.
- `stepWorld(world)` advances the game by exactly 1/60 of a second.

Fixed steps and seeded randomness mean that the same seed and commands always give the same game.
Tests can play minutes of game time in milliseconds.

## Game loop

`src/main.ts` runs once per screen frame. It takes as many simulation steps as real time calls for,
then draws. A frame usually lands between two steps, so enemies keep their previous position and the
renderer blends the two. This keeps movement smooth at any refresh rate. Long gaps are capped at a
quarter of a second, so returning to a hidden tab does not fast-forward the game.

## Coordinates

The simulation uses grid positions, with tile centres on whole numbers. In the scene, grid `x` is
scene `x`, grid `y` is scene `z`, and the ground surface is at height 0.

## Rendering

`src/render/view.ts` owns the Three.js scene and an orthographic camera at a fixed angle. It matches
enemies to models by id, adding and removing models as enemies come and go. It also works out which
tile is under the mouse.

## What belongs outside the simulation

Camera position, hovered tile and selected tile do not affect the rules, so they stay in `main.ts`
and the view.

## What enforces this

- `tsconfig.sim.json` type-checks `sim/` and `data/` without any browser types.
- `tests/unit/boundaries.test.ts` rejects forbidden imports, real time and unseeded randomness.
