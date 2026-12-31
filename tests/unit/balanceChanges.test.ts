import { describe, expect, it } from 'vitest';
import { parseChanges, withChanges } from '../../scripts/balance/changes';
import { hollowLevels } from '../../src/data/hollow';
import { valleyLevel } from '../../src/data/levels';
import { dinosOf } from '../../src/sim/eggs';
import { towerStats } from '../../src/sim/stats';
import { createWorld } from '../../src/sim/world';

const parse = (...texts: string[]) => parseChanges(texts, valleyLevel);

describe('numbers to try', () => {
  it('counts each kind once when planning for the flight at the Roost', () => {
    const roost = hollowLevels.find(({ id }) => id === 'nightwings-roost');
    if (!roost) throw new Error('Missing Roost');
    const kinds = dinosOf(roost);
    expect(dinosOf(withChanges(roost, []))).toEqual(kinds);
    const changed = withChanges(roost, parseChanges(['troodon.health=123'], roost));
    expect(dinosOf(changed)).toEqual(
      kinds.map((def) => (def.id === 'troodon' ? { ...def, health: 123 } : def)),
    );
  });

  it('replace those of a tower, its attack, a dino and the level, and leave the game alone', () => {
    const before = structuredClone(valleyLevel);
    const changes = parse('spear.cost=60', 'spear.damage=15', 'triceratops.armor=0');
    const level = withChanges(valleyLevel, [...changes, ...parse('level.startingMoney=500')]);

    const [spear, catapult] = level.towers;
    if (!spear) throw new Error('The level offers no spear thrower');
    const world = createWorld(level, 1);
    expect(towerStats(world, { def: spear, tile: null })).toMatchObject({
      cost: 60,
      attack: { damage: 15 },
    });
    expect(world.money).toBe(500);
    expect(catapult).toEqual(valleyLevel.towers[1]);
    const armors = level.waves.flat().map(({ enemy }) => [enemy.id, enemy.armor]);
    expect(armors).toContainEqual(['triceratops', 0]);
    expect(valleyLevel).toEqual(before);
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
