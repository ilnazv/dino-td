import { expect, it } from 'vitest';
import { endsInSilence, loudnessOf, peakOf } from '../../scripts/tune/measure';
import { SAMPLE_RATE } from '../../src/audio/mix';
import { studioTune } from '../../src/audio/studioTune';
import { barsIn, STEPS, secondsPerStep } from '../../src/audio/tune';
import { defeatTune, loseTune, victoryTune, winTune } from '../../src/data/tunes';

it.each([
  { tune: victoryTune, original: winTune },
  { tune: defeatTune, original: loseTune },
])(
  '$tune.id keeps the melody, plays once in stereo and rings out in time',
  ({ tune, original }) => {
    expect(tune.once).toBe(true);
    expect(tune.parts).toEqual(original.parts.filter((p) => p.instrument !== 'rattle'));
    expect(tune.tempo).toBe(original.tempo);
    const { left, right } = studioTune(tune);
    const length = Math.round(barsIn(original) * STEPS * secondsPerStep(original) * SAMPLE_RATE);
    expect(left.some((v, i) => Math.abs(v - (right[i] ?? 0)) > 0.01)).toBe(true);
    for (const channel of [left, right]) {
      expect(channel.length).toBe(length);
      expect(endsInSilence(channel)).toBe(true);
      expect(peakOf(channel)).toBeLessThan(0.9);
      expect(loudnessOf(channel)).toBeGreaterThan(-21);
    }
  },
);
