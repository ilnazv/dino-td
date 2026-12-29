import { describe, expect, it } from 'vitest';
import { broodMother, raptor, tyrantKing } from '../../src/data/enemies';
import { spearThrower } from '../../src/data/towers';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { toSteps } from '../../src/sim/time';
import type { EnemyDef, TowerDef } from '../../src/sim/types';
import { stepWorld, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

const { reach, everySeconds, standsSeconds, bitesAfterSeconds, healsTimes } = tyrantKing.devours;
const bites = toSteps(bitesAfterSeconds);

/** The Tyrant King at 3 tiles along the road with half his health, about to snap, and others at these distances. */
function start(others: readonly number[], def: EnemyDef = raptor) {
  const world = fight(spearThrower as TowerDef, { x: 11, y: 8 }, [3, ...others], tyrantKing);
  const [king, ...rest] = world.enemies;
  if (!king) throw new Error('He is missing');
  for (const other of rest)
    Object.assign(other, { def, health: def.health, speed: 0.01, plates: 0 });
  king.health = 3000;
  king.devourIn = 1;
  return { world, king, rest };
}

const step = (world: World, steps = 1) =>
  Array.from({ length: steps }, () => stepWorld(world)).flat();
const meals = (world: World, steps: number) =>
  step(world, steps).flatMap((event) => (event.type === 'dinoDevoured' ? [event.prey.id] : []));

describe('the meals of the Tyrant King', () => {
  it('are the nearest dino, and give him twice the health it had left', () => {
    const { world, king, rest } = start([4.5, 2.5]);
    const [far, near] = rest;
    if (!near) throw new Error('No prey');
    near.health = 50;
    const { money, lives } = world;
    expect(meals(world, bites)).toEqual([]);
    expect(meals(world, 1)).toEqual([near.id]);
    expect(king.health).toBe(3000 + 50 * healsTimes);
    expect(world.enemies.map(({ id }) => id)).toEqual([king.id, far?.id]);
    expect([world.money, world.lives]).toEqual([money, lives]);
  });

  it('never give him more health than he came with', () => {
    const { world, king } = start([3.5]);
    king.health = tyrantKing.health - 10;
    expect(meals(world, bites + 1)).toHaveLength(1);
    expect(king.health).toBe(tyrantKing.health);
  });

  it('do not come if nobody is near, and he walks on hungry', () => {
    const { world, king } = start([3 + reach + 0.5]);
    expect(meals(world, toSteps(everySeconds) - 1)).toEqual([]);
    expect(king.health).toBe(3000);
    expect(king.distance).toBeGreaterThan(3);
  });

  it('are never another boss', () => {
    const { world } = start([3.5], broodMother);
    expect(meals(world, bites + 1)).toEqual([]);
  });

  it('fail if the towers are faster', () => {
    const { world, king } = start([3.5]);
    step(world, bites - 1);
    world.enemies = [king];
    expect(meals(world, 5)).toEqual([]);
    expect(king.health).toBe(3000);
  });

  it('let him stand still, and his prey too until he bites', () => {
    const { world, king, rest } = start([3.5]);
    step(world);
    const before = rest[0]?.distance;
    step(world, bites - 1);
    expect(rest[0]?.distance).toBe(before);
    const { distance } = king;
    step(world, toSteps(standsSeconds) - bites);
    expect(king.distance).toBe(distance);
    step(world, 2);
    expect(king.distance).toBeGreaterThan(distance);
  });

  it('let the prey go if he is defeated before', () => {
    const { world, rest } = start([3.5]);
    step(world, 2);
    world.enemies = [...rest];
    const before = rest[0]?.distance ?? 0;
    step(world, 2);
    expect(rest[0]?.distance).toBeGreaterThan(before);
  });

  it('go on in a saved game', () => {
    const { world, king } = start([3.5]);
    step(world, 3);
    const raptors = [{ enemy: raptor, count: 1, start: 0, interval: 0 }];
    const level = { ...world.level, waves: [...world.level.waves, raptors] };
    const loaded = loadWorld(level, JSON.parse(JSON.stringify(saveWorld(world))));
    const { devouring, devourIn, prey } = king;
    expect(devouring).toBeGreaterThan(0);
    expect(loaded.enemies[0]).toMatchObject({ devouring, devourIn, prey });
  });
});
