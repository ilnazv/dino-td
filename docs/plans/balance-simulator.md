# Plan: balance simulator

**Status:** ideas for later. Only part of item 2 and a simple difficulty curve are built, and command names may
change. The main goal is now the [balancing screen](../roadmap.md#next-balancing-screen), where a person tunes
the game with sliders. Build commands from this plan when that screen or a real question needs them.

## Goal

Answer balance questions in seconds, without playing or drawing the game:

- Is one tower, or one way to play, too strong?
- Which wave is too easy or too hard?
- What happens if we change a number?

## What we have

`npm run balance` plays all ten waves of every level with nine fixed building plans, 20 games each for a
careful and a casual player, on the real game rules. It shows wins, lives left, the last wave and how much of
the money is needed, and compares them before and after changing numbers. See
[architecture.md](../architecture.md#balance).

It cannot test one wave, compare more than one new value at a time, or explain why a plan lost. Its
plans never sell, wait or adapt.

## Rules for every command

- It uses `src/sim/` and `src/data/`, never a second copy of the rules or a formula in their place.
- The same input and seed always give the same result.
- It never changes game files. A person decides which numbers to keep.
- It says how many games a result is based on, and finishes within about a minute by default.
- It adds no dependency without asking.

## Step 1: the basics

Each numbered item is one pull request.

### 1. Test one wave or fight

`npm run balance -- fight --wave 5 --towers "spear@5,5 catapult@6,4"`
`npm run balance -- fight --dinos "raptor*6" --towers "spear@5,5"`

- [ ] One command runs a single wave, or a chosen group of dinos, against chosen towers.
- [ ] It shows dinos defeated, dinos escaped, lives lost and how long the fight took.
- [ ] A mistake, such as a tower on the path, gives a clear message instead of a result.
- [ ] A test proves that the same setup and seed give the same result.

### 2. Try numbers without changing the game

`npm run balance -- compare triceratops.health=200,250,300`

- [ ] One command shows every building plan's results side by side for each value. Today, only for one new value.
- [x] Any number of a dino or tower can be tried, and so can starting money and lives.
- [x] An unknown name or a value that makes no sense gives a clear message.
- [x] The game's files stay unchanged.

### 3. Explain the results

`npm run balance -- explain "spears and some tar"`

- [ ] For each wave, it shows lives lost, money, and which dinos escaped.
- [ ] For each kind of tower, it shows damage done per money spent, and how much damage armor blocked.
- [ ] For tar sprayers, which do no damage, it shows how long they slowed dinos instead.
- [ ] It names the wave in which a losing plan falls apart.

The simulation does not record which tower did the damage, so this needs a small addition to `src/sim/`
that does not change how the game plays.

## Step 2: advanced ideas

These are not ready to build. Before starting one, split it into pull requests with acceptance criteria.

| Idea               | Command       | Question it answers                                 | Needs           | Size   |
| ------------------ | ------------- | --------------------------------------------------- | --------------- | ------ |
| Difficulty curve   | `curve`       | Which waves are too easy, or jump in difficulty?    | 3               | Small  |
| Sensitivity        | `sensitivity` | Which numbers matter most, and which hardly matter? | 2               | Small  |
| Before and after   | `diff main`   | What did this change do to the balance?             | 3               | Medium |
| Player types       | `players`     | Can a beginner win? Is an expert bored?             | None            | Medium |
| Strategy search    | `search`      | Is there a winning trick we did not think of?       | None            | Large  |
| Number tuning      | `tune`        | Which values meet our goals?                        | 2, player types | Large  |
| Wave generator     | `waves`       | What would a fitting wave 11 look like?             | Curve           | Large  |
| Replay in the game | `replay`      | What did that strange game look like?               | None            | Medium |
| Visual report      | `report`      | Can I see all of this as charts?                    | 3, curve        | Medium |

### Difficulty curve

For each wave, find the least money in towers that survives it without losing a life, and compare it with
the money a player has by then. A wave that needs far less is dull; one that needs more is unfair.

`npm run balance` already shows a simple version: the smallest share of the money earned so far that gets through
each wave losing at most one life, when the same share was spent since the start.

### Sensitivity

Move every number up and down by 10% and rank them by their effect on wins and lives left. This shows
where to tune, and warns about numbers where a small change flips the result.

### Before and after

Run the same games on two versions of the game and show only what changed. Later, GitHub could post this
on each pull request that touches `src/data/` or `src/sim/`.

### Player types

Replace the single tidy way of building with several kinds of player:

- **Beginner:** builds late and on poor tiles, and favors one kind of tower.
- **Casual:** builds sensibly but reacts only after losing lives.
- **Expert:** looks at the next wave, saves up, and sells towers that no longer help.

Possible targets are that beginners win about 30% of games, casual players 60% and experts 95%. These are
guesses to agree on, and only games played by people can show whether the types are realistic.

### Strategy search

Start from random building orders and tiles, keep the best and change them a little, over and over. Report
the strongest strategies, and the strongest that uses one kind of tower. A win with one kind is a balance
bug, and becomes a test.

### Number tuning

Give it goals, such as "one kind of tower never wins", and limits, such as "health between 200 and 300". It
suggests a few sets of values that meet the goals with the smallest changes. Check its suggestions on seeds
it did not use, or it may only fit the games it saw.

### Wave generator

Suggest waves that match a target difficulty, for new maps or an endless mode.

### Replay in the game

Save a simulated game as its seed and the commands with their steps, then watch it in the real game. This
would also help to report bugs. A replay only works with the version of the game that made it.

### Visual report

The [balancing screen](../roadmap.md#next-balancing-screen) replaces most of this.

One page with the difficulty curve, wins per plan, and damage per tower. Tables in the terminal come first.

## Suggested order

1. Step 1, in order: fight, compare, explain.
2. Difficulty curve and sensitivity: small, and useful straight away.
3. Player types, because one tidy way of building says little about real players.
4. Strategy search, to find what the fixed plans miss.
5. The rest, when a real question calls for it.

## What it cannot tell us

Whether the game is fun, clear or tense. Simulated players do not misclick, panic or get bored. Use the
simulator to choose what to try, and people to decide what to keep.

## To decide before building

- What share of games should each type of player win?
- Should every mix of towers be able to win? Today, plans without catapults always lose.
- Should balance checks block a pull request, or only inform?
