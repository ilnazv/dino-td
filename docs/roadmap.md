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

## Next: first playable version

### 7. Balance the ten waves

- [ ] A person has played all ten waves and agreed with the difficulty.

## Next: tower animation

These change only how the game looks. Damage, timing and range stay the same, pausing freezes everything,
and motion and effects finish when a wave ends.

### Catapult

- [ ] It turns to its target, the arm swings up and the stone leaves from the cup, then the arm winds back
      down with a new stone.
- [ ] The stone tumbles in the air and lands with a burst of dust and debris that still shows the area hit.
- [ ] The Playground's Fire button works for it.

### Tar sprayer

- [ ] Tar bubbles in the vat, and the spouts spray drops only while a dino is in range.
- [ ] Slowed dinos drip tar as they walk.
- [ ] The Playground can show it spraying.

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
- More dino animation, such as being hit and falling over when defeated
- Sound and music
- More maps
- Tower upgrades
- Saving progress
- Publishing the game online
