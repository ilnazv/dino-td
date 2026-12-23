import { describe, expect, it } from 'vitest';
import { parseChanges, withChanges } from '../../scripts/balance/changes';
import { play } from '../../scripts/balance/play';
import { valleyLevel } from '../../src/data/levels';
import { towerStats } from '../../src/sim/stats';
import { createWorld } from '../../src/sim/world';

const parse = (...texts: string[]) => parseChanges(texts, valleyLevel);

describe('numbers to try', () => {
  it('replace those of a tower, its attack, a dino and the level, and leave the game alone', () => {
    const before = structuredClone(valleyLevel);
    const changes = parse('spear.cost=60', 'spear.damage=15', 'triceratops.armor=0');
    const level = withChanges(valleyLevel, [...changes, ...parse('level.startingMoney=500')]);

    const [spear, catapult] = level.towers;
    if (!spear) throw new Error('The level offers no spear thrower');
    const world = createWorld(level, 1);
    expect(towerStats(world, { def: spear })).toMatchObject({ cost: 60, attack: { damage: 15 } });
    expect(world.money).toBe(500);
    expect(catapult).toEqual(valleyLevel.towers[1]);
    const armors = level.waves.flat().map(({ enemy }) => [enemy.id, enemy.armor]);
    expect(armors).toContainEqual(['triceratops', 0]);
    expect(valleyLevel).toEqual(before);
  });

  it.each([
    ['spear', 'should look like'],
    ['spear.damage=lots', 'should look like'],
    ['trex.health=9', "'trex' is not one of compy, raptor, triceratops, spear"],
    ['spear.armor=1', "'spear' has no number 'armor'"],
    ['raptor.speed=0', 'cannot be 0'],
    ['spear.damage=1.2.3', 'cannot be 1.2.3'],
    ['tar.slowPercent=100', 'cannot be 100'],
  ])('are refused with a clear message: %s', (text, message) => {
    expect(() => parse(text)).toThrow(message);
  });
});

it('a casual player plays the same game again with the same seed', () => {
  const plan = { name: 'mix', buy: ['spear', 'catapult'] };
  const once = play(valleyLevel, plan, 3, 'casual');
  expect(play(valleyLevel, plan, 3, 'casual')).toEqual(once);
});
