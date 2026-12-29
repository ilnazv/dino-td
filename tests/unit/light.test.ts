import { describe, expect, it } from 'vitest';
import { ankylosaurus, kentrosaurus, leaellynasaura, triceratops } from '../../src/data/enemies';
import { darkTrial } from '../../src/data/hollow';
import { levels } from '../../src/data/levels';
import { riverLevels } from '../../src/data/river';
import { catapult, spearThrower, tarSprayer } from '../../src/data/towers';
import { isLit, lightsOn, roadInRange } from '../../src/sim/light';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { isSeen } from '../../src/sim/sight';
import { toSteps } from '../../src/sim/time';
import type { DarkDef, EnemyDef, TowerDef } from '../../src/sim/types';
import { applyCommand, createWorld, isFree, stepWorld, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

const [, boilingLava] = tarSprayer.upgrades;
const LAMP = 1.6;
/** A tower on (7, 0), where the path comes straight at it, and slow dinos at these distances along it. */
const TILE = { x: 7, y: 0 };

function inTheDark(
  tower: TowerDef,
  distances: readonly number[],
  lights: DarkDef['lights'] = [],
  dino: EnemyDef = triceratops,
): World {
  const world = fight(tower, TILE, distances, dino);
  const { level } = world;
  Object.assign(world, {
    level: { ...level, map: { ...level.map, dark: { lamp: LAMP, lights } } },
  });
  return world;
}

function shotsIn(world: World, seconds: number): number {
  let shots = 0;
  for (let i = 0; i < seconds * 60; i++)
    shots += stepWorld(world).filter(({ type }) => type === 'shotFired').length;
  return shots;
}
const seen = (world: World) => world.enemies.map((enemy) => isSeen(world, enemy));

describe('on a dark map', () => {
  it('a tower aims only at what its lamp shows', () => {
    expect(seen(inTheDark(spearThrower, [5, 5.5]))).toEqual([false, true]);
    expect(shotsIn(inTheDark(spearThrower, [5]), 3)).toBe(0);
    expect(shotsIn(inTheDark(spearThrower, [5.5]), 3)).toBeGreaterThan(0);
  });

  it('a campfire shows dinos to every tower in range', () => {
    const fire = { kind: 'campfire', at: { x: 5, y: 1 }, radius: 2 } as const;
    for (const tower of [spearThrower, catapult])
      expect(shotsIn(inTheDark(tower, [5], [fire]), 4)).toBeGreaterThan(0);
    expect(seen(inTheDark(spearThrower, [2.9, 5], [fire]))).toEqual([false, true]);
  });

  it('the lamp of one tower shows dinos to another, until it is sold', () => {
    const world = inTheDark(spearThrower, [5]);
    Object.assign(world.enemies[0] ?? {}, { health: 10000 });
    applyCommand(world, { type: 'buildTower', tower: spearThrower.id, tile: { x: 5, y: 1 } });
    expect(seen(world)).toEqual([true]);
    const [first, second] = world.towers;
    expect(shotsIn(world, 2)).toBeGreaterThan(1);
    expect(first?.def).toBe(second?.def);
    world.towers = world.towers.filter((tower) => tower !== second);
    expect(seen(world)).toEqual([false]);
  });

  it('tar works, and shows whom it sticks to', () => {
    const world = inTheDark(tarSprayer, [5.3]);
    expect(seen(world)).toEqual([false]);
    stepWorld(world);
    expect(world.enemies[0]?.slowPercent).toBeGreaterThan(0);
    expect(seen(world)).toEqual([true]);
  });

  it('lava burns and lights up as far as it reaches', () => {
    const world = inTheDark(boilingLava, [5]);
    expect(lightsOn(world)).toContainEqual({ kind: 'lava', at: TILE, radius: boilingLava.range });
    expect(isLit(world, { x: TILE.x - boilingLava.range + 0.01, y: 0 }, true)).toBe(true);
    expect(isLit(world, { x: TILE.x - boilingLava.range - 0.01, y: 0 })).toBe(false);
  });

  it('a stone also harms those in the dark next to where it lands', () => {
    const world = inTheDark(catapult, [5.3, 5.5]);
    const [dark, lit] = world.enemies;
    expect(seen(world)).toEqual([false, true]);
    const before = dark?.health ?? 0;
    Object.assign(lit ?? {}, { health: 10000 });
    shotsIn(world, 4);
    expect(dark?.health).toBeLessThan(before);
  });

  it('a lamp is too weak to show one that hides, and a campfire is not', () => {
    expect(seen(inTheDark(spearThrower, [5.5], [], leaellynasaura))).toEqual([false]);
    const fire = { kind: 'campfire', at: { x: 5, y: 1 }, radius: 2 } as const;
    expect(seen(inTheDark(spearThrower, [5.5], [fire], leaellynasaura))).toEqual([true]);
  });

  it('says where on the road a planned tower would work, with its own lamp and all other light', () => {
    const crystal = { kind: 'crystal', at: { x: 3, y: 1 }, radius: 1.2 } as const;
    const world = inTheDark(spearThrower, [5], [crystal]);
    world.towers = [];
    const works = (tower: TowerDef, x: number) =>
      roadInRange(world, { def: tower, tile: { x: 5, y: 1 } }).find(
        ({ at }) => at.y === 0 && Math.abs(at.x - x) < 0.21,
      )?.works;
    const long = { ...spearThrower, range: 3.5 };
    expect(works(long, 5)).toBe(true);
    expect(works(long, 3)).toBe(true);
    expect(works(long, 2)).toBe(false);
    expect(works({ ...tarSprayer, range: 3.5 }, 2)).toBe(true);
    // Nothing is lit before it is built.
    expect(isLit(world, { x: 5, y: 0 })).toBe(false);
  });

  const glows = { glowing: { ankylosaurus: 1.5 }, burstGlowSeconds: 6 };
  /** The same world, where dinos glow. */
  function withGlow(world: World): World {
    const { level } = world;
    const { dark } = level.map;
    if (dark)
      Object.assign(world, {
        level: { ...level, map: { ...level.map, dark: { ...dark, ...glows } } },
      });
    return world;
  }

  it('a dino that glows shows those close to it on its way, also ones that hide', () => {
    const world = withGlow(inTheDark(spearThrower, [1, 2.4, 2.6], [], leaellynasaura));
    expect(seen(world)).toEqual([false, false, false]);
    Object.assign(world.enemies[0] ?? {}, { def: ankylosaurus });
    expect(seen(world)).toEqual([true, true, false]);
    // It does not stay there, so nobody plans with it.
    expect(isLit(world, { x: 2, y: 0 })).toBe(true);
    expect(isLit(world, { x: 2, y: 0 }, false, [], false)).toBe(false);
  });

  it('the place of a burst stays lit for 6 seconds, also after loading', () => {
    let world = withGlow(inTheDark(spearThrower, [2, 6], [], kentrosaurus));
    for (const enemy of world.enemies) enemy.health = 1;
    const spot = { x: 5.5, y: 0 };
    Object.assign(world.enemies[0] ?? {}, { health: 1e6 });
    let steps = 0;
    while (world.glows.length === 0 && steps++ < 600) stepWorld(world);
    const [glow] = world.glows;
    expect(glow?.radius).toBe(kentrosaurus.bursts.radius);
    expect(isLit(world, glow?.at ?? spot, true)).toBe(true);
    world = loadWorld(world.level, saveWorld(world));
    world.towers = [];
    let lasted = 0;
    while (world.glows.length > 0 && lasted < 1000) {
      stepWorld(world);
      lasted++;
    }
    expect(Math.abs(lasted - toSteps(6))).toBeLessThanOrEqual(1);
    expect(isLit(world, glow?.at ?? spot)).toBe(false);
  });

  it('a burst leaves no light where it is not dark', () => {
    const world = fight(spearThrower, TILE, [2, 6], kentrosaurus);
    Object.assign(world.enemies[1] ?? {}, { health: 1 });
    let bursts = 0;
    for (let i = 0; i < 300; i++)
      bursts += stepWorld(world).filter(({ type }) => type === 'dinoBurst').length;
    expect(bursts).toBe(1);
    expect(world.glows).toEqual([]);
  });

  it('no tower can stand on a campfire', () => {
    const world = createWorld(darkTrial, 1);
    const [fire] = darkTrial.map.dark?.lights ?? [];
    if (!fire) throw new Error('The trial has no fire');
    expect(isFree(world, fire.at)).toBe(false);
    expect(isFree(world, { x: fire.at.x + 1, y: fire.at.y })).toBe(true);
  });
});

it('has no dark on the maps of the other worlds, where every dino is seen', () => {
  for (const { map } of [...levels, ...riverLevels]) expect(map.dark).toBeUndefined();
  const world = fight(spearThrower, TILE, [1, 5]);
  expect(seen(world)).toEqual([true, true]);
  expect(lightsOn(world)).toEqual([]);
  expect(roadInRange(world, { def: spearThrower, tile: TILE })).toEqual([]);
});
