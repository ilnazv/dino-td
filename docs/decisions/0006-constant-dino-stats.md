# 6. Dinos have the same stats everywhere

Date: 2026-12-26. Status: accepted.

## Context

Levels used to change their dinos: later waves had more health, up to six times as much, and each level paid its own
reward for a dino. That made levels easy to balance, but a player could not learn what a dino can take, as a compy in
one wave was not the same as a compy in the next.

## Decision

- Each kind of dino has one definition in `src/data/enemies.ts`. Its health, speed, armor, reward and lives lost are the
  same in every wave of every level.
- Levels differ only in their map, in which dinos come, how many and how close together, and in the money at the start
  and for each wave.
- A test in `tests/unit/data.test.ts` fails if a level uses a dino that is not exactly one of those definitions.
- Something tougher is a new kind of dino, with its own name and look.

## Consequences

- What a player learns about a dino stays true.
- Changing a dino's stats changes every level, so all of them have to be balanced again.
- The last levels are hard because of big herds and little money. More dinos also pay more, so a dino pays very little.
- `npm run balance -- suggest` changes only money and how many dinos come. `npm run balance -- raptor.health=60` changes a
  dino on every level at once.
