import { Group } from 'three';
import { describe, expect, it } from 'vitest';
import { inspect } from '../../scripts/tune/inspect';
import { loudnessOf, peakOf } from '../../scripts/tune/measure';
import { moments, renderIntro } from '../../src/audio/introScore';
import { SAMPLE_RATE } from '../../src/audio/mix';
import { secondsPerStep } from '../../src/audio/tune';
import { introTunes, levelTune } from '../../src/data/tunes';
import { Film } from '../../src/render/films/film';
import type { FilmSet } from '../../src/render/films/filmSet';
import { lines } from '../../src/render/films/lines';
import { THROW } from '../../src/render/films/stand';
import { BLINK, FALL, REARS } from '../../src/render/films/thrown';
import { HEADROOM } from '../../src/sound/output';

describe('the sound of the intro', { timeout: 30_000 }, () => {
  const { music, effects } = renderIntro(introTunes);
  const film = new Film({ road: new Group() } as unknown as FilmSet);
  const during = (sound: Float32Array, from: number, to: number) =>
    sound.subarray(from * SAMPLE_RATE, to * SAMPLE_RATE);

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
    expect(music.length).toBe(film.seconds * SAMPLE_RATE);
    // The drums stop with the hit, and the title comes on a beat.
    const [, stand] = introTunes;
    const bar = 16 * secondsPerStep(stand);
    expect(Math.abs(moments.run + 4 * bar - moments.hit)).toBeLessThan(0.1);
    expect(moments.run + 6 * bar).toBeCloseTo(moments.title);
  });

  it('is silent at once when everything stands still, until the eyes blink', () => {
    expect(peakOf(during(music, 5, 5.9))).toBeGreaterThan(0.1);
    expect(peakOf(during(music, moments.still, moments.run))).toBe(0);
    expect(peakOf(during(effects, 0, 5.8))).toBeGreaterThan(0.05);
    expect(peakOf(during(effects, moments.still, moments.blink - 0.3))).toBe(0);
    expect(peakOf(during(effects, moments.blink - 0.3, moments.blink + 0.3))).toBeGreaterThan(0.02);
  });

  it('has drums from the first moment of the run', () => {
    expect(peakOf(during(music, moments.run, moments.run + 0.2))).toBeGreaterThan(0.1);
  });

  it('is not distorted, and about as loud as a level', () => {
    let peak = 0;
    for (let i = 0; i < music.length; i++)
      peak = Math.max(peak, Math.abs((music[i] ?? 0) + (effects[i] ?? 0)));
    expect(HEADROOM * peak).toBeLessThan(1);
    const level = Math.max(...inspect(levelTune).map(({ sound }) => loudnessOf(sound)));
    expect(loudnessOf(music)).toBeLessThan(level + 1);
    expect(loudnessOf(music)).toBeGreaterThan(level - 8);
    expect(Math.abs(music.at(-1) ?? 1)).toBeLessThan(0.01);
  });

  it.each(introTunes)('$id has no problems', (tune) => {
    for (const { problems } of inspect(tune)) expect(problems).toEqual([]);
  });
});
