import { mkdirSync, writeFileSync } from 'node:fs';
import { arcade } from '../../../src/audio/arcade';
import { type EffectName, effectNames, renderEffect } from '../../../src/audio/effects';
import { SAMPLE_RATE } from '../../../src/audio/mix';
import { natural } from '../../../src/audio/natural';
import { channelsOf, type Sound, samples } from '../../../src/audio/studio/studio';
import { field, refined } from '../../../src/audio/towerTakes';
import { createRng } from '../../../src/sim/rng';
import { vary } from '../../../src/sound/cues';
import { soundOfBattle } from '../battle';
import { loudnessOf, peakOf } from '../measure';
import { wavOf } from '../wav';

const folder = 'tunes/towers/';
mkdirSync(folder, { recursive: true });
const cues = ['throwSpear', 'throwStone', 'hit', 'crash'] as const;
type Cue = (typeof cues)[number];
const originals = new Map(effectNames.map((name) => [name, renderEffect(name)]));
function level(sound: Sound) {
  const power = channelsOf(sound).map((side) => {
    const padded = new Float32Array(samples(0.6));
    padded.set(side);
    return 10 ** (loudnessOf(padded) / 10);
  });
  return 10 * Math.log10(power.reduce((a, b) => a + b) / power.length);
}
function save(name: string, sound: Sound) {
  const [left, right = left] = channelsOf(sound);
  if (!(Math.max(peakOf(left), peakOf(right)) < 1)) throw Error(name);
  writeFileSync(`${folder + name}.wav`, wavOf(left, SAMPLE_RATE, right));
}
const volley: [number, Cue][] = [
  [0.12, 'throwSpear'],
  [0.36, 'hit'],
  [0.9, 'throwStone'],
  [1.46, 'crash'],
  [2.26, 'throwSpear'],
  [2.48, 'hit'],
  [2.65, 'throwSpear'],
  [2.93, 'hit'],
  [3.33, 'throwStone'],
  [3.58, 'throwStone'],
  [3.94, 'crash'],
  [4.16, 'crash'],
];
for (const id of ['e', 'a', 'b', 'c', 'd']) {
  if (process.argv.includes('--only-e') && id !== 'e') continue;
  const bank = new Map<EffectName, Sound[]>(originals);
  for (const cue of cues) {
    const old = originals.get(cue)?.[0];
    if (!old) throw Error(cue);
    if (id === 'a') continue;
    const versions = [17, 203, 539].map((seed) => {
      const rng = createRng(seed);
      const take =
        id === 'e'
          ? natural(cue, rng)
          : id === 'b'
            ? refined(cue, rng, old)
            : id === 'c'
              ? field(cue, rng)
              : arcade(cue, rng);
      const sides = channelsOf(take);
      const gain = Math.min(
        0.655 / Math.max(...sides.map(peakOf)),
        10 ** ((level(old) - level(take)) / 20),
      );
      for (const side of sides)
        for (let i = 0; i < side.length; i++) side[i] = (side[i] ?? 0) * gain;
      return take;
    });
    console.log(
      id,
      cue,
      'dB relative to A',
      versions.map((v) => (level(v) - level(old)).toFixed(1)),
    );
    bank.set(cue, versions);
  }
  function sequence(events: [number, Cue][], length: number) {
    const sides = {
      left: new Float32Array(samples(length)),
      right: new Float32Array(samples(length)),
    };
    const counts = new Map<Cue, number>();
    for (const [at, cue] of events) {
      const n = counts.get(cue) ?? 0;
      counts.set(cue, n + 1);
      const takes = bank.get(cue);
      const take = takes?.[n % takes.length];
      if (!take) throw Error(cue);
      const rate = vary([0.5, 0.18, 0.81][n % 3] ?? 0.5);
      const offset = samples(at);
      for (const side of ['left', 'right'] as const) {
        const dest = sides[side],
          src = 'left' in take ? take[side] : take;
        for (let i = 0; i * rate < src.length; i++)
          dest[offset + i] = (dest[offset + i] ?? 0) + (src[Math.floor(i * rate)] ?? 0);
      }
    }
    return sides;
  }
  for (const cue of cues)
    save(
      `${cue}-${id}`,
      sequence(
        [0.1, 1.02, 1.94].map((t) => [t, cue]),
        2.8,
      ),
    );
  save(`volley-${id}`, sequence(volley, 5));
  for (const count of [12, 30]) {
    const { sound, played } = soundOfBattle(count, bank);
    const channels = channelsOf(sound);
    const starts =
      [...played.values()].reduce((a, b) => a + b) / (channels[0].length / SAMPLE_RATE);
    console.log(
      id,
      count,
      channels[0].length / SAMPLE_RATE,
      'sec',
      starts,
      'starts/sec',
      channels.map(loudnessOf),
      channels.map(peakOf),
    );
    if (starts >= 10 || channels.some((s) => loudnessOf(s) >= -21)) throw Error('Crowded battle');
    if (count === 30) save(`battle-${id}`, sound);
  }
}
