import { writeFileSync } from 'node:fs';
import { mix, SAMPLE_RATE } from '../../src/audio/mix';
import { barsIn, moods } from '../../src/audio/tune';
import { extended, levelTune as original, revised } from '../../src/data/tunes';
import { render } from './arrange';
import { clicksAtLoop, loudnessOf, peakOf } from './measure';
import { wavOf } from './wav';

const changed = process.argv.includes('--finale');
const longer = changed || process.argv.includes('--extended');
const levelTune = changed ? revised : longer ? extended : original;
const gains = [0.935, 0.925, 0.99];
const layers = moods.map((mood, i) => {
  const { left, right } = render(
    {
      ...levelTune,
      parts: levelTune.parts
        .filter((p) => p.from === mood)
        .map((p) => ({
          ...p,
          bars: Array.from({ length: barsIn(levelTune) / p.bars.length }, () => p.bars).flat(),
        })),
    },
    true,
  );
  if (left.length !== Math.round(((barsIn(levelTune) * 240) / levelTune.tempo) * SAMPLE_RATE))
    throw Error('Layer length mismatch');
  const gain = (gains[i] ?? 1) / (longer ? 0.92 : 1);
  return { left: left.map((v) => v * gain), right: right.map((v) => v * gain) };
});
// Use a single gain curve for all three layers. A beat shared by the low horn and
// both drums can be louder than any of the individual players.
if (longer) {
  const desired = new Float32Array(layers[0]?.left.length ?? 0).fill(1);
  for (const ear of ['left', 'right'] as const) {
    const sum = new Float32Array(desired.length);
    for (const layer of layers) {
      const samples = layer[ear];
      for (let i = 0; i < sum.length; i++) {
        const value = (sum[i] ?? 0) + (samples[i] ?? 0);
        sum[i] = value;
        if (Math.abs(value) > 0.88) desired[i] = Math.min(desired[i] ?? 1, 0.88 / Math.abs(value));
      }
    }
  }
  for (let i = desired.length - 2; i >= 0; i--)
    desired[i] = Math.min(desired[i] ?? 1, (desired[i + 1] ?? 1) + 1 / (0.04 * SAMPLE_RATE));
  let gain = 1;
  for (let i = 0; i < desired.length; i++) {
    gain = Math.min(desired[i] ?? 1, gain + 1 / (0.52 * SAMPLE_RATE));
    desired[i] = gain;
  }
  for (const layer of layers)
    for (const ear of [layer.left, layer.right])
      for (let i = 0; i < desired.length; i++) ear[i] = (ear[i] ?? 0) * (desired[i] ?? 1);
}
for (const [i, mood] of moods.entries()) {
  const playing = layers.slice(0, i + 1);
  const left = mix(playing.map((s) => s.left)),
    right = mix(playing.map((s) => s.right));
  const channels = [left, right];
  console.log(mood, channels.map(loudnessOf), channels.map(peakOf), channels.map(clicksAtLoop));
  if (channels.some((c) => peakOf(c) > 0.9 || clicksAtLoop(c))) throw Error('Peak or loop problem');
  writeFileSync(
    `tunes/${changed ? 'finale' : longer ? 'extended' : 'rich'}-${mood}.wav`,
    wavOf(left, SAMPLE_RATE, right),
  );
}
