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

## Next: first playable version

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
