import { expect, it } from 'vitest';
import { clicksAtLoop, loudnessOf, peakOf } from '../../scripts/tune/measure';
import { SAMPLE_RATE } from '../../src/audio/mix';
import { studioTune } from '../../src/audio/studioTune';
import { giants, opening } from '../../src/data/giants';

it.each([opening, giants])('plays $id in stereo without a click or overload', (tune) => {
  const { left, right } = studioTune(tune);
  expect(left.length).toBe(Math.round((SAMPLE_RATE * 240 * (tune === opening ? 2 : 40)) / 114));
  expect(right.length).toBe(left.length);
  expect(left.some((v, i) => Math.abs(v - (right[i] ?? 0)) > 0.01)).toBe(true);
  for (const channel of [left, right]) {
    expect(clicksAtLoop(channel)).toBe(false);
    expect(peakOf(channel)).toBeLessThan(0.9);
    expect(loudnessOf(channel)).toBeGreaterThan(-22);
  }
});
