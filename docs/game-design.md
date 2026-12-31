# Game design

## The game

- A tower defense game about dinosaurs, played in a desktop browser.
- A 2.5D look: 3D models seen from a fixed angle.
- A low-poly toy style: chunky faceted shapes, bright colours and soft shadows, like a tabletop diorama.
  Models are built in code, not loaded from files.
- Mouse and keyboard controls.
- Dinos follow a fixed path across a grid map. The player stops them from reaching the end.
- They walk as a loose herd: each keeps its own place across the road, small ones closer to its edges than big ones.
  This is only for show, and changes neither how far they walk nor what hits them.

## First playable version

Three towers, three dinos, and levels of ten waves each. The numbers below are starting guesses to tune with
simulated games. Once something is built, its numbers live in `src/data/` and that is the truth.

### Rules

- The player starts with 20 lives, and with 120 to 350 money, depending on the level.
- Dinos walk in from the jungle. Towers cannot notice, slow or hurt them until they are on the map.
- The road leads to a stone-age village, which the player protects. Dinos that get through walk into it.
- **One dino, one thing:** a dino that gets through attacks a single thing in the village and then runs off,
  however much there is to break and however many lives it costs. No dino, not even a boss, walks around to break
  more. This holds for every kind of dino and every world.
- What is broken stays broken until a new game. A dino that costs more lives breaks its thing further, such as a
  whole hut at once. Much of the village still stands when the game is lost. Small dinos go for food and carry it off, raptors for the fence, gate, racks, totems and torches, and triceratops
  for the huts, the cart and the storehouse. When their favorites are gone, they take what is left.
- The villagers cook, carry and talk until a dino comes near. Then they panic and run into the jungle, or hide in
  a hut or behind the storehouse and peek out. When dinos break their hiding place, they run on. Nobody is hurt.
  They come back once it is safe, but not once the game is lost.
- Towers hurt a dino when their shot reaches it, not when they fire. A shot still counts if its tower has
  been sold meanwhile. A spear follows its dino and never misses, but is wasted if the dino gets through first.
- Towers leave alone a dino that the spears already in the air will defeat, and aim at another one. Spears that plates
  will block do not count.
- Getting through a wave pays money once none of its dinos is left, more with each wave, so that the player can build
  before the next one. Waves that end together are all paid then. The last wave pays nothing, and neither does a lost game.
- A Pachycephalosaurus charges when the first hit harms it but does not defeat it: it lowers its head and runs twice as
  fast for 2 seconds, once in its life. Nothing slows a charge, not even tar, but a dino that is held stands still. Poison,
  lava and hornets do not start one.
- A Parasaurolophus stops every 5 seconds to honk, for 1.2 seconds. Other dinos within 3 tiles of it walk 80% faster for
  2 seconds, and tar does not slow them. Several honks do not add up, nor with a charge. One that is held does not honk.
- A Stegosaurus has six plates. Each one blocks a whole hit, however strong, with its poison and its push, and falls off.
  Lava, hornets and poison that spreads from another dino harm it through them.
- A Baryonyx dives at every ford. Under water no tower aims at it and nothing harms it, not even lava or a stone meant for another dino. It comes
  up clean of tar, poison and brew, like every dino, so it has to go down on a dry road. It comes from Lily Pools on.
- Halszkaraptors come in flocks. Where the road runs along the river they leave it, swim on as fast as they walk, and come ashore further on,
  past all towers that stand by the road they leave out. Towers can hit them in the water. They come from Heron Bend on.
- Old Sailjaw, the boss of the river, roars 9 seconds after he has come and then every 20 seconds, unless he is in the water. He stands still
  for 1.6 seconds, and the river comes over its banks quickly and stays there for 8 seconds. Towers in it stop, as when it rises by itself. He
  dives at every ford like a Baryonyx, and the flood makes the fords wider. Tar slows him half as much, and nothing holds him or throws him back.
- Winterclaw, the boss of the Frozen Pass, spreads its arms 9 seconds after it has come and then every 20 seconds, but not on ice. It stands still for 1.6 seconds, and
  a blizzard blows for 7 seconds. Towers in the cold see half as far in it, also with tar, which is always enough to reach a road next to them.
  Towers near a fire, a spring or lava see as always. A ring shows how far each tower sees: blue in the cold, orange where it is warm. Mud and a
  blizzard do not add up. Tar slows it half as much, and nothing holds it or throws it back. It comes in Winterclaw's Peak.
- Winterclaw also drags its claws through the ground, 10 seconds after each of its blizzards, or as soon as a tower is within 6 tiles and it is off the ice. It raises them first and
  stands still for 1.6 seconds. Spikes of ice then run to the two nearest towers, 3.5 tiles in a second, and freeze each for 5 seconds. A tower that
  is frozen already does not stay so for longer than that. If it is defeated before its claws hit the ground, no spikes come.
- A Dilophosaurus stops every 6 seconds to aim for 0.8 seconds, and spits mud at the nearest tower within 2.8 tiles. That tower sees half as
  far for 4 seconds, also with tar and lava. Mud on mud starts again and does not add up. One that is defeated while it aims does not spit,
  and one that is held or stung does not start. A cheap tower by the road can catch the mud for a better one. It comes from Driftwood Island on.
- Thunderfoot, the boss of the highlands, lifts a foot 6 seconds after he has come and then every 9 seconds. He stands still for 1.5 seconds, and a shadow
  shows how far it reaches: 2.5 tiles. When the foot lands, the towers in it do nothing for 2 seconds. With each fifth of his health that he loses, a slab of
  cliff falls off his back, lands on the nearest free tile and blocks it. The crew clears it in one wave, like a boulder. If no tile is free, nothing lands. He
  comes in the last wave of Thunder Mesa, so slabs cannot be cleared there: they take building space, and that is their point.
- A Kentrosaurus bursts where it is defeated. Towers within 1.7 tiles stop for 4 seconds, and dinos within 1.7 tiles lose 90 health, whatever their armor and plates. If that defeats another
  Kentrosaurus, it bursts too. One that reaches the village does not burst. It comes from Smoking Field on, and is not balanced yet.
- A Dimetrodon gives off warmth: it heals every dino within 1.8 tiles by 12 health a second, but not itself. Several warm no faster than one, and two heal each other. Lava does not
  burn it, but heals it at the same rate. It comes from The Glass Road on, and is not balanced yet.
- An Ankylosaurus stops beside the nearest tower within 2.1 tiles and swings the club on its tail at it. It stands still for 1.4 seconds, and the blow
  lands halfway through. The tower does nothing for 4 seconds: it leans, and stars circle over it. The next swing comes 6 seconds after the last one, and never at the
  same tower twice in a row if another is in reach. So a cheap tower close to the road is a bait. Blows do not add up. One that is defeated or thrown out of
  reach before it hits does no harm, and one that is held or stung does not start. It comes from Painted Cliffs on.
- An Oryctodromeus goes below where the ground is soft, which dark, loose earth on the road shows, with a hole at each end. Nothing aims at it or harms it
  there, and it comes up at the other end, clean of tar, poison and brew. A ridge of loose earth shows where it is. A stone that lands on it does not harm it, but brings its tunnel down: it
  comes up at once, stands still for 1.2 seconds, and stays above until the next soft ground. They come from The Long Ledge on, and are not balanced yet.
- A Pteranodon flies along a line of the map, across a bend of the road and over tar and lava. In the air only what is thrown straight hits it: spears, harpoons
  and frogs. It carries an Oryctodromeus and drops it where the line ends, unless it is defeated first. That one falls for a moment, runs on, and costs a life of its own. They come
  in Bone Valley. In the Frozen Pass they appear from Blue Cave on and carry a Sinosauropteryx. Three that fly close together drop a ball.
- Nightwing walks up to a loop of the road and flies straight over it at 1.65 tiles a second. A ring shows where it lands and starts walking again.
  Only spears, harpoons and frogs reach it in the air. Its wings shine, so towers can always see it, even in the dark.
  Halfway across, one beat of its wings puts out every light except campfires and lava. After 3 seconds the lights return one by one,
  nearest the village first. By 8 seconds they are all back. Tar, brew and poison keep dinos visible throughout.
  It arrives in the last wave of Nightwing's Roost. If it gets through, it costs all 20 lives. Try it on its own at `/beta/?level=nightwing-trial`. Its numbers are a first guess.
- A Troodon takes 2 money at every tower that it comes past within 1.5 tiles, once at each, and never more than the player has. The
  coins fly into the bag on its back, which gets fuller. When it is defeated, all of it comes back. If it gets through, the money is gone. It
  comes in Crystal Steps, and its numbers are a first guess.
- Where a Coelophysis can come, every other dino that falls leaves its bones on the road for 8 seconds, unless it falls into water. The first
  Coelophysis within 0.4 tiles stops for 0.8 seconds to eat them, and then has 60 more health, also at most, and is 15% bigger. After 4 meals it
  is full. Bones can be eaten a second after the dino fell. A Coelophysis that is stung does not start, and one that is thrown back or defeated
  leaves its meal to the next. They leave no bones themselves. So they are best brought down first, or away from where the others fall. Bones of a
  dino that fell on a side track lie there, and only one that comes along it eats them. They come in Burnt Pines, and their numbers are not
  balanced yet.
- The Tyrant King, the boss of the Ashlands, roars from 7 seconds after he came, and then every 14 seconds. He stops, turns to the side of the road with
  more people who throw, and draws breath for 1.5 seconds. Glowing ground shows how far the roar will reach: 3.4 tiles, in half a circle to that
  side. Then all towers there with people on them do nothing for 5 seconds. Catapults, pots and the Bone ballista have no people who throw, and
  go on. With nobody in reach he walks on and roars later. So a mix of towers helps, and throwers on both sides of the road. Below half his health the
  crust of cooled lava falls off him, he glows, and each step leaves a small fire, which is only for show. No level has him yet, and his numbers
  are not balanced yet.
- From 12 seconds after he came, and then every 14 seconds, the Tyrant King snaps up the nearest dino within 2 tiles, but no boss and none that is
  below, under water or in the village. Both stand still until he bites after 0.6 seconds, and he stands for 2 seconds in all. He gets back twice the
  health that his prey had left, but never more than he came with. The prey pays nothing, leaves nothing and costs no life. If the towers bring it
  down before he bites, he gets nothing. With nobody near he goes hungry until the next time. So bring down the dinos around him first.
- A Cryolophosaurus stops every 7 seconds to breathe in for 1.2 seconds, and then covers the nearest tower within 2.6 tiles in ice. That tower does
  nothing for 5 seconds. Next to a fire or anything else that is warm, the ice
  melts in half the time, and the club of an Ankylosaurus breaks it, which frees the tower.
  So do three clicks of the player, each of which breaks some of it off. That is a small help and never needed to win. Ice on ice does not add up. One that is defeated while it breathes in freezes nothing, and one that is held or stung does
  not start. A cheap tower by the road is a bait. It comes from Avalanche Gap on.
- Three or more Sinosauropteryx within 0.8 tiles of each other press into one ball. Each of them takes half the harm from spears, harpoons, poison,
  hornets and lava. A stone does full harm, and those it hits run alone for 3 seconds. A nest of hornets does not scatter them. They come
  from Lost Camp on.
- A Pachyrhinosaurus takes every spear and harpoon that is thrown at a dino within 1.2 tiles of it, unless that is one of its own kind or a
  boss. Stones, hornets, tar and lava reach everyone, and a Bone ballista goes on through its shield,
  so it is the one spear that beats them without stones. It comes in
  Whistling Pines and in the Ashlands.
- Some levels of the last world are dark. There a tower aims only at dinos that are lit, whoever lights them: a campfire or a crystal 2 tiles around it, a pool of lava 3 tiles, the lamp of
  any tower 1 tile around it, which is only just the middle of a road beside it, or lava as far as it reaches. Tar, lava and brew work in the dark, a stone harms everyone where it lands, and a dino with
  something on it is always seen. A lamp is too weak to show a Leaellynasaura. No tower can stand on any of these lights. While a tower
  is picked, its lamp shines already, and bright dots on the road show where it would aim. Last Embers has it first.
  An Ankylosaurus glows there, and lights up 1.5 tiles around it as it walks. Where a Kentrosaurus has burst, the place stays lit for 6 seconds, as far as the burst
  reached. Both show even a Leaellynasaura.
- Mushrooms on dark maps are asleep. A tap wakes one, and it lights up 2.5 tiles around it until that wave has ended. Each wave allows one, and before a wave a
  tap counts for the next. One that is not used is lost. Those that may be woken pulse and have a ring around their foot, and pointing at one shows its light.
- Fireflies light up 2 tiles around one of their places on a dark map. They change places as a wave starts, as the level says. The button for the next wave says so before,
  and a few of them wait at the next place already. No tower can stand on any of their places
- No tower aims at a Leaellynasaura until tar, lava, brew or poison is on it. It can only be seen as a faint shimmer until then. Stones and
  hornets that were meant for others harm it anyway. No level has one yet either, and its numbers are a first guess too.
- From High Water on the river rises in some waves and falls again. It moves slowly, and already before a wave if the map is clear. A tower
  that stands in it does nothing until it falls, and nothing can be built there. The ford gets wider too. Damp ground shows how far it
  comes, and the button for the next wave says when it rises or falls.
- Defeated dinos pay a little too. Escaped dinos cost lives.
- The player starts the first wave when ready. Each next one starts by itself 10 seconds of game time after the last dino of
  the wave before it came out, whether or not that wave is defeated by then. So waves often overlap, and defeating dinos early leaves
  more time to build. A wave has ended, and pays, once none of its own dinos is left and all waves before it have ended.
- The player can start the next wave earlier at any time, also while dinos are left. That pays 10 money at first, and evenly less
  the longer the player waits, down to 1 just before it would start by itself.
- The button for it is a wooden medallion on the map, where the road comes in. Its gold ring shows the time until the next
  wave starts by itself. It runs out evenly, together with the bonus, and nothing that happens to the dinos changes it. After a
  wave starts, the button is blocked for 2 seconds of game time, so that a double click starts only one, and the ring and the bonus stay full for that long.
- Pointing at the button shows the bonus and how many dinos of each kind the next wave brings, but not their numbers.
- Pausing stops the game completely, also before the first wave. A menu offers to resume, to restart or to go to the level
  map, and nothing else reacts.
- In every level compys come first, raptors join from wave 3 and triceratops from wave 5 or 6, or only in the last
  waves on Switchback, Loop and Serpent. Pachycephalosaurus come from Waterhole on, where they are nearly the only ones, and
  Stegosaurus from Narrows on, which is about them. On Loop compys run between them. Waterhole has no triceratops, and Narrows has only three, in
  its last wave. Parasaurolophus come on Serpent and Spiral, where they hurry all the others.
- The player wins when every wave has started and no dino is left, and loses when lives run out.
- Towers go on free grass tiles, not on the path. Clicking such a tile shows the towers
  close around it, as wooden medallions with their prices that point at the tile. Pointing at one describes it and shows its range on the map, and a
  click builds it.
- A number key builds on the selected tile. Without one, it picks a tower that the next click builds, and a sign at the mouse
  says so. It is let go once it is built, so each one is picked anew. Where it cannot be built, it stays picked. The
  tiles are outlined only then, while the player looks for one.
- The game runs at normal, double or triple speed, as the player chooses. New games keep the chosen speed.
- Large objects of the map's theme, such as a pond, boulders or a fallen log, stand on some tiles and block
  building there. Clicking one shows a sign on the map with its name and how long it takes to clear, and a
  medallion over it that sends the villagers there or calls them back.
- A river can flow through a map of the second world. No tower stands in it. Where the road crosses it, dinos lose
  tar, poison and brew, and nothing slows them until they are out of the water. All other harm works there too.
- A map of the third world can have rock ledges. A tower on one reaches 30% further, also with tar and brew, and costs 50% more to build. Its
  upgrades cost the same as anywhere, and selling pays back a share of what was really paid. Mud shortens the longer range by the same share.
  The range and the price on the rock show before building, with a dashed ring for the usual range. They come from Creek Bed on.
- A map of the third world can have geysers in its road. During a wave each blows every 8 seconds, after it has bubbled for 2.5 seconds and
  steamed for 1.5. It throws all dinos on it 1.5 tiles back but harms none, and never moves a boss, a dino below ground or one in the air. For 10 seconds after a geyser or a Quake
  trebuchet has thrown a dino back, no geyser moves it, so no herd is held forever. The count starts again with the first dinos after a quiet
  moment. They come from Geyser Road on.
- The ground of a map of the fourth world can be cold. A tower that throws takes a third longer between two shots there. Tar, brew and lava stand on
  their own fire and work as always. The 8 tiles around a campfire, a hot spring or a tower with lava are warm: the snow there has melted, and the
  grid outlines them in orange while a tower is picked. Two fires warm no more than one. Nothing can be built on a fire or a spring.
  Some campfires have burned out. The crew lights one as it clears a boulder: it burns once one wave has ended, for the rest of the game. The levels of the Frozen Pass are cold from White Creek on.
- A map of the fifth world can have lava beds, strips of cracked ground across the road, each with a side track around it. Both are there from the start. In the wave that
  the level says, a bed fills with lava for that wave and the next. Dinos that come to the fork meanwhile take the side track, and cross the
  bed again afterwards. Lava harms nobody. A tower can stand on a bed only once it has cooled to black rock, and never on a side
  track. Each bed erupts once. First Lava is the first level with one. Three arrows on the road behind each
  fork always show the way that the next dino takes there.
- A river of the fourth world can be frozen. Where the road leads over it or along it, dinos slide: tar slows them half as much, also tar that
  sticks to them, a Tar idol holds them half as long, and a Quake trebuchet throws them back twice as far. No dino uses a skill there for
  which it stands still, but waits until the ice ends. One that was thrown back is not thrown again for 10 seconds, anywhere on such a map,
  so no herd is held forever. Poison, brew and lava work as always, and nothing is washed off. Nothing can be built on ice. No level has any yet.
- Villagers can clear these objects for free. It takes one wave for each tile the object covers. There is one crew,
  which clears one object at a time, and can be called back or sent elsewhere without losing the work done. Every
  wave started after the crew was sent counts once it has ended. A wave that was already
  running does not.
- Pointing at a tower's medallion, or at a selected tower on the map, shows what it is good at and its numbers.
- The upgrades of a selected tower grow out of it on the map as branches, with a wooden medallion for each upgrade and
  a sign with the tower's name and the price for selling it. They move with the map. Branches that the tower did not
  take are gone. The number keys choose upgrades then.
- Pointing at an upgrade compares its numbers and shows its range on the map. The first click holds on to it, and only
  the second one spends money. Pointing at the tower itself describes it.
- An upgrade costs money and changes the tower's look and numbers at once. The first one picks a branch, which cannot be changed later. The branches and those still to be
  built are in [plans/tower-upgrades.md](plans/tower-upgrades.md).
- A tower goes on reloading during an upgrade, and a shot already in the air stays as it was.
- Selling a tower refunds 70% of everything spent on it, upgrades included. For 5 seconds after building it, all of it
  comes back, so that a tower placed by mistake costs nothing. These are seconds of game time: they do not run between
  waves or while paused, and run faster at double or triple speed. An upgrade does not start them again.

### Levels

How they look, and why, is in [plans/level-look.md](plans/level-look.md).

| Level         | Map     | What is special                                                                                                                |
| ------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------ |
| 1. Valley     | 14 × 9  | A short path with two bends                                                                                                    |
| 2. Horseshoe  | 12 × 11 | A longer path around a big field, and little money. Swarms of compys and more raptors behind them                              |
| 3. Switchback | 18 × 11 | The widest map. The road runs back and forth. Raptors come in one long stream, and herds only in the last wave                 |
| 4. Stampede   | 18 × 7  | A short road that is nearly straight. Hardly anything but triceratops comes, one at a time                                     |
| 5. Waterhole  | 14 × 10 | Ponds cover some of the best tiles inside the bends. Pachycephalosaurus come in clumps                                         |
| 6. Narrows    | 9 × 9   | The smallest map, with little room for towers. Long lines of Stegosaurus come                                                  |
| 7. Loop       | 13 × 11 | The road crosses itself around a loop so small that a tower in it reaches all sides. Compys come in crowds between Stegosaurus |
| 8. Serpent    | 18 × 8  | A short road in waves. A long stream of raptors, and Parasaurolophus behind it that hurry the rest                             |
| 9. Crossing   | 15 × 13 | The path crosses itself twice, so a tower there attacks each dino twice. One dense herd of triceratops after the other comes   |
| 10. Spiral    | 13 × 11 | The longest path winds inwards and leaves across its own turns. The longest herds, and the boss                                |

At most 60 dinos are on the map at once if nobody stops them, not counting the boss and those that hatch from her eggs.
More are hard to tell apart. A level may have more if its map or its idea needs them, but not to make it harder. The limit
and what else counts when balancing is in [.claude/skills/balance-game](../.claude/skills/balance-game/SKILL.md).

Triceratops walk close together, in a clump at the end of Valley behind a line of raptors that keeps the stones of catapults busy, and one by one on Stampede, and on the last two levels in herds that take over a minute to come. Spear
throwers hit one dino at a time and are overrun, while a stone from a catapult hits several. This is what
makes a mix of towers necessary.

Each level should be harder than the one before, but never by a big step, and money should stay tight to the end. Players
start with enough for a few towers, six catapults on Valley and four on Spiral, and build up from what the waves pay. So
the first waves are small, and only the last ones are big:

| Level         | Money at the start | First wave pays | Ninth wave pays | All waves pay | Dinos before the last wave pay | Money in all before the last wave |
| ------------- | ------------------ | --------------- | --------------- | ------------- | ------------------------------ | --------------------------------- |
| 1. Valley     | 240                | 50              | 100             | 680           | 106                            | 1026                              |
| 2. Horseshoe  | 120                | 5               | 5               | 45            | 315                            | 480                               |
| 3. Switchback | 265                | 15              | 15              | 135           | 232                            | 632                               |
| 4. Stampede   | 270                | 32              | 72              | 528           | 138                            | 936                               |
| 5. Waterhole  | 230                | 40              | 40              | 425           | 278                            | 933                               |
| 6. Narrows    | 190                | 23              | 18              | 217           | 109                            | 516                               |
| 7. Loop       | 140                | 14              | 16              | 182           | 487                            | 809                               |
| 8. Serpent    | 200                | 3               | 12              | 129           | 313                            | 642                               |
| 9. Crossing   | 140                | 46              | 66              | 494           | 447                            | 1081                              |
| 10. Spiral    | 170                | 24              | 30              | 270           | 294                            | 734                               |

Horseshoe pays little, as its swarms pay for themselves: every dino in them is worth 1. With more money spear throwers
would win there alone. Stampede pays more than the levels around it. A Harpooner costs 80, and with less money nobody could buy one between two
waves. Its many triceratops make up for that. Waterhole pays the most in the middle, 60 for waves 4 and 5, when players
buy their first Poison spears. Switchback, Loop and Serpent pay little, as their crowds of small dinos pay for themselves, and with
more money spear throwers would win there alone. Crossing pays more, so that its second upgrades can be bought. Its herds are bigger
for it. Spiral pays the most in the middle, as good players lose there in waves 7 and 8 if they lose at all.

Basic towers are the best for general use. Each branch of an upgrade clearly beats them against some dinos for the same
money ([decision 8](decisions/0008-unlocking-upgrades.md)). On every level a few towers can be enough if every one of
them is placed and upgraded well.

Building on the best tiles with a mix should win every level, but on no level with much less than the money there
is, whichever upgrades are bought: 30% is too little on Valley and Horseshoe, 40% on Switchback, Stampede, Waterhole, Narrows, Loop and Serpent, 45% on
Crossing and 50% on Spiral.

All levels are for everyone, and can be won without the two upgrades that they teach. Narrows, Crossing and Spiral need
some upgrades, as an experienced player who buys none loses there. Casual players win about every third game on Crossing and
Spiral. What makes these two harder is how long their waves go on and how many tough dinos come, and never the number of
dinos at once or the dinos themselves. The first four waves of every level can be won without upgrades.

This is the share of games that players of different skill should win. Anywhere in a range is as good. They are goals to
balance towards, and `npm run balance` shows how far simulated players are from them:

| Level         | Beginner | Casual  | Experienced |
| ------------- | -------- | ------- | ----------- |
| 1. Valley     | 45–75%   | 70–100% | 95–100%     |
| 2. Horseshoe  | 25–60%   | 55–85%  | 95–100%     |
| 3. Switchback | 10–40%   | 40–70%  | 95–100%     |
| 4. Stampede   | 10–35%   | 38–68%  | 95–100%     |
| 5. Waterhole  | 5–30%    | 36–64%  | 95–100%     |
| 6. Narrows    | 5–30%    | 34–60%  | 95–100%     |
| 7. Loop       | 0–25%    | 32–56%  | 95–100%     |
| 8. Serpent    | 0–25%    | 30–50%  | 95–100%     |
| 9. Crossing   | 0–20%    | 25–45%  | 95–100%     |
| 10. Spiral    | 0–15%    | 20–40%  | 95–100%     |

### Dinos

A dino is the same in every wave of every level: its health, speed, armor, reward and the lives it costs never change.
Levels differ in how many dinos come, how close together, and in money. Something tougher is a new kind of dino. Why is in
[decisions/0006-constant-dino-stats.md](decisions/0006-constant-dino-stats.md).

Each map of levels ends with a boss, in the last wave of its last level. Its name and health are shown at the top while
it is on the map. Tar and its upgrades slow it half as much as others, and it cannot be held or thrown back. The boss of
the jungle is the Brood Mother, in wave 10 of Spiral.

Every 15 seconds she crouches and leaves a pile of eggs on the road, which shakes and hatches 5 seconds later. The first brings 10 compys, the
second 20, the third 5 raptors, the fourth 5 raptors and 10 compys, and each one after that 10 raptors and 20 compys.
Stones, hornets and lava smash a pile. Towers do not aim at it. The less is left of it, the fewer hatch, and none if it is
gone. The wave goes on until no pile is left. Whenever a pile hatches
she stops for 1.5 seconds to scream, and other dinos within 4 tiles of her walk 60% faster for 4 seconds, also through tar. Several screams do
not add up, nor with a honk or a charge. She does not get faster herself.

| Dino               | Role                                     | Health | Speed (tiles/s) | Armor | Reward | Lives lost |
| ------------------ | ---------------------------------------- | ------ | --------------- | ----- | ------ | ---------- |
| Compy              | Swarm, in tight groups of 4 to 45        | 20     | 2.6             | 0     | 1      | 1          |
| Raptor             | Fast, slips past slow weapons            | 50     | 3               | 2     | 1      | 1          |
| Triceratops        | Tank, shrugs off small hits              | 600    | 1               | 8     | 2      | 3          |
| Pachycephalosaurus | Hot-headed, charges when it is hit       | 110    | 1.6             | 10    | 1      | 1          |
| Parasaurolophus    | Leader, its honk makes others hurry      | 160    | 1.6             | 0     | 1      | 1          |
| Stegosaurus        | Shield, its plates block six hits        | 500    | 1.1             | 0     | 1      | 2          |
| Baryonyx           | Diver, out of reach at every ford        | 320    | 1.5             | 4     | 1      | 2          |
| Halszkaraptor      | Swarm that swims past towers             | 24     | 2.4             | 0     | 1      | 1          |
| Dilophosaurus      | Spits mud that blinds towers             | 150    | 1.3             | 1     | 1      | 1          |
| Oryctodromeus      | Swarm that digs past towers              | 26     | 2.2             | 0     | 1      | 1          |
| Ankylosaurus       | Stops towers with its tail club          | 650    | 0.9             | 9     | 2      | 3          |
| Pteranodon         | Flies over bends and drops a digger      | 130    | 1.7             | 0     | 1      | 1          |
| Troodon            | Thief, steals at towers by the road      | 130    | 1.9             | 1     | 1      | 1          |
| Coelophysis        | Eats bones and grows                     | 45     | 2.2             | 0     | 1      | 1          |
| Cryolophosaurus    | Covers towers in ice                     | 170    | 1.4             | 2     | 2      | 1          |
| Pachyrhinosaurus   | Bodyguard, its shield takes spears       | 480    | 1               | 6     | 2      | 2          |
| Leaellynasaura     | Hides until something sticks to it       | 60     | 2.1             | 0     | 1      | 1          |
| Dimetrodon         | Heals those near it, likes lava          | 380    | 1.1             | 2     | 1      | 2          |
| Kentrosaurus       | Bursts where it falls                    | 260    | 1.15            | 3     | 1      | 2          |
| Brood Mother       | Boss, slow and hard to bring down        | 5000   | 0.5             | 7     | 0      | 10         |
| Old Sailjaw        | Boss, floods the banks and dives         | 6000   | 0.55            | 5     | 0      | 10         |
| Thunderfoot        | Boss, stops towers, blocks tiles         | 8000   | 0.4             | 6     | 0      | 10         |
| Tyrant King        | Boss, stops people, eats dinos           | 7000   | 0.55            | 6     | 0      | 10         |
| Sinosauropteryx    | Presses into a ball that stones break up | 80     | 1.9             | 0     | 1      | 1          |
| Winterclaw         | Boss, raises blizzards, freezes towers   | 7000   | 0.5             | 6     | 0      | 10         |
| Nightwing          | Boss, flies over a loop of the road      | 2500   | 0.55            | 6     | 0      | 20         |

Armor is subtracted from every hit. The thick skull of a Pachycephalosaurus leaves 1 of a spear's 11, but that is enough to
make it charge.

### Towers

| Key | Tower         | Cost | Range (tiles) | Damage | Shots per second | Special                               |
| --- | ------------- | ---- | ------------- | ------ | ---------------- | ------------------------------------- |
| 1   | Spear thrower | 25   | 2.5           | 11     | 2                | Never misses                          |
| 2   | Catapult      | 40   | 3.5           | 25     | 0.5              | Hits all within 1 tile of the landing |
| 3   | Tar sprayer   | 35   | 2             | 0      | Constant         | Slows dinos in range by 40%           |

| Upgrade         | Of            | Cost | Range (tiles) | Damage | Shots per second | Special                                                                                                 |
| --------------- | ------------- | ---- | ------------- | ------ | ---------------- | ------------------------------------------------------------------------------------------------------- |
| Harpooner       | Spear thrower | 80   | 3             | 80     | 0.7              | Ignores armor                                                                                           |
| Bone ballista   | Harpooner     | 110  | 3.5           | 250    | 0.5              | Ignores armor, hits up to 5 in a line                                                                   |
| Hunting pair    | Spear thrower | 30   | 2.5           | 9      | 7.5 each         | 2 throwers                                                                                              |
| Hunting party   | Hunting pair  | 35   | 2.5           | 9      | 10 each          | 3 throwers                                                                                              |
| Poison spears   | Spear thrower | 60   | 2.5           | 3      | 2                | Poison: 16 per second for 10 s                                                                          |
| Frog rider      | Poison spears | 70   | 2.5           | 4      | 2                | Poison: 20 per second for 10 s, spreads 1.2 tiles                                                       |
| Big boulder     | Catapult      | 80   | 3.5           | 110    | 0.4              | Hits all within 1.4 tiles of the landing, 1.1 s in the air                                              |
| Quake trebuchet | Big boulder   | 75   | 4.5           | 180    | 0.45             | Hits all within 1.6 tiles of the landing, 1.1 s in the air, throws back 0.6 tiles                       |
| Net of stones   | Catapult      | 50   | 3.5           | 10     | 2.75             | Aims at the biggest crowd, hits all within 2 tiles of the landing                                       |
| Twin rockslide  | Net of stones | 55   | 3.5           | 10     | 2.75 each        | 2 throwers, which aim at the two biggest crowds, each hits all within 2.2 tiles                         |
| Hornet nest     | Catapult      | 60   | 3.5           | 3      | 0.4              | Hits all within 1 tile, then hornets: 80 per second within 1.8 tiles for 4 s                            |
| Queen's palm    | Hornet nest   | 60   | 3.5           | 4      | 0.4              | Hits all within 1 tile, then hornets: 170 per second within 2 tiles for 4 s                             |
| Tar pool        | Tar sprayer   | 35   | 2.2           | 0      | Constant         | Slows by 40%, and no dino is faster than 0.9 tiles/s, also for 1 s after                                |
| Tar idol        | Tar pool      | 30   | 2.4           | 0      | Constant         | Slows by 40%, and no dino is faster than 0.6 tiles/s, also for 1 s after; holds all for 0.7 s every 4 s |
| Boiling lava    | Tar sprayer   | 45   | 2             | 0      | Constant         | Slows by 40%, burns 1 per second, and 2 more for each other dino in it                                  |
| Volcano         | Boiling lava  | 95   | 2.4           | 0      | Constant         | Slows by 40%, burns 3 per second, and 3.6 more for each other dino in it                                |
| Bitter brew     | Tar sprayer   | 50   | 2             | 0      | Constant         | Slows by 40%, takes all armor, all harm grows by 60%                                                    |
| Witch doctor    | Bitter brew   | 70   | 2.4           | 0      | Constant         | Slows by 40%, takes all armor, all harm grows by 170%                                                   |

Stone rain does not aim at the first dino, as all other towers do, but where it hits the most. Otherwise a single
triceratops in front would draw all its stones, which do next to nothing to armor, while the swarm behind it gets past.

Raptors and compys cannot run through deep tar, and are held to its top speed. Only dinos that charge or hurry are not slowed by any tar. Those that
are slower anyway, such as triceratops, only feel the 40% of every tar tower. Tar that sticks to dinos goes on slowing
them for a second after they have left. The Tar idol stamps every 4 seconds
while a dino is near, and holds all in range for 0.7 seconds. A dino that was held cannot be held again for 4 seconds,
also not by another idol, or a few of them would stop every dino for good.

Lava burns all dinos in range at the same time, through armor and plates. Each dino in it feeds the fire, and so does each of the
young in a pile of eggs, so it is worth most against dense crowds, and little against a boss or triceratops one at a time. Several do not add up: the
strongest one burns.

Brew does no harm itself. While a dino is in range of it, everything else hurts it more, also poison, lava and hornets.
Several do not add up.

Several throwers on one tower take turns. The first aims at the dino furthest along, and each one after it at a
dino further back, or at the same one if there is no other. Stones go where those before them do not hit.

A harpoon of the ballista always hits the dino it was aimed at, and the first two others within half a tile of its
way, which is 4.5 tiles long. It is worth most where the path leads towards it.

Poison ignores armor. Only the strongest one works on a dino at a time, and every hit starts its time again. Towers
with poison go for dinos that have none yet. The poison of a frog rider spreads when a dino dies with it, whatever
killed it, and goes on spreading from there.

Hornets stay where their nest broke open, and those of the queen's palm chase the nearest dino. Armor is subtracted
from every sting of 13, so a triceratops feels little of them. A dino in several swarms is stung by the worst one only.
A Parasaurolophus that is being stung does not honk, and waits as long as before once it is out. They leave when the wave is over.

All upgrades are locked at first. Winning a level unlocks one for each of two different towers, which the next level teaches,
also for playing earlier levels again ([decision 9](decisions/0009-two-upgrades-for-each-win.md)):

| Level won  | Unlocks                           | Taught by  |
| ---------- | --------------------------------- | ---------- |
| Valley     | Net of stones and Tar pool        | Horseshoe  |
| Horseshoe  | Hunting pair and Big boulder      | Switchback |
| Switchback | Harpooner and Bitter brew         | Stampede   |
| Stampede   | Poison spears and Boiling lava    | Waterhole  |
| Waterhole  | Hunting party and Hornet nest     | Narrows    |
| Narrows    | Volcano and Twin rockslide        | Loop       |
| Loop       | Queen's palm and Tar idol         | Serpent    |
| Serpent    | Quake trebuchet and Bone ballista | Crossing   |
| Crossing   | Witch doctor and Frog rider       | Spiral     |

The message of a first win shows what it unlocked: the two upgrades, what they are upgrades of and the dinos they are good against. The next
level shows them again in the top right corner until its first wave starts.

So Valley has basic towers only. A branch whose first upgrade is locked is not shown at the tower. A second upgrade that is
locked is shown darker with a lock, and says which level to win. What is unlocked follows from the levels won, also for players
who won them before.

Each branch is good against some dinos. The table shows the money that its two upgrades need to stop a crowd,
compared with the best basic towers. Those of the tar sprayer are tried next to spear throwers and catapults, and the best mix
counts. At most 80% counts as clearly better. `tests/unit/oneJob*.test.ts`
prove this for all dinos that the tooltip names, and that each upgrade is no better than basic towers against two others:

| Branch         | Clearly better against (first and second upgrade)                                                                                                                                                                                                                                                                                                                 | No better than basic towers against                                    |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Harpoons       | Triceratops, one at a time (63%, 63%) and in herds with the second (67%), Brood Mother (54%, 51%), Old Sailjaw (60%, 48%), Tyrant King (64%, 43%), Winterclaw (54%, 41%). The second also helps against Pachycephalosaurus (60%)                                                                                                                                  | Compy, raptor, Stegosaurus                                             |
| Hunting party  | Stegosaurus (51%, 45%), raptor (60%, 57%), Parasaurolophus (40%, 36%), Dimetrodon (60%, 57%), Kentrosaurus (68%, 54%), Old Sailjaw (45%, 40%), Troodon (53%, 48, Coelophysis (57%, 43%), Tyrant King (51%, 43%), Cryolophosaurus (77%, 54%), Winterclaw (60%, 54%). It also helps against compys (75%, 75%), Dilophosaurus (60%, 60%) and Brood Mother (67%, 57%) | Triceratops, Pachycephalosaurus                                        |
| Poison frogs   | Pachycephalosaurus (28%, 28%), Dilophosaurus (66%, 71%), Kentrosaurus (51%, 51%)                                                                                                                                                                                                                                                                                  | Compy, raptor, Brood Mother, and nearly for triceratops                |
| Giant boulders | Triceratops, one at a time (63%, 36%) and in herds (57%, 36%), Baryonyx (67%, 45%), Ankylosaurus (56%, 32%), Old Sailjaw (67%, 43%), Tyrant King (53%, 41%), Winterclaw (51%, 45%), Sinosauropteryx (71%, 71%). The second also helps against Pachycephalosaurus (53%) and Parasaurolophus (57%)                                                                  | Compy, raptor                                                          |
| Stone rain     | Compy (71%, 71%), also between Stegosaurus (46%, 46%), raptor (51%, 51%), Parasaurolophus (57%, 45%), Stegosaurus (51%, 43%), Halszkaraptor (71%, 71%), Coelophysis (67%, 53%), Leaellynasaura (67%, 67%), Dimetrodon (75%, 71%), Sinosauropteryx (64%, 64%)                                                                                                      | Triceratops, Pachycephalosaurus, Brood Mother                          |
| Hornets        | Parasaurolophus (32%, 32%), Stegosaurus (26%, 27%), raptor (51%, 51%), compy (71%, 71%), Baryonyx (51%, 40%), Halszkaraptor (71%, 71%), Dilophosaurus (48%, 48%), Troodon (43%, 43%), Coelophysis (38%, 38%), Pachyrhinosaurus (51%, 48%), Dimetrodon (32%, 32%), Kentrosaurus (48%, 48%),  Cryolophosaurus (48%,Sinosauropteryx (64%, 64%)                       | Triceratops, Pachycephalosaurus, Brood Mother                          |
| Deep tar       | Raptor (71%, 64%), compy (71%, 71%)                                                                                                                                                                                                                                                                                                                               | Triceratops, Parasaurolophus, Brood Mother, and nearly for Stegosaurus |
| Lava           | Compy (71%, 71%), also between Stegosaurus (46%, 46%), raptor (51%, 51%), Pachycephalosaurus (36%, 40%), Stegosaurus (75%, 57%), triceratops in herds (75%, 53%), Baryonyx (71%, 63%), Halszkaraptor (71%, 71%), Coelophysis (48%, 53%), Leaellynasaura (67%, 67%)                                                                                                | Triceratops one at a time, Brood Mother                                |
| Witch's brew   | Brood Mother (51%, 48%), triceratops, one at a time (45%, 43%) and in herds (63%, 71%), Tyrant King (51%, 43%), Winterclaw (45%. It also helps against Pachycephalosaurus (71%, 60%), Old Sailjaw (53%, 43%), Pachyrhinosaurus (67%, 64%)                                                                                                                         | Compy, raptor, Parasaurolophus, and nearly for Stegosaurus             |

The Dimetrodon is measured with raptors around it, whom it heals. The dinos of the river are measured on roads without one. Stone rain nearly counts against a Baryonyx too (84%, 71%), and Deep tar would against
a Halszkaraptor (71%, 71%), but does nothing where it swims. Stone rain nearly counts against a Dilophosaurus (76%, 67%) and a Kentrosaurus (84%, 67%). Poison frogs (61%, 57%), Giant boulders (67%, 75%), Stone rain (67%, 60%) and Lava A Pachyrhinosaurus is
It is also good against an Oryctodromeus, which nobody has balanced yet.
(60%, 60%) help against a Troodon too, but the tooltips name only the two best. Giant boulders (75%, 75%) and Hornets
The Coelophysis is measured among compys, whose bones it eats.
measured with raptors beside it. The Hunting party counts there too (71%, 63%), which its tooltip leaves out,
as its spears cannot reach what the shield covers.
(67%, 67%) help against a Leaellynasaura too. All of them are tried with a Tar sprayer, without which nobody aims at it.

No branch helps more against the Brood Mother than Witch's brew, which a test proves too. It takes the thick armor that
weakens the light spears of a Hunting pair.

A huge boulder is in the air for over a second, so everything faster than a triceratops has left by then.

The light spears of the Hunting pair do next to nothing to a triceratops, as its armor takes nearly all of their damage.

Every level should reward both upgrades that it teaches. This is how `npm run balance -- branches taught` sees it, which lets an
experienced player play with only these upgrades against ever tougher dinos. The numbers are the steps beaten. A second upgrade comes
with its first one, so it has to beat that one alone:

| Level      | Without upgrades | With the one                           | With the other                          | With both |
| ---------- | ---------------- | -------------------------------------- | --------------------------------------- | --------- |
| Horseshoe  | 9.6              | Net of stones: 11.6                    | Tar pool: 12.3                          | 12.5      |
| Switchback | 8.8              | Hunting pair: 10.1                     | Big boulder: 10.0                       | 13.0      |
| Stampede   | 5.2              | Harpooner: 7.0                         | Bitter brew: 12.2                       | 12.2      |
| Waterhole  | 8.4              | Poison spears: 8.8                     | Boiling lava: 9.6                       | 10.1      |
| Narrows    | 3.0              | Hunting pair: 6.0, party: 7.0          | Hornet nest: 7.4                        | 9.3       |
| Loop       | 4.9              | Boiling lava: 5.5, Volcano: 4.4        | Net of stones: 5.5, Twin rockslide: 5.8 | 6.7       |
| Serpent    | 5.0              | Hornet nest: 10.0, Queen's palm: 10.2  | Tar pool: 5.6, Tar idol: 6.8            | 10.8      |
| Crossing   | 2.0              | Big boulder: 2.0, Quake trebuchet: 4.3 | Harpooner: 2.0, Bone ballista: 1.9      | 2.0       |
| Spiral     | 2.8              | Bitter brew: 5.2, Witch doctor: 7.6    | Poison spears: 5.3, Frog rider: 5.7     | 10.1      |

These are from 2026-12-28, after waves started to come sooner and before the balancing for that. Stampede needs only Bitter brew, and on
Crossing Bone ballista does not help. The Volcano is better than it looks here, see [plans/faster-balancing.md](plans/faster-balancing.md#the-expert-went).

The catapult aims at where a dino is when it fires, so fast dinos outrun the shot. Tar slows them
enough to be hit. Spear throwers beat raptors, catapults beat swarms and tanks, and tar makes both
better.

## The Great River

The second world opens when every level of the jungle is won. Everything new about it is in [plans/great-river.md](plans/great-river.md). Only the
four hardest dinos of the jungle came along, in new looks, and no compys or raptors. The Baryonyx joins them from Lily Pools on, the Halszkaraptor from Heron Bend on, and the Dilophosaurus from Driftwood Island on. All branches are unlocked. Old Sailjaw waits at the end of the last level.

| Level                 | Map     | What is special                                                                                              | Beginner | Casual | Experienced |
| --------------------- | ------- | ------------------------------------------------------------------------------------------------------------ | -------- | ------ | ----------- |
| 1. Last of the Jungle | 16 × 10 | The river only comes into view, as the forest ends                                                           | 0–25%    | 30–55% | 95–100%     |
| 2. Reed Bank          | 17 × 10 | A ford shortly before the village, where it matters little                                                   | 0–25%    | 28–50% | 95–100%     |
| 3. The First Ford     | 18 × 10 | A ford in the middle. Tar behind it holds dinos up clearly longer than tar just before it                    | 0–20%    | 25–45% | 95–100%     |
| 4. Lily Pools         | 18 × 10 | Baryonyx come. The road is long and dry before its one ford, which is where to stop them                     | 0–20%    | 25–45% | 95–100%     |
| 5. Twin Fords         | 18 × 10 | The river bends around the meadow, and the road crosses it twice. Towers belong between the fords            | 0–20%    | 22–42% | 95–100%     |
| 6. Heron Bend         | 18 × 11 | Flocks swim along the river and cut off half of the road                                                     | 0–20%    | 22–42% | 95–100%     |
| 7. High Water         | 18 × 10 | The river rises over the best places, on both sides of the ford                                              | 0–20%    | 20–40% | 95–100%     |
| 8. Driftwood Island   | 18 × 11 | Two fords, with a winding road on the island between them. Dilophosaurus come                                | 0–20%    | 20–40% | 95–100%     |
| 9. The Rapids         | 18 × 11 | Three fords. All dinos of the river come, flocks ride it from the first ford to the last, and it rises       | 0–15%    | 15–35% | 95–100%     |
| 10. Sailjaw's Deep    | 19 × 11 | Two fords far apart with a long dry road between them, red cliffs upstream, and Old Sailjaw in the last wave | 0–15%    | 15–35% | 95–100%     |

The shares are the games that players should win, as for the jungle. A new world starts a little easier than the last one ended. 40% of the money is too
little on the first two, and 45% on the others.

## The Red Highlands

The third world is only in the beta until it is released. It opens when every level of the river is won. What is planned for it is in [plans/red-highlands.md](plans/red-highlands.md). Four dinos
of the river came along in new looks, with the same numbers: Triceratops, Stegosaurus, Baryonyx and Dilophosaurus. All branches are unlocked.

| Level                    | Map     | What is special                                                                                                                   | Beginner | Casual | Experienced |
| ------------------------ | ------- | --------------------------------------------------------------------------------------------------------------------------------- | -------- | ------ | ----------- |
| 1. Where the Grass Dries | 18 × 10 | The river's meadow turns to gold. One ford early on, and a long winding road after it                                             | 0–25%    | 28–50% | 95–100%     |
| 2. Creek Bed             | 18 × 10 | The road follows the creek and crosses it in the middle. One rock ledge near the village, where it matters little                 | 0–25%    | 25–45% | 95–100%     |
| 3. Red Steps             | 18 × 11 | Five rock ledges between three long lanes, which one tower can only cover from up there                                           | 0–20%    | 25–45% | 95–100%     |
| 4. Geyser Road           | 19 × 11 | Two geysers that take turns on a long road back and forth, with two rock ledges between its lanes                                 | 0–20%    | 25–45% | 95–100%     |
| 5. Painted Cliffs        | 18 × 10 | Tight bends. Ankylosaurus come singly or in pairs, and a cheap tower close to the road is a bait for them                         | 0–20%    | 25–45% | 95–100%     |
| 6. The Long Ledge        | 18 × 10 | One long straight below four ledges, with two tunnels for Oryctodromeus                                                           | 0–20%    | 20–40% | 95–100%     |
| 7. Bone Valley           | 18 × 11 | A wide bend around bones, which Pteranodons cross, and a ledge below their way                                                    | 0–20%    | 20–40% | 95–100%     |
| 8. Echo Canyon           | 17 × 11 | Two bends that mirror each other. Flyers cross the first and drop their load before soft ground, and a geyser blows in the second | 0–15%    | 20–40% | 95–100%     |
| 9. First Frost           | 18 × 11 | The first snow on rock ledges and cliffs. One last ford, a line for flyers across it, soft ground, and all dinos of the highlands | 0–15%    | 18–38% | 95–100%     |
| 10. Thunder Mesa         | 18 × 11 | The road goes around a mesa of rock ledges, with soft ground, a line for flyers over its edge, and Thunderfoot in the last wave   | 0–15%    | 15–35% | 95–100%     |

Casual players lose in waves 5 to 7 if they lose at all, so that is where these levels are made harder or easier. The dinos decide it, not the money.
Pteranodons and Oryctodromeus come ever closer together, but at most two Ankylosaurus are on the road at once. 40% of the money is too little on the
first five levels, and 45% on the others.

## The Frozen Pass

The fourth world is only in the beta until it is released. It opens when every level of the highlands is won. What is planned for it is in [plans/frozen-pass.md](plans/frozen-pass.md).
Three dinos of the highlands come along in new looks, with the same numbers: Ankylosaurus, Triceratops and Stegosaurus. All branches are unlocked.

| Level                 | Map     | What is special                                                                                                                                          |
| --------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Snow Line          | 18 × 10 | The golden grass ends in snow. The road doubles back early on, and an Ankylosaurus comes now and then. No cold yet                                       |
| 2. White Creek        | 18 × 10 | The first cold, where it matters little: the road follows a frozen creek, with a fire by the best place in each bend                                     |
| 3. Warm Springs       | 18 × 11 | The cold decides: the middle of each bend sees the most of the road but is cold, and four hot springs warm places a little further off                   |
| 4. The Ice Bridge     | 18 × 10 | One long stretch of ice in the middle, where dinos slide: hard to slow there, but easy to throw back. Fires burn beside it and behind it                 |
| 5. Whistling Pines    | 18 × 11 | The longest road of the pass, with fires in three clearings. Pachyrhinosaurus walk close to others and take the spears meant for them                    |
| 6. Lost Camp          | 18 × 11 | The road leads around a camp that somebody left, with four burned-out fires and no warm ground until the crew lights one. Sinosauropteryx come in crowds |
| 7. Avalanche Gap      | 18 × 10 | Tight bends, with heaps of snow on the best tiles. Cryolophosaurus come and cover towers in ice                                                          |
| 8. Blue Cave          | 18 × 11 | Two stretches of ice between cliffs of blue ice, one of them a bend. Pteranodons fly over both and drop Sinosauropteryx behind them                      |
| 9. Grey Snow          | 18 × 11 | A camp in grey snow that turns to ash, with one fire that burns and two that have burned out. All dinos of the pass come                                 |
| 10. Winterclaw's Peak | 18 × 11 | The road winds up around a peak. The tiles in the middle see the most of it, but only its two ends are warm. Winterclaw comes in the last wave           |

## The Ashlands

The fifth world is only in the beta until it is released. It opens when every level of the pass is won. What is planned for it is in [plans/ashlands.md](plans/ashlands.md).
Three dinos of the pass come along in new looks, with the same numbers: Ankylosaurus, Pachyrhinosaurus and Triceratops. All branches are unlocked.

| Level                    | Map     | What is special                                                                                                                                                             |
| ------------------------ | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Black Snow            | 18 × 10 | The last snow of the pass ends in ash. Only the three that came along                                                                                                       |
| 2. Burnt Pines           | 18 × 11 | Winds through a burnt forest. Packs of Coelophysis run after the big ones and eat what falls, so they have to be brought down first                                         |
| 3. First Lava            | 18 × 10 | One lava bed near the village, which erupts in wave 5. The way around it is 10 tiles longer, which gives time                                                               |
| 4. Basalt Steps          | 18 × 11 | A lava bed inside a wide bend erupts in wave 4. Until it cools, the dinos leave out the bend, so towers by the short way count. After that the black rock is the best place |
| 5. Smoking Field         | 18 × 11 | Tight bends, so most places are next to the road, where the burst of a Kentrosaurus stops a tower. Two tiles away it is safe                                                |
| 6. The Glass Road        | 19 × 10 | One long straight past black glass. Dimetrodon walk in the middle of a herd and heal it, so they have to go first                                                           |
| 7. Two Eruptions         | 18 × 11 | Two beds. The first one erupts in wave 4 and cools in wave 6, in which the second one erupts, so the way changes three times                                                |
| 8. Ember Night           | 20 × 11 | A long road at night, with a bed that erupts in wave 6. Pachyrhinosaurus walk around Dimetrodon and catch the spears for them, while the Dimetrodon heal the shields        |
| 9. The Crater's Edge     | 20 × 11 | Along the rim, with beds that erupt in waves 4 and 7. All dinos of the Ashlands come, and the first blue light shines in the cracks                                         |
| 10. Throne of the Tyrant | 20 × 11 | Around a crater that erupts in wave 6. The bed cools in wave 8, and the Tyrant King arrives with his herd in wave 10                                                        |

## The Hollow

The sixth world is only in the beta until it is released. It opens when every level of the Ashlands is won. What is planned for it is in [plans/hollow.md](plans/hollow.md).
Four dinos come along in new looks, with the same numbers: Pachyrhinosaurus, Ankylosaurus, Kentrosaurus and Dimetrodon. All branches are unlocked.

| Level                  | Map     | What is special                                                                                                                                    |
| ---------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. The Way Down        | 18 × 10 | From the ash on the rim of the crater down to the first glowing moss, all of it in daylight. Only the four that came along, with bursts and warmth |
| 2. Last Embers         | 18 × 10 | The first dark, where it matters little: pools of lava and a campfire light the road, but not its last quarter                                     |
| 3. Glow Moss           | 18 × 11 | Crystals light two bends. Elsewhere the road is dark, and a stream on both sides keeps towers two tiles off, too far for their lamps               |
| 4. Mushroom Hall       | 18 × 11 | Winds between two crystals and three sleeping mushrooms. The player wakes one for each wave, but can win without                                   |
| 5. Firefly Bridge      | 18 × 11 | The road goes through a stream. Fireflies light the bend before it or the one behind it, as the wave says                                          |
| 6. Crystal Steps       | 18 × 11 | Many tight bends, four of them with a crystal. Troodons come, and steal at every tower beside the road                                             |
| 7. The Quiet Road      | 18 × 11 | Long and dark, with three sleeping mushrooms. The first Leaellynasauras come in the third wave: a mushroom shows them, and so does what sticks     |
| 8. Roots of the Jungle | 18 × 11 | Two loops, where the road crosses itself. Troodons run ahead, and Leaellynasauras catch up with an Ankylosaurus, which shows them                  |
| 9. No Moon             | 18 × 11 | All the regular dinos of the Hollow, and no light but two campfires. At most two Ankylosaurus come in a wave, as they carry light with them        |
| 10. Nightwing's Roost  | 18 × 11 | Nightwing flies between two campfires while the others take a long loop past crystals, fireflies and mushrooms                                     |

In beta, winning Nightwing's Roost reveals Village of Bones below it. A saved win counts even from before the village was built.
Only then does the Hollow have eleven places and 33 possible stars. Three fires light the winding road to the huts from the intro.
The waves are provisional while the ending is in progress.

## Map of levels

- The game opens on a map in 2.5D: a road that winds through the rainforest in three rows, with a clearing for each level
  and room for ten. Why it looks like
  this is in [plans/world-map.md](plans/world-map.md).
- A won level has a flag, and a locked one lies under clouds. Each place shows what its level is like, such as the pond of
  Valley or the standing stones of Horseshoe, and the village stands where the road begins. The road goes as far as the
  levels that are open.
- The next level to play glows. Clicking an open place or its name starts its level, and so does Enter once the place
  is focused, as the next one is from the start. A locked place says which level to win first.
- While a level is built, a cover shows its name and the tracks of a dino that walks by.
- The first level is always open. Winning a level unlocks the next one, and the two upgrades that it teaches
  ([Towers](#towers)). Won levels can be played again.
- The win message leads back to the map with Continue, or plays the level again.
- After a first win the map shows it in about three seconds: the flag goes up, the road grows to the next place, and the
  clouds there part. Then that level can be played. A click or a key skips this. It plays once for each level, and not
  for players who ask their computer for less motion. After the last level only the flag goes up, and the map says
  that every level is won. If another world comes after it, the road grows on to the edge of the map, where a sign leads
  there. A sign on the other map leads back.
- Only in the beta so far: a win gives three stars if no life was lost, two with 10 or more lives left, and one with fewer. The win message
  shows them and says what gives more. On the map they hang from the names of the levels, and the top right corner counts those of its
  world. Each level keeps its best result. A win from before there were stars counts as one.
- The browser remembers which levels are won. A game that is being played is not saved.
- Players who come back with won levels after a big update are asked once whether to start over. Then all levels but
  the first are locked again and the intro plays, where it would for a new visitor. Escape keeps the progress.
- A new visitor first sees the opening picture of the intro, with Play and Level map. Play starts the intro, a film of 24 seconds, live from
  the game, which then turns into the first level. Skip or Escape goes there at once. A button on the map plays it again and comes
  back to the map. Without a graphics card, with less motion chosen or once a level is won, the page opens on the map. The film ends by itself where
  it runs too slowly.
- The river has an intro of its own, a film of 16 seconds. It plays when its first level is started for the first time, and turns into that level.
  Skip and Escape work as in the first one, and so do the reasons not to play it. The button on the river's map plays it again.
- The Frozen Pass has one as well, of 17.5 seconds. The wind, steps and music fall silent for half a second before a distant call. With a torch through a snowstorm, tracks lead to a fire where small dinos
  warm themselves, until something calls them. Their eyes light up violet there, which they never do in the levels. A tall shape stands in the snow, and nothing tells what it is.
- The Ashlands have an intro of 18 seconds. Through a mask we see the ride home again, this time from beside the road.
  Only the flute comes through the mask. When it cracks, the kalimba returns with a golden memory of a child and a Triceratops before we see Black Snow.
- In the Hollow's 29-second intro, villagers find a copy of their home made of bones and recognize the man asleep between the ribs.
  By the fire long ago they see his gift and draw back in fear. He leaves alone. A mask finds him.
- During a game, Restart begins the level again and Level map leaves it. Both give up the game being played, so
  they ask first, as progress in a level is not saved, unless the game is over. The game is paused meanwhile.
- Buttons follow the theme: planks in the jungle.

## Sound

- Music plays from the first click or key on: a slow, misty tune on the map of levels, and a driving one with a kalimba
  and a log drum in every level. The instruments fit the stone age: kalimba, log drum, bone flute, horn and rattle.
- The intro sounds like the trailer of a film, and is heard from its first moment, as Play allows sound. Strings, a flute and the jungle
  for the ride home. All of it breaks off when everything stands still, and only a heart beats. A roar, then drums, brass and the herd for
  the run, spears that fly past, and a choir that climbs with the camera to the title.
- The river's intro begins with water, a lonely tune and two low notes that come closer. All of it stops when the dinos look up the stream. Then something
  low answers from far away, and drums and a choir climb to the title.
- In the highlands' intro the drums run with the herd, with wind and wings close to the ears. A single note hangs over the far rock.
  A Pteranodon rushes past from left to right. The drums come back as the watcher turns home.
- In the Hollow, three notes ring through the bone village. At the fire a fourth note answers them. His steps and his breath stop for half a second as the mask rises,
  then a heartbeat quickens and the three notes play backwards.
- During a wave deep drums, a rattle and a flute join on the beat, and fade out when it is over. With a quarter of the
  lives or fewer left, a horn joins them. Between waves it is always calm, so that the player can take a breath.
- Winning ends with a short cheer, and losing with a tune that stumbles. Then the calm music comes back.
- Spears, stones, hits and lost lives make sounds, and so do building, upgrading and selling. The more
  happens at once, the rarer and quieter the sounds of fighting get, but some of each kind are always heard.
- Every kind of dino has several last calls of its own, picked at random: compys caw like crows, raptors screech, and
  triceratops grunt and fall with a thud. A Pachycephalosaurus roars like a boar, also when it charges,
  and a Parasaurolophus sounds like a war horn, also when it honks. A Stegosaurus growls like grinding metal, and each
  plate that falls off sounds like a blow on a dented gong. A Baryonyx gurgles like a crocodile, a Halszkaraptor quacks, a Dilophosaurus rattles and hisses, an Oryctodromeus barks like a marmot, and a Pteranodon cries like a gull. The claws of an Oryctodromeus scrape when it digs in, and its tunnel falls with a dull thump. An Ankylosaurus bellows like a bull, and its club cracks wood. A Troodon chatters like a
  magpie, and coins clink when it steals and when it loses them, and a Coelophysis croaks like a vulture and cracks bones. A Pachyrhinosaurus bellows like a musk ox. A Leaellynasaura breathes out, hollow as wind over a bone. A Dimetrodon growls, and goes out with a hiss of steam. A Kentrosaurus gulps, and then there is a deep bang. Winterclaw screams hoarsely in a howling wind, which goes on in its blizzards, ice cracks all the way to a tower when it drags its claws through the ground, and its ice breaks when it falls. A Cryolophosaurus cries shrilly, and its ice creaks and snaps shut. Each click on that ice cracks it like glass. A Sinosauropteryx squeals, and a ball of them cheeps when a stone breaks it up. Old Sailjaw gurgles from deep down, and his roar ends in a rush of water. Thunderfoot moans like stone that slides over stone, and falls like a hill. The Tyrant King growls when he comes and while he draws breath, and has the loudest roar of all. The Brood Mother booms from her chest and screams hoarsely,
  like a carrion bird, when she comes onto the map and when she falls. Each of her steps is a thud, and her eggs are heard
  when she lays them and when they hatch, which makes her scream.
- A Tar sprayer bubbles while a dino is in its range, and so do its upgrades. The pots sound like what is in them: thick
  tar, crackling lava or sparkling brew. The volcano rumbles, the witch doctor dances with a rattle, and the tar idol
  stamps.
- The sound button at the top right opens a panel with a volume for music, one for effects, and mute. The browser
  remembers them.
- The music keeps its tempo when the game runs faster, goes on during a pause, and rests while the page is hidden.

## Controls

| Input               | Action                                                   | Built |
| ------------------- | -------------------------------------------------------- | ----- |
| Left-click          | Select a tile, and see the towers for it                 | Yes   |
| Left-click          | Build the picked tower                                   | Yes   |
| Left-click          | Select a tower                                           | Yes   |
| Left-click          | Break ice off a frozen tower                             | Yes   |
| Right-click or Esc  | Let go of an upgrade, or cancel                          | Yes   |
| W A S D             | Move the camera                                          | Yes   |
| Left or middle drag | Move the camera                                          | Yes   |
| Mouse wheel         | Zoom                                                     | Yes   |
| Enter               | Start the next wave                                      | Yes   |
| Space               | Pause, or resume                                         | Yes   |
| 1 to 3              | Choose an upgrade of the selected tower, then buy it     | Yes   |
| 1                   | Build the spear thrower on the selected tile, or pick it | Yes   |
| 2                   | The same for the catapult                                | Yes   |
| 3                   | The same for the tar sprayer                             | Yes   |
