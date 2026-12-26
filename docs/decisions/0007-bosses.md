# 7. A boss ends every map of levels

Date: 2026-12-26. Status: accepted.

Adds to [0006](0006-constant-dino-stats.md).

## Context

The last level of a map should be a finale. Until now its last wave was only the biggest one, with more of the dinos
that the player already knew.

## Decision

- Every map of levels, such as the jungle, has a boss of its own.
- It comes only in the last wave of the last level of its map, and is not seen in a level before that.
- A boss is big and slow and has two skills that change how the player has to fight. More health alone is not enough.
- A boss that gets through costs 10 lives, so a player who has lost fewer than 10 can survive it.
- The boss makes the last level harder than it was. The level's other waves are not made easier to make up for it.
- A boss is a kind of dino like any other: one definition in `src/data/enemies.ts`, and the same stats always.

## Consequences

- A new map is not finished without a boss, with its own look and skills.
- The share of games that players should win on the last level goes down.
- What a skill does to a dino for a while, such as making it faster, is part of the game's state, as tar is. The dino's
  stats stay the same.
