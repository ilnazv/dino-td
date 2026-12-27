import { describe, expect, it } from 'vitest';
import { crossingLevel, serpentLevel, spiralLevel, valleyLevel } from '../../src/data/levels';
import { catapult, spearThrower, tarSprayer, towers } from '../../src/data/towers';
import { formsOf } from '../../src/sim/forms';
import type { TowerDef } from '../../src/sim/types';
import { compareTowers, goodAgainst, towerFacts } from '../../src/ui/towerCard';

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
      { name: 'Damage', before: '25', after: '110', effect: 'better' },
      { name: 'Shots per second', before: '0.5', after: '0.4', effect: 'worse' },
      { name: 'Hits within', before: '1', after: '1.4 tiles', effect: 'better' },
    ]);
    const worse = compareTowers(bigBoulder, catapult).filter(({ effect }) => effect === 'worse');
    expect(worse.map(({ name }) => name)).toEqual(['Damage', 'Hits within']);
  });

  it('calls a lower top speed for dinos better', () => {
    const [tarPool] = tarSprayer.upgrades;
    const limit = (before: TowerDef, after: TowerDef) =>
      compareTowers(before, after).find(({ name }) => name === 'Dino top speed');
    expect(limit(tarSprayer, tarPool)).toMatchObject({
      before: 'no limit',
      after: '0.9 tiles/s',
      effect: 'better',
    });
    expect(limit(tarPool, tarPool.upgrades[0])).toMatchObject({ before: '0.9', effect: 'better' });
    expect(limit(tarPool, tarSprayer)).toMatchObject({ after: 'no limit', effect: 'worse' });
  });

  it('says how many throwers there are only where it matters', () => {
    const [, { upgrades, ...before }] = spearThrower.upgrades;
    // With the damage and rate of a spear thrower, so that only the throwers change.
    const pair = {
      ...before,
      cost: 50,
      attack: { ...before.attack, damage: 11, shotsPerSecond: 2 },
    };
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
      after: `${party.attack.shotsPerSecond} each`,
      effect: 'better',
    });
  });

  it.each(towers.flatMap(formsOf))('is short for $name', ({ description }) => {
    expect(description.length).toBeGreaterThan(10);
    expect(description.length).toBeLessThan(100);
  });
});

describe('the dinos a tower is good against', () => {
  const [harpooner, huntingPair] = spearThrower.upgrades;
  const names = (level: typeof valleyLevel, def: Parameters<typeof goodAgainst>[1]) =>
    goodAgainst(level, def).map(({ name }) => name);

  it('are the same for both upgrades of a branch', () => {
    const expected = ['Raptor', 'Parasaurolophus'];
    expect(names(serpentLevel, huntingPair)).toEqual(expected);
    expect(names(serpentLevel, huntingPair.upgrades[0])).toEqual(expected);
  });

  it('are only those that come in the level', () => {
    expect(names(valleyLevel, huntingPair)).toEqual(['Raptor']);
    expect(names(spiralLevel, huntingPair)).toEqual(['Raptor', 'Parasaurolophus', 'Stegosaurus']);
    expect(names(spiralLevel, harpooner)).toEqual(['Triceratops', 'Brood Mother']);
  });

  it('are none before a branch is picked', () => {
    expect(names(crossingLevel, spearThrower)).toEqual([]);
  });
});
