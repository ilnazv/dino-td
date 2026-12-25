# 5. Make sound in code

Date: 2026-12-25. Status: accepted.

## Context

The game needs music and sound effects. Models are already built in code, not loaded from files. The tunes are
mostly written by an AI, which can read text and numbers but cannot hear.

## Decision

- Tunes are text in `src/data/tunes.ts`: a grid of notes for each instrument.
- Instruments are plain TypeScript in `src/audio/` that calculates the sound wave, not Web Audio nodes, sound files
  or a library.
- `npm run tune` describes a tune in numbers, lists what is likely to sound wrong and writes sound files, so that a
  person can judge the rest.

## Consequences

- The command, the tests and the game use the same code, so what was checked is what the player hears.
- The same tune gives the same samples every time, and a tune can be reviewed in a pull request.
- Nothing has to be downloaded, but the game has to calculate its music before it can play it.
- Instruments sound simple and toy-like. Recorded ones would need files, and a new decision.
- No problems found does not mean that a tune is good. A person listens before it goes into the game.
