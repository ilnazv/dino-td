# 3. Build the interface with plain HTML and CSS

Date: 2026-12-22. Status: accepted.

## Context

The game needs a status bar, buttons and menus. They could be drawn inside the 3D scene, built with a
UI framework, or written as plain HTML over the canvas.

## Decision

Use plain HTML and CSS over the canvas, with no UI framework.

## Consequences

- Text stays sharp, and buttons work with the keyboard and with browser tests.
- There is no framework to learn or keep up to date.
- We update the page by hand. If menus become complex, a small framework may be worth a new decision.
- Labels that follow objects in the scene will need their positions worked out each frame.
