import { Group } from 'three';
import { describe, expect, it } from 'vitest';
import { loudnessOf, peakOf } from '../../scripts/tune/measure';
import type { Stereo } from '../../src/audio/film/studio';
import { introSounds } from '../../src/audio/intros';
import { SAMPLE_RATE } from '../../src/audio/mix';
import { renderRiverEffects, renderRiverMusic, riverMoments } from '../../src/audio/riverIntro';
import type { FilmSet } from '../../src/render/films/filmSet';
import { films } from '../../src/render/films/films';
import { LOOK_UP, TURN } from '../../src/render/films/river/drink';
import { LOOKS } from '../../src/render/films/river/glide';
import { createRiverFilm } from '../../src/render/films/river/riverFilm';
import { HEADROOM } from '../../src/sound/output';

describe('the sound of the river’s intro', { timeout: 180_000 }, () => {
  const [music, effects] = [renderRiverMusic(), renderRiverEffects()];
  const film = createRiverFilm({ road: new Group() } as unknown as FilmSet);
  /** How loud both are together, for the left ear. */
  const loudness = (from: number, to: number) => {
    const during = (sound: Float32Array) => sound.subarray(from * SAMPLE_RATE, to * SAMPLE_RATE);
    const other = during(effects.left);
    return loudnessOf(during(music.left).map((value, i) => value + (other[i] ?? 0)));
  };
  const { seen, drink, still, turns, home, title, end } = riverMoments;

  it('is there for every world that has a film', () => {
    // Those of the highlands and the pass are silent until they get their own (H15 and P20 in the roadmap).
    const silent = ['red-highlands', 'frozen-pass'];
    const withSound = [...films.keys()].filter((id) => !silent.includes(id));
    expect(Object.keys(introSounds)).toEqual(withSound);
  });

  it('fits the picture', () => {
    expect(film.starts[1]).toBeCloseTo(drink);
    expect(film.starts[2]).toBeCloseTo(home);
    expect(film.seconds).toBeCloseTo(end);
    expect(seen).toBe(LOOKS.from);
    // It breaks off as they lift their heads, and something low sounds as they turn.
    expect(still).toBeCloseTo(drink + LOOK_UP.from);
    expect(turns).toBeCloseTo(drink + TURN.from);
    expect(title).toBe(film.lines.find((line) => line.title)?.from);
    for (const { left, right } of [music, effects]) {
      expect(left.length / SAMPLE_RATE).toBeCloseTo(film.seconds, 2);
      expect(right.length).toBe(left.length);
    }
  });

  it('stops when all dinos look up the stream', () => {
    expect(loudness(still - 0.6, still - 0.05)).toBeGreaterThan(-32);
    for (const { left, right } of [music, effects])
      for (const ear of [left, right])
        expect(
          peakOf(ear.subarray((still + 0.03) * SAMPLE_RATE, (still + 0.35) * SAMPLE_RATE)),
        ).toBeLessThan(0.01);
  });

  it('comes closer over the water, and is loudest at the title', () => {
    expect(loudness(drink - 1.2, drink)).toBeGreaterThan(loudness(0.3, 1.5) + 2);
    expect(loudness(title, title + 1.5)).toBeGreaterThan(loudness(home, title - 0.5));
    expect(loudness(title, title + 1.5)).toBeGreaterThan(loudness(0, drink) + 3);
    expect(loudness(end - 0.4, end)).toBeLessThan(loudness(title, title + 1.5) - 6);
  });

  it('is not distorted, also with both volumes all the way up', () => {
    const peak = (sound: Stereo) => Math.max(peakOf(sound.left), peakOf(sound.right));
    expect(HEADROOM * (peak(music) + peak(effects))).toBeLessThan(1);
    for (const { left, right } of [music, effects])
      expect(Math.max(Math.abs(left.at(-1) ?? 1), Math.abs(right.at(-1) ?? 1))).toBeLessThan(0.01);
  });
});
