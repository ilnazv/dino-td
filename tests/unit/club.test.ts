import { describe, expect, it } from 'vitest';
import { ankylosaurus, triceratops } from '../../src/data/enemies';
import { levels } from '../../src/data/levels';
import { riverLevels } from '../../src/data/river';
import { spearThrower, tarSprayer } from '../../src/data/towers';
import { findTarget } from '../../src/sim/combat';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { isStopped, stopTower } from '../../src/sim/stopped';
import { toSteps } from '../../src/sim/time';
import type { TowerDef, Vec2 } from '../../src/sim/types';
import { type Enemy, stepWorld, type Tower, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

const { everySeconds, standsSeconds, hitsAfterSeconds, stopsSeconds } = ankylosaurus.club;
const hits = toSteps(hitsAfterSeconds);

/** Harmless, so that only the club matters. */
const spears = { ...spearThrower, attack: { ...spearThrower.attack, damage: 0 } } as TowerDef;

/** One dino on the road, which runs along y = 0 up to x = 6, and towers in the order in which they were built. */
function start(
  distance: number,
  tiles: readonly Vec2[],
  { speed = 0.001, tower = spears }: { speed?: number; tower?: TowerDef } = {},
): { world: World; enemy: Enemy; towers: readonly Tower[] } {
  const [first = { x: 0, y: 0 }, ...others] = tiles;
  const world = fight(tower, first, [distance], ankylosaurus);
  const [built] = world.towers;
  const [enemy] = world.enemies;
  if (!built || !enemy) throw new Error('Something is missing');
  others.forEach((tile, i) => {
    world.towers.push({ ...built, id: built.id + i + 1, tile });
  });
  Object.assign(enemy, { speed });
  return { world, enemy, towers: world.towers };
}

const step = (world: World, steps = 1) =>
  Array.from({ length: steps }, () => stepWorld(world)).flat();
/** The ids of the towers that were hit. */
const blows = (world: World, steps: number) =>
  step(world, steps).flatMap((event) => (event.type === 'towerClubbed' ? [event.tower.id] : []));

describe('an Ankylosaurus', () => {
  it('stands still to swing, and its blow stops the tower', () => {
    const { world, enemy, towers } = start(3, [{ x: 3, y: 1 }]);
    step(world);
    const { distance } = enemy;
    expect(blows(world, hits - 1)).toEqual([]);
    expect(towers[0]?.stopped).toBeNull();
    expect(blows(world, 1)).toEqual([towers[0]?.id]);
    expect(towers[0]?.stopped).not.toBeNull();
    expect(enemy.distance).toBe(distance);
    step(world, toSteps(standsSeconds));
    expect(enemy.distance).toBeGreaterThan(distance);
  });

  it('walks on until it is beside the tower', () => {
    const { world, enemy } = start(1.5, [{ x: 3, y: 1 }], { speed: 1 });
    while (enemy.swinging === 0) step(world);
    expect(enemy.distance).toBeCloseTo(3, 1);
  });

  it('goes for the nearest tower, so a cheap one by the road is a bait', () => {
    const { world, towers } = start(3, [
      { x: 3, y: 2 },
      { x: 3, y: 1 },
    ]);
    expect(blows(world, hits + 1)).toEqual([towers[1]?.id]);
  });

  it('never hits the same tower twice in a row if another is near', () => {
    const near = start(3, [
      { x: 3, y: 1 },
      { x: 3, y: 2 },
    ]);
    const [one, other] = near.towers.map(({ id }) => id);
    const rounds = 3 * toSteps(everySeconds) + hits + 10;
    expect(blows(near.world, rounds)).toEqual([one, other, one, other]);
    const alone = start(3, [{ x: 3, y: 1 }]);
    expect(new Set(blows(alone.world, rounds)).size).toBe(1);
  });

  it('leaves towers alone that are too far from the road', () => {
    const { world } = start(3, [{ x: 3, y: 3 }]);
    expect(blows(world, 2 * toSteps(everySeconds))).toEqual([]);
  });

  it('misses if it is thrown out of reach, defeated or the tower is sold meanwhile', () => {
    const thrown = start(5, [{ x: 5, y: 1 }]);
    step(thrown.world, 2);
    thrown.enemy.thrownBack = 2.5;
    expect(blows(thrown.world, hits)).toEqual([]);
    const defeated = start(3, [{ x: 3, y: 1 }]);
    step(defeated.world, 2);
    defeated.world.enemies = [];
    expect(blows(defeated.world, hits)).toEqual([]);
    const sold = start(3, [{ x: 3, y: 1 }]);
    step(sold.world, 2);
    sold.world.towers = [];
    expect(blows(sold.world, hits)).toEqual([]);
  });

  it('does not start while it is held', () => {
    const { world, enemy } = start(3, [{ x: 3, y: 1 }]);
    enemy.held = hits * 2;
    expect(blows(world, hits * 2)).toEqual([]);
  });

  it('comes in no level yet', () => {
    const dinos = [...levels, ...riverLevels].flatMap(({ waves }) => waves.flat());
    expect(dinos.map(({ enemy }) => enemy)).not.toContain(ankylosaurus);
  });
});

describe('a stopped tower', () => {
  const stopped = (tower: TowerDef = spears) => {
    const started = start(3, [{ x: 3, y: 1 }], { tower });
    // It must not swing as well.
    Object.assign(started.enemy, { def: triceratops });
    const [first] = started.towers;
    if (!first) throw new Error('No tower');
    return { ...started, first };
  };

  it('finds no target, fires nothing and does not reload, and then goes on', () => {
    const { world, first } = stopped();
    first.cooldown = 5;
    stopTower(first, 'blow', stopsSeconds);
    expect(isStopped(world, first)).toBe(true);
    expect(findTarget(world, first)).toBeNull();
    const events = step(world, toSteps(stopsSeconds) - 1);
    expect(events.filter(({ type }) => type === 'shotFired')).toEqual([]);
    expect(first.cooldown).toBe(5);
    expect(step(world, 6).map(({ type }) => type)).toContain('shotFired');
    expect(isStopped(world, first)).toBe(false);
  });

  it('does not slow dinos', () => {
    const { world, enemy, first } = stopped(tarSprayer);
    step(world);
    expect(enemy.slowPercent).toBeGreaterThan(0);
    stopTower(first, 'blow', stopsSeconds);
    enemy.tar = null;
    step(world);
    expect(enemy.slowPercent).toBe(0);
  });

  it('keeps the stop that lasts longer, and they do not add up', () => {
    const { first } = stopped();
    stopTower(first, 'blow', 3);
    stopTower(first, 'blow', 1);
    expect(first.stopped?.stepsLeft).toBe(toSteps(3));
    stopTower(first, 'blow', 4);
    expect(first.stopped?.stepsLeft).toBe(toSteps(4));
  });

  it('is saved, together with the swing of the dino', () => {
    const { world, enemy, towers } = start(3, [{ x: 3, y: 1 }]);
    step(world, hits + 2);
    const loaded = loadWorld(world.level, JSON.parse(JSON.stringify(saveWorld(world))));
    expect(loaded.towers[0]?.stopped).toEqual(towers[0]?.stopped);
    expect(loaded.enemies[0]).toMatchObject({ swinging: enemy.swinging, clubbed: enemy.clubbed });
    step(loaded);
    expect(loaded.towers[0]?.stopped).not.toEqual(towers[0]?.stopped);
  });
});
