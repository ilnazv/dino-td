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

