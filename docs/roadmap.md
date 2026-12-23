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
- Jungle around the map, with dinos walking out from under the trees
- A village where the road leaves the map, which dinos that get through walk into

## Next: first playable version

### 7. Balance the ten waves

- [ ] A person has played all ten waves and agreed with the difficulty.

## Next: dinos flinch when hit

This changes only how the game looks.

- [ ] A dino flashes bright and jerks briefly when a spear or stone reaches it, without slowing down.
- [ ] A hit that armor fully absorbs shows no flinch.
- [ ] Its health bar drops at the same moment, not when the spear is thrown.
- [ ] The Playground has a button that shows a dino being hit.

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

## Next: a village to protect

Only for show: the player still has 20 lives, and each dino costs the same number as before.

### 14. Dinos damage the village

- [ ] As lives drop, the baskets go first, then the fence breaks, then the huts are damaged.
- [ ] Each thing breaks in a cloud of dust as a dino reaches it, and stays broken between waves.
- [ ] It is in ruins when the game is lost, and whole again in a new game.

### 15. Dinos raid the village

- [ ] A dino that gets through leaves the road for what it breaks, then runs off into the jungle.
- [ ] Small dinos carry food baskets away, raptors smash the fence and triceratops ram the huts.
- [ ] Villagers run and hide when a dino comes through the gate.

## Later

Split these into pull requests with acceptance criteria before starting them.

- Balance simulator, planned in [plans/balance-simulator.md](plans/balance-simulator.md)
- Sound and music
- More maps
- Tower upgrades
- Saving progress
- Publishing the game online
