# Plan: building the Great River

**Status:** split into steps on 2026-12-27. What the world is, its dinos and its boss are in [new-worlds.md](new-worlds.md), and what its
story may give away is in [story.md](story.md). The steps with their criteria are in the [roadmap](../roadmap.md). Numbers here are first guesses.

## How players get there

The river opens when every level of the jungle is won. The map of levels then has a second page, and the road leads from one to the other. Developers
open a level of it right away with `/?level=first-ford`, which the built game leaves out.

## The rule: fords

- A map can have a river: a line through its middle and a width. It does not follow the tiles, so it looks like a river.
- No tower can be built on a tile whose middle is in the water. Objects do not stand there either.
- Where the road crosses it is a **ford**. A dino in the water loses tar, poison and brew at once, and nothing slows it or gets stuck to it until
  it is out again. Shots, stones, hornets and burning lava still do their harm, and a Tar idol still holds.
- A Baryonyx goes under at a ford. There nothing aims at it or harms it at all, not even what is meant for others, so that what players see is
  what counts.
- In some waves the river **rises** over its banks. Towers in it stop until it falls, and the ford is wider.
- Nothing about it is random, and a dino gives no sign of it but a splash and its clean skin.

So a ford splits the road. What sticks to dinos belongs after the last ford or on a stretch that is long enough, and what hits belongs anywhere.

## What it does to the branches

| Branch         | At a ford                                                                                                |
| -------------- | -------------------------------------------------------------------------------------------------------- |
| Deep tar       | Loses the tar that sticks, and does nothing in the water                                                 |
| Poison frogs   | Loses the rest of the poison, so they want a long dry road in front of them                              |
| Witch's brew   | Does nothing in the water, and helps only towers that shoot at the same dry stretch                      |
| Lava           | Burns as before, but does not slow in the water                                                          |
| All the others | As before, so without care the river would only make spears and stones better. The levels must answer it |

Each of the first three still needs a level where it is the best answer: a long dry road between two fords.

## The levels

| No. | Level              | Road                                   | New                                   |
| --- | ------------------ | -------------------------------------- | ------------------------------------- |
| 1   | Last of the Jungle | The river runs beside it, with no ford | The travellers in their new looks     |
| 2   | Reed Bank          | One ford near the end                  | The ford, where it matters little     |
| 3   | The First Ford     | One ford in the middle                 | The ford, where it decides            |
| 4   | Lily Pools         | One ford, long and dry before it       | Baryonyx dives                        |
| 5   | Twin Fords         | Two fords, with a long stretch between | The best place is between them        |
| 6   | Heron Bend         | Along the water, then across           | Paddlefoots swim past the first tower |
| 7   | High Water         | One ford, much of the bank floods      | The river rises between waves         |
| 8   | Driftwood Island   | Two fords around an island             | Mudcrests spit mud                    |
| 9   | The Rapids         | Three fords                            | All of them together                  |
| 10  | Sailjaw's Deep     | Two fords far apart, red rock in sight | Old Sailjaw                           |

A level that teaches comes with every new thing, as in the jungle. The numbers and waves are worked out when a level is built, with
`npm run balance` and the skill `balance-game`.

## What is used again

The village, the crew that clears objects, the painted ground and most plants are the jungle's. The river adds a lighter palette, sand, reeds, lilies
and single broad trees. The prototype's drawings show where it should go. Its code is thrown away.
