# Plan: ten levels that teach the upgrades

**Status:** agreed on 2026-12-26. The branches, unlocking them, and all new
levels are built. Each level teaches its branch. A person still has to play all ten. The steps are in [roadmap.md](../roadmap.md), and why upgrades are unlocked
is in [decision 8](../decisions/0008-unlocking-upgrades.md).

The jungle grows from five levels to ten. The first is played with basic towers only. Winning a level unlocks one branch
of upgrades, and the next level is built around the problem that this branch solves.

## The levels

| #   | Level      | Map     | Road | Teaches        | The problem it sets                                                  |
| --- | ---------- | ------- | ---- | -------------- | -------------------------------------------------------------------- |
| 1   | Valley     | 14 × 9  | 20   | Basic towers   | A few compys, raptors and triceratops                                |
| 2   | Horseshoe  | 12 × 11 | 28   | Stone rain     | Huge swarms of compys, with raptors behind                           |
| 3   | Switchback | 18 × 11 | 39   | Deep tar       | One long stream of raptors                                           |
| 4   | Stampede   | 18 × 7  | 19   | Harpoons       | Triceratops one at a time, on a road so straight that a line is hit  |
| 5   | Waterhole  | 14 × 10 | 23   | Poison frogs   | Pachycephalosaurus, which charge. Ponds cover the best tiles         |
| 6   | Narrows    | 9 × 9   | 22   | Hunting party  | Stegosaurus, whose plates need many hits, and little room for towers |
| 7   | Loop       | 13 × 11 | 25   | Lava           | Compys between stegosaurus that soak up the hits. One crossing       |
| 8   | Serpent    | 18 × 8  | 26   | Hornets        | Parasaurolophus that hurry a long stream of dinos                    |
| 9   | Crossing   | 15 × 13 | 46   | Giant boulders | Dense herds of triceratops                                           |
| 10  | Spiral     | 13 × 11 | 50   | Witch's brew   | Everything at once, and the Brood Mother                             |

Road is its length in tiles. Pachycephalosaurus, Stegosaurus and Parasaurolophus are first seen in the level that teaches
what beats them, so they leave the levels before it.

The new roads, by their corners. Only the spare is a draft: it is valid,
but no wave has been played on it.

| Level     | Corners                                                             |
| --------- | ------------------------------------------------------------------- |
| Stampede  | (0,2) (8,2) (8,4) (17,4)                                            |
| Waterhole | (0,2) (4,2) (4,7) (9,7) (9,2) (13,2)                                |
| Narrows   | (0,1) (6,1) (6,4) (2,4) (2,7) (8,7)                                 |
| Serpent   | (0,5) (3,5) (3,2) (8,2) (8,5) (13,5) (13,2) (17,2)                  |
| Loop      | (0,3) (2,3) (2,7) (9,7) (9,4) (6,4) (6,10)                          |
| Braid     | (0,5) (13,5) (13,2) (10,2) (10,8) (6,8) (6,2) (2,2) (2,10), a spare |

## How unlocking works

- Winning a level unlocks the branch that the next level teaches, with both its upgrades.
- What is unlocked can also be used when an earlier level is played again.
- Players keep the branches for the levels they have already won.
- Each new level names its branch with `teaches` in `src/data/levels.ts`. The branch is then locked by itself until the level
  opens.

## One job for each branch

Today spending the same money on basic towers is nearly always at least as good as an upgrade, so there is nothing to
teach. Each branch gets a job, which may be several kinds of dino, at which it clearly beats basic towers, and no branch
is good against everything. Basic towers stay the best for general use.

These are first trials of the first upgrade of each branch: the money needed to stop a group of dinos, compared with the
best basic towers. Lower is better, and 100% is no better than basic towers. Two sets of numbers were tried where there
is a range.

| Branch         | Its job                             | Money needed | Still to solve                                              |
| -------------- | ----------------------------------- | ------------ | ----------------------------------------------------------- |
| Stone rain     | Swarms of compys                    | 71%          |                                                             |
| Deep tar       | Packs of raptors                    | 80%          | Helps a little against everything                           |
| Harpoons       | Triceratops one at a time           | 50%          |                                                             |
| Poison frogs   | Pachycephalosaurus                  | 40%          | Too good against single triceratops                         |
| Hunting party  | Stegosaurus                         | 60–67%       | As good against dinos led by a Parasaurolophus              |
| Hornets        | Streams led by a Parasaurolophus    | 95–100%      | Too weak, or good against nearly everything                 |
| Lava           | Compys between Stegosaurus          | Not tried    | Good against too much                                       |
| Giant boulders | Herds of triceratops                | 51–64%       | Too good against Pachycephalosaurus with one set of numbers |
| Witch's brew   | Making all towers hit a boss harder | 85–95%       | Too weak against the Brood Mother                           |

The numbers that came closest:

| Upgrade       | Cost | Numbers                                                              |
| ------------- | ---- | -------------------------------------------------------------------- |
| Harpooner     | 60   | Damage 90, 0.7 shots per second                                      |
| Hunting pair  | 40   | Damage 9, 6 shots per second each                                    |
| Poison spears | 50   | Damage 3, poison 32 per second for 4 s                               |
| Big boulder   | 90   | Damage 110 within 1.4 tiles, 0.35 shots per second, 1.1 s in the air |
| Net of stones | 60   | Damage 12 within 2 tiles, 1.1 shots per second                       |
| Hornet nest   | 80   | Damage 5, stings of 36 per second within 1.2 tiles for 4 s           |
| Tar pool      | 50   | Slows by 72% within 2.4 tiles                                        |
| Boiling lava  | 80   | Burns 12 per second                                                  |
| Bitter brew   | 60   | Takes all armor, all harm grows by 40%                               |

Two things that numbers alone may not solve:

- **Hornets:** a Parasaurolophus that is being stung cannot honk. Together with a stronger honk and bigger swarms, this
  gives them their job.
- **Witch's brew:** it already helps against single triceratops (63–71%), but Harpoons (57%), Hunting party (60%) and
  Deep tar (60–71%) are better against the Brood Mother. Tar will slow her only half as much, which takes Deep tar down.
  Brew has to become the best help against her. If numbers do not do it, brew could count for more on a boss.

All branches are built, with both upgrades. Their numbers are in [game-design.md](../game-design.md#towers), and differ from
those above. Deep tar got a top speed that no dino gets past, so that it helps against fast dinos and not against
everything. Witch's brew became the best help against the Brood Mother once she had more armor.

## A level teaches its branch when

- `npm run balance` shows that an expert with this branch does clearly better than one without it,
- no other branch unlocked by then does better there, and
- the level can be won without it, so that nobody is stuck, but it is much harder.

## What building Stampede showed

- **Money:** the simulated players buy what they can afford between two waves. Where a wave pays less than the upgrade costs,
  it is hardly ever bought, and the level does not reward its branch. So a level has to pay for what it teaches.
- **Other dinos:** a few packs of raptors or swarms are enough for Deep tar to be the best branch.

## What building Waterhole showed

- **The dino:** with 120 health and 2 armor, not even 260 Pachycephalosaurus were a problem for basic towers. A level needs
  a dino that is tough enough for its branch to matter. So they got 110 health and 10 armor.
- **Deep tar again:** it stopped every charge, and the Tar idol slowed everything down to a crawl, so it did as well as Poison
  frogs. Now nothing slows a charge, and the idol is weaker and costs more. That made Harpoons stand out more on Stampede.
- **Locks make earlier levels harder:** locking one more branch took up to half of the wins of casual players on
  Switchback, although the Pachycephalosaurus had left. T9 to T11 lock one more each.

## What building Narrows showed

- **Long dinos need room:** the first waves had good numbers, but so many Stegosaurus that they looked like one long body.
  They need 1.4 seconds between them. With so few, they were too weak, so they got 500 health instead of 350.
- **Hornets were close behind** at first. Tougher and fewer dinos put the Hunting party clearly ahead.
- **What stops spears alone** also stops the Hunting party, as both throw light spears. So triceratops and
  Pachycephalosaurus come only in the last wave, and only 14 of them.
- **The earlier levels** did not get harder with the Hunting party locked.

## What building Serpent showed

- **The road:** on the 41 tiles of the first draft, towers had so long to shoot that no stream was a problem. The road has 26 now.
- **The honk was too weak** to matter: 40% faster within 2 tiles. Now it is 80% within 3 tiles. Deep tar still beat Hornets,
  until those that hurry were no longer slowed.
- **Hornets were too weak** for a stream. With stings of 20 they beat triceratops too, and were good against nearly
  everything. Stings of 13 in bigger swarms are enough.
- **Compys alone put too many on the map.** The first streams that worked had 97 at once. Raptors and triceratops among them keep it
  below 60, and spear throwers from winning alone.
- **Later levels got easier** with better Hornets, so Crossing and Spiral pay less and send more triceratops.

## What building Loop showed

- **Loop comes before Serpent now.** They were planned the other way round. But Hornets sting whole crowds, and beat lava on Loop with
  every mix of dinos that was tried. Now they are still locked there, and on Serpent lava is far behind them.
- **Lava needed a rule.** With numbers alone it was too weak, or good against nearly everything. Now each dino in it feeds the fire,
  so it is for dense crowds only.
- **The loop had to be small.** Around a wide one, lava reached one side only, and towers with a long range gained more. In a small
  one it reaches nearly all of it.

## What teaching Stone rain and Deep tar showed

- **Little money teaches Stone rain.** With much of it, spear throwers win alone and nobody needs an upgrade. The swarms on Horseshoe
  come one after the other, each of nearly 60 dinos, so that the limit still holds.
- **Stone rain needed a rule.** Like all towers it aimed at the first dino, so one triceratops drew every stone. Better numbers
  made experienced players lose on Loop, as they bought it and it did nothing. Now it aims at the biggest crowd.
- **Triceratops take the lead from Stone rain.** Even three of them on Horseshoe did. On Switchback a herd keeps it from
  beating Deep tar, and spear throwers from winning alone.
- **Later levels got easier** with a better Stone rain, so Stampede, Narrows, Loop and Serpent pay less.

## What teaching Giant boulders showed

- **Herds of seven.** In an endless line of triceratops, lava, hornets and poison were better. A boulder hits all of a dense herd
  that is no longer than its splash, and has time to be loaded again before the next one.
- **Other dinos take the lead away.** Parasaurolophus and compys made Hornets the best branch, and Pachycephalosaurus Poison frogs. So
  only raptors and a few Stegosaurus come with the herds. The other dinos are back on Spiral.
- **The price mattered.** With the old one, Hornets were still a little better.

## What teaching Witch's brew showed

- **Armor makes brew matter.** The Hunting party was better against the Brood Mother. A brew strong enough to beat it would have
  changed every later level, but two more points of armor for her did it, and win shares on Spiral stayed the same.

## Targets

The share of games that players should win. Anywhere in a range is as good. Casual players go down from level to level to
about 30% on the last two, without a big step anywhere. Those of the new levels are first guesses.

| Level         | Beginner | Casual  | Experienced | Expert  |
| ------------- | -------- | ------- | ----------- | ------- |
| 1. Valley     | 45–75%   | 70–100% | 95–100%     | 95–100% |
| 2. Horseshoe  | 25–60%   | 55–85%  | 95–100%     | 95–100% |
| 3. Switchback | 10–40%   | 40–70%  | 95–100%     | 95–100% |
| 4. Stampede   | 10–35%   | 38–68%  | 95–100%     | 95–100% |
| 5. Waterhole  | 5–30%    | 36–64%  | 95–100%     | 95–100% |
| 6. Narrows    | 5–30%    | 34–60%  | 95–100%     | 95–100% |
| 7. Loop       | 0–25%    | 32–56%  | 95–100%     | 95–100% |
| 8. Serpent    | 0–25%    | 30–50%  | 95–100%     | 95–100% |
| 9. Crossing   | 0–20%    | 25–45%  | 95–100%     | 95–100% |
| 10. Spiral    | 0–15%    | 20–40%  | 95–100%     | 95–100% |
