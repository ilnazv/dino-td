# Plan: detailed dinos with several looks

**Status:** the looks were chosen from a prototype on 2026-12-23, and are built. The code is the truth now. This
stays as a record of what was chosen and why.

The prototype was throwaway code on the local branch `prototype/dino-looks`. Its page showed every look, walk and
defeat side by side, as the Playground does now.

## What was chosen

- Every look, walk and defeat in the prototype is kept.
- A map never mixes looks: all dinos of one kind on it look the same.
- A theme decides which look each dino has. The jungle uses **Sunny**, **Tiger** and **Classic**, and so does a
  theme that names none. The other looks wait for later themes, and can be seen in the Playground.

## Looks and walks

Each look has one walk, so dinos of one kind on a map also move alike.

| Dino        | Look          | What it looks like                                  | Walk           |
| ----------- | ------------- | --------------------------------------------------- | -------------- |
| Compy       | **Sunny**     | Yellow with tiger stripes                           | Scurry         |
| Compy       | Jungle chick  | White and teal feathers, orange beak                | Hop            |
| Compy       | Gecko         | Turquoise with orange spots, a frill along its back | Nosy waddle    |
| Compy       | Bandit        | Coral red, dark mask, ringed tail                   | Scurry         |
| Raptor      | **Tiger**     | Orange with dark stripes and red spikes             | Hunting sprint |
| Raptor      | Plumed hunter | Teal feathers, wings and a tail fan                 | Leaping gallop |
| Raptor      | Night streak  | Indigo with a bright turquoise streak               | Swagger        |
| Raptor      | Frilled       | Purple with a red and yellow collar                 | Hunting sprint |
| Triceratops | **Classic**   | Blue-grey, with eyes painted on its frill           | Heavy plod     |
| Triceratops | Mossback      | Moss, mushrooms and flowers on its back             | Angry stomp    |
| Triceratops | Sunset        | Brick red, a teal frill and a crown of spikes       | Charging trot  |
| Triceratops | Bone tank     | Bone plates, a broken horn and a tail club          | Heavy plod     |

## Defeats

A kind of dino has the same three defeats in every look, and all three are seen on every map. Which one a dino
gets depends on its number in the game, so the same game always looks the same.

| Dino        | Defeats                              |
| ----------- | ------------------------------------ |
| Compy       | Backflip, Dizzy faint, Poof          |
| Raptor      | Face-first skid, Dizzy faint, Topple |
| Triceratops | Bow out, Belly up, Topple            |

## Found while drawing

- The dinos have 2,300 to 3,500 triangles each, and Mossback has 6,500. A mixed wave on Valley ran at about 60
  frames per second on a computer with a graphics card. Without one, a very busy wave took 60 to 77
  milliseconds per frame with the jungle's looks, and 50 to 54 with the old box dinos.
- Eyes and heads must be larger than life to be seen from the game's camera.
