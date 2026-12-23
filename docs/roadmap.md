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

## Next: first playable version

### 7. Balance the ten waves

- [ ] A person has played all ten waves and agreed with the difficulty.

## Next: ready for more content

Prepares the code for more levels, dinos, towers, upgrades, perks and worlds, for games that run without
being drawn, and for more than one renderer. Built before the Playground items below. Unless an item says
otherwise, the game plays and looks exactly as before.

### 12. Recorded games

- [ ] A test plays fixed games and fails if any of them goes differently than recorded, step for step.
- [ ] One command records them again, for changes that are meant to alter the rules.

### 13. Ids for content

- [ ] Levels, dinos and towers have ids, and commands name a tower by its id.
- [ ] Each level lists the towers it offers. The buttons and number keys follow that list.
- [ ] A test proves that a tower the level does not offer cannot be built.

### 14. Copyable game state

- [ ] A game saved as JSON halfway through a wave and loaded again ends exactly like the original.

### 15. Events

- [ ] Each step reports what happened: shots, landings, hits, defeats, escapes, and waves starting and ending.
- [ ] Hits and defeats name the tower that caused them.
- [ ] The renderer draws every shot, even when one frame covers many steps.

### 16. Damage on impact

- [ ] A spear does its damage when it arrives, not when it is thrown. It still never misses.
- [ ] Towers do not aim at dinos that spears already in the air will defeat.
- [ ] `npm run balance` gives the same wins as before, and nearly the same lives left.

### 17. Game session

- [ ] One class runs a game: its clock, commands, pausing and restarting. It needs no browser.
- [ ] A test runs two sessions side by side, and each ends exactly as it does alone.
- [ ] The balance simulation plays through the same class.

### 18. Attacks as data

- [ ] What a tower is and how it attacks are separate, so two towers can share one kind of attack.
- [ ] A test adds a new tower with an existing attack as data alone, and it fights.

### 19. One place for stats

- [ ] The rules, the renderer and the interface get a tower's or dino's numbers from one function each.
- [ ] A test proves that changing a tower's range there changes its aim, its drawn range and its panel.

### 20. Renderer contract

- [ ] `main.ts` uses the renderer only through a small interface, which has a way to shut it down.
- [ ] Shutting a renderer down and starting another on the same page works and frees its resources.
- [ ] A test enforces the import rules in `CLAUDE.md` for every folder.
- [ ] Code outside the simulation cannot change the world without a type error.

### 21. One file per look

- [ ] Everything about how one dino or tower looks and moves is in one file of its own.
- [ ] A dino or tower without a look is drawn as a plain placeholder instead of breaking the game.
- [ ] How a shot is drawn depends on its tower's look, not on whether it splashes.

### 22. Themes

- [ ] The jungle, the village and the ground's colours form one theme, and each level names its theme.
- [ ] A test draws a level with a second, plain theme.

### 23. Second renderer

- [ ] In development, `/?renderer=2d` plays the game seen from straight above, drawn without Three.js.
- [ ] The built game leaves it out.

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
- Choosing a level, with a second one
- Tower upgrades
- Perks
- More worlds, which only look different at first
- Saving progress
- Publishing the game online
