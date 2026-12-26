---

name: balance-game
description: Balance the levels, waves, money, dinos, towers or upgrades of the game. Use when someone says that a level is too hard or too easy, that there are too many dinos, or that a tower is too strong or too weak, and when a change to a dino, tower, map or wave means that the levels have to be balanced again.
---

# Balance the game

Read the limits and decisions first. They come from people who played the game, and the simulated players know nothing
about them: numbers can be on target while the game is no fun.

## Limits

**At most 60 dinos on the map at once.** It is counted as if nobody stopped them. The boss and the dinos that hatch from
her eggs do not count.

- It is `CROWD_LIMIT` in `scripts/balance/targets.ts`. `tests/unit/balance.test.ts` fails when a wave has more.
- Never go over it just to make a level harder. Use one of the other ways below.
- The limit is not hard. A level whose map or idea needs more dinos may have its own number in `crowdLimits`, with a
  comment that says why. Tell the user when you add one.
- It is about how many are there at once. A wave can have more dinos in all when they come over a longer time.

The other limits have tests too:

- A dino has the same stats in every wave of every level. Something tougher is a new kind of dino.
- Players win about as often as `targets` in `scripts/balance/targets.ts` says, within 15 points.
- One kind of tower never wins alone, and at least one mix always wins.
- The first four waves can be won without upgrades and without losing a life.
- No plan always wins with only the share of the money in `tooLittle`.
- On the levels for skilled players, four upgraded towers are not enough.

## Decisions so far

Do not reverse one without asking. Add new ones here, with the reason.

| Decision                                                                                  | Why                                                                             |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| At most 60 dinos at once, without the boss and her young                                  | A person played with up to 181 at once and found them too many                  |
| Levels get harder by money, spacing and which dinos come                                  | The number of dinos has a limit, and their stats never change ([decision 6][6]) |
| Money is tight from start to end. Waves pay, dinos pay little                             | Players should have to choose. More dinos must not mean much more money         |
| The first three levels are for everyone, Crossing and Spiral for skilled players          | Casual players should get far, and the end should be a challenge                |
| Each level is harder than the one before                                                  | The road through the map should feel like progress                              |
| An upgrade is clearly better than basic towers against some dinos, and never against all  | Otherwise there is nothing to choose, or only one good choice ([decision 8][8]) |
| An upgrade may be strong against several kinds of dino                                    | One kind each was too narrow                                                    |
| Basic towers stay the best for general use                                                | They must stay worth building when upgrades are unlocked                        |
| The tooltip names only dinos that a test proves an upgrade good against                   | Players trust it                                                                |
| A boss comes only in the last wave of a map. The waves before are not made easier for her | The last level should be a finale ([decision 7][7])                             |

[6]: ../../../docs/decisions/0006-constant-dino-stats.md
[7]: ../../../docs/decisions/0007-bosses.md
[8]: ../../../docs/decisions/0008-unlocking-upgrades.md

"Clearly better" means at most 80% of the money that the best basic towers need. An upgrade also has to be no better than
them against at least two kinds of dino. `tests/unit/oneJob.test.ts` proves both, for the spear thrower so far.

## Steps

1. Merge the latest `origin/main`, and see where things stand with `npm run balance`. One level is quicker:
   `npm run balance -- level=spiral`.
2. Settle dinos and towers first, and levels last, as every change to a dino or tower changes all levels. Try numbers
   without changing files: `npm run balance -- harpooner.cost=90`.
3. For an upgrade, measure what it is good against with `shareOfBasics` in `scripts/balance/oneJob.ts`.
4. For a level, change one thing at a time, in this order:
   1. Money for the waves and at the start, in `src/data/levels.ts`. 5 for each wave can be a lot.
   2. Which dinos come: more triceratops and Stegosaurus, fewer compys.
   3. Spacing: closer together is harder, but puts more on the map at once.
   4. How long a wave goes on.

   `npm run balance -- suggest level=spiral` searches by itself, and keeps to the limit.
5. Run `npx vitest run balance oneJob players`, then everything in "Done means" in `CLAUDE.md`.
6. Update the tables in `docs/game-design.md`, and the decisions above if there is a new one.
7. Tell the user what changed for a player, and ask them to play it.

## What we learned

- 5 to 10 games say little: a player at 50% wins anything from 2 to 8 of 10. Compare with at least 40, and the expert,
  who is slow, with 8 or more.
- Results can jump. A little less money may lose nearly every game, because one early purchase no longer fits. Try the
  numbers around the ones you pick too.
- When a level suddenly becomes easy, look at which upgrades the experienced player buys. Fix the upgrade, not the level.
- Poison is all or nothing: once a single dose defeats a kind of dino, it needs less than half the money. Then only the
  price makes it weaker.
- Upgrades with many light hits lose to armor, and those with one heavy hit to swarms. This keeps them from being good
  against everything.
- Other sessions use the same computer. Tests that time out while it is busy are not failures: run them again alone.
