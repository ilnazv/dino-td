# Roadmap

Each numbered item under "Next" is one small pull request, built in order. When it is merged, move it
to "Done" as a single line. Costs, ranges and other numbers are in [game-design.md](game-design.md).

## Done

- Project setup: tools, tests, automatic checks and docs
- Grid map, camera, tile selection and pause
- Lives, starting money, ten player-started waves of three dinos, and winning or losing

## Next: first playable version

### 1. Place a spear thrower

The tower stands on the map but does not attack yet.

- [ ] Pressing 1 or clicking its button picks the spear thrower; right-click or Esc cancels.
- [ ] While it is picked, the tile under the mouse shows the tower's range and whether it can be built
      there.
- [ ] Clicking a free grass tile builds it and takes 50 money.
- [ ] Nothing is built or paid for on the path, on another tower, or with too little money.
- [ ] Building works before a wave, during one and while paused.

### 2. Spear throwers defeat dinos

- [ ] A spear thrower hits the dino in range that is furthest along the path, twice a second.
- [ ] Armor is subtracted from each hit.
- [ ] A dino with no health left disappears, pays its reward once and costs no lives.
- [ ] Dinos out of range are not hit.
- [ ] A test plays a wave with towers and ends with more money and lives than the same wave without.

### 3. Show the fight

- [ ] Each shot is visible from the tower to its target.
- [ ] Damaged dinos show a health bar; unhurt ones do not.
- [ ] Shots and health bars stand still while the game is paused.

### 4. Select and sell towers

- [ ] Clicking a tower shows its name, range and sale price.
- [ ] Selling removes it, returns 70% of its cost and frees the tile.
- [ ] Clicking elsewhere, right-click or Esc closes the selection.

### 5. Catapult

- [ ] Pressing 2 or clicking its button picks the catapult, which costs 100.
- [ ] It aims at where the dino is when it fires, and the shot takes time to land.
- [ ] Every dino within 1 tile of the landing point is hit.
- [ ] Tests show it hitting a group of compys and missing a raptor running at full speed.

### 6. Tar sprayer

- [ ] Pressing 3 or clicking its button picks the tar sprayer, which costs 75.
- [ ] Dinos in range move 40% slower and return to full speed when they leave.
- [ ] Two tar sprayers over the same tile slow no more than one.
- [ ] Slowed dinos look different.

### 7. Balance the ten waves

- [ ] A script plays the game with several building plans and reports the result of each.
- [ ] At least one plan that mixes towers wins.
- [ ] Building only one kind of tower loses.
- [ ] A person has played all ten waves and agreed with the difficulty.

## Later

Split these into pull requests with acceptance criteria before starting them.

- Dino and tower models with animation
- Sound and music
- More maps
- Tower upgrades
- Saving progress
- Publishing the game online
