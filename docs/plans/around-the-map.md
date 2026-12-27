# Plan: the world around the map

**Status:** Rainforest was chosen from a prototype on 2026-12-24 for the five levels of today. The other two worlds
are kept for new maps. The rainforest and the village are built, and the code is the truth now.

The river and the highlands have since grown into two of the five worlds in [new-worlds.md](new-worlds.md).

The prototype is throwaway code on the branch `prototype/outside-looks`. Do
not delete it. `npm run dev` there shows each world in the real game.

| World          | Address    | What stands around the map                                                               | Use                 |
| -------------- | ---------- | ---------------------------------------------------------------------------------------- | ------------------- |
| **Rainforest** | `/?look=a` | Layered trees with single leaves, some in blossom, palms, fallen logs, mushrooms, totems | The levels of today |
| River valley   | `/?look=b` | A river with reeds and lilies, a waterfall, groves in sunny meadows, a calm long-neck    | Later, for new maps |
| Red highlands  | `/?look=c` | Layered red cliffs, conifers, hot springs, a giant skeleton                              | Later, for new maps |

All three share one detailed village: layered straw roofs, a gate with a skull and torches, a sharpened fence,
totems, a cooking fire, and villagers who look like the hunter on the spear thrower.

## The village in a raid

Before this, 7 of the 16 things that could break were the fence and the gate, and most of the rest were huts and
baskets. The villagers only left once a dino was already past the gate.

- More things break, spread over the whole village, and each kind of dino has more of what it goes for.
- With more to break than lives to lose, each life lost broke more than one thing. Since 2026-12-27 each dino
  attacks one thing only, because it looked odd when they walked around the village.
- Villagers panic before the first dino arrives. Some run into the jungle and some hide in the village.

## Found while drawing

- Without a graphics card a frame on Valley took 42 ms before, 55 ms with the rainforest, 46 ms with the river
  valley and 49 ms with the highlands. The rainforest has about three times as many triangles as the jungle before.
- Every thing in the village is a shape of its own, so only what breaks is built again. That takes about 5 ms.
- On Horseshoe the village leaves no room for the waterfall of the river valley.
- The highlands' cliffs draw the eye away from the map, and the long-neck may look like an enemy.
