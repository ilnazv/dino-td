# Architecture

```text
mouse, keyboard ──> input ──> main ──commands──> sim <── data
                               │                  │
                               │     world (read only), events
                               └──> render, ui <──┘
```

## Simulation

`src/sim/world.ts` holds the whole game state in a `World`. Two functions change it:

- `applyCommand(world, command)` carries out a player's request, such as starting a wave. It ignores
  requests that make no sense at the moment.
- `stepWorld(world)` advances the game by exactly 1/60 of a second.

Both return the events they caused.

Each step sends in new enemies, moves them, removes those that escaped, and then lets towers attack.
An enemy's distance along the path starts below 0, outside the map. Until it crosses the map's edge,
`isOnMap` in `src/sim/combat.ts` keeps towers from aiming at it, slowing it or hurting it.

Moving also applies the strongest slow from the slowing towers in range, such as the tar sprayer, so
building or selling one counts from the next step.

The attacks that fire live in `src/sim/combat.ts`. A tower that fires adds a `Shot` to the world, which
carries the damage it will do, and does it in the step in which it lands, even if the tower has been sold by
then. Armor counts at that moment. A direct shot, such as a spear, hits the dino it was aimed at wherever that
is, and does nothing if it has left the world. A lobbed shot, such as the catapult's stone, carries a splash
radius and damages everyone within it around the spot it was aimed at. Shots fly in game steps, so they stop
when the game is paused.

`findTarget` passes over dinos that the direct shots in the air will defeat, so that towers do not waste
attacks on them. It works this out from the shots each time, so the world stores nothing more and a saved game
needs nothing more. Lobbed shots do not count, as they can miss. A slowing tower fires nothing and so takes no
notice.

A `LevelDef` from `src/data/levels.ts` describes a whole game: the map, the waves, the towers on offer,
starting money and lives, and which theme it is drawn in. The simulation reaches every definition through it
and has no list of its own, so a level with changed numbers plays by them. Dinos, towers and levels have ids.
A new dino needs no new type, only data, though the renderer still needs a look for its id. The `buildTower`
command names a tower by its id, and a tower the level does not offer cannot be built. A world's `status`
moves from `ready` to `wave` and back until the game is `won` or `lost`, and `ready` means that no dino is left. Dinos, those still to
come and piles of eggs know the number of their wave. Once none of a wave is left, and those before it have ended too, `wavesEnded` counts it, its part of
`waveRewards` is paid, and `waveEnded` says how much that was. Playing again makes a new world.

`startWave` sets `nextWaveIn` to the steps until the last dino has come out plus `waveBreakSeconds`. `stepWorld` counts it down, whatever
happens to the dinos, and then starts the next wave. It is null before the first wave, which waits for the `startWave` command, and
after the last one. `waitShare` is the part of it that is left. The same command starts a wave while others are running
or once the map is clear, and pays `earlyStartBonus`, which `waveStarted` reports. A paused world ignores every command but `togglePause`. The button for it is HTML (`src/ui/waveButton.ts`) and stands on the map:
each frame `Renderer.pageAt` says where the road starts on the page, and the button stays inside the window.

A map can have a `river`, a line with a width that does not follow the tiles. `inRiver` in `src/sim/river.ts` says whether a spot is in it.
`canBuild` asks that for the middle of a tile. The slows, brew and poison ask it for the place of a dino, and stop there. `src/data/river.ts` has
the levels of the second world. In the beta and in development `/beta/?level=first-ford` opens one of them right away, and `renderer=2d` shows its rules.
`src/data/trials.ts` has small levels to try a rule on before a real level uses it. They open in the same way, such as
`/beta/?level=tunnel-trial`, and the game leaves them out.

A map can also have `softGround`: stretches of the road, each from one spot on it to another. A dino that `digs` is below ground there. `isBelow` in
`src/sim/dig.ts` says so, and everything that aims, harms, slows or weakens asks for it. A shot with a splash calls `bringDownTunnels`, after which
the dino stays above until the end of that stretch, which it keeps in `dugOut`. `src/render/softGround.ts` draws the ground on top of any theme's road, `Burrower`
in `src/render/burrow.ts` lets a dino go in and come out, and `LooseEarth` in `src/render/looseEarth.ts` holds the clods of all ridges.

A dino can be in the air. `isInAir` in `src/sim/air.ts` says so for one that `flies`, one that `takesWing` while on its shortcut and one that was dropped and still falls. It is one rule for all
of them, bosses too:

- Only a `direct` attack reaches it: spears, harpoons and frogs, also those that go on through a line of dinos. `isInReach` in `combat.ts` asks for that, so
  stones, hornets, lava, tar, brew, stamps and poison that spreads leave it out. Poison from a frog works on in the air, also over water.
- It takes the `flight` of the map, a line that starts and ends on the road. A map without one lets it follow the road. As for a swimmer, `distance` counts
  tiles of the road, so ask `placeOf` where it is. `shortcutOf` has the line for either.
- One that `carries` another dino drops it where the line ends (`dropLoads`), through `world.spawns`. `falling` counts the steps until that one lands.
- Its look has `wings` and no `legs`, and its shapes are built high above y = 0. So the shadow, health bar and defeat need nothing special.
  `Herd.positionOf` gives a `height` for it, which shots fly up to. The defeats `spinDown` and `nosedive` bring it to the ground.

Give a dino that always flies the flag `flies` and its look `wings`. For one that walks up to the shortcut and again after landing,
`takesWing` gives its speed in flight. Its distance along the road determines when it is airborne, including after loading a game.

A map can mark tiles as `ledges`, rocks on which a tower reaches further and costs more. `ledgesOn` in `src/data/ledges.ts` has the numbers, and
`towerStats` applies them, so give it the tile. `src/render/ledges.ts` draws the rocks in any theme, with its `ledgeTops` on them if it has some, and `groundHeight` there says how high
the ground of a tile is. A `Launch` and the numbers of a `TowerLook` have that `height`, so that shots leave from the rock while drops, puddles
and rings of the range stay on the ground. `src/data/trials.ts` has small levels to try out such rules, which
`/beta/?level=ledge-trial` opens.

A map can have `geysers` in its road, with the numbers of `geysersAt` in `src/data/geysers.ts`. `src/sim/geysers.ts` works out from
`world.waveStep` what each one does now (`geyserState`), so nothing about them is saved but `enemy.firm`: the steps in which no geyser moves a
dino that a geyser or a quake has thrown back. Quake trebuchets ask for it only on a map with ice, as anything else would change the levels there are. When one blows, there is a
`geyserBlew` event. `src/render/geysers.ts` draws them in any theme. `/beta/?level=geyser-trial` tries them out.
A map can have `lavaBeds`, each with its tiles and a `sideTrack` around it, and the level's `eruptions` say in which wave each one
erupts. `src/sim/eruptions.ts` works out from the number of the wave what is in a bed, so nothing about it is saved. A dino chooses its way
when it passes the fork, and `sideTrack` on it says which one it is on. Its `distance` goes on counting tiles of the road, as for swimmers, so ask
`placeOf` where it is. Bones keep the `sideTrack` of their dino. Other things that lie on the road at a `distance`, such as eggs, do not know side tracks, and tunnels, so a test keeps
them out of these levels. One that flies goes straight over the lava. `world.pathTiles` has the side tracks too. First Lava has one, and `/beta/?level=eruption-trial` has
two. `src/render/lavaBeds.ts` draws the beds, and `sideWayOf` in `lanes.ts` gives the road with a side track in it, on which `Herd` lets
dinos walk around round corners. `dirtRoad` paints the side tracks in every theme. `TrackArrows` always shows the way behind each fork, which
`leadsAside` knows, and the whole side track while
a player points at its bed.

A map can be `cold`, with its fires and springs in `warmth`. `coldWith` in `src/data/cold.ts` has the numbers. `coldAt` in `src/sim/cold.ts` says whether
a tile is cold, for which it looks at the towers with lava too, and `towerStats` applies it. The view tells the theme's `Ground` which places are
`warm`, and `Warmth` in `src/render/themes/pass/` draws the fires, the springs and the ground without snow. An object that `lights` is a burned-out fire.
Once the crew has cleared it, `warmthOn` counts it as a fire, so nothing else has to be saved. `/beta/?level=cold-trial` shows it.

A river with `ice` is frozen, with the numbers in `src/data/ice.ts`. Then `inWater` is false everywhere, and `iceUnder` in `src/sim/ice.ts` says
whether a dino slides. Every skill for which a dino stands still asks for it before it starts, so a new one must too. `enemy.firm` keeps those thrown
back from being thrown again, as with geysers. `Herd` lets the feet of a sliding dino step less. `/beta/?level=ice-trial` shows it.

A map lists the objects that block building, from `src/data/obstacles.ts`, each with its tile that has the
lowest `x` and `y`. `obstacleAt` in `src/sim/obstacles.ts` finds the one on a tile. A world starts with
a copy of them in `obstacles`, each with an id and the waves of work left, and loses those that are cleared. So ask
the world, not the map, what blocks building. `crew` says which object the villagers are at, and which waves still
count for it: work is only counted at the moment when a wave ends. The recorded
games in the tests are played on Valley without objects.

Fixed steps and seeded randomness mean that the same seed and commands always give the same game.
Tests can play minutes of game time in milliseconds.

The renderer and the interface get the world as a `WorldView` (`src/sim/worldView.ts`), which is read-only
all the way down and has no random numbers. Changing the world through it is a type error.

### Events

What happened is reported as `GameEvent`s (`src/sim/events.ts`), told apart by their `type`, so that nothing
has to guess it by comparing worlds: a shot was fired or landed, a dino was hit, defeated or escaped, and a
wave started or ended, a boss arrived, or eggs were laid, hatched or smashed. They come in the
order they happened. The world does not store them, and there are no listeners: whoever calls `applyCommand` or
`stepWorld` gets them.

- Hits and defeats name the tower by its id and definition, also if it was sold while its shot was in the air.
- Health and lives in events are what was really lost, never more than there was. A hit that armor absorbs is
  still reported, with no harm.
- A dino is defeated once, by the hit that took its last health, and is not hit again.
- Every shot that arrives is reported as landed. Steps stop when a wave ends, so one still flying then never
  lands.

### Towers and attacks

A `TowerDef` says what a tower is (id, name, cost and range), and its `attack` says what it does to dinos.
The kinds of attack are a closed list, `Attack` in `src/sim/types.ts`: `direct`, `lobbed` and `slow`. Each
tower has one attack with its own numbers.

- A tower with an existing attack is data alone: define it in `src/data/towers.ts`, add it to the `towers`
  list there and to the levels that offer it, and give the renderer a look for its id.
- A `direct` or `lobbed` attack can have several `throwers`. They take turns, evenly spread, so `shotsPerSecond` counts
  for each of them. A `Tower` remembers whose turn it is, `findTarget` picks the target for that one, and a `Shot` says
  who threw it, so that it is drawn leaving the right hand.
- A `lobbed` attack with `atCrowds` aims where it hits the most dinos, in `findCrowd`. All others aim at the first one.
- A `direct` or `lobbed` attack can also ignore armor, and a `direct` one can have a `line`: its shot goes through the target and hits
  others along the way. `hitBy` in `src/sim/combat.ts` says who is hit by a shot. All of that is kept in the `Shot`.
- A `direct` attack can give `poison`, which an `Enemy` keeps with the tower it is from. `sufferPoison` takes a little
  health in every step. Such harm is not reported as hits but summed up in `suffered`, so the renderer can tell a hit,
  which makes a dino flinch, from poison, which does not.
- A dino can have a `charge`. `hit` in `src/sim/combat.ts` starts it, the `Enemy` counts it down as `charging`, and
  `moveEnemies` makes it faster meanwhile and lets nothing slow it. The renderer blends its walk into the `charge` of its `DinoLook`.
- A dino can have a `honk`. `src/sim/honk.ts` counts down to it, unless the dino is held or stung, and gives `hurry` to those near it, and `moveEnemies`
  uses that, or the charge if it is stronger. Its `DinoLook` has a `honk` too, which is how it stands meanwhile.
- A dino can have `scavenges`. `src/sim/bones.ts` leaves `world.bones` where others fall, but only on levels with such a dino, and lets it eat them.
  `dinoStats` adds what its `meals` give to its health, so pass it the dino and not only its definition. `src/render/bones.ts` draws the bones, and
  `DinoModel.grow` makes the dino bigger. It eats in the pose `eat` of its `DinoLook`.
- A dino can `spit`. `src/sim/mud.ts` lets it aim and then puts `mud` on the nearest tower, and `towerStats` shortens the range of that tower, so
  pass it the tower and not only its definition. `src/render/mud.ts` draws the mud. It aims in the pose `honk` of its `DinoLook`.
- A dino can have a `club`. `src/sim/club.ts` lets it stand beside the nearest tower and swing, and then calls `stopTower`. An `Enemy` keeps the
  id of the tower as `clubbed`. `src/render/swing.ts` turns the dino so that its tail hits the tower, and `src/render/dazed.ts` draws the stars.
- A dino can `stomp`. `src/sim/stomp.ts` lets it lift a foot, and calls `stopTower` for every tower near it once that lands.
  `src/render/stomp.ts` draws the shadow, which is as large as the reach. It can also have slabs of cliff on its back, as `sheds`.
  `src/sim/slabs.ts` works out from its health how many are left. What falls becomes an `Obstacle` with an id of its own, so the crew clears it like any
  other. `src/render/fallingSlab.ts` lets it fly there, and `GameView` hides the object until it lands.
- A map can be `dark`. `src/sim/light.ts` says what is lit, from the campfires, crystals and pools of lava in `dark.lights`, the lamp of every tower, lava, and what glows for a while: mushrooms in `world.awake`, dinos in `dark.glowing`, and places in `world.glows` where one has burst. `isSeen` in
  `src/sim/sight.ts` asks it, so all aiming follows. Only `glows` and `awake` are stored in the world. `src/sim/fireflies.ts` works out from the number of the wave where the fireflies are. `src/sim/mushrooms.ts` has the rule for waking a mushroom, and `src/render/mushrooms.ts` draws them. Whoever plans ahead leaves out what glows only in passing. `src/render/darkness.ts` paints the dark over the ground and
  only when a light comes or goes, puts dots on the road where the picked or selected tower would work (`roadInRange`), and `Herd` shows the dinos that no tower sees pale and blue. `/beta/?level=dark-trial` shows it.
- A dino can have `steals`. `src/sim/stealing.ts` moves money from the player to its `loot` at each tower that it comes past, and `defeat` gives it
  back. `Herd` fills the `bag` in the `Build` of its look, and `src/render/coins.ts` draws the coins.
- A dino can have a `blizzard`. `src/sim/blizzard.ts` keeps the one that blows in `world.blizzard`, and `towerStats` shortens the range of
  towers that are built on cold tiles. `src/render/blizzard.ts` draws the snow, the dusk and a ring around each tower. `/beta/?level=winterclaw-trial` shows it.
- A dino with a `blizzard` can also have `claws`. `src/sim/claws.ts` counts down to them from each blizzard, and keeps the spikes that are on their way in `world.spikes`.
  They stop a tower as the breath of a Cryolophosaurus does. `src/render/claws.ts` draws them.
- A dino can have `freezes`. `src/sim/freeze.ts` stops the nearest tower with `stopTower(tower, 'ice', seconds)`, and `src/render/ice.ts` draws the breath
  and the ice. The command `chipIce` breaks some of it off, and the third one frees the tower. Simulated players never use it. `/beta/?level=frozen-trial` shows it. `aimAtTower` in `src/sim/aim.ts` lets a dino stop and aim, for this and for mud.
- A dino can have `huddles`. `huddleEnemies` in `src/sim/huddle.ts` decides in each step who is `huddled`, `shareOfHarm` is what still reaches one, and
  `scatter` keeps one that a stone has hit alone for a while. `Pressing` in `src/render/pressing.ts` draws them closer together than the rules have them.
- A dino can have `guards`, the tiles around it in which it takes what is thrown straight at others. `guardOf` in `src/sim/guard.ts` finds it when a tower
  with a `direct` attack fires, and the `Shot` is then aimed at the guard, so nothing else has to know. Its look has a `shield`, the colours of the
  splinters that fly off it. `pachyrhinosaurus.ts` makes each of its looks from a table of colours, one for each world.
- Nightwing `shines`, so towers see it in the dark. In `src/render/nightwing.ts`, `FoldingWings` lets it walk on its knuckles and
  `src/sim/blackout.ts` schedules each light’s return at mid-flight by tile or moving dino. Both sight and drawing use `src/sim/light.ts`.
  `WingSkin` stretches between the joints. `Landing` raises the model and marks where it will land while it crosses the loop.
- A dino that `hides` is only aimed at while `isSeen` in `src/sim/sight.ts` says so, but can always be harmed. `DinoModel.hide` lets it shimmer.
- A dino can have `terrifies`. `src/sim/terror.ts` picks the side of the road with more people on towers, keeps the direction in the `Enemy` as `roarsTo` while it
  is `roaring`, and then stops the towers there that are `byHand` in their `TowerDef`. `src/render/roar.ts` turns the dino and draws the ground and the waves, and
  `src/render/fright.ts` the marks over the towers, whose people `duck` if their `TowerModel` can. Its look has the poses `breath` and `roar`.
- A dino can have `devours`. `src/sim/devour.ts` keeps the id of its `prey` in the `Enemy` while it is `devouring`, lets both stand still, and takes the
  prey out of the world at the bite with the event `dinoDevoured`, so that it is neither defeated nor in the village. `Herd` then hands the model of the
  prey to `Swallowed` in `src/render/devour.ts`. The poses are `lunge` and `gulp`. `src/render/fireSteps.ts` has the fires of a dino without its crust.
- A dino can have `plates`. `hit` takes one away instead of doing anything else, with the event `plateLost`, and
  `isDoomed` leaves out the shots that they will block. The `Build` of its look has as many `plates` of its own, and
  `Herd` compares the two and lets the missing ones fly off as a `LoosePlate`.
- A dino can be a `boss`. Then `moveEnemies` slows it less, `hold` and `hit` do not hold it or throw it back, and
  `bossArrived` is reported when it comes onto the map. `BossBar` in `src/ui/bossBar.ts` shows its health.
- A `DinoLook` can have something `under` its crust: a second `Build` with the same joints. Once the dino has less than a share of its health,
  `Herd` calls `breakCrust`, and `DinoModel.shed` puts the other shapes on the same joints. The rules know nothing of it.
- A dino that `warms` heals others: `sim/warmth.ts` runs once a step, before the honks. `Enemy.warmed` is what a dino got in this step, so that several sources never add up:
  every source calls `heal`, also the lava. `Herd` draws a `WarmGround` under those that warm, and `Fumes` lets crosses rise from those it heals.
- A dino that `bursts` does so in `sim/burst.ts`, which goes through the `dinoDefeated` events of the step before the defeated leave the world. The event `dinoBurst` tells
  `GameView` where to draw the `Blast`.
- A dino that `lays` leaves eggs. `src/sim/eggs.ts` counts down to it, keeps the dino standing meanwhile, and then puts an `EggPile`
  into the world's `piles`. `smash` in `src/sim/combat.ts` takes health from it. When it hatches, its young join the `spawns`
  with the distance where they come `from`, and their mother makes a `call`, like a honk, which gives `hurry` to those near her. `src/render/piles.ts` draws it, also while it is laid. `dinosOf` lists every
  kind that a level can bring, also those that only hatch.
- A `lobbed` attack can throw dinos back along the path. An `Enemy` with some `thrownBack` left moves backwards in
  every step instead of walking.
- A `lobbed` attack can leave a `swarm`, which is kept in the world's `swarms` until its time or the wave is over.
  `moveSwarms` lets it chase and sting, which is harm over time too, and `src/render/swarms.ts` draws it.
- A `slow` attack can have a `fastest` speed that no dino gets past. `slowOf` turns it into the percentage for a dino's
  speed at the moment, which includes a hurry.
- A `slow` attack can stick to dinos after they have left, which an `Enemy` keeps as `tar`. One that `holds` sends
  a `Shot` to its own tile with the tower's range as its splash, so it is timed, saved and drawn like any other shot.
- A `slow` attack that `burns` harms everyone in range in every step, in `burnEnemies`. An `Enemy` keeps how much as
  `burning`, for the renderer. With `burnsMore` it burns hotter the more dinos and eggs are in range.
- A `slow` attack with `brew` weakens dinos. `brewEnemies` works out once per step what an `Enemy` has as `brew`, and
  all harm goes through `armorOf` and `weakened` in `src/sim/combat.ts`.
- A new kind of attack is added to `Attack`. The rules then do not compile until `fireTowers` in
  `src/sim/combat.ts` handles it. Also check the places that single out one kind: `strongestSlow` in
  `src/sim/world.ts`, `findTarget`, the drawing of shots, the Playground's choice of action and the balance
  script's choice of tiles.

### Stopped towers

There is one way to keep a tower from working, in `src/sim/stopped.ts`. Whatever stops towers uses it, so that shooting, tar, brew, sounds and the
drawing all follow by themselves.

- `isStopped(world, tower)` says whether a tower does nothing right now, be it for its `stopped` or because it stands in the water, which has no time
  that runs out. `workingTowers(world)` lists the others. A stopped tower finds no target and does not reload.
- `stopTower(tower, by, seconds)` stops one. Stops do not add up: the one that lasts longer stays. `wakeTowers` counts them down in each step.
  Setting `tower.stopped` to null sets a tower free early.
- `by` is a `StopCause`. The rules do not care about it, but it decides how the tower looks and what the player reads. For a new cause, such as ice, add it
  to `StopCause`. Then `stopNotes` in `src/ui/towerCard.ts` does not compile until it has a text. Draw it in `GameView`, where `daze` chooses what shows each cause.
- Shots that are already in the air still land.

### Upgrades

An upgrade is a `TowerDef` like any other, with its own id, look and numbers. It stands in the `upgrades` of the tower
it comes from, and can have upgrades itself, so the branches of a tower are a tree. Its `cost` is the price of the
upgrade alone. The `upgradeTower` command puts it in the place of the tower's `def`, so nothing else in the rules has
to know about upgrades. A `Tower` counts what was `spent` on it, for the refund, and the steps left
of its `fullRefund`. `formsOf` in `src/sim/forms.ts` lists a
tower with everything it can become, which saved games need to find definitions by id. The view makes a new model
when the id of a tower's definition changes.

### Stats

A definition holds the numbers a tower or dino starts out with. The rules, the renderer, the interface and the
balance script read them only through `towerStats` and `dinoStats` in `src/sim/stats.ts`, which take the world
and a built tower, a dino or a picked definition. `towerStats` also needs the tile where a tower stands or would stand, or null
for one anywhere, as rock ledges change its range and price. Perks will plug in there. An upgrade is another definition, so it needs nothing there. A tar sprayer's model takes its spray range when it is created, so a range that changes while it
stands will need the model told. The Playground has no world and reads definitions.

## Copying a game

A world is plain data apart from the definitions it points to, down to how far its random numbers have got.
`src/sim/save.ts` turns it into a `SavedWorld` that survives JSON: definitions are named by their ids, and what the level can work out again is left out. `loadWorld` rebuilds the world on the same level, and the copy
plays on exactly like the original. The saved shapes must list every field of the running ones, so a new field
is a type error there until it is saved too.

## Game loop

A `GameSession` (`src/sim/session.ts`) is one game being played: it owns the world and the time not yet
simulated, carries out commands, restarts with a new seed, and shows the world only as a `WorldView`. It
never reads a clock. `advance` takes the seconds that have passed and runs that many whole steps, and `step`
runs exactly one. Both return the events since either was last called, including those that commands caused,
so nothing piles up in a game that nobody watches. Restarting drops what was not handed out.

`src/main.ts` runs once per screen frame. It advances its session by the time since the last frame, then
draws, giving the renderer the events of that time. A frame usually lands between two steps, so enemies keep
their previous position and the renderer blends the two by the session's `blend`. This keeps movement smooth
at any refresh rate. The page caps long gaps at a quarter of a second, so returning to a hidden tab does not
fast-forward the game.

The player can run the game at two or three times its speed. `main.ts` keeps the chosen speed and multiplies the
frame's time by it, for the session and the renderer alike. The steps stay the same, only more of them fit in a
frame, so a game goes the same at any speed. Moving the camera uses real time, and so does the wait after
starting a wave. That wait only guards against double clicks, so it is in `main.ts` and not a rule: the
simulation lets the next wave start at any moment, and simulated games do not have to wait.

Sessions share nothing that changes, so to run a second game in the background, make another
`GameSession` and call its `advance` from any timer, with as much time at once as has passed, and do not
give it to a renderer.

## The game and the beta

The build has two versions of each page, and both use the same code: the game at `/`, and the beta at `/beta/`. A plugin in
`vite.config.ts` makes the pages of the beta from `index.html` and `playground.html` and marks them with `data-version`, also in the
development server. `main.ts` and the Playground read that mark once, with `isBetaPage`.

`src/gates.ts` lists the gates: each world by its id, and other chunks of work by a name. `gatesOf` tells whether a version has
one. The beta has all, the game only those that are `released`. `openWorlds` ends the road at the first world that is closed. For a chunk that is not
a world, ask its gate in `main.ts` and pass the answer on, as `sim/`, `render/` and `ui/` know nothing about gates.

In the beta every regular world and level is open, and `Progress` stores what is won there under names of its own. It opens on the map of
the newest world, without the intro of the jungle. `/beta/?level=red-earth` opens a level right away, which
the game ignores. Levels that are on no map belong in `src/data/tryouts.ts`: only their address in the beta opens them.
The Playground of the game shows only dinos that come in a released level.

## Map of levels

`main.ts` shows either a game or the map of levels. Its `game` holds the level, session and renderer on screen, and is
null while the map is open, so the game's keys then do nothing. Starting a level makes a new session and renderer, and
leaving it shuts them down, so nothing of the old game is kept.

`levels` in `src/data/levels.ts` lists every level in playing order. `src/data/regions.ts` puts them on a map: a
`RegionDef` has a theme and a place for each level, with the bends of the road that leads to it, in tiles from the
middle of the screen. Each road has ten spots, and `placesFor` spreads the levels over them, so a new level gets
its place by itself and the others move along. The Hollow has [one exception](decisions/0011-hidden-finale.md).
With the ending gate open and a saved Roost win, `main.ts` substitutes `theHollowWithVillage`, which adds a place to the trail.
That place is absent from `laterLevels` and the tryouts. The direct address uses the same visibility check.
Map history follows the world id across the change, while the renderer caches the two trails separately.

`RegionView` in `src/render/regionView.ts` draws the map, and `Menu` in `src/ui/menu.ts` lays a button over each
place. The view tells where the places are on the page whenever the window changes. Both get a `PlaceState` for each
place from `src/progress.ts`: won, next, open or locked. Flags, clouds and smoke move, but not
without a graphics card or for players who ask for less motion. There it is drawn only when something changed. It stays in memory during a game, so that it is back at once.

All maps of levels are drawn by the code in `src/render/themes/jungle/`. `trailLayout.ts` works out the road, the clearings and where plants
stand without hiding them, and `trail.ts` draws it with the plants and paint of the levels. The road is painted apart
from the grass and shown in one piece for each place. `src/render/placeMarks.ts` has the flags, clouds and smoke. What
stands at each place is in `landmarks.ts`, by the level's id, made from the objects of the levels. A test fails while a
level has nothing there. `src/render/themes/worldMaps.ts` says for each world's theme which country its map shows, and which big things
stand on it. The plants there can be named in `onMap` of a land's `Flora`. A world with a `river` gets water and reeds too.

`src/data/worlds.ts` has the `worlds` in order, and `openWorlds` leaves out those that are not released. To add one, give it a `RegionDef` with
`comesFrom`, give the one before it `goesOn`, and add it to `worlds`, `worldMaps` and the tests of maps in `trail.test.ts`. A world without a film
in `films.ts` has no button for its intro. `Progress.isOpen` tells whether the road leads to one, and `Progress.statesOf` adds a
state for that road after those of the places, so a win opens it as it opens a level. `goesOn` and `comesFrom` of a
`RegionDef` are its bends beyond the places. `RegionView` and `Menu` each show one world at a time, and the view keeps
the others once they are painted.

Buttons during a game show icons instead of words. The small symbols are in `src/ui/icons.ts`. The pictures of
towers and dinos are not files: `Album` in `src/render/pictures.ts` draws each model once, in the looks of the level's
theme. It does so bit by bit while the map is open, and when a level opens it takes those still missing. Then
`main.ts` hands the images to the HUD. A new tower or dino therefore
gets its picture by itself. A button without words needs a name, which `setName` in `src/ui/hud.ts` gives to
screen readers and to whoever points at it. `TowerCard` in `src/ui/towerCard.ts` describes a tower, with the
`description` from its data and its numbers from `src/sim/stats.ts`.

`TowerPanel` in `src/ui/towerPanel.ts` shows the upgrades of a selected tower around it on the map, made from its
definitions, so a new upgrade appears by itself. It is HTML that finds its place in each frame through `pageAt`, like the
button that starts a wave. `BuildPanel` does the same for the towers that can be built on a selected tile. `fan.ts` lays
out the medallions of both. Its first one names the branch and the dinos it is good against, as `branch` in the
data. The panel knows which upgrade is looked at (`shown`), and `main.ts` passes that on to the renderer, which draws its
range. While a tower is selected, `main.ts` sends the number keys to the panel instead of picking a tower to build.

`src/progress.ts` remembers the ids of the levels won in the browser's local storage, so do not change the id
of a published level. The next level is the first one not won yet, or the first of all once every one is won.
The first level is always unlocked, and each other level once the one before it is won.

It stores the best stars of each level under a key of their own, also in the released game, which does not show them until the gate
`stars` is open. `starsFor` in `src/sim/stars.ts` works them out from the lives left. `src/ui/stars.ts` draws them for `Hud.showStars`
and `Menu.showStars`, and `main.ts` compares them with those of the last look at the map to let new ones land.

It also remembers the version of the game that was played last. `GAME_VERSION` there is the current one. If it is newer and
the player has won a level, `main.ts` opens `NewStart` from `src/ui/newStart.ts` over the map, which offers to start over.
Raise the number by one when a release has enough new for that question, not for every change.

A level names the upgrades that it `teaches`, which are locked until that level is open. `withLocks` in
`src/sim/unlocks.ts` adds the `locks` to the level of a game, so the rules need to know nothing about the player's
progress, and `canUpgrade` refuses what is locked. `main.ts` works them out when a game starts or starts over. An upgrade that
no level teaches is never locked. After a win, `newlyTaught` compares the
locks from before and after it, and `UpgradesCard` in `src/ui/upgradesCard.ts` shows the upgrades, as it does before the first
wave of the level that teaches them. `TowerPanel` leaves out a branch that starts with a locked upgrade, and marks a locked second one.

Building a level keeps the page busy for about a second, most of it for painting the ground. `Loading` in
`src/ui/loading.ts` covers that. Its animation changes only opacity, which browsers keep moving while a script is busy, but
only after a short pause to start it. The paintings work out about a million spots, so code that they call for each one
should make no arrays or texts.

When the map opens, `newsSince` compares it with what it showed last in this visit. If a level was won, `main.ts` calls
`RegionView.unlock` instead of `show`. The times of the animation are in `src/render/unlock.ts`, and `Trail.unlock`
draws one moment of it. The menu keeps the new level locked until `RegionView` says that the player can go on.

## Coordinates

The simulation uses grid positions, with tile centres on whole numbers. In the scene, grid `x` is
scene `x`, grid `y` is scene `z`, and the ground surface is at height 0.

## Rendering

`main.ts` knows whatever draws the game only as a `Renderer` (`src/render/renderer.ts`), which has no
Three.js in it. A renderer is given an element of the page, puts its own canvas in it and removes it in
`dispose`, so another can take its place. Mouse events reach `input` through that element.

`GameView` in `src/render/view.ts` is the Three.js renderer. It owns the scene and an orthographic camera at a
fixed angle. It matches enemies and towers to models by id, adding and removing models as they come and go. It
sends a shot on its way when an event says it was fired, so none is missed when one frame covers many steps. A
frame comes part of a step after the latest one, so a new shot is drawn flying only for the time left until it
lands. That way it arrives in the frame that shows its hit. It also works out which tile or tower is under the
mouse. Its `dispose` also frees what it holds on the graphics card. Shapes and materials that several views
share are uploaded again by the next one that draws them.

A dino's pose depends only on how far it has walked, which `DinoModel.walk` turns into a step cycle. Planted
feet therefore do not slide, and tar or a pause slows or stops the steps without any extra rules. A `Walk` in
`src/render/dinos/walks.ts` says when each foot lands and how the body, neck, head, jaw and tail move. Hips and
knees then bend to reach from the body to the feet. Each part of a dino is one shape with its colours in it, so
all dinos share a few materials: clean, flashing, and one for each `Coat`, such as tar.

Detailed dinos are made of small facets. `src/render/dinos/sculpt.ts` has a `Sculpt`, which collects them, and
a `Tube`, a round shape along a line that can be given stripes, spots and crests. `theropod.ts` builds a dino
on two legs from its proportions and colours, `fourLegged.ts` one on four, and `horned.ts` one with horns and a frill. Each look then adds
its own details.

Detailed towers are made of the same facets, in the colours of the map's village and boulders. The `Kit` in
`src/render/towers/kit.ts` has the shapes they need, such as logs, rope, mossy rocks and dino eyes. All towers of a
kind share their shapes and one material. `src/render/puffs.ts` draws the small things around shots: trails,
splinters and flashes. Its randomness comes from `noise.ts`, so that a shot looks the same every time.

Each dino and tower has one file that holds everything about how it looks and moves: `src/render/dinos/` has a
list of `DinoLook`s for each dino, with its shapes, its walk and some numbers, and `src/render/towers/` has a
`TowerLook` for each tower, which builds its model and shows its shots. The `index.ts` of each folder finds a
look by id, and gives a grey placeholder for an id that has none.

`createTower` in `src/render/tower.ts` makes a `TowerModel` for each tower. The view turns it towards the dino
it will attack and tells it when the simulation fires. A `Shot` says which tower and which kind of tower fired
it, so it is drawn by that kind's look, even if the tower has been sold. Shots in the air, bursts, dust and
tower motion run on the view's own clock, which stops only when the game is paused, so they finish even when a
wave ends and steps stop. A spear leaves the hunter's hand a moment after the simulation fires, and still arrives
on time. It follows its target as it flies, and flies to where that last was if it is gone. A stone lands where
its target was, just as the simulation does its damage. A tar sprayer has no shots: it sprays while the
simulation finds it a target. `Sprayer` in `sprayer.ts` does that for any `SprayPlan`, which says what it looks like
and what it sprays.

`src/render/herd.ts` draws the dinos. Whenever one's health drops, it flinches. When the world drops one, it
goes down if it has no health left: `DefeatShow` in `src/render/defeat.ts` plays one of the three defeats of
its `DinoLook`, chosen by the dino's id. Defeats are in `src/render/dinos/defeats.ts`. Dinos that escaped just
leave.

How big things are drawn is in `src/render/sizes.ts`: towers and people, objects that block building, and the village
are all smaller than their shapes are built, while big dinos are not, which makes those look huge. A dino's own size is
the `scale` of its look. Tower looks and their shots are built as if towers had full size. `createTower` makes the model
smaller, and `Shots` in `tower.ts` plays shots in a space that is just as much smaller, so they leave from the right spot
and still land where the simulation says.

`src/render/stage.ts` makes the sky, sun and shadows. The game and the Playground both use it, and give it
the ground of a theme.

### Adding a dino or tower

A dino, after its numbers in `src/data/enemies.ts`:

1. `src/render/dinos/<id>.ts`: its looks, one or more. Themes get the first by default. A two-legged one can
   start from `theropod.ts`. Walks are in `walks.ts`, and defeats in `defeats.ts`.
2. `src/render/dinos/index.ts`: add it to the table.

A tower, after its numbers in `src/data/towers.ts`:

An upgrade works the same way, only its data goes into the `upgrades` of its tower. Those of the catapult reuse the
`Catapult` model with other `CatapultParts`. Several throwers on a tower are a `Crew` (`src/render/towers/crew.ts`) of
whole models, such as three `Hunter`s, on something that stands still.

1. `src/render/towers/<id>.ts`: its `TowerLook`. `launch` should show a shot arriving after the `duration` it
   is given, which is when the dino is hit.
2. `src/render/towers/index.ts`: add it to the table.

`tests/unit/looks.test.ts` fails while one in the data has no look.

## Themes

A `Theme` (`src/render/themes/look.ts`) is how a map and the world around it look: the background colour, the
map's ground, the objects that block building, the scenery, a `RoadEnd`, which stands where the road leaves the
map and takes over the dinos that get through, and a `ClearingCrew`, which follows `world.crew`. It is only for
show: the simulation knows nothing about it, and clicks notice only the objects.
A level names its theme, and `src/render/themes/index.ts` finds it by that id. An unknown id gets the plain
theme of `plain.ts`: grey tiles, nothing around them, and dinos that walk off and disappear. The light is the
same in every theme.

A dino can have several looks, and `dinos` in a theme names the one that each kind has there. All dinos of a kind
on a map therefore look the same. The jungle has Sunny, Tiger and Classic. The Playground shows every look.

The worlds share the painted ground, the road, the water, the village and the plants of `src/render/themes/jungle/`. What
makes one look different is its `Land` (`land.ts` there), which is data:

- colours of the grass, the road, the river and of patches of bare ground, for the map and for the `wild` around it,
- `cracks` that run through the ground and glow in places, if it has any,
- the colour of `moss` on the objects of its maps, if it is not green,
- its `flora`: which trees and low plants grow and how often, the tree that hides where dinos come from, reeds and lilies,
- `details`, the small things on its maps, unless `mapDetails.ts` has a mix for the map's id,
- `sights`, a function that puts big things around the map, such as cliffs.

A `Sight` says how much room it needs and builds itself around its own middle. `Site.add` in `sights.ts` finds a spot for it
that hides no tile, road, water or village. Plants then keep out of it, and do not hide one that is `shown`. A `Country`
is one land, or two that go over into each other along the road, as `goingOver` makes it. `landTheme` makes a theme of it.

To add the theme of a world:

1. `src/render/themes/<id>/land.ts`: its `Land`. Its sights go in a file beside it.
2. `src/render/themes/<id>/plants.ts`: plants and rocks that only it has, each with its shape, height and slimness. Add the
   table to `src/render/themes/worldPlants.ts`, and `flora` can name them. One that glows has a `glow`, how much of its colour shows
   without any light, and a `light`, the colour that falls on the ground around it. `hollow/plants.ts` has examples.
3. `src/render/themes/<id>/theme.ts`: `landTheme(land, country, dinos)`, with the looks of its dinos.
4. Steps 2 to 4 below. `highlands/` has an example of each file. Other worlds can use its `cliffsAround` and `pool` with colours of their own, as
   `ashlands/` and `pass/` do. A test level like those in `src/data/highlands.ts` and `src/data/ashlands.ts` shows the theme before it has levels: `/beta/?level=cinder-field`.
   Water that is `frozen` stands still.
   `src/data/hollow.ts` has two, `/beta/?level=moss-bed` and `/beta/?level=crater-rim`.

To add any other theme:

1. `src/render/themes/<id>/theme.ts`: its `Theme`, with what only it uses beside it.
2. `src/render/themes/index.ts`: add it to the table.
3. `src/ui/themes.css`: its colours for buttons, panels and the title. The page's `data-theme` is the id of the
   theme of the level on screen, and a theme with none gets plain grey ones.
4. Name it in a level in `src/data/levels.ts`. `tests/unit/themes.test.ts` fails while a level names one that
   does not exist or has no colours for the interface.

### Jungle

The first theme is in `src/render/themes/jungle/`. `jungleLayout.ts` decides where plants stand from the map
and its id, so a map always gets the same jungle, and `jungle.ts` draws it.

- `trees.ts` and `lowPlants.ts` grow the plants, rocks and totems: three shapes of each kind, made of the
  towers' `Kit` for what is solid and of single leaves. `Foliage` in `foliage.ts` holds what they share, such
  as clumps and fronds. It scales a finished plant to exactly 1 high and 1 wide from the middle, so `isClear` in
  the layout is right about what it hides. Its light is worked out for the way it stands, so a plant cannot be
  turned: add a shape instead. How often each kind grows, and how high, is in the layout.
- `paintedGround.ts` paints the grass and the road once, when a level opens, on a canvas that covers the map.
  Tiles play no part in it. `jungleFloor.ts` paints the ground around the map in the same way, with a ragged
  change to the dark floor between the trees, and `smallThings.ts` adds ferns, grass, stones and leaves.
- `mapDetails.ts` scatters the flowers, grass and stones on the map itself, in a mix for each level. When a
  tower is built or sold, the view tells the theme's `Ground` which tiles are taken, and it draws the
  rest again.
- `obstacles.ts` builds the objects that block building, by id. One with no look here gets the grey block of the
  plain theme. No object may hide more than a quarter of another tile, which a test checks. Each can also be
  drawn partly cleared. How much is left of it comes from `workLeft` in `src/sim/world.ts`, which also counts the
  dinos of the running waves that are gone.
- `clearing/` holds the villagers who clear objects. `crew.ts` decides what each of the two does, with the poses of
  `moves.ts`. `footing.ts` finds their way from a hut and places to stand that are off the road and clear of towers
  and other objects, again whenever one of those comes or goes. `jobs.ts` says how each object is cleared and where
  its parts stand, so change it together with the shape in `obstacles.ts`.
- `water.ts` paints a river over the ground, with sand along it and the road showing through at a ford. Its banks are only a
  little uneven, as they show where towers can stand. `riverStones.ts` lays stones along them, and plants keep out of
  the water. The view tells the theme's `Ground` to `update`, which moves the ripples (`src/render/ripples.ts`). `Wader` in
  `src/render/wade.ts` lets dinos sink in and splash. One that `dives` or `swims` does so with the walk `swim` of its look, and
  `isDiving` in `combat.ts` keeps everything from reaching one that dives.
- A dino that `swims` takes the `shortcut` of the river. Its `distance` still counts tiles of the road, so ask `placeOf` in
  `src/sim/shortcut.ts` where a dino is, never the path alone. One that `flies` takes the `flight` of the map in the same way.
- `world.flood` is how many tiles the river covers beyond its banks right now. `src/sim/flood.ts` moves it towards the level's `tides`, or as high as it gets while `floodLeft` runs after a boss's
  roar, so in a game ask `inWater` there, not `inRiver`, which knows only the banks. A river with an island has an `arm` as well as its `line`. `themes/jungle/flood.ts` draws that water: it is painted once, less
  solid further out, and only the limit from which it is drawn moves.
- `land.ts` has the jungle and the meadow along the river. The themes `jungle`, `river` and `forest-edge` differ only in
  their `Country`: one, the other, or from forest at the start of the road to meadow at its end. Colours blend, while each
  plant is of one or the other.
- `dirtRoad.ts` works out the road's shape from the path, with the round corners that dinos walk
  too. All chance comes from `src/render/noise.ts`, which always gives the same numbers for the
  same place.
- The camera looks along (-1, -1, -1), so something 1 high covers the ground up to one tile further back in
  both directions. `clearHeight` gives the greatest height that covers no playable tile. Anything added
  around the map must stay below it.
- Computers without a graphics card, such as the one that runs the browser tests on GitHub, draw large areas
  slowly. So `bakeLight` in `stage.ts` works out the plants' lighting once, facets that face away from the
  camera are left out, and `Blocks` in `src/render/blocks.ts` joins what never moves into a few shapes. The
  floor is drawn after everything else, and is lit only next to the map and along the road, to catch shadows.
  On those computers the smoothing of edges and of the painted map is left out.
- Dinos start under the trees that lean over the road, `approach` tiles before the path. That number is in
  `src/data/levels.ts`, and `entranceTrees` in the layout must keep the spot covered.

Dinos are drawn spread over the road, although the rules keep all of them on the middle of the path and turn them
sharply at its corners. `src/render/lanes.ts` picks a place across the road for each dino from its number, so that it
keeps it, and rounds the corners. This is only for show: a dino can be drawn up to 0.35 tiles from where the rules
have it, and up to 0.6 in corners. Use `Herd.positionOf` for what should follow a dino on screen. The flat
2D view shows where the rules have it.

The village stands where the road leaves the map, also only for show. `village.ts` builds it with the same
worked-out light (`src/render/bake.ts`), turned to the direction of the road. `jungleLayout.ts` keeps plants off
it and from covering it. A dino that reaches the end of the path leaves the simulation at once. `Herd` then
hands its model to the theme's `RoadEnd`, here the `Village`, which picks the one thing it attacks and sends it there
with a `Raid` effect. `villageParts.ts` holds what can break, and each dino's look says what it goes for first. A `Raid` takes one `Visit` at most, which keeps the rule that a
dino attacks a single thing.
`huts.ts` and `villageThings.ts` build them, whole and broken. Each thing is a mesh of its own, made with the
towers' `Kit`, so only what breaks is built again. How many lives a dino costs decides how far
it breaks its thing.

The view tells the `RoadEnd` how far the closest dino is from the end of the path, which alarms the villagers of
`villagers.ts`. Each has a way of points from home past its hiding place into the jungle, and moves back and
forth on it. They have the hunter's body from `src/render/towers/hunter.ts`.

## Flat renderer

`/?renderer=2d` draws the game with `FlatView` in `src/render2d/`: a second `Renderer`, on a 2D canvas and
without Three.js, that shows from straight above what the rules are doing. Dinos and towers get a colour from
their id and a letter, so new ones need no change to it. `main.ts` loads it only in development, so the built
game leaves it out. It takes only the interface from `src/render/`.

## Films

`src/render/films/` draws the intros of the worlds live, with the camera near the ground. What the first one tells is in
[plans/jungle-intro.md](plans/jungle-intro.md), and all of them are in [plans/story.md](plans/story.md).

- `films.ts` lists the film of each world that has one. It plays on the world's first level.
- `FilmSet` is a level's land with a sky, haze and hills. The game leaves out the sides of the village and of plants that its camera
  never sees, so the set asks for `whole` ones. The set also adds what only
  shows near the ground: grass next to the road, in the colours of the theme's `nearGround`, which also has the far hills, stalks under the flowers, which seem to float without them, and dust. Its sun is
  lower than the game's, but the light worked into the scenery stays the same.
- A shot, such as `Ride`, and `Dust` pose everything for a given second, so the film can start anywhere. A shot works with `RoadPoint`s, which count from
  the end of the path in the direction of the road. `onPath` gives such a place on the road of the level.
- `Film` plays shots one after the other. They share one cast, which leaves the road at the start of each picture, so a shot places everybody
  it needs. The jungle has `Ride`, `Thrown`, `Run`, `Stand` and `Rise`, the river, in `river/`, has `Glide`, `Drink` and `Arrive`,
  and the highlands, in `highlands/`, have `Flock`, `FarRock` and `Settle`.
  The pass, in `pass/`, has `Tracks`, `Fireside`, `Called` and `Clearing`. `FilmSet.gloom` turns the morning into a dark storm for them, and
  `Dust` also draws snow.
  The Ashlands, in `ashlands/`, have `Call`, `Memory` and `Ash`. `FilmSet.flashback` dresses the road in jungle scenery for the first two shots.
  `Call` reuses the poses from `Ride` and `Thrown` with another camera and adds a rider. `Mask` draws the eye holes and cracks in front of that camera.
  The Hollow switches from a village of bones in the deep Hollow to the jungle at night. Both use `FilmSet.flashback` with their own theme.
  The same skull appears on the shell and in the memory, and the same blue-green robe in both times.
- `FilmSet.fly` goes from a camera near the ground to what the game shows. The camera backs off while it sees less and less, until
  nothing looks smaller further back, and the morning turns into the game's light. Its last picture is the one with which the
  level starts, so the game's height of the view, `viewHeight`, is shared.
- The lines of the jungle are in `lines.ts` and those of the others with their film, such as in `riverFilm.ts`, and `src/ui/caption.ts` shows them as text on the page.
- `VioletEyes` finds the eyes of a dino by the colour of its pupils, as a dino's head is a single shape.
- `main.ts` offers the jungle's before the map on a first visit, and plays that of another world when its first level is started for the first time.
  `Progress.shouldGreet` decides both, and `src/ui/introScreen.ts` holds the buttons.
  `Pace` ends it on a computer that is too slow. At the end, the last picture stays on top until the level behind it is drawn.
- An intro without sounds in `src/audio/intros.ts` plays silently.
- `FilmView` holds the canvas and the time. Only the water and the villagers who live in the village move by themselves, and in a `still` shot they
  stop too.

## Playground

`/playground.html` shows one dino or tower on a small map, using the same models and stage as the game, so what
looks right there looks right in the game. Its camera can circle the model or take the game's angle. The page's
address holds the model, angle and zoom, so a link or a reload gives the same picture. Buttons make the model
move: a dino walks on the spot at its speed in the game, is hit or is defeated in one of its ways, one with a club swings it at a tower, and a spear
thrower or catapult attacks a moving dummy. A dino whose look has a `lay` can lay eggs: `src/render/eggs.ts` draws the
pile, and says how far its mother crouches. The view makes room for a model that is too tall for it.
A dino that digs goes below ground and comes up, and the next time a stone brings it up halfway. One that carries another dino drops it. A raptor runs past the tar sprayer, in and out of its range.

It is built and published with the game, at <https://ilnazv.github.io/dino-td/playground.html>, and with every dino at `/beta/playground.html`, but nothing in
the game links to it. Its code is in `src/playground/`, and the game never imports it.

## Balance

`scripts/balance/` plays whole games on the simulation alone, as fast as it can, so most games take
milliseconds. `npm run balance` shares them out over most of the processor's cores and reports on every level.
`run.js` bundles the code first (`workers.ts`), as it runs much slower when Vite loads the modules one by one.

Results are remembered in `node_modules/.cache/balance/results`, so only what changed is played again (`memory.ts`).
There is a file for each version of the rules and the players' code, and in it each result is found by a text with
everything else that decides how the games go: the level with its dinos, towers and numbers, and the player or plan
(`jobs.ts`). Of a tower that a plan does not buy it only gets the range, which counts when it picks an
object to clear, so most changes to a tower touch only the plans that buy it. The simulated players may buy any tower,
so for them every change counts. Files that were not used for two weeks
are deleted. `npm run balance -- fresh` plays everything again.

`npm run balance -- level=spiral` reports on one level. It goes together with changed numbers and `branches`, and can be
given several times.

First it shows how many games three simulated players win, next to the range in `scripts/balance/targets.ts` that is fine,
and says whether the level is too hard or too easy for them:

| Player      | How it plays, in `scripts/balance/players.ts`                                                                     |
| ----------- | ----------------------------------------------------------------------------------------------------------------- |
| Beginner    | Any tile that helps a little, mostly one kind of tower, now and then any upgrade, often leaves money unspent      |
| Casual      | Fairly good tiles, a loose mix with some upgrades, only between waves. After losing lives, what would have helped |
| Experienced | Good tiles, the tower or upgrade that suits the announced wave best for its price, also during waves              |

They also have the villagers clear objects: the experienced player always, whatever frees the best tile
soonest, the casual player often and less carefully, and the beginner now and then, anything (`rankObjects` in
`tiles.ts`). The building plans clear like the experienced player. A table shows how many objects each player clears on each level.

A rock ledge costs more, so `rankTiles` lowers its score by how much more all the money for that tower is. The upgrades that
will follow count too, as they cost the same everywhere: the plans know theirs, and the players reckon with one. They save for a
ledge that is worth it. A plan with `offLedges` keeps
off them, which shows what ledges are worth. On levels with ledges a table shows how many towers of each player stand on one.

A table shows how often each player buys each upgrade. All of them spend money through `place` in `tiles.ts`, which
builds on a free tile and upgrades the tower on a taken one.

On soft ground a tile is worth less, by the share of the kinds of dinos that are below there (`tiles.ts`). The forecast leaves it out for those kinds.
The line of dinos that fly counts only for towers that throw straight, in both. For Nightwing, `sampleCrossing` measures
the two walks and the shorter flight between them. The forecast uses the speed of each part and allows direct shots
at Nightwing in the dark without revealing other dinos.

The experienced player judges towers with a rough estimate, in `forecast.ts`. The players are guesses at how people play, not measured.
On a dark map, all players and plans choose tiles and judge towers by what can be seen from there (`seenAlong` in `tiles.ts`).

Then it shows fixed building plans, which build in the same order on the best tiles as soon as there is money.
They show whether one kind of tower wins alone, and how much money is to spare: each plan is played again while
spending only a share of the money earned, from 50% up until it always wins. The report gives the smallest share that still wins, and,
for each wave, the smallest that gets through it with some mix. A low share means that players have too much money.

The simulated players and the plans come to each level as if for the first time (`scripts/balance/levels.ts`), so a branch
that is still locked there cannot be bought. A plan leaves it out.

`npm run balance -- branches` compares the branches of each tower instead, which takes a few minutes. An experienced player plays
every level several times, and may only upgrade one tower, along one branch. Dinos start with a quarter of their health
and get more step by step until the player has lost twice, and the branch that beats the most steps is the best one
there (`branches.ts`). Steps that are won without any upgrades and without losing a life are not played again with
some. Fixed plans cannot tell this, as they do not make the most of a branch. Results that are close are partly luck. It can be combined
with changed numbers, and `tower=tar` compares the branches of one tower.

`npm run balance -- branches taught` does the same for the two upgrades that each level teaches: each of them alone, both, and
all that again with everything that was unlocked before. An upgrade that comes second is compared with its first one too.

`scripts/balance/crowd.ts` counts the most dinos of a wave that are on the map at once if nobody stops them, which the
balance test compares with `CROWD_LIMIT` in `targets.ts`. `suggest` keeps to it too.

`scripts/balance/oneJob.ts` measures what a branch of the spear thrower is good against. It finds the least money with
which its upgrades stop a crowd of one kind of dino on two roads, and compares it with the best basic towers.
One of the `tests/unit/oneJob*.test.ts` fails if an upgrade is not clearly better at its job, or is better at too much else.

`npm run balance -- triceratops.health=180 spear.damage=12` tries other numbers without changing the game, and
shows the results before and after. It takes any number of a dino, tower or upgrade, such as
`frogRider.poison.seconds=5` for a part of an attack, `pachycephalosaurus.charge.seconds=3` for a part of a dino, and `level.startingMoney`,
`level.startingLives`, `level.waveBreakSeconds`, `level.startWaitSeconds`, `level.earlyStartBonus` and `level.lateStartBonus`. Simulated players
let every wave after the first start by itself, so the bonus does not show in the report. `play` and `playAs` can also
start `early`, when one dino is left, which a test uses. All of them have one turn to build for each wave: when the map is clear, or when the
next wave starts if that comes first. Experienced players also build during waves. A dino's number is changed on every level, as a dino is the
same everywhere ([decision 6](decisions/0006-constant-dino-stats.md)).

`npm run balance -- suggest level=spiral` looks for better numbers for a level (`suggest.ts`), and never changes the
game's files. It starts from the level as it is, or with changed numbers as above, and stops at once if every player is
on target and every upgrade that the level teaches helps. Otherwise it takes small random steps from the best numbers so far:
the money at the start, for all waves or for one, how many dinos come in a wave, and for a single group how many come, when, and how far
apart they walk. Most steps go the way the level needs: harder if players win too often, and easier if too rarely. It never changes the
dinos themselves, and leaves bosses alone. Every step is judged by how far the players are from their targets, by the same checks of the
building plans as in `tests/unit/helpers/balance.ts`, and by how small the changes are.

It throws out bad versions as early as it can. Those with too many dinos at once are out without a game, the others play a few games, the
better half some more, and the best three many. Those of them that would win are then checked for what they teach: how many more steps of
ever tougher dinos an experienced player beats with each taught upgrade than without it, as in `branches taught`. At the end it drops
changes that make no clear difference, and checks the result in many games that it was not chosen by. If something is off target there,
it goes on from that result while there is time. It never suggests numbers that bring too many dinos at once or let one kind of tower win
alone. It prints the changes in words and as code to copy into `data/`. It searches for up to three minutes, or longer with `minutes=6`, and
takes one or two more to finish. From Horseshoe and Narrows made too easy on purpose it was back on every target within six.

`tests/unit/helpers/balance.ts`, with a test file for each world, fails if on any level one kind of tower wins alone, no mix always wins, an
experienced player loses most games, or a casual one cannot win a level. It fails too if the
first four waves need upgrades, or if on a level for skilled players (`isForSkilled`, none at the moment) four upgraded towers win
(`fewTowersPlans`) or more than one plan wins without any upgrade. The targets are not tested.
It also fails if any mix, with upgrades or without, wins with too small a share of the money;
that share never falls from one level to the next, so that later levels stay harder.
Levels in `notBalancedYet`, whose numbers are a first guess, may be too easy for now: one kind of tower may win there, and so may little
money. Everything else is tested there too. The list must be empty after the complete balancing.

## Tunes

`src/data/tunes.ts` lists the tunes, including the beta map score in `src/data/giants.ts`. Each part of a tune is an instrument with its bars, in which every
sign is one step, a quarter of a beat. `src/audio/tune.ts` explains the signs and rejects mistakes.

`src/audio/instruments.ts` calculates the sound wave of a note for each instrument. `renderPart` in `mix.ts` adds up
the notes of a part and the echo of a small cave. What rings on after the end is added to the start, so a tune repeats
without a gap. All parts of a tune are equally long, and a tune is nothing but their sum, so parts can come and go
while it plays. A part says from which mood on it plays: `calm`, `wave` or `danger`.

`npm run tune` runs `scripts/tune/`. For each mood it shows the range, density, biggest leap in semitones and
loudness of every part, and its bars as letters, where equal bars share one. Then it lists what is likely to sound
wrong: notes that clash or sound muddy, parts that are hard to hear, notes too low for a laptop, too much volume, a
click where the tune starts again, and halves that are the same. Loudness follows the standard ITU-R BS.1770, which
weighs sounds as ears do. `tests/unit/tunes.test.ts` fails if a tune of the game has any such problem. Whether it is
nice, a person has to hear in the sound files in `tunes/`.

`src/sound/` plays the tunes in the browser. `Output` creates the `AudioContext` at the first click or key, as browsers
allow no sound before, and has a channel with its own volume for music and for effects. Both are turned down by the same
`HEADROOM`, so that the loudest of each together are not distorted. It rests while the page is hidden.

`Music` has a web worker calculate the tunes as soon as the page opens, since that takes a few seconds and would make
the game stutter. The worker returns one sound for each mood of a tune, with the parts that join in it. `Music` starts
these layers at the same time and lets them run on, silently if need be, so they never drift apart. `moodOf` in
`mood.ts` picks the mood from the world, and `setMood` fades layers in on the next beat and out over four. The tune that
ends a game is played `once`, while the music is silent but runs on. The music does not know the speed of the game.

In beta, the worker renders the first two bars of Little Giants before the level music. It renders the full
40-bar score when the player opens sound on the map. A short crossfade carries the current position in the
opening loop into the full track. Both the worker and `npm run tune -- giants` use `studioTune.ts` for the
stereo mix, including the previous four seconds of music so the hall still rings across the loop.

The beta level music starts with an eight-bar stereo opening. The full arrangement keeps those bars
and adds 24 more in `src/data/levelMusic.ts`. The worker renders each mood separately, then applies
one gain curve to the three layers so their sum stays below the peak limit. The handoff preserves
the playhead and waits for any victory or defeat sound to finish. Run `npm run tune -- finale` to
hear each combined mix. The released game keeps the eight-bar mono level tune.

In beta the victory and defeat tunes use `src/audio/result.ts`. The two kalimbas and pitched drums
follow the original score, leaving out the rattle. The flute follows the victory phrase and a low
horn answers the defeat melody. The hall fades during the final empty bar. Run
`npm run tune -- victory defeat` to hear both stereo mixes, or `npm run tune -- win lose` for the
released mono tunes.

`Volume` keeps the player's choice in the browser's storage. `main.ts` moves the one `SoundControl` between the map of
levels and the HUD.

## Sound effects

`src/audio/effects.ts` calculates each effect, in the same way as the instruments. `EffectPlayer` gets the events of each
frame: `cueOf` in `cues.ts` says what an event sounds like, and `Crowd` whether it is played. Every kind of effect has a
shortest time between two and a most at once, and those that sound together get quieter. The sounds of fighting also
get rarer and quieter the more of them were heard in the last second. Without this, the last waves would ask for a
hundred sounds a second. The pitch differs a little each time. An effect can have several versions, and
`nextVersion` picks one at random, but never the last one again. `dinoCalls.ts` describes the calls of dinos as curves of
pitch and loudness. A new dino needs calls there and an entry in `cues.ts`.

The effects worker receives the `naturalTowers` gate from the page. In beta, `src/audio/natural.ts` makes three stereo
takes each for the spear, catapult, hit and crash. They keep the timing of the released mono effects.
The separate `wildDinos` gate selects three stereo calls per non-boss species and 15 action sounds.
`wildVoice.ts` models breath, throat resonances and landing weight. `wildMoves.ts` supplies physical actions.
`wildSounds.ts` sets the gains and seeds from the approved voice guide. Crowd uses rendered durations
and plays these effects at 82% of their solo level. Boss sounds keep their own settings.
The `refinedPots` gate selects the stereo mix of the five tower loops in `refinedPots.ts`.
Both channels reuse the original layers and random sequence in `loops.ts`, keeping the rhythm and loop lengths.
The effects report uses the beta mix. The battle tests cover both mixes.

The steps of a boss are no events either, since only the sound needs them: `Footsteps` in `footsteps.ts` compares how far it
has walked in each frame with its stride, which a test keeps equal to how its look walks.

Towers that slow dinos work all the time and cause no events, so they have loops instead, from `src/audio/loops.ts`.
`loopsOf` in `spraying.ts` looks at the world in every frame and says how loud each loop is, by how many towers with that
sound have a dino in range. `EffectPlayer` fades them in and out. A new tower of this kind needs an entry there.

`npm run tune -- effects` lists the effects and loops and writes them as sound files, together with a battle: the last wave of the
last level at triple speed, with 30 towers. `tests/unit/effects.test.ts` fails if that battle is distorted together with
the loudest music, is louder than the calm music, or plays more than 10 sounds a second.

### World ambience

In beta, the first interaction lets a separate worker render a 16-second stereo loop for the current world.
The loop overlaps its tail with the start for 0.6 seconds. It continues from the map into levels of that world,
follows the effects volume and drops to half gain during waves. Travel, films and endings fade it out.
Birds have their own volume so they can fall silent while a boss is on the map. Only levels with ponds
ask for frogs. The amount of river in view and its distance from the centre set the water volume at both
low and high tide. The game interpolates between them as the banks flood. Ice stays silent.
Run `npm run tune -- ambience` to hear the six loops separately.

### The sound of the intros

The intros and effects share `src/audio/studio/`. An effect may return a mono wave or a stereo mix. The worker sends each buffer once, and the browser plays the original number of channels.

- `studio.ts`: filters, and a `Desk` on which each sound gets its time, side and share of the echo of a concert hall or small room. A limiter keeps
  the sum from being distorted.
- `orchestra.ts`: strings, choir, low brass, groups of drums, deep impacts and swells that lead to a moment.
- `wild.ts`: the jungle with its birds and insects, footsteps, roars, spears that fly past, and people who shout.
- `water.ts`: a stream, those who move through it, and old wood that creaks.

`introMusic.ts` and `introEffects.ts` put them together for the jungle, `riverIntro.ts` for the river, `highlandsIntro.ts` for the highlands, `passIntro.ts` for the pass, `ashIntro.ts` for the Ashlands and `hollowIntro.ts` for the Hollow.
Music and effects stay apart so each has its own volume. `intros.ts` lists them by world. Their moments repeat times of the films.
The tests in `tests/unit/` compare them with the shots. Two workers calculate the sound while the first picture waits for Play. `IntroPlayer`
starts it at the second where the film is, and again when the two drift apart. `npm run tune -- intro` writes them as sound files.

Run `npm run tune -- before` to save a reference in `tunes/before/`. After editing, `npm run tune -- compare` writes changed sounds to `tunes/compare.wav`, original first, and prints their start times.

## Recorded games

`tests/unit/recordedGames.test.ts` plays a few games from fixed scripts and compares them with the files in
`tests/unit/recordings/`: what each command did, how each wave and game ended, and a fingerprint of the
dinos, lives and money after every step. Changing the code's shape must leave the recordings alone, so only
`tests/unit/helpers/recording.ts` knows the game's API. Shots and cooldowns are left out of the fingerprint.

When a change is meant to alter the rules or the level's numbers, `npm run record-games` records the games
again. Read the difference: a script's commands may have become too costly and now be ignored.

## Publishing

GitHub Pages serves the game at <https://ilnazv.github.io/dino-td/>. When a change reaches `main` and the
browser tests pass, `.github/workflows/ci.yml` publishes the build that they tested. A change that skips the
browser tests cannot affect the game, so it publishes nothing. Pull requests do not run the browser tests on
GitHub; when a change can affect the game, they are run locally before merging. To go back to an older version, revert the
change on `main`.

GitHub has no graphics card, so there the browser tests are split over six computers that each run one test at a time. The unit tests are split
over three.
The runs of several commits overlap, so a commit is not published once a newer one has been.

The beta is published with it, at <https://ilnazv.github.io/dino-td/beta/>. To release a world, change its gate in `src/gates.ts`.

The site is a folder, not the root of its address, so `vite.config.ts` makes the build use relative paths. Do
not load files from paths that start with `/`.

## Taking turns

Several sessions work on one computer, each in its own worktree. Tests with time limits fail when others keep the
processor busy, so `scripts/turns/run.js` lets one heavy command run at a time. The npm scripts for tests, browser
tests and balancing go through it, and `npm run in-turn -- <script>` does the same for any other Node script.

Whoever listens on port 47810 has the turn. The system frees the port when the program ends, also after a crash, so
nothing has to be cleaned up. Files in the temporary folder say who came first and what each one runs. A
command started by one that has the turn runs at once, and so does everything on GitHub.

## What belongs outside the simulation

Camera position, hovered tile, selected tile and the tower picked for building do not affect the rules,
so they stay in `main.ts` and the view. The build preview asks the simulation's `canBuild`, so it always
agrees with what a click will do. The selected tower is whichever one stands on the selected tile.

## What enforces this

- `tsconfig.sim.json` type-checks `sim/`, `data/` and `audio/` without any browser types.
- `tests/unit/boundaries.test.ts` checks the imports of every folder against the code map in `AGENTS.md`, and
  rejects real time and unseeded randomness in `sim/`, `data/` and `audio/`.
- The same test rejects reading a tower's or dino's number straight from a `def` outside `src/sim/stats.ts`.
- `tests/unit/worldView.test.ts` fails the type check if a `WorldView` can be changed.
- `tests/e2e/renderer.spec.ts` shuts a renderer down and starts another on the same page.
