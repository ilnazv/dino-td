import { describe, expect, it } from 'vitest';
import { valleyLevel } from '../../src/data/levels';
import { worlds } from '../../src/data/worlds';
import { livesFor, starsFor } from '../../src/sim/stars';
import { reasonFor } from '../../src/ui/stars';

describe('stars', () => {
  it.each([
    [20, 3],
    [19, 2],
    [10, 2],
    [9, 1],
    [1, 1],
  ] as const)('for a win with %i lives left are %i', (lives, stars) => {
    expect(starsFor(valleyLevel, lives)).toBe(stars);
  });

  it('take more lives the more there are, on every level', () => {
    for (const { level } of worlds.flatMap(({ places }) => places)) {
      expect(livesFor(3, level)).toBeGreaterThan(livesFor(2, level));
      expect(livesFor(2, level)).toBeGreaterThan(livesFor(1, level));
    }
  });
});

describe('the reason for the stars', () => {
  it.each([
    [20, null, 'No life lost.'],
    [19, null, '1 life lost. Lose none for 3 stars.'],
    [4, 1, '16 lives lost. Keep 10 or more for 2 stars.'],
    [14, 3, '6 lives lost. Lose none for 3 stars. Your best is still 3 stars.'],
  ] as const)('with %i lives left and a best of %s is told', (lives, best, reason) => {
    expect(reasonFor(valleyLevel, lives, best)).toBe(reason);
  });
});
