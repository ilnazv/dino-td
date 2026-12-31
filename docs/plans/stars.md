# Plan: stars

**Status:** Hanging stars and Big three were chosen from a prototype on 2026-12-29. They are built, and only in the beta. The
improvements still have to be agreed. The pull requests are in the [roadmap](../roadmap.md#next-stars).

A win gives one to three stars, so that levels are worth playing again. Later the stars pay for improvements that last.

## How many stars

| Stars | For a win with           |
| ----- | ------------------------ |
| 3     | No life lost             |
| 2     | 10 or more lives left    |
| 1     | Fewer than 10 lives left |

- Every level starts with 20 lives, so exactly 10 left gives two stars. Most bosses cost 10 lives, so two
  stars are still possible then if nothing else gets through. Nightwing costs all 20.
- A level keeps its best result. Winning it again with fewer stars takes none away.
- Losing gives no stars. Stars open no levels: one star is enough to go on.
- The jungle has 30 stars, and each world of ten levels adds 30.
- Levels won before there were stars count as one star until they are won again, as nobody stored how many lives were left.
- Starting over gives up the stars with the wins. The beta keeps stars of its own, as it does wins.

## Looks

The prototype is throwaway code on the branch `prototype/stars`, with the page `/stars.html`. It shows each option on the
game's own map and levels. Any map goes with any win message.

| Map                | What it is                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------------- |
| **Hanging stars**  | Three small stars hang from the name of each won level                                        |
| Stars in the world | Three big 3D stars float over the clearing, gold or stone, and turn as they land              |
| Medal signs        | The number stands in a star, and the sign is framed in bronze, silver or gold: the least room |

| Win message   | What it is                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------- |
| **Big three** | Three big stars slam in over the top edge of the message                                          |
| Lives trail   | The lives left run along a bar and light a star at each goal, which explains the rule             |
| Hanging sign  | A wooden sign on ropes swings down from the top of the window, and the stars are hammered into it |

With all of them:

- The message says how many lives were lost and what the next star needs, and the best result if this one was worse.
- The map shows all stars of its world at the top right, such as 15 / 30.
- New stars land on the map after Continue, also when a level that was won before gets better.
- Players who ask for less motion see the stars at once. Screen readers hear "2 of 3 stars".

## How it is built

- `starsFor` in `src/sim/` works out the stars from the lives left. The numbers are in `src/data/`.
- `Progress` stores the best stars for each level under a key of its own. The list of won levels stays as it is, so an older version
  of the game can still read it.
- A gate `stars` in `src/gates.ts` keeps the stars out of the released game until the user opens it. The released game
  already stores them unseen, so that players keep what they earn from then on.

## Later: spending stars on improvements

A first idea, to be agreed before it is built. It takes the place of "Perks" in the roadmap.

- The star count on the map becomes a button that opens the improvements. They last, and help on every level.
- Free stars are the stars earned minus the stars spent. Improvements can be given back at any time on the map, for all their stars, so
  no choice is a mistake.
- There are four lines, each bought step by step. Each step costs more than the last, such as 1, 2, 3 and 4 stars. All four
  lines cost 40 then, and the jungle has 30, so players have to choose.

| Line      | Examples of steps                                                                |
| --------- | -------------------------------------------------------------------------------- |
| Spears    | A little more range, faster throws, a first upgrade that costs less              |
| Catapults | A wider hit, more damage, a first upgrade that costs less                        |
| Tar       | A little more range, tar that sticks for longer, a first upgrade that costs less |
| Village   | More money at the start, faster villagers, more money back for sold towers       |

- **No improvement gives lives.** That would make three stars easier to buy than to earn, and change what "10 lives left" means.
- **Dinos never change** ([decision 6](../decisions/0006-constant-dino-stats.md)). Improvements change towers, money and villagers only.
- **Every level can be won with none.** The targets for the simulated players stay as they are, without improvements. A second report
  shows how much easier a level gets with the stars that a player usually has by then.
- The rules get the improvements with the level of a game, as they get locked upgrades today, so recorded games stay the same.

### What may be hard

- Later levels could become too easy with all improvements. Small steps, and few of them, are the answer, not stronger dinos.
- Three stars may be too hard on some levels, above all those with a boss, or come by themselves on the first ones. The balance report
  has to show how often each simulated player gets each number of stars.

### To decide then

- Do improvements work on every level, or is there a way to play without them?
- Do stars of all worlds pay for the same four lines, or does each world bring a line of its own?
