# Roadmap

Each numbered item under "Next" is one small pull request, built in order. The pull request copies
its criteria into its description and moves the item to "Done" as a single line. Costs, ranges
and other numbers are in [game-design.md](game-design.md).

## Done

- Project setup: tools, tests, automatic checks and docs
- Grid map, camera, tile selection and pause
- Lives, starting money, ten player-started waves of three dinos, and winning or losing
- Placing spear throwers on grass tiles
- Spear throwers defeat dinos, which have health and armor and pay rewards
- Shots fly from towers to dinos, and damaged dinos show health bars
- Selecting towers to see their name and range, and selling them for 70% of their cost
- Catapults, whose slow shots hit every dino near where they land
- Tar sprayers slow dinos in range by 40%, and slowed dinos are covered in tar
- Ten waves that a mix of towers can win and one kind alone cannot, checked by simulated games
- Playground page that shows one dino or tower from any angle, on the game's own ground and light
- Dinos walk: legs step, bodies bob and tails sway, at a pace that matches their speed
- Spear throwers turn to their target, throw and reload, and their spears hit with a burst
- Catapults turn, swing their arm and wind back, and their stones tumble and land in a cloud of dust
- Tar sprayers bubble, and spray while a dino is in range; slowed dinos drip tar
- Defeated dinos fall over when the shot reaches them and sink into the ground
- Dinos flash and flinch, and their health bars drop, when a shot that harms them arrives
- Jungle around the map, with dinos walking out from under the trees
- A village where the road leaves the map, which dinos that get through walk into
- The village breaks piece by piece as lives are lost, and is in ruins when the game is lost
- Dinos that get through raid the village: they steal food, smash the fence and ram huts while villagers hide
- Recorded games: a test fails if fixed games go differently than before, step for step
- Ids for dinos, towers and levels, and each level lists the towers it offers
- Games can be saved as plain data and loaded again, and then play on exactly as before
- Towers name their kind of attack, so a new tower with an existing attack is only data
- A renderer contract: it can be shut down and replaced, only reads the world, and import rules are tested
- One file per dino and tower look, with a grey placeholder for one that has none
- One place for stats: a tower's or dino's numbers in a game come from `src/sim/stats.ts`
- The game is online at <https://ilnazv.github.io/dino-td/>, updated after each merge that passes the checks
- One game session class runs a game without a browser, for the page and the balance simulation alike
- Each level names a theme, such as the jungle with its village, or a plain one for a theme with no look
- A flat renderer for developers, without Three.js, at `/?renderer=2d`; the built game leaves it out
- The simulation reports what happened as events, and the renderer draws every shot from them
- Spears do their damage when they arrive, and towers leave alone the dinos that spears in the air will defeat
- A main menu with Start and a list of won levels, and buttons to restart a game or leave it for the menu
- Each wave is announced before it starts: how many dinos of each kind, and their stats

## Next: first playable version

### 7. Balance the ten waves

- [ ] A person has played all ten waves and agreed with the difficulty.

## Next: five levels with detailed maps

Levels unlock in order through the main menu. All five use the jungle theme. What a map shows belongs to its
theme, so a later world brings its own ground and objects. What was agreed, down to where each object
stands, is in [plans/level-look.md](plans/level-look.md).

| Level         | Size in tiles | Path                                                        |
| ------------- | ------------- | ----------------------------------------------------------- |
| 1. Valley     | 14 × 9        | As it is now                                                |
| 2. Horseshoe  | 12 × 11       | A U with stepped corners, in and out on the left            |
| 3. Switchback | 18 × 11       | An uneven zigzag of long and short lanes                    |
| 4. Crossing   | 15 × 13       | Crosses its own first lane twice                            |
| 5. Spiral     | 13 × 11       | Winds inwards, then cuts straight out over two of its lanes |

The corners of each path, as agreed from pictures:

- Horseshoe: (0,1) (7,1) (7,3) (10,3) (10,7) (7,7) (7,9) (0,9)
- Switchback: (0,9) (3,9) (3,1) (7,1) (7,6) (11,6) (11,3) (14,3) (14,9) (17,9)
- Crossing: (0,4) (12,4) (12,10) (8,10) (8,1) (4,1) (4,12)
- Spiral: (0,1) (11,1) (11,9) (2,9) (2,4) (8,4) (8,6) (5,6) (5,0)

### 12. A second level

- [ ] Horseshoe follows Valley: winning Valley makes Start play it, and the main menu lists both.
- [ ] It has its own size, path and waves. The jungle and the village fit around it.
- [ ] A test proves for every level that its path is valid, that a mix of towers can win and that one kind
      alone cannot.

### 13. Three more levels

- [ ] Switchback, Crossing and Spiral are in the list and pass the same tests.
- [ ] On the largest map, shadows reach every tile and the camera can show every corner.
- [ ] On Crossing and Spiral, dinos walk straight over the places where the path crosses itself.

### 14. Natural ground

- [ ] The chequered tiles are gone. Grass looks painted: soft light and dark patches with fine brush strokes,
      which do not line up with tiles.
- [ ] The path is a dirt road with ruts, gravel, uneven edges and rounded corners, and dinos stay on it.
- [ ] The tile grid appears while a tower is picked, so it stays clear where one can stand.
- [ ] A map looks the same every time it opens.

### 15. Surroundings that match

- [ ] The ground and road around the map, up to the trees and through the village, have the same painted look.
- [ ] The map looks like a clearing: no raised edge, but a short, ragged change to the dark jungle floor, with
      ferns, grass and stones along it.
- [ ] The road runs from the trees through the village without a visible change at the map's edge.
- [ ] Trees and bushes shade the ground below them.
- [ ] Drawing stays quick enough for the browser tests on GitHub.

### 16. Small details on the map

- [ ] Small things, such as grass tufts, flowers and pebbles, lie anywhere on the map, many to a tile.
- [ ] Each level has its own mix, as listed in the plan, and later levels look wilder.
- [ ] Stones line the road, and dinos have left footprints on it.
- [ ] They never block building or clicks. Those under a tower disappear, and return when it is sold.
- [ ] The road stays clear enough to see every dino.

### 17. Objects that block building

- [ ] Valley has about eleven 3D jungle objects, which cover almost a fifth of its free tiles.
- [ ] The jungle offers twelve: boulder, tree stump, termite mound, berry bush, old nest, giant leaf plant and
      snapping plant on one tile; fallen log and dino skeleton on two; pond, mossy rocks and standing stones on
      four.
- [ ] No tower can be built on their tiles. The preview is red there, also in the flat renderer.
- [ ] Clicking one shows its name.
- [ ] No object hides more than a quarter of a road tile or free tile behind it.
- [ ] Unit tests prove that objects block building and never stand on the path.

### 18. Objects on every level

- [ ] The other four levels have their own arrangement of objects, on about as large a share of their
      free tiles. It takes some of the best tower spots.
- [ ] Every level still passes the balance tests with its objects in place.

## Next: Playground

A development page for improving the visuals. It always draws with the game's own code.

### 8. Line-up

- [ ] All dinos, all towers, or both stand side by side at true scale with names.
- [ ] New kinds of dino or tower appear without changing the Playground.

### 9. Object states

- [ ] A dino can be shown damaged or covered in tar, as well as walking.
- [ ] Time can be paused and slowed down.

### 10. Map and light

- [ ] The whole map appears with no interface or running game, from any angle or the game camera.
- [ ] It can be shown empty or with sample towers.

### 11. Staged battle

- [ ] A busy moment from a real wave looks identical every time it opens.
- [ ] It can be frozen, played in slow motion or moved to another moment.

## Later

Split these into pull requests with acceptance criteria before starting them.

- Balance simulator, planned in [plans/balance-simulator.md](plans/balance-simulator.md)
- Sound and music
- Tools that let the player remove blocking objects
- Tower upgrades
- Perks
- More worlds, which only look different at first
- Saving a game to continue later
