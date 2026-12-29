import { describe, expect, it } from 'vitest';
import { thunderfoot } from '../../src/data/enemies';
import { levels } from '../../src/data/levels';
import { riverLevels } from '../../src/data/river';
import { spearThrower } from '../../src/data/towers';
import type { GameEvent } from '../../src/sim/events';
import { isTimeToClear } from '../../src/sim/obstacles';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { toSteps } from '../../src/sim/time';
import type { TowerDef, Vec2 } from '../../src/sim/types';
import { applyCommand, isFree, stepWorld, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

const { firstAfterSeconds, everySeconds, raisesSeconds, radius, stopsSeconds } = thunderfoot.stomps;
const { slabs, leaves } = thunderfoot.sheds;
const lands = toSteps(firstAfterSeconds) + toSteps(raisesSeconds);

/** Harmless, so that only what he does matters. */
const spears = { ...spearThrower, attack: { ...spearThrower.attack, damage: 0 } } as TowerDef;

/** Thunderfoot at the middle of the first road, which runs along y = 0, and towers. */
function start(tiles: readonly Vec2[] = [{ x: 3, y: 1 }]) {
  const [first = { x: 0, y: 0 }, ...others] = tiles;
  const world = fight(spears, first, [3], thunderfoot);
  const [built] = world.towers;
  const [enemy] = world.enemies;
  if (!built || !enemy) throw new Error('Something is missing');
  others.forEach((tile, i) => {
    world.towers.push({ ...built, id: built.id + i + 1, tile });
  });
  Object.assign(enemy, { speed: 0.001 });
  enemy.stompIn = toSteps(firstAfterSeconds);
  return { world, enemy };
}

const step = (world: World, steps = 1) =>
  Array.from({ length: steps }, () => stepWorld(world)).flat();
const count = (events: readonly GameEvent[], type: GameEvent['type']) =>
  events.filter((event) => event.type === type).length;
/** Takes this share of his health at once, and lets the slabs fall. */
function harm({ world, enemy }: ReturnType<typeof start>, share: number) {
  enemy.health -= thunderfoot.health * share;
  return step(world).filter((event) => event.type === 'slabFell');
}

describe('the stomp of Thunderfoot', () => {
  it('stops the towers in its reach, and no others, once the foot lands', () => {
    const { world, enemy } = start([
      { x: 3, y: 1 },
      { x: 3, y: Math.floor(radius) },
      { x: 3, y: Math.floor(radius) + 1 },
    ]);
    step(world, lands - 1);
    expect(enemy.stomping).toBeGreaterThan(0);
    expect(world.towers.every(({ stopped }) => stopped === null)).toBe(true);
    expect(count(step(world), 'stomped')).toBe(1);
    expect(world.towers.map(({ stopped }) => stopped !== null)).toEqual([true, true, false]);
    step(world, toSteps(stopsSeconds));
    expect(world.towers.every(({ stopped }) => stopped === null)).toBe(true);
  });

  it('comes again and again, and he stands still for it', () => {
    const { world, enemy } = start();
    step(world, toSteps(firstAfterSeconds));
    const { distance } = enemy;
    step(world, toSteps(raisesSeconds) - 1);
    expect(enemy.distance).toBe(distance);
    step(world, 2);
    expect(enemy.distance).toBeGreaterThan(distance);
    expect(count(step(world, 2 * toSteps(everySeconds)), 'stomped')).toBe(2);
  });

  it('does not come if he is defeated before', () => {
    const { world } = start();
    step(world, lands - 1);
    world.enemies = [];
    expect(count(step(world), 'stomped')).toBe(0);
  });
});

describe('the slabs on his back', () => {
  it('fall one by one with each fifth of his health, onto the nearest free tile', () => {
    const fallen = start();
    const { world } = fallen;
    expect(harm(fallen, 0.19)).toEqual([]);
    for (let i = 1; i < slabs; i++) {
      expect(harm(fallen, i === 1 ? 0.02 : 1 / slabs)).toHaveLength(1);
      expect(world.obstacles).toHaveLength(i);
    }
    // The tower stands on the nearest one.
    const [first] = world.obstacles;
    expect(first?.def).toBe(leaves);
    expect(Math.abs((first?.tile.x ?? 0) - 3)).toBe(1);
    expect(first?.tile.y).toBe(1);
    expect(isFree(world, first?.tile ?? { x: 0, y: 0 })).toBe(false);
    const tiles = world.obstacles.map(({ tile }) => `${tile.x},${tile.y}`);
    expect(new Set(tiles).size).toBe(tiles.length);
    for (const { tile } of world.obstacles)
      expect(world.pathTiles.has(`${tile.x},${tile.y}`)).toBe(false);
  });

  it('fall together if one hit takes more, and the last one as he falls', () => {
    const fallen = start();
    expect(harm(fallen, 0.5)).toHaveLength(2);
    expect(fallen.enemy.slabs).toBe(3);
  });

  it('land nowhere if no tile is free', () => {
    const fallen = start();
    const { world } = fallen;
    const { width, height } = world.level.map;
    const [built] = world.towers;
    if (!built) throw new Error('No tower');
    for (let i = 0; i < width * height; i++) {
      const tile = { x: i % width, y: Math.floor(i / width) };
      if (isFree(world, tile)) world.towers.push({ ...built, id: 100 + i, tile });
    }
    const [event] = harm(fallen, 0.25);
    expect(event).toMatchObject({ type: 'slabFell', obstacle: null });
    expect(world.obstacles).toEqual([]);
  });

  it('do not land up on a ledge', () => {
    const fallen = start();
    const { world } = fallen;
    const { map } = world.level;
    const tiles = Array.from({ length: map.width }, (_, x) => ({ x, y: 1 }));
    const ledges = { tiles, furtherPercent: 30, dearerPercent: 50 };
    Object.assign(world, { level: { ...world.level, map: { ...map, ledges } } });
    harm(fallen, 0.25);
    expect(world.obstacles[0]?.tile.y).toBe(2);
  });

  it('are cleared by the crew like a boulder', () => {
    const fallen = start();
    const { world } = fallen;
    harm(fallen, 0.25);
    const [slab] = world.obstacles;
    if (!slab) throw new Error('No slab');
    expect(slab.wavesLeft).toBe(1);
    applyCommand(world, { type: 'sendCrew', obstacle: slab.id });
    expect(world.crew?.obstacle).toBe(slab.id);
    // He comes in the last wave, and only later ones would count.
    expect(isTimeToClear(world)).toBe(false);
    expect(isTimeToClear({ ...world, wave: 0 })).toBe(true);
  });

  it('are saved, together with his stomp', () => {
    const fallen = start();
    const { world, enemy } = fallen;
    step(world, lands - 5);
    harm(fallen, 0.25);
    const loaded = loadWorld(world.level, JSON.parse(JSON.stringify(saveWorld(world))));
    expect(loaded.obstacles).toEqual(world.obstacles);
    expect(loaded.nextObstacleId).toBe(world.nextObstacleId);
    const { slabs: left, stomping, stompIn } = enemy;
    expect(loaded.enemies[0]).toMatchObject({ slabs: left, stomping, stompIn });
    expect(step(loaded, 10)).toEqual(step(world, 10));
  });
});

it('Thunderfoot comes in no level yet', () => {
  const dinos = [...levels, ...riverLevels].flatMap(({ waves }) => waves.flat());
  expect(dinos.map(({ enemy }) => enemy.id)).not.toContain(thunderfoot.id);
});
