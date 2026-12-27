import { describe, expect, it } from 'vitest';
import { dilophosaurus, triceratops } from '../../src/data/enemies';
import { spearThrower, tarSprayer } from '../../src/data/towers';
import { findTarget } from '../../src/sim/combat';
import { lengthOf } from '../../src/sim/path';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { placeOf } from '../../src/sim/shortcut';
import { towerStats } from '../../src/sim/stats';
import { toSteps } from '../../src/sim/time';
import type { TowerDef } from '../../src/sim/types';
import { type Enemy, stepWorld, type Tower, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

const { everySeconds, aimsSeconds, rangePercent, seconds } = dilophosaurus.spit;
const aims = toSteps(aimsSeconds);

/** Harmless, so that only the mud matters. */
const spears = { ...spearThrower, attack: { ...spearThrower.attack, damage: 0 } } as TowerDef;

/** Dinos that hardly move at these distances, of which only the first can spit, and one tower. */
function start(distances: readonly number[], tower: TowerDef = spears): World {
  const world = fight(tower, { x: 5, y: 4 }, distances, dilophosaurus);
  world.enemies.forEach((enemy, i) => {
    Object.assign(enemy, { speed: 0.001, ...(i > 0 && { def: triceratops }) });
  });
  return world;
}

function first<Item>(items: readonly Item[]): Item {
  const [item] = items;
  if (!item) throw new Error('There is none');
  return item;
}

/** Tiles from a dino to a tower. */
function away(world: World, enemy: Enemy, { tile }: Tower): number {
  const { x, y } = placeOf(world, enemy);
  return lengthOf(x - tile.x, y - tile.y);
}

/** The distance along the road from which this many tiles are left to the tower, from the start of the road on. */
function distanceAt(tiles: number, tower: TowerDef = spears): number {
  for (let distance = 0; distance < 20; distance += 0.05) {
    const world = start([distance], tower);
    if (away(world, first(world.enemies), first(world.towers)) <= tiles) return distance;
  }
  throw new Error('It never gets that close');
}

const step = (world: World, steps = 1) =>
  Array.from({ length: steps }, () => stepWorld(world)).flat();
const spits = (world: World, steps: number) =>
  step(world, steps).filter(({ type }) => type === 'mudSpat').length;

const near = distanceAt(2);

describe('a Dilophosaurus', () => {
  it('stands still to aim, and then covers the tower in mud', () => {
    const world = start([near]);
    expect(spits(world, 1)).toBe(0);
    const { distance } = first(world.enemies);
    expect(spits(world, aims - 1)).toBe(0);
    expect(first(world.enemies).distance).toBe(distance);
    expect(first(world.towers).mud).toBeNull();
    expect(spits(world, 1)).toBe(1);
    expect(first(world.towers).mud).not.toBeNull();
  });

  it('spits again and again', () => {
    const world = start([near]);
    expect(spits(world, 2 * toSteps(everySeconds) + aims + 1)).toBe(3);
  });

  it('spits at no tower that is too far away', () => {
    const world = start([distanceAt(3.2)]);
    expect(spits(world, 2 * toSteps(everySeconds))).toBe(0);
  });

  it('chooses the nearest tower', () => {
    const world = start([near]);
    const far = first(world.towers);
    const { x, y } = placeOf(world, first(world.enemies));
    world.towers.push({ ...far, id: 7, tile: { x, y: y + 1 } });
    step(world, aims + 1);
    expect(world.towers.map(({ mud }) => mud !== null)).toEqual([false, true]);
  });

  it('never spits if it is defeated while it aims', () => {
    const world = start([near, near]);
    step(world, aims - 2);
    first(world.enemies).health = 0;
    world.enemies = world.enemies.slice(1);
    expect(spits(world, aims)).toBe(0);
  });

  it('does not start while it is held', () => {
    const world = start([near]);
    first(world.enemies).held = aims * 2;
    expect(spits(world, aims * 2)).toBe(0);
  });
});

describe('a tower covered in mud', () => {
  const muddy = (...args: Parameters<typeof start>) => {
    const world = start(...args);
    step(world, aims + 1);
    return { world, tower: first(world.towers) };
  };

  it('sees half as far until the mud is dry', () => {
    const { world, tower } = muddy([near]);
    // Only this one time.
    first(world.enemies).spitIn = Number.POSITIVE_INFINITY;
    expect(towerStats(world, tower).range).toBeCloseTo((spears.range * rangePercent) / 100);
    step(world, toSteps(seconds) - 1);
    expect(tower.mud).not.toBeNull();
    step(world);
    expect(tower.mud).toBeNull();
    expect(towerStats(world, tower).range).toBe(spears.range);
  });

  it('does not see a dino that is further away than that', () => {
    const { world, tower } = muddy([near]);
    expect(away(world, first(world.enemies), tower)).toBeGreaterThan(spears.range / 2);
    expect(findTarget(world, tower)).toBeNull();
    tower.mud = null;
    expect(findTarget(world, tower)).not.toBeNull();
  });

  it('slows only those close to it with tar', () => {
    const tar: TowerDef = { ...tarSprayer, range: 2.6 };
    const close = distanceAt(1.1, tar);
    const { world, tower } = muddy([distanceAt(2, tar), close], tar);
    first(world.enemies).tar = null;
    step(world, toSteps(1));
    const [edge, inside] = world.enemies.map(({ slowPercent }) => slowPercent);
    expect(tower.mud).not.toBeNull();
    expect(edge).toBe(0);
    expect(inside).toBeGreaterThan(0);
  });

  it('is saved with its mud', () => {
    const { world, tower } = muddy([near]);
    const loaded = loadWorld(world.level, JSON.parse(JSON.stringify(saveWorld(world))));
    expect(first(loaded.towers).mud).toEqual(tower.mud);
    step(loaded);
    expect(first(loaded.towers).mud).not.toEqual(tower.mud);
  });
});
