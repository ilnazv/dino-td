import { describe, expect, it } from 'vitest';
import { dimetrodon, triceratops } from '../../src/data/enemies';
import { spearThrower, tarSprayer } from '../../src/data/towers';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { toSteps } from '../../src/sim/time';
import type { EnemyDef, TowerDef } from '../../src/sim/types';
import { type Enemy, stepWorld, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

const { radius, healthPerSecond } = dimetrodon.warms;
const [, boilingLava] = tarSprayer.upgrades;
/** Far from everyone, so that only the warmth matters. */
const spears: TowerDef = { ...spearThrower, range: 0.1 };

/** Dinos that hardly move at these distances, all of them hurt. */
function start(
  kinds: readonly (readonly [EnemyDef, number])[],
  tower = spears,
  tile = { x: 11, y: 8 },
): World {
  const distances = kinds.map(([, at]) => at);
  const world = fight(tower, tile, distances, dimetrodon);
  world.enemies.forEach((enemy, i) => {
    const def = kinds[i]?.[0] ?? dimetrodon;
    Object.assign(enemy, { def, speed: 0.001, health: def.health / 2 });
  });
  return world;
}

function nth(world: World, n = 0): Enemy {
  const enemy = world.enemies[n];
  if (!enemy) throw new Error('There is none');
  return enemy;
}

/** Health that a dino gets in one second. */
function gained(world: World, enemy: Enemy): number {
  const before = enemy.health;
  for (let i = 0; i < toSteps(1); i++) stepWorld(world);
  return enemy.health - before;
}

describe('a Dimetrodon', () => {
  it('heals others near it, but not itself', () => {
    const world = start([
      [dimetrodon, 3],
      [triceratops, 3 + radius - 0.1],
    ]);
    const before = nth(world).health;
    expect(gained(world, nth(world, 1))).toBeCloseTo(healthPerSecond);
    expect(nth(world).health).toBe(before);
    expect(nth(world).warmed).toBe(0);
    expect(nth(world, 1).warmed).toBe(healthPerSecond);
  });

  it('heals nobody who is too far away', () => {
    const world = start([
      [dimetrodon, 2],
      [triceratops, 2 + radius + 0.1],
    ]);
    expect(gained(world, nth(world, 1))).toBe(0);
  });

  it('heals no faster with another one, but the two heal each other', () => {
    const world = start([
      [dimetrodon, 3],
      [dimetrodon, 3.2],
      [triceratops, 3.4],
    ]);
    const other = nth(world, 1);
    const before = other.health;
    expect(gained(world, nth(world, 2))).toBeCloseTo(healthPerSecond);
    expect(other.health - before).toBeCloseTo(healthPerSecond);
  });

  it('gives nobody more health than it had at first', () => {
    const world = start([
      [dimetrodon, 3],
      [triceratops, 3.4],
    ]);
    nth(world, 1).health = triceratops.health - 1;
    gained(world, nth(world, 1));
    expect(nth(world, 1).health).toBe(triceratops.health);
    stepWorld(world);
    expect(nth(world, 1).warmed).toBe(0);
  });

  it('heals nobody once it is defeated', () => {
    const world = start([
      [dimetrodon, 3],
      [triceratops, 3.4],
    ]);
    stepWorld(world);
    const other = nth(world, 1);
    world.enemies = [other];
    expect(gained(world, other)).toBe(0);
    expect(other.warmed).toBe(0);
  });

  it('is healed by lava, which burns the others', () => {
    const lava: TowerDef = { ...boilingLava, range: 2 };
    const world = start([[dimetrodon, 3]], lava, { x: 3, y: 1 });
    expect(world.towers).toHaveLength(1);
    expect(gained(world, nth(world))).toBeCloseTo(healthPerSecond);
    expect(nth(world).burning).toBe(0);

    const burnt = start([[triceratops, 3]], lava, { x: 3, y: 1 });
    expect(gained(burnt, nth(burnt))).toBeLessThan(0);
  });

  it('gets no more from lava and another one together', () => {
    const lava: TowerDef = { ...boilingLava, range: 2 };
    const both = [
      [dimetrodon, 3],
      [dimetrodon, 3.2],
    ] as const;
    const world = start(both, lava, { x: 3, y: 1 });
    expect(gained(world, nth(world))).toBeCloseTo(healthPerSecond);
  });

  it('goes on in a game that was saved', () => {
    const world = start([
      [dimetrodon, 3],
      [dimetrodon, 3.4],
    ]);
    stepWorld(world);
    const loaded = loadWorld(world.level, JSON.parse(JSON.stringify(saveWorld(world))));
    expect(nth(loaded, 1).warmed).toBe(healthPerSecond);
    expect(gained(loaded, nth(loaded, 1))).toBeCloseTo(gained(world, nth(world, 1)));
  });
});
