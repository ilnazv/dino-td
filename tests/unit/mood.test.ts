import { describe, expect, it } from 'vitest';
import { valleyLevel } from '../../src/data/levels';
import { moodOf, nextBeat } from '../../src/sound/mood';

describe('the mood of the music', () => {
  const level = { ...valleyLevel, startingLives: 20 };

  it.each([
    ['ready', 20, 'calm'],
    ['wave', 20, 'wave'],
    ['wave', 6, 'wave'],
    ['wave', 5, 'danger'],
    ['ready', 5, 'calm'],
    ['won', 1, 'calm'],
    ['lost', 0, 'calm'],
  ] as const)('while the game is %s with %i of 20 lives is %s', (status, lives, mood) => {
    expect(moodOf({ status, lives, level })).toBe(mood);
  });
});

describe('the next beat', () => {
  // At 120 beats per minute there is one every half second.
  it('is counted from the start of the tune', () => {
    expect(nextBeat(10.1, 10, 120, 0)).toBeCloseTo(10.5);
    expect(nextBeat(13.7, 10.2, 120, 0)).toBeCloseTo(13.7);
    expect(nextBeat(10, 10, 120, 0)).toBe(10);
  });

  it('is a later one if there is no time to get ready for it', () => {
    expect(nextBeat(10.48, 10, 120, 0.04)).toBeCloseTo(11);
    expect(nextBeat(10.4, 10, 120, 0.04)).toBeCloseTo(10.5);
  });
});
