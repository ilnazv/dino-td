import { describe, expect, it } from 'vitest';
import { catapult, spearThrower, tarSprayer, towers } from '../../src/data/towers';
import { formsOf } from '../../src/sim/forms';
import { towerFacts } from '../../src/ui/towerCard';

describe('the description of a tower', () => {
  it('names the numbers that its kind of attack has', () => {
    expect(towerFacts({ ...spearThrower, range: 2.5 })).toEqual([
      ['Cost', '50'],
      ['Range', '2.5 tiles'],
      ['Damage', '11'],
      ['Shots per second', '2'],
    ]);
    expect(towerFacts(catapult)).toContainEqual(['Hits within', '1 tile']);
    expect(towerFacts(tarSprayer)).toEqual([
      ['Cost', '75'],
      ['Range', '2 tiles'],
      ['Slows by', '40%'],
    ]);
  });

  it.each(towers.flatMap(formsOf))('is short for $name', ({ description }) => {
    expect(description.length).toBeGreaterThan(10);
    expect(description.length).toBeLessThan(100);
  });
});
