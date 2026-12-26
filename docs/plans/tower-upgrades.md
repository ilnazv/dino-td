# Plan: tower upgrades

**Status:** approved on 2026-12-25, with all nine branches and the tree as the picker. The pull requests below are in
the [roadmap](../roadmap.md) until they are done.

The looks and numbers come from a prototype that showed every upgrade in a small fight, and three pickers on the
Valley level. The first numbers of upgrades that are built live in `src/data/towers.ts`, and that is the truth.

## How upgrades work

- A tower starts at level 1, as today. The first upgrade picks one of its branches, and the second one completes it.
- A tower follows one branch only and cannot change it. Selling pays back 70% of everything spent on it.
- Each branch makes up for another weakness, so which one is best depends on the level and on the towers nearby.
- An upgraded tower looks different, so that a glance at the map tells what it does.

## The picker

A tree at the bottom, chosen over a panel at the side and a ring around the tower. It shows where each branch leads
before the player commits to one, and covers no road.

- While a tower is selected, the tree takes the place of the tower bar. It shows the tower, the price it sells for, and
  each branch with both its upgrades. Branches that were not taken fade.
- Pointing at an upgrade shows its numbers before and after, better ones green and worse ones red, and a circle on the
  map shows its range. Small pictures there show the dinos of the level that the branch is good against.
- The first click holds on to an upgrade and the second one buys it. Keys 1 to 3 do the same while a tower is selected,
  and Esc lets go.
- An upgrade that costs too much has a red price, and says how much money is missing.
- Open: on a phone the tree overlaps other parts of the interface, so it needs a layout of its own there.

## Branches

The numbers are starting guesses. They were tried only in the prototype, with one tower beside a straight road.

| Tower         | Branch         | Level 2                                                                   | Level 3                                                                                        |
| ------------- | -------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Spear thrower | Harpoons       | **Harpooner**, 60: damage 30 through armor, 1 per second, range 3         | **Bone ballista**, 120: damage 70 through armor, up to 3 in a line, 0.6 per second, range 3.5  |
| Spear thrower | Hunting party  | **Hunting pair**, 50: two hunters, each with damage 11, 2 per second      | **Hunting party**, 90: three hunters, each with damage 12, 2.2 per second                      |
| Spear thrower | Poison frogs   | **Poison spears**, 60: damage 8, then 12 per second for 3 s through armor | **Frog rider**, 110: damage 10, then 18 per second for 4 s, spreads 1.2 tiles when a dino dies |
| Catapult      | Giant boulders | **Big boulder**, 80: damage 45 within 1.2 tiles                           | **Quake trebuchet**, 150: damage 80 within 1.6 tiles, throws back 0.6 tiles, range 4.5         |
| Catapult      | Stone rain     | **Net of stones**, 70: damage 25 within 1.5 tiles                         | **Twin rockslide**, 130: two nets at two places, each with damage 30                           |
| Catapult      | Hornets        | **Hornet nest**, 80: stings of 10, 28 per second within 1.2 tiles for 3 s | **Queen's palm**, 140: stings of 10, 40 per second within 1.3 tiles for 4 s, follows dinos     |
| Tar sprayer   | Deep tar       | **Tar pool**, 50: slows by 50%, and for 1 s after, range 2.4              | **Tar idol**, 100: slows by 55%, holds all dinos for 1 s every 4 s, range 2.7                  |
| Tar sprayer   | Lava           | **Boiling lava**, 70: slows by 40%, burns 8 per second through armor      | **Volcano**, 130: slows by 40%, burns 16 per second through armor, range 2.4                   |
| Tar sprayer   | Witch's brew   | **Bitter brew**, 60: slows by 40%, halves armor                           | **Witch doctor**, 110: slows by 40%, no armor, 25% more harm from all towers, range 2.3        |
