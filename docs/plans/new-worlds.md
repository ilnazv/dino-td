# Plan: new worlds

**Status:** the five worlds and their bosses were chosen on 2026-12-26.
The Great River is built, as planned in [great-river.md](great-river.md). The Red Highlands are split into steps in
[red-highlands.md](red-highlands.md), the Frozen Pass in [frozen-pass.md](frozen-pass.md), the Hollow in [hollow.md](hollow.md) and the Ashlands in
[ashlands.md](ashlands.md), which says what is different from here. All were approved on 2026-12-28. See the [roadmap](../roadmap.md) for progress.

The pictures and models are throwaway code on the branch `prototype/new-worlds`, in the worktree `new-worlds`. Do not delete
the branch. Use `/gallery/index.html` there as the visual reference for Nightwing and the films. `npm run dev` there shows
`/shot.html?show=level&world=river`, with `map` for the map of levels, `share=0.45` for a level at
the border, `boss=1` or `act=flood` for a skill, and `/lineup.html?world=river` for the dinos.

Until a world is complete and the user releases it, players cannot get to it. It is only in the beta, see
[decision 10](../decisions/0010-beta-and-gates.md).

## One journey

Each world is close to the one before, so the change is gradual: jungle, river, highlands, pass, ashlands, hollow. A map of levels
starts in the world before and ends in the next one, and so do its first and last levels. One stream runs through all of them: a wide river, a creek,
ice, lava, glowing water. The Hollow's plants are the jungle's again.

The story behind the journey, and what players may know in each world, is in [story.md](story.md).

## The hardest move on

The 3 or 4 hardest kinds of dino in a world move on to the next one. They keep their stats and their skill, and change their look to fit. All others stay behind, and new kinds take their place.

An upgrade can beat several kinds, but none should beat them all. Bone ballistas can beat shields without help from stones.
In every look the bald scalp of Pachycephalosaurus blends into the body colour so it never looks like a hat.

| Dino               | Jungle  | Great River | Red Highlands | Frozen Pass | Ashlands   | Hollow      |
| ------------------ | ------- | ----------- | ------------- | ----------- | ---------- | ----------- |
| Triceratops        | Classic | Mossback    | Sunset        | Woolly      | Bone tank  |             |
| Stegosaurus        | Ember   | Lilyplate   | Shieldbearer  | Icicle      |            |             |
| Parasaurolophus    | Bugle   | Sailback    |               |             |            |             |
| Pachycephalosaurus | Brawler | Bullseye    |               |             |            |             |
| Raptor             | Tiger   |             |               |             |            |             |
| Compy              | Sunny   |             |               |             |            |             |
| Baryonyx           |         | Tidefin     | Redfin        |             |            |             |
| Dilophosaurus      |         | Mudcrest    | Dustcrest     |             |            |             |
| Halszkaraptor      |         | Paddlefoot  |               |             |            |             |
| Ankylosaurus       |         |             | Redrock       | Icebreaker  | Slagback   | Glowcap     |
| Pteranodon         |         |             | Sky porter    | Snowsail    |            |             |
| Oryctodromeus      |         |             | Digger        |             |            |             |
| Pachyrhinosaurus   |         |             |               | Iceshield   | Ashguard   | Moonshield  |
| Cryolophosaurus    |         |             |               | Frostcrest  |            |             |
| Sinosauropteryx    |         |             |               | Puffball    |            |             |
| Kentrosaurus       |         |             |               |             | Powderback | Sporeback   |
| Dimetrodon         |         |             |               |             | Emberfan   | Moonfan     |
| Coelophysis        |         |             |               |             | Ashpicker  |             |
| Troodon            |         |             |               |             |            | Magpie      |
| Leaellynasaura     |         |             |               |             |            | Will-o-wisp |

## The Great River

The jungle opens up. Trees stand apart, the light is warmer, and one wide river crosses every road.

- **From the world before:** Same grass, palms and huts as the jungle. The first levels still have blossom trees and thick forest on one side, and only the river is new.
- **Towards the next:** Red rock and dry grass show upstream, on the last levels.
- **Ground:** Sunny meadow, pale sand along the water, reeds, lilies, cattails, single broad trees.
- **New rule, fords and tides:** Where the road crosses the river, water washes tar, poison and brew off every dino. So those towers belong after a ford, not before it. On later levels the river rises between waves, and tiles near the bank cannot be built on until it falls.
- **Levels:** Last of the Jungle, Reed Bank, The First Ford, Lily Pools, Twin Fords, Heron Bend, High Water, Driftwood Island, The Rapids, Sailjaw’s Deep.

| Dino                | Look       | Skill                                                                                                                                                 |
| ------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Triceratops         | Mossback   | Still the wall that the others hide behind. River moss, bushes and toadstools grow on it.                                                             |
| Stegosaurus         | Lilyplate  | Six plates still block six hits. They turned lotus pink, and lily pads lie on its back.                                                               |
| Parasaurolophus     | Sailback   | Still honks and drives the herd on. Pink, with a striped crest and a small sail.                                                                      |
| Pachycephalosaurus  | Bullseye   | Still charges when first hit. Teal, with the new bald scalp glowing orange.                                                                           |
| Baryonyx (new)      | Tidefin    | **Dives.** Goes under at every ford. Under water nothing can aim at it, and it comes up clean of tar and poison. Shoot it on dry road.                |
| Dilophosaurus (new) | Mudcrest   | **Spits mud.** Spits at the nearest tower. Covered in mud, the tower sees only half as far for some seconds. Its red crest is the warning.            |
| Halszkaraptor (new) | Paddlefoot | **Takes the water.** The river’s swarm. Half duck, half raptor: a flock leaves the road, swims along the river and comes ashore at a ford further on. |

Parasaurolophus and Pachycephalosaurus stay on the river. So do Paddlefoots.

### Old Sailjaw, Spinosaurus

A river giant with a torn sail like a sunset, old scars on its side and weed hanging off it. A crocodile’s smile.

1. **Flood.** It roars, and the river climbs over its banks for some seconds. Towers standing in the water stop until it falls. The bank tiles are the best places early on and the worst ones now.
2. **Dive.** At each ford it sinks until only the sail shows. Nothing can aim at it, everything on it is washed off, and it comes up at the next ford.

- **How to win:** Keep some towers away from the river, and put the strongest ones on the long dry stretch between two fords.
- **Sound:** Deep gurgle, then a rush of water. The sail creaks like a boat.
- **Pace:** Slow on land, a little faster in water.

## The Red Highlands

Follow the river up to where it comes from. It shrinks to a creek between striped cliffs.

- **From the world before:** The river goes on as a creek with the same reeds. Green meadow dries to gold, and the grey river cliffs turn red.
- **Towards the next:** Conifers, hot springs and the first snow on high ledges.
- **Ground:** Golden grass on red earth, layered cliffs, umbrella trees, hot springs, a giant’s bones.
- **New rule, high ground:** A few tiles are rock ledges. A tower there reaches further, but building on it costs more. A geyser on some levels blows on a steady count and throws back what walks past it.
- **Levels:** Where the Grass Dries, Creek Bed, Red Steps, Geyser Road, Painted Cliffs, The Long Ledge, Bone Valley, Echo Canyon, First Frost, Thunder Mesa.

| Dino                | Look         | Skill                                                                                                                                                                                             |
| ------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Triceratops         | Sunset       | Lost its moss in the dry air. Brick red with a turquoise shield.                                                                                                                                  |
| Stegosaurus         | Shieldbearer | The same six plates, now painted like round shields.                                                                                                                                              |
| Baryonyx            | Redfin       | **Dives.** Followed the river up. The creek has fewer fords, so it hides less often, but it is still clean after each one.                                                                        |
| Dilophosaurus       | Dustcrest    | **Spits mud.** Sand-coloured with a turquoise crest. It spits red clay, and on high ground a blinded tower loses the most.                                                                        |
| Ankylosaurus (new)  | Redrock      | **Club.** Stops beside a tower and hits it with its tail. The tower stops for some seconds. It goes for the nearest one, so a cheap tower can be the bait.                                        |
| Pteranodon (new)    | Sky porter   | **Flies and carries.** Cuts across a bend in the road, over tar and lava, and drops a small dino behind your first towers. Bring it down early and its load falls with it.                        |
| Oryctodromeus (new) | Digger       | **Tunnels.** The highlands’ swarm. A family digs in before your strongest towers and comes up behind them. A ridge of loose earth shows where they are, and a heavy stone brings the tunnel down. |

Baryonyx and Dilophosaurus stay, because the last ford freezes over. So do Diggers: the ground above is too hard.

### Thunderfoot, Long-neck

As old as the cliffs, with their stripes in its hide, and five slabs of cliff with trees on its back.

1. **Stomp.** It lifts a foot, waits a moment, and stamps. Every tower close by stops for about 2 seconds. A shadow under the foot shows how far it will reach.
2. **Walking cliff.** Each time it has lost a fifth of its health, a slab falls off and lands on a grass tile. That tile is blocked by rubble, and can be cleared like a boulder.

- **How to win:** Spread out, so that one stomp never stops everything, and keep some money to clear rubble. Its back shows how much health is left.
- **Sound:** Steps you hear before you see it. A low horn that echoes.
- **Pace:** The slowest of all.

## The Frozen Pass

Higher still, the same red cliffs stand under snow, and the creek has frozen over.

- **From the world before:** The same striped cliffs, conifers and hot springs. Red earth still shows through the snow, and more of it is covered with each level.
- **Towards the next:** The snow turns grey. It is not snow any more, it is ash.
- **Ground:** Blue-white snow with bare red patches, ice on the stream, icicles along the banks, snowed-in huts.
- **New rule, cold and campfires:** Towers out in the cold throw slower. A campfire on a tile warms the towers next to it, and so do hot springs and lava. The road over ice makes dinos slide: they cannot stop, so what holds them works worse there.
- **Levels:** Snow Line, White Creek, Warm Springs, The Ice Bridge, Whistling Pines, Lost Camp, Avalanche Gap, Blue Cave, Grey Snow, Winterclaw’s Peak.

| Dino                   | Look       | Skill                                                                                                                                              |
| ---------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ankylosaurus           | Icebreaker | **Club.** Snow on its armour and icicles between. A tower locked in ice that it hits goes free again, so sometimes it helps you.                   |
| Triceratops            | Woolly     | Grew a brown winter coat, with snow lying on it.                                                                                                   |
| Stegosaurus            | Icicle     | Its plates froze into blades of ice. Still six hits.                                                                                               |
| Pteranodon             | Snowsail   | **Flies and carries.** Pale blue against the snow, and hard to see in a blizzard. It carries Puffballs now.                                        |
| Pachyrhinosaurus (new) | Iceshield  | **Bodyguard.** Spears and harpoons meant for dinos beside it hit its shield instead. Stones, hornets and lava reach everyone anyway.               |
| Cryolophosaurus (new)  | Frostcrest | **Freezes.** Breathes ice over a tower. The tower stands still until the ice melts. A fire next to it, or a few taps from you, breaks it sooner.   |
| Sinosauropteryx (new)  | Puffball   | **Huddles.** The pass’s swarm. When three or more are close, they press into one ball of feathers and each takes less harm. A stone scatters them. |

Stegosaurus, Pteranodon and Frostcrest stay. Ice does not cross the volcano. Puffballs would burn.

### Winterclaw, Therizinosaurus

A tall, shaggy bird-giant with a crown of icicles, a pale mask and three scythes of ice on each hand.

1. **Blizzard.** It spreads its arms and snow blots out the pass. Every tower sees less than half as far, except those beside a fire.
2. **Ice claws.** It drags its claws through the ground, and spikes of ice run to the two nearest towers and lock them in.

- **How to win:** Build around fires. Two warm groups of towers are worth more than many cold ones.
- **Sound:** Wind that rises, and claws on ice. No roar at all, which is worse.
- **Pace:** Slow, with long still moments.

## The Ashlands

The far side of the pass is a volcano. Snow becomes falling ash, and the stream runs with lava.

- **From the world before:** The pass’s own conifers, burnt black. The last snow lies next to the first lava, and the frozen stream melts into fire halfway across a level.
- **Towards the next:** Blue light, moss and mushrooms come up through cracks in the ground.
- **Ground:** Grey-brown ash, black cliffs, columns of basalt, glowing cracks, burnt trunks, obsidian.
- **New rule, eruptions:** You are warned a wave ahead: the ground glows where lava will come. It covers part of the road, and dinos take another way until it cools. What cools is black rock, new ground to build on.
- **Levels:** Black Snow, Burnt Pines, First Lava, Basalt Steps, Smoking Field, The Glass Road, Two Eruptions, Ember Night, The Crater’s Edge, Throne of the Tyrant.

| Dino               | Look       | Skill                                                                                                                                                                                      |
| ------------------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Ankylosaurus       | Slagback   | **Club.** The ice melted and lava cooled on its back. Fire does not trouble it.                                                                                                            |
| Pachyrhinosaurus   | Ashguard   | **Bodyguard.** Its ice shield is now glowing rock. It stands in front of Emberfans, which makes both of them worse.                                                                        |
| Triceratops        | Bone tank  | Purple hide under plates of bone. Its last world: from here others are tougher.                                                                                                            |
| Kentrosaurus (new) | Powderback | **Bursts.** Blows up where it falls. Towers next to it stop for some seconds, and dinos next to it are hurt. So it matters where you bring it down.                                        |
| Dimetrodon (new)   | Emberfan   | **Warms and heals.** Heat from its sail heals dinos near it all the time. Lava heals it too. Pick it out first, with spears.                                                               |
| Coelophysis (new)  | Ashpicker  | **Scavenges.** The ashlands’ swarm. It eats from dinos that fell on the road and grows bigger and tougher with each one. Defeat the small ones first, or keep the front of the herd clean. |

Triceratops stays behind at last, and Ashpickers keep to the ash.

### The Tyrant King, Tyrannosaurus

Old and scarred, in a crust of cooled lava, with a crown of horns. One of them is broken. Below half health the crust falls off. Underneath it glows, and every step leaves fire on the road. That is only for show.

1. **Terror roar.** It turns and roars at one side of the road. Throwers in front of it duck and stop. Catapults and lava have nobody to scare.
2. **Devours.** Snaps up a dino of its own herd and gets health back. Fewer small dinos around it means less to eat.

A third idea, Molten, was dropped as a skill on 2026-12-28.

- **How to win:** Clear the herd before it arrives, and mix towers with throwers and towers without.
- **Sound:** Stone cracking, then a roar that shakes the picture.
- **Pace:** Steady. Stops to roar and to eat.

## The Hollow

Down in the crater it is always night. A forest grows there that makes its own light.

- **From the world before:** Black basalt, burnt trunks and the last lava at the rim. Then the stream turns from fire to glowing water.
- **Towards the next:** Jungle palms and broad leaves grow here again. The journey ends where it began, only in the dark.
- **Ground:** Violet road through blue moss, mushrooms as tall as trees, crystals, glowing ferns, fireflies.
- **New rule, light:** Towers see only what is lit. Each one has a small lamp of its own, and glowing mushrooms, crystals and fireflies light up more. Tap a sleeping mushroom to wake it for a wave.
- **Levels:** The Way Down, Last Embers, Glow Moss, Mushroom Hall, Firefly Bridge, Crystal Steps, The Quiet Road, Roots of the Jungle, No Moon, Nightwing’s Roost.

| Dino                 | Look        | Skill                                                                                                                                           |
| -------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Pachyrhinosaurus     | Moonshield  | **Bodyguard.** Its shield gives off a soft light, so it is easy to see. What it guards is not.                                                  |
| Ankylosaurus         | Glowcap     | **Club.** Mushrooms took root on its back. It brings a little light to your towers, and then it hits them.                                      |
| Kentrosaurus         | Sporeback   | **Bursts.** Full of glowing spores in place of powder. After the burst the place stays lit for a while.                                         |
| Dimetrodon           | Moonfan     | **Warms and heals.** Its sail went from fire to violet. In the dark its glow shows you whom it is healing.                                      |
| Troodon (new)        | Magpie      | **Steals.** Takes a little of your money each time it gets past a tower, and carries it in its bag. Defeat it and it all falls out again.       |
| Leaellynasaura (new) | Will-o-wisp | **Unseen.** The Hollow’s swarm. You see only a faint shimmer until it walks into light, or something sticks to it. Tar and poison give it away. |

The end of the road, for now.

### Nightwing, Quetzalcoatlus

Wings wider than the road is long between two bends, spotted with stars, and a beak like a red spear.

1. **Takes wing.** It leaps up and glides over a whole loop of the road. In the air only spears and harpoons reach it. A ring shows where it will land.
2. **Puts out the lights.** One beat of its wings and mushrooms, fireflies and lamps go dark. They come back one by one. Fire never goes out.

- **How to win:** Keep strong towers at both ends of the long loop, and something that burns near each group.
- **Sound:** Silence, one wingbeat, and then a cry like a crane’s, much too low.
- **Pace:** Slow on foot, quick in the air.

## Ideas that fit every world

- **Taps that matter.** You can break ice off a tower, wake a mushroom or grab dropped coins. It gives your hands something to do during a wave. Small helps, never needed to win.
- **The herd talks.** Skills that answer each other: Ashguard protects an Emberfan, a Tyrant eats a Powderback and gets a stomach ache. Two or three such pairs, found by players, not explained.
- **Bait.** Dinos that attack towers go for the nearest one. A cheap decoy totem could be a building of its own.
- **A look back.** Each world’s last level shows the next world on the horizon, and each first level the one before. No loading screen could say it better.
- **A traveller’s welcome.** The first level of a world has only the travellers in their new looks, so a player meets one change at a time. The new kinds come from level 2 or 3 on.

## What the jungle's levels taught

From building Stampede, Waterhole, Narrows and Serpent, mostly in simulated games. The details are in [ten-levels.md](ten-levels.md) and in the skill
`balance-game`. No person has played those levels yet.

- **Travellers bring today's numbers.** A Stegosaurus has 500 health, and a Pachycephalosaurus 110 health and 10 armor. A
  Parasaurolophus makes dinos within 3 tiles 80% faster for 2 seconds. The numbers are in [game-design.md](../game-design.md), and not in [new-dinos.md](new-dinos.md).
- **First numbers are too weak.** Fewer and tougher dinos work better than more of them, and armor stops light hits almost completely.
- **Nothing slows a dino that hurries,** not even tar, after a honk or a boss's scream. A held one still stands still. So a
  river level with Parasaurolophus cannot rely on tar.
- **The length of the road decides more than the waves.** The same dinos were no problem on 41 tiles, but were one on 26.
- **Long dinos need room,** or they look like one long body. A Stegosaurus needs 1.4 seconds. Ankylosaurus, Baryonyx and Kentrosaurus will
  need it too. Only looking at a big wave shows it.
- **Swarms are limited.** At most 60 dinos are on the map at once, which matters for Paddlefoot, Digger, Puffball, Ashpicker and
  Will-o-wisp, above all on long roads.
- **Tar tends to beat everything,** so fords that wash it off help. They also wash off poison and brew, which are the jobs of
  other branches. Each branch still needs a level in the river where it is the best answer.
- **New rules blind the simulated players.** They know nothing of fords, high ground, cold, eruptions, light or towers that are stopped. They have to
  learn each rule before their numbers mean anything.
- **New locks make old levels harder.** A world that adds towers or upgrades to unlock needs time to measure all earlier levels again.

## What this changes in earlier plans

- The plan for the river had Thunderfoot as its boss. It moves to the highlands, because its cliff back belongs there, and the river gets Old Sailjaw.
- The plan for the highlands had the Tyrant King and Shieldback. The Tyrant King moves to the Ashlands. Shieldback is dropped, and its place is taken by the ordinary Redrock.
- The Tyrant King’s old skill made other dinos faster. The Brood Mother does that already, so his roar scares your throwers instead.
- The Tyrant King had a third skill, Molten. Decision 7 says two per boss, so it is now only how he looks.
- Compys and raptors stay in the jungle, as the easiest there. Their looks drawn for the new worlds, such as Snow ghost and Cinder, are not used. Each world has its own small dino in their place.
- Which dinos are hardest is a judgement until there are numbers: health and armor in the jungle, and how much trouble the skill makes after that. Simulated games may change who moves on.
- Dino stats stay the same everywhere, as decision 6 says. A new look on a traveller changes nothing about how it fights.
- The Pachycephalosaurus has a bald scalp in place of the painted dome. The jungle’s own one has changed too.
- Parasaurolophus and Pachycephalosaurus are the only two outside the jungle whose skill is about speed, and only on the river. None of the 14 new kinds has a speed skill.
- Rules kept: a boss comes only in the last wave of the last level, costs 10 lives (20 for Nightwing), is slowed half as much by tar, and cannot be held or thrown back.
