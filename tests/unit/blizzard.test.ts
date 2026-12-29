import { describe, expect, it } from 'vitest';
import { coldWith, fireAt } from '../../src/data/cold';
import { winterclaw } from '../../src/data/enemies';
import { ice } from '../../src/data/ice';
import { valleyLevel } from '../../src/data/levels';
import { spearThrower, towers } from '../../src/data/towers';
import { winterclawTrial } from '../../src/data/trials';
import { formsOf } from '../../src/sim/forms';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { towerStats } from '../../src/sim/stats';
import { STEP_SECONDS, toSteps } from '../../src/sim/time';
import type { LevelDef, MapDef, Vec2 } from '../../src/sim/types';
import { applyCommand, createWorld, isOver, stepWorld, type World } from '../../src/sim/world';
import { cueOf } from '../../src/sound/cues';

const { firstAfterSeconds, everySeconds, standsSeconds, seconds, rangePercent } =
  winterclaw.blizzard;

/** A straight road through the cold, with a fire that warms the tower on (30, 2) and not the one on (22, 2). */
const map: MapDef = {
  id: 'white',
  width: 41,
  height: 7,
  path: [
    { x: 0, y: 3 },
    { x: 40, y: 3 },
  ],
  cold: coldWith(fireAt(31, 1)),
};
const [inCold, byFire] = [
  { x: 22, y: 2 },
  { x: 30, y: 2 },
];

/** Sends it down the road alone, past two towers. */
function start(on = map): World {
  const level: LevelDef = {
    ...valleyLevel,
    map: on,
    approach: 0,
    towers,
    startingMoney: 5000,
    waves: [[{ enemy: { ...winterclaw, health: 1e6 }, count: 1, start: 0, interval: 1 }]],
  };
  const world = createWorld(level, 1);
  for (const tile of [inCold, byFire])
    applyCommand(world, { type: 'buildTower', tower: spearThrower.id, tile });
  applyCommand(world, { type: 'startWave' });
  return world;
}

/** Seconds at which it raises a blizzard. */
function blizzards(world: World, length: number): number[] {
  const when: number[] = [];
  for (let i = 1; i <= toSteps(length); i++)
    if (stepWorld(world).some(({ type }) => type === 'blizzardRaised')) when.push(i * STEP_SECONDS);
  return when;
}

const wait = (world: World, length: number) => {
  for (let i = 0; i < toSteps(length); i++) stepWorld(world);
};
const ranges = (world: World) => world.towers.map((tower) => towerStats(world, tower).range);
const { range } = spearThrower;
const short = (range * rangePercent) / 100;

describe('the blizzard of Winterclaw', () => {
  it('comes again and again, and Winterclaw stands still meanwhile', () => {
    const world = start();
    const [first = 0] = blizzards(world, firstAfterSeconds + 0.5);
    expect(first).toBeCloseTo(firstAfterSeconds, 0);
    const before = world.enemies[0]?.distance;
    wait(world, standsSeconds - 0.7);
    expect(world.enemies[0]?.distance).toBe(before);
    const [second = 0] = blizzards(world, everySeconds);
    expect(second + 0.5 + standsSeconds - 0.7).toBeCloseTo(everySeconds, 0);
  });

  it('halves how far towers in the cold see, and warm ones go on seeing', () => {
    const world = start();
    expect(ranges(world)).toEqual([range, range]);
    blizzards(world, firstAfterSeconds + 0.5);
    expect(ranges(world)).toEqual([short, range]);
    wait(world, seconds);
    expect(ranges(world)).toEqual([range, range]);
  });

  it('spares a tower as soon as lava warms it', () => {
    const world = start();
    blizzards(world, firstAfterSeconds + 0.5);
    const lava = towers
      .flatMap(formsOf)
      .find(({ attack }) => attack.kind === 'slow' && attack.burns);
    const [tower] = world.towers;
    if (!lava || !tower) throw new Error('There is none');
    world.towers.push({ ...tower, id: 99, def: lava, tile: { x: 21, y: 2 } });
    expect(towerStats(world, tower).range).toBe(range);
  });

  it('does not add up with mud', () => {
    const world = start();
    blizzards(world, firstAfterSeconds + 0.5);
    for (const tower of world.towers) tower.mud = { rangePercent, stepsLeft: 100 };
    expect(ranges(world)).toEqual([short, short]);
  });

  it('leaves every tower next to the road enough to reach it', () => {
    for (const def of towers.flatMap(formsOf))
      expect((def.range * rangePercent) / 100).toBeGreaterThanOrEqual(1);
  });

  it('does not change what a tower that is only picked is shown with', () => {
    const world = start();
    blizzards(world, firstAfterSeconds + 0.5);
    expect(towerStats(world, { def: spearThrower, tile: inCold }).range).toBe(range);
  });

  it('does nothing where it is never cold', () => {
    const world = start({ ...map, cold: undefined });
    blizzards(world, firstAfterSeconds + 0.5);
    expect(ranges(world)).toEqual([range, range]);
  });

  it('waits until there is no ice under its feet', () => {
    const line = [
      { x: 4, y: -9 },
      { x: 4, y: 16 },
    ];
    const world = start({ ...map, river: { line, width: 6, ice } });
    const [first = 0] = blizzards(world, 60);
    expect(first).toBeGreaterThan(firstAfterSeconds + 1);
  });

  it('is saved, and is over with the wave', () => {
    const world = start();
    wait(world, firstAfterSeconds + 1);
    const loaded = loadWorld(world.level, JSON.parse(JSON.stringify(saveWorld(world))));
    expect(loaded).toEqual({ ...world, rng: loaded.rng });
    world.enemies = [];
    stepWorld(world);
    expect(world.blizzard).toBeNull();
  });

  it('can be heard', () => {
    const enemy = { id: 1, def: winterclaw };
    expect(cueOf({ type: 'blizzardRaised', enemy })).toBe('blizzard');
  });
});

/** Plays the trial level with these towers. */
function play(tiles: readonly Vec2[]): World {
  const world = createWorld(winterclawTrial, 1);
  for (const tile of tiles) {
    applyCommand(world, { type: 'buildTower', tower: 'catapult', tile });
    applyCommand(world, { type: 'upgradeTower', id: world.nextTowerId - 1, to: 'bigBoulder' });
  }
  applyCommand(world, { type: 'startWave' });
  while (!isOver(world)) stepWorld(world);
  return world;
}

describe('the trial level of Winterclaw', () => {
  const warm = [2, 3, 4].map((x) => ({ x, y: 3 })).concat([8, 9, 10].map((x) => ({ x, y: 5 })));
  const cold = [1, 6, 7].map((x) => ({ x, y: 3 })).concat([6, 7, 11].map((x) => ({ x, y: 5 })));

  it('can be won with towers by the fires, and also in the cold', () => {
    for (const tiles of [warm, cold]) {
      const world = play(tiles);
      expect(world.towers).toHaveLength(tiles.length);
      expect(world.status).toBe('won');
    }
  });
});
