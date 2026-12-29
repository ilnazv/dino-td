# Plan: faster balancing

**Status:** F1, F3 and F4 are built, and F2 is dropped. The steps F1 to F6 are in [roadmap.md](../roadmap.md).

Balancing all ten levels for the pairs of upgrades took about 25 rounds of guessing numbers, waiting and guessing again.
`npm run balance -- branches taught`, which shows whether levels teach their upgrades, took about half an hour on a processor
with 6 cores. The goal was 1 to 2 minutes for it, which F1 reached, and a search that does most of the guessing by itself.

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

## The expert went

The expert had the same targets as the experienced player, 95 to 100% on every level, so it said little that the other did not.
What only it did was the check of what levels teach. The experienced player does that in one and a half minutes instead of half an hour.

Before it was removed, both checked all levels on 2026-12-28, the expert with 6 games for each step. The experienced player had misjudged two
things, which its estimate in `forecast.ts` now knows:

- Poison from several towers does not add up. It had bought far too many Poison spears.
- A dino that charges is fast, and tar does not slow it. With only the first fix, it bought Poison spears on Waterhole too late.

These are the steps beaten with only the upgrades named. For a second upgrade, "without" means with its first one:

| Level      | Upgrade         | Expert: without, with | Experienced: without, with | Agree |
| ---------- | --------------- | --------------------- | -------------------------- | ----- |
| Horseshoe  | Net of stones   | 8.4, 12.1             | 9.6, 11.6                  | yes   |
| Horseshoe  | Tar pool        | 8.4, 8.8              | 9.6, 12.3                  | yes   |
| Switchback | Hunting pair    | 6.6, 6.8              | 8.8, 10.1                  | yes   |
| Switchback | Big boulder     | 6.6, 10.2             | 8.8, 10.0                  | yes   |
| Stampede   | Harpooner       | 5.2, 7.2              | 5.2, 7.0                   | yes   |
| Stampede   | Bitter brew     | 5.2, 12.2             | 5.2, 12.2                  | yes   |
| Waterhole  | Poison spears   | 8.3, 8.6              | 8.4, 8.8                   | yes   |
| Waterhole  | Boiling lava    | 8.3, 9.2              | 8.4, 9.6                   | yes   |
| Narrows    | Hunting party   | 6.8, 7.0              | 6.0, 7.0                   | yes   |
| Narrows    | Hornet nest     | 3.2, 7.3              | 3.0, 7.4                   | yes   |
| Loop       | Volcano         | 5.9, 5.9              | 5.5, 4.4                   | no    |
| Loop       | Twin rockslide  | 5.8, 5.9              | 5.5, 5.8                   | yes   |
| Serpent    | Queen's palm    | 9.6, 9.5              | 10.0, 10.2                 | yes   |
| Serpent    | Tar idol        | 6.3, 7.0              | 5.6, 6.8                   | yes   |
| Crossing   | Quake trebuchet | 3.7, 3.8              | 2.0, 4.3                   | no    |
| Crossing   | Bone ballista   | 2.5, 2.3              | 2.0, 1.9                   | yes   |
| Spiral     | Witch doctor    | 5.1, 6.6              | 5.2, 7.6                   | yes   |
| Spiral     | Frog rider      | 5.0, 5.0              | 5.3, 5.7                   | yes   |

Where they differ, the expert is right:

- **Volcano.** It is worth no less than Boiling lava. The experienced player saves 95 for it while waves pay about 20, and then stands there
  with six or seven towers.
- **Quake trebuchet.** It is hardly better than Big boulder. The experienced player rarely buys the boulder alone, so the trebuchet looks like more.

With all upgrades unlocked before, the expert beat far more steps, such as 13.7 instead of 8.3 on Crossing. The experienced player only
looks at the coming wave, and saves for dear upgrades. On Crossing, Bone ballista then seems to do harm (8.3 without, 2.8 with): the
level's hint makes it build a spear thrower for the ballista, it turns that one into a Hunting pair, and builds the next. So trust the rows
without earlier upgrades more. Two things were tried and dropped, as they helped on some levels and hurt on others: buying only what is in reach
after the next wave, and following each hint only once.

## Ideas

The gains are estimates, apart from the first.

| Steps  | Idea                                                                   | Gain                             |
| ------ | ---------------------------------------------------------------------- | -------------------------------- |
| F1     | The experienced player does the expert's work                          | About 20 times, measured         |
| F2     | Measure how close games are, and not only who wins                     | None, dropped after a test       |
| F3, F4 | `suggest` also looks at what a level teaches, and changes single waves | Replaces most rounds of guessing |
| F5, F6 | Less thinking for the experienced player, and faster rules             | 2 to 4 times                     |

## Why F2 was dropped

F2 was to estimate the share of games won within 5 points of 300 games, from at most 100. On 2026-12-28 four ways were tried on about
12,000 games of beginners and casual players on the ten levels of the jungle:

| 100 games each                                     | Typical error | Within 5 points |
| -------------------------------------------------- | ------------- | --------------- |
| Play the level as it is                            | 3.1 points    | 89%             |
| Play it with tougher and weaker dinos, fit a curve | 5.5 points    | 71%             |
| Judge by the lives left and the wave reached       | 8.1 points    | 60%             |
| The mean of the first and the third                | 4.8 points    | 73%             |

Nothing beats plain games. A game with other dinos says less about the level than one with its own, and how clearly a game is won means
something else on each level.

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
