# Plan: better sounds

**Status:** split approved. Each audible change awaits a listening comparison before merging. The steps and their acceptance criteria are in the [roadmap](../roadmap.md#next-better-sounds).

## Goal

At the start of this plan the intros sounded much better than the game itself. They had tools of their own in `src/audio/film/`, while the effects and the music
still use the first, simpler ones. After this plan everything that is heard comes from the same studio. All of it is still calculated by our own
code, as [decision 5](../decisions/0005-sound-from-code.md) says: no recordings and no new dependency.

## Before S1

| Sound                                     | Made with                                        | What is missing                                                                 |
| ----------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------- |
| Intros                                    | `film/`                                          | Nothing                                                                         |
| Bosses: calls, roars, steps               | `throat.ts`, `bossSounds.ts`                     | Space around them, and weight. They sound smaller than the dinos of the intros  |
| Last calls of nine dinos, and their moves | `dinoCalls.ts`, `dinoMoves.ts`                   | A real throat, breath, and a body that falls                                    |
| Spears, stones, hits, crashes             | `effects.ts`                                     | Material: wood, stone, earth and hide sound much alike                          |
| Build, upgrade, sell, a lost life         | `effects.ts`                                     | Plain tones that sound like a computer                                          |
| Tar, lava, volcano, brew, dance           | `loops.ts`                                       | Depth, and bubbles as in `film/water.ts`                                        |
| Tunes of the map, levels, win and defeat  | `instruments.ts`, and the small cave in `mix.ts` | Players who differ from each other, stereo, and a big room                      |
| The world around: birds, leaves, water    | Nothing                                          | A level is silent below its music, though the intros have a jungle and a stream |

Everything but the intros is mono. Both worlds share one tune for the map and one for the levels.

## What was measured

On the computer of the developer, on 2026-12-27, one run, so take it as a rough size:

| Sound                             | Seconds of sound | Time to calculate |
| --------------------------------- | ---------------- | ----------------- |
| All 56 versions of the 31 effects | 67               | 7.3 s             |
| All 5 loops                       | 21               | 0.5 s             |
| The four tunes of the game        | 55               | 3.2 s             |
| A roar of the film tools          | 1.6              | 0.06 s            |
| One section of strings, one note  | 4                | 0.09 s            |
| The jungle of the film tools      | 10               | 0.9 s             |
| The intro of the river, all of it | 16               | 6.4 s             |

- The film tools are not slower for the same length of sound. What costs time is many layers, as in the music of an intro.
- Stereo doubles the memory. All effects, loops and layers of the tunes take about 34 MB today, and would take about 68 MB.

## Rules for every step

- **A person decides.** Tests can measure loudness, distortion and clicks, but an AI cannot hear. Each step writes a sound file with the old and the
  new version of each sound after another, and is merged only once a person likes the new one better.
- **The sound keeps its meaning.** A compy still caws and a Parasaurolophus is still a war horn. Players know the game by ear.
- **Short and dry in battle.** The echo of the big hall would turn 30 towers into mud. Sounds of fighting get a small room, and only
  what is rare gets the hall: bosses, the end of a game and an upgrade.
- **The limits of today stay.** The battle in `effects.test.ts` is not distorted, is quieter than the calm music and plays at most 10 sounds a second.
- **No longer wait.** What is heard first is calculated first, and the whole is ready no later than today.
- The music keeps its stone age instruments: kalimba, log drum, bone flute, horn and rattle. They get better, and an orchestra does not replace them.

## Steps

Each is one pull request. The order puts first what is heard most clearly, and what the later steps need.

| Step | What                                      | Why here                                                                                                                     |
| ---- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| S1   | One studio for all sounds                 | Moves `film/` to `studio/`, allows effects in stereo, and adds a small room and the file that compares                       |
| S2   | Bosses                                    | Few sounds, big effect, and the roars of the intros are already there                                                        |
| S3a  | A background for each world               | New, and nearly done: the jungle and the stream of the intros as quiet loops. Each later world has to bring its own          |
| S3b  | Levels sound like their maps              | More water is louder, ponds have frogs, and birds fall silent for a boss. It follows from the map, not from a list of levels |
| S4   | Win and defeat                            | Short tunes that are heard alone, so they show what the new instruments can do                                               |
| S5   | Music of the levels and the map           | Heard the most, and uses the instruments of S4                                                                               |
| S6   | Towers and hits                           | Many at once, so the hardest to keep clear                                                                                   |
| S7   | Calls and moves of the dinos              | The most work: nine kinds with three or four versions each. May become two pull requests, one for each world                 |
| S8   | Pots, volcano and dance                   | Uses the bubbles of the stream                                                                                               |
| S9   | Building, upgrading, selling, a lost life | Small, and has to fit the music of S5                                                                                        |
| S10  | One loudness                              | At the end, once: all sounds next to each other, and the old tools deleted                                                   |

## Ideas for later

- Dinos and towers are heard from the side where they are on the screen.
- The river gets a tune of its own for its map and its levels.
- Music that knows the boss: a layer of its own while one is on the map.
