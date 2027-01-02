# Main theme listening room

These three original eight-bar sketches are alternatives for the main theme. Little Giants was chosen for the full arrangement.
The arrangements live in `src/data/themes.ts`. The prototype renderer uses the same note data as the game.

| Key | Theme          | Lead       | Tempo   | Loop    |
| --- | -------------- | ---------- | ------- | ------- |
| 1   | First Light    | Bone flute | 84 BPM  | 22.86 s |
| 2   | Little Giants  | Kalimba    | 114 BPM | 16.84 s |
| 3   | The Long Watch | Horn       | 96 BPM  | 20.00 s |

The current mono map is the reference. The three stereo mixes use the same loudness target as the reference,
measured by averaging the power of the two channels. A four-second lead-in carries reverb across each loop.

Run these from the root of this prototype after `npm ci`.

```sh
npm run tune -- map dawn trail watch
node scripts/tune/themes.mjs
node scripts/tune/listen.mjs
```

Open [the listening room](http://127.0.0.1:5431/). The first command checks the scores and writes mono mixes.
The second writes the three stereo versions. The last starts the local server.

## Full arrangement

Run `npm run tune -- map dawn trail watch giants` and then `node scripts/tune/themes.mjs`.
Start `node scripts/tune/listen.mjs --full` and open [Little Giants](http://127.0.0.1:5432/).
The full theme keeps the 114 BPM pulse through five eight-bar sections. Use the buttons to jump
to the opening hook, flute variation, quiet horn bridge, ensemble or reprise. The player also
offers the original sketch and current map tune for comparison.

## Level music

Run `npm run tune -- level track` for the reference and the score checks.
Then run `node scripts/tune/level-player.mjs` and `node scripts/tune/listen.mjs --rich`.
The [comparison](http://127.0.0.1:5434/) keeps the original eight-bar tune and switches
between the stereo and mono arrangements at the same position. Auto demo covers two loops.

To hear the earlier 16-bar On the Trail variation, run `node scripts/tune/trail-player.mjs`
and `node scripts/tune/listen.mjs --trail` and open [its player](http://127.0.0.1:5433/).

## Longer arrangement

Run the level commands above, then `npm run tune -- extended` to check the notes.
Render the stereo mix with `node scripts/tune/level-player.mjs --extended`.
Run `node scripts/tune/listen.mjs --extended` for the [three-way comparison](http://127.0.0.1:5435/).
Press 1 for the 32-bar version, 2 for the shorter arrangement or 3 for the original.
All three start on the same beat. The short versions loop four times.

## Revised finale

Run the earlier level commands first to prepare the reference and the first long arrangement.
Run `npm run tune -- finale` to check the revised score, then `node scripts/tune/level-player.mjs --finale`
and `node scripts/tune/listen.mjs --finale`. Open the [ending comparison](http://127.0.0.1:5436/).
Choose Finale at 0:50 and switch between the new ending (1), previous ending (2) and original tune (3).
The first 24 bars have the same notes in both long arrangements.
The approved beta choice is the 32-bar arrangement with the revised finale.
