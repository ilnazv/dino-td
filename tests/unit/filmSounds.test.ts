import { describe, expect, it } from 'vitest';
import { loudnessOf, peakOf } from '../../scripts/tune/measure';
import * as orchestra from '../../src/audio/film/orchestra';
import { filter, type Mono, type Stereo } from '../../src/audio/film/studio';
import * as wild from '../../src/audio/film/wild';
import { SAMPLE_RATE } from '../../src/audio/mix';
import { createRng, type Rng } from '../../src/sim/rng';

const swell = '0:0 0.5:1 1:0';
const sounds: Record<string, (rng: Rng) => Mono | Stereo> = {
  strings: (rng) => orchestra.strings(55, 1, swell, '0:900 1:900', rng),
  stroke: (rng) => orchestra.stroke(52, rng),
  choir: (rng) => orchestra.choir(64, 1, swell, rng),
  braam: (rng) => orchestra.braam(28, 1.6, rng),
  drums: (rng) => orchestra.drums(58, 1, rng),
  impact: (rng) => orchestra.impact(2, rng),
  riser: (rng) => orchestra.riser(2, 52, rng),
  shimmer: (rng) => orchestra.shimmer(1, rng),
  heartbeat: () => orchestra.heartbeat(),
  jungle: (rng) => wild.jungle(2, rng),
  footfall: (rng) => wild.footfall(1, rng),
  roar: (rng) => wild.roar(0.9, 1.5, rng),
  flyby: (rng) => wild.flyby(1, 0.5, rng),
  shout: (rng) => wild.shout(150, 0.4, rng),
};
const sides = (sound: Mono | Stereo) => ('left' in sound ? [sound.left, sound.right] : [sound]);
/** How loud a part of a sound is, from 0 to 1 of its length. */
const during = (sound: Mono, from: number, to: number) =>
  loudnessOf(sound.subarray(from * sound.length, to * sound.length));

describe.each(Object.entries(sounds))('%s', (_, play) => {
  const heard = sides(play(createRng(5)));

  it('can be heard, and is not far too loud', () => {
    for (const side of heard) {
      expect(side.every(Number.isFinite)).toBe(true);
      expect(peakOf(side)).toBeGreaterThan(0.05);
      expect(peakOf(side)).toBeLessThan(3);
    }
  });

  it('starts and ends without a click', () => {
    for (const side of heard) {
      expect(Math.abs(side[0] ?? 1)).toBeLessThan(0.1 * peakOf(side));
      expect(Math.abs(side.at(-1) ?? 1)).toBeLessThan(0.1 * peakOf(side));
    }
  });

  it('is the same each time', () => {
    expect(sides(play(createRng(5)))).toEqual(heard);
  });
});

describe('the sounds of a film', () => {
  it('have hits that die away, and swells that grow', () => {
    const [impact, riser] = [
      orchestra.impact(2, createRng(1)),
      orchestra.riser(2, 52, createRng(1)),
    ];
    expect(during(impact.left, 0, 0.2)).toBeGreaterThan(during(impact.left, 0.7, 0.9) + 10);
    expect(during(riser.left, 0.8, 1)).toBeGreaterThan(during(riser.left, 0, 0.2) + 20);
  });

  it('give a big dino a deeper roar than a small one', () => {
    /** How often the sound crosses zero in a second, which grows with its pitch. */
    const crossings = (sound: Stereo) => {
      const left = filter(sound.left, 'low', 200);
      let count = 0;
      for (let i = 1; i < left.length; i++) if ((left[i] ?? 0) * (left[i - 1] ?? 0) < 0) count++;
      return (count * SAMPLE_RATE) / left.length;
    };
    const [big, small] = [1, 0.2].map((size) => crossings(wild.roar(size, 1, createRng(2))));
    expect(big).toBeLessThan((small ?? 0) * 0.8);
  });
});
