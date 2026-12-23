import { describe, expect, it } from 'vitest';
import { compy, raptor, triceratops } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { spearThrower, tarSprayer } from '../../src/data/towers';
import { STEP_SECONDS } from '../../src/sim/time';
import type { EnemyDef, TowerDef, Vec2 } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld, type World } from '../../src/sim/world';

type Build = readonly [TowerDef, Vec2];

const weak: TowerDef = {
  ...tarSprayer,
  id: 'weak tar',
  attack: { ...tarSprayer.attack, slowPercent: 10 },
};

/** Sends one enemy down a long straight path along the top row, past these towers. */
function start(enemy: EnemyDef, builds: readonly Build[]): World {
  const world = createWorld(
    {
      ...valleyLevel,
      approach: 0,
      startingMoney: 1000,
      towers: [...valleyLevel.towers, weak],
      map: {
        id: 'straight',
        width: 21,
        height: 5,
        path: [
          { x: 0, y: 0 },
          { x: 20, y: 0 },
        ],
      },
      waves: [[{ enemy, count: 1, start: 0, interval: 1 }]],
    },
    1,
  );
  for (const [tower, tile] of builds)
    applyCommand(world, { type: 'buildTower', tower: tower.id, tile });
  expect(world.towers).toHaveLength(builds.length);
  applyCommand(world, { type: 'startWave' });
  return world;
}

/** Takes a step and returns the only enemy's speed in it, as a share of its full speed. */
function stepSpeed(world: World): number {
  stepWorld(world);
  const [enemy] = world.enemies;
  if (!enemy) throw new Error('The enemy is gone');
  return (enemy.distance - enemy.previousDistance) / (enemy.speed * STEP_SECONDS);
}

describe('tar sprayers', () => {
  it.each([compy, raptor, triceratops])('slow a $id only while it is in range', (enemy) => {
    const world = start(enemy, [[tarSprayer, { x: 10, y: 1 }]]);
    const reach = Math.sqrt(tarSprayer.range ** 2 - 1);
    let slowSteps = 0;
    while (world.status === 'wave') {
      stepWorld(world);
      const [walker] = world.enemies;
      if (!walker) break;
      const inRange = Math.abs(walker.previousDistance - 10) <= reach;
      if (inRange) slowSteps++;
      const moved = walker.distance - walker.previousDistance;
      expect(moved).toBeCloseTo(walker.speed * (inRange ? 0.6 : 1) * STEP_SECONDS, 10);
      expect(walker.slowPercent).toBe(inRange ? 40 : 0);
    }
    expect(slowSteps).toBeGreaterThan(0);
    expect(world.lives).toBe(20 - enemy.livesLost);
  });

  it('do not add up', () => {
    const world = start(raptor, [
      [tarSprayer, { x: 0, y: 1 }],
      [tarSprayer, { x: 1, y: 1 }],
    ]);
    expect(stepSpeed(world)).toBeCloseTo(0.6);
  });

  it('apply the strongest slow, whichever was built first', () => {
    const tiles = [
      { x: 0, y: 1 },
      { x: 1, y: 1 },
    ] as const;
    for (const [first, second] of [
      [weak, tarSprayer],
      [tarSprayer, weak],
    ] as const) {
      const world = start(raptor, [
        [first, tiles[0]],
        [second, tiles[1]],
      ]);
      expect(stepSpeed(world)).toBeCloseTo(0.6);
    }
  });

  it('do no damage and fire no shots', () => {
    const world = start({ ...compy, speed: 0.1 }, [[tarSprayer, { x: 0, y: 1 }]]);
    for (let i = 0; i < 300; i++) {
      stepWorld(world);
      expect(world.shots).toEqual([]);
    }
    expect(world.enemies[0]?.health).toBe(compy.health);
  });

  it('take effect from the next step when built or sold, even while paused', () => {
    const world = start(triceratops, []);
    expect(stepSpeed(world)).toBeCloseTo(1);

    applyCommand(world, { type: 'togglePause' });
    applyCommand(world, { type: 'buildTower', tower: tarSprayer.id, tile: { x: 0, y: 1 } });
    applyCommand(world, { type: 'togglePause' });
    expect(stepSpeed(world)).toBeCloseTo(0.6);

    applyCommand(world, { type: 'togglePause' });
    applyCommand(world, { type: 'sellTower', id: 1 });
    applyCommand(world, { type: 'togglePause' });
    expect(stepSpeed(world)).toBeCloseTo(1);
    expect(world.enemies[0]?.slowPercent).toBe(0);
  });

  it('give spear throwers time for more hits', () => {
    const damageTaken = (builds: readonly Build[]) => {
      const tough = { ...raptor, health: 1000 };
      const world = start(tough, [[spearThrower, { x: 10, y: 1 }], ...builds]);
      while ((world.enemies[0]?.distance ?? 0) < 15) stepWorld(world);
      return tough.health - (world.enemies[0]?.health ?? 0);
    };
    const unslowed = damageTaken([]);
    expect(unslowed).toBeGreaterThan(0);
    expect(damageTaken([[tarSprayer, { x: 11, y: 1 }]])).toBeGreaterThan(unslowed);
  });
});
