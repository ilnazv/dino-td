import { describe, expect, it } from 'vitest';
import { levels } from '../../src/data/levels';
import { tryouts } from '../../src/data/tryouts';
import { laterLevels, worlds } from '../../src/data/worlds';
import type { LevelDef } from '../../src/sim/types';

const isLevel = (it: unknown): it is LevelDef =>
  typeof it === 'object' && it !== null && 'waves' in it && 'map' in it;

describe('the beta', () => {
  it('can start every level there is, on the map or from its list', () => {
    const files = import.meta.glob<Record<string, unknown>>('../../src/data/*.ts', { eager: true });
    const all = Object.values(files).flatMap((file) => Object.values(file).flat().filter(isLevel));
    const onMaps = worlds.flatMap(({ places }) => places.map(({ level }) => level));
    const startable = new Set([...onMaps, ...tryouts]);
    expect(all.length).toBeGreaterThan(levels.length);
    expect(all.filter((level) => !startable.has(level)).map(({ id }) => id)).toEqual([]);
  });

  it('gives each level an address of its own', () => {
    const ids = [...levels, ...laterLevels, ...tryouts].map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
