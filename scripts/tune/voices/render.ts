import { mkdirSync, writeFileSync } from 'node:fs';
import { SAMPLE_RATE } from '../../../src/audio/mix';
import { channelsOf, type Stereo, samples } from '../../../src/audio/studio/studio';
import { wildMove } from '../../../src/audio/wildMoves';
import { wildVoice } from '../../../src/audio/wildVoice';
import { enemies } from '../../../src/data/enemies';
import { createRng } from '../../../src/sim/rng';
import { loudnessOf, peakOf } from '../measure';
import { wavOf } from '../wav';
import { extras, moves } from './moves';

const dir = 'tunes/voices/';
mkdirSync(dir, { recursive: true });
const levels: Record<string, number> = {};
const extraIds: Record<string, string> = {
  oryctodromeus: 'tunnelFalls',
  troodon: 'loot',
  cryolophosaurus: 'chipIce',
};
function save(file: string, sound: Stereo) {
  const sides = channelsOf(sound);
  const loud = Math.max(
    ...sides.map((side) => {
      const padded = new Float32Array(Math.max(samples(0.4), side.length));
      padded.set(side);
      return loudnessOf(padded);
    }),
  );
  const gain = Math.min(0.65 / Math.max(...sides.map(peakOf)), 10 ** ((-23 - loud) / 20));
  levels[file] = gain;
  for (const side of sides) {
    for (let i = 0; i < side.length; i++) side[i] = (side[i] ?? 0) * gain;
    if (
      !(
        peakOf(side) > 0.02 &&
        peakOf(side) < 0.66 &&
        Math.abs(side.at(-1) ?? 1) < 0.01 &&
        Math.abs(side[0] ?? 1) < 0.01
      )
    )
      throw Error(file);
  }
  writeFileSync(`${dir + file}.wav`, wavOf(sound.left, SAMPLE_RATE, sound.right));
}
for (const { id, boss } of enemies) {
  if (boss) continue;
  for (const [i, seed] of [29, 4, 6].entries())
    save(`${id}-${i + 1}`, wildVoice(id, createRng(seed)));
  if (moves[id]) {
    const rng = createRng(193);
    save(
      `${id}-move`,
      id === 'pachycephalosaurus' || id === 'parasaurolophus'
        ? wildVoice(id, rng, true)
        : wildMove(id, rng),
    );
  }
  if (extras[id]) save(`${id}-extra`, wildMove(extraIds[id] ?? '', createRng(193)));
}
writeFileSync(`${dir}levels.json`, JSON.stringify(levels, null, 2));
console.log('Verified', Object.keys(levels).length, 'stereo clips.');
