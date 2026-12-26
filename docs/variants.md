# Variants kept for later

Looks, sounds and other assets that were made as options and not chosen. Look here before making something new: taking
or adapting one of these costs far less than starting again. The rule for keeping them is in
[CLAUDE.md](../CLAUDE.md).

To see one, check out its branch in a worktree and open its page. To use one, copy its code into a branch from
`origin/main`, and remove its row here once nothing of it is left to use.

## In the code already

These can be seen in the Playground. No level uses them yet.

| For                | Variants                             |
| ------------------ | ------------------------------------ |
| Compy              | Jungle chick, Gecko, Bandit          |
| Raptor             | Plumed hunter, Night streak, Frilled |
| Triceratops        | Mossback, Sunset, Bone tank          |
| Pachycephalosaurus | Ivory, Bullseye                      |
| Parasaurolophus    | Sailback, Herald                     |
| Stegosaurus        | Shieldbearer, Crystal                |

## On prototype branches

"Not committed" means that the files are only in that worktree, so do not delete it.

| For                           | Variants                                                          | Where                                                                            |
| ----------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Brood Mother, looks           | Matriarch, Scythe, Marsh hag                                      | `prototype/boss-looks`, `src/render/dinos/broodMother.ts`, `/boss.html`          |
| Brood Mother, sounds          | Tyrant, Crocodile, Crypt                                          | `prototype/boss-looks`, `src/audio/broodMotherCalls.ts`, `/boss.html`            |
| Pachycephalosaurus, voices    | Bull, Gravel                                                      | `prototype/new-dinos`, `src/audio/newDinoCalls.ts`, `/new-dinos.html`            |
| Parasaurolophus, voices       | Abyss, Torn brass                                                 | The same                                                                         |
| Stegosaurus, voices           | Stone slab, Bone clash                                            | The same                                                                         |
| World around the map          | River valley, Red highlands                                       | `prototype/outside-looks`, `/?look=b` and `/?look=c`                             |
| Ground, road and edges        | See "Turned down" in [level-look.md](plans/level-look.md)         | `prototype/level-look`, `prototype/`                                             |
| Map of levels                 | Volcano island, Painted hide, Small levels                        | Worktree `map-looks`, `src/maps/`, `/maps.html`, not committed                   |
| Towers, moves and projectiles | The options not in bold in [tower-looks.md](plans/tower-looks.md) | Worktree `tower-looks`, `src/prototype/`, `/towers.html`, not committed          |
| Upgrade picker                | A panel at the side, a ring around the tower                      | Worktree `upgrade-looks`, `src/prototype/picker/`, `/picker.html`, not committed |
