# Victory and defeat auditions

This prototype keeps the original tunes and all three stereo mixes. The approved version is **bright**.

From the root of `prototype/result-sounds` run

```sh
npm ci
npm run tune -- finale
node scripts/tune/results/run.mjs
node scripts/tune/results/listen.mjs clean bright
```

Open [the listening room](http://127.0.0.1:5439/). Select Victory or Defeat, then **Play A then B**.
Choose **Play in context** to hear the level music duck for the ending and return.

The two arguments choose A and B. Use any pair from the table. An optional third argument sets the port.
To compare the original with the first stereo mix, for example, run
`node scripts/tune/results/listen.mjs original first 5441` and open [port 5441](http://127.0.0.1:5441/).

| Name     | Source                           | Sound                                               |
| -------- | -------------------------------- | --------------------------------------------------- |
| original | `src/data/tunes.ts`              | Original mono arrangement                           |
| first    | `scripts/tune/results/ending.ts` | Rattles, breath and stick noise                     |
| clean    | `scripts/tune/results/clean.ts`  | Pitched drums and soft kalimba                      |
| bright   | `scripts/tune/results/bright.ts` | Brighter plucks, octave doubling and shorter reverb |
