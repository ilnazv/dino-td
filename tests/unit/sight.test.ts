import { describe, expect, it } from 'vitest';
import { leaellynasaura, triceratops } from '../../src/data/enemies';
import { catapult, spearThrower, tarSprayer } from '../../src/data/towers';
import { findTarget } from '../../src/sim/combat';
import { isSeen } from '../../src/sim/sight';
import type { TowerDef } from '../../src/sim/types';
import { applyCommand, type Enemy, stepWorld, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

/** Close to all of these dinos. */
const TILE = { x: 7, y: 0 };
const [, , poisonSpears] = spearThrower.upgrades;
const [bigBoulder, stoneNet] = catapult.upgrades;
const [, boilingLava, bitterBrew] = tarSprayer.upgrades;
const { poison } = poisonSpears.attack;

const start = (tower: TowerDef, distances: readonly number[] = [5]) =>
  fight(tower, TILE, distances, leaellynasaura);

function only(world: World): Enemy {
  const [enemy] = world.enemies;
  if (!enemy) throw new Error('No dino is left');
  return enemy;
}

function shotsIn(world: World, seconds: number): number {
  let shots = 0;
  for (let i = 0; i < seconds * 60; i++)
    shots += stepWorld(world).filter(({ type }) => type === 'shotFired').length;
  return shots;
}

describe('a Leaellynasaura', () => {
  it.each([spearThrower, poisonSpears, catapult, bigBoulder, stoneNet])(
    'is no target for the $name',
    (tower) => {
      const world = start(tower);
      expect(findTarget(world, world.towers[0] as World['towers'][number])).toBeNull();
      expect(shotsIn(world, 4)).toBe(0);
    },
  );

  it.each([tarSprayer, boilingLava, bitterBrew])('is a target once the $name marks it', (tower) => {
    const world = start(tower);
    expect(isSeen(world, only(world))).toBe(false);
    stepWorld(world);
    expect(isSeen(world, only(world))).toBe(true);
    Object.assign(world, { level: { ...world.level, towers: [tower, spearThrower] } });
    world.money = 1000;
    applyCommand(world, { type: 'buildTower', tower: spearThrower.id, tile: { x: 5, y: 1 } });
    expect(shotsIn(world, 1)).toBeGreaterThan(0);
  });

  it('is a target for as long as poison sticks to it', () => {
    const world = start(spearThrower);
    const enemy = only(world);
    enemy.health = 1000;
    enemy.poison = { poison, tower: { id: 1, def: poisonSpears }, stepsLeft: 60 };
    expect(shotsIn(world, 0.9)).toBeGreaterThan(0);
    shotsIn(world, 1);
    expect(enemy.poison).toBeNull();
    expect(shotsIn(world, 3)).toBe(0);
  });

  it('is harmed by a stone that was meant for another', () => {
    const world = start(catapult, [5, 5.2]);
    const [hidden, other] = world.enemies as [Enemy, Enemy];
    Object.assign(other, { def: { ...triceratops, speed: 0.01 }, health: 600 });
    const before = hidden.health;
    expect(shotsIn(world, 4)).toBeGreaterThan(0);
    expect(hidden.health).toBeLessThan(before);
  });

  it('does not draw the stones for crowds', () => {
    const world = start(stoneNet, [5, 5.1, 5.2, 1.5]);
    const last = world.enemies[3] as Enemy;
    const near = { ...world.towers[0], tile: { x: 3, y: 1 } } as World['towers'][number];
    Object.assign(last, { def: triceratops, health: 600 });
    expect(findTarget(world, near)?.id).toBe(last.id);
  });
});

it('every other dino is seen without that', () => {
  const world = fight(spearThrower, TILE, [5], triceratops);
  expect(isSeen(world, only(world))).toBe(true);
});
