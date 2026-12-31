import { Group } from 'three';
import { describe, expect, it } from 'vitest';
import { loudnessOf, peakOf } from '../../scripts/tune/measure';
import { highlandsMoments } from '../../src/audio/highlandsIntro';
import { introSounds } from '../../src/audio/intros';
import { SAMPLE_RATE } from '../../src/audio/mix';
import { rideTune } from '../../src/data/tunes';
import type { FilmSet } from '../../src/render/films/filmSet';
import { GONE } from '../../src/render/films/highlands/farRock';
import { createHighlandsFilm } from '../../src/render/films/highlands/highlandsFilm';
import { HEADROOM } from '../../src/sound/output';

describe('the sound of the highlands’ intro', { timeout: 180_000 }, () => {
  const score = introSounds['red-highlands'];
  if (!score) throw new Error('Missing sound for the Red Highlands');
  const music = score.music(rideTune);
  const effects = score.effects();
  const { rock, across, turn, title, end } = highlandsMoments;
  const loud = (ear: Float32Array, from: number, to: number) =>
    loudnessOf(ear.subarray(from * SAMPLE_RATE, to * SAMPLE_RATE));

  it('changes with the shots and lasts exactly as long as the film', () => {
    const film = createHighlandsFilm({ road: new Group() } as unknown as FilmSet);
    expect(film.starts[1]).toBeCloseTo(rock);
    expect(rock + GONE).toBeCloseTo(across);
    expect(film.starts[2]).toBeCloseTo(turn);
    expect(film.lines.find((line) => line.title)?.from).toBe(title);
    expect(film.seconds).toBeCloseTo(end);
    for (const { left, right } of [music, effects]) {
      expect(left.length).toBe(end * SAMPLE_RATE);
      expect(right.length).toBe(left.length);
    }
  });

  it('lets the flyer cross from the left ear to the right as it hides the rock', () => {
    const { left, right } = effects;
    const approach = (ear: Float32Array) => loud(ear, across - 0.52, across - 0.03);
    const departure = (ear: Float32Array) => loud(ear, across + 0.03, across + 0.52);
    expect(approach(left)).toBeGreaterThan(approach(right) + 2);
    expect(departure(right)).toBeGreaterThan(departure(left) + 2);
    expect(departure(right)).toBeGreaterThan(loud(right, rock, across - 1) + 6);
  });

  it('leaves room for the question before rising to the title', () => {
    for (const ear of [music.left, music.right]) {
      const flock = loud(ear, 0, rock);
      expect(loud(ear, rock, across - 1)).toBeLessThan(flock - 6);
      expect(loud(ear, across + 0.7, turn)).toBeLessThan(-45);
      expect(loud(ear, turn, title)).toBeGreaterThan(flock);
      expect(loud(ear, title, title + 1.3)).toBeGreaterThan(flock + 4);
    }
  });

  it('fades out and leaves room for both volumes at full', () => {
    for (const side of ['left', 'right'] as const) {
      expect(HEADROOM * (peakOf(music[side]) + peakOf(effects[side]))).toBeLessThan(1);
      for (const ear of [music[side], effects[side]])
        expect(Math.abs(ear.at(-1) ?? 1)).toBeLessThan(0.001);
    }
  });
});
