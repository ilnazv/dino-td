import { describe, expect, it } from 'vitest';
import { hollowLevels } from '../../src/data/hollow';
import { comesAndGoes, firefliesIn } from '../../src/sim/fireflies';
import { isLit, lightsOn } from '../../src/sim/light';
import { alongRoad, pathLength } from '../../src/sim/path';
import { applyCommand, createWorld, isFree, stepWorld } from '../../src/sim/world';

const level = hollowLevels.find(({ id }) => id === 'firefly-bridge');
if (!level) throw new Error('Firefly Bridge is missing');
const { map, waves } = level;
const places = (map.dark?.lights ?? []).filter(({ kind }) => kind === 'fireflies');
const [first, second] = places;
if (!first || !second) throw new Error('It has too few places for fireflies');

describe('fireflies', () => {
  it('are where the level says, and change places as a wave starts', () => {
    const world = createWorld(level, 1);
    for (let wave = 1; wave <= waves.length; wave++) {
      const now = firefliesIn(level, wave);
      applyCommand(world, { type: 'startWave' });
      expect(world.wave).toBe(wave);
      const lit = places.filter(({ at }) => isLit(world, at));
      expect(lit).toEqual([now]);
      expect(lightsOn(world).filter(({ kind }) => kind === 'fireflies')).toHaveLength(1);
      // They stay until the next wave starts.
      [world.spawns, world.enemies] = [[], []];
      stepWorld(world);
      if (wave < waves.length) expect(places.filter(({ at }) => isLit(world, at))).toEqual([now]);
    }
  });

  it('are strong enough to show dinos that hide, and nobody plans with them for good', () => {
    const world = createWorld(level, 1);
    expect(firefliesIn(level, 0)).toBe(first);
    expect(isLit(world, first.at, true)).toBe(true);
    expect(isLit(world, first.at, false, [], false)).toBe(false);
    expect(comesAndGoes(first)).toBe(true);
  });

  it('take up both of their tiles, also while they are away', () => {
    const world = createWorld(level, 1);
    for (const { at } of places) expect(isFree(world, at)).toBe(false);
  });

  it('return at the Roost after Firefly Bridge', () => {
    const lit = hollowLevels.filter((other) => firefliesIn(other, 1));
    expect(lit.map(({ id }) => id)).toEqual(['firefly-bridge', 'nightwings-roost']);
    for (const other of lit) {
      const visits = other.waves.map((_, i) => firefliesIn(other, i + 1));
      expect(visits).not.toContain(null);
      expect(new Set(visits).size).toBe(2);
    }
  });
});

describe('Firefly Bridge', () => {
  it('says for each wave where they are, and they change several times', () => {
    const { firefliesAt = [] } = map.dark ?? {};
    expect(firefliesAt).toHaveLength(waves.length);
    expect(
      firefliesAt.filter((at, i) => i > 0 && at !== firefliesAt[i - 1]).length,
    ).toBeGreaterThan(3);
  });

  it('has one place on each side of the stream', () => {
    const middle = pathLength(map.path) / 2;
    expect(alongRoad(map, first.at)).toBeLessThan(middle);
    expect(alongRoad(map, second.at)).toBeGreaterThan(middle);
  });
});
