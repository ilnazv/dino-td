import { Group, PerspectiveCamera } from 'three';
import { describe, expect, it } from 'vitest';
import { loudnessOf, peakOf } from '../../scripts/tune/measure';
import { hollowMoments, renderHollowEffects, renderHollowMusic } from '../../src/audio/hollowIntro';
import { introSounds } from '../../src/audio/intros';
import { samples } from '../../src/audio/studio/studio';
import type { FilmSet } from '../../src/render/films/filmSet';
import { createHollowFilm } from '../../src/render/films/hollow/hollowFilm';
import { HEADROOM } from '../../src/sound/output';

describe('the sound of the Hollow’s intro', { timeout: 180_000 }, () => {
  const { turns, sleeper, memory, bow, fear, alone, mask, rush, above, title, end } = hollowMoments;
  const music = renderHollowMusic();
  const effects = renderHollowEffects();
  const loud = (ear: Float32Array, from: number, to: number) =>
    loudnessOf(ear.subarray(samples(from), samples(to)));

  it('moves from the village to the memory and the road in time with the shots', () => {
    expect(introSounds.hollow).toEqual({ music: renderHollowMusic, effects: renderHollowEffects });
    const film = createHollowFilm({
      road: new Group(),
      camera: new PerspectiveCamera(),
      flashback: () => () => {},
    } as unknown as FilmSet);
    expect(film.starts).toEqual([0, memory, alone, above]);
    expect(film.lines.find((line) => line.title)?.from).toBe(title);
    expect(film.seconds).toBe(end);
  });

  it('brings the bones close at the turn and the dino answers by the fire', () => {
    for (const ear of [effects.left, effects.right]) {
      expect(loud(ear, turns, sleeper)).toBeGreaterThan(loud(ear, turns - 0.8, turns) + 5);
      expect(loud(ear, bow, fear)).toBeGreaterThan(loud(ear, memory, bow));
    }
  });

  it('leaves him alone with his footsteps and holds his breath until the first heartbeat', () => {
    for (const side of ['left', 'right'] as const) {
      expect(loud(music[side], alone, mask)).toBeLessThan(loud(music[side], memory, fear) - 15);
      expect(loud(effects[side], alone, mask)).toBeGreaterThan(-28);
      for (const ear of [music[side], effects[side]])
        expect(peakOf(ear.subarray(samples(mask + 0.02), samples(mask + 0.48)))).toBeLessThan(
          0.001,
        );
      expect(
        peakOf(effects[side].subarray(samples(mask + 0.5), samples(mask + 0.7))),
      ).toBeGreaterThan(0.25);
      expect(loud(music[side], title, title + 1.6)).toBeGreaterThan(
        loud(music[side], mask, rush) + 3,
      );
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
