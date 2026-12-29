import { describe, expect, it } from 'vitest';
import { coelophysis, triceratops } from '../../src/data/enemies';
import { spearThrower } from '../../src/data/towers';
import { sizeOf } from '../../src/sim/bones';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { dinoStats } from '../../src/sim/stats';
import { toSteps } from '../../src/sim/time';
import type { EnemyDef, TowerDef } from '../../src/sim/types';
import { type Enemy, stepWorld, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

const { eatsSeconds, healthMore, most, bareAfterSeconds, lastSeconds } = coelophysis.scavenges;
const eats = toSteps(eatsSeconds);
const bare = toSteps(bareAfterSeconds);

/** Kills whatever has no more than 1 health, and nobody else. */
const spears = { ...spearThrower, range: 20 } as TowerDef;

/** Dinos that hardly move at these distances, next to a tower that only hits those that `fall` picks. */
function start(kinds: readonly (readonly [EnemyDef, number])[]): World {
  const world = fight(
    spears,
    { x: 5, y: 4 },
    kinds.map(([, at]) => at),
    coelophysis,
  );
  world.towers = [];
  world.enemies.forEach((enemy, i) => {
    Object.assign(enemy, { def: kinds[i]?.[0], speed: 0.001 });
  });
  return world;
}

function nth<Item>(items: readonly Item[], n = 0): Item {
  const item = items[n];
  if (!item) throw new Error('There is none');
  return item;
}

const step = (world: World, steps = 1) =>
  Array.from({ length: steps }, () => stepWorld(world)).flat();

/** Lets a dino die of poison, as it would in a game. */
function fell(world: World, enemy: Enemy): void {
  enemy.health = 0.001;
  enemy.poison = {
    poison: { harmPerSecond: 60, seconds: 1 },
    tower: { id: 1, def: spears },
    stepsLeft: 60,
  };
  step(world);
  expect(world.enemies).not.toContain(enemy);
}

/** One that eats bones, where another has just fallen. */
function atBones(others: readonly (readonly [EnemyDef, number])[] = []) {
  const world = start([[triceratops, 3], [coelophysis, 2.8], ...others]);
  const [fallen, eater] = [nth(world.enemies), nth(world.enemies, 1)];
  fell(world, fallen);
  return { world, eater };
}

describe('bones', () => {
  it('stay where a dino fell, and go if nobody eats them', () => {
    const world = start([
      [triceratops, 5],
      [coelophysis, 1],
    ]);
    fell(world, nth(world.enemies));
    expect(world.bones).toHaveLength(1);
    expect(nth(world.bones).distance).toBeCloseTo(5, 1);
    step(world, toSteps(lastSeconds) - 2);
    expect(world.bones).toHaveLength(1);
    step(world, 2);
    expect(world.bones).toHaveLength(0);
  });

  it('are not left by those that eat bones', () => {
    const world = start([
      [coelophysis, 3],
      [coelophysis, 2.8],
    ]);
    fell(world, nth(world.enemies));
    expect(world.bones).toHaveLength(0);
  });

  it('are not left on a level where nobody eats them', () => {
    const world = fight(spears, { x: 5, y: 4 }, [3, 2]);
    world.towers = [];
    fell(world, nth(world.enemies));
    expect(world.bones).toHaveLength(0);
  });

  it('are gone once no dino is left', () => {
    const { world, eater } = atBones();
    fell(world, eater);
    expect(world.status).not.toBe('wave');
    expect(world.bones).toHaveLength(0);
  });

  it('are saved, and eaten in the loaded game as in the first one', () => {
    const { world } = atBones();
    step(world, bare + 5);
    // The level of the test holds only one kind of dino.
    const saved = JSON.parse(
      JSON.stringify(saveWorld(world)).replaceAll('"triceratops"', '"coelophysis"'),
    );
    const loaded = loadWorld(world.level, saved);
    expect(loaded.bones).toHaveLength(1);
    for (const each of [world, loaded]) step(each, eats);
    expect(nth(loaded.enemies).meals).toBe(1);
    expect(nth(loaded.enemies).health).toBe(nth(world.enemies).health);
  });
});

describe('a Coelophysis', () => {
  it('stands still to eat bones at its feet, and is bigger and tougher afterwards', () => {
    const { world, eater } = atBones();
    let waited = 0;
    while (!step(world).some(({ type }) => type === 'mealStarted')) waited++;
    expect(waited).toBeGreaterThan(bare - 5);
    const { distance, health } = eater;
    step(world, eats - 1);
    expect(eater.distance).toBe(distance);
    expect(eater.meals).toBe(0);
    step(world, 2);
    expect(eater.distance).toBeGreaterThan(distance);
    expect(eater.health).toBe(health + healthMore);
    expect(dinoStats(world, eater).health).toBe(coelophysis.health + healthMore);
    expect(sizeOf(world, eater)).toBeGreaterThan(1);
    expect(world.bones).toHaveLength(0);
  });

  it('walks past bones that are too far away', () => {
    const world = start([
      [triceratops, 5],
      [coelophysis, 3],
    ]);
    fell(world, nth(world.enemies));
    step(world, bare + eats + 5);
    expect(nth(world.enemies).meals).toBe(0);
  });

  it('shares no bones with another', () => {
    const { world } = atBones([[coelophysis, 2.9]]);
    step(world, bare + 2 * eats + 5);
    expect(world.enemies.map(({ meals }) => meals)).toEqual([1, 0]);
  });

  it('eats no more once it is full', () => {
    const { world, eater } = atBones();
    eater.meals = most;
    step(world, bare + eats + 5);
    expect(eater.meals).toBe(most);
    expect(world.bones).toHaveLength(1);
  });

  it('leaves its bones to the next if it is defeated at its meal', () => {
    const { world, eater } = atBones([[coelophysis, 2.9]]);
    step(world, bare + 5);
    expect(eater.eating).toBeGreaterThan(0);
    fell(world, eater);
    step(world, eats + 3);
    expect(world.enemies.map(({ meals }) => meals)).toEqual([1]);
  });

  it('stops eating when it is thrown back', () => {
    const { world, eater } = atBones();
    step(world, bare + 5);
    eater.thrownBack = 1;
    step(world, eats + 5);
    expect(eater.meals).toBe(0);
    expect(world.bones).toHaveLength(1);
  });
});
