import { describe, expect, it } from 'vitest';
import { compy, raptor, triceratops } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { catapult } from '../../src/data/towers';
import type { EnemyDef, LevelDef, Vec2, WaveDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld, type World } from '../../src/sim/world';

const FLIGHT_STEPS = 30;
const still: EnemyDef = { ...triceratops, speed: 0, armor: 0 };
const seeds = Array.from({ length: 50 }, (_, i) => i + 1);

/** Starts a wave on a long straight path along the top row. */
function start(wave: WaveDef, tiles: readonly Vec2[], seed = 1, later: WaveDef[] = []): World {
  const level: LevelDef = {
    ...valleyLevel,
    approach: 0,
    map: {
      id: 'straight',
      width: 21,
      height: 5,
      path: [
        { x: 0, y: 0 },
        { x: 20, y: 0 },
      ],
    },
    waves: [wave, ...later],
    startingMoney: 1000,
    waveRewards: [],
  };
  const world = createWorld(level, seed);
  for (const tile of tiles) applyCommand(world, { type: 'buildTower', tower: catapult.id, tile });
  expect(world.towers).toHaveLength(tiles.length);
  applyCommand(world, { type: 'startWave' });
  return world;
}

const alone = (enemy: EnemyDef): WaveDef => [{ enemy, count: 1, start: 0, interval: 0 }];

function step(world: World, steps: number): void {
  for (let i = 0; i < steps; i++) stepWorld(world);
}

const healths = (world: World) => world.enemies.map((enemy) => enemy.health);

describe('catapults', () => {
  it('aim at where the target is when they fire, and do damage half a second later', () => {
    const world = start(alone(triceratops), [{ x: 0, y: 1 }]);
    step(world, 1);
    const to = { x: world.enemies[0]?.distance, y: 0 };
    expect(world.shots).toMatchObject([{ from: { x: 0, y: 1 }, to, duration: FLIGHT_STEPS }]);

    step(world, FLIGHT_STEPS - 1);
    expect(world.enemies[0]?.distance).toBeGreaterThan(0.4);
    expect(world.shots).toMatchObject([{ to }]);
    expect(healths(world)).toEqual([triceratops.health]);
    step(world, 1);
    expect(healths(world)).toEqual([triceratops.health - 17]);

    // It does no more damage, and goes away.
    step(world, 60);
    expect(healths(world)).toEqual([triceratops.health - 17]);
    expect(world.shots).toEqual([]);
  });

  it('hit everyone within 1 tile of the landing point, less the armor of each', () => {
    // The third one is the target, because those ahead of it are out of range.
    const dinos = [
      { distance: 4.3, armor: 0, lost: 0 },
      { distance: 4.1, armor: 0, lost: 25 },
      { distance: 3.2, armor: 8, lost: 17 },
      { distance: 2.9, armor: 99, lost: 0 },
      { distance: 2.3, armor: 0, lost: 25 },
      { distance: 2.1, armor: 0, lost: 0 },
    ];
    const wave = dinos.flatMap(({ armor }) => alone({ ...still, armor }));
    const world = start(wave, []);
    step(world, 1);
    world.enemies.forEach((enemy, i) => {
      enemy.distance = dinos[i]?.distance ?? 0;
    });
    applyCommand(world, { type: 'buildTower', tower: catapult.id, tile: { x: 0, y: 1 } });
    step(world, 1);
    expect(world.shots).toMatchObject([{ to: { y: 0 } }]);
    expect(world.shots[0]?.to.x).toBeCloseTo(3.2);
    step(world, FLIGHT_STEPS);
    expect(healths(world)).toEqual(dinos.map(({ lost }) => still.health - lost));
  });

  it('fire once every two seconds', () => {
    const world = start(alone(still), [{ x: 0, y: 1 }]);
    step(world, 120);
    expect(world.nextShotId).toBe(2);
    step(world, 1);
    expect(world.nextShotId).toBe(3);
  });

  it('hit several of a group of compys with one stone, though now and then only one', () => {
    const defeated = seeds.map((seed) => {
      const group = { enemy: compy, count: 6, start: 0, interval: 0.25 };
      const world = start([group], [{ x: 10, y: 1 }], seed);
      for (let i = 0; i < 1000 && world.nextShotId === 1; i++) stepWorld(world);
      expect(world.enemies).toHaveLength(6);
      step(world, FLIGHT_STEPS);
      // One stone is enough to defeat a compy.
      return 6 - world.enemies.length;
    });
    expect(Math.min(...defeated)).toBeGreaterThanOrEqual(1);
    expect(defeated.filter((count) => count >= 2).length).toBeGreaterThan(0.9 * seeds.length);
  });

  it.each(seeds)('miss a lone raptor running at full speed (seed %i)', (seed) => {
    const world = start(alone(raptor), [{ x: 10, y: 1 }], seed);
    for (let i = 0; i < 1000 && world.status === 'wave'; i++) {
      stepWorld(world);
      for (const health of healths(world)) expect(health).toBe(raptor.health);
    }
    expect(world.nextShotId).toBeGreaterThan(1);
    expect(world).toMatchObject({ status: 'won', lives: 19, money: 1000 - catapult.cost });
  });

  it('have their shots stand still while the game is paused', () => {
    const world = start(alone(still), [{ x: 0, y: 1 }]);
    step(world, FLIGHT_STEPS);
    applyCommand(world, { type: 'togglePause' });
    step(world, 120);
    expect(world.shots).toMatchObject([{ age: FLIGHT_STEPS - 1 }]);
    expect(healths(world)).toEqual([still.health]);
    applyCommand(world, { type: 'togglePause' });
    step(world, 1);
    expect(healths(world)).toEqual([still.health - catapult.attack.damage]);
  });

  it('can be sold without stopping a shot in the air', () => {
    const world = start(alone(still), [{ x: 0, y: 1 }]);
    step(world, 1);
    applyCommand(world, { type: 'sellTower', id: 1 });
    expect(world.towers).toEqual([]);
    step(world, FLIGHT_STEPS);
    expect(healths(world)).toEqual([still.health - catapult.attack.damage]);
  });

  it('are paid once for a dino that two stones land on together', () => {
    const world = start(alone({ ...compy, speed: 0 }), [
      { x: 0, y: 1 },
      { x: 1, y: 1 },
    ]);
    step(world, 1 + FLIGHT_STEPS);
    expect(world).toMatchObject({ status: 'won', money: 1000 - 2 * catapult.cost + compy.reward });
  });

  it('do no damage in the next wave with a stone from the last one', () => {
    const world = start(alone(still), [{ x: 0, y: 1 }], 1, [alone(still)]);
    step(world, 10);
    // The wave ends while the stone is in the air.
    if (world.enemies[0]) world.enemies[0].distance = world.pathLength;
    step(world, 1);
    expect(world).toMatchObject({ status: 'ready', shots: [{ age: 10 }] });
    applyCommand(world, { type: 'sellTower', id: 1 });
    applyCommand(world, { type: 'startWave' });
    expect(world.shots).toEqual([]);
    step(world, 2 * FLIGHT_STEPS);
    expect(healths(world)).toEqual([still.health]);
  });
});
