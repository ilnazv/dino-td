import { describe, expect, it } from 'vitest';
import { loudnessOf, peakOf } from '../../scripts/tune/measure';
import { ashMoments, renderAshEffects, renderAshMusic } from '../../src/audio/ashIntro';
import { samples } from '../../src/audio/film/studio';
import { rideTune } from '../../src/data/tunes';
import { HEADROOM } from '../../src/sound/output';

describe('the sound of the Ashlands’ intro', { timeout: 180_000 }, () => {
  const { still, blink, crack, memory, closes, ash, title, end } = ashMoments;
  const music = renderAshMusic(rideTune);
  const effects = renderAshEffects();
  const loud = (ear: Float32Array, from: number, to: number) =>
    loudnessOf(ear.subarray(samples(from), samples(to)));

  it('lets the jungle stop before the blink and the mask crack through the quiet', () => {
    for (const ear of [effects.left, effects.right]) {
      expect(loud(ear, still + 0.3, blink - 0.1)).toBeLessThan(loud(ear, 0, still) - 16);
      expect(loud(ear, blink, blink + 1)).toBeGreaterThan(loud(ear, 0, still) + 2);
      expect(loud(ear, crack, memory)).toBeGreaterThan(loud(ear, crack - 0.5, crack) + 5);
    }
  });

  it('brings back the tune as the crack opens, then lets it fade before the title', () => {
    for (const ear of [music.left, music.right]) {
      const remembered = loud(ear, memory, closes);
      expect(loud(ear, crack, memory)).toBeLessThan(remembered - 15);
      expect(loud(ear, closes + 0.4, ash)).toBeLessThan(remembered - 6);
      expect(loud(ear, title, title + 1.2)).toBeGreaterThan(remembered + 3);
    }
  });

  it('leaves room for both volumes and fades out in both ears', () => {
    for (const side of ['left', 'right'] as const) {
      expect(HEADROOM * (peakOf(music[side]) + peakOf(effects[side]))).toBeLessThan(1);
      for (const ear of [music[side], effects[side]]) {
        expect(ear).toHaveLength(samples(end));
        expect(Math.abs(ear.at(-1) ?? 1)).toBeLessThan(0.001);
      }
    }
  });
});
