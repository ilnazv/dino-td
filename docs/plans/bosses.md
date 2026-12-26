# Plan: bosses

**Status:** the Brood Mother was chosen for the jungle on 2026-12-26. She walks in
the last wave of Spiral with both skills. Spiral still has to get harder. The steps are in [roadmap.md](../roadmap.md), and why there are bosses is in [decision 7](../decisions/0007-bosses.md).

## Brood Mother, the boss of the jungle

A giant ground bird in ragged blood-red and black feathers, with a hooked beak, a helmet of bone and a nest of thorns on
her back. She comes in wave 10 of Spiral. Her look, Bonebeak, and her sounds, Carrion bird, were chosen from four each
on a prototype page. Her sounds are booms from the chest under hoarse screams, and never cute.

| Health | Speed (tiles/s) | Armor | Reward | Lives lost |
| ------ | --------------- | ----- | ------ | ---------- |
| 5000   | 0.5             | 4     | 0      | 10         |

These and all numbers below are starting guesses, to tune with simulated games.

1. **She lays piles of eggs.** Every 15 seconds she stops for a moment and leaves a pile on the road, the first one 5
   seconds after she has come onto the map. It hatches 5 seconds after it is laid, and each pile is worse than the one before:

   | Pile            | Compys | Raptors |
   | --------------- | ------ | ------- |
   | 1               | 10     | 0       |
   | 2               | 20     | 0       |
   | 3               | 0      | 5       |
   | 4               | 10     | 5       |
   | 5 and all after | 20     | 10      |

2. **She screams when they hatch.** She stops for 1.5 seconds, and other dinos within 4 tiles of her walk 60% faster for
   4 seconds. Screams do not add up: another one starts the time again. She does not get faster herself.

Without tar she needs about 100 seconds for Spiral, so she lays the fifth pile about 65 seconds in, two thirds of the
way. Tar gives towers more time, but also gives her time for more of the worst piles.

A pile is one thing with health, 300 to begin with, and is drawn as a heap that is hard to count. The more of it is
smashed, the fewer dinos of each kind come out: half its health is half the brood. A pile smashed completely stops both
skills, but still counts, so the next one is worse. Towers aim at the dino furthest along, which is her and not the pile
behind her. Piles are for what hits an area: catapults, hornets and lava. The young are faster than she is, so they soon
run ahead and draw the spears away from her.

Rules that follow from this:

- Hatched compys and raptors are ordinary ones, with the same stats and reward as all others, so each one that gets
  through costs a life.
- A pile does not move, pays nothing and costs no lives. One that is left hatches even when she is defeated.
- Tar slows her half as much as others. She cannot be held or thrown back, or the Tar idol and the Quake trebuchet
  would stop her for good.
- She lays only on the map, and not on its last 8 tiles, so that there is time to stop the brood.

## Ideas for the bosses of later maps

| Boss        | What it is             | Skill                                                                     | Map           |
| ----------- | ---------------------- | ------------------------------------------------------------------------- | ------------- |
| Thunderfoot | An enormous long-neck  | Stomps, and towers near it stop for 2 seconds                             | River valley  |
| Tyrant King | An old, scarred T. rex | Roars, and dinos near him run faster. Below half health he roars more     | Red highlands |
| Shieldback  | A giant ankylosaur     | Gives armor to dinos near it, and curls up now and then to take less harm | Red highlands |

Each still needs a second skill or a simpler first one, and to be chosen when its map is built.
