# Handover

**This file is temporary. Delete it when you have taken everything over:**

1. Read it, and check what it says against the repository, which wins if they differ.
2. Move what should last into the permanent docs: rules into `AGENTS.md`, open steps into the [roadmap](roadmap.md), decisions into
   `docs/decisions/` or the plan of their world.
3. Delete this file and the lines in `AGENTS.md` that point to it, in a pull request of its own.

It was written on 2026-12-30 by the session that built the new worlds, their story and their intros, for a session that knows only this
repository. "The owner" is the person who owns the game and decides about it.

It tells how the story ends, which players must not learn early.

## 1. Start here

Dino TD is a tower defense game in the browser. The [game](https://ilnazv.github.io/dino-td/) has two worlds, the Jungle and the Great River.
The [beta](https://ilnazv.github.io/dino-td/beta/) has everything, also what is being built. Every merge to `main` publishes both.

Read in this order:

1. [AGENTS.md](../AGENTS.md): commands, code map and rules. They hold for everybody, whatever tool they use.
2. [Game design](game-design.md) and [architecture](architecture.md).
3. [Decision 10](decisions/0010-beta-and-gates.md) about the beta and its gates.
4. [New worlds](plans/new-worlds.md) and the [story](plans/story.md).
5. The plan of the world you work on: [Frozen Pass](plans/frozen-pass.md), [Ashlands](plans/ashlands.md) or [Hollow](plans/hollow.md).
6. The [roadmap](roadmap.md), which has the open steps with their criteria.

Everything up to [#327](https://github.com/ilnazv/dino-td/pull/327) is merged and published, and no other pull request was open then.

## 2. How far each world is

| World         | In the game   | Done                                    | Missing, by the numbers in the roadmap                                                                                |
| ------------- | ------------- | --------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Jungle        | Yes           | Everything                              | A person plays it (T15, B5)                                                                                           |
| Great River   | Yes           | Everything                              | A person plays it (R16)                                                                                               |
| Red Highlands | Only the beta | 10 levels, intro without sound, balance | Sound of the intro (H15), a person plays it                                                                           |
| Frozen Pass   | Only the beta | 10 levels, intro without sound          | Sound of the intro (P20), balance (P21)                                                                               |
| Ashlands      | Only the beta | 8 levels                                | Level 9 (A15, begun), level 10 (A17), intro (A18), its sound (A19), balance (A20)                                     |
| Hollow        | Only the beta | 8 levels                                | Level 9 (D14, begun), boss (D15, D16), its level (D17), intro (D18), sound (D19), balance (D20), the end of the story |

Suggested order: finish A15 and D14, then A17 and A18, then D15 and D16. Then the owner decides about the end of the story, before D17 and D18.
The balance of all three worlds comes last. The stars and the better sounds in the roadmap were planned by other sessions.

## 3. Two levels that are begun

Both are on GitHub without a pull request. They were built on branches that were squashed into `main` since, so **do not merge them**: that gives
many false conflicts. Start a new branch from `origin/main` and take over only their own commits.

### The Crater's Edge (A15)

```sh
git cherry-pick 8d61d359 2f8d8b86   # from branch ash-a15-craters-edge
```

- The level, its look with blue light in the cracks, its place on the map, docs and `tests/unit/cratersEdge.test.ts` are there. The two lava beds
  erupt in waves 4 and 7.
- Types and lint passed, and so did the tests `trail`, `ashlands`, `eruptions` and `balanceAshlands`.
- **One test may fail:** "can be won with a mix of towers". It was changed last to the plan "catapults and some tar", and has not run since. That
  plan won the one game that was measured, and the test wants three.
- Not run: the whole unit tests and all browser tests.
- It was looked at in the game and on the map page, and was fine. The pull request still needs pictures.

### No Moon (D14)

```sh
git cherry-pick 9fcd3420   # from branch hollow-15-no-moon
```

- The level, its place on the map, docs and `tests/unit/noMoon.test.ts` are there. Two campfires are the only lights on the map.
- Types, lint and the tests of the Hollow passed, also the one that a mix of towers always wins.
- **Nobody has seen it on the screen.** Also look at the map page with nine names in a small window (800 × 600).
- Not run: the whole unit tests and all browser tests.
- At most two Ankylosaurus come in each wave, but a player who starts the next wave early can have more on the road.

Nothing is begun of A17, A18, D15, D16 and later steps. They start from the plans and the prototype.

## 4. What the owner decided

About how to work:

- **New worlds stay in the beta.** Each has a gate in `src/gates.ts`, and only the owner opens one.
- **Everything in the beta can be played at once:** all worlds and levels, with nothing to win first. Test levels are listed on its map.
- **Worlds are finished in the order of the map:** Frozen Pass, Ashlands, Hollow.
- **No balancing after each step.** New levels get rough numbers and go into `notBalancedYet` in `scripts/balance/targets.ts`. One complete
  balancing comes when all is built.
- No play test by a person is needed between the steps.

About the worlds:

- The three or four hardest dinos of a world move on to the next one, with a new look. Each world is close to the one before, so the change is gradual.
- An upgrade may be strong against several dinos, but not against everything.
- Bone ballistas may beat dinos with shields without the help of stones.
- Lamps in the Hollow reach 1 tile. They had 1.6, and then it hardly mattered where a tower stood. If 1 feels too strict when played, 1.2 is a
  gentle middle way.
- The Molten in the Ashlands is only for show.
- Pachycephalosaurus has a bald scalp that goes over smoothly into the color of its body, and nothing that looks like a hat.

About the story:

- It is told slowly. First the dinos are the enemy, then it is not the dinos, and at last he was never bad.
- **Never mention the shaman early**, in no text, picture or name. `docs/plans/story.md` says for each world what may be hinted at. In the Pass and
  the Ashlands it is "something" or "it", and never "he".
- Violet eyes stay out of the levels until a step plans them. They shine in the intros where the story says so.
- The tall shape in the intro of the Pass stays as it is.
- Intros are drawn live by the game, seen through somebody's eyes, and never recorded.
- Sounds calculated by code are good enough, also roars and voices. No recordings are needed. A person has to judge each new one.

## 5. What waits for the owner

Do not decide these yourself:

- **The end of the story**, points 3 to 8 under "To decide" in the [plan of the Hollow](plans/hollow.md#to-decide), with a recommendation for each. Build
  nothing of it before. Ask before D17 and D18.
- Whether Moonshield and Moonfan always shine in the dark and are always seen. The [plan](plans/new-worlds.md) says that they glow, but no step
  builds it.
- Listening to the new dino sounds, which no person has done, and to the sounds of the intros (H15, P20, A19, D19).
- Watching the intro of the Pass. It was only looked at in still pictures.
- Playing the Great River, above all levels 6 to 10, and the Red Highlands.
- Releasing a world.

## 6. Notes for the final balancing

Measured with few games and rough numbers, so take them as hints. The target for casual players is mostly 20 to 40% of games won; the exact
targets are in `scripts/balance/targets.ts`.

| Level               | What was seen                                                                                        |
| ------------------- | ---------------------------------------------------------------------------------------------------- |
| Warm Springs        | Maybe too hard: 8 of 12 upgrade plans never win on warm tiles                                        |
| Blue Cave           | Too easy: casual players win 60%                                                                     |
| Grey Snow           | Too easy: casual players win 60%                                                                     |
| Winterclaw's Peak   | Fine so far: beginners 0%, casual 30%, experienced 100%                                              |
| Burnt Pines         | Casual players won 2 of 4                                                                            |
| First Lava          | Too easy: casual players won 6 of 6                                                                  |
| Basalt Steps        | Too easy: casual players won 5 of 6                                                                  |
| Smoking Field       | Too easy: casual players won 6 of 6                                                                  |
| The Glass Road      | Casual players won 3 of 6                                                                            |
| Two Eruptions       | Too easy: casual players won 4 of 6                                                                  |
| Ember Night         | Too easy: casual players won 5 of 6, and catapults alone won 3 of 3. Measured before its last change |
| The Crater's Edge   | Casual players won 2 of 4, experienced ones 4 of 4. Catapults alone won the one game tried           |
| Mushroom Hall       | Far too easy, and nobody needs its mushrooms                                                         |
| Roots of the Jungle | Its crystals show the Leaellynasauras, so tar matters less than it should                            |

- **Tune waves 5 to 7.** Casual players lose there or not at all, so changing money or the last waves does little.
- **Healing by Dimetrodon** makes a clear difference only against hornet nests (15 towers instead of 8), and hardly any against harpoons and big
  boulders. That is why the box of A12 is not ticked.
- **Dimetrodon can overtake their shields.** Dinos walk at slightly different speeds, so a quick one can pass the last shield near the village.
- **At most two Ankylosaurus at once.** 27 seconds between them did it on the Red Highlands' roads, and the longer Ashlands' roads needed 32. The
  older levels of the Pass were never checked for this.
- **The Quiet Road has no crystal on purpose.** With one, simulated players without tar lost no lives.

## 7. How to work, and what to avoid

### Landing a pull request

One at a time, in this order:

1. Merge the newest `origin/main` into the branch.
2. Run the local checks that `AGENTS.md` asks for on exactly that commit.
3. Push it and squash-merge that commit, as `AGENTS.md` says.
4. Wait for the run on `main` and read its result. If it failed or was cancelled, nothing was published: fix that before the next merge.
5. Open the published game and the beta.

If a pull request is built on another one, GitHub shows conflicts as soon as the first one is squashed. They are false: bring only the
commits of the second one onto the new `main`, and check with `git diff origin/main --stat` that nothing else changes and no file disappears.

### For each new level

- Its row in `targets` and `tooLittle`, and its name in `notBalancedYet`, all in `scripts/balance/targets.ts`
- An entry in `mixes` in `src/render/themes/jungle/mapDetails.ts`, and a landmark in the `landmarks.ts` of its world
- A row in `tests/unit/river.test.ts`. A river has to run on for more than 25 tiles past the map.
- A look at the map page. The places shift with the number of levels, so names can overlap or stand on lava or water.
- A look at one of its waves in the game, and a picture with dinos for the pull request. The skill in `.claude/skills/record-gif/` records GIFs
  and can be run by anybody.

### Tests

- **GitHub's computers are slow and have no graphics card.** Sometimes they need twice as long as usual, and then only time limits fail. Run
  the failed part again before looking for a fault. `CI=1` imitates the missing graphics card locally.
- Names are wider in the fonts of Linux. Check layouts with a wide font, as `expectRoomForPlaces` does.
- Two sounds that start within 0.04 seconds are heard as one. Tests that count sounds have to wait for the clock of the sound, as in
  `tests/e2e/ice.spec.ts`, and should move the time of the game with `page.clock`.
- `tests/e2e/renderer.spec.ts` replaces `src/sim/stats.ts` by a stand-in, so anything new that is exported there has to be added to it.
- Tests about levels with an intro need `page.emulateMedia({ reducedMotion: 'reduce' })`.
- Heavy commands take turns by themselves on one computer. Do not change the branch of a folder whose test is still waiting for its turn.

### Intros

The intro of the Pass changed code that all intros share: `filmSet.ts` and `dust.ts` in `src/render/films/`. Their tests pass, but nobody
compared the three older intros before and after. The pull request [#327](https://github.com/ilnazv/dino-td/pull/327) lists the sounds that P20 needs.

### On Windows

- In Git Bash, an argument that is only `/` becomes a Windows path. Put `MSYS_NO_PATHCONV=1` in front of the command.
- `npm run test:e2e` stops if a development server of the same folder runs.
- When you delete a worktree, first delete its folder with `rm -rf`, then run `git worktree remove`. Git otherwise follows links and can delete files elsewhere.

## 8. Design references

The looks that the owner chose are prototypes. Take over the look, not the code, which was written to be thrown away.

| Branch                 | What to look at                                                                                                     | Needed for                                                               |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `prototype/new-worlds` | `gallery/index.html` and the pictures in `gallery/img/`: worlds, dinos, bosses, the last boss and the story's films | Nightwing, the intros of the Ashlands and Hollow, the end of the story   |
| `prototype/stars`      | `stars.html`, with all options for the stars                                                                        | Only background: what was chosen is in [stars](plans/stars.md) and built |

```sh
git worktree add ../dino-td-prototype origin/prototype/new-worlds
cd ../dino-td-prototype && npm ci && npx vite   # then open /gallery/index.html
```

## 9. Cleaning up

- **Keep** all branches that begin with `prototype/`, and `ash-a15-craters-edge` and `hollow-15-no-moon` until their levels are merged.
- More than 200 old branches are left on GitHub. Nearly all belong to squashed pull requests, so Git says that they are not merged. Check each one for a
  merged pull request, and ask the owner before deleting any.
- These have no pull request and are older versions of merged work: `ash-eruptions-2`, `ash-ember-night`, `ash-two-eruptions-main`,
  `ash-ember-night-main`, `hollow-13-quiet-road`, `hollow-14-roots` and `pass-21-peak`.
- The first lines of the `README.md` are out of date: they still tell of one map with placeholder dinos.
