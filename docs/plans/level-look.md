# Plan: how the levels look

**Status:** agreed from pictures on 2026-12-23, and built. The code is the truth now. This stays as a record
of what was chosen and why. Stampede, Waterhole, Narrows, Loop and Serpent were added later in the same way.

The pictures came from throwaway code on the branch `prototype/level-look`, which shows one way to draw
all this.

## What was chosen

| Question         | Choice                 | Turned down                                          |
| ---------------- | ---------------------- | ---------------------------------------------------- |
| Ground and road  | Brushed: looks painted | Small flat facets; flat cartoon shapes with outlines |
| Small details    | A mix for each level   | The same everywhere                                  |
| Blocking objects | Some, on every level   | Few; many                                            |
| Edge of the map  | A jungle clearing      | A raised board; a slow fade that hides where it ends |

## Small details

About how many of each there are per tile.

| Level      | Tufts | Pebbles | Daisies | Clover | Colourful flowers | Ferns | Leaves | Twigs | Mushrooms | Bones |
| ---------- | ----- | ------- | ------- | ------ | ----------------- | ----- | ------ | ----- | --------- | ----- |
| Valley     | 3     | 1.3     | 0.7     | 0.5    |                   |       |        |       |           |       |
| Horseshoe  | 6     | 1.2     | 2.6     | 1.5    | 3                 |       |        |       |           |       |
| Switchback | 4     | 1.3     | 1.5     | 1      | 1.3               |       |        |       |           |       |
| Stampede   | 2.2   | 3       | 0.4     | 0.3    |                   |       |        | 0.35  |           | 0.12  |
| Waterhole  | 6     | 1.6     | 0.8     | 2      | 1.2               | 0.5   |        |       |           |       |
| Narrows    | 2.6   | 3.4     | 0.6     | 0.6    |                   | 0.3   |        | 0.2   |           | 0.08  |
| Loop       | 2.8   | 2.6     | 0.4     | 0.5    |                   | 0.4   | 0.4    | 0.4   |           |       |
| Serpent    | 4.5   | 1.8     | 0.4     | 1.2    | 0.8               | 0.6   | 0.6    |       |           |       |
| Crossing   | 3     | 1.4     | 0.5     | 0.4    |                   | 0.4   | 1.7    | 0.25  | 0.22      |       |
| Spiral     | 3     | 1.5     | 0.3     |        |                   | 0.8   | 3.5    | 0.6   | 0.45      | 0.12  |

## Blocking objects

Each position is the object's tile with the lowest `x` and `y`. Sizes are width by depth in tiles.

- 1 × 1: boulder, tree stump, termite mound, berry bush, old nest, giant leaf plant, snapping plant
- 2 × 1: fallen log, dino skeleton
- 2 × 2: pond, mossy rocks, standing stones

Where they stand:

- **Valley** (19 of 105 free tiles): pond (6,3), fallen log (1,4), tree stump (11,5), mossy rocks (11,0),
  termite mound (2,0), boulders (5,0) and (3,4), old nest (7,7), dino skeleton (11,7), berry bush (3,7), giant
  leaf plant (10,4)
- **Horseshoe** (19 of 103): pond (3,4), standing stones (9,0), fallen log (8,5), dino skeleton (9,9), boulder
  (6,3), tree stump (6,6), berry bush (5,7), giant leaf plant (1,3), old nest (1,7), termite mound (11,4),
  snapping plant (8,8)
- **Switchback** (29 of 158): ponds (4,5) and (8,8), mossy rocks (9,2), standing stones (15,1), fallen logs
  (0,3) and (12,7), dino skeleton (16,6), boulder (5,3), termite mound (1,6), tree stump (9,5), berry bush
  (12,4), giant leaf plant (13,5), old nest (6,8), snapping plant (12,1)
- **Stampede** (19 of 106): mossy rocks (11,0), standing stones (5,5), dino skeleton (2,4), fallen log (11,6), boulders
  (5,3) and (15,5), termite mounds (1,0) and (14,2), tree stump (10,3), berry bush (8,0), old nest (16,2)
- **Waterhole** (23 of 116): ponds (5,5), (7,3), (2,3) and (10,3), boulder (3,6), tree stump (10,6), giant leaf plants
  (6,1) and (6,8), snapping plant (5,3), berry bush (1,0), old nest (12,0)
- **Narrows** (11 of 58): mossy rocks (5,5), fallen log (3,2), boulders (5,3) and (7,2), termite mound (1,3), tree stump
  (3,6), snapping plant (1,6)
- **Loop** (22 of 118): pond (3,4), standing stones (10,8), mossy rocks (3,0), fallen log (8,2), dino skeleton (11,5), boulder
  (5,6), giant leaf plant (0,5), termite mound (11,2), old nest (4,9), berry bush (1,9), tree stump (7,8), snapping plant
  (6,2)
- **Serpent** (22 of 117): pond (5,4), mossy rocks (10,2), standing stones (0,2), fallen log (6,0), dino skeleton (15,4), boulder
  (4,3), giant leaf plant (7,6), termite mound (11,6), berry bush (14,0), old nest (1,7), tree stump (12,1)
- **Crossing** (27 of 150): pond (10,6), standing stones (1,8), mossy rocks (11,0), fallen logs (5,9) and
  (10,12), dino skeleton (1,1), snapping plants (6,2) and (13,8), giant leaf plant (7,6), boulder (5,5), tree
  stump (9,9), termite mound (13,3), old nest (6,12), berry bushes (10,3) and (2,6)
- **Spiral** (17 of 94): mossy rocks (9,7), standing stones (0,5), dino skeleton (6,8), fallen log (7,2),
  snapping plant (7,5), giant leaf plant (3,6), termite mound (9,3), tree stump (3,2), old nest (12,4)

They may move a little while balancing.

## Found while drawing

- With Valley's waves, spear throwers alone win on Crossing and Spiral, and sometimes on Switchback. Their long
  or crossing paths need tougher waves.
- None of these objects hides more than a quarter of a road tile or free tile.
- The jungle floor is plain today so that computers without a graphics card can draw it quickly. Measure the
  painted one before keeping it.
