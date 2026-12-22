# 1. Use Three.js for the 2.5D look

Date: 2026-12-22. Status: accepted.

## Context

The game needs a 2.5D look in the browser. The main options were 2D isometric sprites, using Phaser,
or a real 3D scene seen from a fixed angle, using Three.js.

## Decision

Use Three.js with an orthographic camera at a fixed, tilted angle.

## Consequences

- Depth, lighting and shadows come from the 3D scene instead of being drawn by hand.
- One model works from every direction, and simple shapes can stand in until there is art.
- Three.js is not a game engine, so we write our own loop, input and, later, sound handling.
- Hand-drawn or pixel art would be a poor fit. Wanting that is a reason to revisit this.
