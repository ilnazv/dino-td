# The story

**Status:** the main story and its slow reveal were decided on 2026-12-26. The ending and the last boss's skills were decided on 2026-12-31. The scenes and lines are proposals, with
live prototypes on the branch `prototype/new-worlds`. See the [roadmap](../roadmap.md) for the finished intros. `npm run dev`
there shows the films at `/gallery/index.html`.

> This file gives everything away. Players must not learn it early: see [What players may know](#what-players-may-know).

## What really happened

People and dinos lived side by side. One villager could do more than live beside them: he could speak with dinos, and they came when he
called. He was kind, and he used it for the village. But the others grew afraid of him, until he was an outsider in his own home. One night he
left, and nobody called him back.

Alone in the jungle he was found by something else. A bad spirit fastened itself to him like a shell of bones, roots and masks. It took his
gift and turned it around: now the dinos do not come because they like him, but because they must. It is the shell that hates the
village. He sleeps inside it.

The villagers know only that the dinos turned on them one morning. They learned to defend themselves, packed up their huts and became nomads.
At first they flee and look for a safe place. Later they follow the stream to its source, to end whatever is calling the dinos.

At the end they break the shell, not him. He wakes up, sees the people and a Triceratops he used to know, and remembers the good days. The dinos are
free. Everyone goes home, and he goes with them.

## What must stay true

- The dinos are never evil. They are called.
- He is never evil either. The shell is, and it can be broken away.
- The village is not innocent. It drove him out because it was afraid, and it has to face that.
- Nobody kills him. The last fight frees him.
- Gold is his gift, violet is the shell. Violet light in a dino's eyes means that it is being called.
- What the spirit is and where it came from is never explained.

## What players may know

The mystery is the point. Each world may show only what its row allows, and nothing from a later row.

| World         | What the player believes | What is shown                                                      | The hint                                                                        |
| ------------- | ------------------------ | ------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| Jungle        | The dinos are the enemy  | They turn on the village overnight                                 | For a blink, all eyes shine violet at the same moment                           |
| Great River   | They are hunting us      | They follow the people who fled                                    | All drinking dinos look up the stream at once. An old bone mask hangs on a pole |
| Red Highlands | They are up to something | Kinds that never hunted together do                                | Something stands on a far rock. A bird flies past, and it is gone               |
| Frozen Pass   | It is not the dinos      | At a fire they are harmless, until something calls them            | A tall shape in the snow, with its arms raised                                  |
| Ashlands      | Someone makes them do it | The first morning again, through the eyes of the one who called    | The mask cracks, and behind it is a golden memory of a child and a Triceratops  |
| The Hollow    | He was one of us         | Our village, built again out of bones. Who he was, and why he left | The man can be seen asleep inside the shell                                     |
| The end       | It was never him         | The shell breaks                                                   |                                                                                 |

Rules for all texts, names, pictures and the website:

- Up to and including the Highlands, no word about anyone behind it. Say "they", meaning the dinos.
- In the Pass and the Ashlands say "something" or "it". Never "he".
- "He" first appears in the Hollow. The word "shaman" never appears in the game. It is only our name for him here.
- Keep violet eyes in the intros where the story calls for them. Leave them out of levels until a step explicitly adds them.
- Keep the tall shape in the Pass intro as it is.
- No picture of him on the website, in the map of levels or in a list of bosses before he is reached.
- One short line at a time, spoken by the villagers. No narrator who knows more than they do.

## The intros

Drawn live by the game with its own models, and never recorded. Each is seen through somebody's eyes, ends by flying up into the game's
own camera, and can be skipped. Every line is a proposal.

| World         | Seconds | Through whose eyes            | What happens                                                                                                                                                                                              | Lines                                                                                                                                   |
| ------------- | ------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Jungle        | 23      | A villager, then a raptor     | You ride a Triceratops home past waving people. Everything stops. It throws you off and does not know you. You run, and look back at the herd. Then you are a raptor, running at people who no longer run | "We used to ride them." "Then, one morning, they did not know us." "So we learned to stand."                                            |
| Great River   | 14      | A Baryonyx, then a child      | Low over the water towards people wading with huts on their backs. The child watches dinos drink                                                                                                          | "We took our homes and left." "They came too."                                                                                          |
| Red Highlands | 14      | A Pteranodon, then a villager | With the flock over the walking village. In the dust, something stands on a rock                                                                                                                          | "They hunt together now. They never did." "Did you see that?"                                                                           |
| Frozen Pass   | 16      | A villager with a torch       | Tracks in a snowstorm lead to small dinos warming themselves at a fire. Their eyes light up, and they run off into the dark                                                                               | "We followed their tracks." "They were only cold, like us." "Then something called them."                                               |
| Ashlands      | 18      | The one in the mask           | The first morning again, from the other side. Then the mask cracks for a moment                                                                                                                           | "That morning, it was calling them." "Whose eyes are these?"                                                                            |
| The Hollow    | 29      | A villager, then him          | A village of bones that looks like ours. He turns around. By the fire long ago, the night he left, and the mask that found him                                                                            | "Somebody had built our home again." "We knew his name." "He could speak with them." "We were afraid of him." "Something else was not." |
| The end       | 26      | Him                           | The mask breaks and falls away piece by piece, and colour comes back. He wakes up in front of a child and an old friend. The ride of the first intro again, now on his Triceratops                        | "It was never him." "And he remembered." "We are sorry." "Welcome home."                                                                                |

The jungle's intro also greets visitors of the website, so it moves from the first second and gives nothing away.
How it is built is in [jungle-intro.md](jungle-intro.md).

## The last boss

- **Where:** one extra level below the Hollow, in the village of bones. Only a win at the Roost with Nightwing defeated reveals it. Nightwing stays the boss of the Hollow.
- **Name in the game:** none. Its health bar says "?" until the shell breaks. The villagers remember his name, but never say it.
- **Look, the shell:** twice as tall as a hut. A dino's skull as a mask, with horns and a crown of feathers. Arms of roots with claws, rags instead of
  legs, six small masks that circle it, one for each world. Violet light. Between its ribs hangs a sleeping man.
- **Look, the man:** a blue-green robe among orange ones, a crown of young twigs, paint on his cheeks, dino feathers on his back, a kind face. Gold light.
- **Skill 1, the call:** it raises its arms, and one dino of an earlier world joins it, with violet eyes. Each call uses up one of its six masks, one per world. A low horn sounds with each call.
- **Skill 2, the old fear:** it whispers to the people on the nearest towers. They stop for some seconds, unless a fire is close. Stones keep going.
- **How it ends:** an escape means a retry. Its health is the shell. Parts break off as it goes down, first the shoulders and arms, last the mask. When it reaches zero nobody
  dies: the man sinks to the ground, and the dinos that are left stop, look around and walk home.

The exception to the usual boss rule is in [decision 11](../decisions/0011-hidden-finale.md).

## Home again

The last film shows the reunion. The villagers say sorry for driving him away, in one short line.
After that, peaceful dinos can be seen among the huts on the jungle map of levels. The battles can still be replayed.
