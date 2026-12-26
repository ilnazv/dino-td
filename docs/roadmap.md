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
- Trees of a rainforest around the map: layered crowns with single leaves, palms, tree ferns and a few in blossom
- Big leaves, ferns, flowers, mossy rocks, fallen logs, mushrooms and two totems between the trees
- A detailed village: huts with layered straw, a gate with a skull and torches, a sharpened fence and a roast
- Over 30 things to break in the village, from jars and a cart to totems, and huts that fall in three steps
- Villagers go about their day, panic when a dino comes near, and hide in huts, behind the storehouse and in the jungle
- What the world around the map looks like, and two more worlds for later, are in
  [plans/around-the-map.md](plans/around-the-map.md)
- Buttons run the game at normal, double or triple speed
- Icons on the buttons and for lives, money and wave during a game, and pictures of the towers and of the dinos in the next wave
- Each tower says what it is good at and shows its numbers, before and after it is built
- The next wave can be started while others are still running, three seconds after the last one at the earliest
- Starting a wave while dinos are left pays a small bonus, which the start button shows
- Why the towers look as they do is in [plans/tower-looks.md](plans/tower-looks.md)
- Dragging the map with the left or middle mouse button moves the camera
- Catapults can be upgraded to a Big boulder or a Net of stones, and sell for 70% of everything spent on them
- The upgrade tree shows a tower's branches, compares an upgrade before buying it, and buys with the second click
- The simulated players and building plans of the balance command buy upgrades, and the report counts them
- The game opens on a map of the levels, a road through the rainforest with a clearing for each, in place of the menu
- Each place on the map looks like its level, the village stands where the road begins, and smoke and flags move
- After a first win the map shows the flag going up, the road growing and the next level opening. The win message leads there in place of its Next level button
- Levels open about twice as fast, and a cover with walking tracks shows while they are built
- Spear throwers can grow into a Hunting party and nets of stones into a Twin rockslide, which attack several dinos
- Or into a Harpooner and a Bone ballista, whose harpoons ignore armor and go through dinos in a line
- Or into Poison spears and a Frog rider, whose poison ignores armor and spreads from dinos that die of it
- Big boulders grow into a Quake trebuchet, which cracks the ground and throws dinos back
- Catapults can also throw a Hornet nest, whose hornets sting for a while, and as a Queen's palm chase dinos
- Tar sprayers grow into a Tar pool, which sticks to dinos, and a Tar idol, which holds them for a moment
- Or into Boiling lava and a Volcano, which burn all dinos in range through their armor
- Or into a Bitter brew and a Witch doctor, which take armor away, so that all other towers do more
- Villagers clear an object for free, in one wave for each of its tiles, and towers can then be built there
- Objects get smaller while they are cleared, as the dinos of the wave go: logs get shorter, ponds dry up
- Two villagers come out of a hut and walk to the object, work during waves, rest in between, cheer when it
  is gone and go home
- Wood is chopped, stone broken with picks, ponds emptied with buckets, plants pulled out, and bones and nests
  carried home
- Levels and waves balanced for upgrades and clearing: the first three for everyone, the last two for skilled players.
  What the upgrades are and why is in [plans/tower-upgrades.md](plans/tower-upgrades.md)
- `npm run tune` describes a tune in numbers, finds what is likely to sound wrong and writes it as sound files
- Music on the map of levels and in the levels, with a mute button and a volume that the browser remembers
- Drums join the music during waves and a horn when few lives are left, and winning and losing have their own tunes
- Four last calls for each kind of dino, and sounds for the Tar sprayer and all its upgrades
- Sound effects for fighting, building, upgrading, selling and lost lives, which stay clear in busy waves, and separate volumes for music and effects
- Simulated games run about twice as fast and still go exactly the same
- The balance report takes 25 seconds instead of 68, and the comparison of branches two and a half minutes instead of ten
- The balance reports remember their results and play only what a change touches, and can show one level or tower
- `npm run balance -- suggest` looks for small changes to the money and waves of a level that bring every player to the targets
- Players start with about half the money, and build up from what the dinos pay, which is more than before
- Getting through a wave pays money, which its announcement shows, and dinos pay less. Basic towers are cheaper and
  upgrades dearer, so that many towers beat a few upgraded ones. Compys are faster, and raptors have some armor
- A dino has the same stats in every wave and level, so levels get harder only by numbers, spacing and money
- A Pachycephalosaurus from Horseshoe on, brick red with a cracked dome, that charges when it is first hit
- A Parasaurolophus from Switchback on, with a long hollow crest, whose honk makes the dinos near it hurry
- A Stegosaurus from Crossing on, dark with six plates that glow like coals, each of which blocks a hit and falls off
- The Brood Mother, boss of the jungle, whom no level has yet: a giant bird in blood-red and black feathers with a nest of
  eggs on her back, who lays piles of eggs in the Playground, with booms and hoarse screams

## Next: three new dinos

What they look like, what they do and why is in [plans/new-dinos.md](plans/new-dinos.md).

### N7. Balance with the new dinos

- [x] All four players are as close to their targets on all five levels as before the new dinos, or closer.
- [ ] A person has played the levels where they come and agreed that each new dino is a problem of its own. With the ten
      levels below, these are Waterhole, Narrows and Serpent.

## Next: ten levels that teach the upgrades

Level 1 has only basic towers. Each win unlocks one branch of upgrades, and the next level teaches it. The levels, their
roads, the job of each branch and the first numbers are in [plans/ten-levels.md](plans/ten-levels.md). Built in this order,
the game works after every step. T1 to T4 replace the rule in [game-design.md](game-design.md#levels) that many basic
towers beat a few upgraded ones.

"Has one job" means here: for the same money, both upgrades of the branch clearly beat basic towers against the dinos of
the plan, and are no better than them against at least two other kinds. A test proves both.

### T1. One job for each spear branch

- [ ] Harpoons, Hunting party and Poison frogs each have the one job that the plan gives them.
- [ ] The descriptions and the dinos they are "good against" match what the tests prove.
- [ ] All five levels still pass their balance tests.

### T2. One job for each catapult branch

- [ ] Stone rain, Giant boulders and Hornets each have the one job that the plan gives them.
- [ ] A Parasaurolophus that is being stung by hornets does not honk, and the description says so.
- [ ] All five levels still pass their balance tests.

### T3. One job for each tar branch

- [ ] Deep tar and Lava each have the one job that the plan gives them.
- [ ] With Witch's brew next to them, other towers clearly beat the same money in basic towers against armored dinos.
- [ ] All five levels still pass their balance tests.

### T4. Unlock upgrades by winning levels

- [ ] In a new game Horseshoe teaches Stone rain, Switchback Deep tar, Crossing Giant boulders and Spiral Witch's brew. Each
      of these branches can be bought once the level before is won, also when playing an earlier level again.
- [ ] A locked branch is shown in the upgrade tree with the level that unlocks it, and cannot be bought.
- [ ] A branch that no level teaches yet can be bought from the start.
- [ ] Players who have already won levels have the branches for them.
- [ ] The simulated players buy only what is unlocked by then.

### T5. Show what was unlocked

- [ ] The win message shows the new branch, with pictures of both upgrades and the dinos it is good against.
- [ ] It comes only with the first win of a level.
- [ ] Before the first wave of a level, a hint names the branch it teaches.

### T6. Room for ten levels on the map

- [ ] The map of levels has places for ten levels along one road, and can be seen whole on a laptop screen.
- [ ] With five levels it looks finished, and the names do not overlap.

### T7. Stampede teaches Harpoons

Each new level, T7 to T11, also meets these:

- It has its road, objects, waves, a place on the map with its own landmark, and small details on the ground.
- An expert does clearly better with the branch it teaches than without it, and no other branch unlocked by then does
  better. The report of `npm run balance -- branches` shows it.
- It can be won without that branch.
- All four players are within 15 points of the targets in the plan.
- No kind of basic tower wins alone.
- Players who had won later levels can still play them.

<!-- -->

- [ ] Triceratops come one at a time along a nearly straight road, between Switchback and Crossing.

### T8. Waterhole teaches Poison frogs

- [ ] Pachycephalosaurus come in numbers. They no longer come to Horseshoe, Switchback or Stampede.
- [ ] Ponds cover some of the best tiles, so it matters what the villagers clear first.

### T9. Narrows teaches the Hunting party

- [ ] Stegosaurus come here first, on the smallest map of all.

### T10. Serpent teaches Hornets

- [ ] Parasaurolophus hurry a long stream of dinos. They no longer come to Switchback or any other level before.

### T11. Loop teaches Lava

- [ ] Compys run between stegosaurus, and the road crosses itself once.

### T12. Horseshoe and Switchback teach their branches

- [ ] Horseshoe has swarms of compys for Stone rain, and Switchback packs of raptors for Deep tar.
- [ ] Both meet the points for each new level under T7.
- [ ] Valley is won with basic towers only, and all four players are within 15 points of its targets.

### T13. Crossing teaches Giant boulders

- [ ] Dense herds of triceratops come, and the level meets the points under T7.

### T14. Spiral teaches Witch's brew

After B2 to B5, as the Brood Mother has to be there.

- [ ] Every kind of dino comes, and the Brood Mother in the last wave.
- [ ] No other branch helps more against the Brood Mother and her brood than Witch's brew.
- [ ] The level meets the points under T7, with the targets of B5.

### T15. A person plays all ten

- [ ] A person has played all ten levels in order and agreed that each one teaches its branch and is harder than the one
      before.

## Next: the Brood Mother

Built before T14. The boss of the jungle, in the last wave of Spiral. What she does and her first numbers are in
[plans/bosses.md](plans/bosses.md).

### B2. She comes in the last wave

- [ ] She walks in wave 10 of Spiral, and a test proves that no other wave of any level has a boss.
- [ ] Her booms and scream are heard when she arrives, and her heavy steps as she walks.
- [ ] A wide health bar at the top shows her name and health while she is on the map.
- [ ] Letting her through costs 10 lives and breaks that much of the village.
- [ ] Tar slows her half as much, and she cannot be held or thrown back.
- [ ] The announcement of wave 10 shows her picture and says that she is a boss.
- [ ] An expert still wins Spiral within 15 points of the target.

### B3. She lays eggs

- [ ] She stops and lays a pile of eggs on the road, and can be seen getting ready for it.
- [ ] The pile shakes before it hatches. The first brings 10 compys, the second 20, the third 5 raptors, the fourth 5
      raptors and 10 compys, and every one after that 10 raptors and 20 compys, until she is defeated.
- [ ] Catapults, hornets and lava can smash the pile. It shrinks, fewer dinos come out, and none if it is gone.
- [ ] The wave ends only when no pile is left, and a saved game with a pile plays on exactly as before.
- [ ] The game stays smooth while the biggest pile hatches in the middle of wave 10.
- [ ] The announcement of wave 10 explains the skill.

### B4. She speeds up when eggs hatch

- [ ] When a pile hatches, she walks faster for a moment, which can be seen and heard.
- [ ] She does not when the whole pile was smashed, and two piles do not add up.
- [ ] The announcement of wave 10 explains the skill.

### B5. Make Spiral harder

- [ ] The targets for Spiral go down to 0% for beginners and casual players, 55% for experienced ones and 80% for
      experts, and all four players are within 15 points of them.
- [ ] Waves 1 to 9 of Spiral are not easier than before.
- [ ] No kind of tower wins alone, and at least three building plans win.
- [ ] A person has beaten her, and agreed that she is hard but fair.

## Next: first playable version

### 7. Balance the ten waves

- [ ] A person has played all ten waves and agreed with the difficulty.

## Next: automatic balancing

`npm run balance` plays as a beginner, a casual, an experienced and an expert player. The targets for them are in
[game-design.md](game-design.md#levels).

### 21. Where each player struggles

- [ ] The balance report shows, for each player and level, the wave in which they usually lose.
- [ ] It shows the lives they have left when they win, and the money they have left unspent.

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
- [ ] It shows the game's own numbers next to the changed ones, and all levels next to each other.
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
- Rewards for clearing objects. Ideas, where the best ones also make it tempting to leave the object alone:
  - Termite mound and old nest: eggs worth money, or compies that swarm out
  - Dino skeleton: bones that pay for part of a tower
  - Berry bush: gives back a life when cleared, or a little money each wave while it stands
  - Fallen log and tree stump: wood that makes the next tower cheaper
  - Boulder and mossy rocks: stone for one stronger volley of the catapults
  - Snapping plant: bites dinos that pass while it stands next to the road
  - Standing stones: a rare secret
  - Pond and giant leaf plant: nothing yet but their tiles
- Perks
- A second map, which opens with an animation when every level of the first is won. It and its levels look
  different: the river valley or the red highlands, drawn and waiting in
  [plans/around-the-map.md](plans/around-the-map.md), with some of the dino looks that wait for later themes, such
  as Gecko, Night streak and Mossback. Needs new levels, and a way to go from one map to the other
- A third map, with the world and the dino looks that are left
- A boss for each of these maps, from the ideas in [plans/bosses.md](plans/bosses.md)
- Saving a game to continue later
