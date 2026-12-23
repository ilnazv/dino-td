import { describe, expect, it } from 'vitest';
import { compy, raptor, triceratops } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { spearThrower } from '../../src/data/towers';
import type { EnemyDef, LevelDef, Vec2 } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld, type World } from '../../src/sim/world';

/** A long straight path along the top row, with `count` enemies a second apart. */
function straight(enemy: EnemyDef, count = 1): LevelDef {
  return {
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
    waves: [[{ enemy, count, start: 0, interval: 1 }]],
  };
}

function start(level: LevelDef, tiles: readonly Vec2[]): World {
  const world = createWorld(level, 1);
  for (const tile of tiles)
    applyCommand(world, { type: 'buildTower', tower: spearThrower.id, tile });
  expect(world.towers).toHaveLength(tiles.length);
  applyCommand(world, { type: 'startWave' });
  return world;
}

function stepUntil(world: World, done: () => boolean): void {
  for (let i = 0; i < 100_000 && !done(); i++) stepWorld(world);
  expect(done()).toBe(true);
}

describe('spear throwers', () => {
  it('hit an enemy in range twice a second', () => {
    const world = start(straight({ ...raptor, speed: 0.1 }), [{ x: 0, y: 1 }]);
    stepWorld(world);
    const health = [0, 29, 1, 30].map((steps) => {
      for (let i = 0; i < steps; i++) stepWorld(world);
      return world.enemies[0]?.health;
    });
    expect(health).toEqual([40, 40, 30, 20]);
  });

  it('do not hit enemies out of range', () => {
    const world = start(straight(raptor), [{ x: 10, y: 1 }]);
    const reach = Math.sqrt(spearThrower.range ** 2 - 1);
    stepUntil(world, () => (world.enemies[0]?.health ?? raptor.health) < raptor.health);
    const distance = world.enemies[0]?.distance ?? 0;
    expect(distance).toBeGreaterThanOrEqual(10 - reach);
    expect(distance).toBeLessThan(10 - reach + 0.1);
  });

  it('aim at the enemy furthest along the path', () => {
    const slow = { ...triceratops, armor: 0 };
    const world = start(straight(slow, 2), [{ x: 5, y: 1 }]);
    stepUntil(world, () => (world.enemies[1]?.distance ?? 0) > 4);
    const [first, second] = world.enemies;
    expect(first?.distance).toBeGreaterThan(second?.distance ?? 0);
    expect(first?.health).toBeLessThan(slow.health);
    expect(second?.health).toBe(slow.health);
  });

  it('lose armor from each hit, and never heal', () => {
    const tank = start(straight(triceratops), [{ x: 0, y: 1 }]);
    stepWorld(tank);
    expect(tank.enemies[0]?.health).toBe(triceratops.health - 2);

    const wall = start(straight({ ...triceratops, armor: 99 }), [{ x: 0, y: 1 }]);
    stepWorld(wall);
    expect(wall.enemies[0]?.health).toBe(triceratops.health);
  });

  it('do not attack while the game is paused', () => {
    const world = start(straight(raptor), [{ x: 0, y: 1 }]);
    stepWorld(world);
    applyCommand(world, { type: 'togglePause' });
    for (let i = 0; i < 120; i++) stepWorld(world);
    expect(world.enemies[0]?.health).toBe(raptor.health - spearThrower.attack.damage);
  });
});

describe('shots', () => {
  const slow = { ...raptor, speed: 0.1 };

  it('fly from the tower to where the target was, then disappear', () => {
    const world = start(straight(slow), [{ x: 0, y: 1 }]);
    expect(world.shots).toEqual([]);
    stepWorld(world);
    const to = { x: world.enemies[0]?.distance, y: 0 };
    expect(world.shots).toEqual([
      {
        id: 1,
        def: spearThrower,
        towerId: 1,
        from: { x: 0, y: 1 },
        to,
        targetId: 1,
        harm: 10,
        age: 0,
        duration: 9,
      },
    ]);
    for (let i = 0; i < 9; i++) stepWorld(world);
    expect(world.shots).toMatchObject([{ id: 1, to, age: 9 }]);
    stepWorld(world);
    expect(world.shots).toEqual([]);
    // The next one is fired half a second after the first.
    for (let i = 0; i < 20; i++) stepWorld(world);
    expect(world.shots).toMatchObject([{ id: 2, age: 0 }]);
  });

  it('stand still while the game is paused', () => {
    const world = start(straight(slow), [{ x: 0, y: 1 }]);
    for (let i = 0; i < 4; i++) stepWorld(world);
    applyCommand(world, { type: 'togglePause' });
    for (let i = 0; i < 120; i++) stepWorld(world);
    expect(world.shots).toMatchObject([{ id: 1, age: 3 }]);
    applyCommand(world, { type: 'togglePause' });
    stepWorld(world);
    expect(world.shots).toMatchObject([{ id: 1, age: 4 }]);
  });

  it('keep flying after their target is defeated', () => {
    const world = start(straight({ ...compy, health: 10 }, 2), [{ x: 0, y: 1 }]);
    stepWorld(world);
    expect(world.enemies).toEqual([]);
    stepWorld(world);
    expect(world.shots).toMatchObject([{ id: 1, age: 1 }]);
  });

  it('can still be seen when they end the wave', () => {
    // The dino reaches the second tower, which defeats it, while the first one's shot is flying.
    const world = start(straight({ ...compy, speed: 6 }), [
      { x: 2, y: 1 },
      { x: 2, y: 2 },
    ]);
    stepWorld(world);
    expect(world.shots).toHaveLength(1);
    for (let i = 0; i < 9 && world.status === 'wave'; i++) stepWorld(world);
    expect(world.status).toBe('won');
    expect(world.shots).toMatchObject([{ id: 1 }, { id: 2, age: 0 }]);
  });
});

describe('defeated dinos', () => {
  it('disappear, pay their reward once and cost no lives', () => {
    // Two towers strike the last blow in the same step.
    const world = start(straight({ ...compy, health: 10 }), [
      { x: 0, y: 1 },
      { x: 1, y: 1 },
    ]);
    stepWorld(world);
    expect(world).toMatchObject({
      status: 'won',
      enemies: [],
      lives: 20,
      money: 50 + compy.reward,
    });
  });

  it('make a defended wave end with more money and lives than an undefended one', () => {
    const play = (tiles: readonly Vec2[]) => {
      const world = start(valleyLevel, tiles);
      const moneyAtStart = world.money;
      stepUntil(world, () => world.status !== 'wave');
      return { earned: world.money - moneyAtStart, lives: world.lives };
    };
    const undefended = play([]);
    const defended = play([
      { x: 3, y: 4 },
      { x: 5, y: 4 },
    ]);
    expect(undefended.earned).toBe(0);
    expect(defended.earned).toBeGreaterThan(0);
    expect(defended.lives).toBeGreaterThan(undefended.lives);
  });
});
