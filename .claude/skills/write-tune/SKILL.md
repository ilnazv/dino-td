---

name: write-tune
description: Write or change music for the game with `npm run tune`. Use when someone asks for a new tune, another style, or a change to how the music sounds.
---

# Write a tune

You cannot hear the result, so the report checks what can be measured and a person decides the rest.

## 1. Compose

Tunes are in `src/data/tunes.ts`, and `src/audio/tune.ts` explains the signs. What worked:

- Eight bars, in which the melody comes back changed: forms such as ABACDEDF, not AAAA.
- Pentatonic scales, in which nothing clashes. `major` and `minor` need more rounds of fixing.
- Write down a chord for each bar first, and give the bass and the slow notes only tones of that chord.
- The melody in the kalimba or flute, one octave above the rest, and at most one busy part in each mood.
- Parts from `calm` must make a tune by themselves. `wave` adds drums, `danger` the horn.
- A tune that is played `once`, such as for winning, needs an empty bar at the end in which it rings out.
- The tempo makes the most difference: 76 is calm, 116 drives, 126 bounces.

For a choice, write three that differ in tempo, scale and lead instrument, not in details. Write them on a
branch `prototype/<topic>`, because every tune in the file gets into the game. Once one is picked, keep the others as
"Variants" in `CLAUDE.md` says.

## 2. Check

Run `npm run tune -- <id>` until it finds no problems. It takes a few seconds.

- Too loud: turn down the drums first, as they make the peaks.
- Clash: the time is where the later note starts. Often the earlier one still rings, so change that one.
- Hard to hear: raise its `volume`, or turn down the part that it is compared with.

If every tune has the same problem with an instrument, change its loudness in `src/audio/instruments.ts` instead.

## 3. Let a person listen

Send the files from `tunes/` and say in a few words how each is meant to feel. To show how the parts join in, put the
moods one after the other into one file: they are all 16-bit mono at 48000 Hz, so join what follows the header of 44
bytes, and correct the two sizes at bytes 4 and 40. Do not say that a tune sounds good: you have not heard it.
