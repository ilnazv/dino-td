import { Group } from 'three';
import { describe, expect, it } from 'vitest';
import { peakOf } from '../../scripts/tune/measure';
import { passMoments, renderPassEffects, renderPassMusic } from '../../src/audio/passIntro';
import { samples } from '../../src/audio/studio/studio';
import type { FilmSet } from '../../src/render/films/filmSet';
import { SEEN } from '../../src/render/films/pass/called';
import { LIT, UP } from '../../src/render/films/pass/fireside';
import { createPassFilm } from '../../src/render/films/pass/passFilm';
import { HEADROOM } from '../../src/sound/output';

describe('the Frozen Pass soundtrack', () => {
  const film = createPassFilm({ road: new Group() } as unknown as FilmSet);
  const { fire, still, eyes, run, shape, clearing, title, end } = passMoments;
  const music = renderPassMusic();
  const effects = renderPassEffects();
  it('follows the cuts, the eyes, the tall shape and the title', () => {
    expect(film.starts[1]).toBeCloseTo(fire);
    expect(fire + UP).toBeCloseTo(still);
    expect(fire + LIT).toBeCloseTo(eyes);
    expect(film.starts[2]).toBeCloseTo(run);
    expect(run + SEEN).toBeCloseTo(shape);
    expect(film.starts[3]).toBeCloseTo(clearing);
    expect(film.lines.find((line) => line.title)?.from).toBe(title);
    expect(film.seconds).toBeCloseTo(end);
  });
  for (const side of ['left', 'right'] as const) {
    it(`cuts even the echo for half a second on the ${side}`, () => {
      expect(eyes - still).toBeCloseTo(0.5);
      for (const track of [music[side], effects[side]]) {
        expect(peakOf(track.subarray(samples(fire), samples(still)))).toBeGreaterThan(0.03);
        expect(peakOf(track.subarray(samples(still), samples(eyes)))).toBeLessThan(0.001);
      }
      expect(peakOf(effects[side].subarray(samples(eyes), samples(run)))).toBeGreaterThan(0.01);
      expect(peakOf(music[side].subarray(samples(title)))).toBeGreaterThan(0.1);
    });
    it(`fades out with the film and leaves headroom on the ${side}`, () => {
      for (const track of [music[side], effects[side]]) {
        expect(track.length).toBe(samples(film.seconds));
        expect(Math.abs(track.at(-1) ?? 1)).toBeLessThan(0.01);
      }
      expect(HEADROOM * (peakOf(music[side]) + peakOf(effects[side]))).toBeLessThan(1);
    });
  }
});
