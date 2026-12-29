# Plan: three new dinos

**Status:** looks and voices were chosen from a prototype on 2026-12-26. The split into pull requests is in
[../roadmap.md](../roadmap.md). Bosses are planned separately.

The prototype was throwaway code on the branch `prototype/new-dinos`. Its page, `/new-dinos.html`, showed every look, walk,
special move and defeat side by side, and played every voice.

## What was chosen

| Dino                             | Look    | Walk         | Voice     |
| -------------------------------- | ------- | ------------ | --------- |
| Pachycephalosaurus, "Headbanger" | Brawler | Pick a fight | Boar      |
| Parasaurolophus, "Trumpeter"     | Bugle   | Stately      | War horn  |
| Stegosaurus, "Shield wall"       | Ember   | Low amble    | Iron hide |

Bullseye and Sailback are their looks along the Great River, and Shieldbearer is one of the Red Highlands. The others, Ivory, Herald and Crystal, wait for
later themes, as those of the first three dinos do. The other voices are kept too, in [variants.md](../variants.md).

## What they do

The numbers are first guesses, to be tuned with `npm run balance`. Those of today are in [game-design.md](../game-design.md#dinos),
where the Pachycephalosaurus has more armor and nothing slows its charge, and the Stegosaurus has more health.

| Dino               | Health | Speed | Armor | Lives lost | First seen in |
| ------------------ | ------ | ----- | ----- | ---------- | ------------- |
| Pachycephalosaurus | 120    | 1.6   | 2     | 1          | Horseshoe     |
| Parasaurolophus    | 160    | 1.6   | 0     | 1          | Serpent       |
| Stegosaurus        | 350    | 1.1   | 0     | 2          | Narrows       |

- **Headbanger:** the first hit that harms it and does not defeat it makes it charge: twice as fast for 2 seconds, once
  in its life. Tar slows a charge, and a Tar idol stops it. Poison, lava and hornets do not start one.
- **Trumpeter:** honks every 5 seconds while it is on the map. Other dinos within 3 tiles walk 80% faster for 2 seconds, and tar does not slow them.
  Several honks do not add up. It stands still while it honks, and one that is held does not honk.
- **Shield wall:** six plates. Each blocks one whole hit, however strong, also its poison, and falls off. Poison, lava and
  hornets that reach it in other ways harm it from the start. So many quick hits or lava are good, and big boulders
  are wasted.

Each level from the second to the fourth brings one new dino, so that players learn them one at a time. Valley stays
as it is, and Spiral has all of them.
