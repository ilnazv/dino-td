import { describe, expect, it } from 'vitest';
import { upgradePlans } from '../../scripts/balance/plans';
import { play } from '../../scripts/balance/play';
import { hollowLevels } from '../../src/data/hollow';
import { isLit, lightsOn } from '../../src/sim/light';
import { canWake, isAwake } from '../../src/sim/mushrooms';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { applyCommand, createWorld, isFree, stepWorld, type World } from '../../src/sim/world';

const level = hollowLevels.find(({ id }) => id === 'mushroom-hall');
if (!level) throw new Error('Mushroom Hall is missing');
const mushrooms = (level.map.dark?.lights ?? []).filter(({ kind }) => kind === 'mushroom');
const [first, second, third] = mushrooms.map(({ at }) => at);
if (!first || !second || !third) throw new Error('It has too few mushrooms');

const wake = (world: World, tile: { x: number; y: number }) =>
  applyCommand(world, { type: 'wakeMushroom', tile });
const awake = (world: World) => mushrooms.map(({ at }) => isAwake(world, at));

/** Ends all waves that run by taking their dinos away. */
function clear(world: World): void {
  [world.spawns, world.enemies] = [[], []];
  stepWorld(world);
}

describe('a mushroom', () => {
  it('sleeps in the dark until a tap wakes it, and takes up its tile', () => {
    const world = createWorld(level, 1);
    const beside = { x: first.x + 1, y: first.y + 1 };
    expect(isLit(world, beside)).toBe(false);
    expect(isFree(world, first)).toBe(false);
    wake(world, first);
    expect(awake(world)).toEqual([true, false, false]);
    expect(isLit(world, beside, true)).toBe(true);
    expect(lightsOn(world)).toContainEqual({ kind: 'mushroom', at: first, radius: 2.5 });
    // Nobody plans with it, as it falls asleep again.
    expect(isLit(world, beside, false, [], false)).toBe(false);
  });

  it('is the only one for its wave, also if it was woken before the wave', () => {
    const world = createWorld(level, 1);
    wake(world, first);
    wake(world, second);
    expect(awake(world)).toEqual([true, false, false]);
    applyCommand(world, { type: 'startWave' });
    stepWorld(world);
    expect(canWake(world, second)).toBe(false);
    clear(world);
    expect(awake(world)).toEqual([false, false, false]);
    expect(canWake(world, first)).toBe(true);
  });

  it('can be woken for a wave that joins another, and glows until its own has ended', () => {
    const world = createWorld(level, 1);
    applyCommand(world, { type: 'startWave' });
    wake(world, first);
    for (let i = 0; i < 60 * 3; i++) stepWorld(world);
    applyCommand(world, { type: 'startWave' });
    expect(world.wave).toBe(2);
    wake(world, second);
    wake(world, third);
    expect(awake(world)).toEqual([true, true, false]);
    // Only the dinos of the first wave are gone.
    world.spawns = world.spawns.filter(({ wave }) => wave === 2);
    world.enemies = world.enemies.filter(({ wave }) => wave === 2);
    stepWorld(world);
    expect(awake(world)).toEqual([false, true, false]);
  });

  it('that was not woken is lost, and saves up nothing', () => {
    const world = createWorld(level, 1);
    applyCommand(world, { type: 'startWave' });
    stepWorld(world);
    clear(world);
    wake(world, first);
    wake(world, second);
    expect(awake(world)).toEqual([true, false, false]);
  });

  it('stays awake in a saved game, and nothing else can be woken', () => {
    const world = createWorld(level, 1);
    wake(world, { x: first.x + 1, y: first.y });
    expect(world.awake).toEqual([]);
    wake(world, second);
    const loaded = loadWorld(level, saveWorld(world));
    expect(awake(loaded)).toEqual([false, true, false]);
    expect(canWake(loaded, first)).toBe(false);
  });
});

describe('Mushroom Hall', () => {
  it('has three mushrooms, and each shows road that is dark without it', () => {
    expect(mushrooms).toHaveLength(3);
    const world = createWorld(level, 1);
    for (const { at, radius } of mushrooms) {
      const near = [...world.pathTiles]
        .map((key) => key.split(',').map(Number))
        .filter(([x = 0, y = 0]) => Math.hypot(x - at.x, y - at.y) <= radius)
        .filter(([x = 0, y = 0]) => !isLit(world, { x, y }));
      expect(near.length).toBeGreaterThan(3);
    }
  });

  it('can be won without waking any', { timeout: 180_000 }, () => {
    const plan = upgradePlans.find(({ name }) => name.includes('quake trebuchets'));
    if (!plan) throw new Error('There is no such plan');
    expect([1, 2, 3].filter((seed) => play(level, plan, seed).won).length).toBeGreaterThan(1);
  });
});
