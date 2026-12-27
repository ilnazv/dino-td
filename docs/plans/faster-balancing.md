# Plan: faster balancing

**Status:** proposed on 2026-12-27. The steps F1 to F6 are in [roadmap.md](../roadmap.md).

Balancing all ten levels for the pairs of upgrades took about 25 rounds of guessing numbers, waiting and guessing again.
`npm run balance -- branches taught`, which shows whether levels teach their upgrades, takes about half an hour on a processor
with 6 cores. The goal is 1 to 2 minutes for it, and a search that does most of the guessing by itself.

## Where the time goes

Measured on Spiral while the computer was busy, so the proportions say more than the seconds:

| Player      | Steps for each game | Processor time for each game |
| ----------- | ------------------- | ---------------------------- |
| Casual      | 29,000              | 0.2 s                        |
| Experienced | 34,000              | 0.6 s                        |
| Expert      | 488,000             | 3.3 s                        |

- **88% of the expert's time goes into trying ideas:** before each wave it plays up to two waves ahead with each of them.
- **The check of what levels teach is nearly all expert games.**
- **The experienced player thinks more than it plays.** Its games have about as many steps as those of the casual one, and take three
  times as long.

## The expert goes

The expert has the same targets as the experienced player, 95 to 100% on every level, so it says little that the other does not.
What only it does is the check of what levels teach. The experienced player can do that in about a 25th of the time. Tried on
the levels of 2026-12-27 with 12 games for each step, it mostly agrees with the expert, but not everywhere. The numbers are steps beaten:

| Level      | Upgrade       | Expert: without, with | Experienced: without, with |
| ---------- | ------------- | --------------------- | -------------------------- |
| Waterhole  | Poison spears | 7.8, 9.1              | 8.5, 7.9                   |
| Switchback | Hunting pair  | 9.3, 9.8              | 9.4, 9.2                   |
| Crossing   | Bone ballista | 5.6, 5.8              | 3.8, 2.9                   |
| Serpent    | Tar idol      | 5.5, 5.9              | 5.3, 5.1                   |

For a second upgrade, "without" means with its first one only. The experienced player buys what the estimate in `forecast.ts` likes, so
where it misjudges an upgrade, the upgrade looks useless. F1 has to look into these four before the expert is removed.

## Ideas

The gains are estimates, apart from the first.

| Steps  | Idea                                                                   | Gain                             |
| ------ | ---------------------------------------------------------------------- | -------------------------------- |
| F1     | The experienced player does the expert's work                          | About 25 times, measured         |
| F2     | Measure how close games are, and not only who wins                     | 3 to 5 times fewer games         |
| F3, F4 | `suggest` also looks at what a level teaches, and changes single waves | Replaces most rounds of guessing |
| F5, F6 | Less thinking for the experienced player, and faster rules             | 2 to 4 times                     |

## Limits

- Faster must not mean less reliable. Each step compares its results with those from before.
- The rules stay in one place, `src/sim/`, and the recorded games stay the same.
- No new runtime dependency.
- It must not make the computer busier. One heavy command at a time still has its turn.

## Not now

- **WebGPU.** The rules would exist twice, and every new dino or tower would have to be written for both. It counts with 32 bits
  and the game with 64, so games would not go exactly the same. What the players think would stay on the processor, or be written
  twice as well. It is worth another look when millions of games are needed.
- **WebAssembly.** It also means a second copy of the rules, so F5 and F6 come first.
- **Many cores in the cloud.** All games are independent, so this helps nearly as much as there are cores, without changing the
  rules. It may cost money, and F1 may make it needless.
