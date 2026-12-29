import { describe, expect, it } from 'vitest';
import { ankylosaurus } from '../../src/data/enemies';
import { highlandLevels } from '../../src/data/highlands';
import { levels, valleyLevel } from '../../src/data/levels';
import { riverLevels } from '../../src/data/river';
import { catapult, spearThrower } from '../../src/data/towers';
import { pathLength } from '../../src/sim/path';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { toSteps } from '../../src/sim/time';
import type { TowerDef, Vec2 } from '../../src/sim/types';
import {
  applyCommand,
  createWorld,
  type Enemy,
  stepWorld,
  type Tower,
  type World,
} from '../../src/sim/world';
import { fight } from './helpers/fight';

const { everySeconds, standsSeconds, hitsAfterSeconds } = ankylosaurus.club;
const hits = toSteps(hitsAfterSeconds);

/** Harmless, so that only the club matters. */
const spears = { ...spearThrower, attack: { ...spearThrower.attack, damage: 0 } } as TowerDef;

/** One dino on the road, which runs along y = 0 up to x = 6, and towers in the order in which they were built. */
function start(
  distance: number,
  tiles: readonly Vec2[],
  { speed = 0.001 }: { speed?: number } = {},
): { world: World; enemy: Enemy; towers: readonly Tower[] } {
  const [first = { x: 0, y: 0 }, ...others] = tiles;
  const world = fight(spears, first, [distance], ankylosaurus);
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

  it('comes in Painted Cliffs for the first time, and then two at most are on the road', () => {
    const all = [...levels, ...riverLevels, ...highlandLevels];
    const first = all.find(({ waves }) => waves.flat().some(({ enemy }) => enemy === ankylosaurus));
    expect(first?.id).toBe('painted-cliffs');
    // It also stands still for each blow.
    const walks = 1 - standsSeconds / everySeconds;
    const takes = pathLength(first?.map.path ?? []) / ankylosaurus.speed / walks;
    for (const { enemy, interval } of first?.waves.flat() ?? [])
      if (enemy === ankylosaurus) expect(interval * 2).toBeGreaterThan(takes);
  });

  it('leaves a catapult in Painted Cliffs alone for longer if a cheap tower stands closer to the road', () => {
    const level = highlandLevels.find(({ id }) => id === 'painted-cliffs') ?? valleyLevel;
    const one = { enemy: { ...ankylosaurus, health: 99999 }, count: 1, start: 0, interval: 1 };
    const harmless = { ...catapult, attack: { ...catapult.attack, damage: 0 } } as TowerDef;
    /** Steps in which the catapult is stopped while one walks by. */
    const stopped = (bait: readonly Vec2[]) => {
      const towers = [harmless, spears];
      const world = createWorld({ ...level, towers, startingMoney: 9999, waves: [[one]] }, 1);
      applyCommand(world, { type: 'buildTower', tower: harmless.id, tile: { x: 5, y: 2 } });
      for (const tile of bait) applyCommand(world, { type: 'buildTower', tower: spears.id, tile });
      expect(world.towers.length).toBe(1 + bait.length);
      applyCommand(world, { type: 'startWave' });
      let steps = 0;
      for (let i = 0; i < toSteps(30); i++) {
        stepWorld(world);
        if (world.towers[0]?.stopped) steps++;
      }
      return steps;
    };
    const alone = stopped([]);
    expect(alone).toBeGreaterThan(0);
    expect(stopped([{ x: 5, y: 3 }])).toBeLessThan(alone);
  });

  it('is saved while it swings', () => {
    const { world, enemy, towers } = start(3, [{ x: 3, y: 1 }]);
    step(world, hits + 2);
    const loaded = loadWorld(world.level, JSON.parse(JSON.stringify(saveWorld(world))));
    expect(loaded.towers[0]?.stopped).toEqual(towers[0]?.stopped);
    expect(loaded.enemies[0]).toMatchObject({ swinging: enemy.swinging, clubbed: enemy.clubbed });
    step(loaded);
    expect(loaded.towers[0]?.stopped).not.toEqual(towers[0]?.stopped);
  });
});
