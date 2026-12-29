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

- It is `CROWD_LIMIT` in `scripts/balance/targets.ts`. `tests/unit/helpers/balance.ts` fails when a wave has more.
- Never go over it just to make a level harder. Use one of the other ways below.
- The limit is not hard. A level whose map or idea needs more dinos may have its own number in `crowdLimits`, with a
  comment that says why. Tell the user when you add one.
- It is about how many are there at once. A wave can have more dinos in all when they come over a longer time.

The other limits:

- A dino has the same stats in every wave of every level. Something tougher is a new kind of dino.
- Each player's share of wins is in the range in `targets` in `scripts/balance/targets.ts`. Anywhere in it is as good.
  `npm run balance` shows it, but no test fails.
- One kind of tower never wins alone, and at least one mix always wins.
- Everything is measured with the branches that a player has who comes to the level for the first time
  (`scripts/balance/levels.ts`).
- The first four waves can be won without upgrades and without losing a life.
- No plan always wins with only the share of the money in `tooLittle`.
- On a level for skilled players, four upgraded towers are not enough and it needs upgrades. There is none now. A new one goes
  into `skilledLevels` in the same file.

## Decisions so far

Do not reverse one without asking. Add new ones here, with the reason.

| Decision                                                                                  | Why                                                                             |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| At most 60 dinos at once, without the boss and her young                                  | A person played with up to 181 at once and found them too many                  |
| Levels get harder by money, spacing and which dinos come                                  | The number of dinos has a limit, and their stats never change ([decision 6][6]) |
| Money is tight from start to end. Waves pay, dinos pay little                             | Players should have to choose. More dinos must not mean much more money         |
| All levels are for everyone. Casual players win about 30% on the last two                 | At 5% the step up from Switchback was very steep                                |
| Targets are ranges, as wide as 40 points for beginners and casual players                 | A level is hard to balance for several players at once                          |
| Experienced players always win. 95% counts, as a few games are luck                       | Whoever plays well should not lose                                              |
| Each level is harder than the one before, but never by a big step                         | The road through the map should feel like progress                              |
| An upgrade is clearly better than basic towers against some dinos, and never against all  | Otherwise there is nothing to choose, or only one good choice ([decision 8][8]) |
| An upgrade may be strong against several kinds of dino                                    | One kind each was too narrow                                                    |
| Basic towers stay the best for general use                                                | They must stay worth building when upgrades are unlocked                        |
| The tooltip names only dinos that a test proves an upgrade good against                   | Players trust it                                                                |
| A boss comes only in the last wave of a map. The waves before are not made easier for her | The last level should be a finale ([decision 7][7])                             |

[6]: ../../../docs/decisions/0006-constant-dino-stats.md
[7]: ../../../docs/decisions/0007-bosses.md
[8]: ../../../docs/decisions/0008-unlocking-upgrades.md

"Clearly better" means at most 80% of the money that the best basic towers need. An upgrade also has to be no better than
them against at least two kinds of dino. `tests/unit/oneJob*.test.ts` prove both.

## Steps

1. Merge the latest `origin/main`, and see where things stand with `npm run balance`. One level is quicker:
   `npm run balance -- level=spiral`.
2. Settle dinos and towers first, and levels last, as every change to a dino or tower changes all levels. Try numbers
   without changing files: `npm run balance -- harpooner.cost=90`.
3. For what a level teaches, `npm run balance -- branches taught level=loop` compares its two upgrades alone and together.
   For an upgrade, measure what it is good against with `shareOfBasics` in `scripts/balance/oneJob.ts`.
   If it helps against everything at any numbers, it needs a small rule of its own, such as the top speed of deep tar.
4. For a level, change one thing at a time, in this order:
   1. Money for the waves and at the start, in `src/data/levels.ts`. 5 for each wave can be a lot.
   2. Which dinos come: more triceratops and Stegosaurus, fewer compys.
   3. Spacing: closer together is harder, but puts more on the map at once.
   4. How long a wave goes on.

   `npm run balance -- suggest level=spiral` searches by itself, keeps to the limit, and prints code to copy
   into `src/data/`. Start with it. It also says
   whether each upgrade that the level teaches helps. It misjudges the Volcano: see `docs/plans/faster-balancing.md`.

5. Run `npm test -- balance oneJob players`, then everything in "Done means" in `CLAUDE.md`.
6. Update the tables in `docs/game-design.md`, and the decisions above if there is a new one.
7. Tell the user what changed for a player, and ask them to play it.

## What we learned

- 5 to 10 games say little: a player at 50% wins anything from 2 to 8 of 10. Compare with at least 40.
- When a level is too hard, first see in which wave players lose their lives, and compare the money and dinos up to there
  with the level before. Smaller last waves do not help players who fall in wave 8, and a bit of money does not either.
- When a level gets easier, catapults alone may win. Raptors in a line, ahead of a herd, stop them. Dense packs do not.
- When only the experienced player gets worse after a change to a tower, look at `scripts/balance/forecast.ts` first. That
  player buys what it says, and buys the wrong thing again and again if it overrates a tower.
- A level rewards an upgrade only if a wave pays about as much as it costs. Players buy what they can afford between two
  waves, and hardly ever save. Stampede pays more than its neighbours for this reason.
- A few packs of raptors or swarms are enough to make Deep tar the best branch of a level. Raptors one after the other, more
  than a second apart, are not, and still keep catapults from winning alone.
- A dino that basic towers stop easily teaches nothing, however many come. Look at its armor before adding more.
- Look at a big wave in the game before tuning it to the end. Numbers do not show that long dinos overlap: Stegosaurus
  need 1.4 seconds between them. Fewer and tougher is better than more.
- Armor in a level keeps spear throwers from winning alone, but also takes the lead from upgrades with light hits. A few such
  dinos in the last wave are enough.
- Compare branches with 6 games. With one, two branches a step apart can come out the wrong way round.
- The experienced player builds a tower that can get the branch a level teaches, as its hint says. Without that it never
  bought Poison spears on Waterhole, as it only looks at the coming wave.
- Locking one more branch changes all levels before it. It mostly makes them harder, but beginners won more on Waterhole
  without Hornets, which they had bought there in vain. Measure them all again.
- Check how many dinos are on the map at once before tuning a wave to the end. Streams that work with 97 have to be made again.
- When one branch leads on a level with every mix of dinos, teach it on a later level, so that it is still locked there.
- The shape of the road can favor a branch: short ranges need a place from which they reach the road several times.
- Towers aim at the first dino. One slow triceratops in front of a wave draws all their shots while fast ones run past: on
  Switchback it took beginners from 46% to 9%. Keep them out of the middle waves of early levels.
- To keep spear throwers from winning alone, try less money and denser swarms before triceratops, which hurt casual
  players more. Each one that gets through costs 3 lives, so seven are a lost game.
- For a crowd within the limit, send one big swarm after the other, each when the last one is nearly through.
- When another branch leads on a level, add one kind of dino at a time to waves with only the one it should teach. That shows
  which kind gives the lead away. Three games were too few to tell: use six.
- To make a branch the best help against one dino, try that dino's armor, speed or health before the numbers of the tower.
  A tower's numbers change every level where it is unlocked.
- The length of the road decides more than the waves. On 41 tiles nothing was a problem, on 26 the same dinos were.
- Results can jump. A little less money may lose nearly every game, because one early purchase no longer fits. Try the
  numbers around the ones you pick too.
- When a level suddenly becomes easy, look at which upgrades the experienced player buys. Fix the upgrade, not the level.
- Poison is all or nothing: once a single dose defeats a kind of dino, it needs less than half the money. Then only the
  price makes it weaker.
- Upgrades with many light hits lose to armor, and those with one heavy hit to swarms. This keeps them from being good
  against everything.
- To teach two upgrades on one level, find what decides its last wave. If that is a dino that one of them cannot touch, such as
  a herd for the Hunting pair, that upgrade looks worthless whatever it costs.
- Dinos that hurry others hide what tar is worth. Let them come behind the stream that tar should hold.
- A second upgrade shows its worth only when players can pay for it. More money together with bigger waves teaches better
  than less money.
- When only casual players win too often, see in which wave the experienced ones lose, and take the money from the waves after it.
- The rules take 60 steps a second, so all throwers of a tower together throw at most 60, 30, 20 or 15 a second and so on. A rate
  between two of these changes nothing.
- An upgrade that gets cheaper makes later levels easier too, where it is no longer the lesson. Measure all of them again.
- On the levels of the highlands less money and bigger last waves changed next to nothing for casual players, as all lost in waves 5 to 7
  and nobody after. 50% more dinos there, a third closer together, took them from about 80% to 40%.
- Other sessions use the same computer. Tests that time out while it is busy are not failures: run them again alone.
