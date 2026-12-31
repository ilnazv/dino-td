import { describe, expect, it } from 'vitest';
import { ankylosaurus, compy, pteranodon } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { spearThrower, tarSprayer } from '../../src/data/towers';
import { wingbeat } from '../../src/data/wingbeat';
import { isLit, lightsOn } from '../../src/sim/light';
import { isAwake } from '../../src/sim/mushrooms';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { isSeen } from '../../src/sim/sight';
import { toSteps } from '../../src/sim/time';
import type { LevelDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld, type World } from '../../src/sim/world';

const flyer = { ...pteranodon, carries: undefined, wingbeat };
const at = (x: number) => ({ x, y: 1 });
const [, lava] = tarSprayer.upgrades;

/** Six lights go out, the three fires stay on. The village is on the right. */
const trial: LevelDef = {
  ...valleyLevel,
  approach: 0,
  startingMoney: 1000,
  towers: [spearThrower, tarSprayer, lava],
  waves: [[{ enemy: flyer, count: 1, interval: 1, start: 0 }]],
  map: {
    id: 'wingbeat',
    width: 36,
    height: 7,
    path: [
      { x: 0, y: 2 },
      { x: 3, y: 2 },
      { x: 3, y: 6 },
      { x: 9, y: 6 },
      { x: 9, y: 2 },
      { x: 35, y: 2 },
    ],
    flight: [
      { x: 3, y: 2 },
      { x: 9, y: 2 },
    ],
    dark: {
      lamp: 1,
      lights: [
        { kind: 'crystal', at: at(5), radius: 2 },
        { kind: 'fireflies', at: at(20), radius: 2 },
        { kind: 'campfire', at: at(0), radius: 2 },
        { kind: 'lava', at: at(33), radius: 1.5 },
        { kind: 'mushroom', at: at(10), radius: 2.5 },
        { kind: 'crystal', at: at(30), radius: 2 },
      ],
    },
  },
};

function start(level = trial) {
  const world = createWorld(level, 1);
  applyCommand(world, { type: 'buildTower', tower: lava.id, tile: at(15) });
  applyCommand(world, { type: 'buildTower', tower: spearThrower.id, tile: at(25) });
  applyCommand(world, { type: 'wakeMushroom', tile: at(10) });
  applyCommand(world, { type: 'startWave' });
  stepWorld(world);
  return world;
}

function untilBeat(world: World) {
  for (let i = 0; i < toSteps(20) && !world.blackout; i++) stepWorld(world);
  expect(world.blackout).not.toBeNull();
}

function wait(world: World, steps: number) {
  for (let i = 0; i < steps; i++) stepWorld(world);
}

const lit = (world: World) =>
  lightsOn(world)
    .filter(({ kind }) => kind !== 'campfire' && kind !== 'lava')
    .map(({ at }) => at.x)
    .sort((a, b) => b - a);

describe('one beat of wings', () => {
  it('leaves only fire for 3 seconds, then lights one at a time from the village out to 8 seconds', () => {
    const world = start();
    const all = [30, 25, 20, 15, 10, 5];
    expect(lit(world)).toEqual(all);
    untilBeat(world);
    expect(world.enemies[0]?.distance).toBeCloseTo(10, 0);
    expect(lit(world)).toEqual([]);
    expect(lightsOn(world).map(({ kind }) => kind)).toEqual(['campfire', 'lava', 'lava']);
    expect(isLit(world, at(33), true)).toBe(true);
    expect(isLit(world, at(0))).toBe(true);
    expect(isLit(world, at(15), true)).toBe(true);
    expect(isAwake(world, at(10))).toBe(true);
    expect(isLit(world, at(10))).toBe(false);
    wait(world, toSteps(3) - 1);
    for (const [i, x] of all.entries()) {
      expect(lit(world)).toEqual(all.slice(0, i));
      stepWorld(world);
      expect(lit(world)).toEqual(all.slice(0, i + 1));
      expect(isLit(world, at(x))).toBe(true);
      if (i + 1 < all.length) wait(world, toSteps(1) - 1);
    }
    expect(world.blackout).toBeNull();
  });

  it('keeps new lamps dark until the last return, but lets new lava shine immediately', () => {
    const world = start();
    untilBeat(world);
    applyCommand(world, { type: 'buildTower', tower: lava.id, tile: at(23) });
    expect(isLit(world, at(23), true)).toBe(true);
    expect(lit(world)).toEqual([]);
    wait(world, toSteps(8) - 1);
    expect(lit(world)).not.toContain(23);
    stepWorld(world);
    expect(lit(world)).toContain(23);
  });

  it('follows a moving Glowcap and lets a burst expire while dark', () => {
    const world = start({
      ...trial,
      map: { ...trial.map, dark: { lamp: 1, lights: [], glowing: { [ankylosaurus.id]: 1.5 } } },
      waves: [
        [...(trial.waves[0] ?? []), { enemy: ankylosaurus, count: 1, interval: 1, start: 0 }],
      ],
    });
    world.towers = [];
    const boss = world.enemies.find(({ def }) => def.id === flyer.id);
    const glowcap = world.enemies.find(({ def }) => def.id === ankylosaurus.id);
    if (!boss || !glowcap) throw new Error('Missing enemies');
    boss.distance = 9.999;
    glowcap.distance = 20;
    world.glows.push({ at: at(2), radius: 1.5, stepsLeft: toSteps(6) });
    expect(lightsOn(world)).toHaveLength(2);
    untilBeat(world);
    wait(world, toSteps(3) - 1);
    expect(lightsOn(world)).toEqual([]);
    stepWorld(world);
    expect(lightsOn(world)).toMatchObject([{ kind: 'glow', enemy: glowcap.id }]);
    expect(glowcap.distance).toBeGreaterThan(20);
    wait(world, toSteps(5));
    expect(world.glows).toEqual([]);
    expect(lightsOn(world)).toHaveLength(1);
  });

  it('keeps the same order and timing across a pause, a sale and a saved game', () => {
    const world = start();
    untilBeat(world);
    const tower = world.towers.find(({ tile }) => tile.x === 25);
    if (!tower) throw new Error('No tower');
    applyCommand(world, { type: 'sellTower', id: tower.id });
    applyCommand(world, { type: 'togglePause' });
    wait(world, toSteps(9));
    expect(lit(world)).toEqual([]);
    applyCommand(world, { type: 'togglePause' });
    wait(world, toSteps(4));
    const loaded = loadWorld(trial, JSON.parse(JSON.stringify(saveWorld(world))));
    expect(lit(loaded)).toEqual([30]);
    wait(loaded, toSteps(1));
    expect(lit(loaded)).toEqual([30, 20]);
    expect(lit(world)).toEqual([30]);
  });

  it('keeps tar visible while a crystal is dark, even after the flyer has gone', () => {
    const world = start({
      ...trial,
      waves: [[...(trial.waves[0] ?? []), { enemy: compy, count: 2, interval: 0, start: 0 }]],
    });
    untilBeat(world);
    world.enemies = world.enemies.filter(({ def }) => def.id === compy.id);
    const [one, other] = world.enemies;
    if (!one || !other) throw new Error('No compys');
    one.distance = other.distance = 18;
    one.tar = { stepsLeft: toSteps(1), slowPercent: 40 };
    stepWorld(world);
    expect(isSeen(world, one)).toBe(true);
    expect(isSeen(world, other)).toBe(false);
    expect(lit(world)).toEqual([]);
    world.enemies = [];
    stepWorld(world);
    expect(world.blackout).toBeNull();
  });

  it('leaves the lights alone if the flyer is defeated before its beat', () => {
    const world = start();
    world.enemies = [];
    stepWorld(world);
    expect(world.blackout).toBeNull();
    expect(isLit(world, at(5))).toBe(true);
  });
});
