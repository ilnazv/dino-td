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
- The village breaks piece by piece as dinos get through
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
- After the first wave, each next one starts by itself 10 seconds after the last dino came out, or earlier when the player wants
- A wooden medallion on the map, where the road comes in, starts the next wave while others are still running or once the map is clear. Its
  ring runs out evenly until the next wave comes, the bonus falls with it from 10 to 1 money, and pointing at it shows how many dinos of each kind come
- Pausing stops the game completely and opens a menu, and restarting or leaving a level asks first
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
- Or into Boiling lava and a Volcano, which burn all dinos in range through their armor, hotter the more there are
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
- Getting through a wave pays money, and dinos pay less. Basic towers are cheaper and
  upgrades dearer, so that many towers beat a few upgraded ones. Compys are faster, and raptors have some armor
- A dino has the same stats in every wave and level, so levels get harder only by numbers, spacing and money
- A Pachycephalosaurus, brick red with a scarred bald scalp, that charges when it is first hit
- A Parasaurolophus from Serpent on, with a long hollow crest, whose honk makes the dinos near it hurry
- A Stegosaurus from Crossing on, dark with six plates that glow like coals, each of which blocks a hit and falls off
- The Brood Mother, boss of the jungle: a giant bird in blood-red and black feathers with a nest of eggs on her back, who
  lays eggs, with booms and hoarse screams
- She walks in the last wave of Spiral, with a wide health bar at the top. She costs 10 lives, tar slows her half as much,
  and nothing holds her or throws her back
- She lays piles of eggs on the road, each worse than the one before. Compys and raptors hatch from them, unless
  catapults, hornets or lava smash them first. Whenever a pile hatches she screams, and
  the dinos near her walk faster for a moment
- Towers, people, huts, objects and small dinos are drawn smaller and big dinos are not, so that the map looks wide and
  the big dinos huge
- Each branch of the spear thrower beats basic towers against some dinos and not against others, which a test proves.
  Harpoons are for triceratops, Poison frogs for Pachycephalosaurus, and the Hunting party for
  Stegosaurus, raptors and Parasaurolophus
- Each branch of the catapult does the same. Giant boulders are for triceratops, Stone rain for everything without armor, and Hornets for
  raptors, compys, Stegosaurus and Parasaurolophus, which do not honk while they are stung
- The branches of the tar sprayer do too. Deep tar is for raptors and compys, as nobody can run through it, Lava for dense crowds,
  also between Stegosaurus, and Witch's brew for triceratops and the Brood Mother, next to towers that do the harm
- Winning a level unlocks the branch of upgrades that the next one teaches. A locked branch says in the upgrade tree which
  level to win, and a branch that no level teaches yet is there from the start
- The first win of a level shows the branch it unlocked, and each level names the branch it teaches until its first wave
- The map of levels has one road with room for ten levels, over which the levels there are spread evenly
- Stampede, a level between Switchback and Crossing with a nearly straight road, on which triceratops come one at a time. It
  teaches Harpoons
- Waterhole, a level after Stampede where ponds cover some of the best tiles and Pachycephalosaurus come in long streams. It
  teaches Poison frogs. Their thick skulls stop spears, and nothing slows them while they charge
- Narrows, the smallest level, after Waterhole. Stegosaurus come here first, and it teaches the Hunting party
- Serpent, after Narrows, with one long stream of dinos that Parasaurolophus hurry. A honk reaches further, and tar does not
  slow those that hurry. It teaches Hornets, whose swarms are bigger
- Loop, between Narrows and Serpent, where the road crosses itself around a tight loop and compys run between Stegosaurus. It
  teaches Lava. Valley has only basic towers now, as every branch is taught by a level
- Horseshoe has swarms of compys with raptors behind, for Stone rain, which aims at the biggest crowd now. Switchback has one
  long stream of raptors for Deep tar
- Crossing has dense herds of triceratops one after the other, for Giant boulders, which cost less and come more often
- Witch's brew is the best help against the Brood Mother on Spiral. Her armor is thicker, and brew takes it all
- At most 60 dinos are on the map at once, not counting the boss and her young. The last two levels had up to 181
- Casual players win about 30% of their games on the last two levels, which have a gentler wave 8. The targets
  are ranges now. How to balance the game is a skill, with the decisions so far
- Dinos walk as a loose herd, spread over the road, and turn smoothly in its corners. The rules did not change
- The Playground plays the ride home, the first shot of the jungle's intro, seen from the neck of a triceratops
- The ride home has grass next to the road, morning light and dust that drifts past
- The intro goes on: everything stops, eyes blink violet, the triceratops throws you off, and you run from the herd
- The intro ends: people stand up to the raptors, the camera flies up to the game's view of Valley, and lines tell the story
- The intro greets new visitors once, with Skip, and Play at the end. A button on the map of levels plays it again
- The intro has sound from the first click on: a tune for the ride, silence, drums for the run and a melody for the title
- The intro waits for a Play button, so that it is heard from its start, and then turns into the first level
- The intro sounds like a trailer: an orchestra, a choir, big drums, roars and a living jungle, in stereo and in one big hall
- The browser remembers the version of the game played last, and players with won levels from an older one can start over
- Upgrades grow out of the selected tower on the map as medallions on vines, in place of the panel at the bottom
- Objects are cleared with a medallion that stands over them on the map, in place of the panel in the corner
- Clicking free grass shows the towers around it, in place of the bar at the bottom left
- Sessions on one computer take turns with tests, browser tests and balancing, instead of slowing each other down
- Rivers in the rules: no tower stands in one, and dinos that walk through a ford lose tar, poison and brew
- Rivers in the 3D scene: flowing water with sand and stones along it, fords where the road shows through, and dinos
  that splash
- The meadow along the Great River: sunny grass with sand, reeds, lilies and trees that stand apart, and a theme where
  the jungle ends
- Looks along the river for the four hardest dinos of the jungle, which came along: Mossback, Bullseye, Sailback and the
  new Lilyplate, a Stegosaurus with plates like lotus petals
- A map of its own for the Great River, with three fords and room for ten levels. Once every level of the jungle is won, the
  road leads on to it and back
- The first three levels of the Great River: Last of the Jungle, Reed Bank and The First Ford
- The Baryonyx, which dives at every ford, where nothing reaches it
- Lily Pools and Twin Fords along the Great River, where the Baryonyx comes
- Heron Bend, where flocks of Halszkaraptors leave the road and swim past the towers
- The river's intro has music and sounds of its own, which stop for a moment when all dinos look up the stream
- The river's levels 4 to 10 are balanced: all four simulated players win as often as planned
- The river has an intro: people carry their village up the stream, and dinos follow
- Sailjaw's Deep, the last level of the river, with Old Sailjaw, a boss who floods the banks with a roar and dives at fords
- The Rapids, with three fords and all dinos of the river together
- Driftwood Island, where Dilophosaurus spit mud at towers, which then see half as far
- High Water, where the river rises over its banks in some waves and stops the towers there
- Each win unlocks an upgrade for each of two different towers, and the next level teaches both. A locked second upgrade is
  shown with the level to win
- Horseshoe to Waterhole have dinos for both upgrades that they teach: raptors between the swarms for the Tar pool, raptors
  further apart for the Hunting pair, herds for the Big boulder, and clumps for Boiling lava. Hunting pair and Hunting party
  are stronger, Tar pool and Boiling lava cheaper, and the Volcano dearer
- Narrows to Spiral have dinos for both upgrades too: crowds of compys between Stegosaurus on Loop, bursts of raptors after
  the hurried stream on Serpent, and clumps of Pachycephalosaurus on Spiral. Most second upgrades were worth less than one more
  tower with the first, so they are cheaper or stronger, and the Brood Mother has a little more armor
- All ten levels are balanced for the upgrades that they teach: all four simulated players win as often as planned
- Waves that start by themselves sooner made some levels harder for casual players, above all Stampede, Last of the Jungle, High Water,
  Driftwood Island and Loop, and Crossing and Spiral for experienced ones. Only Valley and Horseshoe are balanced for it: raptors open the last wave of
  Valley, and run closer together from wave 8 on Horseshoe, so that one kind of tower still never wins. The others wait for one round at the end
- The simulated players and building plans use rock ledges where they are worth their price
- Geysers in the road bubble, steam and then blow, and throw back the dinos on them, on a small map in the beta
- Geyser Road, a level of the highlands with a long road over two geysers
- Echo Canyon, the last of the ten levels of the highlands, where flyers, diggers, clubs and a geyser come together
- The Hollow has a look: blue moss, a violet road, tall mushrooms, crystals and ferns that glow, and a bright stream, and a theme where the ashes go over
  into it. Only two test levels show it: `/beta/?level=moss-bed` and `/beta/?level=crater-rim`
- Lava beds that erupt and send dinos to a side track, on a small map at `/beta/?level=eruption-trial`. The cracks glow a wave ahead, and the button for
  the next wave says what comes
- The Kentrosaurus, which bursts where it falls. Smoking Field brings it
- The Tyrant King's roar, which stops the towers with people on the worse side of the road, and shows beforehand how far it reaches,
  and his meals: he snaps up a smaller dino near him and gets health back
- Burnt Pines, the second level of the Ashlands, where Coelophysis eat what falls.
- The fifth page of the map, the Ashlands, with a stream of lava and a mountain of fire. It opens when every level of the pass is won. Its first level is
  Black Snow, where the snow of the pass ends in ash. Triceratops Bone tank, Ankylosaurus Slagback and Pachyrhinosaurus Ashguard have new looks there,
  with the same numbers.
- First Lava, the third level of the Ashlands. Its one bed erupts near the village in wave 5, and the side track around it is long.
- Basalt Steps, the fourth level of the Ashlands, with a bed inside a wide bend. While it is full of lava the dinos leave the bend out, and later the best
  places are on its black rock.
- Smoking Field, the fifth level of the Ashlands, with tight bends and Kentrosaurus. A tower two tiles from the road is safe from their bursts, and one next to it
  is not.
- The Glass Road, the sixth level of the Ashlands, one long straight past black glass, where Dimetrodon heal the herd around them.
- Two Eruptions, the seventh level of the Ashlands. The second bed erupts in the wave in which the first one cools. Behind every fork before a lava bed three arrows on the
  road show the way that the next dino takes.
- Ember Night, the eighth level of the Ashlands, a long road at night with one lava bed. Pachyrhinosaurus catch the spears for the Dimetrodon that heal them.
- The Crater's Edge, the ninth level of the Ashlands, along the rim with two lava beds. All dinos of the Ashlands come, and the cracks in the ground shine blue.
- Throne of the Tyrant, the tenth level of the Ashlands. The lava cools before the Tyrant King arrives in the final wave.
- The sixth page of the map, the Hollow, whose road follows the rim of the crater and then winds inwards. It opens when every level of the Ashlands is
  won. Its first level is The Way Down, from the ash into the moss, without any dark. Pachyrhinosaurus Moonshield, Ankylosaurus Glowcap,
  Kentrosaurus Sporeback and Dimetrodon Moonfan have new looks there, with the same numbers.
- Last Embers, the second level of the Hollow and the first dark one, where pools of lava light all of the road but its end.
- Glow Moss, the third level of the Hollow, with crystals at two bends and a stream along the dark road. A Glowcap and the place where a Sporeback
  burst light up the dark too, and villagers walk around campfires and crystals. Lamps reach 1 tile, so there plans that use the light win far more often than the same towers
  in the dark.
- Mushroom Hall, the fourth level of the Hollow, where a tap wakes one of three mushrooms for each wave.
- Firefly Bridge, the fifth level of the Hollow, where fireflies light the bend on one side of a stream or the other.
- Crystal Steps, the sixth level of the Hollow, with many tight bends and the first Troodons.
- The Quiet Road, the seventh level of the Hollow, long and dark, with the first Leaellynasauras.
- Roots of the Jungle, the eighth level of the Hollow, two loops where Troodons, Leaellynasauras and the travellers come together.
- No Moon, the ninth level of the Hollow, with all of its regular dinos and two campfires as the only lights.
- The Hollow's 29-second intro, from the village of bones to the night the mask found him. Music and effects approved with the film on 2026-12-31
- Nightwing's Roost, the tenth level of the Hollow, with a campfire at each end of the loop. Nightwing comes only in its last wave.
- `npm run balance -- branches taught` compares the upgrades that each level teaches: alone, together, and with all that were
  unlocked before
- Red Steps, a level of the highlands where rock ledges between three lanes decide
- Thunder Mesa, the last level of the highlands, where the road goes around a mesa and Thunderfoot comes in the last wave. He
  comes last, so his slabs cannot be cleared there and only take building space
- The look of the Red Highlands: golden grass on red earth, layered cliffs, umbrella trees, hot springs, the bones of a giant and a
  narrow creek, and a theme where the river's meadow goes over into it. It can be seen with `/beta/?level=red-earth`
- Rock ledges, from which towers reach 30% further for 50% more money, on a small map at `/beta/?level=ledge-trial`
- The Oryctodromeus, the small digger of the Red Highlands, which goes below at soft ground until a stone brings its tunnel down
- The Ankylosaurus, which stops towers with the club on its tail. It comes in Painted Cliffs for the first time
- The Ashlands have a look: ash, black cliffs, basalt, burnt trees, glowing cracks and a stream of lava. `/beta/?level=cinder-field`
  shows it without any rules of its own
- The simulated expert is gone. The experienced player checks what levels teach in one and a half minutes instead of half an hour,
  and knows better what poison does and that some dinos charge
- `npm run balance -- suggest` also measures whether the upgrades that a level teaches help there, and never suggests too many dinos at
  once or a level that one kind of tower wins alone
- It can change the pay of single waves and single groups of dinos too, finds good numbers sooner, and prints them ready to copy
- Ten levels of the jungle and the river balanced again, so that on every released level each player wins as often as planned
- The look of the Frozen Pass: blue-white snow with red earth between it, a frozen stream, snowy conifers, cliffs under snow and hot springs.
  It can be seen with `/beta/?level=first-snow`
- The Troodon in the Playground, which steals money at towers and loses all of it when it is defeated. Crystal Steps brings it
- Coelophysis, for the Ashlands: it eats the bones of dinos that fell, and gets bigger and tougher with each meal. Burnt Pines brings it
- The Pachyrhinosaurus, whose shield takes the spears meant for others. It first appears at Whistling Pines
- The Sinosauropteryx for the Frozen Pass, which press into a ball until a stone scatters them. They first appear at Lost Camp
- The Cryolophosaurus for the Frozen Pass, which freezes towers from Avalanche Gap on
- Winterclaw, the boss of the Frozen Pass, with its look, walk and sounds at Winterclaw's Peak
- Winterclaw's blizzard, in which towers in the cold see half as far, on a small map at `/beta/?level=winterclaw-trial`
- Winterclaw's ice claws, which send spikes of ice to the two nearest towers, on the same map
- The fourth page of the map, the Frozen Pass, which opens when every level of the highlands is won, and its first level, Snow Line, where golden
  grass ends in snow. Triceratops Woolly, Stegosaurus Icicle and Ankylosaurus Icebreaker have new looks there, with the same numbers
- White Creek, the second level of the Frozen Pass, along a frozen creek with fires by the best places
- Warm Springs, the third level of the Frozen Pass, where a plan on warm tiles does clearly better than the same one in the cold
- The Ice Bridge, the fourth level of the Frozen Pass, whose road runs over a frozen river for a long stretch
- Whistling Pines, the fifth level of the Frozen Pass, where Pachyrhinosaurus guard others, so that spears need stones beside them. Only Bone
  ballistas do without, as they go on through a shield
- Burned-out campfires that the crew lights, and Lost Camp, the sixth level of the Frozen Pass, with four of them and Sinosauropteryx in crowds
- Avalanche Gap, the seventh level of the Frozen Pass, with heaps of snow on the best tiles and Cryolophosaurus. Ice around a tower melts in half the
  time where it is warm, and the club of an Ankylosaurus breaks it
- Ice around a tower breaks after three clicks, each of which shows and is heard. No level needs it: the simulated players win without
- Blue Cave, the eighth level of the Frozen Pass, where the road goes over ice twice, and the Pteranodon of the pass, which drops a
  Sinosauropteryx behind the ice
- Grey Snow, the ninth level of the Frozen Pass, where all of its dinos come, one fire burns, and grey snow turns to ash towards the end
  of the road
- Winterclaw's Peak, the last level of the Frozen Pass, with Winterclaw in its last wave. The road winds up around a peak, and only its two
  ends are warm
- The Ashlands' intro shows the first morning through the eyes of what called the dinos. The tune of the ride returns as the mask cracks
- The pass's intro with music, snow and fire: in a snowstorm, tracks lead to small dinos that warm themselves at a fire, until something calls them
- The beta at `/beta/` has everything that is not released, and a gate for each world keeps it out of the game. Its map lists the levels
  that are on no map, to try them out
- The third page of the map, which opens when every level of the river is won, and its first level, Where the Grass Dries, with green
  meadow on the side that players come from
- New looks in the highlands for the four dinos that came along: Triceratops Sunset, Stegosaurus Shieldbearer, Baryonyx Redfin and
  Dilophosaurus Dustcrest, with the same numbers
- Creek Bed, the second level of the highlands: a road along the creek, and the first rock ledge near the village
- Drums, wind and wingbeats in the highlands' intro. A flock flies over a herd of many kinds. Something on a far rock is gone after a Pteranodon flies past.
- The Long Ledge, a level of the highlands with a long straight below four rock ledges, where families of Oryctodromeus dig past the towers
- Bone Valley, a level of the highlands with a wide bend around old bones, which Pteranodons cut across
- First Frost, the ninth level of the highlands, with all its dinos and the first snow, which lies on Thunder Mesa too
- Painted Cliffs, a level of the highlands with tight bends, where a cheap tower close to the road is a bait for the Ankylosaurus
- The Pteranodon of the Red Highlands, which flies across bends where only what is thrown straight hits it, and drops an Oryctodromeus
- Ice on the road, on which dinos slide, hard to slow and easy to throw back, on a small map for developers
- Thunderfoot's look and walk, with five slabs of cliff that fall off his back.
- Thunderfoot's skills: a stomp that stops towers, and slabs that block tiles until the crew clears them
- The look and the walk of the Tyrant King, the boss of the Ashlands: his crust falls off below half his health
- The Leaellynasaura in the Playground, at which no tower aims until something sticks to it. It waits for the last world too
- Nightwing, the boss of the Hollow, in the Playground and at `/beta/?level=nightwing-trial`. It flies across a loop to a ring on the road.
  Only spears, harpoons and frogs can hit it in flight. Halfway across, it puts out all lights but fire. They return one by one within 8 seconds. Not balanced yet
- The Dimetrodon, whose warmth heals the dinos near it. The Glass Road brings it
- Maps can be dark: towers aim only at what campfires, crystals, lava and the lamps of towers light up, or at dinos that something sticks to. For trying it out there is
  `/beta/?level=dark-trial`. A picked tower shows its light and where on the road it would aim
- Cold ground, on which towers that throw are a third slower, and the fires, springs and lava that keep it warm, on a small map for developers
- In the beta, a win gives one to three stars, for the lives that are left. The win message shows them and says what gives more, and
  they hang from the names of the levels on the map

## Releasing worlds

New worlds are only in the beta until the user releases them ([decision](decisions/0010-beta-and-gates.md)). Each of these is a pull request that opens
one gate in `src/gates.ts`, once all steps of that world are done, it is balanced, and the user has played it.

- [ ] The Red Highlands
- [ ] The Frozen Pass
- [ ] The Ashlands
- [ ] The Hollow

## Finishing the new worlds

Finish the Pass, Ashlands and Hollow in map order. Keep going between steps without waiting for a play test.
P21, A20 and D20 cover the pass, the Ashlands and the Hollow. All three remain in beta.

- [ ] Have a person listen to the new dino sounds.
- [x] Watch the Pass intro in motion. Compare the three earlier intros before and after
      [#327](https://github.com/ilnazv/dino-td/pull/327), which changed the shared film set and dust. All 36 frames sampled across those films matched. The Pass approach was fixed in #342.
- [x] Moonshield and Moonfan keep the usual rules for light and tar. Their glow is only for show.
- [x] After D16 and before D17, the user was asked about points 3 to 8 in
      [the Hollow plan](plans/hollow.md#to-decide). All six recommendations were accepted on 2026-12-31.

### Notes for P21, A20 and D20

These are clues from a few simulations with rough numbers. Use the targets in `scripts/balance/targets.ts`.
Start with waves 5 to 7, where casual players usually lost. Check for more than two Ankylosaurus together,
especially in the Pass and when waves start early. Gaps of 27 seconds worked in the Highlands and 32 on longer Ashlands roads.

- **Pass.** At Warm Springs 8 of 12 upgrade plans never won on warm tiles. Casual players won 60% at Blue Cave and Grey Snow.
  At Winterclaw's Peak beginners won 0%, casual players 30% and experienced players 100%.
- **Ashlands.** Casual wins were 2/4 at Burnt Pines, 6/6 at First Lava, 5/6 at Basalt Steps, 6/6 at Smoking Field,
  3/6 at The Glass Road, 4/6 at Two Eruptions and 2/4 at The Crater's Edge. Check catapults alone at The Crater's Edge
  (1/1, experienced players won 4/4) and Ember Night (3/3, with casual players at 5/6 before the last change).
  Revisit A12 (healing took hornet nests from 8 to 15) and watch for Dimetrodon overtaking their shields near the village.
- **Hollow.** Check whether Mushroom Hall needs its mushrooms to win and whether crystals at Roots of the Jungle reveal
  Leaellynasauras too easily. The Quiet Road has no crystal on purpose. With one, players without tar lost no lives.

## Next: three new dinos

What they look like, what they do and why is in [plans/new-dinos.md](plans/new-dinos.md).

### N7. Balance with the new dinos

- [x] All four players are as close to their targets on all five levels as before the new dinos, or closer.
- [ ] A person has played the levels where they come and agreed that each new dino is a problem of its own. With the ten
      levels below, these are Waterhole, Narrows and Serpent.

## Next: ten levels that teach the upgrades

Level 1 has only basic towers. Each win unlocks two upgrades, and the next level teaches them. The levels, their
roads, the job of each branch and the first numbers are in [plans/ten-levels.md](plans/ten-levels.md). Built in this order,
the game works after every step. T1 to T14 are done, and only a person's test is left: one job for each branch, unlocking them and
showing it, room for ten levels on the map, Stampede, Waterhole, Narrows, Loop and Serpent, and
Horseshoe, Switchback, Crossing and Spiral teach their branches.

"Has one job" means here, where the job may be several kinds of dino: for the same money, both upgrades of the branch
clearly beat basic towers against the dinos of the plan, and are no better than them against at least two other kinds. A
test proves both.

Each level that teaches a branch also meets these:

- It has its road, objects, waves, a place on the map with its own landmark, and small details on the ground.
- An experienced player does clearly better with the branch it teaches than without it, and no other branch unlocked by then does
  better. The report of `npm run balance -- branches` shows it.
- It can be won without that branch.
- All four players win as often as the plan says.
- No kind of basic tower wins alone.
- Players who had won later levels can still play them.

### T15. A person plays all ten

Look out for second upgrades that hardly seem worth their price: Quake trebuchet, Bone ballista, Queen's palm and Frog rider.

- [ ] A person has played all ten levels in order and agreed that each one teaches its two upgrades and is harder than the one
      before.

## Next: the Brood Mother

The boss of the jungle, in the last wave of Spiral. What she does and her first numbers are in
[plans/bosses.md](plans/bosses.md).

### B5. Make Spiral harder

- [x] All four players win as often as the ranges in `targets.ts` say, with about 30% for casual ones.
- [ ] Waves 1 to 9 of Spiral are not easier than before.
- [x] No kind of tower wins alone, and at least three building plans win.
- [ ] A person has beaten her, and agreed that she is hard but fair.

## Next: stars

A win gives one to three stars, shown in the win message and on the map. Later they pay for improvements. The rules, the
options for the looks and the plan for improvements are in [plans/stars.md](plans/stars.md). ST1 and ST2
are done: stars in the win message and on the map, only in the beta until ST3. ST4 to ST8 wait for an agreement on the improvements.

### ST3. Release the stars

- [ ] The balance report shows how often each simulated player gets one, two and three stars on each level.
- [ ] The user has played with stars in the beta and says that they can be released. The gate opens in a pull request of its own.

### ST4. Choose the improvements

- [ ] The lines, steps and prices are agreed, with a record in `docs/decisions/`.
- [ ] The user has chosen how the screen looks from several prototypes.

### ST5. Improvements change a game

- [ ] Each improvement changes what the plan says and nothing else. A unit test proves it for each.
- [ ] A game without improvements goes exactly as before: the recorded games pass unchanged.

### ST6. Spending stars

- [ ] In the beta, the star count on the map opens the improvements, where free stars buy the next step of a line.
- [ ] What is bought works in the next game, and is still there after the page is loaded again.
- [ ] All stars can be taken back at any time on the map. No more can be spent than were earned.

### ST7. Balance with improvements

- [ ] Every level still meets its targets without improvements.
- [ ] The report shows the wins with the improvements that a player can usually afford by then, and no level is won by every
      simulated player only because of them.

### ST8. Release the improvements

- [ ] The user has played with them in the beta and says that they can be released, in a pull request of its own.

## Next: the jungle's intro

A film that the game draws live and that greets new visitors. What happens in it, what was measured and why it is built like this
is in [plans/jungle-intro.md](plans/jungle-intro.md). It can be built next to the levels above.

### I6. Sound for the intro

The sound is built.

- [ ] A person has watched it with sound and agreed that it makes them want to play.

## Next: the Great River

The second world. The rule of the fords, the ten levels and what each step is for are in [plans/great-river.md](plans/great-river.md). R1 to R15, all ten
levels, its three new dinos, Old Sailjaw and the intro with its sound, are done. Levels from the
fourth on were balanced together once the last one was built.

### R16. Balance

The numbers are done: the simulated players are within their targets on all ten levels.

- [ ] A person has played the river, especially levels 6 to 10, and agrees with how hard it is.

## Next: the Red Highlands

The third world. Its rules, the ten levels and what each step is for are in [plans/red-highlands.md](plans/red-highlands.md). All levels get rough numbers first
and were balanced together in H16.

### H15. Sound for the highlands' intro

- [x] It has music and sounds of its own.
- [x] A person agrees that they fit.

### H16. Balance

- [x] The simulated players are within their targets on all ten levels.
- [x] Levels send Ankylosaurus singly or in pairs, as several at once can keep towers stopped nearly all the time.
- [x] `notBalancedYet` in `scripts/balance/targets.ts` has no level of the highlands, so the balance test checks them in full.
- [ ] A person has played the highlands and agrees with how hard they are.

## Next: the Frozen Pass

The fourth world. Its rules, the ten levels and what each step is for are in [plans/frozen-pass.md](plans/frozen-pass.md). The split was
approved on 2026-12-28. P21 adjusts the budgets and waves across the pass.

### P20. Sound for the pass's intro

- [x] It has music and sounds of its own.
- [x] The owner approved the music and sounds with the intro on 2026-12-30.

### P20a. Show the dinos as the villagers approach the fire

- [x] In the opening shot of the Frozen Pass intro, the small dinos are already visible warming themselves as the villagers approach the fire.
- [x] Watch the cut at 4.6 seconds in motion. The same dinos stay in the same places around the fire, without suddenly appearing.
- [x] Their eyes light up only after they look up, in time with the approved soundtrack.

### P21. Balance

- [x] The simulated players are within their targets on all ten levels. In 100 games per player and level, beginners won
      0–7%, casual players 27–39% and experienced players 100%. Every level also meets the targets over the first 20 seeds.
- [x] No more than two Ankylosaurus share the road within a wave if nobody stops them. The usual checks for single tower
      types, early starts and small budgets now run for the pass.

## Next: the Ashlands

The fifth world. Its rules, the ten levels, the choice of the boss's skills and what each step is for are in [plans/ashlands.md](plans/ashlands.md). The split was
approved on 2026-12-28. All levels get rough numbers first and are balanced together in A20.

### A12. The Glass Road

- [x] Dimetrodon come, and a herd with one needs clearly more towers than the same herd without it.
      In three games with the same towers the herd got through each time with healing and never without it.

### A19. Sound for the Ashlands' intro

- [x] It has music and sounds of its own, and a person agrees that they fit. Approved with the film on 2026-12-31.

### A20. Balance

- [x] The simulated players are within their targets on all ten levels.
      In 100 games per player and level, in map order, beginners won 7, 4, 5, 10, 11, 7, 4, 7, 4 and 2.
      Casual players won 41, 32, 38, 36, 30, 37, 25, 26, 18 and 17. Experienced players won all 100 on each level.
      The last three levels can be won with big boulders in a mix. The earlier herds have at most two Ankylosaurus per wave.

## Next: better sounds

Brings the sounds of the game to the level of the intros. What each step is for, what was measured and the rules for all of them are in
[plans/better-sounds.md](plans/better-sounds.md). For every step, a person has compared the old and new sounds in one file and likes the new ones
better, and the limits in `effects.test.ts` still hold.

### S1. One studio for all sounds

- [x] All sounds are the same as before, sample by sample, which a test proves.
- [x] An effect can be in stereo and in a small room.
- [x] `npm run tune -- compare` writes one file with the old and the new version of each changed sound after another.

The original and migrated renders matched across all 141 WAV files. Save originals with `npm run tune -- before` before editing.

### S2. Bosses

- [x] The Brood Mother and Old Sailjaw arrive, roar and fall with the throat and the hall of the intros.
- [x] Their steps can be felt, also on the speakers of a laptop, and stay below the music.

### S3a. A background for each world

- [x] Birds, insects and leaves are heard quietly in the jungle, and water as well at the river, on the map and in all levels.
- [x] They repeat without a gap, follow the volume of the effects, and get quieter during a wave.
- [x] Every world has a background of its own, and a test fails for a new world without one.

### S3b. Levels sound like their maps

- [x] Water is louder on maps with more of it: The Rapids sound wilder than Lily Pools, and Last of the Jungle has the river only far away.
- [x] In High Water the water gets louder as the river rises, and quieter as it falls.
- [x] Ponds have a sound of their own, such as frogs.
- [x] Birds fall silent when a boss arrives, and come back once it is gone.
- [x] All of it follows from what is on the map, so a new level needs no work of its own.

### S4. Win and defeat

- [x] In beta both tunes keep their melodies in stereo with brighter kalimbas and pitched drums. The public game keeps the original mono tunes.
- [x] The calm music comes back after them as before.

### S5a. Little Giants on the map

- [x] In beta the map plays the approved 40 bars of Little Giants in stereo. The public map keeps its old tune.
- [x] The full track takes over from the opening in time, even when the opening has repeated.
- [x] The first tune is ready no later than before, measured in the browser.

### S5b. Music of the levels

- [x] In beta the original eight bars lead into an answer, a bridge and a new finale. The released game keeps the original eight bars in mono.
- [x] The three stereo mixes follow calm, wave and danger at the original 116 BPM.
- [x] Parts still join and leave on the beat, and the tunes repeat without a gap.

### S6. Towers and hits

- [x] With closed eyes, a person can tell a spear, a boulder, a hit and a crash apart.
- [x] The battle with 30 towers is as clear as before.

### S7. Calls and moves of the dinos

- [x] Each kind has a throat of its own size, and big ones fall with a thud.
- [x] A person can still name each kind by its call.

### S8. Pots, volcano and dance

- [ ] Tar, lava and brew sound as thick or thin as they look, and all five loops are in stereo.

### S9. Building, upgrading, selling and a lost life

- [ ] Hammer, wood and shells replace the plain tones, in the scale of the music.
- [ ] A lost life is still heard in the middle of a battle.

### S10. One loudness

- [ ] No sound stands out by its loudness from others of its kind, which a test checks.
- [ ] All sounds are ready no later than before this plan, and the old tools are gone.

## Next: the Hollow

The sixth and last world. Its rule, the ten levels, what each step is for and the decisions about the ending are in [plans/hollow.md](plans/hollow.md). The split was
approved on 2026-12-28 for the ten levels. D20 balanced the ten levels together.

### D19. Sound for the Hollow's intro

- [x] It has music and sounds of its own, and a person agrees that they fit. Approved with the film on 2026-12-31.

### D20. Balance

- [x] The simulated players are within their targets on all ten levels.
      In 100 games per player and level, in map order, beginners won 10, 6, 14, 10, 12, 6, 10, 7, 11 and 2.
      Casual players won 37, 32, 39, 35, 38, 44, 25, 38, 35 and 24. Experienced players won all 100 on each level.
      Mushroom Hall and the Roost can be won without waking mushrooms. The crystals at Roots still leave the road
      dangerous for spears and catapults. No Moon brings its herds closer together after the first four waves.

## Next: the end of the story

Split and win conditions approved on 2026-12-31. The 20-life rule in E1 comes before balance. Start E2 after D20. One pull request per step.
Follow [the story](plans/story.md) and [decision 11](decisions/0011-hidden-finale.md).
Keep the ending in beta. Check at every step that the public game gives nothing away.

### E1. Nightwing costs 20 lives

- [x] At the Roost and in the trial, an escape loses the battle even at full lives.
- [x] The Roost can still be won by defeating Nightwing.

### E2. The village of bones

- [x] Any saved win at the Roost, including an older one, opens a path below the tenth place to a playable eleventh. Bone huts echo the village in the intro.
- [x] A trial, loss or new start leaves only ten places, even in the star total. No path, lock, direct address or tryout gives it away.

Village of Bones has ten provisional waves. E3 adds the shell to the last wave. Balance follows the boss skills.

### E3. The shell

- [ ] A towering masked figure appears only in the last wave of the eleventh level. Six small masks circle it.
      The man sleeps inside. Its health bar shows "?".
- [ ] If the shell gets through, the level must be retried. Breaking it wins, even with other dinos on the road.

### E4. The call

- [ ] With each call a mask goes and one dino joins the fight with violet eyes. Six calls bring one from each world in order.
- [ ] Each has its usual stats. No seventh call can happen.

### E5. The old fear

- [ ] Nearby tower crews stop briefly at the whisper and recover. Fire protects them. Stones already in flight still hit.
- [ ] Players can tell who is afraid and who is safe.

### E6. The sound of the shell

- [ ] A low horn accompanies the call and a whisper warns of fear. The user has heard and approved the sounds in play.

### E7. Breaking free

- [ ] As health falls the shoulders and arms come away, then the mask. The man sinks safely to the ground.
- [ ] Surviving dinos stop, lose the violet light and walk home. Nobody attacks during the retreat.

### E8. The last battle

- [ ] The battle can be won with a mix of towers. The simulated players meet the last level's targets.
- [ ] A person can follow the two powers in a full battle and tell why a tower stopped.

### E9. The last film

- [ ] Victory plays a skippable film through his eyes. Colour returns, the child and an old friend greet him and the ride home repeats.
- [ ] The villagers apologize in one short line. Nobody says his name. The film can be replayed after victory.

### E10. The sound of home

- [ ] The reunion and ride have music and effects of their own, judged with the film by the user.

### E11. Peace in the jungle

- [ ] After victory peaceful dinos appear on the jungle map, also on a later visit. Earlier battles still play as before.
- [ ] Starting over restores the old map.

## Next: first playable version

### 7. Balance the ten waves

- [ ] A person has played all ten waves and agreed with the difficulty.

## Next: automatic balancing

`npm run balance` plays as a beginner, a casual and an experienced player. The targets for them are in
[game-design.md](game-design.md#levels).

### 21. Where each player struggles

- [ ] The balance report shows, for each player and level, the wave in which they usually lose.
- [ ] It shows the lives they have left when they win, and the money they have left unspent.

## Next: faster balancing

Finding good numbers takes many rounds by hand. Where the time
goes, why the expert went and why it does not use the graphics card is in [plans/faster-balancing.md](plans/faster-balancing.md).
Build it after U4, which changes the same files.

### F1. No more expert

- [x] The balance command plays as three players: beginner, casual and experienced. The expert is gone from the targets, reports,
      `suggest`, tests and docs.
- [x] `npm run balance -- branches` and `branches taught` play as the experienced player, and `branches taught` ends within 3 minutes.
- [x] Before the expert is removed, both check the levels. They agree on which upgrades help, or the plan says
      for each difference who is right and why. Where the experienced player misjudges an upgrade, its estimate is fixed.
- [x] The experienced player still wins 95 to 100% on every level.

F2, estimating the share of wins from fewer games, was dropped: a test showed that nothing beats plain games.

### F3. Suggest numbers that teach

- [x] `npm run balance -- suggest level=loop` also counts whether each upgrade that the level teaches helps, and says so for every
      suggestion.
- [x] Quick games sort out bad ideas first, and only the best few are checked for what they teach.
- [x] Nothing it suggests goes over the limit of dinos at once, or lets one kind of tower win alone.

### F4. Suggest changes to single waves

- [x] `suggest` can change the pay of a single wave, and how many dinos a group has, when it comes and how far apart they walk.
- [x] From a level that was made too easy on purpose, it finds numbers within 10 minutes that meet every target.
- [x] It prints them so that they can be copied into `src/data/levels.ts`, and never changes the files itself.

### F5. The experienced player thinks less often

Only if balancing is still too slow after F4. The same goes for F6.

- [ ] It works out what to buy only when something has changed, and buys the same as before in every game.
- [ ] Its games take at most two thirds of the time.

### F6. Faster rules

- [ ] Where a dino is, and which dinos a tower reaches, is not worked out anew each time it is asked for in a step.
- [ ] The recorded games are the same, without recording them again.
- [ ] A casual player's games take at most half the time.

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

- Before cleaning up remote branches, check each for a merged pull request and ask the user before deleting any.
  Keep all `prototype/` branches. Keep `ash-a15-craters-edge` and `hollow-15-no-moon` until their levels are merged.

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
- Two more worlds after the Frozen Pass, each with its own map of ten levels, dinos, rule and boss, planned in
  [plans/new-worlds.md](plans/new-worlds.md)
- The story, with an intro for each world drawn live by the game, planned in [plans/story.md](plans/story.md)
- Saving a game to continue later
