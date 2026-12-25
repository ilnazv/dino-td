import { describe, expect, it } from 'vitest';
import { parseChanges, withChanges } from '../../scripts/balance/changes';
import { spiralLevel, valleyLevel } from '../../src/data/levels';
import { towerStats } from '../../src/sim/stats';
import type { LevelDef } from '../../src/sim/types';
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

  it('keep the dinos of later waves as much tougher when their health changes', () => {
    const health = (level: LevelDef) =>
      level.waves.flat().flatMap(({ enemy }) => (enemy.id === 'triceratops' ? enemy.health : []));
    // Twice as much as the first ones have.
    const twice = `triceratops.health=${2 * (health(spiralLevel)[0] ?? 0)}`;
    const doubled = withChanges(spiralLevel, parseChanges([twice], spiralLevel));
    expect(new Set(health(spiralLevel)).size).toBeGreaterThan(1);
    expect(health(doubled)).toEqual(health(spiralLevel).map((each) => each * 2));
  });

  it('replace those of an upgrade, and leave its tower alone', () => {
    const level = withChanges(valleyLevel, parse('stoneNet.cost=10', 'stoneNet.splashRadius=2'));
    const [, before] = valleyLevel.towers;
    const [, catapult] = level.towers;
    const [bigBoulder, stoneNet] = catapult?.upgrades ?? [];
    expect(stoneNet).toMatchObject({ cost: 10, attack: { splashRadius: 2 } });
    expect(bigBoulder).toEqual(before?.upgrades?.[0]);
    expect(catapult).toMatchObject({ cost: before?.cost, attack: before?.attack });
  });

  it('replace those of a part of an attack', () => {
    const level = withChanges(valleyLevel, parse('poisonSpears.poison.seconds=9'));
    const [, , poisonSpears] = level.towers[0]?.upgrades ?? [];
    const [, , before] = valleyLevel.towers[0]?.upgrades ?? [];
    if (before?.attack.kind !== 'direct') throw new Error('No poison spears');
    const poison = { ...before.attack.poison, seconds: 9 };
    expect(poisonSpears?.attack).toEqual({ ...before.attack, poison });
  });

  it.each([
    ['spear', 'should look like'],
    ['spear.damage=lots', 'should look like'],
    ['trex.health=9', "'trex' is not one of compy, raptor, triceratops, spear"],
    ['spear.armor=1', "'spear' has no number 'armor'"],
    ['poisonSpears.poison.sting=1', "has no number 'poison.sting'"],
    ['raptor.speed=0', 'cannot be 0'],
    ['spear.damage=1.2.3', 'cannot be 1.2.3'],
    ['tar.slowPercent=100', 'cannot be 100'],
  ])('are refused with a clear message: %s', (text, message) => {
    expect(() => parse(text)).toThrow(message);
  });
});
