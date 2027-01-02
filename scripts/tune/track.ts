import { writeFileSync } from 'node:fs';
import { mix, SAMPLE_RATE } from '../../src/audio/mix';
import { moods } from '../../src/audio/tune';
import { track } from '../../src/data/track';
import { render } from './arrange';
import { clicksAtLoop, loudnessOf, peakOf } from './measure';
import { wavOf } from './wav';

const gains = [1.2, 0.87, 1.09];
const layers = moods.map((mood, i) => {
  const { left, right } = render({ ...track, parts: track.parts.filter((p) => p.from === mood) });
  const gain = gains[i] ?? 1;
  return { left: left.map((v) => v * gain), right: right.map((v) => v * gain) };
});
for (const [i, mood] of moods.entries()) {
  const playing = layers.slice(0, i + 1);
  const left = mix(playing.map((s) => s.left)),
    right = mix(playing.map((s) => s.right));
  const channels = [left, right];
  console.log(mood, channels.map(loudnessOf), channels.map(peakOf), channels.map(clicksAtLoop));
  writeFileSync(`tunes/track-${mood}.wav`, wavOf(left, SAMPLE_RATE, right));
}
