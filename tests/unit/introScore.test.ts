import { Group } from 'three';
import { describe, expect, it } from 'vitest';
import { inspect } from '../../scripts/tune/inspect';
import { loudnessOf, peakOf } from '../../scripts/tune/measure';
import { renderIntroEffects } from '../../src/audio/introEffects';
import { renderIntroMusic } from '../../src/audio/introMusic';
import { BEAT, moments } from '../../src/audio/introScore';
import { SAMPLE_RATE } from '../../src/audio/mix';
import type { Stereo } from '../../src/audio/studio/studio';
import { rideTune } from '../../src/data/tunes';
import type { FilmSet } from '../../src/render/films/filmSet';
import { createJungleFilm } from '../../src/render/films/films';
import { lines } from '../../src/render/films/lines';
import { THROW } from '../../src/render/films/stand';
import { BLINK, FALL, REARS } from '../../src/render/films/thrown';
import { HEADROOM } from '../../src/sound/output';

describe('the sound of the intro', { timeout: 180_000 }, () => {
  const [music, effects] = [renderIntroMusic(rideTune), renderIntroEffects()];
  const film = createJungleFilm({ road: new Group() } as unknown as FilmSet);
  /** How loud both are together, for the left ear. */
  const loudness = (from: number, to: number) => {
    const during = (sound: Float32Array) => sound.subarray(from * SAMPLE_RATE, to * SAMPLE_RATE);
    const other = during(effects.left);
    return loudnessOf(during(music.left).map((value, i) => value + (other[i] ?? 0)));
  };

  it('fits the picture', () => {
    const [still = 0, run = 0, raptor = 0, rise = 0] = film.starts.slice(1);
    expect(moments).toMatchObject({ still, run, raptor, end: film.seconds });
    expect(moments.blink).toBeCloseTo(still + BLINK.at);
    expect(moments.rears).toBeCloseTo(still + REARS.from);
    expect(moments.lands).toBeCloseTo(still + FALL.to);
    expect(moments.throws).toBeCloseTo(raptor + THROW.first);
    expect(moments.wait).toBe(THROW.wait);
    expect(moments.hit).toBeLessThan(rise);
    expect(moments.title).toBe(lines.find(({ title }) => title)?.from);
    // The fourth bar ends with the hit.
    expect(Math.abs(moments.run + 16 * BEAT - moments.hit)).toBeLessThan(0.1);
    for (const { left, right } of [music, effects]) {
      expect(left.length).toBe(film.seconds * SAMPLE_RATE);
      expect(right.length).toBe(left.length);
    }
  });

  it('breaks off when everything stands still', () => {
    expect(loudness(5.4, 5.95)).toBeGreaterThan(-25);
    const quiet = [music, effects].flatMap(({ left, right }) => [left, right]);
    for (const sound of quiet)
      expect(peakOf(sound.subarray(moments.still * SAMPLE_RATE, 6.3 * SAMPLE_RATE))).toBeLessThan(
        0.01,
      );
  });

  it('is loudest where the most happens, and builds up to the title', () => {
    const ride = loudness(1, 5);
    const tense = loudness(moments.still + 0.3, moments.blink);
    const run = loudness(moments.run, moments.hit);
    const title = loudness(moments.title, moments.title + 1.5);
    expect(tense).toBeLessThan(ride - 5);
    expect(run).toBeGreaterThan(ride + 2);
    expect(loudness(moments.rears, moments.lands + 0.4)).toBeGreaterThan(ride);
    expect(loudness(18.3, 19)).toBeLessThan(title);
    expect(title).toBeGreaterThan(ride + 2);
    expect(loudness(23.6, 24)).toBeLessThan(title - 6);
  });

  it('is not distorted, also with both volumes all the way up', () => {
    const peak = (sound: Stereo) => Math.max(peakOf(sound.left), peakOf(sound.right));
    expect(HEADROOM * (peak(music) + peak(effects))).toBeLessThan(1);
    for (const { left, right } of [music, effects])
      expect(Math.max(Math.abs(left.at(-1) ?? 1), Math.abs(right.at(-1) ?? 1))).toBeLessThan(0.01);
  });

  it('is wide: the ears hear much the same, but not the same', () => {
    for (const { left, right } of [music, effects]) {
      let [both, one, other] = [0, 0, 0];
      left.forEach((l, i) => {
        const r = right[i] ?? 0;
        both += l * r;
        one += l * l;
        other += r * r;
      });
      const alike = both / Math.sqrt(one * other);
      expect(alike).toBeGreaterThan(0.2);
      expect(alike).toBeLessThan(0.9);
      expect(Math.abs(10 * Math.log10(one / other))).toBeLessThan(2);
    }
  });

  it('has a tune without problems for the ride', () => {
    for (const { problems } of inspect(rideTune)) expect(problems).toEqual([]);
  });
});
