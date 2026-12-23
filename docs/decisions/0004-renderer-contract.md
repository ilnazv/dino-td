# 4. Draw through a small renderer interface

Date: 2026-12-23. Status: accepted.

Adds to [0001](0001-threejs-for-2-5d.md) and [0002](0002-separate-simulation.md).

## Context

More than one renderer is planned, with other looks, and one of them without Three.js. Games will also
run without being drawn.

## Decision

- The game uses its renderer only through `Renderer` in `src/render/renderer.ts`, which has no Three.js
  in it.
- Each renderer creates its own canvas inside an element it is given, and `dispose` removes it. A canvas
  that once drew with WebGL cannot draw in 2D, so renderers cannot share one.
- Code outside the simulation sees the world as a deeply read-only `WorldView`.
- A unit test enforces which folders may import which.

## Consequences

- A new renderer needs no change to the simulation, the input or the interface.
- Only `main.ts` chooses the renderer.
- What a renderer asks the simulation must accept a `WorldView`.
- Shutting down frees what is on the graphics card. Materials shared between views that were not in the
  scene at that moment still refer to the old, emptied Three.js renderer, which stays in memory.
