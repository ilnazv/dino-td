import { describe, expect, it } from 'vitest';
import { raptor } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import type { EnemyDef, TowerDef, Vec2 } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld, type World } from '../../src/sim/world';

/** Stands still at the start of the path, and lives through anything. */
const dummy: EnemyDef = { ...raptor, speed: 0, health: 1000, armor: 0 };

/** Builds these towers beside one enemy's path and takes the first step of a wave. */
function fight(enemy: EnemyDef, towers: readonly TowerDef[]): World {
  const world = createWorld(
    {
      ...valleyLevel,
      approach: 0,
      startingMoney: 1000,
      towers,
      map: {
        id: 'straight',
        width: 21,
        height: 5,
        path: [
          { x: 0, y: 0 },
          { x: 20, y: 0 },
        ],
      },
      waves: [[{ enemy, count: 1, start: 0, interval: 0 }]],
    },
    1,
  );
  towers.forEach((tower, x) => {
    const tile: Vec2 = { x, y: 1 };
    applyCommand(world, { type: 'buildTower', tower: tower.id, tile });
  });
  expect(world.towers).toHaveLength(towers.length);
  applyCommand(world, { type: 'startWave' });
  stepWorld(world);
  return world;
}

const shared = {
  description: 'Only for tests',
  name: 'Newcomer',
  cost: 10,
  range: 3,
};

const sling: TowerDef = {
  ...shared,
  id: 'sling',
  attack: { kind: 'direct', damage: 7, shotsPerSecond: 1, flightTime: 0.25 },
};

const mortar: TowerDef = {
  ...shared,
  id: 'mortar',
  attack: { kind: 'lobbed', damage: 11, shotsPerSecond: 1, splashRadius: 0.5, flightTime: 0.25 },
};

const glue: TowerDef = { ...shared, id: 'glue', attack: { kind: 'slow', slowPercent: 25 } };

const health = (world: World) => world.enemies[0]?.health;

describe('a new tower made only of data', () => {
  it('shoots directly: it hurts when its shot lands, after as long as it says', () => {
    const world = fight(dummy, [sling]);
    expect(world.shots).toMatchObject([{ duration: 15 }]);
    for (let i = 0; i < 14; i++) stepWorld(world);
    expect(health(world)).toBe(dummy.health);
    stepWorld(world);
    expect(health(world)).toBe(dummy.health - 7);
  });

  it('lobs shots: they hurt when they land', () => {
    const world = fight(dummy, [mortar]);
    expect(health(world)).toBe(dummy.health);
    for (let i = 0; i < 15; i++) stepWorld(world);
    expect(health(world)).toBe(dummy.health - 11);
  });

  it('slows', () => {
    // The first step only brings the enemy in, so it takes a second one to move it.
    const world = fight({ ...dummy, speed: 1 }, [glue]);
    stepWorld(world);
    expect(world.enemies[0]?.slowPercent).toBe(25);
    expect(world.shots).toEqual([]);
  });
});

describe('two towers with the same kind of attack', () => {
  it('each fight with their own numbers', () => {
    const heavy: TowerDef = {
      ...sling,
      id: 'heavy sling',
      attack: { kind: 'direct', damage: 20, shotsPerSecond: 0.5, flightTime: 0.5 },
    };
    const world = fight(dummy, [sling, heavy]);
    expect(world.shots.map(({ duration }) => duration)).toEqual([15, 30]);
    for (let i = 0; i < 30; i++) stepWorld(world);
    expect(health(world)).toBe(dummy.health - 27);

    // Over the next second only the faster one is ready again.
    for (let i = 0; i < 60; i++) stepWorld(world);
    expect(health(world)).toBe(dummy.health - 34);
  });
});
