# Plan: the world around the map

**Status:** Rainforest was chosen from a prototype on 2026-12-24 for the five levels of today. The other two worlds
are kept for new maps. The split into pull requests is in [the roadmap](../roadmap.md).

The prototype is throwaway code on the local branch `prototype/outside-looks`, in the worktree `outside-looks`. Do
not delete either. `npm run dev` there shows each world in the real game.

| World          | Address    | What stands around the map                                                               | Use                 |
| -------------- | ---------- | ---------------------------------------------------------------------------------------- | ------------------- |
| **Rainforest** | `/?look=a` | Layered trees with single leaves, some in blossom, palms, fallen logs, mushrooms, totems | The levels of today |
| River valley   | `/?look=b` | A river with reeds and lilies, a waterfall, groves in sunny meadows, a calm long-neck    | Later, for new maps |
| Red highlands  | `/?look=c` | Layered red cliffs, conifers, hot springs, a giant skeleton                              | Later, for new maps |

All three share one detailed village: layered straw roofs, a gate with a skull and torches, a sharpened fence,
totems, a cooking fire, and villagers who look like the hunter on the spear thrower.

## The village in a raid

Today 7 of the 16 things that can break are the fence and the gate, and most of the rest are huts and baskets. The
villagers only leave once a dino is already past the gate.

- More things break, spread over the whole village, and each kind of dino has more of what it goes for.
- With more to break than lives to lose, each life lost breaks more than one thing.
- Villagers panic before the first dino arrives. Some run into the jungle and some hide in the village.

## Found while drawing

- Without a graphics card a frame on Valley takes 42 ms today, 55 ms with the rainforest, 46 ms with the river
  valley and 49 ms with the highlands. The rainforest has about three times as many triangles as today's jungle.
- The village is one shape that is built again when something breaks. With this much detail that may stutter, so
  measure it.
- On Horseshoe the village leaves no room for the waterfall of the river valley.
- The highlands' cliffs draw the eye away from the map, and the long-neck may look like an enemy.
