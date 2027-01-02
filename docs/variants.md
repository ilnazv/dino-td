# Variants kept for later

Looks, sounds and other assets that were made as options and not chosen. Look here before making something new: taking
or adapting one of these costs far less than starting again. The rule for keeping them is in
[AGENTS.md](../AGENTS.md).

To see one, check out its branch in a worktree and open its page. To use one, copy its code into a branch from
`origin/main`, and remove its row here once nothing of it is left to use.

## Tower loops

The first redesign of tar, lava, volcano, brew and dance is on `prototype/pot-sounds` at commit `dd253140`.
See `src/audio/pots.ts`. Run `npm run in-turn -- scripts/tune/pots/run.mjs` and `npm run dev`, then open
`/pots.html`. The branch tip plays the approved refined mix instead.

## Tower shots and hits

On `prototype/tower-audio`, Refined and Field are in `src/audio/towerTakes.ts` and Arcade is in `src/audio/arcade.ts`.
The [comparison player](http://127.0.0.1:5442/) also includes the original and the chosen Natural set.
See `docs/tower-audio.md` on that branch to render the clips and start the player.

## Map music

First Light (bone flute at sunrise) and The Long Watch (a low horn and a high flute) are on
`prototype/main-theme` in `src/data/themes.ts`. The [listening room](http://127.0.0.1:5431/) compares both with the
Little Giants sketch. See `docs/main-theme.md` on that branch to render them and start the player.

## Level music

On `prototype/main-theme`, see `docs/main-theme.md` for the rendering commands and local players.

- [On the Trail](http://127.0.0.1:5433/) in `src/data/track.ts` is a 16-bar variation of the map theme.
- [Short arrangement](http://127.0.0.1:5434/) in `scripts/tune/rich.ts` gives the original eight bars a stereo mix.
- [Previous ending](http://127.0.0.1:5436/) in `src/data/extended.ts` returns to the hook in bar 25.
  The same player compares it to the chosen ending in `src/data/finale.ts`.

## Victory and defeat

On `prototype/result-sounds`, `scripts/tune/results/ending.ts` has the first stereo arrangement with
seed rattles and `scripts/tune/results/clean.ts` has the softer version with pitched percussion.
See `docs/results.md` there to run the [comparison player](http://127.0.0.1:5439/) with the chosen
brighter arrangement in `scripts/tune/results/bright.ts`.

## In the code already

These can be seen in the Playground. No theme uses them yet.

| For                | Variants                             |
| ------------------ | ------------------------------------ |
| Compy              | Jungle chick, Gecko, Bandit          |
| Raptor             | Plumed hunter, Night streak, Frilled |
| Triceratops        | Bone tank                            |
| Pachycephalosaurus | Ivory                                |
| Parasaurolophus    | Herald                               |
| Stegosaurus        | Crystal                              |

## On prototype branches

| For                           | Variants                                                          | Where                                                                    |
| ----------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Brood Mother, looks           | Matriarch, Scythe, Marsh hag                                      | `prototype/boss-looks`, `src/render/dinos/broodMother.ts`, `/boss.html`  |
| Brood Mother, sounds          | Tyrant, Crocodile, Crypt                                          | `prototype/boss-looks`, `src/audio/broodMotherCalls.ts`, `/boss.html`    |
| Pachycephalosaurus, voices    | Bull, Gravel                                                      | `prototype/new-dinos`, `src/audio/newDinoCalls.ts`, `/new-dinos.html`    |
| Parasaurolophus, voices       | Abyss, Torn brass                                                 | The same                                                                 |
| Stegosaurus, voices           | Stone slab, Bone clash                                            | The same                                                                 |
| World around the map          | River valley, Red highlands                                       | `prototype/outside-looks`, `/?look=b` and `/?look=c`                     |
| Ground, road and edges        | See "Turned down" in [level-look.md](plans/level-look.md)         | `prototype/level-look`, `prototype/`                                     |
| Map of levels                 | Volcano island, Painted hide, Small levels                        | `prototype/map-looks`, `src/maps/`, `/maps.html`                         |
| Towers, moves and projectiles | The options not in bold in [tower-looks.md](plans/tower-looks.md) | `prototype/tower-looks`, `src/prototype/`, `/towers.html`                |
| Stars on the map              | Stars in the world, Medal signs                                   | `prototype/stars`, `prototype/stars/`, `/stars.html`                     |
| Stars in the win message      | Lives trail, Hanging sign                                         | The same                                                                 |
| Upgrade picker                | A panel at the side, a ring around the tower                      | `prototype/tower-upgrades`, `src/prototype/picker/`, `/picker.html`      |
| Compy, looks                  | Cinder, Firefly                                                   | `prototype/new-worlds`, `src/worlds/dinos.ts`, `/lineup.html?dino=compy` |
| Raptor, looks                 | Snow ghost, Obsidian                                              | The same, `?dino=raptor`                                                 |
| Triceratops, look             | Glowcap                                                           | The same, `?dino=triceratops`                                            |
