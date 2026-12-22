# 2. Keep game rules separate from graphics

Date: 2026-12-22. Status: accepted.

## Context

Much of this code is written with AI. Changes need a fast, reliable way to be checked, and game rules
tangled up with graphics can only be tested by playing.

## Decision

`src/sim/` and `src/data/` hold all game rules and never use Three.js or the browser. The simulation
runs in fixed steps with seeded randomness, and changes only through commands and steps.

## Consequences

- Unit tests can play whole games in milliseconds with repeatable results.
- Balance can be checked by script.
- The renderer has to match its models to simulation state and blend between steps.
- A type-check without browser types and a unit test enforce the boundary.
