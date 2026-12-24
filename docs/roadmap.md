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
- A main menu with Start and a list of levels, where winning one unlocks the next, and buttons to restart a game or leave it for the menu
- A Next level button in the win message, which starts the following level without the menu
- Each wave is announced before it starts: how many dinos of each kind, and their stats
- A second level, Horseshoe, with its own map and waves; tests check the path and balance of every level
- Three more levels: Switchback, Crossing and Spiral, where paths cross themselves and shadows fit any map
- Painted grass and a dirt road instead of chequered tiles, with a grid of the tiles while a tower is picked
- The map is a clearing in a painted jungle floor, and the road runs on through the village without an edge
- Flowers, grass, stones, leaves and footprints on every map, wilder in later levels
- Jungle objects on Valley, such as a pond and boulders, block building and show their name when clicked
- Every level has its own arrangement of objects, and still needs a mix of towers to win
- The balance command also plays as a casual player, compares changed numbers, and uses all cores
- An easier game: weaker triceratops in closer herds, bigger compy swarms, stronger spears, weaker catapults
- Tighter money and levels that get harder one by one, with the money each level and wave needs in the balance report
- Dinos have joints: knees, necks, jaws and tails bend, and each kind has its own walk
- Compies are Sunny: yellow with tiger stripes, and with eyes, a mouth, arms and toes
- Raptors are Tiger: orange with dark stripes, red spikes and a big claw on each foot
- Triceratops are Classic: blue-grey, with three horns and eyes painted on their frill
- The Playground is online too, at <https://ilnazv.github.io/dino-td/playground.html>
- The balance command plays as four players, from beginner to expert, and compares their wins with targets
- Each kind of dino has three ways to go down, such as a backflip, a skid on its chin or a roll onto its back
- A theme chooses the look of each kind of dino, and compies have three more: Jungle chick, Gecko and Bandit
- Raptors have three more looks: Plumed hunter, Night streak and Frilled
- Triceratops have three more looks: Mossback, Sunset and Bone tank, which wait for later themes like the others
- Spear throwers are a hunter on a wooden lookout, who throws flint spears with the whole body
- Catapults are log mangonels from the village that throw mossy boulders, which leave a dent
- Tar sprayers are a copper cauldron over a fire that boils over and rains tar
- Why the towers look as they do is in [plans/tower-looks.md](plans/tower-looks.md)

## Next: first playable version

### 7. Balance the ten waves

- [ ] A person has played all ten waves and agreed with the difficulty.

## Next: a rainforest around the map

The world around the map gets as much detail as the dinos and towers. What was chosen, and the two worlds kept for
new maps, are in [plans/around-the-map.md](plans/around-the-map.md). In every step, nothing around the map hides a
tile of it, on any level.

### 23. Rainforest trees

- [ ] On all five levels, layered trees with single leaves, tall trees, palms and tree ferns replace the round
      ones. A few are golden or in pink blossom.
- [ ] Trees of one kind differ from each other, and a level looks the same each time it opens.
- [ ] Dinos still walk out from under trees.
- [ ] Without a graphics card, a frame on Valley takes at most 55 ms on the computer where it takes 42 ms today.

### 24. Rainforest floor

- [ ] Big leaves, ferns, flowers, mossy rocks, fallen logs, mushrooms and carved totems stand between the trees.
- [ ] The clearing stays clearly brighter than the forest around it.
- [ ] The limit of 55 ms still holds.

### 25. A detailed village

- [ ] Huts have layered straw roofs, stone footings and a door with a hide, and each has its own colour.
- [ ] The gate has a skull, tusks, torches and banners, and the fence is sharpened. Baskets are woven, and meat
      roasts over the fire.
- [ ] Everything that breaks today still breaks, in the new style, and is whole again in a new game.
- [ ] The game does not visibly stutter when something breaks.

### 26. More to break in the village

- [ ] At least 30 things can break instead of 16, and at most a quarter of them are the fence and the gate.
- [ ] New ones stand between the huts: a fish rack, drying hides, clay jars, a meat spit, a weapon rack, log benches,
      totems, torches, a cart and a storehouse on stilts.
- [ ] Huts break in three steps instead of two: the roof tears, a wall falls in, and then only ruins are left.
- [ ] Small dinos go for all food, raptors for the gate, racks, totems and torches as well as the fence, and
      triceratops for the huts, the cart and the storehouse.
- [ ] Each life lost breaks at least one thing, damage spreads over the village instead of finishing the fence
      first, and all is in ruins when the game is lost.

### 27. Villagers panic and hide

- [ ] At least six villagers, who look like the hunter on the spear thrower, cook, carry and talk while it is calm.
- [ ] When a dino comes within a few tiles of the village, they jump, throw up their arms and run, before it reaches
      the gate.
- [ ] Some run into the jungle, and others hide in huts and behind the storehouse and peek out.
- [ ] When a dino breaks a hiding place, whoever is in it runs on to the jungle. Nobody is hurt.
- [ ] They come back carefully once no dino is near, and stay away from ruins until a new game.

## Next: automatic balancing

`npm run balance` plays as a beginner, a casual, an experienced and an expert player. The targets for them are in
[game-design.md](game-design.md#levels).

### 21. Where each player struggles

- [ ] The balance report shows, for each player and level, the wave in which they usually lose.
- [ ] It shows the lives they have left when they win, and the money they have left unspent.

### 22. Suggest numbers

- [ ] One command tries changes to rewards and wave sizes, and suggests the smallest ones that bring every player
      close to the targets.
- [ ] It checks its suggestions on games it did not use to find them, and never changes the game's files.
- [ ] One kind of tower alone still loses with the suggested numbers.

## Next: balancing screen

The goal for balancing: a development page, `/balance.html`, where a person tunes the game by hand with sliders
and sees at once what it does. Like the Playground it is served by `npm run dev` and left out of the built game,
and it always uses the game's own rules.

### 12. Tune the waves of a level

- [ ] Any level can be picked, and its ten waves are listed with their groups of dinos.
- [ ] Sliders change how many dinos a group has, when it starts and how far apart they walk. Groups can be added
      and removed.
- [ ] Each wave shows its number of dinos and the money it pays, which follow the sliders.
- [ ] Changes survive a reload, are marked, and can be undone one by one or all together.

### 13. Tune dinos, towers and money

- [ ] Sliders change every number of each dino: health, speed, armor, reward and lives lost.
- [ ] They change every number of each tower, and the starting money and lives.
- [ ] A dino's numbers can be changed for every level or for the picked one only.

### 14. Play what was tuned

- [ ] A button starts the picked level in the real game with the changed numbers.
- [ ] A game can start at any wave, with a chosen amount of money, to try a late wave without playing the first ones.
- [ ] The game shows clearly that it runs on changed numbers.

### 15. See the difficulty

- [ ] A chart shows, for each wave, the money earned and the money needed, as in `npm run balance`.
- [ ] It follows a change of a slider within a few seconds, while the page stays usable.
- [ ] It shows the game's own numbers next to the changed ones, and all five levels next to each other.
- [ ] It warns when one kind of tower wins alone or a level is easier than the one before.

### 16. Keep the result

- [ ] A button saves the changed numbers into the game's data files, and the game then plays by them.
- [ ] The saved change shows only the numbers that were changed, so it can be reviewed in a pull request.
- [ ] Numbers that make no sense, such as a speed of 0, cannot be saved.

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
- More worlds, which only look different at first. A river valley and red highlands are drawn and waiting in
  [plans/around-the-map.md](plans/around-the-map.md)
- Saving a game to continue later
