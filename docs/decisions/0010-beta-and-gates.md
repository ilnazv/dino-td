# 10. Unfinished work is only in the beta

Date: 2026-12-28. Status: accepted.

## Context

Every merge to `main` publishes the game. Four new worlds are built in many small pull requests, and until the last one of a
world is merged, players would find a world with a few levels, rough numbers and no boss. Long branches that wait for the end
would be hard to merge.

## Decision

- Work is still merged in small steps, but players do not get it before the user releases it.
- The build has the game twice, from the same files: at `/` for players, and at `/beta/` with everything in `main`.
- `src/gates.ts` has a gate for each world, and for any other chunk of work that players would notice before it is ready. A gate
  says `beta` or `released`. Without a gate, a world is closed.
- Only the user decides that a gate opens. That is a pull request of its own, which changes one word.
- The jungle and the Great River are released, as they were public before.

## Consequences

- A world opens at once and complete. If the world before it is closed, it stays closed too, as the road leads through it.
- The beta keeps its own progress. Every world and level is open there, so that anything can be tried at once.
- What is not released can still be found by someone who looks for it, as the code and the address are public.
- A bug fix, or a change to the game that is finished in one pull request, needs no gate.
- The browser tests have to look at both versions.
