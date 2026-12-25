import { describe, expect, it } from 'vitest';
import { catapult, spearThrower, tarSprayer, towers } from '../../src/data/towers';
import { formsOf } from '../../src/sim/forms';
import { compareTowers, towerFacts } from '../../src/ui/towerCard';

describe('the description of a tower', () => {
  it('names the numbers that its kind of attack has', () => {
    expect(towerFacts({ ...spearThrower, range: 2.5 })).toEqual([
      ['Cost', String(spearThrower.cost)],
      ['Range', '2.5 tiles'],
      ['Damage', '11'],
      ['Shots per second', '2'],
    ]);
    expect(towerFacts(catapult)).toContainEqual(['Hits within', '1 tile']);
    expect(towerFacts(tarSprayer)).toEqual([
      ['Cost', String(tarSprayer.cost)],
      ['Range', '2 tiles'],
      ['Slows by', '40%'],
    ]);
  });

  it('compares an upgrade with what it replaces, but not the cost', () => {
    const [bigBoulder] = catapult.upgrades;
    expect(compareTowers(catapult, bigBoulder)).toEqual([
      { name: 'Range', before: null, after: '3.5 tiles', effect: 'same' },
      { name: 'Damage', before: '25', after: '42', effect: 'better' },
      { name: 'Shots per second', before: null, after: '0.5', effect: 'same' },
      { name: 'Hits within', before: '1', after: '1.2 tiles', effect: 'better' },
    ]);
    const worse = compareTowers(bigBoulder, catapult).filter(({ effect }) => effect === 'worse');
    expect(worse.map(({ name }) => name)).toEqual(['Damage', 'Hits within']);
  });

  it('says how many throwers there are only where it matters', () => {
    const [, { upgrades, ...before }] = spearThrower.upgrades;
    // With the damage of a spear thrower, so that only the throwers change.
    const pair = { ...before, cost: 50, attack: { ...before.attack, damage: 11 } };
    const [party] = upgrades;
    expect(towerFacts(pair)).toEqual([
      ['Cost', '50'],
      ['Range', '2.5 tiles'],
      ['Throwers', '2'],
      ['Damage', '11'],
      ['Shots per second', '2 each'],
    ]);
    const changes = compareTowers(spearThrower, pair).filter(({ effect }) => effect !== 'same');
    expect(changes).toEqual([{ name: 'Throwers', before: '1', after: '2', effect: 'better' }]);
    expect(compareTowers(pair, party)).toContainEqual({
      name: 'Shots per second',
      before: '2',
      after: '2.2 each',
      effect: 'better',
    });
  });

  it.each(towers.flatMap(formsOf))('is short for $name', ({ description }) => {
    expect(description.length).toBeGreaterThan(10);
    expect(description.length).toBeLessThan(100);
  });
});
