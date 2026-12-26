import { describe, expect, it } from 'vitest';
import { withChanges } from '../../scripts/balance/changes';
import { broodMother, compy, raptor } from '../../src/data/enemies';
import { spiralLevel } from '../../src/data/levels';
import { catapult, spearThrower, tarSprayer } from '../../src/data/towers';
import { broodOf, dinosOf } from '../../src/sim/eggs';
import type { GameEvent } from '../../src/sim/events';
import { makeHurry } from '../../src/sim/honk';
import { loadWorld, type SavedWorld, saveWorld } from '../../src/sim/save';
import { toSteps } from '../../src/sim/time';
import type { EnemyDef, LevelDef, TowerDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

const { lays } = broodMother;

/** A long level with only her, in which nothing stops her. */
function walk(def: EnemyDef = broodMother, level: LevelDef = spiralLevel): World {
  const waves = [[{ enemy: def, count: 1, start: 0, interval: 0 }]];
  const world = createWorld({ ...level, waves, startingLives: 1000 }, 1);
  applyCommand(world, { type: 'startWave' });
  return world;
}

/** Plays on until something happens, and returns everything until then. */
function until(world: World, type: GameEvent['type']): GameEvent[] {
  const events: GameEvent[] = [];
  for (let i = 0; i < 20_000 && world.status === 'wave'; i++) {
    events.push(...stepWorld(world));
    if (events.some((event) => event.type === type)) return events;
  }
  throw new Error(`${type} never happened`);
}

function first<T>(all: readonly T[]): T {
  const [one] = all;
  if (one === undefined) throw new Error('There is none');
  return one;
}

/** How many of each kind there are. */
const countOf = (defs: readonly EnemyDef[]) => ({
  compys: defs.filter(({ id }) => id === compy.id).length,
  raptors: defs.filter(({ id }) => id === raptor.id).length,
});

/** A pile within reach of a tower, and nobody else who could be aimed at. */
function pileNear(tower: TowerDef, dino: EnemyDef = compy, at = 5): World {
  // The dino is far too tough to fall, and draws the shots.
  const world = fight(tower, { x: 7, y: 0 }, [at], { ...dino, health: 1e6 });
  world.piles.push({
    mother: 99,
    def: broodMother,
    number: 0,
    distance: at,
    health: lays.pileHealth,
    hatchIn: 10_000,
  });
  return world;
}

function play(world: World, seconds: number): GameEvent[] {
  return Array.from({ length: toSteps(seconds) }, () => stepWorld(world)).flat();
}

describe('the Brood Mother', () => {
  it('stands still to lay a pile behind her, and walks on', () => {
    const world = walk();
    until(world, 'bossArrived');
    const early = play(world, lays.firstAfterSeconds - 0.1);
    expect(early.filter(({ type }) => type === 'layingStarted')).toEqual([]);
    until(world, 'layingStarted');
    const mother = first(world.enemies);
    const { distance } = mother;
    play(world, lays.standsSeconds - 0.1);
    expect(mother.distance).toBe(distance);
    expect(world.piles).toEqual([]);
    play(world, 0.2);
    expect(world.piles).toHaveLength(1);
    expect(first(world.piles).distance).toBeCloseTo(distance - lays.behind);
    expect(mother.distance).toBeGreaterThan(distance);
  });

  it('lays worse and worse piles, on the map and not near its end', () => {
    const world = walk();
    const hatched: GameEvent[] = [];
    const starts: number[] = [];
    while (world.status === 'wave') {
      for (const event of stepWorld(world)) {
        if (event.type === 'eggsHatched') hatched.push(event);
        if (event.type === 'layingStarted') starts.push(world.waveStep);
      }
    }
    const piles = hatched.flatMap((event) => (event.type === 'eggsHatched' ? [event.pile] : []));
    expect(piles.slice(0, 6).map((pile) => countOf(broodOf(world, pile)))).toEqual([
      { compys: 10, raptors: 0 },
      { compys: 20, raptors: 0 },
      { compys: 0, raptors: 5 },
      { compys: 10, raptors: 5 },
      { compys: 20, raptors: 10 },
      { compys: 20, raptors: 10 },
    ]);
    for (const { distance } of piles) {
      expect(distance).toBeGreaterThanOrEqual(-0.5);
      expect(distance).toBeLessThan(world.pathLength - lays.stopsBefore);
    }
    const gaps = starts.slice(1).map((start, i) => start - (starts[i] ?? 0));
    expect(new Set(gaps)).toEqual(new Set([toSteps(lays.everySeconds)]));
  });

  it('lays nothing if she falls before the pile is done', () => {
    const world = walk();
    until(world, 'layingStarted');
    play(world, 1);
    world.enemies = [];
    stepWorld(world);
    expect(world.piles).toEqual([]);
    expect(world.status).toBe('won');
  });
});

describe('the Brood Mother, when her eggs hatch,', () => {
  /** Tiles per second that she walks in the next step. */
  const speedOf = (world: World) => {
    const mother = first(world.enemies);
    const before = mother.distance;
    stepWorld(world);
    return (mother.distance - before) * toSteps(1);
  };

  it('walks faster for a while, and only then', () => {
    const world = walk();
    until(world, 'layingStarted');
    play(world, lays.standsSeconds + 1);
    const usual = speedOf(world);
    const events = until(world, 'motherHurried');
    expect(events.filter(({ type }) => type === 'eggsHatched')).toHaveLength(1);
    expect(speedOf(world) / usual).toBeCloseTo(1 + lays.fasterPercent / 100);
    play(world, lays.fasterSeconds - 0.1);
    expect(speedOf(world) / usual).toBeCloseTo(1 + lays.fasterPercent / 100);
    play(world, 0.1);
    expect(speedOf(world)).toBeCloseTo(usual);
  });

  it('starts again instead of adding up, and a honk does not make it weaker', () => {
    const world = walk();
    until(world, 'motherHurried');
    play(world, 2);
    const mother = first(world.enemies);
    const pile = { mother: mother.id, def: broodMother, number: 0, distance: 1, health: 10 };
    world.piles = [1, 1].map((hatchIn, i) => ({ ...pile, number: i, hatchIn }));
    stepWorld(world);
    const hurry = { fasterPercent: lays.fasterPercent, stepsLeft: toSteps(lays.fasterSeconds) - 1 };
    expect(mother.hurry).toEqual(hurry);
    makeHurry(mother, 40, 100);
    expect(mother.hurry).toEqual(hurry);
  });

  it('does not if the whole pile was smashed, or if she is gone', () => {
    const [smashed, gone] = [walk(), walk()];
    for (const world of [smashed, gone]) {
      until(world, 'layingStarted');
      play(world, lays.standsSeconds + 1);
      expect(world.piles).toHaveLength(1);
    }
    smashed.piles = [];
    gone.enemies = [];
    for (const world of [smashed, gone]) {
      const types = play(world, lays.hatchSeconds).map(({ type }) => type);
      expect(types).not.toContain('motherHurried');
    }
  });
});

describe('a pile of eggs', () => {
  it('hatches where it lies, one after the other, also when she is gone', () => {
    const world = walk();
    until(world, 'layingStarted');
    play(world, lays.standsSeconds);
    const { distance } = first(world.piles);
    world.enemies = [];
    play(world, lays.hatchSeconds - 0.1);
    // Nobody is left but the eggs, and the wave goes on.
    expect(world.status).toBe('wave');
    until(world, 'eggsHatched');
    expect(world.piles).toEqual([]);
    play(world, 0.1);
    expect(world.enemies.length).toBeLessThan(10);
    expect(first(world.enemies).distance).toBeGreaterThanOrEqual(distance);
    play(world, 1);
    expect(countOf(world.enemies.map(({ def }) => def))).toEqual({ compys: 10, raptors: 0 });
    // They are the same as all others, and cost lives.
    const { lives } = world;
    until(world, 'waveEnded');
    expect(world.lives).toBe(lives - 10);
  });

  it.each([
    [300, { compys: 20, raptors: 10 }],
    [299, { compys: 20, raptors: 10 }],
    [150, { compys: 10, raptors: 5 }],
    [1, { compys: 1, raptors: 1 }],
    [0, { compys: 0, raptors: 0 }],
  ])('with %d of 300 health left brings %o', (health, expected) => {
    expect(countOf(broodOf(walk(), { def: broodMother, number: 7, health }))).toEqual(expected);
  });

  const [, , hornetNest] = catapult.upgrades;
  const [, boilingLava] = tarSprayer.upgrades;
  it.each([catapult, hornetNest, boilingLava])('can be smashed by a $name', (tower) => {
    const world = pileNear(tower);
    const events = until(world, 'eggsSmashed');
    expect(world.piles).toEqual([]);
    expect(events.filter(({ type }) => type === 'eggsSmashed')).toHaveLength(1);
    expect(play(world, 5).some(({ type }) => type === 'eggsHatched')).toBe(false);
  });

  it.each([spearThrower, tarSprayer])('is not harmed by a $name', (tower) => {
    const world = pileNear(tower);
    play(world, 20);
    expect(first(world.piles).health).toBe(lays.pileHealth);
  });

  it('is out of reach of lava and stones that are further away', () => {
    for (const tower of [catapult, boilingLava]) {
      const world = pileNear(tower);
      const [pile] = world.piles;
      if (!pile) throw new Error('There is no pile');
      world.piles = [{ ...pile, distance: 1 }];
      play(world, 10);
      expect(first(world.piles).health).toBe(lays.pileHealth);
    }
  });

  it('is saved, and plays on exactly as before', () => {
    const level = { ...spiralLevel, waves: spiralLevel.waves.slice(-1), startingMoney: 2000 };
    const world = createWorld(level, 1);
    applyCommand(world, { type: 'startWave' });
    const load = () => loadWorld(level, JSON.parse(JSON.stringify(saveWorld(world))) as SavedWorld);
    for (const moment of ['layingStarted', 'eggsHatched'] as const) {
      until(world, moment);
      // Also with a pile on the road, and with some of the young still to come.
      for (const seconds of moment === 'layingStarted' ? [1, 3] : [0.2]) {
        play(world, seconds);
        const loaded = load();
        for (const each of [world, loaded]) play(each, 1);
        expect(saveWorld(loaded)).toEqual(saveWorld(world));
      }
    }
  });
});

describe('the dinos of a level', () => {
  it('include those that only hatch', () => {
    const waves = [[{ enemy: broodMother, count: 1, start: 0, interval: 0 }]];
    expect(dinosOf({ waves })).toEqual([broodMother, compy, raptor]);
  });

  it('are changed also where they hatch', () => {
    const waves = [[{ enemy: broodMother, count: 1, start: 0, interval: 0 }]];
    const level = withChanges({ ...spiralLevel, waves }, [
      { target: 'compy', field: 'health', value: 77 },
      { target: 'broodMother', field: 'lays.pileHealth', value: 500 },
    ]);
    const changed = level.waves[0]?.[0]?.enemy.lays;
    expect(changed?.broods[0]?.[0]?.enemy.health).toBe(77);
    expect(changed?.pileHealth).toBe(500);
  });
});
