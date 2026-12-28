import { describe, expect, it } from 'vitest';
import { forecast } from '../../scripts/balance/forecast';
import { rankTiles } from '../../scripts/balance/tiles';
import { compy, oryctodromeus } from '../../src/data/enemies';
import { levels, valleyLevel } from '../../src/data/levels';
import { riverLevels } from '../../src/data/river';
import { catapult, spearThrower, tarSprayer } from '../../src/data/towers';
import { trialLevels } from '../../src/data/trials';
import { findTarget } from '../../src/sim/combat';
import { isBelow, tunnelsOf } from '../../src/sim/dig';
import type { GameEvent } from '../../src/sim/events';
import { formsOf } from '../../src/sim/forms';
import { pathLength } from '../../src/sim/path';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { toSteps } from '../../src/sim/time';
import type { EnemyDef, LevelDef, MapDef, TowerDef, Vec2 } from '../../src/sim/types';
import {
  applyCommand,
  createWorld,
  type Enemy,
  type Shot,
  stepWorld,
  type World,
} from '../../src/sim/world';

/** A straight road that is soft from 6 to 14. */
const map: MapDef = {
  id: 'soft',
  width: 21,
  height: 7,
  path: [
    { x: 0, y: 3 },
    { x: 20, y: 3 },
  ],
  softGround: [{ from: { x: 6, y: 3 }, to: { x: 14, y: 3 } }],
};
const middle = { x: 10, y: 4 };
/** So tough that nothing defeats it. */
const digger = { ...oryctodromeus, health: 5000 };
const poisonSpears = formsOf(spearThrower).find(({ id }) => id === 'poisonSpears');
const witchDoctor = formsOf(tarSprayer).find(({ id }) => id === 'witchDoctor');

function start(
  towers: readonly TowerDef[] = [],
  enemy: EnemyDef = digger,
  on: Partial<LevelDef> = {},
): World {
  const level: LevelDef = {
    ...valleyLevel,
    map,
    approach: 0,
    startingMoney: 5000,
    towers: towers.length > 0 ? towers : [spearThrower],
    waves: [[{ enemy, count: 1, start: 0, interval: 1 }]],
    ...on,
  };
  const world = createWorld(level, 1);
  towers.forEach(({ id }, i) => {
    applyCommand(world, { type: 'buildTower', tower: id, tile: { x: 10 + i, y: 4 } });
  });
  expect(world.towers).toHaveLength(towers.length);
  applyCommand(world, { type: 'startWave' });
  stepWorld(world);
  return world;
}

function only(world: World): Enemy {
  const [enemy] = world.enemies;
  if (!enemy) throw new Error('No dino is there');
  return enemy;
}

/** Steps until the dino is this far, and returns what happened. */
function walkTo(world: World, distance: number): GameEvent[] {
  const events: GameEvent[] = [];
  while (only(world).distance < distance) events.push(...stepWorld(world));
  return events;
}

/** Lets a stone land there in the next step. */
function drop(world: World, to: Vec2, special: Partial<Shot> = {}): readonly GameEvent[] {
  world.shots.push({
    id: 999,
    def: catapult,
    towerId: 999,
    thrower: 0,
    from: middle,
    to,
    targetId: 0,
    damage: 25,
    splashRadius: 1,
    line: null,
    ignoresArmor: false,
    throwsBack: 0,
    swarm: null,
    holds: null,
    poison: null,
    age: 0,
    duration: 1,
    ...special,
  });
  return stepWorld(world);
}

const typesOf = (events: readonly GameEvent[]) => events.map(({ type }) => type);

describe('an Oryctodromeus', () => {
  it('goes below at soft ground and comes up at its other end, as fast as it walks', () => {
    const world = start();
    const below: number[] = [];
    let [steps, events] = [0, 0];
    while (world.status === 'wave') {
      events += typesOf(stepWorld(world)).filter((type) => type === 'dinoDug').length;
      const [enemy] = world.enemies;
      if (enemy && isBelow(world, enemy)) below.push(enemy.distance);
      steps++;
    }
    expect(Math.min(...below)).toBeCloseTo(6, 1);
    expect(Math.max(...below)).toBeCloseTo(14, 1);
    expect(events).toBe(1);
    const other = start([], { ...digger, digs: undefined });
    let without = 0;
    while (other.status === 'wave') {
      stepWorld(other);
      without++;
    }
    expect(steps).toBe(without);
  });

  it('stays above on a map without soft ground, and other dinos on any map', () => {
    const { softGround: _, ...hard } = map;
    const worlds = [start([], digger, { map: hard }), start([], compy)];
    for (const world of worlds) {
      walkTo(world, 10);
      expect(isBelow(world, only(world))).toBe(false);
    }
  });

  it.each([
    ['is out of reach of', 8, false],
    ['can be reached before by', 4, true],
    ['can be reached behind by', 15, true],
  ])('%s towers', (_, distance, isSeen) => {
    for (const tower of [spearThrower, catapult, tarSprayer]) {
      const world = start([tower]);
      const [built] = world.towers;
      walkTo(world, distance);
      expect(built && findTarget(world, built, 9) !== null).toBe(isSeen);
    }
  });

  it('is neither slowed nor brewed below, and earth rubs off tar and poison', () => {
    if (!poisonSpears || !witchDoctor) throw new Error('No such upgrade');
    const world = start([witchDoctor]);
    walkTo(world, 5.9);
    const enemy = only(world);
    enemy.tar = { slowPercent: 40, stepsLeft: 1000 };
    enemy.poison = {
      poison: { harmPerSecond: 10, seconds: 100 },
      tower: { id: 1, def: poisonSpears },
      stepsLeft: 6000,
    };
    walkTo(world, 6.2);
    expect(enemy).toMatchObject({ tar: null, poison: null });
    const { health } = enemy;
    let distance = 6.2;
    while (distance < 13.5) {
      stepWorld(world);
      distance = enemy.distance;
      expect(enemy).toMatchObject({ slowPercent: 0, brew: null, health });
    }
    walkTo(world, 14.1);
    expect(enemy.health).toBe(health);
  });

  it('is not hit by a spear that was thrown before it went below', () => {
    const world = start();
    walkTo(world, 6.1);
    const { id, health } = only(world);
    drop(world, middle, { targetId: id, splashRadius: null, def: spearThrower });
    expect(only(world).health).toBe(health);
  });
});

describe('a stone on a tunnel', () => {
  const stunned = toSteps(oryctodromeus.digs.stunnedSeconds);

  it('brings the dino up at once, unharmed, and it stands still for a while', () => {
    const world = start();
    walkTo(world, 8);
    expect(typesOf(drop(world, { x: 8, y: 3 }))).toContain('tunnelFell');
    const enemy = only(world);
    const { distance } = enemy;
    expect(isBelow(world, enemy)).toBe(false);
    expect(enemy.health).toBe(digger.health);
    for (let i = 0; i < stunned; i++) stepWorld(world);
    expect(enemy.distance).toBe(distance);
    stepWorld(world);
    expect(enemy.distance).toBeGreaterThan(distance);
  });

  it('lets towers reach it on the rest of the soft ground, but it digs again at the next one', () => {
    const softGround = [
      { from: { x: 6, y: 3 }, to: { x: 10, y: 3 } },
      { from: { x: 13, y: 3 }, to: { x: 16, y: 3 } },
    ];
    const world = start([], digger, { map: { ...map, softGround } });
    walkTo(world, 7);
    drop(world, { x: 7, y: 3 });
    const enemy = only(world);
    walkTo(world, 9.9);
    expect(isBelow(world, enemy)).toBe(false);
    drop(world, { x: 9.9, y: 3 });
    expect(enemy.health).toBe(digger.health - catapult.attack.damage);
    walkTo(world, 13.1);
    expect(isBelow(world, enemy)).toBe(true);
  });

  it('does nothing further away, or if it is only the stamp of a tar idol', () => {
    const world = start();
    walkTo(world, 8);
    drop(world, { x: 10, y: 3 });
    expect(isBelow(world, only(world))).toBe(true);
    const holds = { seconds: 1, everySeconds: 4, delay: 0 };
    drop(world, { x: 8, y: 3 }, { id: 1000, holds });
    expect(isBelow(world, only(world))).toBe(true);
    expect(only(world).held).toBe(0);
  });

  it('is still felt in a saved game', () => {
    const world = start();
    walkTo(world, 8);
    drop(world, { x: 8, y: 3 }, { def: spearThrower });
    const loaded = loadWorld(world.level, JSON.parse(JSON.stringify(saveWorld(world))));
    for (let i = 0; i < 2 * stunned; i++) {
      stepWorld(world);
      stepWorld(loaded);
    }
    expect(only(loaded)).toEqual(only(world));
    expect(isBelow(loaded, only(loaded))).toBe(false);
  });
});

describe('soft ground', () => {
  it('lies on the road of each map that has some, in order and apart', () => {
    for (const level of trialLevels) {
      const ends = tunnelsOf(level.map).flatMap((tunnel) => [tunnel.starts, tunnel.ends]);
      expect([...ends].sort((a, b) => a - b)).toEqual(ends);
      expect(ends.at(-1) ?? 0).toBeLessThan(pathLength(level.map.path));
    }
  });

  it('is in no level yet that players can reach', () => {
    for (const { map } of [...levels, ...riverLevels]) expect(map.softGround).toBeUndefined();
  });

  it('is no place where simulated players build against those who dig', () => {
    const scoreAt = (enemy: EnemyDef, x: number) =>
      rankTiles(start([], enemy), spearThrower).find(({ tile }) => tile.x === x && tile.y === 4)
        ?.score ?? 0;
    expect(scoreAt(compy, 10)).toBe(scoreAt(compy, 3));
    expect(scoreAt(oryctodromeus, 10)).toBeLessThan(scoreAt(oryctodromeus, 3) / 2);
  });

  it('protects those who dig in the forecasts of simulated players', () => {
    const guess = (enemy: EnemyDef, x: number) => {
      const world = start([], enemy);
      const wave = [{ enemy, count: 10, start: 0, interval: 0.5 }];
      return forecast(world, [{ def: spearThrower, tile: { x, y: 4 } }], wave);
    };
    expect(guess(compy, 10)).toBeCloseTo(guess(compy, 3));
    expect(guess(oryctodromeus, 10)).toBeLessThan(guess(oryctodromeus, 3) / 2);
  });
});
