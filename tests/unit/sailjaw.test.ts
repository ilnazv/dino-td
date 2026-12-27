import { describe, expect, it } from 'vitest';
import { oldSailjaw } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { spearThrower } from '../../src/data/towers';
import { isDiving } from '../../src/sim/combat';
import { inWater, isFlooded } from '../../src/sim/flood';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { STEP_SECONDS, toSteps } from '../../src/sim/time';
import type { EnemyDef, LevelDef, MapDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld, type World } from '../../src/sim/world';
import { cueOf } from '../../src/sound/cues';

const { firstAfterSeconds, everySeconds, standsSeconds, seconds } = oldSailjaw.floods;

/** A straight road, with a river across it that is wet from 19 to 21 and can flood 2 tiles more. */
const map: MapDef = {
  id: 'deep',
  width: 41,
  height: 7,
  path: [
    { x: 0, y: 3 },
    { x: 40, y: 3 },
  ],
  river: {
    line: [
      { x: 20, y: -5 },
      { x: 20, y: 12 },
    ],
    width: 2,
    floods: 2,
  },
};
const { floods: _, ...calm } = map.river ?? { line: [], width: 1 };

/** Sends him down the road alone, with a tower on the bank and one on dry ground. */
function start(on = map, enemy: EnemyDef = oldSailjaw): World {
  const level: LevelDef = {
    ...valleyLevel,
    map: on,
    approach: 0,
    towers: [spearThrower],
    waves: [[{ enemy: { ...enemy, health: 1e6 }, count: 1, start: 0, interval: 1 }]],
  };
  const world = createWorld(level, 1);
  for (const x of [22, 30])
    applyCommand(world, { type: 'buildTower', tower: spearThrower.id, tile: { x, y: 2 } });
  applyCommand(world, { type: 'startWave' });
  return world;
}

/** Seconds at which he roars. */
function roars(world: World, length: number): number[] {
  const when: number[] = [];
  for (let i = 1; i <= toSteps(length); i++)
    if (stepWorld(world).some(({ type }) => type === 'floodRoared')) when.push(i * STEP_SECONDS);
  return when;
}

const wait = (world: World, length: number) => {
  for (let i = 0; i < toSteps(length); i++) stepWorld(world);
};

describe('Old Sailjaw', () => {
  it('roars again and again, and stands still meanwhile', () => {
    const world = start();
    const [first = 0] = roars(world, firstAfterSeconds + 0.5);
    expect(first).toBeCloseTo(firstAfterSeconds, 0);
    const before = world.enemies[0]?.distance;
    wait(world, standsSeconds - 0.7);
    expect(world.enemies[0]?.distance).toBe(before);
    const [second = 0] = roars(world, everySeconds);
    expect(first + 0.5 + standsSeconds - 0.7 + second - first).toBeCloseTo(everySeconds, 0);
  });

  it('lets the river come over its banks for some seconds, which stops the towers there', () => {
    const world = start();
    wait(world, firstAfterSeconds + seconds - 1);
    expect(world.flood).toBe(2);
    expect(world.towers.map((tower) => isFlooded(world, tower))).toEqual([true, false]);
    // It falls more slowly than it comes.
    wait(world, 9);
    expect(world.flood).toBe(0);
    expect(world.towers.map((tower) => isFlooded(world, tower))).toEqual([false, false]);
  });

  it('floods nothing on a map whose river stays within its banks', () => {
    const world = start({ ...map, river: calm });
    wait(world, firstAfterSeconds + 3);
    expect(world.flood).toBe(0);
  });

  it('dives at a ford, and roars only once he is out of the water', () => {
    const world = start();
    const [enemy] = world.enemies.length > 0 ? world.enemies : (stepWorld(world), world.enemies);
    if (!enemy) throw new Error('He has not come');
    enemy.distance = 19.5;
    enemy.roarIn = 1;
    stepWorld(world);
    expect(isDiving(world, enemy)).toBe(true);
    expect(roars(world, 1)).toEqual([]);
    while (inWater(world, { x: enemy.distance, y: 3 })) stepWorld(world);
    expect(enemy.honking > 0 || roars(world, 0.1).length === 1).toBe(true);
  });

  it('is saved with his flood', () => {
    const world = start();
    wait(world, firstAfterSeconds + 1);
    const loaded = loadWorld(world.level, JSON.parse(JSON.stringify(saveWorld(world))));
    expect(loaded).toEqual({ ...world, rng: loaded.rng });
    wait(world, 5);
    wait(loaded, 5);
    expect(loaded.flood).toBe(world.flood);
  });

  it('has sounds of his own', () => {
    const enemy = { id: 1, def: oldSailjaw };
    expect(cueOf({ type: 'bossArrived', enemy })).toBe('sailjawArrives');
    expect(cueOf({ type: 'floodRoared', enemy })).toBe('sailjawRoars');
  });
});
