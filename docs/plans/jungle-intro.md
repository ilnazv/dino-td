# Plan: the jungle's intro

**Status:** approved on 2026-12-27. It is built and greets new visitors. Only a person's opinion of it with sound is missing. The next steps are in [roadmap.md](../roadmap.md). What the intro tells, and what it must
keep secret, is in [story.md](story.md#the-intros).

A film of 24 seconds that the game draws live. It greets new visitors of the website and ends in the game's own camera, looking at Valley.

| Seconds  | Shot                                                                  | Line                                     |
| -------- | --------------------------------------------------------------------- | ---------------------------------------- |
| 0 to 6   | You ride a triceratops home, past waving people                       | We used to ride them.                    |
| 6 to 11  | Everything stops, their eyes blink violet once, and it throws you off | Then, one morning, they did not know us. |
| 11 to 14 | You run through the gate and look back at the herd                    |                                          |
| 14 to 18 | You are a raptor. For the first time, the people do not run           | So we learned to stand.                  |
| 18 to 24 | Up and over, to where the game is played, while the people go home    | Dino TD                                  |

The prototype is the film `jungle` on the branch `prototype/new-worlds`.

## The game's own jungle is good enough

The prototype has a jungle of its own. The same shots were drawn with the game's jungle, on one computer with a graphics card:

| Jungle                     | Time to build | Looks                                                                        |
| -------------------------- | ------------- | ---------------------------------------------------------------------------- |
| The prototype's            | 1.5 s         | Tall grass, but the gate, the fence and the huts have holes                  |
| The game's, as it is       | 0.8 s         | The same holes, because faces that the game's camera never sees are left out |
| The game's, with all faces | 0.8 s         | Whole. It has 1% more triangles                                              |

So nothing of the prototype's jungle is needed, and the film ends on exactly the level that then starts. What is missing is a sky, haze, grass near the
eyes, and a look at small things that seem to float, such as a flower next to the gate. Slow computers were not measured.

## Choices

- **It waits for a Play button.** On the first visit, before the map of levels, its first picture shows with the game's name, Play and a smaller
  button for the map. This replaces the first plan, in which it started by itself without sound: browsers allow sound only after a click, and a
  film without its sound is half a film. Later a button on the map plays it again. Players who have won a level already never see it by themselves.
- **It ends in the game.** After the title, or after Skip, Valley starts. From the map it leads back to the map.
- **Not for everyone.** Players who asked their computer for less motion, and computers without a graphics card, go straight to the map. They can
  still start it with the button. If a computer turns out to be too slow for it, the film ends by itself.
